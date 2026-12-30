import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRef } from 'react';
import { App } from 'antd';
import { RedoOutlined, SendOutlined } from '@ant-design/icons';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import useTableReload from '../components/useTableReload';
import WithApplications, { WithList } from '../components/WithApplications';
import { MESSAGE_STATUS, getStatus, toOptions, toPlainOptions } from '../enums';
import {
  formatDateTime,
  getApplicationName,
  mapListFilter,
  parseJsonText,
  requestApi,
  splitList,
  toApplicationOptions,
  COLUMN_WIDTH
} from '../utils';
import { waitWebhookTask } from '../utils/pollTask';

const DAY = 24 * 3600 * 1000;

const MessageList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Filter']
})(({ remoteModules, baseUrl, pageProps = {}, applications, eventTypes }) => {
  const [usePreset, Filter] = remoteModules;
  const { SuperSelectFilterItem } = Filter.fields;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { children, reload } = useTableReload();
  const applicationIdRef = useRef(searchParams.get('applicationId'));
  const eventTypeOptions = toPlainOptions(eventTypes.map(item => item.name));

  const toDetail = item => navigate(`${baseUrl}/messages/detail?id=${encodeURIComponent(item.id)}`);

  const recoverFailed = async () => {
    const { ok, data } = await requestApi(ajax, apis.webhookAttempt.recoverFailed, {
      data: Object.assign(
        { startTime: new Date(Date.now() - DAY).toISOString() },
        applicationIdRef.current ? { applicationId: applicationIdRef.current } : {}
      )
    });
    if (!ok) return;
    try {
      const result = await waitWebhookTask({ ajax, apis, result: data });
      message.success(formatMessage({ id: 'RecoverSuccess' }, { count: result?.recovered ?? data?.recovered ?? 0 }));
      reload();
    } catch (error) {
      message.error(error.message || formatMessage({ id: 'RecoverError' }));
    }
  };

  return (
    <BizUnit
      isNext
      name="webhook-message-list"
      page={Object.assign({}, pageProps, { title: formatMessage({ id: 'Messages' }) })}
      apis={{
        list: apis.webhookMessage.list,
        create: ({ formData }) =>
          Object.assign({}, apis.webhookMessage.create, {
            data: Object.assign({}, formData, { payload: parseJsonText(formData.payload, {}), channels: splitList(formData.channels) })
          })
      }}
      onFilterChange={value => {
        applicationIdRef.current = mapListFilter(value, Filter.getFilterValue).applicationId;
      }}
      getColumns={() => [
        {
          name: 'type',
          width: COLUMN_WIDTH.name,
          title: formatMessage({ id: 'EventType' }),
          renderType: 'main',
          onClick: ({ colItem }) => toDetail(colItem)
        },
        {
          name: 'eventId',
          width: COLUMN_WIDTH.id,
          title: formatMessage({ id: 'EventId' }),
          renderType: 'id',
          getValueOf: item => <CopyText value={item.eventId} />
        },
        {
          name: 'applicationId',
          width: COLUMN_WIDTH.application,
          title: formatMessage({ id: 'Application' }),
          getValueOf: item => getApplicationName(applications, item.applicationId)
        },
        {
          name: 'channels',
          width: COLUMN_WIDTH.application,
          title: formatMessage({ id: 'Channels' }),
          renderType: 'tagList',
          getValueOf: item => (item.channels || []).map(text => ({ type: 'default', text }))
        },
        {
          name: 'status',
          width: COLUMN_WIDTH.status,
          title: formatMessage({ id: 'Status' }),
          renderType: 'status',
          getValueOf: item => getStatus(MESSAGE_STATUS, item.status, formatMessage)
        },
        {
          name: 'createdAt',
          width: COLUMN_WIDTH.time,
          title: formatMessage({ id: 'CreatedAt' }),
          getValueOf: item => formatDateTime(item.createdAt)
        }
      ]}
      getFormInner={() => (
        <FormFields
          fields={[
            {
              name: 'applicationId',
              label: formatMessage({ id: 'Application' }),
              required: true,
              renderType: 'select',
              options: toApplicationOptions(applications)
            },
            { name: 'type', label: formatMessage({ id: 'EventType' }), required: true, renderType: 'select', options: eventTypeOptions },
            { name: 'eventId', label: formatMessage({ id: 'EventId' }), tips: formatMessage({ id: 'EventIdTips' }) },
            { name: 'channels', label: formatMessage({ id: 'Channels' }), renderType: 'tags' },
            { name: 'payload', label: formatMessage({ id: 'Payload' }), required: true, json: true, renderType: 'code' }
          ]}
        />
      )}
      getActionList={({ data, ...props }) => [
        { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'ViewDetail' }), onAction: () => toDetail(data) }
      ]}
      searchParamsValue={{
        searchParams,
        setSearchParams,
        fields: [
          { name: 'applicationId', label: formatMessage({ id: 'Application' }), labelKey: 'applicationName' },
          { name: 'status', label: formatMessage({ id: 'Status' }) }
        ]
      }}
      filter={{
        list: [
          {
            type: SuperSelectFilterItem,
            props: { name: 'applicationId', label: formatMessage({ id: 'Application' }), single: true, options: toApplicationOptions(applications) }
          },
          {
            type: SuperSelectFilterItem,
            props: { name: 'type', label: formatMessage({ id: 'EventType' }), single: true, options: eventTypeOptions }
          },
          {
            type: SuperSelectFilterItem,
            props: { name: 'status', label: formatMessage({ id: 'Status' }), single: true, options: toOptions(MESSAGE_STATUS, formatMessage) }
          }
        ]
      }}
      options={{
        bizName: formatMessage({ id: 'Message' }),
        createButtonProps: { icon: <SendOutlined />, children: formatMessage({ id: 'SendMessage' }) },
        formSize: 'default',
        createFormModalProps: {
          title: formatMessage({ id: 'SendMessage' }),
          formProps: { data: { payload: '{\n  \n}' } }
        },
        keywordFilterName: 'eventId',
        keywordFilterLabel: formatMessage({ id: 'EventId' }),
        mapFilterValue: mapListFilter,
        tableProps: Object.assign(
          {
            buttonGroup: {
              list: [
                {
                  buttonComponent: ActionButton,
                  icon: <RedoOutlined />,
                  children: formatMessage({ id: 'RecoverFailed' }),
                  confirm: formatMessage({ id: 'RecoverFailedConfirm' }),
                  onAction: recoverFailed
                }
              ]
            }
          },
          createCardRenders(item => ({
            title: item.type,
            extra: <StatusTag {...getStatus(MESSAGE_STATUS, item.status, formatMessage)} />,
            subtitle: item.eventId ? <CopyText value={item.eventId} /> : null,
            onClick: () => toDetail(item),
            fields: [
              { label: formatMessage({ id: 'Application' }), value: getApplicationName(applications, item.applicationId) },
              { label: formatMessage({ id: 'CreatedAt' }), value: formatDateTime(item.createdAt) }
            ]
          }))
        )
      }}
    >
      {children}
    </BizUnit>
  );
});

const Messages = withLocale(props => (
  <WithApplications>
    {({ applications }) => (
      <WithList api="webhookEventType.list">{({ list }) => <MessageList {...props} applications={applications} eventTypes={list} />}</WithList>
    )}
  </WithApplications>
));

export default Messages;
