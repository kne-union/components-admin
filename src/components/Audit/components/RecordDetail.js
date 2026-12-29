import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Segmented, Space } from 'antd';
import { ApiOutlined, AuditOutlined, BugOutlined, FieldTimeOutlined, NodeIndexOutlined, ProfileOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel } from '../../../utils/dashboard/ui';
import webhookStyle from '../../Webhook/style.module.scss';
import { COMMON_TAIL, KINDS, getChangeRows, getEnum, getLabel, getLinkPath, getRecordStatus, getSummary, isAbnormal } from '../schema';
import { formatBytes, formatDuration, formatTime, isBlank, toText } from '../utils';
import { useAudit, useRequest } from './hooks';
import { KIND_COLORS, RecordLine } from './Timeline';
import { DataBlock, DetailHero, EmptyHint, FieldList, IdLink, RecordTable, RequestView, StatusTag, TextBlock } from './ui';
import style from '../style.module.scss';

const ALERT_TYPES = { truncated: 'warning', skipped: 'info', dropped: 'error', forgotten: 'info' };
const ICONS = { action: <AuditOutlined />, event: <ProfileOutlined />, api_call: <ApiOutlined /> };
const RELATED_LIMIT = 8;

/** 右侧信息分组；已在页头或主区域展示的字段不再重复 */
const SIDE_FIELDS = {
  action: { subject: ['actorType', 'actorId', 'bizId', 'sessionId', 'traceId'], client: ['ip', 'ua'] },
  event: {
    subject: ['actorType', 'actorId', 'visitorId', 'bizId', 'sessionId', 'traceId'],
    client: ['browser', 'os', 'deviceType', 'country', 'province', 'city', 'referrer', 'utmSource', 'utmMedium', 'utmCampaign']
  },
  api_call: {
    subject: ['actorType', 'actorId', 'bizId', 'sessionId', 'traceId'],
    client: ['ip', 'browser', 'os', 'deviceType', 'country', 'province', 'city', 'ua']
  }
};

const BodyNotice = ({ state, reason, forgottenAt }) => {
  const { formatMessage } = useAudit();
  if (!ALERT_TYPES[state]) return null;
  const notes = [
    reason ? formatMessage({ id: 'BodyReason' }, { reason: toText(reason) }) : null,
    forgottenAt ? formatMessage({ id: 'BodyForgottenAt' }, { time: formatTime(forgottenAt) }) : null
  ].filter(Boolean);
  return <Alert showIcon type={ALERT_TYPES[state]} title={formatMessage({ id: `BodyTip_${state}` })} description={notes.join(' · ') || undefined} />;
};

/** 请求与响应内容：查看会留下审计记录，因此点击后才加载 */
const ApiBody = ({ record }) => {
  const { apis, formatMessage } = useAudit();
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState(isAbnormal({ ...record, kind: 'api_call' }) ? 'response' : 'request');
  const request = useRequest(apis.apiCall?.body, open ? { id: record.id } : null);
  const state = request.data?.state || record.bodyState;
  const unavailable = ['skipped', 'dropped', 'forgotten'].includes(record.bodyState);

  const renderBody = data => {
    const content = data[side];
    return (
      <div className={style.stack}>
        <BodyNotice state={data.state} reason={data.reason} forgottenAt={data.forgottenAt} />
        {content ? (
          <>
            <div className={style.blockLabel}>{formatMessage({ id: 'BodyContent' })}</div>
            <DataBlock value={content.body} />
            <div className={style.blockLabel}>{formatMessage({ id: 'BodyHeaders' })}</div>
            <DataBlock value={content.headers} />
          </>
        ) : ALERT_TYPES[data.state] && data.state !== 'truncated' ? null : (
          <EmptyHint />
        )}
      </div>
    );
  };

  return (
    <Panel
      title={formatMessage({ id: 'BodyTitle' })}
      subtitle={state ? getEnum(formatMessage, 'bodyState', state).text : undefined}
      extra={
        open ? (
          <Segmented
            size="small"
            value={side}
            onChange={setSide}
            options={['request', 'response'].map(value => ({ value, label: formatMessage({ id: `Body_${value}` }) }))}
          />
        ) : null
      }
    >
      {open ? (
        <RequestView request={request}>{renderBody}</RequestView>
      ) : unavailable ? (
        <BodyNotice state={record.bodyState} reason={record.bodyReason} forgottenAt={record.forgottenAt} />
      ) : (
        <EmptyHint text={formatMessage({ id: 'BodyLazyTip' })}>
          <Button type="primary" ghost onClick={() => setOpen(true)}>
            {formatMessage({ id: 'BodyView' })}
          </Button>
        </EmptyHint>
      )}
    </Panel>
  );
};

