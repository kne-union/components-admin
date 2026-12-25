import { useEffect } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useSearchParams } from 'react-router-dom';
import Fetch from '@kne/react-fetch';
import { setToken } from '@kne/token-storage';
import { Spin, Typography } from 'antd';
import withLocale from '../withLocale';
import { isShortThirdLoginRedirect, resolveReturnTo } from '../../Oidc/thirdLoginStore';
import { withPublicUrl } from '../../../utils/publicUrl';
import { usePlatformShell, ThirdLoginLoading, ThirdLoginError, ThirdLoginPanel } from './shared';
import style from './style.module.scss';

const nameInitial = name => {
  const text = String(name || '').trim();
  return text ? text.charAt(0).toUpperCase() : '?';
};

const ThirdLoginResultContent = createWithRemoteLoader({
  modules: ['components-core:Image']
})(({ remoteModules, data }) => {
  const [Image] = remoteModules;
  const platform = data?.platform;
  const { formatMessage, title, logo } = usePlatformShell(platform);
  const token = data?.token;
  const redirectUrl = data?.redirectUrl;

  useEffect(() => {
    if (!token) {
      return;
    }
    setToken('X-Third-Login-Token', token);
    if (redirectUrl) {
      window.location.href = withPublicUrl(decodeURIComponent(redirectUrl));
    }
  }, [token, redirectUrl]);

  if (!token) {
    return (
      <ThirdLoginError
        title={title}
        logo={logo}
        message={formatMessage({ id: 'ThirdLoginAuthFailed' })}
        tip={formatMessage({ id: 'ContactAdmin' })}
      />
    );
  }

  return (
    <ThirdLoginPanel title={title} logo={logo}>
      <div className={style.brand}>
        {data?.avatar ? (
          <span className={style.logoWrap}>
            <Image.Avatar id={data.avatar} size={72} alt={data.name} />
          </span>
        ) : (
          <span className={style.logoFallback} aria-hidden>
            {nameInitial(data?.name)}
          </span>
        )}
        {data?.name ? (
          <Typography.Title level={3} className={style.companyName}>
            {data.name}
          </Typography.Title>
        ) : null}
        {(data?.email || data?.phone) && (
          <div className={style.userMeta}>
            {data.email ? <p className={style.userMetaItem}>{data.email}</p> : null}
            {data.phone ? <p className={style.userMetaItem}>{data.phone}</p> : null}
          </div>
        )}
      </div>
      <div className={style.status}>
        {redirectUrl ? (
          <>
            <Spin size="large" />
            <p className={style.statusTip}>{formatMessage({ id: 'ThirdLoginAuthSuccess' })}</p>
          </>
        ) : (
          <p className={style.statusTip}>{formatMessage({ id: 'ThirdLoginAuthSuccess' })}</p>
        )}
      </div>
    </ThirdLoginPanel>
  );
});

const OidcThirdLoginRedirect = ({ url, children }) => {
  useEffect(() => {
    window.location.assign(url);
  }, [url]);
  return children;
};

const ThirdLoginResult = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { apis, oidc } = usePreset();
  const useOidc = !!oidc?.config?.thirdLogin;
  const [searchParams] = useSearchParams();
  const params = Object.fromEntries(searchParams.entries());
  // message 为中间页状态文案，不参与业务接口；钉钉 URL 上的 code 为状态码（如 200），真实 auth code 由 JSAPI 获取
  const { message: _message, code: urlCode, ...others } = params;
  const platform = searchParams.get('platform');
  const { formatMessage, title, logo } = usePlatformShell(platform);

  if (!platform || !others.tenantId) {
    return (
      <ThirdLoginError
        title={title}
        logo={logo}
        message={formatMessage({ id: 'ThirdLoginParamsMissing' })}
        tip={formatMessage({ id: 'ContactAdmin' })}
      />
    );
  }

  const loading = <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginResultProcessing' })} />;
  const retry = () =>
    oidc.loginWithThirdLogin({
      platform,
      tenantId: others.tenantId,
      targetId: others.targetId,
      bindToken: others.bindToken,
      returnTo: oidc.getPendingReturnTo() || resolveReturnTo(isShortThirdLoginRedirect(others.redirect) ? null : others.redirect, withPublicUrl('/tenant'))
    });
  const error = error => (
    <ThirdLoginError
      title={title}
      logo={logo}
      message={error || formatMessage({ id: 'ThirdLoginAuthFailed' })}
      tip={formatMessage({ id: 'ContactAdmin' })}
      {...(useOidc && platform !== 'beisen' ? { actionText: formatMessage({ id: 'ThirdLoginRetry' }), onAction: retry } : {})}
    />
  );

  const continueWithRedirect = redirect => {
    const callback = Object.assign({}, others, redirect ? { redirect } : {});
    const uid = useOidc ? oidc.thirdLogin.resolveUid({ redirect: callback.redirect, platform, tenantId: callback.tenantId }) : null;

    // 找不到对应的登录会话（会话存储被清、回调链接被重复打开）：code 已无法使用，只能重新发起
    if (useOidc && !uid) {
      return error(formatMessage({ id: 'ThirdLoginSessionLost' }));
    }

    const renderOidcResult = props => (
      <Fetch
        {...Object.assign({}, apis.oidc.interaction.thirdLoginComplete, { showError: false })}
        urlParams={{ uid }}
        data={props}
        loading={loading}
        error={error}
        render={({ data }) => <OidcThirdLoginRedirect url={data.redirectTo}>{loading}</OidcThirdLoginRedirect>}
      />
    );

    const renderLegacyResult = props => (
      <Fetch
        {...Object.assign({}, apis.tenant.thirdLoginResult, {
          data: Object.assign({}, props)
        })}
        loading={loading}
        error={error}
        render={({ data }) => <ThirdLoginResultContent data={data} />}
      />
    );

    const renderResult = useOidc ? renderOidcResult : renderLegacyResult;

    if (platform === 'dingtalk') {
      return (
        <Fetch
          data={callback}
          loader={({ data }) => {
            return import('./dingTalkCode').then(({ default: dingTalkCode }) => {
              return dingTalkCode({
                corpId: decodeURIComponent(data.corpId),
                clientId: decodeURIComponent(data.clientId)
              });
            });
          }}
          loading={loading}
          error={error}
          render={({ data }) => {
            return renderResult(Object.assign({}, callback, { code: data.code }));
          }}
        />
      );
    }

    // 企业微信等：URL 上的 code 即为 OAuth auth code，需传给业务接口
    return renderResult(Object.assign({}, callback, urlCode ? { code: urlCode } : {}));
  };

  if (useOidc && isShortThirdLoginRedirect(others.redirect)) {
    return (
      <Fetch
        {...Object.assign({}, apis.oidc.interaction.thirdLoginRedirect, { showError: false })}
        data={{ code: others.redirect }}
        loading={loading}
        error={error}
        render={({ data }) => continueWithRedirect(data.redirect)}
      />
    );
  }

  return continueWithRedirect(others.redirect);
});

export default withLocale(ThirdLoginResult);
