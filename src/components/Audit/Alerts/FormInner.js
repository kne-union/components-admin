import { Alert, App, AutoComplete, Flex } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import {
  MAX_CHANNELS,
  MAX_RECIPIENTS,
  findSpec,
  formatChannel,
  formatChannelName,
  getLostChannels,
  getSelectedChannels,
  getSpecDefaults,
  getTargetGroup,
  hasMissingRecipients,
  isValidEmails,
  isValidRecipients,
  isValidThreshold,
  recipientField,
  specField,
  toChannels,
  unwrapValue
} from '../alertRules';
import { ENUMS, getEnum, getLabel, getOptions } from '../schema';
import style from '../style.module.scss';

/** 可选内置项，也可直接输入自定义值 */
const SuggestField = createWithRemoteLoader({ modules: ['components-core:FormInfo@hooks'] })(({ remoteModules, options, ...props }) => {
  const [hooks] = remoteModules;
  const render = hooks.useDecorator(props);
  return render(({ value, onChange }) => (
    <AutoComplete
      allowClear
      className={style.fullWidth}
      value={value || ''}
      placeholder={props.placeholder}
      options={options}
      showSearch={{ filterOption: (input, option) => `${option.value} ${option.label}`.toLowerCase().includes(input.toLowerCase()) }}
      onChange={next => onChange(next || '')}
    />
  ));
});

export const createRuleRules = ({ formatMessage, options }) => ({
  AUDIT_THRESHOLD: (value, { data = {} } = {}) => {
    const spec = findSpec(options, data.type);
    if (!spec) return { result: true };
    return {
      result: isValidThreshold(spec, data[specField(spec.type, 'operator')] || spec.operators[0], value),
      errMsg: formatMessage({ id: spec.unit === 'ratio' ? 'ThresholdRatioInvalid' : 'ThresholdInvalid' })
    };
  },
  AUDIT_EMAILS: value => ({ result: isValidEmails(value), errMsg: formatMessage({ id: 'EmailsInvalid' }) }),
  AUDIT_RECIPIENTS: value => ({
    result: isValidRecipients(value),
    errMsg: formatMessage({ id: 'RecipientsTooMany' }, { count: MAX_RECIPIENTS })
  }),
  AUDIT_CHANNELS: value => ({
    result: [].concat(value || []).length <= MAX_CHANNELS,
    errMsg: formatMessage({ id: 'ChannelsTooMany' }, { count: MAX_CHANNELS })
  })
});

const TARGETS = ['errorType', 'route', 'metric', 'keyword', 'category'];
const UNITS = ['ratio', 'count', 'ms', 'multiple'];
const STEPS = { ratio: 1, count: 1, ms: 100, multiple: 0.5 };

