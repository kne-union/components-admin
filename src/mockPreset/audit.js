import seed from './audit-data.json';
import { FEATURES, createTroubleshoot, withIssues, withOutbound } from './auditTroubleshoot';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MB = 1024 * 1024;
const now = Date.now();

const hex = (prefix, index) => `${prefix}${index.toString(16).padStart(32 - prefix.length, '0')}`;

// 预览按当前浏览器的 navigator.language 和系统语言统计，不写死语言
const previewLanguages = () => {
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  return {
    language: nav.language || null,
    systemLanguage: nav.systemLanguage || nav.userLanguage || null
  };
};

const previewShare = (total, name) => (total > 0 ? [{ name: name || null, value: total }] : []);

const sessions = Array.from({ length: 28 }, (_, i) => {
  const user = seed.users[i % seed.users.length];
  const lastSeenAt = now - (i * 45 + 5) * MINUTE;
  return {
    id: `s${i}`,
    sessionId: hex('5e', i + 1),
    visitorId: hex('a1', (i % seed.users.length) + 1),
    app: 'storefront',
    env: 'production',
    release: '1.8.2',
    ...user,
    identities: [{ actorType: user.actorType, actorId: user.actorId }],
    bizId: `SO20261229${String(i).padStart(4, '0')}`,
    label: null,
    startedAt: lastSeenAt - 6 * MINUTE,
    lastSeenAt,
    firstSeenAt: lastSeenAt - 20 * DAY,
    pvCount: 3,
    durationMs: 4 * MINUTE,
    entryRoute: seed.pages[i % seed.pages.length],
    exitRoute: seed.pages[3],
    referrer: 'https://www.example.com/',
    utmSource: i % 2 ? 'newsletter' : null,
    ua: `Mozilla/5.0 (${user.os}) ${user.browser}`,
    country: 'CN',
    ...previewLanguages()
  };
});

const commonOf = (session, prefix, i, offset) => ({
  id: `${prefix}${i}`,
  eventId: `${prefix}-evt-${i}`,
  occurredAt: session.lastSeenAt - offset * MINUTE,
  receivedAt: session.lastSeenAt - offset * MINUTE + 800,
  app: session.app,
  env: session.env,
  release: session.release,
  instanceId: 'node-a',
  tenantId: session.tenantId,
  actorType: session.actorType,
  actorId: session.actorId,
  sessionId: session.sessionId,
  traceId: hex('7c', i + 1),
  bizId: session.bizId
});

const apiCalls = sessions.map((session, i) => {
  const call = seed.calls[i % seed.calls.length];
  const base = commonOf(session, 'c', i, 2);
  return {
    ...base,
    ...call,
    direction: 'inbound',
    path: call.route,
    slow: call.durationMs > 1000,
    requestSize: 420,
    responseSize: 5820,
    ip: session.ip,
    ua: session.ua,
    browser: session.browser,
    city: session.city,
    bodyExpiresAt: base.occurredAt + 3 * DAY,
    forgottenAt: call.bodyState === 'forgotten' ? base.occurredAt + MINUTE : null
  };
});

const events = sessions.flatMap((session, i) => {
  const call = apiCalls[i];
  const base = {
    visitorId: session.visitorId,
    route: session.entryRoute,
    pageUrl: `https://shop.example.com${session.entryRoute}`,
    browser: session.browser,
    os: session.os,
    deviceType: session.deviceType,
    city: session.city
  };
  const list = [{ ...commonOf(session, 'e', i, 3), ...base, type: 'track', name: 'pageview', level: 'info', payload: { from: 'menu' } }];
  if (call.statusCode >= 500) {
    list.unshift({
      ...commonOf(session, 'e', i, 1),
      ...base,
      id: `err${i}`,
      type: 'error',
      name: 'TypeError',
      level: 'error',
      errorType: 'js',
      message: "Cannot read properties of undefined (reading 'status')",
      payload: {
        source: '/static/js/checkout.js',
        lineno: 128,
        stack:
          "TypeError: Cannot read properties of undefined (reading 'status')\n    at pay (checkout.js:128:17)\n    at onSubmit (checkout.js:96:5)"
      }
    });
  }
  return list;
});

const actions = sessions.map((session, i) => ({
  ...commonOf(session, 'a', i, 0),
  ...seed.actions[i % seed.actions.length],
  targetId: session.bizId,
  changes: { status: { before: 'pending', after: 'done' } },
  count: 1,
  ip: session.ip,
  payload: null
}));

