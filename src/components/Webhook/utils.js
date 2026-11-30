import { buildListParams } from '../MessageQueue/utils';

export { buildListParams };
export { formatDateTime } from '../MailGateway/CardList';

/** BizUnit options.mapFilterValue：筛选与关键词拍平为接口 query（applicationId、status、name…） */
export const mapListFilter = (value, getFilterValue) => buildListParams(getFilterValue(value));

/**
 * BizUnit apis：Webhook 接口统一 POST，编辑 / 删除在 body 中带 id。
 * toPayload(formData, data) 把表单值转成接口入参；extra 合并到每个请求（如 urlParams）。
 */
export const crudApis = (group, { toPayload = formData => formData, extra = {} } = {}) => ({
  list: Object.assign({}, group.list, extra),
  create: group.create && (({ formData }) => Object.assign({}, group.create, extra, { data: toPayload(formData) })),
  save:
    group.save &&
    (({ formData, data }) => Object.assign({}, group.save, extra, { data: Object.assign({}, toPayload(formData, data), { id: data.id }) })),
  remove: group.remove && (({ data }) => Object.assign({}, group.remove, extra, { data: { id: data.id } }))
});

export const parseJsonText = (text, fallback) => (text && String(text).trim() ? JSON.parse(text) : fallback);

export const toJsonText = value => (value && Object.keys(value).length ? JSON.stringify(value, null, 2) : '');

export const splitList = value => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  return value
    .split(/[,，\s]+/)
    .map(item => item.trim())
    .filter(Boolean);
};

/** 调用 API：业务码非 0 时返回 ok=false，由宿主 ajax 统一提示错误 */
export const requestApi = async (ajax, api, options) => {
  const { data: resData } = await ajax(Object.assign({}, api, options));
  if (!resData || resData.code !== 0) {
    return { ok: false, data: null };
  }
  return { ok: true, data: resData.data };
};

export const COLUMN_WIDTH = {
  name: 180,
  url: 320,
  id: 220,
  description: 260,
  application: 160,
  tags: 280,
  kind: 120,
  status: 100,
  number: 110,
  time: 170
};

export const formatDuration = value => (value == null || value === '' ? '-' : `${Number(value).toLocaleString()} ms`);

export const formatPercent = (value, total) => (total > 0 ? `${Math.round((value / total) * 1000) / 10}%` : '-');

export const toApplicationOptions = applications =>
  (applications || []).map(item => ({ value: item.id, label: item.name || item.uid || String(item.id) }));

export const getApplicationName = (applications, id) => {
  const target = (applications || []).find(item => String(item.id) === String(id));
  return target ? target.name || target.uid : id == null ? '-' : String(id);
};

/** 后端 environment/list 返回 { list }，mock 可能是 { pageData }；统一成 BizUnit 可用结构 */
export const normalizeEnvironmentList = data => {
  if (data?.pageData) {
    return { pageData: data.pageData, totalCount: data.totalCount ?? data.pageData.length };
  }
  if (Array.isArray(data?.list)) {
    return { pageData: data.list, totalCount: data.list.length };
  }
  if (Array.isArray(data)) {
    return { pageData: data, totalCount: data.length };
  }
  return { pageData: [], totalCount: 0 };
};

export const environmentSettingsFromForm = formData => ({
  autoDisable: formData.autoDisable !== false,
  enableRetry: formData.enableRetry !== false,
  enableTransformations: formData.enableTransformations !== false,
  retentionPolicy: formData.retentionPolicy || 'keep'
});

export const environmentFormFromRecord = data => ({
  name: data?.name,
  region: data?.region || 'default',
  uid: data?.uid,
  autoDisable: data?.settings?.autoDisable !== false,
  enableRetry: data?.settings?.enableRetry !== false,
  enableTransformations: data?.settings?.enableTransformations !== false,
  retentionPolicy: data?.settings?.retentionPolicy || 'keep'
});
