const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/**
 * pending 且 startTime 在未来时，返回「N年/月/天/小时/分钟后执行」文案；否则 null（走普通 pending）。
 */
const formatScheduledExecutionLabel = (startTime, formatMessage, now = Date.now()) => {
  if (startTime == null || typeof formatMessage !== 'function') return null;
  const start = new Date(startTime).getTime();
  if (!Number.isFinite(start)) return null;
  const diff = start - now;
  if (diff <= 0) return null;

  if (diff >= YEAR) {
    return formatMessage({ id: 'ExecuteAfterYears' }, { count: Math.floor(diff / YEAR) });
  }
  if (diff >= MONTH) {
    return formatMessage({ id: 'ExecuteAfterMonths' }, { count: Math.floor(diff / MONTH) });
  }
  if (diff >= DAY) {
    return formatMessage({ id: 'ExecuteAfterDays' }, { count: Math.floor(diff / DAY) });
  }
  if (diff >= HOUR) {
    return formatMessage({ id: 'ExecuteAfterHours' }, { count: Math.floor(diff / HOUR) });
  }
  return formatMessage({ id: 'ExecuteAfterMinutes' }, { count: Math.max(1, Math.ceil(diff / MINUTE)) });
};

export default formatScheduledExecutionLabel;
