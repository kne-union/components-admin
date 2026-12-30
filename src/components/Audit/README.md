# Audit

### 概述

Audit 是面向超级管理员的审计与可观测后台，对接 `@kne/fastify-audit`，把访问流量、操作审计、前端事件、接口调用和服务端日志集中在一个模块里查看，并提供问题聚合与告警。

#### 核心特性

- **运行概览**：自动列出需要关注的问题，展示正在触发的告警、高频错误，以及错误率、耗时与前端错误的环比和趋势，每项指标都能下钻到对应记录。
- **流量分析**：PV、UV、会话与访问深度，热门页面和设备、语言、系统语言、地区、来源构成，支持按应用、环境与时间筛选。
- **排障检索**：粘贴任意 ID 自动识别类型并打开对应内容；没有 ID 时可从接口报错、页面异常等现象开始。链路以瀑布图展示，并指出优先排查的记录。
- **记录查询**：操作、事件、调用与日志都支持筛选、翻页和 CSV 导出。前端事件与服务端日志可在表格和终端视图之间切换，独立详情页串联变更对比、错误堆栈、接口内容、上下文日志与同链路的前后记录。
- **问题聚合与告警**：同类前端错误合并为一个问题，可批量标记状态并还原堆栈；接口性能按路由给出分位耗时，告警规则可自定义阈值并发送通知。
- **独立审计中心**：后端以中心模式运行时，可管理接入应用、密钥与采集端实例，并按应用切换查看数据。
- **运行配置**：按运行状态、采集规则、保留与容量、数据删除分区，开关即时保存，高风险操作需要确认；Source Map 按版本列出缺失文件并支持整个构建目录批量上传，删除用户数据前先查找并确认影响范围。

#### 适用场景

排查某个用户遇到的报错，跟踪上线后新增或复发的错误，定位变慢的接口，追溯关键操作由谁在何时执行，观察站点基础流量。

#### 技术亮点

筛选条件与时间范围写入 URL，链接可直接分享。上报内容一律按纯文本渲染。已内置到 `AdminLayout`「平台管理」左栏，由 `setting.auditEnabled` 控制并懒加载，也可单独挂载。新增的排障功能按后端声明自动显示，兼容旧版后端。支持中英文和移动端。


### 示例(全屏)

#### 示例代码

- 完整模块(全屏)
- 左侧菜单 + 子路由：概览、流量分析、接口性能、排障检索、错误问题、操作审计、前端事件、接口调用、服务端日志、告警与设置。
- _Audit(@components/Audit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: Audit } = _Audit;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes } = reactRouterDom;

const baseUrl = '/Audit/audit';

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<Audit baseUrl={baseUrl} pageProps={{ menuFixed: false }} />} />
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 排障与告警(全屏)
- 从一条告警出发，查看相关规则、还原错误堆栈、定位慢接口和外部依赖、检索错误日志，并管理 Source Map。
- _Audit(@components/Audit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: Audit } = _Audit;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useNavigate } = reactRouterDom;
const { Button, Flex } = antd;

const baseUrl = '/Audit/troubleshoot';
const scenes = [
  { label: '触发中的告警', url: '/alerts/detail?id=alert1-0' },
  { label: '告警规则', url: '/alerts?view=rules' },
  { label: '还原后的堆栈', url: '/issues/detail?id=issue1' },
  { label: '最慢的接口', url: '/api-stats?sort=p95' },
  { label: '外部依赖', url: '/api-stats?direction=outbound' },
  { label: '错误日志', url: '/logs?level=error,fatal' },
  { label: 'Source Map', url: '/settings?tab=sourcemap' }
];

const SceneSwitcher = () => {
  const navigate = useNavigate();
  return (
    <Flex gap={8} wrap="wrap" style={{ marginBottom: 16 }}>
      {scenes.map(scene => (
        <Button key={scene.url} onClick={() => navigate(&#96;${baseUrl}${scene.url}&#96;)}>
          {scene.label}
        </Button>
      ))}
    </Flex>
  );
};

const TroubleshootExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SceneSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<Audit baseUrl={baseUrl} pageProps={{ menuFixed: false }} />} />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}${scenes[0].url}&#96;} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<TroubleshootExample />);

