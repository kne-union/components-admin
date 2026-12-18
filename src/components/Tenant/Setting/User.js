import { useEffect, useState } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import UserList from '../UserList';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import get from 'lodash/get';
import TablePageRender from '@components/BizUnit/TablePageRender';
import isManagedTenant from '../isManagedTenant';
import ManagedTenantAlert from '../ManagedTenantAlert';

const User = createWithRemoteLoader({
  modules: [
    'components-core:Layout@Page',
    'components-core:Global@usePreset',
    'components-core:Global@useGlobalContext',
    'components-core:Permissions',
    'components-core:Permissions@usePermissionsPass'
  ]
})(({ remoteModules, menu, children, pageProps: originPageProps, apis: extraApis = {} }) => {
  const [Page, usePreset, useGlobalContext, Permissions, usePermissionsPass] = remoteModules;
  const { formatMessage } = useIntl();
  const { apis, plugins, ajax } = usePreset();
  const { global } = useGlobalContext('userInfo');
  const managed = isManagedTenant(global?.tenant);
  const getActions = get(plugins, 'tenant.getUserListActions');
  const passCreate = usePermissionsPass({ request: ['setting:user-manager:create'] });
  const passSave = usePermissionsPass({ request: ['setting:user-manager:edit'] });
  const passRemove = usePermissionsPass({ request: ['setting:user-manager:remove'] });
  const passInvite = usePermissionsPass({ request: ['setting:user-manager:invite'] });
  const allowCreate = !managed && passCreate;
  const allowSave = !managed && passSave;
  const allowRemove = !managed && passRemove;
  const allowInvite = !managed && passInvite;
  const [tenantMfaEnabled, setTenantMfaEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const api = apis.oidc?.tenantMfa?.config;
    if (!api) {
      return undefined;
    }
    ajax(api)
      .then(({ data: resData }) => {
        if (!cancelled && resData?.code === 0) {
          setTenantMfaEnabled(!!resData.data?.enabled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ajax, apis.oidc?.tenantMfa?.config]);

  const pageProps = Object.assign({}, originPageProps, {
    menu,
    title: formatMessage({ id: 'UserManagement' }),
    children: (
      <Permissions request={['setting:user-manager:view']} type="error">
        {managed && <ManagedTenantAlert />}
        <UserList
          topOptionsSize="small"
          allowQueryIdForUserFilter
          getActions={getActions}
          apis={Object.assign(
            {},
            {
              list: Object.assign({}, apis.tenant.userList),
              orgList: Object.assign({}, apis.tenant.orgList),
              create: allowCreate && Object.assign({}, apis.tenant.userCreate),
              save: allowSave && Object.assign({}, apis.tenant.userSave),
              remove: allowRemove && Object.assign({}, apis.tenant.userRemove),
              setStatus: allowSave && Object.assign({}, apis.tenant.userSetStatus),
              inviteToken: allowInvite && Object.assign({}, apis.tenant.userInviteToken),
              userInviteMessage: Object.assign({}, apis.tenant.userInviteMessage),
              sendOrgMessage: Object.assign({}, apis.tenant.sendOrgMessage),
              roleList: Object.assign({}, apis.tenant.role.list),
              thirdLoginConfig: allowSave && Object.assign({}, apis.tenant.thirdLoginConfig),
              thirdLoginBindToken: allowSave && Object.assign({}, apis.tenant.thirdLoginBindToken),
              thirdLoginUnbind: allowSave && Object.assign({}, apis.tenant.thirdLoginUnbind),
              resetMfa: allowSave && tenantMfaEnabled && Object.assign({}, apis.oidc?.tenantMfa?.reset)
            },
            extraApis
          )}>
          {renderProps => <TablePageRender {...renderProps} withPage={false} />}
        </UserList>
      </Permissions>
    )
  });

  if (typeof children === 'function') {
    return children(pageProps);
  }

  return <Page {...pageProps} />;
});

export default withLocale(User);
