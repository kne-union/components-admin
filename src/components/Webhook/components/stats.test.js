import { defaultColors } from '@kne/react-box';
import { ATTEMPT_STATUS, MESSAGE_STATUS } from '../enums';
import { STATUS_COLORS, countBy, summarizeAttempts, toSegments } from './stats';

describe('Webhook stats helpers', () => {
  describe('countBy', () => {
    it('按 getKey 聚合计数', () => {
      expect(countBy([{ status: 'success' }, { status: 'failed' }, { status: 'success' }], item => item.status)).toEqual({
        success: 2,
        failed: 1
      });
    });

    it('空列表返回空对象', () => {
      expect(countBy([], item => item.status)).toEqual({});
    });
  });

  describe('toSegments', () => {
    const formatMessage = ({ id }) => id;

    it('只输出计数值 > 0 的状态，并按字典键顺序', () => {
      const segments = toSegments({ success: 2, failed: 1, pending: 0 }, MESSAGE_STATUS, formatMessage);
      expect(segments.map(item => item.key)).toEqual(['success', 'failed']);
      expect(segments[0]).toMatchObject({
        key: 'success',
        label: 'StatusSuccess',
        value: 2,
        color: STATUS_COLORS.success
      });
      expect(segments[1].color).toEqual(defaultColors.Red);
    });

    it('未知状态颜色回落到 Gray', () => {
      const map = { custom: { labelId: 'Custom' } };
      const [segment] = toSegments({ custom: 3 }, map, formatMessage);
      expect(segment).toEqual({ key: 'custom', label: 'Custom', value: 3, color: defaultColors.Gray });
    });
  });

  describe('summarizeAttempts', () => {
    it('汇总成功/失败/处理中与平均耗时', () => {
      const summary = summarizeAttempts([
        { status: 'success', duration: 100 },
        { status: 'success', duration: 200 },
        { status: 'failed', duration: 50 },
        { status: 'pending' },
        { status: 'sending', duration: '' },
        { status: 'retrying', duration: null }
      ]);
      expect(summary).toEqual({
        counts: { success: 2, failed: 1, pending: 1, sending: 1, retrying: 1 },
        total: 6,
        success: 2,
        failed: 1,
        inFlight: 3,
        finished: 3,
        avgDuration: 117
      });
    });

    it('缺 status 记为 pending；无耗时记录时 avgDuration 为 null', () => {
      const summary = summarizeAttempts([{ status: undefined }, {}]);
      expect(summary.counts).toEqual({ pending: 2 });
      expect(summary.inFlight).toEqual(2);
      expect(summary.avgDuration).toEqual(null);
      expect(Object.keys(ATTEMPT_STATUS)).toContain('pending');
    });
  });
});
