import { Fragment, useState } from 'react';
import { Alert, Button, Segmented } from 'antd';
import { BarChartOutlined, RightOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { defaultColors } from '@kne/react-box';
import { Legend, Panel, StackBar } from '../../../utils/dashboard/ui';
import { CHART_NEUTRAL } from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { DEVICES } from '../schema';
import { formatNumber, formatRatio, isBlank, toText } from '../utils';
import { useAudit, useRequest } from './hooks';
import { Delta, DrillList, StatMetric, StatsShell, TrendPanel } from './StatsParts';
import { EmptyHint } from './ui';
import style from '../style.module.scss';

const COLORS = { online: defaultColors.Green, pv: defaultColors.Blue, uv: defaultColors.Purple, sessions: defaultColors.Orange };
const PART_COLORS = [defaultColors.Blue, defaultColors.Purple, defaultColors.Green, defaultColors.Orange, defaultColors.Yellow, defaultColors.Red];
const DIMENSIONS = ['deviceType', 'browser', 'os', 'language', 'systemLanguage', 'region', 'source'];
// 维度的下一级；设备与语言没有下一级
const CHILDREN = { browser: 'browserVersion', os: 'osVersion', region: 'city', source: 'utmCampaign' };
const VERSIONS = ['browserVersion', 'osVersion'];

// 未解析出地区时后端记为 unknown
const isUnknown = name => isBlank(name) || name === 'unknown';

const usePartName = () => {
  const { formatMessage } = useAudit();
  return (dimension, name) => {
    if (dimension === 'region' && isUnknown(name)) return formatMessage({ id: 'Unknown' });
    if (isBlank(name)) return formatMessage({ id: dimension === 'source' ? 'SourceDirect' : 'Unknown' });
    if (dimension === 'deviceType' && DEVICES.includes(name)) return formatMessage({ id: `Device_${name}` });
    return toText(name);
  };
};

const percentOf = (value, total) => formatNumber(Math.round((value / Math.max(total, 1)) * 1000) / 10);
const colorAt = (name, index) => (isBlank(name) ? CHART_NEUTRAL.muted : PART_COLORS[index % PART_COLORS.length]);

export const Breakdown = ({ breakdown = {}, dimensions = DIMENSIONS, titleId = 'VisitorBreakdown', hintId = 'VisitorBreakdownHint' }) => {
  const { formatMessage } = useAudit();
  const nameOf = usePartName();
  const [dimension, setDimension] = useState(dimensions[0]);
  const items = (breakdown[dimension] || []).map((item, index) => ({
    key: `${item.name}`,
    label: nameOf(dimension, item.name),
    value: item.value,
    color: colorAt(item.name, index)
  }));
  return (
    <Panel title={formatMessage({ id: titleId })} subtitle={formatMessage({ id: hintId })}>
      <Segmented
        block
        size="small"
        className={dashboardStyle.segmented}
        style={{ marginBottom: 16 }}
        value={dimension}
        onChange={setDimension}
        options={dimensions.map(value => ({ value, label: formatMessage({ id: `Dimension_${value}` }) }))}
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

/** 行底色即占全部会话的比例；传入 onClick 时可展开下一级 */
const ShareRow = ({ label, value, total, muted, child, expanded, onClick }) => {
  const Row = onClick ? 'button' : 'div';
  return (
    <Row
      className={classnames(style.shareRow, muted && style.shareMuted, child && style.shareChild)}
      {...(onClick ? { type: 'button', onClick, 'aria-expanded': expanded } : null)}
    >
      <span className={style.shareFill} style={{ width: `${(value / Math.max(total, 1)) * 100}%` }} />
      <span className={style.shareName} title={label}>
        {label}
      </span>
      <span className={style.shareCount}>{formatNumber(value)}</span>
      <b className={style.sharePercent}>{percentOf(value, total)}%</b>
      <span className={style.shareArrow}>{onClick ? <RightOutlined rotate={expanded ? 90 : 0} /> : null}</span>
    </Row>
  );
};

/** 某一项的下一级；占比仍以全部会话为分母，各行相加等于上一级 */
const ShareChildren = ({ dimension, name, scope, total }) => {
  const { apis, formatMessage } = useAudit();
  const nameOf = usePartName();
  const child = CHILDREN[dimension];
  const request = useRequest(apis.trafficDetail, { ...scope, dimension, name });
  if (request.loading) return <div className={style.shareHint}>{formatMessage({ id: 'BreakdownLoading' })}</div>;
  if (request.error) {
    return (
      <div className={style.shareHint}>
        {formatMessage({ id: 'LoadFailed' })}
        <Button type="link" size="small" onClick={request.reload}>
          {formatMessage({ id: 'Retry' })}
        </Button>
      </div>
    );
  }
  const items = request.data?.parts?.find(part => part.key === child)?.items || [];
  if (!items.some(item => !isBlank(item.name))) {
    return <div className={style.shareHint}>{formatMessage({ id: 'BreakdownEmpty' }, { name: formatMessage({ id: `Dimension_${child}` }) })}</div>;
  }
  const rest = request.data.value - items.reduce((sum, item) => sum + item.value, 0);
  return (
    <>
      {items.map((item, index) => (
        <ShareRow
          key={index}
          child
          label={VERSIONS.includes(child) && !isBlank(item.name) ? `${toText(name)} ${item.name}` : nameOf(child, item.name)}
          value={item.value}
          total={total}
          muted={isBlank(item.name)}
        />
      ))}
      {rest > 0 ? <ShareRow child muted label={formatMessage({ id: 'BreakdownRest' })} value={rest} total={total} /> : null}
    </>
  );
};

/** 单个维度的占比；超出条数的部分合并为「其他」 */
const ShareCard = ({ dimension, list, total, scope, expandable }) => {
  const { formatMessage } = useAudit();
  const nameOf = usePartName();
  const [opened, setOpened] = useState(null);
  const rest = total - list.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className={style.shareCard}>
      <h5 className={style.shareTitle}>{formatMessage({ id: `Dimension_${dimension}` })}</h5>
      {list.map(item => {
        const canExpand = expandable && !isUnknown(item.name);
        const expanded = canExpand && opened === item.name;
        return (
          <Fragment key={`${item.name}`}>
            <ShareRow
              label={nameOf(dimension, item.name)}
              value={item.value}
              total={total}
              muted={isUnknown(item.name)}
              expanded={expanded}
              onClick={canExpand ? () => setOpened(expanded ? null : item.name) : undefined}
            />
            {expanded ? <ShareChildren dimension={dimension} name={item.name} scope={scope} total={total} /> : null}
          </Fragment>
        );
      })}
      {list.length && rest > 0 ? <ShareRow muted label={formatMessage({ id: 'BreakdownRest' })} value={rest} total={total} /> : null}
      {list.length ? null : <div className={style.muted}>{formatMessage({ id: 'NoData' })}</div>}
    </div>
  );
};

/** 会话构成：平铺全部维度，有下一级的可原地展开；后端未返回 breakdownParts 时不可展开 */
const SessionBreakdown = ({ data, scope }) => {
  const { formatMessage } = useAudit();
  const breakdown = data.breakdown || {};
  // 多数浏览器不提供系统语言，全部未知时不占位
  const dimensions = DIMENSIONS.filter(key => key !== 'systemLanguage' || (breakdown[key] || []).some(item => !isBlank(item.name)));
  return (
    <Panel
      className={style.sharePanel}
      title={formatMessage({ id: 'VisitorBreakdown' })}
      subtitle={formatMessage({ id: data.breakdownParts ? 'VisitorBreakdownDrillHint' : 'VisitorBreakdownHint' })}
    >
      <div className={style.shareGrid}>
        {dimensions.map(key => (
          <ShareCard
            key={key}
            dimension={key}
            list={breakdown[key] || []}
            total={data.sessions}
            scope={scope}
            expandable={!!data.breakdownParts?.[key]?.includes(CHILDREN[key])}
          />
        ))}
      </div>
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
  const { app, formatMessage } = useAudit();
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
        <SessionBreakdown data={data} scope={{ from: data.from, to: data.to, app: drill.app || app, env: drill.env }} />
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
