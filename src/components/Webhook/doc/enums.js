const { MESSAGE_STATUS, ATTEMPT_STATUS, ENDPOINT_STATUS, ENDPOINT_KIND, DOMAIN_STATUS, TLS_STATUS } = _Webhook;
const { Descriptions, Flex, Tag } = antd;

const COLORS = { default: 'default', processing: 'processing', success: 'success', warning: 'warning', error: 'error' };

const renderEnum = map => (
  <Flex gap={8} wrap="wrap">
    {Object.entries(map).map(([value, { type }]) => (
      <Tag key={value} color={COLORS[type]} bordered={false}>
        {value}
      </Tag>
    ))}
  </Flex>
);

const EnumsExample = () => (
  <Descriptions
    column={1}
    bordered
    size="small"
    items={[
      { key: 'message', label: 'MESSAGE_STATUS 消息状态', children: renderEnum(MESSAGE_STATUS) },
      { key: 'attempt', label: 'ATTEMPT_STATUS 投递状态', children: renderEnum(ATTEMPT_STATUS) },
      { key: 'endpoint', label: 'ENDPOINT_STATUS 端点状态', children: renderEnum(ENDPOINT_STATUS) },
      { key: 'kind', label: 'ENDPOINT_KIND 投递方式', children: renderEnum(ENDPOINT_KIND) },
      { key: 'domain', label: 'DOMAIN_STATUS 域名验证', children: renderEnum(DOMAIN_STATUS) },
      { key: 'tls', label: 'TLS_STATUS 证书状态', children: renderEnum(TLS_STATUS) }
    ]}
  />
);

render(<EnumsExample />);
