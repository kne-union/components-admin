import zhCN from './locale/zh-CN';
import getApis from '../Apis/getApis';
import auditMock, { auditCenterMock } from '../../mockPreset/audit';
import { FEATURES, loadFeatures, loadMenuProbe, loadProbe, readCachedCenter, readCachedFeatures, readFeatures } from './center';
import { CAPACITY, RETENTION, SWITCHES, getCapabilities, getCapacity, getConfigPatch, getSwitches, toFormData } from './config';
import { RECORD_RANGES, buildFilterList, fromFilterValue, needsFilterReplay, toFilterValue } from './filters';
import { getApiDrillQuery, getPageSpeed, splitFile } from './components/statsData';
import { ENUMS, KINDS, getKindOptions, getLinkPath, getLogText, getOptions, getTracePath, isAbnormal } from './schema';
import {
  API_FIELDS,
  API_SORTS,
  ISSUE_BREAKDOWN,
  ISSUE_FILTERS,
  clampLogQuery,
  encodeSourcemap,
  formatRate,
  getIssueRange,
  getIssueTargets,
  getStackInfo,
  getTraceLogParams,
  isScriptFile,
  isSubstringTooWide,
  toApiParams,
  toBase64,
  toScriptFile,
  toSourcemapFiles,
  isSameScript,
  groupReleases
} from './diagnostics';
import { findUserData } from './privacy';
import {
  ALERT_FILTERS,
  ALERT_RANGES,
  RULE_FILTERS,
  findSpec,
  formatAlertSpan,
  formatAlertValue,
  formatChannel,
  formatTarget,
  fromInputThreshold,
  getActiveAlertsQuery,
  getAlertLink,
  getConditionText,
  getLostChannels,
  hasMissingRecipients,
  isValidEmails,
  isValidRecipients,
  isValidThreshold,
  normalizeOptions,
  recipientField,
  specField,
  splitRecipients,
  toChannels,
  toInputThreshold,
  toRuleForm,
  toRulePayload,
  toTogglePayload,
  withAlertRange
} from './alertRules';

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const now = 1800000000000;
const formatMessage = ({ id }, values = {}) => zhCN[id].replace(/{(\w+)}/g, (_, key) => values[key]);
const api = url => ({ url, method: 'GET' });
const reply = data => async () => ({ data: { code: 0, data } });

describe('功能探测', () => {
  it('缺失或失败时视为不支持', async () => {
    expect(readFeatures({})).toEqual([]);
    expect(readFeatures({ features: ['alerts', 'unknown', 'logs'] })).toEqual(['logs', 'alerts']);
    expect(await loadProbe(reply({ center: false, features: ['logs'] }), api('/a'))).toEqual({ center: null, features: ['logs'], failed: false, timedOut: false });
    expect(await loadProbe(() => Promise.reject(new Error('404')), api('/a'))).toEqual({ center: null, features: [], failed: true, timedOut: false });
  });

  it('超时会中止底层请求', async () => {
    jest.useFakeTimers();
    try {
      let seen;
      const ajax = jest.fn(opts => {
        seen = opts;
        return new Promise(() => {});
      });
      const pending = loadProbe(ajax, api('/timeout'));
      await Promise.resolve();
      jest.advanceTimersByTime(8000);
      await expect(pending).resolves.toEqual({ center: null, features: [], failed: true, timedOut: true });
      expect(seen.signal.aborted).toBe(true);
      expect(seen.timeout).toBe(8000);
    } finally {
      jest.useRealTimers();
    }
  });

  it('缓存成功结果，失败后可重试', async () => {
    const target = api('/cached/app/list');
    const ajax = jest
      .fn()
      .mockRejectedValueOnce(new Error('x'))
      .mockImplementation(reply({ features: ['issues'] }));
    expect(await loadFeatures(ajax, target)).toEqual([]);
    expect(await loadFeatures(ajax, target)).toEqual(['issues']);
    await loadFeatures(ajax, target);
    expect(ajax).toHaveBeenCalledTimes(2);
    expect(readCachedFeatures(target)).toEqual(['issues']);
    expect(readCachedCenter(target)).toBe(false);
    expect(await loadFeatures(ajax, null)).toEqual([]);
  });

  it('菜单嗅探同时记下中心模式', async () => {
    const target = api('/center/app/list');
    const ajax = jest.fn().mockImplementation(reply({ center: true, features: ['logs'] }));
    expect(await loadMenuProbe(ajax, target)).toEqual({ features: ['logs'], center: true });
    expect(readCachedCenter(target)).toBe(true);
    expect(ajax).toHaveBeenCalledTimes(1);
  });
});