const IGNORED = ['from', 'to', 'cursor', 'limit', 'kind', 'keyword', 'minDuration'];
const filterList = (list, params = {}, timeKey = 'occurredAt') =>
  list.filter(item => {
    if (params.from && item[timeKey] < Number(params.from)) return false;
    if (params.to && item[timeKey] > Number(params.to)) return false;
    if (params.minDuration && item.durationMs < Number(params.minDuration)) return false;
    if (params.keyword && !JSON.stringify(item).toLowerCase().includes(String(params.keyword).toLowerCase())) return false;
    if (params.outcome === 'failed' && item.outcome === 'success') return false;
    return Object.keys(params).every(
      key => IGNORED.includes(key) || (key === 'outcome' && params.outcome === 'failed') || String(item[key]) === String(params[key])
    );
  });

const paginate = (list, { cursor, limit = 20 } = {}) => {
  const start = Number(cursor) || 0;
  const end = start + Number(limit);
  return { pageData: list.slice(start, end), nextCursor: end < list.length ? String(end) : null };
};

const required = (params, center) => {
  if (center && !params?.app) throw new Error('app is required');
  return params;
};

const resource = (list, center) => ({
  list: { loader: ({ params }) => paginate(filterList(list, required(params, center)), params) },
  detail: { loader: ({ params }) => list.find(item => item.id === params.id) || null }
});

const config = {
  enabled: true,
  bodyEnabled: true,
  clientEnabled: true,
  logEnabled: true,
  apiSampleRate: 1,
  clientSampleRate: 0.8,
  slowThresholdMs: 1000,
  excludeRoutes: ['/healthz'],
  countOnlyRoutes: ['/api/v1/heartbeat'],
  ignoredRoutes: [],
  redactKeys: ['bankAccount', 'idNumber'],
  retentionDays: {
    body: 3,
    bodyError: 14,
    apiCall: 7,
    apiCallKept: 30,
    event: 30,
    action: 180,
    session: 90,
    rollup: 90,
    log: 7,
    logError: 30,
    minute: 3,
    issue: 90,
    alert: 90,
    sourcemap: 60
  },
  capacityMB: { body: 5120, light: 5120, rollup: 1024, log: 10240, sourcemap: 2048 }
};

const setting = {
  config,
  limits: Object.assign({}, config, {
    clientSampleRate: 1,
    retentionDays: {
      body: 7,
      bodyError: 30,
      apiCall: 14,
      apiCallKept: 60,
      event: 60,
      action: 365,
      session: 180,
      rollup: 180,
      log: 14,
      logError: 60,
      minute: 7,
      issue: 180,
      alert: 365,
      sourcemap: 180
    },
    capacityMB: { body: 10240, light: 10240, rollup: 2048, log: 20480, sourcemap: 4096 }
  }),
  capabilities: {
    mode: 'dedicated',
    body: true,
    bodyReason: null,
    storage: true,
    storageProvider: 's3',
    storageReason: null,
    logs: true,
    logsReason: null,
    issues: true,
    alerts: true,
    sourcemap: true,
    sourcemapReason: null,
    replay: false,
    planned: ['replay']
  },
  health: {
    status: 'ready',
    mode: 'dedicated',
    error: null,
    queued: 42,
    queuedBytes: 68 * 1024,
    written: 1284300,
    dropped: { body: 12, normal: 0, log: 0 },
    failed: 0,
    breakerOpen: false,
    lastCleanupAt: now - 3 * MINUTE,
    paused: []
  },
  storage: {
    usage: [
      { category: 'body', dbBytes: 1800 * MB, objectBytes: 2500 * MB, limitBytes: 5120 * MB },
      { category: 'light', dbBytes: 960 * MB, objectBytes: 0, limitBytes: 5120 * MB },
      { category: 'rollup', dbBytes: 120 * MB, objectBytes: 0, limitBytes: 1024 * MB },
      { category: 'log', dbBytes: 3600 * MB, objectBytes: 0, limitBytes: 10240 * MB },
      { category: 'sourcemap', dbBytes: 0, objectBytes: 240 * MB, limitBytes: 2048 * MB }
    ],
    segments: [{ kind: 'log', category: 'n', tableName: 't_audit_l_n_demo', startAt: now - DAY, endAt: now, bytes: 420 * MB }].concat(
      Array.from({ length: 24 }, (_, i) => ({
        kind: i % 2 ? 'api_body' : 'event',
        category: i % 4 === 1 ? 'e' : 'n',
        tableName: `t_audit_${i % 2 ? 'b' : 'e'}_${i % 4 === 1 ? 'e' : 'n'}_${new Date(now - (i + 1) * DAY).toISOString().slice(0, 13).replace(/[-T]/g, '')}`,
        startAt: now - (i + 1) * DAY,
        endAt: now - i * DAY,
        bytes: (30 + i) * MB
      }))
    ),
    objectBacklog: 3
  }
};

