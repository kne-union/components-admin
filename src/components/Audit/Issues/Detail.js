import { Alert, Button, Space } from 'antd';
import { BugOutlined, NodeIndexOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel, RankList } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import FieldGrid from '../../Webhook/components/FieldList';
import webhookStyle from '../../Webhook/style.module.scss';
import FilterBar from '../components/FilterBar';
import { EmbeddedRecords } from '../components/Records';
import { TrendPanel } from '../components/StatsParts';
import StackView from '../components/StackView';
import { Breakdown } from '../components/Traffic';
import { useAudit, useQuery, useRequest } from '../components/hooks';
import { DetailHero, EmptyHint, IdLink, RefreshButton, RequestView } from '../components/ui';
import { ISSUE_BREAKDOWN, getIssueTargets, getStackInfo } from '../diagnostics';
import { RECORD_RANGES } from '../filters';
import { getDetailPath, getLabel, getLinkPath } from '../schema';
import { RANGES, formatNumber, formatTime, isBlank, pickRange, toCompact, toText } from '../utils';
import { IssueTags, getIssueTitle, useIssueStatus } from './parts';
import style from '../style.module.scss';

const KEYS = ['id'];
const NO_FIELDS = [];
const HIDDEN = ['level'];
const TONES = { open: defaultColors.Red, resolved: defaultColors.Green, ignored: defaultColors.Blue };

const toNumbers = (list, key) => (Array.isArray(list) ? list : []).map(item => ({ ...item, [key]: Number(item?.[key]) || 0 }));
const ranked = list => toNumbers(list, 'value').sort((a, b) => b.value - a.value);

const Latest = ({ issue }) => {
  const { formatMessage, go, center } = useAudit();
  const t = id => formatMessage({ id });
  const record = issue.latest;
  const view = () => {
    const target = getDetailPath('event', record.id);
    go(target.path, target.query);
  };
  const hasScene = record && ['route', 'pageUrl', 'actorId', 'traceId'].some(key => !isBlank(record[key]));
  return (
    <Panel
      title={t('IssueLatest')}
      subtitle={record ? [formatTime(record.occurredAt), record.release].filter(Boolean).join(' · ') : undefined}
      extra={
        record ? (
          <Button type="link" size="small" onClick={view}>
            {t('ViewEvent')}
          </Button>
        ) : null
      }
    >
      <div className={style.stack}>
        {record?.message || issue.message ? <div className={style.errorMessage}>{toText(record?.message || issue.message)}</div> : null}
        {!record ? (
          <EmptyHint text={t('IssueNoLatest')} />
        ) : (
          <>
            {getStackInfo(record.payload) || !isBlank(record.payload?.componentStack) ? (
              <StackView key={record.id} record={{ ...record, app: record.app || issue.app, errorType: record.errorType || issue.errorType }} />
            ) : (
              <div className={style.muted}>{t('NoStack')}</div>
            )}
            {hasScene ? (
              <FieldGrid
                column={2}
                items={[
                  record.route && { label: getLabel(formatMessage, 'route'), value: toText(record.route) },
                  record.actorId && {
                    label: getLabel(formatMessage, 'actorId'),
                    value: <IdLink field="actorId" value={record.actorId} app={center ? issue.app : undefined} />
                  },
                  record.pageUrl && {
                    label: getLabel(formatMessage, 'pageUrl'),
                    value: <span className={style.wrap}>{toText(record.pageUrl)}</span>,
                    full: true
                  },
                  record.traceId && {
                    label: getLabel(formatMessage, 'traceId'),
                    value: <IdLink field="traceId" value={record.traceId} app={issue.app} />,
                    full: true
                  }
                ]}
              />
            ) : null}
          </>
        )}
      </div>
    </Panel>
  );
};

const IssueInfo = ({ issue }) => {
  const { formatMessage } = useAudit();
  const item = (label, value) => !isBlank(value) && { label, value };
  const time = (id, key) => item(formatMessage({ id }), isBlank(issue[key]) ? null : formatTime(issue[key]));
  const text = (key, full) => !isBlank(issue[key]) && { label: getLabel(formatMessage, key), value: toText(issue[key]), full };
  return (
    <Panel title={formatMessage({ id: 'IssueInfo' })}>
      <FieldGrid
        column={3}
        items={[
          time('IssueFirstSeen', 'firstSeenAt'),
          time('IssueLastSeen', 'lastSeenAt'),
          text('firstRelease'),
          text('lastRelease'),
          time('F_resolvedAt', 'resolvedAt'),
          text('resolvedRelease'),
          time('F_regressedAt', 'regressedAt'),
          text('fingerprint', true)
        ]}
      />
    </Panel>
  );
};

