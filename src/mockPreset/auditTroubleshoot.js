const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MB = 1024 * 1024;

export const FEATURES = ['logs', 'issues', 'sourcemap', 'apiStats', 'alerts'];

const copy = value => JSON.parse(JSON.stringify(value));
const routeOf = call => `${call.method} ${call.route}`;

/** 为失败的入站调用补一条下游调用 */
export const withOutbound = apiCalls =>
  apiCalls.flatMap((call, i) =>
    i % 2 === 0
      ? [call]
      : [
          call,
          {
            ...call,
            id: `o${call.id}`,
            eventId: `o-${call.eventId}`,
            occurredAt: call.occurredAt + 10,
            direction: 'outbound',
            method: 'POST',
            route: 'payment pay.example.com/v2/charge',
            path: '/v2/charge',
            durationMs: Math.round(call.durationMs * 0.8),
            slow: call.durationMs * 0.8 > 1000
          }
        ]
  );

// ---------- 问题 ----------

const SCRIPT = 'https://shop.example.com/static/js/checkout.3f9a1c.js';
const frameStack = (title, frames) => [title, ...frames.map(f => `    at ${f.fn} (${f.file}:${f.line}:${f.col})`)].join('\n');

const payFrames = [
  {
    file: 'src/checkout/pay.js',
    line: 42,
    col: 18,
    fn: 'confirmPayment',
    inApp: true,
    mapped: true,
    context: {
      startLine: 39,
      lines: [
        'async function confirmPayment(orderId) {',
        '  const { data } = await request(`/order/pay`, { orderId });',
        '  const { result } = data;',
        '  if (result.status === "paid") {',
        '    redirect(`/orders/detail`);',
        '  }'
      ]
    }
  },
  {
    file: 'src/checkout/CheckoutForm.js',
    line: 88,
    col: 7,
    fn: 'onSubmit',
    inApp: true,
    mapped: true,
    context: { startLine: 87, lines: ['const onSubmit = async () => {', '  await confirmPayment(order.id);', '};'] }
  },
  { file: 'node_modules/react-dom/cjs/react-dom.production.js', line: 5102, col: 9, fn: 'dispatchEvent', inApp: false, mapped: true },
  { file: 'https://cdn.example.com/sdk/tracker.js', line: 1, col: 20431, fn: 'wrap', inApp: false, mapped: false }
];

const payTitle = "TypeError: Cannot read properties of undefined (reading 'status')";
const TEMPLATES = [
  {
    errorType: 'js',
    name: 'TypeError',
    message: "Cannot read properties of undefined (reading 'status')",
    culprit: 'confirmPayment (src/checkout/pay.js)',
    status: 'open',
    regression: true,
    count: 1284,
    age: 18,
    payload: {
      source: SCRIPT,
      lineno: 1,
      colno: 48213,
      stack: `${payTitle}\n    at Xe (${SCRIPT}:1:48213)\n    at onSubmit (${SCRIPT}:1:50122)\n    at Ne (${SCRIPT}:1:120844)`,
      mappedStack: frameStack(payTitle, payFrames),
      frames: payFrames
    }
  },
  {
    errorType: 'react',
    name: 'RangeError',
    message: 'Maximum call stack size exceeded',
    culprit: 'PriceSummary (main.81bc2d.js)',
    status: 'open',
    count: 356,
    age: 1,
    payload: {
      source: 'https://shop.example.com/static/js/main.81bc2d.js',
      stack:
        'RangeError: Maximum call stack size exceeded\n    at t (https://shop.example.com/static/js/main.81bc2d.js:2:9931)\n    at n (https://shop.example.com/static/js/main.81bc2d.js:2:10422)',
      mappedStack: null,
      frames: [
        { file: 'https://shop.example.com/static/js/main.81bc2d.js', line: 2, col: 9931, fn: 't', inApp: true, mapped: false },
        { file: 'https://shop.example.com/static/js/main.81bc2d.js', line: 2, col: 10422, fn: 'n', inApp: true, mapped: false }
      ],
      componentStack: '\n    at PriceSummary\n    at CartPanel\n    at App'
    }
  },
  {
    errorType: 'server',
    name: 'PaymentGatewayError',
    message: 'upstream timeout after 2000ms',
    culprit: 'charge (libs/payment/client.js)',
    status: 'open',
    count: 742,
    age: 9,
    payload: {
      stack:
        'PaymentGatewayError: upstream timeout after 2000ms\n    at charge (libs/payment/client.js:77:11)\n    at Object.pay (libs/order/service.js:203:20)',
      mappedStack: null,
      frames: [
        { file: 'libs/payment/client.js', line: 77, col: 11, fn: 'charge', inApp: true, mapped: false },
        { file: 'libs/order/service.js', line: 203, col: 20, fn: 'pay', inApp: true, mapped: false }
      ]
    }
  },
  {
    errorType: 'resource',
    name: 'ResourceError',
    message: 'Failed to load https://img.example.com/banner/<img>.png',
    culprit: '/home',
    status: 'ignored',
    count: 5210,
    age: 40,
    payload: { source: 'https://img.example.com/banner/<img>.png' }
  },
  {
    errorType: 'promise',
    name: 'Error',
    message: 'Coupon expired',
    culprit: 'src/cart/coupon.js',
    status: 'resolved',
    count: 96,
    age: 12,
    payload: { stack: 'Error: Coupon expired\n    at apply (src/cart/coupon.js:31:9)' }
  },
  {
    errorType: 'crash',
    name: 'WorkerExit',
    message: 'worker exited with code 134',
    culprit: 'libs/report/export.js',
    status: 'open',
    count: 4,
    age: 10,
    idle: 6,
    payload: {}
  }
];

