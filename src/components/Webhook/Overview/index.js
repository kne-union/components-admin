import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import { Button, Tooltip } from 'antd';
import { CheckCircleFilled, ReloadOutlined, SafetyCertificateFilled, WarningOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import withLocale from '../withLocale';
import Menu from '../Menu';
import StatusTag from '../components/StatusTag';
import WithApplications, { WithList } from '../components/WithApplications';
import { countBy, toSegments } from '../components/stats';
import { ENDPOINT_STATUS, MESSAGE_STATUS, getStatus } from '../enums';
import { formatDateTime, formatPercent, getApplicationName } from '../utils';
import { Legend, Metric, Panel, RankList, SectionIcon, StackBar } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const SAMPLE_SIZE = 100;
const SUCCESS_WARN = 0.99;
const SUCCESS_DANGER = 0.95;

const RANK_COLORS = [defaultColors.Blue, defaultColors.Purple, defaultColors.Green, defaultColors.Orange, defaultColors.Pink, defaultColors.Yellow];

const OverviewContent = createWithRemoteLoader({
  modules: ['components-core:Layout@Page']
})(({ remoteModules, baseUrl, pageProps = {}, applications, endpoints, messages, attempts, reload }) => {
  const [Page] = remoteModules;
  const { formatMessage } = useIntl();
  const navigate = useNavigate();

  const endpointCounts = countBy(endpoints, item => item.status || 'active');
  const messageCounts = countBy(messages, item => item.status || 'pending');
  const attemptCounts = countBy(attempts, item => item.status || 'pending');

  const finishedAttempts = (attemptCounts.success || 0) + (attemptCounts.failed || 0) + (attemptCounts.retrying || 0);
  const successRatio = finishedAttempts > 0 ? (attemptCounts.success || 0) / finishedAttempts : null;
  const successState =
    successRatio == null
      ? undefined
      : successRatio < SUCCESS_DANGER
        ? defaultColors.Red
        : successRatio < SUCCESS_WARN
          ? defaultColors.Yellow
          : undefined;
  const failedMessages = messages.filter(item => item.status === 'failed');
  const unhealthyEndpoints = endpoints.filter(item => item.status && item.status !== 'active');

  const eventRank = Object.entries(countBy(messages, item => item.type || '-'))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key, value], index) => ({ key, label: key, value, color: RANK_COLORS[index % RANK_COLORS.length] }));

  const messageSegments = toSegments(messageCounts, MESSAGE_STATUS, formatMessage);

  const attentionItems = [
    ...unhealthyEndpoints.map(item => ({
      key: `endpoint-${item.id}`,
      title: item.name || item.url,
      meta: `${formatMessage({ id: 'Endpoint' })} · ${getApplicationName(applications, item.applicationId)}`,
      status: getStatus(ENDPOINT_STATUS, item.status, formatMessage),
      onClick: () => navigate(`${baseUrl}/endpoints/detail?id=${encodeURIComponent(item.id)}`)
    })),
    ...failedMessages.slice(0, 8).map(item => ({
      key: `message-${item.id}`,
      title: item.type,
      meta: `${formatMessage({ id: 'Message' })} · ${item.eventId || item.id} · ${formatDateTime(item.createdAt)}`,
      status: getStatus(MESSAGE_STATUS, item.status, formatMessage),
      onClick: () => navigate(`${baseUrl}/messages/detail?id=${encodeURIComponent(item.id)}`)
    }))
  ];

  return (
    <Page {...pageProps} title={formatMessage({ id: 'Overview' })} menu={<Menu baseUrl={baseUrl} />}>
      <div className={dashboardStyle.dashboardRoot}>
        <div className={dashboardStyle.section}>
          <div className={dashboardStyle.sectionHead}>
            <div className={dashboardStyle.sectionHeadMain}>
              <h3 className={dashboardStyle.sectionTitle}>
                <SectionIcon icon={<SafetyCertificateFilled />} tone={defaultColors.Blue} />
                {formatMessage({ id: 'DeliveryHealth' })}
              </h3>
              <span className={dashboardStyle.sectionCaption}>{formatMessage({ id: 'OverviewCaption' }, { count: messages.length })}</span>
            </div>
            <Tooltip title={formatMessage({ id: 'Refresh' })}>
              <Button type="text" size="small" icon={<ReloadOutlined />} onClick={reload} aria-label={formatMessage({ id: 'Refresh' })} />
            </Tooltip>
          </div>

          <div className={style['metric-strip']}>
            <Metric
              card
              label={formatMessage({ id: 'DeliverySuccessRate' })}
              value={successRatio == null ? '-' : formatPercent(attemptCounts.success || 0, finishedAttempts)}
              state={successState}
              hint={formatMessage({ id: 'DeliverySuccessHint' }, { success: attemptCounts.success || 0, total: finishedAttempts })}
            />
            <Metric
              card
              label={formatMessage({ id: 'FailedMessages' })}
              value={failedMessages.length.toLocaleString()}
              state={failedMessages.length > 0 ? defaultColors.Red : undefined}
              hint={formatMessage({ id: 'FailedMessagesHint' }, { total: messages.length })}
            />
            <Metric
              card
              label={formatMessage({ id: 'Endpoints' })}
              value={endpoints.length.toLocaleString()}
              segments={toSegments(endpointCounts, ENDPOINT_STATUS, formatMessage)}
            />
            <Metric
              card
              label={formatMessage({ id: 'Applications' })}
              value={applications.length.toLocaleString()}
              hint={formatMessage({ id: 'ApplicationsHint' }, { count: endpoints.length })}
            />
          </div>

          <div className={style['overview-grid']}>
            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'MessageStatus' })} subtitle={formatMessage({ id: 'MessageCount' }, { count: messages.length })}>
                {messageSegments.length > 0 ? (
                  <>
                    <StackBar items={messageSegments} />
                    <Legend items={messageSegments} inline />
                  </>
                ) : (
                  <div className={style['empty-hint']}>{formatMessage({ id: 'NoMessagesYet' })}</div>
                )}
              </Panel>
              <Panel title={formatMessage({ id: 'TopEventTypes' })}>
                <RankList items={eventRank} emptyText={formatMessage({ id: 'NoMessagesYet' })} />
              </Panel>
            </div>
            <Panel
              title={
                <span>
                  <WarningOutlined style={{ color: attentionItems.length ? defaultColors.Orange : defaultColors.Gray, marginRight: 8 }} />
                  {formatMessage({ id: 'NeedsAttention' })}
                </span>
              }
              subtitle={attentionItems.length ? formatMessage({ id: 'NeedsAttentionCount' }, { count: attentionItems.length }) : null}
            >
              {attentionItems.length === 0 ? (
                <div className={style['empty-hint']}>
                  <CheckCircleFilled style={{ fontSize: 20, color: defaultColors.Green, display: 'block', marginBottom: 8 }} />
                  {formatMessage({ id: 'AllHealthy' })}
                </div>
              ) : (
                <ul className={style['attention-list']}>
                  {attentionItems.map(item => (
                    <li key={item.key} className={style['attention-item']}>
                      <div className={style['attention-main']}>
                        <div className={style['attention-title']}>{item.title}</div>
                        <div className={style['attention-meta']}>{item.meta}</div>
                      </div>
                      <StatusTag {...item.status} />
                      <Button type="link" size="small" onClick={item.onClick}>
                        {formatMessage({ id: 'Handle' })}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </Page>
  );
});

const Overview = withLocale(props => (
  <WithApplications>
    {({ applications, reload: reloadApplications }) => (
      <WithList api="webhookEndpoint.list" params={{ perPage: SAMPLE_SIZE }}>
        {({ list: endpoints, reload: reloadEndpoints }) => (
          <WithList api="webhookMessage.list" params={{ perPage: SAMPLE_SIZE }}>
            {({ list: messages, reload: reloadMessages }) => (
              <WithList api="webhookAttempt.list" params={{ perPage: SAMPLE_SIZE }}>
                {({ list: attempts, reload: reloadAttempts }) => (
                  <OverviewContent
                    {...props}
                    applications={applications}
                    endpoints={endpoints}
                    messages={messages}
                    attempts={attempts}
                    reload={() => {
                      reloadApplications();
                      reloadEndpoints();
                      reloadMessages();
                      reloadAttempts();
                    }}
                  />
                )}
              </WithList>
            )}
          </WithList>
        )}
      </WithList>
    )}
  </WithApplications>
));

export default Overview;
