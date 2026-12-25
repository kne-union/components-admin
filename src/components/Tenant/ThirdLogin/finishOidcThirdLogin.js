import { stripPublicUrl } from '../../../utils/publicUrl';

/** 授权继续之后：回到回调地址就换票，仍要用户操作就停在当前页 */
export const settleThirdLogin = async ({ oidc, step, navigate }) => {
  if (step.type === 'callback') {
    const result = await oidc.handleCallback(step.url);
    navigate(stripPublicUrl(result.returnTo || '/'), { replace: true });
    return { type: 'done' };
  }
  if (step.type === 'interaction') {
    return step;
  }
  throw Object.assign(new Error('unexpected authorization step'), { error: 'authorization_failed' });
};

export const readErrorMessage = error => {
  if (!error) {
    return '';
  }
  if (typeof error === 'string') {
    return error;
  }
  return error.message || error.msg || '';
};
