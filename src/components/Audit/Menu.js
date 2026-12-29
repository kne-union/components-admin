import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import {
  AlertOutlined,
  ApiOutlined,
  AppstoreAddOutlined,
  AuditOutlined,
  BarChartOutlined,
  BugOutlined,
  DashboardOutlined,
  FileTextOutlined,
  LineChartOutlined,
  ProfileOutlined,
  SearchOutlined,
  SettingOutlined
} from '@ant-design/icons';
import CenterProvider, { useCenter } from './CenterProvider';
import withLocale, { createFormatMessage } from './withLocale';

const MENU_LIST = [
  { key: 'overview', path: '/', labelId: 'MenuOverview', Icon: DashboardOutlined },
  { key: 'traffic', path: '/traffic', labelId: 'MenuTraffic', Icon: BarChartOutlined },
  { key: 'apiStats', path: '/api-stats', labelId: 'MenuApiStats', Icon: LineChartOutlined, feature: 'apiStats' },
  { key: 'search', path: '/search', labelId: 'MenuSearch', Icon: SearchOutlined },
  { key: 'alerts', path: '/alerts', labelId: 'MenuAlerts', Icon: AlertOutlined, feature: 'alerts' },
  { key: 'issues', path: '/issues', labelId: 'MenuIssues', Icon: BugOutlined, feature: 'issues' },
  { key: 'actions', path: '/actions', labelId: 'MenuActions', Icon: AuditOutlined },
  { key: 'events', path: '/events', labelId: 'MenuEvents', Icon: ProfileOutlined },
  { key: 'apiCalls', path: '/api-calls', labelId: 'MenuApiCalls', Icon: ApiOutlined },
  { key: 'logs', path: '/logs', labelId: 'MenuLogs', Icon: FileTextOutlined, feature: 'logs' },
  { key: 'apps', path: '/apps', labelId: 'MenuApps', Icon: AppstoreAddOutlined, center: true },
  { key: 'settings', path: '/settings', labelId: 'MenuSettings', Icon: SettingOutlined }
];

/** 模块菜单项；不传 rootPath 时 path 相对模块根路径，center 为 true 时包含接入应用，features 为后端声明的功能 */
export const getMenuItems = ({ locale, formatMessage = createFormatMessage(locale || 'zh-CN'), rootPath, center, features } = {}) =>
  MENU_LIST.filter(item => (center || !item.center) && (!item.feature || (features || []).includes(item.feature))).map(
    ({ key, path, labelId, Icon }) => ({
      key,
      icon: <Icon />,
      label: formatMessage({ id: labelId }),
      path: rootPath === undefined ? path : path === '/' ? rootPath : `${rootPath}${path}`
    })
  );

const MenuInner = createWithRemoteLoader({
  modules: ['components-core:Menu']
})(
  withLocale(({ remoteModules, baseUrl, center, features }) => {
    const { center: detected, features: available } = useCenter();
    const [Menu] = remoteModules;
    const { formatMessage } = useIntl();
    return (
      <Menu
        items={getMenuItems({
          formatMessage,
          center: center ?? !!detected,
          features: features ?? available,
          rootPath: (baseUrl || '').replace(/\/$/, '')
        })}
      />
    );
  })
);

const Menu = props => (
  <CenterProvider>
    <MenuInner {...props} />
  </CenterProvider>
);

export default Menu;
