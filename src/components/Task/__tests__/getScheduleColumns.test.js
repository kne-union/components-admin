import getScheduleColumns from '../getScheduleColumns';

const formatMessage = ({ id }, values = {}) => [id, ...Object.values(values)].join(':');

const valueOf = (name, item) =>
  getScheduleColumns({ formatMessage })
    .find(column => column.name === name)
    .getValueOf(item);

describe('getScheduleColumns', () => {
  test('formats the schedule title', () => {
    expect(valueOf('schedule', { schedule: { every: 3, unit: 'hour' } })).toBe('ScheduleTitle:RepeatEveryHour:3');
    expect(valueOf('schedule', { schedule: { every: 2, unit: 'day', sendAt: '09:00' } })).toBe('ScheduleTitle:RepeatRuleAt:RepeatEveryDay:2:09:00');
    expect(valueOf('schedule', { schedule: { cron: '*/5 * * * *' } })).toBe('ScheduleTitle:RepeatEveryMinute:5');
    expect(valueOf('schedule', { schedule: { cron: '0 8 * * *' } })).toBe('ScheduleTitle:RepeatRuleAt:RepeatEveryDay:1:08:00');
    expect(valueOf('schedule', { schedule: { cron: '0 9 * * 1-5' } })).toBe('ScheduleCronTitle:RepeatCron:0 9 * * 1-5');
    expect(valueOf('schedule', { schedule: null })).toBe('-');
  });

  test('shows last run, end time and running state', () => {
    const lastRun = { status: 'success', completedAt: '2026-12-22T04:01:00.200Z' };
    expect(valueOf('lastRunAt', { lastRun })).toBe(lastRun.completedAt);
    expect(valueOf('lastRunStatus', { lastRun })).toEqual({ type: 'success', text: 'Success' });
    expect(valueOf('lastRunStatus', { lastRun: { status: 'failed' } })).toEqual({ type: 'danger', text: 'Failed' });
    expect(valueOf('lastRunStatus', { lastRun: null })).toBeNull();
    expect(valueOf('endAt', { endAt: '2027-06-29T16:00:00.000Z' })).toBe('2027-06-29T16:00:00.000Z');
    expect(valueOf('status', { status: 'running' })).toEqual({ type: 'success', text: 'ScheduleRunning' });
    expect(valueOf('status', { status: 'paused' })).toEqual({ type: 'warning', text: 'SchedulePaused' });
    expect(valueOf('status', { status: 'ended' })).toEqual({ type: 'default', text: 'ScheduleEnded' });
    expect(valueOf('status', { status: 'stopped' })).toEqual({ type: 'default', text: 'ScheduleStopped' });
  });

  test('does not expose source cache', () => {
    expect(getScheduleColumns({ formatMessage }).map(column => column.name)).toEqual([
      'schedule',
      'name',
      'status',
      'lastRunStatus',
      'nextRunAt',
      'lastRunAt',
      'endAt'
    ]);
  });
});
