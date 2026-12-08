/* Fail-closed Cloudflare Access JWT verifier using Web Crypto (RS256).
 * Every request in production MUST carry a valid CF-Access-Jwt-Assertion header
 * signed by the configured Cloudflare Access team JWKS and matching ACCESS_AUD.
 */

const JWKS_TTL_MS = 10 * 60 * 1000;
let jwksCache = null;

function base64UrlToUint8Array(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeJwtPart(segment) {
  const bytes = base64UrlToUint8Array(segment);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function normaliseTeamOrigin(teamDomain) {
  const cleaned = String(teamDomain || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (!cleaned) return '';
  return cleaned.includes('.') ? `https://${cleaned}` : `https://${cleaned}.cloudflareaccess.com`;
}

async function fetchJwks(teamOrigin, fetcher) {
  const now = Date.now();
  if (jwksCache && jwksCache.origin === teamOrigin && now - jwksCache.fetchedAt < JWKS_TTL_MS) {
    return jwksCache.keys;
  }
  const response = await fetcher(`${teamOrigin}/cdn-cgi/access/certs`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('Unable to fetch Cloudflare Access certs');
  const data = await response.json();
  const keys = Array.isArray(data?.keys) ? data.keys : [];
  if (!keys.length) throw new Error('Cloudflare Access JWKS is empty');
  jwksCache = { origin: teamOrigin, fetchedAt: now, keys };
  return keys;
}

export function clearJwksCache() {
  jwksCache = null;
}

export function isLocalDevBypass(request, env) {
  if (env.ALLOW_LOCAL_DEV !== 'true') return false;
  try {
    const { hostname } = new URL(request.url);
    return hostname === '127.0.0.1' || hostname === 'localhost';
  } catch {
    return false;
  }
}

export async function verifyAccessRequest(request, env, fetcher = fetch) {
  if (isLocalDevBypass(request, env)) {
    return { ok: true, email: 'local-dev@localhost', mode: 'local-dev' };
  }

  const teamOrigin = normaliseTeamOrigin(env.ACCESS_TEAM_DOMAIN);
  const expectedAud = String(env.ACCESS_AUD || '').trim();
  if (!teamOrigin || !expectedAud) {
    return { ok: false, status: 503, error: 'Cloudflare Access verification is not configured.' };
  }

  const token =
    request.headers.get('cf-access-jwt-assertion') ||
    request.headers.get('CF-Access-Jwt-Assertion') ||
    '';
  if (!token) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Invalid access token.' };
  }

  let header;
  let payload;
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    return { ok: false, status: 401, error: 'Malformed access token.' };
  }

  if (header?.alg !== 'RS256' || !header?.kid) {
    return { ok: false, status: 401, error: 'Unsupported access token signature.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: 'Access token expired.' };
  }
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 60) {
    return { ok: false, status: 401, error: 'Access token not yet valid.' };
  }

  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.includes(expectedAud)) {
    return { ok: false, status: 403, error: 'Access token audience mismatch.' };
  }

  if (payload.iss && String(payload.iss).replace(/\/+$/, '') !== teamOrigin) {
    return { ok: false, status: 403, error: 'Access token issuer mismatch.' };
  }

  let keys;
  try {
    keys = await fetchJwks(teamOrigin, fetcher);
  } catch {
    return { ok: false, status: 503, error: 'Access certificate verification unavailable.' };
  }

  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    clearJwksCache();
    try {
      keys = await fetchJwks(teamOrigin, fetcher);
      jwk = keys.find((k) => k.kid === header.kid);
    } catch {
      return { ok: false, status: 503, error: 'Access certificate refresh failed.' };
    }
  }
  if (!jwk) {
    return { ok: false, status: 401, error: 'Unknown signing key.' };
  }

  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = base64UrlToUint8Array(parts[2]);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signingInput);
    if (!valid) {
      return { ok: false, status: 401, error: 'Invalid access token signature.' };
    }
  } catch {
    return { ok: false, status: 401, error: 'Access signature check failed.' };
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const allowedList = String(env.ALLOWED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowedList.length > 0 && (!email || !allowedList.includes(email))) {
    return { ok: false, status: 403, error: 'Owner account required.' };
  }

  return { ok: true, email: email || 'authenticated', mode: 'cloudflare-access' };
}
