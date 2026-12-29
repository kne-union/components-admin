import { requestApi } from './utils';

export const PRIVACY_FIELDS = ['actorId', 'visitorId'];
const YEAR = 365 * 24 * 3600 * 1000;
const LIMIT = 100;

// 接口调用没有访客字段，传入会被忽略而返回全部数据，因此只按用户查
const SOURCES = {
  actorId: [
    ['session', 'session'],
    ['event', 'event'],
    ['api_call', 'apiCall']
  ],
  visitorId: [
    ['session', 'session'],
    ['event', 'event']
  ]
};

/** 查找一个 ID 名下的数据：按身份类型返回各类记录数（最多数到 100）与最近时间；failed 表示有查询未完成 */
export const findUserData = async ({ apis, ajax, value, app }, now = Date.now()) => {
  let failed = false;
  const matches = await Promise.all(
    PRIVACY_FIELDS.map(async field => {
      const counts = await Promise.all(
        SOURCES[field]
          .filter(([, group]) => apis[group]?.list)
          .map(async ([kind, group]) => {
            const params = Object.assign({ [field]: value, from: now - YEAR, to: now, limit: LIMIT }, app ? { app } : {});
            const { ok, data } = await requestApi(ajax, apis[group].list, { params, showError: false });
            if (!ok) failed = true;
            const list = data?.pageData || [];
            const times = list.map(item => Number(item.lastSeenAt || item.occurredAt || item.startedAt) || 0);
            return { kind, count: list.length, more: !!data?.nextCursor, lastAt: Math.max(0, ...times) };
          })
      );
      const found = counts.filter(item => item.count > 0);
      return { field, counts: found, lastAt: Math.max(0, ...found.map(item => item.lastAt)) };
    })
  );
  return { matches: matches.filter(item => item.counts.length), failed };
};