describe('日志', () => {
  it('子串匹配限制在 1 小时内', () => {
    const plain = { keyword: 'a', range: '7d' };
    expect(clampLogQuery(plain, RECORD_RANGES)).toBe(plain);
    expect(isSubstringTooWide({ match: 'substring' })).toBe(true);
    expect(clampLogQuery({ match: 'substring', range: '7d' })).toEqual({ match: 'substring', range: '1h' });
    expect(clampLogQuery({ match: 'substring', from: String(now - DAY), to: String(now) })).toEqual({
      match: 'substring',
      from: String(now - HOUR),
      to: String(now)
    });
    const narrow = { match: 'substring', from: String(now - HOUR), to: String(now) };
    expect(clampLogQuery(narrow)).toBe(narrow);
  });

  it('级别多选以逗号拼接', () => {
    const config = { formatMessage, multi: KINDS.log.multi, options: getKindOptions(formatMessage, 'log') };
    const value = toFilterValue({ ...config, query: { level: 'error,fatal' }, fields: ['level'] });
    expect(value[1].value.map(item => item.value)).toEqual(['error', 'fatal']);
    expect(fromFilterValue(value, ['level'], {}, true, config.multi)).toEqual({ level: 'error,fatal', range: '24h' });
    expect(fromFilterValue(value.filter(item => item.name !== 'range'), ['level'], { range: '24h', level: 'error,fatal' }, true, config.multi)).toEqual({
      level: 'error,fatal'
    });
    expect(fromFilterValue([], ['level'], { range: '7d' }, true, config.multi)).toEqual({});
    expect(toFilterValue({ ...config, query: {}, fields: ['level'] })[0]).toMatchObject({ name: 'range', value: { value: '24h' } });
    expect(needsFilterReplay(value.filter(item => item.name !== 'range'), toFilterValue({ ...config, query: { level: 'error,fatal' }, fields: ['level'] }))).toBe(true);
    expect(needsFilterReplay(value, toFilterValue({ ...config, query: { range: '24h', level: 'error,fatal' }, fields: ['level'] }))).toBe(false);
    const list = buildFilterList({ ...config, Filter: { fields: {} }, fields: ['level'] });
    expect(list[2].props.single).toBe(false);
    expect(getOptions(formatMessage, 'level')).toHaveLength(Object.keys(ENUMS.level).length);
  });

  it('没有时间条件的筛选', () => {
    const config = { formatMessage, fields: ['app'], timeless: true };
    expect(buildFilterList({ ...config, Filter: { fields: {} } }).map(item => item.props.name)).toEqual(['app']);
    expect(toFilterValue({ ...config, query: {} })).toEqual([]);
  });

  it('链路日志的时间窗并带上 app', () => {
    const list = [{ occurredAt: now }, { occurredAt: now + 1000, durationMs: 500 }];
    expect(getTraceLogParams({ traceId: 't', app: 'a', list })).toEqual({
      traceId: 't',
      app: 'a',
      from: now - 10 * MINUTE,
      to: now + 1500 + 10 * MINUTE,
      limit: 100
    });
    expect(getTraceLogParams({ traceId: 't', list: [], at: String(now) })).toMatchObject({ from: now - 10 * MINUTE });
    expect(getTraceLogParams({ traceId: 't', list: [] }, now)).toMatchObject({ from: now - DAY, to: now });
    expect(getTracePath({ kind: 'log', traceId: 't', occurredAt: now }, 'a').query).toEqual({ traceId: 't', app: 'a', at: now });
    expect(getTracePath({ kind: 'event', traceId: 't' }).query).toEqual({ traceId: 't' });
  });

  it('展示文本与异常判断', () => {
    expect(getLogText({ message: '<script>' })).toBe('<script>');
    expect(getLogText({ message: '', payload: { err: { message: 'boom' } } })).toBe('boom');
    expect(getLogText({})).toBe('-');
    expect(isAbnormal({ kind: 'log', level: 'fatal' })).toBe(true);
  });
});

