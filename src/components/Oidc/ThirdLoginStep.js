import { useEffect, useRef, useState } from 'react';
import { Button, Flex, Spin } from 'antd';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { FailedIcon, ExpiredIcon } from './CallbackIcons';
import ResultPanel from './ResultPanel';
import { formatSyncSourceLabel } from '../Tenant/syncSourceLabels';
import style from './style.module.scss';

/** 只有在渠道自己的客户端里才自动跳转授权，外部浏览器跳过去会停在渠道的提示页 */
const PLATFORM_UA = {
  wecom: /wxwork/i,
  dingtalk: /dingtalk/i
};

export const isInPlatformApp = platform => !!PLATFORM_UA[platform]?.test(window.navigator.userAgent);

const Loading = () => {
  const { formatMessage } = useIntl();
  return (
    <div className={style['callback-loading']}>
      <Spin size="large" tip={formatMessage({ id: 'OidcThirdLoginProcessing' })} />
    </div>
  );
};

const Redirect = ({ url, onBefore }) => {
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || !url) {
      return;
    }
    startedRef.current = true;
    onBefore && onBefore();
    window.location.assign(url);
  }, [url, onBefore]);
  return <Loading />;
};

const useAccountLogin = oidc => () => {
  const returnTo = oidc.getPendingReturnTo() || '/';
  oidc.thirdLogin.clear();
  oidc.restartLogin({ returnTo });
};

const AccountLoginButton = ({ oidc }) => {
  const { formatMessage } = useIntl();
  const accountLogin = useAccountLogin(oidc);
  return (
    <Button type="link" onClick={accountLogin}>
      {formatMessage({ id: 'OidcUseAccountLogin' })}
    </Button>
  );
};

/** 没有可用的渠道凭据：企微 / 钉钉可重新发起，北森只能从北森进入 */
export const ThirdLoginEntry = ({ oidc, channel, title, description }) => {
  const { formatMessage } = useIntl();
  const { platform } = channel;
  const platformName = formatSyncSourceLabel(platform, formatMessage, platform);
  const isBeisen = platform === 'beisen';
  const auto = !title && isInPlatformApp(platform);
  const startedRef = useRef(false);
  const start = () => oidc.loginWithThirdLogin(Object.assign({}, channel, { returnTo: oidc.getPendingReturnTo() }));

  useEffect(() => {
    if (!auto || startedRef.current) {
      return;
    }
    startedRef.current = true;
    start();
    // 只在进入时自动发起一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  if (auto) {
    return <Loading />;
  }
  return (
    <Flex vertical gap={8}>
      <ResultPanel
        icon={title ? <FailedIcon /> : <ExpiredIcon />}
        danger={!!title}
        title={title || formatMessage({ id: 'OidcThirdLoginExpired' })}
        description={
          description || formatMessage({ id: isBeisen ? 'OidcThirdLoginReenter' : 'OidcThirdLoginExpiredDesc' }, { platform: platformName })
        }
        actionText={isBeisen ? null : formatMessage({ id: 'OidcThirdLoginRetry' }, { platform: platformName })}
        onAction={start}
      />
      <AccountLoginButton oidc={oidc} />
    </Flex>
  );
};

/** 授权请求带 login_provider 时的登录步骤：不展示密码表单，由渠道核实身份 */
const ThirdLoginStep = ({ data, apis, uid, oidc }) => {
  const { formatMessage } = useIntl();
  const { loginProvider: platform, tenantId } = data.params;
  const platformName = formatSyncSourceLabel(platform, formatMessage, platform);
  const target = { platform, tenantId };
  const store = oidc.thirdLogin;
  const isBeisen = platform === 'beisen';
  const [handoff] = useState(() => store.getHandoff(target));
  const remembered = store.getChannel();
  const channel = remembered?.platform === platform && String(remembered.tenantId) === String(tenantId) ? remembered : target;

  // 签名与绑定 token 只用一次，读到内存后立即从存储里删除
  useEffect(() => {
    store.clearHandoff();
  }, [store]);

  if (isBeisen && !handoff?.params) {
    return <ThirdLoginEntry oidc={oidc} channel={channel} />;
  }

  const bindToken = handoff?.bindToken ? { bindToken: handoff.bindToken } : {};
  return (
    <Fetch
      {...Object.assign({}, isBeisen ? apis.thirdLoginComplete : apis.thirdLoginStart, { showError: false })}
      urlParams={{ uid }}
      data={isBeisen ? Object.assign({}, handoff.params, bindToken) : bindToken}
      loading={<Loading />}
      error={error => (
        <ThirdLoginEntry
          oidc={oidc}
          channel={channel}
          title={formatMessage({ id: 'OidcThirdLoginFailed' })}
          description={
            <>
              {typeof error === 'string' && error ? <div>{error}</div> : null}
              <div>
                {formatMessage(
                  { id: isBeisen ? 'OidcThirdLoginReenter' : 'OidcThirdLoginFailedDesc' },
                  { platform: platformName }
                )}
              </div>
            </>
          }
        />
      )}
      render={({ data: result }) =>
        isBeisen ? (
          <Redirect url={result.redirectTo} />
        ) : (
          <Redirect url={result.redirectUrl} onBefore={() => store.setPending({ platform, tenantId, uid })} />
        )
      }
    />
  );
};

export default ThirdLoginStep;
