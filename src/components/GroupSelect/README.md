# GroupSelect

### 概述

分组标签选择器，以及分组工具栏、侧栏布局与 Filter 筛选项（标签 / 文件夹），基于 Group API。


### 示例

#### 示例代码

- 基础用法
- 展示 GroupSelect 组件的基本使用方式，支持多选、搜索、添加和删除标签
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const BaseExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="技能标签选择"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          rule="REQ"
          placeholder="请选择技能标签"
          groupName="技能标签"
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<BaseExample />);

```

- 单选模式
- 展示 GroupSelect 的单选模式，适用于只需选择一个标签的场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const SingleSelectExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '数据分析项目',
          primaryGroup: { code: 'ai', name: '人工智能' }
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="主技能标签选择"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="primaryGroup"
          label="主技能标签"
          single
          rule="REQ"
          placeholder="请选择一个主技能标签"
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<SingleSelectExample />);

```

- 带初始值
- 展示 GroupSelect 带初始值的使用方式，用于编辑场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;

const WithInitialValueExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, CancelButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '全栈开发项目',
          groups: [
            { code: 'frontend', name: '前端开发' },
            { code: 'backend', name: '后端开发' },
            { code: 'database', name: '数据库' }
          ]
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="编辑项目技能标签"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          placeholder="请选择技能标签"
        />
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <CancelButton style={{ marginRight: 8 }}>取消</CancelButton>
          <SubmitButton type="primary">保存</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<WithInitialValueExample />);

```

- 只读模式
- 不传 create 和 remove 接口时，隐藏添加和删除按钮，适用于只做选择的场景
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset, groupList } = _mockPreset;

const ReadonlyExample = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [FormInfo, PureGlobal] = remoteModules;
  const { Form, SubmitButton, fields } = FormInfo;
  const { Input } = fields;

  return (
    <PureGlobal preset={mockPreset}>
      <Form
        data={{
          name: '只读项目',
          groups: [
            { code: 'frontend', name: '前端开发' },
            { code: 'backend', name: '后端开发' }
          ]
        }}
        onSubmit={(data) => {
          console.log('提交数据:', data);
        }}
      >
        <FormInfo
          title="只读标签选择（无添加/删除功能）"
          column={1}
          list={[
            <Input name="name" label="项目名称" rule="REQ" placeholder="请输入项目名称" />
          ]}
        />
        <GroupSelect
          name="groups"
          label="技能标签"
          placeholder="请选择技能标签"
          groupName="技能标签"
          apis={{
            // 只传 list 接口，不传 create 和 remove，隐藏添加和删除按钮
            list: {
              loader: () => groupList.data
            }
          }}
        />
        <div style={{ marginTop: 16 }}>
          <SubmitButton>提交</SubmitButton>
        </div>
      </Form>
    </PureGlobal>
  );
});

render(<ReadonlyExample />);

```

- 分组工具栏
- 树形选择 + 新建/编辑/删除；并排展示有父级（含 showColor 颜色选择）与无父级（showParent=false，扁平分组）
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: GroupSelect, GroupFolderToolbar } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;
const { App } = antd;

const flatGroupApis = {
  ...mockPreset.apis.group,
  groupList: {
    loader: () => [
      { id: 1, code: 'frontend', name: '前端开发', description: '前端相关技能' },
      { id: 2, code: 'backend', name: '后端开发', description: '后端相关技能' },
      { id: 3, code: 'ai', name: '人工智能', description: 'AI 相关技能' }
    ]
  }
};

const ToolbarExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [withParent, setWithParent] = useState(null);
  const [withoutParent, setWithoutParent] = useState(null);
  const Toolbar = GroupFolderToolbar || GroupSelect.GroupFolderToolbar;

  return (
    <PureGlobal preset={mockPreset}>
      <App>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ color: '#666', fontWeight: 500 }}>有父级（showParent 默认 true）+ 颜色（showColor）</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Toolbar
                type="skill"
                groupName="分组"
                showColor
                apis={mockPreset.apis.group}
                value={withParent}
                onChange={key => setWithParent(key)}
              />
            </div>
            <div style={{ color: '#999', fontSize: 13 }}>
              树形数据，新建/编辑表单含「父级」「颜色」字段；当前：{withParent ? String(withParent) : '全部'}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ color: '#666', fontWeight: 500 }}>无父级（showParent=false）</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Toolbar
                type="skill"
                groupName="分组"
                showParent={false}
                apis={flatGroupApis}
                value={withoutParent}
                onChange={key => setWithoutParent(key)}
              />
            </div>
            <div style={{ color: '#999', fontSize: 13 }}>
              扁平数据，新建/编辑表单不展示「父级」字段；当前：{withoutParent ? String(withoutParent) : '全部'}
            </div>
          </div>
        </div>
      </App>
    </PureGlobal>
  );
});

render(<ToolbarExample />);

```

- 分组侧栏布局
- GroupFolder 左侧树 + 右侧内容区，用于按分组筛选列表页
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader),antd(antd)

```jsx
const { default: GroupSelect, GroupFolder } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;
const { App, Card, Empty } = antd;