// 按应用与环境缩放，便于在示例中看出筛选生效
const getScale = ({ app, env }) => (app === 'console' ? 0.3 : 1) * (env === 'staging' ? 0.2 : 1);
const COUNTS = ['pv', 'uv', 'sessions', 'loginUsers', 'apiCalls', 'apiErrors', 'apiSlow', 'errors'];
const share = (total, parts) => parts.map(([name, percent]) => ({ name, value: Math.round((total * percent) / 100) })).filter(item => item.value > 0);

const BREAKDOWN_PARTS = {
  browser: ['browserVersion'],
  os: ['osVersion'],
  region: ['city'],
  source: ['utmCampaign']
};
const VERSION_NAMES = {
  Chrome: ['131.0.0.0', '130.0.0.0', '129.0.0.0'],
  Safari: ['18.2', '18.1', '17.6'],
  Edge: ['131.0.0.0', '130.0.0.0'],
  Windows: ['NT 10.0'],
  macOS: ['10.15.7'],
  iOS: ['18.2', '18.1', '17.6'],
  Android: ['15', '14', '13']
};
const splitParts = (total, names) => {
  let rest = total;
  return names
    .map((name, index) => {
      const value = index === names.length - 1 ? rest : Math.round(rest * 0.6);
      rest -= value;
      return { name, value };
    })
    .filter(item => item.value > 0);
};
const trafficDetail = params => {
  const { breakdown, sessions: all } = stats(params);
  const name = params.name || null;
  const value = breakdown[params.dimension].find(item => item.name === name)?.value || 0;
  const namesOf = key => {
    if (key === 'city') return [name];
    if (key === 'utmCampaign') return name ? ['winter-sale', 'new-user'] : [null];
    return VERSION_NAMES[name] || [null];
  };
  return {
    dimension: params.dimension,
    name,
    sessions: all,
    value,
    parts: BREAKDOWN_PARTS[params.dimension].map(key => ({ key, items: splitParts(value, namesOf(key)) }))
  };
};

