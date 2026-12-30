import { createWithRemoteLoader } from '@kne/remote-loader';
import { Flex, Tag, Button, App, Popconfirm, Tooltip, Typography } from 'antd';
import { LinkOutlined, DisconnectOutlined, CloudSyncOutlined, LoadingOutlined, EditOutlined } from '@ant-design/icons';
import { Fragment, useState } from 'react';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import Fetch from '@kne/react-fetch';
import merge from 'lodash/merge';
import dayjs from 'dayjs';
import { getSourceIcon } from '../constants';
import { SOURCE_LOCALE_IDS, formatSyncSourceLabel } from '../syncSourceLabels';
import SettingIntro from './SettingIntro';
import ScheduleCycle, { needsSendAt, normalizeSchedule, normalizeSendAt, normalizeWeekday } from '../../ScheduleCycle';
import style from './style.module.scss';

const INTERVAL_SCHEDULE = {
  daily: { every: 1, unit: 'day' },
  weekly: { every: 1, unit: 'week' },
  monthly: { every: 1, unit: 'month' },
  yearly: { every: 1, unit: 'year' }
};

const SCHEDULE_UNITS = ['day', 'week', 'month', 'year'];

const REPEAT_UNIT_MESSAGE = {
  day: 'OrgLinkRepeatDay',
  week: 'OrgLinkRepeatWeek',
  month: 'OrgLinkRepeatMonth',
  year: 'OrgLinkRepeatYear'
};

const STATUS_MAP = {
  pending: { labelId: 'OrgLinkStatusPending', color: 'default' },
  running: { labelId: 'OrgLinkStatusRunning', color: 'processing' },
  success: { labelId: 'OrgLinkStatusSuccess', color: 'success' },
  failed: { labelId: 'OrgLinkStatusFailed', color: 'error' }
};

const getLinkedEnvArgs = envArgs => (envArgs || []).filter(item => item.key && item.key.startsWith('TARGET_LINKED_'));

const resolveSchedule = config => {
  if (!config || config.syncInterval === 'off') {
    return null;
  }
  if (config.schedule && Number(config.schedule.every) > 0 && SCHEDULE_UNITS.includes(config.schedule.unit)) {
    const schedule = { every: Number(config.schedule.every), unit: config.schedule.unit };
    if (needsSendAt(schedule.unit) && config.schedule.sendAt) {
      schedule.sendAt = normalizeSendAt(config.schedule.sendAt);
    }
    if (schedule.unit === 'week' && config.schedule.weekday) {
      schedule.weekday = normalizeWeekday(config.schedule.weekday);
    }
    return schedule;
  }
  return INTERVAL_SCHEDULE[config.syncInterval] || null;
};

const intervalFromSchedule = schedule => {
  if (!schedule) {
    return 'off';
  }
  if (schedule.every === 1 && schedule.unit === 'day') {
    return 'daily';
  }
  if (schedule.every === 1 && schedule.unit === 'week') {
    return 'weekly';
  }
  if (schedule.every === 1 && schedule.unit === 'month') {
    return 'monthly';
  }
  if (schedule.every === 1 && schedule.unit === 'year') {
    return 'yearly';
  }
  return 'daily';
};

const formatScheduleLabel = (config, formatMessage) => {
  const schedule = resolveSchedule(config);
  if (!schedule) {
    return formatMessage({ id: 'OrgLinkIntervalOff' });
  }
  const rule = formatMessage({ id: REPEAT_UNIT_MESSAGE[schedule.unit] }, { count: schedule.every });
  if (schedule.unit === 'week' && schedule.weekday) {
    return formatMessage(
      { id: 'OrgLinkWeekAt' },
      {
        rule,
        weekday: formatMessage({ id: `OrgLinkWeekday${schedule.weekday}` }),
        time: schedule.sendAt || ''
      }
    ).trim();
  }
  if (schedule.sendAt) {
    return formatMessage({ id: 'OrgLinkRuleAt' }, { rule, time: schedule.sendAt });
  }
  return rule;
};

const toFormData = config => {
  return {
    source: (config && config.source) || 'wecom',
    targetId: config && config.targetId,
    autoSync: !config || config.syncInterval !== 'off',
    cycle: normalizeSchedule(resolveSchedule(config))
  };
};

const toSavePayload = formData => {
  const autoSync = formData.autoSync !== false;
  if (!autoSync) {
    return {
      source: formData.source,
      targetId: formData.targetId,
      syncInterval: 'off',
      schedule: null
    };
  }
  const schedule = normalizeSchedule(formData.cycle);
  return {
    source: formData.source,
    targetId: formData.targetId,
    syncInterval: intervalFromSchedule(schedule),
    schedule
  };
};

