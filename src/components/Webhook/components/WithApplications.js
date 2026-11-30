import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';

const getApi = (apis, path) => path.split('.').reduce((target, key) => target?.[key], apis);

/** 加载一页参考数据（应用、事件类型等），用于筛选项、表单下拉与名称映射 */
export const WithList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, api, params, children }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  return (
    <Fetch
      {...Object.assign({}, getApi(apis, api), { params: Object.assign({ currentPage: 1, perPage: 100 }, params) })}
      render={({ data, reload }) => children({ list: data?.pageData || [], reload })}
    />
  );
});

const WithApplications = ({ children }) => (
  <WithList api="webhookApplication.list">{({ list, reload }) => children({ applications: list, reload })}</WithList>
);

export default WithApplications;
