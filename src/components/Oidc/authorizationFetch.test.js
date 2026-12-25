import { followAuthorization, parseAutoSubmitForm } from './authorizationFetch';

const origin = 'https://app.test';

const response = ({ url, html = '', status = 200 }) => ({
  url,
  status,
  text: async () => html,
  headers: { get: () => 'text/html' }
});

describe('parseAutoSubmitForm', () => {
  test('reads action and hidden fields', () => {
    const html =
      '<form method="post" action="/oidc/session/end/confirm"><input type="hidden" name="xsrf" value="a&amp;b"/><input type="hidden" value="yes" name="logout"/></form>';
    expect(parseAutoSubmitForm(html)).toEqual({
      action: '/oidc/session/end/confirm',
      fields: [
        ['xsrf', 'a&amp;b'],
        ['logout', 'yes']
      ]
    });
  });

  test('returns null when there is no form', () => {
    expect(parseAutoSubmitForm('<div>login</div>')).toBeNull();
  });
});

describe('followAuthorization', () => {
  test('stops on the callback url', async () => {
    const fetchImpl = jest.fn(async () => response({ url: `${origin}/oidc-callback?code=c1&state=s1` }));
    await expect(followAuthorization(`${origin}/oidc/auth`, { origin, fetchImpl })).resolves.toEqual({
      type: 'callback',
      url: `${origin}/oidc-callback?code=c1&state=s1`
    });
  });

  test('stops on an interaction that still needs the user', async () => {
    const fetchImpl = jest.fn(async () => response({ url: `${origin}/oidc-interaction?uid=u2` }));
    await expect(followAuthorization(`${origin}/oidc/auth/u1`, { origin, fetchImpl })).resolves.toEqual({ type: 'interaction', uid: 'u2' });
  });

  test('submits the account-switch form and continues', async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(
        response({
          url: `${origin}/oidc/auth/u1`,
          html: '<form action="/oidc/session/end/confirm"><input type="hidden" name="logout" value="yes"/></form>'
        })
      )
      .mockResolvedValueOnce(response({ url: `${origin}/oidc-callback?code=c1&state=s1` }));
    await expect(followAuthorization(`${origin}/oidc/auth/u1`, { origin, fetchImpl })).resolves.toMatchObject({ type: 'callback' });
    expect(fetchImpl.mock.calls[1][0]).toBe(`${origin}/oidc/session/end/confirm`);
    expect(fetchImpl.mock.calls[1][1]).toMatchObject({ method: 'POST', body: 'logout=yes' });
  });

  test('rejects a callback error and a cross-origin landing', async () => {
    const denied = jest.fn(async () => response({ url: `${origin}/oidc-callback?error=access_denied&state=s1` }));
    await expect(followAuthorization(`${origin}/oidc/auth`, { origin, fetchImpl: denied })).rejects.toMatchObject({ error: 'access_denied' });
    const crossed = jest.fn(async () => response({ url: 'https://other.test/oidc-callback?code=c1' }));
    await expect(followAuthorization(`${origin}/oidc/auth`, { origin, fetchImpl: crossed })).rejects.toMatchObject({
      error: 'authorization_cross_origin'
    });
  });
});
