/** @type {Record<string, import('./createOptionFieldRenderer').BindingPreset>} */
export const OPTION_FIELD_BINDING_PRESETS = {
  toggle: {
    valueProp: 'checked',
    columnDefaultMode: 'inline',
    supportsInlineColumn: true
  },
  boolean: {
    valueProp: 'checked',
    columnDefaultMode: 'inline',
    supportsInlineColumn: true
  },
  text: {
    valueProp: 'value',
    columnDefaultMode: 'readonly',
    supportsInlineColumn: false
  },
  select: {
    valueProp: 'value',
    columnDefaultMode: 'readonly',
    supportsInlineColumn: false,
    usesOptions: true
  },
  date: {
    valueProp: 'value',
    columnDefaultMode: 'readonly',
    supportsInlineColumn: false
  },
  radio: {
    valueProp: 'value',
    columnDefaultMode: 'readonly',
    supportsInlineColumn: false,
    usesOptions: true
  }
};

export function getOptionFieldBindingPreset(name) {
  return OPTION_FIELD_BINDING_PRESETS[name];
}