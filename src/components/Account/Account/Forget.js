import LoginOuterContainer from '../LoginOuterContainer';
import ForgetByEmailComponent from '../ForgetByEmail';
import merge from 'lodash/merge';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useProps } from './context';
import AccountLanguage from '../AccountLanguage';

const Forget = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { apis: presetApis, ajax } = usePreset();
  const { apis, loginUrl, loginLeftInner, systemName, allowLanguageSwitch } = useProps();
  const account = merge({}, presetApis.account, apis);
  const referer = new URLSearchParams(window.location.search).get('referer');
  return (
    <LoginOuterContainer leftInner={loginLeftInner} title={systemName} overlay={allowLanguageSwitch ? <AccountLanguage colorful={false} /> : null}>
      <ForgetByEmailComponent
        loginUrl={loginUrl}
        onSubmit={(formData, success) => {
          return ajax(
            merge({}, account.forgetPwd, {
              data: { email: formData.email, referer }
            })
          ).then(({ data }) => {
            if (data.code === 0) {
              success && success(formData.email);
            }
          });
        }}
      />
    </LoginOuterContainer>
  );
});

export default Forget;
