import formatRepeatLabel, { formatRepeatRule, resolveRepeatDisplay } from './formatRepeatLabel';

/** 周期计划状态：fastify-task listSchedules 的 status */
export const SCHEDULE_STATUS = {
  running: { id: 'ScheduleRunning', type: 'success' },
  paused: { id: 'SchedulePaused', type: 'warning' },
  ended: { id: 'ScheduleEnded', type: 'default' },
  stopped: { id: 'ScheduleStopped', type: 'default' }
};

export const LAST_RUN_STATUS = {
  success: { id: 'Success', type: 'success' },
  failed: { id: 'Failed', type: 'danger' }
};

/** 「每3小时执行 / 每2天 09:00 执行 / 按计划执行（0 9 * * 1-5）」 */
export const formatScheduleTitle = (schedule, formatMessage) => {
  if (!schedule) return '-';
  const display = resolveRepeatDisplay(schedule);
  if (display.cron && !(Number.isInteger(display.every) && display.every > 0 && display.unit)) {
    return formatMessage({ id: 'ScheduleCronTitle' }, { label: formatRepeatLabel(display, formatMessage), cron: display.cron });
  }
  return formatMessage({ id: 'ScheduleTitle' }, { rule: formatRepeatRule(display, formatMessage) });
};

/** 周期任务（@kne/fastify-task 当前生效的周期计划）列表列 */
const getScheduleColumns = ({ formatMessage }) => [
  {
    name: 'schedule',
    title: formatMessage({ id: 'SchedulePlan' }),
    renderType: 'main',
    width: 160,
    getValueOf: item => formatScheduleTitle(item.schedule, formatMessage)
  },
  {
    name: 'name',
    title: formatMessage({ id: 'TargetName' }),
    renderType: 'description',
    width: 240,
    getValueOf: item => item.name
  },
  {
    name: 'status',
    title: formatMessage({ id: 'Status' }),
    renderType: 'enum',
    getValueOf: item => {
      const meta = SCHEDULE_STATUS[item.status];
      return meta ? { type: meta.type, text: formatMessage({ id: meta.id }) } : null;
    }
  },
  {
    name: 'lastRunStatus',
    title: formatMessage({ id: 'ScheduleLastRunStatus' }),
    renderType: 'enum',
    getValueOf: item => {
      const meta = LAST_RUN_STATUS[item.lastRun?.status];
      return meta ? { type: meta.type, text: formatMessage({ id: meta.id }) } : null;
    }
  },
  {
    name: 'nextRunAt',
    title: formatMessage({ id: 'RepeatNextRunAt' }),
    format: 'datetime',
    sort: true,
    width: 180
  },
  {
    name: 'lastRunAt',
    title: formatMessage({ id: 'ScheduleLastRunAt' }),
    format: 'datetime',
    sort: true,
    getValueOf: item => item.lastRun?.completedAt
  },
  {
    name: 'endAt',
    title: formatMessage({ id: 'RepeatEndAt' }),
    format: 'datetime',
    sort: true,
    getValueOf: item => item.endAt
  }
];

export default getScheduleColumns;
