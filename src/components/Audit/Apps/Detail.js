import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Segmented } from 'antd';
import { AppstoreOutlined, PlusOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel, StackBar, formatPercent } from '../../../utils/dashboard/ui';
import { CHART_NEUTRAL, pickMetricState } from '../../../utils/dashboard/chart';
import webhookStyle from '../../Webhook/style.module.scss';
import { MAX_KEYS, getExamples, isReporterOnline, loadCenter } from '../center';
import { getColumns } from '../columns';
import { isBlocked } from '../components/statsData';
import { useAudit } from '../components/hooks';
import { CopyText, DetailHero, EmptyHint, RecordTable, RefreshButton, StatusTag } from '../components/ui';
import { getEnum, getLabel } from '../schema';
import { formatBytes, formatNumber, formatTime, requestApi, sumDropped, toText } from '../utils';
import { getOnline, getStatus } from './getColumns';
import style from '../style.module.scss';

const MB = 1024 * 1024;

const SecretField = ({ label, hint, value }) => (
  <div className={style.secretField}>
    <div className={style.secretLabel}>
      <b>{label}</b>
      <span>{hint}</span>
    </div>
    <div className={style.secretValue}>
      <CopyText value={String(value)} wrap />
    </div>
  </div>
);

/** 弹窗在页面上下文之外渲染，文案函数由调用方传入 */
export const SecretResult = ({ data, secret, formatMessage }) => (
  <div className={style.secretResult}>
    <Alert type="warning" showIcon title={formatMessage({ id: 'SecretOnce' })} />
    <SecretField label={formatMessage({ id: 'SecretTitle' })} hint={formatMessage({ id: 'SecretHint' })} value={secret} />
    {data?.clientKey ? (
      <SecretField label={formatMessage({ id: 'F_clientKey' })} hint={formatMessage({ id: 'ClientKeyHint' })} value={data.clientKey} />
    ) : null}
  </div>
);

const Examples = ({ clientKey }) => {
  const { endpoint, formatMessage } = useAudit();
  const [type, setType] = useState('server');
  const code = getExamples(endpoint, clientKey)[type];
  const name = type === 'server' ? 'ExampleServer' : 'ExampleBrowser';
  return (
    <Panel
      title={formatMessage({ id: 'Examples' })}
      subtitle={formatMessage({ id: `${name}Hint` })}
      extra={
        <Segmented
          size="small"
          value={type}
          onChange={setType}
          options={[
            { value: 'server', label: formatMessage({ id: 'ExampleServer' }) },
            { value: 'browser', label: formatMessage({ id: 'ExampleBrowser' }) }
          ]}
        />
      }
    >
      <pre className={style.textBlock}>
        <CopyText value={code} wrap />
      </pre>
    </Panel>
  );
};

const Reporters = ({ list, onRefresh }) => {
  const { formatMessage } = useAudit();
  const label = id => formatMessage({ id });
  return (
    <Panel title={label('Reporters')} subtitle={label('ReportersHint')} extra={<RefreshButton onClick={onRefresh} />}>
      {list.length ? (
        list.map((reporter, index) => {
          const online = isReporterOnline(reporter);
          const health = reporter.health || {};
          return (
            <div key={`${reporter.instanceId}:${index}`} className={style.settingRow}>
              <div className={style.settingMain}>
                <div className={style.settingLabel}>
                  {toText(reporter.instanceId)}{' '}
                  <StatusTag type={online ? 'success' : 'default'} text={label(online ? 'ReporterOnline' : 'ReporterOffline')} />
                  {online && isBlocked(health) ? <StatusTag {...getEnum(formatMessage, 'healthStatus', health.status)} /> : null}
                </div>
                <div className={style.muted}>
                  {[reporter.release, formatMessage({ id: 'ReporterSeen' }, { time: formatTime(reporter.lastSeenAt) })].filter(Boolean).join(' · ')}
                </div>
                {health.error ? <div className={style.errorMessage}>{toText(health.error)}</div> : null}
              </div>
              <div className={style.settingValue}>
                <span className={style.muted}>
                  {label('HealthQueued')} {formatNumber(health.queued)} · {label('HealthDropped')} {formatNumber(sumDropped(health.dropped))} ·{' '}
                  {label('HealthFailed')} {formatNumber(health.failed)}
                </span>
              </div>
            </div>
          );
        })
      ) : (
        <EmptyHint text={label('NoReporters')} />
      )}
    </Panel>
  );
};

