import { useRef, useState } from 'react';
import { App } from 'antd';
import createCardRenders from '../../Webhook/components/cardRenders';
import { getColumns } from '../columns';
import { ListPage } from '../components/Records';
import { useAudit, useQuery } from '../components/hooks';
import { StatusTag } from '../components/ui';
import { ISSUE_FILTERS, getIssueTargets } from '../diagnostics';
import { RECORD_RANGES } from '../filters';
import { getEnum, getLabel, getOptions } from '../schema';
import { formatNumber, formatTime, isBlank, pickRange, toText } from '../utils';
import { IssueTags, getIssueTitle, useIssueStatus } from './parts';

const BATCH_LIMIT = 100;
const NONE = [];

const IssueList = () => {
  const { message } = App.useApp();
  const { apis, app, formatMessage, go } = useAudit();
  const { query } = useQuery(ISSUE_FILTERS, RECORD_RANGES);
  const update = useIssueStatus();
  const tableRef = useRef(null);
  // 条件变化后原先的勾选作废
  const scope = JSON.stringify([app, query]);
  const [selection, setSelection] = useState({ scope, keys: [] });
  const selected = selection.scope === scope ? selection.keys : NONE;
  const setSelected = keys => setSelection({ scope, keys });
  const t = id => formatMessage({ id });
  const open = item => go('/issues/detail', { id: item.id, ...pickRange(query) });

  const change = async (ids, status) => {
    if (ids.length > BATCH_LIMIT) {
      message.warning(formatMessage({ id: 'BatchLimit' }, { count: BATCH_LIMIT }));
      return;
    }
    if (!(await update(ids, status))) return;
    setSelected([]);
    tableRef.current?.reload?.({ params: { currentPage: 1 } });
  };
  const errorType = item => getEnum(formatMessage, 'errorType', item.errorType).text;
  const columns = [
    ...getColumns(formatMessage, ['title', 'status', 'errorType', 'recent', 'count', 'culprit', 'lastRelease', 'lastSeenAt', 'firstSeenAt'], {
      title: { title: t('IssueTitle'), width: 320, renderType: 'main', getValueOf: getIssueTitle, onClick: ({ colItem }) => open(colItem) },
      status: { width: 150, getValueOf: item => <IssueTags issue={item} showType={false} /> },
      errorType: { width: 120, getValueOf: errorType },
      recent: { width: 110, getValueOf: item => formatNumber(item.recent) },
      count: { title: t('IssueTotal'), width: 100, getValueOf: item => formatNumber(item.count) },
      culprit: { width: 220, ellipsis: true, getValueOf: item => toText(item.culprit) },
      lastSeenAt: { title: t('IssueLastSeen'), getValueOf: item => formatTime(item.lastSeenAt) },
      firstSeenAt: { title: t('IssueFirstSeen'), width: 180, getValueOf: item => formatTime(item.firstSeenAt) }
    }),
    {
      name: 'options',
      title: t('Operations'),
      renderType: 'options',
      fixed: 'right',
      getValueOf: item => ({
        list: getIssueTargets(item.status).map(status => ({ children: t(`IssueTo_${status}`), onClick: () => change([item.id], status) }))
      })
    }
  ];

  return (
    <ListPage
      name="audit-issue-list"
      rowKey="id"
      api={apis.issue?.list}
      fields={ISSUE_FILTERS}
      tab="status"
      options={{ status: getOptions(formatMessage, 'issueStatus'), sort: getOptions(formatMessage, 'issueSort') }}
      searchTip={t('SearchTip_issue')}
      tableRef={tableRef}
      view={{
        columns,
        ...createCardRenders(item => ({
          title: getIssueTitle(item),
          extra: <StatusTag {...getEnum(formatMessage, 'issueStatus', item.status)} />,
          subtitle: [errorType(item), item.regression ? t('F_regression') : null, formatTime(item.lastSeenAt)].filter(Boolean).join(' · '),
          description: isBlank(item.culprit) ? undefined : toText(item.culprit),
          onClick: () => open(item),
          fields: [
            { label: getLabel(formatMessage, 'recent'), value: formatNumber(item.recent) },
            { label: t('IssueTotal'), value: formatNumber(item.count) }
          ]
        }))
      }}
      rowSelection={{
        type: 'checkbox',
        selectedRowKeys: selected,
        allowSelectedAll: false,
        onChange: keys => setSelected(keys || [])
      }}
      batchActions={getIssueTargets(query.status).map(status => ({
        key: status,
        label: t(`IssueTo_${status}`),
        onClick: ({ selectedRowKeys }) => change(selectedRowKeys || selected, status)
      }))}
    />
  );
};

export default IssueList;