/** 把错误事件归入问题，并补充其他类型的错误 */
export const withIssues = (events, now) => {
  const seeds = events.filter(item => item.type === 'error');
  const list = events.map(item => ({ ...item }));
  events
    .filter(item => item.app === 'storefront' && item.type === 'track')
    .slice(0, 12)
    .forEach((item, i) => {
      const { errorType, name, message, payload } = TEMPLATES[1 + (i % 4)];
      list.push({
        ...item,
        id: `more${i}`,
        eventId: `more-${i}`,
        occurredAt: item.occurredAt + 1000,
        type: 'error',
        level: 'error',
        errorType,
        name,
        message,
        payload
      });
    });
  const issues = [];
  const extra = seeds.length ? [...new Set(list.map(item => item.app))] : [];
  extra.forEach((app, a) => {
    const prefix = a ? `x${a}` : '';
    const sample = list.find(item => item.app === app);
    TEMPLATES.forEach(({ payload, age, idle = 0, ...template }, t) => {
      if (a && t > 1) return;
      const id = `${prefix}issue${t + 1}`;
      const title = `${template.name}: ${template.message}`;
      const own = list.filter(item => item.app === app && item.type === 'error' && item.name === template.name);
      if (a && !own.length) {
        const item = {
          ...sample,
          id: `${id}e`,
          eventId: `${id}e`,
          type: 'error',
          level: 'error',
          errorType: template.errorType,
          name: template.name,
          message: template.message
        };
        list.push(item);
        own.push(item);
      }
      own.forEach(item => Object.assign(item, { issueId: id, payload: { errorType: template.errorType, message: template.message, ...payload } }));
      const lastSeenAt = own.length ? Math.max(...own.map(item => item.occurredAt)) : now - idle * DAY;
      const firstSeenAt = Math.min(now - age * DAY, ...own.map(item => item.occurredAt));
      const resolved = template.status === 'resolved';
      issues.push({
        id,
        app,
        env: sample.env,
        fingerprint: `9c1f${t}a7e${a}0d4b2c6e`,
        title,
        regression: false,
        ...template,
        firstSeenAt,
        lastSeenAt,
        firstRelease: age > 2 ? '1.8.0' : '1.8.2',
        lastRelease: '1.8.2',
        resolvedAt: resolved ? lastSeenAt + MINUTE : null,
        resolvedRelease: resolved ? '1.8.2' : null,
        regressedAt: template.regression ? now - 20 * HOUR : null
      });
    });
    // 其余错误（如自定义的任务错误）单独成组
    list
      .filter(item => item.app === app && item.type === 'error' && !item.issueId)
      .forEach(item => {
        item.issueId = `issue-${item.id}`;
        issues.push({
          id: item.issueId,
          app,
          env: item.env,
          fingerprint: '4b0d77e21c',
          title: `${item.name}: ${item.message}`,
          name: item.name,
          message: item.message,
          errorType: item.errorType,
          culprit: null,
          status: 'open',
          regression: false,
          count: 12,
          firstSeenAt: now - 3 * DAY,
          lastSeenAt: item.occurredAt,
          firstRelease: '1.8.1',
          lastRelease: '1.8.2',
          resolvedAt: null,
          resolvedRelease: null,
          regressedAt: null
        });
      });
  });
  return { events: list.sort((x, y) => y.occurredAt - x.occurredAt), issues };
};

