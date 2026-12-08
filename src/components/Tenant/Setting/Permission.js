import { createWithRemoteLoader } from '@kne/remote-loader';
import Role from '../Role';
import SharedGroup from '../SharedGroup';
import TablePageRender from '@components/BizUnit/TablePageRender';
import { useState } from 'react';
import transform from 'lodash/transform';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import isManagedTenant from '../isManagedTenant';
import ManagedTenantAlert from '../ManagedTenantAlert';

const PermissionInner = createWithRemoteLoader({
  modules: [
    'components-core:Layout@Page',
    'components-core:Global@usePreset',
    'components-core:Global@useGlobalContext',
    'components-core:Permissions',
    'components-core:Permissions@usePermissionsPass',
    'components-core:StateBar'
  ]
})(({ remoteModules, menu, pageProps: originPageProps, children }) => {
  const [Page, usePreset, useGlobalContext, Permissions, usePermissionsPass, StateBar] = remoteModules;
  const { formatMessage } = useIntl();
  const { apis } = usePreset();
  const { global } = useGlobalContext('userInfo');
  const managed = isManagedTenant(global?.tenant);
  const allowRole = usePermissionsPass({ request: ['setting:permission:role'] });
  const allowSharedGroup = usePermissionsPass({ request: ['setting:permission:shared-group'] });
  const allowRoleCreate = usePermissionsPass({ request: ['setting:permission:role:create'] });
  const allowRoleEdit = usePermissionsPass({ request: ['setting:permission:role:edit'] });
  const allowRoleRemove = usePermissionsPass({ request: ['setting:permission:role:remove'] });
  const allowSharedGroupCreate = usePermissionsPass({ request: ['setting:permission:shared-group:create'] });
  const allowSharedGroupEdit = usePermissionsPass({ request: ['setting:permission:shared-group:edit'] });
  const allowSharedGroupRemove = usePermissionsPass({ request: ['setting:permission:shared-group:remove'] });
  const [activeKey, setActiveKey] = useState(allowRole ? 'role' : 'sharedGroup');
  const rolePermissions = {
    create: !managed && allowRoleCreate,
    save: !managed && allowRoleEdit,
    setStatus: !managed && allowRoleEdit,
    permissionSave: !managed && allowRoleEdit,
    remove: !managed && allowRoleRemove
  };
  const sharedGroupPermissions = {
    list: true,
    create: !managed && allowSharedGroupCreate,
    save: !managed && allowSharedGroupEdit,
    setStatus: !managed && allowSharedGroupEdit,
    remove: !managed && allowSharedGroupRemove,
    permissionList: true,
    orgList: true,
    userList: true
  };

  const renderBizList = renderProps => <TablePageRender {...renderProps} withPage={false} />;

  const pageProps = Object.assign({}, originPageProps, {
    menu,
    title: formatMessage({ id: 'PermissionManagement' }),
    children: (
      <>
        <Permissions request={['setting:permission:role', 'setting:permission:shared-group']}>
          <div style={{ marginBottom: 8 }}>
            <StateBar
              activeKey={activeKey}
              onChange={setActiveKey}
              type={'radio'}
              stateOption={[
                { tab: formatMessage({ id: 'Role' }), key: 'role' },
                { tab: formatMessage({ id: 'SharedGroup' }), key: 'sharedGroup' }
              ].filter(item => {
                return (item.key === 'role' && allowRole) || (item.key === 'sharedGroup' && allowSharedGroup);
              })}
            />
          </div>
        </Permissions>
        {activeKey === 'role' && (
          <Permissions request={['setting:permission:role:view']} type="error">
            {managed && <ManagedTenantAlert />}
            <Role
              readOnly={managed}
              apis={transform(
                apis.tenant.role,
                (result, value, key) => {
                  if (rolePermissions[key] !== false) {
                    result[key] = value;
                  }
                },
                {}
              )}
            >
              {renderBizList}
            </Role>
          </Permissions>
        )}
        {activeKey === 'sharedGroup' && (
          <Permissions request={['setting:permission:shared-group:view']} type="error">
            {managed && <ManagedTenantAlert />}
            <SharedGroup
              readOnly={managed}
              apis={transform(
                Object.assign({}, apis.tenant.sharedGroup, {
                  permissionList: apis.tenant.permission.list,
                  orgList: apis.tenant.orgList,
                  userList: apis.tenant.userList
                }),
                (result, value, key) => {
                  if (sharedGroupPermissions[key] !== false) {
                    result[key] = value;
                  }
                },
                {}
              )}
            >
              {renderBizList}
            </SharedGroup>
          </Permissions>
        )}
      </>
    )
  });

  if (typeof children === 'function') {
    return children(pageProps);
  }

  return <Page {...pageProps} />;
});

export default withLocale(PermissionInner);
