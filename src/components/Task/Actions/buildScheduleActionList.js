import ToggleSchedule from './ToggleSchedule';

/**
 * 周期任务操作列：运行中 / 未启动可暂停，已暂停可启动，已结束没有操作。
 * 整个任务类型被暂停时，目标行显示已暂停但只能在任务声明那一行启动。
 */
const buildScheduleActionList = ({ formatMessage, data, onSuccess, ...props }) => {
  const actionProps = { ...props, data, onSuccess, buttonComponent: ToggleSchedule };
  if (data.status === 'running' || data.status === 'stopped') {
    return [{ ...actionProps, action: 'pause', children: formatMessage({ id: 'PauseSchedule' }) }];
  }
  if (data.status === 'paused' && !(data.pauseScope === 'type' && data.targetId != null)) {
    return [{ ...actionProps, action: 'resume', children: formatMessage({ id: 'ResumeSchedule' }) }];
  }
  return [];
};

export default buildScheduleActionList;
