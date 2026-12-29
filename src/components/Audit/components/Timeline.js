import { Fragment } from 'react';
import classnames from 'classnames';
import dayjs from 'dayjs';
import { defaultColors } from '@kne/react-box';
import { getDetailPath, getEnum, getKind, getRecordStatus, getSummary, isAbnormal } from '../schema';
import { formatClock, formatDuration, formatTime } from '../utils';
import { useAudit } from './hooks';
import { StatusTag } from './ui';
import style from '../style.module.scss';

export const KIND_COLORS = { event: defaultColors.Blue, api_call: defaultColors.Purple, action: defaultColors.Green };
export const colorOf = record => (isAbnormal(record) ? defaultColors.Red : KIND_COLORS[record.kind] || defaultColors.Blue);

export const useOpenRecord = () => {
  const { go } = useAudit();
  return record => {
    if (!getKind(record.kind)) return;
    const target = getDetailPath(record.kind, record.id);
    go(target.path, target.query);
  };
};

/** 一条记录：时间、类别、摘要、结果与耗时，整行可点进详情 */
export const RecordLine = ({ record, fullTime, active }) => {
  const { formatMessage } = useAudit();
  const open = useOpenRecord();
  const abnormal = isAbnormal(record);
  return (
    <button
      type="button"
      className={classnames(style.recordLine, { [style.recordAbnormal]: abnormal, [style.recordActive]: active })}
      disabled={active}
      onClick={() => open(record)}
    >
      <span className={style.recordTime}>{fullTime ? formatTime(record.occurredAt) : formatClock(record.occurredAt)}</span>
      <span className={style.recordDot} style={{ background: colorOf(record) }} />
      <span className={style.recordMain}>
        <span className={style.recordTitle}>{getSummary(record)}</span>
        <span className={style.recordMeta}>
          {getEnum(formatMessage, 'kind', record.kind).text}
          {record.durationMs == null ? null : ` · ${formatDuration(record.durationMs)}`}
          {record.statusCode ? ` · ${record.statusCode}` : null}
        </span>
      </span>
      {abnormal || record.kind !== 'event' ? <StatusTag {...getRecordStatus(formatMessage, record)} /> : null}
    </button>
  );
};

/** 按天分组的时间线 */
const Timeline = ({ list }) => {
  let day = null;
  return (
    <div className={style.timeline}>
      {list.map(record => {
        const current = dayjs(Number(record.occurredAt)).format('YYYY-MM-DD');
        const showDay = current !== day;
        day = current;
        return (
          <Fragment key={`${record.kind}:${record.id}`}>
            {showDay ? <div className={style.timelineDay}>{current}</div> : null}
            <RecordLine record={record} />
          </Fragment>
        );
      })}
    </div>
  );
};

export default Timeline;
