import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { loadProbe } from './center';

/** { loading, center: { apps, selfApp } | null, features: string[], setCenter } */
export const CenterContext = createContext(null);
const FALLBACK = { loading: false, center: null, features: [], setCenter: () => {} };
export const useCenter = () => useContext(CenterContext) || FALLBACK;

const Loader = createWithRemoteLoader({ modules: ['components-core:Global@usePreset'] })(({ remoteModules, children }) => {
  const [usePreset] = remoteModules;
  const { apis, ajax } = usePreset() || {};
  const api = apis?.audit?.app?.list;
  const [state, setState] = useState(FALLBACK);
  const setCenter = useCallback(center => setState(prev => ({ loading: false, center, features: prev.features, setCenter })), []);
  const url = api?.url;
  const enabled = !!api;

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    loadProbe(ajax, api).then(({ center, features }) => active && setState({ loading: false, center, features, setCenter }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, url, setCenter]);

  const value = useMemo(() => (enabled && state === FALLBACK ? { ...FALLBACK, loading: true } : state), [enabled, state]);
  return <CenterContext.Provider value={value}>{children}</CenterContext.Provider>;
});

/** 模块内只探测一次是否为独立审计中心及可用功能 */
const CenterProvider = ({ children }) => (useContext(CenterContext) ? children : <Loader>{children}</Loader>);

export default CenterProvider;
