import { useIntl } from '@kne/react-intl';
import { App } from 'antd';
import openCrudForm from '../openCrudForm';
import { toPlainOptions } from '../enums';
import { parseJsonText, requestApi } from '../utils';
import { endpointFormFromRecord, getEndpointFields, toEndpointPayload } from './endpointForm';

/**
 * 端点的表单与操作（列表页、详情页共用）
 */
const useEndpointActions = ({ apis, ajax, formModal, applications, eventTypes, onSuccess }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();

  const openForm = item =>
    openCrudForm({
      formModal,
      ajax,
      message,
      size: 'default',
      title: formatMessage({ id: item ? 'EditEndpoint' : 'CreateEndpoint' }),
      api: item ? apis.webhookEndpoint.save : apis.webhookEndpoint.create,
      data: item ? endpointFormFromRecord(item) : { outboundAuthType: 'none' },
      successText: formatMessage({ id: item ? 'SaveSuccess' : 'CreateSuccess' }),
      onSuccess,
      transformSubmit: (formData, current) => Object.assign(toEndpointPayload(formData), current?.id != null ? { id: current.id } : {}),
      fields: getEndpointFields({ formatMessage, applications, eventTypes, isEdit: !!item })
    });

  const openTest = (item, onTestSuccess = onSuccess) =>
    openCrudForm({
      formModal,
      ajax,
      message,
      title: formatMessage({ id: 'SendTestEvent' }),
      api: apis.webhookEndpoint.test,
      data: {
        eventType: item.eventTypes?.[0] || eventTypes?.[0]?.name,
        payload: JSON.stringify({ endpointId: item.id, test: true }, null, 2)
      },
      successText: formatMessage({ id: 'TestEventSent' }),
      onSuccess: onTestSuccess,
      transformSubmit: formData => ({
        applicationId: item.applicationId,
        eventType: formData.eventType,
        payload: parseJsonText(formData.payload, {})
      }),
      fields: [
        {
          name: 'eventType',
          label: formatMessage({ id: 'EventType' }),
          required: true,
          renderType: 'select',
          options: toPlainOptions(item.eventTypes?.length ? item.eventTypes : (eventTypes || []).map(eventType => eventType.name))
        },
        { name: 'payload', label: formatMessage({ id: 'Payload' }), renderType: 'code', json: true }
      ]
    });

  const setStatus = async (item, status) => {
    const { ok } = await requestApi(ajax, apis.webhookEndpoint.setStatus, { data: { id: item.id, status } });
    if (!ok) return;
    message.success(formatMessage({ id: status === 'active' ? 'EndpointEnabled' : 'EndpointDisabled' }));
    onSuccess?.();
  };

  const remove = async item => {
    const { ok } = await requestApi(ajax, apis.webhookEndpoint.remove, { data: { id: item.id } });
    if (!ok) return false;
    message.success(formatMessage({ id: 'DeleteSuccess' }));
    return true;
  };

  return { openForm, openTest, setStatus, remove };
};

export default useEndpointActions;
