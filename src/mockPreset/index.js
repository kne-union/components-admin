import { globalInit } from '../preset';
import { getApis } from '@components/Apis';
import { enums as taskEnums } from '@components/Task';
import { enums as intlAdminEnums } from '@components/IntlAdmin';
import merge from 'lodash/merge';
import localStorage from '@kne/local-storage';
import { filterPageData } from '@components/MessageQueue/utils';
import { filterMessagePageData, getTemplateVariables, buildExampleProps } from '@components/MessageManger/utils';
import { renderTemplate } from '@kne/message-template';

import taskListRaw from './task-list.json';
import signatureList from './signature-list.json';
import intlAdminData from './intl-admin-data.json';
import adminUserList from './admin-user-list.json';
import userInfo from './user-info.json';
import superAdminInfo from './super-admin-info.json';
import groupList from './group-list.json';
import tenantData from './tenant-data.json';
import tenantAdminData from './tenant-admin-data.json';
import messageQueueList from './message-queue-list.json';
import deadLetterList from './dead-letter-list.json';
import traceList from './trace-list.json';
import messageMangerData from './message-manger-data.json';
import oidcData from './oidc-data.json';
import mailGatewayMock, { mailGatewayData } from './mail-gateway';
import createMailSettingMock from './mail-setting';
import createMfaSettingMock, { getTenantMfaConfig } from './mfa-setting';
import { buildTaskStatisticsOverview } from './task-statistics';
import { enums as mailGatewayEnums } from '@components/MailGateway';
import fileManagerMock from './file-manager';
import appManagerMock from './app-manager';
import fileList from './file-list.json';
import webhookMock from './webhook';
import auditMock, { auditCenterMock } from './audit';
import { createPlatformLinkAjax } from './withPlatformLinkAjax';

/** mock 用相对偏移生成未来 startTime，避免写死日期过期后看不到相对执行文案 */
const enrichTaskPageData = (pageData = []) =>
  pageData.map(item => {
    if (item == null || item.startTimeOffsetMs == null) {
      return item;
    }
    const { startTimeOffsetMs, ...rest } = item;
    return Object.assign({}, rest, {
      startTime: new Date(Date.now() + Number(startTimeOffsetMs)).toISOString()
    });
  });

const taskList = Object.assign({}, taskListRaw, {
  data: Object.assign({}, taskListRaw.data, {
    pageData: enrichTaskPageData(taskListRaw.data?.pageData || []),
    totalCount: (taskListRaw.data?.pageData || []).length
  })
});

export {
  taskList,
  signatureList,
  intlAdminData,
  adminUserList,
  userInfo,
  superAdminInfo,
  groupList,
  tenantData,
  tenantAdminData,
  messageQueueList,
  deadLetterList,
  traceList,
  messageMangerData,
  mailGatewayData,
  fileList
};

const messageTemplates = () => messageMangerData.templates.pageData;
const findMessageTemplate = id => messageTemplates().find(item => String(item.id) === String(id));

const collectOrgSubtreeIds = (orgs, rootId) => {
  const ids = new Set([String(rootId)]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const org of orgs) {
      const id = String(org.id);
      const parentId = org.parentId != null && org.parentId !== '' ? String(org.parentId) : null;
      if (parentId && ids.has(parentId) && !ids.has(id)) {
        ids.add(id);
        changed = true;
      }
    }
  }
  return [...ids];
};

// 示例内按租户记住开通的权限 code，便于演示 TenantApps 开关后的刷新结果
const tenantPermissionCodes = {};

const orgLinkConfigMock = () => ({
  enabled: false,
  syncSupported: true,
  sourceOptions: [
    { value: 'wecom', label: '企业微信' },
    { value: 'dingtalk', label: '钉钉' }
  ]
});

const thirdLoginConfigMock = () => ({
  sourceOptions: [
    { value: 'wecom', label: '企业微信' },
    { value: 'dingtalk', label: '钉钉' },
    { value: 'beisen', label: '北森' }
  ],
  list: []
});

const normalizeTenantUserStatusFilter = status => {
  const s = status != null ? String(status).trim() : '';
  if (s === 'active') return 'open';
  if (s === 'inactive') return 'closed';
  if (s === 'open' || s === 'closed') return s;
  return '';
};

const loadFilteredTenantUserList = ({ params } = {}) =>
  import('./tenant-data.json').then(({ default: data }) => {
    const filter = params?.filter || {};
    let pageData = data.userList?.pageData || [];
    if (filter.tenantOrgId) {
      const orgIds = collectOrgSubtreeIds(data.orgList || [], filter.tenantOrgId);
      pageData = pageData.filter(item => {
        const ids = new Set();
        if (Array.isArray(item.tenantOrgIds)) {
          item.tenantOrgIds.forEach(id => ids.add(String(id)));
        }
        if (item.tenantOrg?.id) {
          ids.add(String(item.tenantOrg.id));
        }
        return [...ids].some(id => orgIds.includes(id));
      });
    }
    const statusFilter = normalizeTenantUserStatusFilter(filter.status);
    if (statusFilter) {
      pageData = pageData.filter(item => item.status === statusFilter);
    }
    if (filter.keyword) {
      const keyword = String(filter.keyword).toLowerCase();
      pageData = pageData.filter(item => [item.name, item.email, item.phone].filter(Boolean).join(' ').toLowerCase().includes(keyword));
    }
    const totalCount = pageData.length;
    const perPage = Number(params?.perPage) || pageData.length || 20;
    const currentPage = Number(params?.currentPage) || 1;
    const start = (currentPage - 1) * perPage;
    pageData = pageData.slice(start, start + perPage);
    return { pageData, totalCount };
  });

const parseMockDateTime = value => {
  if (!value) {
    return NaN;
  }
  return new Date(String(value).replace(' ', 'T')).getTime();
};

const isWithinRange = (value, { startTime, endTime } = {}) => {
  const time = parseMockDateTime(value);
  if (Number.isNaN(time)) {
    return false;
  }
  if (startTime && time < new Date(startTime).getTime()) {
    return false;
  }
  if (endTime && time > new Date(endTime).getTime()) {
    return false;
  }
  return true;
};

/** 示例页暂停 / 启动定时任务的状态（按行 id） */
const mockPausedSchedules = new Set();
const toScheduleId = ({ type, targetType, targetId } = {}) => [type, targetType ?? '', targetId ?? ''].join('|').replace(/\|\|$/, '');

export const loadFilteredTaskList = ({ params } = {}) =>
  import('./task-list.json').then(({ default: data }) => {
    const filter = params?.filter || {};
    let pageData = enrichTaskPageData(data.data?.pageData || []);

    ['id', 'targetId', 'type', 'status', 'runnerType'].forEach(key => {
      if (filter[key] != null && filter[key] !== '') {
        pageData = pageData.filter(item => String(item[key]) === String(filter[key]));
      }
    });

    if (filter.targetName) {
      const keyword = String(filter.targetName).toLowerCase();
      pageData = pageData.filter(item =>
        String(item.input?.name || '')
          .toLowerCase()
          .includes(keyword)
      );
    }

    if (filter.createdAt) {
      pageData = pageData.filter(item => isWithinRange(item.createdAt, filter.createdAt));
    }

    if (filter.completedAt) {
      pageData = pageData.filter(item => isWithinRange(item.completedAt, filter.completedAt));
    }

    const sort = params?.sort || {};
    const sortEntries = Object.entries(sort).filter(([, direction]) => direction);
    if (sortEntries.length > 0) {
      pageData = pageData.slice().sort((a, b) => {
        for (const [key, direction] of sortEntries) {
          const av = a?.[key] == null ? 0 : new Date(a[key]).getTime() || String(a[key]);
          const bv = b?.[key] == null ? 0 : new Date(b[key]).getTime() || String(b[key]);
          if (av === bv) continue;
          const cmp = av > bv ? 1 : -1;
          return String(direction).toUpperCase() === 'DESC' ? -cmp : cmp;
        }
        return 0;
      });
    }

    const totalCount = pageData.length;
    const perPage = Number(params?.perPage) || 20;
    const currentPage = Number(params?.currentPage) || 1;
    const start = (currentPage - 1) * perPage;

    // 与 @kne/fastify-task GET /list 一致：列表不返回 output / error，查看时走 detail
    return {
      pageData: pageData.slice(start, start + perPage).map(({ output, error, ...item }) => item),
      totalCount
    };
  });

