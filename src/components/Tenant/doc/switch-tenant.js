const { SwitchTenant } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;

const SwitchTenantExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SwitchTenant
        tenantPath="/tenant"
        userInfo={{ name: '张伟', email: 'zhangwei@tech.example.com' }}
        onSwitch={() => {}}
      />
    </PureGlobal>
  );
});

render(<SwitchTenantExample />);
