import { formatBytes, formatDuration, formatNumber, formatTime, isBlank, toText } from './utils';

/** 枚举 → 状态色（对齐 TablePage status 渲染器）；文案 key 为 `Enum_<字段>_<值>` */
export const ENUMS = {
  result: { success: 'success', failure: 'error' },
  outcome: {
    success: 'success',
    biz_error: 'warning',
    client_error: 'warning',
    server_error: 'error',
    aborted: 'default',
    timeout: 'error'
  },
  level: { info: 'default', warn: 'warning', error: 'error' },
  type: { track: 'default', error: 'error', client_api: 'processing', perf: 'default' },
  errorType: { js: 'error', promise: 'error', react: 'error', resource: 'error', api: 'error', server: 'error', task: 'error' },
  bodyState: { saved: 'success', truncated: 'warning', skipped: 'default', dropped: 'error', forgotten: 'default' },
  kind: { event: 'processing', api_call: 'warning', action: 'success' },
  healthStatus: { ready: 'success', starting: 'processing', degraded: 'error' },
  mode: { dedicated: 'default', shared: 'default', remote: 'default' },
  category: { body: 'default', light: 'default', rollup: 'default' },
  segmentKind: { event: 'default', api_call: 'default', api_body: 'default' },
  segmentCategory: { n: 'default', k: 'default', e: 'default' }
};

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const hasOwn = (target, key) => Object.prototype.hasOwnProperty.call(target || {}, key);

export const getLabel = (formatMessage, field) => formatMessage({ id: `F_${field}` });

export const getEnum = (formatMessage, group, value) =>
  hasOwn(ENUMS[group], value)
    ? { type: ENUMS[group][value], text: formatMessage({ id: `Enum_${group}_${value}` }) }
    : { type: 'default', text: toText(value) };

export const getOptions = (formatMessage, field) => {
  if (field === 'method') return METHODS.map(value => ({ value, label: value }));
  if (field === 'slow') return [{ value: 'true', label: formatMessage({ id: 'Yes' }) }];
  if (!ENUMS[field]) return null;
  // failed 为后端提供的聚合条件，代表全部非成功结果
  if (field === 'outcome') {
    const list = Object.keys(ENUMS.outcome).map(value => ({ value, label: getEnum(formatMessage, field, value).text }));
    return [{ value: 'failed', label: formatMessage({ id: 'Enum_outcome_failed' }) }, ...list.filter(item => item.value !== 'success'), list[0]];
  }
  return Object.keys(ENUMS[field]).map(value => ({ value, label: getEnum(formatMessage, field, value).text }));
};

const ID_FILTERS = ['actorId', 'sessionId', 'traceId', 'bizId', 'app', 'env', 'tenantId'];
const SOURCE_FIELDS = ['app', 'tenantId', 'instanceId', 'release', 'env'];

export const COMMON_TAIL = [...SOURCE_FIELDS, 'id', 'eventId', 'receivedAt'];

/** 三类记录：api 对应 apis.audit 下的分组，path 为模块内路由 */
export const KINDS = {
  action: {
    api: 'action',
    path: '/actions',
    titleId: 'MenuActions',
    filters: ['keyword', 'action', 'result', 'targetType', 'targetId', ...ID_FILTERS],
    tab: 'result',
    columns: ['action', 'result', 'target', 'actorId', 'ip', 'occurredAt'],
    fields: ['action', 'result', 'targetType', 'targetId', 'count', 'actorType', 'actorId', 'sessionId', 'traceId', 'bizId', 'ip', 'ua'],
    json: ['changes', 'payload']
  },
  event: {
    api: 'event',
    path: '/events',
    titleId: 'MenuEvents',
    filters: ['keyword', 'type', 'name', 'level', 'errorType', 'route', 'visitorId', ...ID_FILTERS],
    tab: 'type',
    columns: ['name', 'level', 'message', 'route', 'actorId', 'browser', 'occurredAt'],
    fields: [
      'type',
      'name',
      'level',
      'errorType',
      'message',
      'route',
      'pageUrl',
      'referrer',
      'actorType',
      'actorId',
      'visitorId',
      'sessionId',
      'traceId',
      'bizId',
      'browser',
      'os',
      'deviceType',
      'country',
      'province',
      'city',
      'utmSource',
      'utmMedium',
      'utmCampaign'
    ],
    json: ['payload']
  },
  api_call: {
    api: 'apiCall',
    path: '/api-calls',
    titleId: 'MenuApiCalls',
    filters: ['keyword', 'route', 'method', 'outcome', 'statusCode', 'slow', 'minDuration', ...ID_FILTERS],
    tab: 'outcome',
    columns: ['request', 'outcome', 'statusCode', 'durationMs', 'actorId', 'occurredAt'],
    fields: [
      'method',
      'route',
      'path',
      'statusCode',
      'bizCode',
      'outcome',
      'durationMs',
      'slow',
      'direction',
      'requestSize',
      'responseSize',
      'actorType',
      'actorId',
      'sessionId',
      'traceId',
      'bizId',
      'ip',
      'ua',
      'browser',
      'os',
      'deviceType',
      'country',
      'province',
      'city',
      'bodyExpiresAt'
    ],
    json: []
  }
};

