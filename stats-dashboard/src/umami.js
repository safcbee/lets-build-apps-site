/* Umami REST API client for Let's Build Apps HQ private dashboard.
 * Supports both self-hosted Umami Open Source (username/password JWT login
 * against /api/auth/login) and Umami Cloud API keys.
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const TOKEN_TTL_MS = 12 * HOUR_MS;

let cachedLogin = null;

export function clearUmamiTokenCache() {
  cachedLogin = null;
}

export const RANGES = {
  today: { label: 'Today', unit: 'hour' },
  '24h': { label: 'Last 24 hours', unit: 'hour' },
  '7d': { label: 'Last 7 days', unit: 'day' },
  '30d': { label: 'Last 30 days', unit: 'day' },
  '90d': { label: 'Last 90 days', unit: 'day' },
  year: { label: 'This year', unit: 'month' },
};

export function resolveWindow(rangeKey, now = Date.now()) {
  const key = rangeKey in RANGES ? rangeKey : '7d';
  const nowDate = new Date(now);
  let startAt;
  const endAt = now;

  if (key === 'today') {
    const startOfDay = new Date(nowDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    startAt = startOfDay.getTime();
  } else if (key === '24h') {
    startAt = now - 24 * HOUR_MS;
  } else if (key === '7d') {
    startAt = now - 7 * DAY_MS;
  } else if (key === '30d') {
    startAt = now - 30 * DAY_MS;
  } else if (key === '90d') {
    startAt = now - 90 * DAY_MS;
  } else {
    const startOfYear = new Date(Date.UTC(nowDate.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
    startAt = startOfYear.getTime();
  }

  return {
    key,
    label: RANGES[key].label,
    unit: RANGES[key].unit,
    startAt,
    endAt,
  };
}

function normaliseMetricNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object' && typeof value.value === 'number') return value.value;
  return 0;
}

function normaliseMetricPrev(value) {
  if (value && typeof value === 'object' && typeof value.prev === 'number') return value.prev;
  return null;
}

function normaliseStats(raw) {
  const pageviews = normaliseMetricNumber(raw?.pageviews);
  const visitors = normaliseMetricNumber(raw?.visitors);
  const visits = normaliseMetricNumber(raw?.visits);
  const bounces = normaliseMetricNumber(raw?.bounces);
  const totaltime = normaliseMetricNumber(raw?.totaltime);

  const prev = raw?.comparison || {};
  const prevPageviews = normaliseMetricPrev(raw?.pageviews) ?? normaliseMetricNumber(prev.pageviews);
  const prevVisitors = normaliseMetricPrev(raw?.visitors) ?? normaliseMetricNumber(prev.visitors);
  const prevVisits = normaliseMetricPrev(raw?.visits) ?? normaliseMetricNumber(prev.visits);
  const prevBounces = normaliseMetricPrev(raw?.bounces) ?? normaliseMetricNumber(prev.bounces);
  const prevTotaltime = normaliseMetricPrev(raw?.totaltime) ?? normaliseMetricNumber(prev.totaltime);

  const bounceRate = visits > 0 ? Math.min(100, Math.round((bounces / visits) * 1000) / 10) : 0;
  const prevBounceRate = prevVisits > 0 ? Math.min(100, Math.round((prevBounces / prevVisits) * 1000) / 10) : 0;
  const avgDurationSec = visits > 0 ? Math.round(totaltime / visits) : 0;
  const prevAvgDurationSec = prevVisits > 0 ? Math.round(prevTotaltime / prevVisits) : 0;
  const viewsPerVisit = visits > 0 ? Math.round((pageviews / visits) * 100) / 100 : 0;

  return {
    pageviews: { value: pageviews, prev: prevPageviews },
    visitors: { value: visitors, prev: prevVisitors },
    visits: { value: visits, prev: prevVisits },
    bounces: { value: bounces, prev: prevBounces },
    bounceRate: { value: bounceRate, prev: prevBounceRate },
    avgDurationSec: { value: avgDurationSec, prev: prevAvgDurationSec },
    viewsPerVisit,
  };
}

function normaliseRows(rows, limit = 15) {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((item) => ({
      name: String(item?.x ?? item?.value ?? item?.propertyValue ?? item?.name ?? '').trim() || '(direct)',
      count: Number(item?.y ?? item?.total ?? item?.count ?? 0) || 0,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

async function getBearerToken(env, base, fetcher, forceRefresh = false) {
  const staticKey = String(env.UMAMI_API_KEY || '').trim();
  if (staticKey) return { token: staticKey, isStatic: true };

  const username = String(env.UMAMI_USERNAME || '').trim();
  const password = String(env.UMAMI_PASSWORD || '').trim();
  if (!username || !password) {
    throw new Error('Umami API credentials are not configured.');
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedLogin &&
    cachedLogin.base === base &&
    cachedLogin.username === username &&
    now - cachedLogin.fetchedAt < TOKEN_TTL_MS
  ) {
    return { token: cachedLogin.token, isStatic: false };
  }

  const res = await fetcher(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Umami auth/login returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const token = String(data?.token || '').trim();
  if (!token) throw new Error('Umami auth/login returned no token');
  cachedLogin = { base, username, token, fetchedAt: now };
  return { token, isStatic: false };
}

async function umamiGet(env, endpoint, query = {}, fetcher = fetch) {
  const websiteId = String(env.UMAMI_WEBSITE_ID || '').trim();
  const base = String(env.UMAMI_API_BASE || 'https://api.umami.is/v1').replace(/\/+$/, '');
  if (!websiteId) {
    throw new Error('UMAMI_WEBSITE_ID is not configured.');
  }

  const url = new URL(`${base}/websites/${encodeURIComponent(websiteId)}/${endpoint}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }

  const runRequest = async (forceRefresh) => {
    const { token, isStatic } = await getBearerToken(env, base, fetcher, forceRefresh);
    const headers = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    if (isStatic) headers['x-umami-api-key'] = token;
    return fetcher(url.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(12_000),
    });
  };

  let response = await runRequest(false);
  if (response.status === 401 && !env.UMAMI_API_KEY) {
    response = await runRequest(true);
  }

  if (!response.ok) {
    throw new Error(`Umami API ${endpoint} returned HTTP ${response.status}`);
  }
  return response.json();
}

export async function fetchActiveVisitors(env, fetcher = fetch) {
  const data = await umamiGet(env, 'active', {}, fetcher);
  const count = Number(data?.visitors ?? data?.x ?? (Array.isArray(data) ? data[0]?.x : 0) ?? 0);
  return { active: Number.isFinite(count) ? count : 0, fetchedAt: new Date().toISOString() };
}

export async function fetchDashboardReport(env, rangeKey = '7d', now = Date.now(), fetcher = fetch) {
  const win = resolveWindow(rangeKey, now);
  const timezone = env.DEFAULT_TIMEZONE || 'Europe/London';
  const baseQuery = { startAt: win.startAt, endAt: win.endAt };
  const warnings = [];

  const optional = async (label, endpoint, query, fallback = []) => {
    try {
      return await umamiGet(env, endpoint, query, fetcher);
    } catch (err) {
      warnings.push(`${label}: ${err.message}`);
      return fallback;
    }
  };

  /* Core summary + timeseries (fail loud only if auth/core Umami API itself fails) */
  const [rawStats, rawSeries, rawActive] = await Promise.all([
    umamiGet(env, 'stats', baseQuery, fetcher),
    umamiGet(env, 'pageviews', { ...baseQuery, unit: win.unit, timezone }, fetcher),
    optional('active', 'active', {}, { visitors: 0 }),
  ]);

  /* Dimensions & rich custom events (13 lightweight parallel calls — well within 50/15s limit) */
  const [
    paths,
    referrers,
    countries,
    devices,
    browsers,
    osList,
    events,
    utmSources,
    utmCampaigns,
    appStoreApps,
    appStorePlacements,
    guidesClicked,
    testflightApps,
    socialNetworks,
  ] = await Promise.all([
    optional('pages', 'metrics', { ...baseQuery, type: 'path', limit: 20 }),
    optional('referrers', 'metrics', { ...baseQuery, type: 'referrer', limit: 15 }),
    optional('countries', 'metrics', { ...baseQuery, type: 'country', limit: 20 }),
    optional('devices', 'metrics', { ...baseQuery, type: 'device', limit: 8 }),
    optional('browsers', 'metrics', { ...baseQuery, type: 'browser', limit: 10 }),
    optional('os', 'metrics', { ...baseQuery, type: 'os', limit: 10 }),
    optional('events', 'metrics', { ...baseQuery, type: 'event', limit: 20 }),
    optional('utm_source', 'metrics', { ...baseQuery, type: 'utmSource', limit: 10 }),
    optional('utm_campaign', 'metrics', { ...baseQuery, type: 'utmCampaign', limit: 10 }),
    optional('app_store_apps', 'event-data/values', { ...baseQuery, event: 'app_store_click', propertyName: 'app' }),
    optional('app_store_placements', 'event-data/values', { ...baseQuery, event: 'app_store_click', propertyName: 'placement' }),
    optional('guide_clicks', 'event-data/values', { ...baseQuery, event: 'guide_click', propertyName: 'guide' }),
    optional('testflight_clicks', 'event-data/values', { ...baseQuery, event: 'testflight_click', propertyName: 'app' }),
    optional('social_clicks', 'event-data/values', { ...baseQuery, event: 'social_click', propertyName: 'network' }),
  ]);

  const stats = normaliseStats(rawStats);
  const eventRows = normaliseRows(events, 20);
  const appStoreClicksTotal = eventRows.find((e) => e.name === 'app_store_click')?.count ?? 0;
  const conversionRate =
    stats.visitors.value > 0
      ? Math.round((appStoreClicksTotal / stats.visitors.value) * 1000) / 10
      : 0;

  const activeCount = Number(rawActive?.visitors ?? rawActive?.x ?? 0) || 0;

  return {
    site: {
      name: env.SITE_NAME || 'Let’s Build Apps HQ',
      domain: env.SITE_DOMAIN || 'letsbuildappshq.com',
      timezone,
    },
    window: win,
    fetchedAt: new Date(now).toISOString(),
    active: activeCount,
    stats: {
      ...stats,
      appStoreClicks: { value: appStoreClicksTotal },
      conversionRate: { value: conversionRate },
    },
    series: {
      pageviews: Array.isArray(rawSeries?.pageviews) ? rawSeries.pageviews : [],
      sessions: Array.isArray(rawSeries?.sessions) ? rawSeries.sessions : [],
    },
    breakdowns: {
      pages: normaliseRows(paths, 15),
      referrers: normaliseRows(referrers, 12),
      countries: normaliseRows(countries, 15),
      devices: normaliseRows(devices, 6),
      browsers: normaliseRows(browsers, 8),
      os: normaliseRows(osList, 8),
      events: eventRows,
      utmSources: normaliseRows(utmSources, 8),
      utmCampaigns: normaliseRows(utmCampaigns, 8),
      appStoreByApp: normaliseRows(appStoreApps, 12),
      appStoreByPlacement: normaliseRows(appStorePlacements, 10),
      guides: normaliseRows(guidesClicked, 10),
      testflight: normaliseRows(testflightApps, 10),
      social: normaliseRows(socialNetworks, 6),
    },
    warnings,
  };
}
