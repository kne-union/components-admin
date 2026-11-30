import { createFormatMessage } from './withLocale';

const taskStatus = ({ locale }) => {
  const formatMessage = createFormatMessage(locale);
  return [
    { description: formatMessage({ id: 'PendingExecution' }), value: 'pending', type: 'info' },
    { description: formatMessage({ id: 'Running' }), value: 'running', type: 'progress' },
    { description: formatMessage({ id: 'Waiting' }), value: 'waiting', type: 'info' },
    { description: formatMessage({ id: 'Success' }), value: 'success', type: 'success' },
    { description: formatMessage({ id: 'Failed' }), value: 'failed', type: 'danger' },
    { description: formatMessage({ id: 'Canceled' }), value: 'canceled' }
  ];
};

const taskType = ({ locale }) => {
  const formatMessage = createFormatMessage(locale);
  return [
    { value: 'webhook.recover-failed', description: formatMessage({ id: 'TaskTypeWebhookRecoverFailed' }) },
    { value: 'webhook.replay-missing', description: formatMessage({ id: 'TaskTypeWebhookReplayMissing' }) },
    { value: 'webhook.import-openapi', description: formatMessage({ id: 'TaskTypeWebhookImportOpenApi' }) }
  ];
};

const enums = { taskStatus, taskType };

export default enums;
