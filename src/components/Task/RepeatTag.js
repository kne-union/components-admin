import { Tag, Tooltip } from 'antd';
import { formatDateTime } from '../MailGateway/CardList';
import style from './style.module.scss';
import formatRepeatLabel, { getTaskRepeat, formatRepeatRule } from './formatRepeatLabel';

const RepeatDetail = ({ task, repeat, formatMessage }) => {
  const rows = [
    [formatMessage({ id: 'RepeatRule' }), formatRepeatRule(repeat, formatMessage)],
    repeat.timezone && [formatMessage({ id: 'RepeatTimezone' }), repeat.timezone],
    task.options?.scheduledAt && [formatMessage({ id: 'RepeatScheduledAt' }), formatDateTime(task.options.scheduledAt)],
    [formatMessage({ id: 'RepeatNextRunAt' }), repeat.nextRunAt ? formatDateTime(repeat.nextRunAt) : '-'],
    [formatMessage({ id: 'RepeatEndAt' }), repeat.endAt ? formatDateTime(repeat.endAt) : formatMessage({ id: 'RepeatNoEnd' })]
  ].filter(Boolean);
  return (
    <div className={style['repeat-detail']}>
      {rows.map(([label, value]) => (
        <div key={label} className={style['repeat-detail-row']}>
          <span className={style['repeat-detail-label']}>{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </div>
  );
};

const RepeatTag = ({ task, formatMessage }) => {
  const repeat = getTaskRepeat(task);
  if (!repeat) return null;
  return (
    <Tooltip title={<RepeatDetail task={task} repeat={repeat} formatMessage={formatMessage} />}>
      <Tag color="purple" className={style['repeat-tag']}>
        {formatRepeatLabel(repeat, formatMessage)}
      </Tag>
    </Tooltip>
  );
};

export default RepeatTag;
