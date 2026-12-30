import formatRepeatLabel, { getTaskRepeat, formatRepeatRule, parseCronInterval } from '../formatRepeatLabel';

const formatMessage = ({ id }, values = {}) => (id === 'RepeatRuleAt' ? `${values.rule} ${values.time}` : `${id}:${values.count ?? ''}`);

describe('formatRepeatLabel', () => {
  test('getTaskRepeat returns null for non-schedule or invalid schedule', () => {
    expect(getTaskRepeat(null)).toBeNull();
    expect(getTaskRepeat({ options: { logs: [] } })).toBeNull();
    expect(getTaskRepeat({ options: { schedule: { every: 0, unit: 'hour' } } })).toBeNull();
    expect(getTaskRepeat({ options: { schedule: { every: 2, unit: 'fortnight' } } })).toBeNull();
    expect(getTaskRepeat({ options: { repeat: { every: 3, unit: 'hour' } } })).toBeNull();
  });

  test('getTaskRepeat accepts interval and cron schedule', () => {
    expect(getTaskRepeat({ options: { schedule: { every: 3, unit: 'hour' } } })).toEqual({ every: 3, unit: 'hour' });
    expect(getTaskRepeat({ options: { schedule: { cron: '0 9 * * 1-5' } } })).toEqual({ cron: '0 9 * * 1-5' });
  });

  test('formatRepeatLabel maps every unit and cron', () => {
    expect(formatRepeatLabel({ every: 3, unit: 'hour' }, formatMessage)).toBe('RepeatEveryHour:3');
    expect(formatRepeatLabel({ every: 1, unit: 'quarter' }, formatMessage)).toBe('RepeatEveryQuarter:1');
    expect(formatRepeatLabel({ every: 2, unit: 'week' }, formatMessage)).toBe('RepeatEveryWeek:2');
    expect(formatRepeatLabel({ cron: '0 9 * * *' }, formatMessage)).toBe('RepeatEveryDay:1');
    expect(formatRepeatLabel({ cron: '*/5 * * * *' }, formatMessage)).toBe('RepeatEveryMinute:5');
    expect(formatRepeatLabel({ cron: '0 9 * * 1-5' }, formatMessage)).toBe('RepeatCron:');
    expect(formatRepeatLabel(null, formatMessage)).toBeNull();
  });

  test('parseCronInterval maps simple interval cron and rejects complex cron', () => {
    expect(parseCronInterval('*/5 * * * *')).toEqual({ every: 5, unit: 'minute' });
    expect(parseCronInterval('* * * * *')).toEqual({ every: 1, unit: 'minute' });
    expect(parseCronInterval('0 */2 * * *')).toEqual({ every: 2, unit: 'hour' });
    expect(parseCronInterval('0 * * * *')).toEqual({ every: 1, unit: 'hour' });
    expect(parseCronInterval('0 8 * * *')).toEqual({ every: 1, unit: 'day', sendAt: '08:00' });
    expect(parseCronInterval('0 */5 * * * *')).toEqual({ every: 5, unit: 'minute' });
    expect(parseCronInterval('0 9 * * 1-5')).toBeNull();
    expect(parseCronInterval('15 * * * *')).toBeNull();
    expect(parseCronInterval('')).toBeNull();
  });

  test('formatRepeatRule appends sendAt for day and longer units', () => {
    expect(formatRepeatRule({ every: 2, unit: 'day', sendAt: '09:00' }, formatMessage)).toBe('RepeatEveryDay:2 09:00');
    expect(formatRepeatRule({ every: 3, unit: 'hour', sendAt: '09:00' }, formatMessage)).toBe('RepeatEveryHour:3');
    expect(formatRepeatRule({ every: 1, unit: 'month' }, formatMessage)).toBe('RepeatEveryMonth:1');
    expect(formatRepeatRule({ cron: '*/5 * * * *' }, formatMessage)).toBe('RepeatEveryMinute:5');
    expect(formatRepeatRule({ cron: '0 8 * * *' }, formatMessage)).toBe('RepeatEveryDay:1 08:00');
    expect(formatRepeatRule({ cron: '0 9 * * 1-5' }, formatMessage)).toBe('0 9 * * 1-5');
  });
});
