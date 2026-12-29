import { splitRoute } from './components/statsData';
import { formatRate } from './diagnostics';
import { ENUMS, getEnum } from './schema';
import { RANGES, formatDuration, formatNumber, getCustomRange, isBlank, toCompact, toText } from './utils';

const MINUTE = 60 * 1000;
export const ALERT_FILTERS = ['status', 'severity', 'ruleId', 'app', 'env'];
export const RULE_FILTERS = ['app', 'alertType', 'enabled'];
export const ALERT_RANGES = ['1h', '24h', '7d', '30d', '90d'];
// 活跃告警可能早于近 24 小时，默认查看近 30 天
export const withAlertRange = query => (ALERT_RANGES.includes(query.range) || getCustomRange(query) ? query : { ...query, range: '30d' });

const NUMBERS = ['windowMinutes', 'minSamples', 'forTimes', 'silenceMinutes'];
const FALLBACK = { threshold: 1, windowMinutes: 5, minSamples: 0, forTimes: 1, silenceMinutes: 30, operator: 'gt' };
// /alert/options 不可用时仍按正确单位展示
const UNITS = { error_rate: 'ratio', api_error_rate: 'ratio', capacity: 'ratio', api_p95: 'ms', event_spike: 'multiple' };
const hasOwn = (target, key) => Object.prototype.hasOwnProperty.call(target, key);

export const unwrapValue = value => {
  const current = Array.isArray(value) ? value[0] : value;
  return current && typeof current === 'object' ? current.value : current;
};

const clean = value => String(unwrapValue(value) ?? '').trim();

export const normalizeOptions = data => ({
  types: (Array.isArray(data?.types) ? data.types : []).map(item => ({
    ...item,
    unit: item.unit || 'count',
    target: item.target || 'none',
    operators: Array.isArray(item.operators) && item.operators.length ? item.operators : ['gt'],
    defaults: Object.assign({}, FALLBACK, toCompact(item.defaults))
  })),
  channels: (Array.isArray(data?.channels) ? data.channels : []).filter(item => item && item.name)
});

export const findSpec = (options, type) => options?.types.find(item => item.type === unwrapValue(type)) || null;

export const getUnit = (options, type) => findSpec(options, type)?.unit || (hasOwn(UNITS, type) ? UNITS[type] : 'count');

export const formatAlertValue = (formatMessage, unit, value) => {
  if (isBlank(value)) return '-';
  if (!Number.isFinite(Number(value))) return toText(value);
  if (unit === 'ratio') return formatRate(value);
  if (unit === 'ms') return formatDuration(value);
  if (unit === 'multiple') return formatMessage({ id: 'AlertMultiple' }, { value: formatNumber(Math.round(value * 100) / 100) });
  return formatNumber(value);
};

/** 表单里比率按百分比填写 */
export const toInputThreshold = (unit, value) => (isBlank(value) ? undefined : unit === 'ratio' ? Math.round(value * 1e6) / 1e4 : Number(value));
export const fromInputThreshold = (unit, value) => (unit === 'ratio' ? Math.round(value * 1e4) / 1e6 : Number(value));

export const getConditionText = (formatMessage, options, rule) =>
  `${rule.operator === 'lt' ? '<' : '≥'} ${formatAlertValue(formatMessage, getUnit(options, rule.type), rule.threshold)}`;

export const getTargetGroup = target => ({ errorType: 'errorType', category: 'category', metric: 'alertMetric' })[target] || null;

const TARGETS = {
  error_rate: 'errorType',
  error_count: 'errorType',
  new_issue: 'errorType',
  regression: 'errorType',
  event_count: 'metric',
  event_spike: 'metric',
  capacity: 'category'
};
export const getTargetType = (options, type) => findSpec(options, type)?.target || (hasOwn(TARGETS, type) ? TARGETS[type] : null);
export const formatTarget = (formatMessage, options, rule) =>
  getEnum(formatMessage, getTargetGroup(getTargetType(options, rule.type)), rule.target).text;

export const formatChannelName = (formatMessage, name) => getEnum(formatMessage, 'alertChannel', name).text;

export const formatChannel = (formatMessage, channel) =>
  channel.name === channel.kind || !hasOwn(ENUMS.alertChannel, channel.kind)
    ? formatChannelName(formatMessage, channel.name)
    : `${toText(channel.name)} (${formatChannelName(formatMessage, channel.kind)})`;

export const splitRecipients = value => [
  ...new Set((Array.isArray(value) ? value : String(value || '').split(/[\s,;，；]+/)).map(item => String(item).trim()).filter(Boolean))
];

