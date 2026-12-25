import { useEffect, useRef, useState } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useNavigate } from 'react-router-dom';
import Interaction from '../../Oidc/Interaction';
import { usePlatformShell, ThirdLoginError, ThirdLoginLoading } from './shared';
import { readErrorMessage, settleThirdLogin } from './finishOidcThirdLogin';

/** 第三方登录停在需要用户操作的交互步骤时，在当前页完成，不再跳去 /oidc-interaction */
const OidcThirdLoginContinue = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, platform, uid, onRetry }) => {
  const [usePreset] = remoteModules;
  const { oidc } = usePreset();
  const navigate = useNavigate();
  const { formatMessage, title, logo } = usePlatformShell(platform);
  const [currentUid, setCurrentUid] = useState(uid);
  const [failed, setFailed] = useState('');
  const busyRef = useRef(false);

  useEffect(() => {
    setCurrentUid(uid);
    setFailed('');
  }, [uid]);

  const onRedirect = async redirectTo => {
    if (!redirectTo || busyRef.current) {
      setFailed(formatMessage({ id: 'ThirdLoginSessionLost' }));
      return;
    }
    busyRef.current = true;
    try {
      const next = await settleThirdLogin({ oidc, step: await oidc.continueAuthorization(redirectTo), navigate });
      if (next.type === 'interaction') {
        setCurrentUid(next.uid);
      }
    } catch (e) {
      setFailed(readErrorMessage(e) || formatMessage({ id: 'ThirdLoginAuthFailed' }));
    } finally {
      busyRef.current = false;
    }
  };

  if (failed) {
    return (
      <ThirdLoginError
        title={title}
        logo={logo}
        message={failed}
        tip={formatMessage({ id: 'ContactAdmin' })}
        {...(onRetry ? { actionText: formatMessage({ id: 'ThirdLoginRetry' }), onAction: onRetry } : {})}
      />
    );
  }

  if (!currentUid) {
    return <ThirdLoginLoading title={title} logo={logo} tip={formatMessage({ id: 'ThirdLoginResultProcessing' })} />;
  }

  return <Interaction uid={currentUid} onRedirect={onRedirect} allowLanguageSwitch={false} />;
});

export default OidcThirdLoginContinue;
