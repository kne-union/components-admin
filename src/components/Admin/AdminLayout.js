import AppChildrenRouter from '@kne/app-children-router';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { Navigate } from 'react-router-dom';
import { useIntl } from '@kne/react-intl';
import { AfterAdminUserLoginLayout } from '@components/Authenticate';
import { Provider } from './context';
import User from './User';
import PlatformManagement from './PlatformManagement';
import Webhook from '@components/Webhook';
import withLocale from './withLocale';

/**
 * 各应用通用的超管后台壳：内置用户 / 平台管理 / Webhook
 * （平台管理左栏含文件、消息、认证、密钥、应用管理、平台关联、MCP；
 * 应用管理受 setting.appManagerEnabled、平台关联受 setting.appOpsEnabled、MCP 受 setting.mcpEnabled；
 * 顶栏 Webhook 受 setting.webhookEnabled 控制），
 * 业务通过 navigation.list 与 list 追加自定义模块。
 */
export const getBuiltinAdminNav = (baseUrl, formatMessage, { webhookEnabled } = {}) =>
  [
    {
      key: 'user',
      title: formatMessage({ id: 'NavUserManagement' }),
      path: `${baseUrl}/user`
    },
    {
      key: 'platform',
      title: formatMessage({ id: 'NavPlatformManagement' }),
      path: `${baseUrl}/platform`
    },
    webhookEnabled && {
      key: 'webhook',
      title: formatMessage({ id: 'NavWebhookManagement' }),
      path: `${baseUrl}/webhook`
    }
  ].filter(Boolean);

export const getBuiltinAdminRoutes = (baseUrl, pageProps, { mcpServerName } = {}) => [
  {
    path: 'user/*',
    element: (
      <Provider value={{ baseUrl, pageProps }}>
        <User pageProps={pageProps} />
      </Provider>
    )
  },
  {
    path: 'platform/*',
    element: <PlatformManagement baseUrl={`${baseUrl}/platform`} pageProps={pageProps} mcpServerName={mcpServerName} />
  },
  {
    path: 'webhook/*',
    element: <Webhook baseUrl={`${baseUrl}/webhook`} pageProps={pageProps} />
  }
];

const AdminLayout = createWithRemoteLoader({
  modules: ['components-core:Global@useGlobalContext']
})(
  withLocale(({ remoteModules, baseUrl = '/admin', defaultTitle, indexPath = 'user', navigation, list = [], pageProps, mcpServerName, children, ...props }) => {
    const [useGlobalContext] = remoteModules;
    const { formatMessage } = useIntl();
    const { global } = useGlobalContext('userInfo');
    const webhookEnabled = !!global?.setting?.webhookEnabled;
    const customNav = Array.isArray(navigation?.list) ? navigation.list : [];
    const mergedNavigation = Object.assign(
      {
        base: baseUrl,
        showIndex: false,
        defaultTitle
      },
      navigation,
      {
        list: [...customNav, ...getBuiltinAdminNav(baseUrl, formatMessage, { webhookEnabled })]
      }
    );

    const targetIndex = `${baseUrl}/${indexPath}`.replace(/\/{2,}/g, '/');
    const routes = [
      {
        index: true,
        element: <Navigate to={targetIndex} replace />
      },
      ...list.filter(Boolean),
      ...getBuiltinAdminRoutes(baseUrl, pageProps, { mcpServerName })
    ];

    return (
      <AppChildrenRouter errorPage notFoundPage baseUrl={baseUrl} element={<AfterAdminUserLoginLayout {...props} navigation={mergedNavigation} />} list={routes}>
        {children}
      </AppChildrenRouter>
    );
  })
);

export default AdminLayout;