const loadFilteredRoleList = ({ params } = {}) =>
  import('./tenant-data.json').then(({ default: data }) => {
    const filter = params?.filter || {};
    let pageData = data.roleList.pageData || [];
    if (filter.type) {
      pageData = pageData.filter(item => item.type === filter.type);
    }
    if (filter.keyword) {
      const keyword = String(filter.keyword).toLowerCase();
      pageData = pageData.filter(item => [item.name, item.code, item.description].filter(Boolean).join(' ').toLowerCase().indexOf(keyword) >= 0);
    }
    if (filter.status) {
      pageData = pageData.filter(item => item.status === filter.status);
    }
    return { pageData, totalCount: pageData.length };
  });

const mcpCatalogMock = [
  {
    operationId: 'clientProjectList',
    method: 'GET',
    path: '/api/v1/client/project/list',
    summary: '项目列表',
    tags: ['client'],
    enabled: true,
    scenarios: ['项目'],
    confirm: false
  },
  {
    operationId: 'clientProjectCreate',
    method: 'POST',
    path: '/api/v1/client/project/create',
    summary: '创建项目',
    tags: ['client'],
    enabled: false,
    scenarios: [],
    confirm: true
  },
  {
    operationId: 'clientPing',
    method: 'GET',
    path: '/api/v1/client/ping',
    summary: '健康检查',
    tags: ['client'],
    enabled: true,
    scenarios: ['系统'],
    confirm: false
  }
];

const upsertMcpAllowlist = data => {
  const hit = mcpCatalogMock.find(item => item.method === data?.method && item.path === data?.path);
  if (hit) {
    Object.assign(hit, {
      enabled: data.enabled !== false,
      scenarios: Array.isArray(data.scenarios) ? data.scenarios : hit.scenarios,
      confirm: data.confirm !== undefined ? !!data.confirm : hit.confirm
    });
  }
  return { ...(hit || data), id: hit?.path || 'mock' };
};

// 示例切换租户会话（availableList / switchDefaultTenant / oidc.switchTenant 共用）
const mockOidcState = { tenantId: 'tenant-1' };