const Keys = ({ data, onChange }) => {
  const { apis, ajax, formatMessage, modal, confirmModal } = useAudit();
  const { message } = App.useApp();
  const [creating, setCreating] = useState(false);
  const t = id => formatMessage({ id });
  const keys = data.keys || [];

  const create = async () => {
    setCreating(true);
    const result = await requestApi(ajax, apis.app.key?.create, { data: { app: data.app } });
    setCreating(false);
    if (!result.ok) return;
    if (result.data?.secret) {
      modal({
        title: t('SecretTitle'),
        size: 'small',
        footer: null,
        children: <SecretResult secret={result.data.secret} formatMessage={formatMessage} />
      });
    }
    onChange();
  };

  const revoke = key =>
    confirmModal({
      danger: true,
      title: t('KeyRevoke'),
      message: formatMessage({ id: 'KeyRevokeConfirm' }, { hint: toText(key.hint) }),
      onConfirm: async () => {
        const result = await requestApi(ajax, apis.app.key?.remove, { data: { app: data.app, keyId: key.id } });
        if (!result.ok) return;
        message.success(t('KeyRevoked'));
        onChange();
      }
    });

  const columns = [
    ...getColumns(formatMessage, ['hint', 'createdAt', 'lastUsedAt'], {
      hint: { width: 200, getValueOf: item => toText(item.hint) },
      createdAt: { width: 180, getValueOf: item => formatTime(item.createdAt) },
      lastUsedAt: { width: 180, getValueOf: item => formatTime(item.lastUsedAt) }
    }),
    {
      name: 'options',
      title: t('Operations'),
      renderType: 'options',
      fixed: 'right',
      getValueOf: key => [{ children: t('KeyRevoke'), danger: true, onClick: () => revoke(key) }]
    }
  ];

  return (
    <Panel
      title={t('ServerKeys')}
      subtitle={formatMessage({ id: 'ServerKeysHint' }, { max: MAX_KEYS })}
      extra={
        <Button icon={<PlusOutlined />} loading={creating} disabled={keys.length >= MAX_KEYS} onClick={create}>
          {t('KeyCreate')}
        </Button>
      }
    >
      <RecordTable list={keys} columns={columns} />
    </Panel>
  );
};

/** 应用详情：接入状态、用量、密钥、采集端实例与接入示例 */
const Detail = () => {
  const { apis, ajax, center, setCenter, formatMessage, go } = useAudit();
  const [searchParams] = useSearchParams();
  const data = center?.apps.find(item => item.app === searchParams.get('app'));
  const t = id => formatMessage({ id });
  if (!center) return <EmptyHint text={t('CenterDisabled')} />;
  if (!data) return <EmptyHint text={t('AppMissing')} />;

  const refresh = async () => {
    const next = await loadCenter(ajax, apis.app.list, { silent: false });
    if (next) setCenter(next);
  };
  const used = Number(data.usedBytes) || 0;
  const quota = (Number(data.quotaMB) || 0) * MB;
  const reporters = data.reporters || [];
  const online = reporters.filter(item => isReporterOnline(item)).length;
  const lastSeenAt = Math.max(0, ...reporters.map(item => Number(item.lastSeenAt) || 0));
  const origins = data.allowedOrigins || [];

  return (
    <>
      <DetailHero
        icon={<AppstoreOutlined />}
        tone={data.enabled ? defaultColors.Blue : defaultColors.Orange}
        title={toText(data.title || data.app)}
        tags={<StatusTag {...getStatus(formatMessage, data)} />}
        meta={[
          { label: t('AppId'), value: data.app },
          { label: getLabel(formatMessage, 'env'), value: data.env },
          { label: getLabel(formatMessage, 'clientKey'), value: <CopyText value={data.clientKey} /> },
          { label: getLabel(formatMessage, 'createdAt'), value: formatTime(data.createdAt) }
        ]}
        actions={<Button onClick={() => go('/', { app: data.app })}>{t('ViewAppData')}</Button>}
      />
      <div className={webhookStyle['metric-strip']}>
        <Metric
          card
          label={t('ReportersOnline')}
          value={getOnline(data)}
          state={reporters.length && !online ? defaultColors.Red : undefined}
          hint={lastSeenAt ? formatMessage({ id: 'ReporterSeen' }, { time: formatTime(lastSeenAt) }) : t('NoReporters')}
        />
        <Metric
          card
          label={t('StorageUsage')}
          value={formatPercent(used, quota)}
          state={quota ? pickMetricState(used / quota, { warn: 0.8, danger: 0.95, higherIsWorse: true }) : undefined}
          hint={`${formatBytes(used)} / ${quota ? formatBytes(quota) : '-'}`}
        >
          <StackBar
            height={4}
            items={[
              { key: 'used', label: t('StorageUsed'), value: used, display: formatBytes(used), color: defaultColors.Blue },
              {
                key: 'free',
                label: t('StorageFree'),
                value: Math.max(quota - used, 0),
                display: formatBytes(Math.max(quota - used, 0)),
                color: CHART_NEUTRAL.line
              }
            ]}
          />
        </Metric>
        <Metric card label={getLabel(formatMessage, 'rateLimit')} value={formatNumber(data.rateLimit)} hint={t('RateLimitHint')} />
        <Metric
          card
          label={getLabel(formatMessage, 'allowedOrigins')}
          value={origins.length || t('Unlimited')}
          hint={origins.length ? origins.join(', ') : t('OriginsUnlimited')}
        />
      </div>
      <Reporters list={reporters} onRefresh={refresh} />
      <Keys data={data} onChange={refresh} />
      <Examples clientKey={data.clientKey} />
    </>
  );
};

export default Detail;
