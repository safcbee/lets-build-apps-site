import assert from 'node:assert/strict';
import test from 'node:test';
import { clearJwksCache } from '../stats-dashboard/src/access.js';
import { clearUmamiTokenCache } from '../stats-dashboard/src/umami.js';
import worker from '../stats-dashboard/src/worker.js';

function b64url(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function makeSignedJwt({ keyPair, kid = 'test-key-1', payload }) {
  const header = { alg: 'RS256', typ: 'JWT', kid };
  const headB64 = b64url(JSON.stringify(header));
  const payB64 = b64url(JSON.stringify(payload));
  const data = new TextEncoder().encode(`${headB64}.${payB64}`);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyPair.privateKey, data);
  return `${headB64}.${payB64}.${b64url(sig)}`;
}

async function createTestKeys() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const publicJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return { keyPair, publicJwk: { ...publicJwk, kid: 'test-key-1', use: 'sig', alg: 'RS256' } };
}

const BASE_ENV = {
  SITE_NAME: 'Let’s Build Apps HQ',
  SITE_DOMAIN: 'letsbuildappshq.com',
  UMAMI_WEBSITE_ID: '855207c2-2ad0-4507-94b5-82669766a37c',
  UMAMI_API_BASE: 'https://api.umami.is/v1',
  UMAMI_API_KEY: 'synthetic-umami-secret-value',
  ACCESS_TEAM_DOMAIN: 'letsbuild-test.cloudflareaccess.com',
  ACCESS_AUD: 'aud-test-12345',
  ALLOWED_EMAILS: 'owner@example.com',
};

test('stats worker fails closed when Access is unconfigured or token is missing/expired/wrong-aud/wrong-email', async () => {
  clearJwksCache();
  const { keyPair, publicJwk } = await createTestKeys();
  const jwksFetcher = async (url) => {
    assert.equal(url, 'https://letsbuild-test.cloudflareaccess.com/cdn-cgi/access/certs');
    return new Response(JSON.stringify({ keys: [publicJwk] }), { status: 200 });
  };

  /* Unconfigured Access -> 503 */
  const unconfigured = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/'),
    { ...BASE_ENV, ACCESS_TEAM_DOMAIN: '', ACCESS_AUD: '' },
    {},
    jwksFetcher,
  );
  assert.equal(unconfigured.status, 503);

  /* Missing JWT -> 401 */
  const noJwt = await worker.fetch(new Request('https://stats.letsbuildappshq.com/api/report'), BASE_ENV, {}, jwksFetcher);
  assert.equal(noJwt.status, 401);

  /* Expired JWT -> 401 */
  const now = Math.floor(Date.now() / 1000);
  const expiredToken = await makeSignedJwt({
    keyPair,
    payload: { aud: ['aud-test-12345'], iss: 'https://letsbuild-test.cloudflareaccess.com', exp: now - 10, email: 'owner@example.com' },
  });
  const expiredRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/', { headers: { 'CF-Access-Jwt-Assertion': expiredToken } }),
    BASE_ENV,
    {},
    jwksFetcher,
  );
  assert.equal(expiredRes.status, 401);

  /* Wrong audience -> 403 */
  const wrongAudToken = await makeSignedJwt({
    keyPair,
    payload: { aud: ['other-aud'], iss: 'https://letsbuild-test.cloudflareaccess.com', exp: now + 300, email: 'owner@example.com' },
  });
  const wrongAudRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/', { headers: { 'CF-Access-Jwt-Assertion': wrongAudToken } }),
    BASE_ENV,
    {},
    jwksFetcher,
  );
  assert.equal(wrongAudRes.status, 403);

  /* Valid signature but non-owner email -> 403 */
  const outsiderToken = await makeSignedJwt({
    keyPair,
    payload: { aud: ['aud-test-12345'], iss: 'https://letsbuild-test.cloudflareaccess.com', exp: now + 300, email: 'other@example.com' },
  });
  const outsiderRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/', { headers: { 'CF-Access-Jwt-Assertion': outsiderToken } }),
    BASE_ENV,
    {},
    jwksFetcher,
  );
  assert.equal(outsiderRes.status, 403);

  /* POST rejected -> 405 */
  const postRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/', { method: 'POST' }),
    BASE_ENV,
    {},
    jwksFetcher,
  );
  assert.equal(postRes.status, 405);
});