export const SESSION_FIELDS = [
  'sessionId',
  'visitorId',
  'actorType',
  'actorId',
  'identities',
  'bizId',
  'label',
  'startedAt',
  'lastSeenAt',
  'firstSeenAt',
  'pvCount',
  'durationMs',
  'entryRoute',
  'exitRoute',
  'referrer',
  'utmSource',
  'utmMedium',
  'utmCampaign',
  'ip',
  'isp',
  'country',
  'province',
  'city',
  'browser',
  'browserVersion',
  'os',
  'osVersion',
  'deviceType',
  'ua',
  ...SOURCE_FIELDS.filter(key => key !== 'instanceId')
];

export const SEARCH_FIELDS = ['actorId', 'visitorId', 'bizId', 'sessionId', 'traceId'];

export const getKind = kind => (hasOwn(KINDS, kind) ? KINDS[kind] : null);

export const getDetailPath = (kind, id) => ({ path: `${KINDS[kind].path}/detail`, query: { id } });

/** 是否为需要关注的异常记录 */
export const isAbnormal = record => {
  if (record.kind === 'api_call') return record.outcome !== 'success';
  if (record.kind === 'action') return record.result === 'failure';
  return record.type === 'error' || record.level === 'error';
};

/** 可跳转字段的目标路径；中心模式下传入 app，会话详情不需要 app */
export const getLinkPath = (field, value, app) => {
  if (isBlank(value) || !SEARCH_FIELDS.includes(field)) return null;
  if (field === 'sessionId') return { path: '/search/session', query: { sessionId: value } };
  const query = isBlank(app) ? { [field]: value } : { [field]: value, app };
  return { path: field === 'traceId' ? '/search/trace' : '/search', query };
};

export const DEVICES = ['desktop', 'mobile', 'tablet'];
const COUNT_FIELDS = ['count', 'pvCount', 'pv', 'uv'];

export const formatField = (formatMessage, field, value) => {
  if (isBlank(value)) return '-';
  if (/At$/.test(field)) return formatTime(value);
  if (field === 'durationMs') return formatDuration(value);
  if (field === 'requestSize' || field === 'responseSize') return formatBytes(value);
  if (field === 'deviceType' && DEVICES.includes(value)) return formatMessage({ id: `Device_${value}` });
  if (COUNT_FIELDS.includes(field)) return formatNumber(value);
  if (typeof value === 'boolean') return formatMessage({ id: value ? 'Yes' : 'No' });
  if (field === 'identities' && Array.isArray(value)) {
    return value.length ? value.map(item => [item?.actorType, item?.actorId].filter(Boolean).join(': ')).join(', ') : '-';
  }
  if (ENUMS[field]) return getEnum(formatMessage, field, value).text;
  return toText(value);
};

/** 时间线里一行记录的摘要 */
export const getSummary = record => {
  if (record.kind === 'api_call') return [record.method, record.route || record.path].filter(Boolean).map(toText).join(' ') || '-';
  if (record.kind === 'action') return [record.action, record.targetType, record.targetId].filter(Boolean).map(toText).join(' · ') || '-';
  return [record.name, record.message || record.route].filter(Boolean).map(toText).join(' · ') || '-';
};

export const getRecordStatus = (formatMessage, record) => {
  if (record.kind === 'api_call') return getEnum(formatMessage, 'outcome', record.outcome);
  if (record.kind === 'action') return getEnum(formatMessage, 'result', record.result);
  return getEnum(formatMessage, 'level', record.level);
};

const isPlain = value => !!value && typeof value === 'object' && !Array.isArray(value);
const pickPair = value => {
  if (Array.isArray(value) && value.length === 2) return value;
  if (!isPlain(value)) return null;
  const pair = [
    ['before', 'after'],
    ['from', 'to'],
    ['old', 'new']
  ].find(([a, b]) => (a in value || b in value) && Object.keys(value).every(key => key === a || key === b));
  return pair ? pair.map(key => value[key]) : null;
};

/** 变更内容转为逐字段对比；无法识别的结构返回 null，按原始数据展示 */
export const getChangeRows = changes => {
  if (!isPlain(changes) || Object.keys(changes).length === 0) return null;
  const whole = pickPair(changes);
  if (whole && whole.every(item => item == null || isPlain(item))) {
    const [before, after] = whole.map(item => item || {});
    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter(field => JSON.stringify(before[field]) !== JSON.stringify(after[field]))
      .map(field => ({ field, before: before[field], after: after[field] }));
  }
  const rows = Object.keys(changes).map(field => ({ field, pair: pickPair(changes[field]) }));
  return rows.every(row => row.pair) ? rows.map(({ field, pair }) => ({ field, before: pair[0], after: pair[1] })) : null;
};
