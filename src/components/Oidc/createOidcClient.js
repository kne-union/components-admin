import * as oauth from 'oauth4webapi';
import { loadKeyPair, removeKeyPair, createProof, decodeJwtPayload } from './dpop';
import { getPublicBasePath } from '../../utils/publicUrl';
import { registerOidcClient } from '../../utils/accountLogout';
import AUTH_ACTION_CODES from './authActionCodes';
import createThirdLoginStore, { isMemberSubject } from './thirdLoginStore';
import { followAuthorization } from './authorizationFetch';
import { persistJoinInviteFromLocation, resolveJoinLoginReturnTo } from '../Account/joinInvite';

const SILENT_LOGIN_ERRORS = ['login_required', 'interaction_required', 'consent_required', 'account_selection_required'];
const RELOGIN_GUARD_MS = 10 * 1000;
const STEP_UP_GUARD_MS = 30 * 1000;
const THIRD_RELOGIN_MAX_MS = 10 * 60 * 1000;
const AUTH_FLOW_PATHS = ['/oidc-callback', '/oidc-interaction', '/third-login', '/third-login-result'];
/** 未登录可访问的账号页：401 时不要自动 login()，否则注册/找回会被打回交互登录页 */
const PUBLIC_ACCOUNT_PATH_RE = /\/account\/(register|forget|reset-password)(\/|$)/;

const isAuthFlowOrPublicAccountPath = () => {
  const path = window.location.pathname;
  return AUTH_FLOW_PATHS.some(item => path.endsWith(item)) || PUBLIC_ACCOUNT_PATH_RE.test(path);
};

const readJson = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key));
  } catch (e) {
    return null;
  }
};

const currentLocation = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;

const requestHadAuth = config => {
  const headers = config?.headers;
  if (!headers) {
    return false;
  }
  if (typeof headers.get === 'function') {
    return !!(headers.get('Authorization') || headers.get('authorization'));
  }
  return !!(headers.Authorization || headers.authorization);
};

const withLock = (name, fn) => (navigator.locks ? navigator.locks.request(name, fn) : fn());