const FolderExample = createWithRemoteLoader({
  modules: ['components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [PureGlobal] = remoteModules;
  const [selected, setSelected] = useState(null);
  const Folder = GroupFolder || GroupSelect.GroupFolder;

  return (
    <PureGlobal preset={mockPreset}>
      <App>
        <Folder
          type="skill"
          apis={mockPreset.apis.group}
          value={selected}
          onChange={(key, item) => {
            setSelected(key);
            console.log('选中分组:', key, item);
          }}
          style={{ minHeight: 280 }}
        >
          <Card size="small" title={selected ? &#96;当前分组：${selected}&#96; : '全部内容'}>
            <Empty description="这里放列表或详情内容，随左侧分组切换" />
          </Card>
        </Folder>
      </App>
    </PureGlobal>
  );
});

render(<FolderExample />);

```

- optionFields 扩展
- 消费方注册 switch/select Renderer 后，通过 optionFields 配置扩展列与弹窗字段；options 写入分组 options，表格支持 inline 保存
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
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
            code: data?.code || &#96;g_${Date.now().toString(36)}&#96;,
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
```

- Filter 筛选项
- GroupSelect.FilterItem（标签多选/单选）与 GroupFolderFilterItem（文件夹树选）接入 Filter
- _GroupSelect(@components/GroupSelect),_mockPreset(@root/mockPreset),remoteLoader(@kne/remote-loader)

```jsx
const { default: GroupSelect } = _GroupSelect;
const { createWithRemoteLoader } = remoteLoader;
const { default: mockPreset } = _mockPreset;
const { useState } = React;

const FilterExample = createWithRemoteLoader({
  modules: ['components-core:Filter', 'components-core:Global@PureGlobal']
})(({ remoteModules }) => {
  const [Filter, PureGlobal] = remoteModules;
  const [value, onChange] = useState([]);
  const GroupSelectFilterItem = GroupSelect.FilterItem;
  const GroupFolderFilterItem = GroupSelect.GroupFolderFilterItem;

  return (
    <PureGlobal preset={mockPreset}>
      <Filter
        value={value}
        onChange={next => {
          console.log('筛选值:', Filter.getFilterValue(next));
          onChange(next);
        }}
        list={[
          [
            <GroupSelectFilterItem
              label="技能标签"
              name="groups"
              type="skill"
              groupName="技能标签"
              placeholder="请选择技能标签"
              permissions={[]}
            />,
            <GroupSelectFilterItem
              label="问题标签"
              name="tags"
              type="question_tag"
              groupName="问题标签"
              single
              placeholder="请选择问题标签"
              permissions={[]}
            />,
            <GroupFolderFilterItem label="文件夹" name="folder" type="skill" single placeholder="请选择文件夹" />
          ]
        ]}
      />
    </PureGlobal>
  );
});

render(<FilterExample />);

```

### API

## GroupSelect 组件

分组标签选择器组件，基于 SuperSelectTableList 树形模式封装，用于选择和管理技能标签或其他分组数据，支持搜索、添加、编辑和删除。

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 字段名（必填） | string | - |
| label | 字段标签 | string \| ReactNode | - |
| rule | 校验规则 | string | - |
| type | 分组类型，透传到 create/save/remove/groupList | string | - |
| language | 语言，默认取全局 locale；传了 `lang` 时默认为 `zh-CN` | string | - |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后新建/编辑表单为名称、描述生成对应语言字段，详见「多语言」 | array | - |
| apis | API 配置对象，不传则使用 `preset.apis.group` | object | - |
| apis.groupList | 分组树接口（列表展示、父级选择）；`output: 'tree'` | object | - |
| apis.create | 创建接口 | object | - |
| apis.save | 保存/更新接口 | object | - |
| apis.remove | 删除接口 | object | - |
| valueKey | 值字段名 | string | 'code' |
| labelKey | 标签字段名 | string | 'name' |
| single | 是否单选 | boolean | false |
| placeholder | 占位符 | string | - |
| disabled | 是否禁用 | boolean | false |
| groupName | 标签名称，用于显示添加/删除等操作文案 | string | '标签' |
| permissions | 功能权限数组，可选 `'add'` / `'edit'` / `'delete'`；不传则三项全开（仍需有对应 API） | string[] | `['add','edit','delete']` |
| allowCustomCode | 是否允许自定义编码；为 `true` 时表单显示编码并做重复校验；为 `false` 时不传 code，由后端自动生成 | boolean | `true` |
| optionFields | 扩展字段配置，值持久化在分组 `options[key]`；需先注册 `renderType`，见下文 | array | - |
| optionFieldRenderers | 实例级 Renderer 注册表，覆盖同名 `renderType` | object | - |
| optionFieldRegistry | 独立注册表实例（测试 / 微前端隔离） | object | 模块单例 |
| optionFieldsOnUnknownType | 未注册 `renderType` 时：`skip` 跳过 / `error` 占位提示 | string | `skip` |

### optionFields 扩展（消费方注册）

组件库**不内置**任何 `renderType`。应用在入口使用 `GroupSelect.registerOptionFieldRenderer` + `GroupSelect.createOptionFieldRenderer.fromPreset(...)` 注册后，业务页传 `optionFields` 即可。

- 弹窗：所有 GroupSelect / GroupFolderToolbar / GroupFolderField 支持
- 表格 inline 列：仅 GroupSelect（`SuperSelectTableList`）
- `column: true` 跟随 Renderer 的 `columnDefaultMode`（如 toggle 预设为 inline）；可用 `column: { mode: 'readonly' \| 'inline' }` 覆盖
- Select 的 `options` 支持数组或 `() => Promise<options>`

详见导出 API：`registerOptionFieldRenderer`、`createOptionFieldRenderer`、`GroupOptionFieldRegistrySetup`。

## GroupSelectFilterItem 组件

用 `Filter@withFieldItem` 包装 `GroupSelect.Field`，可直接放进 `Filter.list`。内置 `{code,name} ↔ {label,value}` 拦截器（可用 `interceptor` 覆盖）。

远程加载：`components-admin:GroupSelect@GroupSelectFilterItem` 或 `GroupSelect.FilterItem`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name / label | Filter 字段名与展示标签 | string | - |
| type | 分组类型，如技能标签 / 问题标签 | string | - |
| single | 是否单选 | boolean | false |
| valueKey / labelKey | 值与展示字段 | string | `'code'` / `'name'` |
| interceptor | 覆盖默认 code/name 拦截器 | object | 内置 |
| overlayWidth | 弹出层宽度（Filter 触发器很窄，需显式设置） | string \| number | `'800px'` |
| 其余 | 透传 `GroupSelect.Field`（apis、permissions、groupName、optionFields 等） | - | - |

### 基本用法

```jsx
const { FilterItem: GroupSelectFilterItem } = GroupSelect;
// 或 remote: components-admin:GroupSelect@GroupSelectFilterItem

<Filter
  value={filter}
  onChange={setFilter}
  list={[
    [
      <GroupSelectFilterItem label="技能标签" name="groups" type="skill" permissions={[]} />,
      <GroupSelectFilterItem label="问题标签" name="tags" type="question_tag" single permissions={[]} />
    ]
  ]}
/>
```

## GroupFolderFilterItem 组件

分组树筛选（文件夹场景），基于 `SuperSelectTreeField` + Group API，默认单选。远程加载：`components-admin:GroupSelect@GroupFolderFilterItem`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name / label | Filter 字段名与展示标签 | string | - |
| type | 分组类型 | string | - |
| single | 是否单选 | boolean | true |
| valueKey / labelKey | 值与展示字段 | string | `'code'` / `'name'` |
| apis | 覆盖 `groupList` 等 | object | `preset.apis.group` |
| showColor | 已选与下拉项是否按分组 `color` 显示文件夹图标 | boolean | `false` |
| overlayWidth | 弹出层宽度 | string \| number | `'280px'` |
| interceptor | 覆盖默认拦截器 | object | 内置 |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后下拉项按当前语言展示，详见「多语言」 | array | - |

```jsx
<GroupFolderFilterItem label="文件夹" name="folder" type="skill" single />
```

## GroupFolderToolbar 组件

类似人才库「文件夹工具栏」：树形下拉选择当前分组，默认选中「全部」；选中具体分组后可编辑/删除；右侧圆形按钮新建分组。内部请求 `apis.group.groupList / create|save / remove`。

远程加载：`components-admin:GroupSelect@GroupFolderToolbar`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 分组类型 | string | - |
| language | 语言 | string | 全局 locale；传了 `lang` 时为 `zh-CN` |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后新建/编辑表单为名称、描述生成对应语言字段，详见「多语言」 | array | - |
| value / onChange | 受控选中值；`onChange(key, item)`，选「全部」时为 `(null, null)` | any / function | - |
| apis | 覆盖 `groupList` / `create` / `save` / `remove` | object | `preset.apis.group` |
| valueKey | 值字段 | string | 'code' |
| labelKey | 展示字段 | string | 'name' |
| groupName | 文案中的实体名 | string | '标签' |
| compact | 更窄的选择框 | boolean | false |
| manageable | `false` 时关闭全部管理能力 | boolean | true |
| permissions | 功能权限数组 `'add'` / `'edit'` / `'delete'`；不传则三项全开（仍需有对应 API） | string[] | `['add','edit','delete']` |
| allowCustomCode | 是否允许自定义编码；文件夹场景默认关闭，由后端自动生成 | boolean | `false` |
| showParent | 新建/编辑表单是否展示「父级」字段；`false` 时为扁平分组 | boolean | true |
| showColor | 新建/编辑表单是否展示「颜色」字段，提交时随 `color` 字段传给 create/save；开启后已选名称前与下拉选项均按分组 `color` 显示实心文件夹图标 | boolean | false |

### 交互说明

1. 默认展示并选中「全部」，不可清空到空值
2. 选中非「全部」时，选择框右侧出现编辑、删除按钮（受 `permissions` 控制）
3. 新建/编辑弹窗字段：编码（可由 `allowCustomCode={false}` 关闭）、名称、父级（可由 `showParent={false}` 关闭）、描述；编辑时编码不可改，可改名称与父级
4. 删除当前选中项后，自动回到「全部」

### 基本用法

```jsx
import { createWithRemoteLoader } from '@kne/remote-loader';

const Example = createWithRemoteLoader({
  modules: ['components-admin:GroupSelect@GroupFolderToolbar']
})(({ remoteModules }) => {
  const [GroupFolderToolbar] = remoteModules;
  const [folder, setFolder] = React.useState(null);

  return (
    <GroupFolderToolbar
      type="skill"
      groupName="分组"
      value={folder}
      onChange={(key) => setFolder(key)}
    />
  );
});
```

## GroupFolder 组件

左侧分组树 + 右侧内容区布局，适用于列表页按分组筛选。远程加载：`components-admin:GroupSelect@GroupFolder`

| 属性名 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| type | 分组类型 | string | - |
| language | 语言 | string | 全局 locale；传了 `lang` 时为 `zh-CN` |
| lang | 多语言配置，同 FormInfo `Form` 的 `lang`；传入后树节点按当前语言展示，详见「多语言」 | array | - |
| showRoot | 是否显示「全部」根节点 | boolean | true |
| rootTitle | 根节点文案 | string | '全部' |
| value / onChange | 受控；`onChange(key, node)`，根节点为 `(null, null)` | any / function | - |
| apis | 覆盖 `groupList` 等，默认 `preset.apis.group` | object | - |
| children | 右侧内容，或 render props：`({ treeData, selectedKeys, onChange, tree })` | ReactNode \| function | - |

### 基本用法

```jsx
<GroupFolder type="skill" value={key} onChange={setKey}>
  <List filterGroup={key} />
</GroupFolder>
```

## 功能特性（GroupSelect）

### 1. 树形表格展示
- 使用 SelectTableList `dataType="tree"`，数据来自 `apis.groupList`（`output: 'tree'`）
- 支持客户端关键字搜索

### 2. 添加 / 编辑 / 删除
- 默认支持三项；通过 `permissions={['add','edit']}` 等隐藏部分功能
- 编辑可改名称与父级，不可改编码
- 仅当对应 API（create/save/remove）存在时显示

### 3. 自定义编码
- `allowCustomCode={true}`（默认）：表单显示编码，新建时异步校验不可重复
- `allowCustomCode={false}`：表单不显示编码，提交由后端自动生成

### 4. 多选/单选
- 默认支持多选
- 设置 `single={true}` 切换为单选模式

### 5. 多语言
- `lang` 与 FormInfo `Form` 的 `lang` 格式一致，如 `['cn', { name: 'EnUS', label: '英文' }]`；未指定 `options.fields` 时默认对 `name`、`description` 生成字段（`nameEnUS`、`descriptionEnUS`）
- 提交时多语言字段合并进 `options`（如 `options.nameEnUS`），编辑时从 `options` 回填；清空的字段保存为 `null`
- 展示时按全局 locale 取 `options[labelKey + 语言名]`（`en-US` 对应 `EnUS`），没有则回退 `labelKey` 字段
- 多语言文案存在同一条分组上，传了 `lang` 时 `language` 默认固定为 `zh-CN`，不再随界面语言过滤分组

## 默认 API 配置

组件默认使用 `apis.group`：

```javascript
{
  groupList: { /* GET 树/列表，params.output = tree|list */ },
  create: { /* POST 新建，通常与 save 同址 */ },
  save: { /* POST 新建或更新（带 id） */ },
  remove: { /* POST 删除 */ }
}
```

典型请求参数：

- `groupList`：`{ type, language, output: 'tree' | 'list' }`
- `create` / `save`：`{ type, language, code?, name, parentId, description, options?, id? }`（`code` 可省略由后端生成；颜色、多语言文案在 `options` 中）
- `remove`：`{ id, code, type }`

需要在全局 preset 中配置，或通过 `apis` 属性传入。

## 依赖模块

- `components-core:FormInfo`
- `components-core:FormInfo@useFormModal`
- `components-core:Global@usePreset`
- `components-core:Common@SuperSelectTreeField`（工具栏 / 文件夹筛选）
- `components-core:Filter@withFieldItem`（FilterItem）
