import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { App, Button, Flex, Input, QRCode, Typography } from 'antd';
import {
  ArrowRightOutlined,
  DownloadOutlined,
  FieldTimeOutlined,
  LaptopOutlined,
  LeftOutlined,
  MailOutlined,
  MessageOutlined,
  QrcodeOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  UserSwitchOutlined
} from '@ant-design/icons';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import classnames from 'classnames';
import style from './style.module.scss';

const tenantLabel = item => item?.companyName || item?.name || item?.tenantId;

/** logo 加载成功才盖住首字；无 logo 或加载失败时显示首字（选租户页与 MFA 顶栏共用） */
export const TenantAvatar = createWithRemoteLoader({
  modules: ['components-core:Image']
})(({ remoteModules, name, logo, size = 40 }) => {
  const [Image] = remoteModules;
  const [loaded, setLoaded] = useState(false);
  return (
    <span
      className={classnames(style['tenant-avatar'], {
        [style['tenant-avatar-sm']]: size <= 24,
        [style['tenant-avatar-loaded']]: loaded
      })}
      aria-hidden
      onLoadCapture={event => event.target?.tagName === 'IMG' && setLoaded(true)}
      onErrorCapture={event => event.target?.tagName === 'IMG' && setLoaded(false)}
    >
      <span className={style['tenant-avatar-text']}>{String(name || '?').charAt(0).toUpperCase()}</span>
      {logo ? (
        <span className={style['tenant-avatar-logo']}>
          <Image.Avatar id={logo} size={size} />
        </span>
      ) : null}
    </span>
  );
});

const CODE_LENGTH = 6;

