import { createWithRemoteLoader } from '@kne/remote-loader';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';

import getColumns from '../getColumns';
import Menu from '../Menu';
import buildActionList from '../Actions/buildActionList';
import { createTaskMapFilterValue } from '../filterUtils';
import createCardRenders from '../cardRenders';
import { getTaskCardItem } from '../cardItems';

const MyTask = createWithRemoteLoader({
  modules: ['components-core:Layout@TablePage', 'components-core:Global@usePreset', 'components-core:Filter', 'components-core:Enum', 'components-core:TablePage@Table']
})(
  withLocale(({ remoteModules, baseUrl, getManualTaskAction, pageProps = {} }) => {
    const [TablePage, usePreset, Filter, Enum, Table] = remoteModules;
    const { formatMessage } = useIntl();
    const { apis } = usePreset();
    const { getFilterValue, useSearchParamsValue, fields: filterFields } = Filter;
    const { InputFilterItem, SuperSelectFilterItem, TypeDateRangePickerFilterItem } = filterFields;
    const ref = useRef(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const fromUrl = useSearchParamsValue({
      searchParams,
      setSearchParams,
      fields: [{ name: 'id', label: formatMessage({ id: 'TaskID' }) }]
    });
    const [filter, setFilter] = useState(() =>
      fromUrl?.length
        ? fromUrl
        : [
            {
              name: 'status',
              label: formatMessage({ id: 'Status' }),
              value: {
                value: 'pending',
                label: formatMessage({ id: 'PendingExecution' })
              }
            }
          ]
    );
    // table-page 的 params 只作首包种子，排序变化需 reload；mapFilterValue 在请求时读 ref 拿到最新排序
    const sortRef = useRef([]);
    const { sortRender, mobileSortToolbar } = Table.useSort({
      onSortChange: newSort => {
        sortRef.current = newSort || [];
        ref.current?.reload?.({ params: { currentPage: 1 } }, true);
      }
    });
    const [selected, setSelected] = useState({
      selectedRowKeys: [],
      selectedRows: []
    });

    const mapFilterValue = useCallback(
      (value, getFv) => createTaskMapFilterValue({ sort: sortRef.current, fixedFilter: { runnerType: 'manual' } })(value, getFv),
      []
    );
    const listParams = useMemo(() => mapFilterValue(filter, getFilterValue), [mapFilterValue, filter, getFilterValue]);

    const onSelectChange = (selectedRowKeys, selectedRows) => {
      setSelected({ selectedRowKeys, selectedRows });
    };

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
              type: InputFilterItem,
              props: { label: formatMessage({ id: 'TaskID' }), name: 'id' }
            },
            {
              type: InputFilterItem,
              props: { label: formatMessage({ id: 'TargetID' }), name: 'targetId' }
            },
            {
              type: SuperSelectFilterItem,
              props: {
                label: formatMessage({ id: 'Type' }),
                name: 'type',
                single: true,
                render: ({ children }) => {
                  return (
                    <Enum moduleName="taskType" format="option">
                      {options =>
                        children({
                          // option 已含 label；保留 description 会在下拉里再显示一行，造成重复
                          options: (options || []).map(({ description, ...rest }) => rest)
                        })
                      }
                    </Enum>
                  );
                }
              }
            },
            {
              type: SuperSelectFilterItem,
              props: {
                label: formatMessage({ id: 'Status' }),
                name: 'status',
                single: true,
                render: ({ children }) => {
                  return (
                    <Enum moduleName="taskStatus" format="option">
                      {options =>
                        children({
                          options: (options || []).map(({ description, ...rest }) => rest)
                        })
                      }
                    </Enum>
                  );
                }
              }
            },
            {
              type: TypeDateRangePickerFilterItem,
              props: { label: formatMessage({ id: 'CreatedAt' }), name: 'createdAt', allowEmpty: [true, true] }
            },
            {
              type: TypeDateRangePickerFilterItem,
              props: { label: formatMessage({ id: 'CompletedAt' }), name: 'completedAt', allowEmpty: [true, true] }
            }
          ]
        }}
        {...Object.assign({}, apis.task.list, {
          params: listParams
        })}
        ref={ref}
        pagination={{ paramsType: 'params' }}
        name="admin-task-my-list"
        sortRender={sortRender}
        mobileSortToolbar={mobileSortToolbar}
        columns={[
          ...getColumns({ formatMessage }),
          {
            name: 'options',
            title: formatMessage({ id: 'Action' }),
            renderType: 'options',
            fixed: 'right',
            // options 渲染器只认动作数组（或 { list }）：返回 { children: <Actions/> } 会被整列丢弃
            getValueOf: item =>
              buildActionList({
                formatMessage,
                getManualTaskAction,
                data: item,
                type: 'link',
                onSuccess: () => {
                  ref.current?.reload?.({}, true);
                }
              })
          }
        ]}
        rowSelection={{
          type: 'checkbox',
          hideSelectAll: true,
          selectedRowKeys: selected.selectedRowKeys,
          onChange: onSelectChange,
          getCheckboxProps: record => {
            return {
              disabled: record.status !== 'failed' // Column configuration not to be checked
            };
          }
        }}
        {...createCardRenders(getTaskCardItem({ formatMessage }))}
        page={{
          menu: <Menu baseUrl={baseUrl} />,
          ...pageProps
        }}
      />
    );
  })
);

export default MyTask;
