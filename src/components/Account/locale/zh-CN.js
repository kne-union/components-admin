const locale = {
  // Account/index.js
  SystemName: 'Kne Union SaaS System',
  Login: '登录',
  Register: '注册',
  Forget: '忘记密码',
  ResetPassword: '重置密码',
  Modify: '修改密码',
  
  // Account/DoLogin.js
  AccountNotInitialized: '账号没有初始化，请设置一个新的密码后重新登录',
  AccountDisabled: '账号被禁用，请联系管理员',
  AccountClosed: '账号被关闭，请联系管理员',
  LoginSuccess: '登录成功',
  
  // Account/Login.js
  Email: '邮箱',
  Phone: '手机',
  Password: '密码',
  RememberAccount: '记住账号',
  RegisterBtn: '注册',
  ForgetPassword: '忘记密码',

  // Account/SsoLogin.js
  Or: '或',
  SsoLogin: '单点登录（SSO）',
  SsoRedirecting: '正在跳转到统一登录…',
  SsoRedirectFailed: '跳转统一登录失败',
  Retry: '重试',
  
  // Account/Register.js
  VerificationCode: '验证码',
  SendCode: '发送验证码',
  SendCodeSuccess: '验证码已发送至您的{s}，请查收',
  RepeatPassword: '重复密码',
  RegisterSuccess: '注册成功',
  HasAccountLogin: '已有账户，去登录',
  PhoneCode: '手机号',
  
  // Account/ForgetByEmail.js
  BackToLogin: '返回登录',
  ResetLinkSent: '重置链接已发送至{s}的邮箱中，',
  ResetLinkExpire: '请在3分钟内完成密码重置，若链接失效请重新申请。',
  NextStep: '下一步',
  
  // Account/Modify.js
  EmailAccount: '邮箱账号',
  PhoneAccount: '手机账号',
  OldPassword: '原密码',
  NewPassword: '新密码',
  RepeatNewPassword: '重复密码',
  Submit: '提交',
  ResetPasswordSuccess: '重置密码成功',
  
  // Account/ResetPassword.js
  ResetLoginPassword: '重置登录密码',
  
  // Account/Login.js (Register component)
  CodeValidateIncorrect: '%s不正确',
  
  // Account/Modify.js (Account/ResetPassword.js)
  HasAccountLogin2: '已有账户，去登录',

  JoinGuideBadge: '加入租户',
  JoinGuideTitle: '接受邀请，加入公司',
  JoinGuideDesc: '没有账号请先注册。已有账号可以直接登录，登录后进入加入租户页面，确认公司与个人信息即可进入。',
  JoinStepRegister: '注册账号',
  JoinStepRegisterDesc: '使用邮箱完成注册',
  JoinStepLogin: '登录',
  JoinStepLoginDesc: '已有账号直接登录；新注册的账号也从这里登录，然后进入加入租户页面',
  JoinStepConfirm: '确认公司与个人信息',
  JoinStepConfirmDesc: '核对邀请中的公司与成员信息',
  JoinStepEnter: '进入租户',
  JoinStepEnterDesc: '确认后进入对应租户'
};

export default locale;