const useCountdown = initial => {
  const [seconds, setSeconds] = useState(initial || 0);
  useEffect(() => {
    if (seconds <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setSeconds(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return [seconds, setSeconds];
};

const bytesToBase64url = value => {
  const bytes = new Uint8Array(value);
  let text = '';
  bytes.forEach(byte => {
    text += String.fromCharCode(byte);
  });
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

const base64urlToBuffer = value => {
  const padded = String(value).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded.padEnd(padded.length + ((4 - (padded.length % 4)) % 4), '='));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
};

const toCreationOptions = publicKey => ({
  ...publicKey,
  challenge: base64urlToBuffer(publicKey.challenge),
  user: { ...publicKey.user, id: new TextEncoder().encode(publicKey.user.id) },
  excludeCredentials: (publicKey.excludeCredentials || []).map(item => ({ ...item, id: base64urlToBuffer(item.id) }))
});

const toRequestOptions = publicKey => ({
  ...publicKey,
  challenge: base64urlToBuffer(publicKey.challenge),
  allowCredentials: (publicKey.allowCredentials || []).map(item => ({ ...item, id: base64urlToBuffer(item.id) }))
});

const credentialToJSON = credential => ({
  id: credential.id,
  rawId: credential.id,
  type: credential.type,
  response: {
    clientDataJSON: bytesToBase64url(credential.response.clientDataJSON),
    ...(credential.response.attestationObject ? { attestationObject: bytesToBase64url(credential.response.attestationObject) } : {}),
    ...(credential.response.authenticatorData ? { authenticatorData: bytesToBase64url(credential.response.authenticatorData) } : {}),
    ...(credential.response.signature ? { signature: bytesToBase64url(credential.response.signature) } : {}),
    ...(credential.response.userHandle ? { userHandle: bytesToBase64url(credential.response.userHandle) } : {})
  },
  clientExtensionResults: credential.getClientExtensionResults?.() || {}
});

const endpointsOf = (apis, scope) =>
  scope === 'app'
    ? {
        send: apis.appMfaSend,
        verify: apis.appMfaVerify,
        totpBegin: apis.appMfaTotpBegin,
        totpConfirm: apis.appMfaTotpConfirm,
        webauthnOptions: apis.appMfaWebauthnOptions,
        webauthnVerify: apis.appMfaWebauthnVerify,
        recoveryReset: apis.appMfaRecoveryReset,
        recoveryContinue: apis.appMfaRecoveryContinue,
        recoveryEnter: apis.appMfaRecoveryEnter
      }
    : {
        send: apis.mfaSend,
        verify: apis.mfaVerify,
        totpBegin: apis.mfaTotpBegin,
        totpConfirm: apis.mfaTotpConfirm,
        webauthnOptions: apis.mfaWebauthnOptions,
        webauthnVerify: apis.mfaWebauthnVerify,
        recoveryReset: apis.mfaRecoveryReset,
        recoveryContinue: apis.mfaRecoveryContinue,
        recoveryEnter: apis.mfaRecoveryEnter
      };

const downloadRecoveryCodes = (codes, formatMessage) => {
  const text = [formatMessage({ id: 'OidcMfaRecoveryFileTitle' }), '', formatMessage({ id: 'OidcMfaRecoveryFileLead' }), '', ...codes, ''].join('\n');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'recovery-codes.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const choiceList = factor => {
  const supported = typeof window !== 'undefined' && !!window.PublicKeyCredential;
  const methods = factor?.methods || [];
  const choices = [];
  if (methods.includes('sms')) {
    choices.push('sms');
  }
  if (methods.includes('email')) {
    choices.push('email');
  }
  if (methods.includes('totp')) {
    choices.push('totp');
  }
  if (methods.includes('webauthn') && supported) {
    choices.push('webauthn');
  }
  if (factor?.totpEnroll) {
    choices.push('totp-enroll');
  }
  if (factor?.webauthnEnroll && supported) {
    choices.push('webauthn-enroll');
  }
  const webauthnOnly = (factor?.configured || []).every(item => item === 'webauthn') && (factor?.configured || []).length > 0;
  return { choices, webauthnBlocked: webauthnOnly && !supported };
};

const CHOICE_META = {
  sms: { label: 'OidcMfaMethodSms', hint: 'OidcMfaMethodSmsHint', icon: <MessageOutlined /> },
  email: { label: 'OidcMfaMethodEmail', hint: 'OidcMfaMethodEmailHint', icon: <MailOutlined /> },
  totp: { label: 'OidcMfaMethodTotp', hint: 'OidcMfaMethodTotpHint', icon: <FieldTimeOutlined /> },
  webauthn: { label: 'OidcMfaMethodWebauthn', hint: 'OidcMfaMethodWebauthnHint', icon: <LaptopOutlined /> },
  'totp-enroll': { label: 'OidcMfaEnrollTotp', hint: 'OidcMfaEnrollTotpHint', icon: <QrcodeOutlined /> },
  'webauthn-enroll': { label: 'OidcMfaEnrollWebauthn', hint: 'OidcMfaEnrollWebauthnHint', icon: <LaptopOutlined /> }
};

const ENROLL_CHOICES = ['totp-enroll', 'webauthn-enroll'];

// 主按钮钉在登录壳底部 footer；没有 footer 时原地渲染
export const StepFooter = ({ node, children }) => (node ? createPortal(children, node) : children);

/** 顶栏左侧：返回选方式 / 切换其他租户（进租户页）/ 登录其他账号（应用级 MFA） */
export const StepLeading = ({ node, onBack, onSwitchTenant, onLoginOther, loading }) => {
  const { formatMessage } = useIntl();
  if (!onBack && !onSwitchTenant && !onLoginOther) {
    return null;
  }
  const content = (
    <div className={style['mfa-leading']}>
      {onBack ? (
        <button type="button" className={style['mfa-back']} onClick={onBack}>
          <LeftOutlined />
          {formatMessage({ id: 'OidcMfaBackToChoose' })}
        </button>
      ) : null}
      {onSwitchTenant && !onBack ? (
        <button type="button" className={style['mfa-switch-tenant']} disabled={loading} onClick={onSwitchTenant}>
          <SwapOutlined />
          <span>{formatMessage({ id: 'OidcSwitchTenant' })}</span>
        </button>
      ) : null}
      {onLoginOther && !onBack ? (
        <button type="button" className={style['mfa-switch-tenant']} disabled={loading} onClick={onLoginOther}>
          <UserSwitchOutlined />
          <span>{formatMessage({ id: 'OidcLoginOtherAccount' })}</span>
        </button>
      ) : null}
    </div>
  );
  return node ? createPortal(content, node) : content;
};

/** 租户级 MFA 顶部：标题 + 要求说明 + 当前租户，替代居中大图标与标题 */
export const MfaTenantHeader = ({ tenants, currentTenantId, title }) => {
  const { formatMessage } = useIntl();
  const list = tenants?.list || [];
  const current = list.find(item => String(item.tenantId) === String(currentTenantId)) || (currentTenantId ? { tenantId: currentTenantId } : null);
  if (!current) {
    return null;
  }
  const name = tenantLabel(current);
  return (
    <div className={style['mfa-header']} role="status">
      <div className={style['mfa-header-main']}>
        <span className={style['mfa-header-icon']} aria-hidden>
          <SafetyCertificateOutlined />
        </span>
        <div className={style['mfa-header-text']}>
          <Typography.Title level={4} className={style['mfa-header-title']}>
            {title || formatMessage({ id: 'OidcMfaTitle' })}
          </Typography.Title>
          <Typography.Text type="secondary">{formatMessage({ id: 'OidcMfaTenantRequired' })}</Typography.Text>
        </div>
      </div>
      <div className={style['mfa-header-tenant']}>
        <TenantAvatar name={name} logo={current.logo} size={24} />
        <Typography.Text type="secondary">{formatMessage({ id: 'OidcCurrentTenant' })}</Typography.Text>
        <span className={style['mfa-tenant-name']} title={name}>
          {name}
        </span>
      </div>
    </div>
  );
};

const ChoiceRow = ({ item, factor, disabled, onClick }) => {
  const { formatMessage } = useIntl();
  const meta = CHOICE_META[item];
  return (
    <button type="button" className={style['mfa-choice']} disabled={disabled} onClick={onClick}>
      <span className={style['mfa-choice-icon']}>{meta.icon}</span>
      <span className={style['mfa-choice-body']}>
        <span className={style['mfa-choice-label']}>{formatMessage({ id: meta.label })}</span>
        <span className={style['mfa-choice-hint']}>{formatMessage({ id: meta.hint }, { phone: factor.phoneMasked || '', email: factor.emailMasked || '' })}</span>
      </span>
      <RightOutlined className={style['mfa-choice-arrow']} />
    </button>
  );
};

/**
 * 应用级 app_mfa 和租户级多种方式共用。只允许短信的租户仍走原来的 MfaStep。
 */
const FactorStep = ({ factor = {}, apis, submit, loading, scope, footerNode, tenants, onSwitchTenant, onLoginOther }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const endpoints = endpointsOf(apis, scope);
  const { choices, webauthnBlocked } = choiceList(factor);
  const singleCode = choices.length === 1 && (choices[0] === 'sms' || choices[0] === 'email' || choices[0] === 'totp');
  const [selected, setSelected] = useState(singleCode ? choices[0] : null);
  const [code, setCode] = useState('');
  const [wait, setWait] = useCountdown(factor.resendAfter);
  const [sending, setSending] = useState(false);
  const [otpauthUrl, setOtpauthUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [recoveryMethod, setRecoveryMethod] = useState('totp');
  const [recoveryChoice, setRecoveryChoice] = useState(!!factor.recoveryChoice);
  const [recoveryLeft, setRecoveryLeft] = useState(factor.recoveryRemaining ?? null);
  const sentRef = useRef(null);
  const [backNode, setBackNode] = useState(null);
  const bindAnchor = useCallback(node => {
    const next = node?.closest('.account-box')?.querySelector('.container-right-back') || null;
    setBackNode(prev => (prev === next ? prev : next));
  }, []);
  // 租户级：切到租户选择页；应用级：登录其他账号
  const switchTenants = scope === 'tenant' ? tenants : null;
  const showTenantSwitch = scope === 'tenant' && (switchTenants?.list || []).length > 1 && typeof onSwitchTenant === 'function';
  const showLoginOther = scope === 'app' && typeof onLoginOther === 'function';
  const showLeadingBar = showTenantSwitch || showLoginOther;
  const tenantHeader = scope === 'tenant' && !!factor.tenantId;
  const leadingProps = {
    node: backNode,
    onSwitchTenant: showTenantSwitch ? onSwitchTenant : null,
    onLoginOther: showLoginOther ? onLoginOther : null,
    loading
  };

  const sendCode = async method => {
    setSending(true);
    try {
      const result = await submit(endpoints.send, { method });
      if (result) {
        setWait(result.resendAfter || 0);
      }
      return result;
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (selected !== 'sms' && selected !== 'email') {
      return;
    }
    if (sentRef.current === selected || (factor.resendAfter || 0) > 0) {
      return;
    }
    sentRef.current = selected;
    sendCode(selected);
    // 每种验证码方式进入时发送一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const verifyCode = async (value, method) => {
    const result = await submit(endpoints.verify, { code: value, method }, { redirect: method !== 'recovery' });
    if (result?.recoveryChoice) {
      setRecoveryChoice(true);
      setRecoveryLeft(result.recoveryRemaining ?? null);
      setCode('');
      return;
    }
    if (!result) {
      setCode('');
    }
  };

  const enterAfterRecovery = async () => {
    const result = await submit(endpoints.recoveryEnter, {}, { redirect: false });
    if (result?.redirectTo) {
      window.location.assign(result.redirectTo);
    }
  };

  const rebindAfterRecovery = () => {
    const configured = factor.configured || [];
    if (configured.includes('totp')) {
      startTotp();
      return;
    }
    if (configured.includes('webauthn')) {
      runWebauthn(true);
    }
  };

  const startTotp = async () => {
    const result = await submit(endpoints.totpBegin);
    if (!result) {
      return;
    }
    setOtpauthUrl(result.otpauthUrl);
    setSecret(result.secret);
    setSelected('totp-confirm');
  };

  const openRecovery = (result, method) => {
    if (result?.recoveryCodes?.length) {
      setRecoveryCodes(result.recoveryCodes);
      setRecoveryMethod(method);
      return true;
    }
    if (result?.redirectTo) {
      window.location.assign(result.redirectTo);
    }
    return false;
  };

  const confirmTotp = async value => {
    const result = await submit(endpoints.totpConfirm, { code: value }, { redirect: false });
    if (!result) {
      setCode('');
      return;
    }
    openRecovery(result, 'totp');
  };

  const resetRecovery = async () => {
    const result = await submit(endpoints.recoveryReset, {}, { redirect: false });
    if (result?.recoveryCodes?.length) {
      setRecoveryCodes(result.recoveryCodes);
    }
  };

  const continueRecovery = async () => {
    const result = await submit(endpoints.recoveryContinue, { method: recoveryMethod }, { redirect: false });
    if (result?.redirectTo) {
      window.location.assign(result.redirectTo);
    }
  };

  const runWebauthn = async enroll => {
    try {
      const options = await submit(endpoints.webauthnOptions, { enroll });
      if (!options?.publicKey || !navigator.credentials) {
        return;
      }
      const credential = enroll
        ? await navigator.credentials.create({ publicKey: toCreationOptions(options.publicKey) })
        : await navigator.credentials.get({ publicKey: toRequestOptions(options.publicKey) });
      const result = await submit(endpoints.webauthnVerify, { enroll: options.enroll, response: credentialToJSON(credential) }, { redirect: false });
      openRecovery(result, 'webauthn');
    } catch (error) {
      if (error?.name !== 'NotAllowedError') {
        message.error(formatMessage({ id: 'OidcMfaWebauthnFailed' }));
      }
    }
  };

  if (recoveryCodes) {
    return (
      <div className={style['mfa']}>
        <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaRecoveryTitle' })}</div>
        <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaRecoveryDesc' })}</p>
        <pre className={style['mfa-recovery-codes']}>{recoveryCodes.join('\n')}</pre>
        <Flex gap={12} style={{ width: '100%', marginBottom: 8 }}>
          <Button block icon={<DownloadOutlined />} onClick={() => downloadRecoveryCodes(recoveryCodes, formatMessage)}>
            {formatMessage({ id: 'OidcMfaRecoveryDownload' })}
          </Button>
          <Button block loading={loading} onClick={resetRecovery}>
            {formatMessage({ id: 'OidcMfaRecoveryReset' })}
          </Button>
        </Flex>
        <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaRecoveryResetHint' })}</p>
        <StepFooter node={footerNode}>
          <Button type="primary" block size="large" className={style['mfa-submit']} loading={loading} onClick={continueRecovery}>
            {formatMessage({ id: 'OidcMfaRecoverySaved' })}
          </Button>
        </StepFooter>
      </div>
    );
  }

  if (recoveryChoice && !(selected === 'totp-confirm' && otpauthUrl)) {
    const configured = factor.configured || [];
    const rebindTotp = configured.includes('totp');
    const canRebind = rebindTotp || configured.includes('webauthn');
    const low = recoveryLeft !== null && recoveryLeft <= 2;
    return (
      <div className={style['mfa']}>
        <span className={classnames(style['mfa-icon'], style['mfa-icon-success'])}>
          <SafetyCertificateOutlined />
        </span>
        <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaRecoveryChoiceTitle' })}</div>
        <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaRecoveryChoiceDesc' })}</p>
        {recoveryLeft !== null && (
          <div className={classnames(style['mfa-recovery-left'], { [style['is-low']]: low })} role="status">
            {formatMessage({ id: recoveryLeft === 0 ? 'OidcMfaRecoveryNoneLeft' : 'OidcMfaRecoveryLeft' }, { count: recoveryLeft })}
          </div>
        )}
        {canRebind && (
          <button type="button" className={classnames(style['mfa-choice'], style['mfa-rebind'])} disabled={loading} onClick={rebindAfterRecovery}>
            <span className={style['mfa-choice-icon']}>{rebindTotp ? <QrcodeOutlined /> : <LaptopOutlined />}</span>
            <span className={style['mfa-choice-body']}>
              <span className={style['mfa-choice-label']}>{formatMessage({ id: rebindTotp ? 'OidcMfaRecoveryRebindTotp' : 'OidcMfaRecoveryRebindWebauthn' })}</span>
              <span className={style['mfa-choice-hint']}>{formatMessage({ id: rebindTotp ? 'OidcMfaRecoveryRebindTotpHint' : 'OidcMfaRecoveryRebindWebauthnHint' })}</span>
            </span>
            <RightOutlined className={style['mfa-choice-arrow']} />
          </button>
        )}
        <StepFooter node={footerNode}>
          <Button type="primary" block size="large" className={style['mfa-submit']} loading={loading} onClick={enterAfterRecovery}>
            {formatMessage({ id: 'OidcMfaRecoveryEnter' })}
            <ArrowRightOutlined />
          </Button>
        </StepFooter>
      </div>
    );
  }

  if (factor.unavailable || webauthnBlocked || choices.length === 0) {
    return (
      <div className={style['mfa']}>
        <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaTitle' })}</div>
        <p className={style['mfa-desc']}>{formatMessage({ id: webauthnBlocked ? 'OidcMfaWebauthnUnsupported' : 'OidcMfaUnavailable' })}</p>
      </div>
    );
  }

  if (!selected) {
    const ready = choices.filter(item => !ENROLL_CHOICES.includes(item));
    const enroll = choices.filter(item => ENROLL_CHOICES.includes(item));
    const pick = item =>
      item === 'totp-enroll' ? startTotp() : item === 'webauthn' || item === 'webauthn-enroll' ? runWebauthn(item === 'webauthn-enroll') : setSelected(item);
    const renderGroup = (list, titleId) =>
      list.length > 0 && (
        <div className={style['mfa-choice-group']}>
          {ready.length > 0 && enroll.length > 0 && <div className={style['mfa-choice-group-title']}>{formatMessage({ id: titleId })}</div>}
          {list.map(item => (
            <ChoiceRow key={item} item={item} factor={factor} disabled={loading} onClick={() => pick(item)} />
          ))}
        </div>
      );
    return (
      <div className={classnames(style['mfa'], style['mfa-choose'])}>
        {showLeadingBar ? <span ref={bindAnchor} hidden /> : null}
        {showLeadingBar ? <StepLeading {...leadingProps} /> : null}
        {tenantHeader ? (
          <>
            <MfaTenantHeader tenants={switchTenants} currentTenantId={factor.tenantId} />
            <div className={style['mfa-section-label']}>{formatMessage({ id: 'OidcMfaChoose' })}</div>
          </>
        ) : (
          <>
            <span className={style['mfa-icon']}>
              <SafetyCertificateOutlined />
            </span>
            <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaTitle' })}</div>
            <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaChoose' })}</p>
          </>
        )}
        <div className={style['mfa-choices']}>
          {renderGroup(ready, 'OidcMfaGroupReady')}
          {renderGroup(enroll, 'OidcMfaGroupEnroll')}
        </div>
        {(factor.recoveryRemaining || 0) > 0 && (
          <Button type="link" className={style['mfa-recovery-link']} onClick={() => setSelected('recovery')}>
            {formatMessage({ id: 'OidcMfaUseRecovery' })}
          </Button>
        )}
      </div>
    );
  }

  if (selected === 'totp-confirm' && otpauthUrl) {
    return (
      <div className={style['mfa']}>
        <span ref={bindAnchor} hidden />
        <StepLeading
          {...leadingProps}
          onBack={() => {
            setCode('');
            setOtpauthUrl('');
            setSecret('');
            setSelected(null);
          }}
        />
        <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaEnrollTotp' })}</div>
        <p className={style['mfa-desc']}>{formatMessage({ id: 'OidcMfaEnrollTotpDesc' })}</p>
        <QRCode value={otpauthUrl} />
        <Typography.Paragraph copyable style={{ marginTop: 12 }}>
          {secret}
        </Typography.Paragraph>
        <Input.OTP
          className={style['mfa-otp']}
          length={CODE_LENGTH}
          value={code}
          onChange={value => {
            setCode(value);
            if (value.length === CODE_LENGTH) {
              confirmTotp(value);
            }
          }}
        />
        <StepFooter node={footerNode}>
          <Button
            type="primary"
            block
            size="large"
            className={style['mfa-submit']}
            loading={loading}
            disabled={code.length !== CODE_LENGTH}
            onClick={() => confirmTotp(code)}
          >
            {formatMessage({ id: 'OidcMfaVerify' })}
            <ArrowRightOutlined />
          </Button>
        </StepFooter>
      </div>
    );
  }

  const method = selected === 'recovery' ? 'recovery' : selected;
  const target = method === 'email' ? factor.emailMasked : factor.phoneMasked;
  const canGoBack = choices.length > 1 || method === 'recovery';
  const needLeading = canGoBack || showLeadingBar;
  return (
    <div className={style['mfa']}>
      {needLeading ? <span ref={bindAnchor} hidden /> : null}
      {needLeading ? (
        <StepLeading
          {...leadingProps}
          onBack={
            canGoBack
              ? () => {
                  sentRef.current = null;
                  setCode('');
                  setSelected(method === 'recovery' && singleCode ? choices[0] : null);
                }
              : null
          }
        />
      ) : null}
      {tenantHeader ? (
        <MfaTenantHeader tenants={switchTenants} currentTenantId={factor.tenantId} />
      ) : (
        <div className={style['mfa-title']}>{formatMessage({ id: 'OidcMfaTitle' })}</div>
      )}
      <p className={style['mfa-desc']}>
        {method === 'sms' || method === 'email'
          ? formatMessage({ id: method === 'email' ? 'OidcMfaEmailSent' : 'OidcMfaCodeSent' }, { length: CODE_LENGTH, phone: target, email: target })
          : formatMessage({ id: method === 'recovery' ? 'OidcMfaRecoveryHint' : 'OidcMfaTotpHint' })}
      </p>
      {method === 'recovery' ? (
        <Input value={code} onChange={event => setCode(event.target.value)} placeholder="xxxx-xxxx" style={{ marginBottom: 16 }} />
      ) : (
        <Input.OTP
          className={style['mfa-otp']}
          length={CODE_LENGTH}
          value={code}
          onChange={value => {
            setCode(value);
            if (value.length === CODE_LENGTH && !loading) {
              verifyCode(value, method);
            }
          }}
        />
      )}
      {(method === 'sms' || method === 'email') && (
        <div className={style['mfa-resend']}>
          {wait > 0 ? (
            <span>{wait}s</span>
          ) : (
            <Button type="link" size="small" loading={sending} onClick={() => sendCode(method)}>
              {formatMessage({ id: 'OidcMfaResend' })}
            </Button>
          )}
        </div>
      )}
      {(method === 'totp' || method === 'webauthn') && (factor.recoveryRemaining || 0) > 0 && (
        <Button type="link" onClick={() => setSelected('recovery')}>
          {formatMessage({ id: 'OidcMfaUseRecovery' })}
        </Button>
      )}
      <StepFooter node={footerNode}>
        <Button
          type="primary"
          block
          size="large"
          className={style['mfa-submit']}
          loading={loading}
          disabled={!code}
          onClick={() => verifyCode(code, method)}
        >
          {formatMessage({ id: 'OidcMfaVerify' })}
          <ArrowRightOutlined />
        </Button>
      </StepFooter>
    </div>
  );
};

export default FactorStep;
