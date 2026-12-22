const {
  default: GroupSelect,
  createOptionFieldRenderer,
  createOptionFieldRegistry
} = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useEffect, useMemo, useRef, useState } = React;

const INITIAL_TREE = [
  {
    id: 1,
    code: 'frontend',
    name: '前端开发',
    description: '前端相关技能',
    options: { showOnClient: true, priority: 'high' },
    children: [
      {
        id: 11,
        code: 'frontend-react',
        name: 'React',
        parentId: 1,
        description: 'React 生态',
        options: { showOnClient: true, priority: 'medium' }
      },
      {
        id: 12,
        code: 'frontend-vue',
        name: 'Vue',
        parentId: 1,
        description: 'Vue 生态',
        options: { showOnClient: false, priority: 'low' }
      }
    ]
  },
  {
    id: 2,
    code: 'backend',
    name: '后端开发',
    description: '后端相关技能',
    options: { showOnClient: true, priority: 'medium' },
    children: [
      {
        id: 21,
        code: 'backend-java',
        name: 'Java',
        parentId: 2,
        description: 'Java 技术栈',
        options: { showOnClient: true, priority: 'high' }
      }
    ]
  },
  {
    id: 3,
    code: 'ai',
    name: '人工智能',
    description: 'AI 相关技能',
    options: { showOnClient: false, priority: 'low' },
    children: []
  }
];

const flattenGroupTree = (nodes, parentId = null) => {
  const result = [];
  (nodes || []).forEach(node => {
    result.push({
      id: node.id,
      code: node.code,
      name: node.name,
      description: node.description,
      parentId: node.parentId != null ? node.parentId : parentId,
      options: node.options,
      color: node.color
    });
    if (node.children?.length) {
      result.push(...flattenGroupTree(node.children, node.id));
    }
  });
  return result;
};

const patchGroupInTree = (nodes, payload) => {
  const id = payload.id;
  const mapNodes = list =>
    (list || []).map(node => {
      if (node.id === id) {
        return Object.assign({}, node, {
          name: payload.name ?? node.name,
          description: payload.description ?? node.description,
          options: payload.options ?? node.options
        });
      }
      if (node.children?.length) {
        return Object.assign({}, node, { children: mapNodes(node.children) });
      }
      return node;
    });
  return mapNodes(nodes);
};

const removeGroupFromTree = (nodes, id) =>
  (nodes || [])
    .filter(node => node.id !== id)
    .map(node =>
      node.children?.length
        ? Object.assign({}, node, { children: removeGroupFromTree(node.children, id) })
        : node
    );

const OptionFieldsExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input, Switch, Select } = fields;

  const demoRegistry = useMemo(() => createOptionFieldRegistry(), []);
  const treeRef = useRef(INITIAL_TREE);
  const [treeVersion, setTreeVersion] = useState(0);

  useEffect(() => {
    demoRegistry.register(
      'switch',
      createOptionFieldRenderer.fromPreset('toggle', { form: { component: Switch } }),
      { override: true }
    );
    demoRegistry.register(
      'select',
      createOptionFieldRenderer.fromPreset('select', { form: { component: Select } }),
      { override: true }
    );
  }, [Switch, Select, demoRegistry]);

  const apis = useMemo(
    () => ({
      groupList: {
        loader: ({ params } = {}) => {
          const tree = treeRef.current;
          if (params?.output === 'list') {
            return flattenGroupTree(tree);
          }
          return tree;
        }
      },
      create: {
        loader: ({ data } = {}) => {
          const next = {
            id: Date.now(),
            code: data?.code || `g_${Date.now().toString(36)}`,
            name: data?.name,
            description: data?.description,
            parentId: data?.parentId,
            options: data?.options || {},
            children: []
          };
          if (data?.parentId) {
            const attach = nodes =>
              nodes.map(node => {
                if (node.id === data.parentId) {
                  return Object.assign({}, node, { children: [...(node.children || []), next] });
                }
                if (node.children?.length) {
                  return Object.assign({}, node, { children: attach(node.children) });
                }
                return node;
              });
            treeRef.current = attach(treeRef.current);
          } else {
            treeRef.current = [...treeRef.current, next];
          }
          setTreeVersion(v => v + 1);
          return next;
        }
      },
      save: {
        loader: ({ data } = {}) => {
          treeRef.current = patchGroupInTree(treeRef.current, data);
          setTreeVersion(v => v + 1);
          return data;
        }
      },
      remove: {
        loader: ({ data } = {}) => {
          treeRef.current = removeGroupFromTree(treeRef.current, data?.id);
          setTreeVersion(v => v + 1);
          return { code: 0 };
        }
      }
    }),
    []
  );

  const optionFields = useMemo(
    () => [
      {
        key: 'showOnClient',
        label: 'C端展示',
        renderType: 'switch',
        defaultValue: true,
        column: true
      },
      {
        key: 'priority',
        label: '优先级',
        renderType: 'select',
        defaultValue: 'medium',
        column: true,
        searchable: true,
        options: [
          { label: '高', value: 'high' },
          { label: '中', value: 'medium' },
          { label: '低', value: 'low' }
        ]
      }
    ],
    []
  );

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={data => {
          // eslint-disable-next-line no-console
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="optionFields 扩展示例"
          column={1}
          list={[
            <Input key="name" name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />,
            <div key="hint" style={{ color: 'var(--font-color-grey, #8c8c8c)', fontSize: 12, marginBottom: 8 }}>
              演示在示例内注册 switch / select Renderer；表格列可 inline 改 options，新建/编辑弹窗字段与列一致。刷新文档页会重置内存树。
            </div>
          ]}
        />
        <GroupSelect
          key={treeVersion}
          name="groups"
          label="技能标签"
          rule="REQ"
          type="skill"
          placeholder="请选择技能标签"
          groupName="技能标签"
          apis={apis}
          optionFieldRegistry={demoRegistry}
          optionFields={optionFields}
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<OptionFieldsExample />);