import formatScheduledExecutionLabel from '../formatScheduledExecutionLabel';

const formatMessage = ({ id }, values = {}) => `${id}:${values.count ?? ''}`;

describe('formatScheduledExecutionLabel', () => {
  const now = Date.parse('2026-12-18T12:00:00.000Z');

  test('returns null when startTime missing or already due', () => {
    expect(formatScheduledExecutionLabel(null, formatMessage, now)).toBeNull();
    expect(formatScheduledExecutionLabel(new Date(now - 1000), formatMessage, now)).toBeNull();
  });

  test('picks year / month / day / hour / minute buckets', () => {
    expect(formatScheduledExecutionLabel(new Date(now + 400 * 24 * 60 * 60 * 1000), formatMessage, now)).toBe('ExecuteAfterYears:1');
    expect(formatScheduledExecutionLabel(new Date(now + 45 * 24 * 60 * 60 * 1000), formatMessage, now)).toBe('ExecuteAfterMonths:1');
    expect(formatScheduledExecutionLabel(new Date(now + 3 * 24 * 60 * 60 * 1000), formatMessage, now)).toBe('ExecuteAfterDays:3');
    expect(formatScheduledExecutionLabel(new Date(now + 5 * 60 * 60 * 1000), formatMessage, now)).toBe('ExecuteAfterHours:5');
    expect(formatScheduledExecutionLabel(new Date(now + 90 * 1000), formatMessage, now)).toBe('ExecuteAfterMinutes:2');
  });

  test('uses at least 1 minute for near-future startTime', () => {
    expect(formatScheduledExecutionLabel(new Date(now + 10 * 1000), formatMessage, now)).toBe('ExecuteAfterMinutes:1');
  });
});
