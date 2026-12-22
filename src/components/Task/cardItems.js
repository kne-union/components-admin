import { Flex, Tag } from 'antd';
import { formatDateTime } from '../MailGateway/CardList';
import formatScheduledExecutionLabel from './formatScheduledExecutionLabel';
import RepeatTag from './RepeatTag';
import { getTaskRepeat } from './formatRepeatLabel';
import { LAST_RUN_STATUS, SCHEDULE_STATUS, formatScheduleTitle } from './getScheduleColumns';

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
    extra: getTaskRepeat(item) ? (
      <Flex gap={4} wrap>
        <RepeatTag task={item} formatMessage={formatMessage} />
        {renderStatusTag({ formatMessage, item })}
      </Flex>
    ) : (
      renderStatusTag({ formatMessage, item })
    ),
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

const renderEnumTag = (meta, formatMessage) =>
  meta ? <Tag color={ENUM_TAG_COLOR[meta.type] || 'default'}>{formatMessage({ id: meta.id })}</Tag> : '-';

/** 周期任务卡片：标题为执行计划，右上角为计划状态 */
export const getScheduleCardItem =
  ({ formatMessage }) =>
  item => ({
    title: formatScheduleTitle(item.schedule, formatMessage),
    extra: renderEnumTag(SCHEDULE_STATUS[item.status], formatMessage),
    subtitle: item.name || '-',
    fields: [
      { label: formatMessage({ id: 'ScheduleLastRunStatus' }), value: renderEnumTag(LAST_RUN_STATUS[item.lastRun?.status], formatMessage) },
      { label: formatMessage({ id: 'RepeatNextRunAt' }), value: formatDateTime(item.nextRunAt) },
      { label: formatMessage({ id: 'ScheduleLastRunAt' }), value: formatDateTime(item.lastRun?.completedAt) },
      { label: formatMessage({ id: 'RepeatEndAt' }), value: formatDateTime(item.endAt) }
    ]
  });
