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

### createOidcClient

创建浏览器端 OIDC client（授权码 + PKCE），返回 client 实例。业务项目通常在 `preset.js` 的 `globalInit` 中创建，并作为 preset 的 `oidc` 字段注入，供下方组件读取。

#### 参数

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

#### client 方法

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

#### 响应动作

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

### Interaction

IdP 登录交互页，路由路径需与 fastify-oidc 的 `interactionPage`（默认 `/oidc-interaction`）一致。从 URL `uid` 读取交互，按步骤展示登录 / 选择租户 / 短信验证（MFA）/ 授权确认。该路由与 `Callback` 路由都不能被 `OidcAuthenticate` 包裹。

#### 属性说明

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

### Callback

登录回调页，路由路径需与 `redirectUri` 一致（默认 `/oidc-callback`）。外层与交互页相同；兑换失败时显示「登录失败」，用户在交互页取消登录（`access_denied`）时显示「已取消登录」，均提供「重新登录」按钮。

#### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| onSuccess | `({ returnTo }) => void` | 否 | 跳转回 returnTo | 兑换令牌成功后的回调 |
| systemName | ReactNode | 否 | - | 左侧系统名称 |
| systemLogo | string \| ReactNode | 否 | - | 左侧系统 logo |
| loginLeftInner | ReactNode | 否 | 与 Account 一致的 workforce 插画 | 左侧内容 |

### OidcAuthenticate

登录态守卫：没有可用令牌时自动跳转登录，有令牌时渲染子节点；`client.getAuthError()` 有值时（重新授权后仍返回 403）改为在登录页布局里展示错误，「返回登录」调用 `client.restartLogin` 回到 IdP 登录页（可换账号），登录后回到当前页面。

#### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| loginParams | object | 否 | - | 跳转登录时传给 `client.login` 的参数 |
| systemName | ReactNode | 否 | - | 错误页左侧系统名称，与 `Interaction` / `Callback` 一致 |
| systemLogo | string \| ReactNode | 否 | - | 错误页左侧 logo |
| loginLeftInner | ReactNode | 否 | workforce 插画 | 错误页左侧内容 |
| children | ReactNode \| `({ client }) => ReactNode` | 是 | - | 已登录时渲染的内容 |

### TenantSwitch

租户切换下拉按钮，列表来自 `apis.tenant.availableList`，当前租户读取自令牌。第三方登录的租户用户锁定在一个租户，不渲染。

#### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| api | object | 否 | `apis.tenant.availableList` | 可用租户列表接口 |
| returnTo | string | 否 | 当前页面 | 切换后回到的页面 |
| children | `({ list, currentTenantId, switching, switchTenant }) => ReactNode` | 否 | - | 自定义渲染 |
| 其它 | ButtonProps | 否 | - | 透传给默认按钮 |

### OidcLogout

退出登录按钮，调用 `client.logout`。

#### 属性说明

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| client | object | 否 | preset.oidc | OIDC client 实例 |
| returnTo | string | 否 | `postLogoutRedirectUri` | 退出后回跳地址 |
| children | ReactNode | 否 | `退出登录` | 按钮文案 |
| 其它 | ButtonProps | 否 | - | 透传给按钮 |

### 工具方法

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| createProof | `{ keyPair, method, url, accessToken?, nonce? }` | `Promise<string>` | 生成访问资源服务用的 DPoP proof |
| decodeJwtPayload | `token: string` | object \| null | 解码 JWT payload（不验签） |

### appUrl

应用地址工具，统一处理子应用挂载前缀（App Manager 注入的 `window.runtimePublicUrl`）、静态资源根与接口根（`window.runtimeApiUrl`）。所有方法对已带前缀的路径、`http(s)://`、`//`、`data:`、`blob:` 地址原样返回，不会重复拼接。业务项目通过 `components-admin:Oidc@appUrl` 获取，`createOidcClient` 的默认回调地址也基于它计算。

#### 方法说明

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

### 依赖接口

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
