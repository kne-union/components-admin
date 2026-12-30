import { createWithRemoteLoader } from '@kne/remote-loader';
import { useSearchParams } from 'react-router-dom';
import { App, Button, Flex, Input, Result, Spin, Tag, Typography, Empty, Avatar } from 'antd';
import { ArrowRightOutlined, CheckOutlined, MobileOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import classnames from 'classnames';
import md5 from 'md5';
import LoginIllustration from '@components/LoginIllustration';
import LoginOuterContainer from '../Account/LoginOuterContainer';
import LoginComponent from '../Account/Login';
import Language from '../Account/Language';
import { Layout } from '../Account/Account';
import { ExpiredIcon } from './CallbackIcons';
import ResultPanel from './ResultPanel';
import ThirdLoginStep, { ThirdLoginEntry } from './ThirdLoginStep';
import FactorStep, { StepFooter, StepLeading, MfaTenantHeader, TenantAvatar } from './FactorStep';
import AUTH_ACTION_CODES from './authActionCodes';
import withLocale from './withLocale';
import { withPublicUrl } from '../../utils/publicUrl';
import { resolveJoinLoginReturnTo } from '../Account/joinInvite';
import style from './style.module.scss';

const defaultLeftInner = <LoginIllustration type="workforce" />;

const ACCOUNT_STATUS_MESSAGES = {
  10: 'OidcAccountNotInitialized',
  11: 'OidcAccountDisabled',
  12: 'OidcAccountClosed'
};

/** 按 @kne/fastify-oidc 的 code 40001 识别；messageId 与中英文文案仅兼容不带 code 的旧版服务端 */
const INTERACTION_SESSION_MESSAGE_IDS = ['interactionExpired', 'interactionMismatch', 'interactionPromptMismatch'];
const INTERACTION_SESSION_MSG_RE = /登录会话已失效|登录会话不匹配|不能执行|login session has expired|login session does not match|cannot perform/i;

const isInteractionSessionLost = resData => {
  if (Number(resData?.code) === AUTH_ACTION_CODES.interactionLost) {
    return true;
  }
  if (resData?.messageId && INTERACTION_SESSION_MESSAGE_IDS.includes(resData.messageId)) {
    return true;
  }
  return INTERACTION_SESSION_MSG_RE.test(String(resData?.msg || resData?.message || ''));
};

const resumeLogin = oidc => {
  const returnTo = resolveJoinLoginReturnTo('/') || '/';
  if (oidc?.restartLogin) {
    return oidc.restartLogin({ returnTo });
  }
  if (oidc?.login) {
    return oidc.login({ returnTo, prompt: 'login' });
  }
  window.location.assign(withPublicUrl(returnTo === '/' ? '/' : returnTo));
};

/** details 失败或缺少 uid：自动 restartLogin，按钮仅作跳转失败时的兜底 */
const ExpiredRecovery = ({ title, description, actionText, oidc }) => {
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    // 用户已 SPA 离开交互页（如点了注册）：勿再 restartLogin，否则会把注册页打回登录
    if (!window.location.pathname.includes('oidc-interaction')) {
      return;
    }
    resumeLogin(oidc);
  }, [oidc]);
  return <ResultPanel icon={<ExpiredIcon />} title={title} description={description} actionText={actionText} onAction={() => resumeLogin(oidc)} />;
};

const useInteractionSubmit = ({ ajax, uid, oidc, onRedirect }) => {
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();
  const submit = async (api, data, { redirect = true } = {}) => {
    setLoading(true);
    try {
      const { data: resData } = await ajax(Object.assign({}, api, { urlParams: { uid }, data: data || {}, showError: false }));
      if (resData.code !== 0) {
        // 旧 uid / cookie 已失效：不要停在表单上重试，直接开新授权（用户无需清缓存）
        if (isInteractionSessionLost(resData)) {
          if (onRedirect) {
            onRedirect(null, resData);
            return null;
          }
          resumeLogin(oidc);
          return null;
        }
        if (resData.msg) {
          message.error(resData.msg);
        }
        return null;
      }
      if (redirect && resData.data?.redirectTo) {
        if (onRedirect) {
          onRedirect(resData.data.redirectTo);
        } else {
          window.location.assign(resData.data.redirectTo);
        }
      }
      return resData.data;
    } finally {
      setLoading(false);
    }
  };
  return { loading, submit };
};

