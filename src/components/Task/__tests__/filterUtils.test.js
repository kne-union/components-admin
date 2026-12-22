import { createScheduleMapFilterValue, createTaskMapFilterValue } from '../filterUtils';

describe('Task filterUtils/createTaskMapFilterValue sort', () => {
  test('未排序时所有可排序字段为 null', () => {
    const { sort } = createTaskMapFilterValue({ sort: [] })([]);
    expect(sort).toEqual({ createdAt: null, completedAt: null, updatedAt: null });
  });

  test('激活的排序字段带方向，其余显式置 null 以覆盖 lodash.merge 残留', () => {
    const { sort } = createTaskMapFilterValue({ sort: [{ name: 'completedAt', sort: 'DESC' }] })([]);
    expect(sort).toEqual({ createdAt: null, completedAt: 'DESC', updatedAt: null });
  });
});

describe('Task filterUtils/createScheduleMapFilterValue', () => {
  test('未设置的筛选和排序字段显式为 null', () => {
    expect(createScheduleMapFilterValue({ sort: [] })([])).toEqual({
      filter: { targetName: null, status: null, lastRunStatus: null, nextRunAt: null },
      sort: { nextRunAt: null, lastRunAt: null, endAt: null }
    });
  });

  test('带出筛选值、下次执行区间与排序方向', () => {
    const { filter, sort } = createScheduleMapFilterValue({ sort: [{ name: 'lastRunAt', sort: 'DESC' }] })([
      { name: 'lastRunStatus', value: { label: '失败', value: 'failed' } },
      { name: 'status', value: [{ label: '已暂停', value: 'paused' }] },
      { name: 'targetName', value: '秋季' },
      { name: 'nextRunAt', value: ['2026-12-22T00:00:00.000Z', null] }
    ]);
    expect(filter).toEqual({
      targetName: '秋季',
      status: 'paused',
      lastRunStatus: 'failed',
      nextRunAt: { startTime: '2026-12-22T00:00:00.000Z', endTime: undefined }
    });
    expect(sort).toEqual({ nextRunAt: null, lastRunAt: 'DESC', endAt: null });
  });
});
