import withLocale from './withLocale';
import { useIntl } from '@kne/react-intl';
import formatScheduledExecutionLabel from './formatScheduledExecutionLabel';

const TASK_STATUS_TAG = {
  pending: { id: 'PendingExecution', type: 'info' },
  running: { id: 'Running', type: 'progress' },
  waiting: { id: 'Waiting', type: 'info' },
  success: { id: 'Success', type: 'success' },
  failed: { id: 'Failed', type: 'danger' },
  canceled: { id: 'Canceled', type: 'default' }
};

const getColumns = ({ formatMessage }) => {
  return [
    {
      name: 'id',
      title: formatMessage({ id: 'ID' }),
      renderType: 'id'
    },
    {
      name: 'type',
      title: formatMessage({ id: 'Type' }),
      renderType: 'enum',
      moduleName: 'taskType',
      getValueOf: item => item.type
    },
    {
      name: 'status',
      title: formatMessage({ id: 'Status' }),
      // TablePage 未注册 renderType:status；用 enum + {type,text} 走 renderTagItem（勿带 moduleName，否则会当枚举名解析）
      // 定时文案如「12小时后执行」比默认 enum 宽，单独给列宽
      renderType: 'enum',
      width: 160,
      min: 140,
      max: 240,
      getValueOf: item => {
        if (item.status === 'pending') {
          const scheduledLabel = formatScheduledExecutionLabel(item.startTime, formatMessage);
          if (scheduledLabel) {
            return { type: 'warning', text: scheduledLabel };
          }
        }
        const meta = TASK_STATUS_TAG[item.status] || { id: 'PendingExecution', type: 'default' };
        return { type: meta.type, text: formatMessage({ id: meta.id }) };
      }
    },
    {
      name: 'name',
      title: formatMessage({ id: 'TargetName' }),
      renderType: 'description',
      getValueOf: item => {
        return item.input?.name;
      }
    },
    {
      name: 'runnerType',
      title: formatMessage({ id: 'ExecutionMode' }),
      getValueOf: item => {
        return item.runnerType === 'manual' ? formatMessage({ id: 'ManualExecution' }) : formatMessage({ id: 'AutomaticExecution' });
      }
    },
    {
      name: 'createdAt',
      title: formatMessage({ id: 'CreatedAt' }),
      format: 'datetime',
      sort: true
    },
    {
      name: 'completedAt',
      title: formatMessage({ id: 'CompletedAt' }),
      format: 'datetime',
      sort: true
    },
    {
      name: 'updatedAt',
      title: formatMessage({ id: 'UpdatedAt' }),
      format: 'datetime',
      sort: true
    }
  ];
};

export const ColumnsLoader = withLocale(({ children }) => {
  const { formatMessage } = useIntl();
  return children(props => getColumns(Object.assign({}, props, {formatMessage})));
});

export default getColumns;