const createOidcClient = options => {
  const origin = window.location.origin;
  const appBase = `${origin}${getPublicBasePath()}`;
  const config = Object.assign(
    {
      issuer: `${origin}/oidc`,
      clientId: null,
      redirectUri: `${appBase}/oidc-callback`,
      postLogoutRedirectUri: `${appBase}/`,
      resource: null,
      scope: 'openid profile offline_access api',
      dpop: false,
      storageKey: null,
      refreshSkew: 30,
      thirdLogin: false,
      extraParams: {}
    },
    options
  );
  if (!config.clientId) {
    throw new Error('createOidcClient: clientId is required');
  }

  const issuerUrl = new URL(config.issuer, origin);
  const client = { client_id: config.clientId };
  const clientAuth = oauth.None();
  const requestOptions = issuerUrl.protocol === 'http:' ? { [oauth.allowInsecureRequests]: true } : {};
  // 主项目与子应用常同源部署（应用中心路径模式），key 必须按 clientId 隔离，否则 token 互相覆盖
  const storagePrefix = config.storageKey || `kne-oidc:${config.clientId}`;
  const tokenKey = `${storagePrefix}:token`;
  const txKey = `${storagePrefix}:tx`;
  const reloginKey = `${storagePrefix}:relogin-at`;
  const stepUpKey = `${storagePrefix}:step-up`;
  const thirdLogin = createThirdLoginStore(storagePrefix);
  const dpopKeyName = `${config.storageKey || 'kne-oidc'}:${config.clientId}`;

  const claimTenantId = () => {
    const token = tokenSet?.accessToken;
    if (!token) {
      return null;
    }
    const payload = decodeJwtPayload(token) || {};
    const key = Object.keys(payload).find(name => name === 'tenant_id' || name.endsWith('/tenant_id'));
    return key ? payload[key] : null;
  };

  // 兼容不带 code 的旧版 @kne/fastify-oidc：按 messageId / 文案识别
  const isAppMfaRequired = body => {
    if (body.messageId === 'appMfaRequired') {
      return true;
    }
    const msgs = [
      '需要先完成应用级安全验证',
      '调用超级管理员接口前需要先完成应用级验证',
      'Complete app verification first',
      'Complete app verification before calling a super-admin API'
    ];
    return msgs.includes(body.msg) || msgs.includes(body.message);
  };

  const isTenantMfaRequired = body => {
    if (body.messageId === 'mfaRequired') {
      return true;
    }
    const msgs = ['需要先完成租户级安全验证', 'Complete tenant verification first'];
    return msgs.includes(body.msg) || msgs.includes(body.message);
  };

  const resolveStepUp = body => {
    const code = Number(body.code);
    if (code === AUTH_ACTION_CODES.appMfaRequired || isAppMfaRequired(body)) {
      return 'appMfa';
    }
    if (code === AUTH_ACTION_CODES.tenantMfaRequired || isTenantMfaRequired(body)) {
      return 'tenantMfa';
    }
    if (code === AUTH_ACTION_CODES.tenantSelectRequired) {
      return 'tenantSelect';
    }
    return null;
  };

  const stepUpParams = action => {
    if (action === 'appMfa') {
      return { acr_values: 'app_mfa' };
    }
    if (action === 'tenantSelect') {
      return { acr_values: 'tenant_select' };
    }
    const tenantId = claimTenantId();
    // 令牌没带租户（超管进租户门户时资源端回落默认租户）：让 IdP 选租户并做租户 MFA
    return tenantId ? { tenant_id: String(tenantId) } : { acr_values: 'tenant_mfa' };
  };

  let discovery = null;
  const discover = () => {
    if (!discovery) {
      discovery = oauth
        .discoveryRequest(issuerUrl, Object.assign({ algorithm: 'oidc' }, requestOptions))
        .then(response => oauth.processDiscoveryResponse(issuerUrl, response))
        .catch(e => {
          discovery = null;
          throw e;
        });
    }
    return discovery;
  };

  let tokenSet = readJson(window.localStorage, tokenKey);
  const listeners = new Set();
  const emit = () => listeners.forEach(listener => listener(tokenSet));
  const setTokenSet = next => {
    tokenSet = next;
    if (next) {
      window.localStorage.setItem(tokenKey, JSON.stringify(next));
    } else {
      window.localStorage.removeItem(tokenKey);
    }
    emit();
  };
  // 提权跳转无法解决时的错误，OidcAuthenticate 订阅后展示，不再继续跳转
  let authError = null;
  const setAuthError = next => {
    authError = next;
    emit();
  };
  window.addEventListener('storage', event => {
    if (event.key === tokenKey) {
      tokenSet = readJson(window.localStorage, tokenKey);
      emit();
    }
  });

  let dpopHandle = null;
  const getDPoP = async () => {
    if (!config.dpop) {
      return undefined;
    }
    if (!dpopHandle) {
      dpopHandle = oauth.DPoP(client, await loadKeyPair(dpopKeyName));
    }
    return dpopHandle;
  };

  const tokenRequestOptions = async () =>
    Object.assign(
      {},
      requestOptions,
      config.resource ? { additionalParameters: { resource: config.resource } } : {},
      config.dpop ? { DPoP: await getDPoP() } : {}
    );

  const withNonceRetry = async fn => {
    try {
      return await fn();
    } catch (e) {
      if (oauth.isDPoPNonceError(e)) {
        return fn();
      }
      throw e;
    }
  };

  const saveTokens = result => {
    const previous = tokenSet || {};
    setTokenSet({
      accessToken: result.access_token,
      tokenType: String(result.token_type || 'bearer').toLowerCase(),
      refreshToken: result.refresh_token || previous.refreshToken,
      idToken: result.id_token || previous.idToken,
      expiresAt: Date.now() + (result.expires_in || 0) * 1000,
      scope: result.scope
    });
  };

  const isExpiring = target => !target?.accessToken || target.expiresAt - config.refreshSkew * 1000 <= Date.now();

  // 退出时清 token 会通知 OidcAuthenticate 发起登录；若登录跳转晚于 end_session 跳转，IdP 会话仍在会直接签发新 token
  let loggingOut = false;

  const canFetchAuthorization = () => issuerUrl.origin === origin;

  const rememberAuthorization = async ({ returnTo, prompt, tenantId, loginHint, params, stepUp } = {}) => {
    const as = await discover();
    const codeVerifier = oauth.generateRandomCodeVerifier();
    const state = oauth.generateRandomState();
    const nonce = oauth.generateRandomNonce();
    const search = Object.assign(
      {
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: 'code',
        scope: config.scope,
        state,
        nonce,
        code_challenge: await oauth.calculatePKCECodeChallenge(codeVerifier),
        code_challenge_method: 'S256',
        resource: config.resource,
        prompt,
        tenant_id: tenantId,
        login_hint: loginHint
      },
      config.extraParams,
      params
    );
    if (config.dpop) {
      search.dpop_jkt = await (await getDPoP()).calculateThumbprint();
    }
    const url = new URL(as.authorization_endpoint);
    Object.entries(search).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
    window.sessionStorage.setItem(
      txKey,
      JSON.stringify({ state, nonce, codeVerifier, prompt, tenantId, stepUp, returnTo: returnTo || currentLocation() })
    );
    return url.toString();
  };

  const login = async ({ returnTo, prompt, tenantId, loginHint, params, stepUp } = {}) => {
    if (loggingOut) {
      return new Promise(() => {});
    }
    // 仅未登录：打开短链邀请先去注册页。已登录（如加入后 switchTenant）仍在 /join-tenant?invite= 时不得劫持
    const current = new URL(window.location.href);
    const alreadyAuthed = !!tokenSet && (!isExpiring(tokenSet) || !!tokenSet.refreshToken);
    persistJoinInviteFromLocation();
    if (!alreadyAuthed && current.pathname.endsWith('/join-tenant') && current.searchParams.get('invite')) {
      const register = new URL(`${appBase}/account/register`);
      register.searchParams.set('scene', 'join');
      register.searchParams.set('referer', `${current.pathname}${current.search}`);
      const language = current.searchParams.get('language');
      if (language) {
        register.searchParams.set('language', language);
      }
      register.searchParams.set('invite', current.searchParams.get('invite'));
      persistJoinInviteFromLocation();
      window.location.assign(register.toString());
      return new Promise(() => {});
    }
    window.location.assign(await rememberAuthorization({ returnTo: resolveJoinLoginReturnTo(returnTo || currentLocation()), prompt, tenantId, loginHint, params, stepUp }));
    return new Promise(() => {});
  };

  const handleCallback = async (url = window.location.href) => {
    const tx = readJson(window.sessionStorage, txKey);
    window.sessionStorage.removeItem(txKey);
    if (!tx) {
      throw Object.assign(new Error('login state expired'), { error: 'login_state_expired' });
    }
    const as = await discover();
    let params;
    try {
      params = oauth.validateAuthResponse(as, client, new URL(url), tx.state);
    } catch (e) {
      // prompt=none 静默登录失败（会话过期 / 需要交互）时回退为交互式登录
      if (e instanceof oauth.AuthorizationResponseError && tx.prompt === 'none' && SILENT_LOGIN_ERRORS.includes(e.error)) {
        return login({ returnTo: tx.returnTo, tenantId: tx.tenantId });
      }
      throw e;
    }
    const requestOptionsWithDPoP = await tokenRequestOptions();
    const result = await withNonceRetry(async () =>
      oauth.processAuthorizationCodeResponse(
        as,
        client,
        await oauth.authorizationCodeGrantRequest(as, client, clientAuth, params, config.redirectUri, tx.codeVerifier, requestOptionsWithDPoP),
        { expectedNonce: tx.nonce, requireIdToken: true }
      )
    );
    saveTokens(result);
    // 第三方登录往返渠道可能超过 RELOGIN_GUARD_MS，从换到新令牌起算，否则新令牌仍 401 时会反复跳转
    if (isMember() && Date.now() - Number(window.sessionStorage.getItem(reloginKey) || 0) < THIRD_RELOGIN_MAX_MS) {
      window.sessionStorage.setItem(reloginKey, String(Date.now()));
    }
    if (tx.stepUp) {
      window.sessionStorage.setItem(stepUpKey, JSON.stringify({ action: tx.stepUp, returnedAt: Date.now() }));
    }
    return { returnTo: tx.returnTo || '/' };
  };

  let refreshing = null;
  const refresh = () => {
    if (!refreshing) {
      // 多标签页共享 localStorage，用锁串行化刷新，避免 refresh token 轮换后其它标签页拿旧值换票失败
      refreshing = withLock(`${tokenKey}:refresh`, async () => {
        const latest = readJson(window.localStorage, tokenKey);
        if (latest && latest.accessToken !== tokenSet?.accessToken && !isExpiring(latest)) {
          tokenSet = latest;
          return tokenSet;
        }
        if (!tokenSet?.refreshToken) {
          throw new Error('no refresh token');
        }
        const as = await discover();
        const requestOptionsWithDPoP = await tokenRequestOptions();
        try {
          const result = await withNonceRetry(async () =>
            oauth.processRefreshTokenResponse(
              as,
              client,
              await oauth.refreshTokenGrantRequest(as, client, clientAuth, tokenSet.refreshToken, requestOptionsWithDPoP)
            )
          );
          saveTokens(result);
          return tokenSet;
        } catch (e) {
          if (e instanceof oauth.ResponseBodyError && e.error === 'invalid_grant') {
            setTokenSet(null);
          }
          throw e;
        }
      }).finally(() => {
        refreshing = null;
      });
    }
    return refreshing;
  };

  const getAccessToken = async () => {
    if (!tokenSet) {
      return null;
    }
    if (!isExpiring(tokenSet)) {
      return tokenSet.accessToken;
    }
    if (!tokenSet.refreshToken) {
      return null;
    }
    try {
      return (await refresh()).accessToken;
    } catch (e) {
      return null;
    }
  };

  const isAuthenticated = () => !!tokenSet && (!isExpiring(tokenSet) || !!tokenSet.refreshToken);

  const getAuthHeaders = async ({ method = 'GET', url } = {}) => {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      return {};
    }
    if (tokenSet.tokenType === 'dpop') {
      const keyPair = await loadKeyPair(dpopKeyName);
      return {
        Authorization: `DPoP ${accessToken}`,
        DPoP: await createProof({ keyPair, method, url, accessToken })
      };
    }
    return { Authorization: `Bearer ${accessToken}` };
  };

  // 页面即将跳转，同一页面后续并发的 401 不再重复处理
  let unauthorizedHandled = false;

  /**
   * 401 统一跳转登录页，不把 JSON 报错留给用户：
   * - 首次：清令牌并重新发起登录（IdP 会话有效则静默换新令牌）
   * - 短时间内再次 401：说明换来的令牌仍无效，退出 IdP 会话后回到登录页，由用户重新登录；第三方登录的租户用户改为展示错误
   * - 登录流程页（回调 / 交互 / 第三方登录）自身的 401 不处理，避免打断正在进行的登录，仅屏蔽报错
   */
  const relogin = () => {
    if (unauthorizedHandled || isAuthFlowOrPublicAccountPath()) {
      return true;
    }
    unauthorizedHandled = true;
    const last = Number(window.sessionStorage.getItem(reloginKey) || 0);
    window.sessionStorage.setItem(reloginKey, String(Date.now()));
    if (Date.now() - last < RELOGIN_GUARD_MS) {
      // 租户用户身份没有密码可输，退出只会停在账号登录页，改为展示错误
      if (isMember()) {
        setAuthError({ action: 'unauthorized' });
        return true;
      }
      logout();
      return true;
    }
    setTokenSet(null);
    login();
    return true;
  };

  // 同一页面并发的提权响应只跳转一次
  let stepUpHandled = false;

  /**
   * 资源端要求提升验证或选租户：带对应参数重新授权。
   * 提权授权回来后 STEP_UP_GUARD_MS 内同一动作再次出现，说明重新授权也解决不了（如令牌缺少会话标识），
   * 停止跳转并交给 OidcAuthenticate 展示，避免无限跳转
   */
  const stepUp = (action, body) => {
    if (stepUpHandled || authError) {
      return;
    }
    const last = readJson(window.sessionStorage, stepUpKey);
    window.sessionStorage.removeItem(stepUpKey);
    if (last?.action === action && Date.now() - last.returnedAt < STEP_UP_GUARD_MS) {
      setAuthError({ action, message: body.msg || body.message });
      return;
    }
    stepUpHandled = true;
    login({ params: stepUpParams(action), stepUp: action });
  };

  /**
   * 按响应决定动作：401（HTTP 或 body.code）重新登录；40301 / 40302 / 40303 提权或选租户；其它交给调用方。
   * ignoreState: true 的请求自行处理 401（如候选人侧用自己的令牌鉴权），不跳登录；提权不受影响
   */
  const registerInterceptors = (interceptors, { onUnauthorized } = {}) => {
    interceptors.request.use(async requestConfig => {
      const url = new URL(requestConfig.url || '', new URL(requestConfig.baseURL || '', window.location.href)).toString();
      const headers = await getAuthHeaders({ method: requestConfig.method, url });
      Object.entries(headers).forEach(([key, value]) => {
        if (typeof requestConfig.headers?.set === 'function') {
          requestConfig.headers.set(key, value);
        } else {
          requestConfig.headers = Object.assign({}, requestConfig.headers, { [key]: value });
        }
      });
      return requestConfig;
    });
    interceptors.response.use(response => {
      const body = response.data || {};
      if (response.status === 401 || Number(body.code) === 401) {
        if (response.config?.ignoreState !== true && (onUnauthorized ? onUnauthorized(response) !== false : relogin())) {
          response.showError = false;
        }
        return response;
      }
      const action = isAuthFlowOrPublicAccountPath() ? null : resolveStepUp(body);
      if (action) {
        // 每次都关掉 toast：并发请求在跳转前返回时也不弹报错；卡住时由 OidcAuthenticate 展示
        response.showError = false;
        if (response.config) {
          response.config.showError = false;
        }
        stepUp(action, body);
      } else if (requestHadAuth(response.config) && response.status >= 200 && response.status < 300 && (body.code === undefined || body.code === null || body.code === '' || Number(body.code) === 0)) {
        // 带令牌的请求已成功，说明上次 401 后换到的令牌可用；清掉重登时间戳，避免权限保存等正常吊销被当成「新令牌仍无效」而退出登录
        window.sessionStorage.removeItem(reloginKey);
      }
      return response;
    });
  };

  const logout = async ({ returnTo } = {}) => {
    const idToken = tokenSet?.idToken;
    loggingOut = true;
    thirdLogin.clear();
    setTokenSet(null);
    if (config.dpop) {
      dpopHandle = null;
      await removeKeyPair(dpopKeyName);
    }
    const postLogoutRedirectUri = returnTo || config.postLogoutRedirectUri;
    const as = await discover().catch(() => null);
    if (!as?.end_session_endpoint) {
      window.location.assign(postLogoutRedirectUri);
      return;
    }
    const url = new URL(as.end_session_endpoint);
    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('post_logout_redirect_uri', postLogoutRedirectUri);
    if (idToken) {
      url.searchParams.set('id_token_hint', idToken);
    }
    window.location.assign(url.toString());
  };

  /** 回调失败「重新登录」：清本地令牌与未完成授权态，再强制进交互登录页 */
  const restartLogin = ({ returnTo = '/' } = {}) => {
    loggingOut = false;
    unauthorizedHandled = false;
    stepUpHandled = false;
    authError = null;
    setTokenSet(null);
    window.sessionStorage.removeItem(txKey);
    window.sessionStorage.removeItem(reloginKey);
    window.sessionStorage.removeItem(stepUpKey);
    return login({ returnTo, prompt: 'login' });
  };

  /** 以第三方渠道登录：记住渠道供过期后重新登录，北森签名（params）与绑定 token 只在本次会话内暂存 */
  const loginWithThirdLogin = ({ platform, tenantId, targetId, bindToken, params, returnTo }) => {
    thirdLogin.setChannel({ platform, tenantId, targetId });
    if (bindToken || params) {
      thirdLogin.setHandoff({ platform, tenantId, bindToken, params });
    } else {
      thirdLogin.clearHandoff();
    }
    loggingOut = false;
    authError = null;
    // 换身份登录，不能沿用旧身份的 refresh token
    setTokenSet(null);
    return login({ returnTo: returnTo || '/', tenantId, params: { login_provider: platform, login_target: targetId } });
  };

  /**
   * 第三方登录改为后台发起授权：同源时用 fetch 走到交互步骤，页面不跳转。
   * 登录服务不同源时仍整页跳转，返回 { type: 'redirected' }。
   */
  const beginThirdLogin = async ({ platform, tenantId, targetId, bindToken, params, returnTo }) => {
    thirdLogin.setChannel({ platform, tenantId, targetId });
    if (bindToken || params) {
      thirdLogin.setHandoff({ platform, tenantId, bindToken, params });
    } else {
      thirdLogin.clearHandoff();
    }
    loggingOut = false;
    authError = null;
    setTokenSet(null);
    if (!canFetchAuthorization()) {
      await login({ returnTo: returnTo || '/', tenantId, params: { login_provider: platform, login_target: targetId } });
      return { type: 'redirected' };
    }
    const step = await followAuthorization(
      await rememberAuthorization({ returnTo: returnTo || '/', tenantId, params: { login_provider: platform, login_target: targetId } })
    );
    if (step.type === 'interaction') {
      thirdLogin.setPending({ platform, tenantId, uid: step.uid });
    }
    return step;
  };

  /** 交互提交后继续授权。回调地址交给 handleCallback，仍需用户操作的步骤交回页面展示 */
  const continueAuthorization = redirectTo => followAuthorization(new URL(redirectTo, `${origin}/`).href);

  /** 未完成的登录原本要回到的页面 */
  const getPendingReturnTo = () => readJson(window.sessionStorage, txKey)?.returnTo || null;

  const switchTenant = (tenantId, { returnTo } = {}) => login({ prompt: 'none', tenantId, returnTo });

  const getClaims = () => (tokenSet?.accessToken ? decodeJwtPayload(tokenSet.accessToken) : null);

  /** 当前令牌是否为第三方登录的租户用户身份（没有平台账号） */
  const isMember = () => isMemberSubject(getClaims()?.sub);

  const getIdTokenClaims = () => (tokenSet?.idToken ? decodeJwtPayload(tokenSet.idToken) : null);

  const getTenantId = () => {
    const claims = getClaims();
    if (!claims) {
      return null;
    }
    const key = Object.keys(claims).find(name => name === 'tenant_id' || name.endsWith('/tenant_id'));
    return key ? claims[key] : null;
  };

  const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const oidcClientApi = {
    config,
    discover,
    login,
    restartLogin,
    loginWithThirdLogin,
    beginThirdLogin,
    continueAuthorization,
    canFetchAuthorization,
    thirdLogin,
    isMember,
    getPendingReturnTo,
    handleCallback,
    refresh,
    logout,
    switchTenant,
    getAccessToken,
    getAuthHeaders,
    registerInterceptors,
    isAuthenticated,
    getTokenSet: () => tokenSet,
    getAuthError: () => authError,
    getClaims,
    getIdTokenClaims,
    getTenantId,
    subscribe
  };
  registerOidcClient(oidcClientApi);
  return oidcClientApi;
};

export default createOidcClient;
