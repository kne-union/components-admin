const { Interaction } = _Oidc;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Flex, Segmented } = antd;
const { useState } = React;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [uid, setUid] = useState('demo-app-mfa');
  return (
    <PureGlobal preset={mockPreset}>
      <Flex vertical gap={16}>
        <Segmented
          value={uid}
          onChange={setUid}
          options={[
            { label: '应用级', value: 'demo-app-mfa' },
            { label: '租户多种方式', value: 'demo-mfa-methods' }
          ]}
        />
        <Interaction key={uid} uid={uid} systemName="统一登录中心" />
      </Flex>
    </PureGlobal>
  );
});

render(<BaseExample />);
