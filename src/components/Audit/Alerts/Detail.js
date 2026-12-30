import { useSearchParams } from 'react-router-dom';
import { Button, Space } from 'antd';
import { AlertOutlined, EditOutlined, HistoryOutlined, SearchOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Metric, Panel } from '../../../utils/dashboard/ui';
import FieldGrid from '../../Webhook/components/FieldList';
import webhookStyle from '../../Webhook/style.module.scss';
import {
  findSpec,
  formatAlertSpan,
  formatAlertValue,
  formatChannelName,
  formatTarget,
  getAlertLink,
  getAlertTitle,
  getConditionText,
  getUnit
} from '../alertRules';
import { getColumns } from '../columns';
import { useAudit, useRequest } from '../components/hooks';
import { CopyText, DetailHero, EmptyHint, RecordTable, RefreshButton, RequestView, StatusTag, TextBlock } from '../components/ui';
import { formatField, getEnum, getLabel } from '../schema';
import { formatNumber, formatTime, isBlank, toCompact, toText } from '../utils';
import { useAlertOptions, useRuleActions } from './parts';

const TONES = { critical: defaultColors.Red, warning: defaultColors.Orange, info: defaultColors.Blue };
const minutes = (formatMessage, value) => (isBlank(value) ? null : formatMessage({ id: 'Minutes' }, { count: formatNumber(value) }));

const RuleInfo = ({ rule, options, onEdit }) => {
  const { formatMessage } = useAudit();
  const t = id => formatMessage({ id });
  const item = (key, value, full) => !isBlank(value) && { label: getLabel(formatMessage, key), value, full };
  const spec = findSpec(options, rule.type);
  return (
    <Panel
      title={t('AlertRule')}
      subtitle={toText(rule.name)}
      extra={
        onEdit ? (
          <Button size="small" icon={<EditOutlined />} onClick={onEdit}>
            {t('Edit')}
          </Button>
        ) : null
      }
    >
      <FieldGrid
        column={2}
        items={[
          {
            label: t('Status'),
            value: <StatusTag {...(rule.enabled ? getEnum(formatMessage, 'ruleState', rule.state || 'ok') : { text: t('AppDisabled') })} />
          },
          item('condition', getConditionText(formatMessage, options, rule)),
          rule.type !== 'capacity' && item('conditionWindow', minutes(formatMessage, rule.windowMinutes)),
          spec?.usesSamples && item('minSamples', formatNumber(rule.minSamples)),
          item('forTimes', formatNumber(rule.forTimes)),
          item('silence', minutes(formatMessage, rule.silenceMinutes)),
          item('notifyRecovery', formatField(formatMessage, 'notifyRecovery', !!rule.notifyRecovery)),
          !isBlank(rule.lastValue) && item('lastValue', formatAlertValue(formatMessage, getUnit(options, rule.type), rule.lastValue)),
          !isBlank(rule.lastEvaluatedAt) && item('lastEvaluatedAt', formatTime(rule.lastEvaluatedAt)),
          {
            label: getLabel(formatMessage, 'channels'),
            full: true,
            value: rule.channels?.length
              ? rule.channels.map(channel => (
                  <div key={channel.name}>
                    {[formatChannelName(formatMessage, channel.name), (channel.to || []).map(toText).join(', ')].filter(Boolean).join(': ')}
                  </div>
                ))
              : t('NoNotify')
          }
        ]}
      />
    </Panel>
  );
};

