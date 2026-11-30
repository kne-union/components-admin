import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'kne-webhook-current-environment';

const EnvironmentContext = createContext({
  current: null,
  select: () => {},
  clear: () => {}
});

const readStored = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** 模块内当前环境（id / name / region），持久化到 localStorage */
export const EnvironmentProvider = ({ children }) => {
  const [current, setCurrent] = useState(readStored);

  const select = useCallback(env => {
    const next = env
      ? {
          id: env.id,
          name: env.name,
          region: env.region || 'default'
        }
      : null;
    setCurrent(next);
    if (next) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const clear = useCallback(() => select(null), [select]);

  const value = useMemo(() => ({ current, select, clear }), [current, select, clear]);

  return <EnvironmentContext.Provider value={value}>{children}</EnvironmentContext.Provider>;
};

export const useEnvironment = () => useContext(EnvironmentContext);

export default EnvironmentContext;
