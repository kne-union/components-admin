import { act } from 'react';
import { createRoot } from 'react-dom/client';
import zhCN from './locale/zh-CN';
import { AuditContext } from './components/hooks';
import FrontendPerf from './components/FrontendPerf';

jest.mock('antd', () => ({
  Button: ({ children, onClick, className }) => (
    <button type="button" className={className} onClick={onClick}>
      {children}
    </button>
  ),
  Segmented: ({ options, onChange }) => (
    <div>
      {options.map(option => (
        <button key={option.value} type="button" className="ant-segmented-item" onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}));

jest.mock('@ant-design/icons', () => ({
  ThunderboltOutlined: () => null
}));

jest.mock('@kne/react-box', () => ({
  defaultColors: { Green: '#0a0', Orange: '#fa0', Red: '#f00', Blue: '#00f', Purple: '#80f' }
}));

jest.mock('../../utils/dashboard/ui', () => ({
  Panel: ({ title, extra, children }) => (
    <section>
      {title}
      {extra}
      {children}
    </section>
  )
}));

jest.mock('./components/StatsParts', () => ({
  Delta: () => null,
  StatsSection: ({ title, children }) => (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  ),
  TrendPanel: () => null,
  DrillList: ({ items, emptyText }) =>
    items.length ? (
      <div>
        {items.map(item => (
          <button key={item.key} type="button" disabled={!item.onClick} onClick={item.onClick}>
            {item.title}
            {item.meta}
          </button>
        ))}
      </div>
    ) : (
      <div>{emptyText}</div>
    )
}));

jest.mock('./components/ui', () => ({
  EmptyHint: ({ text, children }) => (
    <div>
      {text}
      {children}
    </div>
  ),
  TipLabel: ({ label }) => <span>{label}</span>
}));

const formatMessage = ({ id }, values = {}) => String(zhCN[id] || id).replace(/{(\w+)}/g, (_, key) => values[key]);

const render = async (data, extra = {}) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <AuditContext.Provider value={{ formatMessage, center: extra.center || null }}>
        <FrontendPerf data={data} granularity="hour" scope={{ query: {}, setQuery: extra.setQuery || (() => {}) }} />
      </AuditContext.Provider>
    );
  });
  return { container, root };
};

beforeAll(() => (global.IS_REACT_ACT_ENVIRONMENT = true));

describe('Audit 前端性能', () => {
  it('没有样本时提示空状态', async () => {
    const { container, root } = await render({});
    expect(container.textContent).toContain(zhCN.PageSpeedEmpty);
    expect(container.textContent).not.toContain(zhCN.SlowRank);
    await act(async () => root.unmount());
  });

  it('有页面样本时展示速度结论与慢页面', async () => {
    const { container, root } = await render({
      pages: { samples: 12, ttfb: 200, fcp: 900, lcp: 1800, load: 2400 },
      previousPages: { lcp: 1600 },
      byPage: [{ app: 'shop', route: '/home', samples: 8, lcp: 1800, fcp: 900 }],
      byApp: [{ app: 'shop', samples: 8, lcp: 1800 }]
    });
    expect(container.textContent).toContain(zhCN.SpeedLabel_lcp);
    expect(container.textContent).toContain(zhCN.PageSpeedCause_none);
    expect(container.textContent).toContain('/home');
    expect(container.textContent).not.toContain(zhCN.SlowRank_app);
    await act(async () => root.unmount());
  });

  it('多系统时可按系统筛选，文件排行展示失败项', async () => {
    const setQuery = jest.fn();
    const { container, root } = await render(
      {
        calls: 20,
        errors: 2,
        slow: 0,
        pages: { samples: 4, ttfb: 2200, fcp: 3600, lcp: 4200 },
        byPage: [{ app: 'shop', route: '/pay', samples: 2, lcp: 4200 }],
        byApp: [
          { app: 'shop', samples: 2, lcp: 4200 },
          { app: 'crm', samples: 2, lcp: 3100 }
        ],
        resources: {
          errors: [{ route: 'https://cdn.example.com/a/app.js', errors: 2, calls: 10, avgMs: 80, avgBytes: 20480 }],
          slow: [],
          size: [],
          calls: []
        }
      },
      { center: { apps: [{ app: 'shop', title: 'Shop' }, { app: 'crm' }], selfApp: null }, setQuery }
    );
    expect(container.textContent).toContain(zhCN.PageSpeedCause_server);
    expect(container.textContent).toContain(zhCN.SlowRank_app);
    expect(container.textContent).toContain('app.js');
    const appTab = [...container.querySelectorAll('.ant-segmented-item')].find(node => node.textContent.includes(zhCN.SlowRank_app));
    expect(appTab).toBeTruthy();
    await act(async () => appTab.click());
    expect(container.textContent).toContain('Shop (shop)');
    const shop = [...container.querySelectorAll('button')].find(node => node.textContent.includes('Shop (shop)'));
    await act(async () => shop.click());
    expect(setQuery).toHaveBeenCalledWith({ app: 'shop' });
    await act(async () => root.unmount());
  });
});
