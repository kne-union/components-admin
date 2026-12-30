import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useSearchParams } from 'react-router-dom';
import classnames from 'classnames';
import merge from 'lodash/merge';
import LoginIllustration from '@components/LoginIllustration';
import { Provider } from './context';
import Login from './Login';
import Register from './Register';
import Forget from './Forget';
import ResetPassword from './ResetPassword';
import Modify from './Modify';
import SsoConfig from './SsoConfig';
import style from './style.module.scss';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import { appendAccountQuery, pickAccountQuery, resolveAccountLanguage, writeStoredLanguage } from '../accountQuery';
import { persistJoinInviteFromLocation } from '../joinInvite';

const defaultLeftInner = <LoginIllustration type="workforce" />;

export const Layout = ({ children }) => {
  return (
    <div className={classnames(style['layout-row'], 'account-layout')}>
      <div className={style['layout-inner']}>
        <div className={style['layout-inner-wrapper']}>{children || <Outlet />}</div>
      </div>
    </div>
  );
};

const AccountLocaleSync = createWithRemoteLoader({
  modules: ['components-core:Global@useGlobalContext']
})(({ remoteModules }) => {
  const [useGlobalContext] = remoteModules;
  const { setGlobal } = useGlobalContext('locale');
  const [searchParams] = useSearchParams();
  const language = resolveAccountLanguage(searchParams);

  useEffect(() => {
    if (!language) {
      return;
    }
    writeStoredLanguage(language);
    setGlobal(language);
  }, [language, setGlobal]);

  return null;
});

const AccountInner = ({ className, ...p }) => {
  const { formatMessage } = useIntl();
  const [searchParams] = useSearchParams();
  persistJoinInviteFromLocation();
  const accountQuery = pickAccountQuery(searchParams);
  const { baseUrl, ...props } = merge(
    {},
    {
      baseUrl: '',
      accountType: 'email',
      systemLogo: null,
      allowLanguageSwitch: true,
      systemName: formatMessage({ id: 'SystemName' }),
      loginTitle: formatMessage({ id: 'Login' }),
      registerTitle: formatMessage({ id: 'Register' }),
      loginLeftInner: defaultLeftInner,
      loginPath: 'login',
      registerPath: 'register',
      forgetPath: 'forget',
      resetPasswordPath: 'reset-password',
      modifyPath: 'modify',
      isTenant: false,
      storeKeys: {
        token: 'X-User-Token'
      }
    },
    p
  );

  const loginUrl = appendAccountQuery(`${baseUrl}/${props.loginPath}`, accountQuery);
  const registerUrl = appendAccountQuery(`${baseUrl}/${props.registerPath}`, accountQuery);
  const forgetUrl = appendAccountQuery(`${baseUrl}/${props.forgetPath}`, accountQuery);

  // sso、registerGuide 直接取原始属性：lodash/merge 会深拷贝 sso.client 与 React 元素
  return (
    <SsoConfig sso={p.sso}>
      {sso => {
        // central 子项目的密码由主项目管理，本地注册 / 找回 / 修改密码页不可用
        const passwordPage = element => (sso.enabled && sso.mode !== 'standalone' ? <Navigate to={loginUrl} replace /> : element);
        return (
          <Provider
            value={{
              baseUrl,
              ...props,
              sso,
              registerGuide: p.registerGuide,
              loginUrl,
              registerUrl,
              forgetUrl
            }}>
            <AccountLocaleSync />
            <div className={className}>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Navigate to={loginUrl} replace />} />
                  <Route path={props.loginPath} element={<Login />} />
                  <Route path={props.registerPath} element={passwordPage(<Register />)} />
                  <Route path={props.forgetPath} element={passwordPage(<Forget />)} />
                  <Route path={`${props.resetPasswordPath}/:token`} element={passwordPage(<ResetPassword />)} />
                  <Route path={`${props.modifyPath}/:account`} element={passwordPage(<Modify />)} />
                </Route>
              </Routes>
            </div>
          </Provider>
        );
      }}
    </SsoConfig>
  );
};

export default withLocale(AccountInner);
