import { useRef, useState } from 'react';
import { App } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { getRecordCards, getRecordColumns } from '../columns';
import { RECORD_RANGES, buildFilterList, createCursorLoader, fromFilterValue, toFilterValue } from '../filters';
import { KINDS, getDetailPath, getLabel, getLinkPath, getOptions } from '../schema';
import { downloadCsv, readQuery, requestApi, toParams, toSearch } from '../utils';
import { getAppOptions } from './AppScope';
import { useAudit, useExternalKey, useQuery } from './hooks';

// 游标接口没有总数，隐藏总数与跳页，仅支持顺序翻页
export const CURSOR_PAGINATION = { paramsType: 'params', showTotal: false, showQuickJumper: false, pageSize: 20 };

export const useRecordView = (kind, hidden) => {
  const { formatMessage, go, center } = useAudit();
  const onOpen = item => {
    const target = getDetailPath(kind, item.id);
    go(target.path, target.query);
  };
  const onTrace = item => {
    const target = getLinkPath('traceId', item.traceId, center ? item.app : undefined);
    go(target.path, target.query);
  };
  return {
    columns: getRecordColumns({ formatMessage, kind, hidden, onOpen, onTrace }),
    ...getRecordCards({ formatMessage, kind, onOpen })
  };
};

/** 游标列表的 loader；请求失败时抛出，由表格展示错误与重试 */
export const useCursorLoader = (api, getParams) => {
  const { ajax, formatMessage } = useAudit();
  const latest = useRef({});
  latest.current = { ajax, api, getParams, formatMessage };
  const [loader] = useState(() =>
    createCursorLoader({
      getParams: filters => latest.current.getParams(filters),
      request: async params => {
        const { ok, data } = await requestApi(latest.current.ajax, latest.current.api, { params });
        if (!ok) throw new Error(latest.current.formatMessage({ id: 'LoadFailed' }));
        return data;
      }
    })
  );
  return loader;
};

/** 记录列表页：条件全部保存在 URL，支持搜索、状态页签、筛选、导出 */
const Records = ({ kind }) => {
  const { apis, ajax, formatMessage, app, center, page, PageTable, Filter } = useAudit();
  const { message } = App.useApp();
  const { filters, api, tab } = KINDS[kind];
  const { query, setQuery } = useQuery(filters, RECORD_RANGES);
  const [exporting, setExporting] = useState(false);
  const tableRef = useRef(null);
  const windowRef = useRef(null);
  const view = useRecordView(kind);

  const current = app ? { ...query, app } : query;
  const normalize = value => toSearch(readQuery(new URLSearchParams(toSearch(value)), filters));
  const [tableKey, markWritten] = useExternalKey(normalize(current));
  const withApp = value => (app && !value.app ? { ...value, app } : value);
  const parse = value => withApp(fromFilterValue(value, filters, current));

  const loader = useCursorLoader(apis[api]?.list, params => {
    windowRef.current = toParams(params, RECORD_RANGES);
    return windowRef.current;
  });

  const config = { formatMessage, options: center ? { app: getAppOptions(formatMessage, center, app) } : undefined };
  const onFilterChange = value => {
    const next = parse(value);
    markWritten(normalize(next));
    setQuery(next);
  };

  const exportCsv = async () => {
    setExporting(true);
    const { ok, data } = await requestApi(ajax, apis.export, { params: { ...(windowRef.current || toParams(current, RECORD_RANGES)), kind } });
    setExporting(false);
    if (!ok || !data) return;
    downloadCsv(data.filename || `audit-${kind}.csv`, data.content);
    const text = formatMessage({ id: data.truncated ? 'ExportTruncated' : 'ExportDone' }, { rows: data.rows ?? 0 });
    if (data.truncated) message.warning(text);
    else message.success(text);
  };

  return (
    <PageTable
      key={tableKey}
      isNext
      ref={tableRef}
      name={`audit-${kind}-list`}
      page={page}
      loader={loader}
      pagination={CURSOR_PAGINATION}
      search={{ name: 'keyword', label: formatMessage({ id: `SearchTip_${kind}` }) }}
      tab={{ name: tab, label: getLabel(formatMessage, tab), list: getOptions(formatMessage, tab) }}
      filter={{
        list: buildFilterList({ ...config, Filter, fields: filters.filter(name => name !== tab && name !== 'keyword') }),
        value: toFilterValue({ ...config, query: current, fields: filters }),
        onChange: onFilterChange,
        mapFilterValue: parse
      }}
      buttonGroup={{
        list: [
          { icon: <DownloadOutlined />, children: formatMessage({ id: 'ExportCsv' }), loading: exporting, onClick: exportCsv },
          {
            icon: <ReloadOutlined />,
            children: formatMessage({ id: 'Refresh' }),
            onClick: () => tableRef.current?.reload?.({ params: { currentPage: 1 } })
          }
        ]
      }}
      {...view}
    />
  );
};

/** 嵌入其他页面的记录列表；params 需包含固定的时间窗 */
export const EmbeddedRecords = ({ kind, params, hidden }) => {
  const { apis, TablePage } = useAudit();
  const view = useRecordView(kind, hidden);
  const loader = useCursorLoader(apis[KINDS[kind].api]?.list, () => params);
  return <TablePage isNext name={`audit-embed-${kind}`} loader={loader} pagination={CURSOR_PAGINATION} {...view} />;
};

export default Records;
