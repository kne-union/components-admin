import { useEffect, useRef, useState } from 'react';
import Fetch from '@kne/react-fetch';
import { useSearchParams } from 'react-router-dom';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { Spin, Typography } from 'antd';
import { removeToken } from '@kne/token-storage';
import withLocale from '../withLocale';
import { resolveReturnTo } from '../../Oidc/thirdLoginStore';
import { withPublicUrl } from '../../../utils/publicUrl';
import { usePlatformShell, ThirdLoginLoading, ThirdLoginError, ThirdLoginPanel } from './shared';
import style from './style.module.scss';

const companyInitial = name => {
  const text = String(name || '').trim();
  return text ? text.charAt(0).toUpperCase() : '?';
};

const ThirdLoginContent = createWithRemoteLoader({
  modules: ['components-core:Image']
})(({ remoteModules, data, platform }) => {
  const [Image] = remoteModules;
  const { formatMessage, title, logo } = usePlatformShell(platform);
  const redirectUrl = data?.redirectUrl;

  useEffect(() => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }, [redirectUrl]);

  return (
    <ThirdLoginPanel title={title} logo={logo}>
      <div className={style.brand}>
        {data?.logo ? (
          <span className={style.logoWrap}>
            <Image.Avatar id={data.logo} size={72} alt={data.companyName} />
          </span>
        ) : (
          <span className={style.logoFallback} aria-hidden>
            {companyInitial(data?.companyName)}
          </span>
        )}
        {data?.companyName ? (
          <Typography.Title level={3} className={style.companyName}>
            {data.companyName}
          </Typography.Title>
        ) : null}
        <Typography.Paragraph className={style.subtitle}>{formatMessage({ id: 'ThirdLoginSubtitle' })}</Typography.Paragraph>
      </div>
      <div className={style.status}>
        {redirectUrl ? (
          <>
            <Spin size="large" />
            <p className={style.statusTip}>{formatMessage({ id: 'ThirdLoginAuthenticating' })}</p>
          </>
        ) : null}
      </div>
    </ThirdLoginPanel>
  );
});

/** 北森签名参数原样交给服务端核实，入口自身的参数不混入 */
const getBeisenParams = searchParams => {
  const { platform, tenantId, redirect, bindToken, targetId, ...params } = Object.fromEntries(searchParams.entries());
  return params;
};

const OidcThirdLogin = ({ oidc, platform, tenantId, searchParams }) => {
  const { formatMessage, title, logo } = usePlatformShell(platform);
  const startedRef = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    // 服务端优先识别旧令牌，不清掉会继续使用上一次的身份
    removeToken('X-Third-Login-Token');
    oidc.loginWithThirdLogin({
      platform,
      tenantId,
      targetId: searchParams.get('targetId') || undefined,
      bindToken: searchParams.get('bindToken') || undefined,
      params: platform === 'beisen' ? getBeisenParams(searchParams) : undefined,
      returnTo: resolveReturnTo(searchParams.get('redirect'), withPublicUrl('/tenant'))
    }).catch(e => {
      console.error(e);
      setFailed(true);
    });
  }, [oidc, platform, tenantId, searchParams]);

  if (failed) {
    return <ThirdLoginError title={title} logo={logo} message={formatMessage({ id: 'ThirdLoginAuthFailed' })} tip={formatMessage({ id: 'ContactAdmin' })} />;
  }

  return <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginAuthenticating' })} />;
};

const ThirdLogin = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { apis, oidc } = usePreset();
  const useOidc = !!oidc?.config?.thirdLogin;
  const [searchParams] = useSearchParams();
  const platform = searchParams.get('platform');
  const tenantId = searchParams.get('tenantId');
  const redirect = searchParams.get('redirect');
  const bindToken = searchParams.get('bindToken');
  const targetId = searchParams.get('targetId');
  const queryString = searchParams.toString();
  const { formatMessage, title, logo } = usePlatformShell(platform);

  // 北森免登：入口 URL 已带 userId/timestamp/sign，直接跳结果页换票，不请求 auth_url
  useEffect(() => {
    if (useOidc || platform !== 'beisen' || !tenantId) {
      return;
    }
    window.location.href = `${withPublicUrl('/third-login-result')}${queryString ? `?${queryString}` : ''}`;
  }, [useOidc, platform, tenantId, queryString]);

  if (!platform || !tenantId) {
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
    return <OidcThirdLogin oidc={oidc} platform={platform} tenantId={tenantId} searchParams={searchParams} />;
  }

  if (platform === 'beisen') {
    return <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginAuthenticating' })} />;
  }

  return (
    <Fetch
      {...Object.assign({}, apis.tenant.thirdLogin, {
        data: Object.assign(
          { platform, tenantId, redirect },
          bindToken ? { bindToken } : {},
          targetId ? { targetId } : {}
        )
      })}
      loading={<ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'FetchingTenantInfo' })} />}
      error={error => (
        <ThirdLoginError
          title={title}
          logo={logo}
          message={error || formatMessage({ id: 'ThirdLoginAuthFailed' })}
          tip={formatMessage({ id: 'ContactAdmin' })}
        />
      )}
      render={({ data }) => <ThirdLoginContent data={data} platform={platform} />}
    />
  );
});

export default withLocale(ThirdLogin);
