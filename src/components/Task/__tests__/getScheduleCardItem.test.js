jest.mock('antd', () => ({ Tag: () => null, Flex: () => null }));
jest.mock('../RepeatTag', () => () => null);
jest.mock('../../MailGateway/CardList', () => ({ formatDateTime: value => (value ? `time:${value}` : '-') }));

import { getScheduleCardItem } from '../cardItems';

const formatMessage = ({ id }, values) => (values ? `${id}:${JSON.stringify(values)}` : id);

describe('getScheduleCardItem', () => {
  it('以执行计划为标题、目标名称为副标题，并展示状态与执行时间', () => {
    const card = getScheduleCardItem({ formatMessage })({
      schedule: { every: 3, unit: 'hour' },
      name: '秋季校招项目',
      status: 'paused',
      nextRunAt: '2026-12-22T06:00:00.000Z',
      endAt: null,
      lastRun: { status: 'success', completedAt: '2026-12-22T04:16:33.000Z' }
    });
    expect(card.title).toContain('ScheduleTitle');
    expect(card.subtitle).toBe('秋季校招项目');
    expect(card.extra.props.children).toBe('SchedulePaused');
    expect(card.fields.map(field => field.label)).toEqual(['ScheduleLastRunStatus', 'RepeatNextRunAt', 'ScheduleLastRunAt', 'RepeatEndAt']);
    expect(card.fields[0].value.props.children).toBe('Success');
    expect(card.fields[1].value).toBe('time:2026-12-22T06:00:00.000Z');
    expect(card.fields[3].value).toBe('-');
  });

  it('没有执行记录时上次结果和时间显示 -', () => {
    const card = getScheduleCardItem({ formatMessage })({ schedule: null, status: 'ended' });
    expect(card.title).toBe('-');
    expect(card.subtitle).toBe('-');
    expect(card.fields.map(field => field.value)).toEqual(['-', '-', '-', '-']);
  });
});