const CurrentUser = ({ user }) => {
  const { formatMessage } = useIntl();
  if (!user) {
    return null;
  }
  return (
    <Flex className={style['current-user']} align="center" gap={8}>
      <Avatar size="small" icon={<UserOutlined />} />
      <Typography.Text type="secondary">{formatMessage({ id: 'OidcCurrentAccount' })}</Typography.Text>
      <Typography.Text>{user.nickname || user.email || user.phone}</Typography.Text>
    </Flex>
  );
};

const LoginStep = ({ data, apis, submit, accountType, registerUrl, forgetUrl, title, isSelfClient, onLogin }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const clientName = isSelfClient ? null : data.client?.clientName;
  return (
    <LoginComponent
      title={title || (clientName ? formatMessage({ id: 'OidcLoginTo' }, { clientName }) : formatMessage({ id: 'OidcLoginTitle' }))}
      type={accountType}
      registerUrl={registerUrl}
      forgetUrl={forgetUrl}
      onSubmit={async formData => {
        const result = await submit(apis.login, {
          type: accountType,
          [accountType]: formData[accountType],
          password: md5(formData.password)
        });
        if (result?.redirectTo) {
          onLogin && onLogin();
        }
        if (result && !result.redirectTo && ACCOUNT_STATUS_MESSAGES[result.status]) {
          message.warning(formatMessage({ id: ACCOUNT_STATUS_MESSAGES[result.status] }));
        }
      }}
    />
  );
};

const TenantStep = ({ data, apis, submit, loading, onLoginOther }) => {
  const { formatMessage } = useIntl();
  const list = data.tenants?.list || [];
  const defaultTenantId = data.tenants?.defaultTenantId || data.params?.tenantId;
  const [selecting, setSelecting] = useState(null);
  return (
    <Flex vertical gap={24}>
      <div>
        <Typography.Title level={4}>{formatMessage({ id: 'OidcSelectTenant' })}</Typography.Title>
        <Typography.Text type="secondary">{formatMessage({ id: 'OidcSelectTenantDesc' })}</Typography.Text>
      </div>
      <CurrentUser user={data.user} />
      {list.length === 0 ? (
        <Empty description={formatMessage({ id: 'OidcNoTenant' })} />
      ) : (
        <Spin spinning={loading}>
          <div className={style['tenant-list']} role="listbox" aria-label={formatMessage({ id: 'OidcSelectTenant' })}>
            {list.map(item => {
              const name = item.companyName || item.name || item.tenantId;
              const isDefault = item.tenantId === defaultTenantId;
              return (
                <div
                  key={item.tenantId}
                  role="option"
                  aria-selected={selecting === item.tenantId}
                  className={classnames(style['tenant-card'], { [style['tenant-card-active']]: selecting === item.tenantId })}
                  onClick={async () => {
                    if (loading) {
                      return;
                    }
                    setSelecting(item.tenantId);
                    const result = await submit(apis.tenant, { tenantId: item.tenantId });
                    if (!result) {
                      setSelecting(null);
                    }
                  }}
                >
                  <TenantAvatar name={name} logo={item.logo} size={40} />
                  <span className={style['tenant-name']}>{name}</span>
                  {isDefault && (
                    <Tag bordered={false} color="processing">
                      {formatMessage({ id: 'OidcCurrentTenant' })}
                    </Tag>
                  )}
                  {selecting === item.tenantId && <CheckOutlined className={style['tenant-check']} />}
                </div>
              );
            })}
          </div>
        </Spin>
      )}
      {typeof onLoginOther === 'function' ? (
        <Button type="link" className={style['tenant-login-other']} disabled={loading} onClick={onLoginOther}>
          {formatMessage({ id: 'OidcLoginOtherAccount' })}
        </Button>
      ) : null}
    </Flex>
  );
};

