const { default: Audit } = _Audit;
const { auditCenterPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes } = reactRouterDom;

const baseUrl = '/Audit/center';

const CenterExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={auditCenterPreset}>
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route
            path={`${baseUrl}/*`}
            element={<Audit baseUrl={baseUrl} publicEndpoint="https://audit.example.com/api/v1/audit" pageProps={{ menuFixed: false }} />}
          />
          <Route path="*" element={<Navigate to={`${baseUrl}/apps`} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<CenterExample />);
