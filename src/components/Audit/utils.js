import dayjs from 'dayjs';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export const RANGES = { '1h': HOUR, '24h': DAY, '7d': 7 * DAY, '30d': 30 * DAY, '90d': 90 * DAY };
export const DEFAULT_RANGE = '24h';
export const RANGE_KEYS = ['range', 'from', 'to'];

/** 调用 API：业务码非 0 或请求异常时返回 ok=false，错误提示由宿主 ajax 统一处理 */
export const requestApi = async (ajax, api, options) => {
  if (!api) return { ok: false, data: null };
  try {
    const { data: resData } = await ajax(Object.assign({}, api, options));
    if (!resData || resData.code !== 0) {
      return { ok: false, data: null };
    }
    return { ok: true, data: resData.data };
  } catch (e) {
    return { ok: false, data: null };
  }
};

export const isBlank = value => value == null || value === '';

/** 上报内容统一转成纯文本 */
export const toText = value => {
  if (isBlank(value)) return '-';
  return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
};

export const toCompact = value => {
  const result = {};
  Object.keys(value || {}).forEach(key => {
    const item = typeof value[key] === 'string' ? value[key].trim() : value[key];
    if (!isBlank(item)) result[key] = item;
  });
  return result;
};

const toTimestamp = value => {
  const time = Number(value);
  return !isBlank(value) && Number.isFinite(time) && time > 0 && dayjs(time).isValid() ? time : null;
};

/** 从 URL 读取白名单内的筛选条件 */
export const readQuery = (searchParams, keys) => {
  const query = {};
  [...keys, ...RANGE_KEYS].forEach(key => {
    const value = searchParams.get(key);
    if (!isBlank(value)) query[key] = value;
  });
  return query;
};

export const toSearch = query => new URLSearchParams(toCompact(query)).toString();

export const getCustomRange = query => {
  const from = toTimestamp(query.from);
  const to = toTimestamp(query.to);
  return from && to && from < to ? { from, to } : null;
};

export const getPresetRange = (query, ranges = Object.keys(RANGES)) => (ranges.includes(query.range) ? query.range : DEFAULT_RANGE);

/** URL 条件 → 接口参数；相对时间在调用时换算成固定区间 */
export const toParams = (query, ranges, now = Date.now()) => {
  const { range, from, to, ...filters } = query;
  const time = getCustomRange(query) || { from: now - RANGES[getPresetRange(query, ranges)], to: now };
  return Object.assign({}, filters, time);
};

export const pickRange = ({ range, from, to }) => toCompact({ range, from, to });

export const buildPath = (baseUrl, path, query) => {
  const search = toSearch(query);
  return `${baseUrl || ''}${path}${search ? `?${search}` : ''}` || '/';
};

export const formatTime = value => (isBlank(value) ? '-' : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'));

export const formatAxisTime = (value, granularity) => dayjs(Number(value)).format(granularity === 'day' ? 'MM-DD' : 'MM-DD HH:mm');

export const formatNumber = value => (isBlank(value) ? '-' : Number(value).toLocaleString());

/** 与上一周期的变化率；没有可比数据时返回 null */
export const getDelta = (value, previous) => (Number(previous) > 0 && !isBlank(value) ? (Number(value) - Number(previous)) / Number(previous) : null);

export const formatClock = value => (isBlank(value) ? '-' : dayjs(Number(value)).format('HH:mm:ss.SSS'));

export const formatRatio = (value, total) => (total > 0 ? (Math.round((value / total) * 100) / 100).toLocaleString() : '-');

export const formatDuration = value => {
  if (isBlank(value)) return '-';
  const ms = Number(value);
  if (!Number.isFinite(ms)) return toText(value);
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60000) return `${Math.round(ms / 100) / 10} s`;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
};

export const formatBytes = value => {
  if (isBlank(value)) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = Number(value);
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  return `${index === 0 ? size : Math.round(size * 10) / 10} ${units[index]}`;
};

export const sumDropped = dropped => Object.values(dropped || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);

export const downloadCsv = (filename, content) => {
  const text = String(content || '');
  // 补 BOM，避免 Excel 打开中文乱码
  const blob = new Blob([text.startsWith('\ufeff') ? text : `\ufeff${text}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || 'audit.csv';
  anchor.click();
  URL.revokeObjectURL(url);
};
