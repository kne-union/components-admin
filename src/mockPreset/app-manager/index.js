/**
 * AdminLayout 示例用的 appManager mock（取自 components-app-manager 0.1.6 的 getApis 与 mockPreset）
 */
import merge from 'lodash/merge';
import createOpenApiMock from './open-api';
import createDataOpsMock from './data-ops';

const prefix = '/api/v1/app-manager';

const GET_PATHS = {
  linkAudit: '/app/{name}/link/audit',
  envSchema: '/app/env/schema',
  openApi: '/app/open-api',
  openApiRecords: '/app/open-api/records',
  openApiRecordsCount: '/app/open-api/records/count',
  versionList: '/app/version/list',
  versionDownload: '/app/version/download',
  migrationList: '/app/version/migration/list',
  migrationContent: '/app/version/migration/content',
  list: '/app/list',
  centerList: '/app/center/list',
  centerPublicList: '/app/center/public-list',
  detail: '/app/detail',
  logs: '/app/logs',
  logsStream: '/app/logs/stream',
  logsFiles: '/app/logs/files',
  logsDownload: '/app/logs/download',
  logsDownloadZip: '/app/logs/download-zip',
  load: '/app/load',
  loadStream: '/app/load/stream',
  deployStream: '/app/deploy/stream',
  deployDetail: '/app/deploy/detail',
  dbTables: '/app/db/tables',
  dbRows: '/app/db/rows',
  dbRow: '/app/db/row'
};

const POST_PATHS = {
  create: '/app/create',
  linkImport: '/app/link/import',
  linkSync: '/app/link/sync',
  linkSyncOne: '/app/{name}/link/sync',
  save: '/app/save',
  saveEnv: '/app/save-env',
  openApiToken: '/app/open-api/token',
  openApiRecordsSave: '/app/open-api/records/save',
  openApiRecordsRemove: '/app/open-api/records/remove',
  uploadVersion: '/app/version/upload',
  deploy: '/app/deploy',
  migrationSave: '/app/version/migration/save',
  migrationRemove: '/app/version/migration/remove',
  migrationAction: '/app/version/migration/action',
  start: '/app/start',
  stop: '/app/stop',
  restart: '/app/restart',
  remove: '/app/remove',
  logsRemove: '/app/logs/remove',
  dbTablesRegister: '/app/db/tables/register',
  dbTablesSyncOwned: '/app/db/tables/sync-owned',
  dbTablesUnregister: '/app/db/tables/unregister',
  dbRowSave: '/app/db/row/save',
  dbRowRemove: '/app/db/row/remove',
  dbRowRestore: '/app/db/row/restore',
  dbQuery: '/app/db/query',
  dbExport: '/app/db/export',
  dbCleanup: '/app/db/cleanup'
};

// 其余接口只返回空成功，带 loader 避免请求打到真实网络
const fallback = () => delay({});
const buildApis = (paths, method) =>
  Object.fromEntries(
    Object.entries(paths).map(([key, path]) => [
      key,
      Object.assign({ url: `${prefix}${path}`, method, loader: fallback }, method === 'GET' && { paramsType: 'params' })
    ])
  );

const now = Date.now();
const minutesAgo = minutes => new Date(now - minutes * 60 * 1000).toISOString();

const entriesOf = (name, list) => list.map(item => Object.assign({ showInCenter: true }, item, { url: `/app/${name}${item.path}` }));