const IssueContent = ({ issue, query, params, setQuery, reload }) => {
  const { formatMessage, go, center } = useAudit();
  const update = useIssueStatus();
  const t = id => formatMessage({ id });
  const trend = toNumbers(issue.trend, 'time');
  const releases = ranked(issue.releases);
  const breakdown = Object.fromEntries(ISSUE_BREAKDOWN.map(key => [key, ranked(issue.breakdown?.[key])]));
  const events = toCompact({ issueId: issue.id, app: center ? issue.app : undefined });
  const unique = value => (issue.detailLimited ? '-' : formatNumber(value));
  const outOfRange = Number(issue.lastSeenAt) < params.from;
  const traceId = issue.latest?.traceId;

  const change = async status => {
    if (await update([issue.id], status)) reload();
  };
  const openTrace = () => {
    const target = getLinkPath('traceId', traceId, center ? issue.app : undefined);
    go(target.path, target.query);
  };

  return (
    <>
      <DetailHero
        icon={<BugOutlined />}
        tone={TONES[issue.status]}
        title={getIssueTitle(issue)}
        tags={<IssueTags issue={issue} />}
        description={isBlank(issue.culprit) ? undefined : toText(issue.culprit)}
        meta={[
          { label: t('IssueLastSeen'), value: formatTime(issue.lastSeenAt) },
          { label: getLabel(formatMessage, 'lastRelease'), value: issue.lastRelease },
          { label: getLabel(formatMessage, 'app'), value: [issue.app, issue.env].filter(Boolean).join(' · ') }
        ]}
        actions={
          <Space wrap>
            {traceId ? (
              <Button icon={<NodeIndexOutlined />} onClick={openTrace}>
                {t('ViewTrace')}
              </Button>
            ) : null}
            {getIssueTargets(issue.status).map(status => (
              <Button key={status} type={status === 'resolved' ? 'primary' : 'default'} onClick={() => change(status)}>
                {t(`IssueTo_${status}`)}
              </Button>
            ))}
          </Space>
        }
      />
      {issue.regression && issue.status === 'open' ? (
        <Alert type="warning" showIcon title={t('IssueRegressed')} description={issue.regressedAt ? formatTime(issue.regressedAt) : undefined} />
      ) : null}
      <FilterBar fields={NO_FIELDS} ranges={RECORD_RANGES} query={query} setQuery={next => setQuery({ ...pickRange(next), id: issue.id })} />
      {outOfRange ? (
        <Alert
          type="info"
          showIcon
          title={formatMessage({ id: 'IssueOutOfRange' }, { time: formatTime(issue.lastSeenAt) })}
          action={
            <Button
              size="small"
              onClick={() => setQuery({ id: issue.id, from: Number(issue.lastSeenAt) - RANGES['7d'], to: Number(issue.lastSeenAt) + 60000 })}
            >
              {t('IssueJump')}
            </Button>
          }
        />
      ) : null}
      {issue.detailLimited ? <Alert type="info" showIcon title={t('IssueLimited')} /> : null}
      <div className={webhookStyle['metric-strip']}>
        <Metric card label={t('F_recent')} value={formatNumber(trend.reduce((total, row) => total + row.count, 0))} />
        <Metric
          card
          label={t('IssueTotal')}
          value={formatNumber(issue.count)}
          hint={formatMessage({ id: 'IssueSince' }, { time: formatTime(issue.firstSeenAt) })}
        />
        <Metric card label={t('IssueUsers')} value={unique(issue.users)} />
        <Metric card label={t('IssueSessions')} value={unique(issue.sessions)} />
      </div>
      <Latest issue={issue} />
      <div className={dashboardStyle.mainGrid}>
        <div className={dashboardStyle.sideStack}>
          <TrendPanel
            title={t('IssueTrend')}
            data={{ trend, granularity: issue.granularity }}
            modes={[
              {
                value: 'count',
                hint: t('IssueTrendHint'),
                series: [{ name: t('F_count'), type: 'bar', color: defaultColors.Red, value: row => row.count }]
              }
            ]}
          />
          <Panel title={t('IssueReleases')} subtitle={t('IssueReleasesHint')}>
            <RankList
              emptyText={t('NoData')}
              items={releases.map((item, index) => ({
                key: `${index}`,
                label: isBlank(item.name) ? t('Unknown') : toText(item.name),
                value: item.value,
                color: defaultColors.Purple
              }))}
            />
          </Panel>
        </div>
        <Breakdown breakdown={breakdown} dimensions={ISSUE_BREAKDOWN} titleId="IssueBreakdown" hintId="IssueBreakdownHint" />
      </div>
      <Panel
        title={t('IssueEvents')}
        subtitle={t('IssueEventsHint')}
        extra={
          <Space>
            <RefreshButton onClick={reload} />
            <Button type="link" size="small" onClick={() => go('/events', { ...events, ...pickRange(query) })}>
              {t('ViewAll')}
            </Button>
          </Space>
        }
      >
        <EmbeddedRecords key={JSON.stringify(params)} kind="event" params={{ ...events, from: params.from, to: params.to }} hidden={HIDDEN} />
      </Panel>
      <IssueInfo issue={issue} />
    </>
  );
};

const IssueDetail = () => {
  const { apis, formatMessage } = useAudit();
  const { query, params, version, setQuery, refresh } = useQuery(KEYS, RECORD_RANGES);
  const request = useRequest(apis.issue?.detail, query.id ? params : null, version);
  if (!query.id) return <EmptyHint text={formatMessage({ id: 'RecordMissing' })} />;
  const render = issue => <IssueContent key={issue.id} issue={issue} query={query} params={params} setQuery={setQuery} reload={refresh} />;
  // 调整时间或状态后保留原内容，避免页面跳动
  if (request.loading && request.latest?.id === query.id) return <div className={style.refreshing}>{render(request.latest)}</div>;
  return <RequestView request={request}>{render}</RequestView>;
};

export default IssueDetail;
