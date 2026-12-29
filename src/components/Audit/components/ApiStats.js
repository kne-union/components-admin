import { Button, Segmented, Select, Space, Typography } from 'antd';
import { LineChartOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Panel } from '../../../utils/dashboard/ui';
import { pickMetricState } from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import CardList from '../../MailGateway/CardList';
import CardActions from '../../Webhook/components/CardActions';
import { API_FIELDS, API_KEYS, API_SORTS, formatRate, getApiDirection, getApiSort, toApiParams } from '../diagnostics';
import { getLabel, getOptions } from '../schema';
import { formatDuration, formatNumber, isBlank, toCompact, toText } from '../utils';
import { useAudit } from './hooks';
import { Delta, StatMetric, StatsShell, TrendPanel } from './StatsParts';
import { getApiDrillQuery } from './statsData';
import { RecordTable } from './ui';

const PERCENTILES = [
  ['p50', defaultColors.Blue],
  ['p95', defaultColors.Orange],
  ['p99', defaultColors.Red]
];
const rateState = value => pickMetricState(value == null ? null : Number(value), { warn: 0.01, danger: 0.05, higherIsWorse: true });
const callRate = data => (data.calls > 0 ? data.errorRate : null);

const RouteTable = ({ data, drill, direction, focused, sort, extra, onSort, onFocus }) => {
  const { formatMessage, go } = useAudit();
  const t = id => formatMessage({ id });
  const list = (data.routes || []).map((item, index) => ({ ...item, key: `${index}` }));
  const total = data.totalRoutes ?? list.length;
  const open = (item, extra) => go('/api-calls', getApiDrillQuery(drill, direction, item.route, extra));
  // 有数值时可直接下钻到对应记录
  const linked = (item, key, extra, text = formatNumber(item[key])) =>
    item[key] > 0 && !isBlank(item.route) ? <Typography.Link onClick={() => open(item, extra)}>{text}</Typography.Link> : text;
  const mobileFields = [...new Set(['calls', 'errorRate', 'p95', sort])];
  const format = (key, item) =>
    key === 'errorRate' ? formatRate(callRate(item)) : /^p\d/.test(key) ? formatDuration(item[key]) : formatNumber(item[key]);
  const actions = item =>
    isBlank(item.route)
      ? []
      : [
          focused ? null : { children: t('ApiFocus'), onClick: () => onFocus(item.route) },
          { children: t('ViewRecords'), onClick: () => open(item) }
        ].filter(Boolean);
  const ms = (name, title = getLabel(formatMessage, name)) => ({ name, title, width: 90, getValueOf: item => formatDuration(item[name]) });
  const columns = [
    {
      name: 'route',
      title: t('ApiRoute'),
      width: 260,
      renderType: 'main',
      getValueOf: item => toText(item.route),
      onClick: ({ colItem }) => !isBlank(colItem.route) && (focused ? open(colItem) : onFocus(colItem.route))
    },
    { name: 'calls', title: t('F_calls'), width: 100, getValueOf: item => linked(item, 'calls') },
    { name: 'errors', title: t('F_errors'), width: 90, getValueOf: item => linked(item, 'errors', { outcome: 'failed' }) },
    {
      name: 'errorRate',
      title: t('F_errorRate'),
      width: 90,
      getValueOf: item => linked(item, 'errorRate', { outcome: 'failed' }, formatRate(callRate(item)))
    },
    { name: 'serverErrors', title: t('F_serverErrors'), width: 100, getValueOf: item => formatNumber(item.serverErrors) },
    { name: 'slow', title: t('F_slow'), width: 90, getValueOf: item => linked(item, 'slow', { slow: 'true' }) },
    ...PERCENTILES.map(([name]) => ms(name)),
    ms('avgMs'),
    { name: 'options', title: t('Operations'), renderType: 'options', fixed: 'right', getValueOf: actions }
  ];

  return (
    <Panel
      title={t(`ApiRoutes_${direction}`)}
      subtitle={`${total > list.length ? formatMessage({ id: 'ApiRoutesTop' }, { count: list.length, total }) : formatMessage({ id: 'ApiRoutesTotal' }, { total })} · ${t('ApiRoutesHint')}`}
      extra={
        <Space wrap>
          {extra}
          {focused ? (
            <Button size="small" onClick={() => onFocus(undefined)}>
              {t('ApiShowAll')}
            </Button>
          ) : (
            <Select
              size="small"
              popupMatchSelectWidth={false}
              aria-label={t('F_sort')}
              value={sort}
              onChange={onSort}
              options={API_SORTS.map(value => ({ value, label: formatMessage({ id: 'SortBy' }, { name: t(`F_${value}`) }) }))}
            />
          )}
        </Space>
      }
    >
      <RecordTable
        list={list}
        columns={columns}
        rowKey="key"
        emptyText={t('ApiRankEmpty_calls')}
        renderMobile={props => (
          <CardList
            {...props}
            rowKey="key"
            renderItem={item => ({
              title: toText(item.route),
              actions: <CardActions list={actions(item)} />,
              fields: mobileFields.map(key => ({ label: t(`F_${key}`), value: format(key, item) }))
            })}
          />
        )}
      />
    </Panel>
  );
};

