import * as oauth from 'oauth4webapi';
import createOidcClient from './createOidcClient';

jest.mock('oauth4webapi', () => {
  class AuthorizationResponseError extends Error {
    constructor(error) {
      super(error);
      this.error = error;
    }
  }
  class ResponseBodyError extends Error {
    constructor(error) {
      super(error);
      this.error = error;
    }
  }
  return {
    __esModule: true,
    AuthorizationResponseError,
    ResponseBodyError,
    allowInsecureRequests: Symbol('allowInsecureRequests'),
    None: () => 'none',
    DPoP: jest.fn(),
    isDPoPNonceError: () => false,
    generateRandomCodeVerifier: () => 'verifier-1',
    generateRandomState: () => 'state-1',
    generateRandomNonce: () => 'nonce-1',
    calculatePKCECodeChallenge: async () => 'challenge-1',
    discoveryRequest: jest.fn(),
    processDiscoveryResponse: jest.fn(),
    validateAuthResponse: jest.fn(),
    authorizationCodeGrantRequest: jest.fn(),
    processAuthorizationCodeResponse: jest.fn(),
    refreshTokenGrantRequest: jest.fn(),
    processRefreshTokenResponse: jest.fn()
  };
});

const jwt = payload => `e30.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`;

// CRA 的 jest 配置开启了 resetMocks，mock 实现需在每个用例前重新设置
const setupOauthMocks = () => {
  oauth.discoveryRequest.mockImplementation(async () => ({}));
  oauth.processDiscoveryResponse.mockImplementation(async () => ({
    issuer: 'https://idp.test/oidc',
    authorization_endpoint: 'https://idp.test/oidc/auth',
    token_endpoint: 'https://idp.test/oidc/token',
    end_session_endpoint: 'https://idp.test/oidc/session/end'
  }));
  oauth.validateAuthResponse.mockImplementation((as, client, url, expectedState) => {
    const params = url.searchParams;
    if (params.get('error')) {
      throw new oauth.AuthorizationResponseError(params.get('error'));
    }
    if (params.get('state') !== expectedState) {
      throw new Error('unexpected state');
    }
    return params;
  });
  oauth.authorizationCodeGrantRequest.mockImplementation(async () => ({}));
  oauth.processAuthorizationCodeResponse.mockImplementation(async () => ({
    access_token: jwt({ sub: '1001', 'https://hr.example.com/tenant_id': 'tenant-2' }),
    token_type: 'Bearer',
    refresh_token: 'rt-1',
    id_token: 'id-token-1',
    expires_in: 600
  }));
  oauth.refreshTokenGrantRequest.mockImplementation(async () => ({}));
  oauth.processRefreshTokenResponse.mockImplementation(async () => ({
    access_token: 'at-2',
    token_type: 'Bearer',
    refresh_token: 'rt-2',
    expires_in: 600
  }));
};

const originalLocation = window.location;
const assign = jest.fn();

const setLocation = href => {
  const url = new URL(href);
  delete window.location;
  window.location = { href: url.href, origin: url.origin, pathname: url.pathname, search: url.search, hash: url.hash, assign };
};

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const createClient = options =>
  createOidcClient(Object.assign({ issuer: 'https://idp.test/oidc', clientId: 'hr-portal', resource: 'https://app.test/api' }, options));

