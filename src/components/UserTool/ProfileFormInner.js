import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import { Flex } from 'antd';
import withLocale from './withLocale';

const ProfileFormInner = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(
  withLocale(({ remoteModules, nicknameRequired, nicknameDisabled }) => {
    const [FormInfo] = remoteModules;
    const { formatMessage } = useIntl();
    const { Avatar, Input } = FormInfo.fields;
    return (
      <FormInfo
        column={1}
        list={[
          <Flex justify="center">
            <Avatar name="avatar" label={formatMessage({ id: 'UserToolAvatar' })} labelHidden interceptor="photo-string" directory="Avatar" />
          </Flex>,
          <Input
            name="nickname"
            label={formatMessage({ id: 'UserToolNickname' })}
            rule={[nicknameRequired && 'REQ', 'LEN-0-100'].filter(Boolean).join(' ')}
            disabled={nicknameDisabled}
          />
        ]}
      />
    );
  })
);

export default ProfileFormInner;