const LinkFormInner = withLocale(
  createWithRemoteLoader({
    modules: ['components-core:FormInfo']
  })(({ remoteModules, envArgs, sourceOptions, lockChannel = false, source }) => {
    const [FormInfo] = remoteModules;
    const { formatMessage } = useIntl();
    const { Select, RadioGroup, Switch, Input } = FormInfo.fields;
    const { formData } = FormInfo.useFormContext();
    const channel = (
      <span className={style['setting-source-item']}>
        {getSourceIcon(source)}
        {formatSyncSourceLabel(source, formatMessage)}
      </span>
    );

    return (
      <div className={style['setting-link-form']}>
        {lockChannel ? (
          <div className={style['setting-channel-lock']}>{channel}</div>
        ) : null}
        <FormInfo
          column={1}
          list={[
            lockChannel ? <Input name="source" display={false} /> : (
              <RadioGroup
                name="source"
                label={formatMessage({ id: 'OrgLinkSource' })}
                rule="REQ"
                options={(sourceOptions || []).map(item => ({
                  value: item.value,
                  label: formatMessage({ id: SOURCE_LOCALE_IDS[item.value] })
                }))}
              />
            ),
            lockChannel ? <Input name="targetId" display={false} /> : (
              <Select
                name="targetId"
                label={formatMessage({ id: 'OrgLinkTargetId' })}
                rule="REQ"
                options={getLinkedEnvArgs(envArgs).map(item => ({
                  value: item.key,
                  label: item.name || item.key
                }))}
                placeholder={formatMessage({ id: 'OrgLinkTargetIdPlaceholder' })}
                description={formatMessage({ id: 'OrgLinkTargetIdDesc' })}
              />
            ),
            <Switch name="autoSync" label={formatMessage({ id: 'OrgLinkAutoSync' })} />,
            <ScheduleCycle name="cycle" rule="REQ" units={SCHEDULE_UNITS} display={formData.autoSync !== false} />
          ]}
        />
      </div>
    );
  })
);