let appStore = [
  {
    id: '1',
    name: 'hr-portal',
    label: '招聘门户',
    description: '面向候选人的职位浏览、投递与面试进度查询',
    icon: null,
    domain: 'jobs.example.com',
    port: 4001,
    status: 'running',
    currentVersionId: 'v-hr-3',
    category: 'recruit',
    isPublic: true,
    options: { category: 'recruit' },
    env: { ORIGIN: 'https://jobs.example.com', SMTP_PASSWORD: '********' },
    secretEnvKeys: ['SMTP_PASSWORD'],
    passthroughEnvKeys: [],
    entries: entriesOf('hr-portal', [
      { label: '候选人端', path: '/' },
      { label: '候选人移动端', path: '/mobile' },
      { label: 'HR 管理端', path: '/admin', showInCenter: false }
    ]),
    pathUrl: '/app/hr-portal/',
    createdAt: minutesAgo(60 * 24 * 30),
    updatedAt: minutesAgo(30)
  },
  {
    id: '2',
    name: 'interview-scheduler',
    label: '面试排期',
    description: '面试官日程同步与候选人自助预约',
    icon: null,
    domain: null,
    port: 4002,
    status: 'stopped',
    currentVersionId: 'v-is-1',
    category: 'recruit',
    isPublic: false,
    options: { category: 'recruit' },
    env: {},
    secretEnvKeys: [],
    passthroughEnvKeys: [],
    entries: entriesOf('interview-scheduler', [{ label: '面试排期', path: '/' }]),
    pathUrl: '/app/interview-scheduler/',
    createdAt: minutesAgo(60 * 24 * 12),
    updatedAt: minutesAgo(60 * 5)
  },
  {
    id: '3',
    name: 'talent-report',
    label: '人才报表',
    description: '招聘漏斗、渠道转化与用人部门满意度统计',
    icon: null,
    domain: null,
    port: null,
    status: 'error',
    currentVersionId: null,
    category: 'analytics',
    isPublic: true,
    options: { category: 'analytics' },
    message: 'health check timeout after 30000ms',
    env: {},
    secretEnvKeys: [],
    passthroughEnvKeys: [],
    entries: [],
    pathUrl: '/app/talent-report/',
    createdAt: minutesAgo(60 * 24 * 3),
    updatedAt: minutesAgo(10)
  }
];

const versionStore = {
  'hr-portal': [
    {
      id: 'v-hr-3',
      appName: 'hr-portal',
      version: '1.2.0',
      label: '新增面试进度查询',
      hasEnvSchema: true,
      sqlFiles: ['20261012_add_progress.sql'],
      createdAt: minutesAgo(60)
    },
    { id: 'v-hr-2', appName: 'hr-portal', version: '1.1.3', label: '修复职位搜索分页', hasEnvSchema: true, createdAt: minutesAgo(60 * 24 * 5) },
    { id: 'v-hr-1', appName: 'hr-portal', version: '1.0.0', label: '首个版本', hasEnvSchema: false, createdAt: minutesAgo(60 * 24 * 30) }
  ],
  'interview-scheduler': [
    {
      id: 'v-is-1',
      appName: 'interview-scheduler',
      version: '0.3.1',
      label: '支持企业微信日程',
      hasEnvSchema: true,
      createdAt: minutesAgo(60 * 24 * 12)
    }
  ],
  'talent-report': []
};

const findApp = name => appStore.find(item => item.name === name);

let idSeq = appStore.length;
const updateApp = (name, patch) => {
  const app = findApp(name);
  return app && Object.assign(app, patch, { updatedAt: new Date().toISOString() });
};

const toDetail = app =>
  Object.assign({}, app, {
    deployment: null,
    lastDeployment: null,
    pm2Config: app.pm2Config || { max_memory_restart: '512M' },
    pm2Defaults: {
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      max_memory_restart: '1G',
      max_restarts: 10,
      min_uptime: '5s',
      kill_timeout: 5000,
      merge_logs: true
    }
  });

const page = list => ({ pageData: list, totalCount: list.length });

const delay = (result, ms = 400) => new Promise(resolve => setTimeout(() => resolve(result), ms));

