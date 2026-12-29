import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import useFeatures from '../../Audit/useFeatures';
import withLocale from '../withLocale';

/**
 * 平台管理左侧菜单：文件 / 消息 / 认证 / 密钥 / 应用管理 / 平台关联 / MCP / 审计管理
 * - 应用管理：setting.appManagerEnabled
 * - 平台关联：setting.appOpsEnabled
 * - MCP：setting.mcpEnabled（宿主 getAdminSetting 注入，如 !!fastify.mcp）
 * - 审计管理：setting.auditEnabled（宿主 getAdminSetting 注入，如 !!fastify.audit）
 * - 接入应用：同一嗅探接口 `/app/list` 返回 `center: true` 时显示
 */
const PlatformMenu = createWithRemoteLoader({
  modules: ['components-core:Menu', 'components-core:Global@useGlobalContext', 'components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, baseUrl }) => {
    const [Menu, useGlobalContext, usePreset] = remoteModules;
    const { formatMessage } = useIntl();
    const { global } = useGlobalContext('userInfo');
    const appManagerEnabled = !!global?.setting?.appManagerEnabled;
    const appOpsEnabled = !!global?.setting?.appOpsEnabled;
    const mcpEnabled = !!global?.setting?.mcpEnabled;
    const auditEnabled = !!global?.setting?.auditEnabled;
    const { features: auditFeatures, center: auditCenter } = useFeatures(usePreset(), auditEnabled);
    const root = (baseUrl || '').replace(/\/$/, '');
    const fileRoot = `${root}/file`;
    const messageRoot = `${root}/message`;
    const oidcRoot = `${root}/oidc`;
    const mcpRoot = `${root}/mcp`;
    const auditRoot = `${root}/audit`;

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
      },
      auditEnabled && {
        label: formatMessage({ id: 'NavAuditManagement' }),
        key: 'audit',
        children: [
          { label: formatMessage({ id: 'NavAuditOverview' }), key: 'audit-overview', path: auditRoot },
          { label: formatMessage({ id: 'NavAuditTraffic' }), key: 'audit-traffic', path: `${auditRoot}/traffic` },
          auditFeatures.includes('apiStats') && {
            label: formatMessage({ id: 'NavAuditApiStats' }),
            key: 'audit-api-stats',
            path: `${auditRoot}/api-stats`
          },
          { label: formatMessage({ id: 'NavAuditSearch' }), key: 'audit-search', path: `${auditRoot}/search` },
          auditFeatures.includes('alerts') && { label: formatMessage({ id: 'NavAuditAlerts' }), key: 'audit-alerts', path: `${auditRoot}/alerts` },
          auditFeatures.includes('issues') && { label: formatMessage({ id: 'NavAuditIssues' }), key: 'audit-issues', path: `${auditRoot}/issues` },
          { label: formatMessage({ id: 'NavAuditActions' }), key: 'audit-actions', path: `${auditRoot}/actions` },
          { label: formatMessage({ id: 'NavAuditEvents' }), key: 'audit-events', path: `${auditRoot}/events` },
          { label: formatMessage({ id: 'NavAuditApiCalls' }), key: 'audit-api-calls', path: `${auditRoot}/api-calls` },
          auditFeatures.includes('logs') && { label: formatMessage({ id: 'NavAuditLogs' }), key: 'audit-logs', path: `${auditRoot}/logs` },
          auditCenter && { label: formatMessage({ id: 'NavAuditApps' }), key: 'audit-apps', path: `${auditRoot}/apps` },
          { label: formatMessage({ id: 'NavAuditSettings' }), key: 'audit-settings', path: `${auditRoot}/settings` }
        ].filter(Boolean)
      }
    ].filter(Boolean);

    return <Menu items={items} />;
  })
);

export default PlatformMenu;