// ---------- 日志 ----------

const buildLogs = (apiCalls, now) => {
  const logs = apiCalls
    .filter(call => call.direction === 'inbound')
    .flatMap(call => {
      const base = {
        app: call.app,
        env: call.env,
        release: call.release,
        instanceId: call.instanceId,
        traceId: call.traceId,
        sessionId: call.sessionId,
        actorId: call.actorId,
        route: call.route,
        truncated: false,
        payload: null
      };
      const failed = call.outcome !== 'success';
      const steps = [
        ['debug', 'http', `incoming request ${call.method} ${call.route}`, { method: call.method, url: call.route }],
        ['info', 'auth', `session verified for ${call.actorId}`, null],
        failed
          ? [
              call.statusCode >= 500 ? 'error' : 'warn',
              'payment',
              call.statusCode >= 500 ? 'charge failed: gateway timeout' : 'request rejected by business rule',
              { err: { type: 'PaymentGatewayError', message: 'upstream timeout after 2000ms' }, attempt: 3 }
            ]
          : ['info', 'order', 'handled successfully', { rows: 20 }],
        [
          failed ? 'warn' : 'info',
          'http',
          `request completed with ${call.statusCode}`,
          { res: { statusCode: call.statusCode }, responseTime: call.durationMs }
        ]
      ];
      return steps.map(([level, module, message, payload], s) => {
        const occurredAt = call.occurredAt + Math.round((call.durationMs * s) / 3);
        return { ...base, id: `log-${call.id}-${s}`, occurredAt, receivedAt: occurredAt + 500, level, module, message, payload };
      });
    });
  const sample = apiCalls[0];
  if (sample) {
    const extra = (id, ago, data) => ({
      ...logs[0],
      id,
      occurredAt: now - ago * MINUTE,
      receivedAt: now - ago * MINUTE + 300,
      traceId: null,
      sessionId: null,
      actorId: null,
      route: null,
      ...data
    });
    logs.push(
      extra('log-job-1', 8, {
        level: 'fatal',
        module: 'worker',
        message: 'export worker ran out of memory',
        traceId: '7d000000000000000000000000000001',
        payload: { exitCode: 134, heapMB: 2048 }
      }),
      extra('log-job-2', 15, {
        level: 'info',
        module: 'sync',
        message: `inventory snapshot: ${'SKU-1001=24, SKU-1002=0, '.repeat(12)}`,
        truncated: true
      }),
      extra('log-job-3', 30, { level: 'error', module: 'mail', message: '', payload: { err: { message: 'smtp connection refused' } } }),
      extra('log-job-4', 40, { level: 'trace', module: 'cache', message: 'cache hit for key <catalog:home>' })
    );
  }
  return logs.sort((x, y) => y.occurredAt - x.occurredAt);
};

// ---------- 接口性能 ----------

const grid = (from, to) => {
  const span = to - from;
  const [granularity, step] = span <= 3 * HOUR ? ['minute', MINUTE] : span <= 2 * DAY ? ['hour', HOUR] : ['day', DAY];
  const times = [];
  for (let time = Math.floor(from / step) * step; time < to; time += step) times.push(time);
  return { granularity, step, times };
};

const measure = (count, errorRate, ms) => {
  const calls = Math.max(0, Math.round(count));
  const errors = Math.round(calls * errorRate);
  const at = ratio => (calls ? Math.round(ms * ratio) : null);
  return {
    calls,
    errors,
    serverErrors: Math.round(errors * 0.6),
    slow: Math.round(calls * (ms > 800 ? 0.4 : ms > 300 ? 0.05 : 0.002)),
    errorRate: calls ? errors / calls : 0,
    avgMs: at(1),
    p50: at(0.75),
    p95: at(2.6),
    p99: at(4.2)
  };
};

// ---------- 告警 ----------