const ApiStatsContent = ({ data, drill, query, setQuery }) => {
  const { formatMessage, go, hasFeature } = useAudit();
  const t = id => formatMessage({ id });
  const rows = data.trend || [];
  const previous = data.previous || {};
  const direction = getApiDirection(query);
  const sort = getApiSort(query);
  const errorRate = callRate(data);
  const update = next => setQuery(toCompact({ ...query, ...next }));

  const modes = [
    {
      value: 'latency',
      label: t('Trend_duration'),
      hint: t('ApiTrendHint_latency'),
      series: PERCENTILES.map(([name, color]) => ({
        name: t(`F_${name}`),
        type: 'line',
        color,
        format: formatDuration,
        value: row => row[name] ?? null
      }))
    },
    {
      value: 'calls',
      label: t('Trend_calls'),
      hint: t('TrendHint_calls'),
      series: [
        {
          name: t('CallSuccess'),
          type: 'bar',
          stack: 'calls',
          color: defaultColors.Green,
          value: row => Math.max((row.calls || 0) - (row.errors || 0), 0)
        },
        { name: t('CallFailed'), type: 'bar', stack: 'calls', color: defaultColors.Red, value: row => row.errors || 0 },
        {
          name: t('F_errorRate'),
          type: 'line',
          right: true,
          integer: false,
          color: defaultColors.Orange,
          format: value => `${value}%`,
          value: row => (row.calls > 0 ? Math.round(row.errorRate * 10000) / 100 : null)
        }
      ]
    },
    {
      value: 'slow',
      label: t('M_apiSlow'),
      hint: t('TrendHint_duration'),
      series: [
        { name: t('M_apiAvgMs'), type: 'line', color: defaultColors.Purple, format: formatDuration, value: row => row.avgMs ?? null },
        { name: t('M_apiSlow'), type: 'bar', right: true, color: defaultColors.Orange, value: row => row.slow || 0 }
      ]
    }
  ];

  const extra = (
    <>
      <Button size="small" onClick={() => go('/api-calls', getApiDrillQuery(drill, direction, query.route))}>
        {t('ViewRecords')}
      </Button>
      {/* 告警只统计入站接口 */}
      {query.route && direction === 'inbound' && hasFeature?.('alerts') ? (
        <Button size="small" onClick={() => go('/alerts', { view: 'rules', app: query.app, env: query.env, create: 'api_p95', target: query.route })}>
          {t('RuleCreate')}
        </Button>
      ) : null}
    </>
  );

  return (
    <>
      <div className={dashboardStyle.metricStrip}>
        <StatMetric
          label={t('M_apiCalls')}
          tip={t('Tip_apiStats')}
          value={formatNumber(data.calls)}
          hint={<Delta value={data.calls} previous={previous.calls} />}
          values={rows.map(row => row.calls)}
          color={defaultColors.Blue}
        />
        <StatMetric
          label={t('M_errorRate')}
          tip={`${t('Tip_errorRate')} · ${formatMessage({ id: 'ServerErrorsHint' }, { count: formatNumber(data.serverErrors) })}`}
          value={formatRate(errorRate)}
          hint={formatMessage(
            { id: data.previous ? 'ErrorRateHint' : 'ErrorCountHint' },
            { count: formatNumber(data.errors), previous: formatRate(callRate(previous)) }
          )}
          state={rateState(errorRate)}
          values={rows.map(callRate)}
          color={defaultColors.Red}
        />
        {PERCENTILES.map(([name, color]) => (
          <StatMetric
            key={name}
            label={t(`F_${name}`)}
            tip={formatMessage({ id: 'Tip_percentile' }, { percent: name.slice(1), avg: formatDuration(data.avgMs) })}
            value={formatDuration(data[name])}
            hint={<Delta value={data[name]} previous={previous[name]} worse />}
            values={rows.map(row => row[name])}
            color={color}
          />
        ))}
      </div>
      <TrendPanel title={query.route ? toText(query.route) : t('ApiTrend')} data={data} modes={modes} />
      <RouteTable
        data={data}
        drill={drill}
        direction={direction}
        focused={!!query.route}
        sort={sort}
        extra={extra}
        onSort={value => update({ sort: value === 'calls' ? undefined : value })}
        onFocus={route => update({ route })}
      />
    </>
  );
};

const ApiStats = () => {
  const { apis, formatMessage } = useAudit();
  return (
    <StatsShell
      api={apis.apiStats}
      icon={<LineChartOutlined />}
      titleId="MenuApiStats"
      keys={API_KEYS}
      fields={API_FIELDS}
      mapParams={toApiParams}
      controls={({ query, setQuery }) => (
        <Segmented
          value={getApiDirection(query)}
          options={getOptions(formatMessage, 'callDirection')}
          onChange={value => setQuery(toCompact({ ...query, direction: value === 'inbound' ? undefined : value, route: undefined }))}
        />
      )}
    >
      {(data, drill, scope) => <ApiStatsContent data={data} drill={drill} {...scope} />}
    </StatsShell>
  );
};

export default ApiStats;
