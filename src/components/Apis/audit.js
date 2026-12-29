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
    event: records(`${prefix}/event`),
    apiCall: Object.assign(records(`${prefix}/api-call`), { body: get(`${prefix}/api-call/body`) }),
    action: records(`${prefix}/action`),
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
