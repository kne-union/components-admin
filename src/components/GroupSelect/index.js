import { createWithRemoteLoader } from '@kne/remote-loader';
import { App, Button, Flex } from 'antd';
import { FolderFilled } from '@ant-design/icons';
import Fetch from '@kne/react-fetch';
import useControlValue from '@kne/use-control-value';
import merge from 'lodash/merge';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import { useCallback, useMemo, useRef, useState } from 'react';
import GroupFormFields from './GroupFormFields';
import GroupFolder from './GroupFolder';
import GroupFolderToolbar from './GroupFolderToolbar';
import GroupFolderField from './GroupFolderField';
import GroupFolderFilterItem from './GroupFolderFilterItem';
import createGroupSelectFilterItem from './GroupSelectFilterItem';
import { getGroupIconColor } from './GroupFolderIcon';
import {
  createGroupCodeUniqueChecker,
  findGroupInTree,
  getAllGroupOption,
  getGroupColor,
  DEFAULT_GROUP_COLOR,
  DEFAULT_GROUP_LANGUAGE,
  getGroupLabel,
  getGroupLangFormData,
  normalizeGroupLang,
  resolveGroupPermissions,
  resolveGroupTreeData
} from './groupHelpers';
import useGroupTreeSync from './useGroupTreeSync';
import style from './style.module.scss';
import {
  createOptionFieldRegistry,
  createNamespacedOptionFieldRegistry,
  getDefaultOptionFieldRegistry,
  registerOptionFieldRenderer
} from './optionFieldRegistry';
import createOptionFieldRenderer from './createOptionFieldRenderer';
import { buildOptionPatchFromValue, getGroupOptionFieldsFormData, getOptionFieldSearchTexts, normalizeGroupOptionFields } from './groupOptionFields';
import GroupOptionFieldRegistrySetup from './GroupOptionFieldRegistrySetup';
import useNormalizedGroupOptionFields from './useNormalizedGroupOptionFields';
import { buildGroupSavePayload } from './buildGroupSavePayload';
import buildGroupOptionFieldColumns from './buildGroupOptionFieldColumns';
import { patchGroupOptionField } from './patchGroupOptionField';
import { isGroupApiSuccess } from './groupApiResponse';

