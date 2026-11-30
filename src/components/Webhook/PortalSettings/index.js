import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useSearchParams } from 'react-router-dom';
import { useIsMobile } from '@kne/responsive-utils';
import { useState } from 'react';
import { Alert, App, Button, Flex } from 'antd';
import {
  ApiOutlined,
  FileSearchOutlined,
  GlobalOutlined,
  LinkOutlined,
  LockOutlined,
  LogoutOutlined,
  RedoOutlined,
  SendOutlined
} from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import FieldList from '../components/FieldList';
import LinkField from '../components/LinkField';
import TagList from '../components/TagList';
import WithApplications, { WithList } from '../components/WithApplications';
import { formatDateTime, getApplicationName, requestApi, toApplicationOptions } from '../utils';
import { Panel, SectionIcon, toRgba } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import style from '../style.module.scss';

const FEATURES = [
  { key: 'endpoints', icon: <ApiOutlined />, tone: defaultColors.Blue },
  { key: 'logs', icon: <FileSearchOutlined />, tone: defaultColors.Purple },
  { key: 'replay', icon: <RedoOutlined />, tone: defaultColors.Orange },
  { key: 'test', icon: <SendOutlined />, tone: defaultColors.Green }
];

const FEATURE_TEXT = {
  endpoints: ['PortalFeatureEndpoints', 'PortalFeatureEndpointsDesc'],
  logs: ['PortalFeatureLogs', 'PortalFeatureLogsDesc'],
  replay: ['PortalFeatureReplay', 'PortalFeatureReplayDesc'],
  test: ['PortalFeatureTest', 'PortalFeatureTestDesc']
};

