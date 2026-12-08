import { verifyAccessRequest } from './access.js';
import { renderDashboardHtml } from './dashboard.js';
import { fetchActiveVisitors, fetchDashboardReport, RANGES } from './umami.js';

const SECURITY_HEADERS = {
  'cache-control': 'private, no-store',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
};

const HTML_HEADERS = {
  ...SECURITY_HEADERS,
  'content-type': 'text/html; charset=UTF-8',
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
};

const JSON_HEADERS = {
  ...SECURITY_HEADERS,
  'content-type': 'application/json; charset=UTF-8',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export default {
  async fetch(request, env, _ctx, fetcher = fetch) {
    const url = new URL(request.url);

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (url.pathname === '/health') {
      return jsonResponse({ ok: true });
    }

    const auth = await verifyAccessRequest(request, env, fetcher);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    if (url.pathname === '/' || url.pathname === '') {
      const html = renderDashboardHtml({
        siteName: env.SITE_NAME,
        siteDomain: env.SITE_DOMAIN,
        viewerEmail: auth.email,
      });
      return new Response(html, { status: 200, headers: HTML_HEADERS });
    }

    if (url.pathname === '/api/active') {
      try {
        const result = await fetchActiveVisitors(env, fetcher);
        return jsonResponse(result, 200);
      } catch (err) {
        console.error(JSON.stringify({ event: 'umami_active_failed', message: err.message }));
        return jsonResponse({ error: err.message || 'Unable to load active visitors.' }, 502);
      }
    }

    if (url.pathname === '/api/report') {
      const rawRange = url.searchParams.get('range') || '7d';
      const range = rawRange in RANGES ? rawRange : '7d';
      try {
        const report = await fetchDashboardReport(env, range, Date.now(), fetcher);
        return jsonResponse(report, 200);
      } catch (err) {
        console.error(JSON.stringify({ event: 'umami_report_failed', range, message: err.message }));
        return jsonResponse({ error: err.message || 'Unable to load Umami report.' }, 502);
      }
    }

    return jsonResponse({ error: 'Not found.' }, 404);
  },
};
