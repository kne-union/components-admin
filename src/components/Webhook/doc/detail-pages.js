const { default: Webhook } = _Webhook;
const { default: mockPreset } = _mockPreset;
const { createWithRemoteLoader } = remoteLoader;
const { Navigate, Route, Routes, useLocation, useNavigate } = reactRouterDom;
const { Flex, Segmented, Typography } = antd;

const baseUrl = '/Webhook/webhook';

const pages = [
  { label: '端点详情', value: `${baseUrl}/endpoints/detail?id=201`, tip: 'ERP 订单同步端点：配置、签名密钥、变换脚本与投递记录' },
  { label: '消息详情', value: `${baseUrl}/messages/detail?id=3023`, tip: '一条投递失败的 order.shipped 消息，可在投递记录中重放' },
  { label: '事件流 · 数据汇', value: `${baseUrl}/streams/sinks?streamId=801`, tip: '「审计日志」事件流概要与其数据汇列表' },
  { label: '环境', value: `${baseUrl}/environments`, tip: '创建环境后在侧栏切换，应用列表会按环境过滤' },
  { label: '凭证中心', value: `${baseUrl}/api-keys`, tip: '轮询 API Key 签发与入站令牌轮换（非平台管理 API Key），明文只显示一次' },
  { label: '客户 Portal', value: `${baseUrl}/portal`, tip: '生成免登录链接、查看结果，右侧为客户能力说明与收回访问' },
  { label: '调试与运维', value: `${baseUrl}/tools`, tip: '先点「生成地址」，再配置响应行为并展开查看收到的请求' },
  { label: '事件 Schema 弹窗', value: `${baseUrl}/event-types`, tip: '点击事件类型名称或「查看 Schema」打开详情弹窗' },
  { label: '入站内容弹窗', value: `${baseUrl}/inbox`, tip: '点击 Webhook ID 或「查看内容」打开详情弹窗' }
];

const PageSwitcher = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const current = pages.find(item => item.value.split('?')[0] === location.pathname) || pages[0];
  return (
    <Flex vertical gap={8} style={{ marginBottom: 16 }}>
      <Segmented options={pages.map(({ label, value }) => ({ label, value }))} value={current.value} onChange={navigate} />
      <Typography.Text type="secondary">{current.tip}</Typography.Text>
    </Flex>
  );
};

const DetailPagesExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal', 'components-core:Layout']
})(({ remoteModules }) => {
  const [PureGlobal, Layout] = remoteModules;
  return (
    <PureGlobal preset={mockPreset}>
      <PageSwitcher />
      <Layout navigation={{ isFixed: false }}>
        <Routes>
          <Route path={`${baseUrl}/*`} element={<Webhook baseUrl={baseUrl} />} />
          <Route path="*" element={<Navigate to={pages[0].value} replace />} />
        </Routes>
      </Layout>
    </PureGlobal>
  );
});

render(<DetailPagesExample />);
