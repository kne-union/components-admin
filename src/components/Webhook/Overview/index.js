import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import { Button, Tooltip } from 'antd';
import { CheckCircleFilled, ReloadOutlined, SafetyCertificateFilled, WarningOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import Fetch from '@kne/react-fetch';
import withLocale from '../withLocale';
import Menu from '../Menu';
import StatusTag from '../components/StatusTag';
import WithApplications from '../components/WithApplications';
import { toSegments } from '../components/stats';
import { ENDPOINT_STATUS, MESSAGE_STATUS, getStatus } from '../enums';
import { formatDateTime, formatPercent, getApplicationName } from '../utils';
import { Legend, Metric, Panel, RankList, SectionIcon, StackBar } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const SUCCESS_WARN = 0.99;
const SUCCESS_DANGER = 0.95;

const RANK_COLORS = [defaultColors.Blue, defaultColors.Purple, defaultColors.Green, defaultColors.Orange, defaultColors.Pink, defaultColors.Yellow];

const OverviewContent = createWithRemoteLoader({
  modules: ['components-core:Layout@Page']
})(({ remoteModules, baseUrl, pageProps = {}, data, reload, applications = [] }) => {
  const [Page] = remoteModules;
  const { formatMessage } = useIntl();
  const navigate = useNavigate();

  const messagesByStatus = data?.messages?.byStatus || {};
  const attemptsByStatus = data?.attempts?.byStatus || {};
  const endpointsByStatus = data?.endpoints?.byStatus || {};
  const eventRank = (data?.events?.top || []).map((item, index) => ({
    key: item.key,
    label: item.label || item.key,
    value: item.value,
    color: RANK_COLORS[index % RANK_COLORS.length]
  }));

  // 与后端一致：retrying 还在队列里，不算已结束
  const finished = data?.attempts?.finished ?? (attemptsByStatus.success || 0) + (attemptsByStatus.failed || 0);
  const successCount = data?.attempts?.successCount ?? attemptsByStatus.success ?? 0;
  const successRatio = data?.attempts?.successRatio != null ? data.attempts.successRatio : finished > 0 ? successCount / finished : null;
  const successState =
    successRatio == null
      ? undefined
      : successRatio < SUCCESS_DANGER
        ? defaultColors.Red
        : successRatio < SUCCESS_WARN
          ? defaultColors.Yellow
          : undefined;

  const failedMessages = data?.attention?.failedMessages || [];
  const unhealthyEndpoints = data?.attention?.unhealthyEndpoints || [];

  const messageSegments = toSegments(messagesByStatus, MESSAGE_STATUS, formatMessage);
  const messageTotal = data?.messages?.total ?? Object.values(messagesByStatus).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const endpointTotal = data?.endpoints?.total ?? Object.values(endpointsByStatus).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const applicationTotal = data?.applications?.total ?? 0;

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
              <span className={dashboardStyle.sectionCaption}>{formatMessage({ id: 'OverviewCaption' }, { count: messageTotal })}</span>
            </div>
            <Tooltip title={formatMessage({ id: 'Refresh' })}>
              <Button type="text" size="small" icon={<ReloadOutlined />} onClick={reload} aria-label={formatMessage({ id: 'Refresh' })} />
            </Tooltip>
          </div>

          <div className={style['metric-strip']}>
            <Metric
              card
              label={formatMessage({ id: 'DeliverySuccessRate' })}
              value={successRatio == null ? '-' : formatPercent(successCount, finished)}
              state={successState}
              hint={formatMessage({ id: 'DeliverySuccessHint' }, { success: successCount, total: finished })}
            />
            <Metric
              card
              label={formatMessage({ id: 'FailedMessages' })}
              value={(messagesByStatus.failed || failedMessages.length || 0).toLocaleString()}
              state={(messagesByStatus.failed || failedMessages.length) > 0 ? defaultColors.Red : undefined}
              hint={formatMessage({ id: 'FailedMessagesHint' }, { total: messageTotal })}
            />
            <Metric
              card
              label={formatMessage({ id: 'Endpoints' })}
              value={endpointTotal.toLocaleString()}
              segments={toSegments(endpointsByStatus, ENDPOINT_STATUS, formatMessage)}
            />
            <Metric
              card
              label={formatMessage({ id: 'Applications' })}
              value={applicationTotal.toLocaleString()}
              hint={formatMessage({ id: 'ApplicationsHint' }, { count: endpointTotal })}
            />
          </div>

          <div className={style['overview-grid']}>
            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'MessageStatus' })} subtitle={formatMessage({ id: 'MessageCount' }, { count: messageTotal })}>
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

const Overview = withLocale(
  createWithRemoteLoader({
    modules: ['components-core:Global@usePreset']
  })(({ remoteModules, ...props }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const startTime = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    return (
      <WithApplications>
        {({ applications }) => (
          <Fetch
            {...Object.assign({}, apis.webhookStats.overview, {
              data: { startTime }
            })}
            render={({ data, reload }) => <OverviewContent {...props} applications={applications} data={data || {}} reload={reload} />}
          />
        )}
      </WithApplications>
    );
  })
);

export default Overview;
