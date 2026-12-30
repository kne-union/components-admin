import { useMemo, useRef, useState } from 'react';
import { App } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { getRecordCards, getRecordColumns } from '../columns';
import { RECORD_RANGES, buildFilterList, createCursorLoader, fromFilterValue, needsFilterReplay, toFilterValue } from '../filters';
import { FEATURE_FILTERS, KINDS, getDetailPath, getKindOptions, getLabel, getOptions, getTracePath } from '../schema';
import { downloadCsv, readQuery, requestApi, toParams, toSearch } from '../utils';
import { getAppOptions } from './AppScope';
import { TERMINAL_VIEWS } from './Terminal';
import { useAudit, useExternalKey, useQuery } from './hooks';

// 游标接口没有总数，隐藏总数与跳页，仅支持顺序翻页
export const CURSOR_PAGINATION = { paramsType: 'params', showTotal: false, showQuickJumper: false, pageSize: 20 };
// 终端每行较矮，单页多取一些以铺满首屏
const TERMINAL_PAGINATION = { ...CURSOR_PAGINATION, pageSize: 50 };

export const useRecordView = (kind, hidden) => {
  const { formatMessage, go, center } = useAudit();
  const onOpen = item => {
    const target = getDetailPath(kind, item.id);
    go(target.path, target.query);
  };
  const onTrace = item => {
    const target = getTracePath({ ...item, kind }, center ? item.app : undefined);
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

const identity = value => value;

/**
 * 游标列表页骨架：条件全部保存在 URL，支持搜索、状态页签与筛选。
 * fields 需为常量；normalizeQuery 在请求前修正条件
 */
export const ListPage = ({
  name,
  api,
  fields,
  tab,
  multi,
  options,
  ranges = RECORD_RANGES,
  normalizeQuery = identity,
  searchTip,
  tableRef,
  onParams,
  actions = [],
  topArea,
  view,
  withPage = true,
  ...rest
}) => {
  const { formatMessage, app, center, page, PageTable, TablePage, Filter } = useAudit();
  const { query, setQuery } = useQuery(fields, ranges);
  const [filterEpoch, setFilterEpoch] = useState(0);

  const current = normalizeQuery(app ? { ...query, app } : query, ranges);
  const normalize = value => toSearch(readQuery(new URLSearchParams(toSearch(value)), fields));
  const [tableKey, markWritten] = useExternalKey(normalize(current));
  const withApp = value => (app && !value.app ? { ...value, app } : value);
  const parse = value => normalizeQuery(withApp(fromFilterValue(value, fields, current, true, multi)), ranges);

  const loader = useCursorLoader(api, params => {
    // TablePage 首包或刷新可能不带筛选里的 app；中心模式下列表接口要求必须带上
    const fixed = toParams(normalizeQuery(withApp(params), ranges), ranges);
    onParams && onParams(fixed);
    return fixed;
  });

  const config = {
    formatMessage,
    multi,
    ranges,
    options: Object.assign({}, options, center ? { app: getAppOptions(formatMessage, center, current.app) } : null)
  };
  const onFilterChange = value => {
    const next = parse(value);
    markWritten(normalize(next));
    setQuery(next);
    // 关掉标签后组件会把该项藏起来；查询若仍使用默认时间或必选应用，需要重新挂上才能显示
    if (needsFilterReplay(value, toFilterValue({ ...config, query: next, fields }))) setFilterEpoch(count => count + 1);
  };

  const ListTable = withPage ? PageTable : TablePage;

  return (
    <ListTable
      key={`${tableKey}-${filterEpoch}`}
      isNext={withPage ? true : undefined}
      ref={tableRef}
      name={name}
      page={withPage ? page : undefined}
      topArea={withPage ? topArea : undefined}
      loader={loader}
      pagination={CURSOR_PAGINATION}
      search={fields.includes('keyword') ? { name: 'keyword', label: searchTip || getLabel(formatMessage, 'keyword') } : undefined}
      tab={tab ? { name: tab, label: getLabel(formatMessage, tab), list: config.options[tab] || getOptions(formatMessage, tab) } : undefined}
      filter={{
        list: buildFilterList({ ...config, Filter, fields: fields.filter(field => field !== tab && field !== 'keyword') }),
        value: toFilterValue({ ...config, query: current, fields }),
        onChange: onFilterChange,
        mapFilterValue: parse
      }}
      buttonGroup={{
        list: [
          {
            icon: <ReloadOutlined />,
            children: formatMessage({ id: 'Refresh' }),
            onClick: () => tableRef.current?.reload?.({ params: { currentPage: 1 } })
          },
          ...actions
        ]
      }}
      {...view}
      {...rest}
    />
  );
};

/** 记录列表页：在通用列表之上提供导出 */
const Records = ({ kind, topArea, normalizeQuery = identity }) => {
  const { apis, ajax, formatMessage, hasFeature } = useAudit();
  const { message } = App.useApp();
  const { api, tab, multi } = KINDS[kind];
  const filters = useMemo(
    () => KINDS[kind].filters.filter(field => !FEATURE_FILTERS[field] || hasFeature?.(FEATURE_FILTERS[field])),
    // 功能列表在页面生命周期内不变
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind]
  );
  const [exporting, setExporting] = useState(false);
  const tableRef = useRef(null);
  const windowRef = useRef(null);
  const terminal = TERMINAL_VIEWS[kind];
  const view = { ...useRecordView(kind), ...terminal, pagination: terminal ? TERMINAL_PAGINATION : CURSOR_PAGINATION };

  const exportCsv = async () => {
    if (!windowRef.current) return;
    setExporting(true);
    const { ok, data } = await requestApi(ajax, apis.export, { params: { ...windowRef.current, kind } });
    setExporting(false);
    if (!ok || !data) return;
    downloadCsv(data.filename || `audit-${kind}.csv`, data.content);
    const text = formatMessage({ id: data.truncated ? 'ExportTruncated' : 'ExportDone' }, { rows: data.rows ?? 0 });
    if (data.truncated) message.warning(text);
    else message.success(text);
  };

  return (
    <ListPage
      name={`audit-${kind}-list`}
      api={apis[api]?.list}
      fields={filters}
      tab={tab}
      multi={multi}
      options={getKindOptions(formatMessage, kind)}
      normalizeQuery={normalizeQuery}
      searchTip={formatMessage({ id: `SearchTip_${kind}` })}
      tableRef={tableRef}
      onParams={params => (windowRef.current = params)}
      actions={[{ icon: <DownloadOutlined />, children: formatMessage({ id: 'ExportCsv' }), loading: exporting, onClick: exportCsv }]}
      topArea={topArea}
      view={view}
    />
  );
};

/** 嵌入其他页面的记录列表；params 需包含固定的时间窗 */
export const EmbeddedRecords = ({ kind, params, hidden }) => {
  const { apis, app, TablePage } = useAudit();
  const view = useRecordView(kind, hidden);
  const loader = useCursorLoader(apis[KINDS[kind].api]?.list, () => (app && !params.app ? { ...params, app } : params));
  return <TablePage isNext name={`audit-embed-${kind}`} loader={loader} pagination={CURSOR_PAGINATION} {...view} />;
};

export default Records;
