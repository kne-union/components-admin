import isUndefined from 'lodash/isUndefined';
import omitBy from 'lodash/omitBy';
import { getDefaultOptionFieldRegistry } from './optionFieldRegistry';

const warnedUnknownTypes = new Set();

/**
 * @param {Partial<import('./optionFields').GroupOptionFieldRenderer>} parts
 * @returns {import('./optionFields').GroupOptionFieldRenderer}
 */
export function mergeOptionFieldRenderer(...parts) {
  // 忽略 undefined：工厂未配置的钩子（如 getValueFromItem）不能覆盖默认实现
  return parts.filter(Boolean).reduce((acc, part) => Object.assign(acc, omitBy(part, isUndefined)), {});
}

export function withOptionFieldDefaults(renderer, field) {
  const key = field.key;
  return mergeOptionFieldRenderer(
    {
      getValueFromItem: item => item?.options?.[key],
      getDefaultValue: f => f.defaultValue,
      valueToOptions: (value, f) => ({ [f.key]: value === undefined ? null : value }),
      formatDisplayValue: value => (value == null || value === '' ? '—' : String(value)),
      formatSearchText: (value, f, renderer) => {
        const text = renderer.formatDisplayValue?.(value, f);
        if (text == null || typeof text === 'object') {
          return String(value ?? '');
        }
        return String(text);
      },
      supportsInlineColumn: false,
      columnDefaultMode: 'readonly'
    },
    renderer
  );
}

/**
 * @param {import('./optionFields').GroupOptionFieldConfig} field
 * @param {import('./optionFields').GroupOptionFieldRenderer} renderer
 * @param {{ hasSaveApi?: boolean }} ctx
 */
export function resolveOptionFieldColumnMode(field, renderer, { hasSaveApi = false } = {}) {
  if (field.column === false) {
    return null;
  }
  let mode = renderer.columnDefaultMode || 'readonly';
  if (field.column && typeof field.column === 'object' && field.column.mode) {
    mode = field.column.mode;
  }
  if (mode === 'inline') {
    if (!renderer.supportsInlineColumn || !hasSaveApi) {
      if (process.env.NODE_ENV !== 'production' && field.column && typeof field.column === 'object' && field.column.mode === 'inline') {
        // eslint-disable-next-line no-console
        console.warn(`[GroupSelect] column inline not available for "${field.key}", fallback to readonly.`);
      }
      mode = 'readonly';
    }
  }
  return mode;
}

/**
 * @param {import('./optionFields').GroupOptionFieldConfig} field
 * @param {object} registry
 * @param {Record<string, import('./optionFields').GroupOptionFieldRenderer>} instanceRenderers
 */
function resolveRendererForField(field, registry, instanceRenderers) {
  const fromRegistry = field.renderType ? instanceRenderers?.[field.renderType] || registry.get(field.renderType) : null;
  const fieldOverrides = {};
  if (field.renderForm) {
    fieldOverrides.renderForm = field.renderForm;
  }
  if (field.renderColumn) {
    fieldOverrides.renderColumn = field.renderColumn;
  }
  if (field.getValueFromItem) {
    fieldOverrides.getValueFromItem = item => field.getValueFromItem(item, field);
  }
  if (field.valueToOptions) {
    fieldOverrides.valueToOptions = value => field.valueToOptions(value, field);
  }
  if (field.formatDisplayValue) {
    fieldOverrides.formatDisplayValue = value => field.formatDisplayValue(value, field);
  }
  if (field.formatSearchText) {
    fieldOverrides.formatSearchText = value => field.formatSearchText(value, field);
  }
  const merged = mergeOptionFieldRenderer(fromRegistry, fieldOverrides);
  return withOptionFieldDefaults(merged, field);
}

/**
 * @typedef {import('./optionFields').GroupOptionFieldConfig & { renderer: import('./optionFields').GroupOptionFieldRenderer; columnMode: string|null }} NormalizedGroupOptionField
 */

/**
 * @param {import('./optionFields').GroupOptionFieldConfig[]} optionFields
 * @param {object} options
 */
