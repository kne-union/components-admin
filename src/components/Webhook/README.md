# Webhook

### 概述

Webhook 管理后台模块，面向运营与开发者管理事件投递的完整链路：应用与端点、消息与投递记录、事件目录、入站接收、事件流与轮询、客户自助 Portal、自定义域名，以及调试与运维工具。

模块按「投递 / 接收 / 集成 / 设置」分组菜单组织页面，首页概览汇总投递成功率、失败消息与需要关注的端点；端点与消息提供独立详情页，可查看签名密钥、变换脚本、投递记录并单条重放。

远程模块名为 `components-admin:Webhook`，通过 `baseUrl` 挂载到宿主路由，也可按命名导出单独嵌入某个页面。接口通过 `usePreset().apis` 中的 `webhook*` 分组与 `@kne/fastify-webhook` 后端对齐。


### 示例(全屏)

#### 示例代码

- 完整模块(全屏)
- 左侧分组菜单 + 子路由：概览、应用、端点（含详情与变换脚本）、消息（含投递记录与重放）、事件目录、接收、集成与设置。
- _Webhook(@components/Webhook),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: Webhook } = _Webhook;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes } = reactRouterDom;

const baseUrl = '/Webhook/webhook';

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<Webhook baseUrl={baseUrl} />} />
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 详情页面(全屏)
- 集中验收详情类页面：端点详情、消息详情、事件流数据汇、客户 Portal、调试与运维，以及事件 Schema、入站内容两个详情弹窗。顶部切换直达对应页面。
- _Webhook(@components/Webhook),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: Webhook } = _Webhook;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useLocation, useNavigate } = reactRouterDom;
const { Flex, Segmented, Typography } = antd;

const baseUrl = '/Webhook/webhook';

