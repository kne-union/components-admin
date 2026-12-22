import { createWithRemoteLoader } from '@kne/remote-loader';
import { useCallback, useMemo, useRef, useState } from 'react';
import { App } from 'antd';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';

import getColumns from '../getColumns';
import Menu from '../Menu';
import buildActionList from '../Actions/buildActionList';
import { createTaskMapFilterValue } from '../filterUtils';
import createCardRenders from '../cardRenders';
import { getTaskCardItem } from '../cardItems';

const AllTask = createWithRemoteLoader({
  modules: [
    'components-core:Layout@TablePage',
    'components-core:TablePage@Table',
    'components-core:Global@usePreset',
    'components-core:Filter',
    'components-core:Enum',
    'components-core:Modal@useConfirmModal'
  ]
})(
  withLocale(({ remoteModules, baseUrl, getManualTaskAction, pageProps = {} }) => {
    const [TablePage, Table, usePreset, Filter, Enum, useConfirmModal] = remoteModules;
    const { formatMessage } = useIntl();
    const { apis, ajax } = usePreset();
    const { message } = App.useApp();
    const confirmModal = useConfirmModal();
    const { getFilterValue, fields: filterFields } = Filter;
    const { InputFilterItem, SuperSelectFilterItem, TypeDateRangePickerFilterItem } = filterFields;
    const ref = useRef(null);
    const dataRef = useRef([]);
    const [filter, setFilter] = useState([]);
    // table-page 的 params 只作首包种子，排序变化需 reload；mapFilterValue 在请求时读 ref 拿到最新排序
    const sortRef = useRef([]);
    const { sortRender, mobileSortToolbar } = Table.useSort({
      onSortChange: newSort => {
        sortRef.current = newSort || [];
        ref.current?.reload?.({ params: { currentPage: 1 } }, true);
      }
    });
    const { selectedRowKeys, selectedRows, setSelectedRowKeys, clearSelectedRows } = Table.useSelectedRow({
      rowKey: 'id'
    });

    const mapFilterValue = useCallback((value, getFv) => createTaskMapFilterValue({ sort: sortRef.current })(value, getFv), []);
    const listParams = useMemo(() => mapFilterValue(filter, getFilterValue), [mapFilterValue, filter, getFilterValue]);

    const rowSelection = useMemo(
      () => ({
        type: 'checkbox',
        selectedRowKeys,
        allowSelectedAll: false,
        onChange: keys => {
          setSelectedRowKeys(keys, dataRef.current || []);
        }
      }),
      [selectedRowKeys, setSelectedRowKeys]
    );

    const handleBatchRetry = useCallback(
      ({ selectedRowKeys: taskIds, reload }) => {
        if (!taskIds?.length) {
          return;
        }
        confirmModal({
          title: formatMessage({ id: 'ConfirmRetryTask' }),
          onConfirm: async () => {
            const { data: resData } = await ajax(
              Object.assign({}, apis.task.retry, {
                data: { taskIds }
              })
            );
            if (resData.code !== 0) {
              return;
            }
            message.success(formatMessage({ id: 'TaskModifiedToPending' }));
            clearSelectedRows();
            reload?.();
          }
        });
      },
      [ajax, apis.task.retry, clearSelectedRows, confirmModal, formatMessage, message]
    );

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
              type: SuperSelectFilterItem,
              props: {
                label: formatMessage({ id: 'ExecutionMode' }),
                name: 'runnerType',
                single: true,
                api: {
                  loader: () => {
                    return {
                      pageData: [
                        { label: formatMessage({ id: 'ManualExecution' }), value: 'manual' },
                        { label: formatMessage({ id: 'AutomaticExecution' }), value: 'system' }
                      ]
                    };
                  }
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
          params: listParams,
          dataFormat: data => {
            const list = (data.pageData || []).map(item =>
              Object.assign({}, item, {
                disabled: item.status !== 'failed'
              })
            );
            dataRef.current = list;
            return {
              list,
              total: data.totalCount
            };
          }
        })}
        ref={ref}
        pagination={{ paramsType: 'params' }}
        name="admin-task-all-list"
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
        rowSelection={rowSelection}
        selectedRows={selectedRows}
        batchActions={[
          {
            key: 'batch-retry',
            label: formatMessage({ id: 'BatchRetry' }),
            onClick: handleBatchRetry
          }
        ]}
        {...createCardRenders(getTaskCardItem({ formatMessage }))}
        page={{
          menu: <Menu baseUrl={baseUrl} />,
          ...pageProps
        }}
      />
    );
  })
);

export default AllTask;
