import { useEffect, useState } from 'react';

/**
 * @param {import('./groupOptionFields').NormalizedGroupOptionField} field
 */
export default function useOptionFieldAsyncOptions(field) {
  const raw = field?.options;
  const [state, setState] = useState(() => ({
    options: Array.isArray(raw) ? raw : [],
    loading: typeof raw === 'function',
    error: null
  }));

  useEffect(() => {
    if (Array.isArray(raw)) {
      setState({ options: raw, loading: false, error: null });
      return undefined;
    }
    if (typeof raw !== 'function') {
      setState({ options: [], loading: false, error: null });
      return undefined;
    }
    let cancelled = false;
    setState(prev => ({ ...prev, loading: true, error: null }));
    Promise.resolve()
      .then(() => raw(field))
      .then(list => {
        if (cancelled) {
          return;
        }
        setState({ options: Array.isArray(list) ? list : [], loading: false, error: null });
      })
      .catch(error => {
        if (cancelled) {
          return;
        }
        setState({ options: [], loading: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, [field, raw]);

  return state;
}