const ConsentStep = ({ data }) => {
  const { formatMessage } = useIntl();
  const clientName = data.client?.clientName || data.params?.clientId;
  const scopes = String(data.params?.scope || '')
    .split(' ')
    .filter(Boolean);
  return (
    <Flex vertical gap={24} className={style['consent']}>
      <div>
        <Typography.Title level={4}>{formatMessage({ id: 'OidcConsentTitle' })}</Typography.Title>
        <Typography.Text type="secondary">{formatMessage({ id: 'OidcConsentDesc' }, { clientName })}</Typography.Text>
      </div>
      <CurrentUser user={data.user} />
      <div>
        <Typography.Text strong>{formatMessage({ id: 'OidcScopes' })}</Typography.Text>
        <Flex wrap gap={8} className={style['scope-list']}>
          {scopes.map(scope => (
            <Tag key={scope}>{scope}</Tag>
          ))}
        </Flex>
      </div>
    </Flex>
  );
};

const ConsentActions = ({ apis, submit, loading }) => {
  const { formatMessage } = useIntl();
  return (
    <Flex gap={12} className={style['consent-actions']}>
      <Button type="primary" size="large" block loading={loading} onClick={() => submit(apis.confirm)}>
        {formatMessage({ id: 'OidcConsentAllow' })}
      </Button>
      <Button size="large" block disabled={loading} onClick={() => submit(apis.abort)}>
        {formatMessage({ id: 'OidcConsentDeny' })}
      </Button>
    </Flex>
  );
};

