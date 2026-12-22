const defaultRegistry = createOptionFieldRegistry();

/**
 * @returns {import('./optionFields').OptionFieldRegistry}
 */
export function createOptionFieldRegistry(initial = {}) {
  const map = new Map(Object.entries(initial));

  return {
    register(type, renderer, { override = false } = {}) {
      if (!type) {
        return;
      }
      if (map.has(type) && !override) {
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.warn(`[GroupSelect] optionFieldRenderer "${type}" already registered, skip. Use override: true to replace.`);
        }
        return;
      }
      map.set(type, renderer);
    },
    unregister(type) {
      map.delete(type);
    },
    get(type) {
      return map.get(type);
    },
    has(type) {
      return map.has(type);
    }
  };
}

export function registerOptionFieldRenderer(type, renderer, options) {
  return defaultRegistry.register(type, renderer, options);
}

export function unregisterOptionFieldRenderer(type) {
  return defaultRegistry.unregister(type);
}

export function getOptionFieldRenderer(type) {
  return defaultRegistry.get(type);
}

export function getDefaultOptionFieldRegistry() {
  return defaultRegistry;
}

/**
 * @param {string} namespace
 */
export function createNamespacedOptionFieldRegistry(namespace, baseRegistry = defaultRegistry) {
  const prefix = `${namespace}.`;
  return {
    register(shortType, renderer, options) {
      baseRegistry.register(`${prefix}${shortType}`, renderer, options);
    },
    unregister(shortType) {
      baseRegistry.unregister(`${prefix}${shortType}`);
    },
    get(shortType) {
      return baseRegistry.get(`${prefix}${shortType}`);
    },
    type(shortType) {
      return `${prefix}${shortType}`;
    }
  };
}

export default defaultRegistry;