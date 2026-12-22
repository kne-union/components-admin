import React from 'react';
import { Switch, Checkbox } from 'antd';
import { getOptionFieldBindingPreset } from './optionFieldBindingPresets';
import useOptionFieldAsyncOptions from './useOptionFieldAsyncOptions';

/** @typedef {import('./optionFieldBindingPresets').OPTION_FIELD_BINDING_PRESETS} BindingPreset */

/**
 * @param {Array<Record<string, unknown>>} options
 * @param {unknown} value
 * @param {string} labelKey
 * @param {string} valueKey
 */
export function resolveOptionLabel(options, value, labelKey = 'label', valueKey = 'value') {
  if (!options?.length || value == null) {
    return null;
  }
  const hit = options.find(opt => String(opt[valueKey]) === String(value));
  return hit ? hit[labelKey] : null;
}

function OptionFieldSelectForm({ field, FormInfo, formatMessage, disabled }) {
  const { options, loading } = useOptionFieldAsyncOptions(field);
  const { Select } = FormInfo.fields;
  const labelKey = field.labelKey || 'label';
  const valueKey = field.valueKey || 'value';
  const selectOptions = (options || []).map(opt => ({
    label: opt[labelKey],
    value: opt[valueKey]
  }));

  return (
    <Select
      name={field.key}
      label={field.label}
      rule={field.rule}
      disabled={disabled || field.disabled}
      loading={loading}
      options={selectOptions}
      allowClear
      {...(field.fieldProps || {})}
    />
  );
}

function createToggleColumnRenderer({ valueProp, Component }) {
  return ({ field, value, disabled, columnMode, onPatch }) => {
    if (columnMode !== 'inline' || !onPatch) {
      const checked = valueProp === 'checked' ? !!value : value;
      return valueProp === 'checked' ? (checked ? '是' : '否') : String(checked ?? '—');
    }
    return (
      <span onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} role="presentation">
        <Component
          size="small"
          disabled={disabled}
          checked={valueProp === 'checked' ? !!value : undefined}
          onClick={(...args) => {
            const e = args.find(arg => arg?.stopPropagation);
            e?.stopPropagation?.();
          }}
          onChange={(checkedOrEvent, _event) => {
            let next;
            if (typeof checkedOrEvent === 'boolean') {
              next = checkedOrEvent;
            } else if (checkedOrEvent?.target) {
              next = valueProp === 'checked' ? checkedOrEvent.target.checked : checkedOrEvent.target.value;
            }
            onPatch(next);
          }}
        />
      </span>
    );
  };
}

/**
 * @param {import('./optionFields').GroupOptionFieldRenderer & { form?: object; column?: object; display?: object; storage?: object; preset?: string }} config
 */
export function createOptionFieldRenderer(config = {}) {
  const preset = config.preset ? getOptionFieldBindingPreset(config.preset) : null;
  const valueProp = config.form?.valueProp || preset?.valueProp || 'value';
  const usesOptions = preset?.usesOptions || config.display?.usesOptions;

  const renderer = {
    supportsInlineColumn: config.column?.supportsInlineColumn ?? preset?.supportsInlineColumn ?? false,
    columnDefaultMode: config.column?.columnDefaultMode ?? preset?.columnDefaultMode ?? 'readonly',
    getValueFromItem: config.storage?.getValueFromItem,
    getDefaultValue: config.storage?.getDefaultValue,
    valueToOptions: config.storage?.valueToOptions,
    formatDisplayValue: config.display?.formatDisplayValue,
    formatSearchText: config.display?.formatSearchText,
    renderForm(ctx) {
      if (config.form?.renderForm) {
        return config.form.renderForm(ctx);
      }
      const { field, FormInfo, disabled } = ctx;
      const Component = config.form?.component;
      if (!Component) {
        return null;
      }
      if (usesOptions) {
        return <OptionFieldSelectForm field={field} FormInfo={FormInfo} formatMessage={ctx.formatMessage} disabled={disabled} />;
      }
      return (
        <Component
          name={field.key}
          label={field.label}
          rule={field.rule}
          disabled={disabled || field.disabled}
          {...(field.fieldProps || {})}
          {...(config.form?.mapProps ? config.form.mapProps(field, ctx) : {})}
        />
      );
    },
    renderColumn(ctx) {
      if (config.column?.renderColumn) {
        return config.column.renderColumn(ctx);
      }
      const { field, value, columnMode, onPatch, disabled, resolvedOptions } = ctx;
      if (valueProp === 'checked' || config.preset === 'toggle' || config.preset === 'boolean') {
        const Cmp = config.column?.inlineComponent || Checkbox;
        return createToggleColumnRenderer({ valueProp: 'checked', Component: columnMode === 'inline' ? Switch : Cmp })({
          field,
          value,
          disabled,
          columnMode,
          onPatch
        });
      }
      if (usesOptions) {
        const labelKey = field.labelKey || 'label';
        const valKey = field.valueKey || 'value';
        const opts = resolvedOptions || (Array.isArray(field.options) ? field.options : []);
        const label = resolveOptionLabel(opts, value, labelKey, valKey);
        return label ?? String(value ?? '—');
      }
      return renderer.formatDisplayValue?.(value, field) ?? String(value ?? '—');
    }
  };

  if (!renderer.formatDisplayValue && usesOptions) {
    renderer.formatDisplayValue = (value, field) => {
      const labelKey = field.labelKey || 'label';
      const valKey = field.valueKey || 'value';
      const opts = Array.isArray(field.options) ? field.options : [];
      return resolveOptionLabel(opts, value, labelKey, valKey) ?? String(value ?? '—');
    };
    renderer.formatSearchText = (value, field) => String(renderer.formatDisplayValue(value, field));
  }

  return renderer;
}

createOptionFieldRenderer.fromPreset = (presetName, overrides = {}) =>
  createOptionFieldRenderer(Object.assign({ preset: presetName }, overrides));

export default createOptionFieldRenderer;