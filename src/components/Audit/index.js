import AppChildrenRouter from '@kne/app-children-router';
import CenterProvider from './CenterProvider';
import AppsContent from './Apps';
import Menu from './Menu';
import createPage from './createPage';
import AppDetailContent from './Apps/Detail';
import OverviewContent from './components/Overview';
import TrafficContent from './components/Traffic';
import SearchContent from './components/Search';
import SessionContent from './components/SessionDetail';
import TraceContent from './components/TraceDetail';
import Records from './components/Records';
import RecordDetail from './components/RecordDetail';
import SettingsContent from './components/Settings';

const Overview = createPage({ titleId: 'MenuOverview' }, OverviewContent);
const Traffic = createPage({ titleId: 'MenuTraffic' }, TrafficContent);
const Search = createPage({ titleId: 'MenuSearch', needApp: true }, SearchContent);
const SessionDetail = createPage({ titleId: 'SessionDetail', backPath: '/search' }, SessionContent);
const TraceDetail = createPage({ titleId: 'TraceDetail', needApp: true, backPath: '/search' }, TraceContent);
const Actions = createPage({ titleId: 'MenuActions', needApp: true, layout: 'table' }, () => <Records kind="action" />);
const ActionDetail = createPage({ titleId: 'ActionDetail', backPath: '/actions' }, () => <RecordDetail kind="action" />);
const Events = createPage({ titleId: 'MenuEvents', needApp: true, layout: 'table' }, () => <Records kind="event" />);
const EventDetail = createPage({ titleId: 'EventDetail', backPath: '/events' }, () => <RecordDetail kind="event" />);
const ApiCalls = createPage({ titleId: 'MenuApiCalls', needApp: true, layout: 'table' }, () => <Records kind="api_call" />);
const ApiCallDetail = createPage({ titleId: 'ApiCallDetail', backPath: '/api-calls' }, () => <RecordDetail kind="api_call" />);
const Apps = createPage({ titleId: 'MenuApps', layout: 'table' }, AppsContent);
const AppDetail = createPage({ titleId: 'AppDetail', backPath: '/apps' }, AppDetailContent);
const Settings = createPage({ titleId: 'MenuSettings' }, SettingsContent);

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
  Apps,
  AppDetail,
  Settings
};
export { default as Menu, getMenuItems } from './Menu';
