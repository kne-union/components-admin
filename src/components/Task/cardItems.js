import { Tag } from 'antd';
import { formatDateTime } from '../MailGateway/CardList';
import formatScheduledExecutionLabel from './formatScheduledExecutionLabel';

const ENUM_TAG_COLOR = {
  success: 'success',
  danger: 'error',
  progress: 'warning',
  info: 'processing',
  warning: 'warning',
  default: 'default'
};

const TASK_STATUS_TAG = {
  pending: { id: 'PendingExecution', type: 'info' },
  running: { id: 'Running', type: 'progress' },
  waiting: { id: 'Waiting', type: 'info' },
  success: { id: 'Success', type: 'success' },
  failed: { id: 'Failed', type: 'danger' },
  canceled: { id: 'Canceled', type: 'default' }
};

const renderStatusTag = ({ formatMessage, item }) => {
  if (item.status === 'pending') {
    const scheduledLabel = formatScheduledExecutionLabel(item.startTime, formatMessage);
    if (scheduledLabel) {
      return <Tag color={ENUM_TAG_COLOR.warning}>{scheduledLabel}</Tag>;
    }
  }
  const meta = TASK_STATUS_TAG[item.status] || TASK_STATUS_TAG.pending;
  return <Tag color={ENUM_TAG_COLOR[meta.type] || 'default'}>{formatMessage({ id: meta.id })}</Tag>;
};

export const getTaskCardItem =
  ({ formatMessage }) =>
  item => ({
    title: item.input?.name || item.type || `#${item.id}`,
    extra: renderStatusTag({ formatMessage, item }),
    subtitle: `${formatMessage({ id: 'ID' })}：${item.id}`,
    fields: [
      { label: formatMessage({ id: 'Type' }), value: item.type },
      {
        label: formatMessage({ id: 'ExecutionMode' }),
        value: item.runnerType === 'manual' ? formatMessage({ id: 'ManualExecution' }) : formatMessage({ id: 'AutomaticExecution' })
      },
      { label: formatMessage({ id: 'CreatedAt' }), value: formatDateTime(item.createdAt) },
      { label: formatMessage({ id: 'CompletedAt' }), value: formatDateTime(item.completedAt) },
      { label: formatMessage({ id: 'UpdatedAt' }), value: formatDateTime(item.updatedAt) }
    ]
  });
