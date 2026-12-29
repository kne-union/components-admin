/**
 * 审计管理 API 配置（对齐 @kne/fastify-audit）
 * 每项为 { url, method }，供 ajax 使用。
 */

const get = url => ({ url, method: 'GET' });
const post = url => ({ url, method: 'POST' });

const records = url => ({ list: get(`${url}/list`), detail: get(`${url}/detail`) });

const getAuditApis = (prefix = '/api/v1/audit') => ({
  audit: {
    overview: get(`${prefix}/overview`),
    traffic: get(`${prefix}/analytics/traffic`),
    trafficDetail: get(`${prefix}/analytics/traffic/detail`),
    event: records(`${prefix}/event`),
    apiCall: Object.assign(records(`${prefix}/api-call`), { body: get(`${prefix}/api-call/body`) }),
    action: records(`${prefix}/action`),
    apiStats: get(`${prefix}/analytics/api`),
    log: Object.assign(records(`${prefix}/log`), { context: get(`${prefix}/log/context`) }),
    issue: Object.assign(records(`${prefix}/issue`), { status: post(`${prefix}/issue/status`) }),
    sourcemap: {
      list: get(`${prefix}/sourcemap/list`),
      missing: get(`${prefix}/sourcemap/missing`),
      upload: post(`${prefix}/sourcemap/upload`),
      remove: post(`${prefix}/sourcemap/remove`)
    },
    alert: Object.assign(records(`${prefix}/alert`), {
      options: get(`${prefix}/alert/options`),
      rule: {
        list: get(`${prefix}/alert/rule/list`),
        save: post(`${prefix}/alert/rule/save`),
        remove: post(`${prefix}/alert/rule/remove`),
        test: post(`${prefix}/alert/rule/test`)
      }
    }),
    trace: { detail: get(`${prefix}/trace/detail`) },
    session: Object.assign(records(`${prefix}/session`), { timeline: get(`${prefix}/session/timeline`) }),
    export: get(`${prefix}/export`),
    setting: { detail: get(`${prefix}/setting/detail`), save: post(`${prefix}/setting/save`) },
    privacy: { remove: post(`${prefix}/privacy/remove`) },
    app: {
      list: get(`${prefix}/app/list`),
      create: post(`${prefix}/app/create`),
      save: post(`${prefix}/app/save`),
      remove: post(`${prefix}/app/remove`),
      key: { create: post(`${prefix}/app/key/create`), remove: post(`${prefix}/app/key/remove`) }
    }
  }
});

export default getAuditApis;
export { getAuditApis };
