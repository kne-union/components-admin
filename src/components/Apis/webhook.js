/**
 * Webhook 管理 API 配置（对齐 @kne/fastify-webhook）
 * 每个分组提供 { url, method }，供 Fetch / TablePage / ajax 使用。
 */

const prefix = '/api/v1/webhook';

const crud = resource => ({
  list: { url: `${prefix}/${resource}/list`, method: 'GET' },
  detail: { url: `${prefix}/${resource}/detail`, method: 'GET' },
  create: { url: `${prefix}/${resource}/create`, method: 'POST' },
  save: { url: `${prefix}/${resource}/save`, method: 'POST' },
  remove: { url: `${prefix}/${resource}/remove`, method: 'POST' }
});

const getWebhookApis = () => ({
  webhookApplication: crud('application'),
  webhookEndpoint: Object.assign(crud('endpoint'), {
    setStatus: { url: `${prefix}/endpoint/set-status`, method: 'POST' },
    rotateSecret: { url: `${prefix}/endpoint/rotate-secret`, method: 'POST' },
    test: { url: `${prefix}/endpoint/test`, method: 'POST' },
    saveHeaders: { url: `${prefix}/endpoint/headers/save`, method: 'POST' }
  }),
  webhookMessage: Object.assign(crud('message'), {
    createBatch: { url: `${prefix}/message/create-batch`, method: 'POST' },
    expunge: { url: `${prefix}/message/expunge`, method: 'POST' },
    expungeBatch: { url: `${prefix}/message/expunge-batch`, method: 'POST' },
    expungeByApplication: { url: `${prefix}/message/expunge-by-application`, method: 'POST' }
  }),
  webhookAttempt: Object.assign(crud('attempt'), {
    resend: { url: `${prefix}/attempt/resend`, method: 'POST' },
    recoverFailed: { url: `${prefix}/attempt/recover-failed`, method: 'POST' },
    replayMissing: { url: `${prefix}/attempt/replay-missing`, method: 'POST' },
    bulkReplay: { url: `${prefix}/attempt/bulk-replay`, method: 'POST' },
    clearResponseBody: { url: `${prefix}/attempt/clear-response-body`, method: 'POST' }
  }),
  webhookStats: {
    overview: { url: `${prefix}/stats/overview`, method: 'POST' },
    endpoint: { url: `${prefix}/stats/endpoint`, method: 'POST' }
  },
  webhookEventType: Object.assign(crud('event-type'), {
    catalog: { url: `${prefix}/event-type/catalog`, method: 'GET' },
    schema: { url: `${prefix}/event-type/schema`, method: 'GET' },
    importOpenApi: { url: `${prefix}/event-type/import-openapi`, method: 'POST' },
    generateSdk: { url: `${prefix}/event-type/generate-sdk`, method: 'POST' },
    copy: { url: `${prefix}/event-type/copy`, method: 'POST' }
  }),
  webhookInbox: { list: { url: `${prefix}/inbox/list`, method: 'GET' } },
  webhookIngest: {
    providers: { url: `${prefix}/ingest/providers`, method: 'GET' },
    source: crud('ingest/source'),
    rotateToken: { url: `${prefix}/ingest/token/rotate`, method: 'POST' },
    expireToken: { url: `${prefix}/ingest/token/expire`, method: 'POST' }
  },
  webhookStream: Object.assign(crud('stream'), {
    sink: {
      create: { url: `${prefix}/stream/{streamId}/sink/create`, method: 'POST' },
      save: { url: `${prefix}/stream/{streamId}/sink/save`, method: 'POST' },
      remove: { url: `${prefix}/stream/{streamId}/sink/remove`, method: 'POST' },
      list: { url: `${prefix}/stream/{streamId}/sink/list`, method: 'GET' },
      detail: { url: `${prefix}/stream/{streamId}/sink/detail`, method: 'GET' },
      saveHeaders: { url: `${prefix}/stream/{streamId}/sink/headers/save`, method: 'POST' },
      saveTransformation: { url: `${prefix}/stream/{streamId}/sink/transformation/save`, method: 'POST' }
    },
    publishEvents: { url: `${prefix}/stream/{streamId}/events`, method: 'POST' }
  }),
  webhookPolling: {
    list: { url: `${prefix}/polling-endpoint/list`, method: 'GET' },
    credentials: { url: `${prefix}/polling-endpoint/credentials`, method: 'POST' }
  },
  webhookPortal: {
    access: { url: `${prefix}/authentication/app-portal-access`, method: 'POST' },
    expireAll: { url: `${prefix}/authentication/app-portal-expire-all`, method: 'POST' },
    session: { url: `${prefix}/authentication/portal-session`, method: 'GET' }
  },
  webhookOperational: {
    subscribe: { url: `${prefix}/operational-webhook/subscribe`, method: 'POST' },
    list: { url: `${prefix}/operational-webhook/list`, method: 'GET' },
    detail: { url: `${prefix}/operational-webhook/detail`, method: 'GET' },
    save: { url: `${prefix}/operational-webhook/save`, method: 'POST' },
    remove: { url: `${prefix}/operational-webhook/remove`, method: 'POST' },
    rotateSecret: { url: `${prefix}/operational-webhook/rotate-secret`, method: 'POST' },
    saveHeaders: { url: `${prefix}/operational-webhook/headers/save`, method: 'POST' }
  },
  webhookPlay: {
    generate: { url: `${prefix}/play/token/generate`, method: 'POST' },
    configure: { url: `${prefix}/play/configure`, method: 'POST' },
    history: { url: `${prefix}/play/history/{token}`, method: 'GET' },
    clear: { url: `${prefix}/play/history/{token}`, method: 'DELETE' }
  },
  webhookTransformation: {
    save: { url: `${prefix}/transformation/save`, method: 'POST' },
    get: { url: `${prefix}/transformation/get`, method: 'GET' },
    test: { url: `${prefix}/transformation/test`, method: 'POST' }
  },
  webhookScheduler: {
    tick: { url: `${prefix}/scheduler/tick`, method: 'POST' }
  },
  webhookRetention: {
    cleanup: { url: `${prefix}/retention/cleanup`, method: 'POST' }
  },
  webhookDomain: crud('custom-domain'),
  webhookEnvironment: Object.assign(crud('environment'), {
    export: { url: `${prefix}/environment/export`, method: 'POST' },
    import: { url: `${prefix}/environment/import`, method: 'POST' }
  }),
  webhookChannel: crud('channel')
});

export default getWebhookApis;
export { getWebhookApis, prefix as webhookApiPrefix };
