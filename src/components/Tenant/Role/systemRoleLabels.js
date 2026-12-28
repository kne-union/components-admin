const SYSTEM_ROLE_LOCALE = {
  admin: { name: 'RoleSystemAdminName', description: 'RoleSystemAdminDescription' },
  default: { name: 'RoleSystemDefaultName', description: 'RoleSystemDefaultDescription' }
};

export const formatRoleName = (role, formatMessage) => {
  const raw = role?.name;
  if (role?.type === 'system' && role?.code && SYSTEM_ROLE_LOCALE[role.code] && formatMessage) {
    return formatMessage({ id: SYSTEM_ROLE_LOCALE[role.code].name, defaultMessage: raw });
  }
  return raw ?? '';
};

export const formatRoleDescription = (role, formatMessage) => {
  const raw = role?.description;
  if (role?.type === 'system' && role?.code && SYSTEM_ROLE_LOCALE[role.code] && formatMessage) {
    return formatMessage({ id: SYSTEM_ROLE_LOCALE[role.code].description, defaultMessage: raw });
  }
  return raw ?? '';
};