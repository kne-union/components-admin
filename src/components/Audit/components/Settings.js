import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Switch, Tag } from 'antd';
import { CheckCircleOutlined, DeleteOutlined, EditOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel, StackBar, formatPercent } from '../../../utils/dashboard/ui';
import { CHART_NEUTRAL, pickMetricState } from '../../../utils/dashboard/chart';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import webhookStyle from '../../Webhook/style.module.scss';
import { CAPACITY, LISTS, RATES, RETENTION, SWITCHES, getConfigPatch, groupField, toFormData } from '../config';
import { getColumns } from '../columns';
import { getEnum, getLabel } from '../schema';
import { formatBytes, formatNumber, formatTime, isBlank, requestApi, toText } from '../utils';
import { readStoredApp, resolveApp } from '../center';
import { getAppOptions } from './AppScope';
import HealthPanel from './HealthPanel';
import { isBlocked, isHealthy } from './statsData';
import { useAudit, useRequest } from './hooks';
import { RecordTable, RefreshButton, RequestView, StatusTag } from './ui';
import style from '../style.module.scss';

const TABS = ['status', 'rules', 'retention', 'privacy'];
const CAPABILITIES = ['body', 'storage', 'logs', 'alerts', 'sourcemap', 'replay'];
const SEGMENT_PREVIEW = 10;
const PRIVACY_FIELDS = ['actorId', 'visitorId'];
const MB = 1024 * 1024;
const USAGE_STATE = { warn: 0.8, danger: 0.95, higherIsWorse: true };

const usedOf = item => (Number(item?.dbBytes) || 0) + (Number(item?.objectBytes) || 0);

/** 设置项：左侧名称与影响说明，右侧当前值或开关 */
const SettingRow = ({ label, description, children }) => (
  <div className={style.settingRow}>
    <div className={style.settingMain}>
      <div className={style.settingLabel}>{label}</div>
      {description ? <div className={style.muted}>{description}</div> : null}
    </div>
    <div className={style.settingValue}>{children}</div>
  </div>
);

const Conclusion = ({ data, onTab }) => {
  const { formatMessage } = useAudit();
  const blocked = isBlocked(data.health);
  const lost = !blocked && !isHealthy(data.health);
  const full = (data.storage?.usage || []).filter(item => item.limitBytes > 0 && usedOf(item) / item.limitBytes >= USAGE_STATE.warn);
  const disabled = data.config?.enabled === false;
  const bad = blocked || full.length > 0 || disabled;
  const text = disabled ? 'SettingDisabled' : blocked ? 'SettingUnhealthy' : full.length ? 'SettingFull' : lost ? 'SettingLost' : 'SettingHealthy';
  return (
    <div className={classnames(style.conclusion, { [style.conclusionBad]: bad })}>
      {bad ? <ExclamationCircleOutlined /> : <CheckCircleOutlined />}
      <span className={style.conclusionText}>
        <b>{formatMessage({ id: text })}</b>
        <span>
          {formatMessage({ id: `${text}Desc` }, { list: full.map(item => getEnum(formatMessage, 'category', item.category).text).join(', ') })}
        </span>
      </span>
      {disabled || (!blocked && full.length > 0) ? (
        <Button size="small" onClick={() => onTab(disabled ? 'rules' : 'retention')}>
          {formatMessage({ id: 'GoAdjust' })}
        </Button>
      ) : null}
    </div>
  );
};

