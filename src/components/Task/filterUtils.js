import { transform } from 'lodash';

const FILTER_KEYS = ['id', 'targetId', 'type', 'status', 'runnerType', 'targetName', 'createdAt', 'completedAt'];

// react-fetch 用 lodash.merge 合并参数：未激活的排序字段必须显式传 null，否则切换 / 取消排序会残留旧值
export const SORT_KEYS = ['createdAt', 'completedAt', 'updatedAt'];

const isDateRangeArray = value =>
  Array.isArray(value) &&
  value.length === 2 &&
  (value[0] != null || value[1] != null) &&
  !value.some(item => item && typeof item === 'object' && ('value' in item || 'id' in item));

const toTimeString = value => {
  if (value == null || value === '') {
    return undefined;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value.toISOString === 'function') {
    return value.toISOString();
  }
  return value;
};

export const unwrapFilterField = raw => {
  if (raw == null || raw === '') {
    return undefined;
  }
  if (isDateRangeArray(raw)) {
    return raw;
  }
  if (Array.isArray(raw)) {
    return unwrapFilterField(raw[0]);
  }
  if (typeof raw === 'object') {
    if (isDateRangeArray(raw.value)) {
      return raw.value;
    }
    if (raw.value != null && raw.value !== '' && typeof raw.value !== 'object') {
      return raw.value;
    }
    if (raw.id != null && raw.id !== '') {
      return raw.id;
    }
    return undefined;
  }
  return raw;
};

export const formatDateRangeFilter = rawValue => {
  const range = unwrapFilterField(rawValue);
  if (!isDateRangeArray(range)) {
    return null;
  }
  if (!range[0] && !range[1]) {
    return null;
  }
  return {
    startTime: toTimeString(range[0]),
    endTime: toTimeString(range[1])
  };
};

export const createTaskMapFilterValue =
  ({ sort, fixedFilter } = {}) =>
  (filterValue, getFilterValue) => {
    const items = Array.isArray(filterValue) ? filterValue : [];
    const raw = typeof getFilterValue === 'function' ? getFilterValue(items) || {} : {};
    const nextFilter = {};

    ['id', 'targetId', 'type', 'status', 'runnerType', 'targetName'].forEach(key => {
      const entry = items.find(item => item && item.name === key);
      const scalar = unwrapFilterField(raw[key] != null ? raw[key] : entry && entry.value);
      nextFilter[key] = scalar !== undefined && scalar !== '' ? scalar : null;
    });

    ['createdAt', 'completedAt'].forEach(key => {
      const entry = items.find(item => item && item.name === key);
      nextFilter[key] = formatDateRangeFilter(raw[key] != null ? raw[key] : entry && entry.value);
    });

    Object.assign(nextFilter, fixedFilter);

    FILTER_KEYS.forEach(key => {
      if (nextFilter[key] === undefined) {
        nextFilter[key] = null;
      }
    });

    return {
      filter: nextFilter,
      sort: transform(
        sort,
        (result, value) => {
          result[value.name] = value.sort;
        },
        Object.fromEntries(SORT_KEYS.map(key => [key, null]))
      )
    };
  };

// 周期任务列表（GET schedules）的筛选与排序字段，未激活的同样显式传 null
const SCHEDULE_FILTER_KEYS = ['targetName', 'status', 'lastRunStatus'];
export const SCHEDULE_SORT_KEYS = ['nextRunAt', 'lastRunAt', 'endAt'];

export const createScheduleMapFilterValue =
  ({ sort } = {}) =>
  (filterValue, getFilterValue) => {
    const items = Array.isArray(filterValue) ? filterValue : [];
    const raw = typeof getFilterValue === 'function' ? getFilterValue(items) || {} : {};
    const pick = key => {
      const entry = items.find(item => item && item.name === key);
      return raw[key] != null ? raw[key] : entry && entry.value;
    };
    const nextFilter = {};
    SCHEDULE_FILTER_KEYS.forEach(key => {
      const scalar = unwrapFilterField(pick(key));
      nextFilter[key] = scalar !== undefined && scalar !== '' ? scalar : null;
    });
    nextFilter.nextRunAt = formatDateRangeFilter(pick('nextRunAt'));

    return {
      filter: nextFilter,
      sort: transform(
        sort,
        (result, value) => {
          result[value.name] = value.sort;
        },
        Object.fromEntries(SCHEDULE_SORT_KEYS.map(key => [key, null]))
      )
    };
  };