const Changes = ({ value }) => {
  const { formatMessage } = useAudit();
  const rows = getChangeRows(value);
  if (isBlank(value) || (rows && !rows.length)) return <EmptyHint text={formatMessage({ id: 'NoChangesRecorded' })} />;
  if (!rows) return <DataBlock value={value} />;
  return (
    <RecordTable
      rowKey="field"
      list={rows}
      columns={[
        { name: 'field', title: formatMessage({ id: 'ChangeField' }), width: 180, getValueOf: item => item.field },
        {
          name: 'before',
          title: formatMessage({ id: 'ChangeBefore' }),
          width: 240,
          getValueOf: item => <del className={style.before}>{toText(item.before)}</del>
        },
        {
          name: 'after',
          title: formatMessage({ id: 'ChangeAfter' }),
          width: 240,
          getValueOf: item => <span className={style.after}>{toText(item.after)}</span>
        }
      ]}
    />
  );
};

/** 事件主体：错误优先展示消息与堆栈，其余数据单独列出 */
const EventMain = ({ record }) => {
  const { formatMessage } = useAudit();
  const payload = record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload) ? record.payload : null;
  const { stack, ...rest } = payload || {};
  const extra = payload ? (Object.keys(rest).length ? rest : null) : record.payload;
  return (
    <>
      {record.message || stack ? (
        <Panel
          title={formatMessage({ id: 'ErrorContent' })}
          subtitle={record.errorType ? getEnum(formatMessage, 'errorType', record.errorType).text : undefined}
        >
          <div className={style.stack}>
            {record.message ? <div className={style.errorMessage}>{toText(record.message)}</div> : null}
            {stack ? <TextBlock value={stack} /> : null}
          </div>
        </Panel>
      ) : null}
      <Panel title={formatMessage({ id: 'EventScene' })}>
        <FieldList data={record} fields={['route', 'pageUrl']} />
      </Panel>
      <Panel title={getLabel(formatMessage, 'payload')}>{isBlank(extra) ? <EmptyHint /> : <DataBlock value={extra} />}</Panel>
    </>
  );
};

const ActionMain = ({ record }) => {
  const { formatMessage } = useAudit();
  return (
    <>
      <Panel title={getLabel(formatMessage, 'changes')}>
        <Changes value={record.changes} />
      </Panel>
      {isBlank(record.payload) ? null : (
        <Panel title={getLabel(formatMessage, 'payload')}>
          <DataBlock value={record.payload} />
        </Panel>
      )}
    </>
  );
};

const ApiMetrics = ({ record }) => {
  const { formatMessage } = useAudit();
  const failed = record.outcome !== 'success';
  return (
    <div className={webhookStyle['metric-strip']}>
      <Metric
        card
        label={getLabel(formatMessage, 'statusCode')}
        value={toText(record.statusCode)}
        state={failed ? defaultColors.Red : undefined}
        hint={
          isBlank(record.bizCode)
            ? getEnum(formatMessage, 'outcome', record.outcome).text
            : `${getLabel(formatMessage, 'bizCode')} ${toText(record.bizCode)}`
        }
      />
      <Metric
        card
        label={getLabel(formatMessage, 'durationMs')}
        value={formatDuration(record.durationMs)}
        state={record.slow ? defaultColors.Orange : undefined}
        hint={formatMessage({ id: record.slow ? 'SlowHint' : 'NotSlowHint' })}
      />
      <Metric card label={getLabel(formatMessage, 'requestSize')} value={formatBytes(record.requestSize)} />
      <Metric card label={getLabel(formatMessage, 'responseSize')} value={formatBytes(record.responseSize)} />
    </div>
  );
};

export const toTraceList = data =>
  [
    ...(data?.apiCalls || []).map(item => ({ ...item, kind: 'api_call' })),
    ...(data?.events || []).map(item => ({ ...item, kind: 'event' })),
    ...(data?.actions || []).map(item => ({ ...item, kind: 'action' }))
  ].sort((a, b) => a.occurredAt - b.occurredAt);

