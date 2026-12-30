const toIdList = list =>
  (Array.isArray(list) ? list : [])
    .map(item => {
      if (item == null || item === '') {
        return '';
      }
      if (typeof item === 'object') {
        return item.id != null && item.id !== '' ? String(item.id) : '';
      }
      return String(item);
    })
    .filter(Boolean);

export const resolveProfileTarget = (global, { avatar, name } = {}) => {
  const tenantUser = global?.tenantUserInfo;
  if (tenantUser?.id) {
    return {
      kind: 'tenant',
      tenantUser,
      data: {
        avatar: tenantUser.avatar || avatar || '',
        nickname: tenantUser.name || (typeof name === 'string' ? name : '') || ''
      }
    };
  }
  const account = global?.value || {};
  return {
    kind: 'account',
    data: {
      avatar: account.avatar || avatar || '',
      nickname: account.nickname || (typeof name === 'string' ? name : '') || ''
    }
  };
};

export const buildTenantProfilePayload = (tenantUser, { avatar, nickname }) => {
  const roles = toIdList(tenantUser.roles?.length ? tenantUser.roles : tenantUser.roleDetails);
  const tenantOrgIds = toIdList(tenantUser.tenantOrgIds?.length ? tenantUser.tenantOrgIds : tenantUser.tenantOrgs);
  return {
    id: tenantUser.id,
    name: tenantUser.name,
    avatar: avatar || null,
    email: tenantUser.email,
    phone: tenantUser.phone,
    description: tenantUser.description || '',
    roles,
    tenantOrgIds
  };
};
