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
| `/environments` | Environments | 环境创建 / 编辑 / 切换；侧栏 Select 持久化当前环境 |
| `/api-keys` | ApiKeys | 凭证中心：轮询 API Key 签发与入站令牌轮换（非平台管理 API Key） |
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
| webhookEnvironment | 环境 list / create / save |
| webhookTransformation | 变换脚本 `get` / `save` / `test` |
| webhookPlay | 调试接收地址 `generate` / `configure` / `history` / `clear` |
| webhookRetention | `cleanup` |
| webhookScheduler | `tick` |
