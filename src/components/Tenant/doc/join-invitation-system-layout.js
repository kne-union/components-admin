const { JoinInvitation } = _Tenant;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { default: SystemLayout, Page } = _systemLayout;

const BACKGROUND = 'linear-gradient(180deg, #E8DCDF, #E1D1E3, #DED7EF, #D5E0F1)';

/**
 * 宿主已用 @kne/system-layout 时：JoinInvitation 传 embedded，去掉登录双栏外壳，
 * 由 SystemLayout + Page 承载；步骤操作放在 Page.Footer。
 */
const JoinInvitationSystemLayoutExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SystemLayout
        background={BACKGROUND}
        userInfo={{ name: '林晓', email: 'lin@example.com' }}
        menu={{
          base: '',
          items: [{ group: 'account', groupLabel: '账号', label: '退出登录', path: '#' }]
        }}>
        <JoinInvitation embedded baseUrl="" tenantPath="/tenant" token="valid">
          {({ children }) => (
            <Page title="加入租户" toolbar={false}>
              {children}
            </Page>
          )}
        </JoinInvitation>
      </SystemLayout>
    </PureGlobal>
  );
});

render(<JoinInvitationSystemLayoutExample />);
