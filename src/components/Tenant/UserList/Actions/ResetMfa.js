import { createWithRemoteLoader } from '@kne/remote-loader';
import merge from 'lodash/merge';
import { App } from 'antd';
import withLocale from '../../withLocale';
import { useIntl } from '@kne/react-intl';

const ResetMfa = createWithRemoteLoader({
  modules: ['components-core:ConfirmButton', 'components-core:Global@usePreset']
})(({ remoteModules, data, onSuccess, apis, ...props }) => {
  const [ConfirmButton, usePreset] = remoteModules;
  const { formatMessage } = useIntl();
  const { ajax } = usePreset();
  const { message } = App.useApp();
  return (
    <ConfirmButton
      {...props}
      message={props.message || formatMessage({ id: 'ResetMfaConfirm' })}
      isDelete={false}
      onClick={async () => {
        const { data: resData } = await ajax(
          merge({}, apis.resetMfa, {
            // 账号登录与第三方登录是两份验证，一并重置；没有绑定账号时只有后者
            data: Object.assign({ tenantUserId: data.id }, data.userId ? { userId: data.userId } : {})
          })
        );
        if (resData.code !== 0) {
          return;
        }
        message.success(formatMessage({ id: 'ResetMfaSuccess' }));
        onSuccess && onSuccess();
      }}
    />
  );
});

export default withLocale(ResetMfa);