describe('问题与堆栈', () => {
  it('状态切换与跳转', () => {
    expect(getIssueTargets('open')).toEqual(['resolved', 'ignored']);
    expect(getIssueTargets(undefined)).toHaveLength(3);
    expect(getLinkPath('issueId', 'i1')).toEqual({ path: '/issues/detail', query: { id: 'i1' } });
    expect(getIssueRange(now - HOUR, now)).toEqual({});
    expect(getIssueRange(now - 3 * DAY, now)).toEqual({ from: now - 10 * DAY + MINUTE, to: now - 3 * DAY + MINUTE });
  });

  it('解析还原后的帧与代码上下文', () => {
    const info = getStackInfo({
      stack: 'raw',
      mappedStack: 'mapped',
      frames: [
        { file: 'a.js', line: 10, col: 2, fn: 'f', inApp: true, mapped: true, context: { startLine: 9, lines: ['x', 'y'] } },
        { file: 'b.js', line: 1, inApp: false },
        null
      ]
    });
    expect(info.mapped).toBe(true);
    expect(info.frames).toHaveLength(2);
    expect(info.frames[0]).toMatchObject({ fn: 'f', position: 'a.js:10:2' });
    expect(info.frames[0].lines).toEqual([
      { number: 9, code: 'x', active: false },
      { number: 10, code: 'y', active: true }
    ]);
    expect(info.frames[1]).toMatchObject({ inApp: false, mapped: false, position: 'b.js:1' });
    expect(getStackInfo({ stack: 'raw' })).toMatchObject({ frames: [], mapped: false });
    expect(getStackInfo({ frames: 'bad' })).toBeNull();
    expect(getStackInfo(null)).toBeNull();
  });
});

describe('接口性能', () => {
  it('参数与下钻', () => {
    expect(toApiParams({ sort: 'x', direction: 'y' })).toMatchObject({ sort: 'calls', direction: 'inbound', limit: 100 });
    expect(getApiDrillQuery({ app: 'a' }, 'outbound', 'GET svc host/path', { slow: 'true' })).toEqual({
      app: 'a',
      direction: 'outbound',
      method: 'GET',
      route: 'svc host/path',
      slow: 'true'
    });
    expect(getApiDrillQuery({}, 'inbound')).toEqual({ direction: 'inbound' });
    expect(formatRate(0.01234)).toBe('1.23%');
    expect(formatRate(null)).toBe('-');
  });
});

