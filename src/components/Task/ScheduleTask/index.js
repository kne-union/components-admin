import { createWithRemoteLoader } from '@kne/remote-loader';
import { useCallback, useMemo, useRef, useState } from 'react';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import Menu from '../Menu';
import getScheduleColumns, { SCHEDULE_STATUS } from '../getScheduleColumns';
import buildScheduleActionList from '../Actions/buildScheduleActionList';
import { createScheduleMapFilterValue } from '../filterUtils';
import createCardRenders from '../cardRenders';
import { getScheduleCardItem } from '../cardItems';

const staticOptions = options => ({ loader: () => ({ pageData: options }) });

/** 周期任务：展示当前生效的周期计划，每个目标（如项目）一行 */
const ScheduleTask = createWithRemoteLoader({
  modules: ['components-core:Layout@TablePage', 'components-core:TablePage@Table', 'components-core:Global@usePreset', 'components-core:Filter']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [TablePage, Table, usePreset, Filter] = remoteModules;
    const { formatMessage } = useIntl();
    const { apis } = usePreset();
    const { getFilterValue, fields: filterFields } = Filter;
    const { SuperSelectFilterItem, TypeDateRangePickerFilterItem } = filterFields;
    const ref = useRef(null);
    const [filter, setFilter] = useState([]);
    // table-page 的 params 只作首包种子，排序变化需 reload；mapFilterValue 在请求时读 ref 拿到最新排序
    const sortRef = useRef([]);
    const { sortRender, mobileSortToolbar } = Table.useSort({
      onSortChange: newSort => {
        sortRef.current = newSort || [];
        ref.current?.reload?.({ params: { currentPage: 1 } }, true);
      }
    });

    const mapFilterValue = useCallback((value, getFv) => createScheduleMapFilterValue({ sort: sortRef.current })(value, getFv), []);
    const listParams = useMemo(() => mapFilterValue(filter, getFilterValue), [mapFilterValue, filter, getFilterValue]);

    return (
      <TablePage
        isNext
        search={{
          name: 'targetName',
          label: formatMessage({ id: 'TargetName' })
        }}
        filter={{
          value: filter,
          onChange: setFilter,
          mapFilterValue: (value, getFv) => mapFilterValue(value, getFv || getFilterValue),
          list: [
            {
              type: SuperSelectFilterItem,
              props: {
                label: formatMessage({ id: 'ScheduleLastRunStatus' }),
                name: 'lastRunStatus',
                single: true,
                api: staticOptions([
                  { label: formatMessage({ id: 'Success' }), value: 'success' },
                  { label: formatMessage({ id: 'Failed' }), value: 'failed' },
                  { label: formatMessage({ id: 'ScheduleNeverRun' }), value: 'none' }
                ])
              }
            },
            {
              type: SuperSelectFilterItem,
              props: {
                label: formatMessage({ id: 'Status' }),
                name: 'status',
                single: true,
                api: staticOptions(Object.entries(SCHEDULE_STATUS).map(([value, { id }]) => ({ label: formatMessage({ id }), value })))
              }
            },
            {
              type: TypeDateRangePickerFilterItem,
              props: { label: formatMessage({ id: 'RepeatNextRunAt' }), name: 'nextRunAt', allowEmpty: [true, true] }
            }
          ]
        }}
        {...Object.assign({}, apis.task.schedules, {
          params: listParams,
          dataFormat: data => {
            const list = Array.isArray(data) ? data : [];
            return { list, total: list.length };
          }
        })}
        ref={ref}
        rowKey="id"
        pagination={{ open: false, paramsType: 'params' }}
        name="admin-task-schedule-list"
        sortRender={sortRender}
        mobileSortToolbar={mobileSortToolbar}
        columns={[
          ...getScheduleColumns({ formatMessage }),
          {
            name: 'options',
            title: formatMessage({ id: 'Action' }),
            renderType: 'options',
            fixed: 'right',
            getValueOf: item =>
              buildScheduleActionList({
                formatMessage,
                data: item,
                type: 'link',
                onSuccess: () => {
                  ref.current?.reload?.({}, true);
                }
              })
          }
        ]}
        {...createCardRenders(getScheduleCardItem({ formatMessage }))}
        page={{
          menu: <Menu baseUrl={baseUrl} />,
          ...pageProps
        }}
      />
    );
  })
);

export default ScheduleTask;
