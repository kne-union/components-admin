const REPEAT_UNIT_MESSAGE = {
  minute: 'RepeatEveryMinute',
  hour: 'RepeatEveryHour',
  day: 'RepeatEveryDay',
  week: 'RepeatEveryWeek',
  month: 'RepeatEveryMonth',
  quarter: 'RepeatEveryQuarter',
  year: 'RepeatEveryYear'
};

/** 任务 options.schedule（@kne/fastify-task 周期扫描生成的任务所属周期规则）；无效配置返回 null */
export const getTaskRepeat = task => {
  const schedule = task?.options?.schedule;
  if (!schedule || typeof schedule !== 'object') return null;
  if (typeof schedule.cron === 'string' && schedule.cron) return schedule;
  if (Number.isInteger(schedule.every) && schedule.every > 0 && REPEAT_UNIT_MESSAGE[schedule.unit]) return schedule;
  return null;
};

/** 「每3小时 / 每天 / 按计划执行」 */
const formatRepeatLabel = (repeat, formatMessage) => {
  if (!repeat) return null;
  if (repeat.cron) return formatMessage({ id: 'RepeatCron' });
  return formatMessage({ id: REPEAT_UNIT_MESSAGE[repeat.unit] }, { count: repeat.every });
};

/** hover 中的执行规则：cron 显示表达式；按天及以上且有发送时间时追加时间，如「每2天 09:00」 */
export const formatRepeatRule = (repeat, formatMessage) => {
  if (!repeat) return null;
  if (repeat.cron) return repeat.cron;
  const label = formatRepeatLabel(repeat, formatMessage);
  if (repeat.sendAt && !['minute', 'hour'].includes(repeat.unit)) {
    return formatMessage({ id: 'RepeatRuleAt' }, { rule: label, time: repeat.sendAt });
  }
  return label;
};

export default formatRepeatLabel;
