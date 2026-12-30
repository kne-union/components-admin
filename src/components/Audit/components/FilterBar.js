import { useState } from 'react';
import classnames from 'classnames';
import { buildFilterList, fromFilterValue, needsFilterReplay, toFilterValue } from '../filters';
import { useAudit } from './hooks';
import { getAppOptions } from './AppScope';
import style from '../style.module.scss';

/** 非表格页面的筛选条，与列表页共用同一套条件转换；app 在中心模式下提供下拉 */
const FilterBar = ({ fields = [], query, setQuery, options, ranges, showPreset = true, bare }) => {
  const { Filter, formatMessage, center, app } = useAudit();
  const [epoch, setEpoch] = useState(0);
  const names = app && !fields.includes('app') ? ['app', ...fields] : fields;
  const current = app ? { ...query, app } : query;
  const config = {
    formatMessage,
    fields: names,
    ranges,
    showPreset,
    options: Object.assign({}, options, center ? { app: getAppOptions(formatMessage, center, current.app) } : null)
  };
  const onChange = value => {
    const next = fromFilterValue(value, names, current, showPreset);
    const applied = toFilterValue({ ...config, query: app ? { ...next, app } : next });
    setQuery(next);
    if (needsFilterReplay(value, applied)) setEpoch(count => count + 1);
  };
  return (
    <div className={classnames(style.filterBar, !bare && style.filterCard)}>
      <Filter
        key={epoch}
        list={buildFilterList({ ...config, Filter })}
        value={toFilterValue({ ...config, query: current })}
        onChange={onChange}
      />
    </div>
  );
};

export default FilterBar;
