import { useState, useEffect } from 'react';
import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { App, Result, Button, Flex, Spin } from 'antd';
import dayjs from 'dayjs';
import withLocale from './withLocale';
import isManagedTenant from './isManagedTenant';
import { withPublicUrl } from '../../utils/publicUrl';
import { useIntl } from '@kne/react-intl';

const getTenantName = item => item?.tenant?.tenantCompany?.name || item?.tenant?.name || item?.tenantId;

const TENANT_MFA_MESSAGES = ['需要先完成租户级安全验证', 'Complete tenant verification first'];

const isTenantMfaError = error => {
  if (!error) {
    return false;
  }
  if (typeof error === 'object' && error.messageId === 'mfaRequired') {
    return true;
  }
  const text = typeof error === 'string' ? error : error.message || error.msg || '';
  return TENANT_MFA_MESSAGES.includes(text);
};

/** getUserInfo 因租户 MFA 被拒：交给 OIDC 提权，不把报错文案当成「选租户」页标题 */
const TenantMfaStepUp = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { oidc } = usePreset();
  useEffect(() => {
    if (!oidc?.login) {
      return;
    }
    const tenantId = typeof oidc.getTenantId === 'function' ? oidc.getTenantId() : null;
    oidc.login({ params: tenantId ? { tenant_id: String(tenantId) } : { acr_values: 'tenant_mfa' } });
  }, [oidc]);
  return (
    <Flex justify="center" align="center" style={{ minHeight: 240 }}>
      <Spin />
    </Flex>
  );
});

/**
 * 服务期告警：固定 key 更新同一条通知，避免重渲染叠多条；
 * locale 变化时用当前语言文案覆盖（英文系统弹英文）。
 */
const ServicePeriodNotice = ({ tenantId, serviceStartTime, serviceEndTime }) => {
  const { notification } = App.useApp();
  const { formatMessage, locale } = useIntl();

  useEffect(() => {
    const inService = dayjs().isAfter(dayjs(serviceStartTime)) && dayjs().isBefore(dayjs(serviceEndTime).endOf('day'));
    if (inService) {
      return;
    }
    notification.warning({
      key: `tenant-service-period:${tenantId || 'unknown'}`,
      message: formatMessage({ id: 'ImportantNotice' }),
      description: formatMessage(
        { id: 'ServicePeriodWarning' },
        {
          startDate: dayjs(serviceStartTime).format('YYYY-MM-DD'),
          endDate: dayjs(serviceEndTime).format('YYYY-MM-DD')
        }
      )
    });
  }, [tenantId, serviceStartTime, serviceEndTime, notification, formatMessage, locale]);

  return null;
};

/**
 * 读取租户身份失败时按可用租户分流：没有可用租户给出说明与切换账号；有则直接选择进入；可用租户也取不到时回到通用错误页。
 * OIDC 下普通租户换令牌重新授权；托管租户在 independent 子应用里由本地默认租户决定，只切默认租户
 */
