const STORAGE_KEY = 'kne-admin:join-invite';
const INVALID_KEY = 'kne-admin:join-invite-invalid';

const ACCOUNT_OR_OIDC_PATH_RE = /\/(account\/(login|register|forget|reset-password|modify)|oidc-callback|oidc-interaction)(\/|$)/;

const safeDecode = value => {
  if (!value) {
    return '';
  }
  try {
    return decodeURIComponent(value);
  } catch (e) {
    return value;
  }
};

const readJson = () => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const writeJson = value => {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch (e) {
    // ignore quota / private mode
  }
};

const currentLoc = () => (typeof window !== 'undefined' ? window.location : {});

const pathnameOf = loc => String(loc?.pathname || '');
const searchOf = loc => String(loc?.search || '');
const searchParamsOf = loc => new URLSearchParams(searchOf(loc).replace(/^\?/, ''));

const joinTenantPath = ({ invite, language } = {}) => {
  const next = new URLSearchParams();
  if (invite) {
    next.set('invite', invite);
  }
  if (language) {
    next.set('language', language);
  }
  const search = next.toString();
  return `/join-tenant${search ? `?${search}` : ''}`;
};

const parseRefererJoin = referer => {
  const decoded = safeDecode(referer);
  if (!decoded) {
    return null;
  }
  try {
    const url = decoded.startsWith('http://') || decoded.startsWith('https://') ? new URL(decoded) : new URL(decoded, 'https://join.invalid');
    if (!url.pathname.endsWith('/join-tenant')) {
      return null;
    }
    return {
      invite: url.searchParams.get('invite') || '',
      language: url.searchParams.get('language') || '',
      returnTo: `${url.pathname}${url.search}${url.hash}`
    };
  } catch (e) {
    return null;
  }
};

export const parseJoinInviteFromLocation = (loc = currentLoc()) => {
  const pathname = pathnameOf(loc);
  const params = searchParamsOf(loc);
  const invite = params.get('invite') || '';
  const language = params.get('language') || '';
  const scene = params.get('scene') || '';
  const refererJoin = parseRefererJoin(params.get('referer'));

  if (pathname.endsWith('/join-tenant') && invite) {
    return {
      invite,
      language,
      scene: 'join',
      returnTo: `${pathname}${searchOf(loc)}${loc.hash || ''}`
    };
  }

  if (refererJoin?.invite || invite || scene === 'join') {
    const nextInvite = invite || refererJoin?.invite || '';
    const nextLanguage = language || refererJoin?.language || '';
    if (!nextInvite && scene !== 'join') {
      return null;
    }
    return {
      invite: nextInvite,
      language: nextLanguage,
      scene: scene || 'join',
      returnTo: refererJoin?.returnTo || joinTenantPath({ invite: nextInvite, language: nextLanguage })
    };
  }

  return null;
};

const readInvalidInvite = () => {
  try {
    return window.sessionStorage.getItem(INVALID_KEY) || '';
  } catch (e) {
    return '';
  }
};

export const isJoinInviteInvalid = invite => {
  if (!invite || typeof window === 'undefined') {
    return false;
  }
  return readInvalidInvite() === invite;
};

export const readJoinInvite = () => {
  if (typeof window === 'undefined') {
    return null;
  }
  const stored = readJson();
  if (!stored || (!stored.invite && stored.scene !== 'join')) {
    return null;
  }
  if (stored.invite && isJoinInviteInvalid(stored.invite)) {
    return null;
  }
  return stored;
};

export const readJoinInviteReturnTo = () => {
  const stored = readJoinInvite();
  if (!stored) {
    return null;
  }
  if (stored.returnTo && String(stored.returnTo).includes('/join-tenant')) {
    return stored.returnTo;
  }
  if (stored.invite) {
    return joinTenantPath(stored);
  }
  return null;
};

export const persistJoinInviteFromLocation = (loc = currentLoc()) => {
  if (typeof window === 'undefined') {
    return readJoinInvite();
  }
  const parsed = parseJoinInviteFromLocation(loc);
  if (parsed?.invite && isJoinInviteInvalid(parsed.invite)) {
    return null;
  }
  if (parsed) {
    if (parsed.invite && readInvalidInvite() && parsed.invite !== readInvalidInvite()) {
      try {
        window.sessionStorage.removeItem(INVALID_KEY);
      } catch (e) {
        // ignore
      }
    }
    writeJson(parsed);
  }
  return readJoinInvite();
};

export const clearJoinInvite = () => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(INVALID_KEY);
  } catch (e) {
    // ignore
  }
};

export const invalidateJoinInvite = invite => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
    if (invite) {
      window.sessionStorage.setItem(INVALID_KEY, invite);
    }
  } catch (e) {
    // ignore
  }
};

export const mergeJoinInviteQuery = (query = {}) => {
  persistJoinInviteFromLocation();
  if (query.invite && isJoinInviteInvalid(query.invite)) {
    const next = Object.assign({}, query);
    delete next.invite;
    if (next.scene === 'join') {
      delete next.scene;
    }
    if (next.referer && String(next.referer).includes('/join-tenant')) {
      delete next.referer;
    }
    query = next;
  }
  const stored = readJoinInvite();
  if (!stored) {
    return query;
  }
  const next = Object.assign({}, query);
  if (!next.scene) {
    next.scene = stored.scene || 'join';
  }
  if (!next.invite && stored.invite) {
    next.invite = stored.invite;
  }
  if (!next.language && stored.language) {
    next.language = stored.language;
  }
  if (!next.referer) {
    const returnTo = readJoinInviteReturnTo();
    if (returnTo) {
      next.referer = returnTo;
    }
  }
  return next;
};

export const appendJoinInviteQuery = url => {
  if (!url) {
    return url;
  }
  const merged = mergeJoinInviteQuery();
  const hashIndex = url.indexOf('#');
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const queryIndex = withoutHash.indexOf('?');
  const path = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const params = new URLSearchParams(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '');
  Object.entries(merged).forEach(([key, value]) => {
    if (value && !params.get(key)) {
      params.set(key, value);
    }
  });
  const search = params.toString();
  return `${path}${search ? `?${search}` : ''}${hash}`;
};

const pathOfReturnTo = returnTo => {
  if (!returnTo) {
    return '';
  }
  try {
    if (returnTo.startsWith('http://') || returnTo.startsWith('https://')) {
      return new URL(returnTo).pathname;
    }
  } catch (e) {
    return String(returnTo);
  }
  return String(returnTo).split('?')[0].split('#')[0];
};

export const resolveJoinLoginReturnTo = returnTo => {
  persistJoinInviteFromLocation();
  const pending = readJoinInviteReturnTo();
  if (!pending) {
    return returnTo;
  }
  if (!returnTo || returnTo === '/') {
    return pending;
  }
  const path = pathOfReturnTo(returnTo);
  if (path === '/' || ACCOUNT_OR_OIDC_PATH_RE.test(path)) {
    return pending;
  }
  return returnTo;
};
