## Task 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数，接收任务数据返回按钮组件|(data) => ReactNode|-|

## MyTask 子组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数|(data) => ReactNode|-|

URL 带 `?id=<任务ID>` 进入时，首屏只按该任务 ID 筛选（不再默认「待执行」），参数读取后从 URL 移除。

## AllTask 子组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数|(data) => ReactNode|-|

## ScheduleTask 子组件

展示 `@kne/fastify-task` 当前生效的周期计划（`apis.task.schedules`，即 `GET {prefix}/task/schedules`），每个目标（如项目）一行。菜单顺序：数据面板 → 全部任务 → 我的任务 → 周期任务，路由为 `{baseUrl}/task/schedule`。

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|pageProps|透传给 TablePage 的 page 配置|object|-|

|列|字段|说明|
|  ---  | ---  | --- |
|执行计划|schedule|标题，如「每3小时执行」「每2天 09:00执行」；能对上间隔的 cron（如 `*/5 * * * *`）显示「每5分钟执行」，其余 cron 显示「按计划执行（表达式）」|
|目标名称|name|周期计划所属目标的名称，如项目名|
|状态|status|运行中 / 已暂停 / 已结束 / 未启动（当前服务进程定时器未启动）|
|上次结果|lastRun.status|最近一次执行结果：成功 / 失败|
|下次执行|nextRunAt|下次执行时间，定时器未启动时为空|
|上次执行|lastRun.completedAt|最近一次执行完成时间，未执行过为空|
|结束时间|endAt|周期结束时间，无结束时间为空|
|操作|-|运行中、未启动可「暂停」；已暂停可「启动」；已结束没有操作。整个任务类型被暂停时，目标行显示已暂停，需在任务声明那一行启动|

「下次执行」「上次执行」「结束时间」三列可排序（默认按下次执行升序，空值排最后）。搜索框按目标名称模糊匹配；筛选项：上次结果（成功 / 失败 / 未执行）、状态（运行中 / 已暂停 / 已结束 / 未启动）、下次执行时间区间。筛选与排序以 `filter` / `sort` 参数交给 `apis.task.schedules`，由 `@kne/fastify-task` 的 `GET {prefix}/schedules` 处理。

卡片视图（及移动端）每个周期计划一张卡片：标题为执行计划，右上角为状态，副标题为目标名称，字段为上次结果、下次执行、上次执行、结束时间，底部为暂停 / 启动操作。

暂停：不再为该目标按周期生成新任务，已生成的任务照常执行；启动：恢复生成并立即补建下一次任务。分别调用 `apis.task.pauseSchedule` / `apis.task.resumeSchedule`（`POST {prefix}/task/schedules/pause`、`/resume`，body 为 `{ type, targetType, targetId }`），需 `@kne/fastify-task` ≥ 3.1.0。

## Actions 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象|object|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数|(data) => ReactNode|-|
|onSuccess|操作成功后的回调函数|() => void|-|
|type|按钮类型|'default' \| 'primary' \| 'link'|'default'|
|moreType|更多按钮的类型|'default' \| 'primary' \| 'link'|'link'|
|itemClassName|按钮项的自定义类名|string|-|
|children|自定义渲染函数，接收操作列表|({ list }) => ReactNode|-|

操作列始终包含「查看日志」：点击时按当前任务 id 请求 `apis.task.logs`（`GET {prefix}/task/logs?taskId=`，需 `@kne/fastify-task` ≥ 3.1.0），新的在前，无日志时显示「暂无数据」。不再读取 `task.options.logs`，旧版本写在 `options.logs` 里的历史日志不显示。

## CancelTask 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象|object|-|
|onSuccess|取消成功后的回调函数|() => void|-|

## RetryTask 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|单个任务数据对象（单个重试时使用）|object|-|
|taskIds|任务ID数组（批量重试时使用）|number[]|-|
|onSuccess|重试成功后的回调函数|() => void|-|

## ErrorDetail 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象，使用其中的 id|object|-|

点击时按 id 请求 `apis.task.detail`（`GET {prefix}/task/detail?id=`，需 `@kne/fastify-task` ≥ 3.1.0），弹窗展示输入参数和 `error`。列表接口不返回 `error`，不读取列表行里的数据。

## ResultDetail 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象，使用其中的 id|object|-|

点击时按 id 请求 `apis.task.detail`，弹窗展示输入参数和 `output`。列表接口不返回 `output`。

## getColumns 函数

|参数名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|formatMessage|国际化格式化函数|(descriptor) => string|-|

返回值：TablePage 的 columns 配置数组

表格不单独展示执行周期列。卡片视图在状态旁显示周期标签：读取任务 `options.schedule`（`@kne/fastify-task` 声明式周期任务：任务声明配置 `schedule` + `query`，每个节拍为 `query` 返回的条目创建一条任务，并把周期规则写入 `options.schedule`），显示「每3小时 / 每天 / 每季度 / 按计划执行」等标签，hover 展示执行规则（按天及以上带发送时间）、时区、本轮节拍、下次执行、结束时间（未设置显示「无结束时间」）。非周期任务不显示标签。

