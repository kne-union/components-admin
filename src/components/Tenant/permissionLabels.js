export const permissionMessageId = code => `permission.${code}`;

export const formatPermissionLabel = (code, fallbackName, formatMessage) => {
  if (!formatMessage) {
    return fallbackName ?? code ?? '';
  }
  if (!code) {
    return fallbackName ?? '';
  }
  return formatMessage({
    id: permissionMessageId(code),
    defaultMessage: fallbackName ?? code
  });
};

/** 由完整 moduleCode 与各段展示名生成面包屑（仅展示用） */
export const formatPermissionBreadcrumb = (moduleCode, namePath, formatMessage) => {
  const parts = (moduleCode || '').split(':').filter(Boolean);
  if (parts.length <= 1 || !Array.isArray(namePath) || namePath.length <= 1) {
    return '';
  }
  const parentParts = parts.slice(0, -1);
  const parentNames = namePath.slice(0, -1);
  return parentParts
    .map((_, i) => {
      const code = parts.slice(0, i + 1).join(':');
      return formatPermissionLabel(code, parentNames[i], formatMessage);
    })
    .join(' / ');
};