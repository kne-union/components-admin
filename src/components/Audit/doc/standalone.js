const {
  Overview,
  Traffic,
  Search,
  SessionDetail,
  TraceDetail,
  Actions,
  ActionDetail,
  Events,
  EventDetail,
  ApiCalls,
  ApiCallDetail,
  ApiStats,
  Issues,
  IssueDetail,
  Logs,
  LogDetail,
  Alerts,
  AlertDetail,
  Settings
} = _Audit;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useLocation, useNavigate } = reactRouterDom;
const { Select } = antd;

const baseUrl = '/Audit/console';
const pages = [
  { label: '概览', path: '', Page: Overview },
  { label: '流量分析', path: '/traffic', Page: Traffic },
  { label: '排障检索', path: '/search', query: '?q=u_10488&range=7d', Page: Search },
  { label: '会话详情', path: '/search/session', query: '?sessionId=5e000000000000000000000000000004', Page: SessionDetail },
  { label: '链路详情', path: '/search/trace', query: '?traceId=7c000000000000000000000000000004', Page: TraceDetail },
  { label: '错误问题', path: '/issues', Page: Issues },
  { label: '问题详情', path: '/issues/detail', query: '?id=issue1', Page: IssueDetail },
  { label: '接口性能', path: '/api-stats', query: '?sort=p95', Page: ApiStats },
  { label: '服务端日志', path: '/logs', query: '?level=warn,error,fatal', Page: Logs },
  { label: '告警记录', path: '/alerts', Page: Alerts },
  { label: '告警详情', path: '/alerts/detail', query: '?id=alert1-0', Page: AlertDetail },
  { label: '操作审计', path: '/actions', Page: Actions },
  { label: '前端事件', path: '/events', query: '?type=error', Page: Events },
  { label: '接口调用', path: '/api-calls', Page: ApiCalls },
  { label: '设置', path: '/settings', Page: Settings }
];
// 由列表进入的详情页，路径需与列表保持相对关系
const detailPages = [
  { path: '/actions/detail', Page: ActionDetail },
  { path: '/events/detail', Page: EventDetail },
  { path: '/api-calls/detail', Page: ApiCallDetail },
  { path: '/logs/detail', Page: LogDetail }
];
const urlOf = page => `${baseUrl}${page.path}${page.query || ''}`;

const PageSwitcher = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = pages.find(page => `${baseUrl}${page.path}` === pathname) || pages[0];
  return (
    <Select
      style={{ width: 200, marginBottom: 16 }}
      value={urlOf(current)}
      options={pages.map(page => ({ label: page.label, value: urlOf(page) }))}
      onChange={navigate}
    />
  );
};

const StandaloneExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <PageSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          {[...pages, ...detailPages].map(({ path, Page }) => (
            <Route key={path} path={`${baseUrl}${path}`} element={<Page baseUrl={baseUrl} />} />
          ))}
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<StandaloneExample />);
