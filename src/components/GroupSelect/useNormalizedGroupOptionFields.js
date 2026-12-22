import { useMemo } from 'react';
import { getDefaultOptionFieldRegistry } from './optionFieldRegistry';
import { normalizeGroupOptionFields } from './groupOptionFields';

export default function useNormalizedGroupOptionFields({
  optionFields,
  optionFieldRenderers,
  optionFieldRegistry,
  optionFieldsOnUnknownType = 'skip',
  hasSaveApi = false
}) {
  const registry = optionFieldRegistry || getDefaultOptionFieldRegistry();
  return useMemo(
    () =>
      normalizeGroupOptionFields(optionFields, {
        registry,
        instanceRenderers: optionFieldRenderers,
        optionFieldsOnUnknownType,
        hasSaveApi
      }),
    [optionFields, optionFieldRenderers, optionFieldsOnUnknownType, registry, hasSaveApi]
  );
}