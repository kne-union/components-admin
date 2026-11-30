import { defaultColors } from '@kne/react-box';

export const STATUS_COLORS = {
  success: defaultColors.Green,
  failed: defaultColors.Red,
  aborted: defaultColors.Orange,
  retrying: defaultColors.Orange,
  pending: defaultColors.Gray,
  sending: defaultColors.Blue,
  active: defaultColors.Green,
  paused: defaultColors.Orange,
  disabled: defaultColors.Red
};

export const countBy = (list, getKey) =>
  list.reduce((result, item) => {
    const key = getKey(item);
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {});

/** 状态计数 → StackBar / Legend 分段，按字典顺序输出 */
export const toSegments = (counts, map, formatMessage) =>
  Object.keys(map)
    .filter(key => counts[key] > 0)
    .map(key => ({ key, label: formatMessage({ id: map[key].labelId }), value: counts[key], color: STATUS_COLORS[key] || defaultColors.Gray }));

/** 投递记录汇总：总数、成功、失败、处理中与平均耗时（只统计有耗时的记录） */
export const summarizeAttempts = attempts => {
  const counts = countBy(attempts, item => item.status || 'pending');
  const timed = attempts.filter(item => item.duration != null && item.duration !== '');
  return {
    counts,
    total: attempts.length,
    success: counts.success || 0,
    failed: counts.failed || 0,
    inFlight: (counts.pending || 0) + (counts.sending || 0) + (counts.retrying || 0),
    finished: (counts.success || 0) + (counts.failed || 0),
    avgDuration: timed.length ? Math.round(timed.reduce((sum, item) => sum + Number(item.duration), 0) / timed.length) : null
  };
};
