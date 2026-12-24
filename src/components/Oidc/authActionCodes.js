/** 与 @kne/fastify-oidc 的 AUTH_ACTION_CODES 一致：前端按 body.code 决定跳转动作，不比对文案 */
const AUTH_ACTION_CODES = {
  // 登录交互 cookie 失效或与 uid 不匹配：重新发起授权
  interactionLost: 40001,
  // 需要应用级验证：带 acr_values=app_mfa 重新授权
  appMfaRequired: 40301,
  // 需要租户级验证：带 tenant_id（令牌没有租户时带 acr_values=tenant_mfa）重新授权
  tenantMfaRequired: 40302,
  // 令牌没有租户：带 acr_values=tenant_select 重新授权选租户
  tenantSelectRequired: 40303,
  // 第三方登录的租户用户没有平台账号，不能调用账号接口：只提示，不跳转
  accountLoginRequired: 40304
};

export default AUTH_ACTION_CODES;
