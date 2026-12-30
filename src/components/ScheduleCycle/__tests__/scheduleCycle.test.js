import { formatScheduleCycleLabel, needsSendAt, normalizeSchedule, normalizeSendAt, normalizeWeekday } from '../scheduleCycle';

const formatMessage = ({ id }, values = {}) => {
  if (id === 'ScheduleCycleRuleAt') {
    return `${values.rule} ${values.time}`;
  }
  if (id === 'ScheduleCycleWeekAt') {
    return `${values.rule} ${values.weekday} ${values.time}`.trim();
  }
  if (id.startsWith('ScheduleCycleWeekday')) {
    return id.replace('ScheduleCycleWeekday', 'W');
  }
  return `${id}:${values.count ?? ''}`;
};

describe('scheduleCycle', () => {
  test('day and longer cycles need a run time', () => {
    expect(needsSendAt('hour')).toBe(false);
    expect(needsSendAt('day')).toBe(true);
    expect(needsSendAt('week')).toBe(true);
  });

  test('normalizeSendAt falls back to 02:00', () => {
    expect(normalizeSendAt('9:05')).toBe('09:05');
    expect(normalizeSendAt('25:00')).toBe('02:00');
    expect(normalizeSendAt('')).toBe('02:00');
  });

  test('normalizeWeekday keeps Monday through Sunday', () => {
    expect(normalizeWeekday(1)).toBe(1);
    expect(normalizeWeekday(7)).toBe(7);
    expect(normalizeWeekday(0)).toBe(1);
  });

  test('normalizeSchedule keeps only the fields the unit uses', () => {
    expect(normalizeSchedule()).toEqual({ every: 1, unit: 'day', sendAt: '02:00' });
    expect(normalizeSchedule({ every: null, unit: 'week', sendAt: '09:00' })).toEqual({ every: 1, unit: 'week', sendAt: '09:00', weekday: 1 });
    expect(normalizeSchedule({ every: 2, unit: 'day', weekday: 3, sendAt: '09:00' })).toEqual({ every: 2, unit: 'day', sendAt: '09:00' });
    expect(normalizeSchedule({ every: 3, unit: 'hour', sendAt: '09:00' })).toEqual({ every: 3, unit: 'hour' });
  });

  test('formatScheduleCycleLabel appends time and weekday', () => {
    expect(formatScheduleCycleLabel({ every: 1, unit: 'day', sendAt: '02:00' }, formatMessage)).toBe('ScheduleCycleRepeatDay:1 02:00');
    expect(formatScheduleCycleLabel({ every: 1, unit: 'week', weekday: 1, sendAt: '09:00' }, formatMessage)).toBe('ScheduleCycleRepeatWeek:1 W1 09:00');
    expect(formatScheduleCycleLabel({ every: 3, unit: 'hour' }, formatMessage)).toBe('ScheduleCycleRepeatHour:3');
  });
});