const stats = params => {
  const from = Number(params.from);
  const to = Number(params.to);
  const scale = getScale(params);
  const span = to - from;
  const step = span > 2 * DAY ? DAY : HOUR;
  const trend = [];
  for (let time = Math.floor(from / step) * step, i = 0; time <= to; time += step, i++) {
    const pv = Math.round((900 + Math.sin(i / 3) * 400) * (step === DAY ? 12 : 1) * scale);
    const apiCalls = pv * 5;
    trend.push({
      time,
      pv,
      uv: Math.round(pv / 4),
      sessions: Math.round(pv / 3),
      apiCalls,
      apiErrors: Math.round(apiCalls * (i % 7 === 5 ? 0.045 : 0.012)),
      apiSlow: Math.round(apiCalls * 0.02),
      apiAvgMs: Math.round(180 + Math.cos(i / 2) * 60),
      errors: Math.round(pv / 80)
    });
  }
  const sum = key => trend.reduce((total, row) => total + row[key], 0);
  const pv = sum('pv');
  const apiErrors = sum('apiErrors');
  const apiSlow = sum('apiSlow');
  const errors = sum('errors');
  const total = {
    pv,
    uv: Math.round(pv / 6),
    sessions: sum('sessions'),
    loginUsers: Math.round(pv / 11),
    apiCalls: sum('apiCalls'),
    apiErrors,
    apiSlow,
    apiAvgMs: 186,
    errors
  };
  const limited = span > 30 * DAY;
  const apis = seed.calls.map((call, i) => {
    const calls = Math.round(total.apiCalls / (i + 3));
    return {
      route: `${call.method} ${call.route}`,
      calls,
      errors: call.outcome === 'success' ? 0 : Math.round(apiErrors / (i + 2)),
      slow: call.durationMs > 1000 ? Math.round(apiSlow / 2) : 0,
      avgMs: call.durationMs
    };
  });
  const rank = key => apis.filter(item => item[key] > 0).sort((a, b) => b[key] - a[key]);
  return {
    from,
    to,
    granularity: step === DAY ? 'day' : 'hour',
    online: Math.round(186 * scale),
    ...total,
    previous: limited ? null : { ...Object.fromEntries(COUNTS.map((key, i) => [key, Math.round(total[key] * (0.86 + i * 0.03))])), apiAvgMs: 172 },
    envs: ['production', 'staging'],
    trend,
    topPages: seed.pages.map((route, i) => {
      const count = Math.round(pv / (i + 3));
      return { route, pv: count, uv: limited ? null : Math.round(count / 3) };
    }),
    outcomes: share(apiErrors, [
      ['server_error', 46],
      ['client_error', 28],
      ['biz_error', 18],
      ['timeout', 8]
    ]),
    errorTypes: share(errors, [
      ['js', 52],
      ['api', 24],
      ['resource', 16],
      ['promise', 8]
    ]),
    apis: (() => {
      const ignored = setting.config.ignoredRoutes || [];
      const visible = list =>
        list.filter(
          item => !ignored.some(pattern => item.route === pattern || item.route.endsWith(` ${pattern}`) || item.route.includes(` ${pattern}/`))
        );
      return { errors: visible(rank('errors')), slow: visible(rank('slow')), calls: visible(rank('calls')) };
    })(),
    frontend: (() => {
      const calls = Math.round(total.pv * 3);
      const resources = [
        'https://cdn.example.com/static/js/main.js',
        'https://cdn.example.com/static/js/vendor.js',
        'https://cdn.example.com/static/css/main.css',
        '/assets/logo.png'
      ].map((route, i) => {
        const count = Math.round(calls / (i + 2));
        return {
          route,
          calls: count,
          errors: i === 3 ? Math.round(count * 0.04) : 0,
          slow: Math.round(count * 0.03),
          avgMs: 20 + i * 18,
          avgBytes: [286720, 911360, 48128, null][i]
        };
      });
      const rankRes = key => resources.filter(item => item[key] > 0).sort((a, b) => b[key] - a[key]);
      return {
        calls,
        errors: resources.reduce((sum, item) => sum + item.errors, 0),
        slow: resources.reduce((sum, item) => sum + item.slow, 0),
        avgMs: 36,
        pages: { samples: Math.max(1, Math.round(total.pv / 2)), ttfb: 320, fp: 1180, fcp: 1240, lcp: 3100, domReady: 1650, load: 3900 },
        previousPages: { samples: Math.max(1, Math.round(total.pv / 2.2)), ttfb: 300, fp: 1100, fcp: 1160, lcp: 2700, domReady: 1580, load: 3500 },
        trend: trend.map((row, i) => {
          const wave = 1 + Math.sin(i / 2) * 0.2;
          const at = value => (row.pv ? Math.round(value * wave) : null);
          return {
            time: row.time,
            samples: Math.round(row.pv / 2),
            ttfb: at(320),
            fp: at(1180),
            fcp: at(1240),
            lcp: at(3100),
            domReady: at(1650),
            load: at(3900),
            calls: row.pv * 3,
            errors: Math.round(row.pv * 0.03),
            slow: Math.round(row.pv * 0.06)
          };
        }),
        byApp: [
          { app: 'console', samples: 86, ttfb: 1420, fcp: 2600, lcp: 4600, load: 5200 },
          { app: 'storefront', samples: 412, ttfb: 180, fcp: 960, lcp: 2100, load: 3100 }
        ],
        byPage: [
          { app: 'console', route: '/reports', samples: 24, ttfb: 1900, fcp: 3200, lcp: 5400, load: 6100 },
          { app: 'storefront', route: '/products/:id', samples: 168, ttfb: 210, fcp: 1300, lcp: 3200, load: 4100 },
          { app: 'storefront', route: '/', samples: 244, ttfb: 160, fcp: 720, lcp: 1340, load: 2400 }
        ],
        resources: { errors: rankRes('errors'), slow: rankRes('slow'), calls: rankRes('calls'), size: rankRes('avgBytes') }
      };
    })(),
    breakdown: {
      deviceType: share(total.sessions, [
        ['desktop', 64],
        ['mobile', 33],
        ['tablet', 3]
      ]),
      browser: share(total.sessions, [
        ['Chrome', 58],
        ['Safari', 24],
        ['Edge', 12],
        [null, 6]
      ]),
      os: share(total.sessions, [
        ['Windows', 42],
        ['macOS', 25],
        ['iOS', 18],
        ['Android', 15]
      ]),
      region: share(total.sessions, [
        ['上海', 32],
        ['北京', 26],
        ['深圳', 22],
        [null, 20]
      ]),
      language: previewShare(total.sessions, previewLanguages().language),
      systemLanguage: previewShare(total.sessions, previewLanguages().systemLanguage),
      source: share(total.sessions, [
        [null, 55],
        ['newsletter', 27],
        ['www.example.com', 18]
      ])
    },
    limited
  };
};

