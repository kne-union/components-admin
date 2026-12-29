import { useState } from 'react';
import { Alert, Segmented } from 'antd';
import { BarChartOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Legend, Panel, StackBar } from '../../../utils/dashboard/ui';
import { CHART_NEUTRAL } from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { DEVICES } from '../schema';
import { formatNumber, formatRatio, isBlank, toText } from '../utils';
import { useAudit } from './hooks';
import { Delta, DrillList, StatMetric, StatsShell, TrendPanel } from './StatsParts';
import { EmptyHint } from './ui';

const COLORS = { online: defaultColors.Green, pv: defaultColors.Blue, uv: defaultColors.Purple, sessions: defaultColors.Orange };
const PART_COLORS = [defaultColors.Blue, defaultColors.Purple, defaultColors.Green, defaultColors.Orange, defaultColors.Yellow, defaultColors.Red];
const DIMENSIONS = ['deviceType', 'browser', 'os', 'region', 'source'];

const Breakdown = ({ breakdown = {} }) => {
  const { formatMessage } = useAudit();
  const [dimension, setDimension] = useState(DIMENSIONS[0]);
  const nameOf = name => {
    if (isBlank(name)) return formatMessage({ id: dimension === 'source' ? 'SourceDirect' : 'Unknown' });
    if (dimension === 'deviceType' && DEVICES.includes(name)) return formatMessage({ id: `Device_${name}` });
    return toText(name);
  };
  const items = (breakdown[dimension] || []).map((item, index) => ({
    key: `${item.name}`,
    label: nameOf(item.name),
    value: item.value,
    color: isBlank(item.name) ? CHART_NEUTRAL.muted : PART_COLORS[index % PART_COLORS.length]
  }));
  return (
    <Panel title={formatMessage({ id: 'VisitorBreakdown' })} subtitle={formatMessage({ id: 'VisitorBreakdownHint' })}>
      <Segmented
        block
        size="small"
        className={dashboardStyle.segmented}
        style={{ marginBottom: 16 }}
        value={dimension}
        onChange={setDimension}
        options={DIMENSIONS.map(value => ({ value, label: formatMessage({ id: `Dimension_${value}` }) }))}
      />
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

const TopPages = ({ data, drill }) => {
  const { formatMessage, go } = useAudit();
  const list = data.topPages || [];
  const max = Math.max(...list.map(item => item.pv), 1);
  return (
    <Panel title={formatMessage({ id: 'TopPages' })} subtitle={formatMessage({ id: 'TopPagesHint' })}>
      <DrillList
        items={list.map((item, index) => ({
          key: `${index}`,
          title: toText(item.route),
          value: formatNumber(item.pv),
          ratio: item.pv / max,
          color: COLORS.pv,
          meta: isBlank(item.uv)
            ? formatMessage({ id: 'TopPageMetaPv' }, { share: formatNumber(Math.round((item.pv / Math.max(data.pv, 1)) * 1000) / 10) })
            : formatMessage(
                { id: 'TopPageMeta' },
                {
                  uv: formatNumber(item.uv),
                  depth: formatRatio(item.pv, item.uv),
                  share: formatNumber(Math.round((item.pv / Math.max(data.pv, 1)) * 1000) / 10)
                }
              ),
          onClick: isBlank(item.route) ? undefined : () => go('/events', { ...drill, route: item.route })
        }))}
      />
    </Panel>
  );
};

const TrafficContent = ({ data, drill }) => {
  const { formatMessage } = useAudit();
  const t = id => formatMessage({ id });
  const rows = data.trend || [];
  const previous = data.previous || {};
  const metric = (name, hint, color) => (
    <StatMetric
      label={t(`M_${name}`)}
      tip={t(`Tip_${name}`)}
      value={formatNumber(data[name])}
      hint={hint}
      values={color ? rows.map(row => row[name]) : undefined}
      color={color}
    />
  );
  const modes = [
    {
      value: 'visits',
      label: t('Trend_visits'),
      hint: t('TrendHint_visits'),
      series: [
        { name: t('M_pv'), type: 'bar', color: COLORS.pv, value: row => row.pv || 0 },
        { name: t('M_uv'), type: 'line', color: COLORS.uv, value: row => row.uv || 0 }
      ]
    },
    {
      value: 'sessions',
      label: t('Trend_sessions'),
      hint: t('TrendHint_sessions'),
      series: [
        { name: t('M_sessions'), type: 'bar', color: COLORS.sessions, value: row => row.sessions || 0 },
        {
          name: t('PvPerSession'),
          type: 'line',
          right: true,
          integer: false,
          color: COLORS.pv,
          value: row => (row.sessions > 0 ? Math.round((row.pv / row.sessions) * 100) / 100 : null)
        }
      ]
    }
  ];
  return (
    <>
      {data.uvDetailLimited ? <Alert type="info" showIcon title={t('UvLimited')} /> : null}
      <div className={dashboardStyle.metricStrip}>
        {metric('pv', <Delta value={data.pv} previous={previous.pv} worse={false} />, COLORS.pv)}
        {metric('uv', <Delta value={data.uv} previous={previous.uv} worse={false} />, COLORS.uv)}
        {metric('sessions', formatMessage({ id: 'DepthHint' }, { depth: formatRatio(data.pv, data.sessions) }), COLORS.sessions)}
        {metric('loginUsers', <Delta value={data.loginUsers} previous={previous.loginUsers} worse={false} />)}
        {metric('online', t('OnlineHint'))}
      </div>
      <TrendPanel title={t('TrafficTrend')} data={data} modes={modes} />
      <div className={dashboardStyle.mainGrid}>
        <TopPages data={data} drill={drill} />
        <Breakdown breakdown={data.breakdown} />
      </div>
    </>
  );
};

const Traffic = () => (
  <StatsShell api={useAudit().apis.traffic} icon={<BarChartOutlined />} titleId="TrafficTitle">
    {(data, drill) => <TrafficContent data={data} drill={drill} />}
  </StatsShell>
);

export default Traffic;