const AlertContent = ({ alert, reload }) => {
  const { formatMessage, go, center, hasFeature } = useAudit();
  const { group, edit, t } = useRuleActions();
  const { options } = useAlertOptions(true);
  const rules = useRequest(
    group.list,
    group.list && alert.ruleId ? toCompact({ app: center ? alert.app : undefined, type: alert.type }) : null,
    0,
    true
  );
  const rule = (rules.data?.pageData || []).find(item => item.id === alert.ruleId);
  const app = center ? alert.app : undefined;
  const firing = alert.status === 'firing';
  const unit = getUnit(options, alert.type);
  const link = getAlertLink(alert, { app, hasFeature: name => !!hasFeature?.(name) });
  const notifications = (Array.isArray(alert.notifications) ? alert.notifications : [])
    .map((item, index) => ({ ...item, key: `${index}` }))
    .sort((a, b) => b.at - a.at);
  const field = (key, value, full) => !isBlank(value) && { label: getLabel(formatMessage, key), value, full };
  const time = key => !isBlank(alert[key]) && field(key, formatTime(alert[key]));

  const columns = getColumns(formatMessage, ['notifiedAt', 'kind', 'channels', 'result', 'message'], {
    notifiedAt: { title: t('NotifyAt'), width: 180, getValueOf: item => formatTime(item.at) },
    kind: { title: t('NotifyKind'), renderType: 'status', getValueOf: item => getEnum(formatMessage, 'notifyKind', item.kind) },
    channels: { getValueOf: item => formatChannelName(formatMessage, item.channel) },
    result: {
      width: 100,
      renderType: 'status',
      getValueOf: item => getEnum(formatMessage, 'result', item.ok ? 'success' : 'failure')
    },
    message: { title: t('NotifyError'), width: 280, getValueOf: item => toText(item.error) }
  });

  return (
    <>
      <DetailHero
        icon={<AlertOutlined />}
        tone={firing ? TONES[alert.severity] || defaultColors.Orange : defaultColors.Green}
        title={getAlertTitle(alert)}
        tags={
          <>
            <StatusTag {...getEnum(formatMessage, 'alertStatus', alert.status)} />
            <StatusTag {...getEnum(formatMessage, 'severity', alert.severity)} />
          </>
        }
        meta={[
          { label: getLabel(formatMessage, 'alertType'), value: getEnum(formatMessage, 'alertType', alert.type).text },
          { label: getLabel(formatMessage, 'firedAt'), value: formatTime(alert.firedAt) },
          { label: getLabel(formatMessage, 'app'), value: [alert.app, alert.env].filter(Boolean).join(' · ') }
        ]}
        actions={
          <Space wrap>
            <RefreshButton onClick={reload} />
            {alert.ruleId ? (
              <Button icon={<HistoryOutlined />} onClick={() => go('/alerts', { ruleId: alert.ruleId, app, range: '90d' })}>
                {t('SameRuleAlerts')}
              </Button>
            ) : null}
            {link ? (
              <Button type="primary" icon={<SearchOutlined />} onClick={() => go(link.path, link.query)}>
                {t('AlertInvestigate')}
              </Button>
            ) : null}
          </Space>
        }
      />
      <div className={webhookStyle['metric-strip']}>
        <Metric card label={getLabel(formatMessage, 'value')} value={formatAlertValue(formatMessage, unit, alert.value)} />
        <Metric card label={getLabel(formatMessage, 'threshold')} value={formatAlertValue(formatMessage, unit, alert.threshold)} />
        <Metric card label={getLabel(formatMessage, 'duration')} value={formatAlertSpan(alert)} hint={firing ? t('AlertOngoing') : undefined} />
        <Metric card label={t('Notifications')} value={formatNumber(notifications.length)} />
      </div>
      <div className={webhookStyle['detail-grid']}>
        <div className={webhookStyle['side-stack']}>
          <Panel title={getLabel(formatMessage, 'summary')}>{isBlank(alert.summary) ? <EmptyHint /> : <TextBlock value={alert.summary} />}</Panel>
          <Panel title={t('Notifications')}>
            <RecordTable list={notifications} columns={columns} rowKey="key" emptyText={t('NotificationsEmpty')} />
          </Panel>
        </div>
        <div className={webhookStyle['side-stack']}>
          <Panel title={t('AlertInfo')}>
            <FieldGrid
              column={2}
              items={[
                !isBlank(alert.target) && { label: t('AlertTarget'), value: formatTarget(formatMessage, options, alert), full: true },
                time('firedAt'),
                time('notifiedAt'),
                time('resolvedAt'),
                { label: getLabel(formatMessage, 'id'), value: <CopyText value={toText(alert.id)} wrap />, full: true }
              ]}
            />
          </Panel>
          {rule ? (
            <RuleInfo
              rule={rule}
              options={options}
              onEdit={findSpec(options, rule.type) ? () => edit({ rule, options, onSaved: rules.reload }) : null}
            />
          ) : rules.data ? (
            <Panel title={t('AlertRule')}>
              <EmptyHint text={t('RuleMissing')} />
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
};

const AlertDetail = () => {
  const { apis, formatMessage, center, app } = useAudit();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const request = useRequest(apis.alert?.detail, id && (!center || app) ? Object.assign({ id }, center ? { app } : null) : null);
  if (!id) return <EmptyHint text={formatMessage({ id: 'RecordMissing' })} />;
  return <RequestView request={request}>{alert => <AlertContent key={alert.id} alert={alert} reload={request.reload} />}</RequestView>;
};

export default AlertDetail;