const mocks = {
  group: {
    groupList: {
      loader: () =>
        delay([
          { code: 'recruit', name: '招聘' },
          { code: 'analytics', name: '数据分析' }
        ])
    }
  },
  list: {
    loader: ({ params } = {}) => {
      const keyword = String(params?.filter?.keyword || params?.keyword || '').toLowerCase();
      const status = params?.filter?.status || params?.status;
      const list = appStore.filter(
        item =>
          (!status || item.status === status) &&
          (!keyword ||
            [item.name, item.label, item.description].some(text =>
              String(text || '')
                .toLowerCase()
                .includes(keyword)
            ))
      );
      return delay(page(list.map(item => Object.assign({}, item))));
    }
  },
  detail: {
    loader: ({ params } = {}) => delay(toDetail(findApp(params?.name) || appStore[0]))
  },
  create: {
    loader: ({ data = {} } = {}) => {
      idSeq += 1;
      const time = new Date().toISOString();
      const app = Object.assign(
        { domain: null, port: null, status: 'idle', currentVersionId: null, env: {}, secretEnvKeys: [], passthroughEnvKeys: [] },
        data,
        { id: String(idSeq), entries: entriesOf(data.name, data.entries || []), pathUrl: `/app/${data.name}/`, createdAt: time, updatedAt: time }
      );
      appStore.push(app);
      return delay(app);
    }
  },
  save: {
    loader: ({ data = {} } = {}) => {
      const app = updateApp(data.name, data);
      if (app && data.entries) app.entries = entriesOf(app.name, data.entries);
      return delay(app || {});
    }
  },
  remove: {
    loader: ({ data = {} } = {}) => {
      appStore = appStore.filter(item => item.name !== data.name);
      return delay({ removed: true });
    }
  },
  start: { loader: ({ data = {} } = {}) => delay(updateApp(data.name, { status: 'running' }) || {}) },
  restart: { loader: ({ data = {} } = {}) => delay(updateApp(data.name, { status: 'running' }) || {}) },
  stop: { loader: ({ data = {} } = {}) => delay(updateApp(data.name, { status: 'stopped' }) || {}) },
  ...createOpenApiMock({ delay }),
  versionList: {
    loader: ({ params } = {}) => delay(page(versionStore[params?.name] || []))
  },
  envSchema: {
    loader: ({ params } = {}) =>
      delay({
        name: params?.name,
        versionId: 'v-hr-3',
        version: '1.2.0',
        hasSchema: true,
        valid: false,
        declared: [
          {
            key: 'ORIGIN',
            type: 'string',
            required: true,
            default: null,
            description: '应用对外访问地址',
            enum: null,
            secret: false,
            configured: true,
            value: 'https://jobs.example.com',
            error: null
          },
          {
            key: 'SMTP_PASSWORD',
            type: 'string',
            required: true,
            default: null,
            description: '通知邮件 SMTP 密码',
            enum: null,
            secret: true,
            configured: true,
            value: '********',
            error: null
          },
          {
            key: 'WECOM_CORP_ID',
            type: 'string',
            required: true,
            default: null,
            description: '企业微信 CorpID，用于同步面试日程',
            enum: null,
            secret: false,
            configured: false,
            value: null,
            error: 'must have required property WECOM_CORP_ID'
          },
          {
            key: 'LOG_LEVEL',
            type: 'string',
            required: false,
            default: 'info',
            description: '日志级别',
            enum: ['debug', 'info', 'warn', 'error'],
            secret: false,
            configured: false,
            value: null,
            error: null
          }
        ],
        others: []
      })
  },
  migrationList: {
    loader: () => delay(page([{ name: '20261012_add_progress.sql', status: 'pending', size: 512 }]))
  },
  logs: {
    loader: () =>
      delay({
        pageData: [
          `${minutesAgo(3)} [info] server listening at http://127.0.0.1:4001`,
          `${minutesAgo(2)} [info] GET /api/v1/jobs 200 18ms`,
          `${minutesAgo(1)} [info] POST /api/v1/apply 200 42ms`
        ],
        totalCount: 3
      })
  },
  logsFiles: {
    loader: () => delay(page([{ name: 'out.log', stream: 'out', size: 20480, mtime: minutesAgo(1), current: true }]))
  },
  ...createDataOpsMock({ delay })
};

const apis = merge(
  buildApis(GET_PATHS, 'GET'),
  buildApis(POST_PATHS, 'POST'),
  {
    group: Object.assign(
      buildApis({ list: '/group/list', groupList: '/group/group-list' }, 'GET'),
      buildApis({ create: '/group/save', save: '/group/save', remove: '/group/remove' }, 'POST')
    )
  },
  mocks
);

export default apis;
