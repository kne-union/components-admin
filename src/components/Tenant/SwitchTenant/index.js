import { UserSwitchOutlined } from '@ant-design/icons';
import SystemLayout, { Page } from '@kne/system-layout';
import '@kne/system-layout/dist/index.css';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import { withPublicUrl } from '../../../utils/publicUrl';
import LoginTenant from '../LoginTenant';

const BACKGROUND = 'linear-gradient(180deg, #E8DCDF, #E1D1E3, #DED7EF, #D5E0F1)';

/**
 * SystemLayout 账号菜单里的「切换租户」。
 * 业务侧把返回值放进 menu.items；默认整页进入 switchPath（与 talent 的 /login-tenant 一致）。
 */
export const getSwitchTenantMenuItem = ({ formatMessage, path = '/login-tenant', groupLabel, onSwitch } = {}) => ({
  group: 'account',
  groupLabel: groupLabel || formatMessage({ id: 'AccountMenu' }),
  label: formatMessage({ id: 'SwitchTenant' }),
  icon: <UserSwitchOutlined />,
  onClick: () => {
    if (typeof onSwitch === 'function') {
      onSwitch();
      return;
    }
    window.location.href = withPublicUrl(path);
  }
});

/**
 * 切换租户页：SystemLayout + 租户列表（LoginTenant）。
 * 对应业务里「账号菜单点切换租户 → /login-tenant 展示可进入的租户」。
 */
const SwitchTenant = withLocale(({ tenantPath = '/tenant', switchPath = '/login-tenant', onSwitch, userInfo, background = BACKGROUND, extraMenuItems = [] }) => {
  const { formatMessage } = useIntl();
  const switchItem = getSwitchTenantMenuItem({ formatMessage, path: switchPath, onSwitch });

  return (
    <SystemLayout background={background} userInfo={userInfo} menu={{ base: '', items: [...extraMenuItems, switchItem] }}>
      <LoginTenant embedded tenantPath={tenantPath}>
        {({ children }) => <Page>{children}</Page>}
      </LoginTenant>
    </SystemLayout>
  );
});

export default SwitchTenant;
