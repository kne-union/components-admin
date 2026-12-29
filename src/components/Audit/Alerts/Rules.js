import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, App, Button } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import createCardRenders from '../../Webhook/components/cardRenders';
import { RULE_FILTERS, findSpec, formatAlertValue, formatChannelName, formatTarget, getConditionText, getUnit, toTogglePayload } from '../alertRules';
import { getColumns } from '../columns';
import { getAppOptions } from '../components/AppScope';
import { useAudit, useExternalKey, useQuery } from '../components/hooks';
import { buildFilterList, fromFilterValue, toFilterValue } from '../filters';
import { getEnum, getLabel } from '../schema';
import { formatTime, requestApi, toCompact, toSearch, toText } from '../utils';
import { StatusTag } from '../components/ui';
import { useAlertOptions, useRuleActions } from './parts';

const Rules = () => {
  const { ajax, TablePage, Filter, formatMessage, center, go, confirmModal } = useAudit();
  const { message } = App.useApp();
  const { group, test, edit, t } = useRuleActions();
  const { request, options } = useAlertOptions();
  const { query, setQuery } = useQuery(RULE_FILTERS);
  const [searchParams] = useSearchParams();
  const tableRef = useRef(null);
  const ready = options.types.length > 0;

  const write = next => setQuery({ ...next, view: 'rules' });
  const normalize = value => toSearch(Object.fromEntries(RULE_FILTERS.map(key => [key, value[key]])));
  const [tableKey, markWritten] = useExternalKey(normalize(query));
  const reload = () => tableRef.current?.reload?.({ params: { currentPage: 1 } });

  const fields = center || query.app ? ['app', ...RULE_FILTERS.filter(key => key !== 'app')] : ['alertType', 'enabled'];
  const config = {
    formatMessage,
    fields,
    timeless: true,
    options: {
      alertType: ready ? options.types.map(({ type }) => ({ value: type, label: getEnum(formatMessage, 'alertType', type).text })) : undefined,
      enabled: [
        { value: 'true', label: t('AppEnabled') },
        { value: 'false', label: t('AppDisabled') }
      ],
      app: center ? getAppOptions(formatMessage, center, query.app) : undefined
    }
  };
  const parse = value => fromFilterValue(value, fields, query);

  const latest = useRef({});
  latest.current = { ajax, api: group.list, t };
  const [loader] = useState(() => async ({ params = {} } = {}) => {
    const { app, alertType, enabled } = params;
    const { ok, data } = await requestApi(latest.current.ajax, latest.current.api, { params: toCompact({ app, type: alertType, enabled }) });
    if (!ok) throw new Error(latest.current.t('LoadFailed'));
    const pageData = data?.pageData || [];
    return { pageData, totalCount: pageData.length };
  });

  const openForm = props => edit({ options, onSaved: reload, ...props });
  const create = () => openForm({ defaults: { app: query.app, type: query.alertType } });

  // 从接口性能等页面带入的新建条件，打开后即从地址中移除
  const preset = searchParams.get('create');
  const opened = useRef(null);
  useEffect(() => {
    if (!preset) opened.current = null;
    if (!preset || !ready || opened.current === preset) return;
    opened.current = preset;
    openForm({ defaults: { type: preset, app: query.app, env: searchParams.get('env'), target: searchParams.get('target') } });
    write(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, ready]);

  const history = rule => go('/alerts', { ruleId: rule.id, app: center ? rule.app : undefined, range: '90d' });
  const toggle = async rule => {
    const { ok } = await requestApi(ajax, group.save, { data: toTogglePayload(rule) });
    if (!ok) return;
    message.success(t('Saved'));
    reload();
  };
  const remove = rule =>
    confirmModal({
      danger: true,
      title: t('RuleRemove'),
      message: t('RuleRemoveConfirm', { name: toText(rule.name) }),
      onConfirm: async () => {
        const { ok } = await requestApi(ajax, group.remove, { data: { id: rule.id } });
        if (!ok) return;
        message.success(t('RuleRemoved'));
        reload();
      }
    });

  const editable = rule => !!findSpec(options, rule.type);
  const stateOf = rule => (rule.enabled ? getEnum(formatMessage, 'ruleState', rule.state || 'ok') : { type: 'default', text: t('AppDisabled') });
  const typeOf = rule => getEnum(formatMessage, 'alertType', rule.type).text;
  const targetOf = rule => (rule.target ? formatTarget(formatMessage, options, rule) : t('AlertTargetAll'));
  const conditionOf = rule =>
    [getConditionText(formatMessage, options, rule), rule.type === 'capacity' ? null : t('WithinMinutes', { count: rule.windowMinutes })]
      .filter(Boolean)
      .join(' · ');
  const valueOf = rule => formatAlertValue(formatMessage, getUnit(options, rule.type), rule.lastValue);
  const channelsOf = rule => (rule.channels || []).map(item => formatChannelName(formatMessage, item.name)).join(', ') || '-';

  const columns = [
    ...getColumns(
      formatMessage,
      [
        'name',
        'status',
        'severity',
        'alertType',
        'target',
        'condition',
        'lastValue',
        'lastEvaluatedAt',
        'channels',
        ...(center ? ['app'] : []),
        'env'
      ],
      {
        name: {
          title: t('RuleName'),
          width: 220,
          renderType: 'main',
          getValueOf: rule => toText(rule.name),
          onClick: ({ colItem }) => (editable(colItem) ? openForm({ rule: colItem }) : history(colItem))
        },
        status: { title: t('Status'), width: 110, renderType: 'status', getValueOf: stateOf },
        severity: { width: 100, renderType: 'status', getValueOf: item => getEnum(formatMessage, 'severity', item.severity) },
        alertType: { width: 150, ellipsis: true, getValueOf: typeOf },
        target: { title: t('AlertTarget'), width: 180, ellipsis: true, getValueOf: targetOf },
        condition: { width: 200, getValueOf: conditionOf },
        lastValue: { width: 110, getValueOf: valueOf },
        lastEvaluatedAt: { width: 180, getValueOf: rule => formatTime(rule.lastEvaluatedAt) },
        channels: { width: 150, ellipsis: true, getValueOf: channelsOf }
      }
    ),
    {
      name: 'options',
      title: t('Operations'),
      renderType: 'options',
      fixed: 'right',
      getValueOf: rule => ({
        list: [
          editable(rule) && { children: t('Edit'), onClick: () => openForm({ rule }) },
          { children: t('AlertHistory'), onClick: () => history(rule) },
          { children: t(rule.enabled ? 'AppDisable' : 'AppEnable'), onClick: () => toggle(rule) },
          group.test && rule.channels?.length && { children: t('TestNotify'), onClick: () => test({ app: rule.app, channels: rule.channels }) },
          { children: t('Remove'), danger: true, onClick: () => remove(rule) }
        ].filter(Boolean)
      })
    }
  ];

  return (
    <>
      {request.error ? (
        <Alert
          type="warning"
          showIcon
          title={t('AlertOptionsFailed')}
          action={
            <Button size="small" onClick={request.reload}>
              {t('Retry')}
            </Button>
          }
        />
      ) : null}
      <TablePage
        key={tableKey}
        ref={tableRef}
        name="audit-alert-rules"
        rowKey="id"
        loader={loader}
        pagination={{ paramsType: 'params', open: false }}
        filter={{
          list: buildFilterList({ ...config, Filter }),
          value: toFilterValue({ ...config, query }),
          onChange: value => {
            const next = parse(value);
            markWritten(normalize(next));
            write(next);
          },
          mapFilterValue: parse
        }}
        buttonGroup={{
          list: [
            { type: 'primary', icon: <PlusOutlined />, children: t('RuleCreate'), loading: request.loading, disabled: !ready, onClick: create },
            { icon: <ReloadOutlined />, children: t('Refresh'), onClick: reload }
          ]
        }}
        columns={columns}
        {...createCardRenders(rule => ({
          title: toText(rule.name),
          extra: <StatusTag {...stateOf(rule)} />,
          subtitle: [getEnum(formatMessage, 'severity', rule.severity).text, typeOf(rule), rule.target ? targetOf(rule) : null]
            .filter(Boolean)
            .join(' · '),
          onClick: () => (editable(rule) ? openForm({ rule }) : history(rule)),
          fields: [
            { label: getLabel(formatMessage, 'condition'), value: conditionOf(rule) },
            { label: getLabel(formatMessage, 'lastValue'), value: valueOf(rule) }
          ]
        }))}
      />
    </>
  );
};

export default Rules;
