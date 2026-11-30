/**
 * 状态字典：type 对齐 TablePage status/tag 渲染器（default / processing / success / warning / error），
 * labelId 为 locale key，展示时经 formatMessage 转换
 */
export const MESSAGE_STATUS = {
  pending: { type: 'default', labelId: 'StatusPending' },
  sending: { type: 'processing', labelId: 'StatusSending' },
  success: { type: 'success', labelId: 'StatusSuccess' },
  failed: { type: 'error', labelId: 'StatusFailed' },
  aborted: { type: 'warning', labelId: 'StatusAborted' }
};

export const ATTEMPT_STATUS = {
  pending: { type: 'default', labelId: 'StatusPending' },
  sending: { type: 'processing', labelId: 'StatusSending' },
  success: { type: 'success', labelId: 'StatusSuccess' },
  failed: { type: 'error', labelId: 'StatusFailed' },
  retrying: { type: 'warning', labelId: 'StatusRetrying' }
};

export const ENDPOINT_STATUS = {
  active: { type: 'success', labelId: 'StatusActive' },
  paused: { type: 'warning', labelId: 'StatusPaused' },
  disabled: { type: 'error', labelId: 'StatusDisabled' }
};

export const RESOURCE_STATUS = {
  active: { type: 'success', labelId: 'StatusActive' },
  disabled: { type: 'default', labelId: 'StatusDisabled' }
};

export const DOMAIN_STATUS = {
  pending: { type: 'processing', labelId: 'DomainPending' },
  verified: { type: 'success', labelId: 'DomainVerified' },
  failed: { type: 'error', labelId: 'DomainFailed' }
};

export const TLS_STATUS = {
  pending: { type: 'processing', labelId: 'TlsPending' },
  issued: { type: 'success', labelId: 'TlsIssued' },
  failed: { type: 'error', labelId: 'TlsFailed' }
};

export const ENDPOINT_KIND = {
  http: { type: 'default', labelId: 'KindHttp' },
  fifo: { type: 'processing', labelId: 'KindFifo' },
  polling: { type: 'default', labelId: 'KindPolling' },
  sink: { type: 'default', labelId: 'KindSink' }
};

export const DOMAIN_SERVICES = ['ingest', 'portal', 'catalog', 'polling', 'mcp'];

export const INGEST_PROVIDERS = ['github', 'stripe', 'clerk', 'shopify', 'slack', 'genericWebhook'];

export const SINK_TYPES = [
  'amazonS3',
  'amazonSQS',
  'snowflake',
  'bigQuery',
  'rabbitMQ',
  'datadog',
  'clickHouse',
  'eventBridge',
  'azureBlob',
  'googleCloudStorage'
];

export const OPERATIONAL_EVENTS = [
  'endpoint.disabled',
  'endpoint.enabled',
  'message.attempt.exhausted',
  'message.created',
  'message.delivered',
  'application.created',
  'application.removed'
];

/** 字典值 → { type, text }，未知值原样展示 */
export const getStatus = (map, value, formatMessage) => {
  const target = map[value];
  if (!target) {
    return { type: 'default', text: value == null || value === '' ? '-' : String(value) };
  }
  return { type: target.type, text: formatMessage({ id: target.labelId }) };
};

export const toOptions = (map, formatMessage) => Object.keys(map).map(value => ({ value, label: formatMessage({ id: map[value].labelId }) }));

export const toPlainOptions = list => list.map(value => ({ value, label: value }));