const type = (name, unit, target, threshold, options = {}) => ({
  type: name,
  unit,
  target,
  targetRequired: !!options.required,
  usesSamples: options.samples !== undefined,
  operators: options.operators || ['gt'],
  defaults: {
    threshold,
    windowMinutes: options.window || 5,
    minSamples: options.samples || 0,
    forTimes: options.times || 1,
    silenceMinutes: options.silence || 30,
    operator: 'gt'
  }
});

const OPTIONS = {
  types: [
    type('error_rate', 'ratio', 'errorType', 0.05, { window: 10, samples: 50 }),
    type('error_count', 'count', 'errorType', 50),
    type('new_issue', 'count', 'errorType', 1),
    type('regression', 'count', 'errorType', 1),
    type('api_error_rate', 'ratio', 'route', 0.1, { samples: 50 }),
    type('api_p95', 'ms', 'route', 2000, { samples: 20, times: 2 }),
    type('event_count', 'count', 'metric', 1, { window: 10, operators: ['gt', 'lt'], required: true }),
    type('event_spike', 'multiple', 'metric', 3, { window: 10, samples: 50, required: true }),
    type('log_keyword', 'count', 'keyword', 10, { required: true }),
    type('dropped', 'count', 'none', 100),
    type('capacity', 'ratio', 'category', 0.9, { window: 1, silence: 360 })
  ],
  channels: [
    { name: 'email', kind: 'email', needsRecipients: true },
    { name: 'webhook', kind: 'webhook', needsRecipients: false },
    { name: 'oncall-bot', kind: 'custom', needsRecipients: false }
  ]
};

const MAIL = { name: 'email', to: ['ops@example.com', 'dev@example.com'] };
const HOOK = { name: 'webhook', to: [] };

const buildRules = (now, scopes) =>
  scopes.flatMap(({ app, env }, s) =>
    [
      ['支付接口错误率过高', 'api_error_rate', 'POST /api/v1/order/pay', 'critical', 'firing', 0.236, [MAIL, HOOK]],
      ['报表接口响应变慢', 'api_p95', 'POST /api/v1/report/build', 'warning', 'firing', 3410, [HOOK]],
      ['脚本错误会话率', 'error_rate', 'js', 'warning', 'pending', 0.052, [MAIL]],
      ['页面访问中断', 'event_count', 'pv', 'critical', 'ok', 182, [MAIL], { operator: 'lt', env }],
      ['Body 存储即将写满', 'capacity', 'body', 'info', 'ok', 0.84, [HOOK]],
      ['网关超时日志', 'log_keyword', 'timeout', 'warning', 'ok', null, [], { enabled: false }]
    ]
      .slice(0, s ? 2 : 6)
      .map(([name, kind, target, severity, state, lastValue, channels, more], i) => ({
        id: `rule${s * 10 + i + 1}`,
        app,
        env: null,
        name,
        type: kind,
        target,
        severity,
        ...OPTIONS.types.find(item => item.type === kind).defaults,
        notifyRecovery: true,
        enabled: true,
        channels,
        createdAt: now - (20 - i) * DAY,
        updatedAt: now - 2 * DAY,
        state,
        lastValue,
        lastEvaluatedAt: lastValue == null ? null : now - 30000,
        ...more
      }))
  );

const SUMMARIES = {
  api_error_rate: '近 5 分钟「POST /api/v1/order/pay」的接口错误率为 23.6%，达到阈值 10%',
  api_p95: '近 5 分钟「POST /api/v1/report/build」的接口 P95 耗时为 3410ms，达到阈值 2000ms',
  error_rate: '近 10 分钟「js」的错误会话率为 8.1%，达到阈值 5%',
  event_count: '近 10 分钟「pv」的事件量为 0，低于阈值 1',
  capacity: '当前「body」的存储占用为 92%，达到阈值 90%'
};

const VALUES = { error_rate: 0.081, capacity: 0.92 };

