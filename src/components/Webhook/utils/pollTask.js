import { requestApi } from '../utils';

const TERMINAL = new Set(['success', 'failed', 'canceled']);

/**
 * 若接口返回 async taskId，则轮询 apis.task.list 直到终态；同步结果原样返回。
 * mock / 静态 list 连续 miss 时提前结束，避免 playground 卡满 timeout。
 */
export const waitWebhookTask = async ({ ajax, apis, result, intervalMs = 1500, timeoutMs = 5 * 60 * 1000, missLimit = 3 } = {}) => {
  if (!result?.async || !result?.taskId) {
    return result;
  }
  const started = Date.now();
  let misses = 0;
  while (Date.now() - started < timeoutMs) {
    const { ok, data } = await requestApi(ajax, apis.task.list, {
      params: { 'filter[id]': result.taskId, currentPage: 1, perPage: 1 }
    });
    const task = ok ? data?.pageData?.[0] || data?.list?.[0] : null;
    if (!task) {
      misses += 1;
      if (misses >= missLimit) {
        // mock 环境 task.list 通常是静态数据，找不到真实 taskId：按原结果返回，避免卡死
        return Object.assign({}, result, { polled: false });
      }
    } else if (TERMINAL.has(task.status)) {
      if (task.status === 'failed') {
        const error = new Error(task.error || task.msg || 'task failed');
        error.task = task;
        throw error;
      }
      return Object.assign({}, task.output || {}, { taskId: task.id, status: task.status, async: true });
    } else {
      misses = 0;
    }
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
  const error = new Error('task timeout');
  error.taskId = result.taskId;
  throw error;
};