export function normalizeGroupOptionFields(
  optionFields,
  {
    registry = getDefaultOptionFieldRegistry(),
    instanceRenderers = {},
    optionFieldsOnUnknownType = 'skip',
    hasSaveApi = false
  } = {}
) {
  if (!Array.isArray(optionFields) || !optionFields.length) {
    return [];
  }
  const keys = new Set();
  /** @type {NormalizedGroupOptionField[]} */
  const result = [];

  optionFields.forEach(field => {
    if (!field || !field.key) {
      return;
    }
    if (keys.has(field.key)) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.warn(`[GroupSelect] duplicate optionFields key "${field.key}", skip.`);
      }
      return;
    }
    keys.add(field.key);

    const renderer = resolveRendererForField(field, registry, instanceRenderers);
    if (!renderer.renderForm && field.renderType) {
      const typeKey = field.renderType;
      if (!warnedUnknownTypes.has(typeKey)) {
        warnedUnknownTypes.add(typeKey);
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.warn(`[GroupSelect] unknown optionField renderType "${typeKey}" for key "${field.key}".`);
        }
      }
      if (optionFieldsOnUnknownType === 'error') {
        result.push(
          Object.assign({}, field, {
            renderer: withOptionFieldDefaults(
              {
                renderForm: ({ formatMessage }) => formatMessage({ id: 'GroupSelectOptionFieldUnknown' }, { type: typeKey })
              },
              field
            ),
            columnMode: null
          })
        );
      }
      return;
    }
    if (!renderer.renderForm) {
      return;
    }

    const columnMode = resolveOptionFieldColumnMode(field, renderer, { hasSaveApi });
    result.push(Object.assign({}, field, { renderer, columnMode }));
  });

  return result;
}

export function getGroupOptionFieldsFormData(group, normalizedFields) {
  if (!normalizedFields?.length) {
    return {};
  }
  return normalizedFields.reduce((acc, field) => {
    const renderer = field.renderer;
    let value;
    if (group) {
      value = renderer.getValueFromItem?.(group, field);
    }
    if (value === undefined) {
      value = renderer.getDefaultValue?.(field);
    }
    if (value !== undefined) {
      acc[field.key] = value;
    }
    return acc;
  }, {});
}

export function applyGroupOptionFieldsToPayload(payload, { normalizedFields, existingOptions } = {}) {
  if (!normalizedFields?.length) {
    return payload;
  }
  const next = Object.assign({}, payload);
  const optionsPatch = {};

  normalizedFields.forEach(field => {
    if (!Object.prototype.hasOwnProperty.call(next, field.key)) {
      return;
    }
    const value = next[field.key];
    delete next[field.key];
    const fragment = field.renderer.valueToOptions?.(value, field) || { [field.key]: value === undefined ? null : value };
    Object.assign(optionsPatch, fragment);
  });

  if (Object.keys(optionsPatch).length) {
    next.options = Object.assign({}, existingOptions, next.options, optionsPatch);
  }
  return next;
}

/**
 * @param {object} item
 * @param {unknown} nextValue
 * @param {NormalizedGroupOptionField} field
 */
export function buildOptionPatchFromValue(item, nextValue, field) {
  const fragment = field.renderer.valueToOptions?.(nextValue, field) || { [field.key]: nextValue === undefined ? null : nextValue };
  const existingOptions = item?.options || {};
  return Object.assign({}, existingOptions, fragment);
}

export function getOptionFieldSearchTexts(item, normalizedFields) {
  if (!normalizedFields?.length) {
    return [];
  }
  return normalizedFields
    .filter(field => field.searchable)
    .map(field => {
      const value = field.renderer.getValueFromItem?.(item, field);
      return field.renderer.formatSearchText?.(value, field) ?? field.renderer.formatDisplayValue?.(value, field) ?? '';
    })
    .filter(text => text != null && String(text).length > 0);
}

/** @visibleForTesting */
export function resetOptionFieldUnknownTypeWarnings() {
  warnedUnknownTypes.clear();
}