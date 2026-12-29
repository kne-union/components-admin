const { default: Audit } = _Audit;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useNavigate } = reactRouterDom;
const { Button, Flex } = antd;

const baseUrl = '/Audit/troubleshoot';
const scenes = [
  { label: '触发中的告警', url: '/alerts/detail?id=alert1-0' },
  { label: '告警规则', url: '/alerts?view=rules' },
  { label: '还原后的堆栈', url: '/issues/detail?id=issue1' },
  { label: '最慢的接口', url: '/api-stats?sort=p95' },
  { label: '外部依赖', url: '/api-stats?direction=outbound' },
  { label: '错误日志', url: '/logs?level=error,fatal' },
  { label: 'Source Map', url: '/settings?tab=sourcemap' }
];

const SceneSwitcher = () => {
  const navigate = useNavigate();
  return (
    <Flex gap={8} wrap="wrap" style={{ marginBottom: 16 }}>
      {scenes.map(scene => (
        <Button key={scene.url} onClick={() => navigate(`${baseUrl}${scene.url}`)}>
          {scene.label}
        </Button>
      ))}
    </Flex>
  );
};

const TroubleshootExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <SceneSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={`${baseUrl}/*`} element={<Audit baseUrl={baseUrl} pageProps={{ menuFixed: false }} />} />
          <Route path="*" element={<Navigate to={`${baseUrl}${scenes[0].url}`} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<TroubleshootExample />);
