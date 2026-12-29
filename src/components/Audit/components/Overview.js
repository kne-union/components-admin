import { useState } from 'react';
import { Button, Segmented } from 'antd';
import { CheckCircleOutlined, DashboardOutlined, ExclamationCircleOutlined, RightOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Legend, Panel, StackBar, formatPercent } from '../../../utils/dashboard/ui';
import { pickMetricState } from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import webhookStyle from '../../Webhook/style.module.scss';
import { getEnum } from '../schema';
import { formatDuration, formatNumber, sumDropped, toText } from '../utils';
import { useAudit } from './hooks';
import { Delta, DrillList, StatMetric, StatsShell, TrendPanel } from './StatsParts';
import { getAttentions, rate, splitRoute } from './statsData';
import { EmptyHint, StatusTag } from './ui';
import style from '../style.module.scss';

const COLORS = {
  success: defaultColors.Green,
  failed: defaultColors.Red,
  calls: defaultColors.Blue,
  duration: defaultColors.Purple,
  slow: defaultColors.Orange,
  errors: defaultColors.Orange,
  pv: defaultColors.Blue,
  uv: defaultColors.Purple
};
const PART_COLORS = [defaultColors.Red, defaultColors.Orange, defaultColors.Purple, defaultColors.Blue, defaultColors.Yellow, defaultColors.Green];
const toPercent = value => (value == null ? null : Math.round(value * 1000) / 10);
const percentText = value => (value == null ? '-' : `${toPercent(value)}%`);

