import {
  applyGroupColorToPayload,
  applyGroupLangToPayload,
  resolveGroupParentIdForSave
} from './groupHelpers';
import { applyGroupOptionFieldsToPayload } from './groupOptionFields';

/**
 * 统一分组新建/编辑 submit payload（GroupSelect / Toolbar / Field）
 */
export function buildGroupSavePayload({
  formValues,
  editingGroup = null,
  treeData = [],
  type,
  language,
  lang,
  showParent = true,
  showColor = false,
  allowCustomCode = true,
  valueKey = 'code',
  normalizedOptionFields = [],
  defaultGroupColor
}) {
  let payload = applyGroupLangToPayload(Object.assign({}, formValues, { type, language }), {
    lang,
    existingOptions: editingGroup?.options
  });

  if (showParent) {
    payload.parentId = resolveGroupParentIdForSave(formValues.parentId, treeData, valueKey);
  }

  if (showColor) {
    payload = applyGroupColorToPayload(payload, {
      color: formValues.color || defaultGroupColor,
      existingOptions: editingGroup?.options
    });
  }

  payload = applyGroupOptionFieldsToPayload(payload, {
    normalizedFields: normalizedOptionFields,
    existingOptions: editingGroup?.options
  });

  if (editingGroup) {
    payload.id = editingGroup.id;
    payload.code = editingGroup.code || formValues.code;
  } else if (!allowCustomCode) {
    delete payload.code;
  }

  return payload;
}

/**
 * inline 改 options 单字段时的 save payload（编辑态）
 */
export function buildGroupInlinePatchPayload({
  item,
  type,
  language,
  optionsPatch,
  valueKey = 'code'
}) {
  return {
    type,
    language,
    id: item.id,
    code: item.code || item[valueKey],
    name: item.name,
    description: item.description,
    parentId: item.parentId,
    options: optionsPatch
  };
}