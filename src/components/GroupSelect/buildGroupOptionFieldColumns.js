import { patchGroupOptionField } from './patchGroupOptionField';

/**
 * @param {import('./groupOptionFields').NormalizedGroupOptionField[]} normalizedFields
 * @param {object} deps
 */
export default function buildGroupOptionFieldColumns(normalizedFields, deps) {
  const {
    formatMessage,
    hasSaveApi,
    disabled: fieldDisabled,
    ajax,
    saveApi,
    type,
    language,
    valueKey,
    emitGroupTreeChange,
    onGroupChange,
    message,
    optionFieldInlineSave = 'onClose',
    getInlineFieldValue,
    queueInlineFieldChange
  } = deps;

  return normalizedFields
    .filter(field => field.columnMode)
    .map(field => {
      const columnConfig = field.column && typeof field.column === 'object' ? field.column : {};
      const title = columnConfig.title || field.label;
      const width = columnConfig.width;

      return {
        title,
        name: `optionField_${field.key}`,
        ...(width ? { width } : {}),
        getValueOf: (item, { context } = {}) => {
          const reload = context?.reload;
          const renderer = field.renderer;
          const value = getInlineFieldValue
            ? getInlineFieldValue(item, field, renderer)
            : renderer.getValueFromItem?.(item, field);
          const columnMode = field.columnMode;
          const inlineDisabled = fieldDisabled || field.disabled || !hasSaveApi;

          const resolvedOptions = Array.isArray(field.options) ? field.options : undefined;

          const onPatch =
            columnMode === 'inline' && renderer.supportsInlineColumn && hasSaveApi && !inlineDisabled
              ? nextValue => {
                  if (optionFieldInlineSave === 'immediate') {
                    return patchGroupOptionField({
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
                      silent: false
                    });
                  }
                  queueInlineFieldChange?.(item, field, nextValue);
                  return undefined;
                }
              : undefined;

          const node = renderer.renderColumn?.({
            field,
            item,
            value,
            disabled: inlineDisabled,
            columnMode,
            formatMessage,
            onPatch,
            resolvedOptions
          });

          return node != null ? node : renderer.formatDisplayValue?.(value, field);
        }
      };
    });
}