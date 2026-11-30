import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useState } from 'react';
import { useIsMobile } from '@kne/responsive-utils';
import { App, Button, Flex, Tooltip } from 'antd';
import {
  ClearOutlined,
  DeleteOutlined,
  DownOutlined,
  ExperimentOutlined,
  ReloadOutlined,
  RightOutlined,
  ScheduleOutlined,
  ToolOutlined
} from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import StatusTag from '../components/StatusTag';
import LinkField from '../components/LinkField';
import { formatDateTime, requestApi } from '../utils';
import { Metric, Panel, SectionIcon } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const PlayHistory = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, token }) => {
  const [usePreset] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const [expanded, setExpanded] = useState(null);
  return (
    <Fetch
      {...Object.assign({}, apis.webhookPlay.history, { urlParams: { token } })}
      render={({ data, reload }) => {
        const list = data?.pageData || [];
        return (
          <Panel
            className={style['fill-panel']}
            title={formatMessage({ id: 'IncomingRequests' })}
            subtitle={formatMessage({ id: 'ReceivedRequests' }, { count: list.length })}
            extra={
              <Flex gap={4}>
                <Tooltip title={formatMessage({ id: 'Refresh' })}>
                  <Button type="text" size="small" icon={<ReloadOutlined />} onClick={reload} aria-label={formatMessage({ id: 'Refresh' })} />
                </Tooltip>
                <Tooltip title={formatMessage({ id: 'ClearHistory' })}>
                  <Button
                    type="text"
                    size="small"
                    icon={<DeleteOutlined />}
                    aria-label={formatMessage({ id: 'ClearHistory' })}
                    onClick={async () => {
                      const { ok } = await requestApi(ajax, apis.webhookPlay.clear, { urlParams: { token } });
                      if (ok) reload();
                    }}
                  />
                </Tooltip>
              </Flex>
            }
          >
            {list.length === 0 ? (
              <div className={style['empty-hint']}>{formatMessage({ id: 'NoRequestsYet' })}</div>
            ) : (
              <ul className={style['request-list']}>
                {list.map((item, index) => {
                  const key = item.id || index;
                  const open = expanded === key;
                  return (
                    <li key={key} className={style['request-item']}>
                      <button type="button" className={style['request-head']} onClick={() => setExpanded(open ? null : key)}>
                        {open ? <DownOutlined /> : <RightOutlined />}
                        <span className={style['request-method']}>POST</span>
                        <span className={style['request-main']}>
                          <span className={style['request-title']}>{item.headers?.['webhook-id'] || item.id}</span>
                          <span className={style['request-meta']}>
                            {item.body?.type ? `${item.body.type} · ` : ''}
                            {formatDateTime(item.receivedAt || item.createdAt)}
                          </span>
                        </span>
                        <StatusTag type={item.statusCode >= 400 ? 'error' : 'success'} text={String(item.statusCode ?? 200)} />
                      </button>
                      {open ? (
                        <div className={style['request-body']}>
                          <div className={style['request-label']}>{formatMessage({ id: 'RequestHeaders' })}</div>
                          <dl className={style['request-headers']}>
                            {Object.entries(item.headers || {}).map(([name, value]) => (
                              <div key={name}>
                                <dt>{name}:</dt>
                                <dd>{String(value)}</dd>
                              </div>
                            ))}
                          </dl>
                          <div className={style['request-label']}>{formatMessage({ id: 'RequestBody' })}</div>
                          <JsonView data={item.body || {}} collapsedFrom={3} />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        );
      }}
    />
  );
});

const ToolsContent = createWithRemoteLoader({
  modules: [
    'components-core:Global@usePreset',
    'components-core:Layout@Page',
    'components-core:FormInfo@Form',
    'components-core:FormInfo@SubmitButton',
    'components-core:LoadingButton',
    'components-core:ConfirmButton'
  ]
})(({ remoteModules, baseUrl, pageProps = {} }) => {
  const [usePreset, Page, Form, SubmitButton, LoadingButton, ConfirmButton] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [play, setPlay] = useState(null);
  const [cleanupResult, setCleanupResult] = useState(null);
  const [tickResult, setTickResult] = useState(null);

  const generate = async () => {
    const { ok, data } = await requestApi(ajax, apis.webhookPlay.generate, { data: {} });
    if (!ok) return;
    setPlay(data);
  };

  const configure = async formData => {
    const { ok } = await requestApi(ajax, apis.webhookPlay.configure, {
      data: {
        token: play.token,
        forceStatusCode: formData.forceStatusCode || null,
        randomFailureRate: formData.randomFailureRate || 0,
        echoBody: !!formData.echoBody
      }
    });
    if (!ok) return false;
    message.success(formatMessage({ id: 'PlayConfigSaved' }));
  };

  const cleanup = async () => {
    const { ok, data } = await requestApi(ajax, apis.webhookRetention.cleanup, { data: {} });
    if (!ok) return;
    setCleanupResult({ count: data?.deleted ?? 0, at: new Date().toISOString() });
    message.success(formatMessage({ id: 'CleanupDone' }));
  };

  const tick = async () => {
    const { ok, data } = await requestApi(ajax, apis.webhookScheduler.tick, { data: {} });
    if (!ok) return;
    setTickResult({ count: data?.processed ?? 0, at: new Date().toISOString() });
  };

  const generateButton = (
    <LoadingButton type={play ? 'default' : 'primary'} icon={<ExperimentOutlined />} onClick={generate}>
      {formatMessage({ id: play ? 'RegenerateUrl' : 'GenerateUrl' })}
    </LoadingButton>
  );

  return (
    <Page {...pageProps} title={formatMessage({ id: 'Tools' })} menu={<Menu baseUrl={baseUrl} />}>
      <div className={dashboardStyle.dashboardRoot}>
        <div className={dashboardStyle.section}>
          <div className={dashboardStyle.sectionHead}>
            <div className={dashboardStyle.sectionHeadMain}>
              <h3 className={dashboardStyle.sectionTitle}>
                <SectionIcon icon={<ExperimentOutlined />} tone={defaultColors.Purple} />
                {formatMessage({ id: 'Playground' })}
              </h3>
              <span className={dashboardStyle.sectionCaption}>{formatMessage({ id: 'PlaygroundCaption' })}</span>
            </div>
            {play ? generateButton : null}
          </div>

          {play ? (
            <>
              <Panel title={formatMessage({ id: 'ReceiveUrl' })} subtitle={formatMessage({ id: 'ReceiveUrlCaption' })}>
                <LinkField value={play.url} />
              </Panel>
              <div className={style['play-grid']}>
                <Panel
                  className={style['fill-panel']}
                  title={formatMessage({ id: 'ResponseBehavior' })}
                  subtitle={formatMessage({ id: 'ResponseBehaviorCaption' })}
                >
                  <Form key={play.token} data={{ randomFailureRate: 0, echoBody: false }} onSubmit={configure}>
                    <FormFields
                      column={isMobile ? 1 : 2}
                      fields={[
                        {
                          name: 'forceStatusCode',
                          label: formatMessage({ id: 'ForceStatusCode' }),
                          renderType: 'number',
                          min: 100,
                          max: 599,
                          placeholder: formatMessage({ id: 'NotForced' })
                        },
                        {
                          name: 'randomFailureRate',
                          label: formatMessage({ id: 'RandomFailureRate' }),
                          renderType: 'number',
                          min: 0,
                          max: 1,
                          step: 0.1
                        },
                        { name: 'echoBody', label: formatMessage({ id: 'EchoBody' }), renderType: 'switch' }
                      ]}
                    />
                    <div className={style['panel-footer']}>
                      <span className={style['panel-note']}>{formatMessage({ id: 'RandomFailureRateTips' })}</span>
                      <SubmitButton type="primary">{formatMessage({ id: 'SaveBehavior' })}</SubmitButton>
                    </div>
                  </Form>
                </Panel>
                <PlayHistory token={play.token} />
              </div>
            </>
          ) : (
            <Panel>
              <div className={style['empty-state']}>
                <span className={style['empty-state-icon']}>
                  <ExperimentOutlined />
                </span>
                <div className={style['empty-state-title']}>{formatMessage({ id: 'PlaygroundEmptyTitle' })}</div>
                <div className={style['empty-state-desc']}>{formatMessage({ id: 'PlaygroundEmpty' })}</div>
                {generateButton}
              </div>
            </Panel>
          )}
        </div>

        <div className={dashboardStyle.section}>
          <div className={dashboardStyle.sectionHead}>
            <div className={dashboardStyle.sectionHeadMain}>
              <h3 className={dashboardStyle.sectionTitle}>
                <SectionIcon icon={<ToolOutlined />} tone={defaultColors.Orange} />
                {formatMessage({ id: 'Operations' })}
              </h3>
              <span className={dashboardStyle.sectionCaption}>{formatMessage({ id: 'OperationsCaption' })}</span>
            </div>
          </div>
          <div className={style['ops-grid']}>
            <Panel title={formatMessage({ id: 'Retention' })}>
              <div className={style['ops-desc']}>{formatMessage({ id: 'RetentionCaption' })}</div>
              <div className={style['ops-footer']}>
                <Metric
                  label={formatMessage({ id: 'CleanupResult' })}
                  value={cleanupResult ? cleanupResult.count.toLocaleString() : '-'}
                  hint={cleanupResult ? formatDateTime(cleanupResult.at) : formatMessage({ id: 'NotRunYet' })}
                />
                <ConfirmButton danger icon={<ClearOutlined />} message={formatMessage({ id: 'CleanupConfirm' })} onClick={cleanup}>
                  {formatMessage({ id: 'CleanupNow' })}
                </ConfirmButton>
              </div>
            </Panel>
            <Panel title={formatMessage({ id: 'Scheduler' })}>
              <div className={style['ops-desc']}>{formatMessage({ id: 'SchedulerCaption' })}</div>
              <div className={style['ops-footer']}>
                <Metric
                  label={formatMessage({ id: 'SchedulerResult' })}
                  value={tickResult ? tickResult.count.toLocaleString() : '-'}
                  hint={tickResult ? formatDateTime(tickResult.at) : formatMessage({ id: 'NotRunYet' })}
                />
                <LoadingButton icon={<ScheduleOutlined />} onClick={tick}>
                  {formatMessage({ id: 'RunSchedulerNow' })}
                </LoadingButton>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </Page>
  );
});

const Tools = withLocale(ToolsContent);

export default Tools;