/** 同一链路的前后记录，当前记录高亮 */
const Related = ({ kind, record, onTrace }) => {
  const { apis, formatMessage, center } = useAudit();
  const request = useRequest(
    apis.trace?.detail,
    record.traceId && apis.trace?.detail ? Object.assign({ traceId: record.traceId }, center ? { app: record.app } : {}) : null
  );
  if (!record.traceId) return null;
  return (
    <Panel
      title={formatMessage({ id: 'RelatedRecords' })}
      subtitle={formatMessage({ id: 'RelatedRecordsHint' })}
      extra={
        <Button type="link" size="small" onClick={onTrace}>
          {formatMessage({ id: 'ViewTrace' })}
        </Button>
      }
    >
      <RequestView request={request}>
        {data => {
          const list = toTraceList(data);
          const index = Math.max(
            list.findIndex(item => item.kind === kind && item.id === record.id),
            0
          );
          const start = Math.max(0, Math.min(index - RELATED_LIMIT / 2, list.length - RELATED_LIMIT));
          return list.length ? (
            <div className={style.timeline}>
              {list.slice(start, start + RELATED_LIMIT).map(item => (
                <RecordLine key={`${item.kind}:${item.id}`} record={item} active={item.kind === kind && item.id === record.id} />
              ))}
            </div>
          ) : (
            <EmptyHint />
          );
        }}
      </RequestView>
    </Panel>
  );
};

const DetailContent = ({ kind, record }) => {
  const { formatMessage, go, center } = useAudit();
  const abnormal = isAbnormal({ ...record, kind });
  const side = SIDE_FIELDS[kind];
  const app = center ? record.app : undefined;
  const open = field => {
    const target = getLinkPath(field, record[field], app);
    go(target.path, target.query);
  };
  const has = fields => fields.some(field => !isBlank(record[field]));

  return (
    <>
      <DetailHero
        icon={kind === 'event' && abnormal ? <BugOutlined /> : ICONS[kind]}
        tone={abnormal ? defaultColors.Red : KIND_COLORS[kind]}
        title={kind === 'event' ? toText(record.name) : kind === 'action' ? toText(record.action) : getSummary({ ...record, kind })}
        tags={
          <>
            <StatusTag {...getRecordStatus(formatMessage, { ...record, kind })} />
            {kind === 'event' ? <StatusTag {...getEnum(formatMessage, 'type', record.type)} /> : null}
          </>
        }
        meta={[
          { label: getLabel(formatMessage, 'occurredAt'), value: formatTime(record.occurredAt) },
          kind === 'action' && {
            label: getLabel(formatMessage, 'target'),
            value: [record.targetType, record.targetId].filter(Boolean).map(toText).join(' / ')
          },
          { label: getLabel(formatMessage, 'actorId'), value: record.actorId ? <IdLink field="actorId" value={record.actorId} app={app} /> : null },
          kind === 'api_call' && record.path !== record.route && { label: getLabel(formatMessage, 'path'), value: record.path },
          kind === 'action' && record.count > 1 && { label: getLabel(formatMessage, 'count'), value: record.count },
          { label: getLabel(formatMessage, 'app'), value: [record.app, record.env].filter(Boolean).join(' · ') }
        ]}
        actions={
          <Space wrap>
            {record.sessionId ? (
              <Button icon={<FieldTimeOutlined />} onClick={() => open('sessionId')}>
                {formatMessage({ id: 'ViewSession' })}
              </Button>
            ) : null}
            {record.traceId ? (
              <Button type="primary" icon={<NodeIndexOutlined />} onClick={() => open('traceId')}>
                {formatMessage({ id: 'ViewTrace' })}
              </Button>
            ) : null}
          </Space>
        }
      />
      {kind === 'api_call' ? <ApiMetrics record={record} /> : null}
      <div className={webhookStyle['detail-grid']}>
        <div className={webhookStyle['side-stack']}>
          {kind === 'api_call' ? <ApiBody record={record} /> : null}
          {kind === 'event' ? <EventMain record={record} /> : null}
          {kind === 'action' ? <ActionMain record={record} /> : null}
          <Related kind={kind} record={record} onTrace={() => open('traceId')} />
        </div>
        <div className={webhookStyle['side-stack']}>
          {has(side.subject) ? (
            <Panel title={formatMessage({ id: 'SubjectInfo' })}>
              <FieldList data={record} fields={side.subject} column={2} />
            </Panel>
          ) : null}
          {has(side.client) ? (
            <Panel title={formatMessage({ id: 'ClientInfo' })}>
              <FieldList data={record} fields={side.client} column={2} />
            </Panel>
          ) : null}
          <Panel title={formatMessage({ id: 'SourceInfo' })}>
            <FieldList data={record} fields={kind === 'api_call' ? [...COMMON_TAIL, 'direction', 'bodyExpiresAt'] : COMMON_TAIL} column={2} />
          </Panel>
        </div>
      </div>
    </>
  );
};

const RecordDetail = ({ kind }) => {
  const { apis, formatMessage } = useAudit();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const request = useRequest(apis[KINDS[kind].api]?.detail, id ? { id } : null);
  if (!id) return <EmptyHint text={formatMessage({ id: 'RecordMissing' })} />;
  return <RequestView request={request}>{record => <DetailContent key={record.id} kind={kind} record={record} />}</RequestView>;
};

export default RecordDetail;
