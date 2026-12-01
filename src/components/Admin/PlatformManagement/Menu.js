import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';

/**
 * 平台管理左侧菜单：文件 / 消息 / 认证 / 密钥 / 应用管理 / 平台关联 / MCP
 * - 应用管理：setting.appManagerEnabled
 * - 平台关联：setting.appOpsEnabled
 * - MCP：setting.mcpEnabled（宿主 getAdminSetting 注入，如 !!fastify.mcp）
 */
const PlatformMenu = createWithRemoteLoader({
  modules: ['components-core:Menu', 'components-core:Global@useGlobalContext']
})(
  withLocale(({ remoteModules, baseUrl }) => {
    const [Menu, useGlobalContext] = remoteModules;
    const { formatMessage } = useIntl();
    const { global } = useGlobalContext('userInfo');
    const appManagerEnabled = !!global?.setting?.appManagerEnabled;
    const appOpsEnabled = !!global?.setting?.appOpsEnabled;
    const mcpEnabled = !!global?.setting?.mcpEnabled;
    const root = (baseUrl || '').replace(/\/$/, '');
    const fileRoot = `${root}/file`;
    const messageRoot = `${root}/message`;
    const oidcRoot = `${root}/oidc`;
    const mcpRoot = `${root}/mcp`;

    const items = [
      {
        label: formatMessage({ id: 'NavFileManagement' }),
        key: 'file',
        children: [
          { label: formatMessage({ id: 'NavFileLibrary' }), key: 'file-list', path: fileRoot },
          { label: formatMessage({ id: 'NavFileSystem' }), key: 'file-system', path: `${fileRoot}/filesystem` }
        ]
      },
      {
        label: formatMessage({ id: 'NavMessageManagement' }),
        key: 'message',
        children: [
          { label: formatMessage({ id: 'NavMessageDashboard' }), key: 'message-dashboard', path: messageRoot },
          { label: formatMessage({ id: 'NavMessageTemplates' }), key: 'message-templates', path: `${messageRoot}/templates` },
          { label: formatMessage({ id: 'NavMessageRecords' }), key: 'message-records', path: `${messageRoot}/records` }
        ]
      },
      {
        label: formatMessage({ id: 'NavAuthManagement' }),
        key: 'auth',
        children: [
          { label: formatMessage({ id: 'NavOidcClients' }), key: 'clients', path: oidcRoot },
          { label: formatMessage({ id: 'NavOidcResourceServers' }), key: 'resourceServers', path: `${oidcRoot}/resource-servers` },
          { label: formatMessage({ id: 'NavOidcKeys' }), key: 'keys', path: `${oidcRoot}/keys` },
          { label: formatMessage({ id: 'NavOidcSessions' }), key: 'sessions', path: `${oidcRoot}/sessions` },
          { label: formatMessage({ id: 'NavOidcApps' }), key: 'apps', path: `${oidcRoot}/apps` }
        ]
      },
      {
        label: formatMessage({ id: 'NavSignatureManagement' }),
        key: 'signature',
        path: `${root}/signature`
      },
      appManagerEnabled && {
        label: formatMessage({ id: 'NavAppManagement' }),
        key: 'app-manager',
        path: `${root}/app-manager`
      },
      appOpsEnabled && {
        label: formatMessage({ id: 'NavPlatformLink' }),
        key: 'platform-link',
        path: `${root}/link`
      },
      mcpEnabled && {
        label: formatMessage({ id: 'NavMcp' }),
        key: 'mcp',
        children: [
          { label: formatMessage({ id: 'NavMcpSettings' }), key: 'mcp-settings', path: mcpRoot },
          { label: formatMessage({ id: 'NavMcpKeys' }), key: 'mcp-keys', path: `${mcpRoot}/keys` }
        ]
      }
    ].filter(Boolean);

    return <Menu items={items} />;
  })
);

export default PlatformMenu;
