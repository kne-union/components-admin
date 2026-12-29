import { Alert, Flex } from 'antd';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel } from '../../../utils/dashboard/ui';
import webhookStyle from '../../Webhook/style.module.scss';
import { getEnum } from '../schema';
import { formatBytes, formatNumber, formatTime, sumDropped, toText } from '../utils';
import { useAudit } from './hooks';
import { StatusTag } from './ui';
import style from '../style.module.scss';

const HealthPanel = ({ health = {}, extra, children }) => {
  const { formatMessage } = useAudit();
  const t = id => formatMessage({ id });
  const data = health || {};
  const dropped = sumDropped(data.dropped);
  const paused = Array.isArray(data.paused) ? data.paused : [];
  const detail = Object.entries(data.dropped || {})
    .filter(([, value]) => Number(value) > 0)
    .map(([tier, value]) => `${tier} ${formatNumber(value)}`)
    .join(' · ');

  return (
    <Panel
      title={t('HealthTitle')}
      subtitle={formatMessage({ id: 'HealthLastCleanup' }, { time: formatTime(data.lastCleanupAt) })}
      extra={
        <Flex gap={4} align="center" wrap>
          <StatusTag {...getEnum(formatMessage, 'mode', data.mode)} />
          <StatusTag {...getEnum(formatMessage, 'healthStatus', data.status)} />
          {extra}
        </Flex>
      }
    >
      <div className={style.stack}>
        {data.error ? <Alert type="error" showIcon title={<span className={style.wrap}>{toText(data.error)}</span>} /> : null}
        {data.breakerOpen ? <Alert type="error" showIcon title={t('HealthBreakerOpen')} /> : null}
        {paused.length ? (
          <Alert
            type="warning"
            showIcon
            title={formatMessage({ id: 'HealthPaused' }, { list: paused.map(item => getEnum(formatMessage, 'category', item).text).join(', ') })}
          />
        ) : null}
        <div className={webhookStyle['metric-strip']}>
          <Metric card label={t('HealthQueued')} value={formatNumber(data.queued)} hint={formatBytes(data.queuedBytes)} />
          <Metric card label={t('HealthWritten')} value={formatNumber(data.written)} />
          <Metric
            card
            label={t('HealthDropped')}
            value={formatNumber(dropped)}
            hint={detail || undefined}
            state={dropped > 0 ? defaultColors.Red : undefined}
          />
          <Metric card label={t('HealthFailed')} value={formatNumber(data.failed)} state={data.failed > 0 ? defaultColors.Red : undefined} />
        </div>
        {children}
      </div>
    </Panel>
  );
};

export default HealthPanel;
