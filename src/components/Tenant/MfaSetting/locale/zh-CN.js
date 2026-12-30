const locale = {
  MfaSetting: 'MFA 设置',
  MfaDescription: '开启后，成员通过统一登录进入本租户时需完成下方勾选的一种验证。验证器密钥和本机凭证按账号保存，不随租户各存一份。默认仍只有短信。',
  MfaTitle: '二次验证',
  Enabled: '已开启',
  Disabled: '未开启',
  MfaEnabled: '开启验证',
  MfaMethods: '验证方式',
  MethodSms: '短信验证码',
  MethodEmail: '邮箱验证码',
  MethodTotp: '验证器',
  MethodWebauthn: '本机验证',
  MaxAge: '验证有效期',
  MaxAgeMinutes: '验证有效期（分钟）',
  MaxAgeTips: '超过该时间后，再次进入本租户需要重新验证，与是否退出登录无关。填 0 使用默认 24 小时',
  MaxAgeEveryTime: '默认 24 小时',
  Days: '{count} 天',
  Hours: '{count} 小时',
  Minutes: '{count} 分钟',
  Seconds: '{count} 秒',
  Edit: '编辑',
  Save: '保存',
  Cancel: '取消',
  SaveSuccess: '保存成功'
};

export default locale;
