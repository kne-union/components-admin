const REPEAT_UNIT_MESSAGE = {
  minute: 'RepeatEveryMinute',
  hour: 'RepeatEveryHour',
  day: 'RepeatEveryDay',
  week: 'RepeatEveryWeek',
  month: 'RepeatEveryMonth',
  quarter: 'RepeatEveryQuarter',
  year: 'RepeatEveryYear'
};

const pad2 = value => String(value).padStart(2, '0');

const splitCronFields = cron => {
  const parts = String(cron || '')
    .trim()
    .split(/\s+/);
  if (parts.length === 6 && parts[0] === '0') return parts.slice(1);
  if (parts.length === 5) return parts;
  return null;
};

const stepField = (field, max) => {
  if (field === '*') return 1;
  const matched = /^(?:\*|0)\/([1-9]\d*)$/.exec(field);
  if (!matched) return null;
  const step = Number(matched[1]);
  return step <= max ? step : null;
};

const fixedField = (field, min, max) => {
  if (!/^\d+$/.test(field)) return null;
  const value = Number(field);
  return value >= min && value <= max ? value : null;
};

/** 能对上间隔的 cron 收成 every/unit/sendAt；对不上返回 null，展示仍走原表达式 */
export const parseCronInterval = cron => {
  const parts = splitCronFields(cron);
  if (!parts) return null;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  if (dayOfMonth !== '*' || month !== '*' || dayOfWeek !== '*') return null;

  const minuteStep = stepField(minute, 59);
  if (minuteStep && hour === '*') {
    return { every: minuteStep, unit: 'minute' };
  }

  const minuteFixed = fixedField(minute, 0, 59);
  const hourStep = stepField(hour, 23);
  if (minuteFixed === 0 && hourStep) {
    return { every: hourStep, unit: 'hour' };
  }

  const hourFixed = fixedField(hour, 0, 23);
  if (minuteFixed != null && hourFixed != null) {
    return { every: 1, unit: 'day', sendAt: `${pad2(hourFixed)}:${pad2(minuteFixed)}` };
  }
  return null;
};

/** 展示用规则：简单 cron 转成间隔，复杂 cron 保持原样 */
export const resolveRepeatDisplay = repeat => {
  if (!repeat || typeof repeat !== 'object') return repeat;
  if (typeof repeat.cron !== 'string' || !repeat.cron) return repeat;
  const interval = parseCronInterval(repeat.cron);
  return interval ? Object.assign({}, repeat, interval) : repeat;
};

const isCronOnly = repeat => typeof repeat?.cron === 'string' && repeat.cron && !(Number.isInteger(repeat.every) && repeat.every > 0 && REPEAT_UNIT_MESSAGE[repeat.unit]);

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
  const display = resolveRepeatDisplay(repeat);
  if (isCronOnly(display)) return formatMessage({ id: 'RepeatCron' });
  return formatMessage({ id: REPEAT_UNIT_MESSAGE[display.unit] }, { count: display.every });
};

/** hover 中的执行规则：未识别的 cron 显示表达式；按天及以上且有发送时间时追加时间，如「每2天 09:00」 */
export const formatRepeatRule = (repeat, formatMessage) => {
  if (!repeat) return null;
  const display = resolveRepeatDisplay(repeat);
  if (isCronOnly(display)) return display.cron;
  const label = formatRepeatLabel(display, formatMessage);
  if (display.sendAt && !['minute', 'hour'].includes(display.unit)) {
    return formatMessage({ id: 'RepeatRuleAt' }, { rule: label, time: display.sendAt });
  }
  return label;
};

export default formatRepeatLabel;
