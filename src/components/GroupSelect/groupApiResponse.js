/**
 * 分组 create/save/remove 的 ajax 响应是否成功。
 * 兼容 { code: 0 } 信封与 loader 直接返回分组实体（含字符串业务 code）。
 */
export function isGroupApiSuccess(resData) {
  if (resData == null) {
    return false;
  }
  if (resData.code === 0 || resData.code === '0') {
    return true;
  }
  if (typeof resData.code === 'number' && resData.code !== 0) {
    return false;
  }
  if (Object.prototype.hasOwnProperty.call(resData, 'id')) {
    return true;
  }
  return false;
}