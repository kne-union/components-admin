import { useSearchParams } from 'react-router-dom';
import { Button } from 'antd';
import { CheckCircleOutlined, ExclamationCircleOutlined, FieldTimeOutlined, NodeIndexOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import classnames from 'classnames';
import { Dot, Metric, Panel } from '../../../utils/dashboard/ui';
import webhookStyle from '../../Webhook/style.module.scss';
import { getEnum, getLabel, getSummary, isAbnormal } from '../schema';
import { formatDuration, formatNumber, formatTime, toText } from '../utils';
import { TraceLogs } from './Logs';
import { toTraceList } from './RecordDetail';
import { KIND_COLORS, colorOf, useOpenRecord } from './Timeline';
import { useAudit, useRequest } from './hooks';
import { CopyText, DetailHero, EmptyHint, IdLink, RequestView } from './ui';
import style from '../style.module.scss';

const endOf = record => Number(record.occurredAt) + (Number(record.durationMs) || 0);

/** 瀑布图：横轴为距链路起点的时间，条长为耗时，无耗时的记录显示为点 */
const Waterfall = ({ list, start, total }) => {
  const { formatMessage } = useAudit();
  const open = useOpenRecord();
  return (
    <div className={style.waterfall}>
      <div className={style.waterfallHead}>
        <span />
        <span className={style.waterfallAxis}>
          {[0, 0.5, 1].map(part => (
            <span key={part}>{formatDuration(total * part)}</span>
          ))}
        </span>
      </div>
      {list.map(record => {
        const left = ((record.occurredAt - start) / total) * 100;
        const width = ((Number(record.durationMs) || 0) / total) * 100;
        return (
          <button
            key={`${record.kind}:${record.id}`}
            type="button"
            className={classnames(style.waterfallRow, { [style.recordAbnormal]: isAbnormal(record) })}
            onClick={() => open(record)}
          >
            <span className={style.waterfallLabel}>
              <span className={style.recordTitle}>{getSummary(record)}</span>
              <span className={style.recordMeta}>
                {getEnum(formatMessage, 'kind', record.kind).text} · +{formatDuration(record.occurredAt - start)}
                {record.durationMs == null ? null : ` · ${formatDuration(record.durationMs)}`}
              </span>
            </span>
            <span className={style.waterfallTrack}>
              <span
                className={style.waterfallBar}
                style={{ left: `${Math.min(left, 99)}%`, width: `${Math.min(width, 100 - left)}%`, background: colorOf(record) }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
};

const TraceContent = ({ traceId, data, at }) => {
  const { formatMessage, go, app } = useAudit();
  const open = useOpenRecord();
  const list = toTraceList(data);
  if (!list.length) {
    return (
      <>
        <EmptyHint text={formatMessage({ id: 'TraceEmpty' })} />
        <TraceLogs traceId={traceId} list={list} at={at} />
      </>
    );
  }

  const start = Math.min(...list.map(item => Number(item.occurredAt)));
  const total = Math.max(Math.max(...list.map(endOf)) - start, 1);
  const failures = list.filter(isAbnormal);
  // 优先指向服务端失败的接口，其次是最早的异常
  const cause = failures.find(item => item.kind === 'api_call') || failures[0];
  const slowest = [...(data.apiCalls || [])].sort((a, b) => (b.durationMs || 0) - (a.durationMs || 0))[0];
  const first = key => list.map(item => item[key]).find(Boolean);
  const actorId = first('actorId');
  const sessionId = first('sessionId');
  const count = kind => list.filter(item => item.kind === kind).length;

  return (
    <>
      <DetailHero
        icon={<NodeIndexOutlined />}
        tone={failures.length ? defaultColors.Red : defaultColors.Green}
        title={slowest ? getSummary({ ...slowest, kind: 'api_call' }) : getSummary(list[0])}
        meta={[
          { label: getLabel(formatMessage, 'traceId'), value: <CopyText value={traceId} /> },
          { label: getLabel(formatMessage, 'startedAt'), value: formatTime(start) },
          { label: getLabel(formatMessage, 'actorId'), value: actorId ? <IdLink field="actorId" value={actorId} app={app} /> : null },
          { label: getLabel(formatMessage, 'app'), value: [first('app'), first('env')].filter(Boolean).join(' · ') }
        ]}
        actions={
          sessionId ? (
            <Button icon={<FieldTimeOutlined />} onClick={() => go('/search/session', { sessionId })}>
              {formatMessage({ id: 'ViewSession' })}
            </Button>
          ) : null
        }
      />
      <div className={classnames(style.conclusion, { [style.conclusionBad]: !!cause })}>
        {cause ? <ExclamationCircleOutlined /> : <CheckCircleOutlined />}
        <span className={style.conclusionText}>
          <b>{formatMessage({ id: cause ? 'TraceFailed' : 'TraceOk' }, { count: failures.length })}</b>
          {cause ? (
            <span>
              {formatMessage({ id: 'TraceCause' }, { name: getSummary(cause), detail: toText(cause.message || cause.statusCode || cause.result) })}
            </span>
          ) : null}
        </span>
        {cause ? (
          <Button size="small" onClick={() => open(cause)}>
            {formatMessage({ id: 'ViewCause' })}
          </Button>
        ) : null}
      </div>
      <div className={webhookStyle['metric-strip']}>
        <Metric card label={formatMessage({ id: 'TraceDuration' })} value={formatDuration(total)} hint={formatMessage({ id: 'TraceDurationHint' })} />
        <Metric
          card
          label={formatMessage({ id: 'SlowestCall' })}
          value={formatDuration(slowest?.durationMs)}
          hint={slowest ? toText(slowest.route || slowest.path) : undefined}
        />
        <Metric
          card
          label={formatMessage({ id: 'TraceRecords' })}
          value={formatNumber(list.length)}
          hint={formatMessage({ id: 'TraceRecordsHint' }, { api: count('api_call'), event: count('event'), action: count('action') })}
        />
        <Metric
          card
          label={formatMessage({ id: 'AbnormalRecords' })}
          value={formatNumber(failures.length)}
          state={failures.length ? defaultColors.Red : undefined}
        />
      </div>
      <Panel
        title={formatMessage({ id: 'Waterfall' })}
        subtitle={formatMessage({ id: 'WaterfallHint' })}
        extra={
          <span className={style.kindLegend}>
            {Object.keys(KIND_COLORS).map(kind => (
              <span key={kind}>
                <Dot color={KIND_COLORS[kind]} />
                {getEnum(formatMessage, 'kind', kind).text}
              </span>
            ))}
            <span>
              <Dot color={defaultColors.Red} />
              {formatMessage({ id: 'Abnormal' })}
            </span>
          </span>
        }
      >
        <Waterfall list={list} start={start} total={total} />
      </Panel>
      <TraceLogs traceId={traceId} list={list} />
    </>
  );
};

const TraceDetail = () => {
  const { apis, formatMessage, app } = useAudit();
  const [searchParams] = useSearchParams();
  const traceId = searchParams.get('traceId');
  const request = useRequest(apis.trace?.detail, traceId ? Object.assign({ traceId }, app ? { app } : {}) : null);
  if (!traceId) return <EmptyHint text={formatMessage({ id: 'RecordMissing' })} />;
  return <RequestView request={request}>{data => <TraceContent traceId={traceId} data={data} at={searchParams.get('at')} />}</RequestView>;
};

export default TraceDetail;