```

- 独立审计中心(全屏)
- 后端启用独立审计中心时，新增接入应用管理，可查看接入示例、轮换服务端密钥并检查采集端心跳；记录查询与排障按应用切换。
- _Audit(@components/Audit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: Audit } = _Audit;
const { auditCenterPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes } = reactRouterDom;

const baseUrl = '/Audit/center';

const CenterExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={auditCenterPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path={&#96;${baseUrl}/*&#96;}
            element={<Audit baseUrl={baseUrl} publicEndpoint="https://audit.example.com/api/v1/audit" pageProps={{ menuFixed: false }} />}
          />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}/apps&#96;} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<CenterExample />);

```

- 单独挂载页面(全屏)
- 宿主自行组织路由，通过 URL 参数直达指定用户的记录、会话时间线、链路详情、错误问题、告警等页面。
- _Audit(@components/Audit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const {
  Overview,
  Traffic,
  Search,
  SessionDetail,
  TraceDetail,
  Actions,
  ActionDetail,
  Events,
  EventDetail,
  ApiCalls,
  ApiCallDetail,
  ApiStats,
  Issues,
  IssueDetail,
  Logs,
  LogDetail,
  Alerts,
  AlertDetail,
  Settings
} = _Audit;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useLocation, useNavigate } = reactRouterDom;
const { Select } = antd;

const baseUrl = '/Audit/console';
const pages = [
  { label: '概览', path: '', Page: Overview },
  { label: '流量分析', path: '/traffic', Page: Traffic },
  { label: '排障检索', path: '/search', query: '?q=u_10488&range=7d', Page: Search },
  { label: '会话详情', path: '/search/session', query: '?sessionId=5e000000000000000000000000000004', Page: SessionDetail },
  { label: '链路详情', path: '/search/trace', query: '?traceId=7c000000000000000000000000000004', Page: TraceDetail },
  { label: '错误问题', path: '/issues', Page: Issues },
  { label: '问题详情', path: '/issues/detail', query: '?id=issue1', Page: IssueDetail },
  { label: '接口性能', path: '/api-stats', query: '?sort=p95', Page: ApiStats },
  { label: '服务端日志', path: '/logs', query: '?level=warn,error,fatal', Page: Logs },
  { label: '告警记录', path: '/alerts', Page: Alerts },
  { label: '告警详情', path: '/alerts/detail', query: '?id=alert1-0', Page: AlertDetail },
  { label: '操作审计', path: '/actions', Page: Actions },
  { label: '前端事件', path: '/events', query: '?type=error', Page: Events },
  { label: '接口调用', path: '/api-calls', Page: ApiCalls },
  { label: '设置', path: '/settings', Page: Settings }
];
// 由列表进入的详情页，路径需与列表保持相对关系
const detailPages = [
  { path: '/actions/detail', Page: ActionDetail },
  { path: '/events/detail', Page: EventDetail },
  { path: '/api-calls/detail', Page: ApiCallDetail },
  { path: '/logs/detail', Page: LogDetail }
];
const urlOf = page => &#96;${baseUrl}${page.path}${page.query || ''}&#96;;

const PageSwitcher = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = pages.find(page => &#96;${baseUrl}${page.path}&#96; === pathname) || pages[0];
  return (
    <Select
      style={{ width: 200, marginBottom: 16 }}
      value={urlOf(current)}
      options={pages.map(page => ({ label: page.label, value: urlOf(page) }))}
      onChange={navigate}
    />
  );
};

const StandaloneExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <PageSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          {[...pages, ...detailPages].map(({ path, Page }) => (
            <Route key={path} path={&#96;${baseUrl}${path}&#96;} element={<Page baseUrl={baseUrl} />} />
          ))}
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<StandaloneExample />);

```

- 接入宿主菜单
- 使用 getMenuItems 生成菜单项，交给宿主后台自己的侧边栏渲染，支持中英文，可按后端 features 显示排障菜单。
- _Audit(@components/Audit),antd(antd)

```jsx
const { getMenuItems } = _Audit;
const { Card, Flex, Menu, Typography } = antd;
const { useState } = React;

