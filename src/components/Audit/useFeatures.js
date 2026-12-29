import { useEffect, useState } from 'react';
import { loadMenuProbe, readCachedCenter, readCachedFeatures } from './center';

const NONE = { features: [], center: false };

/** 模块之外的菜单（如平台管理）嗅探审计功能与中心模式；未启用时不请求 */
const useFeatures = (preset, enabled) => {
  const { apis, ajax } = preset || {};
  const api = enabled && ajax ? apis?.audit?.app?.list : null;
  const url = api ? api.url || 'mock' : null;
  const [probe, setProbe] = useState(() => (api ? { features: readCachedFeatures(api), center: readCachedCenter(api) } : NONE));

  useEffect(() => {
    if (url === null) return undefined;
    let active = true;
    loadMenuProbe(ajax, api).then(next => active && setProbe(next));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  return url === null ? NONE : probe;
};

export default useFeatures;
