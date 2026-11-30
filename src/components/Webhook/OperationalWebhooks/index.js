import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { App } from 'antd';
import { KeyOutlined } from '@ant-design/icons';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import createCardRenders from '../components/cardRenders';
import { openOneTimeValue } from '../components/OneTimeValue';
import { OPERATIONAL_EVENTS, RESOURCE_STATUS, getStatus, toOptions, toPlainOptions } from '../enums';
import { COLUMN_WIDTH, parseJsonText, requestApi } from '../utils';

const parseHeaders = formData => {
  if (formData?.headers == null || formData.headers === '') {
    return {};
  }
  if (typeof formData.headers === 'object') {
    return formData.headers;
  }
  return parseJsonText(formData.headers, {});
};

const toSubmitData = formData => {
  const { headers, ...rest } = formData || {};
  return Object.assign({}, rest, { headers: parseHeaders({ headers }) });
};

/** 运营事件订阅：端点被禁用、投递耗尽等平台级事件推送给运维系统 */
const OperationalWebhooks = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Modal@useModal']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, useModal] = remoteModules;
    const { apis, ajax } = usePreset();
    const modal = useModal();
    const { formatMessage } = useIntl();
    const { message } = App.useApp();
    const operationalApis = apis.webhookOperational;

    const rotateSecret = async item => {
      const { ok, data: result } = await requestApi(ajax, operationalApis.rotateSecret, { data: { id: item.id } });
      if (!ok) return;
      openOneTimeValue({
        modal,
        title: formatMessage({ id: 'SecretRotated' }),
        warning: formatMessage({ id: 'SecretShownOnce' }),
        items: [{ label: formatMessage({ id: 'SigningSecret' }), value: result?.secret }]
      });
    };

    return (
      <BizUnit
        isNext
        name="webhook-operational-list"
        allowKeywordSearch={false}
        page={Object.assign({ title: formatMessage({ id: 'OperationalWebhooks' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={{
          list: operationalApis.list,
          create: ({ formData }) => Object.assign({}, operationalApis.subscribe, { data: toSubmitData(formData) }),
          save: ({ formData, data }) => Object.assign({}, operationalApis.save, { data: Object.assign({ id: data.id }, toSubmitData(formData)) }),
          remove: operationalApis.remove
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
              },
              {
                name: 'status',
                label: formatMessage({ id: 'Status' }),
                renderType: 'select',
                options: toOptions(RESOURCE_STATUS, formatMessage)
              },
              {
                name: 'headers',
                label: formatMessage({ id: 'RequestHeaders' }),
                json: true,
                renderType: 'code'
              }
            ]}
          />
        )}
        getActionList={({ data, ...props }) => [
          {
            ...props,
            data,
            name: 'rotateSecret',
            buttonComponent: ActionButton,
            icon: <KeyOutlined />,
            children: formatMessage({ id: 'RotateSecret' }),
            confirm: formatMessage({ id: 'RotateSecretConfirm' }),
            isDelete: false,
            onAction: () => rotateSecret(data)
          }
        ]}
        options={{
          bizName: formatMessage({ id: 'Subscription' }),
          createButtonProps: { children: formatMessage({ id: 'AddSubscription' }) },
          createFormModalProps: {
            formProps: {
              data: {
                eventTypes: ['endpoint.disabled', 'message.attempt.exhausted'],
                status: 'active',
                headers: '{\n  \n}'
              }
            }
          },
          saveData: item =>
            Object.assign({}, item, {
              headers: item?.headers && Object.keys(item.headers).length ? JSON.stringify(item.headers, null, 2) : '{\n  \n}'
            }),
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
