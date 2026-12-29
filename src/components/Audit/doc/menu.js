const { getMenuItems } = _Audit;
const { Card, Flex, Menu, Typography } = antd;
const { useState } = React;

const MenuExample = () => {
  const [locale, setLocale] = useState('zh-CN');
  const [extended, setExtended] = useState(false);
  // 取自 apis.audit.app.list 返回的 features，旧版后端没有该字段
  const features = extended ? ['logs', 'issues', 'sourcemap', 'apiStats', 'alerts'] : [];
  const items = getMenuItems({ locale, rootPath: '/console/audit', features });
  const toAntdItems = list =>
    list.map(item =>
      item.children
        ? { key: item.key, icon: item.icon, label: item.label, children: toAntdItems(item.children) }
        : { key: item.path, icon: item.icon, label: item.label }
    );
  return (
    <Flex gap={16} wrap="wrap" align="flex-start">
      <Card size="small" title="宿主后台侧边栏" style={{ width: 260 }}>
        <Menu mode="inline" items={toAntdItems(items)} style={{ borderInlineEnd: 'none' }} />
      </Card>
      <Flex vertical gap={8}>
        <Typography.Text>切换语言：</Typography.Text>
        <Flex gap={8}>
          <Typography.Link onClick={() => setLocale('zh-CN')}>中文</Typography.Link>
          <Typography.Link onClick={() => setLocale('en-US')}>English</Typography.Link>
        </Flex>
        <Typography.Text>后端能力：</Typography.Text>
        <Flex gap={8}>
          <Typography.Link onClick={() => setExtended(false)}>基础功能</Typography.Link>
          <Typography.Link onClick={() => setExtended(true)}>包含排障功能</Typography.Link>
        </Flex>
        <Typography.Text type="secondary">菜单 key 即页面路径，可直接交给宿主路由跳转</Typography.Text>
      </Flex>
    </Flex>
  );
};

render(<MenuExample />);