const Capabilities = ({ capabilities }) => {
  const { formatMessage } = useAudit();
  return (
    <Panel title={formatMessage({ id: 'Capabilities' })} subtitle={formatMessage({ id: 'CapabilitiesHint' })}>
      <ul className={style.capabilities}>
        {CAPABILITIES.map(key => {
          const reason = capabilities[`${key}Reason`];
          return (
            <li key={key}>
              <div className={style.capabilityHead}>
                <span>
                  {formatMessage({ id: `Cap_${key}` })}
                  {key === 'storage' && capabilities.storageProvider ? ` (${toText(capabilities.storageProvider)})` : ''}
                </span>
                <StatusTag type={capabilities[key] ? 'success' : 'default'} text={formatMessage({ id: capabilities[key] ? 'CapOn' : 'CapOff' })} />
              </div>
              {reason ? <div className={`${style.muted} ${style.wrap}`}>{toText(reason)}</div> : null}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};

const Segments = ({ list }) => {
  const { formatMessage } = useAudit();
  const [showAll, setShowAll] = useState(false);
  const segments = list
    .slice()
    .sort((a, b) => (b.startAt || 0) - (a.startAt || 0))
    .map((item, index) => ({ ...item, key: `${item.tableName}:${index}` }));
  const columns = getColumns(formatMessage, ['kind', 'category', 'startAt', 'endAt', 'bytes', 'tableName'], {
    kind: { getValueOf: item => getEnum(formatMessage, 'segmentKind', item.kind).text },
    category: { getValueOf: item => getEnum(formatMessage, 'segmentCategory', item.category).text },
    startAt: { width: 180, getValueOf: item => formatTime(item.startAt) },
    endAt: { width: 180, getValueOf: item => formatTime(item.endAt) },
    bytes: { getValueOf: item => formatBytes(item.bytes) },
    tableName: { width: 280, getValueOf: item => toText(item.tableName) }
  });
  return (
    <Panel title={formatMessage({ id: 'Segments' })} subtitle={formatMessage({ id: 'SegmentsHint' }, { count: segments.length })}>
      <RecordTable list={showAll ? segments : segments.slice(0, SEGMENT_PREVIEW)} columns={columns} rowKey="key" />
      {segments.length > SEGMENT_PREVIEW ? (
        <Button type="link" onClick={() => setShowAll(value => !value)}>
          {formatMessage({ id: showAll ? 'Collapse' : 'ShowAll' })}
        </Button>
      ) : null}
    </Panel>
  );
};

const Status = ({ data, onRefresh, onTab }) => (
  <>
    <Conclusion data={data} onTab={onTab} />
    <HealthPanel health={data.health} extra={<RefreshButton onClick={onRefresh} />} />
    <Capabilities capabilities={data.capabilities || {}} />
    <Segments list={data.storage?.segments || []} />
  </>
);

/** 保存部分配置：以当前配置补全未出现在表单里的字段，只提交有变化的项 */
const useSaveConfig = ({ config, onSaved }) => {
  const { apis, ajax, formatMessage } = useAudit();
  const { message } = App.useApp();
  return async values => {
    const patch = getConfigPatch(config, { ...toFormData(config), ...values });
    if (Object.keys(patch).length === 0) {
      message.info(formatMessage({ id: 'NoChanges' }));
      return true;
    }
    const { ok, data } = await requestApi(ajax, apis.setting?.save, { data: patch });
    if (!ok) return false;
    message.success(formatMessage({ id: 'Saved' }));
    onSaved(data);
    return true;
  };
};

const useEditor = ({ config, limits, onSaved }) => {
  const { formatMessage, FormInfo } = useAudit();
  const { useFormModal } = FormInfo;
  const { InputNumber, TextArea } = FormInfo.fields;
  const formModal = useFormModal();
  const save = useSaveConfig({ config, onSaved });
  const t = id => formatMessage({ id });

  const open = ({ title, fields, tip }) => {
    const all = toFormData(config);
    formModal({
      title,
      size: 'small',
      autoClose: true,
      formProps: {
        data: Object.fromEntries(fields.map(field => [field.props.name, all[field.props.name]])),
        onSubmit: save
      },
      children: (
        <div className={style.stack}>
          {tip ? <Alert type="info" showIcon title={tip} /> : null}
          <FormInfo column={1} list={fields} />
        </div>
      )
    });
  };

  const numberField = (name, label, limit, { min = 0, max, step = 1 } = {}) => {
    const limited = !isBlank(limit) && Number.isFinite(Number(limit));
    const upper = limited ? Math.min(Number(limit), max ?? Infinity) : max;
    return (
      <InputNumber
        key={name}
        name={name}
        label={label}
        rule="REQ"
        min={upper != null ? Math.min(min, upper) : min}
        max={upper}
        step={step}
        tips={limited ? formatMessage({ id: 'LimitTip' }, { limit: Number(limit) }) : undefined}
      />
    );
  };

  return {
    save,
    editSampling: () =>
      open({
        title: t('SamplingTitle'),
        tip: t('SamplingTip'),
        fields: [
          ...RATES.map(key => numberField(key, t(`Cfg_${key}`), limits[key], { max: 1, step: 0.1 })),
          // 慢请求阈值的静态值只是默认值，可调范围由后端固定
          numberField('slowThresholdMs', t('Cfg_slowThresholdMs'), null, { min: 50, max: 600000, step: 100 })
        ]
      }),
    editList: key =>
      open({
        title: t(`Cfg_${key}`),
        tip: limits[key]?.length ? formatMessage({ id: 'FixedListTip' }, { list: limits[key].map(toText).join(', ') }) : undefined,
        fields: [<TextArea key={key} name={key} label={t(`Cfg_${key}`)} tips={t('ListTip')} autoSize={{ minRows: 6, maxRows: 14 }} />]
      }),
    editGroup: (group, keys) =>
      open({
        title: t(group === 'retentionDays' ? 'CfgGroupRetention' : 'CfgGroupCapacity'),
        tip: t(group === 'retentionDays' ? 'RetentionEditTip' : 'CapacityEditTip'),
        fields: keys
          .filter(key => !isBlank(config[group]?.[key]))
          .map(key =>
            numberField(groupField(group, key), t(`Cfg_${group}_${key}`), limits[group]?.[key], { min: group === 'retentionDays' ? 0.25 : 1 })
          )
      })
  };
};

const EditButton = ({ onClick }) => {
  const { formatMessage } = useAudit();
  return (
    <Button size="small" icon={<EditOutlined />} onClick={onClick}>
      {formatMessage({ id: 'Edit' })}
    </Button>
  );
};

const Rules = ({ config, limits, onSaved }) => {
  const { formatMessage, confirmModal } = useAudit();
  const editor = useEditor({ config, limits, onSaved });
  const [saving, setSaving] = useState(null);
  const t = id => formatMessage({ id });

  const saveSwitch = async (key, checked) => {
    setSaving(key);
    await editor.save({ [key]: checked });
    setSaving(null);
  };
  const toggle = (key, checked) => {
    if (checked) return saveSwitch(key, true);
    return confirmModal({
      danger: true,
      title: formatMessage({ id: 'TurnOffTitle' }, { name: t(`Cfg_${key}`) }),
      message: t(`TurnOff_${key}`),
      onConfirm: () => saveSwitch(key, false)
    });
  };

  return (
    <>
      <Alert type="info" showIcon title={t('RuntimeConfigHint')} />
      <Panel title={t('CfgGroupCollect')} subtitle={t('SwitchHint')}>
        {SWITCHES.map(key => {
          const locked = limits[key] === false;
          const inactive = key !== 'enabled' && !config.enabled;
          return (
            <SettingRow key={key} label={t(`Cfg_${key}`)} description={locked ? t('LockedTip') : t(`CfgDesc_${key}`)}>
              {inactive && config[key] && !locked ? <span className={style.muted}>{t('InactiveByMaster')}</span> : null}
              <Switch
                aria-label={t(`Cfg_${key}`)}
                checked={!!config[key]}
                disabled={locked || (!!saving && saving !== key)}
                loading={saving === key}
                onChange={checked => toggle(key, checked)}
              />
            </SettingRow>
          );
        })}
      </Panel>
      <Panel title={t('SamplingTitle')} subtitle={t('SamplingHint')} extra={<EditButton onClick={editor.editSampling} />}>
        {RATES.map(key => (
          <SettingRow key={key} label={t(`Cfg_${key}`)} description={t(`CfgDesc_${key}`)}>
            <b>{isBlank(config[key]) ? '-' : `${Math.round(config[key] * 1000) / 10}%`}</b>
          </SettingRow>
        ))}
        <SettingRow label={t('Cfg_slowThresholdMs')} description={t('CfgDesc_slowThresholdMs')}>
          <b>{isBlank(config.slowThresholdMs) ? '-' : `${formatNumber(config.slowThresholdMs)} ms`}</b>
        </SettingRow>
      </Panel>
      <Panel title={t('CfgGroupRules')} subtitle={t('RulesHint')}>
        {LISTS.map(key => {
          const list = config[key] || [];
          return (
            <SettingRow
              key={key}
              label={t(`Cfg_${key}`)}
              description={
                <>
                  <div>{t(`CfgDesc_${key}`)}</div>
                  {list.length ? (
                    <div className={style.tags}>
                      {list.map(item => (
                        <Tag key={item} variant="filled">
                          {toText(item)}
                        </Tag>
                      ))}
                    </div>
                  ) : null}
                </>
              }
            >
              <span className={style.muted}>{formatMessage({ id: 'ItemCount' }, { count: list.length })}</span>
              <EditButton onClick={() => editor.editList(key)} />
            </SettingRow>
          );
        })}
      </Panel>
    </>
  );
};

const Capacity = ({ config, storage, onEdit }) => {
  const { formatMessage } = useAudit();
  const t = id => formatMessage({ id });
  return (
    <Panel
      title={t('CapacityTitle')}
      subtitle={`${t('CapacityHint')} · ${formatMessage({ id: 'ObjectBacklog' }, { count: formatNumber(storage.objectBacklog ?? 0) })}`}
      extra={<EditButton onClick={onEdit} />}
    >
      <div className={`${dashboardStyle.metricStrip} ${style.strip3}`}>
        {CAPACITY.map(category => {
          const item = (storage.usage || []).find(row => row.category === category);
          const db = Number(item?.dbBytes) || 0;
          const object = Number(item?.objectBytes) || 0;
          const used = usedOf(item);
          const limit = Number(item?.limitBytes) || (Number(config.capacityMB?.[category]) || 0) * MB;
          const free = Math.max(limit - used, 0);
          return (
            <Metric
              key={category}
              card
              label={getEnum(formatMessage, 'category', category).text}
              value={formatPercent(used, limit)}
              hint={`${formatBytes(used)} / ${limit ? formatBytes(limit) : '-'}`}
              state={limit ? pickMetricState(used / limit, USAGE_STATE) : undefined}
            >
              <StackBar
                items={[
                  { key: 'db', label: t('StorageDb'), value: db, display: formatBytes(db), color: defaultColors.Blue },
                  { key: 'object', label: t('StorageObject'), value: object, display: formatBytes(object), color: defaultColors.Purple },
                  { key: 'free', label: t('StorageFree'), value: free, display: formatBytes(free), color: CHART_NEUTRAL.line }
                ]}
              />
              <div className={style.muted}>{t(`CapacityDesc_${category}`)}</div>
            </Metric>
          );
        })}
      </div>
    </Panel>
  );
};

const Retention = ({ config, limits, storage, onSaved }) => {
  const { formatMessage } = useAudit();
  const editor = useEditor({ config, limits, onSaved });
  const t = id => formatMessage({ id });
  return (
    <>
      <Capacity config={config} storage={storage} onEdit={() => editor.editGroup('capacityMB', CAPACITY)} />
      <Panel
        title={t('RetentionTitle')}
        subtitle={t('RetentionHint')}
        extra={<EditButton onClick={() => editor.editGroup('retentionDays', RETENTION)} />}
      >
        {RETENTION.filter(key => !isBlank(config.retentionDays?.[key])).map(key => (
          <SettingRow key={key} label={t(`Cfg_retentionDays_${key}`)} description={t(`CfgDesc_retentionDays_${key}`)}>
            <b>{formatMessage({ id: 'Days' }, { count: config.retentionDays[key] })}</b>
            {isBlank(limits.retentionDays?.[key]) ? null : (
              <span className={style.muted}>{formatMessage({ id: 'LimitTip' }, { limit: limits.retentionDays[key] })}</span>
            )}
          </SettingRow>
        ))}
      </Panel>
    </>
  );
};

const Privacy = () => {
  const { apis, ajax, formatMessage, FormInfo, confirmModal, center } = useAudit();
  const { Form, SubmitButton } = FormInfo;
  const { Input, Select } = FormInfo.fields;
  const { message } = App.useApp();
  const [formKey, setFormKey] = useState(0);
  const t = id => formatMessage({ id });
  const valueOf = item => (item && typeof item === 'object' ? item.value : item);

  const submit = formData => {
    const field = valueOf(formData.field);
    const value = String(formData.value || '').trim();
    const app = center ? valueOf(formData.app) : undefined;
    if (!PRIVACY_FIELDS.includes(field) || !value || (center && !app)) return;
    confirmModal({
      danger: true,
      title: t('PrivacyConfirmTitle'),
      message: formatMessage({ id: app ? 'PrivacyConfirmApp' : 'PrivacyConfirm' }, { field: getLabel(formatMessage, field), value, app }),
      onConfirm: async () => {
        const { ok } = await requestApi(ajax, apis.privacy?.remove, { data: app ? { app, [field]: value } : { [field]: value } });
        if (!ok) return;
        message.success(t('PrivacyAccepted'));
        setFormKey(prev => prev + 1);
      }
    });
  };

  return (
    <Panel className={webhookStyle['danger-panel']} title={t('PrivacyTitle')} subtitle={t('PrivacyHint')}>
      <Form
        key={formKey}
        data={Object.assign({ field: 'actorId' }, center ? { app: resolveApp(center, null, readStoredApp(apis.app?.list)) } : {})}
        onSubmit={submit}
      >
        <FormInfo
          column={center ? 3 : 2}
          list={[
            center ? (
              <Select key="app" name="app" label={getLabel(formatMessage, 'app')} rule="REQ" options={getAppOptions(formatMessage, center)} />
            ) : null,
            <Select
              key="field"
              name="field"
              label={t('PrivacyField')}
              rule="REQ"
              options={PRIVACY_FIELDS.map(value => ({ value, label: getLabel(formatMessage, value) }))}
            />,
            <Input key="value" name="value" label={t('PrivacyValue')} rule="REQ" />
          ].filter(Boolean)}
        />
        <div className={webhookStyle['panel-footer']}>
          <div className={webhookStyle['panel-note']}>{t('PrivacyNote')}</div>
          <SubmitButton danger type="primary" icon={<DeleteOutlined />}>
            {t('PrivacyRemove')}
          </SubmitButton>
        </div>
      </Form>
    </Panel>
  );
};

const Settings = () => {
  const { apis, formatMessage, StateBar } = useAudit();
  const { state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const request = useRequest(apis.setting?.detail);
  const tabs = TABS.filter(key => key !== 'privacy' || apis.privacy?.remove);
  const tab = tabs.includes(searchParams.get('tab')) ? searchParams.get('tab') : tabs[0];
  const onTab = key => setSearchParams(key === tabs[0] ? {} : { tab: key }, { replace: true, state });
  const onSaved = next => (next?.config ? request.setData(next) : request.reload());

  return (
    <>
      <StateBar activeKey={tab} onChange={onTab} stateOption={tabs.map(key => ({ key, tab: formatMessage({ id: `SettingTab_${key}` }) }))} />
      <RequestView request={request}>
        {data => {
          const props = { config: data.config || {}, limits: data.limits || {}, storage: data.storage || {}, onSaved };
          if (tab === 'rules') return <Rules {...props} />;
          if (tab === 'retention') return <Retention {...props} />;
          if (tab === 'privacy') return <Privacy />;
          return <Status data={data} onRefresh={request.reload} onTab={onTab} />;
        }}
      </RequestView>
    </>
  );
};

export default Settings;