export const isValidEmails = value => splitRecipients(value).every(item => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(item));

export const MAX_RECIPIENTS = 20;
export const MAX_CHANNELS = 10;
export const isValidRecipients = value => {
  const list = splitRecipients(value);
  return list.length <= MAX_RECIPIENTS && list.every(item => item.length <= 128);
};

// 自定义通道名可能含特殊字符，表单字段按下标命名
export const recipientField = index => `recipients_${index}`;

export const getSelectedChannels = form => [].concat(form?.channels || []).map(unwrapValue);

/** 监控条件部分：切换类型时换成该类型的默认值 */
export const getSpecDefaults = spec => {
  if (!spec) return {};
  const { defaults } = spec;
  return {
    target: undefined,
    threshold: toInputThreshold(spec.unit, defaults.threshold),
    operator: spec.operators.includes(defaults.operator) ? defaults.operator : spec.operators[0],
    ...Object.fromEntries(NUMBERS.map(key => [key, defaults[key]]))
  };
};

// 每种类型使用独立的字段名，动态挂载的字段直接取到该类型的默认值
export const specField = (type, key) => `${key}__${type}`;
const CONDITION_KEYS = ['target', 'threshold', 'operator', ...NUMBERS];
const toSpecFields = (type, values) => Object.fromEntries(CONDITION_KEYS.map(key => [specField(type, key), values[key]]));
const fromSpecFields = form => {
  const type = unwrapValue(form.type);
  return Object.fromEntries(CONDITION_KEYS.map(key => [key, form[specField(type, key)]]));
};

export const toRuleForm = (rule, options, defaults = {}) => {
  const form = { channels: [], ...Object.fromEntries(options.channels.map((channel, index) => [recipientField(index), ''])) };
  options.types.forEach(spec => Object.assign(form, toSpecFields(spec.type, getSpecDefaults(spec))));
  if (!rule) {
    const spec = findSpec(options, defaults.type) || options.types[0];
    if (spec && spec.type === defaults.type && defaults.target) form[specField(spec.type, 'target')] = defaults.target;
    return {
      ...form,
      name: '',
      app: defaults.app,
      env: defaults.env || '',
      type: spec?.type,
      severity: 'warning',
      notifyRecovery: true,
      enabled: true
    };
  }
  const channels = Array.isArray(rule.channels) ? rule.channels : [];
  options.channels.forEach((channel, index) => {
    const used = channels.find(item => item.name === channel.name);
    if (used) form[recipientField(index)] = (used.to || []).join('\n');
  });
  return {
    ...form,
    name: rule.name,
    app: rule.app,
    env: rule.env || '',
    type: rule.type,
    severity: rule.severity,
    ...toSpecFields(rule.type, {
      target: rule.target || undefined,
      operator: rule.operator || 'gt',
      threshold: toInputThreshold(getUnit(options, rule.type), rule.threshold),
      ...Object.fromEntries(NUMBERS.map(key => [key, rule[key] ?? FALLBACK[key]]))
    }),
    notifyRecovery: !!rule.notifyRecovery,
    enabled: !!rule.enabled,
    channels: channels.map(item => item.name).filter(name => options.channels.some(channel => channel.name === name))
  };
};

export const toChannels = (form, options) => {
  const selected = getSelectedChannels(form);
  return options.channels.flatMap((channel, index) =>
    selected.includes(channel.name) ? [{ name: channel.name, to: channel.needsRecipients ? splitRecipients(form[recipientField(index)]) : [] }] : []
  );
};

export const hasMissingRecipients = (channels, options) =>
  channels.some(item => !item.to?.length && options.channels.find(channel => channel.name === item.name)?.needsRecipients);

/** 表单 → 提交内容；隐藏的字段取该类型的固定值 */
export const toRulePayload = (values, options, id) => {
  const form = { ...values, ...fromSpecFields(values) };
  const spec = findSpec(options, form.type);
  const operator = unwrapValue(form.operator);
  return {
    ...(id ? { id } : {}),
    ...(clean(form.app) ? { app: clean(form.app) } : {}),
    name: clean(form.name),
    env: clean(form.env) || null,
    type: spec.type,
    target: spec.target === 'none' ? null : clean(form.target) || null,
    severity: unwrapValue(form.severity),
    operator: spec.operators.includes(operator) ? operator : spec.operators[0],
    threshold: fromInputThreshold(spec.unit, form.threshold),
    ...Object.fromEntries(NUMBERS.map(key => [key, Math.round(Number(isBlank(form[key]) ? spec.defaults[key] : form[key]))])),
    ...(spec.usesSamples ? {} : { minSamples: spec.defaults.minSamples }),
    ...(spec.type === 'capacity' ? { windowMinutes: spec.defaults.windowMinutes } : {}),
    notifyRecovery: !!form.notifyRecovery,
    enabled: !!form.enabled,
    channels: toChannels(form, options)
  };
};