describe('Source Map', () => {
  const fileOf = content => {
    const bytes = typeof content === 'string' ? Buffer.from(content) : Buffer.from(content);
    return { arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
  };
  const Decoder = global.TextDecoder;
  beforeAll(() => (global.TextDecoder = require('util').TextDecoder));
  afterAll(() => (global.TextDecoder = Decoder));

  it('推断脚本路径', () => {
    expect(toScriptFile('main.abc.js.map')).toBe('main.abc.js');
    expect(toScriptFile('~/static/js/a.js.map.gz')).toBe('static/js/a.js');
    expect(toScriptFile('https://cdn.example.com/static/a.mjs?v=1')).toBe('static/a.mjs');
    expect(isScriptFile('a.cjs')).toBe(true);
    expect(isScriptFile('a.css')).toBe(false);
  });

  it('编码与校验', async () => {
    const big = Buffer.alloc(100000, 7);
    expect(toBase64(new Uint8Array(big))).toBe(big.toString('base64'));
    expect(await encodeSourcemap(fileOf([0x1f, 0x8b, 8]))).toEqual({ contentGzip: 'H4sI' });
    await expect(encodeSourcemap(fileOf('{}'))).rejects.toMatchObject({ code: 'SourcemapInvalid' });
    await expect(encodeSourcemap(fileOf('nope'))).rejects.toMatchObject({ code: 'SourcemapInvalid' });
    await expect(encodeSourcemap(fileOf('{"mappings":""}'), 3)).rejects.toMatchObject({ code: 'SourcemapTooLarge' });
    const Stream = global.CompressionStream;
    global.CompressionStream = undefined;
    expect(await encodeSourcemap(fileOf('{"mappings":""}'))).toEqual({ content: '{"mappings":""}' });
    global.CompressionStream = Stream;
  });
});

describe('告警', () => {
  const options = normalizeOptions(auditMock.audit.alert.options.loader());
  const [rule] = auditMock.audit.alert.rule.list.loader({ params: {} }).pageData;

  it('比率与百分比互换', () => {
    expect(toInputThreshold('ratio', 0.07)).toBe(7);
    expect(fromInputThreshold('ratio', 7)).toBe(0.07);
    expect(toInputThreshold('ms', 2000)).toBe(2000);
    expect(formatAlertValue(formatMessage, 'ratio', 0.125)).toBe('12.5%');
    expect(formatAlertValue(formatMessage, 'count', null)).toBe('-');
    expect(getConditionText(formatMessage, null, { type: 'api_p95', operator: 'gt', threshold: 500 })).toBe('≥ 500 ms');
    expect(formatTarget(formatMessage, null, { type: 'capacity', target: 'log' })).toBe(zhCN.Enum_category_log);
    expect(isValidThreshold({ unit: 'ratio' }, 'gt', 101)).toBe(false);
    expect(isValidThreshold({ unit: 'count' }, 'lt', 0)).toBe(false);
    expect(isValidThreshold({ unit: 'count' }, 'lt', 1)).toBe(true);
  });

  it('已有规则往返转换保持不变', () => {
    const form = toRuleForm(rule, options);
    expect(form[specField(rule.type, 'threshold')]).toBe(10);
    expect({ ...toTogglePayload(rule), enabled: rule.enabled }).toEqual(toRulePayload(form, options, rule.id));
  });

  it('切换类型时使用该类型的默认值', () => {
    const form = toRuleForm(null, options, { type: 'api_p95', target: 'GET /x', app: 'a' });
    expect(toRulePayload(form, options)).toMatchObject({ app: 'a', type: 'api_p95', target: 'GET /x', threshold: 2000, env: null, channels: [] });
    const payload = toRulePayload({ ...form, type: 'dropped', [specField('dropped', 'operator')]: 'lt' }, options);
    expect(payload).toMatchObject({
      type: 'dropped',
      target: null,
      operator: 'gt',
      threshold: findSpec(options, 'dropped').defaults.threshold,
      minSamples: 0
    });
    expect(normalizeOptions(null)).toEqual({ types: [], channels: [] });
  });

  it('通道与接收人', () => {
    expect(splitRecipients('a@x.com, b@x.com；\na@x.com')).toEqual(['a@x.com', 'b@x.com']);
    expect(isValidEmails('a@x.com bad')).toBe(false);
    expect(isValidRecipients(Array.from({ length: 21 }, (_, i) => `${i}`))).toBe(false);
    const channels = toChannels({ channels: ['webhook', 'email'], [recipientField(0)]: '' }, options);
    expect(channels).toEqual([
      { name: 'email', to: [] },
      { name: 'webhook', to: [] }
    ]);
    expect(hasMissingRecipients(channels, options)).toBe(true);
    expect(getLostChannels({ channels: [{ name: 'gone' }, { name: 'email' }] }, options)).toEqual(['gone']);
    expect(formatChannel(formatMessage, { name: 'oncall', kind: 'custom' })).toBe('oncall');
  });

  it('排查链接与时间范围', () => {
    const on = { app: 'a', hasFeature: () => true };
    const off = { hasFeature: () => false };
    const alert = { type: 'api_error_rate', target: 'POST /pay', firedAt: now - HOUR, resolvedAt: null };
    expect(getAlertLink(alert, on, now)).toEqual({
      path: '/api-stats',
      query: { app: 'a', from: now - 2 * HOUR, to: now, route: 'POST /pay', sort: 'errorRate' }
    });
    expect(getAlertLink(alert, off, now).query).toMatchObject({ method: 'POST', route: '/pay', outcome: 'failed' });
    expect(getAlertLink({ ...alert, type: 'new_issue' }, off, now)).toBeNull();
    expect(getAlertLink({ ...alert, firedAt: now - 30 * DAY }, on, now).query.from).toBe(now - 7 * DAY);
    expect(withAlertRange({})).toEqual({ range: '30d' });
    expect(withAlertRange({ range: '1h' })).toEqual({ range: '1h' });
    expect(getActiveAlertsQuery({ app: 'a' }, [{ firedAt: now - 40 * DAY }], now)).toEqual({ app: 'a', status: 'firing', range: '90d' });
    expect(formatAlertSpan({ firedAt: now - 90 * MINUTE }, now)).toBe('1 h 30 min');
  });
});

describe('配置与文案', () => {
  it('可选配置与规划中的能力', () => {
    expect(getSwitches({})).not.toContain('logEnabled');
    expect(getSwitches({ logEnabled: false })).toContain('logEnabled');
    expect(getCapacity({})).toEqual(['body', 'light', 'rollup']);
    expect(getCapacity({ capacityMB: { log: 1, perf: 1 } }, { usage: [{ category: 'sourcemap' }] })).toEqual(CAPACITY);
    expect(getCapabilities({ replay: false })).toContain('replay');
    expect(getCapabilities({ issues: true, planned: ['replay'] })).toEqual(['body', 'storage', 'issues', 'logs', 'alerts', 'sourcemap']);
    const config = { logEnabled: true, retentionDays: { log: 7 } };
    expect(getConfigPatch(config, { ...toFormData(config), logEnabled: false, retentionDays_log: 3 })).toEqual({
      logEnabled: false,
      retentionDays: { log: 3 }
    });
  });

  it('动态文案齐全', () => {
    const keys = [
      ...[
        ...ISSUE_FILTERS,
        ...ALERT_FILTERS,
        ...RULE_FILTERS,
        ...API_FIELDS,
        ...API_SORTS,
        'recent',
        'culprit',
        'windowMinutes',
        'minSamples',
        'forTimes',
        'silenceMinutes',
        'resolvedAt',
        'firedAt',
        'notifiedAt',
        'firstRelease',
        'resolvedRelease',
        'fingerprint'
      ].map(k => `F_${k}`),
      ...getIssueTargets().map(k => `IssueTo_${k}`),
      ...ISSUE_BREAKDOWN.map(k => `Dimension_${k}`),
      ...ALERT_RANGES.map(k => `Range_${k}`),
      ...Object.keys(ENUMS.alertType).map(k => `AlertHint_${k}`),
      ...Object.keys(ENUMS.callDirection).map(k => `ApiRoutes_${k}`),
      ...['errorType', 'route', 'metric', 'keyword', 'category'].flatMap(k => [`AlertTarget_${k}`, `AlertTargetTip_${k}`]),
      ...['ratio', 'count', 'ms', 'multiple'].map(k => `AlertUnit_${k}`),
      ...['history', 'rules'].map(k => `AlertView_${k}`),
      ...SWITCHES.flatMap(k => [`CfgDesc_${k}`, `TurnOff_${k}`]),
      ...RETENTION.map(k => `CfgDesc_retentionDays_${k}`),
      ...CAPACITY.map(k => `CapacityDesc_${k}`),
      ...getCapabilities({ issues: true }).map(k => `Cap_${k}`),
      'SettingTab_sourcemap',
      'Granularity_minute'
    ];
    expect(keys.filter(key => !zhCN[key])).toEqual([]);
  });

  it('新增接口都有 mock', () => {
    const paths = group => Object.keys(group).flatMap(key => (group[key].method ? [key] : paths(group[key]).map(sub => `${key}.${sub}`)));
    const get = (group, path) => path.split('.').reduce((target, key) => target?.[key], group);
    const { app, ...apis } = getApis().audit;
    expect(paths(apis).filter(path => !get(auditMock.audit, path)?.loader)).toEqual([]);
    expect(getApis().audit.apiStats.url).toBe('/api/v1/audit/analytics/api');
    expect(readFeatures(auditCenterMock.audit.app.list.loader())).toEqual(FEATURES);

    const range = { from: Date.now() - DAY, to: Date.now() };
    const { issue, log, apiStats, overview, alert } = auditMock.audit;
    expect(() => auditCenterMock.audit.log.list.loader({ params: range })).toThrow();
    const [first] = issue.list.loader({ params: { ...range, status: 'open' } }).pageData;
    expect(issue.detail.loader({ params: { ...range, id: first.id } }).latest.issueId).toBe(first.id);
    issue.status.loader({ data: { ids: [first.id], status: 'resolved' } });
    expect(issue.detail.loader({ params: { id: first.id } }).status).toBe('resolved');
    const [entry] = log.list.loader({ params: { ...range, level: 'error,fatal' } }).pageData;
    expect(log.context.loader({ params: { id: entry.id, size: 5 } }).before).toHaveLength(5);
    expect(apiStats.loader({ params: { ...range, direction: 'outbound' } }).routes.length).toBeGreaterThan(0);
    expect(overview.loader({ params: range }).activeAlertCount).toBe(alert.list.loader({ params: { status: 'firing' } }).pageData.length);
    expect(overview.loader({ params: range }).frontend.calls).toBeGreaterThan(0);
    expect(overview.loader({ params: range }).frontend.pages.domReady).toBeGreaterThan(0);
    expect(overview.loader({ params: range }).frontend.trend).toHaveLength(overview.loader({ params: range }).trend.length);
  });
});

it('示例引用的数据存在', () => {
  const { issue, alert } = auditMock.audit;
  expect(issue.detail.loader({ params: { id: 'issue1' } }).latest.payload.frames.length).toBeGreaterThan(0);
  expect(alert.detail.loader({ params: { id: 'alert1-0' } }).status).toBe('firing');
});

describe('前端性能', () => {
  it('按用户看到内容的时间给出结论与原因', () => {
    expect(getPageSpeed({ ttfb: 200, fcp: 900, lcp: 2500 })).toMatchObject({ level: 'good', cause: null });
    expect(getPageSpeed({ ttfb: 200, fcp: 900, lcp: 3100 })).toMatchObject({ level: 'fair', cause: 'files' });
    expect(getPageSpeed({ ttfb: 2000, fcp: 3500, lcp: null })).toMatchObject({ level: 'poor', cause: 'server' });
    expect(getPageSpeed({ load: 900, fcp: null })).toEqual({ stages: [{ key: 'load', value: 900, target: undefined, level: null }], level: null, cause: null });
    expect(getPageSpeed(undefined).stages).toEqual([]);
  });

  it('拆分文件名与位置', () => {
    expect(splitFile('https://cdn.example.com/a/b/app.js')).toEqual({ name: 'app.js', place: 'cdn.example.com/a/b/' });
    expect(splitFile('/index.html')).toEqual({ name: 'index.html', place: '/' });
    expect(splitFile('GET /*')).toEqual({ name: 'GET /*', place: '' });
    expect(splitFile('/')).toEqual({ name: '/', place: '' });
  });
});

describe('Source Map 批量上传', () => {
  const file = (name, path) => ({ name, webkitRelativePath: path || '' });

  it('识别脚本路径并忽略无关文件', () => {
    const list = [file('main.js.map', 'build/static/js/main.js.map'), file('a.css.map', 'build/a.css.map'), file('main.js', 'build/main.js')];
    expect(toSourcemapFiles(list, true).map(item => item.path)).toEqual(['static/js/main.js']);
    expect(toSourcemapFiles([file('x.map')], false).map(item => item.path)).toEqual(['x']);
  });

  it('按目录后缀匹配脚本', () => {
    expect(isSameScript('static/js/main.js', 'https://cdn.example.com/app/static/js/main.js?v=1')).toBe(true);
    expect(isSameScript('ain.js', 'main.js')).toBe(false);
    expect(isSameScript('', 'main.js')).toBe(false);
  });

  it('合并版本，缺失的排在前面', () => {
    const groups = groupReleases(
      [
        { name: '2.0', value: 3 },
        { name: '1.0', value: 1 }
      ],
      [
        { release: '1.0', file: 'a.js', count: 2, lastSeenAt: 5 },
        { release: null, file: 'b.js', count: 1, lastSeenAt: 9 }
      ]
    );
    expect(groups.map(item => [item.name, item.uploaded, item.missing.length, item.errors])).toEqual([
      ['', 0, 1, 1],
      ['1.0', 1, 1, 2],
      ['2.0', 3, 0, 0]
    ]);
  });
});

describe('查找用户数据', () => {
  const apis = { session: { list: { url: 's' } }, event: { list: { url: 'e' } }, apiCall: { list: { url: 'a' } } };

  it('按身份类型汇总，访客不查接口调用', async () => {
    const calls = [];
    const ajax = async ({ url, params }) => {
      calls.push(`${url}:${params.actorId ? 'actor' : 'visitor'}`);
      return { data: { code: 0, data: params.actorId ? { pageData: [{ occurredAt: 7 }], nextCursor: url === 'e' ? 'n' : null } : { pageData: [] } } };
    };
    const { matches, failed } = await findUserData({ apis, ajax, value: 'u1' });
    expect(failed).toBe(false);
    expect(calls).not.toContain('a:visitor');
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ field: 'actorId', lastAt: 7 });
    expect(matches[0].counts.find(item => item.kind === 'event').more).toBe(true);
  });

  it('查询失败时不当作没有数据', async () => {
    const result = await findUserData({ apis, ajax: async () => ({ data: { code: 1 } }), value: 'u1' });
    expect(result).toEqual({ matches: [], failed: true });
  });
});