const Attention = ({ data, drill }) => {
  const { formatMessage, go } = useAudit();
  const list = getAttentions(data);
  const targets = {
    health: () => go('/settings'),
    lost: () => go('/settings'),
    errorRate: () => go('/api-calls', { ...drill, outcome: 'failed' }),
    topApi: item => go('/api-calls', { ...drill, ...splitRoute(item.route), outcome: 'failed' }),
    errorGrowth: () => go('/events', { ...drill, type: 'error' }),
    slow: () => go('/api-calls', { ...drill, slow: 'true' })
  };
  return (
    <Panel title={formatMessage({ id: 'AttentionTitle' })} subtitle={formatMessage({ id: 'AttentionHint' })}>
      {list.length ? (
        <ul className={webhookStyle['attention-list']}>
          {list.map(item => (
            <li key={item.key} className={webhookStyle['attention-item']}>
              <ExclamationCircleOutlined style={{ fontSize: 18, color: item.level === 'danger' ? defaultColors.Red : defaultColors.Orange }} />
              <div className={webhookStyle['attention-main']}>
                <div className={webhookStyle['attention-title']}>
                  {formatMessage({ id: `Attention_${item.key}` }, { rate: percentText(item.value), route: item.route || '' })}
                </div>
                <div className={webhookStyle['attention-meta']}>
                  {formatMessage({ id: `AttentionDesc_${item.key}` }, { count: formatNumber(item.count ?? 0) })}
                </div>
              </div>
              <Button size="small" onClick={() => targets[item.key](item)}>
                {formatMessage({ id: ['health', 'lost'].includes(item.key) ? 'ViewStatus' : 'Investigate' })}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={style.allGood}>
          <CheckCircleOutlined />
          {formatMessage({ id: 'AttentionEmpty' })}
        </div>
      )}
    </Panel>
  );
};

const ApiRank = ({ data, drill }) => {
  const { formatMessage, go } = useAudit();
  const [mode, setMode] = useState('errors');
  const list = data.apis?.[mode] || [];
  const max = Math.max(...list.map(item => item[mode]), 1);
  const extra = { errors: { outcome: 'failed' }, slow: { slow: 'true' }, calls: {} }[mode];
  return (
    <Panel
      title={formatMessage({ id: 'ApiRank' })}
      subtitle={formatMessage({ id: `ApiRankHint_${mode}` })}
      extra={
        <Segmented
          size="small"
          className={dashboardStyle.segmented}
          value={mode}
          onChange={setMode}
          options={['errors', 'slow', 'calls'].map(value => ({ value, label: formatMessage({ id: `ApiRank_${value}` }) }))}
        />
      }
    >
      <DrillList
        emptyText={formatMessage({ id: `ApiRankEmpty_${mode}` })}
        items={list.map(item => ({
          key: item.route,
          title: toText(item.route),
          value: formatNumber(item[mode]),
          ratio: item[mode] / max,
          color: { errors: COLORS.failed, slow: COLORS.slow, calls: COLORS.calls }[mode],
          meta: formatMessage(
            { id: 'ApiRankMeta' },
            { calls: formatNumber(item.calls), rate: percentText(rate(item.errors, item.calls)), avg: formatDuration(item.avgMs) }
          ),
          onClick: () => go('/api-calls', { ...drill, ...splitRoute(item.route), ...extra })
        }))}
      />
    </Panel>
  );
};

const Composition = ({ titleId, list, group, onView }) => {
  const { formatMessage } = useAudit();
  const items = (list || []).map((item, index) => ({
    key: String(item.name),
    label: getEnum(formatMessage, group, item.name).text,
    value: item.value,
    color: PART_COLORS[index % PART_COLORS.length]
  }));
  return (
    <Panel
      title={formatMessage({ id: titleId })}
      extra={
        items.length ? (
          <Button type="link" size="small" onClick={onView}>
            {formatMessage({ id: 'ViewRecords' })}
          </Button>
        ) : null
      }
    >
      {items.length ? (
        <>
          <StackBar items={items} />
          <Legend items={items} />
        </>
      ) : (
        <EmptyHint />
      )}
    </Panel>
  );
};

const HealthStrip = ({ health }) => {
  const { formatMessage, go } = useAudit();
  const data = health || {};
  return (
    <button type="button" className={style.healthStrip} onClick={() => go('/settings')}>
      <b>{formatMessage({ id: 'HealthTitle' })}</b>
      <StatusTag {...getEnum(formatMessage, 'healthStatus', data.status)} />
      <span>
        {formatMessage({ id: 'HealthQueued' })} {formatNumber(data.queued)}
      </span>
      <span>
        {formatMessage({ id: 'HealthDropped' })} {formatNumber(sumDropped(data.dropped))}
      </span>
      <span>
        {formatMessage({ id: 'HealthFailed' })} {formatNumber(data.failed)}
      </span>
      <span className={style.pushRight}>
        {formatMessage({ id: 'ViewStatus' })} <RightOutlined />
      </span>
    </button>
  );
};

const OverviewContent = ({ data, drill }) => {
  const { formatMessage } = useAudit();
  const { go } = useAudit();
  const t = id => formatMessage({ id });
  const rows = data.trend || [];
  const previous = data.previous || {};
  const errorRate = rate(data.apiErrors, data.apiCalls);
  const rowRate = row => toPercent(rate(row.apiErrors, row.apiCalls));
  const percent = value => `${value}%`;

  const modes = [
    {
      value: 'calls',
      label: t('Trend_calls'),
      hint: t('TrendHint_calls'),
      series: [
        {
          name: t('CallSuccess'),
          type: 'bar',
          stack: 'calls',
          color: COLORS.success,
          value: row => Math.max((row.apiCalls || 0) - (row.apiErrors || 0), 0)
        },
        { name: t('CallFailed'), type: 'bar', stack: 'calls', color: COLORS.failed, value: row => row.apiErrors || 0 },
        { name: t('M_errorRate'), type: 'line', right: true, integer: false, color: COLORS.errors, format: percent, value: rowRate }
      ]
    },
    {
      value: 'duration',
      label: t('Trend_duration'),
      hint: t('TrendHint_duration'),
      series: [
        { name: t('M_apiAvgMs'), type: 'line', color: COLORS.duration, format: formatDuration, value: row => row.apiAvgMs ?? null },
        { name: t('M_apiSlow'), type: 'bar', right: true, color: COLORS.slow, value: row => row.apiSlow || 0 }
      ]
    },
    {
      value: 'errors',
      label: t('Trend_errors'),
      hint: t('TrendHint_errors'),
      series: [{ name: t('M_errors'), type: 'bar', color: COLORS.errors, value: row => row.errors || 0 }]
    },
    {
      value: 'visits',
      label: t('Trend_visits'),
      hint: t('TrendHint_visits'),
      series: [
        { name: t('M_pv'), type: 'bar', color: COLORS.pv, value: row => row.pv || 0 },
        { name: t('M_uv'), type: 'line', color: COLORS.uv, value: row => row.uv || 0 }
      ]
    }
  ];

  return (
    <>
      <Attention data={data} drill={drill} />
      <div className={dashboardStyle.metricStrip}>
        <StatMetric
          label={t('M_apiCalls')}
          tip={t('Tip_apiCalls')}
          value={formatNumber(data.apiCalls)}
          hint={<Delta value={data.apiCalls} previous={previous.apiCalls} />}
          values={rows.map(row => row.apiCalls)}
          color={COLORS.calls}
        />
        <StatMetric
          label={t('M_errorRate')}
          tip={t('Tip_errorRate')}
          value={formatPercent(Number(data.apiErrors) || 0, data.apiCalls)}
          hint={formatMessage(
            { id: data.previous ? 'ErrorRateHint' : 'ErrorCountHint' },
            { count: formatNumber(data.apiErrors), previous: percentText(rate(previous.apiErrors, previous.apiCalls)) }
          )}
          state={pickMetricState(errorRate, { warn: 0.01, danger: 0.05, higherIsWorse: true })}
          values={rows.map(rowRate)}
          color={COLORS.failed}
        />
        <StatMetric
          label={t('M_apiAvgMs')}
          tip={t('Tip_apiAvgMs')}
          value={formatDuration(data.apiAvgMs)}
          hint={formatMessage({ id: 'SlowCountHint' }, { count: formatNumber(data.apiSlow) })}
          values={rows.map(row => row.apiAvgMs)}
          color={COLORS.duration}
        />
        <StatMetric
          label={t('M_errors')}
          tip={t('Tip_errors')}
          value={formatNumber(data.errors)}
          hint={<Delta value={data.errors} previous={previous.errors} worse />}
          values={rows.map(row => row.errors)}
          color={COLORS.errors}
        />
        <StatMetric
          label={t('M_uv')}
          tip={t('Tip_uv')}
          value={formatNumber(data.uv)}
          hint={formatMessage({ id: 'OnlineCountHint' }, { count: formatNumber(data.online) })}
          values={rows.map(row => row.uv)}
          color={COLORS.uv}
        />
      </div>
      <TrendPanel title={t('RunTrend')} data={data} modes={modes} />
      <div className={dashboardStyle.mainGrid}>
        <ApiRank data={data} drill={drill} />
        <div className={dashboardStyle.sideStack}>
          <Composition
            titleId="FailureComposition"
            group="outcome"
            list={data.outcomes}
            onView={() => go('/api-calls', { ...drill, outcome: 'failed' })}
          />
          <Composition
            titleId="ErrorComposition"
            group="errorType"
            list={data.errorTypes}
            onView={() => go('/events', { ...drill, type: 'error' })}
          />
        </div>
      </div>
      <HealthStrip health={data.health} />
    </>
  );
};

const Overview = () => (
  <StatsShell api={useAudit().apis.overview} icon={<DashboardOutlined />} titleId="OverviewTitle">
    {(data, drill) => <OverviewContent data={data} drill={drill} />}
  </StatsShell>
);

export default Overview;
