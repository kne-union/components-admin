import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { loadProbe } from './center';

/** { loading, failed, center: { apps, selfApp } | null, features: string[], setCenter, retry } */
export const CenterContext = createContext(null);
const FALLBACK = { loading: false, failed: false, center: null, features: [], setCenter: () => {}, retry: () => {} };
export const useCenter = () => useContext(CenterContext) || FALLBACK;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const Loader = createWithRemoteLoader({ modules: ['components-core:Global@usePreset'] })(({ remoteModules, children }) => {
  const [usePreset] = remoteModules;
  const { apis, ajax } = usePreset() || {};
  const api = apis?.audit?.app?.list;
  const [state, setState] = useState(FALLBACK);
  const [nonce, setNonce] = useState(0);
  const setCenter = useCallback(center => setState(prev => ({ ...prev, loading: false, failed: false, center })), []);
  const retry = useCallback(() => {
    setState(FALLBACK);
    setNonce(value => value + 1);
  }, []);
  const url = api?.url;
  const enabled = !!api;

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    (async () => {
      let result = { center: null, features: [], failed: true };
      // 登录态尚未就绪时嗅探会失败；失败不能当成非中心，否则列表会漏掉必填的 app
      for (let attempt = 0; attempt < 3; attempt++) {
        result = await loadProbe(ajax, api);
        if (!result.failed || !active) break;
        // 超时或最后一次失败后不再空等
        if (result.timedOut || attempt === 2) break;
        await wait(500 * (attempt + 1) * (attempt + 1));
        if (!active) break;
      }
      if (active) setState({ loading: false, failed: !!result.failed, center: result.center, features: result.features, setCenter, retry });
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, url, nonce, setCenter, retry]);

  const value = useMemo(() => (enabled && state === FALLBACK ? { ...FALLBACK, loading: true, retry } : state), [enabled, state, retry]);
  return <CenterContext.Provider value={value}>{children}</CenterContext.Provider>;
});

/** 模块内只探测一次是否为独立审计中心及可用功能 */
const CenterProvider = ({ children }) => (useContext(CenterContext) ? children : <Loader>{children}</Loader>);

export default CenterProvider;