describe('createOidcClient', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    assign.mockReset();
    setupOauthMocks();
    setLocation('https://app.test/dashboard?tab=1');
  });

  afterAll(() => {
    window.location = originalLocation;
  });

  test('requires clientId', () => {
    expect(() => createOidcClient({})).toThrow('clientId');
  });

  test('isolates token storage per clientId on the same origin', () => {
    const tokenSet = { accessToken: 'host-token', expiresAt: Math.floor(Date.now() / 1000) + 3600 };
    window.localStorage.setItem('kne-oidc:hr-portal:token', JSON.stringify(tokenSet));
    expect(createClient().getTokenSet()).toEqual(tokenSet);
    expect(createClient({ clientId: 'app-child' }).getTokenSet()).toBeNull();
    expect(createClient({ storageKey: 'custom' }).getTokenSet()).toBeNull();
  });

  test('login redirects to authorization endpoint with PKCE and tenant parameters', async () => {
    const client = createClient();
    client.login({ tenantId: 'tenant-2', prompt: 'none' });
    await flush();
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://idp.test/oidc/auth');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'hr-portal',
      redirect_uri: 'https://app.test/oidc-callback',
      response_type: 'code',
      scope: 'openid profile offline_access api',
      state: 'state-1',
      nonce: 'nonce-1',
      code_challenge: 'challenge-1',
      code_challenge_method: 'S256',
      resource: 'https://app.test/api',
      prompt: 'none',
      tenant_id: 'tenant-2'
    });
    expect(JSON.parse(window.sessionStorage.getItem('kne-oidc:hr-portal:tx'))).toMatchObject({
      state: 'state-1',
      codeVerifier: 'verifier-1',
      returnTo: '/dashboard?tab=1'
    });
  });

  test('unauthenticated join-tenant login goes to register and remembers the invite', async () => {
    setLocation('https://app.test/join-tenant?invite=AB12CD&language=zh-CN');
    const client = createClient();
    client.login();
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    const register = new URL(assign.mock.calls[0][0]);
    expect(register.pathname).toBe('/account/register');
    expect(register.searchParams.get('invite')).toBe('AB12CD');
    expect(register.searchParams.get('scene')).toBe('join');
    expect(JSON.parse(window.sessionStorage.getItem('kne-admin:join-invite'))).toMatchObject({
      invite: 'AB12CD',
      returnTo: '/join-tenant?invite=AB12CD&language=zh-CN'
    });
  });

  test('login returnTo falls back to the pending join-tenant page after account switching drops the query', async () => {
    setLocation('https://app.test/join-tenant?invite=AB12CD&language=zh-CN');
    const client = createClient();
    client.login();
    await flush();
    assign.mockReset();
    setLocation('https://app.test/account/login');
    client.login();
    await flush();
    expect(JSON.parse(window.sessionStorage.getItem('kne-oidc:hr-portal:tx'))).toMatchObject({
      returnTo: '/join-tenant?invite=AB12CD&language=zh-CN'
    });
  });

  test('login without returnTo stays on the current app page even if a join invite is still stored', async () => {
    window.sessionStorage.setItem(
      'kne-admin:join-invite',
      JSON.stringify({ invite: 'AB12CD', language: 'zh-CN', scene: 'join', returnTo: '/join-tenant?invite=AB12CD&language=zh-CN' })
    );
    setLocation('https://app.test/admin/tenant/1?tab=permission');
    const client = createClient();
    client.login();
    await flush();
    expect(JSON.parse(window.sessionStorage.getItem('kne-oidc:hr-portal:tx'))).toMatchObject({
      returnTo: '/admin/tenant/1?tab=permission'
    });
  });

  test('handleCallback exchanges code, stores tokens and exposes tenant claim', async () => {
    const client = createClient();
    client.login();
    await flush();
    setLocation('https://app.test/oidc-callback?code=abc&state=state-1');
    const result = await client.handleCallback();
    expect(result).toEqual({ returnTo: '/dashboard?tab=1' });
    expect(oauth.authorizationCodeGrantRequest.mock.calls[0][5]).toBe('verifier-1');
    expect(oauth.authorizationCodeGrantRequest.mock.calls[0][6].additionalParameters).toEqual({ resource: 'https://app.test/api' });
    expect(oauth.processAuthorizationCodeResponse.mock.calls[0][3]).toEqual({ expectedNonce: 'nonce-1', requireIdToken: true });
    expect(client.isAuthenticated()).toBe(true);
    expect(client.getTenantId()).toBe('tenant-2');
    const headers = await client.getAuthHeaders({ method: 'get', url: 'https://app.test/api/me' });
    expect(headers.Authorization).toMatch(/^Bearer /);
    expect(window.sessionStorage.getItem('kne-oidc:hr-portal:tx')).toBeNull();
  });

  test('silent login failure falls back to interactive login', async () => {
    const client = createClient();
    client.switchTenant('tenant-3');
    await flush();
    setLocation('https://app.test/oidc-callback?error=login_required&state=state-1');
    client.handleCallback();
    await flush();
    expect(assign).toHaveBeenCalledTimes(2);
    const url = new URL(assign.mock.calls[1][0]);
    expect(url.searchParams.get('prompt')).toBeNull();
    expect(url.searchParams.get('tenant_id')).toBe('tenant-3');
  });

  test('restartLogin clears local tokens and forces interactive login', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() + 60000 })
    );
    window.sessionStorage.setItem('kne-oidc:hr-portal:tx', JSON.stringify({ state: 'old' }));
    window.sessionStorage.setItem('kne-oidc:hr-portal:relogin-at', '1');
    const client = createClient();
    expect(client.isAuthenticated()).toBe(true);
    client.restartLogin({ returnTo: '/home' });
    await flush();
    expect(client.isAuthenticated()).toBe(false);
    expect(window.localStorage.getItem('kne-oidc:hr-portal:token')).toBeNull();
    expect(window.sessionStorage.getItem('kne-oidc:hr-portal:relogin-at')).toBeNull();
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.searchParams.get('prompt')).toBe('login');
    expect(JSON.parse(window.sessionStorage.getItem('kne-oidc:hr-portal:tx'))).toMatchObject({
      prompt: 'login',
      returnTo: '/home'
    });
  });

  test('refreshes expired access token once for concurrent callers', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() - 1000 })
    );
    const client = createClient();
    const [a, b] = await Promise.all([client.getAccessToken(), client.getAccessToken()]);
    expect(a).toBe('at-2');
    expect(b).toBe('at-2');
    expect(oauth.refreshTokenGrantRequest).toHaveBeenCalledTimes(1);
    expect(oauth.refreshTokenGrantRequest.mock.calls[0][3]).toBe('rt-1');
    expect(client.getTokenSet().refreshToken).toBe('rt-2');
  });

  test('invalid_grant on refresh clears tokens', async () => {
    oauth.processRefreshTokenResponse.mockImplementationOnce(async () => {
      throw new oauth.ResponseBodyError('invalid_grant');
    });
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() - 1000 })
    );
    const client = createClient();
    expect(await client.getAccessToken()).toBeNull();
    expect(client.isAuthenticated()).toBe(false);
    expect(window.localStorage.getItem('kne-oidc:hr-portal:token')).toBeNull();
  });

  test('interceptors inject bearer header and re-login once on 401', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    const config = await handlers.request({ url: '/user/getUserInfo', baseURL: '/api/v1', method: 'get', headers: {} });
    expect(config.headers.Authorization).toBe('Bearer at-1');

    const first = handlers.response({ status: 200, data: { code: 401 } });
    expect(first.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);

    // 同一页面并发的 401 不重复处理，也不展示 JSON 报错
    const second = handlers.response({ status: 401, data: {} });
    expect(second.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
  });

  test('appMfaRequired triggers app_mfa step-up login', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    const response = handlers.response({ status: 403, data: { code: 403, messageId: 'appMfaRequired', msg: '需要先完成应用级安全验证' } });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('acr_values')).toBe('app_mfa');
  });

  test('mfaRequired triggers tenant MFA login with tenant_id', async () => {
    // header.payload.sig — payload 含 tenant_id
    const payload = Buffer.from(JSON.stringify({ tenant_id: 'tenant-42' })).toString('base64url');
    const accessToken = `hdr.${payload}.sig`;
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken, tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    const response = handlers.response({ status: 403, data: { code: 403, messageId: 'mfaRequired', msg: '需要先完成租户级安全验证' } });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('tenant_id')).toBe('tenant-42');
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('acr_values')).toBeNull();
  });

  test('mfaRequired without tenant_id uses acr_values=tenant_mfa; debounce still suppresses toast', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-plain', tokenType: 'bearer', refreshToken: 'rt-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    const first = handlers.response({ status: 403, data: { code: 403, msg: '需要先完成租户级安全验证' } });
    expect(first.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('acr_values')).toBe('tenant_mfa');

    const second = handlers.response({ status: 403, data: { code: 403, msg: '需要先完成租户级安全验证' } });
    expect(second.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
  });

  const registerUnauthorizedHandler = () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', idToken: 'id-1', refreshToken: 'rt-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    return handlers.response;
  };

  test('401 right after a re-login logs out to the login page instead of showing the error', async () => {
    window.sessionStorage.setItem('kne-oidc:hr-portal:relogin-at', String(Date.now()));
    const onResponse = registerUnauthorizedHandler();
    const response = onResponse({ status: 401, data: {} });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).pathname).toBe('/oidc/session/end');
    expect(window.localStorage.getItem('kne-oidc:hr-portal:token')).toBeNull();
  });

  test('successful authed request clears the relogin guard so a later permission revoke can silent-login again', async () => {
    window.sessionStorage.setItem('kne-oidc:hr-portal:relogin-at', String(Date.now()));
    const onResponse = registerUnauthorizedHandler();
    onResponse({
      status: 200,
      data: { code: 0 },
      config: { headers: { Authorization: 'Bearer at-1' } }
    });
    expect(window.sessionStorage.getItem('kne-oidc:hr-portal:relogin-at')).toBeNull();
    const response = onResponse({ status: 401, data: {} });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).pathname).toBe('/oidc/auth');
    expect(window.localStorage.getItem('kne-oidc:hr-portal:token')).toBeNull();
  });

  describe('third login', () => {
    const memberToken = jwt({ sub: 'tenant-user:t1:u1', 'https://hr.example.com/tenant_id': 't1' });
    const channelKey = 'kne-oidc:hr-portal:third-login-channel';

    test('loginWithThirdLogin carries the channel and drops the previous identity', async () => {
      window.localStorage.setItem(
        'kne-oidc:hr-portal:token',
        JSON.stringify({ accessToken: 'old', refreshToken: 'rt-old', expiresAt: Date.now() + 600000 })
      );
      const client = createClient({ thirdLogin: true });
      client.loginWithThirdLogin({ platform: 'wecom', tenantId: 't1', targetId: 'x1', returnTo: '/' });
      await flush();
      const params = new URL(assign.mock.calls[0][0]).searchParams;
      expect(params.get('login_provider')).toBe('wecom');
      expect(params.get('tenant_id')).toBe('t1');
      expect(params.get('login_target')).toBe('x1');
      expect(client.getTokenSet()).toBeNull();
      expect(client.getPendingReturnTo()).toBe('/');
      expect(client.thirdLogin.getChannel()).toEqual({ platform: 'wecom', tenantId: 't1', targetId: 'x1' });
    });

    test('beisen signature and bind token never enter the authorization url or localStorage', async () => {
      const client = createClient({ thirdLogin: true });
      client.loginWithThirdLogin({
        platform: 'beisen',
        tenantId: 't1',
        bindToken: 'bind-1',
        params: { userId: '1', sign: 'secret-sign' },
        returnTo: '/'
      });
      await flush();
      expect(assign.mock.calls[0][0]).not.toMatch(/secret-sign|bind-1/);
      expect(JSON.stringify({ ...window.localStorage })).not.toMatch(/secret-sign|bind-1/);
      expect(client.thirdLogin.getHandoff({ platform: 'beisen', tenantId: 't1' }).params.sign).toBe('secret-sign');
      expect(client.thirdLogin.getHandoff({ platform: 'beisen', tenantId: 't2' })).toBeNull();
    });

    test('second 401 for a member shows the error instead of logging out', async () => {
      window.localStorage.setItem('kne-oidc:hr-portal:token', JSON.stringify({ accessToken: memberToken, expiresAt: Date.now() + 600000 }));
      window.sessionStorage.setItem('kne-oidc:hr-portal:relogin-at', String(Date.now()));
      const client = createClient({ thirdLogin: true });
      expect(client.isMember()).toBe(true);
      const interceptors = { request: { use: jest.fn() }, response: { use: jest.fn() } };
      client.registerInterceptors(interceptors);
      interceptors.response.use.mock.calls[0][0]({ status: 401, data: {} });
      await flush();
      expect(assign).not.toHaveBeenCalled();
      expect(client.getAuthError()).toEqual({ action: 'unauthorized' });
    });

    test('guard restarts when a slow third login returns', async () => {
      const client = createClient({ thirdLogin: true });
      client.loginWithThirdLogin({ platform: 'wecom', tenantId: 't1', returnTo: '/' });
      await flush();
      const old = Date.now() - 60 * 1000;
      window.sessionStorage.setItem('kne-oidc:hr-portal:relogin-at', String(old));
      oauth.processAuthorizationCodeResponse.mockImplementation(async () => ({ access_token: memberToken, token_type: 'Bearer', expires_in: 600 }));
      await expect(client.handleCallback('https://app.test/oidc-callback?code=abc&state=state-1')).resolves.toEqual({ returnTo: '/' });
      expect(Number(window.sessionStorage.getItem('kne-oidc:hr-portal:relogin-at'))).toBeGreaterThan(old);
    });

    test('beginThirdLogin follows authorization in the background when the issuer is same-origin', async () => {
      const fetchImpl = jest.fn(async () => ({
        url: 'https://app.test/oidc-interaction?uid=uid-1',
        text: async () => '',
        headers: { get: () => 'text/html' }
      }));
      const originalFetch = global.fetch;
      global.fetch = fetchImpl;
      oauth.processDiscoveryResponse.mockImplementation(async () => ({
        issuer: 'https://app.test/oidc',
        authorization_endpoint: 'https://app.test/oidc/auth',
        token_endpoint: 'https://app.test/oidc/token'
      }));
      try {
        const client = createClient({ thirdLogin: true, issuer: 'https://app.test/oidc' });
        await expect(client.beginThirdLogin({ platform: 'wecom', tenantId: 't1', returnTo: '/tenant' })).resolves.toEqual({
          type: 'interaction',
          uid: 'uid-1'
        });
        expect(assign).not.toHaveBeenCalled();
        expect(client.thirdLogin.resolveUid({ platform: 'wecom', tenantId: 't1' })).toBe('uid-1');
        expect(client.getPendingReturnTo()).toBe('/tenant');
        expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('login_provider')).toBe('wecom');
      } finally {
        global.fetch = originalFetch;
      }
    });

    test('logout forgets the channel', async () => {
      window.localStorage.setItem(channelKey, JSON.stringify({ platform: 'wecom', tenantId: 't1' }));
      await createClient({ thirdLogin: true }).logout();
      expect(window.localStorage.getItem(channelKey)).toBeNull();
    });
  });

  test('401 on the oidc callback page neither re-logins nor shows the error', async () => {
    setLocation('https://app.test/oidc-callback?code=abc');
    const onResponse = registerUnauthorizedHandler();
    const response = onResponse({ status: 401, data: {} });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).not.toHaveBeenCalled();
  });

  test('ignoreState requests handle 401 themselves without re-login', async () => {
    const onResponse = registerUnauthorizedHandler();
    const response = onResponse({ status: 401, data: { code: 401 }, config: { ignoreState: true } });
    expect(response.showError).toBeUndefined();
    await flush();
    expect(assign).not.toHaveBeenCalled();
  });

  test('action codes drive step-up regardless of message text', async () => {
    const onResponse = registerUnauthorizedHandler();
    const response = onResponse({ status: 403, data: { code: 40301, msg: 'Complete app verification first, please' } });
    expect(response.showError).toBe(false);
    await flush();
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('acr_values')).toBe('app_mfa');
    expect(JSON.parse(window.sessionStorage.getItem('kne-oidc:hr-portal:tx')).stepUp).toBe('appMfa');
  });

  test('40303 re-authorizes with acr_values=tenant_select', async () => {
    const onResponse = registerUnauthorizedHandler();
    onResponse({ status: 403, data: { code: 40303, msg: '请先选择租户' } });
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).searchParams.get('acr_values')).toBe('tenant_select');
  });

  test('plain 403 only reports the error without redirecting', async () => {
    const onResponse = registerUnauthorizedHandler();
    const response = onResponse({ status: 403, data: { code: 403, msg: '缺少权限' } });
    expect(response.showError).toBeUndefined();
    await flush();
    expect(assign).not.toHaveBeenCalled();
  });

  test('same step-up right after returning from it stops redirecting and exposes the error', async () => {
    registerUnauthorizedHandler()({ status: 403, data: { code: 40301, msg: '需要先完成应用级安全验证' } });
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);

    setLocation('https://app.test/oidc-callback?code=abc&state=state-1');
    await createClient().handleCallback();

    setLocation('https://app.test/dashboard?tab=1');
    const client = createClient();
    const listener = jest.fn();
    client.subscribe(listener);
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    const response = handlers.response({ status: 403, data: { code: 40301, msg: '需要先完成应用级安全验证' } });
    expect(response.showError).toBe(false);
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(client.getAuthError()).toEqual({ action: 'appMfa', message: '需要先完成应用级安全验证' });
    expect(listener).toHaveBeenCalled();

    // 另一种动作仍正常跳转
    const other = createClient();
    const otherHandlers = {};
    other.registerInterceptors({
      request: { use: fn => (otherHandlers.request = fn) },
      response: { use: fn => (otherHandlers.response = fn) }
    });
    otherHandlers.response({ status: 403, data: { code: 40303 } });
    await flush();
    expect(assign).toHaveBeenCalledTimes(2);
  });

  test('restartLogin clears the step-up error', async () => {
    window.sessionStorage.setItem('kne-oidc:hr-portal:step-up', JSON.stringify({ action: 'appMfa', returnedAt: Date.now() }));
    const client = createClient();
    const handlers = {};
    client.registerInterceptors({
      request: { use: fn => (handlers.request = fn) },
      response: { use: fn => (handlers.response = fn) }
    });
    handlers.response({ status: 403, data: { code: 40301 } });
    expect(client.getAuthError()).toMatchObject({ action: 'appMfa' });
    client.restartLogin({ returnTo: '/dashboard' });
    await flush();
    expect(client.getAuthError()).toBeNull();
    expect(window.sessionStorage.getItem('kne-oidc:hr-portal:step-up')).toBeNull();
  });

  test('logout clears tokens and redirects to end_session', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', idToken: 'id-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    await client.logout();
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://idp.test/oidc/session/end');
    expect(url.searchParams.get('id_token_hint')).toBe('id-1');
    expect(url.searchParams.get('post_logout_redirect_uri')).toBe('https://app.test/');
    expect(window.localStorage.getItem('kne-oidc:hr-portal:token')).toBeNull();
  });

  test('logout is not overridden by login triggered from token cleared', async () => {
    window.localStorage.setItem(
      'kne-oidc:hr-portal:token',
      JSON.stringify({ accessToken: 'at-1', tokenType: 'bearer', idToken: 'id-1', expiresAt: Date.now() + 600000 })
    );
    const client = createClient();
    client.subscribe(() => {
      if (!client.isAuthenticated()) {
        client.login();
      }
    });
    await client.logout();
    await flush();
    expect(assign).toHaveBeenCalledTimes(1);
    expect(new URL(assign.mock.calls[0][0]).pathname).toBe('/oidc/session/end');
  });
});