const MenuExample = () => {
  const [locale, setLocale] = useState('zh-CN');
  const [extended, setExtended] = useState(false);
  // 取自 apis.audit.app.list 返回的 features，旧版后端没有该字段
  const features = extended ? ['logs', 'issues', 'sourcemap', 'apiStats', 'alerts'] : [];
  const items = getMenuItems({ locale, rootPath: '/console/audit', features });
  const toAntdItems = list =>
    list.map(item =>
      item.children
        ? { key: item.key, icon: item.icon, label: item.label, children: toAntdItems(item.children) }
        : { key: item.path, icon: item.icon, label: item.label }
    );
  return (
    <Flex gap={16} wrap="wrap" align="flex-start">
      <Card size="small" title="宿主后台侧边栏" style={{ width: 260 }}>
        <Menu mode="inline" items={toAntdItems(items)} style={{ borderInlineEnd: 'none' }} />
      </Card>
      <Flex vertical gap={8}>
        <Typography.Text>切换语言：</Typography.Text>
        <Flex gap={8}>
          <Typography.Link onClick={() => setLocale('zh-CN')}>中文</Typography.Link>
          <Typography.Link onClick={() => setLocale('en-US')}>English</Typography.Link>
        </Flex>
        <Typography.Text>后端能力：</Typography.Text>
        <Flex gap={8}>
          <Typography.Link onClick={() => setExtended(false)}>基础功能</Typography.Link>
          <Typography.Link onClick={() => setExtended(true)}>包含排障功能</Typography.Link>
        </Flex>
        <Typography.Text type="secondary">菜单 key 即页面路径，可直接交给宿主路由跳转</Typography.Text>
      </Flex>
    </Flex>
  );
};

render(<MenuExample />);

```

### API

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

| 路径                         | 页面          | 说明                                                                                                 |
| ---------------------------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| `{baseUrl}`                  | Overview      | 运行概览、需要关注的问题、触发中的告警与高频错误，支持 `app`、`env` 筛选                             |
| `/traffic`                   | Traffic       | 流量分析，支持 `app`、`env` 筛选                                                                     |
| `/api-stats`                 | ApiStats      | 接口性能，支持 `app`、`env`、`route`（格式为 `GET /path`）、`direction`、`sort`，可下钻到调用记录    |
| `/search`                    | Search        | 排障检索，`?q=` 自动识别 ID 类型；`?actorId=`、`?visitorId=` 或 `?bizId=` 直接展开相关记录           |
| `/search/session?sessionId=` | SessionDetail | 会话信息与时间线，可加 `&kind=event\|api_call\|action`                                               |
| `/search/trace?traceId=`     | TraceDetail   | 同一链路下的接口调用、前端事件与操作审计，日志点击后加载；没有其他记录时按 `&at=` 指定的时间查找日志 |
| `/actions`                   | Actions       | 操作审计记录                                                                                         |
| `/actions/detail?id=`        | ActionDetail  | 操作详情，含变更前后对比                                                                             |
| `/events`                    | Events        | 前端事件记录，可切换表格与终端视图                                                                   |
| `/events/detail?id=`         | EventDetail   | 事件详情，含错误信息与堆栈，可跳到所属问题                                                           |
| `/issues`                    | Issues        | 按相同原因聚合的前端错误，支持 `keyword`、`status`、`regression`、`sort` 等筛选，可批量修改状态      |
| `/issues/detail?id=`         | IssueDetail   | 问题详情：趋势、分布、还原前后的堆栈与最近事件                                                       |
| `/api-calls`                 | ApiCalls      | 接口调用记录，`outcome=failed` 表示全部非成功结果，`direction` 区分入站与出站                        |
| `/api-calls/detail?id=`      | ApiCallDetail | 调用详情，请求与响应内容点击后加载                                                                   |
| `/logs`                      | Logs          | 服务端日志，可切换表格与终端视图；`level` 可用逗号多选；`match=substring` 时最多查询 1 小时          |
| `/logs/detail?id=`           | LogDetail     | 日志详情与同一实例的上下文日志                                                                       |
| `/alerts`                    | Alerts        | 告警记录；`?view=rules` 为告警规则，再加 `&create={type}&target=` 会直接打开新建表单                 |
| `/alerts/detail?id=`         | AlertDetail   | 告警详情、通知结果与排查入口                                                                         |
| `/apps`                      | Apps          | 接入应用管理，仅中心模式可用                                                                         |
| `/apps/detail?app=`          | AppDetail     | 应用详情：用量、密钥、采集端实例与接入示例                                                           |
| `/settings`                  | Settings      | `?tab=` 可选 `status`、`rules`、`retention`、`sourcemap`、`privacy`                                  |

以上页面均可按命名导出单独使用，属性为 `baseUrl`、`pageProps` 与 `publicEndpoint`。单独使用时请把跳转目标挂在相同的相对路径上。主组件传入 `pageProps.menu` 时用宿主菜单替换自带菜单，宿主菜单项可借助 `getMenuItems({ locale, rootPath, center, features })` 生成。

#### URL 参数

| 参数      | 说明                                                                 | 类型   | 默认值                  |
| --------- | -------------------------------------------------------------------- | ------ | ----------------------- |
| range     | 相对时间：`1h`、`24h`、`7d`、`30d`；统计类页面与告警记录另支持 `90d` | string | `24h`，告警记录为 `30d` |
| from / to | 自定义时间范围，毫秒时间戳，需同时提供，优先于 `range`               | number | -                       |
| 其他      | 记录页支持的筛选字段与后端列表接口一致                               | string | -                       |

#### 独立审计中心

模块加载时静默请求 `apis.audit.app.list`。仅当返回 `center: true` 时启用下列能力；未配置、接口不存在或 `center` 为 `false` 时保持普通模式。探测失败时页面提示重试，不会按普通模式继续请求。探测请求带 `showError: false`，宿主 ajax 应据此跳过错误提示。

- 菜单新增「接入应用」。
- 概览、流量分析、接口性能、告警、设置，以及各类记录、错误问题、Source Map、排障检索和链路详情需指定应用。选择写入 URL 的 `app` 并记在 `localStorage`，默认取第一个应用。
- 删除用户数据和新建告警规则时需选择应用。
- `publicEndpoint` 为采集端访问的地址，如 `https://audit.example.com/api/v1/audit`。未传时取 `window.location.origin`、`window.runtimeApiUrl`（没有则用 `window.runtimePublicUrl` 的挂载前缀）和接口前缀拼接。

