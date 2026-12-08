import { createWithRemoteLoader } from '@kne/remote-loader';
import MfaSettingPanel from '@components/Tenant/MfaSetting';
import { isManagedTenant } from '@components/Tenant';

const MfaSetting = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, tenant, readOnly }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  const managed = readOnly !== void 0 ? readOnly : isManagedTenant(tenant);
  return <MfaSettingPanel apis={apis.tenantAdmin.mfaSetting} tenantId={tenant.id} hasEdit={!managed} />;
});

export default MfaSetting;
