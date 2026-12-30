import dayjs from 'dayjs';
import { getLabel, getOptions } from './schema';
import { getCustomRange, getPresetRange, isBlank, toCompact } from './utils';

export const RECORD_RANGES = ['1h', '24h', '7d', '30d'];
const TIME_FORMAT = 'YYYY-MM-DD HH:mm';

const unwrap = value => {
  let current = Array.isArray(value) ? value[0] : value;
  if (current && typeof current === 'object') current = current.value;
  return isBlank(current) || typeof current === 'object' ? undefined : String(current);
};

const unwrapList = value =>
  []
    .concat(value ?? [])
    .map(unwrap)
    .filter(Boolean)
    .join(',') || undefined;

const NO_MULTI = [];

const optionsOf = (formatMessage, name, options) => options?.[name] || getOptions(formatMessage, name);

const formatRange = ({ from, to }) => `${dayjs(from).format(TIME_FORMAT)} ~ ${dayjs(to).format(TIME_FORMAT)}`;

/** 筛选项配置：时间范围在前，有枚举的字段用选择器，其余用输入框 */
export const buildFilterList = ({
  Filter,
  formatMessage,
  fields,
  options,
  multi = NO_MULTI,
  ranges = RECORD_RANGES,
  showPreset = true,
  timeless = false
}) => {
  const { InputFilterItem, SuperSelectFilterItem, DateRangePickerFilterItem } = Filter.fields;
  return [
    showPreset &&
      !timeless && {
        type: SuperSelectFilterItem,
        props: {
          name: 'range',
          label: formatMessage({ id: 'TimeRange' }),
          single: true,
          options: ranges.map(value => ({ value, label: formatMessage({ id: `Range_${value}` }) }))
        }
      },
    !timeless && {
      type: DateRangePickerFilterItem,
      props: { name: 'customRange', label: formatMessage({ id: 'RangeCustom' }), showTime: { format: 'HH:mm' }, format: TIME_FORMAT }
    },
    ...fields.map(name => {
      const label = getLabel(formatMessage, name);
      const list = optionsOf(formatMessage, name, options);
      return list
        ? { type: SuperSelectFilterItem, props: { name, label, single: !multi.includes(name), options: list } }
        : { type: InputFilterItem, props: { name, label } };
    })
  ].filter(Boolean);
};

/** URL 条件 → 筛选值；未指定时间时也展示实际生效的默认区间 */
export const toFilterValue = ({
  query,
  fields,
  formatMessage,
  options,
  multi = NO_MULTI,
  ranges = RECORD_RANGES,
  showPreset = true,
  timeless = false
}) => {
  const custom = getCustomRange(query);
  const preset = getPresetRange(query, ranges);
  const time = timeless
    ? null
    : custom
      ? {
          name: 'customRange',
          label: formatMessage({ id: 'RangeCustom' }),
          value: { label: formatRange(custom), value: [new Date(custom.from), new Date(custom.to)] }
        }
      : showPreset && {
          name: 'range',
          label: formatMessage({ id: 'TimeRange' }),
          value: { label: formatMessage({ id: `Range_${preset}` }), value: preset }
        };
  return [
    time,
    ...fields
      .filter(name => !isBlank(query[name]))
      .map(name => {
        const list = optionsOf(formatMessage, name, options) || [];
        const pick = value => {
          const option = list.find(item => item.value === value);
          return { label: option ? option.label : value, value };
        };
        return {
          name,
          label: getLabel(formatMessage, name),
          value: multi.includes(name) ? String(query[name]).split(',').filter(Boolean).map(pick) : pick(query[name])
        };
      })
  ].filter(Boolean);
};

/** 筛选值 → URL 条件；预设与自定义时间互斥，以本次新选的为准 */
export const fromFilterValue = (value, fields, prev = {}, showPreset = true, multi = NO_MULTI) => {
  const values = {};
  (value || []).forEach(item => (values[item.name] = item.value));
  const result = {};
  fields.forEach(name => (result[name] = multi.includes(name) ? unwrapList(values[name]) : unwrap(values[name])));

  const range = unwrap(values.range);
  const custom = values.customRange?.value;
  const picked = Array.isArray(custom) && custom.length === 2 ? { from: String(+custom[0]), to: String(+custom[1]) } : null;
  if (picked && !(range && getCustomRange(prev))) Object.assign(result, picked);
  else if (range) result.range = range;
  // 预设由外部切换的场景：筛选条里没有它，需要沿用
  else if (!showPreset && !getCustomRange(prev)) result.range = prev.range;
  return toCompact(result);
};

/** 用户删掉的条件若查询仍会带上默认值，已选标签要按实际条件重新展示 */
export const needsFilterReplay = (requested, applied) => {
  const kept = new Set((requested || []).map(item => item && item.name).filter(Boolean));
  return (applied || []).some(item => item && item.name && !kept.has(item.name));
};

/**
 * 游标接口适配 TablePage 的页码分页：接口不返回总数，按已知游标推算到「下一页」为止。
 * 相对时间在第一页换算并固定，翻页期间沿用同一时间窗。
 */
export const createCursorLoader = ({ request, getParams }) => {
  let scope = null;
  return async ({ params } = {}) => {
    const { currentPage, perPage, ...filters } = params || {};
    const page = Math.max(Number(currentPage) || 1, 1);
    const limit = Math.min(Number(perPage) || 20, 100);
    const key = JSON.stringify([toCompact(filters), limit]);
    if (page === 1 || !scope || scope.key !== key) scope = { key, params: getParams(toCompact(filters)), cursors: [null] };
    const { cursors, params: fixed } = scope;
    let list = [];
    let index = Math.min(page, cursors.length);
    for (; ; index++) {
      const cursor = cursors[index - 1];
      const data = await request(Object.assign({}, fixed, { limit }, cursor ? { cursor } : {}));
      list = data?.pageData || [];
      if (data?.nextCursor) cursors[index] = data.nextCursor;
      else cursors.length = index;
      if (index >= page || !data?.nextCursor) break;
    }
    const hasNext = cursors.length > index;
    return { pageData: list, totalCount: hasNext ? (cursors.length - 1) * limit + 1 : (index - 1) * limit + list.length };
  };
};
