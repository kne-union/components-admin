import { useRef } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Fetch from '@kne/react-fetch';
import { Button, Result, Space, Spin } from 'antd';
import { useIntl } from '@kne/react-intl';
import merge from 'lodash/merge';
import withLocale from './withLocale';
import style from './style.module.scss';

const AUTH_PENDING_CODES = new Set([401, 40301, 40302, 40303]);

const CheckAccountIsInit = ({ data, baseUrl, children }) => {
  const location = useLocation();
  if (data.userInfo.status === 1) {
    return (
      <Navigate
        to={`${baseUrl || ''}/modify/${encodeURIComponent(data.userInfo.email)}?referer=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  return children;
};

export const CustomUserInfo = createWithRemoteLoader({
  modules: ['components-core:Global@SetGlobal']
})(({ remoteModules, cache, baseUrl, children, api, ...props }) => {
  const [SetGlobal] = remoteModules;
  return (
    <Fetch
      cache={cache}
      {...merge({}, api, props)}
      render={({ data, reload }) => {
        return (
          <CheckAccountIsInit baseUrl={baseUrl} data={data}>
            <SetGlobal globalKey="userInfo" value={{ value: data.userInfo, reload }} needReady>
              {children}
            </SetGlobal>
          </CheckAccountIsInit>
        );
      }}
    />
  );
});

export const UserInfo = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, ...props }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  return <CustomUserInfo {...props} api={apis.user.getUserInfo} cache="user-info" />;
});

export const SuperAdminInfo = createWithRemoteLoader({
  modules: ['components-core:Global@SetGlobal', 'components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, children }) => {
    const [SetGlobal, usePreset] = remoteModules;
    const { apis, oidc } = usePreset();
    const { formatMessage } = useIntl();
    const navigate = useNavigate();
    const pendingAuthRef = useRef(false);

    return (
      <Fetch
        cache="super-admin-info"
        {...Object.assign({}, apis.admin.getSuperAdminInfo, { showError: false })}
        onRequestError={errors => {
          pendingAuthRef.current = AUTH_PENDING_CODES.has(Number(errors?.[0]?.responseData?.code));
        }}
        error={msg => {
          if (pendingAuthRef.current) {
            return (
              <div className={style['super-admin-error']}>
                <Spin size="large" />
              </div>
            );
          }
          return (
            <div className={style['super-admin-error']}>
              <Result
                status="403"
                title={formatMessage({ id: 'SuperAdminForbiddenTitle' })}
                subTitle={msg || formatMessage({ id: 'SuperAdminForbiddenDesc' })}
                extra={
                  <Space wrap>
                    <Button type="primary" onClick={() => navigate('/')}>
                      {formatMessage({ id: 'SuperAdminBackHome' })}
                    </Button>
                    {oidc?.restartLogin ? (
                      <Button
                        onClick={() => {
                          oidc.restartLogin({
                            returnTo: `${window.location.pathname}${window.location.search}`
                          });
                        }}
                      >
                        {formatMessage({ id: 'SuperAdminRelogin' })}
                      </Button>
                    ) : null}
                  </Space>
                }
              />
            </div>
          );
        }}
        render={({ data, reload }) => {
          return (
            <SetGlobal globalKey="userInfo" value={{ value: data.userInfo, setting: Object.assign({}, data.setting), reload }} needReady>
              {children}
            </SetGlobal>
          );
        }}
      />
    );
  })
);
