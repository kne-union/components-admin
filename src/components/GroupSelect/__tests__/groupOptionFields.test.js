import {
  applyGroupOptionFieldsToPayload,
  getGroupOptionFieldsFormData,
  normalizeGroupOptionFields,
  resetOptionFieldUnknownTypeWarnings,
  buildOptionPatchFromValue
} from '../groupOptionFields';
import { createOptionFieldRegistry } from '../optionFieldRegistry';

describe('groupOptionFields', () => {
  beforeEach(() => {
    resetOptionFieldUnknownTypeWarnings();
  });

  test('applyGroupOptionFieldsToPayload merges into options and keeps other keys', () => {
    const fields = normalizeGroupOptionFields(
      [{ key: 'showOnClient', label: '展示', renderForm: () => null }],
      { registry: createOptionFieldRegistry() }
    );
    const payload = applyGroupOptionFieldsToPayload(
      { name: 'n', showOnClient: true },
      { normalizedFields: fields, existingOptions: { other: 1 } }
    );
    expect(payload.name).toBe('n');
    expect(payload.showOnClient).toBeUndefined();
    expect(payload.options).toEqual({ other: 1, showOnClient: true });
  });

  test('getGroupOptionFieldsFormData uses defaultValue', () => {
    const fields = normalizeGroupOptionFields(
      [
        {
          key: 'showOnClient',
          label: '展示',
          defaultValue: false,
          renderForm: () => null
        }
      ],
      { registry: createOptionFieldRegistry() }
    );
    expect(getGroupOptionFieldsFormData(null, fields)).toEqual({ showOnClient: false });
    expect(getGroupOptionFieldsFormData({ options: { showOnClient: true } }, fields)).toEqual({ showOnClient: true });
  });

  test('unknown renderType is skipped by default', () => {
    const fields = normalizeGroupOptionFields([{ key: 'x', label: 'X', renderType: 'missing' }], {
      registry: createOptionFieldRegistry()
    });
    expect(fields).toHaveLength(0);
  });

  test('buildOptionPatchFromValue', () => {
    const fields = normalizeGroupOptionFields(
      [{ key: 'flag', label: 'F', renderForm: () => null }],
      { registry: createOptionFieldRegistry() }
    );
    const patch = buildOptionPatchFromValue({ options: { a: 1 } }, true, fields[0]);
    expect(patch).toEqual({ a: 1, flag: true });
  });
});