const createAudit = ({ events: sourceEvents, apiCalls: sourceCalls, actions, sessions }, center) => {
  const { events, issues } = withIssues(sourceEvents, now);
  const apiCalls = withOutbound(sourceCalls);
  const records = { event: events, api_call: apiCalls, action: actions };
  const extra = createTroubleshoot({ events, apiCalls, issues }, { center, now, filterList, paginate, required, getScale, share });
  return {
    ...extra.apis,
    overview: {
      loader: ({ params }) => {
        const { limited, breakdown, ...data } = stats(params);
        return { ...data, ...extra.summary(params), uvDetailLimited: limited, health: setting.health };
      }
    },
    traffic: {
      loader: ({ params }) => {
        const { limited, outcomes, errorTypes, apis, frontend, ...data } = stats(params);
        return { ...data, breakdownParts: BREAKDOWN_PARTS, uvDetailLimited: limited };
      }
    },
    trafficDetail: { loader: ({ params }) => trafficDetail(params) },
    event: resource(events, center),
    action: resource(actions, center),
    apiCall: Object.assign(resource(apiCalls, center), {
      body: {
        loader: ({ params }) => {
          const call = apiCalls.find(item => item.id === params.id);
          const saved = ['saved', 'truncated'].includes(call.bodyState);
          return {
            id: call.id,
            state: call.bodyState,
            reason: call.bodyReason || null,
            forgottenAt: call.forgottenAt,
            request: saved ? seed.body.request : null,
            response: saved ? seed.body.response : null
          };
        }
      }
    }),
    trace: {
      detail: {
        loader: ({ params }) => ({
          traceId: required(params, center).traceId,
          apiCalls: filterList(apiCalls, params),
          events: filterList(events, params),
          actions: filterList(actions, params)
        })
      }
    },
    session: {
      list: { loader: ({ params }) => paginate(filterList(sessions, required(params, center), 'lastSeenAt'), params) },
      detail: { loader: ({ params }) => sessions.find(item => item.sessionId === params.sessionId) || null },
      timeline: {
        loader: ({ params }) => {
          const list = Object.keys(records)
            .filter(kind => !params.kind || params.kind === kind)
            .flatMap(kind => filterList(records[kind], params).map(item => ({ ...item, kind })))
            .sort((a, b) => b.occurredAt - a.occurredAt);
          return paginate(list, params);
        }
      }
    },
    export: {
      loader: ({ params }) => {
        const list = params.kind === 'log' ? extra.filterLogs(params) : filterList(records[params.kind], required(params, center));
        const keys = ['id', 'occurredAt', 'actorId', 'traceId'];
        const content = [keys.join(','), ...list.map(item => keys.map(key => item[key]).join(','))].join('\n');
        return { filename: `audit-${params.kind}.csv`, content, rows: list.length, truncated: false };
      }
    },
    setting: {
      detail: { loader: () => JSON.parse(JSON.stringify(setting)) },
      save: {
        loader: ({ data }) => {
          ['retentionDays', 'capacityMB'].forEach(key => (data[key] = Object.assign({}, setting.config[key], data[key])));
          Object.assign(setting.config, data);
          setting.capabilities.logs = setting.config.logEnabled;
          setting.capabilities.logsReason = setting.config.logEnabled ? null : '日志采集已关闭';
          return JSON.parse(JSON.stringify(setting));
        }
      }
    },
    privacy: {
      remove: {
        loader: ({ data }) => {
          required(data, center);
          return { accepted: true };
        }
      }
    },
    app: { list: { loader: () => ({ center: false, features: FEATURES, pageData: [] }) } }
  };
};

