import type { ReactNode } from 'react';

export type GroupOptionFieldColumnMode = 'inline' | 'readonly';

export interface GroupOptionFieldConfig {
  key: string;
  label: string;
  renderType?: string;
  defaultValue?: unknown;
  column?: boolean | { title?: string; width?: number; mode?: GroupOptionFieldColumnMode };
  searchable?: boolean;
  rule?: string;
  disabled?: boolean;
  options?: Array<Record<string, unknown>> | (() => Promise<Array<Record<string, unknown>>>);
  labelKey?: string;
  valueKey?: string;
  fieldProps?: Record<string, unknown>;
  renderForm?: (ctx: FormRenderContext) => ReactNode;
  renderColumn?: (ctx: ColumnRenderContext) => ReactNode;
  getValueFromItem?: (item: Record<string, unknown>, field: GroupOptionFieldConfig) => unknown;
  valueToOptions?: (value: unknown, field: GroupOptionFieldConfig) => Record<string, unknown>;
  formatDisplayValue?: (value: unknown, field: GroupOptionFieldConfig) => ReactNode;
  formatSearchText?: (value: unknown, field: GroupOptionFieldConfig) => string;
}

export interface GroupOptionFieldRenderer {
  renderForm?: (ctx: FormRenderContext) => ReactNode;
  renderColumn?: (ctx: ColumnRenderContext) => ReactNode;
  supportsInlineColumn?: boolean;
  columnDefaultMode?: GroupOptionFieldColumnMode;
  getValueFromItem?: (item: Record<string, unknown>, field: GroupOptionFieldConfig) => unknown;
  getDefaultValue?: (field: GroupOptionFieldConfig) => unknown;
  valueToOptions?: (value: unknown, field: GroupOptionFieldConfig) => Record<string, unknown>;
  formatDisplayValue?: (value: unknown, field: GroupOptionFieldConfig) => ReactNode;
  formatSearchText?: (value: unknown, field: GroupOptionFieldConfig) => string;
}

export interface FormRenderContext {
  field: GroupOptionFieldConfig;
  FormInfo: { fields: Record<string, React.ComponentType<Record<string, unknown>>> };
  formatMessage: (descriptor: { id: string }, values?: Record<string, unknown>) => string;
  disabled?: boolean;
}

export interface ColumnRenderContext {
  field: GroupOptionFieldConfig;
  item: Record<string, unknown>;
  value: unknown;
  disabled?: boolean;
  columnMode: GroupOptionFieldColumnMode;
  formatMessage: (descriptor: { id: string }, values?: Record<string, unknown>) => string;
  onPatch?: (nextValue: unknown) => void | Promise<void>;
  resolvedOptions?: Array<Record<string, unknown>>;
}

export interface OptionFieldRegistry {
  register: (type: string, renderer: GroupOptionFieldRenderer, options?: { override?: boolean }) => void;
  unregister: (type: string) => void;
  get: (type: string) => GroupOptionFieldRenderer | undefined;
  has: (type: string) => boolean;
}

export type OptionFieldsOnUnknownType = 'skip' | 'error';