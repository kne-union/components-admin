import { useEffect, useRef, useState } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Fetch from '@kne/react-fetch';
import { setToken } from '@kne/token-storage';
import { Spin, Typography } from 'antd';
import withLocale from '../withLocale';
import { isShortThirdLoginRedirect, resolveReturnTo } from '../../Oidc/thirdLoginStore';
import { withPublicUrl } from '../../../utils/publicUrl';
import { usePlatformShell, ThirdLoginLoading, ThirdLoginError, ThirdLoginPanel } from './shared';
import OidcThirdLoginContinue from './OidcThirdLoginContinue';
import { readErrorMessage, settleThirdLogin } from './finishOidcThirdLogin';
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

const requestJson = async (ajax, api, { uid, data } = {}) => {
  const { data: resData } = await ajax(Object.assign({}, api, uid ? { urlParams: { uid } } : {}, { data: data || {}, showError: false }));
  if (resData.code !== 0) {
    throw new Error(resData.msg || resData.message || 'request failed');
  }
  return resData.data;
};

const OidcThirdLoginResult = ({ oidc, ajax, apis, platform, params, urlCode }) => {
  const navigate = useNavigate();
  const { formatMessage, title, logo } = usePlatformShell(platform);
  const startedRef = useRef(false);
  const [failed, setFailed] = useState('');
  const [interactionUid, setInteractionUid] = useState('');

  const retry = () => {
    const next = new URL(withPublicUrl('/third-login'), window.location.origin);
    next.searchParams.set('platform', platform);
    next.searchParams.set('tenantId', params.tenantId);
    if (params.targetId) {
      next.searchParams.set('targetId', params.targetId);
    }
    if (params.bindToken) {
      next.searchParams.set('bindToken', params.bindToken);
    }
    const returnTo =
      oidc.getPendingReturnTo() || resolveReturnTo(isShortThirdLoginRedirect(params.redirect) ? null : params.redirect, withPublicUrl('/tenant'));
    if (returnTo) {
      next.searchParams.set('redirect', returnTo);
    }
    window.location.assign(next.toString());
  };

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    (async () => {
      try {
        let redirect = params.redirect;
        if (isShortThirdLoginRedirect(redirect)) {
          redirect = (await requestJson(ajax, apis.oidc.interaction.thirdLoginRedirect, { data: { code: redirect } })).redirect;
        }
        const uid = oidc.thirdLogin.resolveUid({ redirect, platform, tenantId: params.tenantId });
        if (!uid) {
          throw new Error(formatMessage({ id: 'ThirdLoginSessionLost' }));
        }
        let code = urlCode;
        if (platform === 'dingtalk') {
          const ding = await import('./dingTalkCode').then(({ default: dingTalkCode }) =>
            dingTalkCode({
              corpId: decodeURIComponent(params.corpId),
              clientId: decodeURIComponent(params.clientId)
            })
          );
          code = ding.code;
        }
        const completed = await requestJson(ajax, apis.oidc.interaction.thirdLoginComplete, {
          uid,
          data: Object.assign({}, params, redirect ? { redirect } : {}, code ? { code } : {})
        });
        if (!oidc.canFetchAuthorization()) {
          window.location.assign(completed.redirectTo);
          return;
        }
        const next = await settleThirdLogin({ oidc, step: await oidc.continueAuthorization(completed.redirectTo), navigate });
        if (next.type === 'interaction') {
          setInteractionUid(next.uid);
        }
      } catch (e) {
        console.error(e);
        setFailed(readErrorMessage(e) || formatMessage({ id: 'ThirdLoginAuthFailed' }));
      }
    })();
    // 回调参数在本次打开期间不变
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (interactionUid) {
    return <OidcThirdLoginContinue platform={platform} uid={interactionUid} onRetry={platform === 'beisen' ? null : retry} />;
  }
  if (failed) {
    return (
      <ThirdLoginError
        title={title}
        logo={logo}
        message={failed}
        tip={formatMessage({ id: 'ContactAdmin' })}
        {...(platform === 'beisen' ? {} : { actionText: formatMessage({ id: 'ThirdLoginRetry' }), onAction: retry })}
      />
    );
  }
  return <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginResultProcessing' })} />;
};

const ThirdLoginResult = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { ajax, apis, oidc } = usePreset();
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

  if (useOidc) {
    return <OidcThirdLoginResult oidc={oidc} ajax={ajax} apis={apis} platform={platform} params={others} urlCode={urlCode} />;
  }

  const loading = <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginResultProcessing' })} />;
  const error = error => (
    <ThirdLoginError
      title={title}
      logo={logo}
      message={error || formatMessage({ id: 'ThirdLoginAuthFailed' })}
      tip={formatMessage({ id: 'ContactAdmin' })}
    />
  );

  if (platform === 'dingtalk') {
    return (
      <Fetch
        data={others}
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
        render={({ data }) => (
          <Fetch
            {...Object.assign({}, apis.tenant.thirdLoginResult, { data: Object.assign({}, others, { code: data.code }) })}
            loading={loading}
            error={error}
            render={({ data: result }) => <ThirdLoginResultContent data={result} />}
          />
        )}
      />
    );
  }

  return (
    <Fetch
      {...Object.assign({}, apis.tenant.thirdLoginResult, { data: Object.assign({}, others, urlCode ? { code: urlCode } : {}) })}
      loading={loading}
      error={error}
      render={({ data }) => <ThirdLoginResultContent data={data} />}
    />
  );
});

export default withLocale(ThirdLoginResult);
