import AppChildrenRouter from '@kne/app-children-router';
import CenterProvider from './CenterProvider';
import AlertsContent from './Alerts';
import AlertDetailContent from './Alerts/Detail';
import AppsContent from './Apps';
import IssuesContent from './Issues';
import IssueDetailContent from './Issues/Detail';
import Menu from './Menu';
import createPage from './createPage';
import AppDetailContent from './Apps/Detail';
import ApiStatsContent from './components/ApiStats';
import { LogList } from './components/Logs';
import OverviewContent from './components/Overview';
import TrafficContent from './components/Traffic';
import SearchContent from './components/Search';
import SessionContent from './components/SessionDetail';
import TraceContent from './components/TraceDetail';
import Records from './components/Records';
import RecordDetail from './components/RecordDetail';
import SettingsContent from './components/Settings';

const Overview = createPage({ needApp: true }, OverviewContent);
const Traffic = createPage({ needApp: true }, TrafficContent);
const Search = createPage({ needApp: true }, SearchContent);
const SessionDetail = createPage({ backPath: '/search' }, SessionContent);
const TraceDetail = createPage({ needApp: true, backPath: '/search' }, TraceContent);
const Actions = createPage({ needApp: true, layout: 'table' }, () => <Records kind="action" />);
const ActionDetail = createPage({ backPath: '/actions' }, () => <RecordDetail kind="action" />);
const Events = createPage({ needApp: true, layout: 'table' }, () => <Records kind="event" />);
const EventDetail = createPage({ backPath: '/events' }, () => <RecordDetail kind="event" />);
const ApiCalls = createPage({ needApp: true, layout: 'table' }, () => <Records kind="api_call" />);
const ApiCallDetail = createPage({ backPath: '/api-calls' }, () => <RecordDetail kind="api_call" />);
const ApiStats = createPage({ feature: 'apiStats', needApp: true }, ApiStatsContent);
const Issues = createPage({ feature: 'issues', needApp: true, layout: 'table' }, IssuesContent);
const IssueDetail = createPage({ feature: 'issues', backPath: '/issues' }, IssueDetailContent);
const Logs = createPage({ feature: 'logs', needApp: true, layout: 'table' }, LogList);
const LogDetail = createPage({ feature: 'logs', backPath: '/logs' }, () => <RecordDetail kind="log" />);
const Alerts = createPage({ feature: 'alerts', needApp: true, layout: 'table' }, AlertsContent);
const AlertDetail = createPage({ feature: 'alerts', needApp: true, backPath: '/alerts' }, AlertDetailContent);
const Apps = createPage({ layout: 'table' }, AppsContent);
const AppDetail = createPage({ backPath: '/apps' }, AppDetailContent);
const Settings = createPage({ needApp: true }, SettingsContent);

/**
 * 审计管理模块（远程模块 components-admin:Audit），按 baseUrl 挂载子路由。
 * 左栏菜单在根上创建一次，经 pageProps.menu 下发给各子页；宿主传入 pageProps.menu 时使用宿主菜单。
 */
const Audit = ({ baseUrl = '', children, pageProps = {}, publicEndpoint, ...props }) => {
  const root = (baseUrl || '').replace(/\/$/, '');
  const menu = pageProps.menu ?? <Menu baseUrl={root} />;
  const shared = { baseUrl: root, publicEndpoint, pageProps: Object.assign({ menuFixed: true }, props, pageProps, { menu }) };

  return (
    <CenterProvider>
      <AppChildrenRouter
        list={[
          { index: true, element: <Overview {...shared} /> },
          { path: 'traffic', element: <Traffic {...shared} /> },
          { path: 'search', element: <Search {...shared} /> },
          { path: 'search/session', element: <SessionDetail {...shared} /> },
          { path: 'search/trace', element: <TraceDetail {...shared} /> },
          { path: 'actions', element: <Actions {...shared} /> },
          { path: 'actions/detail', element: <ActionDetail {...shared} /> },
          { path: 'events', element: <Events {...shared} /> },
          { path: 'events/detail', element: <EventDetail {...shared} /> },
          { path: 'api-calls', element: <ApiCalls {...shared} /> },
          { path: 'api-calls/detail', element: <ApiCallDetail {...shared} /> },
          { path: 'api-stats', element: <ApiStats {...shared} /> },
          { path: 'issues', element: <Issues {...shared} /> },
          { path: 'issues/detail', element: <IssueDetail {...shared} /> },
          { path: 'logs', element: <Logs {...shared} /> },
          { path: 'logs/detail', element: <LogDetail {...shared} /> },
          { path: 'alerts', element: <Alerts {...shared} /> },
          { path: 'alerts/detail', element: <AlertDetail {...shared} /> },
          { path: 'apps', element: <Apps {...shared} /> },
          { path: 'apps/detail', element: <AppDetail {...shared} /> },
          { path: 'settings', element: <Settings {...shared} /> }
        ]}
      >
        {children}
      </AppChildrenRouter>
    </CenterProvider>
  );
};

export default Audit;

export {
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
  Apps,
  AppDetail,
  Settings
};
export { default as Menu, getMenuItems } from './Menu';
