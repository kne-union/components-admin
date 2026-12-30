import { createWithRemoteLoader } from '@kne/remote-loader';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import MfaSetting from '../MfaSetting';
import isManagedTenant from '../isManagedTenant';
import ManagedTenantAlert from '../ManagedTenantAlert';

const MfaInner = createWithRemoteLoader({
  modules: [
    'components-core:Layout@Page',
    'components-core:Global@usePreset',
    'components-core:Global@useGlobalContext',
    'components-core:Permissions',
    'components-core:Permissions@usePermissionsPass'
  ]
})(({ remoteModules, menu, pageProps: originPageProps, children, renderFooter }) => {
  const [Page, usePreset, useGlobalContext, Permissions, usePermissionsPass] = remoteModules;
  const { formatMessage } = useIntl();
  const { apis } = usePreset();
  const { global } = useGlobalContext('userInfo');
  const managed = isManagedTenant(global?.tenant);
  const editPass = usePermissionsPass({ request: ['setting:mfa-setting:edit'] });
  const viewPass = usePermissionsPass({ request: ['setting:mfa-setting:view'] });
  const hasEdit = !managed && editPass;
  const hasView = viewPass || editPass || managed;

  const pageProps = Object.assign({}, originPageProps, {
    menu,
    title: formatMessage({ id: 'MfaSettingPage' }),
    children: hasView ? (
      <>
        {managed && <ManagedTenantAlert />}
        <MfaSetting apis={apis.tenant.mfaSetting} hasEdit={hasEdit} renderFooter={renderFooter} />
      </>
    ) : (
      <Permissions request={['setting:mfa-setting:view']} type="error" />
    )
  });

  if (typeof children === 'function') {
    return children(pageProps);
  }
  return <Page {...pageProps} />;
});

export default withLocale(MfaInner);
