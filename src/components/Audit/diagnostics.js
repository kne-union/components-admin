import { DEFAULT_RANGE, RANGES, getCustomRange, getPresetRange, isBlank, toCompact, toText } from './utils';

const MINUTE = 60 * 1000;
const HOUR = RANGES['1h'];
const DAY = RANGES['24h'];
const MAX_DETAIL_SPAN = 30 * DAY;
const TRACE_PADDING = 10 * MINUTE;
export const TRACE_LOG_LIMIT = 100;
export const CONTEXT_SIZES = [10, 20, 50];

// ---------- 日志 ----------

/** 子串匹配的时间跨度是否超过 1 小时 */
export const isSubstringTooWide = (query, ranges) => {
  if (query.match !== 'substring') return false;
  const custom = getCustomRange(query);
  return (custom ? custom.to - custom.from : RANGES[getPresetRange(query, ranges)]) > HOUR;
};

/** 子串匹配最多查询 1 小时：自定义区间保留结束时间往前取 1 小时，预设区间改为近 1 小时 */
export const clampLogQuery = (query, ranges) => {
  if (!isSubstringTooWide(query, ranges)) return query;
  const custom = getCustomRange(query);
  const { range, from, to, ...rest } = query;
  return custom ? { ...rest, from: String(custom.to - HOUR), to: String(custom.to) } : { ...rest, range: '1h' };
};

/** 同一链路的日志查询条件：时间窗取链路前后各 10 分钟，没有任何时间线索时查近 24 小时 */
export const getTraceLogParams = ({ traceId, app, list, at }, now = Date.now()) => {
  const times = (list || []).map(item => Number(item.occurredAt)).filter(Number.isFinite);
  const anchor = Number(at) || 0;
  if (!times.length && !anchor) return toCompact({ traceId, app, from: now - DAY, to: now, limit: TRACE_LOG_LIMIT });
  const start = times.length ? Math.min(...times) : anchor;
  const end = times.length ? Math.max(...list.map(item => Number(item.occurredAt) + (Number(item.durationMs) || 0))) : anchor;
  return toCompact({
    traceId,
    app,
    from: Math.max(start, end - MAX_DETAIL_SPAN + 2 * TRACE_PADDING) - TRACE_PADDING,
    to: end + TRACE_PADDING,
    limit: TRACE_LOG_LIMIT
  });
};

export const sortByTime = list => [...(list || [])].sort((a, b) => a.occurredAt - b.occurredAt);

// ---------- 问题 ----------

export const ISSUE_FILTERS = ['keyword', 'status', 'errorType', 'regression', 'release', 'sort', 'app'];
export const ISSUE_BREAKDOWN = ['route', 'browser', 'os', 'deviceType', 'region'];

/** 当前状态之外可切换的状态 */
export const getIssueTargets = status => ['resolved', 'ignored', 'open'].filter(value => value !== status);

/** 默认近 24 小时内没有出现过的问题，打开时定位到最近一次出现的时间 */
export const getIssueRange = (lastSeenAt, now = Date.now()) => {
  const time = Number(lastSeenAt);
  if (!time || now - time < RANGES[DEFAULT_RANGE] - MINUTE) return {};
  const to = time + MINUTE;
  return { from: to - 7 * DAY, to };
};

const toArray = value => (Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : []);

export const formatFrame = frame => {
  const position = [frame.file, frame.line, frame.col]
    .filter(value => !isBlank(value))
    .map(toText)
    .join(':');
  return isBlank(frame.fn) ? position : `${toText(frame.fn)} (${position})`;
};

export const getCodeLines = frame => {
  const lines = frame.context?.lines;
  if (!Array.isArray(lines) || !lines.length) return [];
  const start = Number(frame.context.startLine) || 1;
  return lines.map((line, index) => ({
    number: start + index,
    code: line == null ? '' : String(line),
    active: start + index === Number(frame.line)
  }));
};

/** 拆出错误堆栈：mapped 时逐帧展示并可切回原始堆栈 */
export const getStackInfo = payload => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const frames = toArray(payload.frames).map((frame, index) => ({
    key: index,
    fn: isBlank(frame.fn) ? '' : toText(frame.fn),
    position: formatFrame({ ...frame, fn: null }),
    inApp: frame.inApp !== false,
    mapped: !!frame.mapped,
    lines: getCodeLines(frame)
  }));
  const mappedStack = isBlank(payload.mappedStack) ? '' : toText(payload.mappedStack);
  const stack = isBlank(payload.stack) ? '' : toText(payload.stack);
  if (!frames.length && !mappedStack && !stack) return null;
  return { frames, stack, mappedStack, mapped: !!mappedStack || frames.some(frame => frame.mapped) };
};

