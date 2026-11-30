import { ENDPOINT_KIND, toOptions, toPlainOptions } from '../enums';
import { splitList, toApplicationOptions } from '../utils';

/** 端点表单字段（列表页 BizUnit 与详情页编辑共用） */
export const getEndpointFields = ({ formatMessage, applications, eventTypes, isEdit }) => [
  {
    name: 'applicationId',
    label: formatMessage({ id: 'Application' }),
    required: true,
    renderType: 'select',
    options: toApplicationOptions(applications),
    disabled: isEdit
  },
  { name: 'name', label: formatMessage({ id: 'EndpointName' }) },
  {
    name: 'url',
    label: formatMessage({ id: 'EndpointUrl' }),
    required: true,
    placeholder: 'https://example.com/webhooks',
    tips: formatMessage({ id: 'EndpointUrlTips' })
  },
  { name: 'kind', label: formatMessage({ id: 'EndpointKind' }), renderType: 'select', options: toOptions(ENDPOINT_KIND, formatMessage) },
  {
    name: 'eventTypes',
    label: formatMessage({ id: 'SubscribedEvents' }),
    renderType: 'tags',
    options: toPlainOptions((eventTypes || []).map(eventType => eventType.name)),
    tips: formatMessage({ id: 'SubscribedEventsTips' })
  },
  { name: 'channels', label: formatMessage({ id: 'Channels' }), renderType: 'tags' },
  {
    name: 'throttleRate',
    label: formatMessage({ id: 'ThrottleRate' }),
    renderType: 'number',
    min: 0,
    tips: formatMessage({ id: 'ThrottleRateTips' })
  }
];

export const toEndpointPayload = formData =>
  Object.assign({}, formData, { eventTypes: splitList(formData.eventTypes), channels: splitList(formData.channels) });