const TenantUnavailable = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, error }) => {
  const [usePreset] = remoteModules;
  const { formatMessage } = useIntl();
  const { apis, ajax, oidc } = usePreset();
  const [switching, setSwitching] = useState(null);
  const referer = encodeURIComponent(window.location.pathname + window.location.search);
  const switchAccount = () => {
    if (oidc) {
      oidc.logout();
      return;
    }
    window.location.href = `${withPublicUrl('/account/login')}?referer=${referer}`;
  };
  const enterTenant = async item => {
    if (!oidc) {
      window.location.href = `${withPublicUrl('/login-tenant')}?referer=${referer}`;
      return;
    }
    setSwitching(String(item.tenantId));
    // 托管与普通租户都先写默认租户；普通租户再走 OIDC 换令牌
    const { data: resData } = await ajax(Object.assign({}, apis.tenant.switchDefaultTenant, { data: { tenantId: item.tenantId } }));
    if (resData.code !== 0) {
      setSwitching(null);
      return;
    }
    if (isManagedTenant(item.tenant)) {
      window.location.reload();
      return;
    }
    Promise.resolve(oidc.switchTenant(item.tenantId, { returnTo: window.location.pathname + window.location.search })).finally(() => setSwitching(null));
  };
  const renderFailed = () => (
    <Result status="500" title={error || formatMessage({ id: 'UserInfoFetchFailed' })} subTitle={formatMessage({ id: 'ContactAdminOrAction' })}>
      <Flex gap={8} justify="center">
        <Button type="primary" onClick={switchAccount}>
          {formatMessage({ id: 'LoginOtherAccount' })}
        </Button>
        {!oidc && (
          <Button
            onClick={() => {
              window.location.href = `${withPublicUrl('/login-tenant')}?referer=${referer}`;
            }}>
            {formatMessage({ id: 'SwitchOtherTenant' })}
          </Button>
        )}
      </Flex>
    </Result>
  );
  // 第三方登录的租户用户锁定在一个租户，没有可切换的列表
  if (!apis.tenant.availableList || oidc?.isMember?.()) {
    return renderFailed();
  }
  return (
    <Fetch
      {...Object.assign({}, apis.tenant.availableList)}
      error={renderFailed}
      render={({ data }) => {
        const list = (data?.list || []).filter(item => item.status === 'open');
        if (list.length === 0) {
          return (
            <Result status="403" title={formatMessage({ id: 'NoTenantIdentity' })} subTitle={formatMessage({ id: 'NoTenantIdentityDescription' })}>
              <Flex justify="center">
                <Button type="primary" onClick={switchAccount}>
                  {formatMessage({ id: 'SwitchAccount' })}
                </Button>
              </Flex>
            </Result>
          );
        }
        return (
          <Result status="warning" title={error || formatMessage({ id: 'UserInfoFetchFailed' })} subTitle={formatMessage({ id: 'SelectTenantToEnter' })}>
            <Flex vertical gap={8} align="center">
              {list.map(item => (
                <Button key={item.tenantId} block style={{ maxWidth: 320 }} loading={switching === String(item.tenantId)} disabled={!!switching} onClick={() => enterTenant(item)}>
                  {getTenantName(item)}
                </Button>
              ))}
              <Button type="link" onClick={switchAccount}>
                {formatMessage({ id: 'SwitchAccount' })}
              </Button>
            </Flex>
          </Result>
        );
      }}
    />
  );
});

const TenantUserInfo = createWithRemoteLoader({
  modules: ['components-core:Global@SetGlobal', 'components-core:Global@usePreset']
})(({ remoteModules, children }) => {
  const [SetGlobal, usePreset] = remoteModules;
  const { apis } = usePreset();
  return (
    <Fetch
      cache="tenant-user-info"
      {...Object.assign({}, apis.tenant.getUserInfo)}
      error={error => (isTenantMfaError(error) ? <TenantMfaStepUp /> : <TenantUnavailable error={error} />)}
      render={({ data, reload }) => {
        const { serviceStartTime, serviceEndTime } = data.tenant;
        return (
          <>
            <ServicePeriodNotice tenantId={data.tenant?.id} serviceStartTime={serviceStartTime} serviceEndTime={serviceEndTime} />
            <SetGlobal globalKey="themeToken" value={{ colorPrimary: data.tenant.themeColor }} />
            <SetGlobal globalKey="permissions" value={data.tenantUserInfo?.permissions} needReady>
              <SetGlobal
                globalKey="userInfo"
                value={{
                  tenantUserInfo: data.tenantUserInfo,
                  company: data.company,
                  tenant: data.tenant,
                  userInfo: data.userInfo,
                  reload
                }}
                needReady>
                {children}
              </SetGlobal>
            </SetGlobal>
          </>
        );
      }}
    />
  );
});

export default withLocale(TenantUserInfo);