// ---------- 接口性能 ----------

export const API_SORTS = ['calls', 'errors', 'errorRate', 'slow', 'p50', 'p95', 'p99'];
export const API_FIELDS = ['app', 'env', 'route'];
export const API_KEYS = [...API_FIELDS, 'direction', 'sort'];
export const API_LIMIT = 100;

export const getApiDirection = query => (query.direction === 'outbound' ? 'outbound' : 'inbound');
export const getApiSort = query => (API_SORTS.includes(query.sort) ? query.sort : 'calls');

export const toApiParams = params => ({ ...params, direction: getApiDirection(params), sort: getApiSort(params), limit: API_LIMIT });

export const formatRate = value => (isBlank(value) || !Number.isFinite(Number(value)) ? '-' : `${Math.round(Number(value) * 10000) / 100}%`);

// ---------- Source Map ----------

const SCRIPT_PATTERN = /\.(m?js|cjs)$/i;

/** 由 map 文件名或脚本地址推断脚本路径 */
export const toScriptFile = name =>
  String(name || '')
    .trim()
    .replace(/^[a-z]+:\/\/[^/]+/i, '')
    .replace(/[?#].*$/, '')
    .replace(/^(\.\/|~\/|\/)+/, '')
    .replace(/\.gz$/i, '')
    .replace(/\.map$/i, '');

export const isScriptFile = value => SCRIPT_PATTERN.test(toScriptFile(value));

/** 两个脚本路径是否指向同一文件：与后端一致，按目录后缀匹配 */
export const isSameScript = (a, b) => {
  const [long, short] = [toScriptFile(a), toScriptFile(b)].sort((x, y) => y.length - x.length);
  return !!short && (long === short || long.endsWith(`/${short}`));
};

/** 由选中的文件得到待上传项；选择目录时去掉最外层目录名，并忽略不是脚本 map 的文件 */
export const toSourcemapFiles = (files, folder) =>
  Array.from(files)
    .map(file => ({ file, path: toScriptFile(folder ? (file.webkitRelativePath || file.name).replace(/^[^/]+\//, '') : file.name) }))
    .filter(({ file, path }) => !folder || (/\.map(\.gz)?$/i.test(file.name) && isScriptFile(path)));

/** 合并已上传版本与缺失脚本：有缺失的版本在前，按最近出错时间排序 */
export const groupReleases = (releases, missing) => {
  const groups = new Map();
  const get = name => {
    if (!groups.has(name)) groups.set(name, { name, uploaded: 0, missing: [], errors: 0, lastSeenAt: 0 });
    return groups.get(name);
  };
  (releases || []).forEach(item => (get(item.name || '').uploaded = Number(item.value) || 0));
  (missing || []).forEach(item => {
    const group = get(item.release || '');
    group.missing.push(item);
    group.errors += Number(item.count) || 0;
    group.lastSeenAt = Math.max(group.lastSeenAt, Number(item.lastSeenAt) || 0);
  });
  return [...groups.values()].sort((a, b) => b.lastSeenAt - a.lastSeenAt);
};

export const toBase64 = bytes => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

const readBytes = async blob => new Uint8Array(await blob.arrayBuffer());
const isGzip = bytes => bytes[0] === 0x1f && bytes[1] === 0x8b;
const fail = code => {
  throw Object.assign(new Error(code), { code });
};

const checkSourcemap = text => {
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    fail('SourcemapInvalid');
  }
  if (!json || (typeof json.mappings !== 'string' && !Array.isArray(json.sections))) fail('SourcemapInvalid');
};

/** 读取并编码 map 文件：优先 gzip + base64，浏览器不支持压缩时回退为原文 */
export const encodeSourcemap = async (file, maxBytes) => {
  const bytes = await readBytes(file);
  if (isGzip(bytes)) return { contentGzip: toBase64(bytes) };
  if (maxBytes > 0 && bytes.length > maxBytes) fail('SourcemapTooLarge');
  const text = new TextDecoder().decode(bytes);
  checkSourcemap(text);
  if (typeof CompressionStream === 'undefined') return { content: text };
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return { contentGzip: toBase64(await readBytes(await new Response(stream).blob())) };
  } catch (e) {
    return { content: text };
  }
};

/** 构建时批量上传的命令示例；密钥通过环境变量提供 */
export const getSourcemapCommand = (endpoint, app) =>
  `npx -p @kne/audit-browser kne-audit-sourcemap upload ./build \\\n  --endpoint ${endpoint} \\\n${app ? `  --app ${app} \\\n` : ''}  --release <version> \\\n  --inject --remove`;
