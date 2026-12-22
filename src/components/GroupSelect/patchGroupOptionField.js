import { buildGroupInlinePatchPayload } from './buildGroupSavePayload';
import { buildOptionPatchFromValue } from './groupOptionFields';

/**
 * 表格 inline 修改单个 option 字段并 save
 */
export async function patchGroupOptionField({
  item,
  field,
  nextValue,
  ajax,
  saveApi,
  type,
  language,
  valueKey,
  reload,
  emitGroupTreeChange,
  onGroupChange,
  message,
  formatMessage
}) {
  if (!saveApi || !item?.id) {
    return false;
  }
  const optionsPatch = buildOptionPatchFromValue(item, nextValue, field);
  const data = buildGroupInlinePatchPayload({
    item,
    type,
    language,
    optionsPatch,
    valueKey
  });
  const { data: resData } = await ajax(Object.assign({}, saveApi, { data }));
  if (resData?.code !== 0) {
    return false;
  }
  message?.success?.(formatMessage?.({ id: 'GroupSelectEditSuccess' }));
  await reload?.();
  emitGroupTreeChange?.('edit', data);
  onGroupChange?.('edit', data);
  return true;
}