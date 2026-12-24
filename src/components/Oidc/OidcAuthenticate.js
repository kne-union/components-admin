import { useEffect, useState } from 'react';
import { Spin } from 'antd';
import { useIntl } from '@kne/react-intl';
import LoginIllustration from '@components/LoginIllustration';
import LoginOuterContainer from '../Account/LoginOuterContainer';
import { Layout } from '../Account/Account';
import { FailedIcon } from './CallbackIcons';
import ResultPanel from './ResultPanel';
import withOidcClient from './withOidcClient';
import withLocale from './withLocale';
import style from './style.module.scss';

const defaultLeftInner = <LoginIllustration type="workforce" />;

const AUTH_ERROR_TITLES = { tenantSelect: 'OidcTenantSelectFailed', unauthorized: 'OidcUnauthorized' };

const OidcAuthenticate = withOidcClient(
  withLocale(({ client, loginParams, systemName, systemLogo, loginLeftInner = defaultLeftInner, children }) => {
    const { formatMessage } = useIntl();
    const [authenticated, setAuthenticated] = useState(() => client.isAuthenticated());
    const [authError, setAuthError] = useState(() => client.getAuthError?.() || null);

    useEffect(
      () =>
        client.subscribe(() => {
          setAuthenticated(client.isAuthenticated());
          setAuthError(client.getAuthError?.() || null);
        }),
      [client]
    );

    useEffect(() => {
      if (!authenticated) {
        client.login(loginParams);
      }
      // loginParams 通常是内联对象，只在登录态变化时触发跳转
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authenticated, client]);

    // 重新授权后仍被拒（403）：在登录页布局里展示，返回登录可换账号
    if (authError) {
      return (
        <Layout>
          <LoginOuterContainer title={systemName} logo={systemLogo} leftInner={loginLeftInner}>
            <ResultPanel
              icon={<FailedIcon />}
              danger
              title={formatMessage({ id: AUTH_ERROR_TITLES[authError.action] || 'OidcStepUpFailed' })}
              description={
                <>
                  {authError.message && <div>{authError.message}</div>}
                  <div>{formatMessage({ id: authError.action === 'unauthorized' ? 'OidcUnauthorizedDesc' : 'OidcStepUpFailedDesc' })}</div>
                </>
              }
              actionText={formatMessage({ id: 'OidcBackToLogin' })}
              onAction={() => client.restartLogin({ returnTo: `${window.location.pathname}${window.location.search}` })}
            />
          </LoginOuterContainer>
        </Layout>
      );
    }

    if (!authenticated) {
      return (
        <div className={style['full-loading']}>
          <Spin size="large" tip={formatMessage({ id: 'OidcRedirecting' })}>
            <div className={style['full-loading-placeholder']} />
          </Spin>
        </div>
      );
    }

    return typeof children === 'function' ? children({ client }) : children;
  })
);

export default OidcAuthenticate;
