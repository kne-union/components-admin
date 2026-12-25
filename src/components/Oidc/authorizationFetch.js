const MAX_HOPS = 8;

const fail = (message, error) => Object.assign(new Error(message), { error });

const sameOriginUrl = (value, base, origin) => {
  const url = new URL(value, base);
  if (url.origin !== origin) {
    throw fail('authorization left the current origin', 'authorization_cross_origin');
  }
  return url;
};

/** 授权恢复在切换账号时返回自动提交表单，fetch 不会执行其中的脚本 */
export const parseAutoSubmitForm = html => {
  const text = String(html || '');
  const form = text.match(/<form\b[^>]*>/i)?.[0];
  const action = form?.match(/\baction="([^"]*)"/i)?.[1];
  if (!action) {
    return null;
  }
  const fields = [...text.matchAll(/<input\b[^>]*>/gi)]
    .map(([tag]) => [tag.match(/\bname="([^"]*)"/i)?.[1], tag.match(/\bvalue="([^"]*)"/i)?.[1] || ''])
    .filter(([name]) => name);
  return { action, fields };
};

const readStep = async (response, origin) => {
  const url = sameOriginUrl(response.url, origin, origin);
  if (url.searchParams.get('error')) {
    throw fail(url.searchParams.get('error_description') || url.searchParams.get('error'), url.searchParams.get('error'));
  }
  if (url.pathname.endsWith('/oidc-callback')) {
    return { type: 'callback', url: url.href };
  }
  if (url.pathname.endsWith('/oidc-interaction')) {
    const uid = url.searchParams.get('uid');
    if (!uid) {
      throw fail(url.searchParams.get('error') || 'interaction expired', url.searchParams.get('error') || 'interaction_expired');
    }
    return { type: 'interaction', uid };
  }
  return { type: 'html', url, html: await response.text() };
};

/**
 * 用 fetch 走完授权跳转，页面本身不导航。
 * 结束时要么已经回到回调地址，要么停在需要用户操作的交互步骤。
 */
export const followAuthorization = async (startUrl, { origin = window.location.origin, fetchImpl = fetch } = {}) => {
  let next = sameOriginUrl(startUrl, origin, origin).href;
  let init = { credentials: 'include', redirect: 'follow', headers: { Accept: 'text/html' } };
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    const step = await readStep(await fetchImpl(next, init), origin);
    if (step.type !== 'html') {
      return step;
    }
    const form = parseAutoSubmitForm(step.html);
    if (!form) {
      throw fail('authorization stopped before callback', 'authorization_failed');
    }
    next = sameOriginUrl(form.action, step.url, origin).href;
    init = {
      method: 'POST',
      credentials: 'include',
      redirect: 'follow',
      headers: { Accept: 'text/html', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(form.fields).toString()
    };
  }
  throw fail('authorization redirected too many times', 'authorization_failed');
};
