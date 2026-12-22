import buildScheduleActionList from '../buildScheduleActionList';

jest.mock('../ToggleSchedule', () => () => null);

const formatMessage = ({ id }) => id;
const actionsOf = data => buildScheduleActionList({ formatMessage, data }).map(item => [item.action, item.children]);

describe('buildScheduleActionList', () => {
  test('running and stopped plans can be paused', () => {
    expect(actionsOf({ status: 'running', targetId: '1' })).toEqual([['pause', 'PauseSchedule']]);
    expect(actionsOf({ status: 'stopped', targetId: null })).toEqual([['pause', 'PauseSchedule']]);
  });

  test('paused plans can be resumed on the row that was paused', () => {
    expect(actionsOf({ status: 'paused', pauseScope: 'target', targetId: '1' })).toEqual([['resume', 'ResumeSchedule']]);
    expect(actionsOf({ status: 'paused', pauseScope: 'type', targetId: null })).toEqual([['resume', 'ResumeSchedule']]);
    expect(actionsOf({ status: 'paused', pauseScope: 'type', targetId: '1' })).toEqual([]);
  });

  test('ended plans have no actions', () => {
    expect(actionsOf({ status: 'ended', targetId: '1' })).toEqual([]);
  });
});
