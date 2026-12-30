import { useState, useRef, useCallback, useEffect } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import { App } from 'antd';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import { useProps } from '../context';
import getColumns from './getColumns';
import FormInner from './FormInner';
import ResetPasswordFormInner from './ResetPasswordFormInner';
import UserMobileList from './UserMobileList';
import useTablePaginationSearchParams from '../../../utils/useTablePaginationSearchParams';
import md5 from 'md5';
import get from 'lodash/get';

const UserInner = createWithRemoteLoader({
  modules: ['components-core:Layout@TablePage', 'components-core:Filter', 'components-core:FormInfo@useFormModal', 'components-core:Global@usePreset']
})(({ remoteModules, pageProps: propsPageProps, showLength, optionsColumn }) => {
  const [TablePage, Filter, useFormModal, usePreset] = remoteModules;
  const { formatMessage } = useIntl();
  const contextProps = useProps();
  const pageProps = Object.assign({}, contextProps?.pageProps, propsPageProps);
  const [filter, setFilter] = useState([]);
  const { getFilterValue, fields: filterFields } = Filter;
  const { InputFilterItem, SuperSelectFilterItem } = filterFields;
  const { ajax, apis } = usePreset();
  const formModal = useFormModal();
  const { message } = App.useApp();
  const ref = useRef(null);
  const mobileListRef = useRef([]);
  const paginationSearchParams = useTablePaginationSearchParams();
  const [appMfaEnabled, setAppMfaEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const api = apis.oidc?.appMfa?.config;
    if (!api) {
      return undefined;
    }
    ajax(api)
      .then(({ data: resData }) => {
        if (!cancelled && resData?.code === 0) {
          setAppMfaEnabled(!!resData.data?.enabled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ajax, apis.oidc?.appMfa?.config]);

  const reloadTable = useCallback(() => {
    // isNext 卡片下拉后 currentPage 可能 >1；裸 reload 会带着当前页刷新，易出现第一页空白/无法再下拉
    ref.current?.refresh({
      params: {
        currentPage: 1
      }
    });
  }, []);

  const getActions = useCallback(
    item => {
      return [
        {
          children: formatMessage({ id: 'EditUser' }),
          onClick: () => {
            const modalApi = formModal({
              title: formatMessage({ id: 'EditUserInfo' }),
              size: 'small',
              children: <FormInner />,
              formProps: {
                data: Object.assign({}, item),
                onSubmit: async data => {
                  const { data: resData } = await ajax(
                    Object.assign({}, apis.admin.saveUser, {
                      data: Object.assign({}, data, { id: item.id })
                    })
                  );
                  if (resData.code !== 0) {
                    return;
                  }
                  message.success(formatMessage({ id: 'SaveSuccess' }));
                  reloadTable();
                  modalApi.close();
                }
              }
            });
          }
        },
        {
          children: formatMessage({ id: 'ModifyPassword' }),
          onClick: () => {
            const modalApi = formModal({
              title: formatMessage({ id: 'ModifyPassword' }),
              size: 'small',
              children: <ResetPasswordFormInner />,
              formProps: {
                onSubmit: async data => {
                  const { data: resData } = await ajax(
                    Object.assign({}, apis.admin.resetUserPassword, {
                      data: {
                        password: md5(data.password),
                        userId: item.id
                      }
                    })
                  );
                  if (resData.code !== 0) {
                    return;
                  }
                  message.success(formatMessage({ id: 'ModifyPasswordSuccess' }));
                  modalApi.close();
                }
              }
            });
          }
        },
        ...(appMfaEnabled && apis.oidc?.appMfa?.reset
          ? [
              {
                children: formatMessage({ id: 'ResetMfa' }),
                message: formatMessage({ id: 'ResetMfaConfirm' }),
                isDelete: false,
                onClick: async () => {
                  const { data: resData } = await ajax(
                    Object.assign({}, apis.oidc.appMfa.reset, {
                      data: { userId: item.id }
                    })
                  );
                  if (resData.code !== 0) {
                    return;
                  }
                  message.success(formatMessage({ id: 'ResetMfaSuccess' }));
                }
              }
            ]
          : []),
        get(item, 'isSuperAdmin') === true
          ? {
              children: formatMessage({ id: 'CancelSuperAdmin' }),
              message: formatMessage({ id: 'CancelSuperAdminConfirm' }),
              isDelete: false,
              onClick: async () => {
                const { data: resData } = await ajax(
                  Object.assign({}, apis.admin.setSuperAdmin, {
                    data: { status: false, userId: item.id }
                  })
                );
                if (resData.code !== 0) {
                  return;
                }
                message.success(formatMessage({ id: 'SetStatusSuccess' }));
                reloadTable();
              }
            }
          : {
              children: formatMessage({ id: 'SetSuperAdmin' }),
              message: formatMessage({ id: 'SetSuperAdminConfirm' }),
              isDelete: false,
              onClick: async () => {
                const { data: resData } = await ajax(
                  Object.assign({}, apis.admin.setSuperAdmin, {
                    data: { status: true, userId: item.id }
                  })
                );
                if (resData.code !== 0) {
                  return;
                }
                message.success(formatMessage({ id: 'SetStatusSuccess' }));
                reloadTable();
              }
            },
        ...(() => {
          const list = [];
          if (item.status !== 0) {
            list.push({
              confirm: true,
              children: formatMessage({ id: 'SetNormal' }),
              message: formatMessage({ id: 'SetNormalConfirm' }),
              isDelete: false,
              onClick: async () => {
                const { data: resData } = await ajax(
                  Object.assign({}, apis.admin.setUserNormal, {
                    data: {
                      id: item.id
                    }
                  })
                );
                if (resData.code !== 0) {
                  return;
                }
                message.success(formatMessage({ id: 'SetNormalSuccess' }));
                reloadTable();
              }
            });
          }
          if (item.status !== 12) {
            list.push({
              isDelete: true,
              confirm: true,
              children: formatMessage({ id: 'CloseUser' }),
              message: formatMessage({ id: 'CloseAccountConfirm' }),
              okText: formatMessage({ id: 'Confirm' }),
              onClick: async () => {
                const { data: resData } = await ajax(
                  Object.assign({}, apis.admin.setUserClose, {
                    data: {
                      id: item.id
                    }
                  })
                );
                if (resData.code !== 0) {
                  return;
                }
                message.success(formatMessage({ id: 'CloseUserSuccess' }));
                reloadTable();
              }
            });
          }
          return list;
        })()
      ];
    },
    [ajax, apis.admin, apis.oidc?.appMfa?.reset, appMfaEnabled, formModal, formatMessage, message, reloadTable]
  );

  const renderMobile = useCallback(
    ({ dataSource } = {}) => <UserMobileList dataSource={dataSource ?? mobileListRef.current} getActions={getActions} showLength={showLength} />,
    [getActions, showLength]
  );

  const renderCard = useCallback(
    ({ dataSource } = {}) => (
      <UserMobileList layout="card" dataSource={dataSource ?? mobileListRef.current} getActions={getActions} showLength={showLength} />
    ),
    [getActions, showLength]
  );

  return (
    <TablePage
      isNext
      search={{
        name: 'keyword',
        label: formatMessage({ id: 'Keyword' })
      }}
      filter={{
        value: filter,
        onChange: setFilter,
        // 接口参数在 params.filter 下；由 TablePage reload 合并，勿再抬升到 props.params.filter（lodash.merge 清不掉嵌套旧值）
        mapFilterValue: (filterValue, getFv) => ({
          filter: (getFv || getFilterValue)(filterValue || [])
        }),
        list: [
          {
            type: InputFilterItem,
            props: { label: formatMessage({ id: 'FilterId' }), name: 'id' }
          },
          {
            type: InputFilterItem,
            props: { label: formatMessage({ id: 'FilterEmail' }), name: 'email' }
          },
          {
            type: InputFilterItem,
            props: { label: formatMessage({ id: 'FilterPhone' }), name: 'phone' }
          },
          {
            type: SuperSelectFilterItem,
            props: {
              label: formatMessage({ id: 'FilterStatus' }),
              name: 'status',
              single: true,
              api: {
                loader: () => {
                  return {
                    pageData: [
                      { label: formatMessage({ id: 'Normal' }), value: 0 },
                      {
                        label: formatMessage({ id: 'NotActivated' }),
                        value: 10
                      },
                      { label: formatMessage({ id: 'Closed' }), value: 12 }
                    ]
                  };
                }
              }
            }
          },
          {
            type: SuperSelectFilterItem,
            props: {
              label: formatMessage({ id: 'FilterIsAdmin' }),
              name: 'isSuperAdmin',
              single: true,
              api: {
                loader: () => {
                  return {
                    pageData: [
                      { label: formatMessage({ id: 'Yes' }), value: true },
                      { label: formatMessage({ id: 'No' }), value: false }
                    ]
                  };
                }
              }
            }
          }
        ]
      }}
      {...apis.admin.getUserList}
      dataFormat={data => {
        const format = typeof apis.admin.getUserList?.dataFormat === 'function' ? apis.admin.getUserList.dataFormat : null;
        const formatted = format
          ? format(data)
          : {
              list: data.pageData,
              total: data.totalCount ?? data.total,
              data
            };
        mobileListRef.current = formatted?.list || [];
        return formatted;
      }}
      pagination={{
        paramsType: 'params',
        searchParams: paginationSearchParams.searchParams,
        setSearchParams: paginationSearchParams.setSearchParams
      }}
      name="user-list"
      ref={ref}
      menuFixed={pageProps?.menuFixed}
      renderMobile={renderMobile}
      renderCard={renderCard}
      columns={[
        ...getColumns({ formatMessage }),
        Object.assign(
          {
            name: 'options',
            title: formatMessage({ id: 'Action' }),
            renderType: 'options',
            fixed: 'right',
            // isNext options 须返回按钮数组（或 { list }），由 renderType 统一加 options-btn；
            // 勿包 ButtonGroup / { children }，否则样式与其它列表不一致且可能空白。
            getValueOf: item => ({
              list: getActions(item),
              showLength
            })
          },
          optionsColumn
        )
      ]}
      buttonGroup={{
        list: [
          {
            type: 'primary',
            children: formatMessage({ id: 'AddUser' }),
            onClick: () => {
              const modalApi = formModal({
                title: formatMessage({ id: 'AddUser' }),
                size: 'small',
                children: <FormInner />,
                formProps: {
                  onSubmit: async data => {
                    const { data: resData } = await ajax(
                      Object.assign({}, apis.admin.addUser, {
                        data: Object.assign({}, data)
                      })
                    );
                    if (resData.code !== 0) {
                      return;
                    }
                    message.success(formatMessage({ id: 'AddSuccess' }));
                    reloadTable();
                    modalApi.close();
                  }
                }
              });
            }
          }
        ]
      }}
    />
  );
});

export default withLocale(UserInner);
