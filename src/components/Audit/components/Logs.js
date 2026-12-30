import { useState } from 'react';
import { Alert, Button, Segmented } from 'antd';
import classnames from 'classnames';
import { Panel } from '../../../utils/dashboard/ui';
import { CONTEXT_SIZES, TRACE_LOG_LIMIT, clampLogQuery, getTraceLogParams, isSubstringTooWide, sortByTime } from '../diagnostics';
import { RECORD_RANGES } from '../filters';
import { KINDS, getDetailPath, getEnum, getLabel, getLogText, isAbnormal } from '../schema';
import { formatClock, formatTime, isBlank, toCompact, toText } from '../utils';
import Records from './Records';
import { useAudit, useFeature, useQuery, useRequest } from './hooks';
import { DataBlock, EmptyHint, FieldList, RequestView, StatusTag, TextBlock } from './ui';
import style from '../style.module.scss';

/** 日志列表：未开启采集时说明原因，历史日志仍可查询；可在表格和终端间切换 */
export const LogList = () => {
  const { apis, formatMessage, center, app } = useAudit();
  const { query } = useQuery(KINDS.log.filters, RECORD_RANGES);
  const capabilities = useRequest(apis.setting?.detail, apis.setting?.detail && (!center || app) ? (app ? { app } : {}) : null, 0, true).data?.capabilities;
  const disabled = capabilities?.logs === false;
  const notices = [
    (disabled || !!capabilities?.logsReason) && (
      <Alert
        key="disabled"
        type="warning"
        showIcon
        title={formatMessage({ id: disabled ? 'LogsDisabled' : 'LogsWarning' })}
        description={
          <span className={style.wrap}>
            {[capabilities.logsReason ? toText(capabilities.logsReason) : null, disabled ? formatMessage({ id: 'LogsDisabledHint' }) : null]
              .filter(Boolean)
              .join(' · ')}
          </span>
        }
      />
    ),
    query.match === 'substring' && (
      <Alert
        key="substring"
        type={isSubstringTooWide(query, RECORD_RANGES) ? 'warning' : 'info'}
        showIcon
        title={formatMessage({ id: 'SubstringHint' })}
      />
    )
  ].filter(Boolean);
  return <Records kind="log" normalizeQuery={clampLogQuery} topArea={notices.length ? <div className={style.stack}>{notices}</div> : undefined} />;
};

const LogLine = ({ record, active }) => {
  const { formatMessage, go } = useAudit();
  const open = () => {
    const target = getDetailPath('log', record.id);
    go(target.path, target.query);
  };
  return (
    <button
      type="button"
      disabled={active}
      aria-current={active ? 'true' : undefined}
      className={classnames(style.logLine, { [style.recordAbnormal]: isAbnormal(record), [style.logActive]: active })}
      onClick={open}
    >
      <span className={style.recordTime} title={formatTime(record.occurredAt)}>
        {formatClock(record.occurredAt)}
      </span>
      <span className={style.logLevel}>
        <StatusTag {...getEnum(formatMessage, 'logLevel', record.level)} />
      </span>
      <span className={style.logText}>
        {record.module ? <span className={style.logModule}>[{toText(record.module)}]</span> : null}
        {getLogText(record)}
      </span>
    </button>
  );
};

const LogLines = ({ list, activeId }) => (
  <div className={style.logLines}>
    {list.map(item => (
      <LogLine key={item.id} record={item} active={item.id === activeId} />
    ))}
  </div>
);

const LogContext = ({ record }) => {
  const { apis, formatMessage } = useAudit();
  const [size, setSize] = useState(20);
  const request = useRequest(apis.log?.context, { id: record.id, size });
  return (
    <Panel
      title={formatMessage({ id: 'LogContext' })}
      subtitle={formatMessage({ id: 'LogContextHint' })}
      extra={
        <Segmented
          size="small"
          value={size}
          onChange={setSize}
          options={CONTEXT_SIZES.map(value => ({ value, label: formatMessage({ id: 'ContextSize' }, { count: value }) }))}
        />
      }
    >
      <RequestView request={request}>
        {data => <LogLines activeId={(data.current || record).id} list={[...(data.before || []), data.current || record, ...(data.after || [])]} />}
      </RequestView>
    </Panel>
  );
};

export const LogMain = ({ record }) => {
  const { apis, formatMessage, go, center } = useAudit();
  const time = Number(record.occurredAt);
  const around = () =>
    go('/logs', {
      app: center ? record.app : undefined,
      module: record.module,
      instanceId: record.instanceId,
      from: time - 1800000,
      to: time + 1800000
    });
  return (
    <>
      <Panel
        title={formatMessage({ id: 'LogContent' })}
        extra={
          <Button type="link" size="small" onClick={around}>
            {formatMessage({ id: 'LogAround' })}
          </Button>
        }
      >
        <div className={style.stack}>
          {record.truncated ? <Alert type="warning" showIcon title={formatMessage({ id: 'BodyTip_truncated' })} /> : null}
          <TextBlock value={getLogText(record)} />
          {isBlank(record.module) && isBlank(record.route) ? null : <FieldList data={record} fields={['module', 'route']} column={2} />}
        </div>
      </Panel>
      {isBlank(record.payload) ? null : (
        <Panel title={getLabel(formatMessage, 'payload')}>
          <DataBlock value={record.payload} />
        </Panel>
      )}
      {apis.log?.context ? <LogContext record={record} /> : null}
    </>
  );
};

/** 链路内的服务端日志：单独鉴权且查看会被记录，点击后才加载 */
export const TraceLogs = ({ traceId, list, at }) => {
  const { apis, formatMessage, app, go } = useAudit();
  const enabled = useFeature('logs') && !!apis.log?.list;
  const [params, setParams] = useState(null);
  const request = useRequest(apis.log?.list, params, 0, true);
  if (!enabled) return null;
  const open = () => setParams(getTraceLogParams({ traceId, app, list, at }));
  const rows = request.data?.pageData || [];
  const truncated = !!request.data?.nextCursor;

  return (
    <Panel
      title={formatMessage({ id: 'MenuLogs' })}
      subtitle={request.data ? formatMessage({ id: 'TraceLogsHint' }, { count: rows.length }) : undefined}
      extra={
        params && !request.error ? (
          <Button type="link" size="small" onClick={() => go('/logs', toCompact({ ...params, limit: undefined }))}>
            {formatMessage({ id: 'ViewAll' })}
          </Button>
        ) : null
      }
    >
      {!params ? (
        <EmptyHint text={formatMessage({ id: 'TraceLogsLazy' })}>
          <Button type="primary" ghost onClick={open}>
            {formatMessage({ id: 'TraceLogsView' })}
          </Button>
        </EmptyHint>
      ) : request.error ? (
        <EmptyHint text={formatMessage({ id: 'TraceLogsFailed' })}>
          <Button size="small" onClick={request.reload}>
            {formatMessage({ id: 'Retry' })}
          </Button>
        </EmptyHint>
      ) : (
        <RequestView request={request}>
          {() => (
            <div className={style.stack}>
              {truncated ? <Alert type="info" showIcon title={formatMessage({ id: 'TraceLogsLimited' }, { count: TRACE_LOG_LIMIT })} /> : null}
              {rows.length ? <LogLines list={sortByTime(rows)} /> : <EmptyHint text={formatMessage({ id: 'TraceLogsEmpty' })} />}
            </div>
          )}
        </RequestView>
      )}
    </Panel>
  );
};
