import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Segmented, Switch } from 'antd';
import { FieldTimeOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel } from '../../../utils/dashboard/ui';
import webhookStyle from '../../Webhook/style.module.scss';
import { SESSION_FIELDS, getKind, getLabel, getLinkPath, getOptions, isAbnormal } from '../schema';
import { formatDuration, formatNumber, formatTime, toText } from '../utils';
import Timeline from './Timeline';
import { useAudit, useCursorList, useRequest } from './hooks';
import { CopyText, DetailHero, EmptyHint, FieldList, IdLink, RequestView } from './ui';
import style from '../style.module.scss';

const VISITOR = ['actorType', 'visitorId', 'identities', 'bizId', 'label', 'firstSeenAt'];
const CLIENT = ['browser', 'browserVersion', 'os', 'osVersion', 'deviceType', 'language', 'systemLanguage', 'ip', 'isp', 'country', 'province', 'city', 'ua'];
const SHOWN = ['sessionId', 'actorId', 'startedAt', 'lastSeenAt', 'pvCount', 'durationMs', ...VISITOR, ...CLIENT];
const ENTRY = SESSION_FIELDS.filter(field => !SHOWN.includes(field));

const SessionTimeline = ({ records, kind, setKind }) => {
  const { formatMessage } = useAudit();
  const [onlyAbnormal, setOnlyAbnormal] = useState(false);
  const list = onlyAbnormal ? records.list.filter(isAbnormal) : records.list;
  const t = id => formatMessage({ id });
  return (
    <Panel
      title={t('Timeline')}
      subtitle={t('TimelineHint')}
      extra={<Button size="small" type="text" icon={<ReloadOutlined />} aria-label={t('Refresh')} onClick={records.reload} />}
    >
      <div className={style.stack}>
        <div className={style.tabRow}>
          <Segmented value={kind} onChange={setKind} options={[{ value: '', label: t('All') }, ...getOptions(formatMessage, 'kind')]} />
          <label className={style.switchLabel}>
            <Switch size="small" checked={onlyAbnormal} onChange={setOnlyAbnormal} />
            {t('OnlyAbnormal')}
          </label>
        </div>
        {list.length ? <Timeline list={list} /> : null}
        {!list.length && !records.loading && !records.error ? <EmptyHint text={onlyAbnormal ? t('NoAbnormal') : undefined} /> : null}
        {records.error ? (
          <EmptyHint text={t('LoadFailed')}>
            <Button size="small" onClick={records.loadMore}>
              {t('Retry')}
            </Button>
          </EmptyHint>
        ) : records.hasMore || records.loading ? (
          <Button block type="dashed" loading={records.loading} onClick={records.loadMore}>
            {t('LoadMore')}
          </Button>
        ) : null}
      </div>
    </Panel>
  );
};

const SessionContent = ({ sessionId, session, defaultKind }) => {
  const { apis, formatMessage, go, center } = useAudit();
  const [kind, setKind] = useState(defaultKind);
  const records = useCursorList(apis.session?.timeline, kind ? { sessionId, kind } : { sessionId });
  const abnormal = records.list.filter(isAbnormal).length;
  // 匿名接口调用可能只有记录、没有会话资料
  const data = session || { sessionId };
  const app = center ? data.app : undefined;
  const actor = getLinkPath('actorId', data.actorId, app);
  return (
    <>
      <DetailHero
        icon={<FieldTimeOutlined />}
        tone={abnormal ? defaultColors.Red : defaultColors.Blue}
        title={data.actorId ? toText(data.actorId) : formatMessage({ id: 'AnonymousSession' })}
        meta={[
          { label: getLabel(formatMessage, 'sessionId'), value: <CopyText value={sessionId} /> },
          { label: getLabel(formatMessage, 'startedAt'), value: data.startedAt ? formatTime(data.startedAt) : null },
          { label: getLabel(formatMessage, 'lastSeenAt'), value: data.lastSeenAt ? formatTime(data.lastSeenAt) : null },
          { label: getLabel(formatMessage, 'bizId'), value: data.bizId ? <IdLink field="bizId" value={data.bizId} app={app} /> : null }
        ]}
        actions={
          actor ? (
            <Button icon={<UserOutlined />} onClick={() => go(actor.path, actor.query)}>
              {formatMessage({ id: 'ViewActor' })}
            </Button>
          ) : null
        }
      />
      <div className={webhookStyle['metric-strip']}>
        <Metric card label={formatMessage({ id: 'SessionDuration' })} value={formatDuration(data.durationMs)} />
        <Metric card label={getLabel(formatMessage, 'pvCount')} value={formatNumber(data.pvCount)} />
        <Metric
          card
          label={formatMessage({ id: 'LoadedRecords' })}
          value={formatNumber(records.list.length)}
          hint={formatMessage({ id: records.hasMore ? 'HasMoreRecords' : 'AllLoaded' })}
        />
        <Metric
          card
          label={formatMessage({ id: 'AbnormalRecords' })}
          value={formatNumber(abnormal)}
          state={abnormal ? defaultColors.Red : undefined}
          hint={formatMessage({ id: 'InLoadedRecords' })}
        />
      </div>
      <div className={webhookStyle['detail-grid']}>
        <SessionTimeline records={records} kind={kind} setKind={setKind} />
        <div className={webhookStyle['side-stack']}>
          <Panel title={formatMessage({ id: 'VisitorInfo' })}>
            <FieldList data={data} fields={VISITOR} column={2} />
          </Panel>
          <Panel title={formatMessage({ id: 'ClientInfo' })}>
            <FieldList data={data} fields={CLIENT} column={2} />
          </Panel>
          <Panel title={formatMessage({ id: 'EntryInfo' })}>
            <FieldList data={data} fields={ENTRY} column={2} />
          </Panel>
        </div>
      </div>
    </>
  );
};

const SessionDetail = () => {
  const { apis, formatMessage } = useAudit();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const kind = searchParams.get('kind');
  const request = useRequest(apis.session?.detail, sessionId ? { sessionId } : null);
  if (!sessionId) return <EmptyHint text={formatMessage({ id: 'RecordMissing' })} />;
  const render = session => <SessionContent key={sessionId} sessionId={sessionId} session={session} defaultKind={getKind(kind) ? kind : ''} />;
  if (request.error) return render(null);
  return <RequestView request={request}>{render}</RequestView>;
};

export default SessionDetail;
