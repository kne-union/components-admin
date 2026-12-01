import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import {
  AlertOutlined,
  ApartmentOutlined,
  ApiOutlined,
  AppstoreOutlined,
  BranchesOutlined,
  CloudServerOutlined,
  ClusterOutlined,
  DashboardOutlined,
  GlobalOutlined,
  ImportOutlined,
  InboxOutlined,
  KeyOutlined,
  LinkOutlined,
  ProfileOutlined,
  SendOutlined,
  SettingOutlined,
  SyncOutlined,
  ToolOutlined,
  UnorderedListOutlined
} from '@ant-design/icons';
import withLocale, { createFormatMessage } from './withLocale';
import EnvironmentSwitcher from './components/EnvironmentSwitcher';
import style from './style.module.scss';

const MENU_LIST = [
  { key: 'overview', path: '/', labelId: 'Overview', Icon: DashboardOutlined },
  {
    key: 'delivery',
    labelId: 'GroupDelivery',
    Icon: SendOutlined,
    children: [
      { key: 'applications', path: '/applications', labelId: 'Applications', Icon: AppstoreOutlined },
      { key: 'endpoints', path: '/endpoints', labelId: 'Endpoints', Icon: ApiOutlined },
      { key: 'messages', path: '/messages', labelId: 'Messages', Icon: UnorderedListOutlined },
      { key: 'eventTypes', path: '/event-types', labelId: 'EventTypes', Icon: ProfileOutlined },
      { key: 'channels', path: '/channels', labelId: 'Channels', Icon: ApartmentOutlined }
    ]
  },
  {
    key: 'receive',
    labelId: 'GroupReceive',
    Icon: ImportOutlined,
    children: [
      { key: 'ingest', path: '/ingest', labelId: 'IngestSources', Icon: ImportOutlined },
      { key: 'inbox', path: '/inbox', labelId: 'Inbox', Icon: InboxOutlined }
    ]
  },
  {
    key: 'integration',
    labelId: 'GroupIntegration',
    Icon: ClusterOutlined,
    children: [
      { key: 'streams', path: '/streams', labelId: 'Streams', Icon: BranchesOutlined },
      { key: 'polling', path: '/polling', labelId: 'PollingEndpoints', Icon: SyncOutlined },
      { key: 'operational', path: '/operational', labelId: 'OperationalWebhooks', Icon: AlertOutlined }
    ]
  },
  {
    key: 'settings',
    labelId: 'GroupSettings',
    Icon: SettingOutlined,
    children: [
      { key: 'environments', path: '/environments', labelId: 'Environments', Icon: CloudServerOutlined },
      { key: 'api-keys', path: '/api-keys', labelId: 'ApiKeys', Icon: KeyOutlined },
      { key: 'portal', path: '/portal', labelId: 'Portal', Icon: LinkOutlined },
      { key: 'domains', path: '/domains', labelId: 'CustomDomains', Icon: GlobalOutlined },
      { key: 'tools', path: '/tools', labelId: 'Tools', Icon: ToolOutlined }
    ]
  }
];

const toItem = ({ key, path, labelId, Icon, children }, formatMessage, rootPath) => {
  const item = { key, icon: <Icon />, label: formatMessage({ id: labelId }) };
  if (children) {
    item.children = children.map(child => toItem(child, formatMessage, rootPath));
  } else {
    item.path = rootPath === undefined ? path : path === '/' ? rootPath : `${rootPath}${path}`;
  }
  return item;
};

/**
 * 模块菜单项；不传 rootPath 时 path 相对模块根路径，可直接作为 @kne/system-layout 的 menu.items（menu.base 设为模块 baseUrl）
 */
export const getMenuItems = ({ locale, formatMessage = createFormatMessage(locale || 'zh-CN'), rootPath } = {}) =>
  MENU_LIST.map(item => toItem(item, formatMessage, rootPath));

/**
 * Webhook 左侧菜单：与 PlatformMenu 相同，根模块创建一次经 pageProps.menu 下发；
 * 顶部环境切换 + components-core:Menu（不传 defaultOpenKeys，避免切页重绘时分组开合跳动）
 */
const Menu = createWithRemoteLoader({
  modules: ['components-core:Menu']
})(
  withLocale(({ remoteModules, baseUrl }) => {
    const [Menu] = remoteModules;
    const { formatMessage } = useIntl();
    const root = (baseUrl || '').replace(/\/$/, '');
    const items = getMenuItems({ formatMessage, rootPath: root });

    return (
      <div className={style['menu-with-env']}>
        <EnvironmentSwitcher />
        <Menu items={items} />
      </div>
    );
  })
);

export default Menu;
