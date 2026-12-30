import isEqual from 'lodash/isEqual';
import { isBlank } from './utils';

export const SWITCHES = ['enabled', 'bodyEnabled', 'clientEnabled', 'logEnabled'];
export const RATES = ['apiSampleRate', 'clientSampleRate', 'perfSampleRate'];
export const LISTS = ['excludeRoutes', 'countOnlyRoutes', 'ignoredRoutes', 'redactKeys'];
export const RETENTION = [
  'body',
  'bodyError',
  'log',
  'logError',
  'apiCall',
  'apiCallKept',
  'event',
  'perfEvent',
  'action',
  'session',
  'issue',
  'alert',
  'sourcemap',
  'rollup',
  'minute'
];
const BASE_CAPACITY = ['body', 'light', 'rollup'];
export const CAPACITY = [...BASE_CAPACITY, 'perf', 'log', 'sourcemap'];
const CAPABILITIES = ['body', 'storage', 'issues', 'logs', 'alerts', 'sourcemap', 'replay'];
// 后加入的配置项仅在后端返回时展示
// 后加入的配置项仅在后端返回时展示
const OPTIONAL = ['logEnabled', 'issues', 'perfSampleRate', 'perfEvent'];

const GROUPS = { retentionDays: RETENTION, capacityMB: CAPACITY };

export const getSwitches = (config = {}) => SWITCHES.filter(key => !OPTIONAL.includes(key) || typeof config[key] === 'boolean');

export const getCapacity = (config = {}, storage = {}) =>
  CAPACITY.filter(
    key => BASE_CAPACITY.includes(key) || !isBlank(config.capacityMB?.[key]) || (storage.usage || []).some(item => item.category === key)
  );

/** 规划中的能力不展示 */
export const getCapabilities = (capabilities = {}) => {
  const planned = Array.isArray(capabilities.planned) ? capabilities.planned : [];
  return CAPABILITIES.filter(key => !planned.includes(key) && (!OPTIONAL.includes(key) || key in capabilities));
};

export const groupField = (group, key) => `${group}_${key}`;

const readList = value =>
  (Array.isArray(value) ? value : String(value || '').split(/\s+/))
    .map(item => (item && typeof item === 'object' ? item.value : item))
    .map(item => String(item ?? '').trim())
    .filter(Boolean);

const toNumber = value => (isBlank(value) ? undefined : Number(value));

/** 表单使用平铺字段；列表按表单项编辑 */
export const toFormData = (config = {}) => {
  const data = { slowThresholdMs: config.slowThresholdMs };
  SWITCHES.forEach(key => (data[key] = !!config[key]));
  RATES.forEach(key => (data[key] = config[key]));
  LISTS.forEach(key => (data[key] = (config[key] || []).map(value => ({ value }))));
  Object.keys(GROUPS).forEach(group => GROUPS[group].forEach(key => (data[groupField(group, key)] = config[group]?.[key])));
  return data;
};

/** 只提交有变化的配置 */
export const getConfigPatch = (config = {}, form = {}) => {
  const patch = {};
  const put = (key, value, prev = config[key]) => {
    if (value !== undefined && !isEqual(value, prev)) patch[key] = value;
  };
  SWITCHES.forEach(key => put(key, !!form[key], !!config[key]));
  [...RATES, 'slowThresholdMs'].forEach(key => put(key, toNumber(form[key])));
  LISTS.forEach(key => {
    if (key in form) put(key, readList(form[key]), config[key] || []);
  });
  Object.keys(GROUPS).forEach(group => {
    const prev = config[group] || {};
    GROUPS[group].forEach(key => {
      const value = toNumber(form[groupField(group, key)]);
      if (value !== undefined && value !== prev[key]) patch[group] = { ...patch[group], [key]: value };
    });
  });
  return patch;
};
