import { ENDPOINT_KIND, toOptions, toPlainOptions } from '../enums';
import { splitList, toApplicationOptions } from '../utils';

const OUTBOUND_AUTH_TYPES = formatMessage => [
  { value: 'none', label: formatMessage({ id: 'OutboundAuthNone' }) },
  { value: 'kne-oidc', label: formatMessage({ id: 'OutboundAuthKneOidc' }) }
];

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
  },
  {
    name: 'outboundAuthType',
    label: formatMessage({ id: 'OutboundAuthType' }),
    renderType: 'select',
    options: OUTBOUND_AUTH_TYPES(formatMessage),
    tips: formatMessage({ id: 'OutboundAuthTips' })
  },
  {
    name: 'outboundAuthResource',
    label: formatMessage({ id: 'OutboundAuthResource' }),
    tips: formatMessage({ id: 'OutboundAuthResourceTips' })
  },
  {
    name: 'outboundAuthScope',
    label: formatMessage({ id: 'OutboundAuthScope' }),
    tips: formatMessage({ id: 'OutboundAuthScopeTips' })
  }
];

/** 编辑回填：options.outboundAuth → 扁平字段 */
export const endpointFormFromRecord = record => {
  const auth = record?.options?.outboundAuth;
  const type = auth?.type && auth.type !== 'none' ? auth.type : 'none';
  return Object.assign({}, record, {
    outboundAuthType: type,
    outboundAuthResource: auth?.resource || '',
    outboundAuthScope: auth?.scope || ''
  });
};

/** 提交：扁平出站鉴权字段写入 options.outboundAuth */
export const toEndpointPayload = formData => {
  const { outboundAuthType, outboundAuthResource, outboundAuthScope, options: rawOptions, eventTypes, channels, ...rest } = formData || {};
  const options = Object.assign({}, rawOptions || {});
  const type = outboundAuthType && outboundAuthType !== 'none' ? outboundAuthType : null;
  if (!type) {
    if (options.outboundAuth) {
      delete options.outboundAuth;
    }
  } else {
    // 缺 resource 不在前端 throw：BizUnit 列表创建无法弹出 message；交给后端 assertOutboundAuthConfig 返回业务错误
    options.outboundAuth = Object.assign(
      { type },
      outboundAuthResource ? { resource: String(outboundAuthResource).trim() } : null,
      outboundAuthScope ? { scope: String(outboundAuthScope).trim() } : null
    );
  }
  const payload = Object.assign({}, rest, {
    eventTypes: splitList(eventTypes),
    channels: splitList(channels)
  });
  if (Object.keys(options).length) {
    payload.options = options;
  } else if (rawOptions !== undefined) {
    payload.options = {};
  }
  return payload;
};
