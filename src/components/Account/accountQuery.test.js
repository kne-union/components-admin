import { assignAccountLink } from './accountQuery';

describe('assignAccountLink', () => {
  test('keeps the join-tenant referer on the login link', () => {
    const referer = '/join-tenant?invite=AB12CD&language=zh-CN';
    const current = new URLSearchParams({
      scene: 'join',
      language: 'zh-CN',
      invite: 'AB12CD',
      referer
    });
    const loginUrl = `/account/login?scene=join&language=zh-CN&invite=AB12CD&referer=${encodeURIComponent(referer)}`;
    const target = new URL(assignAccountLink(loginUrl, current), 'https://app.test');
    expect(target.pathname).toBe('/account/login');
    expect(target.searchParams.get('referer')).toBe(referer);
    expect(target.searchParams.getAll('referer')).toEqual([referer]);
    expect(target.searchParams.get('scene')).toBe('join');
    expect(target.searchParams.get('invite')).toBe('AB12CD');
    expect(target.searchParams.get('language')).toBe('zh-CN');
  });
});
