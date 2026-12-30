import { createWithRemoteLoader } from '@kne/remote-loader';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import MailSetting from '../MailSetting';
import isManagedTenant from '../isManagedTenant';
import ManagedTenantAlert from '../ManagedTenantAlert';

const MailInner = createWithRemoteLoader({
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
  // 兼容不分子模块的 setting:mail-setting:view / edit
  const smtpEditPass = usePermissionsPass({ request: ['setting:mail-setting:smtp:edit', 'setting:mail-setting:edit'] });
  const smtpViewPass = usePermissionsPass({ request: ['setting:mail-setting:smtp:view', 'setting:mail-setting:view'] });
  const templateEditPass = usePermissionsPass({ request: ['setting:mail-setting:template:edit', 'setting:mail-setting:edit'] });
  const templateViewPass = usePermissionsPass({ request: ['setting:mail-setting:template:view', 'setting:mail-setting:view'] });
  const smtpEdit = !managed && smtpEditPass;
  const smtpView = smtpViewPass || smtpEditPass || managed;
  const templateEdit = !managed && templateEditPass;
  const templateView = templateViewPass || templateEditPass || managed;

  const pageProps = Object.assign({}, originPageProps, {
    menu,
    title: formatMessage({ id: 'MailSettingPage' }),
    children:
      smtpView || templateView ? (
        <>
          {managed && <ManagedTenantAlert />}
          <MailSetting
            apis={apis.tenant.mailSetting}
            permissions={{ smtp: { view: smtpView, edit: smtpEdit }, template: { view: templateView, edit: templateEdit } }}
            renderFooter={renderFooter}
          />
        </>
      ) : (
        <Permissions request={['setting:mail-setting:view']} type="error" />
      )
  });

  if (typeof children === 'function') {
    return children(pageProps);
  }
  return <Page {...pageProps} />;
});

export default withLocale(MailInner);
