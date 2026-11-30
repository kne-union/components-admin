import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Space, Tag } from 'antd';
import { ApiOutlined, KeyOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import withLocale from '../withLocale';
import Menu from '../Menu';
import CopyText from '../components/CopyText';
import TagList from '../components/TagList';
import StatusTag from '../components/StatusTag';
import AttemptTable from '../components/AttemptTable';
import DetailHero from '../components/DetailHero';
import FieldList from '../components/FieldList';
import WithApplications, { WithList } from '../components/WithApplications';
import { openOneTimeValue } from '../components/OneTimeValue';
import { summarizeAttempts, toSegments } from '../components/stats';
import TransformationEditor from './TransformationEditor';
import useEndpointActions from './useEndpointActions';
import { ATTEMPT_STATUS, ENDPOINT_KIND, ENDPOINT_STATUS, getStatus } from '../enums';
import { formatDuration, formatPercent, getApplicationName, requestApi, COLUMN_WIDTH } from '../utils';
import { Legend, Metric, Panel, StackBar } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const SUCCESS_DANGER = 0.95;

const DetailContent = createWithRemoteLoader({
  modules: [
    'components-core:Layout@Page',
    'components-core:Global@usePreset',
    'components-core:FormInfo@useFormModal',
    'components-core:Modal@useModal',
    'components-core:ConfirmButton',
    'components-core:LoadingButton'
  ]
})(({ remoteModules, baseUrl, pageProps = {}, data, reload, attempts, reloadAttempts, health, reloadHealth, applications, eventTypes }) => {
  const [Page, usePreset, useFormModal, useModal, ConfirmButton, LoadingButton] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const formModal = useFormModal();
  const modal = useModal();
  const navigate = useNavigate();
  const reloadAll = () => {
    reload();
    reloadAttempts();
    reloadHealth?.();
  };
  const { openForm, openTest, setStatus, remove } = useEndpointActions({ apis, ajax, formModal, applications, eventTypes, onSuccess: reloadAll });

  const rotateSecret = async () => {
    const { ok, data: result } = await requestApi(ajax, apis.webhookEndpoint.rotateSecret, { data: { id: data.id } });
    if (!ok) return;
    reload();
    openOneTimeValue({
      modal,
      title: formatMessage({ id: 'SecretRotated' }),
      warning: formatMessage({ id: 'SecretShownOnce' }),
      items: [{ label: formatMessage({ id: 'SigningSecret' }), value: result?.secret }]
    });
  };

  const isActive = data.status === 'active';
  const kindText = getStatus(ENDPOINT_KIND, data.kind || 'http', formatMessage).text;
  const applicationName = getApplicationName(applications, data.applicationId);
  const subscribedCount = data.eventTypes?.length || 0;
  const throttleText = data.throttleRate
    ? formatMessage({ id: 'RatePerSecond' }, { value: data.throttleRate })
    : formatMessage({ id: 'FollowApplication' });
  // 成功率/失败数用服务端聚合（全窗口）；时长仍用当前页 attempt 近似
  const pageSummary = summarizeAttempts(attempts);
  const byStatus = health?.attempts?.byStatus || {};
  const finished = health?.attempts?.finished ?? (byStatus.success || 0) + (byStatus.failed || 0);
  const successCount = health?.attempts?.successCount ?? byStatus.success ?? 0;
  const successRatio = health?.attempts?.successRatio != null ? health.attempts.successRatio : finished > 0 ? successCount / finished : null;
  const failedCount = byStatus.failed || 0;
  const inFlight = (byStatus.pending || 0) + (byStatus.retrying || 0) + (byStatus.sending || 0);
  const attemptTotal = health?.attempts?.total ?? pageSummary.total;
  const segments = toSegments(Object.keys(byStatus).length ? byStatus : pageSummary.counts, ATTEMPT_STATUS, formatMessage);

  return (
    <Page {...pageProps} title={formatMessage({ id: 'EndpointDetail' })} backUrl={`${baseUrl}/endpoints`} menu={<Menu baseUrl={baseUrl} />}>
      <div className={dashboardStyle.dashboardRoot}>
        <div className={dashboardStyle.section}>
          <DetailHero
            icon={<ApiOutlined />}
            tone={defaultColors.Blue}
            title={data.name || formatMessage({ id: 'UnnamedEndpoint' })}
            tags={
              <>
                <StatusTag {...getStatus(ENDPOINT_STATUS, data.status, formatMessage)} />
                <Tag bordered={false}>{kindText}</Tag>
              </>
            }
            description={<CopyText value={data.url} wrap />}
            meta={[
              { label: formatMessage({ id: 'EndpointId' }), value: <CopyText value={data.id} /> },
              { label: formatMessage({ id: 'Application' }), value: applicationName },
              { label: formatMessage({ id: 'ThrottleRate' }), value: throttleText },
              {
                label: formatMessage({ id: 'SubscribedEvents' }),
                value: subscribedCount ? formatMessage({ id: 'EventCount' }, { count: subscribedCount }) : formatMessage({ id: 'AllEvents' })
              }
            ]}
            actions={
              <Space wrap>
                <LoadingButton onClick={() => openTest(data)}>{formatMessage({ id: 'SendTest' })}</LoadingButton>
                {isActive ? (
                  <ConfirmButton
                    isDelete={false}
                    message={formatMessage({ id: 'DisableEndpointConfirm' })}
                    onClick={() => setStatus(data, 'disabled')}
                  >
                    {formatMessage({ id: 'Disable' })}
                  </ConfirmButton>
                ) : (
                  <LoadingButton onClick={() => setStatus(data, 'active')}>{formatMessage({ id: 'Enable' })}</LoadingButton>
                )}
                <ConfirmButton
                  danger
                  message={formatMessage({ id: 'DeleteEndpointConfirm' }, { name: data.name || data.url })}
                  onClick={async () => (await remove(data)) && navigate(`${baseUrl}/endpoints`)}
                >
                  {formatMessage({ id: 'Delete' })}
                </ConfirmButton>
                <LoadingButton type="primary" onClick={() => openForm(data)}>
                  {formatMessage({ id: 'Edit' })}
                </LoadingButton>
              </Space>
            }
          />

          <div className={style['metric-strip']}>
            <Metric
              card
              label={formatMessage({ id: 'DeliverySuccessRate' })}
              value={formatPercent(successCount, finished)}
              state={successRatio != null && successRatio < SUCCESS_DANGER ? defaultColors.Red : undefined}
              hint={formatMessage({ id: 'DeliverySuccessHint' }, { success: successCount, total: finished })}
            />
            <Metric
              card
              label={formatMessage({ id: 'FailedAttempts' })}
              value={failedCount.toLocaleString()}
              state={failedCount > 0 ? defaultColors.Red : undefined}
              hint={formatMessage({ id: 'RecentAttemptsHint' }, { total: attemptTotal })}
            />
            <Metric
              card
              label={formatMessage({ id: 'InFlightAttempts' })}
              value={inFlight.toLocaleString()}
              hint={formatMessage({ id: 'InFlightAttemptsHint' })}
            />
            <Metric
              card
              label={formatMessage({ id: 'AvgDuration' })}
              value={formatDuration(pageSummary.avgDuration)}
              hint={formatMessage({ id: 'AvgDurationHint' })}
            />
          </div>

          <div className={style['detail-grid']}>
            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'DeliveryConfig' })}>
                <FieldList
                  items={[
                    { label: formatMessage({ id: 'EndpointUrl' }), value: <CopyText value={data.url} wrap />, full: true },
                    { label: formatMessage({ id: 'Application' }), value: applicationName },
                    { label: formatMessage({ id: 'EndpointKind' }), value: kindText },
                    { label: formatMessage({ id: 'ThrottleRate' }), value: throttleText },
                    { label: formatMessage({ id: 'Channels' }), value: data.channels?.length ? <TagList list={data.channels} /> : null }
                  ]}
                />
              </Panel>
              <Panel
                title={formatMessage({ id: 'SubscribedEvents' })}
                subtitle={
                  subscribedCount
                    ? formatMessage({ id: 'SubscribedEventsCount' }, { count: subscribedCount })
                    : formatMessage({ id: 'SubscribeAllCaption' })
                }
              >
                <TagList list={data.eventTypes} empty={formatMessage({ id: 'AllEvents' })} />
              </Panel>
            </div>
            <div className={style['side-stack']}>
              <Panel
                title={formatMessage({ id: 'SigningSecret' })}
                extra={
                  <ConfirmButton
                    size="small"
                    isDelete={false}
                    icon={<KeyOutlined />}
                    message={formatMessage({ id: 'RotateSecretConfirm' })}
                    onClick={rotateSecret}
                  >
                    {formatMessage({ id: 'RotateSecret' })}
                  </ConfirmButton>
                }
              >
                <div className={style['secret-box']}>
                  <CopyText value={data.secret} wrap />
                </div>
                <div className={style['panel-note']}>{formatMessage({ id: 'SigningSecretCaption' })}</div>
              </Panel>
              <Panel title={formatMessage({ id: 'AttemptStatus' })} subtitle={formatMessage({ id: 'RecentAttemptsHint' }, { total: attemptTotal })}>
                {segments.length ? (
                  <>
                    <StackBar items={segments} />
                    <Legend items={segments} />
                  </>
                ) : (
                  <div className={style['empty-hint']}>{formatMessage({ id: 'NoAttempts' })}</div>
                )}
              </Panel>
            </div>
          </div>

          <Panel title={formatMessage({ id: 'Transformation' })} subtitle={formatMessage({ id: 'TransformationCaption' })}>
            <TransformationEditor endpoint={data} />
          </Panel>

          <Panel title={formatMessage({ id: 'DeliveryAttempts' })} subtitle={formatMessage({ id: 'EndpointAttemptsCaption' })}>
            <AttemptTable
              params={{ endpointId: data.id }}
              onResend={reloadAttempts}
              target={{
                name: 'messageId',
                width: COLUMN_WIDTH.id,
                title: formatMessage({ id: 'Message' }),
                renderType: 'main',
                getValueOf: item => item.webhookId || item.messageId,
                onClick: ({ colItem }) => navigate(`${baseUrl}/messages/detail?id=${encodeURIComponent(colItem.messageId)}`)
              }}
            />
          </Panel>
        </div>
      </div>
    </Page>
  );
});

const DetailFetch = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, id, ...props }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  const startTime = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  return (
    <Fetch
      {...Object.assign({}, apis.webhookEndpoint.detail, { params: { id } })}
      render={({ data, reload }) => (
        <Fetch
          {...Object.assign({}, apis.webhookStats.endpoint, { data: { endpointId: id, startTime } })}
          render={({ data: health, reload: reloadHealth }) => (
            <WithList api="webhookAttempt.list" params={{ endpointId: id }}>
              {({ list, reload: reloadAttempts }) => (
                <DetailContent
                  {...props}
                  data={data || {}}
                  reload={reload}
                  health={health || {}}
                  reloadHealth={reloadHealth}
                  attempts={list}
                  reloadAttempts={reloadAttempts}
                />
              )}
            </WithList>
          )}
        />
      )}
    />
  );
});

const EndpointDetail = withLocale(props => {
  const [searchParams] = useSearchParams();
  return (
    <WithApplications>
      {({ applications }) => (
        <WithList api="webhookEventType.list">
          {({ list }) => <DetailFetch {...props} id={searchParams.get('id')} applications={applications} eventTypes={list} />}
        </WithList>
      )}
    </WithApplications>
  );
});

export default EndpointDetail;
