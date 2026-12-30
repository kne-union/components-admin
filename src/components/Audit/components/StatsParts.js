import { useState } from 'react';
import { Segmented, Tooltip } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIsMobile } from '@kne/responsive-utils';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel, SectionIcon, Sparkline } from '../../../utils/dashboard/ui';
import {
  CHART_NEUTRAL,
  axisLabelStyle,
  axisLineStyle,
  legendCenterStyle,
  lineChartGrid,
  lineSmooth,
  lineTooltipStyle,
  roundStackedBarTops,
  splitLineStyle,
  tooltipStyle
} from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { formatAxisTime, getCustomRange, getDelta, getPresetRange } from '../utils';
import FilterBar from './FilterBar';
import { useAudit, useQuery, useRequest } from './hooks';
import { STATS_FIELDS, STATS_RANGES, formatCaption, getDrillQuery } from './statsData';
import { EmptyHint, RequestView, TipLabel } from './ui';
import style from '../style.module.scss';

const identity = params => params;

/**
 * 看板外壳：标题、时间切换、刷新与筛选条；重新查询时保留上一次内容。
 * fields 之外、keys 之内的条件由 controls 与内容自行切换，修改筛选时保留
 */
export const StatsShell = ({ api, icon, titleId, keys = STATS_FIELDS, fields = STATS_FIELDS, mapParams = identity, controls, children }) => {
  const isMobile = useIsMobile();
  const { formatMessage } = useAudit();
  const { query, params, version, setQuery, refresh } = useQuery(keys, STATS_RANGES);
  const request = useRequest(api, mapParams(params), version);
  const scope = { query, setQuery };
  const kept = Object.fromEntries(keys.filter(key => !fields.includes(key)).map(key => [key, query[key]]));
  const data = request.latest;
  const active = getCustomRange(query) ? null : getPresetRange(query, STATS_RANGES);
  const envs = data?.envs || [];
  const options = envs.length ? { env: envs.map(value => ({ value, label: value })) } : undefined;

  return (
    <>
      <div className={dashboardStyle.sectionHead}>
        <div className={dashboardStyle.sectionHeadMain}>
          <h3 className={dashboardStyle.sectionTitle}>
            <SectionIcon icon={icon} tone={defaultColors.Purple} />
            {formatMessage({ id: titleId })}
          </h3>
          <span className={dashboardStyle.sectionCaption}>
            {formatCaption(data || params)}
            {data ? ` · ${formatMessage({ id: `Granularity_${data.granularity}` })}` : null}
          </span>
        </div>
        {controls ? controls(scope) : null}
        <div className={dashboardStyle.rangeSwitch} role="tablist" aria-label={formatMessage({ id: 'TimeRange' })}>
          <div className={style.rangeList} role="none">
            {STATS_RANGES.map(range => (
              <button
                key={range}
                type="button"
                role="tab"
                aria-selected={active === range}
                aria-label={formatMessage({ id: `Range_${range}` })}
                className={classnames(dashboardStyle.rangeItem, style.rangeItem, { [dashboardStyle.rangeItemActive]: active === range })}
                onClick={() => setQuery({ ...query, range, from: undefined, to: undefined })}
              >
                {formatMessage({ id: `${isMobile ? 'RangeShort' : 'Range'}_${range}` })}
              </button>
            ))}
          </div>
          <span className={classnames(dashboardStyle.rangeDivider, style.rangeFixed)} />
          <Tooltip title={formatMessage({ id: 'Refresh' })}>
            <button
              type="button"
              aria-label={formatMessage({ id: 'Refresh' })}
              className={classnames(dashboardStyle.rangeRefresh, style.rangeFixed, { [style.spinning]: request.loading })}
              onClick={refresh}
            >
              <ReloadOutlined />
            </button>
          </Tooltip>
        </div>
      </div>
      <FilterBar fields={fields} query={query} setQuery={next => setQuery({ ...next, ...kept })} options={options} showPreset={false} />
      {request.loading && data ? (
        <div className={style.refreshing}>{children(data, getDrillQuery(query, params), scope)}</div>
      ) : (
        <RequestView request={request} onRetry={refresh}>
          {result => children(result, getDrillQuery(query, params), scope)}
        </RequestView>
      )}
    </>
  );
};

/** 看板内的独立分区：带图标标题，与相邻分区拉开距离 */
export const StatsSection = ({ icon, tone, title, caption, children }) => (
  <section className={style.statsSection}>
    <div className={style.statsSectionHead}>
      <h3 className={dashboardStyle.sectionTitle}>
        <SectionIcon icon={icon} tone={tone} />
        {title}
      </h3>
      <span className={dashboardStyle.sectionCaption}>{caption}</span>
    </div>
    {children}
  </section>
);