const apis = merge({}, getApis(), webhookMock, auditMock, {
  fileManager: fileManagerMock,
  appManager: appManagerMock,
  mcp: {
    catalog: {
      operations: {
        loader: () => ({ pageData: mcpCatalogMock, totalCount: mcpCatalogMock.length })
      }
    },
    allowlist: {
      create: {
        loader: ({ data } = {}) => upsertMcpAllowlist(data)
      },
      batch: {
        loader: ({ data } = {}) => (data?.items || []).map(upsertMcpAllowlist)
      }
    },
    keys: {
      list: {
        loader: () => ({
          pageData: [
            { id: 'mcp_key_demo_1', name: 'Cursor', secret: 'sk_••••••••••••', createdAt: '2026-11-20T08:00:00.000Z' },
            { id: 'mcp_key_demo_2', name: 'Claude Code', secret: 'sk_••••••••••••', createdAt: '2026-11-18T10:30:00.000Z' }
          ],
          totalCount: 2
        })
      },
      create: {
        loader: ({ data } = {}) => ({
          id: `mcp_key_${Date.now()}`,
          name: data?.name || 'MCP Key',
          secret: `sk_live_${Math.random().toString(36).slice(2, 14)}`
        })
      },
      remove: {
        loader: () => ({ success: true })
      }
    }
  },
  task: {
    list: {
      loader: loadFilteredTaskList
    },
    logs: {
      loader: ({ params } = {}) => {
        const now = Date.now();
        const pageData = [
          { id: `${params?.taskId}-log-3`, taskId: params?.taskId, message: '任务执行完成', data: { code: 0 }, createdAt: new Date(now - 60000).toISOString() },
          { id: `${params?.taskId}-log-2`, taskId: params?.taskId, message: '处理中', data: { step: 'process', progress: 50 }, createdAt: new Date(now - 120000).toISOString() },
          { id: `${params?.taskId}-log-1`, taskId: params?.taskId, message: '开始执行', data: null, createdAt: new Date(now - 180000).toISOString() }
        ];
        return { pageData, totalCount: pageData.length };
      }
    },
    detail: {
      loader: ({ params } = {}) =>
        import('./task-list.json').then(({ default: data }) => {
          const task = enrichTaskPageData(data.data?.pageData || []).find(item => String(item.id) === String(params?.id));
          if (!task) throw new Error('任务不存在');
          return task;
        })
    },
    schedules: {
      loader: ({ params } = {}) => {
        const nextBeat = (minutes) => new Date(Math.ceil(Date.now() / (minutes * 60000)) * minutes * 60000).toISOString();
        const { filter = {}, sort = {} } = params || {};
        const time = (value) => (value ? new Date(value).getTime() : null);
        const sortGetters = { nextRunAt: (item) => item.nextRunAt, lastRunAt: (item) => item.lastRun?.completedAt, endAt: (item) => item.endAt };
        const [sortKey, sortDirection] = Object.entries(sort).find(([, direction]) => direction) || ['nextRunAt', 'ASC'];
        const range = filter.nextRunAt || {};
        const list = [
          {
            id: 'email_notification|project|1',
            type: 'email_notification',
            name: '秋季校招项目',
            targetType: 'project',
            targetId: '1',
            schedule: { every: 3, unit: 'hour', endAt: '2027-06-29T16:00:00.000Z' },
            endAt: '2027-06-29T16:00:00.000Z',
            running: true,
            nextRunAt: nextBeat(180),
            lastRun: { taskId: '1009', status: 'success', completedAt: new Date(Date.now() - 3600000).toISOString() }
          },
          {
            id: 'email_notification|project|2',
            type: 'email_notification',
            name: '管培生项目',
            targetType: 'project',
            targetId: '2',
            schedule: { every: 2, unit: 'day', sendAt: '09:00', timezone: 'Asia/Shanghai', endAt: null },
            endAt: null,
            running: true,
            nextRunAt: nextBeat(1440),
            lastRun: { taskId: '1003', status: 'failed', completedAt: new Date(Date.now() - 86400000).toISOString() }
          },
          {
            id: 'email_notification|project|3',
            type: 'email_notification',
            name: '春季招聘项目',
            targetType: 'project',
            targetId: '3',
            schedule: { every: 1, unit: 'day', sendAt: '10:00', endAt: '2026-11-30T16:00:00.000Z' },
            endAt: '2026-11-30T16:00:00.000Z',
            status: 'ended',
            endedAt: '2026-11-30T16:00:00.000Z',
            running: true,
            nextRunAt: null,
            lastRun: { taskId: '0998', status: 'success', completedAt: '2026-11-30T02:00:01.000Z' }
          },
          { id: 'data_sync', type: 'data_sync', name: null, targetType: null, targetId: null, schedule: { cron: '0 9 * * 1-5', timezone: 'Asia/Shanghai' }, endAt: null, running: false, nextRunAt: null, lastRun: null }
        ].map((item) => {
          if (item.status === 'ended') return item;
          const paused = mockPausedSchedules.has(item.id);
          return Object.assign({}, item, {
            status: paused ? 'paused' : item.running ? 'running' : 'stopped',
            pauseScope: paused ? (item.targetId ? 'target' : 'type') : null,
            pausedAt: paused ? new Date().toISOString() : null,
            endedAt: null
          });
        });
        return list
          .filter(
            (item) =>
              (!filter.type || item.type === filter.type) &&
              (!filter.targetName || (item.name || '').includes(filter.targetName)) &&
              (!filter.status || item.status === filter.status) &&
              (!filter.lastRunStatus || (filter.lastRunStatus === 'none' ? !item.lastRun : item.lastRun?.status === filter.lastRunStatus)) &&
              (!range.startTime || time(item.nextRunAt) >= time(range.startTime)) &&
              (!range.endTime || time(item.nextRunAt) <= time(range.endTime))
          )
          .sort((x, y) => {
            const a = time(sortGetters[sortKey](x));
            const b = time(sortGetters[sortKey](y));
            if (a === b) return 0;
            if (a == null) return 1;
            if (b == null) return -1;
            return sortDirection === 'DESC' ? b - a : a - b;
          });
      }
    },
    pauseSchedule: {
      loader: ({ data } = {}) => {
        mockPausedSchedules.add(toScheduleId(data));
        return { code: 0, data: { ...data, status: 'paused' } };
      }
    },
    resumeSchedule: {
      loader: ({ data } = {}) => {
        mockPausedSchedules.delete(toScheduleId(data));
        return { code: 0, data: { ...data, status: 'running' } };
      }
    },
    cancel: {
      loader: () => {
        return { code: 0, data: { success: true } };
      }
    },
    retry: {
      loader: () => {
        return { code: 0, data: { success: true } };
      }
    },
    statistics: {
      getOverview: {
        loader: ({ params }) => buildTaskStatisticsOverview(params?.range || '7d')
      },
      sse: {
        loader: () => {
          const now = new Date();
          const currentHour = now.getHours();
          const hourlyTrend = [];
          const hourlyTrendByStatus = [];
          const hourlyTrendByType = [];
          for (let h = 0; h <= currentHour; h++) {
            const success = Math.floor(Math.random() * 6) + 1;
            const failed = Math.floor(Math.random() * 3);
            const running = Math.floor(Math.random() * 2);
            const pending = Math.floor(Math.random() * 3);
            const waiting = Math.floor(Math.random() * 2);
            const canceled = Math.floor(Math.random() * 2);
            const total = success + failed + running + pending + waiting + canceled;
            const exportCount = Math.floor(total * 0.6);
            const importCount = total - exportCount;
            hourlyTrend.push({ hour: h, count: total });
            if (success > 0) hourlyTrendByStatus.push({ hour: h, status: 'success', count: success });
            if (failed > 0) hourlyTrendByStatus.push({ hour: h, status: 'failed', count: failed });
            if (running > 0) hourlyTrendByStatus.push({ hour: h, status: 'running', count: running });
            if (pending > 0) hourlyTrendByStatus.push({ hour: h, status: 'pending', count: pending });
            if (waiting > 0) hourlyTrendByStatus.push({ hour: h, status: 'waiting', count: waiting });
            if (canceled > 0) hourlyTrendByStatus.push({ hour: h, status: 'canceled', count: canceled });
            if (exportCount > 0) hourlyTrendByType.push({ hour: h, type: 'export', count: exportCount });
            if (importCount > 0) hourlyTrendByType.push({ hour: h, type: 'import', count: importCount });
          }
          const totalTasks = hourlyTrend.reduce((sum, item) => sum + item.count, 0);
          const totalSuccess = hourlyTrendByStatus.filter(item => item.status === 'success').reduce((sum, item) => sum + item.count, 0);
          const totalFailed = hourlyTrendByStatus.filter(item => item.status === 'failed').reduce((sum, item) => sum + item.count, 0);
          const totalRunning = hourlyTrendByStatus.filter(item => item.status === 'running').reduce((sum, item) => sum + item.count, 0);
          const totalPending = hourlyTrendByStatus.filter(item => item.status === 'pending').reduce((sum, item) => sum + item.count, 0);
          const totalWaiting = hourlyTrendByStatus.filter(item => item.status === 'waiting').reduce((sum, item) => sum + item.count, 0);
          const totalCanceled = hourlyTrendByStatus.filter(item => item.status === 'canceled').reduce((sum, item) => sum + item.count, 0);
          const manualWaiting = Math.max(0, Math.floor(totalWaiting * 0.5));
          const systemWaiting = Math.max(0, totalWaiting - manualWaiting);
          const manualCompletedToday = Math.max(0, Math.floor(totalSuccess * 0.35));
          const systemCompletedToday = Math.max(0, totalSuccess - manualCompletedToday);
          // 看板 KPI：waiting 用 waitingByRunnerType；当日完成仅用顶层 completedToday（见 Task doc/api.md）
          return {
            date: now.toISOString().split('T')[0],
            totalTasks,
            byStatus: {
              success: totalSuccess,
              failed: totalFailed,
              running: totalRunning,
              pending: totalPending,
              waiting: totalWaiting,
              canceled: totalCanceled
            },
            byType: { export: Math.floor(totalTasks * 0.6), import: Math.ceil(totalTasks * 0.4) },
            byRunnerType: { manual: Math.floor(totalTasks * 0.4), system: Math.ceil(totalTasks * 0.6) },
            hourlyTrend,
            hourlyTrendByStatus,
            hourlyTrendByType,
            waitingByRunnerType: {
              manual: manualWaiting,
              system: systemWaiting
            },
            completedToday: {
              manual: manualCompletedToday,
              system: systemCompletedToday
            },
            waitingQueueMaxWaitMsByRunnerType: {
              manual: manualWaiting > 0 ? 180000 + Math.floor(Math.random() * 240000) : 0,
              system: systemWaiting > 0 ? 120000 + Math.floor(Math.random() * 180000) : 0
            },
            completedTodayTotalDurationMsByRunnerType: {
              manual: manualCompletedToday * (90000 + Math.floor(Math.random() * 120000)),
              system: systemCompletedToday * 60000
            },
            pendingByRunnerType: {
              manual: Math.max(0, Math.floor(totalPending * 0.45)),
              system: Math.max(0, totalPending - Math.floor(totalPending * 0.45))
            },
            runnerTypeStats: (() => {
              const manualTotal = Math.floor(totalTasks * 0.4);
              const systemTotal = Math.ceil(totalTasks * 0.6);
              const manualPending = Math.max(0, Math.floor(totalPending * 0.45));
              const systemPending = Math.max(0, totalPending - Math.floor(totalPending * 0.45));
              return {
                manual: {
                  total: manualTotal,
                  pending: manualPending,
                  executed: Math.max(0, manualTotal - manualPending),
                  waiting: manualWaiting
                },
                system: {
                  total: systemTotal,
                  pending: systemPending,
                  executed: Math.max(0, systemTotal - systemPending),
                  waiting: systemWaiting
                }
              };
            })(),
            todayDuration: {
              completedCount: totalSuccess + totalFailed + totalCanceled,
              successCount: totalSuccess,
              failedCount: totalFailed,
              canceledCount: totalCanceled,
              avgWaitingTime: Math.floor(Math.random() * 3000) + 500,
              avgExecutionTime: Math.floor(Math.random() * 8000) + 2000,
              avgTotalTime: Math.floor(Math.random() * 10000) + 3000,
              byType: {
                export: {
                  count: Math.max(1, Math.floor(totalSuccess * 0.35)),
                  avgWaitingTime: 800,
                  avgExecutionTime: 2200,
                  avgTotalTime: 3200
                },
                import: {
                  count: Math.max(1, Math.floor(totalSuccess * 0.25)),
                  avgWaitingTime: 1200,
                  avgExecutionTime: 3100,
                  avgTotalTime: 4500
                }
              },
              byTypeByRunnerType: {
                manual: {
                  export: { count: 2, avgWaitingTime: 900, avgExecutionTime: 2000, avgTotalTime: 3000 },
                  import: { count: 1, avgWaitingTime: 1100, avgExecutionTime: 2800, avgTotalTime: 4000 }
                },
                system: {
                  export: { count: 4, avgWaitingTime: 700, avgExecutionTime: 2400, avgTotalTime: 3400 },
                  import: { count: 3, avgWaitingTime: 1300, avgExecutionTime: 3300, avgTotalTime: 4800 }
                }
              }
            }
          };
        }
      }
    }
  },
  signature: {
    list: {
      loader: () => {
        return import('./signature-list.json').then(({ default: data }) => data.data);
      }
    },
    create: {
      loader: () => ({
        appId: `app_${Date.now()}`,
        secretKey: `sk_${Math.random().toString(36).substr(2, 32)}`
      })
    },
    update: {
      loader: () => ({ success: true })
    },
    remove: {
      loader: () => ({ success: true })
    },
    verify: {
      loader: () => ({ result: true, message: '验证成功' })
    }
  },
  intlAdmin: {
    langType: {
      list: {
        loader: ({ data, params } = {}) => {
          const requestParams = params || data || {};
          const currentPage = Number(requestParams.currentPage) || 1;
          const perPage = Number(requestParams.perPage) || 10;
          return import('./intl-admin-data.json').then(({ default: fileData }) => {
            const pageData = fileData.langType.pageData || [];
            const langLibRows = (fileData.langLib?.pageData || []).filter(item => item.locale);
            const entryCountByLocale = {};
            langLibRows.forEach(item => {
              entryCountByLocale[item.locale] = (entryCountByLocale[item.locale] || 0) + 1;
            });
            const defaultLang = pageData.find(item => item.isDefault);
            const defaultEntryCount = defaultLang ? entryCountByLocale[defaultLang.code] || 0 : 0;
            const enriched = pageData.map(item =>
              Object.assign({}, item, {
                entryCount: entryCountByLocale[item.code] || 0,
                defaultEntryCount
              })
            );
            const start = (currentPage - 1) * perPage;
            return {
              pageData: enriched.slice(start, start + perPage),
              totalCount: enriched.length
            };
          });
        }
      },
      create: {
        loader: () => ({ id: Date.now() })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      setDefault: {
        loader: () => ({ code: 0 })
      },
      move: {
        loader: () => ({ code: 0, data: { moved: true } })
      },
      translateRemaining: {
        loader: () => ({ code: 0, data: { createdCount: 1 } })
      }
    },
    langLib: {
      namespaces: {
        loader: () =>
          import('./intl-admin-data.json').then(({ default: fileData }) => {
            const namespaces = [...new Set((fileData.langLib?.pageData || []).map(item => item.namespace).filter(Boolean))].sort();
            return {
              pageData: namespaces.map(namespace => ({ namespace })),
              totalCount: namespaces.length
            };
          })
      },
      list: {
        loader: ({ data, params } = {}) => {
          const requestParams = params || data || {};
          const currentPage = Number(requestParams.currentPage) || 1;
          const perPage = Number(requestParams.perPage) || 5;
          const namespace = requestParams.namespace || requestParams.filter?.namespace;
          return import('./intl-admin-data.json').then(({ default: fileData }) => {
            // 与后端一致：返回扁平词条列表，树形由前端 transformData 组装
            let pageData = (fileData.langLib.pageData || []).filter(item => item.locale);
            if (namespace) {
              pageData = pageData.filter(item => item.namespace === namespace);
            }
            const start = (currentPage - 1) * perPage;
            return {
              pageData: pageData.slice(start, start + perPage),
              totalCount: pageData.length
            };
          });
        }
      },
      create: {
        loader: () => ({ id: Date.now() })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      },
      review: {
        loader: () => ({ code: 0 })
      },
      regenerate: {
        loader: () => ({ code: 0 })
      },
      copyToNamespace: {
        loader: () => ({ code: 0, data: { createdCount: 1, skippedCount: 0 } })
      }
    }
  },
  admin: {
    getUserList: {
      loader: () => {
        return import('./admin-user-list.json').then(({ default: data }) => data);
      }
    },
    addUser: {
      loader: () => ({ id: Date.now() })
    },
    saveUser: {
      loader: () => ({ code: 0 })
    },
    resetUserPassword: {
      loader: () => ({ code: 0 })
    },
    setSuperAdmin: {
      loader: () => ({ code: 0 })
    },
    setUserNormal: {
      loader: () => ({ code: 0 })
    },
    setUserClose: {
      loader: () => ({ code: 0 })
    },
    getSuperAdminInfo: {
      loader: () => {
        return import('./super-admin-info.json').then(({ default: data }) => data.data);
      }
    },
    initSuperAdmin: {
      // 示例里稍作延迟，便于看到初始化中的 UI
      loader: () => new Promise(resolve => setTimeout(() => resolve({}), 1200))
    }
  },
  user: {
    getUserInfo: {
      loader: () => {
        return import('./user-info.json').then(({ default: data }) => data.data);
      }
    },
    saveUserInfo: {
      loader: () => ({ code: 0 })
    }
  },
  group: {
    list: {
      loader: () => {
        return import('./group-list.json').then(({ default: data }) => data.data);
      }
    },
    groupList: {
      loader: ({ params } = {}) => {
        const tree = [
          {
            id: 1,
            code: 'frontend',
            name: '前端开发',
            description: '前端相关技能',
            color: '#007AFF',
            children: [
              { id: 11, code: 'frontend-react', name: 'React', parentId: 1, description: 'React 生态', color: '#34C759' },
              { id: 12, code: 'frontend-vue', name: 'Vue', parentId: 1, description: 'Vue 生态' }
            ]
          },
          {
            id: 2,
            code: 'backend',
            name: '后端开发',
            description: '后端相关技能',
            color: '#FF9500',
            children: [
              { id: 21, code: 'backend-java', name: 'Java', parentId: 2, description: 'Java 技术栈' },
              { id: 22, code: 'backend-node', name: 'Node.js', parentId: 2, description: 'Node.js 技术栈' }
            ]
          },
          {
            id: 3,
            code: 'ai',
            name: '人工智能',
            description: 'AI 相关技能',
            color: '#AF52DE',
            children: []
          }
        ];
        if (params?.output === 'list') {
          const flatten = (nodes, parentId = null) => {
            const result = [];
            (nodes || []).forEach(node => {
              result.push({
                id: node.id,
                code: node.code,
                name: node.name,
                description: node.description,
                color: node.color,
                parentId: node.parentId != null ? node.parentId : parentId
              });
              if (node.children?.length) {
                result.push(...flatten(node.children, node.id));
              }
            });
            return result;
          };
          return flatten(tree);
        }
        return tree;
      }
    },
    create: {
      loader: ({ data } = {}) => ({
        id: Date.now(),
        code: data?.code || `g_${Date.now().toString(36)}`,
        name: data?.name
      })
    },
    save: {
      loader: ({ data } = {}) => ({
        id: data?.id || Date.now(),
        code: data?.code || `g_${Date.now().toString(36)}`,
        name: data?.name
      })
    },
    remove: {
      loader: () => ({ code: 0 })
    }
  },
  tenant: {
    thirdLogin: {
      loader: () => import('./third-login-info.json').then(({ default: data }) => data.data)
    },
    thirdLoginResult: {
      loader: ({ data } = {}) => {
        return import('./third-login-result.json').then(({ default: res }) => {
          // 示例页不自动跳转，便于观察登录成功态；redirect 仍会随请求传入
          const base = data?.platform === 'dingtalk' ? res.dingtalk : res.data;
          return Object.assign({}, base, {
            platform: data?.platform || base.platform,
            redirectUrl: null
          });
        });
      }
    },
    availableList: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) =>
          Object.assign({}, data.availableTenantList, {
            // 与 mockOidc / switchDefaultTenant 共用当前租户，示例里切换后角标能对上
            defaultTenantId: mockOidcState.tenantId
          })
        );
      }
    },
    switchDefaultTenant: {
      loader: ({ data } = {}) => {
        if (data?.tenantId) {
          mockOidcState.tenantId = data.tenantId;
        }
        return {};
      }
    },
    getUserInfo: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => ({
          tenantUserInfo: data.tenantUserInfo,
          company: data.company,
          tenant: data.tenantList.pageData[0],
          userInfo: data.tenantUserInfo
        }));
      }
    },
    getLanguages: {
      loader: () => {
        return import('./tenant-admin-data.json').then(({ default: data }) => ({
          supportLanguage: data.tenantDetail?.supportLanguage || ['zh-CN', 'en-US'],
          defaultLanguage: data.tenantDetail?.defaultLanguage || 'zh-CN'
        }));
      }
    },
    companyDetail: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.company);
      }
    },
    companySave: {
      loader: () => ({ code: 0 })
    },
    orgList: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.orgList);
      }
    },
    orgCreate: {
      loader: () => ({ id: `dept-${Date.now()}` })
    },
    orgSave: {
      loader: () => ({ code: 0 })
    },
    orgRemove: {
      loader: () => ({ code: 0 })
    },
    orgBatchImport: {
      loader: () => ({
        code: 0,
        data: { createdOrgs: 2, createdUsers: 1, reusedUsers: 0, rowCount: 2 }
      })
    },
    orgLinkConfig: {
      loader: orgLinkConfigMock
    },
    orgLinkSave: {
      loader: () => ({ code: 0 })
    },
    orgLinkCancel: {
      loader: () => ({ code: 0 })
    },
    orgLinkSync: {
      loader: () => ({ code: 0 })
    },
    mailSetting: createMailSettingMock(),
    mfaSetting: createMfaSettingMock(),
    thirdLoginConfig: {
      loader: thirdLoginConfigMock
    },
    thirdLoginConfigSave: {
      loader: () => ({ code: 0 })
    },
    thirdLoginConfigCancel: {
      loader: () => ({ code: 0 })
    },
    thirdLoginBindToken: {
      loader: () => ({ url: 'https://example.com/third-login-bind?token=mock' })
    },
    thirdLoginUnbind: {
      loader: () => ({ code: 0 })
    },
    userList: {
      loader: loadFilteredTenantUserList
    },
    userCreate: {
      loader: ({ data } = {}) => {
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { id: `user-${Date.now()}` };
      }
    },
    userSave: {
      loader: ({ data } = {}) => {
        if (data?.synced) {
          return { code: 0 };
        }
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { code: 0 };
      }
    },
    userRemove: {
      loader: () => ({ code: 0 })
    },
    sendOrgMessage: {
      loader: () => ({ code: 0 })
    },
    userSetStatus: {
      loader: () => ({ code: 0 })
    },
    userInviteToken: {
      loader: () => ({ token: `invite_${Date.now()}` })
    },
    userInviteMessage: {
      loader: () => ({ code: 0 })
    },
    role: {
      list: {
        loader: loadFilteredRoleList
      },
      create: {
        loader: () => ({ id: `role-${Date.now()}` })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      },
      permissionList: {
        loader: () => {
          return import('./tenant-data.json').then(({ default: data }) => data.permissionList);
        }
      },
      permissionSave: {
        loader: () => ({ code: 0 })
      }
    },
    sharedGroup: {
      list: {
        loader: () => {
          return import('./tenant-data.json').then(({ default: data }) => data.sharedGroupList);
        }
      },
      create: {
        loader: () => ({ id: `sg-${Date.now()}` })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      }
    },
    permission: {
      list: {
        loader: () => {
          return import('./tenant-data.json').then(({ default: data }) => data.permissionList);
        }
      }
    },
    // 旧名称别名，兼容示例文件
    getUserList: {
      loader: loadFilteredTenantUserList
    },
    createUser: {
      loader: ({ data } = {}) => {
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { id: `user-${Date.now()}` };
      }
    },
    saveUser: {
      loader: ({ data } = {}) => {
        if (data?.synced) {
          return { code: 0 };
        }
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { code: 0 };
      }
    },
    removeUser: {
      loader: () => ({ code: 0 })
    },
    getRoleList: {
      loader: loadFilteredRoleList
    },
    createRole: {
      loader: () => ({ id: `role-${Date.now()}` })
    },
    saveRole: {
      loader: () => ({ code: 0 })
    },
    removeRole: {
      loader: () => ({ code: 0 })
    },
    getPermissionList: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.permissionList);
      }
    },
    savePermission: {
      loader: () => ({ code: 0 })
    },
    getSharedGroupList: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.sharedGroupList);
      }
    },
    createSharedGroup: {
      loader: () => ({ id: `sg-${Date.now()}` })
    },
    saveSharedGroup: {
      loader: () => ({ code: 0 })
    },
    removeSharedGroup: {
      loader: () => ({ code: 0 })
    },
    setSharedGroupStatus: {
      loader: () => ({ code: 0 })
    },
    parseJoinToken: {
      loader: ({ data }) => {
        if (!data || !data.token || data.token === 'invalid') {
          return null;
        }
        return import('./tenant-data.json').then(({ default: data }) => {
          const sampleUser = data.userList.pageData[0];
          const positionName = sampleUser?.position;
          return {
            tenant: data.tenantList.pageData[0],
            tenantUser: Object.assign({}, data.tenantUserInfo, {
              roles: sampleUser?.roles,
              position: positionName,
              options: positionName ? { position: positionName } : {},
              tenantOrg: sampleUser?.tenantOrg,
              tenantOrgs: sampleUser?.tenantOrgs
            }),
            company: data.company,
            positionList: positionName ? [{ id: 'mock-position', name: positionName }] : []
          };
        });
      }
    },
    join: {
      loader: () => ({ code: 0 })
    }
  },
  file: {
    getUrl: {
      loader: ({ params }) => {
        if (params && params.id) {
          return params.id;
        }
        return 'https://picsum.photos/200/200';
      }
    },
    upload: async ({ file }) => ({
      data: {
        code: 0,
        data: { id: URL.createObjectURL(file), filename: file.name, contentType: file.type, size: file.size }
      }
    })
  },
  tenantAdmin: {
    list: {
      loader: () => {
        return import('./tenant-admin-data.json').then(({ default: data }) => data.tenantList);
      }
    },
    detail: {
      loader: ({ params } = {}) => {
        return import('./tenant-admin-data.json').then(({ default: data }) => {
          const managed = data.tenantList.pageData.find(item => item.id === params?.id && item.options?.managedBy);
          return managed
            ? Object.assign({}, data.tenantDetail, managed, { tenantCompany: { name: managed.name, logo: managed.logo } })
            : data.tenantDetail;
        });
      }
    },
    create: {
      loader: () => ({ id: `tenant-${Date.now()}` })
    },
    save: {
      loader: () => ({ code: 0 })
    },
    saveLanguages: {
      loader: ({ data } = {}) => ({
        code: 0,
        data: {
          supportLanguage: data?.supportLanguage || ['zh-CN'],
          defaultLanguage: data?.defaultLanguage || 'zh-CN'
        }
      })
    },
    remove: {
      loader: () => ({ code: 0 })
    },
    setStatus: {
      loader: () => ({ code: 0 })
    },
    companyDetail: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.company);
      }
    },
    companySave: {
      loader: () => ({ code: 0 })
    },
    orgList: {
      loader: () => {
        return import('./tenant-data.json').then(({ default: data }) => data.orgList);
      }
    },
    orgCreate: {
      loader: () => ({ id: `dept-${Date.now()}` })
    },
    orgSave: {
      loader: () => ({ code: 0 })
    },
    orgRemove: {
      loader: () => ({ code: 0 })
    },
    orgBatchImport: {
      loader: () => ({
        code: 0,
        data: { createdOrgs: 2, createdUsers: 1, reusedUsers: 0, rowCount: 2 }
      })
    },
    orgLinkConfig: {
      loader: orgLinkConfigMock
    },
    orgLinkSave: {
      loader: () => ({ code: 0 })
    },
    orgLinkCancel: {
      loader: () => ({ code: 0 })
    },
    orgLinkSync: {
      loader: () => ({ code: 0 })
    },
    mailSetting: createMailSettingMock({ admin: true }),
    mfaSetting: createMfaSettingMock(),
    thirdLoginConfig: {
      loader: thirdLoginConfigMock
    },
    thirdLoginConfigSave: {
      loader: () => ({ code: 0 })
    },
    thirdLoginConfigCancel: {
      loader: () => ({ code: 0 })
    },
    thirdLoginBindToken: {
      loader: () => ({ url: 'https://example.com/third-login-bind?token=mock' })
    },
    thirdLoginUnbind: {
      loader: () => ({ code: 0 })
    },
    userList: {
      loader: loadFilteredTenantUserList
    },
    userCreate: {
      loader: ({ data } = {}) => {
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { id: `user-${Date.now()}` };
      }
    },
    userSave: {
      loader: ({ data } = {}) => {
        if (data?.synced) {
          return { code: 0 };
        }
        const email = String(data?.email ?? '').trim();
        const phone =
          data?.phone == null || data?.phone === ''
            ? ''
            : String(typeof data.phone === 'object' ? (data.phone.phone ?? data.phone.value ?? '') : data.phone).trim();
        if (!email && !phone) {
          return { code: 400, msg: '手机号或邮箱不能同时为空' };
        }
        return { code: 0 };
      }
    },
    userRemove: {
      loader: () => ({ code: 0 })
    },
    sendOrgMessage: {
      loader: () => ({ code: 0 })
    },
    userSetStatus: {
      loader: () => ({ code: 0 })
    },
    userInviteToken: {
      loader: () => ({ token: `invite_${Date.now()}` })
    },
    userInviteMessage: {
      loader: () => ({ code: 0 })
    },
    role: {
      list: {
        loader: loadFilteredRoleList
      },
      create: {
        loader: () => ({ id: `role-${Date.now()}` })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      permissionList: {
        loader: () => {
          return import('./tenant-data.json').then(({ default: data }) => data.permissionList);
        }
      },
      permissionSave: {
        loader: () => ({ code: 0 })
      }
    },
    sharedGroup: {
      list: {
        loader: () => {
          return import('./tenant-data.json').then(({ default: data }) => data.sharedGroupList);
        }
      },
      create: {
        loader: () => ({ id: `sg-${Date.now()}` })
      },
      save: {
        loader: () => ({ code: 0 })
      },
      setStatus: {
        loader: () => ({ code: 0 })
      },
      remove: {
        loader: () => ({ code: 0 })
      }
    },
    permission: {
      list: {
        loader: ({ params } = {}) => {
          return import('./tenant-data.json').then(({ default: data }) =>
            Object.assign({}, data.permissionList, { codes: tenantPermissionCodes[params?.tenantId] || data.permissionList.codes })
          );
        }
      },
      save: {
        loader: ({ data } = {}) => {
          if (data?.tenantId) {
            tenantPermissionCodes[data.tenantId] = data.permissions || [];
          }
          return { code: 0 };
        }
      }
    },
    appendArgs: {
      loader: () => ({ code: 0 })
    },
    removeArg: {
      loader: () => ({ code: 0 })
    },
    appendCustomComponent: {
      loader: () => ({ code: 0 })
    },
    customComponentDetail: {
      loader: () => ({ content: '<div>Custom Component</div>' })
    },
    saveCustomComponent: {
      loader: () => ({ code: 0 })
    },
    copyCustomComponent: {
      loader: () => ({ code: 0 })
    },
    removeCustomComponent: {
      loader: () => ({ code: 0 })
    }
  },
  messageManger: {
    records: {
      list: {
        loader: ({ params }) => {
          return filterMessagePageData({
            pageData: messageMangerData.records.pageData,
            params,
            filters: {
              type: (item, value) => Number(item.type) === Number(value),
              code: (item, value) => item.code === value,
              name: (item, value) => item.name === value
            }
          });
        }
      },
      detail: {
        loader: ({ params }) => {
          return messageMangerData.records.pageData.find(item => String(item.id) === String(params?.id));
        }
      }
    },
    templates: {
      list: {
        loader: ({ params }) => {
          return filterPageData({
            pageData: messageTemplates(),
            params,
            filters: {
              type: (item, value) => Number(item.type) === Number(value),
              code: (item, value) => item.code === value,
              level: (item, value) => Number(item.level) === Number(value),
              status: (item, value) => Number(item.status) === Number(value),
              keyword: (item, value) => [item.name, item.code].some(text => String(text || '').includes(value))
            }
          });
        }
      },
      detail: {
        loader: ({ params, urlParams }) => findMessageTemplate(urlParams?.id || params?.id)
      },
      create: {
        loader: ({ data }) => {
          const template = Object.assign({ id: `tpl_${Date.now()}`, level: 1, status: 0, createdAt: new Date().toISOString() }, data, {
            updatedAt: new Date().toISOString()
          });
          messageMangerData.templates.pageData.unshift(template);
          return template;
        }
      },
      save: {
        loader: ({ urlParams, data }) => {
          const template = findMessageTemplate(urlParams?.id);
          if (!template || Number(template.level) === 0) {
            return { code: 403, msg: '系统模板不允许修改' };
          }
          return Object.assign(template, data, { updatedAt: new Date().toISOString() });
        }
      },
      remove: {
        loader: ({ urlParams }) => {
          const template = findMessageTemplate(urlParams?.id);
          if (!template || Number(template.level) === 0) {
            return { code: 403, msg: '系统模板不允许删除' };
          }
          messageMangerData.templates.pageData = messageTemplates().filter(item => item !== template);
          return {};
        }
      },
      setStatus: {
        loader: ({ urlParams, data }) => Object.assign(findMessageTemplate(urlParams?.id) || {}, { status: Number(data?.status) })
      },
      setTenantOpen: {
        loader: ({ urlParams, data }) => Object.assign(findMessageTemplate(urlParams?.id) || {}, { tenantOpen: !!data?.tenantOpen })
      },
      copy: {
        loader: ({ urlParams }) => {
          const source = findMessageTemplate(urlParams?.id);
          const codes = messageTemplates().map(item => item.code);
          let code = `${source.code}_copy`;
          for (let index = 2; codes.includes(code); index++) {
            code = `${source.code}_copy${index}`;
          }
          const template = Object.assign({}, source, {
            id: `tpl_${Date.now()}`,
            name: `${source.name}（副本）`,
            code,
            level: 1,
            status: 1,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          messageMangerData.templates.pageData.unshift(template);
          return template;
        }
      },
      render: {
        loader: ({ data }) => {
          const template = data?.templateId ? findMessageTemplate(data.templateId) : data?.template;
          const variables = getTemplateVariables(template);
          const props = data?.props || buildExampleProps(variables);
          if (Number(template.type) === 1) {
            return { type: 1, props, text: renderTemplate(template.content || '', props, { type: 'text' }) };
          }
          return {
            type: 0,
            props,
            subject: renderTemplate(template.subject || '', props, { type: 'text' }),
            html: renderTemplate(template.content || '', props, { type: 'html' })
          };
        }
      },
      send: {
        loader: () => ({ success: true, recordId: `record_${Date.now()}` })
      }
    },
    statistics: {
      getOverview: {
        loader: ({ params }) => {
          const range = params?.range || '7d';
          const now = new Date();
          const days = range === '1y' ? 365 : range === '3m' ? 90 : range === '1m' ? 30 : 7;
          const recentTrend = [];
          const recentTrendByType = [];
          for (let i = days - 1; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const emailCount = Math.floor(Math.random() * 30) + 5;
            const smsCount = Math.floor(Math.random() * 15) + 1;
            recentTrend.push({ date: dateStr, count: emailCount + smsCount });
            recentTrendByType.push({ date: dateStr, type: 0, count: emailCount });
            recentTrendByType.push({ date: dateStr, type: 1, count: smsCount });
          }
          const totalRecords = recentTrend.reduce((sum, item) => sum + item.count, 0);
          const emailTotal = recentTrendByType.filter(item => item.type === 0).reduce((sum, item) => sum + item.count, 0);
          const smsTotal = recentTrendByType.filter(item => item.type === 1).reduce((sum, item) => sum + item.count, 0);
          return {
            range,
            rangeLabel: range === '7d' ? '近7天' : range === '1m' ? '近1个月' : range === '3m' ? '近3个月' : '近1年',
            totalRecords,
            byType: { 0: emailTotal, 1: smsTotal },
            byCode: {
              welcome: Math.floor(totalRecords * 0.4),
              verify: Math.floor(totalRecords * 0.3),
              notification: Math.floor(totalRecords * 0.2),
              alert: totalRecords - Math.floor(totalRecords * 0.4) - Math.floor(totalRecords * 0.3) - Math.floor(totalRecords * 0.2)
            },
            templateStats: {
              total: messageMangerData.templates.pageData.length,
              byStatus: {
                0: messageMangerData.templates.pageData.filter(t => Number(t.status) === 0).length,
                1: messageMangerData.templates.pageData.filter(t => Number(t.status) === 1).length
              },
              byType: {
                0: messageMangerData.templates.pageData.filter(t => Number(t.type) === 0).length,
                1: messageMangerData.templates.pageData.filter(t => Number(t.type) === 1).length
              }
            },
            recentTrend,
            recentTrendByType
          };
        }
      },
      sse: {
        loader: () => {
          const now = new Date();
          const currentHour = now.getHours();
          const hourlyTrend = [];
          const hourlyTrendByType = [];
          for (let h = 0; h <= currentHour; h++) {
            const email = Math.floor(Math.random() * 8) + 2;
            const sms = Math.floor(Math.random() * 4);
            hourlyTrend.push({ hour: h, count: email + sms });
            hourlyTrendByType.push({ hour: h, type: 0, count: email });
            if (sms > 0) hourlyTrendByType.push({ hour: h, type: 1, count: sms });
          }
          const totalRecords = hourlyTrend.reduce((sum, item) => sum + item.count, 0);
          const emailTotal = hourlyTrendByType.filter(item => item.type === 0).reduce((sum, item) => sum + item.count, 0);
          const smsTotal = hourlyTrendByType.filter(item => item.type === 1).reduce((sum, item) => sum + item.count, 0);
          return {
            date: now.toISOString().split('T')[0],
            totalRecords,
            byType: { 0: emailTotal, 1: smsTotal },
            byCode: {
              welcome: Math.floor(totalRecords * 0.4),
              verify: Math.floor(totalRecords * 0.3),
              notification: totalRecords - Math.floor(totalRecords * 0.4) - Math.floor(totalRecords * 0.3)
            },
            hourlyTrend,
            hourlyTrendByType,
            intervalTrend: [],
            records: [
              {
                id: 'mock_record_1',
                name: 'demo@example.com',
                type: 0,
                code: 'welcome',
                createdAt: now.toISOString()
              }
            ]
          };
        }
      }
    }
  },
  mq: {
    message: {
      publish: {
        loader: ({ data }) => ({
          id: `msg_${Date.now()}`,
          traceId: data?.traceId || `trace_${Date.now()}`,
          status: 'PENDING',
          ...data
        })
      },
      list: {
        loader: ({ params }) => {
          return filterPageData({
            pageData: messageQueueList.pageData,
            params,
            filters: {
              topic: (item, value) => item.topic === value,
              status: (item, value) => item.status === value,
              traceId: (item, value) => item.traceId === value
            }
          });
        }
      }
    },
    deadLetter: {
      list: {
        loader: ({ params }) => {
          return filterPageData({
            pageData: deadLetterList.pageData,
            params,
            filters: {
              topic: (item, value) => item.topic === value,
              replayed: (item, value) => item.replayed === value
            }
          });
        }
      },
      replay: {
        loader: ({ data }) => {
          if (Array.isArray(data?.ids) && data.ids.length > 0) {
            return data.ids.map(id => ({ id, success: true, messageId: `msg_replay_${Date.now()}` }));
          }
          return {
            id: `msg_replay_${Date.now()}`,
            originalDeadLetterId: data?.id,
            status: 'PENDING'
          };
        }
      }
    },
    trace: {
      list: {
        loader: ({ params }) => {
          return filterPageData({
            pageData: traceList.pageData,
            params,
            filters: {
              topic: (item, value) => item.topic === value,
              messageId: (item, value) => item.messageId === value,
              event: (item, value) => item.event === value
            }
          });
        }
      },
      detail: {
        loader: ({ params }) => {
          const traceId = params?.traceId || 'trace_abc123';
          return traceList.pageData.filter(item => item.traceId === traceId);
        }
      }
    },
    dashboard: {
      getData: {
        loader: () => ({
          timestamp: Date.now(),
          current: {
            queueDepth: { byTopic: { 'order.created': 5, 'user.registered': 2, 'payment.completed': 1 }, total: 8 },
            consumedTotal: { byTopic: { 'order.created': 100, 'user.registered': 50 }, total: 150 },
            failedTotal: { byTopic: { 'email.send': 2, 'file.process': 1 }, total: 3 },
            dlqTotal: { byTopic: { 'email.send': 2, 'file.process': 1 }, total: 3 },
            consumeRate: { byTopic: { 'order.created': 0.5, 'user.registered': 0.3 }, total: 0.8 },
            failureRate: { byTopic: { 'email.send': 0.02 }, total: 0.02 },
            dlqRate: { byTopic: { 'email.send': 0.01 }, total: 0.01 },
            successRatio: 0.96,
            successRatioByTopic: { 'order.created': 0.96, 'user.registered': 0.98 }
          },
          timeSeries: {
            queueDepth: [
              { timestamp: Date.now() - 300000, 'order.created': 8, 'user.registered': 3 },
              { timestamp: Date.now() - 240000, 'order.created': 7, 'user.registered': 2 },
              { timestamp: Date.now() - 180000, 'order.created': 6, 'user.registered': 2 },
              { timestamp: Date.now() - 120000, 'order.created': 5, 'user.registered': 2 },
              { timestamp: Date.now() - 60000, 'order.created': 5, 'user.registered': 1 },
              { timestamp: Date.now(), 'order.created': 5, 'user.registered': 2 }
            ],
            consumeRate: [
              { timestamp: Date.now() - 300000, 'order.created': 0.5, 'user.registered': 0.3 },
              { timestamp: Date.now() - 240000, 'order.created': 0.6, 'user.registered': 0.2 },
              { timestamp: Date.now() - 180000, 'order.created': 0.4, 'user.registered': 0.4 },
              { timestamp: Date.now() - 120000, 'order.created': 0.5, 'user.registered': 0.3 },
              { timestamp: Date.now() - 60000, 'order.created': 0.5, 'user.registered': 0.3 },
              { timestamp: Date.now(), 'order.created': 0.5, 'user.registered': 0.3 }
            ],
            failureRate: [
              { timestamp: Date.now() - 300000, 'email.send': 0.02 },
              { timestamp: Date.now() - 240000, 'email.send': 0.01 },
              { timestamp: Date.now() - 180000, 'email.send': 0.03 },
              { timestamp: Date.now() - 120000, 'email.send': 0.02 },
              { timestamp: Date.now() - 60000, 'email.send': 0.01 },
              { timestamp: Date.now(), 'email.send': 0.02 }
            ],
            dlqRate: [
              { timestamp: Date.now() - 300000, 'email.send': 0.01 },
              { timestamp: Date.now() - 240000, 'email.send': 0.005 },
              { timestamp: Date.now() - 180000, 'email.send': 0.015 },
              { timestamp: Date.now() - 120000, 'email.send': 0.01 },
              { timestamp: Date.now() - 60000, 'email.send': 0.005 },
              { timestamp: Date.now(), 'email.send': 0.01 }
            ]
          }
        })
      }
    },
    queue: {
      depth: {
        loader: ({ params }) => {
          const list = messageQueueList.pageData.filter(item => item.status === 'PENDING' && (!params?.topic || item.topic === params.topic));
          return { depth: list.length };
        }
      },
      cleanup: {
        loader: () => ({ deleted: 3 })
      }
    }
  },
  oidc: {
    config: {
      loader: () => ({ mode: 'standalone', issuer: 'https://hr.example.com/oidc', clientId: 'hr-portal', audience: 'https://hr.example.com/api' })
    },
    interaction: {
      details: {
        loader: ({ urlParams }) => oidcData.interactions[urlParams?.uid] || oidcData.interactions['demo-login']
      },
      login: {
        loader: () => ({})
      },
      tenant: {
        loader: () => ({})
      },
      mfaSend: {
        loader: () => ({ phoneMasked: '138****5678', expiresIn: 300, resendAfter: 60 })
      },
      mfaVerify: {
        loader: () => ({})
      },
      mfaTotpBegin: {
        loader: () => ({
          secret: 'JBSWY3DPEHPK3PXP',
          otpauthUrl: 'otpauth://totp/OIDC:zhangsan%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=OIDC&algorithm=SHA1&digits=6&period=30'
        })
      },
      mfaTotpConfirm: {
        loader: () => ({ recoveryCodes: ['a1b2-c3d4', 'e5f6-7890', 'abcd-ef12', '3456-789a', 'bcde-f123', '4567-89ab', 'cdef-1234', '5678-9abc'] })
      },
      mfaWebauthnOptions: {
        loader: () => ({
          enroll: true,
          publicKey: {
            challenge: 'demo-challenge',
            rp: { id: 'localhost', name: 'OIDC' },
            user: { id: '1001', name: 'zhangsan@example.com', displayName: '张三' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
            timeout: 60000,
            attestation: 'none',
            excludeCredentials: []
          }
        })
      },
      mfaWebauthnVerify: {
        loader: ({ data }) =>
          data?.enroll === false ? {} : { recoveryCodes: ['a1b2-c3d4', 'e5f6-7890', 'abcd-ef12', '3456-789a', 'bcde-f123', '4567-89ab', 'cdef-1234', '5678-9abc'] }
      },
      mfaRecoveryReset: {
        loader: () => ({ recoveryCodes: ['1111-2222', '3333-4444', '5555-6666', '7777-8888', '9999-aaaa', 'bbbb-cccc', 'dddd-eeee', 'ffff-0000'] })
      },
      mfaRecoveryContinue: {
        loader: () => ({})
      },
      appMfaSend: {
        loader: () => ({ phoneMasked: '138****5678', emailMasked: 'z***@example.com', expiresIn: 300, resendAfter: 60 })
      },
      appMfaVerify: {
        loader: () => ({})
      },
      appMfaTotpBegin: {
        loader: () => ({
          secret: 'JBSWY3DPEHPK3PXP',
          otpauthUrl: 'otpauth://totp/OIDC:zhangsan%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=OIDC&algorithm=SHA1&digits=6&period=30'
        })
      },
      appMfaTotpConfirm: {
        loader: () => ({ recoveryCodes: ['a1b2-c3d4', 'e5f6-7890', 'abcd-ef12', '3456-789a', 'bcde-f123', '4567-89ab', 'cdef-1234', '5678-9abc'] })
      },
      appMfaWebauthnOptions: {
        loader: () => ({
          enroll: true,
          publicKey: {
            challenge: 'demo-challenge',
            rp: { id: 'localhost', name: 'OIDC' },
            user: { id: '1001', name: 'zhangsan@example.com', displayName: '张三' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
            timeout: 60000,
            attestation: 'none',
            excludeCredentials: []
          }
        })
      },
      appMfaWebauthnVerify: {
        loader: ({ data }) =>
          data?.enroll === false ? {} : { recoveryCodes: ['a1b2-c3d4', 'e5f6-7890', 'abcd-ef12', '3456-789a', 'bcde-f123', '4567-89ab', 'cdef-1234', '5678-9abc'] }
      },
      appMfaRecoveryReset: {
        loader: () => ({ recoveryCodes: ['1111-2222', '3333-4444', '5555-6666', '7777-8888', '9999-aaaa', 'bbbb-cccc', 'dddd-eeee', 'ffff-0000'] })
      },
      appMfaRecoveryContinue: {
        loader: () => ({})
      },
      confirm: {
        loader: () => ({})
      },
      abort: {
        loader: () => ({})
      }
    },
    client: {
      list: {
        loader: () => oidcData.clientList
      },
      create: {
        loader: ({ data }) => ({
          id: `c-${Date.now()}`,
          clientId: data?.clientId || `client_${Math.random().toString(36).slice(2, 14)}`,
          clientSecret:
            data?.metadata?.token_endpoint_auth_method === 'none'
              ? undefined
              : `cs_${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
        })
      },
      save: {
        loader: () => ({})
      },
      setStatus: {
        loader: () => ({})
      },
      remove: {
        loader: () => ({})
      },
      rotateSecret: {
        loader: () => ({
          clientId: 'report-service',
          clientSecret: `cs_${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
        })
      }
    },
    resourceServer: {
      list: {
        loader: () => oidcData.resourceServerList
      },
      create: {
        loader: () => ({ id: `rs-${Date.now()}` })
      },
      save: {
        loader: () => ({})
      },
      setStatus: {
        loader: () => ({})
      },
      remove: {
        loader: () => ({})
      }
    },
    key: {
      list: {
        loader: () => oidcData.keyList
      },
      rotate: {
        loader: () => oidcData.keyList
      }
    },
    session: {
      list: {
        loader: () => oidcData.sessionList
      },
      activeUsers: {
        loader: () => oidcData.activeUsers
      },
      revoke: {
        loader: () => ({})
      },
      revokeUser: {
        loader: ({ data }) => ({ grants: 3, sessions: data?.logout ? oidcData.sessionList.length : 0 })
      }
    },
    app: {
      list: {
        loader: ({ params } = {}) => {
          const filter = params?.filter || {};
          const pageData = oidcData.appList.pageData.filter(
            item =>
              (!filter.status || item.status === filter.status) &&
              (!filter.tenantMode || item.tenantMode === filter.tenantMode) &&
              (!filter.keyword || item.code.includes(filter.keyword) || item.name.includes(filter.keyword))
          );
          return { pageData, totalCount: pageData.length };
        }
      },
      detail: {
        loader: ({ params } = {}) => oidcData.appList.pageData.find(item => item.id === params?.id)
      },
      setStatus: {
        loader: () => ({})
      },
      remove: {
        loader: () => ({})
      }
    },
    appMfa: {
      config: {
        loader: () => ({ enabled: true })
      },
      reset: {
        loader: () => ({})
      }
    },
    tenantMfa: {
      config: {
        loader: getTenantMfaConfig
      },
      reset: {
        loader: () => ({})
      },
      adminReset: {
        loader: () => ({})
      }
    }
  },
  mailGateway: mailGatewayMock
});

const mockOidcClient = {
  config: { clientId: 'hr-portal', issuer: 'https://hr.example.com/oidc' },
  isAuthenticated: () => true,
  subscribe: () => () => {},
  login: async () => {},
  logout: async () => {},
  handleCallback: async () => ({ returnTo: '/' }),
  // 真实客户端会 login({tenantId, returnTo}) 整页跳转；示例里只更新当前租户，方便观察角标
  switchTenant: async (tenantId, { returnTo } = {}) => {
    await new Promise(resolve => setTimeout(resolve, 400));
    mockOidcState.tenantId = tenantId;
    return { tenantId, returnTo };
  },
  getTenantId: () => mockOidcState.tenantId,
  getAccessToken: async () => 'mock-access-token',
  getAuthHeaders: async () => ({ Authorization: 'Bearer mock-access-token' }),
  getTokenSet: () => null,
  getClaims: () => null,
  getIdTokenClaims: () => null
};

const demoTaskTypes = [
  { value: 'interview_report', description: '面试报告' },
  { value: 'data_export', description: '数据导出' },
  { value: 'email_notification', description: '邮件通知' },
  { value: 'video_processing', description: '视频处理' },
  { value: 'data_sync', description: '数据同步' },
  { value: 'report_generation', description: '报表生成' }
];

const resolveTaskTypeEnum = () => {
  const base = typeof taskEnums.taskType === 'function' ? taskEnums.taskType({ locale: 'zh-CN' }) : taskEnums.taskType || [];
  const merged = [...base];
  demoTaskTypes.forEach(item => {
    if (!merged.some(existing => String(existing.value) === String(item.value))) {
      merged.push(item);
    }
  });
  return merged;
};

const enums = Object.assign({}, taskEnums, intlAdminEnums, mailGatewayEnums, {
  taskType: resolveTaskTypeEnum(),
  messageStatus: [
    { value: 'PENDING', description: '等待执行', type: 'info' },
    { value: 'PROCESSING', description: '处理中', type: 'progress' },
    { value: 'COMPLETED', description: '已完成', type: 'success' },
    { value: 'FAILED', description: '失败', type: 'danger' }
  ],
  traceEvent: [
    { value: 'PUBLISHED', description: '消息发布', type: 'info' },
    { value: 'PROCESSING', description: '开始处理', type: 'progress' },
    { value: 'COMPLETED', description: '处理完成', type: 'success' },
    { value: 'FAILED', description: '处理失败', type: 'danger' },
    { value: 'MOVED_TO_DLQ', description: '进入死信', type: 'danger' },
    { value: 'REPLAYED', description: '死信重放', type: 'success' },
    { value: 'LOCK_RECOVERED', description: '锁定恢复', type: 'info' }
  ],
  mqBoolean: [
    { value: true, description: '是', type: 'success' },
    { value: false, description: '否', type: 'info' }
  ],
  messageManagerType: [
    { value: 0, description: '邮件', type: 'info' },
    { value: 1, description: '短信', type: 'success' }
  ],
  messageTemplateLevel: [
    { value: 0, description: '系统', type: 'info' },
    { value: 1, description: '业务', type: 'progress' }
  ],
  messageTemplateStatus: [
    { value: 0, description: '启用', type: 'success' },
    { value: 1, description: '禁用', type: 'info' }
  ],
  yesNo: [
    { value: 'yes', description: '是' },
    { value: 'no', description: '否' }
  ]
});

const handlePlatformLinkAjax = createPlatformLinkAjax();

/** 示例环境无真实 EventSource：按 url 命中 apis.*.sse.loader，定时推送以驱动实时看板 */
const findMockSseApi = url => {
  const path = String(url || '');
  if (path.includes('/task/statistics/sse')) return apis.task?.statistics?.sse;
  if (path.includes('/message/statistics/sse')) return apis.messageManger?.statistics?.sse;
  if (path.includes('/mq/dashboard/sse')) return apis.mq?.dashboard?.sse;
  return null;
};

const createMockAjaxSse =
  () =>
  ({ url, params, onOpen, onMessage, onError } = {}) => {
    let closed = false;
    let timerId = null;
    const intervalMs = Math.max(1, Number(params?.interval) || 5) * 1000;

    const push = async () => {
      if (closed) return;
      try {
        const api = findMockSseApi(url);
        if (typeof api?.loader !== 'function') {
          onError?.(new Error(`No mock SSE loader for ${url || ''}`));
          return;
        }
        const payload = await api.loader({ params, url });
        if (!closed) onMessage?.(payload);
      } catch (error) {
        if (!closed) onError?.(error);
      }
    };

    Promise.resolve().then(() => {
      if (closed) return;
      onOpen?.();
      push();
      timerId = setInterval(push, intervalMs);
    });

    return Promise.resolve({
      close: () => {
        closed = true;
        if (timerId != null) {
          clearInterval(timerId);
          timerId = null;
        }
      }
    });
  };

const ajax = async ({ loader, ...props }) => {
  if (!loader && props.url) {
    const mocked = await handlePlatformLinkAjax({ loader, ...props });
    if (mocked) {
      return mocked;
    }
    const { ajax: realAjax } = await globalInit();
    return realAjax({ loader, ...props });
  }
  if (loader) {
    return { data: { code: 0, data: await loader(props) } };
  }
  return { data: { code: 0, data: {} } };
};
ajax.sse = createMockAjaxSse();
// 上传类调用只传 url，按 url 找到对应的 mock loader
ajax.postForm = props => {
  const api = Object.values(fileManagerMock).find(item => item.url === props?.url);
  return ajax(Object.assign({ method: 'POST' }, props, api?.loader ? { loader: api.loader } : {}));
};

const preset = {
  ajax,
  locale: localStorage.getItem('X-User-Locale') || 'zh-CN',
  apis,
  enums,
  oidc: mockOidcClient,
  global: tenantData.global
};

export default preset;

// 独立审计中心模式的示例数据
export const auditCenterPreset = Object.assign({}, preset, {
  apis: Object.assign({}, apis, { audit: merge({}, apis.audit, auditCenterMock.audit) })
});