#### 排障功能

同一次探测还读取返回的 `features`，只有其中声明的功能才会出现；没有该字段或请求失败时全部隐藏，直接访问对应路由会显示未启用提示。

| features    | 功能                                                        |
| ----------- | ----------------------------------------------------------- |
| `logs`      | 服务端日志，以及链路详情中的日志                            |
| `issues`    | 错误问题、概览中的高频错误，以及事件的 `issueId` 筛选和跳转 |
| `apiStats`  | 接口性能，以及接口调用的 `direction` 筛选                   |
| `alerts`    | 告警规则与记录、概览中的告警，以及接口性能页的新建告警入口  |
| `sourcemap` | 设置页的 Source Map 分区                                    |

设置页按接口返回的字段显示 `logEnabled`、新增的保留期与容量项和 `capabilities.issues`，并隐藏 `capabilities.planned` 中列出的能力。

### Menu

模块菜单组件，基于 `components-core:Menu`。

| 属性名   | 说明                     | 类型     | 默认值   |
| -------- | ------------------------ | -------- | -------- |
| baseUrl  | 菜单项路径前缀           | string   | `''`     |
| center   | 是否显示「接入应用」菜单 | boolean  | 自动探测 |
| features | 启用的排障功能           | string[] | 自动探测 |

### getMenuItems

生成菜单项数据，返回 `Array<{ key, icon, label, path }>`，供宿主自行渲染侧边栏。

| 参数          | 说明                                     | 类型     | 默认值  |
| ------------- | ---------------------------------------- | -------- | ------- |
| locale        | 文案语言，`zh-CN` 或 `en-US`             | string   | `zh-CN` |
| formatMessage | 自定义文案函数，传入后忽略 `locale`      | function | -       |
| center        | 为 `true` 时包含「接入应用」菜单项       | boolean  | `false` |
| features      | 要显示的排障功能，取值见「排障功能」     | string[] | `[]`    |
| rootPath      | 路径前缀；不传时 `path` 为相对模块根路径 | string   | -       |

### 接口分组

组件读取 `usePreset().apis.audit`，由 `components-admin:Apis` 生成，默认前缀 `/api/v1/audit`。

| 分组                     | 用途                                                       |
| ------------------------ | ---------------------------------------------------------- |
| overview / traffic       | 概览与流量分析                                             |
| action / event / apiCall | 列表与详情，`apiCall.body` 读取请求与响应内容              |
| session / trace          | 会话列表、详情、时间线与链路详情                           |
| apiStats                 | 接口性能统计                                               |
| log                      | 日志列表、详情与上下文                                     |
| issue                    | 问题列表、详情与状态修改                                   |
| alert                    | 告警记录、可选项与测试通知，`alert.rule` 管理规则          |
| sourcemap                | Source Map 列表、上传、删除与缺失检查                      |
| export                   | 导出 CSV                                                   |
| setting                  | 读取与保存运行时配置                                       |
| app                      | 接入应用的列表、创建、保存与删除，`app.key` 管理服务端密钥 |
| privacy.remove           | 按用户或访客删除数据；不提供该接口时隐藏入口               |
