import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import { OPERATIONAL_EVENTS, RESOURCE_STATUS, getStatus, toPlainOptions } from '../enums';
import { COLUMN_WIDTH } from '../utils';

/** 运营事件订阅：端点被禁用、投递耗尽等平台级事件推送给运维系统 */
const OperationalWebhooks = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();
    const operationalApis = apis.webhookOperational;

    return (
      <BizUnit
        isNext
        name="webhook-operational-list"
        allowKeywordSearch={false}
        page={Object.assign({ title: formatMessage({ id: 'OperationalWebhooks' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={{
          list: operationalApis.list,
          create: ({ formData }) => Object.assign({}, operationalApis.subscribe, { data: formData })
        }}
        getColumns={() => [
          { name: 'url', width: COLUMN_WIDTH.url, title: formatMessage({ id: 'ReceiverUrl' }), getValueOf: item => <CopyText value={item.url} /> },
          {
            name: 'eventTypes',
            width: COLUMN_WIDTH.tags,
            title: formatMessage({ id: 'OperationalEvents' }),
            renderType: 'tagList',
            getValueOf: item => (item.eventTypes || []).map(text => ({ type: 'default', text }))
          },
          {
            name: 'status',
            width: COLUMN_WIDTH.status,
            title: formatMessage({ id: 'Status' }),
            renderType: 'status',
            getValueOf: item => getStatus(RESOURCE_STATUS, item.status, formatMessage)
          }
        ]}
        getFormInner={() => (
          <FormFields
            fields={[
              { name: 'url', label: formatMessage({ id: 'ReceiverUrl' }), required: true, placeholder: 'https://ops.example.com/hooks' },
              {
                name: 'eventTypes',
                label: formatMessage({ id: 'OperationalEvents' }),
                required: true,
                renderType: 'selectMultiple',
                options: toPlainOptions(OPERATIONAL_EVENTS)
              }
            ]}
          />
        )}
        options={{
          bizName: formatMessage({ id: 'Subscription' }),
          createButtonProps: { children: formatMessage({ id: 'AddSubscription' }) },
          createFormModalProps: { formProps: { data: { eventTypes: ['endpoint.disabled', 'message.attempt.exhausted'] } } },
          tableProps: createCardRenders(item => ({
            title: <CopyText value={item.url} />,
            extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
            description: (item.eventTypes || []).join(', ')
          }))
        }}
      />
    );
  })
);

export default OperationalWebhooks;
