import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { App, Space } from 'antd';
import { ClearOutlined, MailOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import withLocale from '../withLocale';
import Menu from '../Menu';
import CopyText from '../components/CopyText';
import TagList from '../components/TagList';
import StatusTag from '../components/StatusTag';
import AttemptTable from '../components/AttemptTable';
import DetailHero from '../components/DetailHero';
import FieldList from '../components/FieldList';
import WithApplications, { WithList } from '../components/WithApplications';
import { summarizeAttempts, toSegments } from '../components/stats';
import { ATTEMPT_STATUS, MESSAGE_STATUS, getStatus } from '../enums';
import { formatDateTime, formatDuration, getApplicationName, requestApi, COLUMN_WIDTH } from '../utils';
import { Legend, Metric, Panel, StackBar } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const DetailContent = createWithRemoteLoader({
  modules: ['components-core:Layout@Page', 'components-core:Global@usePreset', 'components-core:ConfirmButton']
})(({ remoteModules, baseUrl, pageProps = {}, data, reload, attempts, reloadAttempts, applications, endpoints }) => {
  const [Page, usePreset, ConfirmButton] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const applicationName = getApplicationName(applications, data.applicationId);
  const endpointName = id => {
    const target = endpoints.find(item => String(item.id) === String(id));
    return target ? target.name || target.url : String(id ?? '-');
  };
  const summary = summarizeAttempts(attempts);
  const segments = toSegments(summary.counts, ATTEMPT_STATUS, formatMessage);
  const targetCount = new Set(attempts.map(item => item.endpointId)).size;
  const hasPayload = data.payload != null;

  const expunge = async () => {
    const { ok } = await requestApi(ajax, apis.webhookMessage.expunge, { data: { id: data.id } });
    if (!ok) return;
    message.success(formatMessage({ id: 'ExpungeSuccess' }));
    reload();
  };

  return (
    <Page {...pageProps} title={formatMessage({ id: 'MessageDetail' })} backUrl={`${baseUrl}/messages`} menu={<Menu baseUrl={baseUrl} />}>
      <div className={dashboardStyle.dashboardRoot}>
        <div className={dashboardStyle.section}>
          <DetailHero
            icon={<MailOutlined />}
            tone={defaultColors.Purple}
            title={data.type || formatMessage({ id: 'MessageDetail' })}
            tags={<StatusTag {...getStatus(MESSAGE_STATUS, data.status, formatMessage)} />}
            meta={[
              { label: formatMessage({ id: 'MessageId' }), value: <CopyText value={data.id} /> },
              { label: formatMessage({ id: 'EventId' }), value: data.eventId ? <CopyText value={data.eventId} /> : null },
              { label: formatMessage({ id: 'Application' }), value: applicationName },
              { label: formatMessage({ id: 'CreatedAt' }), value: formatDateTime(data.createdAt) }
            ]}
            actions={
              hasPayload ? (
                <Space wrap>
                  <ConfirmButton danger icon={<ClearOutlined />} message={formatMessage({ id: 'ExpungeConfirm' })} onClick={expunge}>
                    {formatMessage({ id: 'ExpungePayload' })}
                  </ConfirmButton>
                </Space>
              ) : null
            }
          />
          <div className={style['metric-strip']}>
            <Metric
              card
              label={formatMessage({ id: 'TargetEndpoints' })}
              value={targetCount.toLocaleString()}
              hint={formatMessage({ id: 'TargetEndpointsHint' })}
            />
            <Metric
              card
              label={formatMessage({ id: 'SucceededAttempts' })}
              value={summary.success.toLocaleString()}
              hint={formatMessage({ id: 'RecentAttemptsHint' }, { total: summary.total })}
            />
            <Metric
              card
              label={formatMessage({ id: 'FailedAttempts' })}
              value={summary.failed.toLocaleString()}
              state={summary.failed > 0 ? defaultColors.Red : undefined}
              hint={formatMessage({ id: summary.failed > 0 ? 'FailedAttemptsResendHint' : 'NoFailedAttempts' })}
            />
            <Metric
              card
              label={formatMessage({ id: 'AvgDuration' })}
              value={formatDuration(summary.avgDuration)}
              hint={formatMessage({ id: 'AvgDurationHint' })}
            />
          </div>

          <div className={style['detail-grid']}>
            <Panel
              className={style['fill-panel']}
              title={formatMessage({ id: 'Payload' })}
              subtitle={hasPayload ? formatMessage({ id: 'PayloadCaption' }) : formatMessage({ id: 'PayloadExpunged' })}
            >
              <div className={style['payload-fill']}>
                {hasPayload ? (
                  <JsonView data={data.payload || {}} collapsedFrom={3} />
                ) : (
                  <div className={style['empty-hint']}>{formatMessage({ id: 'PayloadExpunged' })}</div>
                )}
              </div>
            </Panel>
            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'BasicInfo' })}>
                <FieldList
                  items={[
                    { label: formatMessage({ id: 'EventType' }), value: data.type, full: true },
                    { label: formatMessage({ id: 'MessageId' }), value: <CopyText value={data.id} wrap /> },
                    { label: formatMessage({ id: 'CreatedAt' }), value: formatDateTime(data.createdAt) },
                    { label: formatMessage({ id: 'EventId' }), value: data.eventId ? <CopyText value={data.eventId} wrap /> : null, full: true },
                    { label: formatMessage({ id: 'Application' }), value: applicationName },
                    {
                      label: formatMessage({ id: 'Channels' }),
                      value: <TagList list={data.channels} empty={formatMessage({ id: 'NoChannelLimit' })} />
                    }
                  ]}
                />
              </Panel>
              <Panel title={formatMessage({ id: 'AttemptStatus' })}>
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

          <Panel title={formatMessage({ id: 'DeliveryAttempts' })} subtitle={formatMessage({ id: 'DeliveryAttemptsCaption' })}>
            <AttemptTable
              params={{ messageId: data.id }}
              onResend={() => {
                reload();
                reloadAttempts();
              }}
              target={{
                name: 'endpointId',
                width: COLUMN_WIDTH.name,
                title: formatMessage({ id: 'Endpoint' }),
                renderType: 'main',
                getValueOf: item => endpointName(item.endpointId),
                onClick: ({ colItem }) => navigate(`${baseUrl}/endpoints/detail?id=${encodeURIComponent(colItem.endpointId)}`)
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
  return (
    <Fetch
      {...Object.assign({}, apis.webhookMessage.detail, { params: { id } })}
      render={({ data, reload }) => (
        <WithList api="webhookEndpoint.list" params={{ applicationId: data?.applicationId }}>
          {({ list: endpoints }) => (
            <WithList api="webhookAttempt.list" params={{ messageId: id }}>
              {({ list: attempts, reload: reloadAttempts }) => (
                <DetailContent
                  {...props}
                  data={data || {}}
                  reload={reload}
                  endpoints={endpoints}
                  attempts={attempts}
                  reloadAttempts={reloadAttempts}
                />
              )}
            </WithList>
          )}
        </WithList>
      )}
    />
  );
});

const MessageDetail = withLocale(props => {
  const [searchParams] = useSearchParams();
  return (
    <WithApplications>{({ applications }) => <DetailFetch {...props} id={searchParams.get('id')} applications={applications} />}</WithApplications>
  );
});

export default MessageDetail;
