import { useMemo } from 'react';
import merge from 'lodash/merge';
import getRoleListApi from '../Role/getRoleListApi';

const useFilterList = ({
  formatMessage,
  apis,
  InputFilterItem,
  SuperSelectFilterItem,
  SelectTreeFilterItem,
  multiSelectInterceptor,
  singleSelectInterceptor
}) => {
  return useMemo(
    () => [
      {
        type: InputFilterItem,
        props: {
          key: 'userId',
          label: formatMessage({ id: 'FilterUserId' }),
          name: 'userId'
        }
      },
      {
        type: InputFilterItem,
        props: {
          key: 'email',
          label: formatMessage({ id: 'FilterEmail' }),
          name: 'email'
        }
      },
      {
        type: InputFilterItem,
        props: {
          key: 'phone',
          label: formatMessage({ id: 'FilterPhone' }),
          name: 'phone'
        }
      },
      {
        type: SuperSelectFilterItem,
        props: {
          key: 'roles',
          label: formatMessage({ id: 'UserRole' }),
          name: 'roles',
          valueKey: 'id',
          labelKey: 'name',
          interceptor: multiSelectInterceptor,
          api: getRoleListApi(apis)
        }
      },
      {
        type: SelectTreeFilterItem,
        props: {
          key: 'tenantOrgId',
          label: formatMessage({ id: 'Department' }),
          name: 'tenantOrgId',
          single: true,
          valueKey: 'id',
          labelKey: 'name',
          parentKey: 'parentId',
          interceptor: singleSelectInterceptor,
          api: merge({}, apis.orgList, { params: apis.orgList?.params || {} })
        }
      },
      {
        type: SuperSelectFilterItem,
        props: {
          key: 'status',
          label: formatMessage({ id: 'FilterStatus' }),
          name: 'status',
          single: true,
          api: {
            loader: () => ({
              pageData: [
                { label: formatMessage({ id: 'Open' }), value: 'open' },
                { label: formatMessage({ id: 'Close' }), value: 'closed' }
              ]
            })
          }
        }
      },
      {
        type: SuperSelectFilterItem,
        props: {
          key: 'inviteStatus',
          label: formatMessage({ id: 'FilterInviteStatus' }),
          name: 'inviteStatus',
          single: true,
          allowClear: true,
          api: {
            loader: () => ({
              pageData: [
                { label: formatMessage({ id: 'InviteStatusPending' }), value: 'pending' },
                { label: formatMessage({ id: 'InviteStatusJoined' }), value: 'joined' }
              ]
            })
          }
        }
      },
      {
        type: SuperSelectFilterItem,
        props: {
          key: 'synced',
          label: formatMessage({ id: 'FilterSynced' }),
          name: 'synced',
          single: true,
          allowClear: true,
          api: {
            loader: () => ({
              pageData: [
                { label: formatMessage({ id: 'Yes' }), value: 'true' },
                { label: formatMessage({ id: 'No' }), value: 'false' }
              ]
            })
          }
        }
      }
    ],
    [
      formatMessage,
      apis.roleList,
      apis.orgList,
      InputFilterItem,
      SuperSelectFilterItem,
      SelectTreeFilterItem,
      multiSelectInterceptor,
      singleSelectInterceptor
    ]
  );
};

export default useFilterList;