const EDITABLE = [
  'id',
  'app',
  'env',
  'name',
  'type',
  'target',
  'severity',
  ...NUMBERS,
  'operator',
  'threshold',
  'notifyRecovery',
  'enabled',
  'channels'
];
/** 只切换启停，其余保持原样 */
export const toTogglePayload = rule => ({ ...Object.fromEntries(EDITABLE.map(key => [key, rule[key]])), enabled: !rule.enabled });

export const isValidThreshold = (spec, operator, value) => {
  if (isBlank(value)) return true;
  const number = Number(value);
  if (spec.unit === 'ratio' && number > 100) return false;
  // 条件为“达到或超过”时阈值 0 恒成立
  return unwrapValue(operator) === 'lt' && spec.unit !== 'count' ? number >= 0 : number > 0;
};

/** 告警 → 排查入口，时间窗覆盖触发前后 */
export const getAlertLink = (alert, { app, hasFeature }, now = Date.now()) => {
  const firedAt = Number(alert.firedAt) || now;
  const to = Math.min(Math.max((Number(alert.resolvedAt) || now) + 5 * MINUTE, firedAt + MINUTE), Math.max(now, firedAt + MINUTE));
  const from = Math.max(firedAt - 60 * MINUTE, to - RANGES['7d']);
  const range = toCompact({ app, from, to });
  const scope = toCompact({ ...range, env: alert.env });
  const target = alert.target || undefined;
  const link = (path, query, feature) => (!feature || hasFeature(feature) ? { path, query: toCompact(query) } : null);
  const issueLink = extra => link('/issues', { ...range, ...extra }, 'issues');
  switch (alert.type) {
    case 'error_rate':
    case 'error_count':
      return issueLink({ errorType: target }) || link('/events', { ...scope, type: 'error', errorType: target });
    case 'new_issue':
      return issueLink({ errorType: target, sort: 'firstSeen' });
    case 'regression':
      return issueLink({ errorType: target, regression: 'true' });
    case 'api_error_rate':
    case 'api_p95': {
      const failed = alert.type === 'api_error_rate';
      return (
        link('/api-stats', { ...scope, route: target, sort: failed ? 'errorRate' : 'p95' }, 'apiStats') ||
        link('/api-calls', { ...scope, ...splitRoute(target), ...(failed ? { outcome: 'failed' } : { slow: 'true' }) })
      );
    }
    case 'event_count':
    case 'event_spike':
      if (target === 'api' || target === 'api_error') return link('/api-calls', { ...scope, outcome: target === 'api_error' ? 'failed' : undefined });
      if (target === 'error') return link('/events', { ...scope, type: 'error' });
      return link('/events', { ...scope, name: target === 'pv' ? 'pageview' : target });
    case 'log_keyword':
      return link('/logs', { ...scope, keyword: target }, 'logs');
    case 'dropped':
      return link('/settings', {});
    case 'capacity':
      return link('/settings', { tab: 'retention' });
    default:
      return null;
  }
};

/** 规则引用了当前已不可用的通道 */
export const getLostChannels = (rule, options) =>
  (rule?.channels || []).map(item => item.name).filter(name => !options.channels.some(channel => channel.name === name));

/** 告警持续时间，超过 1 小时按小时、天展示 */
export const formatAlertSpan = (alert, now = Date.now()) => {
  if (isBlank(alert.firedAt)) return '-';
  const span = Math.max(0, (Number(alert.resolvedAt) || now) - Number(alert.firedAt));
  const minutes = Math.floor(span / MINUTE);
  if (minutes < 60) return formatDuration(span);
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ${minutes % 60} min` : `${Math.floor(hours / 24)} d ${hours % 24} h`;
};

export const getAlertTitle = alert => toText(alert.title || alert.summary);

/** 从概览进入活跃告警列表，时间窗需覆盖已展示的最早一条 */
export const getActiveAlertsQuery = ({ app, env }, list, now = Date.now()) => {
  const oldest = Math.min(now, ...(list || []).map(item => Number(item.firedAt) || now));
  const range = ['30d', '90d'].find(key => now - oldest < RANGES[key]);
  return toCompact({ app, env, status: 'firing', ...(range ? { range } : { from: oldest - MINUTE, to: now }) });
};
