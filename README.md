<!--START_SECTION:DOC_MD-->

# Account

### 概述

Account 组件提供了完整的用户账号管理功能，包括登录、注册、修改密码、忘记密码、重置密码等功能。支持邮箱和手机号两种账号类型，提供了统一的 UI 风格和交互体验。


### 示例(全屏)

#### 示例代码

- Login
- 登录
- _Account(@components/Account),antd(antd)

```jsx
const { LoginOuterContainer, Login } = _Account;
const { Flex, Radio, Space, message } = antd;
const { useState } = React;

const BaseExample = () => {
  const [type, setType] = useState('email');
  
  return (
    <Flex vertical gap={20}>
      <Flex justify="center">
        <Space>
          <span>登录类型:</span>
          <Radio.Group
            value={type}
            onChange={e => {
              setType(e.target.value);
            }}
            options={[
              { label: '邮箱登录', value: 'email' },
              { label: '手机登录', value: 'phone' }
            ]}
          />
        </Space>
      </Flex>
      <LoginOuterContainer
        title="企业管理系统"
        logo="https://api.dicebear.com/7.x/shapes/svg?seed=company">
        <Login
          type={type}
          registerUrl="/register"
          forgetUrl="/forget"
          onSubmit={formData => {
            console.log('登录信息:', formData);
            message.success(&#96;登录成功: ${formData[type]}&#96;);
          }}
        />
      </LoginOuterContainer>
    </Flex>
  );
};

render(<BaseExample />);

```

- SSO 登录
- Account 根据 fastify-oidc 的 /config 判断：主系统（isMain）只有密码登录，其它 standalone 在密码表单下显示 SSO 按钮，central 直接跳转主项目登录
- _Account(@components/Account),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: Account } = _Account;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;
const { Flex, Radio, Space, message } = antd;
const { useMemo, useState } = React;

const baseUrl = '/Account/sso';

const SsoExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [scene, setScene] = useState('standalone');
  const preset = useMemo(
    () =>
      Object.assign({}, mockPreset, {
        apis: Object.assign({}, mockPreset.apis, {
          oidc: Object.assign({}, mockPreset.apis.oidc, {
            config: {
              loader: () => ({
                mode: scene === 'central' ? 'central' : 'standalone',
                isMain: scene === 'main',
                issuer: 'https://main.example.com/oidc',
                clientId: 'hr-portal'
              })
            }
          })
        }),
        oidc: Object.assign({}, mockPreset.oidc, {
          login: async ({ returnTo }) => {
            message.info(&#96;跳转统一登录，登录后回到：${returnTo}&#96;);
          }
        })
      }),
    [scene]
  );
  return (
    <Flex vertical gap={20}>
      <Flex justify="center">
        <Space>
          <span>认证模式:</span>
          <Radio.Group
            value={scene}
            onChange={e => {
              setScene(e.target.value);
            }}
            options={[
              { label: '主系统（仅密码登录）', value: 'main' },
              { label: 'standalone（显示 SSO 按钮）', value: 'standalone' },
              { label: 'central（直接跳转）', value: 'central' }
            ]}
          />
        </Space>
      </Flex>
      <PureGlobal key={scene} preset={preset}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<Account baseUrl={baseUrl} systemName="企业管理系统" />} />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}/login&#96;} replace />} />
        </Routes>
      </PureGlobal>
    </Flex>
  );
});

render(<SsoExample />);

```

- Register
- 注册
- _Account(@components/Account),antd(antd)

```jsx
const { LoginOuterContainer, Register } = _Account;
const { Flex, Radio, Space, message } = antd;
const { useState } = React;

const BaseExample = () => {
  const [type, setType] = useState('email');
  
  return (
    <Flex vertical gap={20}>
      <Flex justify="center">
        <Space>
          <span>注册类型:</span>
          <Radio.Group
            value={type}
            onChange={e => {
              setType(e.target.value);
            }}
            options={[
              { label: '邮箱注册', value: 'email' },
              { label: '手机注册', value: 'phone' }
            ]}
          />
        </Space>
      </Flex>
      <Register
        type={type}
        loginUrl="/login"
        sendVerificationCode={({ type, data }) => {
          console.log(&#96;发送验证码到 ${type}:&#96;, data);
          message.success(&#96;验证码已发送到 ${data}&#96;);
          return Promise.resolve();
        }}
        onSubmit={formData => {
          console.log('注册信息:', formData);
          message.success('注册成功');
        }}
      />
    </Flex>
  );
};

render(<BaseExample />);

```

- Modify
- 修改密码
- _Account(@components/Account),antd(antd)

```jsx
const { Modify } = _Account;
const { Flex, message } = antd;

const BaseExample = () => {
  return (
    <Flex vertical gap={20}>
      <Modify
        type="email"
        account="zhangsan@company.com"
        onSubmit={formData => {
          console.log('修改密码:', formData);
          message.success('密码修改成功');
        }}
      />
      <Modify
        type="phone"
        account="+86 13800138000"
        onSubmit={formData => {
          console.log('修改密码:', formData);
          message.success('密码修改成功');
        }}
      />
    </Flex>
  );
};

render(<BaseExample />);

```

- ForgetByEmail
- 忘记密码（邮箱）
- _Account(@components/Account),antd(antd)

```jsx
const { LoginOuterContainer, ForgetByEmail } = _Account;
const { message } = antd;

const BaseExample = () => {
  return (
    <LoginOuterContainer title="企业管理系统">
      <ForgetByEmail
        loginUrl="/login"
        onSubmit={(formData, callback) => {
          console.log('忘记密码邮箱:', formData);
          // 模拟发送重置密码邮件
          setTimeout(() => {
            callback();
            message.success('重置密码链接已发送到您的邮箱');
          }, 1000);
        }}
      />
    </LoginOuterContainer>
  );
};

render(<BaseExample />);

```

- ResetPassword
- 重置密码
- _Account(@components/Account),antd(antd)

```jsx
const { ResetPassword } = _Account;
const { Flex, message } = antd;

const BaseExample = () => {
  return (
    <Flex vertical gap={20}>
      <ResetPassword
        type="email"
        account="zhangsan@company.com"
        loginUrl="/login"
        onSubmit={formData => {
          console.log('重置密码:', formData);
          message.success('密码重置成功，请使用新密码登录');
        }}
      />
      <ResetPassword
        type="phone"
        account="+86 13800138000"
        loginUrl="/login"
        onSubmit={formData => {
          console.log('重置密码:', formData);
          message.success('密码重置成功，请使用新密码登录');
        }}
      />
    </Flex>
  );
};

render(<BaseExample />);

```

### API

#### Account SSO 登录

`Account`（含登录 / 注册等路由的整体组件）在登录页根据 fastify-oidc 的 `GET {oidcPrefix}/config`（`apis.oidc.config`，免登录）自动判断是否展示 SSO：

| 场景 | 登录页表现 |
|----|----|
| 没有 OIDC client，或配置接口请求失败 | 只有账号密码登录（与原来一致） |
| `mode` 为 `standalone` 且 `isMain` 为 `true`（主系统） | 只有账号密码登录（主系统本身就是 IdP，不显示 SSO 入口） |
| `mode` 为 `standalone` 且非主系统 | 账号密码表单下方增加「单点登录（SSO）」按钮 |
| `mode` 为其它值（`central` 子项目） | 不显示密码表单，进入登录页直接跳转到主项目 IdP；注册、忘记密码、重置密码、修改密码路由重定向到登录页 |

OIDC client 默认取 preset 的 `oidc`（`components-admin:Oidc` 的 `createOidcClient`），业务项目需已挂载 `Oidc@Callback` 回调路由。SSO 跳转的 `returnTo` 取登录页 URL 的 `referer`，没有时为 `targetUrl`（默认 `/`）。

| 属性名 | 说明 | 类型 | 默认值 |
|----|----|----|----|
| sso | SSO 配置；传 `false` 关闭自动探测 | `false` \| `{ client? }` | - |
| sso.client | 显式指定 OIDC client | object | preset.oidc |
| registerGuide | 注册页引导内容，透传给 Register 的 `guide` | ReactNode | - |

#### Login 登录组件

| 属性名         | 说明            | 类型                 | 默认值     |
|-------------|---------------|--------------------|---------|
| title       | 登录标题          | string             | '登录'    |
| type        | 登录类型，支持邮箱或手机号 | 'email' \| 'phone' | 'email' |
| registerUrl | 注册页面链接        | string             | ''      |
| forgetUrl   | 忘记密码页面链接      | string             | ''      |
| onSubmit    | 表单提交回调函数      | (formData) => void | -       |

#### Register 注册组件

| 属性名                  | 说明            | 类型                       | 默认值     |
|----------------------|---------------|--------------------------|---------|
| title                | 注册标题          | string                   | '注册'    |
| systemName           | 系统名称，显示在顶部横幅  | string                   | -       |
| type                 | 注册类型，支持邮箱或手机号 | 'email' \| 'phone'       | 'email' |
| loginUrl             | 登录页面链接        | string                   | ''      |
| sendVerificationCode | 发送验证码回调函数     | ({ type, data }) => void | -       |
| onSubmit             | 表单提交回调函数      | (formData) => void       | -       |
| topBanner            | 顶部横幅自定义内容     | ReactNode                | -       |
| guide                | 引导内容：传入后桌面端左侧展示引导、右侧为表单；平板与手机端引导堆叠在表单上方 | ReactNode | -       |
| className            | 自定义样式类名       | string                   | -       |

#### Modify 修改密码组件

| 属性名        | 说明                  | 类型                 | 默认值     |
|------------|---------------------|--------------------|---------|
| title      | 标题                  | string             | '修改密码'  |
| systemName | 系统名称，显示在顶部横幅        | string             | -       |
| type       | 账号类型                | 'email' \| 'phone' | 'email' |
| account    | 账号信息（邮箱或手机号）        | string             | -       |
| isReset    | 是否为重置密码模式（不需要输入旧密码） | boolean            | false   |
| onSubmit   | 表单提交回调函数            | (formData) => void | -       |
| header     | 自定义头部内容             | ReactNode          | null    |
| topBanner  | 顶部横幅自定义内容           | ReactNode          | -       |
| className  | 自定义样式类名             | string             | -       |

#### ForgetByEmail 忘记密码（邮箱）组件

| 属性名      | 说明       | 类型                           | 默认值    |
|----------|----------|------------------------------|--------|
| title    | 标题       | string                       | '忘记密码' |
| loginUrl | 登录页面链接   | string                       | ''     |
| onSubmit | 表单提交回调函数 | (formData, callback) => void | -      |

#### ResetPassword 重置密码组件

| 属性名        | 说明           | 类型                 | 默认值      |
|------------|--------------|--------------------|----------|
| title      | 标题           | string             | '重置登录密码' |
| systemName | 系统名称，显示在顶部横幅 | string             | -        |
| type       | 账号类型         | 'email' \| 'phone' | 'email'  |
| account    | 账号信息（邮箱或手机号） | string             | -        |
| loginUrl   | 登录页面链接       | string             | ''       |
| onSubmit   | 表单提交回调函数     | (formData) => void | -        |
| topBanner  | 顶部横幅自定义内容    | ReactNode          | -        |
| className  | 自定义样式类名      | string             | -        |

#### LoginOuterContainer 登录外层容器组件

| 属性名       | 说明           | 类型        | 默认值 |
|-----------|--------------|-----------|-----|
| title     | 系统标题         | string    | -   |
| logo      | 系统 Logo 图片地址 | string    | -   |
| leftInner | 左侧自定义内容      | ReactNode | -   |
| children  | 右侧内容区域       | ReactNode | -   |
| className | 自定义样式类名      | string    | -   |

#### Logout 登出组件

| 属性名       | 说明             | 类型                | 默认值                       |
|-----------|----------------|-------------------|---------------------------|
| storeKeys | Token 存储键名配置   | { token: string } | { token: 'X-User-Token' } |
| domain    | Token 存储域名     | string            | -                         |
| loginUrl  | 登出后跳转的登录页面地址   | string            | '/account/login'          |
| ...props  | 其他 Button 组件属性 | ButtonProps       | -                         |

#### useLogout Hook

用于获取登出函数的 Hook。

```javascript
const logout = useLogout({ storeKeys, domain, loginUrl });
```

| 参数名       | 说明           | 类型                | 默认值                       |
|-----------|--------------|-------------------|---------------------------|
| storeKeys | Token 存储键名配置 | { token: string } | { token: 'X-User-Token' } |
| domain    | Token 存储域名   | string            | -                         |
| loginUrl  | 登出后跳转的登录页面地址 | string            | '/account/login'          |
| oidcClient | OIDC 客户端（可选，通常来自 preset.oidc） | object | - |

返回值：`() => Promise<void>` - 执行登出：若存在已登录的 OIDC 会话则走 IdP 登出，`post_logout_redirect_uri` 使用 client 的 `postLogoutRedirectUri`（默认 `${origin}${basePath}/`，需在 client 的 `post_logout_redirect_uris` 中登记），否则清本地 Token 后跳转应用登录页（`loginUrl` + referer）。`runtimePublicUrl` 为 CDN 绝对地址时不参与路径拼接。

子应用挂载在路径前缀下时（App Manager 注入 `window.runtimePublicUrl`，如 `/app/talent-saas`），以 `/` 开头的 `loginUrl` 会自动补上该前缀；登录成功按 `referer` 跳回时也会去掉该前缀，避免路由 basename 重复。

# Admin

### 概述

超管后台的入口组件：初始化系统、管超级管理员账号，以及用 `AdminLayout` 搭一整套通用后台壳。业务只要把自己的菜单和页面挂上去，用户管理与平台管理（含文件、消息、认证、密钥、应用等）这些公共能力已经内置好了。

**核心特性**

- **AdminLayout 统一壳**：顶栏内置用户 / 平台管理 / Webhook（Webhook 需 `webhookEnabled`）；平台管理左栏为「文件 / 消息 / 认证 / 密钥 / 应用管理 / 平台关联 / MCP / 审计」（应用管理需 `appManagerEnabled`，平台关联需 `appOpsEnabled`，MCP 需 `mcpEnabled`，审计需 `auditEnabled`）
- **业务只追加自己的模块**：任务、租户等用 `navigation.list` + `list` 挂上即可，不必再手写公共导航和路由
- **系统初始化 InitAdmin**：首次部署时引导创建超级管理员，完成后自动进入后台
- **用户管理**：列表、加用户、改资料与密码、设超管、启停账号，走统一账号接口

**适用场景**

- 各业务系统的超级管理后台（onboarding、主平台、独立后台都可复用同一套壳）
- 需要统一登录认证运维、文件与消息能力的管理端
- 多应用平台关联、OIDC 客户端与会话管理要跟后台壳绑在一起时

**技术亮点**

- 导航项可按 `getSuperAdminInfo` 下发的 `setting` 显隐（Webhook `webhookEnabled`、应用管理 `appManagerEnabled`、平台关联 `appOpsEnabled`、MCP `mcpEnabled`、审计 `auditEnabled`）
- 与 `AfterAdminUserLoginLayout` 配套：登录态、顶栏、业务页一层布局，避免再套一层 Layout


### 示例(全屏)

#### 示例代码

- 通用后台布局
- 任务、租户用本包 Task / TenantAdmin 挂上；用户、文件、消息、平台管理由布局内置。点「平台管理」可见左栏「认证管理」（二级 OIDC）、「平台关联」（需 appOpsEnabled）、「MCP」（开放能力 / 密钥，需 mcpEnabled）与「审计管理」（需 auditEnabled）
- _Admin(@components/Admin),_Task(@components/Task),_TenantAdmin(@components/TenantAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { AdminLayout } = _Admin;
const { default: Task } = _Task;
const { default: TenantAdmin } = _TenantAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/Admin/admin-layout';
const pageProps = { menuFixed: false };

const AdminLayoutExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Routes>
        <Route
          path={&#96;${baseUrl}/*&#96;}
          element={
            <AdminLayout
              baseUrl={baseUrl}
              defaultTitle="Demo Admin"
              indexPath="user"
              pageProps={pageProps}
              navigation={{
                isFixed: false,
                // 示例预览宽度有限，去掉右侧语言/头像，避免导航项全部挤进「更多」
                rightOptions: null,
                list: [
                  {
                    key: 'task',
                    title: '任务管理',
                    path: &#96;${baseUrl}/task&#96;
                  },
                  {
                    key: 'tenant',
                    title: '租户管理',
                    path: &#96;${baseUrl}/tenant&#96;
                  }
                ]
              }}
              list={[
                {
                  path: 'task/*',
                  element: <Task baseUrl={baseUrl} pageProps={pageProps} />
                },
                {
                  path: 'tenant/*',
                  element: <TenantAdmin baseUrl={baseUrl} pageProps={pageProps} />
                }
              ]}
            />
          }
        />
        <Route path="*" element={<Navigate to={&#96;${baseUrl}/user&#96;} replace />} />
      </Routes>
    </PureGlobal>
  );
});

render(<AdminLayoutExample />);

```

- 基础用法
- Admin 组件的完整功能展示，包含用户管理子路由和路由导航功能
- _Admin(@components/Admin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: Admin } = _Admin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate, useNavigate, Button, Flex } = { ...reactRouterDom, ...antd };

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const navigate = useNavigate();
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path="/Admin/admin/*"
            element={
              <Admin
                baseUrl="/Admin/admin"
                pageProps={{
                  menuFixed: false
                }}
              />
            }
          />
          <Route path="*" element={<Navigate to="/Admin/admin/user" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 用户管理
- 单独展示 User 子组件，包含用户列表、添加用户、编辑用户、修改密码、设置超级管理员等完整功能
- _Admin(@components/Admin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: Admin } = _Admin;
const { User } = Admin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const UserExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <User pageProps={{ menuFixed: false }} />
      </Layout>
    </PureGlobal>
  );
});

render(<UserExample />);

```

- 初始化超级管理员
- InitAdmin 组件用于系统首次使用时初始化超级管理员账号，初始化成功后自动跳转到管理后台
- _Admin(@components/Admin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { InitAdmin } = _Admin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const InitAdminExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <InitAdmin baseUrl="/Admin/admin" />
      </Layout>
    </PureGlobal>
  );
});

render(<InitAdminExample />);

```

### API

#### Admin 组件

管理后台组件，提供用户管理和系统初始化功能。包含路由管理和上下文管理。另提供 `AdminLayout`：封装各应用共用的超管导航与路由，业务只追加自定义模块。

##### 主组件属性

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 管理后台的基础路由路径 | string | - |
| ...props | 其他属性会通过 Context 传递给子组件 | object | - |

##### 子组件

###### AdminLayout 统一超管壳

`components-admin:Admin@AdminLayout`。内置导航与路由（追加在自定义项之后）：

| key | 说明 | 远程模块 / 实现 | 显隐 |
| --- | --- | --- | --- |
| user | 用户管理 | 本包 `Admin.User` | 始终 |
| platform | 平台管理 | 本包 `PlatformManagement` | 始终；左栏子项见下 |
| webhook | Webhook | 本包 `Webhook` | `setting.webhookEnabled` |

平台管理左栏顺序：文件管理 → 消息管理 → 认证管理 → 密钥管理 → 应用管理 → 平台关联 → MCP → 审计管理。子项显隐：`setting.appManagerEnabled`（应用管理）、`setting.appOpsEnabled`（平台关联）、`setting.mcpEnabled`（MCP）、`setting.auditEnabled`（审计管理）。顶栏 Webhook 在平台管理之后，受 `setting.webhookEnabled` 控制。

平台管理路由：`{baseUrl}/platform/file/*`（`components-file-manager:FileListPage`）、`{baseUrl}/platform/message/*`（本包 `MessageManger`）、`{baseUrl}/platform/oidc/*`（原 OidcAdmin 子页）、`{baseUrl}/platform/signature`（本包 `Signature`）、`{baseUrl}/platform/app-manager/*`（`components-app-manager:List/Detail`）、`{baseUrl}/platform/link/*`（`components-app-manager:PlatformLink`）、`{baseUrl}/platform/mcp` / `mcp/keys`、`{baseUrl}/platform/audit/*`（本包 `Audit`，懒加载，接入应用在 `/app/list` 返回 `center: true` 时显示，排障子项按同一接口返回的 `features` 显示）。文件、消息、认证、MCP、审计管理下的子项为二级。`PlatformManagement` 可传 `mcpServerName`（默认 `mcp`）用于安装配置里的 server 名。

依赖：`getSuperAdminInfo` 返回 `{ userInfo, setting }`（`@kne/fastify-account` ≥ 2.0.13 + 宿主 `getAdminSetting` / `adminSetting`）。宿主示例：

```js
getAdminSetting: ({ fastify }) => ({
  appManagerEnabled: !!fastify.config.APP_MANAGER_ENABLED,
  appOpsEnabled: !!fastify.config.APP_OPS_ENABLED,
  mcpEnabled: !!fastify.mcp, // 已注册 @kne/fastify-mcp（默认 name=mcp）
  webhookEnabled: !!fastify.webhook, // 已注册 @kne/fastify-webhook
  auditEnabled: !!fastify.audit // 已注册 @kne/fastify-audit
})
```

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 管理后台基础路径 | string | `/admin` |
| defaultTitle | 顶栏默认标题 | string | - |
| indexPath | 访问 `baseUrl` 时重定向的相对路径 | string | `user` |
| navigation | 传给布局的 navigation；`list` 仅为**业务自定义**项，内置项自动追加 | object | - |
| list | 业务自定义路由（`AppChildrenRouter` 的 list），内置路由自动追加 | array | `[]` |
| pageProps | 传给用户管理等内置页的 pageProps | object | - |
| children | 可选 catch-all | ReactNode | - |

```jsx
<RemoteLoader
  module="components-admin:Admin@AdminLayout"
  baseUrl="/admin"
  defaultTitle="AI Onboarding"
  indexPath="tenant"
  navigation={{
    list: [
      { key: 'task', title: '任务管理', path: '/admin/task' },
      { key: 'tenant', title: '租户管理', path: '/admin/tenant' }
    ]
  }}
  list={[
    { path: 'task/*', element: <RemoteLoader module="components-admin:Task" baseUrl="/admin" /> },
    { path: 'tenant/*', element: <RemoteLoader module="components-admin:TenantAdmin" baseUrl="/admin" /> }
  ]}
/>
```

外层仍由业务包 `OidcAuthenticate` / 登录守卫；不必再手写用户/文件/消息/平台管理的导航与路由。

###### User 用户管理组件

用户管理页面，提供用户列表展示、添加用户、编辑用户、修改密码、设置超级管理员、设置状态等功能。

**数据结构**

| 字段名 | 说明 | 类型 | 示例 |
| --- | --- | --- | --- |
| id | 用户ID | number | 1 |
| avatar | 用户头像URL | string | "https://api.dicebear.com/7.x/avataaars/svg?seed=zhangsan" |
| nickname | 用户昵称 | string | "张三" |
| email | 用户邮箱 | string | "zhangsan@example.com" |
| phone | 用户手机号 | string | "+86138001380001" |
| isSuperAdmin | 是否为超级管理员 | boolean | true |
| status | 用户状态 | number | 0-正常, 10-未激活, 11-禁用, 12-关闭 |
| description | 用户描述 | string | "系统超级管理员" |
| gender | 性别 | string | "M"-男, "F"-女 |

**状态说明**

| 状态值 | 说明 | 颜色 |
| --- | --- | --- |
| 0 | 正常 | success（绿色） |
| 10 | 未激活 | default（灰色） |
| 11 | 禁用 | danger（红色） |
| 12 | 关闭 | danger（红色） |

**功能列表**

- 添加用户：创建新用户账号
- 编辑用户：修改用户信息
- 修改密码：重置用户密码
- 设置超级管理员：设置/取消用户的超级管理员权限
- 设置正常：将用户状态设置为正常
- 关闭用户：关闭用户账号

**筛选功能**

- 邮箱筛选：按邮箱地址筛选
- 手机号筛选：按手机号筛选
- 状态筛选：按用户状态筛选
- 管理员筛选：按是否为超级管理员筛选

**搜索功能**

- 昵称搜索：按用户昵称搜索

###### InitAdmin 初始化超级管理员组件

系统初始化组件，用于首次使用时初始化超级管理员账号。

**功能说明**

- 自动调用初始化接口创建超级管理员
- 初始化成功后自动跳转到管理后台首页
- 显示初始化进行中的提示信息

##### Context API

Admin 组件提供了 Context 用于在子组件中访问共享数据：

###### useBaseUrl

获取管理后台的基础路由路径。

```javascript
import { useBaseUrl } from '@components/Admin';

const MyComponent = () => {
  const baseUrl = useBaseUrl();
  // 使用 baseUrl...
};
```

###### useProps

获取 Admin 组件传递的所有属性。

```javascript
import { useProps } from '@components/Admin';

const MyComponent = () => {
  const props = useProps();
  // props 包含 baseUrl 和其他传入的属性
};
```

##### 依赖组件

- `@kne/remote-loader` - 远程组件加载器
- `components-core:Layout@TablePage` - 表格页面布局
- `components-core:Filter` - 筛选组件
- `components-core:FormInfo` - 表单组件
- `components-core:Global@usePreset` - 全局预设

##### 国际化支持

组件支持中英文切换，通过 `@kne/react-intl` 实现：

- `zh-CN` - 中文简体
- `en-US` - 英文

##### API 接口

| 接口名 | 说明 | 方法 |
| --- | --- | --- |
| admin.getUserList | 获取用户列表 | GET |
| admin.addUser | 添加用户 | POST |
| admin.saveUser | 保存用户信息 | POST |
| admin.resetUserPassword | 重置用户密码 | POST |
| admin.setSuperAdmin | 设置超级管理员 | POST |
| admin.setUserNormal | 设置用户正常 | POST |
| admin.setUserClose | 关闭用户 | POST |
| admin.getSuperAdminInfo | 获取超级管理员信息 | GET |
| admin.initSuperAdmin | 初始化超级管理员 | POST |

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

#### Audit

远程模块 `components-admin:Audit`，内部用子路由组织全部页面，每个页面左侧带菜单。

##### 属性说明

| 属性名         | 说明                                                     | 类型      | 默认值   |
| -------------- | -------------------------------------------------------- | --------- | -------- |
| baseUrl        | 模块挂载的基础路由，菜单与页面跳转都基于它拼接           | string    | `''`     |
| pageProps      | 透传给每个页面的 `components-core:Layout@Page`           | object    | `{}`     |
| publicEndpoint | 接入示例里展示的审计接口完整地址，见下文「独立审计中心」 | string    | 自动推断 |
| children       | 未匹配子路由时渲染的内容                                 | ReactNode | -        |
| ...props       | 其余属性同样透传给每个页面                               | object    | -        |

##### 页面路由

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

##### URL 参数

| 参数      | 说明                                                                 | 类型   | 默认值                  |
| --------- | -------------------------------------------------------------------- | ------ | ----------------------- |
| range     | 相对时间：`1h`、`24h`、`7d`、`30d`；统计类页面与告警记录另支持 `90d` | string | `24h`，告警记录为 `30d` |
| from / to | 自定义时间范围，毫秒时间戳，需同时提供，优先于 `range`               | number | -                       |
| 其他      | 记录页支持的筛选字段与后端列表接口一致                               | string | -                       |

##### 独立审计中心

模块加载时静默请求 `apis.audit.app.list`。仅当返回 `center: true` 时启用下列能力；未配置、接口不存在或 `center` 为 `false` 时保持普通模式。探测失败时页面提示重试，不会按普通模式继续请求。探测请求带 `showError: false`，宿主 ajax 应据此跳过错误提示。

- 菜单新增「接入应用」。
- 概览、流量分析、接口性能、告警、设置，以及各类记录、错误问题、Source Map、排障检索和链路详情需指定应用。选择写入 URL 的 `app` 并记在 `localStorage`，默认取第一个应用。
- 删除用户数据和新建告警规则时需选择应用。
- `publicEndpoint` 为采集端访问的地址，如 `https://audit.example.com/api/v1/audit`。未传时取 `window.location.origin`、`window.runtimeApiUrl`（没有则用 `window.runtimePublicUrl` 的挂载前缀）和接口前缀拼接。

##### 排障功能

同一次探测还读取返回的 `features`，只有其中声明的功能才会出现；没有该字段或请求失败时全部隐藏，直接访问对应路由会显示未启用提示。

| features    | 功能                                                        |
| ----------- | ----------------------------------------------------------- |
| `logs`      | 服务端日志，以及链路详情中的日志                            |
| `issues`    | 错误问题、概览中的高频错误，以及事件的 `issueId` 筛选和跳转 |
| `apiStats`  | 接口性能，以及接口调用的 `direction` 筛选                   |
| `alerts`    | 告警规则与记录、概览中的告警，以及接口性能页的新建告警入口  |
| `sourcemap` | 设置页的 Source Map 分区                                    |

设置页按接口返回的字段显示 `logEnabled`、新增的保留期与容量项和 `capabilities.issues`，并隐藏 `capabilities.planned` 中列出的能力。

#### Menu

模块菜单组件，基于 `components-core:Menu`。

| 属性名   | 说明                     | 类型     | 默认值   |
| -------- | ------------------------ | -------- | -------- |
| baseUrl  | 菜单项路径前缀           | string   | `''`     |
| center   | 是否显示「接入应用」菜单 | boolean  | 自动探测 |
| features | 启用的排障功能           | string[] | 自动探测 |

#### getMenuItems

生成菜单项数据，返回 `Array<{ key, icon, label, path }>`，供宿主自行渲染侧边栏。

| 参数          | 说明                                     | 类型     | 默认值  |
| ------------- | ---------------------------------------- | -------- | ------- |
| locale        | 文案语言，`zh-CN` 或 `en-US`             | string   | `zh-CN` |
| formatMessage | 自定义文案函数，传入后忽略 `locale`      | function | -       |
| center        | 为 `true` 时包含「接入应用」菜单项       | boolean  | `false` |
| features      | 要显示的排障功能，取值见「排障功能」     | string[] | `[]`    |
| rootPath      | 路径前缀；不传时 `path` 为相对模块根路径 | string   | -       |

#### 接口分组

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

# Authenticate

### 概述

用户权限和用户信息管理组件，提供用户信息获取、登录后布局、用户信息编辑等功能。支持普通用户、管理员和自定义用户场景。


### 示例(全屏)

#### 示例代码

- 用户登录后布局
- AfterUserLoginLayout 组件展示用户登录后的完整布局，包含顶部导航栏和用户工具
- _Authenticate(@components/Authenticate),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { AfterUserLoginLayout } = _Authenticate;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Typography, Card } = antd;

const { Title, Paragraph } = Typography;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <AfterUserLoginLayout 
        title="用户中心"
        navigation={{ isFixed: false }}
      >
        <Card>
          <Title level={4}>欢迎使用用户中心</Title>
          <Paragraph>
            这是一个用户登录后的布局示例。顶部导航栏显示用户信息和语言切换功能。
          </Paragraph>
        </Card>
      </AfterUserLoginLayout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 用户信息获取
- UserInfo 组件获取用户信息并展示，用户信息会被设置到全局上下文中供其他组件使用
- _Authenticate(@components/Authenticate),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { UserInfo } = _Authenticate;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const UserInfoExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Global@GlobalValue']
})(({ remoteModules }) => {
  const [PureGlobal, GlobalValue] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <UserInfo>
        <GlobalValue globalKey="userInfo">
          {({ value }) => {
            const { nickname, email, avatar, description } = Object.assign({}, value?.value);
            return (
              <div style={{ padding: 20 }}>
                <h3>用户信息</h3>
                <p><strong>头像：</strong><img src={avatar} alt="avatar" style={{ width: 40, height: 40, borderRadius: '50%' }} /></p>
                <p><strong>昵称：</strong>{nickname}</p>
                <p><strong>邮箱：</strong>{email}</p>
                <p><strong>描述：</strong>{description}</p>
              </div>
            );
          }}
        </GlobalValue>
      </UserInfo>
    </PureGlobal>
  );
});

render(<UserInfoExample />);

```

- 编辑用户信息
- SaveUserInfo 组件提供用户信息编辑功能，点击按钮弹出表单进行编辑
- _Authenticate(@components/Authenticate),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { SaveUserInfo, UserInfo } = _Authenticate;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Button, Card, Space, Typography } = antd;

const { Title } = Typography;

const SaveUserInfoExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <UserInfo>
        <Card style={{ maxWidth: 600, margin: '20px auto' }}>
          <Title level={4}>编辑用户信息</Title>
          <Space direction="vertical" style={{ width: '100%' }}>
            <p>点击下方按钮可以编辑用户信息，包括头像、昵称、描述等。</p>
            <SaveUserInfo>
              {({ onClick }) => (
                <Button type="primary" onClick={onClick}>
                  编辑用户信息
                </Button>
              )}
            </SaveUserInfo>
          </Space>
        </Card>
      </UserInfo>
    </PureGlobal>
  );
});

render(<SaveUserInfoExample />);

```

- 管理员登录后布局
- AfterAdminUserLoginLayout 组件展示管理员登录后的布局，使用超级管理员信息
- _Authenticate(@components/Authenticate),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { AfterAdminUserLoginLayout } = _Authenticate;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Typography, Card } = antd;

const { Title, Paragraph } = Typography;

const AdminLayoutExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <AfterAdminUserLoginLayout 
        title="管理后台"
        navigation={{ isFixed: false }}
      >
        <Card>
          <Title level={4}>管理员控制台</Title>
          <Paragraph>
            这是管理员登录后的布局示例。顶部显示管理员信息和系统管理功能入口。
          </Paragraph>
        </Card>
      </AfterAdminUserLoginLayout>
    </PureGlobal>
  );
});

render(<AdminLayoutExample />);

```

- 自定义用户登录布局
- AfterCustomUserLoginLayout 组件支持自定义用户信息 API，适用于自定义用户系统
- _Authenticate(@components/Authenticate),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { AfterCustomUserLoginLayout } = _Authenticate;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Typography, Card } = antd;

const { Title, Paragraph } = Typography;

const CustomUserExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [PureGlobal, usePreset] = remoteModules;
  
  const InnerComponent = () => {
    const { apis } = usePreset();
    
    return (
      <AfterCustomUserLoginLayout 
        title="自定义用户中心" 
        api={apis.user.getUserInfo}
        navigation={{ isFixed: false }}
      >
        <Card>
          <Title level={4}>自定义用户系统</Title>
          <Paragraph>
            这是使用自定义 API 获取用户信息的布局示例。可以灵活配置用户信息接口。
          </Paragraph>
        </Card>
      </AfterCustomUserLoginLayout>
    );
  };
  
  return (
    <PureGlobal preset={mockPreset}>
      <InnerComponent />
    </PureGlobal>
  );
});

render(<CustomUserExample />);

```

### API

#### Authenticate 组件

用户权限和用户信息管理组件，提供用户信息获取、登录后布局、用户信息编辑等功能。

##### 主要组件

###### UserInfo

获取普通用户信息的组件，自动从 API 加载用户信息并设置到全局上下文中。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径，用于账户状态检查时的跳转 | string | '/account' |
| cache | 缓存键名 | string | 'user-info' |
| children | 子组件 | ReactNode | - |

###### SuperAdminInfo

获取超级管理员信息的组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| children | 子组件 | ReactNode | - |

###### CustomUserInfo

自定义用户信息获取组件，支持自定义 API。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径 | string | - |
| cache | 缓存键名 | string | - |
| api | 自定义 API 配置 | object | - |
| children | 子组件 | ReactNode | - |

##### 布局组件

###### AfterUserLoginLayout

用户登录后的布局组件，包含顶部导航栏和用户工具。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径 | string | '/account' |
| navigation | 导航配置 | object | - |
| title | 页面标题 | string | - |
| children | 子组件 | ReactNode | - |

###### AfterUserLogin

用户登录后的简单包装组件，不包含布局。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径 | string | '/account' |
| children | 子组件 | ReactNode | - |

###### AfterAdminUserLoginLayout

管理员登录后的布局组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| navigation | 导航配置 | object | - |
| title | 页面标题 | string | - |
| children | 子组件 | ReactNode | - |

###### AfterCustomUserLoginLayout

自定义用户登录后的布局组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径 | string | '/account' |
| api | 自定义用户信息 API | object | - |
| navigation | 导航配置 | object | - |
| title | 页面标题 | string | - |
| children | 子组件 | ReactNode | - |

###### AfterCustomUserLogin

自定义用户登录后的简单包装组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路由路径 | string | '/account' |
| api | 自定义用户信息 API | object | - |
| children | 子组件 | ReactNode | - |

###### BeforeLoginLayout

登录前的布局组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| children | 子组件 | ReactNode | - |

###### MainLayout

主布局组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| navigation | 导航配置 | object | - |
| title | 页面标题 | string | - |
| children | 子组件 | ReactNode | - |

##### 用户信息组件

###### SaveUserInfo

保存用户信息的组件，通过点击事件触发表单弹窗。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| children | 渲染函数，接收 { onClick } 参数 | (props) => ReactNode | - |

**使用示例**：
```jsx
<SaveUserInfo>
  {({ onClick }) => (
    <Button onClick={onClick}>编辑用户信息</Button>
  )}
</SaveUserInfo>
```

###### UserInfoFormInner

用户信息表单内部组件。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| column | 表单列数 | number | 1 |

**表单字段**：
- `avatar` - 用户头像
- `email` - 邮箱（必填）
- `nickname` - 昵称
- `description` - 描述

###### RightOptions

右侧工具栏组件，显示语言切换和用户工具。

##### 数据结构

###### UserInfo 数据结构

| 字段名 | 说明 | 类型 | 示例 |
| --- | --- | --- | --- |
| id | 用户ID | number | 1 |
| email | 邮箱 | string | "zhangsan@example.com" |
| nickname | 昵称 | string | "张三" |
| avatar | 头像URL | string | "https://api.dicebear.com/7.x/avataaars/svg?seed=xxx" |
| phone | 手机号 | string | "+86138001380001" |
| description | 描述 | string | "资深前端工程师" |
| status | 状态 | number | 0-正常, 1-待完善 |
| gender | 性别 | string | "M"-男, "F"-女 |
| isSuperAdmin | 是否超级管理员 | boolean | true |

##### 账户状态说明

| 状态值 | 说明 | 行为 |
| --- | --- | --- |
| 0 | 正常 | 正常显示内容 |
| 1 | 待完善信息 | 自动跳转到信息完善页面 |

##### 依赖组件

- `@kne/remote-loader` - 远程组件加载器
- `components-core:Layout` - 布局组件
- `components-core:Global@SetGlobal` - 全局状态设置
- `components-core:Global@usePreset` - 全局预设
- `components-core:FormInfo` - 表单组件
- `@components/UserTool` - 用户工具组件
- `@components/Account/Language` - 语言切换组件

##### 国际化支持

组件支持中英文切换：

- `zh-CN` - 中文简体
- `en-US` - 英文

##### API 接口

| 接口名 | 说明 | 方法 |
| --- | --- | --- |
| user.getUserInfo | 获取用户信息 | GET |
| user.saveUserInfo | 保存用户信息 | POST |
| admin.getSuperAdminInfo | 获取超级管理员信息 | GET |

# BizUnit

### 概述

高度封装的 CRUD 业务单元组件，内置列表展示、关键字搜索、筛选、创建、编辑、删除、状态切换等完整能力。通过配置 `apis`、`getColumns`、`getFormInner` 即可快速落地标准列表页，无需重复编写表格、弹窗与请求逻辑。新业务模块须使用 `isNext` 模式。

#### 核心特性

- **配置驱动**：仅凭 `apis`、`getColumns`、`getFormInner` 三项核心配置即可生成完整 CRUD 列表页，操作列由组件自动追加
- **isNext 新版表格**：基于 `@kne/table-page`，支持 `renderType`、`getValueOf`、`format` 等现代化列配置，内置关键字搜索与分页
- **灵活筛选**：`filter` 配置筛选项，isNext 为一维数组，支持输入框、下拉、日期区间等，可配合 `searchParamsValue` 从 URL 平铺参数种子化初始筛选
- **自定义布局**：通过 `children` 回调接管渲染，配合 `TablePageRender` 适配 `SystemLayout`、`StateBarPage` 等多种容器
- **可扩展操作**：`getActionList` 支持重置内置按钮、追加自定义按钮，行内操作灵活可控

#### 适用场景

- 标准业务列表页：角色、员工、产品、订单等增删改查管理
- 多页面模块：配合 `AppChildrenRouter` 实现左侧菜单 + 多子路由列表
- 带状态分组：配合 `StateBarPage` 按状态分 Tab 展示
- 系统管理后台：配合 `SystemLayout` + `Page` 构建管理界面
- 需要批量操作、URL 筛选同步、只读列表等定制化场景

#### 技术亮点

- 基于 `createWithRemoteLoader` 远程加载 `components-core` 表格、筛选、表单等模块，组件本体保持轻量
- 内置国际化（`withLocale`），默认中英文，支持 `formatMessage` 定制列标题与文案
- 自动数据格式转换：`isNext` 模式将 `{ pageData, totalCount }` 转为 TablePage 所需结构
- 操作列智能构建：`buildOptionsColumn` 根据可用 API 自动生成编辑、删除、状态切换按钮
- 导出 `TablePageRender`、`Actions` 子组件，可脱离 BizUnit 独立使用


### 示例

#### 示例代码

- 角色管理（基础 CRUD）
- 场景：角色权限管理。覆盖 isNext、apis（含函数形式）、getColumns（renderType/tag/datetime/description）、getFormInner（create/edit）、page、onMount、options 按钮文案与 removeMessage、关键字搜索、tableProps.renderMobile/renderCard。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const getItemExtra = (columns, item) => {
  const column = (columns || []).find(col => col.name === 'options' || col.renderType === 'options');
  const value = typeof column?.getValueOf === 'function' ? column.getValueOf(item, { place: 'end' }) : null;
  return value?.children || null;
};

const renderRoleCard = ({ dataSource = [], columns, renderToolbar }) => (
  <div>
    {typeof renderToolbar === 'function' ? renderToolbar() : null}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {dataSource.map(item => (
        <div
          key={item.id}
          style={{
            border: '1px solid #eef0f3',
            borderRadius: 12,
            padding: 16,
            background: '#fff'
          }}
        >
          <div style={{ fontWeight: 600 }}>{item.name}</div>
          <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>
            {item.code} · {item.description}
          </div>
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #f0f0f0' }}>{getItemExtra(columns, item)}</div>
        </div>
      ))}
    </div>
  </div>
);

const roleList = [
  {
    id: 1,
    name: '系统管理员',
    code: 'admin',
    status: 'open',
    updatedAt: '2025-03-15 09:30:00',
    description: '拥有系统所有权限，可进行系统配置和用户管理'
  },
  {
    id: 2,
    name: '部门经理',
    code: 'manager',
    status: 'open',
    updatedAt: '2025-06-20 14:15:00',
    description: '管理本部门人员和项目，审批部门内事务'
  },
  {
    id: 3,
    name: '普通员工',
    code: 'employee',
    status: 'closed',
    updatedAt: '2025-01-08 11:00:00',
    description: '基础访问权限，可查看和编辑个人相关数据'
  },
  {
    id: 4,
    name: '访客',
    code: 'guest',
    status: 'open',
    updatedAt: '2025-08-01 16:45:00',
    description: '只读权限，仅可查看公开信息'
  }
];

const BaseNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:FormInfo', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Layout] = remoteModules;
  const { Input, TextArea } = FormInfo.fields;
  const { message } = antd;

  const statusMap = {
    open: { type: 'success', text: '已启用' },
    closed: { type: 'default', text: '已禁用' }
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '角色名称', width: 160, renderType: 'main' },
    { name: 'code', title: '角色编码', width: 140 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status] || { type: 'default', text: item.status }
    },
    { name: 'updatedAt', title: '更新时间', width: 170, format: 'datetime' },
    { name: 'description', title: '描述', width: 280, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="角色名称" rule="REQ LEN-2-50" />,
        <Input name="code" label="角色编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <TextArea name="description" label="描述" />
      ]}
    />
  );

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: roleList, totalCount: roleList.length }) },
    create: ({ formData }) => ({
      loader: () => Promise.resolve({ code: 0, data: { id: Date.now(), ...formData } })
    }),
    save: ({ formData, data }) => ({
      loader: () => Promise.resolve({ code: 0, data: { ...formData, id: data.id } })
    }),
    remove: ({ data }) => ({
      loader: () => Promise.resolve({ code: 0, data: { id: data.id } })
    }),
    setStatus: ({ data }) => ({
      loader: () => Promise.resolve({ code: 0, data: { id: data.id } })
    })
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { role: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="role-list"
          page={{ title: '角色管理' }}
          apis={apis}
          getColumns={getColumns}
          getFormInner={getFormInner}
          onMount={() => message.info('角色列表已加载')}
          options={{
            bizName: '角色',
            keywordFilterName: 'name',
            keywordFilterLabel: '角色名称',
            createButtonProps: { children: '新建角色', type: 'primary' },
            editButtonProps: { children: '编辑' },
            removeButtonProps: { children: '删除' },
            removeMessage: '删除后该角色下的用户将失去对应权限，确定继续？',
            tableProps: {
              renderMobile: renderRoleCard,
              renderCard: renderRoleCard
            }
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<BaseNextExample />);

```

- 员工档案（筛选与批量操作）
- 场景：人力资源。覆盖 filter（Input/SuperSelect/DateRange）、options.mapFilterValue、tableProps.pagination/rowSelection/batchActions、列 format:date。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const employeeList = [
  {
    id: 1,
    name: '张明',
    employeeNo: 'E2024001',
    department: 'tech',
    status: 'active',
    hireDate: '2022-03-15',
    phone: '13800138001',
    description: '高级前端工程师，负责核心业务模块开发'
  },
  {
    id: 2,
    name: '李芳',
    employeeNo: 'E2024002',
    department: 'design',
    status: 'active',
    hireDate: '2023-06-01',
    phone: '13800138002',
    description: 'UI 设计师，主导产品设计规范制定'
  },
  {
    id: 3,
    name: '王强',
    employeeNo: 'E2024003',
    department: 'marketing',
    status: 'leave',
    hireDate: '2021-09-10',
    phone: '13800138003',
    description: '市场经理，负责华东区域品牌推广'
  },
  {
    id: 4,
    name: '赵雪',
    employeeNo: 'E2024004',
    department: 'tech',
    status: 'active',
    hireDate: '2024-01-20',
    phone: '13800138004',
    description: '后端工程师，负责 API 网关与微服务架构'
  }
];

const WithFilterNextExample = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:FormInfo',
    'components-core:Filter',
    'components-core:Layout',
    'components-core:TablePage@Table'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Filter, Layout, Table] = remoteModules;
  const { Input, TextArea, SuperSelect } = FormInfo.fields;
  const { InputFilterItem, SuperSelectFilterItem, DateRangeFilterItem } = Filter.fields;
  const { message } = antd;
  const { selectedRows, getRowSelection } = Table.useSelectedRow({ rowKey: 'id' });

  const statusMap = {
    active: { type: 'success', text: '在职' },
    leave: { type: 'warning', text: '离职' }
  };

  const departmentMap = {
    tech: '技术研发部',
    design: '产品设计部',
    marketing: '市场营销部'
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '姓名', width: 120, renderType: 'main' },
    { name: 'employeeNo', title: '工号', width: 120 },
    {
      name: 'department',
      title: '部门',
      width: 130,
      renderType: 'tag',
      getValueOf: item => ({ type: 'processing', text: departmentMap[item.department] || item.department })
    },
    {
      name: 'status',
      title: '状态',
      width: 90,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status]
    },
    { name: 'hireDate', title: '入职日期', width: 120, format: 'date' },
    { name: 'phone', title: '联系电话', width: 130 },
    { name: 'description', title: '备注', width: 240, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="姓名" rule="REQ LEN-2-20" />,
        <Input name="employeeNo" label="工号" rule="REQ LEN-2-20" disabled={action === 'edit'} />,
        <SuperSelect
          name="department"
          label="部门"
          single
          options={[
            { value: 'tech', label: '技术研发部' },
            { value: 'design', label: '产品设计部' },
            { value: 'marketing', label: '市场营销部' }
          ]}
        />,
        <Input name="phone" label="联系电话" rule="LEN-0-20" />,
        <TextArea name="description" label="备注" />
      ]}
    />
  );

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: employeeList, totalCount: employeeList.length }) },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { employee: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="employee-list"
          page={{ title: '员工档案' }}
          apis={apis}
          getColumns={getColumns}
          getFormInner={getFormInner}
          options={{
            bizName: '员工',
            keywordFilterName: 'name',
            keywordFilterLabel: '姓名',
            mapFilterValue: (value, getFilterValue) => {
              const filter = getFilterValue(value);
              if (filter.hireDate?.length === 2) {
                return { ...filter, hireDateStart: filter.hireDate[0], hireDateEnd: filter.hireDate[1], hireDate: undefined };
              }
              return filter;
            },
            tableProps: {
              rowKey: 'id',
              rowSelection: getRowSelection(employeeList),
              selectedRows,
              pagination: { pageSize: 10, showSizeChanger: true, showQuickJumper: true },
              batchActions: [
                {
                  key: 'export',
                  label: '批量导出',
                  onClick: ({ selectedRowKeys }) => message.info(&#96;正在导出 ${selectedRowKeys.length} 名员工档案&#96;)
                },
                {
                  key: 'notify',
                  label: '批量通知',
                  onClick: ({ selectedRowKeys }) => message.success(&#96;已向 ${selectedRowKeys.length} 名员工发送通知&#96;)
                }
              ]
            }
          }}
          filter={{
            list: [
              {
                type: InputFilterItem,
                props: { name: 'employeeNo', label: '工号' }
              },
              {
                type: SuperSelectFilterItem,
                props: {
                  name: 'department',
                  label: '部门',
                  single: true,
                  options: [
                    { value: 'tech', label: '技术研发部' },
                    { value: 'design', label: '产品设计部' },
                    { value: 'marketing', label: '市场营销部' }
                  ]
                }
              },
              {
                type: SuperSelectFilterItem,
                props: {
                  name: 'status',
                  label: '状态',
                  single: true,
                  options: [
                    { value: 'active', label: '在职' },
                    { value: 'leave', label: '离职' }
                  ]
                }
              },
              {
                type: DateRangeFilterItem,
                props: { name: 'hireDate', label: '入职日期' }
              }
            ]
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<WithFilterNextExample />);

```

- 客户模型分配（无筛选项 mapFilterValue）
- 验收：无 filter list、allowKeywordSearch=false 时 options.mapFilterValue 仍注入 filter.type；切换 Tab / 分配模型触发 reload 后，顶部 Alert 仍显示 filter.type（缺则为失败）。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Alert, Typography } = antd;

const MODEL_TYPES = ['interview', 'talentReview'];

const modelList = [
  {
    id: 1,
    name: '通用一面模型',
    type: 'interview',
    status: 'open',
    description: 'AI 面试场景默认题型组合'
  },
  {
    id: 2,
    name: '技术岗深挖模型',
    type: 'interview',
    status: 'open',
    description: '偏技术追问与项目复盘'
  },
  {
    id: 3,
    name: '高潜盘点模型',
    type: 'talentReview',
    status: 'open',
    description: '人才盘点场景能力项评估'
  },
  {
    id: 4,
    name: '管理岗盘点模型',
    type: 'talentReview',
    status: 'closed',
    description: '管理潜力与协作评估'
  }
];

/**
 * 验收点（本示例专门验证）：
 * 1. 无 filter list、关闭关键字搜索时，options.mapFilterValue 仍会挂到 TablePage
 * 2. 首次加载 / 新建成功后 reload，列表请求 params.filter.type 始终存在
 * 上方 Alert 展示最近一次 list 请求参数；type 缺失时为 error
 */
const MapFilterNoListNextExample = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:FormInfo',
    'components-core:Layout',
    'components-core:StateBar'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Layout, StateBar] = remoteModules;
  const { Input, TextArea } = FormInfo.fields;
  const { message } = antd;
  const [activeKey, setActiveKey] = React.useState(MODEL_TYPES[0]);
  const [rows, setRows] = React.useState(modelList);
  const rowsRef = React.useRef(rows);
  rowsRef.current = rows;
  const [lastListParams, setLastListParams] = React.useState(null);

  const statusMap = {
    open: { type: 'success', text: '已启用' },
    closed: { type: 'default', text: '已禁用' }
  };

  const typeLabel = {
    interview: 'AI 面试',
    talentReview: '人才盘点'
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '模型名称', width: 180, renderType: 'main' },
    {
      name: 'type',
      title: '类型',
      width: 120,
      renderType: 'tag',
      getValueOf: item => ({ type: 'info', text: typeLabel[item.type] || item.type })
    },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status] || { type: 'default', text: item.status }
    },
    { name: 'description', title: '描述', width: 280, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = () => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="模型名称" rule="REQ LEN-2-50" />,
        <TextArea name="description" label="描述" />
      ]}
    />
  );

  const readRequestParams = payload => {
    if (!payload || typeof payload !== 'object') {
      return {};
    }
    if (payload.params && typeof payload.params === 'object') {
      return payload.params;
    }
    if (payload.data && typeof payload.data === 'object') {
      return payload.data;
    }
    return payload;
  };

  const apis = {
    list: {
      params: { clientId: 'demo-client' },
      loader: payload => {
        const params = readRequestParams(payload);
        setLastListParams(params);
        const type = params?.filter?.type;
        const pageData = rowsRef.current.filter(item => !type || item.type === type);
        return Promise.resolve({ pageData, totalCount: pageData.length });
      }
    },
    create: ({ formData }) => ({
      loader: () => {
        const next = {
          id: Date.now(),
          type: activeKey,
          status: 'open',
          ...formData
        };
        setRows(prev => [next, ...prev]);
        message.success(&#96;已分配到「${typeLabel[activeKey]}」，列表将 reload&#96;);
        return Promise.resolve({ code: 0, data: next });
      }
    }),
    remove: ({ data }) => ({
      loader: () => {
        setRows(prev => prev.filter(item => item.id !== data.id));
        return Promise.resolve({ code: 0, data: { id: data.id } });
      }
    })
  };

  const hasType = !!lastListParams?.filter?.type;
  const paramsText = lastListParams ? JSON.stringify(lastListParams, null, 2) : '（尚未发起列表请求）';

  return (
    <PureGlobal preset={{ ...preset, apis: { questionModel: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <div style={{ padding: '0 0 12px' }}>
          <Alert
            type={hasType ? 'success' : lastListParams ? 'error' : 'info'}
            showIcon
            message={
              hasType
                ? &#96;验收通过：list 请求含 filter.type = ${lastListParams.filter.type}&#96;
                : lastListParams
                  ? '验收失败：list 请求缺少 filter.type（create/reload 后仍缺则 Bug 未修）'
                  : '验收步骤：切换 Tab → 点「分配模型」提交 → 看下方参数是否仍含 filter.type'
            }
            description={
              <Typography.Paragraph style={{ marginBottom: 0 }} copyable={{ text: paramsText }}>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{paramsText}</pre>
              </Typography.Paragraph>
            }
          />
        </div>
        <StateBar
          activeKey={activeKey}
          onChange={setActiveKey}
          stateOption={[
            { tab: 'AI 面试', key: 'interview' },
            { tab: '人才盘点', key: 'talentReview' }
          ]}
        />
        <BizUnit
          key={activeKey}
          isNext
          name={&#96;assigned-models-${activeKey}&#96;}
          page={{ title: '客户模型分配（无筛选项 + mapFilterValue）' }}
          apis={apis}
          allowKeywordSearch={false}
          getColumns={getColumns}
          getFormInner={getFormInner}
          options={{
            bizName: '模型',
            createButtonProps: { children: '分配模型', type: 'primary' },
            createFormModalProps: { title: '分配模型' },
            // 无 filter list 时也必须生效，否则 create 后 reload 会丢掉固定 type
            mapFilterValue: (value, getFilterValue) => ({
              filter: Object.assign({}, getFilterValue(value), { type: activeKey })
            }),
            tableProps: {
              pagination: { paramsType: 'params', pageSize: 10 }
            }
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<MapFilterNoListNextExample />);

```

- 题目管理（卡片下拉加载后操作刷新）
- 验收：卡片 forceCard 下拉到 currentPage=2 后点「添加数字人任务」，操作后第一次 list 须为 currentPage=1；之后继续下拉加载第 2 页是正常行为。顶部 Alert 区分「操作后刷新」与「下拉加载」。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Alert, Typography, Button } = antd;

const PAGE_SIZE = 6;
const TOTAL = 36;

const questionList = Array.from({ length: TOTAL }, (_, index) => ({
  id: index + 1,
  title: &#96;面试题目 ${index + 1}&#96;,
  language: index % 2 === 0 ? 'zh-CN' : 'en-US',
  createdAt: &#96;2026-08-${String((index % 28) + 1).padStart(2, '0')} 09:00:00&#96;
}));

const readRequestParams = payload => {
  if (!payload || typeof payload !== 'object') {
    return {};
  }
  if (payload.params && typeof payload.params === 'object') {
    return payload.params;
  }
  if (payload.data && typeof payload.data === 'object') {
    return payload.data;
  }
  return payload;
};

const getItemExtra = (columns, item) => {
  const column = (columns || []).find(col => col.name === 'options' || col.renderType === 'options');
  const value = typeof column?.getValueOf === 'function' ? column.getValueOf(item, { place: 'end' }) : null;
  return value?.children || null;
};

const renderQuestionCard = ({ dataSource = [], columns }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    {dataSource.map(item => (
      <div
        key={item.id}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          padding: 12,
          border: '1px solid #f0f0f0',
          borderRadius: 8
        }}
      >
        <div>
          <div style={{ fontWeight: 600 }}>{item.title}</div>
          <div style={{ color: '#888', fontSize: 12 }}>
            ID {item.id} · {item.language}
          </div>
        </div>
        <div>{getItemExtra(columns, item)}</div>
      </div>
    ))}
  </div>
);

const AddDigitalTaskDemo = ({ data, onSuccess, children, ...props }) => {
  const { message } = antd;
  return (
    <Button
      type="link"
      {...props}
      onClick={() => {
        message.success(&#96;已为「${data.title}」添加数字人任务&#96;);
        onSuccess && onSuccess();
      }}
    >
      {children}
    </Button>
  );
};

/**
 * 验收点：卡片模式下拉加载到第 2 页后，行内操作触发的第一次请求必须是 currentPage=1。
 * 未修复时会带着 loadMore 留下的页码请求 currentPage=2。操作后继续下拉加载属于正常行为。
 */
const CardReloadAfterLoadMoreExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const [requests, setRequests] = React.useState([]);
  const pendingResetRef = React.useRef(false);
  const scrollRef = React.useRef(null);

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'title', title: '题目', width: 240, renderType: 'main' },
    { name: 'language', title: '语言', width: 100 },
    { name: 'createdAt', title: '创建时间', width: 180, format: 'datetime' }
  ];

  const getActionList = ({ data, onSuccess, ...rest }) => [
    {
      ...rest,
      data,
      children: '添加数字人任务',
      buttonComponent: AddDigitalTaskDemo,
      onSuccess: () => {
        pendingResetRef.current = true;
        onSuccess && onSuccess();
      }
    }
  ];

  const apis = {
    list: {
      loader: payload => {
        const params = readRequestParams(payload);
        const currentPage = Number(params.currentPage) || 1;
        const perPage = Number(params.perPage) || PAGE_SIZE;
        const isReset = pendingResetRef.current;
        if (isReset) {
          pendingResetRef.current = false;
        }
        setRequests(prev => prev.concat({ currentPage, perPage, isReset, at: Date.now() }));
        const start = (currentPage - 1) * perPage;
        return Promise.resolve({
          pageData: questionList.slice(start, start + perPage),
          totalCount: questionList.length
        });
      }
    }
  };

  const hasLoadedNextPage = requests.some(item => item.currentPage >= 2 && !item.isReset);
  const lastReset = [...requests].reverse().find(item => item.isReset);
  const passed = lastReset && lastReset.currentPage === 1;
  const failed = lastReset && lastReset.currentPage >= 2;
  const paramsText = requests.length
    ? requests
        .map((item, index) => {
          const tag = item.isReset ? '  ← 操作后刷新' : item.currentPage > 1 ? '  ← 下拉加载' : '';
          return &#96;#${index + 1} currentPage=${item.currentPage} perPage=${item.perPage}${tag}&#96;;
        })
        .join('\n')
    : '（尚未发起列表请求）';

  return (
    <PureGlobal preset={{ ...preset, apis: { question: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <div style={{ padding: '0 0 12px' }}>
          <Alert
            type={passed ? 'success' : failed ? 'error' : 'info'}
            showIcon
            message={
              passed
                ? &#96;验收通过：操作后刷新回到 currentPage = ${lastReset.currentPage}；之后继续下拉加载是正常行为&#96;
                : failed
                  ? &#96;验收失败：操作后第一次请求 currentPage = ${lastReset.currentPage}（应为 1）&#96;
                  : hasLoadedNextPage
                    ? '已加载到第 2 页，请点任意题目的「添加数字人任务」'
                    : '验收步骤：将卡片列表滚到底加载第 2 页 → 点「添加数字人任务」→ 操作后第一次请求须为 currentPage=1'
            }
            description={
              <Typography.Paragraph style={{ marginBottom: 0 }} copyable={{ text: paramsText }}>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{paramsText}</pre>
              </Typography.Paragraph>
            }
          />
        </div>
        <div ref={scrollRef} style={{ height: 420, overflow: 'auto' }}>
          <BizUnit
            isNext
            name="question-card-reload-after-load-more"
            page={{ title: '题目管理（卡片下拉加载后刷新）' }}
            apis={apis}
            allowKeywordSearch={false}
            getColumns={getColumns}
            getActionList={getActionList}
            options={{
              bizName: '题目',
              tableProps: {
                forceCard: true,
                renderCard: renderQuestionCard,
                getScrollContainer: () => scrollRef.current,
                pagination: { paramsType: 'params', pageSize: PAGE_SIZE }
              }
            }}
          />
        </div>
      </Layout>
    </PureGlobal>
  );
});

render(<CardReloadAfterLoadMoreExample />);

```

- 产品目录（表单弹窗配置）
- 场景：商品管理。覆盖 options.formSize、formProps、formModalProps、createFormModalProps、editFormModalProps、saveData。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const productList = [
  {
    id: 1,
    name: '企业版 SaaS 订阅',
    sku: 'PROD-SAAS-001',
    category: 'subscription',
    price: 2999,
    status: 'open',
    _readOnly: { createdBy: '系统', createdAt: '2025-01-01' },
    description: '按年订阅，含 50 个席位与基础技术支持'
  },
  {
    id: 2,
    name: 'API 调用流量包',
    sku: 'PROD-API-100W',
    category: 'addon',
    price: 599,
    status: 'open',
    _readOnly: { createdBy: '张明', createdAt: '2025-03-15' },
    description: '100 万次 API 调用额度，有效期 12 个月'
  },
  {
    id: 3,
    name: '私有化部署许可',
    sku: 'PROD-ONPREM-001',
    category: 'license',
    price: 98000,
    status: 'closed',
    _readOnly: { createdBy: '李芳', createdAt: '2024-11-20' },
    description: '一次性买断，含首年维保服务'
  }
];

const FormOptionsNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:FormInfo', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Layout] = remoteModules;
  const { Input, TextArea, InputNumber, SuperSelect } = FormInfo.fields;

  const categoryMap = {
    subscription: { type: 'processing', text: '订阅服务' },
    addon: { type: 'default', text: '增值包' },
    license: { type: 'warning', text: '许可证' }
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '产品名称', width: 200, renderType: 'main' },
    { name: 'sku', title: 'SKU', width: 160 },
    {
      name: 'category',
      title: '类别',
      width: 110,
      renderType: 'tag',
      getValueOf: item => categoryMap[item.category]
    },
    { name: 'price', title: '价格（元）', width: 120 },
    { name: 'description', title: '说明', width: 280, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="产品名称" rule="REQ LEN-2-100" />,
        <Input name="sku" label="SKU 编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <SuperSelect
          name="category"
          label="产品类别"
          single
          options={[
            { value: 'subscription', label: '订阅服务' },
            { value: 'addon', label: '增值包' },
            { value: 'license', label: '许可证' }
          ]}
        />,
        <InputNumber name="price" label="价格（元）" rule="REQ" />,
        <TextArea name="description" label="产品说明" rule="LEN-0-500" />
      ]}
    />
  );

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: productList, totalCount: productList.length }) },
    create: { loader: () => Promise.resolve({ code: 0, data: { id: Date.now() } }) },
    save: ({ formData, data }) => ({
      loader: () => Promise.resolve({ code: 0, data: { ...formData, id: data.id } })
    }),
    remove: { loader: () => Promise.resolve({ code: 0 }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { product: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="product-list"
          page={{ title: '产品目录' }}
          apis={apis}
          getColumns={getColumns}
          getFormInner={getFormInner}
          options={{
            bizName: '产品',
            formSize: 'medium',
            saveData: (data) => {
              const { _readOnly, ...editable } = data;
              return editable;
            },
            formProps: ({ action, onSubmit }) => ({
              column: 1,
              onSubmit
            }),
            formModalProps: { destroyOnClose: true },
            createFormModalProps: { title: '上架新产品', size: 'medium' },
            editFormModalProps: { title: '编辑产品信息', size: 'medium' }
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<FormOptionsNextExample />);

```

- 销售订单（URL 筛选同步）
- 场景：订单中心。覆盖 searchParamsValue、onFilterChange、filter 与关键字搜索联动、renderType:status。示例环境已有外层 Router，通过 useSearchParams 初始化 URL 参数，勿嵌套 MemoryRouter。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useSearchParams } = reactRouterDom;

const orderList = [
  {
    id: 'ORD-2025-001',
    customerName: '杭州云帆科技有限公司',
    amount: 45800,
    status: 'pending',
    orderDate: '2025-07-01',
    description: '企业版 SaaS 年度订阅 + API 流量包'
  },
  {
    id: 'ORD-2025-002',
    customerName: '上海智联信息技术有限公司',
    amount: 128000,
    status: 'paid',
    orderDate: '2025-07-02',
    description: '私有化部署许可及首年维保'
  },
  {
    id: 'ORD-2025-003',
    customerName: '北京星辰数据服务有限公司',
    amount: 8900,
    status: 'cancelled',
    orderDate: '2025-06-28',
    description: '增值包续费，客户主动取消'
  },
  {
    id: 'ORD-2025-004',
    customerName: '深圳创新互联科技有限公司',
    amount: 23600,
    status: 'pending',
    orderDate: '2025-07-03',
    description: '席位扩容 20 个，待财务确认'
  }
];

// 示例环境已有外层 Router，勿再包裹 MemoryRouter / BrowserRouter
const InitUrlFilter = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  React.useEffect(() => {
    if (!searchParams.get('status')) {
      setSearchParams({ status: 'pending' }, { replace: true });
    }
  }, []);
  return null;
};

const UrlFilterNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Filter', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Filter, Layout] = remoteModules;
  const { InputFilterItem, SuperSelectFilterItem } = Filter.fields;
  const { message } = antd;

  const statusMap = {
    pending: { type: 'warning', text: '待付款' },
    paid: { type: 'success', text: '已付款' },
    cancelled: { type: 'default', text: '已取消' }
  };

  const getColumns = () => [
    { name: 'id', title: '订单号', width: 150, renderType: 'main' },
    { name: 'customerName', title: '客户名称', width: 220 },
    { name: 'amount', title: '金额（元）', width: 120 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'status',
      getValueOf: item => statusMap[item.status]
    },
    { name: 'orderDate', title: '下单日期', width: 120, format: 'date' },
    { name: 'description', title: '备注', width: 260, renderType: 'description', ellipsis: true }
  ];

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: orderList, totalCount: orderList.length }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { order: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <InitUrlFilter />
        <BizUnit
          isNext
          name="order-list"
          page={{ title: '销售订单' }}
          apis={apis}
          getColumns={getColumns}
          searchParamsValue={['status', 'customerName']}
          onFilterChange={value => message.info(&#96;筛选条件已变更：${JSON.stringify(value)}&#96;)}
          options={{
            keywordFilterName: 'customerName',
            keywordFilterLabel: '客户名称'
          }}
          filter={{
            list: [
              {
                type: SuperSelectFilterItem,
                props: {
                  name: 'status',
                  label: '订单状态',
                  single: true,
                  options: [
                    { value: 'pending', label: '待付款' },
                    { value: 'paid', label: '已付款' },
                    { value: 'cancelled', label: '已取消' }
                  ]
                }
              },
              {
                type: InputFilterItem,
                props: { name: 'customerName', label: '客户名称' }
              }
            ]
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<UrlFilterNextExample />);

```

- 供应商名录（关闭关键字搜索）
- 场景：采购管理。覆盖 allowKeywordSearch={false}，仅通过 filter 筛选，只读列表（无 create API）。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const supplierList = [
  {
    id: 1,
    name: '深圳市华强电子有限公司',
    code: 'SUP-HQ-001',
    category: 'hardware',
    contact: '陈建国',
    phone: '0755-88880001',
    description: '服务器、网络设备核心供应商，合作 5 年'
  },
  {
    id: 2,
    name: '北京中科软件服务有限公司',
    code: 'SUP-ZK-002',
    category: 'software',
    contact: '刘晓梅',
    phone: '010-66660002',
    description: '中间件与数据库授权代理商'
  },
  {
    id: 3,
    name: '上海优印图文制作中心',
    code: 'SUP-YY-003',
    category: 'service',
    contact: '周伟',
    phone: '021-55550003',
    description: '宣传物料印刷与展台搭建'
  }
];

const SearchOptionsNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Filter', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Filter, Layout] = remoteModules;
  const { InputFilterItem, SuperSelectFilterItem } = Filter.fields;

  const categoryMap = {
    hardware: { type: 'processing', text: '硬件设备' },
    software: { type: 'success', text: '软件授权' },
    service: { type: 'default', text: '外包服务' }
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '供应商名称', width: 240, renderType: 'main' },
    { name: 'code', title: '编码', width: 140 },
    {
      name: 'category',
      title: '类别',
      width: 110,
      renderType: 'tag',
      getValueOf: item => categoryMap[item.category]
    },
    { name: 'contact', title: '联系人', width: 100 },
    { name: 'phone', title: '联系电话', width: 140 },
    { name: 'description', title: '合作说明', width: 280, renderType: 'description', ellipsis: true }
  ];

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: supplierList, totalCount: supplierList.length }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { supplier: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="supplier-list"
          page={{ title: '供应商名录' }}
          apis={apis}
          getColumns={getColumns}
          allowKeywordSearch={false}
          filter={{
            list: [
              {
                type: InputFilterItem,
                props: { name: 'name', label: '供应商名称' }
              },
              {
                type: InputFilterItem,
                props: { name: 'code', label: '供应商编码' }
              },
              {
                type: SuperSelectFilterItem,
                props: {
                  name: 'category',
                  label: '类别',
                  single: true,
                  options: [
                    { value: 'hardware', label: '硬件设备' },
                    { value: 'software', label: '软件授权' },
                    { value: 'service', label: '外包服务' }
                  ]
                }
              }
            ]
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<SearchOptionsNextExample />);

```

- 权限角色（自定义行操作）
- 场景：角色权限。覆盖 getActionList 重置内置按钮（hidden/reset）、buttonComponent 自定义操作，系统角色保护。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const CustomAction = createWithRemoteLoader({
  modules: ['components-core:Modal@useModal']
})(({ remoteModules, data, ...props }) => {
  const [useModal] = remoteModules;
  const modal = useModal();
  return (
    <a
      {...props}
      onClick={() => {
        modal({
          title: '查看权限',
          size: 'small',
          children: &#96;当前角色【${data.name}】拥有以下权限：\n- 用户管理\n- 角色管理\n- 系统设置&#96;
        });
      }}
    >
      查看权限
    </a>
  );
});

const CustomActionsNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:FormInfo', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Layout] = remoteModules;
  const { Input, TextArea } = FormInfo.fields;

  const statusMap = {
    open: { type: 'success', text: '已启用' },
    closed: { type: 'default', text: '已禁用' }
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '角色名称', width: 160, renderType: 'main' },
    { name: 'code', title: '角色编码', width: 140 },
    {
      name: 'type',
      title: '类型',
      width: 100,
      renderType: 'tag',
      getValueOf: item => ({
        type: item.type === 'system' ? 'default' : 'processing',
        text: item.type === 'system' ? '系统' : '自定义'
      })
    },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status]
    },
    { name: 'description', title: '描述', width: 280, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="角色名称" rule="REQ LEN-2-50" />,
        <Input name="code" label="角色编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <TextArea name="description" label="描述" />
      ]}
    />
  );

  const getActionList = ({ data, ...props }) => {
    return ['remove', 'setStatusOpen', 'setStatusClose', 'save']
      .map(name => ({
        name,
        reset: ({ hidden }) => ({ name, hidden: hidden || data.type === 'system' })
      }))
      .concat([
        {
          ...props,
          buttonComponent: CustomAction,
          data,
          hidden: data.code === 'admin'
        }
      ]);
  };

  const apis = {
    list: {
      loader: () =>
        Promise.resolve({
          pageData: [
            { id: 1, name: '系统管理员', code: 'admin', type: 'system', status: 'open', description: '拥有系统所有权限' },
            { id: 2, name: '部门经理', code: 'manager', type: 'custom', status: 'open', description: '管理本部门人员' },
            { id: 3, name: '普通员工', code: 'employee', type: 'custom', status: 'closed', description: '基础访问权限' },
            { id: 4, name: '访客', code: 'guest', type: 'custom', status: 'open', description: '只读权限' }
          ],
          totalCount: 4
        })
    },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) },
    setStatus: { loader: () => Promise.resolve({ code: 0 }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { role: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="role-list-custom-actions-next"
          page={{ title: '角色列表（自定义操作）' }}
          apis={apis}
          getColumns={getColumns}
          getFormInner={getFormInner}
          getActionList={getActionList}
          options={{ bizName: '角色' }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<CustomActionsNextExample />);

```

- 组织架构（Layout@TablePage 多页面）(全屏)
- 场景：部门与分类管理。AppChildrenRouter + components-core:Layout 多子路由；BizUnit isNext 默认渲染 Layout@TablePage（page.menu 侧栏导航）；覆盖 filter、tableProps.batchActions/rowSelection、renderMobile/renderCard。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),appChildrenRouter(@kne/app-children-router),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { default: AppChildrenRouter } = appChildrenRouter;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/biz-unit-layout';

const departmentList = [
  {
    id: 1,
    name: '技术研发部',
    code: 'RD',
    leader: '张明',
    status: 'open',
    memberCount: 28,
    description: '负责产品研发与技术创新'
  },
  {
    id: 2,
    name: '产品设计部',
    code: 'PD',
    leader: '李芳',
    status: 'open',
    memberCount: 12,
    description: '负责产品规划与交互设计'
  },
  {
    id: 3,
    name: '市场营销部',
    code: 'MKT',
    leader: '王强',
    status: 'closed',
    memberCount: 15,
    description: '负责品牌推广与渠道拓展'
  }
];

const categoryList = [
  {
    id: 1,
    name: '软件服务',
    parent: '-',
    sort: 1,
    status: 'open',
    description: 'SaaS 与定制开发服务'
  },
  {
    id: 2,
    name: '硬件设备',
    parent: '-',
    sort: 2,
    status: 'open',
    description: '服务器、网络设备等'
  },
  {
    id: 3,
    name: '云存储',
    parent: '软件服务',
    sort: 1,
    status: 'open',
    description: '对象存储与备份服务'
  }
];

const statusMap = {
  open: { type: 'success', text: '启用' },
  closed: { type: 'default', text: '停用' }
};

const getItemExtra = (columns, item) => {
  const column = (columns || []).find(col => col.name === 'options' || col.renderType === 'options');
  const value = typeof column?.getValueOf === 'function' ? column.getValueOf(item, { place: 'end' }) : null;
  return value?.children || null;
};

const renderOrgCard = ({ dataSource = [], columns, renderToolbar }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {typeof renderToolbar === 'function' ? renderToolbar() : null}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {dataSource.map(item => (
        <div
          key={item.id}
          style={{
            border: '1px solid #eef0f3',
            borderRadius: 12,
            padding: 16,
            background: '#fff'
          }}
        >
          <div style={{ fontWeight: 600 }}>{item.name}</div>
          <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>
            {[item.code, item.parent, item.leader, item.description].filter(Boolean).join(' · ')}
          </div>
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #f0f0f0' }}>{getItemExtra(columns, item)}</div>
        </div>
      ))}
    </div>
  </div>
);

const departmentApis = {
  list: { loader: () => Promise.resolve({ pageData: departmentList, totalCount: departmentList.length }) },
  create: { loader: () => Promise.resolve({ code: 0 }) },
  save: { loader: () => Promise.resolve({ code: 0 }) },
  remove: { loader: () => Promise.resolve({ code: 0 }) }
};

const categoryApis = {
  list: { loader: () => Promise.resolve({ pageData: categoryList, totalCount: categoryList.length }) },
  create: { loader: () => Promise.resolve({ code: 0 }) },
  save: { loader: () => Promise.resolve({ code: 0 }) },
  remove: { loader: () => Promise.resolve({ code: 0 }) }
};

const LayoutNextExample = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:Layout',
    'components-core:Menu',
    'components-core:FormInfo',
    'components-core:Filter',
    'components-core:TablePage@Table'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, Layout, Menu, FormInfo, Filter, Table] = remoteModules;
  const { Input, TextArea, SuperSelect } = FormInfo.fields;
  const { InputFilterItem, SuperSelectFilterItem } = Filter.fields;
  const { message } = antd;
  const { selectedRows: departmentSelectedRows, getRowSelection: getDepartmentRowSelection } = Table.useSelectedRow({
    rowKey: 'id'
  });
  const { selectedRows: categorySelectedRows, getRowSelection: getCategoryRowSelection } = Table.useSelectedRow({
    rowKey: 'id'
  });

  const menu = (
    <Menu
      items={[
        { path: &#96;${baseUrl}/department&#96;, label: '部门管理' },
        { path: &#96;${baseUrl}/category&#96;, label: '产品分类' }
      ]}
    />
  );

  const getDepartmentColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '部门名称', width: 160, renderType: 'main' },
    { name: 'code', title: '部门编码', width: 120 },
    { name: 'leader', title: '负责人', width: 120 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status]
    },
    { name: 'memberCount', title: '人数', width: 80 },
    { name: 'description', title: '描述', width: 240, renderType: 'description', ellipsis: true }
  ];

  const getCategoryColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '分类名称', width: 160, renderType: 'main' },
    { name: 'parent', title: '上级分类', width: 140 },
    { name: 'sort', title: '排序', width: 80 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => statusMap[item.status]
    },
    { name: 'description', title: '描述', width: 240, renderType: 'description', ellipsis: true }
  ];

  const getDepartmentFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="部门名称" rule="REQ LEN-2-50" />,
        <Input name="code" label="部门编码" rule="REQ LEN-2-20" disabled={action === 'edit'} />,
        <Input name="leader" label="负责人" rule="REQ LEN-2-20" />,
        <SuperSelect
          name="status"
          label="状态"
          single
          options={[
            { value: 'open', label: '启用' },
            { value: 'closed', label: '停用' }
          ]}
        />,
        <TextArea name="description" label="描述" rule="LEN-0-200" />
      ]}
    />
  );

  const getCategoryFormInner = () => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="分类名称" rule="REQ LEN-2-50" />,
        <Input name="parent" label="上级分类" rule="LEN-0-50" />,
        <Input name="sort" label="排序" rule="REQ NUMBER" />,
        <SuperSelect
          name="status"
          label="状态"
          single
          options={[
            { value: 'open', label: '启用' },
            { value: 'closed', label: '停用' }
          ]}
        />,
        <TextArea name="description" label="描述" rule="LEN-0-200" />
      ]}
    />
  );

  const pageProps = { menu, menuFixed: false };

  const departmentTableOptions = {
    bizName: '部门',
    keywordFilterName: 'keyword',
    keywordFilterLabel: '部门关键字',
    tableProps: {
      rowKey: 'id',
      renderMobile: renderOrgCard,
      renderCard: renderOrgCard,
      rowSelection: getDepartmentRowSelection(departmentList),
      selectedRows: departmentSelectedRows,
      pagination: { pageSize: 10, showSizeChanger: true, showQuickJumper: true },
      batchActions: [
        {
          key: 'enable',
          label: '批量启用',
          onClick: ({ selectedRowKeys }) => message.success(&#96;已启用 ${selectedRowKeys.length} 个部门&#96;)
        },
        {
          key: 'disable',
          label: '批量停用',
          onClick: ({ selectedRowKeys }) => message.warning(&#96;已停用 ${selectedRowKeys.length} 个部门&#96;)
        },
        {
          key: 'export',
          label: '批量导出',
          onClick: ({ selectedRowKeys }) => message.info(&#96;正在导出 ${selectedRowKeys.length} 个部门&#96;)
        }
      ]
    }
  };

  const departmentFilter = {
    list: [
      { type: InputFilterItem, props: { name: 'code', label: '部门编码' } },
      { type: InputFilterItem, props: { name: 'leader', label: '负责人' } },
      {
        type: SuperSelectFilterItem,
        props: {
          name: 'status',
          label: '状态',
          single: true,
          options: [
            { value: 'open', label: '启用' },
            { value: 'closed', label: '停用' }
          ]
        }
      }
    ]
  };

  const categoryTableOptions = {
    bizName: '分类',
    keywordFilterName: 'keyword',
    keywordFilterLabel: '分类关键字',
    tableProps: {
      rowKey: 'id',
      renderMobile: renderOrgCard,
      renderCard: renderOrgCard,
      rowSelection: getCategoryRowSelection(categoryList),
      selectedRows: categorySelectedRows,
      pagination: { pageSize: 10, showSizeChanger: true, showQuickJumper: true },
      batchActions: [
        {
          key: 'enable',
          label: '批量启用',
          onClick: ({ selectedRowKeys }) => message.success(&#96;已启用 ${selectedRowKeys.length} 个分类&#96;)
        },
        {
          key: 'disable',
          label: '批量停用',
          onClick: ({ selectedRowKeys }) => message.warning(&#96;已停用 ${selectedRowKeys.length} 个分类&#96;)
        }
      ]
    }
  };

  const categoryFilter = {
    list: [
      { type: InputFilterItem, props: { name: 'parent', label: '上级分类' } },
      {
        type: SuperSelectFilterItem,
        props: {
          name: 'status',
          label: '状态',
          single: true,
          options: [
            { value: 'open', label: '启用' },
            { value: 'closed', label: '停用' }
          ]
        }
      }
    ]
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { department: departmentApis, category: categoryApis } }}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path={&#96;${baseUrl}/*&#96;}
            element={
              <AppChildrenRouter
                baseUrl={baseUrl}
                list={[
                  {
                    index: true,
                    element: <Navigate to="department" replace />
                  },
                  {
                    path: 'department',
                    element: (
                      <BizUnit
                        isNext
                        name="department-list"
                        apis={departmentApis}
                        getColumns={getDepartmentColumns}
                        getFormInner={getDepartmentFormInner}
                        page={{ title: '部门管理', ...pageProps }}
                        options={departmentTableOptions}
                        filter={departmentFilter}
                      />
                    )
                  },
                  {
                    path: 'category',
                    element: (
                      <BizUnit
                        isNext
                        name="category-list"
                        apis={categoryApis}
                        getColumns={getCategoryColumns}
                        getFormInner={getCategoryFormInner}
                        page={{ title: '产品分类', ...pageProps }}
                        options={categoryTableOptions}
                        filter={categoryFilter}
                      />
                    )
                  }
                ]}
              />
            }
          />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}/department&#96;} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<LayoutNextExample />);

```

- 人才管理（SystemLayout 综合场景）(全屏)
- 参考 ai-talent-saas TenantAdmin：AppChildrenRouter + SystemLayout + BizUnit isNext children；@kne/system-layout 的 Page 承载标题，TablePageRender 渲染新版 TablePage；员工档案支持表格/卡片视图切换，覆盖 filter、tableProps.renderCard/batchActions/rowSelection。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),_systemLayout(@kne/system-layout),(@kne/system-layout/dist/index.css),appChildrenRouter(@kne/app-children-router),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: BizUnit, TablePageRender } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { default: SystemLayout, Page } = _systemLayout;
const { default: AppChildrenRouter } = appChildrenRouter;
const { Route, Routes, Navigate } = reactRouterDom;
const { Card, Col, Flex, Modal, Row, Tag, message } = antd;

const baseUrl = '/biz-unit-system-layout';

const employeeList = [
  {
    id: 1,
    name: '张明',
    employeeNo: 'E2024001',
    department: '技术研发部',
    position: '高级前端工程师',
    status: 'ACTIVE',
    email: 'zhangming@yunfan.com',
    phone: '13800138001'
  },
  {
    id: 2,
    name: '李芳',
    employeeNo: 'E2024002',
    department: '产品设计部',
    position: 'UI 设计师',
    status: 'ACTIVE',
    email: 'lifang@yunfan.com',
    phone: '13800138002'
  },
  {
    id: 3,
    name: '王强',
    employeeNo: 'E2024003',
    department: '市场营销部',
    position: '市场经理',
    status: 'RESIGN',
    email: 'wangqiang@yunfan.com',
    phone: '13800138003'
  },
  {
    id: 4,
    name: '赵雪',
    employeeNo: 'E2024004',
    department: '技术研发部',
    position: '后端工程师',
    status: 'ACTIVE',
    email: 'zhaoxue@yunfan.com',
    phone: '13800138004'
  }
];

const positionList = [
  {
    id: 1,
    name: '高级前端工程师',
    status: 'published',
    description: '负责核心业务前端架构与组件库建设',
    publishAt: '2025-06-01 10:00:00',
    createdAt: '2025-05-15 09:30:00'
  },
  {
    id: 2,
    name: 'UI 设计师',
    status: 'draft',
    description: '负责产品视觉规范与交互设计',
    publishAt: null,
    createdAt: '2025-05-20 14:20:00'
  },
  {
    id: 3,
    name: '市场经理',
    status: 'published',
    description: '负责华东区域品牌推广与渠道拓展',
    publishAt: '2025-05-28 16:00:00',
    createdAt: '2025-05-10 11:00:00'
  }
];

const employeeStatusMap = {
  ACTIVE: { type: 'success', text: '在职' },
  RESIGN: { type: 'default', text: '离职' }
};

const positionStatusMap = {
  published: { type: 'success', text: '已发布' },
  draft: { type: 'default', text: '草稿' }
};

const renderEmployeeCard = ({ dataSource = [] }) => (
  <Row gutter={[12, 12]}>
    {dataSource.map(item => {
      const status = employeeStatusMap[item.status] || { type: 'default', text: item.status };
      return (
        <Col span={12} key={item.id}>
          <Card size="small" title={item.name} extra={<Tag color={status.type}>{status.text}</Tag>}>
            <Flex vertical gap={8}>
              <span>
                {item.employeeNo} · {item.department}
              </span>
              <span>{item.position}</span>
              <span>{item.email}</span>
              <span>{item.phone}</span>
            </Flex>
          </Card>
        </Col>
      );
    })}
  </Row>
);

const SystemLayoutNextExample = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:FormInfo',
    'components-core:Filter',
    'components-core:TablePage@Table'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Filter, Table] = remoteModules;
  const { Input, TextArea, SuperSelect } = FormInfo.fields;
  const { InputFilterItem, SuperSelectFilterItem } = Filter.fields;
  const { selectedRows: employeeSelectedRows, getRowSelection: getEmployeeRowSelection } = Table.useSelectedRow({
    rowKey: 'id'
  });
  const { selectedRows: positionSelectedRows, getRowSelection: getPositionRowSelection } = Table.useSelectedRow({
    rowKey: 'id'
  });
  const [positionRefreshKey, setPositionRefreshKey] = React.useState(0);
  const [positions, setPositions] = React.useState(positionList);

  const employeeApis = {
    list: { loader: () => Promise.resolve({ pageData: employeeList, totalCount: employeeList.length }) },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) }
  };

  const positionApis = {
    list: { loader: () => Promise.resolve({ pageData: positions, totalCount: positions.length }) },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) }
  };

  const getEmployeeColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '姓名', width: 120, renderType: 'main' },
    { name: 'employeeNo', title: '工号', width: 120 },
    { name: 'department', title: '部门', width: 140 },
    { name: 'position', title: '岗位', width: 160 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => employeeStatusMap[item.status] || { type: 'default', text: item.status }
    },
    { name: 'email', title: '邮箱', width: 180 },
    { name: 'phone', title: '联系电话', width: 130 }
  ];

  const getPositionColumns = () => [
    { name: 'name', title: '岗位名称', width: 200, renderType: 'main' },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => positionStatusMap[item.status]
    },
    { name: 'description', title: '描述', width: 280, renderType: 'description', ellipsis: true },
    { name: 'publishAt', title: '发布时间', width: 170, format: 'datetime' },
    { name: 'createdAt', title: '创建时间', width: 170, format: 'datetime' }
  ];

  const getEmployeeFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="姓名" rule="REQ LEN-2-20" />,
        <Input name="employeeNo" label="工号" rule="REQ LEN-2-20" disabled={action === 'edit'} />,
        <Input name="department" label="部门" rule="REQ LEN-2-50" />,
        <Input name="position" label="岗位" rule="REQ LEN-2-50" />,
        <SuperSelect
          name="status"
          label="状态"
          single
          options={[
            { value: 'ACTIVE', label: '在职' },
            { value: 'RESIGN', label: '离职' }
          ]}
        />,
        <Input name="email" label="邮箱" rule="LEN-0-100" />,
        <Input name="phone" label="联系电话" rule="LEN-0-20" />
      ]}
    />
  );

  const getPositionFormInner = () => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="岗位名称" rule="REQ LEN-2-100" />,
        <TextArea name="description" label="岗位描述" rule="LEN-0-500" />
      ]}
    />
  );

  const handlePositionStatus = (id, status) => {
    const isPublish = status === 'published';
    Modal.confirm({
      title: isPublish ? '确认发布该岗位？' : '确认下线该岗位？',
      onOk: () => {
        setPositions(prev =>
          prev.map(item =>
            item.id === id
              ? {
                  ...item,
                  status,
                  publishAt: isPublish ? '2025-07-07 10:00:00' : item.publishAt
                }
              : item
          )
        );
        message.success(isPublish ? '岗位已发布' : '岗位已下线');
        setPositionRefreshKey(key => key + 1);
      }
    });
  };

  const getPositionActionList = ({ data, ...actionProps }) => {
    if (data.status === 'published') {
      return [
        {
          ...actionProps,
          data,
          children: '下线',
          onClick: () => handlePositionStatus(data.id, 'draft')
        }
      ];
    }
    return [
      {
        ...actionProps,
        data,
        children: '发布',
        onClick: () => handlePositionStatus(data.id, 'published')
      }
    ];
  };

  const renderBizPage = (title, renderProps) => (
    <Page title={title}>
      <TablePageRender {...renderProps} withPage={false} />
    </Page>
  );

  const employeePage = (
    <BizUnit
      isNext
      name="employee-list"
      apis={employeeApis}
      getColumns={getEmployeeColumns}
      getFormInner={getEmployeeFormInner}
      options={{
        bizName: '员工',
        keywordFilterName: 'keyword',
        keywordFilterLabel: '员工关键字',
        tableProps: {
          rowKey: 'id',
          renderCard: renderEmployeeCard,
          rowSelection: getEmployeeRowSelection(employeeList),
          selectedRows: employeeSelectedRows,
          pagination: { pageSize: 10, showSizeChanger: true, showQuickJumper: true },
          batchActions: [
            {
              key: 'export',
              label: '批量导出',
              onClick: ({ selectedRowKeys }) => message.info(&#96;正在导出 ${selectedRowKeys.length} 名员工档案&#96;)
            },
            {
              key: 'notify',
              label: '批量通知',
              onClick: ({ selectedRowKeys }) => message.success(&#96;已向 ${selectedRowKeys.length} 名员工发送通知&#96;)
            }
          ]
        }
      }}
      filter={{
        list: [
          { type: InputFilterItem, props: { name: 'id', label: 'ID' } },
          {
            type: SuperSelectFilterItem,
            props: {
              name: 'status',
              label: '状态',
              single: true,
              options: [
                { value: 'ACTIVE', label: '在职' },
                { value: 'RESIGN', label: '离职' }
              ]
            }
          }
        ]
      }}
    >
      {renderProps => renderBizPage('员工档案', renderProps)}
    </BizUnit>
  );

  const positionPage = (
    <BizUnit
      key={positionRefreshKey}
      isNext
      name="position-list"
      apis={positionApis}
      getColumns={getPositionColumns}
      getFormInner={getPositionFormInner}
      getActionList={getPositionActionList}
      options={{
        bizName: '岗位',
        formSize: 'default',
        keywordFilterName: 'keyword',
        keywordFilterLabel: '岗位关键字',
        tableProps: {
          rowKey: 'id',
          rowSelection: getPositionRowSelection(positions),
          selectedRows: positionSelectedRows,
          pagination: { pageSize: 10, showSizeChanger: true, showQuickJumper: true },
          batchActions: [
            {
              key: 'publish',
              label: '批量发布',
              onClick: ({ selectedRowKeys }) => message.success(&#96;已发布 ${selectedRowKeys.length} 个岗位&#96;)
            },
            {
              key: 'offline',
              label: '批量下线',
              onClick: ({ selectedRowKeys }) => message.warning(&#96;已下线 ${selectedRowKeys.length} 个岗位&#96;)
            }
          ]
        }
      }}
    >
      {renderProps => renderBizPage('岗位管理', renderProps)}
    </BizUnit>
  );

  return (
    <PureGlobal preset={{ ...preset, apis: { employee: employeeApis, position: positionApis } }}>
      <SystemLayout
        userInfo={{
          name: '张明',
          description: 'HR 管理员 · 杭州云帆科技'
        }}
        menu={{
          base: baseUrl,
          items: [
            { path: '/employee', label: '员工档案', icon: 'icon-groups_2' },
            { path: '/position', label: '岗位管理', icon: 'icon-assignment' }
          ]
        }}
      >
        <Routes>
          <Route
            path={&#96;${baseUrl}/*&#96;}
            element={
              <AppChildrenRouter
                baseUrl={baseUrl}
                list={[
                  {
                    index: true,
                    element: <Navigate to="employee" replace />
                  },
                  {
                    path: 'employee',
                    element: employeePage
                  },
                  {
                    path: 'position',
                    element: positionPage
                  }
                ]}
              />
            }
          />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}/employee&#96;} replace />} />
        </Routes>
      </SystemLayout>
    </PureGlobal>
  );
});

render(<SystemLayoutNextExample />);

```

- 订单中心（StateBarPage 自定义布局）
- 场景：订单管理。StateBarPage 状态栏（按付款状态）+ BizUnit children + TablePageRender；行内启用/禁用（setStatus）、编辑、删除。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit, TablePageRender } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Button, Space } = antd;

const initialOrderList = [
  {
    id: 'ORD-2025-001',
    customerName: '杭州云帆科技有限公司',
    amount: 45800,
    payStatus: 'pending',
    status: 'open',
    orderDate: '2025-07-01',
    description: '企业版 SaaS 年度订阅 + API 流量包'
  },
  {
    id: 'ORD-2025-002',
    customerName: '上海智联信息技术有限公司',
    amount: 128000,
    payStatus: 'paid',
    status: 'open',
    orderDate: '2025-07-02',
    description: '私有化部署许可及首年维保'
  },
  {
    id: 'ORD-2025-003',
    customerName: '北京星辰数据服务有限公司',
    amount: 8900,
    payStatus: 'cancelled',
    status: 'closed',
    orderDate: '2025-06-28',
    description: '增值包续费，客户主动取消'
  },
  {
    id: 'ORD-2025-004',
    customerName: '深圳创新互联科技有限公司',
    amount: 23600,
    payStatus: 'pending',
    status: 'open',
    orderDate: '2025-07-03',
    description: '席位扩容 20 个，待财务确认'
  }
];

const payStatusMap = {
  pending: { type: 'warning', text: '待付款' },
  paid: { type: 'success', text: '已付款' },
  cancelled: { type: 'default', text: '已取消' }
};

const enableStatusMap = {
  open: { type: 'success', text: '已启用' },
  closed: { type: 'default', text: '已禁用' }
};

const ChildrenNextExample = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:FormInfo',
    'components-core:Filter',
    'components-core:Layout',
    'components-core:Layout@StateBarPage'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Filter, Layout, StateBarPage] = remoteModules;
  const { Input, TextArea } = FormInfo.fields;
  const { InputFilterItem } = Filter.fields;
  const { message } = antd;
  const [activeKey, setActiveKey] = React.useState('all');
  const [orders, setOrders] = React.useState(initialOrderList);

  const countByPayStatus = payStatus =>
    payStatus === 'all' ? orders.length : orders.filter(item => item.payStatus === payStatus).length;

  const getColumns = () => [
    { name: 'id', title: '订单号', width: 150, renderType: 'main' },
    { name: 'customerName', title: '客户名称', width: 200 },
    { name: 'amount', title: '金额（元）', width: 120 },
    {
      name: 'payStatus',
      title: '付款状态',
      width: 100,
      renderType: 'status',
      getValueOf: item => payStatusMap[item.payStatus]
    },
    {
      name: 'status',
      title: '启用状态',
      width: 100,
      renderType: 'tag',
      getValueOf: item => enableStatusMap[item.status]
    },
    { name: 'orderDate', title: '下单日期', width: 120, format: 'date' },
    { name: 'description', title: '备注', width: 240, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="customerName" label="客户名称" rule="REQ LEN-2-100" />,
        <Input name="amount" label="金额（元）" rule="REQ" disabled={action === 'edit'} />,
        <TextArea name="description" label="订单备注" />
      ]}
    />
  );

  const filteredList =
    activeKey === 'all' ? orders : orders.filter(item => item.payStatus === activeKey);

  const apis = {
    list: { loader: () => Promise.resolve({ pageData: filteredList, totalCount: filteredList.length }) },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) },
    setStatus: ({ data }) => ({
      loader: () => {
        setOrders(prev =>
          prev.map(item =>
            item.id === data.id
              ? { ...item, status: item.status === 'open' ? 'closed' : 'open' }
              : item
          )
        );
        return Promise.resolve({ code: 0 });
      }
    })
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { order: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <StateBarPage
          page={{
            title: '订单中心',
            titleExtra: (
              <Space>
                <Button onClick={() => message.info('打开对账报表')}>对账报表</Button>
                <Button type="primary" onClick={() => message.success('导出任务已创建')}>
                  导出订单
                </Button>
              </Space>
            )
          }}
          stateBar={{
            activeKey,
            onChange: setActiveKey,
            stateOption: [
              { tab: &#96;全部 (${countByPayStatus('all')})&#96;, key: 'all' },
              { tab: &#96;待付款 (${countByPayStatus('pending')})&#96;, key: 'pending' },
              { tab: &#96;已付款 (${countByPayStatus('paid')})&#96;, key: 'paid' },
              { tab: &#96;已取消 (${countByPayStatus('cancelled')})&#96;, key: 'cancelled' }
            ]
          }}
        >
          <BizUnit
            key={activeKey}
            isNext
            name="order-list-state-bar"
            apis={apis}
            getColumns={getColumns}
            getFormInner={getFormInner}
            options={{
              bizName: '订单',
              keywordFilterName: 'customerName',
              keywordFilterLabel: '客户名称',
              openStatus: 'open',
              closedStatus: 'closed',
              openButtonProps: { children: '启用' },
              closeButtonProps: { children: '禁用' },
              closeMessage: '禁用后该订单将停止履约流程，确定继续？',
              removeMessage: '删除后订单数据不可恢复，确定删除？'
            }}
            filter={{
              list: [
                {
                  type: InputFilterItem,
                  props: { name: 'customerName', label: '客户名称' }
                }
              ]
            }}
          >
            {renderProps => <TablePageRender {...renderProps} withPage={false} />}
          </BizUnit>
        </StateBarPage>
      </Layout>
    </PureGlobal>
  );
});

render(<ChildrenNextExample />);

```

- 项目管理（状态控制）
- 场景：项目台账。覆盖 apis.setStatus、options.openStatus/closedStatus、openButtonProps/closeButtonProps、closeMessage、renderType:status。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const StatusControlNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:FormInfo', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Layout] = remoteModules;
  const { Input, TextArea } = FormInfo.fields;

  const statusMap = {
    active: { type: 'success', text: '进行中' },
    paused: { type: 'warning', text: '已暂停' },
    completed: { type: 'default', text: '已完成' }
  };

  const getColumns = () => [
    { name: 'id', title: 'ID', width: 80, renderType: 'id' },
    { name: 'name', title: '项目名称', width: 180, renderType: 'main' },
    { name: 'code', title: '项目编码', width: 140 },
    {
      name: 'status',
      title: '状态',
      width: 100,
      renderType: 'status',
      getValueOf: item => statusMap[item.status] || { type: 'default', text: item.status }
    },
    { name: 'progress', title: '进度', width: 100 },
    { name: 'description', title: '描述', width: 280, renderType: 'description', ellipsis: true }
  ];

  const getFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="项目名称" rule="REQ LEN-2-100" />,
        <Input name="code" label="项目编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <TextArea name="description" label="项目描述" />
      ]}
    />
  );

  const apis = {
    list: {
      loader: () =>
        Promise.resolve({
          pageData: [
            { id: 1, name: '企业官网重构', code: 'web-rebuild', status: 'active', progress: '75%', description: '全新企业官网设计与开发' },
            { id: 2, name: '移动端APP开发', code: 'mobile-app', status: 'active', progress: '45%', description: 'iOS和Android双端应用开发' },
            { id: 3, name: '数据分析平台', code: 'data-platform', status: 'paused', progress: '30%', description: '企业级数据分析与可视化平台' },
            { id: 4, name: '客户管理系统', code: 'crm', status: 'completed', progress: '100%', description: '客户关系管理系统升级' },
            { id: 5, name: '内部OA系统', code: 'oa-system', status: 'active', progress: '60%', description: '办公自动化系统建设' }
          ],
          totalCount: 5
        })
    },
    create: { loader: () => Promise.resolve({ code: 0 }) },
    save: { loader: () => Promise.resolve({ code: 0 }) },
    remove: { loader: () => Promise.resolve({ code: 0 }) },
    setStatus: { loader: () => Promise.resolve({ code: 0 }) }
  };

  return (
    <PureGlobal preset={{ ...preset, apis: { project: apis } }}>
      <Layout navigation={{ isFixed: false }}>
        <BizUnit
          isNext
          name="project-list-next"
          page={{ title: '项目管理' }}
          apis={apis}
          getColumns={getColumns}
          getFormInner={getFormInner}
          options={{
            bizName: '项目',
            openStatus: 'active',
            closedStatus: 'paused',
            openButtonProps: { children: '启动' },
            closeButtonProps: { children: '暂停' },
            removeMessage: '删除后项目相关数据不可恢复，确定删除？',
            closeMessage: '确定要暂停该项目吗？暂停后项目将停止所有自动任务。'
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<StatusControlNextExample />);

```

- Actions 子组件
- Actions 独立使用：默认渲染、getActionList 追加按钮、children 自定义按钮布局（moreType/itemClassName）。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit, Actions } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Tag } = antd;

const ActionsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:FormInfo', 'components-core:ButtonGroup']
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, ButtonGroup] = remoteModules;

  const activeData = { id: 1, name: '系统管理员', code: 'admin', type: 'custom', status: 'open' };
  const closedData = { id: 2, name: '已禁用角色', code: 'disabled-role', type: 'custom', status: 'closed' };

  const mockApis = {
    save: { loader: () => ({ code: 0 }) },
    remove: { loader: () => ({ code: 0 }) },
    setStatus: { loader: () => ({ code: 0 }) }
  };

  const mockOptions = {
    bizName: '角色',
    openStatus: 'open',
    closedStatus: 'closed',
    editButtonProps: { children: '编辑' },
    removeButtonProps: { children: '删除' },
    removeMessage: '确定删除该角色？'
  };

  const mockGetFormInner = () => (
    <FormInfo
      column={1}
      list={[<FormInfo.fields.Input name="name" label="角色名称" rule="REQ LEN-2-50" />]}
    />
  );

  const getActionList = ({ data, ...props }) => [
    {
      ...props,
      name: 'customView',
      children: '查看权限',
      onClick: () => console.log('查看权限', data.code)
    }
  ];

  return (
    <PureGlobal preset={preset}>
      <Flex vertical gap={20}>
        <div>Actions 可脱离 BizUnit 单独使用，适用于自定义表格或详情页操作区：</div>

        <Flex vertical gap={8}>
          <Tag>默认渲染（moreType=&quot;link&quot;）</Tag>
          <Actions
            moreType="link"
            data={activeData}
            apis={mockApis}
            options={mockOptions}
            getFormInner={mockGetFormInner}
            onSuccess={() => console.log('操作成功，刷新列表')}
          />
        </Flex>

        <Flex vertical gap={8}>
          <Tag>getActionList 追加自定义按钮</Tag>
          <Actions
            moreType="link"
            data={activeData}
            apis={mockApis}
            options={mockOptions}
            getFormInner={mockGetFormInner}
            getActionList={getActionList}
            onSuccess={() => console.log('操作成功')}
          />
        </Flex>

        <Flex vertical gap={8}>
          <Tag>children 自定义按钮布局（moreType=&quot;button&quot;）</Tag>
          <Actions
            data={closedData}
            apis={mockApis}
            options={mockOptions}
            getFormInner={mockGetFormInner}
            onSuccess={() => console.log('操作成功')}
          >
            {({ list, moreType, itemClassName }) => (
              <ButtonGroup moreType="button" list={list} itemClassName={itemClassName || 'action-item'} />
            )}
          </Actions>
        </Flex>
      </Flex>
    </PureGlobal>
  );
});

render(<ActionsExample />);

```

- Legacy 用法（已废弃）
- 【已废弃】旧版 API：filter、type/valueOf 列、getFilterValue、topOptionsSize。仅供维护旧代码对照。
- _BizUnit(@components/BizUnit),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: BizUnit } = _BizUnit;
const { default: preset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Tabs } = antd;

const CustomAction = createWithRemoteLoader({
  modules: ['components-core:Modal@useModal']
})(({ remoteModules, data, ...props }) => {
  const [useModal] = remoteModules;
  const modal = useModal();
  return (
    <a
      {...props}
      onClick={() => {
        modal({
          title: '查看权限',
          size: 'small',
          children: &#96;当前角色【${data.name}】拥有以下权限：\n- 用户管理\n- 角色管理\n- 系统设置&#96;
        });
      }}
    >
      查看权限
    </a>
  );
});

const LegacyExamples = createWithRemoteLoader({
  modules: [
    'components-core:Global@PureGlobal',
    'components-core:FormInfo',
    'components-core:Filter'
  ]
})(({ remoteModules }) => {
  const [PureGlobal, FormInfo, Filter] = remoteModules;
  const { Input, TextArea, SuperSelect } = FormInfo.fields;
  const { SuperSelectFilterItem } = Filter.fields;

  const roleApis = {
    list: {
      loader: () => ({
        pageData: [
          { id: 1, name: '系统管理员', code: 'admin', status: 'open', description: '拥有系统所有权限，可进行系统配置和用户管理' },
          { id: 2, name: '部门经理', code: 'manager', status: 'open', description: '管理本部门人员和项目，审批部门内事务' },
          { id: 3, name: '普通员工', code: 'employee', status: 'closed', description: '基础访问权限，可查看和编辑个人相关数据' },
          { id: 4, name: '访客', code: 'guest', status: 'open', description: '只读权限，仅可查看公开信息' }
        ],
        totalCount: 4
      })
    },
    create: { loader: () => ({ code: 0, data: { id: Date.now() } }) },
    save: { loader: () => ({ code: 0 }) },
    remove: { loader: () => ({ code: 0 }) },
    setStatus: { loader: () => ({ code: 0 }) }
  };

  const customActionApis = {
    list: {
      loader: () => ({
        pageData: [
          { id: 1, name: '系统管理员', code: 'admin', type: 'system', status: 'open', description: '拥有系统所有权限' },
          { id: 2, name: '部门经理', code: 'manager', type: 'custom', status: 'open', description: '管理本部门人员' },
          { id: 3, name: '普通员工', code: 'employee', type: 'custom', status: 'closed', description: '基础访问权限' },
          { id: 4, name: '访客', code: 'guest', type: 'custom', status: 'open', description: '只读权限' }
        ],
        totalCount: 4
      })
    },
    create: { loader: () => ({ code: 0 }) },
    save: { loader: () => ({ code: 0 }) },
    remove: { loader: () => ({ code: 0 }) },
    setStatus: { loader: () => ({ code: 0 }) }
  };

  const deptApis = {
    list: {
      loader: () => ({
        pageData: [
          { id: 1, name: '技术研发部', code: 'tech', status: 'active', memberCount: 45, description: '负责产品技术研发和创新' },
          { id: 2, name: '产品设计部', code: 'design', status: 'active', memberCount: 18, description: '负责产品 UI/UX 设计' },
          { id: 3, name: '市场营销部', code: 'marketing', status: 'active', memberCount: 25, description: '负责市场推广和品牌建设' },
          { id: 4, name: '客户服务部', code: 'service', status: 'paused', memberCount: 30, description: '负责客户支持和售后服务' },
          { id: 5, name: '人力资源部', code: 'hr', status: 'active', memberCount: 12, description: '负责人才招聘和员工关系' }
        ],
        totalCount: 5
      })
    },
    create: { loader: () => ({ code: 0 }) },
    save: { loader: () => ({ code: 0 }) },
    remove: { loader: () => ({ code: 0 }) },
    setStatus: { loader: () => ({ code: 0 }) }
  };

  const projectApis = {
    list: {
      loader: () => ({
        pageData: [
          { id: 1, name: '企业官网重构', code: 'web-rebuild', status: 'active', progress: '75%', description: '全新企业官网设计与开发' },
          { id: 2, name: '移动端APP开发', code: 'mobile-app', status: 'active', progress: '45%', description: 'iOS和Android双端应用开发' },
          { id: 3, name: '数据分析平台', code: 'data-platform', status: 'paused', progress: '30%', description: '企业级数据分析与可视化平台' },
          { id: 4, name: '客户管理系统', code: 'crm', status: 'completed', progress: '100%', description: '客户关系管理系统升级' },
          { id: 5, name: '内部OA系统', code: 'oa-system', status: 'active', progress: '60%', description: '办公自动化系统建设' }
        ],
        totalCount: 5
      })
    },
    create: { loader: () => ({ code: 0 }) },
    save: { loader: () => ({ code: 0 }) },
    remove: { loader: () => ({ code: 0 }) },
    setStatus: { loader: () => ({ code: 0 }) }
  };

  const roleColumns = () => [
    { name: 'id', title: 'ID', type: 'serialNumber', primary: false, hover: false },
    { name: 'name', title: '角色名称', type: 'mainInfo', primary: false, hover: false },
    { name: 'code', title: '角色编码' },
    {
      name: 'status',
      title: '状态',
      type: 'tag',
      valueOf: ({ status }) => ({
        type: status === 'open' ? 'success' : 'default',
        text: status === 'open' ? '已启用' : '已禁用'
      })
    },
    { name: 'description', title: '描述', type: 'description', ellipsis: true }
  ];

  const customActionColumns = () => [
    { name: 'id', title: 'ID', type: 'serialNumber', primary: false, hover: false },
    { name: 'name', title: '角色名称', type: 'mainInfo', primary: false, hover: false },
    { name: 'code', title: '角色编码' },
    {
      name: 'type',
      title: '类型',
      type: 'tag',
      valueOf: ({ type }) => ({
        type: type === 'system' ? 'default' : 'info',
        text: type === 'system' ? '系统' : '自定义'
      })
    },
    { name: 'description', title: '描述', type: 'description', ellipsis: true }
  ];

  const deptColumns = () => [
    { name: 'id', title: 'ID', type: 'serialNumber', primary: false, hover: false },
    { name: 'name', title: '部门名称', type: 'mainInfo', primary: false, hover: false },
    { name: 'code', title: '部门编码' },
    {
      name: 'status',
      title: '状态',
      type: 'tag',
      valueOf: ({ status }) => ({
        type: status === 'active' ? 'success' : 'warning',
        text: status === 'active' ? '运营中' : '已暂停'
      })
    },
    { name: 'memberCount', title: '成员数量' },
    { name: 'description', title: '描述', type: 'description', ellipsis: true }
  ];

  const projectColumns = () => [
    { name: 'id', title: 'ID', type: 'serialNumber', primary: false, hover: false },
    { name: 'name', title: '项目名称', type: 'mainInfo', primary: false, hover: false },
    { name: 'code', title: '项目编码' },
    {
      name: 'status',
      title: '状态',
      type: 'tag',
      valueOf: ({ status }) => {
        const statusMap = {
          active: { type: 'success', text: '进行中' },
          paused: { type: 'warning', text: '已暂停' },
          completed: { type: 'default', text: '已完成' }
        };
        return statusMap[status] || { type: 'default', text: status };
      }
    },
    { name: 'progress', title: '进度' },
    { name: 'description', title: '描述', type: 'description', ellipsis: true }
  ];

  const roleFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="角色名称" rule="REQ LEN-2-50" />,
        <Input name="code" label="角色编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <TextArea name="description" label="描述" />
      ]}
    />
  );

  const deptFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="部门名称" rule="REQ LEN-2-50" />,
        <Input name="code" label="部门编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <SuperSelect
          name="parentId"
          label="上级部门"
          api={{ loader: () => ({ pageData: [{ id: 1, name: '总公司' }], totalCount: 1 }) }}
          valueKey="id"
          labelKey="name"
          single
        />,
        <TextArea name="description" label="描述" />
      ]}
    />
  );

  const projectFormInner = ({ action }) => (
    <FormInfo
      column={1}
      list={[
        <Input name="name" label="项目名称" rule="REQ LEN-2-100" />,
        <Input name="code" label="项目编码" rule="REQ LEN-2-50" disabled={action === 'edit'} />,
        <TextArea name="description" label="项目描述" />
      ]}
    />
  );

  const getActionList = ({ data, ...props }) => {
    return ['remove', 'setStatusOpen', 'setStatusClose', 'save']
      .map(name => ({
        name,
        reset: ({ hidden }) => ({ name, hidden: hidden || data.type === 'system' })
      }))
      .concat([
        {
          ...props,
          buttonComponent: CustomAction,
          data,
          hidden: data.code === 'admin'
        }
      ]);
  };

  const filter = [
    [
      <SuperSelectFilterItem
        name="status"
        label="状态"
        options={[
          { value: 'active', label: '运营中' },
          { value: 'paused', label: '已暂停' }
        ]}
      />,
      <SuperSelectFilterItem
        name="type"
        label="类型"
        options={[
          { value: 'tech', label: '技术部门' },
          { value: 'business', label: '业务部门' },
          { value: 'support', label: '支持部门' }
        ]}
      />
    ]
  ];

  return (
    <PureGlobal
      preset={{
        ...preset,
        apis: {
          role: roleApis,
          dept: deptApis,
          project: projectApis
        }
      }}
    >
      <Tabs
        items={[
          {
            key: 'base',
            label: '基础用法',
            children: (
              <BizUnit
                isNext={false}
                name="role-list-legacy"
                apis={roleApis}
                getColumns={roleColumns}
                getFormInner={roleFormInner}
                options={{ bizName: '角色' }}
              />
            )
          },
          {
            key: 'custom-actions',
            label: '自定义操作',
            children: (
              <BizUnit
                isNext={false}
                name="role-list-custom-actions"
                apis={customActionApis}
                getColumns={customActionColumns}
                getFormInner={roleFormInner}
                getActionList={getActionList}
                options={{ bizName: '角色' }}
              />
            )
          },
          {
            key: 'with-filter',
            label: '带筛选',
            children: (
              <BizUnit
                isNext={false}
                name="dept-list-legacy"
                apis={deptApis}
                getColumns={deptColumns}
                getFormInner={deptFormInner}
                filter={filter}
                options={{ bizName: '部门' }}
              />
            )
          },
          {
            key: 'status-control',
            label: '状态控制',
            children: (
              <BizUnit
                isNext={false}
                name="project-list-legacy"
                apis={projectApis}
                getColumns={projectColumns}
                getFormInner={projectFormInner}
                options={{
                  bizName: '项目',
                  openStatus: 'active',
                  closedStatus: 'paused',
                  openButtonProps: { children: '启动' },
                  closeButtonProps: { children: '暂停' },
                  closeMessage: '确定要暂停该项目吗？暂停后项目将停止所有自动任务。'
                }}
              />
            )
          }
        ]}
      />
    </PureGlobal>
  );
});

render(<LegacyExamples />);

```

### API

#### BizUnit

高度封装的 CRUD 业务单元组件，内置列表、关键字搜索、筛选、创建、编辑、删除、状态切换等能力。通过配置 `apis`、`getColumns`、
`getFormInner` 即可快速落地标准列表页，操作列由组件自动追加。

##### 模式说明

|       | isNext（新建模块必用）                         | Legacy（已废弃）        |
|-------|----------------------------------------|--------------------|
| 启用    | `isNext`                               | 默认，不传 `isNext`     |
| 表格    | `Layout.TablePage` + `@kne/table-page` | `Table.TablePage`  |
| 外层要求  | **须在 `Layout` 内**                      | 无                  |
| 列配置   | `renderType`、`getValueOf`              | `type`、`valueOf`   |
| 筛选    | `filter`（`{ list }` 一维数组）       | `filter`（二维数组） |
| 页面标题  | `page.title`                           | 自行布局               |
| 关键字搜索 | TablePage 内置 `search`                  | 顶部 `SearchInput`   |
| 操作按钮  | TablePage 工具栏 `buttonGroup`（移动端为底部 ButtonFooter） | 顶部创建按钮 |

##### 属性

| 属性名                | 说明                                      | 类型              | 默认值   |
|--------------------|-----------------------------------------|-----------------|-------|
| isNext             | 启用新版表格与 API                             | Boolean         | false |
| apis               | API 配置对象                                | Object          | {}    |
| getColumns         | 列配置函数，返回列数组（不含操作列）                      | Function        | -     |
| getFormInner       | 表单内容函数，返回表单 JSX                         | Function        | -     |
| getActionList      | 操作列表函数，自定义行内按钮                          | Function        | -     |
| name               | 表格名称（缓存等）                               | String          | -     |
| page               | isNext 模式页面配置，如 `{ title }`             | Object          | -     |
| options            | 全局配置选项                                  | Object          | {}    |
| filter             | 筛选配置；isNext 为 `{ list }` 对象，Legacy 为二维数组 | Array \| Object | -     |
| allowKeywordSearch | 是否显示关键字搜索                               | Boolean         | true  |
| topOptionsSize     | Legacy 模式顶部搜索框尺寸                        | String          | -     |
| titleExtra         | 操作区额外内容（创建按钮旁）；isNext 渲染到工具栏 `buttonGroup`   | ReactNode       | null  |
| children           | 自定义渲染函数，接管布局                            | Function        | -     |
| onMount            | 组件挂载回调                                  | Function        | -     |
| onFilterChange     | 筛选变更回调                                  | Function        | -     |
| searchParamsValue  | 与 Filter `useSearchParamsValue` / TablePage `filter.searchParamsValue` 同参。可传 `{ fields, searchParams?, setSearchParams? }`，或简写为 fields 数组（`string` / `{ name, label, labelKey? }`）。`labelKey` 为选中值展示文案的 URL key。未传 searchParams 时用路由 `useSearchParams`。**isNext 下无论筛选项写在顶层 `filter`/`filterList` 还是 `options.tableProps.filter`，都会把本配置合并进 TablePage** | Object \| Array | -     |

##### apis

| 属性名       | 说明     | 类型                |
|-----------|--------|-------------------|
| list      | 列表接口   | Object / Function |
| create    | 创建接口   | Object / Function |
| save      | 编辑保存接口 | Object / Function |
| remove    | 删除接口   | Object / Function |
| setStatus | 状态切换接口 | Object / Function |

`create` / `save` / `remove` 支持函数形式，用于组装请求体：

```javascript
save: ({ formData, data }) =>
  Object.assign({}, apis.myEntity.save, { data: { ...formData, id: data.id } })
```

**isNext 列表数据格式**：接口返回 `{ pageData: [...], totalCount: number }`（`total` 亦可）。组件通过 `dataFormat` 转为
TablePage 所需的 `{ list, total }`。

##### options

| 属性名                  | 说明                                                           | 类型                | 默认值                                        |
|----------------------|--------------------------------------------------------------|-------------------|--------------------------------------------|
| bizName              | 业务名称（弹窗标题、确认文案）                                              | String            | ''                                         |
| createButtonProps    | 创建按钮属性                                                       | Object            | `{ children: '添加', type: 'primary' }`      |
| editButtonProps      | 编辑按钮                                                         | Object            | `{ children: '编辑' }`                       |
| removeButtonProps    | 删除按钮                                                         | Object            | `{ children: '删除' }`                       |
| openButtonProps      | 开启按钮                                                         | Object            | `{ children: '开启' }`                       |
| closeButtonProps     | 关闭按钮                                                         | Object            | `{ children: '关闭' }`                       |
| tableProps           | 表格属性；isNext 下可传 `rowSelection`、`batchActions`、`pagination`、`buttonGroup`（`list` 追加在创建按钮之后）等 | Object            | `{ pagination: { paramsType: 'params' } }` |
| showLength           | 操作列外显按钮数，其余收入三点菜单；不传时默认 `0`（全部收入三点）                         | Number            | `0`                                        |
| optionsColumn        | 合并进自动追加的操作列（如 `width` / `min` / `max`）；isNext 默认列宽为 48/40/160 | Object            | -                                          |
| keywordFilterName    | 关键字搜索字段名                                                     | String            | 'keyword'                                  |
| keywordFilterLabel   | 关键字搜索标签                                                      | String            | '关键字'                                      |
| formSize             | 表单弹窗尺寸                                                       | String            | 'small'                                    |
| formProps            | 表单属性                                                         | Object / Function | -                                          |
| formModalProps       | 表单弹窗属性                                                       | Object            | -                                          |
| createFormModalProps | 创建弹窗属性                                                       | Object            | -                                          |
| editFormModalProps   | 编辑弹窗属性                                                       | Object            | -                                          |
| openStatus           | 开启状态值                                                        | String            | 'open'                                     |
| closedStatus         | 关闭状态值                                                        | String            | 'closed'                                   |
| removeMessage        | 删除确认提示                                                       | String            | -                                          |
| closeMessage         | 关闭确认提示                                                       | String            | -                                          |
| saveData             | 编辑时数据处理                                                      | Function          | -                                          |
| getFilterValue       | Legacy 筛选值转换                                                 | Function          | -                                          |
| mapFilterValue       | 筛选值映射（isNext：即使无筛选项也会挂到 TablePage，保证 create/reload 仍带固定 filter） | Function          | -                                          |

##### filter（isNext）

传给 TablePage 内置筛选，结构为 `{ list }`，`list` 为**一维数组**，每项 `{ type, props }`：

```javascript
filter = {
  list: [
    {
      type: SuperSelectFilterItem,  // 来自 Filter.fields
      props: { name: 'status', label: '状态', single: true, options: [...] }
    }
  ]
}
```

- 勿使用 legacy 的二维数组，勿传 `displayLine`
- 筛选项组件从 `Filter.fields` 解构（`InputFilterItem`、`SuperSelectFilterItem`、`DateRangeFilterItem` 等）

##### getColumns

返回列配置数组，**不含操作列**（操作列由组件自动追加）。

###### isNext 列配置（推荐）

遵循 `@kne/table-page`：

| 配置         | 说明                                                      |
|------------|---------------------------------------------------------|
| name       | 字段名                                                     |
| title      | 列标题                                                     |
| width      | 列宽                                                      |
| renderType | `main`、`small`、`tag`、`status`、`description`、`options` 等 |
| getValueOf | 取值函数；tag/status 返回 `{ type, text }`                     |
| format     | `date`、`datetime`                                       |
| ellipsis   | 超出省略                                                    |
| fixed      | 固定列，如 `'right'`                                         |

枚举列可加载 `Enum` 组件，在 `getValueOf` 中通过 `valueOf` 渲染。

###### Legacy 列配置（已废弃）

| type         | 说明                               |
|--------------|----------------------------------|
| serialNumber | 序号                               |
| mainInfo     | 主信息                              |
| tag          | 标签，`valueOf` 返回 `{ type, text }` |
| description  | 描述                               |
| datetime     | 日期时间                             |
| avatar       | 头像                               |

##### getFormInner

| 参数      | 说明     | 类型                     |
|---------|--------|------------------------|
| action  | 操作类型   | `'create'` \| `'edit'` |
| apis    | API 配置 | Object                 |
| options | 配置选项   | Object                 |
| data    | 当前行数据（仅 `edit`） | Object          |

使用 `FormInfo` 及 `FormInfo.fields` 定义字段。

##### getActionList

返回操作按钮配置数组，支持以下形式：

| 形式                                            | 说明                                       |
|-----------------------------------------------|------------------------------------------|
| `{ name, reset }`                             | 重置内置按钮；`reset` 接收原配置返回新配置（可设 `hidden` 等） |
| `{ name }`                                    | 引用内置按钮名                                  |
| `{ buttonComponent, children, hidden, data }` | 自定义按钮组件                                  |

**内置按钮名**：`remove`、`save`、`setStatusOpen`、`setStatusClose`

独立按钮组件内通过 `usePreset()` 获取 `ajax` 与 `apis`，成功后调用 `onSuccess` 刷新列表。

##### children

函数子节点，用于自定义列表外层布局。推荐配合 `@kne/system-layout`（无需 `components-core` 的 Layout / Page）：

1. 模块入口使用 `@kne/app-children-router` 的 `AppChildrenRouter` 管理子路由；示例环境外层用 `Layout` / `SystemLayout` 包裹
   `Routes`，`AppChildrenRouter` 不设 `element`（若使用 `element` 布局壳，须在壳内渲染 `<Outlet />`）
2. `SystemLayout` 提供侧栏菜单，包裹 `Routes` 与 `AppChildrenRouter`
3. `BizUnit` 开启 `isNext`，通过 `children` 回调渲染
4. `@kne/system-layout` 的 `Page` 承载 `title`；操作按钮已并入 `tableOptions.buttonGroup`，随表格工具栏渲染，无需再传 `extra`
5. `TablePageRender` 渲染新版 `components-core:TablePage`（`isNext` 时自动跳过 `Layout@TablePage` 外壳）

须引入 `@kne/system-layout/dist/index.css`。无需 `children` 时，`BizUnit isNext` 默认渲染 `Layout@TablePage`，配合
`AppChildrenRouter` + `page.menu` 实现多列表页。带状态 Tab 的列表页可配合 `StateBarPage`（`components-core`）。

回调参数：

| 参数           | isNext             | Legacy                      |
|--------------|--------------------|-----------------------------|
| isNext       | boolean            | boolean                     |
| filter       | `filter` 配置对象 | `{ value, onChange, list }` |
| topOptions   | `null`（操作已在 `tableOptions.buttonGroup`） | 顶部区域                        |
| titleExtra   | 同 topOptions       | FilterProvider 包裹的顶部        |
| tableOptions | 传给 TablePage 的完整配置（含 `buttonGroup` 操作按钮组） | 同上                          |

#### Actions

行内操作按钮区域，通常由 BizUnit 内部使用，也可单独引用。

| 属性名           | 说明            | 类型       | 默认值    |
|---------------|---------------|----------|--------|
| moreType      | 更多按钮类型        | String   | 'link' |
| itemClassName | 按钮项 className | String   | -      |
| className     | 传给 ButtonGroup 根节点 | String   | -      |
| place         | 传给 ButtonGroup。默认左对齐；卡片靠右时自行传 `end` | String   | `'start'` |
| getActionList | 操作列表函数        | Function | -      |
| getFormInner  | 表单内容函数        | Function | -      |
| data          | 当前行数据         | Object   | -      |
| apis          | API 配置        | Object   | -      |
| options       | 配置选项          | Object   | -      |
| onSuccess     | 操作成功回调        | Function | -      |
| children      | 自定义渲染         | Function | -      |

#### TablePageRender

表格页面渲染组件，配合 `children` 自定义布局。

| 属性名          | 说明                                   | 类型        |
|--------------|--------------------------------------|-----------|
| filter       | 筛选配置                                 | Object    |
| titleExtra   | 标题额外内容                               | ReactNode |
| tableOptions | 表格配置（来自 `children` 回调）               | Object    |
| page         | 页面配置（legacy 模式传给 `Layout@TablePage`） | Object    |

**渲染逻辑**：

- `tableOptions.isNext === true`：渲染新版 `components-core:TablePage`，供 `@kne/system-layout` 的 `Page` 等外层容器使用
- 否则：渲染 `components-core:Layout@TablePage`（含权限页与旧版表格）

---

带筛选时传入 `filter`；批量操作通过 `options.tableProps` 传入 `rowSelection`、`batchActions`（需配合
`Table.useSelectedRow`）。

# Editor

### 概述

富文本编辑器字段组件，基于 CKEditor 封装，作为 FormInfo 的字段组件使用，支持文本格式化、图片上传、表格插入等富文本编辑功能。


### 示例

#### 示例代码

- 基础用法
- 展示 Editor 组件的基本使用方式，包含必填校验和高度设置
- _Editor(@components/Editor),remoteLoader(@kne/remote-loader)

```jsx
const { default: Editor } = _Editor;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;

  return (
    <PureGlobal>
      <Form
        onSubmit={(data) => {
          console.log('提交内容:', data);
        }}
      >
        <Editor
          name="content"
          label="文章内容"
          rule="REQ"
          placeholder="请输入文章内容..."
          height={300}
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 表单字段使用
- 在表单中配合其他字段组件使用 Editor，展示完整的文章编辑表单场景
- _Editor(@components/Editor),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: Editor } = _Editor;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const FormFieldExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input, Select } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          title: '如何使用富文本编辑器',
          category: 'tutorial',
          content: '<h2>欢迎使用富文本编辑器</h2><p>这是一个功能强大的富文本编辑器组件。</p><ul><li>支持文本格式化</li><li>支持图片上传</li><li>支持表格插入</li></ul>'
        }}
        onSubmit={(data) => {
          console.log('文章数据:', data);
        }}
      >
        <FormInfo
          title="文章信息"
          column={2}
          list={[
            <Input name="title" label="文章标题" rule="REQ" placeholder="请输入文章标题" />,
            <Select
              name="category"
              label="文章分类"
              rule="REQ"
              options={[
                { label: '教程', value: 'tutorial' },
                { label: '技术分享', value: 'tech' },
                { label: '产品介绍', value: 'product' },
                { label: '新闻动态', value: 'news' }
              ]}
            />
          ]}
        />
        <Editor
          name="content"
          label="文章内容"
          rule="REQ"
          placeholder="请输入文章内容，支持富文本格式..."
          height={400}
          block
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">发布文章</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<FormFieldExample />);

```

- 只读模式
- 展示 Editor 的只读模式，通常用于内容预览或详情展示
- _Editor(@components/Editor),remoteLoader(@kne/remote-loader)

```jsx
const { default: Editor } = _Editor;
const { createWithRemoteLoader } = remoteLoader;

const ReadonlyExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, fields } = FormInfo;
  const { Input } = fields;

  const articleContent = &#96;
<h2>产品发布公告</h2>
<p>我们很高兴地宣布，新版本的富文本编辑器已经上线！</p>
<h3>主要功能</h3>
<ul>
  <li><strong>文本格式化</strong>：支持加粗、斜体、下划线等样式</li>
  <li><strong>段落排版</strong>：标题、引用、代码块等</li>
  <li><strong>列表支持</strong>：有序列表和无序列表</li>
  <li><strong>图片上传</strong>：支持拖拽或粘贴上传图片</li>
  <li><strong>表格插入</strong>：方便地创建和编辑表格</li>
</ul>
<h3>使用示例</h3>
<blockquote>
  <p>这是一个引用文本，通常用于强调重要内容。</p>
</blockquote>
<p>感谢您的使用，如有问题请联系客服。</p>
  &#96;.trim();

  return (
    <PureGlobal>
      <Form data={{ title: '产品发布公告', content: articleContent }}>
        <FormInfo
          title="文章详情（只读模式）"
          column={1}
          list={[
            <Input name="title" label="文章标题" disabled />
          ]}
        />
        <Editor name="content" label="文章内容" readOnly height={400} block />
      </Form>
    </PureGlobal>
  );
});

render(<ReadonlyExample />);

```

- 表单校验
- 展示 Editor 在表单中的校验功能，支持必填和长度校验
- _Editor(@components/Editor),remoteLoader(@kne/remote-loader)

```jsx
const { default: Editor } = _Editor;
const { createWithRemoteLoader } = remoteLoader;

const ValidationExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal>
      <Form
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="带校验规则的表单"
          column={1}
          list={[
            <Input name="title" label="标题" rule="REQ LEN-5-50" placeholder="标题长度5-50个字符" />
          ]}
        />
        <Editor
          name="content"
          label="内容"
          rule="REQ"
          placeholder="请输入内容，必填字段"
          height={250}
          tips="内容为必填项，请输入文章正文"
          block
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<ValidationExample />);

```

### API

#### Editor 组件

富文本编辑器字段组件，基于 CKEditor 封装，作为 FormInfo 的表单字段组件使用，支持富文本编辑、图片上传等功能。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 字段名（必填） | string | - |
| label | 字段标签 | string \| ReactNode | - |
| rule | 校验规则，如 "REQ" 表示必填 | string | - |
| placeholder | 占位符文本 | string | - |
| disabled | 是否禁用 | boolean | false |
| readOnly | 是否只读 | boolean | false |
| value | 编辑器内容（受控） | string | - |
| defaultValue | 默认内容（非受控） | string | - |
| onChange | 内容变化回调 | function(value) | - |
| height | 编辑器高度 | number \| string | - |
| maxLength | 最大字符长度 | number | - |
| tips | 提示信息 | string \| ReactNode | - |
| block | 是否占满整行 | boolean | false |
| labelHidden | 是否隐藏标签 | boolean | false |
| display | 条件显示函数 | function({ formData }) => boolean | - |

#### 使用说明

##### 作为表单字段使用

Editor 组件必须在 FormInfo 的 Form 组件中使用，作为独立的字段组件导入：

```jsx
import { createWithRemoteLoader } from '@kne/remote-loader';
import Editor from '@components/Editor';

const FormExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules }) => {
  const [FormInfo] = remoteModules;
  const { Form, SubmitButton } = FormInfo;

  return (
    <Form onSubmit={(data) => console.log(data)}>
      <Editor 
        name="content" 
        label="内容" 
        rule="REQ" 
        placeholder="请输入内容"
      />
      <SubmitButton>提交</SubmitButton>
    </Form>
  );
});
```

##### 图片上传功能

Editor 组件内置图片上传功能，通过 `apis.file.uploadForEditor` 配置上传接口。需要在全局 preset 中配置相应的 API。

##### 富文本功能

支持常见的富文本编辑功能：
- 文本格式化（加粗、斜体、下划线、删除线）
- 段落格式（标题、引用、代码块）
- 列表（有序列表、无序列表）
- 对齐方式
- 链接插入
- 图片插入（需要配置上传接口）
- 表格插入
- 撤销/重做

#### 依赖模块

- `components-thirdparty:CKEditor` - CKEditor 编辑器核心
- `components-core:Global@usePreset` - 全局配置（用于获取上传接口）

# GroupSelect

### 概述

分组标签选择器，以及分组工具栏、侧栏布局与 Filter 筛选项（标签 / 文件夹），基于 Group API。


### 示例

#### 示例代码

- 基础用法
- 展示 GroupSelect 组件的基本使用方式，支持多选、搜索、添加和删除标签
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="技能标签选择"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          rule="REQ"
          placeholder="请选择技能标签"
          groupName="技能标签"
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 单选模式
- 展示 GroupSelect 的单选模式，适用于只需选择一个标签的场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const SingleSelectExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '数据分析项目',
          primaryGroup: { code: 'ai', name: '人工智能' }
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="主技能标签选择"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="primaryGroup"
          label="主技能标签"
          single
          rule="REQ"
          placeholder="请选择一个主技能标签"
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<SingleSelectExample />);

```

- 带初始值
- 展示 GroupSelect 带初始值的使用方式，用于编辑场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const WithInitialValueExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '全栈开发项目',
          groups: [
            { code: 'frontend', name: '前端开发' },
            { code: 'backend', name: '后端开发' },
            { code: 'database', name: '数据库' }
          ]
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="编辑项目技能标签"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          placeholder="请选择技能标签"
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<WithInitialValueExample />);

```

- 只读模式
- 不传 create 和 remove 接口时，隐藏添加和删除按钮，适用于只做选择的场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset, groupList } = _mockPreset;

const ReadonlyExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '只读项目',
          groups: [
            { code: 'frontend', name: '前端开发' },
            { code: 'backend', name: '后端开发' }
          ]
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="只读标签选择（无添加/删除功能）"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          placeholder="请选择技能标签"
          groupName="技能标签"
          apis={{
            // 只传 list 接口，不传 create 和 remove，隐藏添加和删除按钮
            list: {
              loader: () => groupList.data
            }
          }}
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<ReadonlyExample />);

```

- 分组工具栏
- 树形选择 + 新建/编辑/删除；并排展示有父级（含 showColor 颜色选择）与无父级（showParent=false，扁平分组）
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: GroupSelect, GroupFolderToolbar } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;
const { App } = antd;

const flatGroupApis = {
  ...mockPreset.apis.group,
  groupList: {
    loader: () => [
      { id: 1, code: 'frontend', name: '前端开发', description: '前端相关技能' },
      { id: 2, code: 'backend', name: '后端开发', description: '后端相关技能' },
      { id: 3, code: 'ai', name: '人工智能', description: 'AI 相关技能' }
    ]
  }
};

const ToolbarExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [withParent, setWithParent] = useState(null);
  const [withoutParent, setWithoutParent] = useState(null);
  const Toolbar = GroupFolderToolbar || GroupSelect.GroupFolderToolbar;

  return (
    <PureGlobal preset={mockPreset}>
      <App>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ color: '#666', fontWeight: 500 }}>有父级（showParent 默认 true）+ 颜色（showColor）</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Toolbar
                type="skill"
                groupName="分组"
                showColor
                apis={mockPreset.apis.group}
                value={withParent}
                onChange={key => setWithParent(key)}
              />
            </div>
            <div style={{ color: '#999', fontSize: 13 }}>
              树形数据，新建/编辑表单含「父级」「颜色」字段；当前：{withParent ? String(withParent) : '全部'}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ color: '#666', fontWeight: 500 }}>无父级（showParent=false）</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Toolbar
                type="skill"
                groupName="分组"
                showParent={false}
                apis={flatGroupApis}
                value={withoutParent}
                onChange={key => setWithoutParent(key)}
              />
            </div>
            <div style={{ color: '#999', fontSize: 13 }}>
              扁平数据，新建/编辑表单不展示「父级」字段；当前：{withoutParent ? String(withoutParent) : '全部'}
            </div>
          </div>
        </div>
      </App>
    </PureGlobal>
  );
});

render(<ToolbarExample />);

```

- 分组侧栏布局
- GroupFolder 左侧树 + 右侧内容区，用于按分组筛选列表页
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: GroupSelect, GroupFolder } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;
const { App, Card, Empty } = antd;

const FolderExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [selected, setSelected] = useState(null);
  const Folder = GroupFolder || GroupSelect.GroupFolder;

  return (
    <PureGlobal preset={mockPreset}>
      <App>
        <Folder
          type="skill"
          apis={mockPreset.apis.group}
          value={selected}
          onChange={(key, item) => {
            setSelected(key);
            console.log('选中分组:', key, item);
          }}
          style={{ minHeight: 280 }}
        >
          <Card size="small" title={selected ? &#96;当前分组：${selected}&#96; : '全部内容'}>
            <Empty description="这里放列表或详情内容，随左侧分组切换" />
          </Card>
        </Folder>
      </App>
    </PureGlobal>
  );
});

render(<FolderExample />);

```

- optionFields 扩展
- 消费方注册 switch/select Renderer 后，通过 optionFields 配置扩展列与弹窗字段；options 写入分组 options，表格支持 inline 保存
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const {
  default: GroupSelect,
  createOptionFieldRenderer,
  createOptionFieldRegistry
} = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useMemo, useRef } = React;

const INITIAL_TREE = [
  {
    id: 1,
    code: 'frontend',
    name: '前端开发',
    description: '前端相关技能',
    options: { showOnClient: true, priority: 'high' },
    children: [
      {
        id: 11,
        code: 'frontend-react',
        name: 'React',
        parentId: 1,
        description: 'React 生态',
        options: { showOnClient: true, priority: 'medium' }
      },
      {
        id: 12,
        code: 'frontend-vue',
        name: 'Vue',
        parentId: 1,
        description: 'Vue 生态',
        options: { showOnClient: false, priority: 'low' }
      }
    ]
  },
  {
    id: 2,
    code: 'backend',
    name: '后端开发',
    description: '后端相关技能',
    options: { showOnClient: true, priority: 'medium' },
    children: [
      {
        id: 21,
        code: 'backend-java',
        name: 'Java',
        parentId: 2,
        description: 'Java 技术栈',
        options: { showOnClient: true, priority: 'high' }
      }
    ]
  },
  {
    id: 3,
    code: 'ai',
    name: '人工智能',
    description: 'AI 相关技能',
    options: { showOnClient: false, priority: 'low' },
    children: []
  }
];

const flattenGroupTree = (nodes, parentId = null) => {
  const result = [];
  (nodes || []).forEach(node => {
    result.push({
      id: node.id,
      code: node.code,
      name: node.name,
      description: node.description,
      parentId: node.parentId != null ? node.parentId : parentId,
      options: node.options,
      color: node.color
    });
    if (node.children?.length) {
      result.push(...flattenGroupTree(node.children, node.id));
    }
  });
  return result;
};

const patchGroupInTree = (nodes, payload) => {
  const id = payload?.id;
  const mapNodes = list =>
    (list || []).map(node => {
      if (id != null && String(node.id) === String(id)) {
        return Object.assign({}, node, {
          name: payload.name ?? node.name,
          description: payload.description ?? node.description,
          options: payload.options ?? node.options
        });
      }
      if (node.children?.length) {
        return Object.assign({}, node, { children: mapNodes(node.children) });
      }
      return node;
    });
  return mapNodes(nodes);
};

const removeGroupFromTree = (nodes, id) =>
  (nodes || [])
    .filter(node => node.id !== id)
    .map(node =>
      node.children?.length
        ? Object.assign({}, node, { children: removeGroupFromTree(node.children, id) })
        : node
    );

const OptionFieldsExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Switch, Select } = fields;

  const demoRegistry = useMemo(() => createOptionFieldRegistry(), []);
  const treeRef = useRef(INITIAL_TREE);

  useMemo(() => {
    if (!Switch || !Select) {
      return null;
    }
    demoRegistry.register(
      'switch',
      createOptionFieldRenderer.fromPreset('toggle', { form: { component: Switch } }),
      { override: true }
    );
    demoRegistry.register(
      'select',
      createOptionFieldRenderer.fromPreset('select', { form: { component: Select } }),
      { override: true }
    );
    return null;
  }, [Switch, Select, demoRegistry]);

  const apis = useMemo(
    () => ({
      groupList: {
        loader: ({ params } = {}) => {
          const tree = treeRef.current;
          if (params?.output === 'list') {
            return flattenGroupTree(tree);
          }
          return tree;
        }
      },
      create: {
        loader: ({ data } = {}) => {
          const next = {
            id: Date.now(),
            code: data?.code || &#96;g_${Date.now().toString(36)}&#96;,
            name: data?.name,
            description: data?.description,
            parentId: data?.parentId,
            options: data?.options || {},
            children: []
          };
          if (data?.parentId) {
            const attach = nodes =>
              nodes.map(node => {
                if (node.id === data.parentId) {
                  return Object.assign({}, node, { children: [...(node.children || []), next] });
                }
                if (node.children?.length) {
                  return Object.assign({}, node, { children: attach(node.children) });
                }
                return node;
              });
            treeRef.current = attach(treeRef.current);
          } else {
            treeRef.current = [...treeRef.current, next];
          }
          return next;
        }
      },
      save: {
        loader: ({ data } = {}) => {
          treeRef.current = patchGroupInTree(treeRef.current, data);
          return Object.assign({ code: 0 }, data);
        }
      },
      remove: {
        loader: ({ data } = {}) => {
          treeRef.current = removeGroupFromTree(treeRef.current, data?.id);
          return { code: 0 };
        }
      }
    }),
    []
  );

  const optionFields = useMemo(
    () => [
      {
        key: 'showOnClient',
        label: 'C端展示',
        renderType: 'switch',
        defaultValue: true,
        column: true
      },
      {
        key: 'priority',
        label: '优先级',
        renderType: 'select',
        defaultValue: 'medium',
        column: true,
        searchable: true,
        options: [
          { label: '高', value: 'high' },
          { label: '中', value: 'medium' },
          { label: '低', value: 'low' }
        ]
      }
    ],
    []
  );

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={data => {
          // eslint-disable-next-line no-console
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="optionFields 扩展示例"
          column={1}
          list={[
            <div key="hint" style={{ color: 'var(--font-color-grey, #8c8c8c)', fontSize: 12, marginBottom: 8 }}>
              第一列勾选是「选哪些标签」（点确定写入表单 value，不调 save）。C 端展示 switch 是改分组 options，点确定时会走 apis.save（示例为内存 loader，Network 无请求；接真接口需配置 save.url）。默认关弹窗批量保存（optionFieldInlineSave=onClose）。
            </div>
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          rule="REQ"
          type="skill"
          placeholder="请选择技能标签"
          groupName="技能标签"
          apis={apis}
          optionFieldRegistry={demoRegistry}
          optionFields={optionFields}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<OptionFieldsExample />);
```

- Filter 筛选项
- GroupSelect.FilterItem（标签多选/单选）与 GroupFolderFilterItem（文件夹树选）接入 Filter
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;

const FilterExample = createWithRemoteLoader({
  modules: ['components-core:Filter', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [Filter, PureGlobal] = remoteModules;
  const [value, onChange] = useState([]);
  const GroupSelectFilterItem = GroupSelect.FilterItem;
  const GroupFolderFilterItem = GroupSelect.GroupFolderFilterItem;

  return (
    <PureGlobal preset={mockPreset}>
      <Filter
        value={value}
        onChange={next => {
          console.log('筛选值:', Filter.getFilterValue(next));
          onChange(next);
        }}
        list={[
          [
            <GroupSelectFilterItem
              label="技能标签"
              name="groups"
              type="skill"
              groupName="技能标签"
              placeholder="请选择技能标签"
              permissions={[]}
            />,
            <GroupSelectFilterItem
              label="问题标签"
              name="tags"
              type="question_tag"
              groupName="问题标签"
              single
              placeholder="请选择问题标签"
              permissions={[]}
            />,
            <GroupFolderFilterItem label="文件夹" name="folder" type="skill" single placeholder="请选择文件夹" />
          ]
        ]}
      />
    </PureGlobal>
  );
});

render(<FilterExample />);

```

### API

#### GroupSelect 组件

分组标签选择器组件，基于 SuperSelectTableList 树形模式封装，用于选择和管理技能标签或其他分组数据，支持搜索、添加、编辑和删除。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 字段名（必填） | string | - |
| label | 字段标签 | string \| ReactNode | - |
| rule | 校验规则 | string | - |
| type | 分组类型，透传到 create/save/remove/groupList | string | - |
| language | 语言，默认取全局 locale；传了 `lang` 时默认为 `zh-CN` | string | - |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后新建/编辑表单为名称、描述生成对应语言字段，详见「多语言」 | array | - |
| apis | API 配置对象，不传则使用 `preset.apis.group` | object | - |
| apis.groupList | 分组树接口（列表展示、父级选择）；`output: 'tree'` | object | - |
| apis.create | 创建接口 | object | - |
| apis.save | 保存/更新接口 | object | - |
| apis.remove | 删除接口 | object | - |
| valueKey | 值字段名 | string | 'code' |
| labelKey | 标签字段名 | string | 'name' |
| single | 是否单选 | boolean | false |
| placeholder | 占位符 | string | - |
| disabled | 是否禁用 | boolean | false |
| groupName | 标签名称，用于显示添加/删除等操作文案 | string | '标签' |
| permissions | 功能权限数组，可选 `'add'` / `'edit'` / `'delete'`；不传则三项全开（仍需有对应 API） | string[] | `['add','edit','delete']` |
| allowCustomCode | 是否允许自定义编码；为 `true` 时表单显示编码并做重复校验；为 `false` 时不传 code，由后端自动生成 | boolean | `true` |
| optionFields | 扩展字段配置，值持久化在分组 `options[key]`；需先注册 `renderType`，见下文 | array | - |
| optionFieldRenderers | 实例级 Renderer 注册表，覆盖同名 `renderType` | object | - |
| optionFieldRegistry | 独立注册表实例（测试 / 微前端隔离） | object | 模块单例 |
| optionFieldsOnUnknownType | 未注册 `renderType` 时：`skip` 跳过 / `error` 占位提示 | string | `skip` |
| optionFieldInlineSave | 表格 inline 扩展字段：`onClose` 关闭下拉时保存；`immediate` 切换即 save | string | `onClose` |

##### optionFields 扩展（消费方注册）

组件库**不内置**任何 `renderType`。应用在入口使用 `GroupSelect.registerOptionFieldRenderer` + `GroupSelect.createOptionFieldRenderer.fromPreset(...)` 注册后，业务页传 `optionFields` 即可。

- 弹窗：所有 GroupSelect / GroupFolderToolbar / GroupFolderField 支持
- 表格 inline 列：仅 GroupSelect（`SuperSelectTableList`）
- `column: true` 跟随 Renderer 的 `columnDefaultMode`（如 toggle 预设为 inline）；可用 `column: { mode: 'readonly' \| 'inline' }` 覆盖
- Select 的 `options` 支持数组或 `() => Promise<options>`

详见导出 API：`registerOptionFieldRenderer`、`createOptionFieldRenderer`、`GroupOptionFieldRegistrySetup`。

#### GroupSelectFilterItem 组件

用 `Filter@withFieldItem` 包装 `GroupSelect.Field`，可直接放进 `Filter.list`。内置 `{code,name} ↔ {label,value}` 拦截器（可用 `interceptor` 覆盖）。

远程加载：`components-admin:GroupSelect@GroupSelectFilterItem` 或 `GroupSelect.FilterItem`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name / label | Filter 字段名与展示标签 | string | - |
| type | 分组类型，如技能标签 / 问题标签 | string | - |
| single | 是否单选 | boolean | false |
| valueKey / labelKey | 值与展示字段 | string | `'code'` / `'name'` |
| interceptor | 覆盖默认 code/name 拦截器 | object | 内置 |
| overlayWidth | 弹出层宽度（Filter 触发器很窄，需显式设置） | string \| number | `'800px'` |
| 其余 | 透传 `GroupSelect.Field`（apis、permissions、groupName、optionFields 等） | - | - |

##### 基本用法

```jsx
const { FilterItem: GroupSelectFilterItem } = GroupSelect;
// 或 remote: components-admin:GroupSelect@GroupSelectFilterItem

<Filter
  value={filter}
  onChange={setFilter}
  list={[
    [
      <GroupSelectFilterItem label="技能标签" name="groups" type="skill" permissions={[]} />,
      <GroupSelectFilterItem label="问题标签" name="tags" type="question_tag" single permissions={[]} />
    ]
  ]}
/>
```

#### GroupFolderFilterItem 组件

分组树筛选（文件夹场景），基于 `SuperSelectTreeField` + Group API，默认单选。远程加载：`components-admin:GroupSelect@GroupFolderFilterItem`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name / label | Filter 字段名与展示标签 | string | - |
| type | 分组类型 | string | - |
| single | 是否单选 | boolean | true |
| valueKey / labelKey | 值与展示字段 | string | `'code'` / `'name'` |
| apis | 覆盖 `groupList` 等 | object | `preset.apis.group` |
| showColor | 已选与下拉项是否按分组 `color` 显示文件夹图标 | boolean | `false` |
| overlayWidth | 弹出层宽度 | string \| number | `'280px'` |
| interceptor | 覆盖默认拦截器 | object | 内置 |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后下拉项按当前语言展示，详见「多语言」 | array | - |

```jsx
<GroupFolderFilterItem label="文件夹" name="folder" type="skill" single />
```

#### GroupFolderToolbar 组件

类似人才库「文件夹工具栏」：树形下拉选择当前分组，默认选中「全部」；选中具体分组后可编辑/删除；右侧圆形按钮新建分组。内部请求 `apis.group.groupList / create|save / remove`。

远程加载：`components-admin:GroupSelect@GroupFolderToolbar`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 分组类型 | string | - |
| language | 语言 | string | 全局 locale；传了 `lang` 时为 `zh-CN` |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后新建/编辑表单为名称、描述生成对应语言字段，详见「多语言」 | array | - |
| value / onChange | 受控选中值；`onChange(key, item)`，选「全部」时为 `(null, null)` | any / function | - |
| apis | 覆盖 `groupList` / `create` / `save` / `remove` | object | `preset.apis.group` |
| valueKey | 值字段 | string | 'code' |
| labelKey | 展示字段 | string | 'name' |
| groupName | 文案中的实体名 | string | '标签' |
| compact | 更窄的选择框 | boolean | false |
| manageable | `false` 时关闭全部管理能力 | boolean | true |
| permissions | 功能权限数组 `'add'` / `'edit'` / `'delete'`；不传则三项全开（仍需有对应 API） | string[] | `['add','edit','delete']` |
| allowCustomCode | 是否允许自定义编码；文件夹场景默认关闭，由后端自动生成 | boolean | `false` |
| showParent | 新建/编辑表单是否展示「父级」字段；`false` 时为扁平分组 | boolean | true |
| showColor | 新建/编辑表单是否展示「颜色」字段，提交时随 `color` 字段传给 create/save；开启后已选名称前与下拉选项均按分组 `color` 显示实心文件夹图标 | boolean | false |

##### 交互说明

1. 默认展示并选中「全部」，不可清空到空值
2. 选中非「全部」时，选择框右侧出现编辑、删除按钮（受 `permissions` 控制）
3. 新建/编辑弹窗字段：编码（可由 `allowCustomCode={false}` 关闭）、名称、父级（可由 `showParent={false}` 关闭）、描述；编辑时编码不可改，可改名称与父级
4. 删除当前选中项后，自动回到「全部」

##### 基本用法

```jsx
import { createWithRemoteLoader } from '@kne/remote-loader';

const Example = createWithRemoteLoader({
  modules: ['components-admin:GroupSelect@GroupFolderToolbar']
})(({ remoteModules }) => {
  const [GroupFolderToolbar] = remoteModules;
  const [folder, setFolder] = React.useState(null);

  return (
    <GroupFolderToolbar
      type="skill"
      groupName="分组"
      value={folder}
      onChange={(key) => setFolder(key)}
    />
  );
});
```

#### GroupFolder 组件

左侧分组树 + 右侧内容区布局，适用于列表页按分组筛选。远程加载：`components-admin:GroupSelect@GroupFolder`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 分组类型 | string | - |
| language | 语言 | string | 全局 locale；传了 `lang` 时为 `zh-CN` |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后树节点按当前语言展示，详见「多语言」 | array | - |
| showRoot | 是否显示「全部」根节点 | boolean | true |
| rootTitle | 根节点文案 | string | '全部' |
| value / onChange | 受控；`onChange(key, node)`，根节点为 `(null, null)` | any / function | - |
| apis | 覆盖 `groupList` 等，默认 `preset.apis.group` | object | - |
| children | 右侧内容，或 render props：`({ treeData, selectedKeys, onChange, tree })` | ReactNode \| function | - |

##### 基本用法

```jsx
<GroupFolder type="skill" value={key} onChange={setKey}>
  <List filterGroup={key} />
</GroupFolder>
```

#### 功能特性（GroupSelect）

##### 1. 树形表格展示
- 使用 SelectTableList `dataType="tree"`，数据来自 `apis.groupList`（`output: 'tree'`）
- 支持客户端关键字搜索

##### 2. 添加 / 编辑 / 删除
- 默认支持三项；通过 `permissions={['add','edit']}` 等隐藏部分功能
- 编辑可改名称与父级，不可改编码
- 仅当对应 API（create/save/remove）存在时显示

##### 3. 自定义编码
- `allowCustomCode={true}`（默认）：表单显示编码，新建时异步校验不可重复
- `allowCustomCode={false}`：表单不显示编码，提交由后端自动生成

##### 4. 多选/单选
- 默认支持多选
- 设置 `single={true}` 切换为单选模式

##### 5. 多语言
- `lang` 与 FormInfo `Form` 的 `lang` 格式一致，如 `['cn', { name: 'EnUS', label: '英文' }]`；未指定 `options.fields` 时默认对 `name`、`description` 生成字段（`nameEnUS`、`descriptionEnUS`）
- 提交时多语言字段合并进 `options`（如 `options.nameEnUS`），编辑时从 `options` 回填；清空的字段保存为 `null`
- 展示时按全局 locale 取 `options[labelKey + 语言名]`（`en-US` 对应 `EnUS`），没有则回退 `labelKey` 字段
- 多语言文案存在同一条分组上，传了 `lang` 时 `language` 默认固定为 `zh-CN`，不再随界面语言过滤分组

#### 默认 API 配置

组件默认使用 `apis.group`：

```javascript
{
  groupList: { /* GET 树/列表，params.output = tree|list */ },
  create: { /* POST 新建，通常与 save 同址 */ },
  save: { /* POST 新建或更新（带 id） */ },
  remove: { /* POST 删除 */ }
}
```

典型请求参数：

- `groupList`：`{ type, language, output: 'tree' | 'list' }`
- `create` / `save`：`{ type, language, code?, name, parentId, description, options?, id? }`（`code` 可省略由后端生成；颜色、多语言文案在 `options` 中）
- `remove`：`{ id, code, type }`

需要在全局 preset 中配置，或通过 `apis` 属性传入。

#### 依赖模块

- `components-core:FormInfo`
- `components-core:FormInfo@useFormModal`
- `components-core:Global@usePreset`
- `components-core:Common@SuperSelectTreeField`（工具栏 / 文件夹筛选）
- `components-core:Filter@withFieldItem`（FilterItem）

# IntlAdmin

### 概述

国际化语言包管理：语言类型 CRUD；语言库 treeList 词条（namespace+code 分组），支持增删改查与筛选。


### 示例(全屏)

#### 示例代码

- 基础用法
- IntlAdmin 组件的完整功能展示，包含语言类型管理和语言库管理两个子模块，通过左侧菜单进行切换
- _IntlAdmin(@components/IntlAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: IntlAdmin } = _IntlAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useNavigate, Navigate } = reactRouterDom;
const { Route, Routes } = reactRouterDom;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const navigate = useNavigate();
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path="/IntlAdmin/*"
            element={
              <IntlAdmin
                baseUrl="/IntlAdmin"
                pageProps={{
                  menuFixed: false
                }}
              />
            }
          />
          <Route path="/*" element={<Navigate to="/IntlAdmin" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 语言类型管理
- LangType 子组件单独使用，展示语言类型的列表、创建、编辑、删除和状态切换功能
- _IntlAdmin(@components/IntlAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: IntlAdmin } = _IntlAdmin;
const { LangType } = IntlAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const LangTypeExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <LangType
          pageProps={{
            menuFixed: false
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<LangTypeExample />);

```

- 语言库管理
- LangLib 子组件单独使用，展示语言库的列表、添加和编辑翻译文本功能
- _IntlAdmin(@components/IntlAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: IntlAdmin } = _IntlAdmin;
const { LangLib } = IntlAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const LangLibExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <LangLib
          pageProps={{
            menuFixed: false
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<LangLibExample />);

```

### API

#### IntlAdmin 组件

国际化语言包管理组件，提供语言类型和语言库的管理功能。

| 属性名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| baseUrl | 基础路由路径 | string | - |
| pageProps | 透传给子页 `page` 的额外属性（如 `menuFixed`） | object | - |

#### 子组件

##### LangType 子组件

语言类型管理组件，管理支持的语言种类。

| 属性名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| menu | 菜单组件 | ReactNode | - |
| pageProps | 透传给 BizUnit `page` | object | - |

**功能说明：**
- 语言类型列表展示（关键字搜索）
- 创建 / 编辑 / 删除语言类型
- 启用 / 禁用语言类型
- 默认语言：首条创建自动为默认；非默认行可「设为默认」

**数据结构：**

```javascript
{
  id: number,           // ID
  name: string,         // 名称（如：中文（简体））
  code: string,         // 编码（如：zh-CN）
  params: string,       // 翻译参数
  description: string,  // 描述
  isDefault: boolean,   // 是否默认语言（全局唯一）
  status: string        // 状态：open-启用，closed-禁用（Enum openStatus）
}
```

##### LangLib 子组件

语言库管理组件，管理各语言的翻译文本。接口返回**扁平词条列表**，前端 `transformData` 按 `namespace+code` 组装为 TablePage `dataType: 'treeList'`。

| 属性名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| menu | 菜单组件 | ReactNode | - |
| pageProps | 透传给 BizUnit `page` | object | - |

**功能说明：**
- 词条树形展示（按 namespace+code 分组，各 locale 为子节点；树由前端组装）
- 添加 / 编辑 / 删除翻译文本
- 启用 / 禁用语言包
- 待审核词条可进行审核（通过 / 拒绝）
- 多选批量审核 / 批量删除（仅子级词条可选）
- 筛选：关键字、语言、审核状态

**接口 list 数据结构（扁平）：**

```javascript
{
  id: number,
  namespace: string,       // 命名空间（如：components-admin）
  locale: string,          // 语言（如：zh-CN）
  code: string,            // 编码（如：AddUser）
  target: string,          // 目标值（翻译文本）
  reviewStatus: string,    // 审核状态：approved / pending / rejected
  status: string           // 状态：open / closed（Enum openStatus）
}
```

**前端树形约定（`parentKey: parentId`，由 transformData 生成）：**

| 层级 | 字段 | 说明 |
|------|------|------|
| 父级 | `id: g-{namespace}-{code}`、`namespace`、`code`、`parentId: null` | 词条键分组行，无操作按钮 |
| 子级 | 扁平字段 + `parentId` | 具体语言翻译，可编辑/删除/启停/审核 |

**FormInner 字段：** `namespace`（默认 `global`）、`code`、`locale`（选项来自语言类型列表）、`target`；开启 AI 时显示 `sourceTarget`（标注当前默认语言，若该 namespace+code 已有默认语言词条则预填可改）

**审核默认：** 人工填写创建为 `approved`；AI 生成为 `pending`（默认语言源文案写入时为 `approved`）；编辑 target 后重置为 `pending`。

#### BizUnit 配置

##### LangType

- **apis**: list, create, save, remove, setStatus
- **options.bizName**: 语言种类
- **状态列**: `moduleName: 'openStatus'`（components-core:Enum 内置）

##### LangLib

- **apis**: list, create, save, remove, setStatus, review（支持单条 `id` 或批量 `ids`）
- **options.bizName**: 语言词条
- **tableProps**: `dataType: 'treeList'`、`parentKey: 'parentId'`、接口按词条行分页（前端转树）、`rowSelection`、`batchActions`
- **行操作**: `reviewStatus === 'pending'` 时显示「审核」
- **多选**: 仅子级词条可选；批量审核只处理待审核项
- **状态列**: `moduleName: 'openStatus'`（components-core:Enum 内置）
- **审核列**: `moduleName: 'reviewStatus'`（本组件 enums）

#### 依赖组件

- `@components/BizUnit`
- `@kne/app-children-router`
- `components-core:Menu` / `Filter` / `FormInfo` / `Enum`
- `components-core:Global@usePreset`

#### 路由结构

```
/IntlAdmin           -> LangType（语言类型）
/IntlAdmin/lang-lib  -> LangLib（语言库 / 树形词条）
```

# Language

### 概述

切换系统语言


### 示例

#### 示例样式

```scss
.example-driver-preview {
  background: #999;
}
```

#### 示例代码

- 这里填写示例标题
- 这里填写示例说明
- _Language(@components/Language)

```jsx
const { default: Language } = _Language;
const BaseExample = () => {
  return (
    <>
      <Language list={[
        { label: '中文', value: 'zh-CN' },
        { label: 'EN', value: 'en-US' },
        { label: '繁体中文', value: 'zh-TW' },
        { label: '日本語', value: 'ja-JP' }
      ]}/>
      <Language
        colorful={false}
        list={[
          { label: '中文', value: 'zh-CN' },
          { label: 'EN', value: 'en-US' },
          { label: '繁体中文', value: 'zh-TW' },
          { label: '日本語', value: 'ja-JP' }
        ]}
      />
    </>
  );
};

render(<BaseExample />);

```

### API

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |

# LoginIllustration

### 概述

用来实现精美的登录插图，含 Lottie 动画与随 locale 切换的 workforce 人才能力主题插图。


### 示例

#### 示例代码

- 默认插图
- Lottie 动画插图
- _LoginIllustration(@components/LoginIllustration)

```jsx
const { default: LoginIllustration } = _LoginIllustration;
const BaseExample = () => {
  return (
    <div style={{ width: '400px', height: '500px' }}>
      <LoginIllustration />
    </div>
  );
};

render(<BaseExample />);

```

- 人才能力插图
- 随 locale 自动切换中英文的 workforce 插图
- _LoginIllustration(@components/LoginIllustration)

```jsx
const { default: LoginIllustration } = _LoginIllustration;
const WorkforceExample = () => {
  return (
    <div style={{ width: '500px', height: '700px' }}>
      <LoginIllustration type="workforce" />
    </div>
  );
};

render(<WorkforceExample />);

```

### API

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|type|插图类型，可选 `hello`、`workforce`|`string`|`hello`|
|className|自定义类名|`string`|-|

`workforce` 会根据全局 `locale`（`zh-CN` / `en-US`）自动切换中英文文案，与登录页语言切换组件联动。

# MailGateway

### 概述

`@kne/fastify-mail-gateway` 邮件网关的管理后台。在一个页面里托管多个企业邮箱，收件、发件、草稿统一管理，并通过可视化的收发规则让邮件自动打标签、自动回复、转发或触发系统里的其它功能。

**核心特性**

- **统一邮箱**：左侧切换邮箱账号与文件夹（收件箱、已发送、草稿箱、已删除），收件箱有新邮件时红色显示「未读 / 总数」、没有时灰色只显示总数，草稿箱与标签显示数量（超过 999 显示 999+）；标签直接作为文件夹浏览
- **写信与草稿**：富文本写信，支持回复、回复全部、转发（自动带引用与邮件头）、存草稿和草稿续写发送
- **邮件模版**：富文本编辑模版，按分类管理、启用 / 停用、复制与示例预览；写信时一键套用，自动回复动作可直接引用模版，主题和正文为 Liquid 模版，支持原邮件、发件邮箱变量与条件
- **系统默认与自定义**：模版与分类区分系统默认（服务端启动时从模版目录载入，只能启停、排序、复制）和自定义（界面新建，可任意编辑）
- **邮箱账号**：配置 IMAP / SMTP，保存前校验连接，可单独测试连接、手动触发增量同步并查看最近错误
- **收发规则**：条件（发件人、主题、正文、附件等，全部或任一满足）+ 有序动作链；动作与扩展条件（如 AI 判断）的参数表单根据服务端元数据动态生成，宿主注册后无需改前端即可配置
- **试运行与日志**：选择一封真实邮件试运行规则，查看逐条条件是否命中；规则日志记录每次执行的动作结果与耗时

**适用场景**

- 客服、财务、招聘等共享邮箱的集中收发与分类
- 统一维护受理通知、发票开具、面试邀请等常用邮件模版
- 来信自动回复受理通知、紧急邮件转发值班人
- 邮件到达后通过 Webhook 或宿主动作同步 CRM、生成工单

**技术亮点**

- 基于 BizUnit 与 TablePage 的配置化页面，与其它管理模块交互一致
- 规则动作与扩展条件的参数子表单由服务端返回的 FormCreator Schema 定义并渲染，邮件专用字段（标签、模版、邮箱、富文本、JSON 等）注册为 FormCreator 字段类型，扩展动作和条件零前端改动
- `Compose`、`AccountSelectField`、`LabelSelectField`、`TemplateSelectField` 可单独复用到业务页面


### 示例(全屏)

#### 示例代码

- 完整模块
- 邮件网关管理后台：左侧切换邮箱账号与文件夹（收件箱、已发送、草稿箱、已删除），标签按文件夹展示；菜单进入邮箱账号、标签管理、邮件模版、收发规则、规则日志。
- _MailGateway(@components/MailGateway),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: MailGateway } = _MailGateway;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/MailGateway/route';
const pageProps = { menuFixed: false };

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<MailGateway baseUrl={baseUrl} pageProps={pageProps} />} />
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- SystemLayout 布局
- 宿主使用 @kne/system-layout 时：getMenuItems 生成 SystemLayout 侧栏菜单（图标由宿主补充），renderPage 交给 Page 承载各子页面标题与内容；模块不再渲染自带的左侧菜单，邮箱页的账号切换、文件夹与标签侧栏放在页面内容区左侧。
- _MailGateway(@components/MailGateway),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),_systemLayout(@kne/system-layout),(@kne/system-layout/dist/index.css),reactRouterDom(react-router-dom)

```jsx
const { default: MailGateway, getMenuItems } = _MailGateway;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { default: SystemLayout, Page } = _systemLayout;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/MailGateway/system-layout';

const menu = { base: baseUrl, items: getMenuItems() };

// 各子页面的标题与内容交给 system-layout 的 Page 承载，模块不再渲染自带的左侧菜单
const renderPage = ({ title, children }) => <Page title={title}>{children}</Page>;

const SystemLayoutExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SystemLayout userInfo={{ name: '林晓', description: '客服主管 · 领英智能' }} menu={menu}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<MailGateway baseUrl={baseUrl} renderPage={renderPage} />} />
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </SystemLayout>
    </PureGlobal>
  );
});

render(<SystemLayoutExample />);

```

- 写信与选择字段
- 在业务页面中复用 Compose 按钮发起写信、回复、回复全部、转发和编辑草稿；AccountSelectField / LabelSelectField 可直接放进 FormInfo 表单。
- _MailGateway(@components/MailGateway),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Compose, AccountSelectField, LabelSelectField } = _MailGateway;
const { default: mockPreset, mailGatewayData } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Typography, App } = antd;

const customerMail = mailGatewayData.mails.find(item => item.folder === 'inbox');
const draftMail = mailGatewayData.mails.find(item => item.folder === 'draft');
const serviceAccount = mailGatewayData.accounts.find(item => item.id === customerMail.accountId);

const ComposeDemo = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules }) => {
  const [FormInfo] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { message } = App.useApp();
  const onSuccess = () => message.info('邮件已提交到网关，可在“已发送 / 草稿箱”查看');
  return (
    <Flex vertical gap={24}>
      <Flex vertical gap={8}>
        <Typography.Text strong>写信 / 回复 / 转发 / 编辑草稿</Typography.Text>
        <Typography.Text type="secondary">{&#96;原邮件：${customerMail.subject}&#96;}</Typography.Text>
        <Flex gap={8} wrap>
          <Compose type="primary" accountId={serviceAccount.id} onSuccess={onSuccess} />
          <Compose mode="reply" mail={customerMail} accountId={serviceAccount.id} accountAddress={serviceAccount.address} onSuccess={onSuccess}>
            回复客户
          </Compose>
          <Compose mode="replyAll" mail={customerMail} accountId={serviceAccount.id} accountAddress={serviceAccount.address} onSuccess={onSuccess}>
            回复全部
          </Compose>
          <Compose mode="forward" mail={customerMail} accountId={serviceAccount.id} onSuccess={onSuccess}>
            转发给同事
          </Compose>
          <Compose mode="draft" mail={draftMail} onSuccess={onSuccess}>
            继续编辑草稿
          </Compose>
        </Flex>
      </Flex>
      <Flex vertical gap={8}>
        <Typography.Text strong>邮箱 / 标签选择字段</Typography.Text>
        <Form onSubmit={data => message.success(JSON.stringify(data))}>
          <FormInfo
            column={1}
            list={[
              <AccountSelectField name="accountId" label="邮箱" rule="REQ" onlyEnabled />,
              <LabelSelectField name="labelIds" label="标签" accountId={serviceAccount.id} />
            ]}
          />
          <SubmitButton>提交</SubmitButton>
        </Form>
      </Flex>
    </Flex>
  );
});

const ComposeExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <ComposeDemo />
    </PureGlobal>
  );
});

render(<ComposeExample />);

```

- 扩展动作与条件
- 宿主在服务端注册「创建售后工单」动作和「AI 判断」条件后，规则编辑器自动出现它们；参数子表单由服务端 formSchema（FormCreator Schema）定义，其中的自定义字段类型 TicketQueue 由宿主通过 FormCreator preset 注册。点击「添加」新建规则：条件字段下拉的「扩展条件」分组里选择「AI 判断」并填写判断要求（示例用关键词模拟大模型），动作中选择「创建售后工单」；保存后在卡片菜单里「试运行」可看到每个条件的命中结果与 AI 给出的理由。
- _MailGateway(@components/MailGateway),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Rule } = _MailGateway;
const { default: mockPreset, mailGatewayData } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Radio } = antd;

// 服务端通过 services.action.register / options.actions 注册的动作（含 formSchema），会出现在 GET /actions 的返回里；
// 通过 services.condition.register / options.conditions 注册的条件（如 AI 判断），会出现在 GET /rules/options 的 extensions 里。这里在 mock 中模拟
const actionApis = mockPreset.apis.mailGateway.action;
const ruleApis = mockPreset.apis.mailGateway.rule;
const preset = Object.assign({}, mockPreset, {
  apis: Object.assign({}, mockPreset.apis, {
    mailGateway: Object.assign({}, mockPreset.apis.mailGateway, {
      action: Object.assign({}, actionApis, {
        list: Object.assign({}, actionApis.list, {
          loader: async props => {
            const direction = props?.params?.direction;
            const builtIn = await actionApis.list.loader(props);
            return [...builtIn, ...mailGatewayData.customActions.filter(item => !direction || item.directions.includes(direction))];
          }
        })
      }),
      rule: Object.assign({}, ruleApis, {
        options: Object.assign({}, ruleApis.options, {
          loader: async props => Object.assign({}, await ruleApis.options.loader(props), { extensions: mailGatewayData.customConditions })
        })
      })
    })
  })
});

const ticketQueues = [
  { label: '售后服务', value: 'after-sale' },
  { label: '技术支持', value: 'tech-support' },
  { label: '投诉处理', value: 'complaint' }
];

const TicketQueueInput = ({ value, onChange }) => (
  <Radio.Group optionType="button" buttonStyle="solid" options={ticketQueues} value={value} onChange={e => onChange(e.target.value)} />
);

// FormCreator 字段类型的 component 须为 FormInfo 字段组件，用 FormInfo.hooks.useOnChange 包装
const TicketQueueField = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules, ...props }) => {
  const [FormInfo] = remoteModules;
  const render = FormInfo.hooks.useOnChange(props);
  return render(TicketQueueInput);
});

let ticketQueueRegistered = false;

const CustomActionExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout', 'components-thirdparty:FormCreator@preset']
})(({ remoteModules }) => {
  const [PureGlobal, Layout, formCreatorPreset] = remoteModules;
  // 动作 formSchema 中 type 为 TicketQueue 的字段使用这个控件
  if (!ticketQueueRegistered) {
    ticketQueueRegistered = true;
    formCreatorPreset({
      fields: {
        TicketQueue: { label: '工单队列', groupName: '工单', component: TicketQueueField, valueSchema: { type: 'string' } }
      }
    });
  }
  return (
    <PureGlobal preset={preset}>
      <Layout navigation={{ isFixed: false }}>
        <Rule pageProps={{ menu: null, menuFixed: false }} />
      </Layout>
    </PureGlobal>
  );
});

render(<CustomActionExample />);

```

### API

#### MailGateway

邮件网关管理后台入口，内部使用 `AppChildrenRouter` 组织邮箱、邮箱账号、联系人、标签、邮件模版、模版分类、规则、规则日志八个子页面，需挂在 `${baseUrl}/*` 路由下。接口来自 `usePreset().apis.mailGateway`，对应 `@kne/fastify-mail-gateway` 的 `/mail-gateway` 路由。

##### 属性说明

| 属性名      | 类型      | 必填 | 默认值 | 说明                                                                                                                                      |
| ----------- | --------- | ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| baseUrl     | string    | 是   | -      | 模块根路径，子页面为 `baseUrl`（邮箱）、`/accounts`、`/contacts`、`/labels`、`/templates`、`/template-categories`、`/rules`、`/rule-logs` |
| pageProps   | object    | 否   | {}     | 透传给各页面的 Page / TablePage 配置（仅默认布局生效）                                                                                    |
| renderPage  | function  | 否   | -      | `({ title, children }) => ReactNode`，由宿主承载各子页面的标题与内容（如 `@kne/system-layout` 的 `Page`）；设置后不再渲染模块自带的左侧菜单 |
| getContacts | function  | 否   | -      | 外部联系人 `({ keyword }) => Promise<[{ name, address, avatar?, description? }]>`，与内置联系人合并、按地址去重后供地址输入框选择         |
| children    | ReactNode | 否   | -      | 透传给 `AppChildrenRouter`                                                                                                                |

#### Mailbox

邮箱页：左侧邮箱账号切换、文件夹与标签菜单，右侧邮件列表（关键字搜索、批量已读 / 未读 / 删除 / 恢复、星标），点击主题打开详情抽屉。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

#### Account

邮箱账号列表页：新增 / 编辑 IMAP、SMTP 配置，启用 / 停用、删除、设为默认、测试连接、立即同步。编辑时密码留空表示不修改。第一个添加的邮箱自动成为默认邮箱，卡片上显示「默认」标签；写信时发件邮箱默认选中默认邮箱。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

#### Label

标签管理页：名称、颜色、所属邮箱（为空表示全局标签），支持上移 / 下移排序。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

#### Template

邮件模版页：富文本编辑模版正文，按分类、类型（系统默认 / 自定义）、状态筛选，按名称 / 主题搜索；支持启用 / 停用、复制（副本默认停用）、示例数据预览。系统默认模版由服务端 `templateDir` 在启动时载入，界面上不提供编辑和删除，需要调整时复制为自定义模版后修改。主题和正文为 Liquid 模版（`@kne/message-template`），可通过编辑器工具栏插入 `{{ mail.subject }}`、`{{ mail.from.first.name }}`、`{{ account.name }}` 等变量和 `{% if %}` 条件（旧写法 `{{mail.from[0].name}}` 仍兼容），写信套用或自动回复时由服务端渲染；正文编辑器内置「内容 / 预览」切换，列表预览为左右分栏（渲染结果 / 示例数据）。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明                                                                      |
| --------- | ------ | ---- | ------ | ------------------------------------------------------------------------- |
| baseUrl   | string | 否   | -      | 菜单根路径；标题区的「模版分类」按钮跳转 `${baseUrl}/template-categories` |
| pageProps | object | 否   | {}     | 页面配置                                                                  |

#### TemplateCategory

模版分类页：名称、描述、类型、模版数，支持上移 / 下移排序。删除分类后其下模版变为未分类。系统默认分类只能排序，不提供编辑和删除；自定义模版也可以归入系统默认分类。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

#### Rule

收发规则页：按触发时机（收信后 / 发信前 / 发信后 / 未读邮件）、适用邮箱、优先级配置条件与动作链，支持启用 / 停用、排序和试运行。发信前规则可拦截发送、修改主题、正文、收件人或改存草稿，只在发信时执行，试运行不提供「执行规则」。未读邮件规则定时检查，需配置统计时间窗口、未读邮件数量和触发间隔，条件用于筛选计入统计的未读邮件，达到数量后批量执行动作（如汇总转发、标为已读），同样不提供「执行规则」。发信被规则改存草稿时，写信弹窗提示「邮件未发送，已存入草稿箱」。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

##### 动作参数表单

每个动作的参数子表单由 `apis.mailGateway.action.list` 返回的 `formSchema`（`@kne/form-creator` 搭建 Schema）定义，规则编辑器用 `components-thirdparty:FormCreator@SchemaRendererInner` 渲染在动作卡片内，字段值即该动作的 `params`。字段 `rule` 含 `REQ` 时必填，默认值写在字段 `props.defaultValue`，切换动作类型时重新填入。

字段 `type` 可用 FormCreator 内置类型（`Input`、`TextArea`、`InputNumber`、`Switch`、`Select`、`RadioGroup` 等），以及本模块注册的邮件字段：

| type               | 控件                 | 说明                                                                                |
| ------------------ | -------------------- | ----------------------------------------------------------------------------------- |
| MailLabelSelect    | 标签选择             | 默认多选                                                                            |
| MailTemplateSelect | 邮件模版选择         | 按分类分组，只列出启用的模版；如自动回复的 `templateId`                             |
| MailContactSelect  | 邮箱地址多值输入     | 可从联系人选择或直接输入地址                                                        |
| MailEditor         | 富文本编辑器（HTML） | 邮件预设工具栏与样式；「变量」可插入模板变量，保存为 `{{mail.subject}}` 等标签      |
| MailTemplateText   | 单行模版文本         | 编辑器仅保留「变量」与源码，保存为纯文本（如 `Re: {{mail.subject}}`），适合邮件主题 |
| MailJson           | JSON 编辑器          | 输入合法 JSON 后以对象保存                                                          |

**扩展动作**：动作由服务端注册（`@kne/fastify-mail-gateway` 的 `options.actions` 或 `services.action.register`），在 `formSchema` 中声明参数表单，注册后自动出现在规则编辑器中，前端无需改动。需要上表以外的控件时，宿主用 `components-thirdparty:FormCreator@preset` 注册字段类型（`component` 须为 FormInfo 字段组件，可用 `FormInfo.hooks.useOnChange` 包装），再在 `formSchema` 中引用该 `type`，见示例「扩展动作类型」。

```js
formCreatorPreset({
  fields: {
    TicketQueue: { label: '工单队列', component: TicketQueueField, valueSchema: { type: 'string' } }
  }
});
```

##### 扩展条件

条件字段下拉在内置字段之外，列出 `apis.mailGateway.rule.options` 返回的 `extensions`（服务端 `options.conditions` 或 `services.condition.register` 注册），以「内置条件 / 扩展条件」分组展示；不支持当前触发时机的扩展条件不出现在下拉中。选中扩展条件后，条件行用其 `formSchema` 渲染参数表单（字段规则与动作参数表单相同），保存为 `{ type, params }`；参数名不能使用 `field`、`operator`、`value`。

模块只负责配置与展示，判断逻辑在服务端 `evaluate` 中实现。例如宿主用大模型判断邮件意图：

```js
// 服务端
fastify.mailGateway.services.condition.register('aiJudge', {
  label: 'AI 判断',
  description: '由大模型判断邮件是否符合描述',
  directions: ['receive'],
  formSchema: { blocks: [{ kind: 'formInfo', list: [{ type: 'TextArea', name: 'prompt', label: '判断描述', rule: 'REQ' }] }] },
  evaluate: async ({ mail, params }) => fastify.ai.services.judge({ prompt: params.prompt, content: `${mail.subject}\n${mail.text}` }) // 返回 boolean 或 { matched, reason }
});
```

试运行结果中扩展条件显示 `reason`（判断理由）与 `error`；已保存规则引用的扩展条件被注销时，条件行提示未注册。见示例「扩展动作与条件」。

#### RuleLog

规则日志页：按规则、邮箱、触发时机、执行结果筛选，查看每个动作的执行结果与耗时。发信前规则拦截或出错的邮件未入库，主题显示为「邮件未发送」，且不提供重新执行。

##### 属性说明

| 属性名    | 类型   | 必填 | 默认值 | 说明       |
| --------- | ------ | ---- | ------ | ---------- |
| baseUrl   | string | 否   | -      | 菜单根路径 |
| pageProps | object | 否   | {}     | 页面配置   |

#### Menu

模块左侧菜单。

##### 属性说明

| 属性名      | 类型    | 必填 | 默认值 | 说明                 |
| ----------- | ------- | ---- | ------ | -------------------- |
| baseUrl     | string  | 是   | -      | 模块根路径           |
| withMailbox | boolean | 否   | true   | 是否显示"邮箱"菜单项 |

#### getMenuItems

`getMenuItems({ locale }) => [{ key, path, icon, label }]`，返回模块菜单项。`path` 相对模块根路径（邮箱为 `'/'`），可直接作为 `@kne/system-layout` 的 `menu.items`（`menu.base` 设为 `baseUrl`）；`icon` 为 `@ant-design/icons` 节点，宿主可按 `key` 替换。`locale` 默认 `zh-CN`。

#### SystemLayout 布局

宿主使用 `@kne/system-layout` 时，用 `getMenuItems` 生成侧栏菜单，并传入 `renderPage` 让 `Page` 承载各子页面：

```jsx
const renderPage = ({ title, children }) => <Page title={title}>{children}</Page>;

<SystemLayout menu={{ base: baseUrl, items: getMenuItems() }}>
  <Routes>
    <Route path={`${baseUrl}/*`} element={<MailGateway baseUrl={baseUrl} renderPage={renderPage} />} />
  </Routes>
</SystemLayout>;
```

列表页的操作按钮随表格工具栏渲染；邮箱页的账号切换、文件夹与标签侧栏放在页面内容区左侧；内容区宽度不足（按容器宽度判断，宽屏下的窄内容区同样生效）时侧栏收起为顶部切换条，点击从左侧抽屉打开。见示例「SystemLayout 布局」。

#### Compose

写信按钮，点击打开写信弹窗，可发送或存草稿。弹窗顶部可选择邮件模版套用主题和正文（回复 / 转发时保留原邮件引用，并以原邮件与当前发件邮箱渲染变量）。其余属性透传给 antd `Button`。

写信、回复、转发、草稿与邮件模版、自动回复正文的富文本统一使用 `components-thirdparty:CKEditor` 的邮件预设（`EMAIL_TOOLBAR_ITEMS` 工具栏 + `EMAIL_STYLE_DEFINITIONS` 样式），输出内容自带 inline style，可直接投递。写信类编辑器不显示模版变量与条件；邮件模版正文使用 `components-thirdparty:TemplateEditor`（内置「内容 / 预览」），自动回复、追加内容等规则动作的富文本与主题前后缀可插入模版变量和 Liquid 条件（主题等单行文本只允许行内条件），由服务端 `@kne/message-template` 渲染并在保存时校验语法。

##### 属性说明

| 属性名         | 类型                                                   | 必填 | 默认值 | 说明                                                       |
| -------------- | ------------------------------------------------------ | ---- | ------ | ---------------------------------------------------------- |
| mode           | 'new' \| 'reply' \| 'replyAll' \| 'forward' \| 'draft' | 否   | 'new'  | 写信模式；回复 / 转发自动带主题前缀、引用与 In-Reply-To 头 |
| mail           | object                                                 | 否   | -      | 原邮件（reply / replyAll / forward）或草稿（draft）        |
| accountId      | string                                                 | 否   | -      | 默认发件邮箱                                               |
| accountAddress | string                                                 | 否   | -      | 发件邮箱地址，回复全部时用于排除自己                       |
| onSuccess      | function                                               | 否   | -      | 发送或存草稿成功后回调                                     |
| children       | ReactNode                                              | 否   | 写邮件 | 按钮文案                                                   |

#### MailDetail

邮件详情，按 `id` 加载并展示邮件头、标签、附件和正文，内置回复、转发、设置标签、星标、删除 / 恢复等操作。点击附件预览（`components-core:File@useFileModal`）：收信附件首次点击时调用 `apis.mailGateway.mail.downloadAttachment` 从邮件服务器下载并保存到文件存储，完成后自动打开预览，已下载的直接预览；转发时未下载的附件以 `{ mailId, index }` 传给服务端，发送前自动下载。

##### 属性说明

| 属性名         | 类型     | 必填 | 默认值 | 说明                                 |
| -------------- | -------- | ---- | ------ | ------------------------------------ |
| id             | string   | 是   | -      | 邮件 ID                              |
| accountAddress | string   | 否   | -      | 所属邮箱地址，回复全部时用于排除自己 |
| onChange       | function | 否   | -      | 邮件状态变更后回调                   |
| onClose        | function | 否   | -      | 删除等操作后需要关闭详情时回调       |

#### AccountSelect / AccountSelectField

邮箱账号下拉；`AccountSelectField` 为 FormInfo 字段版本。其余属性透传给 antd `Select`。

| 属性名      | 类型    | 必填 | 默认值     | 说明             |
| ----------- | ------- | ---- | ---------- | ---------------- |
| onlyEnabled | boolean | 否   | false      | 停用的邮箱不可选 |
| placeholder | string  | 否   | 请选择邮箱 | 占位文案         |

#### LabelSelect / LabelSelectField

标签下拉（默认多选）；`LabelSelectField` 为 FormInfo 字段版本。其余属性透传给 antd `Select`。

| 属性名      | 类型   | 必填 | 默认值     | 说明                                 |
| ----------- | ------ | ---- | ---------- | ------------------------------------ |
| accountId   | string | 否   | -          | 传入后只列出该邮箱专属标签与全局标签 |
| placeholder | string | 否   | 请选择标签 | 占位文案                             |

#### TemplateSelect / TemplateSelectField

邮件模版下拉，按分类分组；`TemplateSelectField` 为 FormInfo 字段版本。其余属性透传给 antd `Select`。

| 属性名      | 类型    | 必填 | 默认值         | 说明                 |
| ----------- | ------- | ---- | -------------- | -------------------- |
| categoryId  | string  | 否   | -              | 只列出该分类下的模版 |
| onlyEnabled | boolean | 否   | true           | 只列出启用的模版     |
| placeholder | string  | 否   | 请选择邮件模版 | 占位文案             |

#### TemplateCategorySelect / TemplateCategorySelectField

模版分类下拉；`TemplateCategorySelectField` 为 FormInfo 字段版本。其余属性透传给 antd `Select`。

| 属性名      | 类型   | 必填 | 默认值         | 说明     |
| ----------- | ------ | ---- | -------------- | -------- |
| placeholder | string | 否   | 请选择模版分类 | 占位文案 |

#### enums

模块使用的枚举，宿主需合并进 preset 的 `enums`，列表中的状态、触发时机等列才能正常显示。

| 枚举名                | 取值                                                       |
| --------------------- | ---------------------------------------------------------- |
| mailFolder            | inbox、sent、draft、trash                                  |
| mailAccountStatus     | enabled、disabled                                          |
| mailRuleDirection     | receive、beforeSend、send、schedule                        |
| mailRuleStatus        | enabled、disabled                                          |
| mailTemplateStatus    | enabled、disabled                                          |
| mailTemplateLevel     | 0（系统默认）、1（自定义）                                 |
| mailRuleLogStatus     | success、partial、failed                                   |
| mailConditionField    | from、to、cc、subject、text、hasAttachment、accountId      |
| mailConditionOperator | contains、notContains、equals、startsWith、endsWith、regex |

# MessageManger

### 概述

`MessageManger` 是基于 `fastify-message` 的消息管理组件，提供消息模板管理和发送记录列表。模板使用 Liquid 语法（`{{ 变量 }}`、`{% if %}`），可在后台新建、编辑、启停、复制和删除业务模板，系统模板只读。组件按后端真实接口组织参数，支持按模板类型、级别、状态和关键词筛选，可预览模板渲染效果，发送时按模板声明的变量逐项填写参数，并可查看发送参数和最终发送内容。


### 示例(全屏)

#### 示例代码

- 消息管理
- 基于 fastify-message 的消息模板和发送记录管理示例
- _MessageManger(@components/MessageManger),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: MessageManger } = _MessageManger;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useNavigate, Navigate, Route, Routes } = reactRouterDom;
const { Button, Flex } = antd;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const navigate = useNavigate();

  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path="/MessageManger/message/*"
            element={
              <MessageManger baseUrl="/MessageManger/message" pageProps={{ menuFixed: false }}>
                <Flex gap={8} wrap="wrap">
                  <Button onClick={() => navigate('/MessageManger/message')}>消息模板</Button>
                  <Button onClick={() => navigate('/MessageManger/message/records')}>发送记录</Button>
                </Flex>
              </MessageManger>
            }
          />
          <Route path="*" element={<Navigate to="/MessageManger/message" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

### API

| 属性名    | 说明                                                           | 类型      | 默认值 |
| --------- | -------------------------------------------------------------- | --------- | ------ |
| baseUrl   | 组件挂载的路由根路径，用于内部菜单跳转                         | string    | -      |
| pageProps | 透传给模板列表 `BizUnit` 页面及记录列表 `TablePage` 的页面配置 | object    | {}     |
| children  | 追加渲染在内部路由中的内容                                     | ReactNode | -      |

#### 模板语法

模板使用 `@kne/message-template` 的 Liquid 子集，仅支持：

| 语法                                   | 说明                                                    |
| -------------------------------------- | ------------------------------------------------------- |
| `{{ path }}`                           | 变量插值，支持 `a.b` 嵌套路径；邮件正文中会做 HTML 转义 |
| `{{ path \| raw }}`                    | 输出原始 HTML，不转义                                   |
| `{% if path %}…{% else %}…{% endif %}` | 条件块，不支持嵌套                                      |

邮件模板正文为 HTML，主题为纯文本；短信模板正文为纯文本。系统模板（`level=0`）只读，不可编辑、删除。

#### 依赖接口

组件默认读取 `usePreset().apis.messageManger`：

| 接口                              | 方法   | 路径                            | 说明                                                        |
| --------------------------------- | ------ | ------------------------------- | ----------------------------------------------------------- |
| messageManger.templates.list      | GET    | `/message/templates`            | 消息模板列表，支持 `filter.keyword` 搜索名称或 code         |
| messageManger.templates.detail    | GET    | `/message/templates/:id`        | 消息模板详情                                                |
| messageManger.templates.create    | POST   | `/message/templates`            | 新建业务模板                                                |
| messageManger.templates.save      | PUT    | `/message/templates/:id`        | 修改业务模板                                                |
| messageManger.templates.remove    | DELETE | `/message/templates/:id`        | 删除业务模板                                                |
| messageManger.templates.setStatus | POST   | `/message/templates/:id/status` | 启用 / 停用模板                                             |
| messageManger.templates.copy      | POST   | `/message/templates/:id/copy`   | 复制为停用状态的业务模板                                    |
| messageManger.templates.setTenantOpen | POST | `/message/templates/:id/tenant-open` | 设置系统模板是否开放给租户定制（`{ tenantOpen }`），仅列表中 `tenantCustomizable` 为 `true` 的模板可用；列表「开放租户」列显示当前状态 |
| messageManger.templates.render    | POST   | `/message/templates/render`     | 按模板 id 或模板内容渲染预览，未传 `props` 时使用变量示例值 |
| messageManger.templates.send      | POST   | `/message/templates/send`       | 按模板发送消息                                              |
| messageManger.records.list        | GET    | `/message/records`              | 发送记录列表                                                |
| messageManger.records.detail      | GET    | `/message/records/:id`          | 发送记录详情                                                |

#### 模板字段

| 字段        | 说明                                                          | 类型   |
| ----------- | ------------------------------------------------------------- | ------ |
| name        | 模板名称                                                      | string |
| code        | 模板编码，同一类型下唯一                                      | string |
| type        | `0` 邮件，`1` 短信；创建后不可修改                            | number |
| subject     | 邮件主题，支持变量插值                                        | string |
| content     | 模板正文                                                      | string |
| description | 描述                                                          | string |
| variables   | 变量声明 `[{ name, label, example }]`；为空时从模板内容中提取 | array  |
| extra       | 附加字段，如邮件纯文本 `text`                                 | object |

#### 导出

| 名称                   | 说明                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| TemplateFormInner      | 模板新建 / 编辑表单内容，基于 `components-thirdparty:TemplateEditor` |
| toTemplatePayload      | 将表单数据转换为模板接口请求体                                       |
| toTemplateFormData     | 将模板数据转换为表单初始值                                           |
| TemplatePreview        | 调用 render 接口预览模板                                             |
| getTemplateBaseColumns | 模板列表列定义（不含操作列）                                         |

#### 内部路由

| 路径       | 说明         |
| ---------- | ------------ |
| `/`        | 消息模板列表 |
| `/records` | 发送记录列表 |

# MessageQueue

### 概述

MessageQueue 是面向 `fastify-mq` 的消息队列管理端组件，提供队列运行概览、消息发布与查询、死信处理、轨迹追踪和队列维护工具。

组件直接对齐 `fastify-mq` 的接口契约，列表筛选使用后端支持的扁平查询参数，死信支持单条与批量重放，Dashboard 展示队列深度、消费速率、失败率、死信速率和成功率等关键指标。

适用于需要在后台管理系统中观察异步消息处理状态、排查失败消息、追踪消息生命周期，以及执行基础队列运维操作的业务场景。


### 示例(全屏)

#### 示例代码

- 基础用法
- 完整展示 MessageQueue 的仪表盘、消息列表、死信队列、轨迹追踪和队列工具页。
- _MessageQueue(@components/MessageQueue),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: MessageQueue } = _MessageQueue;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useNavigate, Navigate, Route, Routes } = reactRouterDom;
const { Button, Flex } = antd;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const navigate = useNavigate();
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path="/MessageQueue/mq/*"
            element={
              <MessageQueue baseUrl="/MessageQueue/mq" pageProps={{ menuFixed: false }}>
                <Flex gap={8} wrap="wrap">
                  <Button onClick={() => navigate('/MessageQueue/mq')}>仪表盘</Button>
                  <Button onClick={() => navigate('/MessageQueue/mq/messages')}>消息列表</Button>
                  <Button onClick={() => navigate('/MessageQueue/mq/dead-letter')}>死信队列</Button>
                  <Button onClick={() => navigate('/MessageQueue/mq/traces')}>轨迹追踪</Button>
                  <Button onClick={() => navigate('/MessageQueue/mq/tools')}>队列工具</Button>
                </Flex>
              </MessageQueue>
            }
          />
          <Route path="*" element={<Navigate to="/MessageQueue/mq" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 消息详情
- 展示独立使用消息操作按钮查看消息详情。
- _MessageQueue(@components/MessageQueue),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _MessageQueue;
const { default: mockPreset, messageQueueList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card, Space } = antd;

const MessageDetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const data = messageQueueList.pageData[0];
  return (
    <PureGlobal preset={mockPreset}>
      <Card title="消息详情操作" size="small">
        <Space>
          <span>{data.topic}</span>
          <Actions data={data} type="primary" />
        </Space>
      </Card>
    </PureGlobal>
  );
});

render(<MessageDetailExample />);

```

- 死信重放
- 展示独立使用死信操作按钮提交重放。
- _MessageQueue(@components/MessageQueue),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { DeadLetterActions } = _MessageQueue;
const { default: mockPreset, deadLetterList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card, Space } = antd;

const DeadLetterReplayExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const data = deadLetterList.pageData.find(item => !item.replayed);
  return (
    <PureGlobal preset={mockPreset}>
      <Card title="死信重放操作" size="small">
        <Space>
          <span>{data.topic}</span>
          <DeadLetterActions data={data} type="primary" />
        </Space>
      </Card>
    </PureGlobal>
  );
});

render(<DeadLetterReplayExample />);

```

- 枚举值
- 展示消息状态和轨迹事件枚举。
- _MessageQueue(@components/MessageQueue),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { enums } = _MessageQueue;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card, Space, Tag } = antd;

const EnumsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const getColor = type => ({ success: 'green', danger: 'red', progress: 'blue', info: 'default' })[type] || 'default';
  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card title="消息状态">
          <Space wrap>
            {enums.messageStatus.map(item => (
              <Tag key={item.value} color={getColor(item.type)}>{item.value} - {item.description}</Tag>
            ))}
          </Space>
        </Card>
        <Card title="轨迹事件">
          <Space wrap>
            {enums.traceEvent.map(item => (
              <Tag key={item.value} color={getColor(item.type)}>{item.value} - {item.description}</Tag>
            ))}
          </Space>
        </Card>
      </Space>
    </PureGlobal>
  );
});

render(<EnumsExample />);

```

### API

#### MessageQueue

消息队列管理主组件，内部包含 Dashboard、消息列表、死信列表、轨迹列表和队列工具页。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 组件挂载的基础路由，例如 `/MessageQueue/mq` | string | - |
| pageProps | 传给内部页面组件的布局配置 | object | `{}` |
| children | 自定义顶部导航或附加内容 | ReactNode | - |

#### 子组件

| 导出名 | 说明 |
| --- | --- |
| Dashboard | 队列指标概览页 |
| MessageList | 消息列表页，支持发布消息和查看详情 |
| DeadLetterList | 死信列表页，支持单条和批量重放 |
| TraceList | 消息轨迹列表页 |
| QueueTools | 队列深度查询和消息清理工具页 |
| PublishMessage | 发布消息按钮组件 |
| Actions | 消息列表操作按钮 |
| DeadLetterActions | 死信列表操作按钮 |

#### Actions

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 消息记录 | object | - |
| onTrace | 点击查看轨迹时触发 | `(data) => void` | - |
| onSuccess | 操作成功后的回调 | `() => void` | - |
| type | 按钮类型 | string | `default` |

#### DeadLetterActions

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 死信记录 | object | - |
| onSuccess | 重放成功后的回调 | `() => void` | - |
| type | 按钮类型 | string | `default` |

#### PublishMessage

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| onSuccess | 发布成功后的回调 | `() => void` | - |

#### 枚举

| 枚举名 | 值 |
| --- | --- |
| messageStatus | `PENDING`、`PROCESSING`、`COMPLETED`、`FAILED` |
| traceEvent | `PUBLISHED`、`PROCESSING`、`COMPLETED`、`FAILED`、`MOVED_TO_DLQ`、`REPLAYED`、`LOCK_RECOVERED` |
| mqBoolean | `true`、`false` |

#### fastify-mq 接口

| 功能 | 方法 | 路径 | 参数 |
| --- | --- | --- | --- |
| 发布消息 | POST | `/mq/message/publish` | `topic`、`payload`、`priority`、`executeAt`、`maxRetries`、`traceId`、`meta` |
| 消息列表 | GET | `/mq/message/list` | `topic`、`status`、`traceId`、`perPage`、`currentPage` |
| 死信列表 | GET | `/mq/dlq/list` | `topic`、`replayed`、`perPage`、`currentPage` |
| 重放死信 | POST | `/mq/dlq/replay` | `id` 或 `ids` |
| 轨迹列表 | GET | `/mq/trace/list` | `topic`、`messageId`、`event`、`perPage`、`currentPage` |
| 轨迹详情 | GET | `/mq/trace/detail` | `traceId` |
| Dashboard | GET | `/mq/dashboard` | `window`、`step` |
| 队列深度 | GET | `/mq/queue/depth` | `topic` |
| 清理消息 | POST | `/mq/queue/cleanup` | `status`、`olderThan` |

# Oidc

### 概述

配合 `@kne/fastify-oidc` 使用的前端 OIDC 登录组件集，让多个业务项目共用一个登录中心：用户只登录一次，就能在各个项目之间免登录跳转，并按租户切换身份。

**核心特性**

- **登录交互页**：`Interaction` 一页覆盖账号登录、多租户选择、租户短信验证（MFA）、第三方授权确认等步骤，复用账号中心的登录界面风格
- **浏览器端 OIDC client**：`createOidcClient` 基于 oauth4webapi 实现授权码 + PKCE，自动保存与刷新令牌，多标签页共享登录态
- **请求自动带令牌**：`client.registerInterceptors` 接入 `@kne/axios-fetch`，自动注入 `Authorization` 头，401 时自动重新登录
- **可选 DPoP**：开启后令牌与浏览器内不可导出的密钥绑定，令牌被窃取也无法在其它设备使用
- **租户无感切换**：`TenantSwitch` 使用 `prompt=none` + `tenant_id` 静默换取新租户令牌，无需再次输入密码

**适用场景**

- 多个业务系统需要统一登录、单点登录 / 单点退出
- SaaS 多租户系统，用户需要在不同租户间切换
- 原有 `X-User-Token` 登录方式逐步迁移到标准 OIDC

**技术亮点**

- 令牌只在浏览器内存与 localStorage 中流转，refresh token 轮换由 Web Locks 串行化，避免多标签页并发刷新导致掉线
- 静默登录失败（会话过期 / 需要交互）时自动回退为交互式登录
- 所有组件既可通过 `client` 属性传入实例，也可从 preset 的 `oidc` 读取，便于在业务项目中统一配置


### 示例

#### 示例代码

- 登录交互页：账号登录(全屏)
- IdP 将未登录用户重定向到交互页，Interaction 根据 uid 拉取交互详情，prompt 为 login 时展示账号密码登录，提交后跳转回授权流程。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Interaction uid="demo-login" systemName="统一登录中心" />
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录交互页：选择租户(全屏)
- 账号属于多个租户时，prompt 为 tenant，展示可进入的租户列表，选择后签发带租户信息的令牌。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Interaction uid="demo-tenant" systemName="统一登录中心" />
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录交互页：短信验证（MFA）(全屏)
- 租户开启短信 MFA 后，选定租户时 prompt 为 mfa：进入时自动发送验证码，6 位 OTP 填满即自动验证，倒计时结束可重新发送；账号未绑定手机号时提示并返回应用（以 access_denied 结束）。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Segmented } = antd;
const { useState } = React;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [uid, setUid] = useState('demo-mfa');
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Segmented
          value={uid}
          onChange={setUid}
          options={[
            { label: '已绑定手机号', value: 'demo-mfa' },
            { label: '未绑定手机号', value: 'demo-mfa-no-phone' }
          ]}
        />
        <Interaction key={uid} uid={uid} systemName="统一登录中心" />
      </Flex>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录交互页：多种验证方式(全屏)
- 应用级 app_mfa 与租户开启多种方式时共用同一套选择界面，可选短信、邮箱、验证器和本机验证。只允许短信的租户仍使用上面的短信验证示例。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Segmented } = antd;
const { useState } = React;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [uid, setUid] = useState('demo-app-mfa');
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Segmented
          value={uid}
          onChange={setUid}
          options={[
            { label: '应用级', value: 'demo-app-mfa' },
            { label: '租户多种方式', value: 'demo-mfa-methods' }
          ]}
        />
        <Interaction key={uid} uid={uid} systemName="统一登录中心" />
      </Flex>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录交互页：授权确认(全屏)
- 第三方应用首次请求授权时，prompt 为 consent，展示应用名称与申请的 scope，用户可同意或拒绝。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Interaction uid="demo-consent" systemName="统一登录中心" />
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录态守卫、租户切换与退出
- OidcAuthenticate 保证已登录才渲染内容；TenantSwitch 通过 prompt=none 静默切换租户；OidcLogout 走 end_session 退出。示例使用 preset 中的模拟 client。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { OidcAuthenticate, TenantSwitch, OidcLogout } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card, Flex, Typography } = antd;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <OidcAuthenticate>
        {({ client }) => (
          <Card title="人力资源门户">
            <Flex vertical gap={16}>
              <Typography.Text type="secondary">已登录应用：{client.config.clientId}</Typography.Text>
              <Flex gap={12} wrap>
                <TenantSwitch />
                <OidcLogout danger />
              </Flex>
            </Flex>
          </Card>
        )}
      </OidcAuthenticate>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录态守卫：重新授权后仍被拒(全屏)
- 资源端返回 40301 / 40302 / 40303 时拦截器自动带参数重新授权；授权回来 30 秒内又收到同一种 code，说明重新授权也解决不了，OidcAuthenticate 改为在登录页布局里展示错误，「返回登录」调用 restartLogin 回到登录页，可切换账号。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { OidcAuthenticate } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { App, Flex, Segmented } = antd;
const { useState } = React;

// 服务端返回的原文，前端按 code 识别动作，文案只用于展示
const AUTH_ERRORS = {
  appMfa: { action: 'appMfa', message: '需要先完成应用级安全验证' },
  tenantMfa: { action: 'tenantMfa', message: '需要先完成租户级安全验证' },
  tenantSelect: { action: 'tenantSelect', message: '当前租户已不可用，请重新选择租户' }
};

const AuthErrorPage = ({ action }) => {
  const { message } = App.useApp();
  // 真实客户端在提权授权回来后仍收到同一种 403 时设置 authError
  const client = Object.assign({}, mockPreset.oidc, {
    getAuthError: () => AUTH_ERRORS[action],
    restartLogin: ({ returnTo }) => message.info(&#96;清除本地令牌，以 prompt=login 回到登录页，登录后返回 ${returnTo}&#96;)
  });
  return (
    <OidcAuthenticate client={client} systemName="人力资源门户">
      <div />
    </OidcAuthenticate>
  );
};

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [action, setAction] = useState('appMfa');
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Segmented
          value={action}
          onChange={setAction}
          options={[
            { label: '应用级验证后仍被拒', value: 'appMfa' },
            { label: '租户级验证后仍被拒', value: 'tenantMfa' },
            { label: '重新选租户后仍不可用', value: 'tenantSelect' }
          ]}
        />
        <AuthErrorPage key={action} action={action} />
      </Flex>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录回调页
- Callback 用授权码兑换令牌并回到登录前页面；传入 onSuccess 可自定义跳转。
- _Oidc(@components/Oidc),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Callback } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Result } = antd;
const { useState } = React;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [result, setResult] = useState(null);
  return (
    <PureGlobal preset={mockPreset}>
      {result ? <Result status="success" title="登录完成" subTitle={&#96;即将返回：${result.returnTo}&#96;} /> : <Callback onSuccess={setResult} />}
    </PureGlobal>
  );
});

render(<BaseExample />);

```

### API

#### createOidcClient

创建浏览器端 OIDC client（授权码 + PKCE），返回 client 实例。业务项目通常在 `preset.js` 的 `globalInit` 中创建，并作为 preset 的 `oidc` 字段注入，供下方组件读取。

##### 参数

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| clientId | string | 是 | - | 在 IdP 注册的 client_id（fastify-oidc 的 `OIDC_CLIENT_ID`） |
| issuer | string | 否 | `${origin}/oidc` | IdP issuer 地址，需与 fastify-oidc 的 `issuer` 一致 |
| redirectUri | string | 否 | `${origin}${appUrl.basePath()}/oidc-callback` | 登录回调地址，需在 client 的 `redirect_uris` 中登记 |
| postLogoutRedirectUri | string | 否 | `${origin}${appUrl.basePath()}/` | 退出后回跳地址，需在 client 的 `post_logout_redirect_uris` 中登记 |
| resource | string | 否 | - | 资源指示（audience），不传时 IdP 使用 client 允许的第一个资源 |
| scope | string | 否 | `openid profile offline_access api` | 申请的 scope |
| dpop | boolean | 否 | false | 是否开启 DPoP，开启后令牌绑定浏览器密钥（密钥存于 IndexedDB） |
| storageKey | string | 否 | `kne-oidc:{clientId}` | 令牌在 localStorage / sessionStorage 中的 key 前缀；默认按 clientId 隔离，同源部署的多个应用互不覆盖 |
| refreshSkew | number | 否 | 30 | 令牌到期前多少秒开始刷新 |
| thirdLogin | boolean | 否 | false | 第三方登录（企业微信 / 钉钉 / 北森）是否走 OIDC，取 `/api/oidc/config` 返回的 `thirdLogin`；关闭时第三方登录沿用 `X-Third-Login-Token` |
| extraParams | object | 否 | {} | 每次授权请求附加的参数（如 `ui_locales`） |

##### client 方法

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| login | `{ returnTo?, prompt?, tenantId?, loginHint?, params? }` | Promise（页面跳转，不会 resolve） | 跳转到 IdP 授权页；`tenantId` 对应授权参数 `tenant_id` |
| handleCallback | `url?: string` | `Promise<{ returnTo }>` | 在回调页用授权码兑换令牌；`prompt=none` 失败时自动改为交互式登录 |
| refresh | - | `Promise<tokenSet>` | 使用 refresh token 刷新，多标签页串行执行 |
| getAccessToken | - | `Promise<string \| null>` | 获取有效 access token，临近过期自动刷新 |
| getAuthHeaders | `{ method, url }` | `Promise<object>` | 生成请求头：`Authorization: Bearer …`，DPoP 令牌额外带 `DPoP` proof |
| registerInterceptors | `interceptors, { onUnauthorized? }` | void | 传给 `@kne/axios-fetch` 的 `registerInterceptors`；请求自动带令牌，按响应分发动作，见下方「响应动作」 |
| switchTenant | `tenantId, { returnTo? }` | Promise | 以 `prompt=none` + `tenant_id` 静默切换租户 |
| loginWithThirdLogin | `{ platform, tenantId, targetId?, bindToken?, params?, returnTo? }` | Promise（页面跳转，不会 resolve） | 以第三方渠道发起登录；清掉旧身份的令牌并记住渠道，过期后从原渠道重新登录。`params` 为北森签名参数，仅暂存于 sessionStorage |
| isMember | - | boolean | 当前令牌是否为第三方登录的租户用户身份：没有平台账号，锁定登录时的租户 |
| getPendingReturnTo | - | string \| null | 未完成的登录原本要回到的页面 |
| thirdLogin | - | object | 第三方登录的本地状态；`getChannel()` 返回记住的渠道，`clear()` 清除，`logout` 会自动清除 |
| logout | `{ returnTo? }` | Promise | 清除本地令牌（及 DPoP 密钥），跳转 IdP `end_session` 退出 |
| isAuthenticated | - | boolean | 本地是否有可用（或可刷新）的令牌 |
| getTokenSet | - | object \| null | 当前令牌：`accessToken`、`refreshToken`、`idToken`、`tokenType`、`expiresAt` |
| getAuthError | - | `{ action, message }` \| null | 提权跳转无法解决时的错误，`OidcAuthenticate` 据此展示错误页；`restartLogin` 后清空 |
| getClaims | - | object \| null | 解码后的 access token claims |
| getIdTokenClaims | - | object \| null | 解码后的 id token claims |
| getTenantId | - | string \| null | 当前令牌中的租户 ID（读取以 `/tenant_id` 结尾的命名空间 claim） |
| subscribe | `listener: (tokenSet) => void` | `() => void` | 订阅令牌变化（含其它标签页），返回取消订阅函数 |
| discover | - | Promise | 获取 IdP discovery 元数据（带缓存） |

##### 响应动作

拦截器只按 HTTP 状态与 `body.code` 分发，不比对文案；code 与 `@kne/fastify-oidc` 的 `AUTH_ACTION_CODES` 一致，本包以 `AUTH_ACTION_CODES` 导出同一份取值。

| 响应 | 动作 |
|------|------|
| HTTP 401 或 `code: 401` | 清除令牌并重新登录；10 秒内再次 401 则退出 IdP 会话回到登录页，第三方登录的租户用户改为由 `OidcAuthenticate` 展示错误（`action: 'unauthorized'`）；请求带 `ignoreState: true` 时不处理，由调用方自行处理 |
| `code: 40301` | 带 `acr_values=app_mfa` 重新授权（应用级验证） |
| `code: 40302` | 令牌有租户时带 `tenant_id`，否则带 `acr_values=tenant_mfa` 重新授权（租户级验证） |
| `code: 40303` | 带 `acr_values=tenant_select` 重新授权（选租户） |
| `code: 40304` | 接口要求平台账号，当前是第三方登录的租户用户；不跳转，按 `showError` 提示 |
| 其它（含 `code: 403` 权限不足） | 不处理，按调用方的 `showError` 提示 |

- 触发跳转的响应都不弹报错；同一页面的并发响应只跳转一次。回调 / 交互页、第三方登录页、注册 / 找回密码页上的响应不触发跳转。
- 提权授权回来后 30 秒内又收到同一种 code，说明重新授权也解决不了：不再跳转，`getAuthError()` 返回 `{ action, message }`，`OidcAuthenticate` 展示错误页与「重新登录」按钮。
- 兼容不带 code 的旧版 fastify-oidc：仍按 `messageId` 与中英文文案识别应用级 / 租户级验证。
- `onUnauthorized` 传入时替代默认的 401 处理，返回 `false` 表示不处理；只为跳过部分请求时用 `ignoreState: true` 即可，无需传入。

#### Interaction

IdP 登录交互页，路由路径需与 fastify-oidc 的 `interactionPage`（默认 `/oidc-interaction`）一致。从 URL `uid` 读取交互，按步骤展示登录 / 选择租户 / 短信验证（MFA）/ 授权确认。该路由与 `Callback` 路由都不能被 `OidcAuthenticate` 包裹。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| uid | string | 否 | URL 参数 `uid` | 交互 ID |
| systemName | ReactNode | 否 | - | 左侧系统名称 |
| systemLogo | string \| ReactNode | 否 | - | 左侧系统 logo |
| loginLeftInner | ReactNode | 否 | 与 Account 一致的 workforce 插画 | 左侧内容 |
| loginTitle | string | 否 | 其它 client 跳转来时为 `登录到 {clientName}`，本系统（`preset.oidc` 的 clientId）为 `登录` | 登录步骤标题 |
| accountType | `'email'` \| `'phone'` | 否 | `'email'` | 登录账号类型 |
| registerUrl | string | 否 | - | 注册页地址，传入后显示注册入口 |
| forgetUrl | string | 否 | - | 忘记密码页地址，传入后显示入口 |
| allowLanguageSwitch | boolean | 否 | `true` | 右上角显示语言切换，与 Account 登录页一致 |

交互页外层与 Account 登录页相同（`Account` 的 `Layout`：主题色全屏背景、卡片居中）。本系统自己登录（交互的 client 即 `preset.oidc` 的 clientId）时不显示「取消登录」；其它 client（子项目）跳转来时显示，取消后带 `access_denied` 回到该子项目。

应用级 MFA（prompt 为 `app_mfa`）在选租户之前出现，详情在 `appMfa`。租户级 MFA（prompt 为 `mfa`）仍在选定租户之后。两种步骤共用同一套选择界面：短信、邮箱、验证器（Authy / Google Authenticator / Microsoft Authenticator 的其他账户）和本机 `navigator.credentials`。验证器密钥和本机凭证按账号只登记一次。

首次绑定验证器，或第一次登记本机验证时，会先展示 8 组恢复码：可以下载为 `recovery-codes.txt`，也可以重新生成（旧码和已下载的文件立即失效）。点「我已保存」后才继续登录。之后验证器或本机验证都可以改用其中一组未使用的恢复码。

租户只允许短信时，交互详情带 `mfa: { method, tenantId, maxAge, phoneMissing, phoneMasked, resendAfter }`：进入该步骤时自动向脱敏手机号发送验证码（`resendAfter` 大于 0 说明刚发过，不再重复发送），用 6 位 OTP 输入框填写，填满即自动验证（也可手动点「验证」），未收到可在倒计时结束后「重新发送」；`phoneMissing` 为 `true` 时提示未绑定手机号，点「返回应用」以 `access_denied` 结束本次登录。

授权请求带 `login_provider`（由 `/third-login` 页发起）时，登录步骤不展示密码表单：企业微信、钉钉跳转渠道授权，回到 `/third-login-result` 后完成登录；北森用入口链接的签名直接完成。第三方登录过期后再次进入登录步骤时，在企业微信 / 钉钉客户端内自动从原渠道重新登录，其它浏览器显示重新登录按钮；北森提示从北森重新进入。两种情况都可改用账号密码登录。仅本系统自己登录且 `thirdLogin` 开启时生效。

登录会话失效（uid 过期 / 已使用）或缺少 uid，以及在交互页提交 login/tenant/mfa/consent 时服务端返回会话失效类错误时：自动调用 `oidc.restartLogin({ returnTo: '/' })`（清本地令牌与未完成授权态并 `prompt=login` 重新授权）；无 `restartLogin` 时回退为 `oidc.login({ returnTo: '/', prompt: 'login' })`；无 oidc 客户端则跳回应用首页。失效页仍保留「返回登录」按钮作跳转失败时的兜底。用户无需手动清 cookie / 缓存。

#### Callback

登录回调页，路由路径需与 `redirectUri` 一致（默认 `/oidc-callback`）。外层与交互页相同；兑换失败时显示「登录失败」，用户在交互页取消登录（`access_denied`）时显示「已取消登录」，均提供「重新登录」按钮。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| onSuccess | `({ returnTo }) => void` | 否 | 跳转回 returnTo | 兑换令牌成功后的回调 |
| systemName | ReactNode | 否 | - | 左侧系统名称 |
| systemLogo | string \| ReactNode | 否 | - | 左侧系统 logo |
| loginLeftInner | ReactNode | 否 | 与 Account 一致的 workforce 插画 | 左侧内容 |

#### OidcAuthenticate

登录态守卫：没有可用令牌时自动跳转登录，有令牌时渲染子节点；`client.getAuthError()` 有值时（重新授权后仍返回 403）改为在登录页布局里展示错误，「返回登录」调用 `client.restartLogin` 回到 IdP 登录页（可换账号），登录后回到当前页面。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| loginParams | object | 否 | - | 跳转登录时传给 `client.login` 的参数 |
| systemName | ReactNode | 否 | - | 错误页左侧系统名称，与 `Interaction` / `Callback` 一致 |
| systemLogo | string \| ReactNode | 否 | - | 错误页左侧 logo |
| loginLeftInner | ReactNode | 否 | workforce 插画 | 错误页左侧内容 |
| children | ReactNode \| `({ client }) => ReactNode` | 是 | - | 已登录时渲染的内容 |

#### TenantSwitch

租户切换下拉按钮，列表来自 `apis.tenant.availableList`，当前租户读取自令牌。第三方登录的租户用户锁定在一个租户，不渲染。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| api | object | 否 | `apis.tenant.availableList` | 可用租户列表接口 |
| returnTo | string | 否 | 当前页面 | 切换后回到的页面 |
| children | `({ list, currentTenantId, switching, switchTenant }) => ReactNode` | 否 | - | 自定义渲染 |
| 其它 | ButtonProps | 否 | - | 透传给默认按钮 |

#### OidcLogout

退出登录按钮，调用 `client.logout`。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| returnTo | string | 否 | `postLogoutRedirectUri` | 退出后回跳地址 |
| children | ReactNode | 否 | `退出登录` | 按钮文案 |
| 其它 | ButtonProps | 否 | - | 透传给按钮 |

#### 工具方法

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| createProof | `{ keyPair, method, url, accessToken?, nonce? }` | `Promise<string>` | 生成访问资源服务用的 DPoP proof |
| decodeJwtPayload | `token: string` | object \| null | 解码 JWT payload（不验签） |

#### appUrl

应用地址工具，统一处理子应用挂载前缀（App Manager 注入的 `window.runtimePublicUrl`）、静态资源根与接口根（`window.runtimeApiUrl`）。所有方法对已带前缀的路径、`http(s)://`、`//`、`data:`、`blob:` 地址原样返回，不会重复拼接。业务项目通过 `components-admin:Oidc@appUrl` 获取，`createOidcClient` 的默认回调地址也基于它计算。

##### 方法说明

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| basePath | - | string | 页面挂载前缀，如 `/app/questionnaire`；未挂载或 `runtimePublicUrl` 为 CDN 地址时为空字符串 |
| page | `pathname: string` | string | 以 `/` 开头的页面路径补上挂载前缀，用于 `window.location` 整页跳转 |
| strip | `pathname: string` | string | 去掉挂载前缀，用于路由 `navigate`，避免 basename 重复 |
| absolute | `pathname: string` | string | `origin` + 挂载前缀 + 路径，用于对外分享的完整链接、二维码 |
| routerBasename | - | string \| undefined | `BrowserRouter` 的 `basename`，无挂载前缀时为 `undefined` |
| asset | `pathname: string` | string | 静态资源地址，基于 `runtimePublicUrl`（可为 CDN）或 `window.PUBLIC_URL` |
| apiBase | - | string | 接口根，`runtimeApiUrl` 去尾斜杠；为 `/` 或未注入时为空字符串 |
| api | `pathname: string` | string | 接口或服务端返回的文件地址补上接口根，已带前缀的地址不重复拼接 |

#### 依赖接口

`getApis` 新增 `oidcPrefix`（默认 `/api/oidc`），对应 `apis.oidc.config` 与 `apis.oidc.interaction`：

| 接口 | 方法 | 地址 |
|--------|------|------|
| config | GET | `{oidcPrefix}/config`（免登录，Account 登录页据此判断是否展示 SSO） |
| details | GET | `{oidcPrefix}/interaction/{uid}/details` |
| login | POST | `{oidcPrefix}/interaction/{uid}/login` |
| thirdLoginStart | POST | `{oidcPrefix}/interaction/{uid}/third-login/start`（body：`bindToken?`，返回渠道授权地址） |
| thirdLoginRedirect | POST | `{oidcPrefix}/third-login/redirect`（body：`code`，把回调里的短码还原成 `/oidc-interaction?uid=`） |
| thirdLoginComplete | POST | `{oidcPrefix}/interaction/{uid}/third-login/complete`（body：渠道回调参数） |
| tenant | POST | `{oidcPrefix}/interaction/{uid}/tenant` |
| mfaSend | POST | `{oidcPrefix}/interaction/{uid}/mfa/send` |
| mfaVerify | POST | `{oidcPrefix}/interaction/{uid}/mfa/verify`（body：`code`） |
| confirm | POST | `{oidcPrefix}/interaction/{uid}/confirm` |
| abort | POST | `{oidcPrefix}/interaction/{uid}/abort` |

# OidcAdmin

### 概述

`@kne/fastify-oidc` 登录中心的管理后台，管理员可以在这里登记接入的应用、声明受保护的接口、轮换签名密钥，以及查看和结束用户的登录会话。

**核心特性**

- **应用管理**：登记公开应用（SPA，PKCE）和机密应用（后端服务），配置回调地址、授权方式和可访问的资源服务；机密应用的密钥只在创建 / 重置时展示一次
- **资源服务**：声明每个项目的 API 标识（audience）、可授予的 scope、令牌有效期，以及令牌是否携带权限列表
- **签名密钥**：查看使用中 / 待启用 / 已退役的密钥，一键轮换，旧令牌在保留期内仍可验证
- **登录会话**：按用户查看会话和已登录的应用，支持结束单个会话、撤销全部令牌（保留会话可静默重登）、强制下线
- **应用中心**：查看子应用注册的权限树与租户模式，启停或删除子应用；配合 `TenantApps` 按租户开通子应用

**适用场景**

- 多项目统一登录中心的日常运维
- 新项目接入单点登录时登记 client 与资源服务
- 账号异常、员工离职时撤销令牌或强制下线
- 多租户宿主给不同租户开通子应用及其功能

**技术亮点**

- 基于 BizUnit 的配置化列表页，与其它管理模块交互一致
- 表单与 oidc-provider client metadata 双向转换，编辑时保留表单之外的高级配置


### 示例(全屏)

#### 示例代码

- 基础用法
- OIDC 管理后台：左侧菜单切换应用管理、资源服务、签名密钥、登录会话、应用中心五个页面。
- _OidcAdmin(@components/OidcAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { default: OidcAdmin } = _OidcAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/OidcAdmin/oidc';
const pageProps = { menuFixed: false };

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${baseUrl}/*&#96;} element={<OidcAdmin baseUrl={baseUrl} pageProps={pageProps} />} />
          <Route path="*" element={<Navigate to={baseUrl} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 登录会话管理
- 单独使用 SessionManager：选择用户查看其登录会话，可结束单个会话、撤销全部令牌或强制下线。
- _OidcAdmin(@components/OidcAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { SessionManager } = _OidcAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <SessionManager pageProps={{ menuFixed: false }} />
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 应用中心
- 单独使用 AppManager：查看子应用注册的租户模式、关联应用与权限数，「查看权限」以只读权限树展示注册内容，可启用 / 停用或删除子应用。
- _OidcAdmin(@components/OidcAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { AppManager } = _OidcAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <AppManager pageProps={{ menuFixed: false }} />
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 租户开通子应用
- TenantApps 按租户开关子应用：开通写入该应用全部功能权限，关闭移除其下全部权限；通常经 plugins.admin.tenant.appendTabDetails 挂到租户详情页签。
- _OidcAdmin(@components/OidcAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { TenantApps } = _OidcAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card } = antd;

const tenant = { id: 'tenant-001', name: '科技创新有限公司' };

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Card title={&#96;${tenant.name} · 子应用&#96;}>
        <TenantApps tenant={tenant} />
      </Card>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

### API

#### OidcAdmin

OIDC 管理后台入口，内部使用 `AppChildrenRouter` 组织五个子页面，需挂在 `${baseUrl}/*` 路由下。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 是 | - | 模块根路径，子页面为 `baseUrl`、`/resource-servers`、`/keys`、`/sessions`、`/apps` |
| pageProps | object | 否 | {} | 透传给各页面的 Page / TablePage 配置 |
| children | ReactNode | 否 | - | 透传给 `AppChildrenRouter` |

#### ClientManager

应用（client）管理列表页：创建、编辑、启用 / 停用、删除、重置密钥。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 否 | - | 菜单根路径 |
| pageProps | object | 否 | {} | 页面配置 |

#### ResourceServerManager

资源服务（audience）管理列表页，资源标识创建后不可修改。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 否 | - | 菜单根路径 |
| pageProps | object | 否 | {} | 页面配置 |

#### KeyManager

基于 `BizUnit`（isNext）的签名密钥列表与轮换：只读列表 + 工具栏一键轮换，无行内增删改。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 否 | - | 菜单根路径 |
| pageProps | object | 否 | {} | 页面配置 |

#### SessionManager

基于 `BizUnit`（isNext）的登录会话列表：在顶部筛选中选择用户后展示其有效会话；操作列（BizUnit 自动追加）可结束单个会话，支持批量结束所选会话，工具栏可对该用户撤销全部令牌或强制下线。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 否 | - | 菜单根路径 |
| pageProps | object | 否 | {} | 页面配置 |
| defaultUserId | string | 否 | - | 优先选中的用户 ID；不传则列表加载后默认选中第一个用户 |

#### AppManager

应用中心（宿主）：子应用启动时通过服务接口 `app/register` 自行注册权限树，这里不提供新建 / 编辑，只能查看与启停。列表展示应用编码、租户模式（`client` 由宿主提供租户接口，`independent` 本地接管宿主同步的租户）、关联的服务 client 与前端 client、资源标识、权限数与注册时间；「查看权限」以只读 `PermissionPanel` 展示注册的权限树；停用后该应用从所有租户的权限树中移除，删除后子应用下次启动会重新注册。

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| baseUrl | string | 否 | - | 菜单根路径 |
| pageProps | object | 否 | {} | 页面配置 |

#### TenantApps

按租户开关子应用（宿主），数据来自租户权限树中的应用中心节点（`apps`），只列出已启用的子应用。开通时写入 `apps`、`apps:<code>` 及该应用全部功能 code；关闭时移除 `apps:<code>` 前缀下的全部 code，没有任何子应用开通时一并移除 `apps`。更细的功能开关在租户「权限」页签中调整。

通常通过 `plugins.admin.tenant.appendTabDetails` 挂到 TenantAdmin 租户详情：

```javascript
plugins: {
  admin: {
    tenant: {
      appendTabDetails: [{ tab: '子应用', key: 'apps', component: TenantApps, index: 3 }]
    }
  }
}
```

##### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| tenant | object | 是 | - | 租户对象，至少包含 `id` |
| apis | object | 否 | `apis.tenantAdmin.permission` | 覆盖读写接口：`{ list, save }`，自动追加 `tenantId` |
| prefix | string | 否 | `'apps'` | 应用中心权限前缀，需与 fastify-oidc `appPermissionPrefix` 一致 |

#### 工具方法

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| clientToFormData | `client: object` | object | 将 client 接口数据转换为表单值 |
| clientToPayload | `formData: object, previousMetadata?: object` | object | 将表单值转换为 client 接口参数，编辑时合并原 metadata |
| toggleAppCodes | `{ codes, appModule, enabled, prefix? }` | string[] | 计算开关某个子应用后的租户权限 code 列表，`TenantApps` 内部使用 |

#### 依赖接口

`apis.oidc`（前缀 `oidcPrefix`，默认 `/api/oidc`），需要管理员权限：

| 分组 | 接口 | 方法 | 地址 |
|------|------|------|------|
| client | list / detail | GET | `/admin/client/list`、`/admin/client/detail` |
| client | create / save / setStatus / remove / rotateSecret | POST | `/admin/client/create`、`/save`、`/set-status`、`/remove`、`/rotate-secret` |
| resourceServer | list / detail | GET | `/admin/resource-server/list`、`/detail` |
| resourceServer | create / save / setStatus / remove | POST | `/admin/resource-server/create`、`/save`、`/set-status`、`/remove` |
| key | list | GET | `/admin/key/list` |
| key | rotate | POST | `/admin/key/rotate` |
| session | list | GET | `/admin/session/list?userId=` |
| session | activeUsers | GET | `/admin/session/active-users`（活跃用户：有未过期登录会话的用户，需 `@kne/fastify-oidc` ≥ 0.1.18） |
| session | revoke / revokeUser | POST | `/admin/session/revoke`、`/admin/session/revoke-user` |
| app | list / detail | GET | `/admin/app/list`、`/admin/app/detail` |
| app | setStatus / remove | POST | `/admin/app/set-status`、`/admin/app/remove` |

`TenantApps` 另依赖 `apis.tenantAdmin.permission.list / save`（fastify-tenant 租户权限接口）。

# Signature

### 概述

签名密钥管理组件，提供签名密钥的创建、验证、启用/禁用和删除功能，支持密钥列表展示和用户关联管理。


### 示例(全屏)

#### 示例代码

- 基础用法
- Signature 组件的完整功能展示，包括密钥列表、添加密钥、验证密钥、启用/禁用和删除密钥等功能
- _Signature(@components/Signature),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: Signature } = _Signature;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Signature />
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 表格列配置
- 使用 getColumns 函数获取签名列表的表格列配置，可以自定义国际化展示
- _Signature(@components/Signature),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: mockPreset } = _mockPreset;
const { getColumns } = _Signature;
const { createWithRemoteLoader } = remoteLoader;
const { Table } = antd;

const GetColumnsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  
  // 模拟国际化函数
  const formatMessage = ({ id }) => {
    const messages = {
      'BelongUser': '所属用户',
      'Description': '描述',
      'LastVisitedAt': '最后访问时间',
      'Status': '状态',
      'CreatedAt': '创建时间',
      'Enabled': '启用',
      'Disabled': '禁用'
    };
    return messages[id] || id;
  };

  // 获取表格列配置
  const columns = getColumns({ formatMessage });

  // 模拟数据
  const data = [
    {
      id: 1,
      appId: 'app_20240308001',
      secretKey: 'sk_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
      user: {
        nickname: '张三',
        email: 'zhangsan@example.com',
        phone: '138****1234'
      },
      description: '用于API对接的主密钥',
      lastVisitedAt: '2024-03-08 14:30:00',
      status: 0,
      createdAt: '2024-03-01 09:00:00'
    },
    {
      id: 2,
      appId: 'app_20240305002',
      secretKey: 'sk_z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4',
      user: {
        nickname: '李四',
        email: 'lisi@example.com',
        phone: '139****5678'
      },
      description: '测试环境使用的签名密钥',
      lastVisitedAt: '2024-03-05 16:20:00',
      status: 1,
      createdAt: '2024-02-28 11:00:00'
    }
  ];

  return (
    <PureGlobal preset={mockPreset}>
      <Table
        dataSource={data}
        columns={columns.map(col => ({
          ...col,
          key: col.name,
          dataIndex: col.name,
          title: col.title,
          render: col.type === 'tag' 
            ? (value, record) => {
                const tagData = col.valueOf(record, { name: col.name });
                return <span style={{ color: tagData.type === 'success' ? '#52c41a' : '#ff4d4f' }}>{tagData.text}</span>;
              }
            : col.type === 'datetime'
            ? (value) => value
            : col.type === 'other' && col.valueOf
            ? (value, record) => col.valueOf(record)
            : (value) => value
        }))}
        pagination={false}
      />
    </PureGlobal>
  );
});

render(<GetColumnsExample />);

```

### API

#### Signature 组件

签名密钥管理组件，基于 BizUnit 封装，提供签名密钥的列表展示、创建、验证、启用/禁用和删除功能。

| 属性名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| 无 | Signature 组件是一个完整的页面组件，不需要传入属性 | - | - |

#### 功能说明

Signature 组件基于 BizUnit 实现，包含以下核心功能：

##### 1. 密钥列表展示
- 显示所有签名密钥的列表
- 包含 AppId、SecretKey、所属用户、描述、最后访问时间、状态、创建时间等信息
- 支持分页展示

##### 2. 添加密钥
- 选择密钥所属用户
- 填写密钥描述（最多100字符）
- 创建成功后弹窗展示 AppId 和 SecretKey，需妥善保存

##### 3. 验证密钥
- 输入签名内容
- 输入时间戳（数字）
- 输入过期时间（数字）
- 验证密钥是否有效

##### 4. 启用/禁用密钥
- 禁用密钥后将拒绝该密钥的所有请求
- 启用密钥后将允许该密钥访问请求

##### 5. 删除密钥
- 只能删除已禁用的密钥
- 删除操作需要确认

#### getColumns 函数

| 参数名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| formatMessage | 国际化格式化函数 | (descriptor) => string | - |

返回值：TablePage 的 columns 配置数组

#### 数据结构

##### 密钥数据对象

```javascript
{
  appId: string,          // 应用ID
  secretKey: string,      // 密钥
  user: {                 // 所属用户
    id: number,
    nickname: string,
    email: string,
    phone: string
  },
  description: string,    // 描述
  lastVisitedAt: string,  // 最后访问时间
  status: number,         // 状态：0-启用，1-禁用
  createdAt: string       // 创建时间
}
```

#### BizUnit 配置

Signature 组件使用以下 BizUnit 配置：

##### apis 配置

| 属性名 | 说明 | 类型 |
|  ---  | ---  | --- |
| list | 列表接口配置 | Object |
| remove | 删除接口配置 | Object |
| setStatus | 状态切换接口配置 | Object |

##### options 配置

| 属性名 | 说明 | 类型 | 默认值 |
|  ---  | ---  | --- | --- |
| bizName | 业务名称 | string | '密钥' |
| openStatus | 启用状态值 | number | 0 |
| closedStatus | 禁用状态值 | number | 1 |
| openButtonProps | 启用按钮属性 | Object | - |
| closeButtonProps | 禁用按钮属性 | Object | - |
| closeMessage | 禁用确认提示 | string | - |
| removeMessage | 删除确认提示 | string | - |

##### 自定义操作按钮

通过 `getActionList` 自定义操作按钮：

- **验证按钮** - 自定义的验证密钥功能按钮
- **启用/禁用按钮** - 基于 BizUnit 内置的状态切换功能
- **删除按钮** - 基于 BizUnit 内置的删除功能，仅对已禁用密钥显示

#### 依赖组件

Signature 组件依赖以下模块：
- `@components/BizUnit` - 业务单元组件
- `components-core:Global@usePreset` - 全局配置
- `components-core:FormInfo` - 表单组件
- `components-core:FormInfo@useFormModal` - 表单弹窗
- `components-core:InfoPage@CentralContent` - 信息展示组件

#### 国际化

组件支持中英文国际化，默认语言为中文。

##### 可用的国际化 key

- `AddSecretKey` - 添加密钥
- `Verify` - 验证
- `Enabled` - 启用
- `Disabled` - 禁用
- `BelongUser` - 所属用户
- `Description` - 描述
- `Status` - 状态
- `CreatedAt` - 创建时间
- `LastVisitedAt` - 最后访问时间
- `SecretKeyGenerated` - 密钥生成成功
- `SaveSecretKeyWarning` - 保存密钥警告
- `VerifySuccess` - 验证成功
- `VerifyFailed` - 验证失败
- `DisableSecretKeyMessage` - 禁用密钥确认提示

# Task

### 概述

任务管理组件，用于展示和管理系统中的异步任务。支持查看全部任务、我的任务和当前注册的周期任务，提供任务筛选、排序、批量操作等功能。包含任务取消、重试、查看错误详情和结果详情等操作。


### 示例(全屏)

#### 示例代码

- 基础用法
- Task 组件的基础使用方式，展示我的任务列表，包含任务筛选、排序和操作功能
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { default: Task } = _Task;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useNavigate, Navigate } = reactRouterDom;
const { Button, Flex } = antd;
const { Route, Routes } = reactRouterDom;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const navigate = useNavigate();
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path="/Task/task/*"
            element={
              <Task
                baseUrl="/Task"
                pageProps={{
                  menuFixed: false
                }}>
                <Flex gap={8}>
                  <Button
                    onClick={() => {
                      navigate('/Task/task');
                    }}>
                    我的任务
                  </Button>
                  <Button
                    onClick={() => {
                      navigate('/Task/task/all');
                    }}>
                    全部任务
                  </Button>
                </Flex>
              </Task>
            }
          />
          <Route path="*" element={<Navigate to="/Task/task" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 我的任务
- 展示我的任务列表，支持自定义手动任务的操作按钮，只显示手动执行的任务
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { MyTask } = _Task;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { BrowserRouter } = reactRouterDom;
const { Button } = antd;

const MyTaskExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;

  // 自定义手动任务的操作按钮
  const getManualTaskAction = data => {
    return props => (
      <Button
        {...props}
        onClick={() => {
          console.log('完成任务:', data);
          props.onSuccess?.();
        }}>
        完成任务
      </Button>
    );
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <MyTask
          baseUrl="/Task"
          getManualTaskAction={getManualTaskAction}
          pageProps={{
            menuOpen: false,
            menuFixed: false,
            menu: null
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<MyTaskExample />);

```

- 筛选验收（isNext）
- 全部任务 / 我的任务筛选验收：展示最近一次请求的 params.filter 与返回条数，可按预设用例验证状态、类型、执行方式、目标名称、日期范围筛选是否生效
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { AllTask, MyTask } = _Task;
const { default: mockPreset, loadFilteredTaskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useMemo, useState } = React;
const { Alert, App, Button, Card, Flex, Segmented, Typography } = antd;

const { Text, Paragraph } = Typography;

const CompleteTaskAction = ({ data, onSuccess, ...props }) => {
  const { message } = App.useApp();
  return (
    <Button
      {...props}
      onClick={() => {
        message.success(&#96;已完成任务 ${data?.id}，正在按当前筛选刷新列表&#96;);
        onSuccess && onSuccess();
      }}
    />
  );
};

const acceptanceCases = [
  { label: '状态 = 失败', expect: '仅任务 1003（批量邮件通知）' },
  { label: '类型 = 数据导出', expect: '仅任务 1002（用户数据导出）' },
  { label: '执行方式 = 手动', expect: '任务 1001、1004' },
  { label: '目标名称包含「报告」', expect: '任务 1001、1006' },
  { label: '创建日期 2024-03-08', expect: '任务 1001–1004' },
  { label: '我的任务 → 完成 pending 任务', expect: '有成功提示，请求次数 +1，params.filter 仍含 runnerType: "manual"' }
];

const FilterNextExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  const [view, setView] = useState('all');
  const [debug, setDebug] = useState({ params: null, result: null, requestSeq: 0 });

  const preset = useMemo(() => {
    return Object.assign({}, mockPreset, {
      apis: Object.assign({}, mockPreset.apis, {
        task: Object.assign({}, mockPreset.apis.task, {
          list: {
            loader: props => {
              const params = props?.params || {};
              setDebug(prev =>
                Object.assign({}, prev, {
                  params,
                  requestedAt: new Date().toLocaleTimeString(),
                  requestSeq: (prev.requestSeq || 0) + 1
                })
              );
              return loadFilteredTaskList(props).then(result => {
                setDebug(prev =>
                  Object.assign({}, prev, {
                    result: {
                      totalCount: result.totalCount,
                      ids: (result.pageData || []).map(item => item.id)
                    }
                  })
                );
                return result;
              });
            }
          }
        })
      })
    });
  }, []);

  return (
    <PureGlobal preset={preset}>
      <Layout navigation={{ isFixed: false }}>
        <Flex vertical gap={16}>
          <Alert
            type="info"
            showIcon
            message="任务筛选验收（isNext + mapFilterValue）"
            description={
              <Flex vertical gap={8}>
                <Paragraph style={{ marginBottom: 0 }}>
                  下方表格切换筛选项后，列表条数与「最近一次请求」中的 <Text code>params.filter</Text> 应同步变化。
                  「我的任务」默认筛 pending，pending 手动任务会显示完成；点击后会强制刷新列表（mock 数据不会改状态），请看成功提示和请求次数。
                </Paragraph>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {acceptanceCases.map(item => (
                    <li key={item.label}>
                      <Text strong>{item.label}</Text> → {item.expect}
                    </li>
                  ))}
                </ul>
              </Flex>
            }
          />

          <Card size="small" title="最近一次请求（验收用）">
            <Flex vertical gap={12}>
              <Text type="secondary">
                请求时间：{debug.requestedAt || '-'}　次数：{debug.requestSeq || 0}
              </Text>
              <div>
                <Text strong>params.filter</Text>
                <pre style={{ margin: '8px 0 0', padding: 12, background: '#f5f5f5', borderRadius: 6, fontSize: 12 }}>
                  {JSON.stringify(debug.params?.filter || {}, null, 2)}
                </pre>
              </div>
              <div>
                <Text strong>返回结果</Text>
                <pre style={{ margin: '8px 0 0', padding: 12, background: '#f5f5f5', borderRadius: 6, fontSize: 12 }}>
                  {JSON.stringify(debug.result || {}, null, 2)}
                </pre>
              </div>
            </Flex>
          </Card>

          <Segmented
            value={view}
            onChange={setView}
            options={[
              { label: '全部任务', value: 'all' },
              { label: '我的任务（固定 manual）', value: 'my' }
            ]}
          />

          {view === 'all' ? (
            <AllTask
              baseUrl="/Task"
              pageProps={{
                title: '全部任务 · 筛选验收',
                menu: null,
                menuOpen: false,
                menuFixed: false
              }}
            />
          ) : (
            <MyTask
              baseUrl="/Task"
              getManualTaskAction={() => CompleteTaskAction}
              pageProps={{
                title: '我的任务 · 筛选验收',
                menu: null,
                menuOpen: false,
                menuFixed: false
              }}
            />
          )}
        </Flex>
      </Layout>
    </PureGlobal>
  );
});

render(<FilterNextExample />);

```

- 全部任务
- 展示全部任务列表，包含手动执行和自动执行的任务，支持批量重试失败的任务
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { AllTask } = _Task;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { BrowserRouter, Routes, Route } = reactRouterDom;

const AllTaskExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;

  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <AllTask
          baseUrl="/Task"
          pageProps={{
            menu: null,
            menuOpen: false,
            menuFixed: false
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<AllTaskExample />);

```

- 任务操作按钮
- Actions 组件根据任务状态自动显示相应的操作按钮，如取消、重试、查看错误详情、查看结果等
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Space, Button } = antd;

const ActionsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const { useState } = React;
  const [refreshKey, setRefreshKey] = useState(0);

  // 获取不同状态的任务数据
  const pendingTask = taskList.data.pageData.find(task => task.status === 'pending');
  const runningTask = taskList.data.pageData.find(task => task.status === 'running');
  const failedTask = taskList.data.pageData.find(task => task.status === 'failed');
  const successTask = taskList.data.pageData.find(task => task.status === 'success');
  const canceledTask = taskList.data.pageData.find(task => task.status === 'canceled');

  const handleSuccess = () => {
    console.log('操作成功');
    setRefreshKey(prev => prev + 1);
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>等待执行的手动任务（显示完成和取消按钮）：</div>
          <Actions
            data={pendingTask}
            type="primary"
            onSuccess={handleSuccess}
            getManualTaskAction={data => {
              return props => (
                <Button
                  {...props}
                  onClick={() => {
                    console.log('完成任务:', data);
                    props.onSuccess?.();
                  }}>
                  完成
                </Button>
              );
            }}
          />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>执行中的任务（显示取消按钮）：</div>
          <Actions data={runningTask} type="default" onSuccess={handleSuccess} />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>失败的任务（显示重试和错误详情按钮）：</div>
          <Actions data={failedTask} type="link" onSuccess={handleSuccess} />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>成功的任务（显示查看结果按钮）：</div>
          <Actions data={successTask} type="link" onSuccess={handleSuccess} />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 'bold' }}>已取消的任务（显示重试按钮）：</div>
          <Actions data={canceledTask} type="default" onSuccess={handleSuccess} />
        </div>
      </Space>
    </PureGlobal>
  );
});

render(<ActionsExample />);

```

- 取消任务
- 展示取消任务功能，支持取消等待执行和执行中的任务
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Space, Card } = antd;

const CancelTaskExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const { useState } = React;

  // 获取可以取消的任务
  const pendingTask = taskList.data.pageData.find(task => task.status === 'pending');
  const runningTask = taskList.data.pageData.find(task => task.status === 'running');

  const handleSuccess = () => {
    console.log('任务已取消');
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Card title="等待执行的任务" size="small">
          <div style={{ marginBottom: 8 }}>
            任务名称：{pendingTask.input.name}
          </div>
          <div style={{ marginBottom: 8 }}>
            任务状态：{pendingTask.status}
          </div>
          <Actions data={pendingTask} type="primary" onSuccess={handleSuccess} />
        </Card>

        <Card title="执行中的任务" size="small">
          <div style={{ marginBottom: 8 }}>
            任务名称：{runningTask.input.name}
          </div>
          <div style={{ marginBottom: 8 }}>
            任务状态：{runningTask.status}
          </div>
          <Actions data={runningTask} type="primary" onSuccess={handleSuccess} />
        </Card>
      </Space>
    </PureGlobal>
  );
});

render(<CancelTaskExample />);

```

- 重试任务
- 展示重试任务功能，支持重试失败和已取消的任务
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Space, Card } = antd;

const RetryTaskExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  // 获取可以重试的任务
  const failedTask = taskList.data.pageData.find(task => task.status === 'failed');
  const canceledTask = taskList.data.pageData.find(task => task.status === 'canceled');

  const handleSuccess = () => {
    console.log('任务已重新提交执行');
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Card title="失败的任务" size="small">
          <div style={{ marginBottom: 8 }}>
            任务名称：{failedTask.input.name}
          </div>
          <div style={{ marginBottom: 8 }}>
            任务状态：{failedTask.status}
          </div>
          <div style={{ marginBottom: 8, color: '#ff4d4f' }}>
            错误信息：{failedTask.error.message}
          </div>
          <Actions data={failedTask} type="primary" onSuccess={handleSuccess} />
        </Card>

        <Card title="已取消的任务" size="small">
          <div style={{ marginBottom: 8 }}>
            任务名称：{canceledTask.input.name}
          </div>
          <div style={{ marginBottom: 8 }}>
            任务状态：{canceledTask.status}
          </div>
          <Actions data={canceledTask} type="primary" onSuccess={handleSuccess} />
        </Card>
      </Space>
    </PureGlobal>
  );
});

render(<RetryTaskExample />);

```

- 错误详情
- 展示失败任务的错误详情，包括输入参数和错误信息
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card } = antd;

const ErrorDetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  // 获取失败的任务
  const failedTask = taskList.data.pageData.find(task => task.status === 'failed');

  return (
    <PureGlobal preset={mockPreset}>
      <Card title="失败任务详情" size="small">
        <div style={{ marginBottom: 8 }}>
          <strong>任务ID：</strong>{failedTask.id}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务名称：</strong>{failedTask.input.name}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务类型：</strong>{failedTask.type}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务状态：</strong>
          <span style={{ color: '#ff4d4f' }}>{failedTask.status}</span>
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>错误代码：</strong>{failedTask.error.code}
        </div>
        <div style={{ marginBottom: 16 }}>
          <strong>错误信息：</strong>{failedTask.error.message}
        </div>
        <Actions data={failedTask} type="primary" />
      </Card>
    </PureGlobal>
  );
});

render(<ErrorDetailExample />);

```

- 结果详情
- 展示成功任务的结果详情，包括输入参数和输出结果
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { Actions } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card } = antd;

const ResultDetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  // 获取成功的任务
  const successTask = taskList.data.pageData.find(task => task.status === 'success');

  return (
    <PureGlobal preset={mockPreset}>
      <Card title="成功任务详情" size="small">
        <div style={{ marginBottom: 8 }}>
          <strong>任务ID：</strong>{successTask.id}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务名称：</strong>{successTask.input.name}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务类型：</strong>{successTask.type}
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>任务状态：</strong>
          <span style={{ color: '#52c41a' }}>{successTask.status}</span>
        </div>
        <div style={{ marginBottom: 8 }}>
          <strong>创建时间：</strong>{successTask.createdAt}
        </div>
        <div style={{ marginBottom: 16 }}>
          <strong>完成时间：</strong>{successTask.completedAt}
        </div>
        <Actions data={successTask} type="primary" />
      </Card>
    </PureGlobal>
  );
});

render(<ResultDetailExample />);

```

- 表格列配置
- 使用 getColumns 函数获取任务列表的表格列配置，支持自定义国际化
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { getColumns } = _Task;
const { default: mockPreset, taskList } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const GetColumnsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout@TablePage', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, TablePage, Layout] = remoteModules;

  // 模拟国际化函数
  const formatMessage = ({ id }) => {
    const messages = {
      ID: 'ID',
      Type: '类型',
      Status: '状态',
      TargetName: '目标名称',
      ExecutionMode: '执行方式',
      CreatedAt: '创建时间',
      CompletedAt: '完成时间',
      UpdatedAt: '更新时间',
      ManualExecution: '手动执行',
      AutomaticExecution: '自动执行'
    };
    return messages[id] || id;
  };

  const columns = getColumns({ formatMessage });

  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <TablePage
          loader={() => {
            return new Promise(resolve => {
              setTimeout(() => {
                resolve(taskList.data);
              }, 500);
            });
          }}
          columns={columns}
          pagination={{ paramsType: 'params' }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<GetColumnsExample />);

```

- 枚举值
- 展示 Task 组件提供的枚举值，包括任务状态枚举
- _Task(@components/Task),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { enums } = _Task;
const { Space, Tag } = antd;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const EnumsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Enum']
})(({ remoteModules }) => {
  const [PureGlobal, Enum] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <h4>任务状态枚举（taskStatus）</h4>
          <Space wrap>
            <Enum moduleName="taskStatus">
              {taskStatusList => {
                return taskStatusList.map(status => (
                  <Tag
                    key={status.value}
                    color={
                      status.type === 'success'
                        ? 'green'
                        : status.type === 'danger'
                          ? 'red'
                          : status.type === 'progress'
                            ? 'blue'
                            : status.type === 'info'
                              ? 'default'
                              : 'default'
                    }>
                    {status.value}: {status.description}
                  </Tag>
                ));
              }}
            </Enum>
          </Space>
        </div>
      </Space>
    </PureGlobal>
  );
});

render(<EnumsExample />);

```

### API

#### Task 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数，接收任务数据返回按钮组件|(data) => ReactNode|-|

#### MyTask 子组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数|(data) => ReactNode|-|

URL 带 `?id=<任务ID>` 进入时，首屏只按该任务 ID 筛选（不再默认「待执行」），参数读取后从 URL 移除。

#### AllTask 子组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|getManualTaskAction|手动任务的自定义操作按钮渲染函数|(data) => ReactNode|-|

#### ScheduleTask 子组件

展示 `@kne/fastify-task` 当前生效的周期计划（`apis.task.schedules`，即 `GET {prefix}/task/schedules`），每个目标（如项目）一行。菜单顺序：数据面板 → 全部任务 → 我的任务 → 周期任务，路由为 `{baseUrl}/task/schedule`。

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|baseUrl|基础路由路径，用于菜单导航|string|-|
|pageProps|透传给 TablePage 的 page 配置|object|-|

|列|字段|说明|
|  ---  | ---  | --- |
|执行计划|schedule|标题，如「每3小时执行」「每2天 09:00执行」，cron 显示「按计划执行（表达式）」|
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

#### Actions 组件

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

#### CancelTask 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象|object|-|
|onSuccess|取消成功后的回调函数|() => void|-|

#### RetryTask 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|单个任务数据对象（单个重试时使用）|object|-|
|taskIds|任务ID数组（批量重试时使用）|number[]|-|
|onSuccess|重试成功后的回调函数|() => void|-|

#### ErrorDetail 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象，使用其中的 id|object|-|

点击时按 id 请求 `apis.task.detail`（`GET {prefix}/task/detail?id=`，需 `@kne/fastify-task` ≥ 3.1.0），弹窗展示输入参数和 `error`。列表接口不返回 `error`，不读取列表行里的数据。

#### ResultDetail 组件

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|data|任务数据对象，使用其中的 id|object|-|

点击时按 id 请求 `apis.task.detail`，弹窗展示输入参数和 `output`。列表接口不返回 `output`。

#### getColumns 函数

|参数名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|formatMessage|国际化格式化函数|(descriptor) => string|-|

返回值：TablePage 的 columns 配置数组

表格不单独展示执行周期列。卡片视图在状态旁显示周期标签：读取任务 `options.schedule`（`@kne/fastify-task` 声明式周期任务：任务声明配置 `schedule` + `query`，每个节拍为 `query` 返回的条目创建一条任务，并把周期规则写入 `options.schedule`），显示「每3小时 / 每天 / 每季度 / 按计划执行」等标签，hover 展示执行规则（按天及以上带发送时间）、时区、本轮节拍、下次执行、结束时间（未设置显示「无结束时间」）。非周期任务不显示标签。

|options 字段|说明|
|  ---  | ---  |
|schedule.every + schedule.unit|间隔模式，unit 为 minute / hour / day / week / month / quarter / year|
|schedule.cron|cron 模式，标签显示「按计划执行」，hover 显示表达式|
|schedule.sendAt|可选，按天及以上周期的发送时间，如 `09:00`|
|schedule.timezone|可选，时区|
|schedule.nextRunAt|可选，下次执行时间|
|schedule.endAt|可选，结束时间|
|scheduledAt|本条任务对应的节拍时间|

#### enums 枚举

##### taskStatus

任务状态枚举，包含以下值：
- pending: 待执行
- running: 执行中
- waiting: 等待操作
- success: 成功
- failed: 失败
- canceled: 取消

---

#### 任务统计 HTTP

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

#### 任务实时统计 SSE

**路径**：`GET /api/v1/task/statistics/sse`（与 `apis.task.statistics.sse` 对应）

**客户端**：使用 `EventSource` 拉流；前端会在 URL 上追加 query（见 `useRealtimeStatisticsSSE`）：

| 参数 | 说明 |
| --- | --- |
| `interval` | 推送间隔（秒），如 `5` |
| `token` | 鉴权，如 `X-User-Token` |
| `timezone` | IANA 时区，与「今日」、当日完成数划界一致 |

**每条事件的 `data`**

为 JSON 字符串，解析后为对象（或 `{ "data": { ... } }`，前端会解包）。对象内为**增量或全量**字段均可；前端对 SSE 负载做浅合并。

##### 看板「手动执行任务」指标（须与实现对齐）

前端见 `Dashboard/RealtimeSection.js`：「等待操作」用 `pickNonNegativeInt` 读取 `waiting` 相关字段；「当日完成」**仅**读取 **`completedToday.manual`**。未下发时显示 `0`。

| 指标 | 含义 | 字段 |
| --- | --- | --- |
| 手动 · 当前为 **waiting**（等待操作）的任务数 | 快照：当前处于 `waiting` 状态且 `runnerType === manual` 的任务数量 | **`waitingByRunnerType.manual`**，或 **`runnerTypeStats.manual.waiting`** |
| 系统 · 同上 | `runnerType === system` | **`waitingByRunnerType.system`**，或 **`runnerTypeStats.system.waiting`** |
| 手动 · **当日完成**任务数 | 完成时间落在「当日」（由后端按 `timezone` 划界）的手动任务数 | **`completedToday.manual`**（顶层字段，与 `waitingByRunnerType` 并列） |
| 系统 · 当日完成 | 同上 | **`completedToday.system`** |

（不再使用 `todayCompletedByRunnerType`、`runnerTypeStats.*.completedToday`、`todayCompleted`、`executedToday` 等别名。）

##### 其它常用 SSE 字段（节选）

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

# Tenant

### 概述

租户管理系统组件，提供公司信息管理、组织架构管理、用户管理、角色权限管理等完整的租户管理功能。子组件 `TenantUserSelect` 支持按组织树筛选并选择租户成员；默认双栏面板，另提供 `TenantUserSelect.Input`（SelectInput 下拉/弹窗）及对应 `.Field` 纯控件。


### 示例(全屏)

#### 示例代码

- 公司信息
- CompanyInfo 组件用于展示和编辑公司基本信息，包括公司简介、发展历程、团队介绍等
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { CompanyInfo } = _Tenant;
const { default: mockPreset, tenantData } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const CompanyInfoExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <CompanyInfo
          data={tenantData.company}
          hasEdit={true}
          apis={{
            save: { loader: () => ({ code: 0 }) }
          }}
          onSubmit={(data) => {
            console.log('保存公司信息:', data);
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<CompanyInfoExample />);

```

- 消息设置
- MailSetting 组件用于配置租户 SMTP 与自定义邮件模版；租户端传 apis.tenant.mailSetting，管理端传 apis.tenantAdmin.mailSetting 并带 tenantId
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { MailSetting } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const MailSettingExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <MailSetting apis={mockPreset.apis.tenant.mailSetting} />
      </Layout>
    </PureGlobal>
  );
});

render(<MailSettingExample />);

```

- MFA 设置
- MfaSetting 用于配置租户统一登录的 MFA：是否开启、允许的方式（短信、邮箱、验证器、本机验证，默认短信）和验证有效期（同一登录会话内的免验证时长，0 为每次都验证）；租户端传 apis.tenant.mfaSetting，管理端传 apis.tenantAdmin.mfaSetting 并带 tenantId
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { MfaSetting } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const MfaSettingExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <MfaSetting apis={mockPreset.apis.tenant.mfaSetting} />
      </Layout>
    </PureGlobal>
  );
});

render(<MfaSettingExample />);

```

- 组织架构
- OrgInfo 组件用于管理组织架构；示例与 TenantAdmin 详情内「组织架构」Tab 一致（Fetch + tenantAdmin orgList 与完整 apis）
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch)

```jsx
const { OrgInfo } = _Tenant;
const { default: mockPreset, tenantAdminData } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const Fetch = reactFetch.default;

const tenant = tenantAdminData.tenantDetail;
const tenantId = tenant.id;
const envArgs = [...(tenant.tenantSetting?.args || []), { key: 'TARGET_LINKED_DEMO', name: '示例企业账号' }];

const orgApis = {
  create: Object.assign({}, mockPreset.apis.tenantAdmin.orgCreate, {
    data: { tenantId }
  }),
  save: Object.assign({}, mockPreset.apis.tenantAdmin.orgSave, {
    data: { tenantId }
  }),
  remove: Object.assign({}, mockPreset.apis.tenantAdmin.orgRemove, {
    data: { tenantId }
  }),
  userList: Object.assign({}, mockPreset.apis.tenantAdmin.userList, {
    params: { tenantId }
  }),
  orgList: Object.assign({}, mockPreset.apis.tenantAdmin.orgList, {
    params: { tenantId }
  }),
  import: mockPreset.apis.tenantAdmin.orgBatchImport,
  orgLinkConfig: Object.assign({}, mockPreset.apis.tenantAdmin.orgLinkConfig, {
    params: { tenantId }
  }),
  orgLinkSave: Object.assign({}, mockPreset.apis.tenantAdmin.orgLinkSave, {
    data: { tenantId }
  }),
  orgLinkSync: Object.assign({}, mockPreset.apis.tenantAdmin.orgLinkSync, {
    data: { tenantId }
  }),
  orgLinkCancel: Object.assign({}, mockPreset.apis.tenantAdmin.orgLinkCancel, {
    data: { tenantId }
  }),
  thirdLoginConfig: Object.assign({}, mockPreset.apis.tenantAdmin.thirdLoginConfig, {
    params: { tenantId }
  }),
  thirdLoginConfigSave: Object.assign({}, mockPreset.apis.tenantAdmin.thirdLoginConfigSave, {
    data: { tenantId }
  }),
  thirdLoginConfigCancel: Object.assign({}, mockPreset.apis.tenantAdmin.thirdLoginConfigCancel, {
    data: { tenantId }
  })
};

const OrgInfoExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Fetch
          {...Object.assign({}, mockPreset.apis.tenantAdmin.orgLinkConfig, {
            params: { tenantId }
          })}
          render={({ data: linkConfigData, reload: reloadLinkConfig }) => {
            const linkedSource = linkConfigData?.enabled ? linkConfigData.source : null;
            const syncSupported = linkConfigData?.syncSupported;
            return (
              <Fetch
                {...Object.assign({}, mockPreset.apis.tenantAdmin.orgList, {
                  params: { tenantId }
                })}
                render={({ data, reload }) => (
                  <OrgInfo
                    data={data}
                    tenantId={tenantId}
                    companyName={tenant?.tenantCompany?.name}
                    onSuccess={reload}
                    linkedSource={linkedSource}
                    linkSettingProps={
                      syncSupported
                        ? {
                            tenantId,
                            envArgs,
                            onLinkChange: reloadLinkConfig
                          }
                        : null
                    }
                    thirdLoginSettingProps={{ envArgs }}
                    apis={orgApis}
                  />
                )}
              />
            );
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<OrgInfoExample />);

```

- 用户列表
- UserList 组件用于管理租户用户，支持搜索、添加、编辑、删除用户
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { UserList } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const UserListExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <UserList
          apis={{
            list: mockPreset.apis.tenant.getUserList,
            create: mockPreset.apis.tenant.createUser,
            save: mockPreset.apis.tenant.saveUser,
            remove: mockPreset.apis.tenant.removeUser
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<UserListExample />);

```

- 角色管理
- Role 组件用于管理角色，支持添加、编辑、删除角色，并可为角色分配权限
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { Role } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const RoleExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Role
          apis={{
            list: mockPreset.apis.tenant.getRoleList,
            create: mockPreset.apis.tenant.createRole,
            save: mockPreset.apis.tenant.saveRole,
            remove: mockPreset.apis.tenant.removeRole,
            permissionSave: mockPreset.apis.tenant.savePermission,
            permissionList: mockPreset.apis.tenant.getPermissionList
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<RoleExample />);

```

- 权限管理
- Permission 组件用于管理权限，包含租户权限、角色管理和共享群组三个子模块
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { Permission } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const PermissionExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Permission
          apis={{
            permission: {
              list: mockPreset.apis.tenant.getPermissionList,
              save: mockPreset.apis.tenant.savePermission
            },
            role: {
              list: mockPreset.apis.tenant.getRoleList,
              create: mockPreset.apis.tenant.createRole,
              save: mockPreset.apis.tenant.saveRole,
              remove: mockPreset.apis.tenant.removeRole,
              permissionSave: mockPreset.apis.tenant.savePermission,
              permissionList: mockPreset.apis.tenant.getPermissionList
            },
            userList: mockPreset.apis.tenant.userList,
            sharedGroup: mockPreset.apis.tenant.sharedGroup
          }}
        />
      </Layout>
    </PureGlobal>
  );
});

render(<PermissionExample />);

```

- 租户登录
- LoginTenant 组件用于租户选择登录，展示用户可访问的租户列表
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { LoginTenant } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const LoginTenantExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <LoginTenant tenantPath="/tenant" systemName="Leapin" />
    </PureGlobal>
  );
});

render(<LoginTenantExample />);

```

- 单点登录（SSO）
- ThirdLogin 组件用于单点登录（SSO）页，路由 path 为 third-login；根据 platform（wecom / dingtalk）展示对应平台 logo 与标题
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd)

```jsx
const { ThirdLogin } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;
const { Flex, Typography } = antd;

const baseUrl = '/third-login';

const DocPanel = () => (
  <Flex
    vertical
    gap={12}
    style={{
      padding: '14px 16px',
      borderRadius: 12,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(248,250,252,0.96) 100%)',
      border: '1px solid rgba(15, 23, 42, 0.08)',
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
    }}
  >
    <Typography.Text strong style={{ fontSize: 13, color: 'rgba(15,23,42,0.88)' }}>
      对接说明（入口页 ThirdLogin）
    </Typography.Text>
    <Flex vertical gap={4}>
      <Typography.Text strong style={{ fontSize: 12 }}>
        对接要求
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
        · 通用：URL 必传 platform（wecom / dingtalk）、tenantId；可选 redirect（登录成功后业务回跳地址）。租户需已在后台完成对应平台的组织关联/应用配置。
        <br />
        · 企业微信：配置企微自建应用（AgentId 等），授权回调域名需指向本系统的 third-login-result 页。
        <br />
        · 钉钉：配置钉钉企业内部应用，需准备 corpId、clientId（AppKey）；登录结果页须在钉钉客户端内打开（依赖 JSAPI）。
      </Typography.Text>
    </Flex>
    <Flex vertical gap={4}>
      <Typography.Text strong style={{ fontSize: 12 }}>
        对接流程
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
        1. 业务方打开 /third-login?platform=wecom|dingtalk&tenantId=xxx&redirect=编码后的业务地址
        <br />
        2. 组件调用 thirdLogin 接口，获取平台 OAuth 授权链接 redirectUrl 并跳转
        <br />
        3. 用户在企微/钉钉完成授权后，平台回跳至 /third-login-result
        <br />
        4. 结果页换取登录凭证后写入 token，再跳转 redirect 业务页
      </Typography.Text>
    </Flex>
  </Flex>
);

const ThirdLoginExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={20} style={{ minHeight: '100%' }}>
        <DocPanel />
        <Routes>
          <Route path={baseUrl} element={<ThirdLogin />} />
          <Route path="*" element={<Navigate to={&#96;${baseUrl}?platform=wecom&tenantId=1&#96;} replace />} />
        </Routes>
      </Flex>
    </PureGlobal>
  );
});

render(<ThirdLoginExample />);

```

- 单点登录（SSO）结果
- ThirdLoginResult 组件用于单点登录（SSO）结果页，路由 path 为 third-login-result；企业微信需 platform/tenantId/code，钉钉另需 corpId/clientId
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom),antd(antd),icons(@ant-design/icons)

```jsx
const { ThirdLoginResult } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate, useNavigate, useSearchParams } = reactRouterDom;
const { Flex, Segmented, Typography } = antd;
const { WechatWorkOutlined, DingdingOutlined } = icons;

const baseUrl = '/third-login-result';
const redirect = encodeURIComponent('https://example.com/home');
const configProps = {
  corpId: 'ding-corp-id',
  clientId: 'ding-client-id'
};

const PLATFORM_URLS = {
  wecom: &#96;${baseUrl}?platform=wecom&code=mock-wecom-auth-code&message=success&redirect=${redirect}&tenantId=1&#96;,
  dingtalk: &#96;${baseUrl}?platform=dingtalk&code=200&message=success&redirect=${redirect}&corpId=${configProps.corpId}&clientId=${configProps.clientId}&tenantId=1&#96;
};

const PLATFORM_OPTIONS = [
  {
    value: 'wecom',
    label: (
      <Flex align="center" gap={6}>
        <WechatWorkOutlined />
        企业微信
      </Flex>
    )
  },
  {
    value: 'dingtalk',
    label: (
      <Flex align="center" gap={6}>
        <DingdingOutlined />
        钉钉
      </Flex>
    )
  }
];

const DocPanel = () => (
  <Flex
    vertical
    gap={12}
    style={{
      padding: '14px 16px',
      borderRadius: 12,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(248,250,252,0.96) 100%)',
      border: '1px solid rgba(15, 23, 42, 0.08)',
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
    }}
  >
    <Typography.Text strong style={{ fontSize: 13, color: 'rgba(15,23,42,0.88)' }}>
      对接说明（结果页 ThirdLoginResult）
    </Typography.Text>
    <Flex vertical gap={4}>
      <Typography.Text strong style={{ fontSize: 12 }}>
        企业微信
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
        对接要求：回跳 URL 必传 platform=wecom、tenantId、code（OAuth 授权码）；可选 redirect、message（中间页状态文案，不参与业务接口）。
        <br />
        对接流程：企微 OAuth 回跳 → URL 上的 code 即为 auth code → 调用 thirdLoginResult → 成功后写入 X-Third-Login-Token → 若有 redirect 则跳转业务页。
      </Typography.Text>
    </Flex>
    <Flex vertical gap={4}>
      <Typography.Text strong style={{ fontSize: 12 }}>
        钉钉
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: 1.7 }}>
        对接要求：回跳 URL 必传 platform=dingtalk、tenantId、corpId、clientId；可选 redirect、message。注意 URL 上的 code 为状态码（如
        200），不是授权码；页面必须在钉钉客户端内打开。
        <br />
        对接流程：钉钉回跳结果页 → 用 corpId/clientId 调用 dingtalk-jsapi requestAuthCode 获取真实 auth code → 调用 thirdLoginResult →
        写入 token → 若有 redirect 则跳转业务页。
      </Typography.Text>
    </Flex>
  </Flex>
);

const PlatformSwitcher = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const platform = searchParams.get('platform') === 'dingtalk' ? 'dingtalk' : 'wecom';

  return (
    <Flex
      align="center"
      justify="space-between"
      wrap="wrap"
      gap={12}
      style={{
        padding: '12px 16px',
        borderRadius: 12,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(248,250,252,0.96) 100%)',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
      }}
    >
      <Flex vertical gap={2} style={{ minWidth: 180 }}>
        <Typography.Text strong style={{ fontSize: 13, color: 'rgba(15,23,42,0.88)' }}>
          登录结果预览
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: 1.5 }}>
          切换平台以验证回跳参数与授权流程
        </Typography.Text>
      </Flex>
      <Segmented
        size="middle"
        value={platform}
        options={PLATFORM_OPTIONS}
        onChange={value => navigate(PLATFORM_URLS[value])}
      />
    </Flex>
  );
};

const ThirdLoginResultExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={20} style={{ minHeight: '100%' }}>
        <DocPanel />
        <PlatformSwitcher />
        <Routes>
          <Route path={baseUrl} element={<ThirdLoginResult />} />
          <Route path="*" element={<Navigate to={PLATFORM_URLS.wecom} replace />} />
        </Routes>
      </Flex>
    </PureGlobal>
  );
});

render(<ThirdLoginResultExample />);

```

- 加入邀请
- JoinInvitation 组件用于处理租户邀请加入流程，展示公司信息确认和员工信息确认步骤；默认带登录页外壳（TenantPageShell）
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { JoinInvitation } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Divider } = antd;

const JoinInvitationExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Divider titlePlacement="start">成功示例（有效token）</Divider>
      <JoinInvitation baseUrl="" token="valid" systemName="星澜科技" />
      <Divider titlePlacement="start">失败示例（无效token）</Divider>
      <JoinInvitation baseUrl="" token="invalid" systemName="星澜科技" />
    </PureGlobal>
  );
});

render(<JoinInvitationExample />);

```

- 加入邀请（SystemLayout）(全屏)
- 宿主使用 @kne/system-layout 时：JoinInvitation 传 embedded，去掉登录双栏外壳；SystemLayout + Page 承载页面，步骤按钮走 Page.Footer；加入成功进入租户前会 switchDefaultTenant（必要时 oidc.switchTenant）
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),_systemLayout(@kne/system-layout),(@kne/system-layout/dist/index.css)

```jsx
const { JoinInvitation } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { default: SystemLayout, Page } = _systemLayout;

const BACKGROUND = 'linear-gradient(180deg, #E8DCDF, #E1D1E3, #DED7EF, #D5E0F1)';

/**
 * 宿主已用 @kne/system-layout 时：JoinInvitation 传 embedded，去掉登录双栏外壳，
 * 由 SystemLayout + Page 承载；步骤操作放在 Page.Footer。
 */
const JoinInvitationSystemLayoutExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SystemLayout
        background={BACKGROUND}
        userInfo={{ name: '林晓', email: 'lin@example.com' }}
        menu={{
          base: '',
          items: [{ group: 'account', groupLabel: '账号', label: '退出登录', path: '#' }]
        }}>
        <JoinInvitation embedded baseUrl="" tenantPath="/tenant" token="valid">
          {({ children }) => (
            <Page title="加入租户" toolbar={false}>
              {children}
            </Page>
          )}
        </JoinInvitation>
      </SystemLayout>
    </PureGlobal>
  );
});

render(<JoinInvitationSystemLayoutExample />);

```

- 切换租户(全屏)
- 与 talent 一致：SystemLayout 账号菜单提供「切换租户」，页面主体是可进入的租户列表（LoginTenant）。业务侧用 getSwitchTenantMenuItem 放进已有菜单，用 SwitchTenant 承载列表页。
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),(@kne/system-layout/dist/index.css)

```jsx
const { SwitchTenant } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const SwitchTenantExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SwitchTenant
        tenantPath="/tenant"
        userInfo={{ name: '张伟', email: 'zhangwei@tech.example.com' }}
        onSwitch={() => {}}
      />
    </PureGlobal>
  );
});

render(<SwitchTenantExample />);

```

- 按组织选择成员
- TenantUserSelect 先选组织再选租户成员，适用于指定项目负责人等场景
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const TenantUserSelectBaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton } = FormInfo;
  const { Input } = FormInfo.fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={data => {
          console.log('提交数据:', data);
        }}>
        <FormInfo
          title="按组织选择负责人"
          column={1}
          list={[
            <Input name="projectName" label="项目名称" rule="REQ" placeholder="例如：Q2 产品迭代" />,
            <TenantUserSelect
              name="owner"
              label="项目负责人"
              rule="REQ"
              placeholder="请选择负责人"
              companyName="科技创新有限公司"
            />
          ]}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<TenantUserSelectBaseExample />);

```

- 按组织多选成员
- TenantUserSelect 多选模式，用于选择多个协作成员
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const TenantUserSelectMultipleExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { Input } = FormInfo.fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={data => {
          console.log('协作成员:', data);
        }}>
        <FormInfo
          title="跨部门协作"
          column={1}
          list={[
            <Input name="taskName" label="任务名称" rule="REQ" placeholder="例如：官网改版评审" />,
            <TenantUserSelect
              name="collaborators"
              label="协作成员"
              rule="REQ"
              single={false}
              companyName="科技创新有限公司"
            />
          ]}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<TenantUserSelectMultipleExample />);

```

- 按组织选择成员（初始值）
- 编辑场景为 TenantUserSelect 设置默认成员，单选值为 { id, name }
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const TenantUserSelectInitialExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          approver: { id: 'user-2', name: '李娜' }
        }}
        onSubmit={data => {
          console.log('审批人:', data);
        }}>
        <FormInfo
          column={1}
          list={[
            <TenantUserSelect
              name="approver"
              label="审批人"
              rule="REQ"
              companyName="科技创新有限公司"
            />
          ]}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<TenantUserSelectInitialExample />);

```

- 按组织选择成员（多选初始值）
- 编辑场景多选回填，值为 [{ id, name }, ...]，支持跨部门已选成员
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const TenantUserSelectInitialMultipleExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { Input } = FormInfo.fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          taskName: '官网改版评审',
          collaborators: [
            { id: 'user-2', name: '李娜' },
            { id: 'user-3', name: '王强' },
            { id: 'user-4', name: '刘芳' }
          ]
        }}
        onSubmit={data => {
          console.log('协作成员:', data);
        }}>
        <FormInfo
          title="跨部门协作"
          column={1}
          list={[
            <Input name="taskName" label="任务名称" rule="REQ" placeholder="例如：官网改版评审" />,
            <TenantUserSelect
              name="collaborators"
              label="协作成员"
              rule="REQ"
              single={false}
              companyName="科技创新有限公司"
            />
          ]}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<TenantUserSelectInitialMultipleExample />);

```

- 按组织选择成员（状态筛选）
- 通过 userStatus 仅加载在职成员
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch),antd(antd)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Typography } = antd;

const TenantUserSelectStatusExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { Text } = Typography;

  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Text type="secondary">仅展示状态为「开启」的成员（userStatus=&quot;open&quot;，亦兼容 active）</Text>
        <Form
          onSubmit={data => {
            console.log('交接人:', data);
          }}>
          <FormInfo
            column={1}
            list={[
              <TenantUserSelect
                name="handoverUser"
                label="工作交接人"
                rule="REQ"
                userStatus="open"
                companyName="科技创新有限公司"
              />
            ]}
          />
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <SubmitButton type="primary">确认</SubmitButton>
          </div>
        </Form>
      </Flex>
    </PureGlobal>
  );
});

render(<TenantUserSelectStatusExample />);

```

- 按组织选择成员（大量数据）
- 模拟 10 个事业部、80 个团队共 90 个组织节点，每个组织 256 名成员，右侧列表每页 20 条并支持滚动加载
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactFetch(@kne/react-fetch),antd(antd)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Typography } = antd;

const TOTAL_USERS = 256;
const PAGE_SIZE = 20;
const LOAD_DELAY_MS = 400;
const ORG_ROOT_COUNT = 10;
const TEAMS_PER_ORG = 8;

const POSITIONS = ['前端工程师', '后端工程师', 'UI 设计师', '产品经理', '测试工程师', '运维工程师'];

const buildLargeOrgList = () => {
  const list = [];
  for (let i = 1; i <= ORG_ROOT_COUNT; i++) {
    const rootId = &#96;large-dept-${i}&#96;;
    list.push({
      id: rootId,
      name: &#96;事业部 ${String(i).padStart(2, '0')}&#96;,
      parentId: null
    });
    for (let j = 1; j <= TEAMS_PER_ORG; j++) {
      list.push({
        id: &#96;${rootId}-team-${j}&#96;,
        name: &#96;团队 ${i}-${String(j).padStart(2, '0')}&#96;,
        parentId: rootId
      });
    }
  }
  return list;
};

const largeOrgList = buildLargeOrgList();
const orgNameMap = largeOrgList.reduce((map, item) => {
  map[item.id] = item.name;
  return map;
}, {});

const largeOrgListApi = {
  loader: () =>
    new Promise(resolve => {
      setTimeout(() => {
        resolve({
          pageData: largeOrgList,
          totalCount: largeOrgList.length
        });
      }, 200);
    })
};

const largeUserListApi = {
  loader: ({ params } = {}) => {
    const perPage = Number(params?.perPage) || PAGE_SIZE;
    const currentPage = Number(params?.currentPage) || 1;
    const tenantOrgId = params?.filter?.tenantOrgId;

    return new Promise(resolve => {
      setTimeout(() => {
        if (!tenantOrgId) {
          resolve({ pageData: [], totalCount: 0 });
          return;
        }

        const orgName = orgNameMap[tenantOrgId] || '当前组织';
        const start = (currentPage - 1) * perPage;
        const pageData = Array.from({ length: Math.min(perPage, Math.max(TOTAL_USERS - start, 0)) }, (_, index) => {
          const order = start + index + 1;
          return {
            id: &#96;large-user-${tenantOrgId}-${order}&#96;,
            name: &#96;成员 ${String(order).padStart(3, '0')}&#96;,
            email: &#96;member${order}@tech-innovation.com&#96;,
            phone: &#96;138${String(10000000 + order).slice(-8)}&#96;,
            avatar: &#96;https://api.dicebear.com/7.x/avataaars/svg?seed=large-${tenantOrgId}-${order}&#96;,
            position: POSITIONS[order % POSITIONS.length],
            department: orgName,
            tenantOrg: { id: tenantOrgId, name: orgName },
            status: 'open'
          };
        });

        resolve({
          pageData,
          totalCount: TOTAL_USERS
        });
      }, LOAD_DELAY_MS);
    });
  }
};

const TenantUserSelectLargeDataExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const { Input } = FormInfo.fields;
  const { Text } = Typography;

  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Text type="secondary">
          模拟 {ORG_ROOT_COUNT} 个事业部、{ORG_ROOT_COUNT * TEAMS_PER_ORG} 个团队，共 {largeOrgList.length}{' '}
          个组织节点；每个组织下 {TOTAL_USERS} 名成员，每页加载 {PAGE_SIZE} 条。请先在左侧选择组织，再在右侧列表中向下滚动以触发加载更多。
        </Text>
        <Form
          onSubmit={data => {
            console.log('大规模成员选择:', data);
          }}>
          <FormInfo
            title="大规模成员选择"
            column={1}
            list={[
              <Input name="batchName" label="批次名称" rule="REQ" placeholder="例如：2026 Q2 全员培训" />,
              <TenantUserSelect
                name="participants"
                label="参训成员"
                rule="REQ"
                single={false}
                companyName="科技创新有限公司"
                orgApi={largeOrgListApi}
                userApi={largeUserListApi}
              />
            ]}
          />
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <SubmitButton type="primary">保存</SubmitButton>
          </div>
        </Form>
      </Flex>
    </PureGlobal>
  );
});

render(<TenantUserSelectLargeDataExample />);

```

- 按组织选择成员（下拉 SelectInput）
- TenantUserSelect.Input 基于 @kne/super-select SelectInput，isPopup 下拉展开组织+成员面板
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const TenantUserSelectInputPopupExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton } = FormInfo;
  const { Input } = FormInfo.fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={data => {
          console.log('提交数据:', data);
        }}>
        <FormInfo
          title="下拉选择负责人（SelectInput isPopup）"
          column={1}
          list={[
            <Input name="projectName" label="项目名称" rule="REQ" placeholder="例如：Q2 产品迭代" />,
            <TenantUserSelect.Input
              name="owner"
              label="项目负责人"
              rule="REQ"
              isPopup
              companyName="科技创新有限公司"
            />
          ]}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<TenantUserSelectInputPopupExample />);

```

- 按组织选择成员（弹窗 SelectInput）
- TenantUserSelect.Input isPopup={false} 以弹窗完成组织成员选择，支持单选/多选切换
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useState } = React;
const { Flex, Switch, Typography } = antd;

const TenantUserSelectInputModalExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;
  const [single, setSingle] = useState(true);

  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Flex align="center" gap={8}>
          <Typography.Text>单选</Typography.Text>
          <Switch checked={single} onChange={setSingle} />
        </Flex>
        <Form
          key={single ? 'single' : 'multiple'}
          onSubmit={data => {
            console.log('弹窗选择结果:', data);
          }}>
          <FormInfo
            column={1}
            list={[
              <TenantUserSelect.Input
                name="members"
                label={single ? '负责人' : '协作成员'}
                rule="REQ"
                isPopup={false}
                single={single}
                companyName="科技创新有限公司"
                height={520}
                overlayWidth={800}
              />
            ]}
          />
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <SubmitButton type="primary">保存</SubmitButton>
          </div>
        </Form>
      </Flex>
    </PureGlobal>
  );
});

render(<TenantUserSelectInputModalExample />);

```

- 按组织选择成员（SelectInput.Field + disabledIds）
- TenantUserSelect.Input.Field 纯控件示例；演示 disabledIds 禁用指定成员（张伟 user-1 置灰不可选），disabledLabel 按成员自定义禁用原因
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { TenantUserSelect } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { useState } = React;
const { Flex, Button, Typography } = antd;

const TenantUserSelectInputFieldExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [value, setValue] = useState(null);
  // 三个一级组织各禁用一人，点任意一级组织都能看到置灰项：
  // 技术研发中心→张伟；产品设计中心→刘芳；运营中心→周洋
  const disabledIds = ['user-1', 'user-4', 'user-7'];
  const disabledReasons = { 'user-1': '已是面试官', 'user-4': '已在其他面试中' };

  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={12} style={{ maxWidth: 520 }}>
        <Typography.Text type="secondary">
          请先在左侧组织树点击「技术研发中心」（不要点灰色的公司根节点）。成员列表中「张伟」应置灰不可选，并显示自定义原因「已是面试官」；也可点「产品设计中心」看「刘芳」（已在其他面试中）、「运营中心」看「周洋」（未指定原因时显示默认文案）。
        </Typography.Text>
        <TenantUserSelect.Input.Field
          value={value}
          onChange={setValue}
          isPopup={false}
          single
          companyName="科技创新有限公司"
          placeholder="请选择成员"
          disabledIds={disabledIds}
          disabledLabel={item => disabledReasons[item.id]}
          height={420}
          overlayWidth={760}
        />
        <Typography.Paragraph>
          <Typography.Text strong>当前值：</Typography.Text>
          <pre style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{JSON.stringify(value, null, 2)}</pre>
        </Typography.Paragraph>
        <Button onClick={() => setValue(null)}>清空</Button>
      </Flex>
    </PureGlobal>
  );
});

render(<TenantUserSelectInputFieldExample />);

```

- 系统设置(全屏)
- Setting 组件是系统设置的入口，包含公司信息、组织架构、权限管理、用户管理四个设置模块。示例环境已有外层 Router，使用 Routes 匹配子路由，勿嵌套 MemoryRouter。
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { Setting } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/Tenant';
const settingBaseUrl = &#96;${baseUrl}/setting&#96;;
const pageProps = { menuFixed: false };

const settingApis = {
  user: {
    list: mockPreset.apis.tenant.getUserList,
    create: mockPreset.apis.tenant.createUser,
    save: mockPreset.apis.tenant.saveUser,
    remove: mockPreset.apis.tenant.removeUser
  },
  permission: {
    list: mockPreset.apis.tenant.getPermissionList,
    save: mockPreset.apis.tenant.savePermission
  },
  role: {
    list: mockPreset.apis.tenant.getRoleList,
    create: mockPreset.apis.tenant.createRole,
    save: mockPreset.apis.tenant.saveRole,
    remove: mockPreset.apis.tenant.removeRole,
    permissionSave: mockPreset.apis.tenant.savePermission,
    permissionList: mockPreset.apis.tenant.getPermissionList
  },
  userList: mockPreset.apis.tenant.userList,
  sharedGroup: mockPreset.apis.tenant.sharedGroup
};

const SettingExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path={&#96;${settingBaseUrl}/*&#96;}
            element={<Setting pageProps={pageProps} baseUrl={baseUrl} apis={settingApis} />}
          />
          <Route path="*" element={<Navigate to={&#96;${settingBaseUrl}/company&#96;} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<SettingExample />);

```

- 宿主同步租户只读(全屏)
- 当前租户 options.managedBy 标记为宿主同步时，组织架构、用户管理、角色均只读并提示到宿主修改，角色「查看权限」以只读权限树打开；公司信息与共享组仍可编辑。
- _Tenant(@components/Tenant),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { Setting } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Route, Routes, Navigate } = reactRouterDom;

const baseUrl = '/TenantManaged';
const settingBaseUrl = &#96;${baseUrl}/setting&#96;;
const pageProps = { menuFixed: false };

const { userInfo } = mockPreset.global;
const managedPreset = Object.assign({}, mockPreset, {
  global: Object.assign({}, mockPreset.global, {
    userInfo: Object.assign({}, userInfo, {
      tenant: Object.assign({}, userInfo.tenant, {
        name: '华南物流集团（宿主）',
        options: {
          managedBy: { issuer: 'https://hr.example.com/oidc', hostTenantId: 'host-tenant-88', syncedAt: '2026-10-22T10:00:00.000Z' }
        }
      })
    })
  })
});

const ManagedSettingExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={managedPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={&#96;${settingBaseUrl}/*&#96;} element={<Setting pageProps={pageProps} baseUrl={baseUrl} />} />
          <Route path="*" element={<Navigate to={&#96;${settingBaseUrl}/org&#96;} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<ManagedSettingExample />);

```

### API

#### Tenant 组件

租户管理系统组件，提供完整的租户管理功能，包括公司信息管理、组织架构管理、用户管理、角色权限管理等。

#### 主组件 Tenant

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 路由基础路径 | string | - |
| navigation | 导航配置 | object | {} |
| list | 自定义路由配置 | array | [] |
| children | 子元素 | ReactNode | - |

#### 子组件

##### CompanyInfo 公司信息

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 公司数据 | object | - |
| onSubmit | 提交回调 | function | - |
| hasEdit | 是否显示编辑按钮 | boolean | true |
| apis | API 配置 | object | - |

##### OrgInfo 组织架构

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| data | 组织列表数据 | array | [] |
| companyName | 公司名称 | string | - |
| tenantId | 租户 ID（管理端 `tenantAdmin` 场景传入，用于批量导入等接口 body） | string | - |
| apis | API 配置（含 create、save、remove、userList、import 等） | object | - |
| onSuccess | 操作成功回调 | function | - |

##### UserList 用户列表

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | API 配置 | object | - |
| topOptionsSize | 顶部操作按钮尺寸 | string | - |
| onMount | 挂载回调 | function | - |
| children | 自定义渲染 | function | - |

##### Role 角色管理

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | API 配置 | object | - |
| readOnly | 只读：「管理权限」变为「查看权限」并以只读方式打开权限树；增删改按钮由是否传入对应 `apis` 决定 | boolean | false |

角色列表 `apis.list` 支持 `params.filter`：

| 字段 | 说明 |
| --- | --- |
| keyword | 名称/编码/描述模糊搜索 |
| type | 角色类型：`system` / `custom` |
| status | 状态：`open` / `closed` |

##### Permission 权限管理

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | API 配置 | object | - |
| readOnly | 只读：租户权限树不可勾选，角色与共享组只保留列表（角色可查看权限） | boolean | false |
| children | 自定义渲染 | function | - |

##### PermissionPanel 权限树

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| settings | 权限树 `{ modules }` | object | - |
| value / defaultValue / onChange | 已选权限 code（受控 / 非受控） | string[] | - |
| disabled | 只读：禁用勾选并隐藏「全选」 | boolean | false |

##### 宿主同步的托管租户

子应用以 fastify-oidc `independent` 模式接入宿主时，宿主同步过来的租户在 `tenant.options.managedBy.hostTenantId` 上有标记，其基本信息、成员、角色、权限与组织架构均以宿主为准，后端拒绝本地修改。前端相应只读：

- `isManagedTenant(tenant)`：判断是否托管租户
- `Setting` 的公司信息、组织架构、用户管理、权限管理（角色与共享组）页隐藏新建 / 编辑 / 删除 / 导入 / 组织关联，顶部提示「该租户由宿主系统同步管理，请在宿主中修改」
- 当前租户取自 `useGlobalContext('userInfo').global.tenant`

##### LoginTenant 租户登录

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| tenantPath | 登录成功跳转路径 | string | - |
| embedded | 嵌入宿主 Page（如 `@kne/system-layout`）时只渲染标题与租户列表，不带登录页外壳 | boolean | false |
| systemName | 登录页外壳左上角的系统名称 | string | - |
| systemLogo | 登录页外壳左上角的系统 Logo | string \| ReactNode | - |
| children | 自定义渲染，参数为 `{ children, backgroundColor }` | function | - |

默认使用与登录页相同的 Layout（`Account` 的 `LoginOuterContainer`），不带系统主导航。样式与 `Oidc` 交互页的选择租户一致，点击租户即进入 `tenantPath`。点击的不是当前租户时：preset 中存在 `oidc`（`components-admin:Oidc` 的 `createOidcClient`）则调用 `oidc.switchTenant` 重新签发令牌（托管租户除外）；否则先调用切换默认租户接口。

##### SwitchTenant 切换租户

把 talent 里「账号菜单跳到 `/login-tenant`，页面用 SystemLayout 展示租户列表」收到这里维护。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| tenantPath | 选中租户后进入的路径，传给 LoginTenant | string | `/tenant` |
| switchPath | 菜单「切换租户」的整页地址，会经 `withPublicUrl` | string | `/login-tenant` |
| onSwitch | 传入时替代默认跳转，示例页用来留在当前预览 | function | - |
| userInfo | SystemLayout 侧栏用户 | object | - |
| extraMenuItems | 插在「切换租户」前面的菜单项 | array | `[]` |

`getSwitchTenantMenuItem({ formatMessage, path, groupLabel, onSwitch })` 返回一条 `group: 'account'` 的菜单项，可放进已有 SystemLayout 的 `menu.items`。

##### JoinInvitation 邀请加入

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 基础路径 | string | '' |
| tenantPath | 加入成功后进入的路径；不传时为 `${baseUrl}/tenant` | string | - |
| token | 邀请 token，不传时取 URL 的 `token` 参数 | string | - |
| embedded | 嵌入宿主 Page（如 `@kne/system-layout`）时只渲染加入流程，不带登录页外壳；步骤按钮使用 `Page.Footer` | boolean | false |
| systemName | 登录页外壳左上角的系统名称（非 embedded） | string | - |
| systemLogo | 登录页外壳左上角的系统 Logo（非 embedded） | string \| ReactNode | - |
| children | 自定义渲染，参数为 `{ children }`；配合 SystemLayout 时可 `{({ children }) => <Page>{children}</Page>}` | function | - |

流程分三步：确认公司信息（公司摘要：Logo、名称、标签、行业、规模、成立日期、地址、主页、简介）→ 确认员工信息 → 完成后倒计时进入 `tenantPath`。确认加入与进入系统时会调用 `switchDefaultTenant`；非托管租户在进入时再走 `oidc.switchTenant`（与 `LoginTenant` 一致）。见示例「加入邀请（SystemLayout）」。

##### Setting 系统设置

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | API 配置 | object | - |
| baseUrl | 基础路径 | string | - |

`Setting` 内含「消息设置」页（路由 `mail`，菜单权限 `setting:mail-setting`）。按子模块控制：「SMTP 设置」查看 / 编辑需 `setting:mail-setting:smtp:view` / `setting:mail-setting:smtp:edit`，「消息模版」查看 / 编辑需 `setting:mail-setting:template:view` / `setting:mail-setting:template:edit`；不分子模块的 `setting:mail-setting:view` / `setting:mail-setting:edit` 同时作用于两个页签。没有查看权限的页签不显示。

##### MailSetting 消息设置

租户 SMTP 配置与消息模版（邮件 / 短信）自定义，分「SMTP 设置」「消息模版」两个 Tab。租户端在 `Setting` 中使用，管理端在 `TenantAdmin` 详情「设置 → 消息设置」中使用。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | 消息设置接口：租户端 `apis.tenant.mailSetting`，管理端 `apis.tenantAdmin.mailSetting` | object | - |
| tenantId | 管理端操作的租户 id，传入后所有请求带上 `tenantId` | string | - |
| hasEdit | 是否可编辑；为 `false` 时只能查看与预览 | boolean | true |
| permissions | 按子模块控制：`{ smtp: { view, edit }, template: { view, edit } }`，`view` 为 `false` 的页签不显示；未传的项 `view` 默认 `true`、`edit` 取 `hasEdit` | object | - |
| editableTypes | 可自定义的模版类型，`0` 邮件、`1` 短信；不在其中的类型只能预览（如 `[0]` 只开放邮件模版编辑） | number[] | [0, 1] |
| renderFooter | 自定义 SMTP 表单操作按钮（测试连接、保存、取消）的容器，如 `actions => <Page.Footer>{actions}</Page.Footer>` 放到 system-layout 页面底栏；不传时按钮居中显示在表单下方 | (actions: ReactNode) => ReactNode | - |

- SMTP：未配置或停用时本租户邮件使用系统默认发件服务；密码留空表示不修改，可用「测试连接」校验连接或发送测试邮件
- 消息模版：列出可自定义的系统邮件与短信模版（租户端只列出平台在「消息管理 → 消息模版」中开放给租户的模版），「自定义」以系统模版为底稿编辑（邮件改主题与正文，短信改内容），保存后成为本租户模版，可启用/禁用、恢复默认、预览；工具栏可按名称 / 编码搜索、按类型筛选；模版相关请求均带 `type`
- `MailSetting.SmtpSetting`、`MailSetting.TemplateList` 可单独使用，属性同上

`apis.*.mailSetting` 包含：`smtpDetail`、`smtpSave`、`smtpRemove`、`smtpTest`、`templateList`、`templateDetail`、`templateCustomize`、`templateSave`、`templateSetStatus`、`templateReset`、`templatePreview`，对应 `@kne/fastify-tenant` 的 `/mail-setting/*` 与 `/admin/mail-setting/*` 接口；管理端（`apis.tenantAdmin.mailSetting`）另有 `templateSetTenantOpen`，模版列表据此显示「租户端管理」列与「开放给租户 / 关闭租户管理」操作，只对当前租户生效。

##### MfaSetting MFA 设置

租户统一登录（OIDC）的 MFA 配置：是否开启、允许的验证方式、验证有效期。方式可以是短信、邮箱、验证器、本机验证，默认仍只有短信。验证器密钥和本机凭证按账号存在 OIDC，租户只决定允许哪些方式。租户端在 `Setting` 中使用（路由 `mfa`，菜单权限 `setting:mfa-setting`，查看 / 编辑需 `setting:mfa-setting:view` / `setting:mfa-setting:edit`），管理端在 `TenantAdmin` 详情「设置 → MFA 设置」中使用。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| apis | MFA 设置接口：租户端 `apis.tenant.mfaSetting`，管理端 `apis.tenantAdmin.mfaSetting` | object | - |
| tenantId | 管理端操作的租户 id，传入后所有请求带上 `tenantId` | string | - |
| hasEdit | 是否可编辑；为 `false` 时只能查看 | boolean | true |
| renderFooter | 自定义编辑表单操作按钮（保存、取消）的容器 | (actions: ReactNode) => ReactNode | - |

- 验证有效期：表单以分钟填写，提交时换算为秒（`maxAge`）；超过后再次进入需重新验证，与是否退出登录无关，`0` 按默认 24 小时；默认 1 天
- 验证方式可多选：`sms`、`email`、`totp`、`webauthn`。不选时提交仍为 `['sms']`。只允许短信时，登录页保持原来的自动发短信界面

`apis.*.mfaSetting` 包含：`detail`、`save`，对应 `@kne/fastify-tenant` 的 `/mfa-setting/*` 与 `/admin/mfa-setting/*` 接口。

##### TenantUserSelect 按组织选择租户用户

参考 `UserSelect`，用于在表单中先选组织、再选租户成员。左侧为组织树，右侧为成员列表（支持滚动加载），成员列表按所选组织及其子组织过滤（`filter.tenantOrgId`）。

默认形态为表单内常驻双栏面板；另提供 `TenantUserSelect.Input`（基于 `@kne/super-select` 的 `SelectInput`）以下拉或弹窗完成选择。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 表单字段名称 | string | - |
| label | 表单标签 | string | - |
| rule | 校验规则，如 `REQ` | string | - |
| placeholder | 成员选择占位文本 | string | - |
| single | 是否单选 | boolean | true |
| disabled | 是否禁用 | boolean | false |
| disabledIds | 不可选中的成员 id 列表（仍展示，置灰不可点选） | array | - |
| disabledLabel | 禁用成员右侧的原因标签：字符串 / ReactNode 全部共用，或 `(item) => label` 按成员返回；返回空值用默认文案「不可选」，返回 `false` 不显示标签 | string \| ReactNode \| function | - |
| showSelectedFooter | 是否在底部展示已选成员，支持点击标签移除 | boolean | true |
| allowSelectAll | 多选时是否展示全选 | boolean | true |
| userStatus | 成员状态筛选：`open` / `closed`（兼容 `active` → `open`、`inactive` → `closed`） | string | - |
| companyName | 组织树根节点（公司）名称 | string | - |
| showOrgRoot | 是否展示公司根节点 | boolean | true |
| height | 面板高度 | number \| string | 面板版默认自适应；Input 版默认 `480` |
| valueKey | 选中值唯一字段 | string | `'id'` |
| labelKey | 选中值展示字段 | string | `'name'` |
| orgApi | 自定义组织列表 API，默认 `apis.tenant.orgList` | object | - |
| userApi | 自定义成员列表 API，默认 `apis.tenant.userList` | object | - |

###### 子组件

| 导出 | 说明 |
| --- | --- |
| `TenantUserSelect` | 表单字段（`useDecorator`），常驻双栏面板 |
| `TenantUserSelect.Field` | 面板纯控件（`value` / `onChange`） |
| `TenantUserSelect.Input` | 表单字段（`useOnChange`），`SelectInput` 下拉/弹窗 |
| `TenantUserSelect.Input.Field` | SelectInput 纯控件（`value` / `onChange`） |

###### TenantUserSelect.Input 额外属性

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| isPopup | `true` 下拉，`false` 弹窗 | boolean | true |
| overlayWidth | 下拉/弹层面板宽度 | number \| string | `720` |

```jsx
// 表单：下拉
<TenantUserSelect.Input name="owner" label="负责人" rule="REQ" isPopup companyName="示例公司" />

// 表单：弹窗多选
<TenantUserSelect.Input name="members" label="成员" single={false} isPopup={false} />

// 非表单受控
<TenantUserSelect.Input.Field value={value} onChange={setValue} isPopup />
```

#### API 配置说明

```javascript
const apis = {
  tenant: {
    // 用户相关
    getUserInfo: { /* 获取当前用户信息 */ },
    getOrgList: { /* 获取组织列表 */ },
    saveOrg: { /* 保存组织 */ },
    createOrg: { /* 创建组织 */ },
    removeOrg: { /* 删除组织 */ },
    getUserList: { /* 获取用户列表 */ },
    createUser: { /* 创建用户 */ },
    saveUser: { /* 保存用户 */ },
    removeUser: { /* 删除用户 */ },
    // 角色相关
    getRoleList: { /* 获取角色列表 */ },
    createRole: { /* 创建角色 */ },
    saveRole: { /* 保存角色 */ },
    removeRole: { /* 删除角色 */ },
    permissionSave: { /* 保存角色权限 */ },
    // 租户相关
    getTenantList: { /* 获取租户列表 */ },
    getPermissionList: { /* 获取权限列表 */ },
    savePermission: { /* 保存权限 */ },
    // 邀请相关
    parseJoinToken: { /* 解析邀请令牌 */ },
    join: { /* 加入租户 */ }
  }
};
```

#### 依赖模块

- `components-core:FormInfo` - 表单组件
- `components-core:Layout` - 布局组件
- `components-core:Global@usePreset` - 全局配置
- `components-admin:Authenticate@AfterUserLoginLayout` - 用户登录后布局

# TenantAdmin

### 概述

租户管理


### 示例(全屏)

#### 示例代码

- 租户列表
- 租户列表页面，支持状态筛选、关键字搜索、添加租户、编辑、开启/关闭、删除等操作
- _TenantAdmin(@components/TenantAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { List } = _TenantAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Routes, Route } = reactRouterDom;

const ListExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <List />
      </Layout>
    </PureGlobal>
  );
});

render(<ListExample />);

```

- 表单字段
- 租户表单字段组件，包含租户名称、账号数量、服务时间、Logo、主题色、描述等字段
- _TenantAdmin(@components/TenantAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { FormInner } = _TenantAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Card } = antd;

const FormInnerExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo@Form', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [Form, PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Card title="租户表单字段">
        <Form onSubmit={(data) => console.log(data)}>
          <FormInner />
        </Form>
      </Card>
    </PureGlobal>
  );
});

render(<FormInnerExample />);

```

- Tab详情页
- 带Tab切换的租户详情页，包含公司信息、组织架构、权限、用户列表、设置等Tab页
- _TenantAdmin(@components/TenantAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { TabDetail } = _TenantAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Routes, Route, Navigate } = reactRouterDom;

const TabDetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path="/detail" element={<TabDetail optionFixed={false} showLanguageSetting />} />
          <Route path="*" element={<Navigate to="/detail?id=tenant-001" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<TabDetailExample />);

```

- 宿主同步租户详情
- 宿主同步的租户带「宿主同步」标签，隐藏编辑 / 开启关闭 / 删除，组织、用户、权限页签只读；同时演示通过 plugins.admin.tenant.appendTabDetails 挂载 OidcAdmin 的 TenantApps「子应用」页签。
- _TenantAdmin(@components/TenantAdmin),_OidcAdmin(@components/OidcAdmin),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),reactRouterDom(react-router-dom)

```jsx
const { TabDetail } = _TenantAdmin;
const { TenantApps } = _OidcAdmin;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Routes, Route, Navigate } = reactRouterDom;

const preset = Object.assign({}, mockPreset, {
  plugins: Object.assign({}, mockPreset.plugins, {
    admin: { tenant: { appendTabDetails: [{ tab: '子应用', key: 'apps', component: TenantApps, index: 3 }] } }
  })
});

const ManagedDetailExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={preset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path="/managed-detail" element={<TabDetail optionFixed={false} />} />
          <Route path="*" element={<Navigate to="/managed-detail?id=tenant-host-001" replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<ManagedDetailExample />);

```

### API

|属性名|说明|类型|默认值|
| --- | --- | --- | --- |
| showLanguageSetting | 是否在租户设置左菜单中显示「语言设置」；也可通过 `plugins.admin.tenant.showLanguageSetting` 配置 | boolean | `false` |
| languageOptionsApi | 可选语言列表接口；不传时使用 `apis.intlAdmin.langType.list`；也可通过 `plugins.admin.tenant.languageOptionsApi` 配置 | object | `apis.intlAdmin.langType.list` |
| showBuiltinLanguageOptions | 是否追加内置中文/英文选项；也可通过 `plugins.admin.tenant.showBuiltinLanguageOptions` 配置 | boolean | `false` |
| appendSettingMenus | 追加「设置」左菜单项；也可通过 `plugins.admin.tenant.appendSettingMenus` 配置 | array | - |

#### plugins.admin.tenant

|字段|说明|类型|默认值|
| --- | --- | --- | --- |
| showLanguageSetting | 开启语言设置菜单 | boolean | `false` |
| languageOptionsApi | 自定义语言列表 API（与 Fetch 兼容） | object | - |
| showBuiltinLanguageOptions | 显示内置中文/英文 | boolean | `false` |
| appendTabDetails | 追加租户详情 Tab（`{ tab, key, component, index? }`，`component` 接收 `tenant`、`reload`），如挂载 `OidcAdmin` 的 `TenantApps` 作为「子应用」页签 | array | - |
| appendSettingMenus | 追加「设置」左菜单项（`{ key, label, component, index? }`） | array | - |

#### 宿主同步的托管租户

子应用以 fastify-oidc `independent` 模式接入时，宿主同步的租户带 `options.managedBy.hostTenantId` 标记（判断方法见 Tenant 的 `isManagedTenant`）。TenantAdmin 中：

- 列表「来源」列显示「宿主同步」/「本地」，详情页头部追加「宿主同步」标签
- 隐藏编辑、开启 / 关闭、删除
- 组织架构、用户列表、权限（含角色与共享组）、公司信息、子应用开关、设置（环境变量 / 自定义组件 / 消息 / MFA）只读（顶部提示到宿主修改），设置中不显示「语言设置」

# UserSelect

### 概述

用户选择组件，用于在表单中选择用户。支持单选和多选模式，支持按用户状态筛选，支持搜索用户。基于 SuperSelectUser 封装，自动处理用户数据的转换和加载。


### 示例

#### 示例代码

- 基础用法
- 展示 UserSelect 组件的基本使用方式，支持搜索和选择用户
- _UserSelect(@components/UserSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserSelect } = _UserSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="用户选择示例"
          column={1}
          list={[
            <Input name="projectName" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <UserSelect
          name="userId"
          label="负责人"
          rule="REQ"
          placeholder="请选择负责人"
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 多选模式
- 展示 UserSelect 的多选模式，适用于选择多个用户的场景
- _UserSelect(@components/UserSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserSelect } = _UserSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const MultipleExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton } = FormInfo;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="团队成员选择"
          column={1}
        />
        <UserSelect
          name="memberIds"
          label="团队成员"
          rule="REQ"
          placeholder="请选择团队成员"
          single={false}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<MultipleExample />);

```

- 带初始值
- 展示 UserSelect 带初始值的使用方式，用于编辑场景
- _UserSelect(@components/UserSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserSelect } = _UserSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const WithInitialValueExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton } = FormInfo;

  // 模拟编辑场景的初始数据（初始值必须包含 value 和 label）
  const initialValue = {
    projectName: '智能办公系统 V2.0',
    ownerId: { value: 2, label: '李四' },
    memberIds: [
      { value: 3, label: '王五' },
      { value: 6, label: '孙八' },
      { value: 7, label: '周九' }
    ]
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={initialValue}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="编辑项目"
          column={1}
        />
        <UserSelect
          name="ownerId"
          label="项目负责人"
          rule="REQ"
          placeholder="请选择项目负责人"
        />
        <UserSelect
          name="memberIds"
          label="项目成员"
          placeholder="请选择项目成员"
          single={false}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<WithInitialValueExample />);

```

- 状态筛选
- 通过 status 参数筛选用户，可设置只显示特定状态的用户
- _UserSelect(@components/UserSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: UserSelect } = _UserSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { Space } = antd;

const StatusFilterExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton } = FormInfo;

  return (
    <PureGlobal preset={mockPreset}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Form
          onSubmit={(data) => {
            console.log('活跃用户:', data);
          }}
        >
          <FormInfo title="仅选择活跃用户" column={1} />
          <UserSelect
            name="activeUserId"
            label="活跃用户"
            placeholder="仅显示状态正常的用户"
            status={0}
          />
          <div style={{ marginTop: 16 }}>
            <SubmitButton size="small" type="primary">确认</SubmitButton>
          </div>
        </Form>

        <Form
          onSubmit={(data) => {
            console.log('全部用户:', data);
          }}
        >
          <FormInfo title="选择全部用户（不限状态）" column={1} />
          <UserSelect
            name="allUserId"
            label="全部用户"
            placeholder="显示所有状态的用户"
            status={null}
          />
          <div style={{ marginTop: 16 }}>
            <SubmitButton size="small" type="primary">确认</SubmitButton>
          </div>
        </Form>
      </Space>
    </PureGlobal>
  );
});

render(<StatusFilterExample />);

```

- 只读模式
- 展示 UserSelect 的只读模式，适用于查看场景
- _UserSelect(@components/UserSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserSelect } = _UserSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const ReadonlyExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form } = FormInfo;

  // 模拟只读场景的初始数据（初始值必须包含 value 和 label）
  const initialValue = {
    projectName: '企业协同平台',
    ownerId: { value: 1, label: '张三' },
    memberIds: [
      { value: 2, label: '李四' },
      { value: 3, label: '王五' },
      { value: 6, label: '孙八' }
    ]
  };

  return (
    <PureGlobal preset={mockPreset}>
      <Form data={initialValue}>
        <FormInfo
          title="项目详情（只读）"
          column={1}
        />
        <UserSelect
          name="ownerId"
          label="项目负责人"
          disabled
        />
        <UserSelect
          name="memberIds"
          label="项目成员"
          disabled
          single={false}
        />
      </Form>
    </PureGlobal>
  );
});

render(<ReadonlyExample />);

```

### API

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|name|表单字段名称|string|-|
|label|表单标签|string|-|
|rule|校验规则，如 'REQ' 表示必填|string|-|
|placeholder|占位文本|string|-|
|status|用户状态筛选，0 表示活跃用户，null 表示不筛选|number|null|
|single|是否单选，true 为单选，false 为多选|boolean|true|
|disabled|是否禁用|boolean|false|
|api|自定义 API 配置，会覆盖默认的 getUserList 接口|object|-|

# UserTool

### 概述

用户工具组件，显示用户头像和名称，点击展开下拉菜单，包含用户信息、自定义操作列表和退出登录功能。适用于系统顶部导航栏的用户区域。同时提供 RightOptions 组合组件，包含语言切换和用户工具。


### 示例

#### 示例代码

- 基础用法
- 展示 UserTool 组件的基本使用方式，点击显示用户信息和操作菜单
- _UserTool(@components/UserTool),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserTool } = _UserTool;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  const handleEditProfile = () => {
    console.log('编辑个人资料');
  };

  const handleChangePassword = () => {
    console.log('修改密码');
  };

  return (
    <PureGlobal preset={mockPreset}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 16, background: '#f5f5f5' }}>
        <UserTool
          avatar="https://api.dicebear.com/7.x/avataaars/svg?seed=zhangsan"
          name="张三"
          email="zhangsan@example.com"
          list={[
            { iconType: 'icon-gerenziliao', label: '个人资料', onClick: handleEditProfile },
            { iconType: 'icon-xiugaimima', label: '修改密码', onClick: handleChangePassword }
          ]}
        />
      </div>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 自定义子元素
- 通过 children 在下拉菜单中添加自定义内容，如升级提示、VIP 标识等
- _UserTool(@components/UserTool),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: UserTool } = _UserTool;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { Button } = antd;

const WithChildrenExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  return (
    <PureGlobal preset={mockPreset}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 16, background: '#f5f5f5' }}>
        <UserTool
          avatar="https://api.dicebear.com/7.x/avataaars/svg?seed=lisi"
          name="李四"
          email="lisi@tech-innovation.com"
        >
          <div style={{ padding: '8px 0' }}>
            <Button type="primary" block size="small">
              升级到专业版
            </Button>
          </div>
        </UserTool>
      </div>
    </PureGlobal>
  );
});

render(<WithChildrenExample />);

```

- 右侧选项组合
- RightOptions 组件，组合了语言切换和 UserTool，适用于顶部导航栏右侧
- _UserTool(@components/UserTool),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { RightOptions } = _UserTool;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const RightOptionsExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  return (
    <PureGlobal preset={mockPreset}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 16, background: '#1890ff' }}>
        <RightOptions />
      </div>
    </PureGlobal>
  );
});

render(<RightOptionsExample />);

```

- 最小配置
- 仅传入头像，名称和邮箱不传或为空时显示默认文案
- _UserTool(@components/UserTool),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: UserTool } = _UserTool;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const MinimalExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;

  return (
    <PureGlobal preset={mockPreset}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 16, background: '#f5f5f5' }}>
        <UserTool
          avatar="https://api.dicebear.com/7.x/avataaars/svg?seed=wangwu"
        />
      </div>
    </PureGlobal>
  );
});

render(<MinimalExample />);

```

### API

|属性名|说明|类型|默认值|
|  ---  | ---  | --- | --- |
|avatar|用户头像 URL|string|-|
|name|用户名称，不传或为空时显示"未命名"|string|-|
|email|用户邮箱|string|-|
|list|操作列表，每项包含 iconType、label、onClick|Array<{iconType: string, label: string, onClick: function}>|-|
|children|自定义子元素，显示在下拉菜单的用户信息和操作列表之间|ReactNode|-|
|storeKeys|退出登录时清除的存储 key|object|{ token: 'X-User-Token' }|
|domain|退出登录时跳转的域名|string|-|

# Webhook

### 概述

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
  { label: '环境', value: &#96;${baseUrl}/environments&#96;, tip: '创建环境后在侧栏切换，应用列表会按环境过滤' },
  { label: '凭证中心', value: &#96;${baseUrl}/api-keys&#96;, tip: '轮询 API Key 签发与入站令牌轮换（非平台管理 API Key），明文只显示一次' },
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

#### Webhook

Webhook 管理模块主组件，内部用子路由组织全部页面，每个页面左侧带分组菜单。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 模块挂载的基础路由，例如 `/Webhook/webhook`；菜单与页面跳转都基于它拼接 | string | `''` |
| children | 附加在路由之外渲染的内容 | ReactNode | - |
| ...props | 其余属性透传给每个页面组件 | object | - |

#### 页面路由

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

#### Menu

模块分组菜单组件，基于 `components-core:Menu`。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| baseUrl | 菜单项路径前缀 | string | `''` |

#### getMenuItems

生成菜单项数据，供宿主自行渲染侧边栏。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| locale | 文案语言，`zh-CN` 或 `en-US` | string | `zh-CN` |
| formatMessage | 自定义文案函数，传入后忽略 `locale` | function | - |
| rootPath | 路径前缀；不传时 `path` 为相对模块根路径 | string | - |

返回值：`Array<{ key, icon, label, path?, children? }>`，分组项带 `children`，叶子项带 `path`。

#### 枚举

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

#### 接口分组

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

<!--END_SECTION:DOC_MD-->