const pages = [
  { label: '端点详情', value: &#96;${baseUrl}/endpoints/detail?id=201&#96;, tip: 'ERP 订单同步端点：配置、签名密钥、变换脚本与投递记录' },
  { label: '消息详情', value: &#96;${baseUrl}/messages/detail?id=3023&#96;, tip: '一条投递失败的 order.shipped 消息，可在投递记录中重放' },
  { label: '事件流 · 数据汇', value: &#96;${baseUrl}/streams/sinks?streamId=801&#96;, tip: '「审计日志」事件流概要与其数据汇列表' },
  { label: '客户 Portal', value: &#96;${baseUrl}/portal&#96;, tip: '生成免登录链接、查看结果，右侧为客户能力说明与收回访问' },
  { label: '调试与运维', value: &#96;${baseUrl}/tools&#96;, tip: '先点「生成地址」，再配置响应行为并展开查看收到的请求' },
  { label: '事件 Schema 弹窗', value: &#96;${baseUrl}/event-types&#96;, tip: '点击事件类型名称或「查看 Schema」打开详情弹窗' },
  { label: '入站内容弹窗', value: &#96;${baseUrl}/inbox&#96;, tip: '点击 Webhook ID 或「查看内容」打开详情弹窗' }
];

const PageSwitcher = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const current = pages.find(item => item.value.split('?')[0] === location.pathname) || pages[0];
  return (
    <Flex vertical gap={8} style={{ marginBottom: 16 }}>
      <Segmented options={pages.map(({ label, value }) => ({ label, value }))} value={current.value} onChange={navigate} />
      <Typography.Text type="secondary">{current.tip}</Typography.Text>
    </Flex>
  );
};

const DetailPagesExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <PageSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<Webhook baseUrl={baseUrl} />} />
          <Route path="*" element={<Navigate to={pages[0].value} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<DetailPagesExample />);

```

- 接入宿主菜单
- 使用 getMenuItems 生成分组菜单项，交给宿主后台自己的侧边栏渲染，支持中英文。
- _Webhook(@components/Webhook),antd(antd)

```jsx
const { getMenuItems } = _Webhook;
const { Card, Flex, Menu, Typography } = antd;
const { useState } = React;

const MenuExample = () => {
  const [locale, setLocale] = useState('zh-CN');
  const items = getMenuItems({ locale, rootPath: '/console/webhook' });
  const toAntdItems = list =>
    list.map(item =>
      item.children
        ? { key: item.key, icon: item.icon, label: item.label, children: toAntdItems(item.children) }
        : { key: item.path, icon: item.icon, label: item.label }
    );
  return (
    <Flex gap={16} wrap="wrap" align="flex-start">
      <Card size="small" title="宿主后台侧边栏" style={{ width: 260 }}>
        <Menu mode="inline" defaultOpenKeys={items.map(item => item.key)} items={toAntdItems(items)} style={{ borderInlineEnd: 'none' }} />
      </Card>
      <Flex vertical gap={8}>
        <Typography.Text>切换语言：</Typography.Text>
        <Flex gap={8}>
          <Typography.Link onClick={() => setLocale('zh-CN')}>中文</Typography.Link>
          <Typography.Link onClick={() => setLocale('en-US')}>English</Typography.Link>
        </Flex>
        <Typography.Text type="secondary">菜单 key 即页面路径，可直接交给宿主路由跳转</Typography.Text>
      </Flex>
    </Flex>
  );
};

render(<MenuExample />);

```

- 状态枚举
- 导出的状态枚举及其展示类型，便于宿主页面保持一致的状态标签。
- _Webhook(@components/Webhook),antd(antd)

```jsx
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

```

### API

### Webhook

Webhook 管理模块主组件，内部用子路由组织全部页面，每个页面左侧带分组菜单。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 模块挂载的基础路由，例如 `/Webhook/webhook`；菜单与页面跳转都基于它拼接 | string | `''` |
| children | 附加在路由之外渲染的内容 | ReactNode | - |
| ...props | 其余属性透传给每个页面组件 | object | - |

### 页面路由

| 路径 | 页面 | 说明 |
| --- | --- | --- |
| `{baseUrl}` | Overview | 投递成功率、失败消息、端点状态、事件类型分布、需要关注的事项 |
| `/applications` | Applications | 应用列表，含限流配置；可跳转端点、消息或生成 Portal 链接 |
| `/endpoints` | Endpoints | 端点列表，支持按应用 / 状态 / 投递方式筛选，`?applicationId=` 预置应用筛选 |
| `/endpoints/detail?id=` | EndpointDetail | 端点详情：基本信息、签名密钥轮换、变换脚本、最近投递 |
| `/messages` | Messages | 消息列表，支持发送消息、恢复最近 24 小时失败投递，`?applicationId=`、`?status=` 预置筛选 |
| `/messages/detail?id=` | MessageDetail | 消息详情：消息内容与各端点投递记录，可单条重放 |
| `/event-types` | EventCatalog | 事件目录，支持 JSON Schema、示例、可见性标签、导入 OpenAPI、生成类型定义 |
| `/channels` | Channels | Channel 管理 |
| `/ingest` | IngestSources | 入站接入来源，支持轮换接入令牌 |
| `/inbox` | Inbox | 入站记录（只读） |
| `/streams` | Streams | 事件流列表 |
| `/streams/sinks?streamId=` | StreamSinks | 事件流下的数据汇管理 |
| `/polling` | PollingEndpoints | 轮询端点与凭证签发 |
| `/operational` | OperationalWebhooks | 运维事件订阅 |
| `/portal` | PortalSettings | 生成客户 Portal 免登录链接、失效会话，`?applicationId=` 预选应用 |
| `/domains` | CustomDomains | 自定义域名与证书状态 |
| `/tools` | Tools | 调试接收地址、数据保留清理、手动触发投递调度 |

以上页面均可按命名导出单独使用，属性与 `Webhook` 相同（至少传入 `baseUrl` 以便菜单与跳转正确）。

### Menu

模块分组菜单组件，基于 `components-core:Menu`。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 菜单项路径前缀 | string | `''` |

### getMenuItems

生成菜单项数据，供宿主自行渲染侧边栏。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| locale | 文案语言，`zh-CN` 或 `en-US` | string | `zh-CN` |
| formatMessage | 自定义文案函数，传入后忽略 `locale` | function | - |
| rootPath | 路径前缀；不传时 `path` 为相对模块根路径 | string | - |

返回值：`Array<{ key, icon, label, path?, children? }>`，分组项带 `children`，叶子项带 `path`。

### 枚举

| 导出名 | 值 |
| --- | --- |
| MESSAGE_STATUS | `pending`、`sending`、`success`、`failed`、`aborted` |
| ATTEMPT_STATUS | `pending`、`sending`、`success`、`failed`、`retrying` |
| ENDPOINT_STATUS | `active`、`paused`、`disabled` |
| RESOURCE_STATUS | `active`、`disabled` |
| DOMAIN_STATUS | `pending`、`verified`、`failed` |
| TLS_STATUS | `pending`、`issued`、`failed` |
| ENDPOINT_KIND | `http`、`fifo`、`polling`、`sink` |
| DOMAIN_SERVICES | `ingest`、`portal`、`catalog`、`polling`、`mcp` |
| INGEST_PROVIDERS | `github`、`stripe`、`clerk`、`shopify`、`slack`、`genericWebhook` |
| SINK_TYPES | `amazonS3`、`amazonSQS`、`snowflake`、`bigQuery`、`rabbitMQ`、`datadog`、`clickHouse`、`eventBridge`、`azureBlob`、`googleCloudStorage` |
| OPERATIONAL_EVENTS | `endpoint.disabled`、`endpoint.enabled`、`message.attempt.exhausted`、`message.created`、`message.delivered`、`application.created`、`application.removed` |

状态类枚举的每一项为 `{ type, labelId }`，`type` 取值 `default | processing | success | warning | error`。`getStatus(map, value, formatMessage)` 返回 `{ type, text }`，可直接用于表格 `status` 列。

### 接口分组

组件通过 `usePreset().apis` 调用以下分组，路径与 `@kne/fastify-webhook` 一致：

| 分组 | 用途 |
| --- | --- |
| webhookApplication | 应用增删改查 |
| webhookEndpoint | 端点增删改查、`setStatus`、`rotateSecret`、`test` |
| webhookMessage | 消息列表、详情、发送 |
| webhookAttempt | 投递记录、`resend`、`recoverFailed` |
| webhookEventType | 事件目录、`copy`、`importOpenApi`、`generateSdk` |
| webhookChannel | Channel 管理 |
| webhookIngest | `source` 增删改查、`rotateToken` |
| webhookInbox | 入站记录 |
| webhookStream | 事件流与 `sink` 子资源 |
| webhookPolling | 轮询端点列表、`credentials` |
| webhookOperational | 运维事件订阅 |
| webhookPortal | `access` 生成链接、`expireAll` 失效会话 |
| webhookDomain | 自定义域名 |
| webhookTransformation | 变换脚本 `get` / `save` / `test` |
| webhookPlay | 调试接收地址 `generate` / `configure` / `history` / `clear` |
| webhookRetention | `cleanup` |
| webhookScheduler | `tick` |
