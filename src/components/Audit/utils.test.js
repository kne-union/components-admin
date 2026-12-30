import zhCN from './locale/zh-CN';
import enUS from './locale/en-US';
import getApis from '../Apis/getApis';
import { buildPath, formatBytes, formatDuration, readQuery, requestApi, toParams, toSearch, toText } from './utils';
import { CAPACITY, LISTS, RATES, RETENTION, SWITCHES, getConfigPatch, toFormData } from './config';
import { COMMON_TAIL, ENUMS, KINDS, SESSION_FIELDS, formatField, getEnum, getLinkPath, getSummary } from './schema';

const formatMessage = ({ id }) => zhCN[id];

describe('Audit 查询条件', () => {
  const now = 1800000000000;

  it('只读取白名单条件并默认近 24 小时', () => {
    const query = readQuery(new URLSearchParams('actorId=u1&other=1'), ['actorId']);
    expect(query).toEqual({ actorId: 'u1' });
    expect(toParams(query, undefined, now)).toEqual({ actorId: 'u1', from: now - 86400000, to: now });
  });

  it('自定义区间优先，非法区间回退', () => {
    expect(toParams({ from: '100', to: '200', range: '7d' }, undefined, now)).toEqual({ from: 100, to: 200 });
    expect(toParams({ from: '200', to: '100', range: 'constructor' }, undefined, now)).toEqual({ from: now - 86400000, to: now });
  });

  it('拼接链接时编码并去掉空值', () => {
    expect(toSearch({ a: ' x&y ', b: '' })).toBe('a=x%26y');
    expect(buildPath('', '')).toBe('/');
    expect(buildPath('/admin/audit', '/search', { bizId: '1' })).toBe('/admin/audit/search?bizId=1');
    expect(getLinkPath('traceId', 't').path).toBe('/search/trace');
    expect(getLinkPath('actorId', null)).toBeNull();
  });
});

describe('Audit 展示与请求', () => {
  it('统一转为纯文本', () => {
    expect(toText('<b>x</b>')).toBe('<b>x</b>');
    expect(toText(null)).toBe('-');
    expect(toText({ a: 1 })).toBe(JSON.stringify({ a: 1 }, null, 2));
    expect(formatField(formatMessage, 'identities', [{ actorType: 'user', actorId: '1' }])).toBe('user: 1');
    expect(getEnum(formatMessage, 'outcome', 'toString')).toEqual({ type: 'default', text: 'toString' });
    expect(getSummary({ kind: 'api_call', method: 'GET', path: '/a' })).toBe('GET /a');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatDuration(90000)).toBe('1 min 30 s');
  });

  it('失败与异常都返回 ok=false', async () => {
    expect(await requestApi(async () => ({ data: { code: 0, data: 1 } }), {})).toEqual({ ok: true, data: 1 });
    expect((await requestApi(async () => ({ data: { code: 1 } }), {})).ok).toBe(false);
    expect((await requestApi(() => Promise.reject(new Error('x')), {})).ok).toBe(false);
    expect((await requestApi(null, undefined)).ok).toBe(false);
  });

  it('接口配置接入 getApis', () => {
    expect(getApis().audit.apiCall.body).toEqual({ url: '/api/v1/audit/api-call/body', method: 'GET' });
  });
});

describe('Audit 配置', () => {
  const config = {
    enabled: true,
    bodyEnabled: true,
    clientEnabled: false,
    apiSampleRate: 1,
    clientSampleRate: 0.5,
    slowThresholdMs: 1000,
    excludeRoutes: ['/health'],
    countOnlyRoutes: [],
    redactKeys: [],
    retentionDays: { body: 3, event: 30 },
    capacityMB: { body: 512 }
  };

  it('无修改时不提交', () => {
    expect(getConfigPatch(config, toFormData(config))).toEqual({});
  });

  it('只提交变化项，采样率 0 与清空列表有效', () => {
    const form = { ...toFormData(config), apiSampleRate: 0, excludeRoutes: [], redactKeys: [{ value: 'a' }, { value: ' b ' }], retentionDays_body: 5 };
    expect(getConfigPatch(config, form)).toEqual({
      apiSampleRate: 0,
      excludeRoutes: [],
      redactKeys: ['a', 'b'],
      retentionDays: { body: 5 }
    });
  });
});

describe('Audit 语言包', () => {
  it('中英文 key 一致且覆盖动态 key', () => {
    expect(Object.keys(enUS).sort()).toEqual(Object.keys(zhCN).sort());
    const keys = [
      ...Object.values(KINDS).flatMap(kind => [kind.titleId, ...[...kind.filters, ...kind.columns, ...kind.fields, ...kind.json].map(f => `F_${f}`)]),
      ...[...COMMON_TAIL, ...SESSION_FIELDS].map(f => `F_${f}`),
      ...Object.keys(ENUMS).flatMap(group => Object.keys(ENUMS[group]).map(value => `Enum_${group}_${value}`)),
      ...[...SWITCHES, ...RATES, ...LISTS].map(key => `Cfg_${key}`),
      ...RETENTION.map(key => `Cfg_retentionDays_${key}`),
      ...CAPACITY.map(key => `Cfg_capacityMB_${key}`)
    ];
    expect(keys.filter(key => !zhCN[key])).toEqual([]);
  });
});