const reporter = (instanceId, minutes, health) => ({
  instanceId,
  release: '1.8.2',
  lastSeenAt: Date.now() - minutes * MINUTE,
  health: { ...setting.health, mode: 'remote', lastCleanupAt: null, ...health }
});

let keySeq = 0;
const issueKey = app => {
  keySeq += 1;
  const secret = `aud_demo${keySeq}${hex('', keySeq)}`;
  app.keys.push({ id: `key${keySeq}`, hint: `${secret.slice(0, 8)}…${secret.slice(-4)}`, createdAt: Date.now(), lastUsedAt: null });
  return secret;
};
const createApp = ({ app, title, env, allowedOrigins = [], rateLimit = 120000, quotaMB = 2048 }, extra) => ({
  app,
  title: title || app,
  env: env || 'production',
  enabled: true,
  clientKey: `pub_demo_${app.replace(/[^a-z0-9]/g, '')}`,
  allowedOrigins,
  rateLimit,
  quotaMB,
  usedBytes: 0,
  createdAt: Date.now(),
  keys: [],
  reporters: [],
  ...extra
});

let apps = [
  createApp(
    { app: 'storefront', title: '线上商城', allowedOrigins: ['https://shop.example.com'] },
    { usedBytes: 860 * MB, createdAt: now - 40 * DAY, reporters: [reporter('node-a', 0), reporter('node-b', 25)] }
  ),
  createApp(
    { app: 'console', title: '运营后台', env: 'staging', rateLimit: 30000, quotaMB: 1024 },
    {
      usedBytes: 120 * MB,
      createdAt: now - 12 * DAY,
      reporters: [reporter('console-1', 0, { status: 'degraded', error: '审计中心连接超时', failed: 3, breakerOpen: true })]
    }
  )
];
apps.forEach(app => {
  issueKey(app);
  Object.assign(app.keys[0], { createdAt: app.createdAt, lastUsedAt: now - 2 * MINUTE });
});
const findApp = ({ app }) => apps.find(item => item.app === app);
const copy = value => JSON.parse(JSON.stringify(value));
const SELF_APP = 'audit-center';

const withSecondApp = list => [...list, ...list.slice(0, 8).map(item => ({ ...item, id: `x${item.id}`, app: 'console', env: 'staging' }))];
const inConsoleSessions = withSecondApp(sessions).map(item =>
  item.app === 'console' ? { ...item, sessionId: item.sessionId.replace('5e', '6e') } : item
);
const toScope = list => withSecondApp(list).map(item => (item.app === 'console' ? { ...item, sessionId: item.sessionId.replace('5e', '6e') } : item));

export const auditCenterMock = {
  audit: Object.assign(
    createAudit(
      {
        sessions: inConsoleSessions,
        apiCalls: toScope(apiCalls),
        events: [
          ...toScope(events),
          { ...events[0], id: 'srv1', type: 'error', level: 'error', errorType: 'task', name: 'SyncError', message: 'inventory sync failed' }
        ],
        actions: [
          ...toScope(actions),
          {
            ...actions[0],
            id: 'self1',
            app: SELF_APP,
            action: 'audit.app.create',
            targetType: 'app',
            targetId: 'console',
            sessionId: null,
            changes: null
          }
        ]
      },
      true
    ),
    {
      app: {
        list: { loader: () => ({ center: true, selfApp: SELF_APP, features: FEATURES, pageData: copy(apps) }) },
        create: {
          loader: ({ data }) => {
            if (data.app === SELF_APP || findApp(data)) throw new Error('应用标识已存在');
            const app = createApp(data);
            const secret = issueKey(app);
            apps = [...apps, app];
            return { app: copy(app), secret };
          }
        },
        save: { loader: ({ data }) => copy(Object.assign(findApp(data), data)) },
        remove: {
          loader: ({ data }) => {
            apps = apps.filter(item => item.app !== data.app);
            return {};
          }
        },
        key: {
          create: {
            loader: ({ data }) => {
              const app = findApp(data);
              const secret = issueKey(app);
              return { app: copy(app), secret };
            }
          },
          remove: {
            loader: ({ data }) => {
              const app = findApp(data);
              app.keys = app.keys.filter(item => item.id !== data.keyId);
              return copy(app);
            }
          }
        }
      }
    }
  )
};

const auditMock = { audit: createAudit({ events, apiCalls, actions, sessions }) };

export default auditMock;
