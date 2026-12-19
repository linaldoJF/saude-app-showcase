import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const ACCESS_TTL = 15 * 60 * 1000;
export const IDLE_TTL = 24 * 60 * 60 * 1000;
export const SESSION_TTL = 7 * IDLE_TTL;

const sessionCookies = {
  access: { name: 'saude_access', path: '/' },
  refresh: { name: 'saude_refresh', path: '/auth' },
};
const credentialFormat = /^[A-Za-z0-9_-]{43}$/;

function randomCredential() {
  return randomBytes(32).toString('base64url');
}

function hashCredential(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function createCredentials(now, createdAt = now, csrfToken = randomCredential()) {
  const access = randomCredential();
  const refresh = randomCredential();
  const expiry = Math.min(now.getTime() + IDLE_TTL, createdAt.getTime() + SESSION_TTL);
  return {
    access,
    refresh,
    data: {
      acessoHash: hashCredential(access),
      renovacaoHash: hashCredential(refresh),
      csrfToken,
      acessoExpiraEm: new Date(Math.min(now.getTime() + ACCESS_TTL, expiry)),
      expiraEm: new Date(expiry),
    },
  };
}

export function readCredential(req, kind) {
  const { name } = sessionCookies[kind];
  const cookies = (req.get('Cookie') || '').split(';');
  let value;

  for (const cookie of cookies) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    if (value !== undefined) return null;
    value = cookie.slice(separator + 1).trim();
  }

  return value && credentialFormat.test(value) ? hashCredential(value) : null;
}

export function matchesCsrf(req, expected) {
  const value = req.get('X-CSRF-Token');
  if (!value || !credentialFormat.test(value) || !credentialFormat.test(expected)) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

function cookieOptions(req, path) {
  return {
    path,
    httpOnly: true,
    secure: req.secure || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  };
}

export function setSessionCookies(req, res, credentials) {
  const { access, refresh, data } = credentials;
  const now = Date.now();
  res.cookie(sessionCookies.access.name, access, {
    ...cookieOptions(req, sessionCookies.access.path),
    maxAge: Math.max(0, data.acessoExpiraEm.getTime() - now),
  });
  res.cookie(sessionCookies.refresh.name, refresh, {
    ...cookieOptions(req, sessionCookies.refresh.path),
    maxAge: Math.max(0, data.expiraEm.getTime() - now),
  });
}

export function clearSessionCookies(req, res) {
  for (const { name, path } of Object.values(sessionCookies)) {
    res.clearCookie(name, cookieOptions(req, path));
  }
}