|options 字段|说明|
|  ---  | ---  |
|schedule.every + schedule.unit|间隔模式，unit 为 minute / hour / day / week / month / quarter / year|
|schedule.cron|cron 模式；能对上分钟 / 小时 / 每天定点的表达式按间隔文案显示，其余标签显示「按计划执行」，hover 显示表达式|
|schedule.sendAt|可选，按天及以上周期的发送时间，如 `09:00`|
|schedule.timezone|可选，时区|
|schedule.nextRunAt|可选，下次执行时间|
|schedule.endAt|可选，结束时间|
|scheduledAt|本条任务对应的节拍时间|

## enums 枚举

### taskStatus

任务状态枚举，包含以下值：
- pending: 待执行
- running: 执行中
- waiting: 等待操作
- success: 成功
- failed: 失败
- canceled: 取消

---

## 任务统计 HTTP

**路径**：`GET /api/v1/task/statistics`（与 `apis.task.statistics.getOverview` 对应）

**Query**

| 参数 | 说明 |
| --- | --- |
| `range` | 历史区间：`7d` \| `1m` \| `3m` \| `1y` |
| `timezone` | 浏览器 IANA 时区（如 `Asia/Shanghai`），与后端按日历日聚合的划界一致 |

**响应**（节选，以实际后端为准）

| 字段 | 说明 |
| --- | --- |
| `recentTrend` / `recentTrendByType` / `recentTrendByStatus` | 历史趋势 |
| `durationTrend` | 耗时趋势 |
| `hourlyCompletionTrend` | 历史「每小时趋势」：`date`、`hour`、`type`、`totalCompleted` 及按状态拆分字段等 |
| `byStatus` / `byType` / `byRunnerType` | 聚合计数 |

---

## 任务实时统计 SSE

**路径**：`GET /api/v1/task/statistics/sse`（与 `apis.task.statistics.sse` 对应）

**客户端**：使用 `EventSource` 拉流；前端会在 URL 上追加 query（见 `useRealtimeStatisticsSSE`）：

| 参数 | 说明 |
| --- | --- |
| `interval` | 推送间隔（秒），如 `5` |
| `token` | 鉴权，如 `X-User-Token` |
| `timezone` | IANA 时区，与「今日」、当日完成数划界一致 |

**每条事件的 `data`**

为 JSON 字符串，解析后为对象（或 `{ "data": { ... } }`，前端会解包）。对象内为**增量或全量**字段均可；前端对 SSE 负载做浅合并。

### 看板「手动执行任务」指标（须与实现对齐）

前端见 `Dashboard/RealtimeSection.js`：「等待操作」用 `pickNonNegativeInt` 读取 `waiting` 相关字段；「当日完成」**仅**读取 **`completedToday.manual`**。未下发时显示 `0`。

| 指标 | 含义 | 字段 |
| --- | --- | --- |
| 手动 · 当前为 **waiting**（等待操作）的任务数 | 快照：当前处于 `waiting` 状态且 `runnerType === manual` 的任务数量 | **`waitingByRunnerType.manual`**，或 **`runnerTypeStats.manual.waiting`** |
| 系统 · 同上 | `runnerType === system` | **`waitingByRunnerType.system`**，或 **`runnerTypeStats.system.waiting`** |
| 手动 · **当日完成**任务数 | 完成时间落在「当日」（由后端按 `timezone` 划界）的手动任务数 | **`completedToday.manual`**（顶层字段，与 `waitingByRunnerType` 并列） |
| 系统 · 当日完成 | 同上 | **`completedToday.system`** |

（不再使用 `todayCompletedByRunnerType`、`runnerTypeStats.*.completedToday`、`todayCompleted`、`executedToday` 等别名。）

### 其它常用 SSE 字段（节选）

| 字段 | 说明 |
| --- | --- |
| `date` | 服务端「今日」日期（YYYY-MM-DD，可与 timezone 对齐校验） |
| `totalTasks` | 今日任务量等总览 |
| `byStatus` | 各状态计数（含 `waiting`，与 `pending` 不同） |
| `byType` / `byRunnerType` | 按类型 / 按执行方式聚合 |
| `hourlyTrend` / `hourlyTrendByStatus` / `hourlyTrendByType` | 今日按小时序列 |
| `completedToday` | **当日完成**按 `manual` / `system` 分组（顶层对象，与 `waitingByRunnerType` 并列） |
| `pendingByRunnerType` | **pending（待执行）** 按 `manual` / `system` 分组；与看板「手动等待操作数」（`waiting`）无关 |
| `runnerTypeStats` | 可按 runner 扩展；看板「手动等待操作数」仅读 **`waiting` / `waitingCount`**；**`executed`** 勿用作「当日完成」（当日完成仅 **`completedToday`**） |
| `todayDuration` | 今日耗时统计（均值等） |
