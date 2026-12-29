import classnames from 'classnames';
import { buildFilterList, fromFilterValue, toFilterValue } from '../filters';
import { useAudit } from './hooks';
import { getAppOptions } from './AppScope';
import style from '../style.module.scss';

/** 非表格页面的筛选条，与列表页共用同一套条件转换；app 在中心模式下提供下拉 */
const FilterBar = ({ fields = [], query, setQuery, options, ranges, showPreset = true, bare }) => {
  const { Filter, formatMessage, center, app } = useAudit();
  const names = app && !fields.includes('app') ? ['app', ...fields] : fields;
  const current = app ? { ...query, app } : query;
  const config = {
    formatMessage,
    fields: names,
    ranges,
    showPreset,
    options: Object.assign({}, options, center ? { app: getAppOptions(formatMessage, center, current.app) } : null)
  };
  return (
    <div className={classnames(style.filterBar, !bare && style.filterCard)}>
      <Filter
        list={buildFilterList({ ...config, Filter })}
        value={toFilterValue({ ...config, query: current })}
        onChange={value => setQuery(fromFilterValue(value, names, current, showPreset))}
      />
    </div>
  );
};

export default FilterBar;
