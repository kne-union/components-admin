import { useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import createCardRenders from '../../Webhook/components/cardRenders';
import { ALERT_FILTERS, ALERT_RANGES, formatAlertSpan, formatAlertValue, getAlertTitle, getUnit, withAlertRange } from '../alertRules';
import { getColumns } from '../columns';
import { ListPage } from '../components/Records';
import { useAudit, useRequest } from '../components/hooks';
import { StatusTag } from '../components/ui';
import { getEnum, getLabel, getOptions } from '../schema';
import { formatTime, isBlank, toSearch, toText } from '../utils';
import Rules from './Rules';
import { useAlertOptions } from './parts';

const VIEWS = ['history', 'rules'];

const History = () => {
  const { apis, formatMessage, go } = useAudit();
  const tableRef = useRef(null);
  const { options } = useAlertOptions(true);
  const rulesApi = apis.alert?.rule?.list;
  const rules = useRequest(rulesApi, rulesApi ? {} : null, 0, true).data?.pageData;
  const t = id => formatMessage({ id });
  const open = item => go('/alerts/detail', { id: item.id });
  const status = item => getEnum(formatMessage, 'alertStatus', item.status);
  const format = (item, key) => formatAlertValue(formatMessage, getUnit(options, item.type), item[key]);

  const columns = [
    ...getColumns(formatMessage, ['name', 'status', 'severity', 'alertType', 'value', 'threshold', 'summary', 'firedAt', 'duration', 'env'], {
      name: { title: t('AlertTitle'), width: 240, renderType: 'main', getValueOf: getAlertTitle, onClick: ({ colItem }) => open(colItem) },
      status: { width: 110, renderType: 'status', getValueOf: status },
      severity: { width: 100, renderType: 'status', getValueOf: item => getEnum(formatMessage, 'severity', item.severity) },
      alertType: { width: 150, ellipsis: true, getValueOf: item => getEnum(formatMessage, 'alertType', item.type).text },
      value: { width: 110, getValueOf: item => format(item, 'value') },
      threshold: { width: 110, getValueOf: item => format(item, 'threshold') },
      summary: { width: 300, ellipsis: true, getValueOf: item => toText(item.summary) },
      firedAt: { width: 180, getValueOf: item => formatTime(item.firedAt) },
      duration: { width: 130, getValueOf: item => formatAlertSpan(item) }
    }),
    {
      name: 'options',
      title: t('Operations'),
      renderType: 'options',
      fixed: 'right',
      getValueOf: item => [{ children: t('ViewDetail'), onClick: () => open(item) }]
    }
  ];

  return (
    <ListPage
      name="audit-alert-list"
      rowKey="id"
      api={apis.alert?.list}
      fields={ALERT_FILTERS}
      tab="status"
      ranges={ALERT_RANGES}
      normalizeQuery={withAlertRange}
      options={{
        status: getOptions(formatMessage, 'alertStatus'),
        ruleId: rules?.length ? rules.map(rule => ({ value: String(rule.id), label: toText(rule.name) })) : undefined
      }}
      tableRef={tableRef}
      withPage={false}
      view={{
        columns,
        ...createCardRenders(item => ({
          title: getAlertTitle(item),
          extra: <StatusTag {...status(item)} />,
          subtitle: `${getEnum(formatMessage, 'severity', item.severity).text} · ${formatTime(item.firedAt)}`,
          description: isBlank(item.summary) ? undefined : toText(item.summary),
          onClick: () => open(item),
          fields: [
            { label: getLabel(formatMessage, 'value'), value: format(item, 'value') },
            { label: getLabel(formatMessage, 'duration'), value: formatAlertSpan(item) }
          ]
        }))
      }}
    />
  );
};

/** 告警：触发记录与规则配置 */
const Alerts = () => {
  const { apis, formatMessage, page, StateBarPage } = useAudit();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const views = VIEWS.filter(key => key !== 'rules' || apis.alert?.rule?.list);
  const view = views.includes(searchParams.get('view')) ? searchParams.get('view') : views[0];
  const change = key => setSearchParams(toSearch({ view: key === views[0] ? null : key, app: searchParams.get('app') }), { replace: true, state });
  return (
    <StateBarPage
      {...page}
      name="audit-alerts"
      stateBar={{
        activeKey: view,
        onChange: change,
        stateOption: views.map(key => ({ key, tab: formatMessage({ id: `AlertView_${key}` }) }))
      }}
    >
      {view === 'rules' ? <Rules /> : <History />}
    </StateBarPage>
  );
};

export default Alerts;
