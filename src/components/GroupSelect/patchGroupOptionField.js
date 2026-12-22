import { buildGroupInlinePatchPayload } from './buildGroupSavePayload';
import { buildOptionPatchFromValue } from './groupOptionFields';
import { isGroupApiSuccess } from './groupApiResponse';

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
  formatMessage,
  silent = false
}) {
  if (!saveApi || item?.id == null) {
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
  if (!isGroupApiSuccess(resData)) {
    return false;
  }
  if (!silent) {
    message?.success?.(formatMessage?.({ id: 'GroupSelectEditSuccess' }));
  }
  await reload?.();
  emitGroupTreeChange?.('edit', data);
  onGroupChange?.('edit', data);
  return true;
}