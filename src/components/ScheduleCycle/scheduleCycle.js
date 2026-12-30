export const DEFAULT_SEND_AT = '02:00';

export const TIME_UNITS = ['day', 'week', 'month', 'year'];

export const HOUR_STEPS = [1, 2, 3, 4, 6, 8, 12];

export const TIME_OPTIONS = Array.from({ length: 24 }, (_, hour) => {
  const value = `${String(hour).padStart(2, '0')}:00`;
  return { value, label: value };
});

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

const UNIT_LABEL = {
  hour: 'ScheduleCycleUnitHour',
  day: 'ScheduleCycleUnitDay',
  week: 'ScheduleCycleUnitWeek',
  month: 'ScheduleCycleUnitMonth',
  year: 'ScheduleCycleUnitYear'
};

const REPEAT_LABEL = {
  hour: 'ScheduleCycleRepeatHour',
  day: 'ScheduleCycleRepeatDay',
  week: 'ScheduleCycleRepeatWeek',
  month: 'ScheduleCycleRepeatMonth',
  year: 'ScheduleCycleRepeatYear'
};

export const needsSendAt = unit => TIME_UNITS.includes(unit);

export const normalizeSendAt = value => {
  if (typeof value !== 'string' || !/^\d{1,2}:\d{2}$/.test(value.trim())) {
    return DEFAULT_SEND_AT;
  }
  const [hour, minute] = value.trim().split(':').map(Number);
  if (hour > 23 || minute > 59) {
    return DEFAULT_SEND_AT;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

export const normalizeWeekday = value => {
  const weekday = Number(value);
  return Number.isInteger(weekday) && weekday >= 1 && weekday <= 7 ? weekday : 1;
};

/** 字段值整理成可保存的周期：小时不带执行时间，只有按周才带星期 */
export const normalizeSchedule = value => {
  const { every, unit = 'day', weekday, sendAt } = value || {};
  const schedule = { every: Number(every) || 1, unit };
  if (needsSendAt(unit)) {
    schedule.sendAt = normalizeSendAt(sendAt);
  }
  if (unit === 'week') {
    schedule.weekday = normalizeWeekday(weekday);
  }
  return schedule;
};

export const unitOptions = (units, formatMessage) =>
  (units || []).filter(unit => UNIT_LABEL[unit]).map(unit => ({
    value: unit,
    label: formatMessage({ id: UNIT_LABEL[unit] })
  }));

/** 周期展示：按天及以上带执行时间，按周再带星期 */
export const formatScheduleCycleLabel = (schedule, formatMessage) => {
  if (!schedule || !REPEAT_LABEL[schedule.unit]) {
    return '';
  }
  const rule = formatMessage({ id: REPEAT_LABEL[schedule.unit] }, { count: schedule.every || 1 });
  if (schedule.unit === 'week' && schedule.weekday) {
    const weekday = formatMessage({ id: `ScheduleCycleWeekday${normalizeWeekday(schedule.weekday)}` });
    const time = schedule.sendAt ? normalizeSendAt(schedule.sendAt) : '';
    return formatMessage({ id: 'ScheduleCycleWeekAt' }, { rule, weekday, time }).trim();
  }
  if (needsSendAt(schedule.unit) && schedule.sendAt) {
    return formatMessage({ id: 'ScheduleCycleRuleAt' }, { rule, time: normalizeSendAt(schedule.sendAt) });
  }
  return rule;
};
