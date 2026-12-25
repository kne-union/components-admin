/** 第三方登录在浏览器侧的状态，按 clientId 前缀隔离 */
const SUBJECT_PREFIX = 'tenant-user:';
const INTERACTION_PATH = '/oidc-interaction';
/** 登录流程自身的页面不能作为登录后的落点，否则会重复发起登录 */
const AUTH_PAGE_RE = /\/(third-login|third-login-result|oidc-callback|oidc-interaction)\/?$/;

const readJson = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key));
  } catch (e) {
    return null;
  }
};

const isSame = (a, b) => String(a) === String(b);

export const isMemberSubject = sub => String(sub || '').startsWith(SUBJECT_PREFIX);

/** redirect 只接受同源地址；缺省、跨域、登录流程页都落到 fallback */
export const resolveReturnTo = (redirect, fallback) => {
  if (!redirect) {
    return fallback;
  }
  try {
    // 部分渠道会把 redirect 多编码一次
    const value = /^(%2F|https?%3A)/i.test(redirect) ? decodeURIComponent(redirect) : redirect;
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || AUTH_PAGE_RE.test(url.pathname)) {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch (e) {
    return fallback;
  }
};

/** 渠道回调里的短码：不是路径，也不是被编码过的地址 */
export const isShortThirdLoginRedirect = redirect => /^[A-Za-z0-9]{4,32}$/.test(String(redirect || ''));

/** 渠道回调的 redirect 形如 /oidc-interaction?uid=xxx */
const parseInteractionUid = redirect => {
  if (!redirect) {
    return null;
  }
  try {
    const value = /^(%2F|https?%3A)/i.test(redirect) ? decodeURIComponent(redirect) : redirect;
    const url = new URL(value, window.location.origin);
    return url.pathname.endsWith(INTERACTION_PATH) ? url.searchParams.get('uid') : null;
  } catch (e) {
    return null;
  }
};

const createThirdLoginStore = prefix => {
  // 渠道要在令牌过期、页面关闭后仍可用于重新登录，放 localStorage；签名与绑定 token 只在本次会话内有效
  const channelKey = `${prefix}:third-login-channel`;
  const handoffKey = `${prefix}:third-login-handoff`;
  const pendingKey = `${prefix}:third-login-pending`;

  const matched = (value, { platform, tenantId }) => (value && value.platform === platform && isSame(value.tenantId, tenantId) ? value : null);

  return {
    getChannel: () => {
      const channel = readJson(window.localStorage, channelKey);
      return channel?.platform && channel?.tenantId ? channel : null;
    },
    setChannel: ({ platform, tenantId, targetId }) => window.localStorage.setItem(channelKey, JSON.stringify({ platform, tenantId, targetId })),
    getHandoff: target => matched(readJson(window.sessionStorage, handoffKey), target),
    setHandoff: value => window.sessionStorage.setItem(handoffKey, JSON.stringify(value)),
    clearHandoff: () => window.sessionStorage.removeItem(handoffKey),
    setPending: value => window.sessionStorage.setItem(pendingKey, JSON.stringify(value)),
    /** 优先取回调 redirect 里的 uid；渠道丢掉 redirect 参数时用跳转前记下的 uid */
    resolveUid: ({ redirect, platform, tenantId }) =>
      parseInteractionUid(redirect) || matched(readJson(window.sessionStorage, pendingKey), { platform, tenantId })?.uid || null,
    clear: () => {
      window.localStorage.removeItem(channelKey);
      window.sessionStorage.removeItem(handoffKey);
      window.sessionStorage.removeItem(pendingKey);
    }
  };
};

export default createThirdLoginStore;
