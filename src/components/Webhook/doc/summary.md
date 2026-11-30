Webhook 组件是面向平台方与开发者的 Webhook 管理后台，用来管理「把平台事件推送给客户」和「接收第三方事件」两条完整链路。对象模型参考 Svix 的分层设计：环境隔离资源，应用代表事件的业务归属，端点代表投递目标，消息是一次事件发送，投递记录（Attempt）是消息到某个端点的一次具体尝试。在此之上，组件补充了事件目录、Channel、入站接入、事件流与数据汇、轮询、客户自助 Portal、自定义域名以及调试运维工具，通过 `usePreset().apis` 中的 `webhook*` 分组与 `@kne/fastify-webhook` 后端对接。

#### 它解决什么问题

- **平台方**：定义事件契约，把事件发给正确的客户端点，观察每一条投递的结果，并在失败时恢复。
- **接入方 / 客户**：自助配置接收地址、订阅关心的事件、查看与重放历史消息；无法暴露公网地址时改用轮询拉取。
- **开发者**：用临时接收地址快速验证请求体与签名，用一次性凭证降低密钥泄露风险。

#### 核心对象

| 对象 | 意义 | 关键字段与关系 |
| --- | --- | --- |
| 环境 Environment | 资源隔离的顶层单元，对应 `region`；生产、预发、开发或不同地域各用一套 | 应用按 `environmentId` / `region` 归属；侧栏可切换当前环境，应用列表随之过滤；设置页可创建与编辑 |
| 应用 Application | 事件的业务归属方，通常一个客户一个应用，对应 Svix 的 Consumer Application | `uid` 填自有客户 ID，接口中可与 `id` 互换；`throttleRate` 限制每秒投递数，留空不限；下属端点、消息、Channel、轮询端点 |
| 端点 Endpoint | 出站 Webhook 的接收地址与订阅配置，一个应用可有多个端点 | `url` 要求公网 HTTPS；`kind` 区分 http、fifo、polling、sink；`eventTypes` 留空表示订阅全部事件；`channels` 用于更细的分流；`status` 为 active、paused 或 disabled；`secret` 是签名密钥，`throttleRate` 留空时跟随应用；一个端点对应一个变换脚本和多条投递记录 |
| 事件类型 EventType | 事件的契约与标识，决定消息的 `type` 和端点可订阅的事件 | 名称建议「资源.动作」且创建后不可改；含 JSON Schema、示例、`featureFlags`（仅持有对应标签的 Portal 可见）和状态；可由 OpenAPI 的 `webhooks` 段导入，并可生成 TypeScript 类型定义 |
| Channel | 比事件类型更细的路由标签 | 消息指定 Channel，端点订阅 Channel，用于按业务维度分流同一事件 |
| 消息 Message | 一次业务事件的发送记录，也就是「已经发出的 Webhook」 | 含 `applicationId`、`type`、`eventId`（业务事件 ID，可用于幂等检索）、`channels`、`payload`（`{ type, data }`）与 `status`；一条消息对每个匹配端点产生一条投递记录 |
| 投递记录 Attempt | 消息投递到某个端点的一次尝试，是排障的基本单位 | 含 `status`、`responseStatus`（HTTP 响应码）、`duration`、`retryCount`；接收方须在合理时间内返回 2xx 才算成功，否则按重试策略重试 |
| 变换脚本 Transformation | 端点级的投递前改写逻辑 | `handler(webhook)` 可改写 method、url、payload，或置 `webhook.cancel = true` 跳过本次投递；支持启用、保存与试运行 |
| 接入来源 IngestSource / 入站记录 Inbox | 接收第三方 Webhook 的入口与结果 | 来源含服务商类型与带 token 的 `ingestUrl`，令牌轮换后旧地址失效；Inbox 为只读记录，含 `webhookId`、事件类型、来源、接收时间与 payload |
| 事件流 Stream / 数据汇 Sink | 把事件批量转发到外部系统 | 一个事件流下可建多个数据汇，支持 Amazon S3 / SQS、Snowflake、BigQuery、RabbitMQ、Datadog、ClickHouse、EventBridge、Azure Blob、Google Cloud Storage 等，配置批次大小、最长等待与连接配置 |
| 轮询端点 PollingEndpoint | 客户无法暴露公网地址时，改为主动拉取事件 | 复用端点模型，`kind` 固定为 polling；签发凭证时一次性返回拉取地址与 API Key；亦可在「凭证中心」统一签发 |
| 凭证中心 | 运营侧统一凭证入口 | 轮询 API Key 签发与入站令牌轮换（**不是**调用平台的管理 API Key）；明文仅展示一次 |
| 运维订阅 OperationalSubscription | 把平台级事件推送到运维系统 | 订阅 `message.attempt.exhausted`、`endpoint.disabled` 等运维事件，不挂具体应用 |
| 自定义域名 CustomDomain | 把 ingest、portal、catalog、polling、mcp 等服务挂到自有域名 | 填域名后复制 CNAME 记录值到 DNS，跟踪 DNS 验证状态与 TLS 证书状态 |
| Portal 会话 / 调试 Token | 运行时生成的临时凭证 | Portal 链接带 `applicationId`、`featureFlags`、`sessionId` 与落地页，可按需失效；调试 Token 对应一个临时接收地址，可配置固定响应码、随机失败率与回显 |

