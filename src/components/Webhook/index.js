import AppChildrenRouter from '@kne/app-children-router';
import { EnvironmentProvider } from './EnvironmentContext';
import Overview from './Overview';
import Applications from './Applications';
import Endpoints from './Endpoints';
import EndpointDetail from './Endpoints/Detail';
import Messages from './Messages';
import MessageDetail from './Messages/Detail';
import EventCatalog from './EventCatalog';
import Channels from './Channels';
import IngestSources from './IngestSources';
import Inbox from './Inbox';
import Streams from './Streams';
import StreamSinks from './Streams/Sinks';
import PollingEndpoints from './PollingEndpoints';
import OperationalWebhooks from './OperationalWebhooks';
import PortalSettings from './PortalSettings';
import CustomDomains from './CustomDomains';
import Tools from './Tools';
import Environments from './Environments';
import ApiKeys from './ApiKeys';
import Menu from './Menu';

/**
 * Webhook 管理模块（远程模块 components-admin:Webhook），按 baseUrl 挂载子路由。
 * 左栏菜单与平台管理一致：根上创建一次，经 sharedPageProps.menu 下发给各子页。
 */
const Webhook = ({ baseUrl = '', children, pageProps = {}, ...props }) => {
  const root = (baseUrl || '').replace(/\/$/, '');
  const menu = <Menu baseUrl={root} />;
  const sharedPageProps = Object.assign({ menuFixed: true }, props, pageProps, { menu });
  const shared = { baseUrl: root, pageProps: sharedPageProps };

  return (
    <EnvironmentProvider>
      <AppChildrenRouter
        list={[
          { index: true, element: <Overview {...shared} /> },
          { path: 'applications', element: <Applications {...shared} /> },
          { path: 'endpoints', element: <Endpoints {...shared} /> },
          { path: 'endpoints/detail', element: <EndpointDetail {...shared} /> },
          { path: 'messages', element: <Messages {...shared} /> },
          { path: 'messages/detail', element: <MessageDetail {...shared} /> },
          { path: 'event-types', element: <EventCatalog {...shared} /> },
          { path: 'channels', element: <Channels {...shared} /> },
          { path: 'ingest', element: <IngestSources {...shared} /> },
          { path: 'inbox', element: <Inbox {...shared} /> },
          { path: 'streams', element: <Streams {...shared} /> },
          { path: 'streams/sinks', element: <StreamSinks {...shared} /> },
          { path: 'polling', element: <PollingEndpoints {...shared} /> },
          { path: 'operational', element: <OperationalWebhooks {...shared} /> },
          { path: 'environments', element: <Environments {...shared} /> },
          { path: 'api-keys', element: <ApiKeys {...shared} /> },
          { path: 'portal', element: <PortalSettings {...shared} /> },
          { path: 'domains', element: <CustomDomains {...shared} /> },
          { path: 'tools', element: <Tools {...shared} /> }
        ]}
      >
        {children}
      </AppChildrenRouter>
    </EnvironmentProvider>
  );
};

export default Webhook;

export {
  Overview,
  Applications,
  Endpoints,
  EndpointDetail,
  Messages,
  MessageDetail,
  EventCatalog,
  Channels,
  IngestSources,
  Inbox,
  Streams,
  StreamSinks,
  PollingEndpoints,
  OperationalWebhooks,
  Environments,
  ApiKeys,
  PortalSettings,
  CustomDomains,
  Tools
};

export { default as Menu, getMenuItems } from './Menu';
export { EnvironmentProvider, useEnvironment } from './EnvironmentContext';
export {
  MESSAGE_STATUS,
  ATTEMPT_STATUS,
  ENDPOINT_STATUS,
  RESOURCE_STATUS,
  DOMAIN_STATUS,
  TLS_STATUS,
  ENDPOINT_KIND,
  DOMAIN_SERVICES,
  INGEST_PROVIDERS,
  SINK_TYPES,
  OPERATIONAL_EVENTS,
  getStatus
} from './enums';
