const { OidcAuthenticate } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { App, Flex, Segmented } = antd;
const { useState } = React;

// 服务端返回的原文，前端按 code 识别动作，文案只用于展示
const AUTH_ERRORS = {
  appMfa: { action: 'appMfa', message: '需要先完成应用级安全验证' },
  tenantMfa: { action: 'tenantMfa', message: '需要先完成租户级安全验证' },
  tenantSelect: { action: 'tenantSelect', message: '当前租户已不可用，请重新选择租户' }
};

const AuthErrorPage = ({ action }) => {
  const { message } = App.useApp();
  // 真实客户端在提权授权回来后仍收到同一种 403 时设置 authError
  const client = Object.assign({}, mockPreset.oidc, {
    getAuthError: () => AUTH_ERRORS[action],
    restartLogin: ({ returnTo }) => message.info(`清除本地令牌，以 prompt=login 回到登录页，登录后返回 ${returnTo}`)
  });
  return (
    <OidcAuthenticate client={client} systemName="人力资源门户">
      <div />
    </OidcAuthenticate>
  );
};

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [action, setAction] = useState('appMfa');
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Segmented
          value={action}
          onChange={setAction}
          options={[
            { label: '应用级验证后仍被拒', value: 'appMfa' },
            { label: '租户级验证后仍被拒', value: 'tenantMfa' },
            { label: '重新选租户后仍不可用', value: 'tenantSelect' }
          ]}
        />
        <AuthErrorPage key={action} action={action} />
      </Flex>
    </PureGlobal>
  );
});

render(<BaseExample />);