/** 与上一周期对比；worse 指明数值上升是否为坏事，未指明时只用中性色 */
export const Delta = ({ value, previous, worse }) => {
  const { formatMessage } = useAudit();
  const delta = getDelta(value, previous);
  if (delta === null) return <span>{formatMessage({ id: 'NoCompare' })}</span>;
  const percent = Math.round(Math.abs(delta) * 1000) / 10;
  const increased = delta > 0;
  const color = worse === undefined || percent === 0 ? undefined : increased === worse ? defaultColors.Red : defaultColors.Green;
  return (
    <span>
      {formatMessage({ id: 'ComparePrevious' })} <b style={{ color }}>{`${delta > 0 ? '+' : delta < 0 ? '-' : ''}${percent}%`}</b>
    </span>
  );
};

export const StatMetric = ({ label, tip, value, hint, state, values, color }) => (
  <Metric card label={<TipLabel label={label} tip={tip} />} value={value} hint={hint || '\u00a0'} state={state}>
    {values ? <Sparkline values={values} color={color} /> : null}
  </Metric>
);

const TrendChart = createWithRemoteLoader({ modules: ['components-thirdparty:Echart'] })(({ remoteModules, rows, granularity, series, chartKey }) => {
  const [Echart] = remoteModules;
  const isMobile = useIsMobile();
  const hasBar = series.some(item => item.type === 'bar');
  const hasRight = series.some(item => item.right);
  const formatOf = item => item.format || (value => Number(value).toLocaleString());
  const formats = Object.fromEntries(series.map(item => [item.name, formatOf(item)]));
  const left = series.find(item => !item.right);
  const right = series.find(item => item.right);
  const valueAxis = item => ({
    type: 'value',
    min: 0,
    minInterval: item.integer === false ? undefined : 1,
    splitLine: splitLineStyle,
    axisLabel: { ...axisLabelStyle, formatter: item.format || undefined }
  });
  const option = {
    tooltip: {
      ...(hasBar ? tooltipStyle : lineTooltipStyle),
      formatter: list => {
        const lines = list.map(
          item => `${item.marker} ${item.seriesName}　<b>${item.value == null ? '-' : formats[item.seriesName](item.value)}</b>`
        );
        return `<div style="font-weight:600;margin-bottom:6px;color:${CHART_NEUTRAL.ink}">${list[0]?.axisValueLabel || ''}</div>${lines.join('<br/>')}`;
      }
    },
    legend: legendCenterStyle,
    grid: lineChartGrid,
    xAxis: {
      type: 'category',
      boundaryGap: hasBar,
      data: rows.map(row => formatAxisTime(row.time, granularity)),
      axisLine: axisLineStyle,
      axisTick: { show: false },
      axisLabel: { ...axisLabelStyle, hideOverlap: true }
    },
    yAxis: hasRight ? [valueAxis(left), { ...valueAxis(right), splitLine: { show: false } }] : valueAxis(left),
    series: roundStackedBarTops(
      series.map(item => ({
        name: item.name,
        type: item.type,
        data: rows.map(item.value),
        color: item.color,
        yAxisIndex: item.right ? 1 : 0,
        ...(item.type === 'bar'
          ? { stack: item.stack, barMaxWidth: 24, itemStyle: { color: item.color }, emphasis: { focus: 'series' } }
          : { smooth: lineSmooth, connectNulls: true, showSymbol: rows.length === 1, lineStyle: { width: 2 } })
      }))
    )
  };
  return <Echart key={chartKey} style={{ height: isMobile ? 260 : 320 }} option={option} />;
});

/** modes: [{ value, label, series }]，切换不同口径而不是把所有指标画在一张图上 */
export const TrendPanel = ({ title, data, modes }) => {
  const [mode, setMode] = useState(modes[0].value);
  const current = modes.find(item => item.value === mode) || modes[0];
  const rows = data.trend || [];
  return (
    <Panel
      title={title}
      subtitle={current.hint}
      extra={
        modes.length > 1 ? (
          <Segmented
            size="small"
            className={dashboardStyle.segmented}
            value={mode}
            onChange={setMode}
            options={modes.map(({ value, label }) => ({ value, label }))}
          />
        ) : null
      }
    >
      {rows.length ? (
        <TrendChart chartKey={`${mode}-${data.granularity}`} rows={rows} granularity={data.granularity} series={current.series} />
      ) : (
        <EmptyHint />
      )}
    </Panel>
  );
};

/** 可下钻的排行：items [{ key, title, value, ratio, meta, color, onClick }] */
export const DrillList = ({ items, emptyText }) => {
  if (!items.length) return <EmptyHint text={emptyText} />;
  return (
    <div className={style.drillList}>
      {items.map((item, index) => (
        <button key={item.key} type="button" className={style.drillItem} disabled={!item.onClick} onClick={item.onClick}>
          <span className={style.drillIndex}>{index + 1}</span>
          <span className={style.drillMain}>
            <span className={style.drillHead}>
              <span className={style.drillTitle} title={item.title}>
                {item.title}
              </span>
              <b>{item.value}</b>
            </span>
            <span className={dashboardStyle.barTrack}>
              <span className={dashboardStyle.barFill} style={{ width: `${Math.max(item.ratio * 100, 1)}%`, background: item.color }} />
            </span>
            <span className={style.drillMeta}>{item.meta}</span>
          </span>
        </button>
      ))}
    </div>
  );
};