test('stats worker verifies valid Access JWT, renders hardened HTML without secrets, and aggregates Umami report', async () => {
  clearJwksCache();
  const { keyPair, publicJwk } = await createTestKeys();
  const now = Math.floor(Date.now() / 1000);
  const validToken = await makeSignedJwt({
    keyPair,
    payload: { aud: ['aud-test-12345'], iss: 'https://letsbuild-test.cloudflareaccess.com', exp: now + 300, email: 'owner@example.com' },
  });

  const seenAuth = [];
  const mockFetch = async (url, init = {}) => {
    if (url.endsWith('/cdn-cgi/access/certs')) {
      return new Response(JSON.stringify({ keys: [publicJwk] }), { status: 200 });
    }
    seenAuth.push(init.headers?.Authorization);
    const parsed = new URL(url);
    if (parsed.pathname.endsWith('/stats')) {
      return Response.json({
        pageviews: { value: 420, prev: 300 },
        visitors: { value: 160, prev: 120 },
        visits: { value: 200, prev: 150 },
        bounces: { value: 70, prev: 60 },
        totaltime: { value: 18400, prev: 12000 },
      });
    }
    if (parsed.pathname.endsWith('/pageviews')) {
      return Response.json({
        pageviews: [{ x: '2026-12-07 00:00:00', y: 120 }, { x: '2026-12-08 00:00:00', y: 300 }],
        sessions: [{ x: '2026-12-07 00:00:00', y: 55 }, { x: '2026-12-08 00:00:00', y: 145 }],
      });
    }
    if (parsed.pathname.endsWith('/active')) {
      return Response.json({ visitors: 3 });
    }
    if (parsed.pathname.endsWith('/metrics')) {
      const type = parsed.searchParams.get('type');
      if (type === 'event') return Response.json([{ x: 'app_store_click', y: 24 }, { x: 'scroll_depth', y: 95 }]);
      if (type === 'path') return Response.json([{ x: '/', y: 210 }, { x: '/perfect-coffee/', y: 90 }]);
      if (type === 'country') return Response.json([{ x: 'GB', y: 140 }, { x: 'US', y: 20 }]);
      return Response.json([]);
    }
    if (parsed.pathname.endsWith('/event-data/values')) {
      const ev = parsed.searchParams.get('event');
      const prop = parsed.searchParams.get('propertyName');
      if (ev === 'app_store_click' && prop === 'app') {
        return Response.json([{ value: 'better-coffee', total: 14 }, { value: 'my-world', total: 10 }]);
      }
      if (ev === 'app_store_click' && prop === 'placement') {
        return Response.json([{ value: 'spotlight', total: 16 }, { value: 'guide', total: 8 }]);
      }
      /* Simulate one optional breakdown failing to confirm graceful degradation */
      if (ev === 'social_click') return new Response('Not found', { status: 404 });
      return Response.json([]);
    }
    return new Response('Not found', { status: 404 });
  };

  /* 1. Dashboard HTML */
  const htmlRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/', { headers: { 'CF-Access-Jwt-Assertion': validToken } }),
    BASE_ENV,
    {},
    mockFetch,
  );
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get('cache-control'), 'private, no-store');
  assert.equal(htmlRes.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(htmlRes.headers.get('x-frame-options'), 'DENY');
  const html = await htmlRes.text();
  assert.match(html, /Studio Analytics/);
  assert.match(html, /owner@example\.com/);
  assert.doesNotMatch(html, /synthetic-umami-secret-value/);

  /* 2. Report API */
  const reportRes = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/api/report?range=7d', {
      headers: { 'CF-Access-Jwt-Assertion': validToken },
    }),
    BASE_ENV,
    {},
    mockFetch,
  );
  assert.equal(reportRes.status, 200);
  const report = await reportRes.json();
  assert.equal(report.active, 3);
  assert.equal(report.stats.visitors.value, 160);
  assert.equal(report.stats.pageviews.value, 420);
  assert.equal(report.stats.appStoreClicks.value, 24);
  assert.equal(report.stats.conversionRate.value, 15);
  assert.equal(report.stats.bounceRate.value, 35);
  assert.equal(report.stats.avgDurationSec.value, 92);
  assert.deepEqual(report.breakdowns.appStoreByApp, [
    { name: 'better-coffee', count: 14 },
    { name: 'my-world', count: 10 },
  ]);
  assert.equal(report.warnings.length, 1);
  assert.ok(seenAuth.every((h) => h === 'Bearer synthetic-umami-secret-value'));
  assert.doesNotMatch(JSON.stringify(report), /synthetic-umami-secret-value/);
});

test('stats worker authenticates with self-hosted Umami via /api/auth/login and refreshes on 401', async () => {
  clearJwksCache();
  clearUmamiTokenCache();
  const { keyPair, publicJwk } = await createTestKeys();
  const now = Math.floor(Date.now() / 1000);
  const validToken = await makeSignedJwt({
    keyPair,
    payload: { aud: ['aud-test-12345'], iss: 'https://letsbuild-test.cloudflareaccess.com', exp: now + 300, email: 'owner@example.com' },
  });

  let loginCount = 0;
  let activeAttempts = 0;
  const selfHostedEnv = {
    ...BASE_ENV,
    UMAMI_API_BASE: 'https://metrics.letsbuildappshq.com/api',
    UMAMI_API_KEY: '',
    UMAMI_USERNAME: 'stats-reader',
    UMAMI_PASSWORD: 'synthetic-reader-password',
  };

  const mockFetch = async (url, init = {}) => {
    if (url.endsWith('/cdn-cgi/access/certs')) {
      return new Response(JSON.stringify({ keys: [publicJwk] }), { status: 200 });
    }
    if (url === 'https://metrics.letsbuildappshq.com/api/auth/login') {
      loginCount++;
      const body = JSON.parse(init.body);
      assert.equal(body.username, 'stats-reader');
      assert.equal(body.password, 'synthetic-reader-password');
      return Response.json({ token: `jwt-token-${loginCount}` });
    }
    if (url.endsWith('/active')) {
      activeAttempts++;
      if (activeAttempts === 1) return new Response('Unauthorized', { status: 401 });
      assert.equal(init.headers?.Authorization, 'Bearer jwt-token-2');
      return Response.json({ visitors: 7 });
    }
    return new Response('Not found', { status: 404 });
  };

  const res = await worker.fetch(
    new Request('https://stats.letsbuildappshq.com/api/active', {
      headers: { 'CF-Access-Jwt-Assertion': validToken },
    }),
    selfHostedEnv,
    {},
    mockFetch,
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.active, 7);
  assert.equal(loginCount, 2);
});