const buildAlerts = (rules, now) =>
  rules
    .filter(rule => SUMMARIES[rule.type])
    .flatMap((rule, i) => {
      const one = (n, ago, lasting) => {
        const firedAt = now - ago * MINUTE;
        const resolvedAt = lasting ? firedAt + lasting * MINUTE : null;
        const notifications = rule.channels.map(channel => ({
          at: firedAt + 2000,
          kind: 'fire',
          channel: channel.name,
          ok: !(i === 1),
          error: i === 1 ? 'HTTP 503 Service Unavailable' : null
        }));
        if (resolvedAt) notifications.push({ at: resolvedAt + 1500, kind: 'recover', channel: rule.channels[0].name, ok: true, error: null });
        return {
          id: `${rule.id.replace('rule', 'alert')}-${n}`,
          ruleId: rule.id,
          app: rule.app,
          env: rule.env,
          title: rule.name,
          type: rule.type,
          target: rule.target,
          severity: rule.severity,
          status: resolvedAt ? 'resolved' : 'firing',
          value: rule.operator === 'lt' ? 0 : VALUES[rule.type] || rule.lastValue,
          threshold: rule.threshold,
          summary: SUMMARIES[rule.type],
          firedAt,
          resolvedAt,
          notifiedAt: firedAt + 2000,
          notifications
        };
      };
      return [...(rule.state === 'firing' ? [one(0, 25 + i * 40)] : []), one(1, (26 + i * 50) * 60, 35 + i * 20)];
    })
    .sort((x, y) => y.firedAt - x.firedAt);

