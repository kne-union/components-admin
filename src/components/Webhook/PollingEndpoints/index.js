import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import WithApplications from '../components/WithApplications';
import { openOneTimeValue } from '../components/OneTimeValue';
import { ENDPOINT_STATUS, getStatus } from '../enums';
import { crudApis, getApplicationName, mapListFilter, requestApi, splitList, toApplicationOptions, COLUMN_WIDTH } from '../utils';

/** 轮询端点：客户无法暴露公网地址时，主动拉取事件 */
const PollingList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Modal@useModal']
})(({ remoteModules, baseUrl, pageProps = {}, applications }) => {
  const [usePreset, useModal] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const modal = useModal();
  const navigate = useNavigate();

  const issueCredentials = async ({ data }) => {
    const { ok, data: result } = await requestApi(ajax, apis.webhookPolling.credentials, { data: { endpointId: data.id } });
    if (!ok) return;
    openOneTimeValue({
      modal,
      title: formatMessage({ id: 'PollingCredentials' }),
      warning: formatMessage({ id: 'CredentialsShownOnce' }),
      description: formatMessage({ id: 'PollingCredentialsCaption' }),
      items: [
        { label: formatMessage({ id: 'PollingUrl' }), value: result?.url },
        { label: 'API Key', value: result?.apiKey }
      ]
    });
  };

  return (
    <BizUnit
      isNext
      name="webhook-polling-list"
      page={Object.assign({ title: formatMessage({ id: 'PollingEndpoints' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
      apis={Object.assign(
        crudApis(apis.webhookEndpoint, {
          toPayload: formData => Object.assign({}, formData, { kind: 'polling', eventTypes: splitList(formData.eventTypes) })
        }),
        { list: apis.webhookPolling.list }
      )}
      getColumns={() => [
        { name: 'name', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'EndpointName' }), renderType: 'main' },
        {
          name: 'applicationId',
          width: COLUMN_WIDTH.application,
          title: formatMessage({ id: 'Application' }),
          getValueOf: item => getApplicationName(applications, item.applicationId)
        },
        { name: 'url', width: COLUMN_WIDTH.url, title: formatMessage({ id: 'PollingUrl' }), getValueOf: item => <CopyText value={item.url} /> },
        {
          name: 'status',
          width: COLUMN_WIDTH.status,
          title: formatMessage({ id: 'Status' }),
          renderType: 'status',
          getValueOf: item => getStatus(ENDPOINT_STATUS, item.status, formatMessage)
        }
      ]}
      getFormInner={({ action }) => (
        <FormFields
          fields={[
            {
              name: 'applicationId',
              label: formatMessage({ id: 'Application' }),
              required: true,
              renderType: 'select',
              options: toApplicationOptions(applications),
              disabled: action === 'edit'
            },
            { name: 'name', label: formatMessage({ id: 'EndpointName' }), required: true },
            {
              name: 'eventTypes',
              label: formatMessage({ id: 'SubscribedEvents' }),
              renderType: 'tags',
              tips: formatMessage({ id: 'SubscribedEventsTips' })
            }
          ]}
        />
      )}
      getActionList={({ data, ...props }) => [
        { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteEndpointConfirm' }, { name: data.name || data.url }) }) },
        { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'IssueCredentials' }), onAction: issueCredentials },
        {
          ...props,
          data,
          buttonComponent: ActionButton,
          children: formatMessage({ id: 'OpenApiKeysPage' }),
          onAction: () => navigate(`${baseUrl}/api-keys`)
        },
        {
          ...props,
          data,
          buttonComponent: ActionButton,
          children: formatMessage({ id: 'ViewDetail' }),
          onAction: () => navigate(`${baseUrl}/endpoints/detail?id=${encodeURIComponent(data.id)}`)
        }
      ]}
      options={{
        bizName: formatMessage({ id: 'PollingEndpoint' }),
        createButtonProps: { children: formatMessage({ id: 'CreatePollingEndpoint' }) },
        keywordFilterName: 'name',
        keywordFilterLabel: formatMessage({ id: 'EndpointName' }),
        mapFilterValue: mapListFilter,
        tableProps: createCardRenders(item => ({
          title: item.name,
          extra: <StatusTag {...getStatus(ENDPOINT_STATUS, item.status, formatMessage)} />,
          subtitle: getApplicationName(applications, item.applicationId),
          description: <CopyText value={item.url} />
        }))
      }}
    />
  );
});

const PollingEndpoints = withLocale(props => (
  <WithApplications>{({ applications }) => <PollingList {...props} applications={applications} />}</WithApplications>
));

export default PollingEndpoints;
