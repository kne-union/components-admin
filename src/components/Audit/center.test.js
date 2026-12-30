import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import CenterProvider, { useCenter } from './CenterProvider';
import { AuditContext, useQuery } from './components/hooks';
import {
  APP_PATTERN,
  getCenterApps,
  getEndpoint,
  getExamples,
  isReporterOnline,
  isValidOrigins,
  loadCenter,
  readStoredApp,
  resolveApp,
  storeApp,
  toAppForm,
  toAppPayload,
  toAppRow
} from './center';
import { getLinkPath } from './schema';
import getApis from '../Apis/getApis';
import auditMock, { auditCenterMock } from '../../mockPreset/audit';

let mockPreset;
jest.mock('@kne/remote-loader', () => ({
  createWithRemoteLoader: () => Component => props => <Component {...props} remoteModules={[() => mockPreset]} />
}));

const api = { url: '/api/v1/audit/app/list', method: 'GET' };
const reply = data => async () => ({ data: { code: 0, data } });
const center = { apps: [{ app: 'a', title: 'A' }, { app: 'b' }], selfApp: 'self' };
const KEYS = ['app', 'actorId'];

const render = async element => {
  const root = createRoot(document.createElement('div'));
  // eslint-disable-next-line testing-library/no-unnecessary-act
  await act(async () => {
    root.render(element);
  });
  return root;
};

beforeAll(() => (global.IS_REACT_ACT_ENVIRONMENT = true));
afterEach(() => {
  delete window.runtimeApiUrl;
  delete window.runtimePublicUrl;
  window.localStorage.clear();
});

describe('Audit 中心模式探测', () => {
  it('仅 center=true 时启用', async () => {
    const ajax = jest.fn(reply({ center: true, pageData: [{ app: 'a' }], selfApp: 'self' }));
    expect(await loadCenter(ajax, api)).toEqual({ apps: [{ app: 'a' }], selfApp: 'self' });
    expect(ajax).toHaveBeenCalledWith(expect.objectContaining({ ...api, showError: false, timeout: 8000 }));
    expect(await loadCenter(reply({ center: false, pageData: [] }), api)).toBeNull();
    expect(await loadCenter(async () => ({ data: '<html>' }), api)).toBeNull();
    expect(await loadCenter(() => Promise.reject(new Error('404')), api)).toBeNull();
    expect(await loadCenter(ajax, undefined)).toBeNull();
  });

  it('嵌套使用时只请求一次', async () => {
    const ajax = jest.fn(reply({ center: true, pageData: [] }));
    mockPreset = { ajax, apis: { audit: { app: { list: api } } } };
    let state;
    const Probe = () => {
      state = useCenter();
      return null;
    };
    await render(
      <CenterProvider>
        <CenterProvider>
          <Probe />
        </CenterProvider>
      </CenterProvider>
    );
    expect(ajax).toHaveBeenCalledTimes(1);
    expect(state.center).toEqual({ apps: [], selfApp: null });
  });

  it('未配置接口时直接进入普通模式', async () => {
    mockPreset = { apis: {} };
    let state;
    const Probe = () => {
      state = useCenter();
      return null;
    };
    await render(
      <CenterProvider>
        <Probe />
      </CenterProvider>
    );
    expect(state.loading).toBe(false);
    expect(state.center).toBeNull();
  });
});

