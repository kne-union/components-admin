import { requestApi } from './utils';

export const IDENTITY_FIELDS = ['actorId', 'visitorId', 'bizId'];
const RECENT_KEY = 'AUDIT_RECENT_SEARCH';
const RECENT_LIMIT = 6;

const hasRows = data => (data?.pageData || []).length > 0;
const hasTrace = data => ['apiCalls', 'events', 'actions'].some(key => (data?.[key] || []).length > 0);

/** 每种 ID 的探测接口：任意一个有数据即命中。没有会话的后台用户、任务也可能留下接口或操作记录 */
const PROBES = [
  { field: 'traceId', sources: [['trace', 'detail', hasTrace]] },
  { field: 'sessionId', sources: [['session', 'detail', data => !!data?.sessionId]] },
  {
    field: 'actorId',
    sources: [
      ['session', 'list', hasRows],
      ['apiCall', 'list', hasRows],
      ['action', 'list', hasRows]
    ]
  },
  {
    field: 'visitorId',
    sources: [
      ['session', 'list', hasRows],
      ['event', 'list', hasRows]
    ]
  },
  {
    field: 'bizId',
    sources: [
      ['session', 'list', hasRows],
      ['apiCall', 'list', hasRows],
      ['action', 'list', hasRows]
    ]
  }
];

/**
 * 判断一个 ID 属于哪种类型，返回命中的字段；failed 表示除 ID 不存在外还有探测未完成。
 * 会话与链路不存在时后端返回错误，静默处理
 */
export const probeId = async ({ apis, ajax, value, app, range }) => {
  const matches = [];
  let answered = false;
  for (const { field, sources } of PROBES) {
    for (const [group, name, hit] of sources) {
      const api = apis[group]?.[name];
      if (!api) continue;
      const params = Object.assign({ [field]: value }, app ? { app } : {}, name === 'list' ? { ...range, limit: 1 } : {});
      const { ok, data } = await requestApi(ajax, api, { params, showError: false });
      if (ok) answered = true;
      if (ok && hit(data)) {
        matches.push(field);
        break;
      }
    }
  }
  return { matches, failed: !answered };
};

export const readRecent = () => {
  try {
    const list = JSON.parse(window.localStorage.getItem(RECENT_KEY));
    return Array.isArray(list) ? list.filter(item => item && item.field && item.value) : [];
  } catch (e) {
    return [];
  }
};

export const pushRecent = item => {
  const list = [item, ...readRecent().filter(prev => prev.field !== item.field || prev.value !== item.value)].slice(0, RECENT_LIMIT);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) {
    // 禁用本地存储时不保留检索记录
  }
};

export const clearRecent = () => {
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch (e) {
    // 同上
  }
};
