import { normalizeLeaderUserIdForSubmit } from './normalizeLeaderUserIdForSubmit';

const resolveLeaderPositionId = value => {
  if (value == null || value === '') {
    return null;
  }
  if (typeof value === 'object') {
    const id = value.id ?? value.value;
    if (id == null || id === '') {
      return null;
    }
    return String(id);
  }
  return String(value);
};

/**
 * 组织创建/保存提交体：把顶层 leaderPositionId 收进 options，避免 tenant org.update 丢弃非模型字段。
 *
 * @param {Record<string, unknown>} formData
 * @param {Record<string, unknown>} [existingOrg]
 * @param {Record<string, unknown>} [extra]
 * @returns {Record<string, unknown>}
 */
export function buildOrgSavePayload(formData = {}, existingOrg = {}, extra = {}) {
  const hasTopLevelLeaderPosition = Object.prototype.hasOwnProperty.call(formData, 'leaderPositionId');
  const formOptions = formData.options && typeof formData.options === 'object' ? formData.options : {};
  const hasOptionsLeaderPosition = Object.prototype.hasOwnProperty.call(formOptions, 'leaderPositionId');

  const existingOptions =
    existingOrg.options && typeof existingOrg.options === 'object' ? Object.assign({}, existingOrg.options) : {};
  const nextOptions = Object.assign({}, existingOptions, formOptions);

  if (hasTopLevelLeaderPosition || hasOptionsLeaderPosition) {
    const raw = hasTopLevelLeaderPosition ? formData.leaderPositionId : formOptions.leaderPositionId;
    const leaderPositionId = resolveLeaderPositionId(raw);
    if (leaderPositionId) {
      nextOptions.leaderPositionId = leaderPositionId;
    } else {
      delete nextOptions.leaderPositionId;
    }
  }

  const payload = Object.assign({}, formData, extra, {
    leaderUserId: normalizeLeaderUserIdForSubmit(formData.leaderUserId),
    options: nextOptions
  });
  delete payload.leaderPositionId;
  return payload;
}
