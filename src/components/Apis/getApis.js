import { getWebhookApis } from './webhook';
import { getAuditApis } from './audit';

const getApis = options => {
  const { prefix, oidcPrefix, mcpAdminPrefix } = Object.assign(
    {},
    {
      prefix: `/api/v1`,
      oidcPrefix: `/api/oidc`,
      // 对齐 @kne/fastify-mcp 默认 adminPrefix
      mcpAdminPrefix: `/api/v1/admin/mcp`
    },
    options
  );
  return {
    user: {
      getUserInfo: {
        url: `${prefix}/user/getUserInfo`,
        method: 'GET',
        cache: 'get-user-info'
      },
      saveUserInfo: {
        url: `${prefix}/user/saveUserInfo`,
        method: 'POST'
      }
    },
    account: {
      sendSMSCode: {
        url: `${prefix}/account/sendSMSCode`,
        method: 'POST'
      },
      sendEmailCode: {
        url: `${prefix}/account/sendEmailCode`,
        method: 'POST'
      },
      register: {
        url: `${prefix}/account/register`,
        method: 'POST'
      },
      login: {
        url: `${prefix}/account/login`,
        method: 'POST',
        ignoreState: true
      },
      modifyPassword: {
        url: `${prefix}/account/modifyPassword`,
        method: 'POST'
      },
      forgetPwd: {
        url: `${prefix}/account/forgetPwd`,
        method: 'POST'
      },
      parseResetToken: {
        url: `${prefix}/account/parseResetToken`,
        method: 'POST'
      },
      resetPassword: {
        url: `${prefix}/account/resetPassword`,
        method: 'POST'
      },
      validateCode: {
        url: `${prefix}/account/validateCode`,
        method: 'POST'
      },
      accountIsExists: {
        url: `${prefix}/account/accountIsExists`,
        method: 'POST'
      }
    },
    admin: {
      getSuperAdminInfo: {
        url: `${prefix}/admin/getSuperAdminInfo`,
        method: 'GET'
      },
      initSuperAdmin: {
        url: `${prefix}/admin/initSuperAdmin`,
        method: 'POST'
      },
      getUserList: {
        url: `${prefix}/admin/getUserList`,
        method: 'GET'
      },
      saveUser: {
        url: `${prefix}/admin/saveUser`,
        method: 'POST'
      },
      addUser: {
        url: `${prefix}/admin/addUser`,
        method: 'POST'
      },
      resetUserPassword: {
        url: `${prefix}/admin/resetUserPassword`,
        method: 'POST'
      },
      setSuperAdmin: {
        url: `${prefix}/admin/setSuperAdmin`,
        method: 'POST'
      },
      setUserClose: {
        url: `${prefix}/admin/setUserClose`,
        method: 'POST'
      },
      setUserNormal: {
        url: `${prefix}/admin/setUserNormal`,
        method: 'POST'
      }
    },
    signature: {
      list: {
        method: 'GET',
        url: `${prefix}/signature/list`
      },
      create: {
        method: 'POST',
        url: `${prefix}/signature/create`
      },
      update: {
        method: 'POST',
        url: `${prefix}/signature/update`
      },
      remove: {
        method: 'POST',
        url: `${prefix}/signature/remove`
      },
      verify: {
        method: 'POST',
        url: `${prefix}/signature/verify`
      },
      openApiDoc: {
        method: 'GET',
        url: '/open-api.json'
      }
    },
    // 对齐 @kne/fastify-webhook；旧版单资源 webhook CRUD 已由下列分组替代
    ...getWebhookApis(),
    // 对齐 @kne/fastify-audit
    ...getAuditApis(`${prefix}/audit`),

    task: {
      complete: {
        url: `${prefix}/task/complete`,
        method: 'POST'
      },
      cancel: {
        url: `${prefix}/task/cancel`,
        method: 'POST'
      },
      list: {
        url: `${prefix}/task/list`,
        method: 'GET'
      },
      /** 任务执行日志（@kne/fastify-task GET {prefix}/logs?taskId=），返回 { pageData, totalCount } */
      logs: {
        url: `${prefix}/task/logs`,
        method: 'GET'
      },
      /** 单条任务完整数据（@kne/fastify-task GET {prefix}/detail?id=），列表不返回的 output / error 从这里查 */
      detail: {
        url: `${prefix}/task/detail`,
        method: 'GET'
      },
      /** 当前生效的周期计划（@kne/fastify-task GET {prefix}/schedules），返回数组 */
      schedules: {
        url: `${prefix}/task/schedules`,
        method: 'GET'
      },
      pauseSchedule: {
        url: `${prefix}/task/schedules/pause`,
        method: 'POST'
      },
      resumeSchedule: {
        url: `${prefix}/task/schedules/resume`,
        method: 'POST'
      },
      retry: {
        url: `${prefix}/task/retry`,
        method: 'POST'
      },
      statistics: {
        /**
         * 历史统计看板（GET）。
         * Query：`range`（7d|1m|3m|1y）、`timezone`（IANA，与「今日」划界一致）。
         * 响应字段约定见 `src/components/Task/doc/api.md`「任务统计 HTTP」。
         */
        getOverview: {
          url: `${prefix}/task/statistics`,
          method: 'GET'
        },
        /**
         * 实时统计（Server-Sent Events，GET）。
         * Query：`interval`、`token`、`timezone`（见 `useRealtimeStatisticsSSE` 与 Task `getClientIanaTimezone`）。
         * 每条 `message` 的 `data` 为 JSON 对象（或 `{ data: {...} }` 包裹），字段约定见 `src/components/Task/doc/api.md`「任务实时统计 SSE」。
         * 看板手动区：条数用 `waitingByRunnerType.manual` / `completedToday.manual`；主时长用
         * `waitingQueueMaxWaitMsByRunnerType.manual`（队列最长等待）、`completedTodayTotalDurationMsByRunnerType.manual`（当日完成创建→完成之和）。
         */
        sse: {
          url: `${prefix}/task/statistics/sse`,
          method: 'GET'
        }
      }
    },
    tenantAdmin: {
      mailSetting: {
        smtpDetail: {
          url: `${prefix}/tenant/admin/mail-setting/smtp-detail`,
          method: 'GET'
        },
        smtpSave: {
          url: `${prefix}/tenant/admin/mail-setting/smtp-save`,
          method: 'POST'
        },
        smtpRemove: {
          url: `${prefix}/tenant/admin/mail-setting/smtp-remove`,
          method: 'POST'
        },
        smtpTest: {
          url: `${prefix}/tenant/admin/mail-setting/smtp-test`,
          method: 'POST'
        },
        templateList: {
          url: `${prefix}/tenant/admin/mail-setting/template-list`,
          method: 'GET'
        },
        templateDetail: {
          url: `${prefix}/tenant/admin/mail-setting/template-detail`,
          method: 'GET'
        },
        templateCustomize: {
          url: `${prefix}/tenant/admin/mail-setting/template-customize`,
          method: 'POST'
        },
        templateSave: {
          url: `${prefix}/tenant/admin/mail-setting/template-save`,
          method: 'POST'
        },
        templateSetStatus: {
          url: `${prefix}/tenant/admin/mail-setting/template-set-status`,
          method: 'POST'
        },
        templateReset: {
          url: `${prefix}/tenant/admin/mail-setting/template-reset`,
          method: 'POST'
        },
        templatePreview: {
          url: `${prefix}/tenant/admin/mail-setting/template-preview`,
          method: 'POST'
        },
        templateSetTenantOpen: {
          url: `${prefix}/tenant/admin/mail-setting/template-set-tenant-open`,
          method: 'POST'
        }
      },
      mfaSetting: {
        detail: {
          url: `${prefix}/tenant/admin/mfa-setting/detail`,
          method: 'GET'
        },
        save: {
          url: `${prefix}/tenant/admin/mfa-setting/save`,
          method: 'POST'
        }
      },
      create: {
        url: `${prefix}/tenant/admin/create`,
        method: 'POST'
      },
      list: {
        url: `${prefix}/tenant/admin/list`,
        method: 'GET'
      },
      save: {
        url: `${prefix}/tenant/admin/save`,
        method: 'POST'
      },
      saveLanguages: {
        url: `${prefix}/tenant/admin/save-languages`,
        method: 'POST'
      },
      setStatus: {
        url: `${prefix}/tenant/admin/set-status`,
        method: 'POST'
      },
      remove: {
        url: `${prefix}/tenant/admin/remove`,
        method: 'POST'
      },
      detail: {
        url: `${prefix}/tenant/admin/detail`,
        method: 'GET'
      },
      companyDetail: {
        url: `${prefix}/tenant/admin/company-detail`,
        method: 'GET'
      },
      companySave: {
        url: `${prefix}/tenant/admin/company-save`,
        method: 'POST'
      },
      orgList: {
        url: `${prefix}/tenant/admin/org-list`,
        method: 'GET'
      },
      orgCreate: {
        url: `${prefix}/tenant/admin/org-create`,
        method: 'POST'
      },
      orgSave: {
        url: `${prefix}/tenant/admin/org-save`,
        method: 'POST'
      },
      orgRemove: {
        url: `${prefix}/tenant/admin/org-remove`,
        method: 'POST'
      },
      orgBatchImport: {
        url: `${prefix}/tenant/admin/org-batch-import`,
        method: 'POST'
      },
      orgLinkConfig: {
        url: `${prefix}/tenant/admin/org-link-config`,
        method: 'GET'
      },
      orgLinkSave: {
        url: `${prefix}/tenant/admin/org-link-save`,
        method: 'POST'
      },
      orgLinkCancel: {
        url: `${prefix}/tenant/admin/org-link-cancel`,
        method: 'POST'
      },
      orgLinkSync: {
        url: `${prefix}/tenant/admin/org-link-sync`,
        method: 'POST'
      },
      thirdLoginConfig: {
        url: `${prefix}/tenant/admin/third-login-config`,
        method: 'GET'
      },
      thirdLoginConfigSave: {
        url: `${prefix}/tenant/admin/third-login-config-save`,
        method: 'POST'
      },
      thirdLoginConfigCancel: {
        url: `${prefix}/tenant/admin/third-login-config-cancel`,
        method: 'POST'
      },
      thirdLoginBindToken: {
        url: `${prefix}/tenant/admin/third-login-bind-token`,
        method: 'POST'
      },
      thirdLoginUnbind: {
        url: `${prefix}/tenant/admin/third-login-unbind`,
        method: 'POST'
      },

      userList: {
        url: `${prefix}/tenant/admin/user-list`,
        method: 'GET'
      },
      userCreate: {
        url: `${prefix}/tenant/admin/user-create`,
        method: 'POST'
      },
      userSetStatus: {
        url: `${prefix}/tenant/admin/user-set-status`,
        method: 'POST'
      },
      userSave: {
        url: `${prefix}/tenant/admin/user-save`,
        method: 'POST'
      },
      userRemove: {
        url: `${prefix}/tenant/admin/user-remove`,
        method: 'POST'
      },
      userInviteToken: {
        url: `${prefix}/tenant/admin/user-invite-token`,
        method: 'GET'
      },
      userInviteMessage: {
        url: `${prefix}/tenant/admin/send-invite-message`,
        method: 'POST'
      },
      sendOrgMessage: {
        url: `${prefix}/tenant/admin/send-org-message`,
        method: 'POST'
      },
      appendArgs: {
        url: `${prefix}/tenant/admin/append-args`,
        method: 'POST'
      },
      appendCustomComponent: {
        url: `${prefix}/tenant/admin/append-custom-component`,
        method: 'POST'
      },
      removeCustomComponent: {
        url: `${prefix}/tenant/admin/remove-custom-component`,
        method: 'POST'
      },
      saveCustomComponent: {
        url: `${prefix}/tenant/admin/save-custom-component`,
        method: 'POST'
      },
      copyCustomComponent: {
        url: `${prefix}/tenant/admin/copy-custom-component`,
        method: 'POST'
      },
      customComponentDetail: {
        url: `${prefix}/tenant/admin/custom-component-detail`,
        method: 'GET'
      },
      removeArg: {
        url: `${prefix}/tenant/admin/remove-arg`,
        method: 'POST'
      },
      role: {
        create: {
          url: `${prefix}/tenant/admin/role/create`,
          method: 'POST'
        },
        list: {
          url: `${prefix}/tenant/admin/role/list`,
          method: 'GET'
        },
        save: {
          url: `${prefix}/tenant/admin/role/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/tenant/admin/role/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/tenant/admin/role/remove`,
          method: 'POST'
        },
        permissionList: {
          url: `${prefix}/tenant/admin/role/permission-list`,
          method: 'GET'
        },
        permissionSave: {
          url: `${prefix}/tenant/admin/role/save-permission`,
          method: 'POST'
        }
      },
      sharedGroup: {
        list: {
          url: `${prefix}/tenant/admin/shared-group/list`,
          method: 'GET'
        },
        create: {
          url: `${prefix}/tenant/admin/shared-group/create`,
          method: 'POST'
        },
        save: {
          url: `${prefix}/tenant/admin/shared-group/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/tenant/admin/shared-group/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/tenant/admin/shared-group/remove`,
          method: 'POST'
        }
      },
      permission: {
        list: {
          url: `${prefix}/tenant/admin/permission/list`,
          method: 'GET'
        },
        save: {
          url: `${prefix}/tenant/admin/permission/save`,
          method: 'POST'
        }
      }
    },
    tenant: {
      thirdLogin: {
        url: `${prefix}/tenant/third-login`,
        method: 'POST'
      },
      thirdLoginResult: {
        url: `${prefix}/tenant/third-login-result`,
        method: 'POST'
      },
      parseJoinToken: {
        url: `${prefix}/tenant/parse-join-token`,
        method: 'POST'
      },
      join: {
        url: `${prefix}/tenant/join`,
        method: 'POST'
      },
      availableList: {
        url: `${prefix}/tenant/available-list`,
        method: 'GET'
      },
      switchDefaultTenant: {
        url: `${prefix}/tenant/switch-default-tenant`,
        method: 'POST'
      },
      getUserInfo: {
        url: `${prefix}/tenant/getUserInfo`,
        method: 'GET'
      },
      getLanguages: {
        url: `${prefix}/tenant/languages`,
        method: 'GET'
      },
      companyDetail: {
        url: `${prefix}/tenant/company-detail`,
        method: 'GET'
      },
      companySave: {
        url: `${prefix}/tenant/company-save`,
        method: 'POST'
      },
      orgList: {
        url: `${prefix}/tenant/org-list`,
        method: 'GET'
      },
      orgCreate: {
        url: `${prefix}/tenant/org-create`,
        method: 'POST'
      },
      orgSave: {
        url: `${prefix}/tenant/org-save`,
        method: 'POST'
      },
      orgRemove: {
        url: `${prefix}/tenant/org-remove`,
        method: 'POST'
      },
      orgBatchImport: {
        url: `${prefix}/tenant/org-batch-import`,
        method: 'POST'
      },
      orgLinkConfig: {
        url: `${prefix}/tenant/org-link-config`,
        method: 'GET'
      },
      orgLinkSave: {
        url: `${prefix}/tenant/org-link-save`,
        method: 'POST'
      },
      orgLinkCancel: {
        url: `${prefix}/tenant/org-link-cancel`,
        method: 'POST'
      },
      orgLinkSync: {
        url: `${prefix}/tenant/org-link-sync`,
        method: 'POST'
      },
      thirdLoginConfig: {
        url: `${prefix}/tenant/third-login-config`,
        method: 'GET'
      },
      thirdLoginConfigSave: {
        url: `${prefix}/tenant/third-login-config-save`,
        method: 'POST'
      },
      thirdLoginConfigCancel: {
        url: `${prefix}/tenant/third-login-config-cancel`,
        method: 'POST'
      },
      thirdLoginBindToken: {
        url: `${prefix}/tenant/third-login-bind-token`,
        method: 'POST'
      },
      thirdLoginUnbind: {
        url: `${prefix}/tenant/third-login-unbind`,
        method: 'POST'
      },
      mailSetting: {
        smtpDetail: {
          url: `${prefix}/tenant/mail-setting/smtp-detail`,
          method: 'GET'
        },
        smtpSave: {
          url: `${prefix}/tenant/mail-setting/smtp-save`,
          method: 'POST'
        },
        smtpRemove: {
          url: `${prefix}/tenant/mail-setting/smtp-remove`,
          method: 'POST'
        },
        smtpTest: {
          url: `${prefix}/tenant/mail-setting/smtp-test`,
          method: 'POST'
        },
        templateList: {
          url: `${prefix}/tenant/mail-setting/template-list`,
          method: 'GET'
        },
        templateDetail: {
          url: `${prefix}/tenant/mail-setting/template-detail`,
          method: 'GET'
        },
        templateCustomize: {
          url: `${prefix}/tenant/mail-setting/template-customize`,
          method: 'POST'
        },
        templateSave: {
          url: `${prefix}/tenant/mail-setting/template-save`,
          method: 'POST'
        },
        templateSetStatus: {
          url: `${prefix}/tenant/mail-setting/template-set-status`,
          method: 'POST'
        },
        templateReset: {
          url: `${prefix}/tenant/mail-setting/template-reset`,
          method: 'POST'
        },
        templatePreview: {
          url: `${prefix}/tenant/mail-setting/template-preview`,
          method: 'POST'
        }
      },
      mfaSetting: {
        detail: {
          url: `${prefix}/tenant/mfa-setting/detail`,
          method: 'GET'
        },
        save: {
          url: `${prefix}/tenant/mfa-setting/save`,
          method: 'POST'
        }
      },
      userList: {
        url: `${prefix}/tenant/user-list`,
        method: 'GET'
      },
      userListByDataPermission: {
        url: `${prefix}/tenant/user-list-by-data-permission`,
        method: 'GET'
      },
      userCreate: {
        url: `${prefix}/tenant/user-create`,
        method: 'POST'
      },
      userSetStatus: {
        url: `${prefix}/tenant/user-set-status`,
        method: 'POST'
      },
      userSave: {
        url: `${prefix}/tenant/user-save`,
        method: 'POST'
      },
      userRemove: {
        url: `${prefix}/tenant/user-remove`,
        method: 'POST'
      },
      userInviteToken: {
        url: `${prefix}/tenant/user-invite-token`,
        method: 'GET'
      },
      userInviteMessage: {
        url: `${prefix}/tenant/send-invite-message`,
        method: 'POST'
      },
      sendOrgMessage: {
        url: `${prefix}/tenant/send-org-message`,
        method: 'POST'
      },
      customComponentDetail: {
        url: `${prefix}/tenant/custom-component-detail`,
        method: 'GET'
      },
      role: {
        create: {
          url: `${prefix}/tenant/role/create`,
          method: 'POST'
        },
        list: {
          url: `${prefix}/tenant/role/list`,
          method: 'GET'
        },
        save: {
          url: `${prefix}/tenant/role/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/tenant/role/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/tenant/role/remove`,
          method: 'POST'
        },
        permissionList: {
          url: `${prefix}/tenant/role/permission-list`,
          method: 'GET'
        },
        permissionSave: {
          url: `${prefix}/tenant/role/save-permission`,
          method: 'POST'
        }
      },
      sharedGroup: {
        list: {
          url: `${prefix}/tenant/shared-group/list`,
          method: 'GET'
        },
        create: {
          url: `${prefix}/tenant/shared-group/create`,
          method: 'POST'
        },
        save: {
          url: `${prefix}/tenant/shared-group/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/tenant/shared-group/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/tenant/shared-group/remove`,
          method: 'POST'
        }
      },
      permission: {
        list: {
          url: `${prefix}/tenant/permission/list`,
          method: 'GET'
        }
      }
    },
    intlAdmin: {
      langType: {
        list: {
          url: `${prefix}/intl-admin/lang-type/list`,
          method: 'GET'
        },
        create: {
          url: `${prefix}/intl-admin/lang-type/create`,
          method: 'POST'
        },
        save: {
          url: `${prefix}/intl-admin/lang-type/save`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/intl-admin/lang-type/remove`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/intl-admin/lang-type/set-status`,
          method: 'POST'
        },
        setDefault: {
          url: `${prefix}/intl-admin/lang-type/set-default`,
          method: 'POST'
        },
        move: {
          url: `${prefix}/intl-admin/lang-type/move`,
          method: 'POST'
        },
        translateRemaining: {
          url: `${prefix}/intl-admin/lang-type/translate-remaining`,
          method: 'POST'
        }
      },
      langLib: {
        namespaces: {
          url: `${prefix}/intl-admin/lang-lib/namespaces`,
          method: 'GET'
        },
        list: {
          url: `${prefix}/intl-admin/lang-lib/list`,
          method: 'GET'
        },
        create: {
          url: `${prefix}/intl-admin/lang-lib/add-package`,
          method: 'POST'
        },
        save: {
          url: `${prefix}/intl-admin/lang-lib/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${prefix}/intl-admin/lang-lib/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${prefix}/intl-admin/lang-lib/remove`,
          method: 'POST'
        },
        review: {
          url: `${prefix}/intl-admin/lang-lib/review`,
          method: 'POST'
        },
        regenerate: {
          url: `${prefix}/intl-admin/lang-lib/regenerate`,
          method: 'POST'
        },
        copyToNamespace: {
          url: `${prefix}/intl-admin/lang-lib/copy-to-namespace`,
          method: 'POST'
        },
        messages: {
          url: `${prefix}/intl-admin/lang-lib/messages`,
          method: 'GET'
        },
        export: {
          url: `${prefix}/intl-admin/lang-lib/export`,
          method: 'GET'
        },
        import: {
          url: `${prefix}/intl-admin/lang-lib/import`,
          method: 'POST'
        }
      }
    },
    messageManger: {
      records: {
        list: {
          url: `${prefix}/message/records`,
          method: 'GET'
        },
        detail: {
          url: `${prefix}/message/records/{id}`,
          method: 'GET'
        }
      },
      templates: {
        list: {
          url: `${prefix}/message/templates`,
          method: 'GET'
        },
        detail: {
          url: `${prefix}/message/templates/{id}`,
          method: 'GET'
        },
        send: {
          url: `${prefix}/message/templates/send`,
          method: 'POST'
        },
        create: {
          url: `${prefix}/message/templates`,
          method: 'POST'
        },
        save: {
          url: `${prefix}/message/templates/{id}`,
          method: 'PUT'
        },
        remove: {
          url: `${prefix}/message/templates/{id}`,
          method: 'DELETE'
        },
        setStatus: {
          url: `${prefix}/message/templates/{id}/status`,
          method: 'POST'
        },
        setTenantOpen: {
          url: `${prefix}/message/templates/{id}/tenant-open`,
          method: 'POST'
        },
        copy: {
          url: `${prefix}/message/templates/{id}/copy`,
          method: 'POST'
        },
        render: {
          url: `${prefix}/message/templates/render`,
          method: 'POST'
        }
      },
      statistics: {
        getOverview: {
          url: `${prefix}/message/statistics`,
          method: 'GET'
        },
        sse: {
          url: `${prefix}/message/statistics/sse`,
          method: 'GET'
        }
      }
    },
    mq: {
      message: {
        publish: {
          url: `${prefix}/mq/message/publish`,
          method: 'POST'
        },
        list: {
          url: `${prefix}/mq/message/list`,
          method: 'GET'
        }
      },
      deadLetter: {
        list: {
          url: `${prefix}/mq/dlq/list`,
          method: 'GET'
        },
        replay: {
          url: `${prefix}/mq/dlq/replay`,
          method: 'POST'
        }
      },
      trace: {
        list: {
          url: `${prefix}/mq/trace/list`,
          method: 'GET'
        },
        detail: {
          url: `${prefix}/mq/trace/detail`,
          method: 'GET'
        }
      },
      dashboard: {
        getData: {
          url: `${prefix}/mq/dashboard`,
          method: 'GET'
        },
        sse: {
          url: `${prefix}/mq/dashboard/sse`,
          method: 'GET'
        }
      },
      queue: {
        depth: {
          url: `${prefix}/mq/queue/depth`,
          method: 'GET'
        },
        cleanup: {
          url: `${prefix}/mq/queue/cleanup`,
          method: 'POST'
        }
      }
    },
    oidc: {
      config: {
        url: `${oidcPrefix}/config`,
        method: 'GET'
      },
      interaction: {
        details: {
          url: `${oidcPrefix}/interaction/{uid}/details`,
          method: 'GET'
        },
        login: {
          url: `${oidcPrefix}/interaction/{uid}/login`,
          method: 'POST'
        },
        thirdLoginStart: {
          url: `${oidcPrefix}/interaction/{uid}/third-login/start`,
          method: 'POST'
        },
        thirdLoginRedirect: {
          url: `${oidcPrefix}/third-login/redirect`,
          method: 'POST'
        },
        thirdLoginComplete: {
          url: `${oidcPrefix}/interaction/{uid}/third-login/complete`,
          method: 'POST'
        },
        tenant: {
          url: `${oidcPrefix}/interaction/{uid}/tenant`,
          method: 'POST'
        },
        mfaSend: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/send`,
          method: 'POST'
        },
        mfaVerify: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/verify`,
          method: 'POST'
        },
        mfaTotpBegin: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/totp/begin`,
          method: 'POST'
        },
        mfaTotpConfirm: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/totp/confirm`,
          method: 'POST'
        },
        mfaWebauthnOptions: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/webauthn/options`,
          method: 'POST'
        },
        mfaWebauthnVerify: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/webauthn/verify`,
          method: 'POST'
        },
        mfaRecoveryReset: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/recovery/reset`,
          method: 'POST'
        },
        mfaRecoveryContinue: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/recovery/continue`,
          method: 'POST'
        },
        mfaRecoveryEnter: {
          url: `${oidcPrefix}/interaction/{uid}/mfa/recovery/enter`,
          method: 'POST'
        },
        appMfaSend: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/send`,
          method: 'POST'
        },
        appMfaVerify: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/verify`,
          method: 'POST'
        },
        appMfaTotpBegin: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/totp/begin`,
          method: 'POST'
        },
        appMfaTotpConfirm: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/totp/confirm`,
          method: 'POST'
        },
        appMfaWebauthnOptions: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/webauthn/options`,
          method: 'POST'
        },
        appMfaWebauthnVerify: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/webauthn/verify`,
          method: 'POST'
        },
        appMfaRecoveryReset: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/recovery/reset`,
          method: 'POST'
        },
        appMfaRecoveryContinue: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/recovery/continue`,
          method: 'POST'
        },
        appMfaRecoveryEnter: {
          url: `${oidcPrefix}/interaction/{uid}/app-mfa/recovery/enter`,
          method: 'POST'
        },
        confirm: {
          url: `${oidcPrefix}/interaction/{uid}/confirm`,
          method: 'POST'
        },
        abort: {
          url: `${oidcPrefix}/interaction/{uid}/abort`,
          method: 'POST'
        }
      },
      client: {
        list: {
          url: `${oidcPrefix}/admin/client/list`,
          method: 'GET'
        },
        detail: {
          url: `${oidcPrefix}/admin/client/detail`,
          method: 'GET'
        },
        create: {
          url: `${oidcPrefix}/admin/client/create`,
          method: 'POST'
        },
        save: {
          url: `${oidcPrefix}/admin/client/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${oidcPrefix}/admin/client/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${oidcPrefix}/admin/client/remove`,
          method: 'POST'
        },
        rotateSecret: {
          url: `${oidcPrefix}/admin/client/rotate-secret`,
          method: 'POST'
        }
      },
      resourceServer: {
        list: {
          url: `${oidcPrefix}/admin/resource-server/list`,
          method: 'GET'
        },
        detail: {
          url: `${oidcPrefix}/admin/resource-server/detail`,
          method: 'GET'
        },
        create: {
          url: `${oidcPrefix}/admin/resource-server/create`,
          method: 'POST'
        },
        save: {
          url: `${oidcPrefix}/admin/resource-server/save`,
          method: 'POST'
        },
        setStatus: {
          url: `${oidcPrefix}/admin/resource-server/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${oidcPrefix}/admin/resource-server/remove`,
          method: 'POST'
        }
      },
      key: {
        list: {
          url: `${oidcPrefix}/admin/key/list`,
          method: 'GET'
        },
        rotate: {
          url: `${oidcPrefix}/admin/key/rotate`,
          method: 'POST'
        }
      },
      session: {
        list: {
          url: `${oidcPrefix}/admin/session/list`,
          method: 'GET'
        },
        activeUsers: {
          url: `${oidcPrefix}/admin/session/active-users`,
          method: 'GET'
        },
        revoke: {
          url: `${oidcPrefix}/admin/session/revoke`,
          method: 'POST'
        },
        revokeUser: {
          url: `${oidcPrefix}/admin/session/revoke-user`,
          method: 'POST'
        }
      },
      appMfa: {
        config: {
          url: `${oidcPrefix}/admin/app-mfa/config`,
          method: 'GET'
        },
        reset: {
          url: `${oidcPrefix}/admin/app-mfa/reset`,
          method: 'POST'
        }
      },
      tenantMfa: {
        config: {
          url: `${oidcPrefix}/tenant/mfa/config`,
          method: 'GET'
        },
        reset: {
          url: `${oidcPrefix}/tenant/mfa/reset`,
          method: 'POST'
        },
        // 管理端租户详情用户列表：带 tenantId 重置通过态
        adminReset: {
          url: `${oidcPrefix}/admin/tenant-mfa/reset`,
          method: 'POST'
        }
      },
      app: {
        list: {
          url: `${oidcPrefix}/admin/app/list`,
          method: 'GET'
        },
        detail: {
          url: `${oidcPrefix}/admin/app/detail`,
          method: 'GET'
        },
        setStatus: {
          url: `${oidcPrefix}/admin/app/set-status`,
          method: 'POST'
        },
        remove: {
          url: `${oidcPrefix}/admin/app/remove`,
          method: 'POST'
        }
      }
    },
    mailGateway: {
      account: {
        list: { url: `${prefix}/mail-gateway/accounts`, method: 'GET' },
        detail: { url: `${prefix}/mail-gateway/accounts/{id}`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/accounts`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/accounts/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/accounts/{id}`, method: 'DELETE' },
        setStatus: { url: `${prefix}/mail-gateway/accounts/{id}/status`, method: 'POST' },
        setDefault: { url: `${prefix}/mail-gateway/accounts/{id}/default`, method: 'POST' },
        testConnection: { url: `${prefix}/mail-gateway/accounts/test-connection`, method: 'POST' },
        sync: { url: `${prefix}/mail-gateway/accounts/{id}/sync`, method: 'POST' },
        syncHistory: { url: `${prefix}/mail-gateway/accounts/{id}/sync-history`, method: 'POST' }
      },
      mail: {
        list: { url: `${prefix}/mail-gateway/mails`, method: 'GET' },
        stats: { url: `${prefix}/mail-gateway/mails/stats`, method: 'GET' },
        detail: { url: `${prefix}/mail-gateway/mails/{id}`, method: 'GET' },
        downloadAttachment: { url: `${prefix}/mail-gateway/mails/{id}/attachments/{index}/download`, method: 'POST' },
        read: { url: `${prefix}/mail-gateway/mails/read`, method: 'POST' },
        star: { url: `${prefix}/mail-gateway/mails/star`, method: 'POST' },
        setLabels: { url: `${prefix}/mail-gateway/mails/{id}/labels`, method: 'PUT' },
        trash: { url: `${prefix}/mail-gateway/mails/trash`, method: 'POST' },
        restore: { url: `${prefix}/mail-gateway/mails/restore`, method: 'POST' },
        remove: { url: `${prefix}/mail-gateway/mails/remove`, method: 'POST' },
        send: { url: `${prefix}/mail-gateway/mails/send`, method: 'POST' }
      },
      draft: {
        create: { url: `${prefix}/mail-gateway/drafts`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/drafts/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/drafts/{id}`, method: 'DELETE' },
        send: { url: `${prefix}/mail-gateway/drafts/{id}/send`, method: 'POST' }
      },
      label: {
        list: { url: `${prefix}/mail-gateway/labels`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/labels`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/labels/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/labels/{id}`, method: 'DELETE' },
        sort: { url: `${prefix}/mail-gateway/labels/sort`, method: 'POST' }
      },
      rule: {
        list: { url: `${prefix}/mail-gateway/rules`, method: 'GET' },
        options: { url: `${prefix}/mail-gateway/rules/options`, method: 'GET' },
        detail: { url: `${prefix}/mail-gateway/rules/{id}`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/rules`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/rules/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/rules/{id}`, method: 'DELETE' },
        setStatus: { url: `${prefix}/mail-gateway/rules/{id}/status`, method: 'POST' },
        sort: { url: `${prefix}/mail-gateway/rules/sort`, method: 'POST' },
        test: { url: `${prefix}/mail-gateway/rules/test`, method: 'POST' },
        execute: { url: `${prefix}/mail-gateway/rules/{id}/execute`, method: 'POST' }
      },
      ruleLog: {
        list: { url: `${prefix}/mail-gateway/rule-logs`, method: 'GET' }
      },
      action: {
        list: { url: `${prefix}/mail-gateway/actions`, method: 'GET' }
      },
      templateCategory: {
        list: { url: `${prefix}/mail-gateway/template-categories`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/template-categories`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/template-categories/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/template-categories/{id}`, method: 'DELETE' },
        sort: { url: `${prefix}/mail-gateway/template-categories/sort`, method: 'POST' }
      },
      template: {
        list: { url: `${prefix}/mail-gateway/templates`, method: 'GET' },
        detail: { url: `${prefix}/mail-gateway/templates/{id}`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/templates`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/templates/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/templates/{id}`, method: 'DELETE' },
        setStatus: { url: `${prefix}/mail-gateway/templates/{id}/status`, method: 'POST' },
        copy: { url: `${prefix}/mail-gateway/templates/{id}/copy`, method: 'POST' },
        render: { url: `${prefix}/mail-gateway/templates/render`, method: 'POST' }
      },
      contact: {
        list: { url: `${prefix}/mail-gateway/contacts`, method: 'GET' },
        create: { url: `${prefix}/mail-gateway/contacts`, method: 'POST' },
        save: { url: `${prefix}/mail-gateway/contacts/{id}`, method: 'PUT' },
        remove: { url: `${prefix}/mail-gateway/contacts/{id}`, method: 'DELETE' }
      }
    },
    // @kne/fastify-mcp：admin catalog/allowlist + 超管 keys（宿主 getAdminSetting.mcpEnabled 为真时才展示菜单）
    mcp: {
      catalog: {
        operations: {
          url: `${mcpAdminPrefix}/mcp-catalog/operations`,
          method: 'GET'
        }
      },
      allowlist: {
        list: {
          url: `${mcpAdminPrefix}/mcp-allowlist`,
          method: 'GET'
        },
        detail: {
          url: `${mcpAdminPrefix}/mcp-allowlist/{id}`,
          method: 'GET'
        },
        create: {
          url: `${mcpAdminPrefix}/mcp-allowlist`,
          method: 'POST'
        },
        patch: {
          url: `${mcpAdminPrefix}/mcp-allowlist/{id}`,
          method: 'PATCH'
        },
        remove: {
          url: `${mcpAdminPrefix}/mcp-allowlist/{id}`,
          method: 'DELETE'
        },
        batch: {
          url: `${mcpAdminPrefix}/mcp-allowlist/batch`,
          method: 'PUT'
        }
      },
      // 超管密钥：宿主实现 `{mcpAdminPrefix}/mcp-keys`，可为任意用户签发、列表默认全部用户；
      // 客户端自助用插件自带 `{prefix}/mcp-keys`（只能管自己）
      keys: {
        list: {
          url: `${mcpAdminPrefix}/mcp-keys`,
          method: 'GET'
        },
        create: {
          url: `${mcpAdminPrefix}/mcp-keys`,
          method: 'POST'
        },
        remove: {
          url: `${mcpAdminPrefix}/mcp-keys/{id}`,
          method: 'DELETE'
        }
      }
    }
  };
};

export default getApis;
