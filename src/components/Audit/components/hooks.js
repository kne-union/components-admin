import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { readQuery, requestApi, toParams, toSearch } from '../utils';

/** 页面共享上下文，字段见 createPage；app 仅在中心模式且页面必须指定应用时存在 */
export const AuditContext = createContext({});
export const useAudit = () => useContext(AuditContext);
export const useFeature = name => useAudit().hasFeature?.(name) || false;

/** 按参数拉取数据；params 为 null 时不请求，过期响应直接丢弃；silent 用于辅助信息 */
export const useRequest = (api, params = {}, nonce = 0, silent = false) => {
  const { ajax } = useAudit();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ key: null });
  const paramsKey = params ? JSON.stringify(params) : null;
  const key = paramsKey === null ? null : `${api?.url}|${nonce}-${version}|${paramsKey}`;

  useEffect(() => {
    if (key === null) return undefined;
    let active = true;
    requestApi(ajax, api, Object.assign({ params: JSON.parse(paramsKey) }, silent ? { showError: false } : null)).then(result => {
      if (active) setState({ key, ok: result.ok, data: result.data });
    });
    return () => {
      active = false;
    };
    // ajax / api 由宿主注入且可能每次新建引用，只按 key 触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setVersion(value => value + 1), []);
  const setData = useCallback(data => setState(prev => ({ ...prev, data })), []);
  const done = key !== null && state.key === key;
  return {
    loading: key !== null && !done,
    error: done && !state.ok,
    data: done ? state.data : null,
    // 重新请求期间沿用上一次结果，避免整页闪烁
    latest: state.ok ? state.data : null,
    reload,
    setData
  };
};

/** 同步到 URL 的筛选条件；params 在条件变化或刷新时重新计算，翻页与导出共用同一时间窗 */
export const useQuery = (keys, ranges) => {
  const { app } = useAudit();
  const [searchParams, setSearchParams] = useSearchParams();
  // 保留来源地址等路由状态，避免改筛选后丢失返回位置
  const { state } = useLocation();
  const [version, setVersion] = useState(0);
  const queryKey = toSearch(readQuery(searchParams, app ? keys.filter(key => key !== 'app') : keys));
  const query = useMemo(() => readQuery(new URLSearchParams(queryKey), keys), [queryKey, keys]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const params = useMemo(() => toParams(app ? { ...query, app } : query, ranges), [query, ranges, version, app]);

  const setQuery = useCallback(
    next => {
      const nextApp = app ? next.app || app : next.app;
      const search = toSearch({ ...next, app: nextApp });
      if (nextApp === app && toSearch({ ...next, app: undefined }) === queryKey) {
        setVersion(value => value + 1);
      } else {
        setSearchParams(search, { replace: true, state });
      }
    },
    [queryKey, setSearchParams, app, state]
  );
  const refresh = useCallback(() => setVersion(value => value + 1), []);
  return { query, params, version, setQuery, refresh };
};

/** 列表条件由外部（菜单、下钻链接）改变时返回新的 key，页面自身写入 URL 时保持不变 */
export const useExternalKey = search => {
  const written = useRef(null);
  const [state, setState] = useState({ search, key: 0 });
  if (state.search !== search) {
    setState({ search, key: written.current === search ? state.key : state.key + 1 });
  }
  const mark = useCallback(value => (written.current = value), []);
  return [state.key, mark];
};

/** 游标列表逐页追加，用于时间线这类非表格内容 */
export const useCursorList = (api, params) => {
  const { ajax } = useAudit();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ list: [], cursor: null, status: 'loading' });
  const active = useRef(0);
  const paramsKey = JSON.stringify(params);

  const load = async (cursor, list) => {
    const token = (active.current += 1);
    setState({ list, cursor, status: 'loading' });
    const { ok, data } = await requestApi(ajax, api, { params: Object.assign({ limit: 50 }, JSON.parse(paramsKey), cursor ? { cursor } : {}) });
    if (token !== active.current) return;
    setState(
      ok ? { list: [...list, ...(data?.pageData || [])], cursor: data?.nextCursor || null, status: 'done' } : { list, cursor, status: 'error' }
    );
  };

  useEffect(() => {
    load(null, []);
    return () => {
      active.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, version]);

  return {
    list: state.list,
    loading: state.status === 'loading',
    error: state.status === 'error',
    hasMore: !!state.cursor,
    loadMore: () => load(state.cursor, state.list),
    reload: () => setVersion(value => value + 1)
  };
};