const useCountdown = initial => {
  const [seconds, setSeconds] = useState(initial || 0);
  useEffect(() => {
    if (seconds <= 0) {
      return;
    }
    const timer = setTimeout(() => setSeconds(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return [seconds, setSeconds];
};

const MfaPhoneMissing = ({ apis, submit, loading, isMember }) => {
  const { formatMessage } = useIntl();
  return (
    <div className={style['mfa']}>
      <span className={classnames(style['mfa-icon'], style['mfa-icon-warning'])}>
        <MobileOutlined />
      </span>
      <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaPhoneMissing' })}</div>
      <p className={style['mfa-desc']}>{formatMessage({ id: isMember ? 'OidcMfaMemberPhoneMissingDesc' : 'OidcMfaPhoneMissingDesc' })}</p>
      <Button type="primary" block size="large" className={style['mfa-submit']} loading={loading} onClick={() => submit(apis.mfaSend)}>
        {formatMessage({ id: 'OidcMfaBack' })}
      </Button>
    </div>
  );
};

const MFA_CODE_LENGTH = 6;

const MfaStep = ({ data, apis, submit, loading, footerNode, onSwitchTenant }) => {
  const { formatMessage } = useIntl();
  const mfa = data.mfa || {};
  const [wait, setWait] = useCountdown(mfa.resendAfter);
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState('');
  const autoSentRef = useRef(mfa.resendAfter > 0);
  const [backNode, setBackNode] = useState(null);
  const bindAnchor = useCallback(node => {
    const next = node?.closest('.account-box')?.querySelector('.container-right-back') || null;
    setBackNode(prev => (prev === next ? prev : next));
  }, []);
  const showTenantSwitch = (data.tenants?.list || []).length > 1 && typeof onSwitchTenant === 'function';

  const sendCode = async () => {
    setSending(true);
    try {
      const result = await submit(apis.mfaSend);
      if (result) {
        setWait(result.resendAfter || 0);
      }
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (mfa.phoneMissing || autoSentRef.current) {
      return;
    }
    autoSentRef.current = true;
    sendCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (mfa.phoneMissing) {
    return <MfaPhoneMissing apis={apis} submit={submit} loading={loading} isMember={!!data.params?.loginProvider} />;
  }

  const verify = async (value = code) => {
    const result = await submit(apis.mfaVerify, { code: value });
    if (!result) {
      setCode('');
    }
  };

  const handleCodeChange = value => {
    setCode(value);
    if (value.length === MFA_CODE_LENGTH && !loading) {
      verify(value);
    }
  };

  return (
    <div className={style['mfa']}>
      {showTenantSwitch ? <span ref={bindAnchor} hidden /> : null}
      {showTenantSwitch ? <StepLeading node={backNode} onSwitchTenant={onSwitchTenant} loading={loading} /> : null}
      {mfa.tenantId ? (
        <MfaTenantHeader tenants={data.tenants} currentTenantId={mfa.tenantId} />
      ) : (
        <>
          <span className={style['mfa-icon']}>
            <SafetyCertificateOutlined />
          </span>
          <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaTitle' })}</div>
        </>
      )}
      <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaCodeSent' }, { length: MFA_CODE_LENGTH, phone: mfa.phoneMasked })}</p>
      <Input.OTP
        className={style['mfa-otp']}
        type="number"
        size="large"
        length={MFA_CODE_LENGTH}
        value={code}
        onChange={handleCodeChange}
        autoFocus
      />
      <div className={style['mfa-resend']}>
        <span>{formatMessage({ id: 'OidcMfaNotReceived' })}</span>
        {wait > 0 ? (
          <span className={style['mfa-resend-countdown']}>{wait}s</span>
        ) : (
          <Button type="link" size="small" className={style['mfa-resend-btn']} loading={sending} onClick={sendCode}>
            {formatMessage({ id: 'OidcMfaResend' })}
          </Button>
        )}
      </div>
      <StepFooter node={footerNode}>
        <Button
          type="primary"
          block
          size="large"
          className={style['mfa-submit']}
          disabled={code.length !== MFA_CODE_LENGTH}
          loading={loading && !sending}
          onClick={() => verify()}
        >
          {formatMessage({ id: 'OidcMfaVerify' })}
          <ArrowRightOutlined />
        </Button>
      </StepFooter>
    </div>
  );
};

const InteractionInner = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, uid, data, accountType, registerUrl, forgetUrl, loginTitle, onRedirect, children }) => {
  const [usePreset] = remoteModules;
  const { ajax, apis: presetApis, oidc } = usePreset();
  const { formatMessage } = useIntl();
  const apis = presetApis.oidc.interaction;
  const { loading, submit } = useInteractionSubmit({ ajax, uid, oidc, onRedirect });
  const promptName = data.prompt?.name;
  // MFA 页点「切换其他租户」时前端切到租户选择页（仍走 selectTenant API）
  const [pickingTenant, setPickingTenant] = useState(false);
  const effectivePrompt = pickingTenant && promptName === 'mfa' ? 'tenant' : promptName;
  // 二次验证：返回在顶部，验证按钮与取消登录钉在底部
  const pinFooter = effectivePrompt === 'app_mfa' || effectivePrompt === 'mfa';
  const [footerNode, setFooterNode] = useState(null);
  const stepProps = { data, apis, submit, loading, footerNode: pinFooter ? footerNode : null };
  // 本系统自己登录：不提示「登录到 xx」，也不提供取消（取消只对其它 client / 子项目跳转过来有意义）
  const isSelfClient = !!data.client?.clientId && data.client.clientId === oidc?.config?.clientId;
  const thirdLoginEnabled = isSelfClient && !!oidc.config.thirdLogin && !!oidc.loginWithThirdLogin;
  const goPickTenant = () => setPickingTenant(true);
  const loginOtherAccount = () => resumeLogin(oidc);

  const content = (() => {
    if (promptName === 'login') {
      if (thirdLoginEnabled && data.params?.loginProvider) {
        return <ThirdLoginStep data={data} apis={apis} uid={uid} oidc={oidc} />;
      }
      // 上次从第三方进入、现在登录已过期：从原渠道重新登录，不落到密码表单
      const channel = thirdLoginEnabled ? oidc.thirdLogin.getChannel() : null;
      if (channel) {
        return <ThirdLoginEntry oidc={oidc} channel={channel} />;
      }
      return (
        <LoginStep
          {...stepProps}
          accountType={accountType}
          registerUrl={registerUrl}
          forgetUrl={forgetUrl}
          title={loginTitle}
          isSelfClient={isSelfClient}
          onLogin={isSelfClient ? () => oidc.thirdLogin?.clear() : null}
        />
      );
    }
    if (effectivePrompt === 'tenant') {
      return <TenantStep {...stepProps} onLoginOther={loginOtherAccount} />;
    }
    if (promptName === 'app_mfa') {
      return <FactorStep {...stepProps} factor={data.appMfa} scope="app" onLoginOther={loginOtherAccount} />;
    }
    if (promptName === 'mfa') {
      const factor = data.mfa || {};
      const configured = factor.configured || [];
      const classicSms =
        !factor.configured && !factor.methods
          ? true
          : configured.length <= 1 && configured[0] === 'sms' && !factor.totpEnroll && !factor.webauthnEnroll;
      return classicSms ? (
        <MfaStep {...stepProps} onSwitchTenant={goPickTenant} />
      ) : (
        <FactorStep {...stepProps} factor={factor} scope="tenant" tenants={data.tenants} onSwitchTenant={goPickTenant} />
      );
    }
    if (promptName === 'consent') {
      return <ConsentStep data={data} />;
    }
    return <Result status="warning" title={formatMessage({ id: 'OidcUnknownPrompt' }, { name: promptName })} />;
  })();

  const abortButton = promptName !== 'consent' && !isSelfClient && (
    <Button type="link" className={style['abort-button']} disabled={loading} onClick={() => submit(apis.abort)}>
      {formatMessage({ id: 'OidcCancelLogin' })}
    </Button>
  );
  const body = (
    <Flex vertical gap={16} className={classnames(style['interaction'], { [style['interaction-fill']]: pinFooter })}>
      {content}
      {!pinFooter && abortButton}
    </Flex>
  );
  const footer =
    promptName === 'consent' ? (
      <ConsentActions apis={apis} submit={submit} loading={loading} />
    ) : pinFooter ? (
      <Flex vertical gap={8}>
        <div ref={setFooterNode} className={style['step-footer-slot']} />
        {abortButton}
      </Flex>
    ) : null;

  if (typeof children === 'function') {
    return children({ promptName: effectivePrompt, body, footer, fill: pinFooter });
  }
  return body;
});

const Interaction = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(
    ({
      remoteModules,
      uid: uidProp,
      systemName,
      systemLogo,
      loginLeftInner = defaultLeftInner,
      accountType = 'email',
      registerUrl,
      forgetUrl,
      loginTitle,
      allowLanguageSwitch = true,
      onRedirect
    }) => {
      const [usePreset] = remoteModules;
      const { apis, oidc } = usePreset();
      const { formatMessage } = useIntl();
      const [searchParams] = useSearchParams();
      const uid = uidProp || searchParams.get('uid');
      // 会话已失效：自动 restartLogin 开新授权；按钮仅兜底。勿让用户停在旧 uid 上重试或手动清缓存
      const renderExpired = title => (
        <ExpiredRecovery
          title={title}
          description={formatMessage({ id: 'OidcInvalidInteractionDesc' })}
          actionText={formatMessage({ id: 'OidcBackToLogin' })}
          oidc={oidc}
        />
      );

      // 短表单垂直居中；选租户 / 授权确认顶对齐（与 TenantPageShell 一致）
      const resolveContentAlign = promptName => (promptName === 'tenant' || promptName === 'consent' ? 'start' : 'center');
      const languageOverlay = allowLanguageSwitch ? <Language colorful={false} /> : null;
      const renderShell = (contentAlign, children, footer, fill) => (
        <LoginOuterContainer
          title={systemName}
          logo={systemLogo}
          leftInner={loginLeftInner}
          contentAlign={contentAlign}
          fill={fill}
          overlay={languageOverlay}
          footer={footer}
        >
          {children}
        </LoginOuterContainer>
      );

      return (
        <Layout>
          {uid ? (
            <Fetch
              {...Object.assign({}, apis.oidc.interaction.details, { showError: false })}
              urlParams={{ uid }}
              error={() => renderShell('center', renderExpired(formatMessage({ id: 'OidcInvalidInteraction' })))}
              render={({ data }) => (
                <InteractionInner
                  uid={uid}
                  data={data}
                  accountType={accountType}
                  registerUrl={registerUrl}
                  forgetUrl={forgetUrl}
                  loginTitle={loginTitle}
                  onRedirect={onRedirect}
                >
                  {({ promptName, body, footer, fill }) => renderShell(resolveContentAlign(promptName), body, footer, fill)}
                </InteractionInner>
              )}
            />
          ) : (
            renderShell('center', renderExpired(formatMessage({ id: 'OidcMissingUid' })))
          )}
        </Layout>
      );
    }
  )
);

export default Interaction;
