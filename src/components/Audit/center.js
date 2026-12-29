import { appUrl } from '../../utils/publicUrl';
import { isBlank, requestApi } from './utils';

export const MAX_KEYS = 2;
export const APP_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;
// 采集端默认每 30 秒上报一次心跳
const REPORTER_TIMEOUT = 2 * 60 * 1000;

/** 只有明确处于中心模式时才返回中心信息，其余情况返回 null */
export const loadCenter = async (ajax, api, { silent = true } = {}) => {
  const { ok, data } = await requestApi(ajax, api, silent ? { showError: false } : {});
  if (!ok || data?.center !== true) return null;
  return { apps: Array.isArray(data.pageData) ? data.pageData : [], selfApp: data.selfApp || null };
};

/** 接入应用在前，中心自身在后，保证默认选中第一个接入应用 */
export const getCenterApps = center => {
  const list = (center?.apps || []).map(({ app, title }) => ({ app, label: title && title !== app ? `${title} (${app})` : String(app) }));
  if (center?.selfApp && !list.some(item => item.app === center.selfApp)) list.push({ app: center.selfApp, self: true });
  return list;
};

/** URL 优先，其次上次选择，最后取第一个 */
export const resolveApp = (center, requested, remembered) => {
  const apps = getCenterApps(center).map(item => item.app);
  if (!isBlank(requested)) return requested;
  return apps.includes(remembered) ? remembered : apps[0] || null;
};

const storageKey = api => `AUDIT_CENTER_APP:${appUrl.api(api?.url || '')}`;

export const readStoredApp = api => {
  try {
    return window.localStorage.getItem(storageKey(api));
  } catch (e) {
    return null;
  }
};

export const storeApp = (api, app) => {
  try {
    window.localStorage.setItem(storageKey(api), app);
  } catch (e) {
    // 禁用本地存储时仅靠 URL 保持选择
  }
};

const trimSlash = value => String(value).replace(/\/+$/, '');

/** 宿主指定优先；否则由接口地址推断，并带上应用中心的挂载前缀 */
export const getEndpoint = (publicEndpoint, api) => {
  if (publicEndpoint) return trimSlash(publicEndpoint);
  const prefix = String(api?.url || '/api/v1/audit/app/list').replace(/\/app\/list\/?$/, '');
  const path = appUrl.apiBase() ? appUrl.api(prefix) : appUrl.page(prefix);
  try {
    return trimSlash(new URL(path, window.location.origin).href);
  } catch (e) {
    return trimSlash(path);
  }
};

export const getExamples = (endpoint, clientKey) => {
  const url = JSON.stringify(endpoint);
  return {
    server: `await fastify.register(require('@kne/fastify-audit'), {\n  remote: { endpoint: ${url}, key: process.env.AUDIT_KEY }\n});`,
    browser: `import { init } from '@kne/audit-browser';\n\ninit({ endpoint: ${url}, clientKey: ${clientKey ? JSON.stringify(clientKey) : "'pub_xxx'"} });`
  };
};

export const isReporterOnline = (reporter, now = Date.now()) => !!reporter.lastSeenAt && now - Number(reporter.lastSeenAt) <= REPORTER_TIMEOUT;

const splitOrigins = value => [
  ...new Set(
    String(value || '')
      .split(/[\s,，]+/)
      .filter(Boolean)
  )
];

export const isValidOrigins = value =>
  splitOrigins(value).every(item => {
    try {
      return /^https?:$/.test(new URL(item).protocol);
    } catch (e) {
      return false;
    }
  });

export const toAppForm = data => ({
  title: data.title,
  allowedOrigins: (data.allowedOrigins || []).join('\n'),
  rateLimit: data.rateLimit,
  quotaMB: data.quotaMB,
  enabled: !!data.enabled
});

/** data 存在时为编辑；留空的数值交给后端取默认值 */
export const toAppPayload = (form, data) => {
  const payload = data
    ? { app: data.app, enabled: !!form.enabled }
    : { app: String(form.app || '').trim(), env: String(form.env || '').trim() || undefined };
  Object.assign(payload, { title: String(form.title || '').trim(), allowedOrigins: splitOrigins(form.allowedOrigins) });
  ['rateLimit', 'quotaMB'].forEach(key => {
    if (!isBlank(form[key])) payload[key] = Math.round(Number(form[key]));
  });
  return payload;
};

/** BizUnit 的状态切换依赖 status 字段，表格依赖 id */
export const toAppRow = item => ({ ...item, id: item.app, status: item.enabled ? 'open' : 'closed' });
