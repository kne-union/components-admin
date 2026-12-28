import { useMemo } from 'react';
import get from 'lodash/get';
import { Space, Tag } from 'antd';
import UserOrgTags from './UserOrgTags';
import buildRolesTitle from '../Role/buildRolesTitle';
import { getSourceIcon, SOURCE_TAG_CLASS } from '../constants';
import { formatSyncSourceLabel } from '../syncSourceLabels';
import listThirdLoginBindings from './listThirdLoginBindings';

const getColumns = ({ formatMessage }) => {
  return [
    {
      name: 'id',
      title: 'ID',
      renderType: 'id'
    },
    {
      name: 'avatar',
      title: formatMessage({ id: 'Avatar' }),
      renderType: 'avatar',
      getValueOf: (item, { name }) => Object.assign({}, { id: item[name] })
    },
    {
      name: 'name',
      title: formatMessage({ id: 'UserName' }),
      renderType: 'main'
    },
    {
      name: 'roles',
      title: formatMessage({ id: 'UserRole' }),
      getValueOf: item => buildRolesTitle(item) || formatMessage({ id: 'DefaultRole' })
    },
    {
      name: 'tenantOrg',
      title: formatMessage({ id: 'Department' }),
      width: 260,
      disableColItem: true,
      getValueOf: item => <UserOrgTags item={item} />
    },
    {
      name: 'status',
      title: formatMessage({ id: 'FilterStatus' }),
      disableColItem: true,
      getValueOf: item => {
        const inviteStatus = item.inviteStatus || (item.userId ? 'joined' : 'pending');
        return (
          <Space size={[4, 4]} wrap>
            <Tag color={item.status === 'open' ? 'success' : 'default'}>
              {item.status === 'open' ? formatMessage({ id: 'Open' }) : formatMessage({ id: 'Close' })}
            </Tag>
            {inviteStatus === 'pending' ? <Tag color="warning">{formatMessage({ id: 'InviteStatusPending' })}</Tag> : null}
          </Space>
        );
      }
    },
    {
      name: 'syncSource',
      title: formatMessage({ id: 'IsSynced' }),
      getValueOf: item => {
        if (!item.syncSource) {
          return formatMessage({ id: 'SyncedInternal' });
        }
        return (
          <Tag className={SOURCE_TAG_CLASS} title={item.syncSource} icon={getSourceIcon(item.syncSource)} color="processing">
            {formatSyncSourceLabel(item.syncSource, formatMessage)}
          </Tag>
        );
      }
    },
    {
      name: 'thirdLoginChannels',
      title: formatMessage({ id: 'ThirdLoginChannels' }),
      width: 220,
      disableColItem: true,
      getValueOf: item => {
        const bindings = listThirdLoginBindings(item.options);
        if (!bindings.length) {
          return formatMessage({ id: 'ThirdLoginChannelsEmpty' });
        }
        return (
          <Space size={[4, 4]} wrap>
            {bindings.map(binding => (
              <Tag key={binding.platform} className={SOURCE_TAG_CLASS} icon={getSourceIcon(binding.platform)} color="processing">
                {formatSyncSourceLabel(binding.platform, formatMessage, binding.platform)}
              </Tag>
            ))}
          </Space>
        );
      }
    },
    {
      name: 'phone',
      title: formatMessage({ id: 'PhoneTitle' })
    },
    {
      name: 'email',
      title: formatMessage({ id: 'Email' })
    },
    {
      name: 'description',
      renderType: 'description',
      title: formatMessage({ id: 'UserRemark' }),
      ellipsis: true
    }
  ];
};

const useColumns = ({ formatMessage, apis, plugins }) => {
  return useMemo(() => {
    const getUserListColumns = get(plugins, 'tenantAdmin.getUserListColumns');
    const cols = getColumns({ formatMessage });
    if (typeof getUserListColumns === 'function') {
      return getUserListColumns({ columns: cols, apis });
    }
    return cols;
  }, [plugins, formatMessage, apis]);
};

export default useColumns;