/** 规则表单：条件字段随告警类型变化，接收人随所选通道变化 */
const FormInner = createWithRemoteLoader({ modules: ['components-core:FormInfo'] })(
  withLocale(({ remoteModules, options, rule, initial, appOptions, onTest }) => {
    const [FormInfo] = remoteModules;
    const { FormApiButton } = FormInfo;
    const { Input, InputNumber, TextArea, Select, CheckboxGroup, Switch } = FormInfo.fields;
    const { formData } = FormInfo.useFormContext();
    const data = formData || {};
    const { message } = App.useApp();
    const { formatMessage } = useIntl();
    const t = (id, values) => formatMessage({ id }, values);
    const label = field => getLabel(formatMessage, field);
    const spec = findSpec(options, data.type ?? initial.type) || options.types[0];
    const typeText = getEnum(formatMessage, 'alertType', spec.type).text;
    const typeHint = Object.keys(ENUMS.alertType).includes(spec.type) ? t(`AlertHint_${spec.type}`) : undefined;
    const unit = UNITS.includes(spec.unit) ? spec.unit : 'count';

    // 动态挂载的字段用 defaultValue 取初值
    const defaults = getSpecDefaults(spec);
    const bind = key => {
      const name = specField(spec.type, key);
      return { name, defaultValue: initial[name] ?? defaults[key] };
    };

    const renderTarget = () => {
      if (spec.target === 'none') return null;
      const known = TARGETS.includes(spec.target);
      const common = {
        ...bind('target'),
        label: known ? t(`AlertTarget_${spec.target}`) : label('target'),
        rule: spec.targetRequired ? 'REQ LEN-0-200' : 'LEN-0-200',
        placeholder: spec.targetRequired ? undefined : t('AlertTargetAll'),
        tips: known ? t(`AlertTargetTip_${spec.target}`) : undefined,
        block: true
      };
      const group = getTargetGroup(spec);
      if (group === 'category') {
        return <Select key={common.name} {...common} allowClear={!spec.targetRequired} options={getOptions(formatMessage, group)} />;
      }
      if (group) {
        return (
          <SuggestField
            key={common.name}
            {...common}
            options={getOptions(formatMessage, group).map(item => ({ ...item, label: `${item.label} (${item.value})` }))}
          />
        );
      }
      return <Input key={common.name} {...common} placeholder={spec.target === 'route' ? 'GET /api/orders' : common.placeholder} />;
    };

    const numberField = (key, min, max, tips) => (
      <InputNumber key={specField(spec.type, key)} {...bind(key)} label={label(key)} rule="REQ" precision={0} min={min} max={max} tips={tips} />
    );

    const selected = getSelectedChannels({ channels: data.channels ?? initial.channels });
    const lost = getLostChannels(rule, options);
    const recipientFields = options.channels
      .map((channel, index) => {
        if (!channel.needsRecipients || !selected.includes(channel.name)) return null;
        const name = recipientField(index);
        const email = channel.kind === 'email';
        return (
          <TextArea
            key={name}
            name={name}
            defaultValue={initial[name]}
            label={t('Recipients', { name: formatChannel(formatMessage, channel) })}
            rule={email ? 'REQ AUDIT_RECIPIENTS AUDIT_EMAILS' : 'REQ AUDIT_RECIPIENTS'}
            placeholder={email ? 'ops@example.com' : undefined}
            tips={t('RecipientsTip', { count: MAX_RECIPIENTS })}
            autoSize={{ minRows: 2, maxRows: 6 }}
            block
          />
        );
      })
      .filter(Boolean);

    return (
      <div className={style.stack}>
        <FormInfo
          title={t('RuleBasic')}
          column={2}
          list={[
            <Input key="name" name="name" label={t('RuleName')} rule="REQ LEN-0-100" />,
            <Select
              key="severity"
              name="severity"
              label={label('severity')}
              rule="REQ"
              allowClear={false}
              options={getOptions(formatMessage, 'severity')}
            />,
            appOptions && !rule ? <Select key="app" name="app" label={label('app')} rule="REQ" options={appOptions} /> : null,
            <Input key="env" name="env" label={label('env')} rule="LEN-0-64" placeholder={t('AlertEnvAll')} tips={t('AlertEnvTip')} />,
            <Switch key="enabled" name="enabled" label={t('RuleEnabled')} />
          ].filter(Boolean)}
        />
        <FormInfo
          title={t('RuleCondition')}
          column={2}
          list={[
            <Select
              key="type"
              name="type"
              label={label('alertType')}
              rule="REQ"
              block
              allowClear={false}
              showSearch
              optionFilterProp="label"
              tips={typeHint}
              options={options.types.map(item => ({ value: item.type, label: getEnum(formatMessage, 'alertType', item.type).text }))}
            />,
            renderTarget(),
            spec.operators.length > 1 ? (
              <Select
                key={specField(spec.type, 'operator')}
                {...bind('operator')}
                label={label('operator')}
                rule="REQ"
                allowClear={false}
                tips={t('OperatorTip')}
                options={spec.operators.map(value => ({ value, label: getEnum(formatMessage, 'alertOperator', value).text }))}
              />
            ) : null,
            <InputNumber
              key={specField(spec.type, 'threshold')}
              {...bind('threshold')}
              label={t('ThresholdLabel', { unit: t(`AlertUnit_${unit}`) })}
              rule="REQ AUDIT_THRESHOLD"
              min={0}
              max={unit === 'ratio' ? 100 : undefined}
              step={STEPS[unit]}
              tips={
                spec.operators.length > 1
                  ? undefined
                  : t('ThresholdTip', { type: typeText, operator: getEnum(formatMessage, 'alertOperator', spec.operators[0]).text })
              }
            />,
            spec.type === 'capacity' ? null : numberField('windowMinutes', 1, 1440, t('WindowTip')),
            spec.usesSamples ? numberField('minSamples', 0, 1000000000, t('MinSamplesTip')) : null,
            numberField('forTimes', 1, 60, t('ForTimesTip')),
            numberField('silenceMinutes', 0, 10080, t('SilenceTip'))
          ].filter(Boolean)}
        />
        <FormInfo
          title={t('RuleNotify')}
          column={1}
          list={[
            <Switch key="notifyRecovery" name="notifyRecovery" label={label('notifyRecovery')} />,
            options.channels.length ? (
              <CheckboxGroup
                key="channels"
                name="channels"
                label={label('channels')}
                rule="AUDIT_CHANNELS"
                tips={t('ChannelsTip')}
                options={options.channels.map(channel => ({ value: channel.name, label: formatChannel(formatMessage, channel) }))}
              />
            ) : null,
            ...recipientFields
          ].filter(Boolean)}
        />
        {lost.length ? (
          <Alert type="warning" showIcon title={t('ChannelsLost', { list: lost.map(name => formatChannelName(formatMessage, name)).join(', ') })} />
        ) : null}
        {options.channels.length ? (
          <Flex justify="flex-end">
            <FormApiButton
              icon={<SendOutlined />}
              onClick={async ({ openApi }) => {
                const values = openApi.getFormData();
                const channels = toChannels(values, options);
                if (!channels.length) {
                  message.warning(t('TestNeedsChannel'));
                  return;
                }
                if (hasMissingRecipients(channels, options)) {
                  message.warning(t('RecipientsRequired'));
                  return;
                }
                const invalid = channels.find(({ name, to }) => {
                  const channel = options.channels.find(item => item.name === name);
                  return !isValidRecipients(to) || (channel.kind === 'email' && !isValidEmails(to));
                });
                if (invalid) {
                  message.warning(isValidRecipients(invalid.to) ? t('EmailsInvalid') : t('RecipientsTooMany', { count: MAX_RECIPIENTS }));
                  return;
                }
                return onTest({ app: rule?.app || unwrapValue(values.app), channels });
              }}
            >
              {t('TestNotify')}
            </FormApiButton>
          </Flex>
        ) : (
          <Alert type="info" showIcon title={t('NoChannels')} />
        )}
      </div>
    );
  })
);

export default FormInner;
