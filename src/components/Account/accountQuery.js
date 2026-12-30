import { mergeJoinInviteQuery, persistJoinInviteFromLocation } from './joinInvite';

const LOCALE_STORAGE_KEY = 'X-User-Locale';
const ACCOUNT_LANGUAGES = ['zh-CN', 'en-US'];

const isAccountLanguage = value => ACCOUNT_LANGUAGES.includes(value);

export const readStoredLanguage = () => {
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isAccountLanguage(value) ? value : '';
  } catch (e) {
    return '';
  }
};

export const writeStoredLanguage = language => {
  if (!isAccountLanguage(language)) {
    return;
  }
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, language);
  } catch (e) {
    // ignore
  }
};

export const resolveAccountLanguage = searchParams => {
  const fromQuery = searchParams?.get?.('language');
  if (isAccountLanguage(fromQuery)) {
    return fromQuery;
  }
  return readStoredLanguage();
};

export const pickAccountQuery = searchParams => {
  persistJoinInviteFromLocation();
  const query = {};
  ['referer', 'scene', 'invite'].forEach(key => {
    const value = searchParams?.get?.(key);
    if (value) {
      query[key] = value;
    }
  });
  const language = resolveAccountLanguage(searchParams);
  if (language) {
    query.language = language;
  }
  return mergeJoinInviteQuery(query);
};

export const assignAccountLink = (url, searchParams) => appendAccountQuery(url, pickAccountQuery(searchParams));

export const appendAccountQuery = (url, query) => {
  if (!url) {
    return url;
  }
  const hashIndex = url.indexOf('#');
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const queryIndex = withoutHash.indexOf('?');
  const path = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const params = new URLSearchParams(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '');
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const search = params.toString();
  return `${path}${search ? `?${search}` : ''}${hash}`;
};
