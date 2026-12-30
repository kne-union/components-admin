export const permissionMessageId = code => `permission.${code}`;

export const formatPermissionLabel = (code, fallbackName, formatMessage, messages) => {
  if (!code) {
    return fallbackName ?? '';
  }
  const id = permissionMessageId(code);
  // 业务权限名由接口按请求语言返回。前端语言包没有对应 key 时直接用接口名，避免 formatMessage 打 MISSING_TRANSLATION。
  if (formatMessage && messages && Object.prototype.hasOwnProperty.call(messages, id)) {
    return formatMessage({ id });
  }
  return fallbackName ?? code;
};

/** 由完整 moduleCode 与各段展示名生成面包屑（仅展示用） */
export const formatPermissionBreadcrumb = (moduleCode, namePath, formatMessage, messages) => {
  const parts = (moduleCode || '').split(':').filter(Boolean);
  if (parts.length <= 1 || !Array.isArray(namePath) || namePath.length <= 1) {
    return '';
  }
  const parentParts = parts.slice(0, -1);
  const parentNames = namePath.slice(0, -1);
  return parentParts
    .map((_, i) => {
      const code = parts.slice(0, i + 1).join(':');
      return formatPermissionLabel(code, parentNames[i], formatMessage, messages);
    })
    .join(' / ');
};