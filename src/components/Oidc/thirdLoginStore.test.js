import createThirdLoginStore, { isShortThirdLoginRedirect, resolveReturnTo } from './thirdLoginStore';

const origin = window.location.origin;

describe('resolveReturnTo', () => {
  test.each([
    ['/', '/'],
    ['%2F', '/'],
    ['/client?tab=1#a', '/client?tab=1#a'],
    [`${origin}/client`, '/client'],
    [null, '/tenant'],
    ['https://evil.test/', '/tenant'],
    ['//evil.test/', '/tenant'],
    ['/\\evil.test', '/tenant'],
    ['javascript:alert(1)', '/tenant'],
    ['/third-login?platform=wecom', '/tenant'],
    ['/oidc-interaction?uid=1', '/tenant']
  ])('%s -> %s', (redirect, expected) => {
    expect(resolveReturnTo(redirect, '/tenant')).toBe(expected);
  });
});

describe('isShortThirdLoginRedirect', () => {
  test.each([
    ['A1B2C3', true],
    ['/oidc-interaction?uid=u1', false],
    ['%2Foidc-interaction%3Fuid%3Du1', false],
    ['/', false],
    ['', false]
  ])('%s -> %s', (redirect, expected) => {
    expect(isShortThirdLoginRedirect(redirect)).toBe(expected);
  });
});

describe('resolveUid', () => {
  const store = createThirdLoginStore('p');
  const target = { platform: 'wecom', tenantId: 't1' };
  beforeEach(() => window.sessionStorage.clear());

  test('prefers the uid in redirect', () => {
    store.setPending({ ...target, uid: 'stored' });
    expect(store.resolveUid({ ...target, redirect: '/oidc-interaction?uid=u1' })).toBe('u1');
    expect(store.resolveUid({ ...target, redirect: '%2Foidc-interaction%3Fuid%3Du1' })).toBe('u1');
  });

  test('falls back to the stored uid of the same channel only', () => {
    store.setPending({ ...target, uid: 'stored' });
    expect(store.resolveUid({ ...target, redirect: '/oidc-interaction' })).toBe('stored');
    expect(store.resolveUid({ platform: 'wecom', tenantId: 't2', redirect: '/' })).toBeNull();
  });
});
