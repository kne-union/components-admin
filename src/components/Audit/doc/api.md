### Audit

远程模块 `components-admin:Audit`，内部用子路由组织全部页面，每个页面左侧带菜单。

#### 属性说明

| 属性名         | 说明                                                     | 类型      | 默认值   |
| -------------- | -------------------------------------------------------- | --------- | -------- |
| baseUrl        | 模块挂载的基础路由，菜单与页面跳转都基于它拼接           | string    | `''`     |
| pageProps      | 透传给每个页面的 `components-core:Layout@Page`           | object    | `{}`     |
| publicEndpoint | 接入示例里展示的审计接口完整地址，见下文「独立审计中心」 | string    | 自动推断 |
| children       | 未匹配子路由时渲染的内容                                 | ReactNode | -        |
| ...props       | 其余属性同样透传给每个页面                               | object    | -        |

#### 页面路由

| 路径                         | 页面          | 说明                                                                                       |
| ---------------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `{baseUrl}`                  | Overview      | 运行概览与需要关注的问题，支持 `app`、`env` 筛选                                           |
| `/traffic`                   | Traffic       | 流量分析，支持 `app`、`env` 筛选                                                           |
| `/search`                    | Search        | 排障检索，`?q=` 自动识别 ID 类型；`?actorId=`、`?visitorId=` 或 `?bizId=` 直接展开相关记录 |
| `/search/session?sessionId=` | SessionDetail | 会话信息与时间线，可加 `&kind=event\|api_call\|action`                                     |
| `/search/trace?traceId=`     | TraceDetail   | 同一链路下的接口调用、前端事件与操作审计                                                   |
| `/actions`                   | Actions       | 操作审计记录                                                                               |
| `/actions/detail?id=`        | ActionDetail  | 操作详情，含变更前后对比                                                                   |
| `/events`                    | Events        | 前端事件记录                                                                               |
| `/events/detail?id=`         | EventDetail   | 事件详情，含错误信息与堆栈                                                                 |
| `/api-calls`                 | ApiCalls      | 接口调用记录，`outcome=failed` 表示全部非成功结果                                          |
| `/api-calls/detail?id=`      | ApiCallDetail | 调用详情，请求与响应内容点击后加载                                                         |
| `/apps`                      | Apps          | 接入应用管理，仅中心模式可用                                                               |
| `/apps/detail?app=`          | AppDetail     | 应用详情：用量、密钥、采集端实例与接入示例                                                 |
| `/settings`                  | Settings      | `?tab=` 可选 `status`、`rules`、`retention`、`privacy`                                     |

以上页面均可按命名导出单独使用，属性为 `baseUrl`、`pageProps` 与 `publicEndpoint`。单独使用时请把跳转目标挂在相同的相对路径上。主组件传入 `pageProps.menu` 时用宿主菜单替换自带菜单，宿主菜单项可借助 `getMenuItems({ locale, rootPath, center })` 生成。

#### URL 参数

| 参数      | 说明                                                           | 类型   | 默认值 |
| --------- | -------------------------------------------------------------- | ------ | ------ |
| range     | 相对时间：`1h`、`24h`、`7d`、`30d`；概览与流量分析另支持 `90d` | string | `24h`  |
| from / to | 自定义时间范围，毫秒时间戳，需同时提供，优先于 `range`         | number | -      |
| 其他      | 记录页支持的筛选字段与后端列表接口一致                         | string | -      |

#### 独立审计中心

模块加载时静默请求 `apis.audit.app.list`。仅当返回 `center: true` 时启用下列能力；未配置、接口不存在、请求失败或 `center` 为 `false` 时保持普通模式。探测请求带 `showError: false`，宿主 ajax 应据此跳过错误提示。

- 菜单新增「接入应用」。
- 三类记录、排障检索和链路详情需指定应用，选择写入 URL 的 `app` 并记在 `localStorage`，默认取第一个应用。
- 概览与流量分析可不选应用，查看全部应用的汇总；删除用户数据时需选择应用。
- `publicEndpoint` 为采集端访问的地址，如 `https://audit.example.com/api/v1/audit`。未传时取 `window.location.origin`、`window.runtimeApiUrl`（没有则用 `window.runtimePublicUrl` 的挂载前缀）和接口前缀拼接。

### Menu

模块菜单组件，基于 `components-core:Menu`。

| 属性名  | 说明                     | 类型    | 默认值   |
| ------- | ------------------------ | ------- | -------- |
| baseUrl | 菜单项路径前缀           | string  | `''`     |
| center  | 是否显示「接入应用」菜单 | boolean | 自动探测 |

### getMenuItems

生成菜单项数据，返回 `Array<{ key, icon, label, path }>`，供宿主自行渲染侧边栏。

| 参数          | 说明                                     | 类型     | 默认值  |
| ------------- | ---------------------------------------- | -------- | ------- |
| locale        | 文案语言，`zh-CN` 或 `en-US`             | string   | `zh-CN` |
| formatMessage | 自定义文案函数，传入后忽略 `locale`      | function | -       |
| center        | 为 `true` 时包含「接入应用」菜单项       | boolean  | `false` |
| rootPath      | 路径前缀；不传时 `path` 为相对模块根路径 | string   | -       |

### 接口分组

组件读取 `usePreset().apis.audit`，由 `components-admin:Apis` 生成，默认前缀 `/api/v1/audit`。

| 分组                     | 用途                                                       |
| ------------------------ | ---------------------------------------------------------- |
| overview / traffic       | 概览与流量分析                                             |
| action / event / apiCall | 列表与详情，`apiCall.body` 读取请求与响应内容              |
| session / trace          | 会话列表、详情、时间线与链路详情                           |
| export                   | 导出 CSV                                                   |
| setting                  | 读取与保存运行时配置                                       |
| app                      | 接入应用的列表、创建、保存与删除，`app.key` 管理服务端密钥 |
| privacy.remove           | 按用户或访客删除数据；不提供该接口时隐藏入口               |
