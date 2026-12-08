import { createWithRemoteLoader } from '@kne/remote-loader';
import MailSettingPanel from '@components/Tenant/MailSetting';
import { isManagedTenant } from '@components/Tenant';

const MailSetting = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, tenant, readOnly }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  const managed = readOnly !== void 0 ? readOnly : isManagedTenant(tenant);
  return <MailSettingPanel apis={apis.tenantAdmin.mailSetting} tenantId={tenant.id} hasEdit={!managed} />;
});

export default MailSetting;
