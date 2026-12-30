import dayjs from 'dayjs';
import { RECORD_RANGES } from '../filters';
import { getCustomRange, getDelta, getPresetRange, sumDropped } from '../utils';

export const STATS_RANGES = ['1h', '24h', '7d', '30d', '90d'];
export const STATS_FIELDS = ['app', 'env'];
const MAX_DETAIL_SPAN = 30 * 24 * 3600 * 1000;
const ERROR_RATE = { warn: 0.01, danger: 0.05 };
const SLOW_RATE = 0.05;
const ERROR_GROWTH = 0.5;
const ERROR_MIN = 10;

export const rate = (value, total) => (Number(total) > 0 ? (Number(value) || 0) / Number(total) : null);

/** 统计时间范围 → 明细页时间条件；明细最多查询 30 天，超出时取最近 30 天 */
export const getDrillQuery = (query, params) => {
  const scope = { app: query.app, env: query.env };
  const range = getPresetRange(query, STATS_RANGES);
  if (!getCustomRange(query) && RECORD_RANGES.includes(range)) return { ...scope, range };
  return { ...scope, from: Math.max(params.from, params.to - MAX_DETAIL_SPAN), to: params.to };
};

/** `GET /path` → 接口调用列表条件 */
export const splitRoute = name => {
  const index = String(name || '').indexOf(' ');
  return index > 0 ? { method: name.slice(0, index), route: name.slice(index + 1) } : { route: name };
};

/** 写入受阻，当前数据正在丢失 */
export const isBlocked = health => {
  const data = health || {};
  return data.status !== 'ready' || !!data.error || !!data.breakerOpen || (data.paused || []).length > 0;
};

export const isHealthy = health => {
  const data = health || {};
  return !isBlocked(data) && !sumDropped(data.dropped) && !data.failed;
};

/** 从统计结果中挑出需要处理的问题，level 决定颜色与顺序 */
export const getAttentions = data => {
  const list = [];
  // 丢弃与失败为累计值，只说明曾有缺失，不等同于当前异常
  if (data.health && isBlocked(data.health)) list.push({ key: 'health', level: 'danger' });
  else if (data.health && !isHealthy(data.health)) {
    list.push({ key: 'lost', level: 'warn', count: sumDropped(data.health.dropped) + (Number(data.health.failed) || 0) });
  }
  const errorRate = rate(data.apiErrors, data.apiCalls);
  if (errorRate > ERROR_RATE.warn) {
    list.push({ key: 'errorRate', level: errorRate > ERROR_RATE.danger ? 'danger' : 'warn', value: errorRate, count: data.apiErrors });
  }
  const top = data.apis?.errors?.[0];
  if (top && rate(top.errors, top.calls) > ERROR_RATE.warn) {
    const value = rate(top.errors, top.calls);
    list.push({ key: 'topApi', level: value > ERROR_RATE.danger ? 'danger' : 'warn', value, count: top.errors, calls: top.calls, route: top.route });
  }
  const growth = getDelta(data.errors, data.previous?.errors);
  if (growth > ERROR_GROWTH && data.errors >= ERROR_MIN) list.push({ key: 'errorGrowth', level: 'warn', value: growth, count: data.errors });
  const slowRate = rate(data.apiSlow, data.apiCalls);
  if (slowRate > SLOW_RATE) list.push({ key: 'slow', level: 'warn', value: slowRate, count: data.apiSlow });
  return list.sort((a, b) => (a.level === b.level ? 0 : a.level === 'danger' ? -1 : 1));
};

export const formatCaption = ({ from, to, granularity }) => {
  const format = granularity === 'day' ? 'YYYY-MM-DD' : 'MM-DD HH:mm';
  return `${dayjs(Number(from)).format(format)} ~ ${dayjs(Number(to)).format(format)}`;
};

/** 接口性能下钻到调用明细：去掉首个单词作为 route，并保持方向一致 */
export const getApiDrillQuery = (drill, direction, route, extra) => ({
  ...drill,
  direction,
  ...(route ? splitRoute(route) : {}),
  ...extra
});

/** 页面打开的各个阶段；limits 为 [良好上限, 较慢下限]，没有通用标准的阶段不评价 */
const PAGE_STAGES = [
  { key: 'ttfb', limits: [800, 1800] },
  { key: 'fcp', limits: [1800, 3000] },
  { key: 'domReady' },
  { key: 'lcp', limits: [2500, 4000] },
  { key: 'load' }
];
const LEVELS = ['good', 'fair', 'poor'];

/** 页面打开速度：以用户能看到内容的两个阶段定结论，服务器响应慢时指明原因 */
export const getPageSpeed = pages => {
  const stages = PAGE_STAGES.filter(({ key }) => pages?.[key] != null).map(({ key, limits }) => {
    const value = Number(pages[key]);
    return { key, value, target: limits?.[0], level: limits ? LEVELS[value <= limits[0] ? 0 : value <= limits[1] ? 1 : 2] : null };
  });
  const seen = stages.filter(({ key }) => key === 'fcp' || key === 'lcp');
  const level = seen.length ? LEVELS[Math.max(...seen.map(item => LEVELS.indexOf(item.level)))] : null;
  const server = stages.find(({ key }) => key === 'ttfb');
  const cause = !level || level === 'good' ? null : server && server.level !== 'good' ? 'server' : 'files';
  return { stages, level, cause };
};

/** 资源地址 → 文件名与所在位置；不是文件地址时原样返回 */
export const splitFile = route => {
  const match = /^(?:https?:\/\/([^/]+))?(\/(?:.*\/)?)([^/]+)$/.exec(String(route || ''));
  return match ? { name: match[3], place: `${match[1] || ''}${match[2]}` } : { name: String(route || ''), place: '' };
};