const createComponent = (callback = item => item, { loadOnOpen = false } = {}) => {
  return createWithRemoteLoader({
    modules: [
      'components-core:FormInfo',
      'components-core:FormInfo@useFormModal',
      'components-core:Global@usePreset',
      'components-core:Global@useGlobalValue'
    ]
  })(
    withLocale(
      ({
        remoteModules,
        name,
        label,
        type,
        language: propsLanguage,
        lang: propsLang,
        rule,
        apis,
        valueKey = 'code',
        labelKey = 'name',
        single,
        placeholder,
        disabled,
        groupName: propsGroupName,
        permissions,
        allowCustomCode = true,
        showColor = false,
        showParent = true,
        onGroupChange,
        optionFields,
        optionFieldRenderers,
        optionFieldRegistry,
        optionFieldsOnUnknownType = 'skip',
        optionFieldInlineSave = 'onClose',
        ...props
      }) => {
        const { formatMessage } = useIntl();
        const groupName = propsGroupName || formatMessage({ id: 'GroupSelectDefaultName' });
        const [FormInfo, useFormModal, usePreset, useGlobalValue] = remoteModules;
        const { fields } = FormInfo;
        const { SuperSelectTableList } = fields;
        const { ajax, apis: presetApis } = usePreset();
        const { message } = App.useApp();
        const formModal = useFormModal();
        const locale = useGlobalValue('locale');
        const [open, setOpen] = useControlValue(props, { defaultValue: 'defaultOpen', value: 'open', onChange: 'onOpenChange' });

        const lang = useMemo(() => normalizeGroupLang(propsLang), [propsLang]);
        const language = propsLanguage || (lang ? DEFAULT_GROUP_LANGUAGE : locale) || 'zh-CN';

        const hasApis = apis !== undefined;
        const groupApis = hasApis ? apis || {} : presetApis?.group || {};
        const hasAddApi = hasApis ? !!(apis?.create || apis?.save) : !!(presetApis?.group?.create || presetApis?.group?.save);
        const hasEditApi = hasApis ? !!(apis?.save || apis?.create) : !!(presetApis?.group?.save || presetApis?.group?.create);
        const hasRemoveApi = hasApis ? !!apis?.remove : !!presetApis?.group?.remove;
        const { showAdd, showEdit, showDelete } = resolveGroupPermissions(permissions, {
          hasAddApi,
          hasEditApi,
          hasRemoveApi
        });

        const [treeSyncKey, emitGroupTreeChange] = useGroupTreeSync(type, language);

        const normalizedOptionFields = useNormalizedGroupOptionFields({
          optionFields,
          optionFieldRenderers,
          optionFieldRegistry,
          optionFieldsOnUnknownType,
          hasSaveApi: hasEditApi
        });

        const saveApi = groupApis.save || groupApis.create || presetApis?.group?.save || presetApis?.group?.create;
        const pendingInlinePatchesRef = useRef(new Map());
        const flushInlineLockRef = useRef(false);
        const listReloadRef = useRef();
        const [inlinePendingTick, setInlinePendingTick] = useState(0);

        const makeInlinePendingKey = useCallback((item, field) => `${item.id}:${field.key}`, []);

        const getInlineFieldValue = useCallback(
          (item, field, renderer) => {
            const pending = pendingInlinePatchesRef.current.get(makeInlinePendingKey(item, field));
            if (pending) {
              return pending.nextValue;
            }
            return renderer.getValueFromItem?.(item, field);
          },
          [makeInlinePendingKey]
        );

        const queueInlineFieldChange = useCallback(
          (item, field, nextValue) => {
            pendingInlinePatchesRef.current.set(makeInlinePendingKey(item, field), { item, field, nextValue });
            setInlinePendingTick(tick => tick + 1);
          },
          [makeInlinePendingKey]
        );

        const flushInlineOptionPatches = async () => {
          const entries = [...pendingInlinePatchesRef.current.entries()];
          if (!entries.length || flushInlineLockRef.current) {
            return;
          }
          flushInlineLockRef.current = true;
          // 同一分组改了多个字段时，后一次保存要基于前一次的 options，避免互相覆盖
          const savedItems = new Map();
          let saved = 0;
          try {
            for (const [, { item, field, nextValue }] of entries) {
              const current = savedItems.get(item.id) || item;
              const ok = await patchGroupOptionField({
                item: current,
                field,
                nextValue,
                ajax,
                saveApi,
                type,
                language,
                valueKey,
                emitGroupTreeChange,
                onGroupChange,
                silent: true
              });
              if (ok) {
                saved += 1;
                savedItems.set(item.id, Object.assign({}, current, { options: buildOptionPatchFromValue(current, nextValue, field) }));
              }
            }
            if (saved > 0) {
              // 只能用 reload：refresh / 更换 Fetch key 会卸载表单字段，导致已勾选的值丢失
              await listReloadRef.current?.();
            }
          } catch (error) {
            console.error(error);
          } finally {
            entries.forEach(([key, entry]) => {
              if (pendingInlinePatchesRef.current.get(key) === entry) {
                pendingInlinePatchesRef.current.delete(key);
              }
            });
            setInlinePendingTick(tick => tick + 1);
            flushInlineLockRef.current = false;
          }
          if (saved === entries.length) {
            message.success(formatMessage({ id: 'GroupSelectEditSuccess' }));
          } else {
            message.error(formatMessage({ id: 'GroupSelectEditFailed' }));
          }
        };

        const handleOpenChange = async nextOpen => {
          if (!nextOpen) {
            await flushInlineOptionPatches();
          }
          setOpen(nextOpen);
        };

        const optionFieldColumnDeps = useMemo(
          () => ({
            formatMessage,
            hasSaveApi: hasEditApi,
            disabled,
            ajax,
            saveApi,
            type,
            language,
            valueKey,
            emitGroupTreeChange,
            onGroupChange,
            message,
            optionFieldInlineSave,
            getInlineFieldValue,
            queueInlineFieldChange
          }),
          [
            ajax,
            disabled,
            emitGroupTreeChange,
            formatMessage,
            getInlineFieldValue,
            hasEditApi,
            inlinePendingTick,
            language,
            message,
            onGroupChange,
            optionFieldInlineSave,
            queueInlineFieldChange,
            saveApi,
            type,
            valueKey
          ]
        );
        const groupListApi = useMemo(
          () =>
            merge({}, groupApis.groupList || presetApis?.group?.groupList, {
              params: { type, language, output: 'tree' }
            }),
          [groupApis.groupList, language, presetApis?.group?.groupList, type]
        );

        const buildFormRules = editingGroup =>
          allowCustomCode && !editingGroup
            ? {
                GROUP_CODE_UNIQUE: createGroupCodeUniqueChecker({
                  ajax,
                  api: groupApis.groupList || presetApis?.group?.groupList || groupApis.list || presetApis?.group?.list,
                  type,
                  language,
                  valueKey,
                  duplicateMessage: formatMessage({ id: 'GroupSelectCodeDuplicate' })
                })
              }
            : undefined;

        const openGroupForm = ({ editingGroup = null, treeData = [], reload, afterClose } = {}) => {
          const allLabel = formatMessage({ id: 'GroupSelectAll' });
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
              rules: buildFormRules(editingGroup),
              onSubmit: async formDataValues => {
                const payload = buildGroupSavePayload({
                  formValues: formDataValues,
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
                const api = Object.assign({}, editingGroup ? saveApi : groupApis.create || groupApis.save || presetApis?.group?.create || saveApi, {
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
                onGroupChange?.(action, payload);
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
                groupListApi={groupApis.groupList || presetApis?.group?.groupList}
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
        };

        const handleDelete = async (item, { reload, value, setValue }) => {
          try {
            const { data: resData } = await ajax(
              Object.assign({}, groupApis.remove || presetApis?.group?.remove, {
                data: { id: item.id, code: item.code, type }
              })
            );

            if (resData.code !== 0) {
              return;
            }

            message.success(formatMessage({ id: 'GroupSelectDeleteSuccess' }));
            await reload?.();
            emitGroupTreeChange('delete', item);
            onGroupChange?.('delete', item);

            if (value && value.length > 0 && value.find(target => item[valueKey] === target[valueKey])) {
              const index = value.findIndex(target => item[valueKey] === target[valueKey]);
              const newValue = value.slice(0);
              newValue.splice(index, 1);
              setValue(newValue);
            }
          } catch (error) {
            message.error(formatMessage({ id: 'GroupSelectDeleteFailed' }));
          }
        };

        const columns = [
          ...(allowCustomCode ? [{ title: formatMessage({ id: 'GroupSelectCode' }), name: 'code' }] : []),
          showColor
            ? {
                title: formatMessage({ id: 'GroupSelectName' }),
                name: 'name',
                getValueOf: item => (
                  <Flex align="center" gap={8}>
                    <FolderFilled className={style['group-folder-toolbar-color-icon']} style={{ color: getGroupIconColor(item, { valueKey }) }} />
                    <span>{getGroupLabel(item, { labelKey, locale })}</span>
                  </Flex>
                )
              }
            : { title: formatMessage({ id: 'GroupSelectName' }), name: 'name', getValueOf: item => getGroupLabel(item, { labelKey, locale }) },
          {
            title: formatMessage({ id: 'GroupSelectDescription' }),
            name: 'description'
          },
          ...buildGroupOptionFieldColumns(normalizedOptionFields, optionFieldColumnDeps)
        ];

        if (showEdit || showDelete) {
          columns.push({
            title: formatMessage({ id: 'GroupSelectAction' }),
            name: 'options',
            type: 'options',
            renderType: 'options',
            getValueOf: (item, { context }) => {
              const { value, setValue, reload: contextReload, treeData = [] } = context;
              const reload = context.reload || contextReload;
              const actions = [];
              if (showEdit) {
                actions.push({
                  children: formatMessage({ id: 'GroupSelectEditAction' }),
                  onClick: e => {
                    e?.stopPropagation?.();
                    openGroupForm({
                      editingGroup: item,
                      treeData,
                      reload
                    });
                  }
                });
              }
              if (showDelete) {
                actions.push({
                  children: formatMessage({ id: 'GroupSelectDelete' }),
                  isDelete: true,
                  message: formatMessage({ id: 'GroupSelectDeleteConfirm' }, { name: groupName, title: getGroupLabel(item, { labelKey, locale }) }),
                  onClick: e => {
                    e?.stopPropagation?.();
                    return handleDelete(item, { reload, value, setValue });
                  }
                });
              }
              return actions;
            }
          });
        }

        const Component = callback(SuperSelectTableList);
        if (!groupListApi?.url && !groupListApi?.loader && !groupListApi?.data) {
          return <div className={style['group-list']}>{formatMessage({ id: 'GroupSelectLoading' })}</div>;
        }
        const renderField = ({ data, reload } = {}) => {
          listReloadRef.current = reload;
          const treeData = resolveGroupTreeData(data);
          return (
            <Component
              className={style['group-list']}
              name={name}
              label={label}
              rule={rule}
              placeholder={placeholder}
              disabled={disabled}
              single={single}
              valueKey={valueKey}
              labelKey={labelKey}
              isPopup={false}
              {...props}
              open={open}
              onOpenChange={handleOpenChange}
              dataType="tree"
              defaultExpandedKeys
              options={treeData}
              getSearchCallback={({ searchText }, item) => {
                if (!searchText) {
                  return true;
                }
                const keyword = String(searchText).toLowerCase();
                const base = [item.code, item.name, item.description, ...getOptionFieldSearchTexts(item, normalizedOptionFields)]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                return base.includes(keyword);
              }}
              columns={columns.map(col => {
                if (col.name === 'options') {
                  return Object.assign({}, col, {
                    getValueOf: (item, { context }) =>
                      col.getValueOf(item, {
                        context: Object.assign({}, context, { reload, treeData })
                      })
                  });
                }
                if (col.name && String(col.name).startsWith('optionField_')) {
                  return Object.assign({}, col, {
                    getValueOf: (item, ctx) => col.getValueOf(item, { context: Object.assign({}, ctx?.context, { reload, treeData }) })
                  });
                }
                return col;
              })}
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
                  : null
              }
            />
          );
        };

        // 筛选项未展开时不挂载 Fetch，避免首屏为每个维度各发一次 group-list
        if (loadOnOpen && !open) {
          return renderField({ data: null });
        }

        return <Fetch key={treeSyncKey} {...groupListApi} render={renderField} />;
      }
    )
  );
};

const GroupSelect = createComponent();

// 表单字段保持即时加载；筛选项（.Field）改为展开时才加载
GroupSelect.Field = createComponent(item => item.Field, { loadOnOpen: true });
const GroupSelectFilterItem = createGroupSelectFilterItem(GroupSelect.Field);
GroupSelect.FilterItem = GroupSelectFilterItem;
GroupSelect.GroupFolder = GroupFolder;
GroupSelect.GroupFolderField = GroupFolderField;
GroupSelect.GroupFolderToolbar = GroupFolderToolbar;
GroupSelect.GroupFolderFilterItem = GroupFolderFilterItem;
GroupSelect.GroupFormFields = GroupFormFields;
GroupSelect.registerOptionFieldRenderer = registerOptionFieldRenderer;
GroupSelect.createOptionFieldRenderer = createOptionFieldRenderer;
GroupSelect.GroupOptionFieldRegistrySetup = GroupOptionFieldRegistrySetup;

export {
  GroupFolder,
  GroupFolderField,
  GroupFolderToolbar,
  GroupFolderFilterItem,
  GroupFormFields,
  GroupSelectFilterItem,
  registerOptionFieldRenderer,
  createOptionFieldRenderer,
  createOptionFieldRegistry,
  createNamespacedOptionFieldRegistry,
  getDefaultOptionFieldRegistry,
  normalizeGroupOptionFields,
  buildGroupSavePayload,
  GroupOptionFieldRegistrySetup
};

export default GroupSelect;
