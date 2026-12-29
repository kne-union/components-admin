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
