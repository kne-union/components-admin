import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import WithApplications, { WithList } from '../components/WithApplications';
import useEndpointActions from './useEndpointActions';
import { endpointFormFromRecord, getEndpointFields, toEndpointPayload } from './endpointForm';
import { ENDPOINT_KIND, ENDPOINT_STATUS, getStatus, toOptions } from '../enums';
import { crudApis, getApplicationName, mapListFilter, toApplicationOptions, COLUMN_WIDTH } from '../utils';

const EndpointList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Filter', 'components-core:FormInfo@useFormModal']
})(({ remoteModules, baseUrl, pageProps = {}, applications, eventTypes }) => {
  const [usePreset, Filter, useFormModal] = remoteModules;
  const { SuperSelectFilterItem } = Filter.fields;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const formModal = useFormModal();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const endpointApis = apis.webhookEndpoint;
  const { openTest } = useEndpointActions({ apis, ajax, formModal, applications, eventTypes });

  const toDetail = item => navigate(`${baseUrl}/endpoints/detail?id=${encodeURIComponent(item.id)}`);

  const renderEventTypes = item =>
    item.eventTypes?.length
      ? item.eventTypes.map(text => ({ type: 'default', text }))
      : [{ type: 'processing', text: formatMessage({ id: 'AllEvents' }) }];

  return (
    <BizUnit
      isNext
      name="webhook-endpoint-list"
      page={Object.assign({ title: formatMessage({ id: 'Endpoints' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
      apis={Object.assign(crudApis(endpointApis, { toPayload: toEndpointPayload }), {
        setStatus: ({ data }) =>
          Object.assign({}, endpointApis.setStatus, { data: { id: data.id, status: data.status === 'active' ? 'disabled' : 'active' } })
      })}
      getColumns={() => [
        {
          name: 'name',
          width: COLUMN_WIDTH.name,
          title: formatMessage({ id: 'EndpointName' }),
          renderType: 'main',
          getValueOf: item => item.name || formatMessage({ id: 'UnnamedEndpoint' }),
          onClick: ({ colItem }) => toDetail(colItem)
        },
        { name: 'url', width: COLUMN_WIDTH.url, title: formatMessage({ id: 'EndpointUrl' }), getValueOf: item => <CopyText value={item.url} /> },
        {
          name: 'applicationId',
          width: COLUMN_WIDTH.application,
          title: formatMessage({ id: 'Application' }),
          getValueOf: item => getApplicationName(applications, item.applicationId)
        },
        {
          name: 'kind',
          width: COLUMN_WIDTH.kind,
          title: formatMessage({ id: 'EndpointKind' }),
          renderType: 'tag-short',
          getValueOf: item => getStatus(ENDPOINT_KIND, item.kind || 'http', formatMessage)
        },
        {
          name: 'eventTypes',
          width: COLUMN_WIDTH.tags,
          title: formatMessage({ id: 'SubscribedEvents' }),
          renderType: 'tagList',
          getValueOf: renderEventTypes
        },
        {
          name: 'status',
          width: COLUMN_WIDTH.status,
          title: formatMessage({ id: 'Status' }),
          renderType: 'status',
          getValueOf: item => getStatus(ENDPOINT_STATUS, item.status, formatMessage)
        }
      ]}
      getFormInner={({ action }) => <FormFields fields={getEndpointFields({ formatMessage, applications, eventTypes, isEdit: action === 'edit' })} />}
      getActionList={({ data, ...props }) => [
        { name: 'setStatusClose', reset: ({ hidden }) => ({ hidden: hidden || data.status !== 'active' }) },
        { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteEndpointConfirm' }, { name: data.name || data.url }) }) },
        { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'ViewDetail' }), onAction: () => toDetail(data) },
        { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'SendTest' }), onAction: () => openTest(data) }
      ]}
      searchParamsValue={{
        searchParams,
        setSearchParams,
        fields: [{ name: 'applicationId', label: formatMessage({ id: 'Application' }), labelKey: 'applicationName' }]
      }}
      filter={{
        list: [
          {
            type: SuperSelectFilterItem,
            props: { name: 'applicationId', label: formatMessage({ id: 'Application' }), single: true, options: toApplicationOptions(applications) }
          },
          {
            type: SuperSelectFilterItem,
            props: { name: 'status', label: formatMessage({ id: 'Status' }), single: true, options: toOptions(ENDPOINT_STATUS, formatMessage) }
          },
          {
            type: SuperSelectFilterItem,
            props: { name: 'kind', label: formatMessage({ id: 'EndpointKind' }), single: true, options: toOptions(ENDPOINT_KIND, formatMessage) }
          }
        ]
      }}
      options={{
        bizName: formatMessage({ id: 'Endpoint' }),
        createButtonProps: { children: formatMessage({ id: 'CreateEndpoint' }) },
        formSize: 'default',
        openStatus: 'active',
        closedStatus: 'disabled',
        closeMessage: formatMessage({ id: 'DisableEndpointConfirm' }),
        openButtonProps: { children: formatMessage({ id: 'Enable' }) },
        closeButtonProps: { children: formatMessage({ id: 'Disable' }) },
        keywordFilterName: 'name',
        keywordFilterLabel: formatMessage({ id: 'EndpointName' }),
        mapFilterValue: mapListFilter,
        saveData: data => endpointFormFromRecord(data),
        createFormModalProps: { formProps: { data: { outboundAuthType: 'none' } } },
        tableProps: createCardRenders(item => ({
          title: item.name || formatMessage({ id: 'UnnamedEndpoint' }),
          extra: <StatusTag {...getStatus(ENDPOINT_STATUS, item.status, formatMessage)} />,
          subtitle: <CopyText value={item.url} />,
          onClick: () => toDetail(item),
          fields: [
            { label: formatMessage({ id: 'Application' }), value: getApplicationName(applications, item.applicationId) },
            { label: formatMessage({ id: 'EndpointKind' }), value: getStatus(ENDPOINT_KIND, item.kind || 'http', formatMessage).text },
            {
              label: formatMessage({ id: 'SubscribedEvents' }),
              value: item.eventTypes?.length ? item.eventTypes.join(', ') : formatMessage({ id: 'AllEvents' })
            }
          ]
        }))
      }}
    />
  );
});

const Endpoints = withLocale(props => (
  <WithApplications>
    {({ applications }) => (
      <WithList api="webhookEventType.list">{({ list }) => <EndpointList {...props} applications={applications} eventTypes={list} />}</WithList>
    )}
  </WithApplications>
));

export default Endpoints;
