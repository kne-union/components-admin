import { createWithRemoteLoader } from '@kne/remote-loader';
import { App, Button } from 'antd';
import { FolderFilled } from '@ant-design/icons';
import Fetch from '@kne/react-fetch';
import useControlValue from '@kne/use-control-value';
import merge from 'lodash/merge';
import { useCallback, useMemo } from 'react';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import GroupFormFields from './GroupFormFields';
import { createGroupItemContentRender, getGroupIconColor } from './GroupFolderIcon';
import {
  createGroupCodeUniqueChecker,
  findGroupInTree,
  flattenGroupTree,
  getAllGroupOption,
  getGroupColor,
  DEFAULT_GROUP_COLOR,
  DEFAULT_GROUP_LANGUAGE,
  getGroupLangFormData,
  normalizeGroupLang,
  resolveGroupPermissions,
  resolveGroupTreeData
} from './groupHelpers';
import useGroupTreeSync from './useGroupTreeSync';
import style from './style.module.scss';
import { getGroupOptionFieldsFormData } from './groupOptionFields';
import { buildGroupSavePayload } from './buildGroupSavePayload';
import useNormalizedGroupOptionFields from './useNormalizedGroupOptionFields';
import { isGroupApiSuccess } from './groupApiResponse';

/** 与 GroupSelect 相同：默认 Form 字段，.Field 为非表单受控 */
const createComponent = (callback = item => item, { loadOnOpen = false } = {}) =>
  createWithRemoteLoader({
    modules: ['components-core:Global@usePreset', 'components-core:Global@useGlobalValue', 'components-core:FormInfo']
  })(
    withLocale(
      ({
        remoteModules,
        type,
        language: propsLanguage,
        lang: propsLang,
        apis: propsApis,
        valueKey = 'code',
        labelKey = 'name',
        single = true,
        showColor = false,
        showParent = true,
        manageable = true,
        permissions,
        allowCustomCode = false,
        groupName: propsGroupName,
        optionFields,
        optionFieldRenderers,
        optionFieldRegistry,
        optionFieldsOnUnknownType = 'skip',
        ...props
      }) => {
        const { formatMessage } = useIntl();
        const [usePreset, useGlobalValue, FormInfo] = remoteModules;
        const { fields, useFormModal } = FormInfo;
        const { SuperSelectTree } = fields;
        const Component = callback(SuperSelectTree);
        const { ajax, apis: presetApis } = usePreset();
        const formModal = useFormModal();
        const { message } = App.useApp();
        const locale = useGlobalValue('locale');
        const lang = useMemo(() => normalizeGroupLang(propsLang), [propsLang]);
        const language = propsLanguage || (lang ? DEFAULT_GROUP_LANGUAGE : locale) || 'zh-CN';
        const [treeSyncKey, emitGroupTreeChange] = useGroupTreeSync(type, language);
        const groupName = propsGroupName || formatMessage({ id: 'GroupSelectDefaultName' });
        const allLabel = formatMessage({ id: 'GroupSelectAll' });
        const [open, setOpen] = useControlValue(props, { defaultValue: 'defaultOpen', value: 'open', onChange: 'onOpenChange' });

        const groupApis = propsApis || presetApis?.group || {};
        const hasApis = propsApis !== undefined;
        const hasAddApi = hasApis ? !!(propsApis?.create || propsApis?.save) : !!(presetApis?.group?.create || presetApis?.group?.save);
        const hasEditApi = hasApis ? !!(propsApis?.save || propsApis?.create) : !!(presetApis?.group?.save || presetApis?.group?.create);
        const hasRemoveApi = hasApis ? !!propsApis?.remove : !!presetApis?.group?.remove;
        const normalizedOptionFields = useNormalizedGroupOptionFields({
          optionFields,
          optionFieldRenderers,
          optionFieldRegistry,
          optionFieldsOnUnknownType,
          hasSaveApi: hasEditApi
        });
        const { showAdd } = resolveGroupPermissions(permissions, {
          hasAddApi,
          hasEditApi,
          hasRemoveApi,
          manageable
        });

        const groupListApi = useMemo(
          () =>
            merge({}, groupApis.groupList, {
              params: Object.assign({}, groupApis.groupList?.params, { type, language, output: 'tree' })
            }),
          [groupApis.groupList, language, type]
        );

        const openGroupForm = useCallback(
          ({ editingGroup = null, treeData = [], reload, afterClose } = {}) => {
            const parentNode = showParent && editingGroup?.parentId != null ? findGroupInTree(treeData, editingGroup.parentId, valueKey) : null;

            const formData = editingGroup
              ? {
                  code: editingGroup.code,
                  name: editingGroup.name,
                  description: editingGroup.description,
                  ...getGroupLangFormData(editingGroup, lang)
                }
              : {};
            if (showColor) {
              const groupColor = getGroupColor(editingGroup);
              if (groupColor) {
                formData.color = groupColor;
              }
            }
            if (showParent) {
              formData.parentId = parentNode
                ? {
                    [valueKey]: parentNode[valueKey] ?? parentNode.code,
                    id: parentNode.id,
                    code: parentNode.code,
                    name: parentNode.name,
                    color: getGroupColor(parentNode)
                  }
                : getAllGroupOption(allLabel, valueKey);
            }
            Object.assign(formData, getGroupOptionFieldsFormData(editingGroup, normalizedOptionFields));

            const modalApi = formModal({
              title: formatMessage({ id: editingGroup ? 'GroupSelectEdit' : 'GroupSelectAdd' }, { name: groupName }),
              size: 'small',
              afterClose,
              formProps: {
                data: formData,
                lang,
                rules:
                  allowCustomCode && !editingGroup
                    ? {
                        GROUP_CODE_UNIQUE: createGroupCodeUniqueChecker({
                          ajax,
                          api: groupApis.groupList,
                          type,
                          language,
                          valueKey,
                          duplicateMessage: formatMessage({ id: 'GroupSelectCodeDuplicate' })
                        })
                      }
                    : undefined,
                onSubmit: async values => {
                  const payload = buildGroupSavePayload({
                    formValues: values,
                    editingGroup,
                    treeData,
                    type,
                    language,
                    lang,
                    showParent,
                    showColor,
                    allowCustomCode,
                    valueKey,
                    normalizedOptionFields,
                    defaultGroupColor: DEFAULT_GROUP_COLOR
                  });
                  const api = Object.assign({}, editingGroup ? groupApis.save || groupApis.create : groupApis.create || groupApis.save, {
                    data: payload
                  });
                  const { data: resData } = await ajax(api);
                  if (!isGroupApiSuccess(resData)) {
                    return false;
                  }
                  message.success(formatMessage({ id: editingGroup ? 'GroupSelectEditSuccess' : 'GroupSelectAddSuccess' }));
                  const action = editingGroup ? 'edit' : 'add';
                  await reload?.();
                  emitGroupTreeChange(action, payload);
                  modalApi.close();
                  return true;
                }
              },
              children: (
                <GroupFormFields
                  treeData={treeData}
                  editingGroup={editingGroup}
                  type={type}
                  language={language}
                  apis={groupApis}
                  groupListApi={groupApis.groupList}
                  valueKey={valueKey}
                  labelKey={labelKey}
                  groupName={groupName}
                  showParent={showParent}
                  showColor={showColor}
                  allowCustomCode={allowCustomCode}
                  normalizedOptionFields={normalizedOptionFields}
                />
              )
            });
          },
          [
            ajax,
            allLabel,
            allowCustomCode,
            emitGroupTreeChange,
            formModal,
            formatMessage,
            groupApis,
            groupName,
            labelKey,
            lang,
            language,
            message,
            showColor,
            showParent,
            type,
            valueKey,
            normalizedOptionFields
          ]
        );

        if (!groupApis.groupList) {
          return <div className={style['loading-wrapper']}>{formatMessage({ id: 'GroupSelectLoading' })}</div>;
        }

        const renderField = ({ data, loading, reload } = {}) => {
          const treeData = loading || !data ? [] : resolveGroupTreeData(data);
          const options = flattenGroupTree(treeData, null, valueKey);
          const colorProps = showColor
            ? {
                prefix: ({ value }) => {
                  const selected = Array.isArray(value) ? value[0] : value;
                  return (
                    <FolderFilled className={style['group-folder-toolbar-color-icon']} style={{ color: getGroupIconColor(selected, { valueKey }) }} />
                  );
                },
                renderItemContent: createGroupItemContentRender({ valueKey, labelKey, locale })
              }
            : null;
          return (
            <Component
              {...props}
              {...colorProps}
              open={open}
              onOpenChange={setOpen}
              single={single}
              valueKey={valueKey}
              labelKey={labelKey}
              parentKey="parentId"
              options={options}
              footer={
                showAdd
                  ? ({ close }) => (
                      <Button
                        type="link"
                        onClick={() => {
                          close?.();
                          openGroupForm({ treeData, reload, afterClose: () => setOpen(true) });
                        }}
                      >
                        {formatMessage({ id: 'GroupSelectAdd' }, { name: groupName })}
                      </Button>
                    )
                  : props.footer
              }
            />
          );
        };

        // 筛选项未展开时不需要分组树选项（已选值靠 value 自带的 label 回显）：不挂载 Fetch，
        // 避免首屏为每个维度各发一次 group-list，也让 react-filter 隐藏测量行的实例不再产生无效请求。
        if (loadOnOpen && !open) {
          return renderField({ data: null });
        }

        return <Fetch key={treeSyncKey} {...groupListApi} render={renderField} />;
      }
    )
  );

const GroupFolderField = createComponent();
// 表单字段保持即时加载；筛选项（.Field）改为展开时才加载
GroupFolderField.Field = createComponent(item => item.Field, { loadOnOpen: true });

export default GroupFolderField;
