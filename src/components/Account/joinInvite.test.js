import { appendJoinInviteQuery, clearJoinInvite, invalidateJoinInvite, mergeJoinInviteQuery, persistJoinInviteFromLocation, readJoinInviteReturnTo, resolveJoinLoginReturnTo } from './joinInvite';
import { assignAccountLink, pickAccountQuery } from './accountQuery';

describe('joinInvite', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  test('keeps invite when switching from register to login after the query is dropped', () => {
    persistJoinInviteFromLocation({
      pathname: '/account/register',
      search: '?scene=join&invite=AB12CD&language=zh-CN&referer=%2Fjoin-tenant%3Finvite%3DAB12CD%26language%3Dzh-CN'
    });
    window.history.replaceState({}, '', '/account/login');
    expect(readJoinInviteReturnTo()).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
    expect(pickAccountQuery(new URLSearchParams())).toMatchObject({
      scene: 'join',
      invite: 'AB12CD',
      language: 'zh-CN',
      referer: '/join-tenant?invite=AB12CD&language=zh-CN'
    });
    const target = new URL(assignAccountLink('/account/login', new URLSearchParams()), 'https://app.test');
    expect(target.searchParams.get('invite')).toBe('AB12CD');
    expect(target.searchParams.get('referer')).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
  });

  test('appends stored invite onto a bare register url', () => {
    persistJoinInviteFromLocation({
      pathname: '/join-tenant',
      search: '?invite=AB12CD&language=en-US'
    });
    expect(appendJoinInviteQuery('/account/register')).toBe(
      '/account/register?scene=join&invite=AB12CD&language=en-US&referer=%2Fjoin-tenant%3Finvite%3DAB12CD%26language%3Den-US'
    );
  });

  test('uses pending join-tenant as login returnTo when the requested target is home or an account page', () => {
    persistJoinInviteFromLocation({
      pathname: '/join-tenant',
      search: '?invite=AB12CD&language=zh-CN'
    });
    expect(resolveJoinLoginReturnTo()).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
    expect(resolveJoinLoginReturnTo('/')).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
    expect(resolveJoinLoginReturnTo('/account/login')).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
    expect(resolveJoinLoginReturnTo('/join-tenant?invite=AB12CD&language=zh-CN')).toBe('/join-tenant?invite=AB12CD&language=zh-CN');
    expect(resolveJoinLoginReturnTo('/admin/tenant')).toBe('/admin/tenant');
  });

  test('does not treat a normal login visit as a join invite', () => {
    expect(mergeJoinInviteQuery({})).toEqual({});
    expect(resolveJoinLoginReturnTo('/')).toBe('/');
    clearJoinInvite();
  });

  test('stops restoring an expired invite so login is not sent back to join-tenant', () => {
    persistJoinInviteFromLocation({
      pathname: '/join-tenant',
      search: '?invite=AB12CD&language=zh-CN'
    });
    invalidateJoinInvite('AB12CD');
    persistJoinInviteFromLocation({
      pathname: '/join-tenant',
      search: '?invite=AB12CD&language=zh-CN'
    });
    expect(readJoinInviteReturnTo()).toBeNull();
    expect(resolveJoinLoginReturnTo('/')).toBe('/');
    expect(pickAccountQuery(new URLSearchParams('invite=AB12CD&scene=join&referer=%2Fjoin-tenant%3Finvite%3DAB12CD'))).toEqual({});
    persistJoinInviteFromLocation({
      pathname: '/join-tenant',
      search: '?invite=NEW456&language=zh-CN'
    });
    expect(readJoinInviteReturnTo()).toBe('/join-tenant?invite=NEW456&language=zh-CN');
  });
});