describe('Audit 应用选择', () => {
  it('包含中心自身应用，按 URL、上次选择、第一个的顺序取值', () => {
    expect(getCenterApps(center).map(item => item.app)).toEqual(['a', 'b', 'self']);
    expect(getCenterApps({ apps: [{ app: 'self' }, { app: 'a' }], selfApp: 'self' }).map(item => item.self)).toEqual([true, false]);
    expect(resolveApp(center, 'b', 'a')).toBe('b');
    expect(resolveApp(center, null, 'self')).toBe('self');
    expect(resolveApp(center, null, 'gone')).toBe('a');
    expect(resolveApp({ apps: [], selfApp: 'self' })).toBe('self');
    expect(resolveApp({ apps: [] })).toBeNull();
    storeApp(api, 'b');
    expect(readStoredApp(api)).toBe('b');
  });

  it('跳转链路时带上应用', () => {
    expect(getLinkPath('traceId', 't', 'a').query).toEqual({ traceId: 't', app: 'a' });
    expect(getLinkPath('traceId', 't').query).toEqual({ traceId: 't' });
    expect(getLinkPath('sessionId', 's', 'a').query).toEqual({ sessionId: 's' });
  });

  it('修改筛选后保留应用参数', async () => {
    let state;
    let search;
    const Probe = () => {
      state = useQuery(KEYS);
      search = useLocation().search;
      return null;
    };
    await render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={['/?app=a&actorId=1']}>
        <AuditContext.Provider value={{ app: 'a' }}>
          <Probe />
        </AuditContext.Provider>
      </MemoryRouter>
    );
    expect(state.params).toMatchObject({ app: 'a', actorId: '1' });
    await act(async () => state.setQuery({}));
    expect(search).toBe('?app=a');
    await act(async () => state.setQuery({ app: 'a' }));
    expect(state.version).toBe(1);
  });
});

describe('Audit 接入应用', () => {
  it('推断 endpoint 并处理挂载前缀', () => {
    const origin = window.location.origin;
    expect(getEndpoint('https://audit.example.com/api/v1/audit/', api)).toBe('https://audit.example.com/api/v1/audit');
    expect(getEndpoint(undefined, api)).toBe(`${origin}/api/v1/audit`);
    window.runtimePublicUrl = '/app/center';
    expect(getEndpoint(undefined, api)).toBe(`${origin}/app/center/api/v1/audit`);
    window.runtimeApiUrl = '/gw';
    expect(getEndpoint(undefined, api)).toBe(`${origin}/gw/api/v1/audit`);
    window.runtimeApiUrl = 'https://api.example.com';
    expect(getEndpoint(undefined, api)).toBe('https://api.example.com/api/v1/audit');
    expect(getExamples('https://e', 'pub_1').browser).toContain('clientKey: "pub_1"');
  });

  it('转换表单数据', () => {
    const data = { app: 'a', title: 'A', env: 'prod', allowedOrigins: ['https://x.com'], rateLimit: 100, quotaMB: 10, enabled: false };
    expect(toAppPayload(toAppForm(data), data)).toEqual({ ...data, env: undefined });
    expect(toAppPayload({ app: ' a ', allowedOrigins: 'https://x.com\nhttps://x.com', rateLimit: null })).toEqual({
      app: 'a',
      title: '',
      allowedOrigins: ['https://x.com']
    });
    expect(toAppRow(data)).toMatchObject({ id: 'a', status: 'closed' });
    expect(APP_PATTERN.test('a.b_c-1')).toBe(true);
    expect(APP_PATTERN.test('A')).toBe(false);
    expect(isValidOrigins('')).toBe(true);
    expect(isValidOrigins('x.com')).toBe(false);
    expect(isReporterOnline({ lastSeenAt: 1000 }, 2000)).toBe(true);
    expect(isReporterOnline({ lastSeenAt: 1000 }, 500000)).toBe(false);
  });

  it('接口配置与 mock 完整', async () => {
    const paths = group => Object.keys(group).flatMap(key => (group[key].method ? [key] : paths(group[key]).map(sub => `${key}.${sub}`)));
    const get = (group, path) => path.split('.').reduce((target, key) => target?.[key], group);
    paths(getApis().audit.app).forEach(path => expect(get(auditCenterMock.audit.app, path)?.loader).toBeInstanceOf(Function));
    expect(auditMock.audit.app.list.loader()).toEqual({
      center: false,
      features: ['logs', 'issues', 'sourcemap', 'apiStats', 'alerts'],
      pageData: []
    });
    const { app, event } = auditCenterMock.audit;
    const created = app.create.loader({ data: { app: 'demo' } });
    app.key.create.loader({ data: { app: 'demo' } });
    expect(app.key.remove.loader({ data: { app: 'demo', keyId: created.app.keys[0].id } }).keys).toHaveLength(1);
    expect(() => event.list.loader({ params: {} })).toThrow();
  });
});