/** 客户 Portal：为客户生成免账号的 magic link，客户可自助管理端点、查看日志、重放与发送测试事件 */
const PortalContent = createWithRemoteLoader({
  modules: [
    'components-core:Global@usePreset',
    'components-core:Layout@Page',
    'components-core:FormInfo@Form',
    'components-core:FormInfo@SubmitButton',
    'components-core:FormInfo@useFormModal'
  ]
})(({ remoteModules, baseUrl, pageProps = {}, applications, eventTypes }) => {
  const [usePreset, Page, Form, SubmitButton, useFormModal] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const formModal = useFormModal();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();
  const [result, setResult] = useState(null);

  const applicationOptions = toApplicationOptions(applications);
  const defaultApplication = applications.find(item => String(item.id) === searchParams.get('applicationId')) || applications[0];
  const flagOptions = Array.from(new Set(eventTypes.flatMap(item => item.featureFlags || []))).map(value => ({ value, label: value }));

  const generate = async formData => {
    const request = Object.assign({ featureFlags: [] }, formData);
    const { ok, data } = await requestApi(ajax, apis.webhookPortal.access, { data: request });
    if (!ok) return false;
    setResult({ request, link: data });
    message.success(formatMessage({ id: 'PortalLinkGenerated' }));
  };

  const openExpire = () =>
    formModal({
      title: formatMessage({ id: 'ExpireSessions' }),
      size: 'small',
      children: (
        <Flex vertical gap={16}>
          <Alert type="warning" showIcon message={formatMessage({ id: 'ExpireSessionsConfirm' })} />
          <FormFields
            fields={[
              {
                name: 'applicationId',
                label: formatMessage({ id: 'Application' }),
                renderType: 'select',
                options: applicationOptions,
                allowClear: true
              },
              { name: 'sessionId', label: formatMessage({ id: 'SessionId' }), tips: formatMessage({ id: 'ExpireSessionsTips' }) }
            ]}
          />
        </Flex>
      ),
      formProps: {
        onSubmit: async formData => {
          const { ok, data } = await requestApi(ajax, apis.webhookPortal.expireAll, { data: formData });
          if (!ok) return false;
          message.success(formatMessage({ id: 'SessionsExpired' }, { count: data?.expired ?? 0 }));
        }
      }
    });

  return (
    <Page {...pageProps} title={formatMessage({ id: 'Portal' })} menu={<Menu baseUrl={baseUrl} />}>
      <div className={dashboardStyle.dashboardRoot}>
        <div className={dashboardStyle.section}>
          <div className={dashboardStyle.sectionHead}>
            <div className={dashboardStyle.sectionHeadMain}>
              <h3 className={dashboardStyle.sectionTitle}>
                <SectionIcon icon={<GlobalOutlined />} tone={defaultColors.Blue} />
                {formatMessage({ id: 'Portal' })}
              </h3>
              <span className={dashboardStyle.sectionCaption}>{formatMessage({ id: 'GeneratePortalLinkCaption' })}</span>
            </div>
          </div>

          <div className={style['overview-grid']}>
            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'GeneratePortalLink' })} subtitle={formatMessage({ id: 'GeneratePortalLinkSubtitle' })}>
                <Form data={{ applicationId: defaultApplication?.id }} onSubmit={generate}>
                  <FormFields
                    column={isMobile ? 1 : 2}
                    fields={[
                      {
                        name: 'applicationId',
                        label: formatMessage({ id: 'Application' }),
                        required: true,
                        renderType: 'select',
                        options: applicationOptions
                      },
                      {
                        name: 'featureFlags',
                        label: formatMessage({ id: 'VisibleFeatureFlags' }),
                        renderType: 'tags',
                        options: flagOptions,
                        placeholder: formatMessage({ id: 'VisibleFeatureFlagsPlaceholder' })
                      },
                      { name: 'sessionId', label: formatMessage({ id: 'SessionId' }), placeholder: formatMessage({ id: 'SessionIdPlaceholder' }) },
                      { name: 'next', label: formatMessage({ id: 'LandingPage' }), placeholder: '/endpoints' }
                    ]}
                  />
                  <div className={style['panel-footer']}>
                    <span className={style['panel-note']}>
                      <LockOutlined /> {formatMessage({ id: 'PortalLinkHint' })}
                    </span>
                    <SubmitButton type="primary" icon={<LinkOutlined />}>
                      {formatMessage({ id: 'GenerateLink' })}
                    </SubmitButton>
                  </div>
                </Form>
              </Panel>

              <Panel
                title={formatMessage({ id: 'PortalLink' })}
                subtitle={result ? formatMessage({ id: 'ExpiresAtText' }, { time: formatDateTime(result.link.expiresAt) }) : null}
              >
                {result ? (
                  <Flex vertical gap={16}>
                    <LinkField value={result.link.url} openText={formatMessage({ id: 'OpenPortal' })} />
                    <FieldList
                      column={isMobile ? 1 : 2}
                      items={[
                        { label: formatMessage({ id: 'Application' }), value: getApplicationName(applications, result.request.applicationId) },
                        { label: formatMessage({ id: 'ExpiresAt' }), value: formatDateTime(result.link.expiresAt) },
                        {
                          label: formatMessage({ id: 'VisibleFeatureFlags' }),
                          value: <TagList list={result.request.featureFlags} empty={formatMessage({ id: 'NoFeatureFlags' })} />
                        },
                        { label: formatMessage({ id: 'SessionId' }), value: result.request.sessionId },
                        { label: formatMessage({ id: 'LandingPage' }), value: result.request.next }
                      ]}
                    />
                  </Flex>
                ) : (
                  <div className={style['empty-state']}>
                    <span className={style['empty-state-icon']}>
                      <LinkOutlined />
                    </span>
                    <div className={style['empty-state-title']}>{formatMessage({ id: 'PortalLinkEmpty' })}</div>
                    <div className={style['empty-state-desc']}>{formatMessage({ id: 'PortalLinkEmptyDesc' })}</div>
                  </div>
                )}
              </Panel>
            </div>

            <div className={style['side-stack']}>
              <Panel title={formatMessage({ id: 'PortalFeatures' })} subtitle={formatMessage({ id: 'PortalFeaturesCaption' })}>
                <ul className={style['feature-list']}>
                  {FEATURES.map(item => (
                    <li key={item.key} className={style['feature-item']}>
                      <span className={style['feature-icon']} style={{ color: item.tone, background: toRgba(item.tone, 0.1) }}>
                        {item.icon}
                      </span>
                      <div>
                        <div className={style['feature-title']}>{formatMessage({ id: FEATURE_TEXT[item.key][0] })}</div>
                        <div className={style['feature-desc']}>{formatMessage({ id: FEATURE_TEXT[item.key][1] })}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel className={style['danger-panel']} title={formatMessage({ id: 'RevokeAccess' })}>
                <div className={style['danger-desc']}>{formatMessage({ id: 'ExpireSessionsCaption' })}</div>
                <Button danger block icon={<LogoutOutlined />} onClick={openExpire}>
                  {formatMessage({ id: 'ExpireSessions' })}
                </Button>
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
});

const PortalSettings = withLocale(props => (
  <WithApplications>
    {({ applications }) => (
      <WithList api="webhookEventType.list">{({ list }) => <PortalContent {...props} applications={applications} eventTypes={list} />}</WithList>
    )}
  </WithApplications>
));

export default PortalSettings;
