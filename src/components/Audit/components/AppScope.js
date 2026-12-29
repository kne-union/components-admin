import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { getCenterApps, readStoredApp, resolveApp, storeApp } from '../center';
import { AuditContext, useAudit } from './hooks';

/** 中心模式的应用选项；URL 中的应用可能已被删除，历史数据仍可查询 */
export const getAppOptions = (formatMessage, center, current) => {
  const options = getCenterApps(center).map(({ app, label, self }) => ({
    value: app,
    label: self ? formatMessage({ id: 'SelfApp' }, { app }) : label
  }));
  if (current && !options.some(item => item.value === current)) options.push({ value: current, label: current });
  return options;
};

/** 中心模式下必须指定应用的页面：把应用写入 URL 并记住选择，切换入口在各页面的筛选项里 */
const AppScope = ({ fallback, children }) => {
  const context = useAudit();
  const { apis, center } = context;
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const api = apis.app?.list;
  const requested = searchParams.get('app');
  const app = resolveApp(center, requested, readStoredApp(api));

  useEffect(() => {
    if (!app) return;
    if (getCenterApps(center).some(item => item.app === app)) storeApp(api, app);
    if (requested === app) return;
    const params = new URLSearchParams(searchParams);
    params.set('app', app);
    setSearchParams(params, { replace: true, state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, requested]);

  if (!app || requested !== app) return fallback;
  return <AuditContext.Provider value={{ ...context, app }}>{children}</AuditContext.Provider>;
};

export default AppScope;
