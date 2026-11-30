import seed from './webhook-data.json';

const clone = value => JSON.parse(JSON.stringify(value));
const HOUR = 3600 * 1000;
const MOCK_ORIGIN = 'https://hooks.example.com/api/v1/webhook';

let seq = 10000;
const nextId = () => ++seq;
const randomKey = (prefix, length = 24) => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}${result}`;
};
const isoAgo = ms => new Date(Date.now() - ms).toISOString();
const maskSecret = secret => (secret ? `whsec_••••••••${String(secret).slice(-4)}` : null);

const SAMPLE_PAYLOADS = {
  'order.created': index => ({ orderId: `SO2026113${String(index).padStart(4, '0')}`, amount: 99 + index * 37, currency: 'CNY' }),
  'order.paid': index => ({ orderId: `SO2026113${String(index).padStart(4, '0')}`, paidAt: isoAgo(index * HOUR), channel: 'alipay' }),
  'order.shipped': index => ({ orderId: `SO2026113${String(index).padStart(4, '0')}`, trackingNo: `SF${1234567000 + index}` }),
  'invoice.created': index => ({ invoiceId: `INV-202611-${String(index).padStart(4, '0')}`, total: 1200 * index }),
  'invoice.paid': index => ({ invoiceId: `INV-202611-${String(index).padStart(4, '0')}`, paidAmount: 1200 * index }),
  'invoice.overdue': index => ({ invoiceId: `INV-202610-${String(index).padStart(4, '0')}`, overdueDays: index % 15 }),
  'user.signup': index => ({ userId: `u_${10000 + index}`, email: `user${index}@example.com` }),
  'user.updated': index => ({ userId: `u_${10000 + index}`, fields: ['nickname', 'mobile'] })
};

const MESSAGE_PLAN = [
  // [applicationId, type, hoursAgo, outcome]
  [101, 'order.created', 0.2, 'success'],
  [101, 'order.paid', 0.4, 'success'],
  [103, 'user.signup', 0.6, 'success'],
  [101, 'order.shipped', 1, 'failed'],
  [102, 'invoice.created', 1.5, 'success'],
  [101, 'order.created', 2, 'success'],
  [101, 'order.paid', 2.5, 'sending'],
  [103, 'user.updated', 3, 'success'],
  [102, 'invoice.paid', 4, 'success'],
  [101, 'order.created', 5, 'failed'],
  [102, 'invoice.overdue', 6, 'pending'],
  [101, 'order.shipped', 8, 'success'],
  [103, 'user.signup', 9, 'success'],
  [101, 'order.paid', 11, 'success'],
  [102, 'invoice.created', 13, 'failed'],
  [101, 'order.created', 16, 'success'],
  [103, 'user.updated', 20, 'success'],
  [101, 'order.paid', 23, 'success'],
  [101, 'order.shipped', 27, 'success'],
  [102, 'invoice.paid', 30, 'success'],
  [103, 'user.signup', 36, 'aborted'],
  [101, 'order.created', 40, 'success'],
  [101, 'order.paid', 46, 'success'],
  [102, 'invoice.created', 52, 'success'],
  [101, 'order.shipped', 60, 'success'],
  [103, 'user.updated', 70, 'success']
];

const subscribes = (endpoint, type) => !endpoint.eventTypes?.length || endpoint.eventTypes.includes(type);

const buildAttempt = ({ message, endpoint, status, createdAt }) => {
  const failed = status === 'failed' || status === 'retrying';
  return {
    id: nextId(),
    messageId: message.id,
    endpointId: endpoint.id,
    applicationId: message.applicationId,
    webhookId: `msg_${message.id}`,
    responseStatus: status === 'success' ? 200 : failed ? [500, 502, 504][message.id % 3] : null,
    status,
    retryCount: failed ? 3 : 0,
    duration: status === 'success' ? 80 + (message.id % 9) * 41 : failed ? 15000 : null,
    createdAt
  };
};

const buildDeliveryData = endpoints => {
  const messages = [];
  const attempts = [];
  MESSAGE_PLAN.forEach(([applicationId, type, hoursAgo, outcome], index) => {
    const createdAt = isoAgo(hoursAgo * HOUR);
    const message = {
      id: 3000 + MESSAGE_PLAN.length - index,
      applicationId,
      type,
      eventId: `evt_${type.replace('.', '_')}_${1000 + index}`,
      channels: [],
      status: outcome,
      createdAt,
      payload: { type, data: SAMPLE_PAYLOADS[type](index + 1) }
    };
    messages.push(message);
    const targets = endpoints.filter(
      item => item.applicationId === applicationId && item.kind !== 'polling' && item.status !== 'disabled' && subscribes(item, type)
    );
    targets.forEach((endpoint, targetIndex) => {
      const attemptStatus =
        outcome === 'failed' && targetIndex === 0
          ? 'failed'
          : outcome === 'sending'
            ? 'retrying'
            : outcome === 'pending' || outcome === 'aborted'
              ? 'pending'
              : 'success';
      if (outcome === 'aborted') return;
      attempts.push(buildAttempt({ message, endpoint, status: attemptStatus, createdAt }));
    });
  });
  return { messages, attempts };
};

const buildInbox = () =>
  [
    { source: 'GitHub 代码仓库', sourceId: 701, type: 'push', payload: { ref: 'refs/heads/master', repository: 'acme/shop', commits: 3 } },
    { source: 'Stripe 支付回调', sourceId: 702, type: 'payment_intent.succeeded', payload: { id: 'pi_3Nf2', amount: 29900, currency: 'cny' } },
    { source: 'GitHub 代码仓库', sourceId: 701, type: 'pull_request', payload: { action: 'opened', number: 128, title: 'feat: 订单导出' } },
    { source: 'Stripe 支付回调', sourceId: 702, type: 'charge.refunded', payload: { id: 'ch_9xk1', amount_refunded: 5000 } },
    { source: 'Shopify 店铺', sourceId: 703, type: 'orders/create', payload: { id: 450789469, total_price: '199.00' } }
  ].map((item, index) => Object.assign({ id: 1300 + index, webhookId: `wh_in_${7000 + index}`, receivedAt: isoAgo((index * 3 + 1) * HOUR) }, item));

const endpoints = clone(seed.endpoints).concat(
  clone(seed.pollingEndpoints).map(item => Object.assign({ eventTypes: [], channels: [], direction: 'outbound', secret: null }, item))
);
const delivery = buildDeliveryData(endpoints);

const state = {
  environments: clone(seed.environments),
  applications: clone(seed.applications),
  endpoints,
  messages: delivery.messages,
  attempts: delivery.attempts,
  eventTypes: clone(seed.eventTypes),
  channels: clone(seed.channels),
  ingestSources: clone(seed.ingestSources),
  streams: clone(seed.streams),
  sinks: clone(seed.sinks),
  operationalSubscriptions: clone(seed.operationalSubscriptions),
  customDomains: clone(seed.customDomains),
  inbox: buildInbox(),
  transformations: clone(seed.transformations),
  playTokens: {}
};

const getArgs = (props = {}) => Object.assign({}, props.params, props.data);
const has = value => value != null && value !== '';
const includesText = (value, keyword) =>
  String(value || '')
    .toLowerCase()
    .includes(String(keyword).toLowerCase());
const findById = (rows, id) => rows.find(item => String(item.id) === String(id));

const pageOf = (rows, props = {}) => {
  const args = getArgs(props);
  const currentPage = Math.max(1, Number(args.currentPage) || 1);
  const perPage = Math.min(100, Math.max(1, Number(args.perPage) || 20));
  let list = rows;
  ['applicationId', 'messageId', 'endpointId', 'streamId', 'environmentId'].forEach(key => {
    if (has(args[key])) {
      list = list.filter(item => String(item[key]) === String(args[key]));
    }
  });
  ['status', 'type', 'kind', 'region'].forEach(key => {
    if (has(args[key])) {
      list = list.filter(item => item[key] === args[key]);
    }
  });
  if (has(args.name)) {
    list = list.filter(item => includesText(item.name, args.name) || includesText(item.displayName, args.name) || includesText(item.url, args.name));
  }
  if (has(args.uid)) {
    list = list.filter(item => includesText(item.uid, args.uid));
  }
  if (has(args.eventId)) {
    list = list.filter(item => includesText(item.eventId, args.eventId));
  }
  const start = (currentPage - 1) * perPage;
  return { pageData: list.slice(start, start + perPage), totalCount: list.length };
};

const crudMock = (collectionName, { createDefaults, view = item => item } = {}) => ({
  list: {
    loader: props => {
      const result = pageOf(state[collectionName], props);
      return Object.assign(result, { pageData: result.pageData.map(view) });
    }
  },
  detail: {
    loader: props => {
      const item = findById(state[collectionName], getArgs(props).id);
      return item ? view(item) : null;
    }
  },
  create: {
    loader: ({ data } = {}) => {
      const record = Object.assign(
        { id: nextId(), status: 'active', createdAt: new Date().toISOString() },
        createDefaults?.(data || {}) || {},
        data || {}
      );
      state[collectionName].unshift(record);
      return view(record);
    }
  },
  save: {
    loader: ({ data } = {}) => {
      const index = state[collectionName].findIndex(item => String(item.id) === String(data?.id));
      if (index === -1) {
        throw new Error('记录不存在');
      }
      state[collectionName][index] = Object.assign({}, state[collectionName][index], data);
      return view(state[collectionName][index]);
    }
  },
  remove: {
    loader: ({ data } = {}) => {
      state[collectionName] = state[collectionName].filter(item => String(item.id) !== String(data?.id));
      return {};
    }
  }
});

const endpointView = item => Object.assign({}, item, { secret: maskSecret(item.secret) });

const refreshMessageStatus = messageId => {
  const message = findById(state.messages, messageId);
  if (!message) return;
  const list = state.attempts.filter(item => String(item.messageId) === String(messageId));
  if (list.length && list.every(item => item.status === 'success')) {
    message.status = 'success';
  }
};

const dispatchMessage = message => {
  const targets = state.endpoints.filter(
    item =>
      String(item.applicationId) === String(message.applicationId) &&
      item.kind !== 'polling' &&
      item.status === 'active' &&
      subscribes(item, message.type)
  );
  targets.forEach(endpoint => {
    state.attempts.unshift(buildAttempt({ message, endpoint, status: 'success', createdAt: message.createdAt }));
  });
  message.status = 'success';
};

const createMessage = data => {
  const message = Object.assign({ id: nextId(), channels: [], createdAt: new Date().toISOString(), status: 'pending' }, data, {
    eventId: data.eventId || `evt_${Date.now()}`
  });
  state.messages.unshift(message);
  dispatchMessage(message);
  return message;
};

const buildPlayRequest = (token, index) => ({
  id: nextId(),
  statusCode: index === 1 ? 500 : 200,
  receivedAt: isoAgo(index * 60 * 1000),
  headers: { 'webhook-id': `msg_play_${index + 1}`, 'content-type': 'application/json' },
  body: { type: 'order.created', data: SAMPLE_PAYLOADS['order.created'](index + 1) }
});

const webhookMock = {
  webhookEnvironment: Object.assign(
    crudMock('environments', {
      createDefaults: () => ({
        region: 'default',
        settings: { retentionPolicy: 'keep', autoDisable: true, enableRetry: true, enableTransformations: true }
      })
    }),
    {
      list: {
        // 与后端保持一致：统一返回 { pageData, totalCount }
        loader: props => pageOf(state.environments, props)
      },
      remove: {
        loader: ({ data } = {}) => {
          const id = String(data?.id);
          const bound = state.applications.filter(item => String(item.environmentId) === id).length;
          if (bound > 0) {
            throw new Error(`环境下仍有 ${bound} 个应用，无法删除`);
          }
          state.environments = state.environments.filter(item => String(item.id) !== id);
          return {};
        }
      },
      export: {
        loader: ({ data } = {}) => {
          const environment = findById(state.environments, data?.id);
          if (!environment) throw new Error('环境不存在');
          const applications = state.applications.filter(item => String(item.environmentId) === String(environment.id));
          const appIds = new Set(applications.map(item => String(item.id)));
          const endpoints = state.endpoints.filter(item => appIds.has(String(item.applicationId)));
          return {
            version: 1,
            exportedAt: new Date().toISOString(),
            environment: {
              name: environment.name,
              region: environment.region,
              uid: environment.uid,
              settings: environment.settings || {}
            },
            applications: applications.map(item => ({
              uid: item.uid || null,
              name: item.name,
              description: item.description || null,
              throttleRate: item.throttleRate,
              region: item.region,
              status: item.status,
              metadata: item.metadata || {}
            })),
            endpoints: endpoints.map(item => ({
              applicationUid: findById(state.applications, item.applicationId)?.uid || null,
              applicationName: findById(state.applications, item.applicationId)?.name || null,
              uid: item.uid || null,
              name: item.name || null,
              url: item.url,
              secret: '***',
              eventTypes: item.eventTypes || [],
              channels: item.channels || [],
              headers: item.headers || {},
              kind: item.kind || 'http',
              status: item.status
            })),
            transformations: [],
            channels: []
          };
        }
      },
      import: {
        loader: ({ data } = {}) => {
          if (data?.dryRun) {
            return {
              dryRun: true,
              mode: data?.mode || 'create',
              plan: { environment: { action: 'create' }, applications: [], endpoints: [] },
              secrets: []
            };
          }
          const snapshot = data?.snapshot || {};
          const envMeta = snapshot.environment || {};
          const environment = Object.assign(
            { id: nextId(), region: 'default', settings: {} },
            envMeta,
            data?.targetEnvironmentId ? findById(state.environments, data.targetEnvironmentId) || {} : {}
          );
          if (!data?.targetEnvironmentId) {
            state.environments.unshift(environment);
          }
          const secrets = [];
          (snapshot.applications || []).forEach(appItem => {
            const app = Object.assign({ id: nextId(), environmentId: environment.id, status: 'active' }, appItem);
            state.applications.unshift(app);
            (snapshot.endpoints || [])
              .filter(item => item.applicationUid === app.uid || item.applicationName === app.name)
              .forEach(epItem => {
                const secret = randomKey('whsec_', 24);
                const endpoint = Object.assign({ id: nextId(), applicationId: app.id, status: 'active', secret }, epItem, {
                  secret
                });
                state.endpoints.unshift(endpoint);
                secrets.push({ endpointId: endpoint.id, endpointName: endpoint.name, secret });
              });
          });
          return { dryRun: false, mode: data?.mode || 'create', environmentId: environment.id, plan: {}, secrets };
        }
      }
    }
  ),
  webhookApplication: Object.assign(
    crudMock('applications', {
      createDefaults: data => ({ uid: randomKey('app_', 8), region: data?.region || 'default', environmentId: data?.environmentId })
    }),
    {
      remove: {
        loader: ({ data } = {}) => {
          const id = String(data?.id);
          state.applications = state.applications.filter(item => String(item.id) !== id);
          state.endpoints = state.endpoints.filter(item => String(item.applicationId) !== id);
          state.messages = state.messages.filter(item => String(item.applicationId) !== id);
          state.attempts = state.attempts.filter(item => String(item.applicationId) !== id);
          return {};
        }
      }
    }
  ),
  webhookEndpoint: Object.assign(
    crudMock('endpoints', {
      view: endpointView,
      createDefaults: data =>
        data.kind === 'polling'
          ? { url: `${MOCK_ORIGIN}/polling/${randomKey('poll_', 12)}`, eventTypes: [], channels: [], secret: null }
          : { secret: randomKey('whsec_', 32), direction: 'outbound', channels: [] }
    }),
    {
      setStatus: {
        loader: ({ data } = {}) => {
          const item = findById(state.endpoints, data?.id);
          if (item) item.status = data.status;
          return item ? endpointView(item) : {};
        }
      },
      rotateSecret: {
        loader: ({ data } = {}) => {
          const item = findById(state.endpoints, data?.id);
          const secret = randomKey('whsec_', 32);
          if (item) item.secret = secret;
          return { secret };
        }
      },
      test: {
        loader: ({ data } = {}) => {
          const endpoint = findById(state.endpoints, data?.id);
          const message = createMessage({
            applicationId: endpoint?.applicationId ?? data?.applicationId,
            type: data?.eventType || 'test.event',
            payload: data?.payload || {}
          });
          return { ok: true, messageId: message.id };
        }
      },
      saveHeaders: {
        loader: ({ data } = {}) => {
          const item = findById(state.endpoints, data?.id);
          if (!item) return {};
          item.headers = data?.mode === 'replace' ? data.headers || {} : Object.assign({}, item.headers || {}, data?.headers || {});
          return endpointView(item);
        }
      }
    }
  ),
  webhookStats: {
    overview: {
      loader: ({ data } = {}) => {
        const endTime = data?.endTime ? new Date(data.endTime).getTime() : Date.now();
        const startTime = data?.startTime ? new Date(data.startTime).getTime() : endTime - 24 * HOUR;
        const inWindow = item => {
          const ts = new Date(item.createdAt).getTime();
          return ts >= startTime && ts <= endTime;
        };
        const matchApp = item => !has(data?.applicationId) || String(item.applicationId) === String(data.applicationId);
        const matchEndpoint = item => !has(data?.endpointId) || String(item.endpointId || item.id) === String(data.endpointId);
        const messages = state.messages.filter(item => inWindow(item) && matchApp(item));
        // 与后端一致：时间窗内 attempt；applicationId / endpointId 过滤
        const filteredAttempts = state.attempts.filter(item => inWindow(item) && matchApp(item) && matchEndpoint(item));
        const endpoints = state.endpoints.filter(item => matchApp(item) && (!has(data?.endpointId) || String(item.id) === String(data.endpointId)));
        const applications = state.applications.filter(item => !has(data?.applicationId) || String(item.id) === String(data.applicationId));

        const byStatus = (list, key = 'status') =>
          list.reduce((acc, item) => {
            const status = item[key] || 'pending';
            acc[status] = (acc[status] || 0) + 1;
            return acc;
          }, {});
        const messageByStatus = byStatus(messages);
        const attemptByStatus = byStatus(filteredAttempts);
        const endpointByStatus = byStatus(endpoints);
        // retrying 仍会再投，不算已结束
        const finished = (attemptByStatus.success || 0) + (attemptByStatus.failed || 0);
        const eventMap = messages.reduce((acc, item) => {
          const type = item.type || '-';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        return {
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
          messages: { byStatus: messageByStatus, total: messages.length },
          attempts: {
            byStatus: attemptByStatus,
            total: filteredAttempts.length,
            finished,
            successCount: attemptByStatus.success || 0,
            successRatio: finished > 0 ? (attemptByStatus.success || 0) / finished : null
          },
          events: {
            top: Object.entries(eventMap)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 6)
              .map(([key, value]) => ({ key, label: key, value }))
          },
          endpoints: { total: endpoints.length, byStatus: endpointByStatus },
          applications: { total: applications.length },
          attention: {
            failedMessages: messages.filter(item => item.status === 'failed').slice(0, 8),
            unhealthyEndpoints: endpoints.filter(item => item.status && item.status !== 'active').slice(0, 20)
          }
        };
      }
    },
    endpoint: {
      loader: ({ data } = {}) => {
        if (!has(data?.endpointId)) {
          throw new Error('缺少端点 ID');
        }
        const overview = webhookMock.webhookStats.overview.loader({ data });
        return {
          endpointId: data.endpointId,
          startTime: overview.startTime,
          endTime: overview.endTime,
          attempts: overview.attempts
        };
      }
    }
  },
  webhookMessage: Object.assign(crudMock('messages'), {
    create: { loader: ({ data } = {}) => createMessage(data || {}) },
    expunge: {
      loader: ({ data } = {}) => {
        const item = findById(state.messages, data?.id);
        if (item) {
          item.payload = null;
          item.rawBody = null;
        }
        return { id: data?.id, expunged: !!item };
      }
    },
    expungeBatch: {
      loader: ({ data } = {}) => {
        const ids = data?.ids || [];
        let expunged = 0;
        ids.forEach(id => {
          const item = findById(state.messages, id);
          if (item) {
            item.payload = null;
            item.rawBody = null;
            expunged += 1;
          }
        });
        return { expunged, requested: ids.length };
      }
    },
    expungeByApplication: {
      loader: ({ data } = {}) => {
        const targets = state.messages.filter(item => String(item.applicationId) === String(data?.applicationId));
        targets.forEach(item => {
          item.payload = null;
          item.rawBody = null;
        });
        return { expunged: targets.length, applicationId: data?.applicationId };
      }
    }
  }),
  webhookAttempt: Object.assign(crudMock('attempts'), {
    resend: {
      loader: ({ data } = {}) => {
        const attempt = findById(state.attempts, data?.id);
        if (attempt) {
          Object.assign(attempt, {
            status: 'success',
            responseStatus: 200,
            duration: 132,
            retryCount: (attempt.retryCount || 0) + 1,
            createdAt: new Date().toISOString()
          });
          refreshMessageStatus(attempt.messageId);
        }
        return { id: data?.id, status: 'success' };
      }
    },
    recoverFailed: {
      loader: ({ data } = {}) => {
        const since = data?.startTime ? new Date(data.startTime).getTime() : 0;
        const targets = state.attempts.filter(
          item =>
            item.status === 'failed' &&
            new Date(item.createdAt).getTime() >= since &&
            (!has(data?.applicationId) || String(item.applicationId) === String(data.applicationId))
        );
        targets.forEach(item => {
          Object.assign(item, { status: 'success', responseStatus: 200, duration: 140, retryCount: (item.retryCount || 0) + 1 });
          refreshMessageStatus(item.messageId);
        });
        return { recovered: targets.length };
      }
    },
    replayMissing: { loader: () => ({ replayed: 0 }) },
    bulkReplay: {
      loader: ({ data } = {}) => {
        const msgIds = data?.msgIds || [];
        let replayed = 0;
        msgIds.forEach(messageId => {
          const attempts = state.attempts.filter(
            item => String(item.messageId) === String(messageId) && (!has(data?.endpointId) || String(item.endpointId) === String(data.endpointId))
          );
          attempts.forEach(item => {
            Object.assign(item, { status: 'pending', responseBody: null, retryCount: (item.retryCount || 0) + 1 });
            replayed += 1;
          });
          const message = findById(state.messages, messageId);
          if (message && message.status === 'aborted') {
            message.status = 'pending';
          }
        });
        return { replayed, messages: msgIds.length };
      }
    },
    clearResponseBody: {
      loader: ({ data } = {}) => {
        let targets = state.attempts;
        if (Array.isArray(data?.ids) && data.ids.length) {
          targets = targets.filter(item => data.ids.map(String).includes(String(item.id)));
        } else if (data?.messageId) {
          targets = targets.filter(item => String(item.messageId) === String(data.messageId));
        } else if (data?.applicationId) {
          targets = targets.filter(item => String(item.applicationId) === String(data.applicationId));
        }
        targets.forEach(item => {
          item.responseBody = null;
          item.responseHeaders = {};
        });
        return { cleared: targets.length };
      }
    }
  }),
  webhookEventType: Object.assign(crudMock('eventTypes', { createDefaults: () => ({ featureFlags: [], examples: [] }) }), {
    catalog: { loader: () => state.eventTypes.filter(item => item.status === 'active') },
    schema: {
      loader: props => state.eventTypes.find(item => item.name === getArgs(props).name)?.schema || {}
    },
    importOpenApi: {
      loader: ({ data } = {}) => {
        const document = typeof data?.document === 'string' ? JSON.parse(data.document) : data?.document || {};
        const names = Object.keys(document.webhooks || {});
        names
          .filter(name => !state.eventTypes.some(item => item.name === name))
          .forEach(name => {
            const operation = document.webhooks[name]?.post || {};
            state.eventTypes.unshift({
              id: nextId(),
              name,
              displayName: operation.summary || name,
              groupName: name.split('.')[0],
              description: operation.description || '',
              status: 'active',
              featureFlags: [],
              schema: operation.requestBody?.content?.['application/json']?.schema || { type: 'object' },
              examples: []
            });
          });
        return { imported: names.length };
      }
    },
    generateSdk: {
      loader: () => {
        const toTypeName = name =>
          name
            .split(/[._-]/)
            .map(part => part.charAt(0).toUpperCase() + part.slice(1))
            .join('');
        const active = state.eventTypes.filter(item => item.status === 'active');
        const blocks = active.map(item => {
          const props = Object.entries(item.schema?.properties || {}).map(([key, value]) => {
            const type = value.type === 'integer' ? 'number' : value.type || 'unknown';
            const optional = (item.schema?.required || []).includes(key) ? '' : '?';
            return `  ${key}${optional}: ${type};`;
          });
          return `/** ${item.displayName || item.name} */\nexport interface ${toTypeName(item.name)} {\n${props.length ? props.join('\n') : '  [key: string]: unknown;'}\n}`;
        });
        const map = `export interface WebhookEventMap {\n${active.map(item => `  '${item.name}': ${toTypeName(item.name)};`).join('\n')}\n}`;
        return { typescript: `${blocks.join('\n\n')}\n\n${map}\n` };
      }
    },
    copy: {
      loader: ({ data } = {}) => {
        const source = findById(state.eventTypes, data?.id);
        if (!source) return null;
        const copied = Object.assign(clone(source), {
          id: nextId(),
          name: `${source.name}.copy`,
          displayName: `${source.displayName || source.name}（副本）`
        });
        state.eventTypes.unshift(copied);
        return copied;
      }
    }
  }),
  webhookInbox: { list: { loader: props => pageOf(state.inbox, props) } },
  webhookChannel: crudMock('channels'),
  webhookIngest: {
    providers: { loader: () => ['github', 'stripe', 'clerk', 'shopify', 'slack', 'genericWebhook'] },
    source: crudMock('ingestSources', {
      createDefaults: () => {
        const uid = randomKey('src_', 8);
        return { uid, ingestUrl: `${MOCK_ORIGIN}/ingest/source/${uid}/in/${randomKey('tk_', 8)}` };
      }
    }),
    rotateToken: {
      loader: ({ data } = {}) => {
        const source = findById(state.ingestSources, data?.sourceId);
        const token = randomKey('tk_', 16);
        const ingestUrl = `${MOCK_ORIGIN}/ingest/source/${source?.uid || 'src'}/in/${token}`;
        if (source) source.ingestUrl = ingestUrl;
        return { token, ingestUrl };
      }
    },
    expireToken: { loader: () => ({}) }
  },
  webhookStream: Object.assign(
    crudMock('streams', {
      view: item =>
        Object.assign({}, item, {
          sinkTypes: Array.from(new Set(state.sinks.filter(sink => String(sink.streamId) === String(item.id)).map(sink => sink.type)))
        })
    }),
    {
      remove: {
        loader: ({ data } = {}) => {
          state.streams = state.streams.filter(item => String(item.id) !== String(data?.id));
          state.sinks = state.sinks.filter(item => String(item.streamId) !== String(data?.id));
          return {};
        }
      },
      sink: {
        list: {
          loader: ({ urlParams } = {}) => pageOf(state.sinks, { data: { streamId: urlParams?.streamId, perPage: 100 } })
        },
        detail: {
          loader: ({ urlParams, params } = {}) => {
            const item = findById(state.sinks, params?.id);
            if (!item || String(item.streamId) !== String(urlParams?.streamId)) {
              throw new Error('Sink 不存在');
            }
            return item;
          }
        },
        create: {
          loader: ({ urlParams, data } = {}) => {
            const record = Object.assign({ id: nextId(), status: 'active', config: {}, transformation: null }, data || {}, {
              streamId: Number(urlParams?.streamId) || urlParams?.streamId
            });
            state.sinks.unshift(record);
            return record;
          }
        },
        save: {
          loader: ({ data } = {}) => {
            const index = state.sinks.findIndex(item => String(item.id) === String(data?.id));
            if (index === -1) throw new Error('记录不存在');
            state.sinks[index] = Object.assign({}, state.sinks[index], data);
            return state.sinks[index];
          }
        },
        saveHeaders: {
          loader: ({ data } = {}) => {
            const index = state.sinks.findIndex(item => String(item.id) === String(data?.id));
            if (index === -1) throw new Error('记录不存在');
            const config = Object.assign({}, state.sinks[index].config || {});
            config.headers = data?.mode === 'replace' ? data.headers || {} : Object.assign({}, config.headers || {}, data?.headers || {});
            state.sinks[index] = Object.assign({}, state.sinks[index], { config });
            return state.sinks[index];
          }
        },
        saveTransformation: {
          loader: ({ data } = {}) => {
            const index = state.sinks.findIndex(item => String(item.id) === String(data?.id));
            if (index === -1) throw new Error('记录不存在');
            state.sinks[index] = Object.assign({}, state.sinks[index], { transformation: data?.transformation });
            return state.sinks[index];
          }
        },
        remove: {
          loader: ({ data } = {}) => {
            state.sinks = state.sinks.filter(item => String(item.id) !== String(data?.id));
            return {};
          }
        }
      },
      publishEvents: { loader: () => ({ accepted: 1 }) }
    }
  ),
  webhookPolling: {
    list: { loader: props => pageOf(state.endpoints.filter(item => item.kind === 'polling').map(endpointView), props) },
    credentials: {
      loader: ({ data } = {}) => {
        const endpoint = findById(state.endpoints, data?.endpointId);
        return { url: endpoint?.url || `${MOCK_ORIGIN}/polling/${randomKey('poll_', 12)}`, apiKey: randomKey('pk_live_', 32) };
      }
    }
  },
  webhookPortal: {
    access: {
      loader: ({ data } = {}) => {
        const token = randomKey('portal_', 24);
        const query = new URLSearchParams({ token, applicationId: String(data?.applicationId ?? '') });
        if (data?.next) query.set('next', data.next);
        return { token, url: `https://webhooks.acme.com/portal?${query.toString()}`, expiresAt: new Date(Date.now() + 7 * 24 * HOUR).toISOString() };
      }
    },
    expireAll: { loader: () => ({ expired: 2 }) },
    session: {
      loader: ({ params } = {}) => ({ applicationId: 101, featureFlags: [], token: params?.token })
    }
  },
  webhookOperational: {
    list: { loader: props => pageOf(state.operationalSubscriptions, props) },
    detail: {
      loader: ({ params } = {}) => {
        const item = findById(state.operationalSubscriptions, params?.id);
        return item ? Object.assign({}, item, { secret: item.secret ? `${String(item.secret).slice(0, 9)}***` : item.secret }) : {};
      }
    },
    subscribe: {
      loader: ({ data } = {}) => {
        const record = Object.assign({ id: nextId(), status: 'active', headers: {}, secret: randomKey('whsec_', 24) }, data || {});
        state.operationalSubscriptions.unshift(record);
        return Object.assign({}, record, { secret: `${String(record.secret).slice(0, 9)}***` });
      }
    },
    save: {
      loader: ({ data } = {}) => {
        const item = findById(state.operationalSubscriptions, data?.id);
        if (!item) return {};
        Object.assign(item, data);
        return Object.assign({}, item, { secret: item.secret ? `${String(item.secret).slice(0, 9)}***` : item.secret });
      }
    },
    remove: {
      loader: ({ data } = {}) => {
        state.operationalSubscriptions = state.operationalSubscriptions.filter(item => String(item.id) !== String(data?.id));
        return {};
      }
    },
    rotateSecret: {
      loader: ({ data } = {}) => {
        const item = findById(state.operationalSubscriptions, data?.id);
        const secret = randomKey('whsec_', 24);
        if (item) item.secret = secret;
        return { id: data?.id, secret };
      }
    },
    saveHeaders: {
      loader: ({ data } = {}) => {
        const item = findById(state.operationalSubscriptions, data?.id);
        if (!item) return {};
        item.headers = data?.mode === 'replace' ? data.headers || {} : Object.assign({}, item.headers || {}, data?.headers || {});
        return Object.assign({}, item, { secret: item.secret ? `${String(item.secret).slice(0, 9)}***` : item.secret });
      }
    }
  },
  webhookPlay: {
    generate: {
      loader: () => {
        const token = randomKey('play_', 16);
        state.playTokens[token] = {
          forceStatusCode: null,
          randomFailureRate: 0,
          echoBody: false,
          history: [0, 1, 2].map(index => buildPlayRequest(token, index))
        };
        return { token, url: `${MOCK_ORIGIN}/play/in/${token}` };
      }
    },
    configure: {
      loader: ({ data } = {}) => {
        const target = state.playTokens[data?.token];
        if (target) Object.assign(target, data);
        return target || {};
      }
    },
    history: {
      loader: ({ urlParams } = {}) => {
        const history = state.playTokens[urlParams?.token]?.history || [];
        return { pageData: history, totalCount: history.length };
      }
    },
    clear: {
      loader: ({ urlParams } = {}) => {
        const target = state.playTokens[urlParams?.token];
        if (target) target.history = [];
        return {};
      }
    }
  },
  webhookTransformation: {
    get: {
      loader: props => {
        const endpointId = getArgs(props).endpointId;
        return state.transformations[endpointId] || { endpointId, code: '', enabled: false, variables: {} };
      }
    },
    save: {
      loader: ({ data } = {}) => {
        state.transformations[data.endpointId] = Object.assign({}, data);
        return state.transformations[data.endpointId];
      }
    },
    test: {
      loader: ({ data } = {}) => {
        const input = data?.input || {};
        if (/cancel\s*=\s*true/.test(data?.code || '')) {
          return { canceled: true, output: null };
        }
        return { canceled: false, output: Object.assign({}, input, { payload: Object.assign({}, input.payload, { transformed: true }) }) };
      }
    }
  },
  webhookScheduler: {
    tick: {
      loader: () => {
        const pending = state.attempts.filter(item => item.status === 'pending' || item.status === 'retrying');
        pending.forEach(item => {
          Object.assign(item, { status: 'success', responseStatus: 200, duration: 160 });
          refreshMessageStatus(item.messageId);
        });
        state.messages.filter(item => item.status === 'pending' || item.status === 'sending').forEach(dispatchMessage);
        return { processed: pending.length };
      }
    }
  },
  webhookRetention: {
    cleanup: { loader: () => ({ deleted: 0 }) }
  },
  webhookDomain: crudMock('customDomains', {
    createDefaults: data => ({
      cnameTarget: `${data.service || 'portal'}.hooks.example.com`,
      status: 'pending',
      tlsStatus: 'pending',
      region: 'default'
    })
  })
};

export default webhookMock;
export { state as webhookMockState };