/** 排障相关的 mock 接口；helpers 复用主 mock 的筛选与分页 */
export const createTroubleshoot = ({ events, apiCalls, issues }, { center, now, filterList, paginate, required, getScale, share }) => {
  const scopes = [...new Set(events.map(item => item.app))].map(app => ({ app, env: events.find(item => item.app === app).env }));
  const owner = data => required(data, center).app || 'storefront';
  const inScope = params => item => !params?.app || item.app === params.app;
  let seq = 0;

  const logs = buildLogs(apiCalls, now);
  const filterLogs = (params = {}) => {
    const { match, level, ...rest } = required(params, center);
    if (match === 'substring' && rest.keyword && rest.to - rest.from > HOUR + MINUTE) throw new Error('子串匹配的时间范围不能超过 1 小时');
    const levels = level ? String(level).split(',') : null;
    return filterList(logs, rest).filter(item => !levels || levels.includes(item.level));
  };
  const findLog = id => logs.find(item => item.id === id) || null;

  const issueOf = (issue, from, to) =>
    Math.round(issue.count / 20 + Math.max(0, Math.min(to, issue.lastSeenAt) - Math.max(from, issue.firstSeenAt)) / HOUR);
  const seen = (from, to) => issue => issue.lastSeenAt >= from && issue.firstSeenAt < to;
  const unique = (list, key) => new Set(list.map(item => item[key]).filter(Boolean)).size;

  let maps = scopes.flatMap(({ app }, s) =>
    [
      ['1.8.2', 'static/js/checkout.3f9a1c.js', 3.2, '4f3c2a10-7b1e-4c55-9d1a-2e8b6c0f1a23'],
      ['1.8.2', 'static/js/vendors.77d0e1.js', 8.6, null],
      ['1.8.1', 'static/js/main.1ab9f0.js', 4.1, null],
      ['1.8.1', 'static/js/checkout.2cd8aa.js', 3.1, null]
    ].map(([release, file, size, debugId], i) => ({
      id: `map${s}-${i}`,
      app,
      release,
      file,
      debugId,
      bytes: Math.round(size * MB),
      createdAt: now - (i < 2 ? 2 : 9) * DAY - i * 1000,
      lastUsedAt: now - (i < 2 ? i + 1 : 150) * HOUR
    }))
  );
  let missing = scopes.map(({ app }) => ({ app, file: 'static/js/main.81bc2d.js', release: '1.8.2', count: 128, lastSeenAt: now - 6 * MINUTE }));

  let rules = buildRules(now, scopes);
  const alerts = buildAlerts(rules, now);

  const summary = params => {
    const from = Number(params.from);
    const to = Number(params.to);
    const scoped = item => inScope(params)(item) && (!params.env || item.env === params.env);
    const firing = alerts.filter(item => item.status === 'firing' && scoped(item));
    return {
      topIssues: issues
        .filter(item => scoped(item) && seen(from, to)(item))
        .map(item => ({
          id: item.id,
          title: item.title,
          errorType: item.errorType,
          count: issueOf(item, from, to),
          status: item.status,
          regression: item.regression,
          lastSeenAt: item.lastSeenAt
        }))
        .sort((x, y) => y.count - x.count)
        .slice(0, 5),
      activeAlerts: firing
        .slice(0, 5)
        .map(({ id, ruleId, title, severity, firedAt, value, summary: text }) => ({ id, ruleId, title, severity, firedAt, value, summary: text })),
      activeAlertCount: firing.length
    };
  };

  const apiStats = params => {
    const from = Number(params.from);
    const to = Number(params.to);
    const { granularity, step, times } = grid(from, to);
    const direction = params.direction || 'inbound';
    const source = [];
    apiCalls.forEach(call => {
      if (call.direction === direction && !source.some(item => routeOf(item) === routeOf(call))) source.push(call);
    });
    if (direction === 'outbound')
      source.push(
        { method: 'GET', route: 'inventory stock.example.com/v1/items', outcome: 'success', durationMs: 140 },
        { method: 'POST', route: 'mail smtp.example.com/send', outcome: 'client_error', durationMs: 420 }
      );
    const hours = (to - from) / HOUR;
    const scale = getScale(params);
    const all = source
      .map((call, i) => ({
        route: routeOf(call),
        ...measure(
          (1800 / (i + 1)) * hours * scale,
          call.outcome === 'success' ? 0.002 : call.outcome === 'server_error' ? 0.12 : 0.04,
          call.durationMs
        )
      }))
      .filter(item => !params.route || item.route === params.route);
    const calls = all.reduce((sum, item) => sum + item.calls, 0);
    const rate = calls ? all.reduce((sum, item) => sum + item.errors, 0) / calls : 0;
    const ms = calls ? all.reduce((sum, item) => sum + item.avgMs * item.calls, 0) / calls : 0;
    const total = measure(calls, rate, ms);
    const sort = params.sort || 'calls';
    return {
      from,
      to,
      granularity,
      ...total,
      previous: to - from > 30 * DAY ? null : { from: from - (to - from), to: from, ...measure(calls * 0.9, rate * 0.8, ms * 0.92) },
      envs: ['production', 'staging'],
      trend: times.map((time, i) => ({
        time,
        ...measure(
          (calls / times.length) * (1 + Math.sin(i / (step === MINUTE ? 8 : 3)) * 0.4),
          rate * (i % 9 === 6 ? 2.5 : 0.8),
          ms * (1 + Math.cos(i / 4) * 0.2)
        )
      })),
      routes: all.sort((x, y) => (y[sort] || 0) - (x[sort] || 0)).slice(0, Number(params.limit) || 50),
      totalRoutes: all.length
    };
  };

  return {
    summary,
    filterLogs,
    apis: {
      apiStats: { loader: ({ params }) => apiStats(params) },
      log: {
        list: { loader: ({ params }) => paginate(filterLogs(params), params) },
        detail: { loader: ({ params }) => findLog(params.id) },
        context: {
          loader: ({ params }) => {
            const current = findLog(params.id);
            const size = Number(params.size) || 20;
            const same = logs.filter(item => item.app === current.app && item.instanceId === current.instanceId).reverse();
            const index = same.indexOf(current);
            return { current, before: same.slice(Math.max(0, index - size), index), after: same.slice(index + 1, index + 1 + size) };
          }
        }
      },
      issue: {
        list: {
          loader: ({ params }) => {
            const { from, to, sort, release, ...rest } = required(params, center);
            const key = { firstSeen: 'firstSeenAt', count: 'count' }[sort] || 'lastSeenAt';
            const list = filterList(issues, { ...rest, ...(release ? { lastRelease: release } : {}) })
              .filter(seen(Number(from), Number(to)))
              .sort((x, y) => y[key] - x[key])
              .map(item => ({ ...item, recent: issueOf(item, Number(from), Number(to)) }));
            return paginate(list, params);
          }
        },
        detail: {
          loader: ({ params }) => {
            const issue = issues.find(item => item.id === params.id);
            if (!issue) return null;
            const from = Number(params.from) || now - DAY;
            const to = Number(params.to) || now;
            const { granularity, times } = grid(from, to);
            const own = events.filter(item => item.issueId === issue.id);
            const total = seen(from, to)(issue) ? issueOf(issue, from, to) : 0;
            const limited = from < now - 30 * DAY;
            const split = parts => (limited ? [] : share(total, parts));
            return {
              ...issue,
              detailLimited: limited,
              users: limited ? null : Math.max(unique(own, 'actorId'), Math.round(total / 3)),
              sessions: limited ? null : Math.max(unique(own, 'sessionId'), Math.round(total / 2)),
              granularity,
              trend: times.map((time, i) => ({
                time,
                count: !total
                  ? 0
                  : total < times.length
                    ? i % Math.ceil(times.length / total)
                      ? 0
                      : 1
                    : Math.max(1, Math.round((total / times.length) * (1 + Math.sin(i / 3) * 0.8)))
              })),
              releases: share(total, [
                ['1.8.2', 72],
                ['1.8.1', 28]
              ]),
              breakdown: {
                browser: split([
                  ['Chrome', 61],
                  ['Safari', 27],
                  ['Edge', 12]
                ]),
                os: split([
                  ['Windows', 48],
                  ['iOS', 30],
                  ['macOS', 22]
                ]),
                deviceType: split([
                  ['desktop', 66],
                  ['mobile', 34]
                ]),
                region: split([
                  ['上海', 55],
                  ['北京', 30],
                  [null, 15]
                ]),
                route: split([
                  ['/checkout', 80],
                  ['/cart', 20]
                ])
              },
              latest: own[0] || null
            };
          }
        },
        status: {
          loader: ({ data }) => {
            const ids = data.ids || [data.id];
            const list = issues.filter(item => ids.includes(item.id));
            const resolved = data.status === 'resolved';
            list.forEach(item =>
              Object.assign(item, {
                status: data.status,
                regression: false,
                resolvedAt: resolved ? Date.now() : null,
                resolvedRelease: resolved ? item.lastRelease : null
              })
            );
            return { updated: list.length };
          }
        }
      },
      sourcemap: {
        list: {
          loader: ({ params }) => {
            const scoped = maps.filter(inScope(required(params, center)));
            const releases = [...new Set(scoped.map(item => item.release))].map(name => {
              const files = scoped.filter(item => item.release === name);
              return { name, value: files.length, lastUsedAt: Math.max(...files.map(item => item.lastUsedAt)) };
            });
            return {
              ...paginate(filterList(scoped, params, 'createdAt'), params),
              enabled: true,
              uploadEnabled: true,
              sharedSource: !!center,
              reason: null,
              maxBytes: 100 * MB,
              releases
            };
          }
        },
        missing: { loader: ({ params }) => ({ pageData: missing.filter(inScope(required(params, center))).map(({ app, ...item }) => item) }) },
        upload: {
          loader: ({ data }) => {
            const app = owner(data);
            const same = item => item.app === app && item.release === data.release && item.file === data.file;
            seq += 1;
            const item = {
              id: `map-new-${seq}`,
              app,
              release: data.release,
              file: data.file,
              debugId: data.debugId || null,
              bytes: (data.contentGzip || data.content || '').length,
              createdAt: Date.now(),
              lastUsedAt: Date.now()
            };
            maps = [item, ...maps.filter(row => !same(row))];
            missing = missing.filter(row => !same(row));
            return item;
          }
        },
        remove: {
          loader: ({ data }) => {
            maps = maps.filter(item => item.id !== data.id);
            return {};
          }
        }
      },
      alert: {
        options: { loader: () => copy(OPTIONS) },
        list: { loader: ({ params }) => paginate(filterList(alerts, params, 'firedAt'), params) },
        detail: { loader: ({ params }) => alerts.find(item => item.id === params.id) || null },
        rule: {
          list: { loader: ({ params }) => ({ pageData: copy(filterList(rules, params, 'createdAt')) }) },
          save: {
            loader: ({ data }) => {
              let rule = rules.find(item => item.id === data.id);
              if (rule) Object.assign(rule, data, { app: rule.app, updatedAt: Date.now() });
              else {
                seq += 1;
                rule = {
                  ...data,
                  id: `rule-new-${seq}`,
                  app: owner(data),
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  state: 'ok',
                  lastValue: null,
                  lastEvaluatedAt: null
                };
                rules = [rule, ...rules];
              }
              return copy(rule);
            }
          },
          remove: {
            loader: ({ data }) => {
              rules = rules.filter(item => item.id !== data.id);
              return {};
            }
          },
          test: {
            loader: ({ data }) => ({
              results: data.channels.map(({ name }) => ({
                channel: name,
                ok: name !== 'oncall-bot',
                error: name === 'oncall-bot' ? 'connect ETIMEDOUT' : null
              }))
            })
          }
        }
      }
    }
  };
};