最核心的一条链路是「应用 → 端点（订阅事件类型与 Channel）← 消息 → 投递记录」：消息按 `applicationId` 和订阅规则匹配端点，匹配到几个端点就产生几条投递记录；没有匹配端点时消息只被保存，不实际投递。失败投递会重试，重试耗尽后消息标记为失败，并可通过运维订阅通知外部系统。

#### 使用流程

1. **准备事件契约**：在事件目录创建事件类型（名称、显示名、分组、Schema、示例、可见性标签），或从 OpenAPI 文档导入；需要给客户类型提示时点「类型定义」生成 TypeScript 接口。
2. **建立应用与接收端**：在应用页创建应用（名称、外部 ID、限流），再创建端点，填写公网 HTTPS 地址、订阅事件（留空为全部）、Channel 与限流；也可从应用行操作直接跳到端点并预置应用筛选。
3. **让客户自助接管**：在 Portal 设置选择应用、可见性标签与会话 ID，生成免登录链接发给客户；客户可自行增删端点、查看投递日志、发送测试事件，需要收回时用「失效会话」。
4. **发送与观察**：在消息页发送消息（应用、事件类型、事件 ID、payload），或在端点详情点「发送测试」；概览页查看投递成功率、失败消息与需要关注的端点，再进入端点 / 消息详情查看响应码、耗时与投递结果分布。
5. **失败处理**：在投递记录中单条「重放」，或在消息列表「恢复失败投递」（最近 24 小时）；调试时先把端点指向调试与运维页生成的临时地址，配置固定响应码或随机失败率来验证重试与告警，再从「收到的请求」查看请求头与请求体。
6. **入站接收**（与出站独立）：在接入来源创建来源，拿到带 token 的接入地址并填到第三方后台；令牌泄露时轮换并在第三方更新；推送后到入站记录查看只读内容与 payload。
7. **扩展分发与特殊网络**：需要把事件批量送入数仓或队列时创建事件流并添加数据汇；客户不能暴露公网地址时创建轮询端点并签发凭证；需要使用自有域名时在自定义域名页配置 CNAME 与证书。

#### 主要功能

- **投递管理**：应用、端点、Channel、事件类型的增删改查与启停；端点订阅、限流、签名密钥轮换与测试发送。
- **可观测与排障**：仪表盘指标与状态分布，端点 / 消息详情页，逐条投递记录（响应码、耗时、重试次数），单条重放与批量恢复。
- **事件契约治理**：事件目录、JSON Schema 与示例、OpenAPI 导入、事件复制、TypeScript 类型定义生成、按 `featureFlags` 控制可见性。
- **安全与凭证**：端点签名密钥（界面提供复制与轮换，签名校验由接收方按 `webhook-signature` 请求头实现），入站令牌与轮询凭证同样一次性展示，Portal 会话可按应用或会话 ID 失效。
- **入站与扩展分发**：接入来源与只读 Inbox，事件流 + 多类型数据汇，轮询端点，运维事件订阅。
- **自助与品牌**：客户 Portal 链接生成、落地页跳转、能力说明，自定义域名及 DNS / TLS 状态。
- **调试与运维**：临时接收地址与响应行为配置、请求历史查看，数据保留清理与手动触发投递调度。

#### 配套包（1.0.0）

本管理后台对接 `@kne/fastify-webhook@1.0.0` 全量引擎。相关客户端与内网转发包：

| 包 | 版本 | 用途 |
| --- | --- | --- |
| [`@kne/fastify-webhook`](https://github.com/kne-union/fastify-webhook) | 1.0.0 | Fastify 引擎：应用/端点/投递/Ingest/Stream/Polling/Portal/Play |
| [`@kne/webhook-sdk`](https://github.com/kne-union/webhook-sdk) | 1.0.0 | JS/TS SDK：管理 API、发送 API、Standard Webhooks 验签与类型生成（浏览器可用） |
| [`@kne/webhook-bridge`](https://github.com/kne-union/webhook-bridge) | 1.0.0 | 内网转发：Polling 拉取后转发到本机 HTTP / Kafka REST / RabbitMQ Management / `@kne/fastify-mq` |

无法暴露公网 URL 时：在管理台创建轮询端点并签发凭证 → 本机运行 `webhook-bridge`（或同进程注入 `publish`）→ 写入本机 `@kne/fastify-mq` 或内网 HTTP。接收方验签与发送请使用 `@kne/webhook-sdk`。
