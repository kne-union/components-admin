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

/**
 * Webhook 管理模块（远程模块 components-admin:Webhook），按 baseUrl 挂载子路由
 */
const Webhook = ({ baseUrl = '', children, ...props }) => {
  const pageProps = Object.assign({}, props, { baseUrl });
  return (
    <EnvironmentProvider>
      <AppChildrenRouter
        list={[
          { index: true, element: <Overview {...pageProps} /> },
          { path: 'applications', element: <Applications {...pageProps} /> },
          { path: 'endpoints', element: <Endpoints {...pageProps} /> },
          { path: 'endpoints/detail', element: <EndpointDetail {...pageProps} /> },
          { path: 'messages', element: <Messages {...pageProps} /> },
          { path: 'messages/detail', element: <MessageDetail {...pageProps} /> },
          { path: 'event-types', element: <EventCatalog {...pageProps} /> },
          { path: 'channels', element: <Channels {...pageProps} /> },
          { path: 'ingest', element: <IngestSources {...pageProps} /> },
          { path: 'inbox', element: <Inbox {...pageProps} /> },
          { path: 'streams', element: <Streams {...pageProps} /> },
          { path: 'streams/sinks', element: <StreamSinks {...pageProps} /> },
          { path: 'polling', element: <PollingEndpoints {...pageProps} /> },
          { path: 'operational', element: <OperationalWebhooks {...pageProps} /> },
          { path: 'environments', element: <Environments {...pageProps} /> },
          { path: 'api-keys', element: <ApiKeys {...pageProps} /> },
          { path: 'portal', element: <PortalSettings {...pageProps} /> },
          { path: 'domains', element: <CustomDomains {...pageProps} /> },
          { path: 'tools', element: <Tools {...pageProps} /> }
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