const OrgLinkSetting = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:FormInfo@useFormModal']
})(({ remoteModules, apis, envArgs, onSuccess, lockLinkedChannel = false }) => {
  const [usePreset, useFormModal] = remoteModules;
  const { ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const formModal = useFormModal();
  const [syncLoading, setSyncLoading] = useState(false);

  const handleCancelLink = async reload => {
    const { data: resData } = await ajax(Object.assign({}, apis.orgLinkCancel));
    if (resData.code !== 0) {
      return;
    }
    message.success(formatMessage({ id: 'OrgLinkCancelSuccess' }));
    reload();
    onSuccess && onSuccess();
  };

  const handleManualSync = async reload => {
    setSyncLoading(true);
    try {
      const { data: resData } = await ajax(Object.assign({}, apis.orgLinkSync));
      if (resData.code !== 0) {
        return;
      }
      message.success(formatMessage({ id: 'OrgLinkSyncSuccess' }));
      reload();
      onSuccess && onSuccess();
    } finally {
      setSyncLoading(false);
    }
  };

  const openLinkForm = ({ title, saveText, data, sourceOptions, reload, lockChannel = false }) => {
    formModal({
      title,
      size: 'small',
      saveText,
      formProps: {
        data,
        onSubmit: async formData => {
          const payload = toSavePayload(
            lockChannel
              ? Object.assign({}, formData, {
                  source: data.source,
                  targetId: data.targetId
                })
              : formData
          );
          const { data: resData } = await ajax(
            merge({}, apis.orgLinkSave, {
              data: payload
            })
          );
          if (resData.code !== 0) {
            return false;
          }
          message.success(formatMessage({ id: 'OrgLinkSaveSuccess' }));
          reload();
          onSuccess && onSuccess();
        }
      },
      children: <LinkFormInner envArgs={envArgs} sourceOptions={sourceOptions} lockChannel={lockChannel} source={data.source} />
    });
  };

  return (
    <Fetch
      {...apis.orgLinkConfig}
      render={({ data, reload }) => {
        const config = data || {};
        const sourceOptions = config.sourceOptions || [];
        const isLinked = config.enabled && config.source;

        const targetOptions = getLinkedEnvArgs(envArgs);
        const targetName = (targetOptions.find(item => item.key === config.targetId) || {}).name;

        if (!isLinked) {
          return (
            <Flex vertical gap={16}>
              <SettingIntro
                icon={<CloudSyncOutlined />}
                title={formatMessage({ id: 'OrgLinkTitle' })}
                description={formatMessage({ id: 'OrgLinkHint' })}
              />
              {sourceOptions.length ? (
                <Flex vertical gap={8}>
                  <span className={style['setting-section-title']}>{formatMessage({ id: 'OrgLinkAvailableSources' })}</span>
                  <div className={style['setting-source-list']}>
                    {sourceOptions.map(item => (
                      <span key={item.value} className={style['setting-source-item']}>
                        {getSourceIcon(item.value)}
                        {formatSyncSourceLabel(item.value, formatMessage)}
                      </span>
                    ))}
                  </div>
                </Flex>
              ) : null}
              {targetOptions.length ? null : <Typography.Text type="secondary">{formatMessage({ id: 'OrgLinkNoTargetTip' })}</Typography.Text>}
              <Button
                type="primary"
                icon={<LinkOutlined />}
                disabled={!targetOptions.length}
                onClick={() => {
                  openLinkForm({
                    title: formatMessage({ id: 'OrgLinkEnable' }),
                    saveText: formatMessage({ id: 'OrgLinkEnable' }),
                    data: toFormData({ source: (sourceOptions[0] && sourceOptions[0].value) || 'wecom', syncInterval: 'daily' }),
                    sourceOptions,
                    reload
                  });
                }}
              >
                {formatMessage({ id: 'OrgLinkEnable' })}
              </Button>
            </Flex>
          );
        }

        const statusInfo = STATUS_MAP[config.status];
        const isRunning = config.status === 'running';
        const fields = [
          {
            key: 'syncInterval',
            label: formatMessage({ id: 'OrgLinkSyncInterval' }),
            value: (
              <Flex align="center" gap={8} wrap="wrap" className={style['setting-card-value-action']}>
                <span>{formatScheduleLabel(config, formatMessage)}</span>
                <Tooltip title={formatMessage({ id: 'OrgLinkEdit' })}>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    aria-label={formatMessage({ id: 'OrgLinkEdit' })}
                    onClick={() => {
                      openLinkForm({
                        title: formatMessage({ id: 'OrgLinkEdit' }),
                        saveText: formatMessage({ id: 'Save' }),
                        data: toFormData(config),
                        sourceOptions,
                        reload,
                        lockChannel: lockLinkedChannel
                      });
                    }}
                  />
                </Tooltip>
              </Flex>
            )
          },
          {
            key: 'targetId',
            label: formatMessage({ id: 'OrgLinkTargetId' }),
            // 租户端不展示 targetId 这类内部 KEY，没有可读名称时显示渠道名
            value: lockLinkedChannel ? (
              targetName && targetName !== config.targetId ? targetName : formatSyncSourceLabel(config.source, formatMessage)
            ) : targetName ? (
              <Tooltip title={config.targetId}>
                <span>{targetName}</span>
              </Tooltip>
            ) : (
              config.targetId
            )
          },
          {
            key: 'lastSyncTime',
            label: formatMessage({ id: 'OrgLinkLastSyncTime' }),
            value: config.lastSyncTime && dayjs(config.lastSyncTime).isValid() ? dayjs(config.lastSyncTime).format('YYYY-MM-DD HH:mm:ss') : '—'
          }
        ];

        return (
          <Flex vertical gap={16}>
            <SettingIntro
              icon={<CloudSyncOutlined />}
              title={formatMessage({ id: 'OrgLinkTitle' })}
              description={formatMessage({ id: 'OrgLinkHint' })}
            />
            <div className={style['setting-card']}>
              <Flex gap={12} align="center">
                <span className={style['setting-card-icon']}>{getSourceIcon(config.source)}</span>
                <Flex vertical className={style['setting-card-main']}>
                  <span className={style['setting-card-name']}>{formatSyncSourceLabel(config.source, formatMessage)}</span>
                  <span className={style['setting-card-sub']}>{formatMessage({ id: 'OrgLinkSource' })}</span>
                </Flex>
                <Tag bordered={false} color={statusInfo ? statusInfo.color : 'default'} icon={isRunning ? <LoadingOutlined /> : null}>
                  {statusInfo ? formatMessage({ id: statusInfo.labelId }) : config.status || '—'}
                </Tag>
              </Flex>
              <div className={style['setting-card-fields']}>
                {fields.map(item => (
                  <Fragment key={item.key}>
                    <span className={style['setting-card-label']}>{item.label}</span>
                    <span className={style['setting-card-value']}>{item.value}</span>
                  </Fragment>
                ))}
              </div>
              <Flex gap={8} justify="flex-end" className={style['setting-card-footer']}>
                <Popconfirm title={formatMessage({ id: 'OrgLinkCancelConfirm' })} onConfirm={() => handleCancelLink(reload)}>
                  <Button danger size="small" type="text" icon={<DisconnectOutlined />}>
                    {formatMessage({ id: 'OrgLinkCancel' })}
                  </Button>
                </Popconfirm>
                <Tooltip title={isRunning ? formatMessage({ id: 'OrgLinkSyncRunningTip' }) : null}>
                  <Button
                    type="primary"
                    size="small"
                    icon={<CloudSyncOutlined />}
                    loading={syncLoading || isRunning}
                    disabled={isRunning}
                    onClick={() => handleManualSync(reload)}
                  >
                    {formatMessage({ id: 'OrgLinkManualSync' })}
                  </Button>
                </Tooltip>
              </Flex>
            </div>
          </Flex>
        );
      }}
    />
  );
});

export default withLocale(OrgLinkSetting);
