import { useEffect } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import createOptionFieldRenderer from './createOptionFieldRenderer';
import { getDefaultOptionFieldRegistry } from './optionFieldRegistry';

/**
 * 消费方在应用根挂载；库不内置任何 renderType。
 * setups: [{ renderType, preset, component, overrides? }]
 */
const GroupOptionFieldRegistrySetup = createWithRemoteLoader({
  modules: ['components-core:FormInfo']
})(({ remoteModules, setups = [], registry = getDefaultOptionFieldRegistry() }) => {
  const [FormInfo] = remoteModules;

  useEffect(() => {
    if (!FormInfo || !Array.isArray(setups)) {
      return undefined;
    }
    setups.forEach(setup => {
      if (!setup?.renderType || !setup?.preset || !setup?.component) {
        return;
      }
      const renderer = createOptionFieldRenderer.fromPreset(setup.preset, {
        form: { component: setup.component },
        ...(setup.overrides || {})
      });
      registry.register(setup.renderType, renderer, { override: setup.override });
    });
    return undefined;
  }, [FormInfo, registry, setups]);

  return null;
});

export default GroupOptionFieldRegistrySetup;