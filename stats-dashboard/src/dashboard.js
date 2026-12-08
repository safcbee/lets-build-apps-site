/* Self-contained Dark Nightfall (with Light toggle) Private Analytics Dashboard UI.
 * Zero external CDN dependencies — served directly from Cloudflare's edge.
 */

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderDashboardHtml({ siteName, siteDomain, viewerEmail }) {
  const safeName = escapeHtml(siteName || 'Let’s Build Apps HQ');
  const safeDomain = escapeHtml(siteDomain || 'letsbuildappshq.com');
  const safeEmail = escapeHtml(viewerEmail || 'owner');

  return `<!doctype html>
<html lang="en-GB" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#080a0f">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <title>Studio Analytics — ${safeName}</title>
  <style>
    :root {
      --bg: #07090e;
      --bg-grad-1: rgba(232, 155, 60, 0.11);
      --bg-grad-2: rgba(52, 211, 153, 0.08);
      --surface: rgba(16, 21, 31, 0.84);
      --surface-solid: #10151f;
      --surface-2: rgba(25, 32, 47, 0.72);
      --surface-hover: rgba(255, 255, 255, 0.055);
      --ink: #f5f2eb;
      --muted: #9aa3b2;
      --muted-2: #6f7887;
      --line: rgba(255, 255, 255, 0.085);
      --line-strong: rgba(255, 255, 255, 0.16);
      --accent: #e89b3c;
      --accent-soft: rgba(232, 155, 60, 0.16);
      --emerald: #34d399;
      --emerald-soft: rgba(52, 211, 153, 0.15);
      --rose: #f87171;
      --rose-soft: rgba(248, 113, 113, 0.15);
      --sky: #38bdf8;
      --violet: #a78bfa;
      --shadow: 0 22px 54px rgba(0, 0, 0, 0.42);
      --radius: 20px;
      --radius-sm: 12px;
      --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", system-ui, sans-serif;
      --editorial: "New York", "Iowan Old Style", Georgia, serif;
      --mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace;
    }

    html[data-theme="light"] {
      --bg: #f4f5f7;
      --bg-grad-1: rgba(232, 155, 60, 0.08);
      --bg-grad-2: rgba(16, 185, 129, 0.06);
      --surface: rgba(255, 255, 255, 0.92);
      --surface-solid: #ffffff;
      --surface-2: rgba(241, 243, 247, 0.9);
      --surface-hover: rgba(15, 23, 42, 0.04);
      --ink: #111827;
      --muted: #525d70;
      --muted-2: #7b8698;
      --line: rgba(15, 23, 42, 0.08);
      --line-strong: rgba(15, 23, 42, 0.15);
      --accent: #c97a19;
      --accent-soft: rgba(201, 122, 25, 0.12);
      --emerald: #059669;
      --emerald-soft: rgba(5, 150, 105, 0.12);
      --rose: #dc2626;
      --rose-soft: rgba(220, 38, 38, 0.11);
      --sky: #0284c7;
      --violet: #7c3aed;
      --shadow: 0 12px 32px rgba(15, 23, 42, 0.07);
    }

    * { box-sizing: border-box; }
    html { color-scheme: dark; -webkit-font-smoothing: antialiased; }
    html[data-theme="light"] { color-scheme: light; }

    body {
      margin: 0;
      min-height: 100vh;
      font-family: var(--sans);
      color: var(--ink);
      background:
        radial-gradient(900px 500px at 12% -10%, var(--bg-grad-1), transparent 65%),
        radial-gradient(760px 460px at 88% 0%, var(--bg-grad-2), transparent 60%),
        var(--bg);
      line-height: 1.45;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      background: color-mix(in srgb, var(--bg) 78%, transparent);
      border-bottom: 1px solid var(--line);
    }

    .topbar-inner {
      max-width: 1320px;
      margin: 0 auto;
      padding: 14px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 18px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .mark {
      width: 34px;
      height: 34px;
      border-radius: 11px;
      background: linear-gradient(145deg, rgba(232,155,60,0.22), rgba(52,211,153,0.12));
      border: 1px solid var(--line-strong);
      display: grid;
      grid-template-columns: repeat(2, 6px);
      place-content: center;
      gap: 4px;
    }

    .mark i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: block;
    }
    .mark i:nth-child(1) { background: #e89b3c; }
    .mark i:nth-child(2) { background: #34d399; }
    .mark i:nth-child(3) { background: #f0764a; }
    .mark i:nth-child(4) { background: #38bdf8; }

    .brand-title {
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .brand-sub {
      font-size: 0.76rem;
      color: var(--muted);
      font-family: var(--mono);
    }

    .badge-private {
      font-size: 0.68rem;
      font-family: var(--mono);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--emerald-soft);
      border: 1px solid color-mix(in srgb, var(--emerald) 30%, transparent);
      color: var(--emerald);
      font-size: 0.8rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--emerald);
      box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7);
      animation: pulse 2.2s infinite;
    }

    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.55); }
      70% { box-shadow: 0 0 0 8px rgba(52, 211, 153, 0); }
      100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
    }

    .segmented {
      display: inline-flex;
      padding: 3px;
      border-radius: 12px;
      background: var(--surface-2);
      border: 1px solid var(--line);
      gap: 2px;
    }

    .segmented button {
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 6px 11px;
      border-radius: 9px;
      cursor: pointer;
      transition: background 0.16s ease, color 0.16s ease;
    }

    .segmented button:hover { color: var(--ink); }
    .segmented button.active {
      background: var(--surface-solid);
      color: var(--ink);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
    }

    .icon-btn {
      border: 1px solid var(--line);
      background: var(--surface-2);
      color: var(--ink);
      font: inherit;
      font-size: 0.82rem;
      font-weight: 600;
      padding: 7px 11px;
      border-radius: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: border-color 0.16s ease, background 0.16s ease;
    }
    .icon-btn:hover { border-color: var(--line-strong); background: var(--surface-hover); }

    .container {
      max-width: 1320px;
      margin: 0 auto;
      padding: 24px 20px 56px;
    }

    .hero-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
    }

    .hero-head h1 {
      margin: 0;
      font-size: clamp(1.45rem, 2.6vw, 2.05rem);
      font-weight: 760;
      letter-spacing: -0.03em;
    }

    .hero-head h1 em {
      font-family: var(--editorial);
      font-style: italic;
      font-weight: 500;
      color: var(--accent);
    }

    .meta-line {
      font-size: 0.8rem;
      color: var(--muted);
      font-family: var(--mono);
    }

    .banner {
      display: none;
      margin-bottom: 18px;
      padding: 13px 16px;
      border-radius: var(--radius-sm);
      border: 1px solid color-mix(in srgb, var(--rose) 35%, transparent);
      background: var(--rose-soft);
      color: var(--ink);
      font-size: 0.88rem;
    }
    .banner.visible { display: block; }
    .banner.info {
      border-color: color-mix(in srgb, var(--accent) 35%, transparent);
      background: var(--accent-soft);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }

    @media (max-width: 1120px) { .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 620px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 18px 20px;
      box-shadow: var(--shadow);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
    }

    .kpi-card {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
      position: relative;
      overflow: hidden;
    }

    .kpi-card.highlight {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--line));
      background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 13%, var(--surface-solid)), var(--surface));
    }

    .kpi-label {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--muted);
      letter-spacing: 0.01em;
    }

    .kpi-val {
      font-size: clamp(1.55rem, 2.2vw, 2.05rem);
      font-weight: 760;
      letter-spacing: -0.035em;
      font-variant-numeric: tabular-nums;
      line-height: 1.08;
    }

    .kpi-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 0.74rem;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }

    .delta {
      font-family: var(--mono);
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .delta.up { background: var(--emerald-soft); color: var(--emerald); }
    .delta.down { background: var(--rose-soft); color: var(--rose); }
    .delta.flat { background: var(--surface-2); color: var(--muted); }

    .chart-card { margin-bottom: 18px; }

    .card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .card-title {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .card-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }

    .legend {
      display: inline-flex;
      gap: 14px;
      font-size: 0.78rem;
      color: var(--muted);
    }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .swatch { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

    .chart-wrap {
      position: relative;
      width: 100%;
      height: 250px;
    }

    .chart-wrap svg {
      width: 100%;
      height: 100%;
      display: block;
      overflow: visible;
    }

    .chart-tooltip {
      position: absolute;
      pointer-events: none;
      opacity: 0;
      transform: translate(-50%, -108%);
      background: var(--surface-solid);
      border: 1px solid var(--line-strong);
      border-radius: 12px;
      padding: 9px 12px;
      font-size: 0.78rem;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
      transition: opacity 0.12s ease;
      white-space: nowrap;
      z-index: 5;
      font-variant-numeric: tabular-nums;
    }

    .chart-tooltip.visible { opacity: 1; }
    .chart-tooltip strong { display: block; margin-bottom: 4px; font-family: var(--mono); font-size: 0.73rem; color: var(--muted); }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 16px;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 16px;
    }

    @media (max-width: 980px) {
      .grid-2, .grid-3 { grid-template-columns: 1fr; }
    }

    .tabs {
      display: inline-flex;
      gap: 4px;
      padding: 3px;
      border-radius: 10px;
      background: var(--surface-2);
      border: 1px solid var(--line);
    }

    .tabs button {
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 0.75rem;
      font-weight: 650;
      padding: 4px 9px;
      border-radius: 7px;
      cursor: pointer;
    }

    .tabs button.active {
      background: var(--surface-solid);
      color: var(--ink);
    }

    .rows {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .row-item {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 11px;
      border-radius: 10px;
      overflow: hidden;
      font-size: 0.85rem;
      background: color-mix(in srgb, var(--surface-2) 48%, transparent);
    }

    .row-bar {
      position: absolute;
      inset: 0 auto 0 0;
      border-radius: 10px;
      opacity: 0.18;
      pointer-events: none;
      transition: width 0.35s ease;
    }

    .row-label {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 560;
    }

    .app-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      flex: 0 0 9px;
    }

    .row-val {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: baseline;
      gap: 8px;
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      flex-shrink: 0;
    }

    .row-pct {
      font-size: 0.73rem;
      font-family: var(--mono);
      color: var(--muted);
      font-weight: 500;
    }

    .seg-bar {
      display: flex;
      height: 10px;
      border-radius: 999px;
      overflow: hidden;
      background: var(--surface-2);
      margin-bottom: 14px;
      gap: 2px;
    }

    .seg-bar span { height: 100%; display: block; border-radius: 999px; }

    .event-chips {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 10px;
    }

    .event-chip {
      padding: 11px 13px;
      border-radius: 13px;
      background: var(--surface-2);
      border: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .event-chip small { font-family: var(--mono); font-size: 0.72rem; color: var(--muted); }
    .event-chip strong { font-size: 1.25rem; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }

    .empty {
      padding: 26px 14px;
      text-align: center;
      color: var(--muted);
      font-size: 0.85rem;
      border: 1px dashed var(--line);
      border-radius: 12px;
    }

    .footer {
      margin-top: 28px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 10px;
      font-size: 0.76rem;
      color: var(--muted-2);
      font-family: var(--mono);
    }

    .loading { opacity: 0.55; transition: opacity 0.2s ease; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <div>
          <div class="brand-title">${safeName} <span class="badge-private">Private</span></div>
          <div class="brand-sub">${safeDomain} · Self-hosted Umami · ${safeEmail}</div>
        </div>
      </div>

      <div class="controls">
        <div class="live-pill" id="live-pill" title="Active visitors in the last 5 minutes">
          <span class="pulse-dot" aria-hidden="true"></span>
          <span id="live-count">— online</span>
        </div>

        <div class="segmented" id="range-picker" role="group" aria-label="Time range">
          <button type="button" data-range="today">Today</button>
          <button type="button" data-range="24h">24h</button>
          <button type="button" data-range="7d" class="active">7d</button>
          <button type="button" data-range="30d">30d</button>
          <button type="button" data-range="90d">90d</button>
          <button type="button" data-range="year">Year</button>
        </div>

        <button type="button" class="icon-btn" id="refresh-btn" title="Refresh data">↻ Refresh</button>
        <button type="button" class="icon-btn" id="theme-btn" title="Toggle light or dark theme">☾ Night</button>
      </div>
    </div>
  </header>

  <main class="container" id="app-main">
    <div class="hero-head">
      <h1>Website pulse &amp; <em>App Store conversions.</em></h1>
      <div class="meta-line" id="updated-line">Loading live metrics…</div>
    </div>

    <div class="banner" id="status-banner" role="alert"></div>

    <section class="kpi-grid" aria-label="Key metrics">
      <article class="card kpi-card">
        <div class="kpi-label">Unique visitors</div>
        <div class="kpi-val" id="kpi-visitors">—</div>
        <div class="kpi-foot"><span id="kpi-visitors-sub">vs previous period</span><span class="delta flat" id="kpi-visitors-delta">—</span></div>
      </article>

      <article class="card kpi-card">
        <div class="kpi-label">Page views</div>
        <div class="kpi-val" id="kpi-pageviews">—</div>
        <div class="kpi-foot"><span id="kpi-vpv">— views / visit</span><span class="delta flat" id="kpi-pageviews-delta">—</span></div>
      </article>

      <article class="card kpi-card highlight">
        <div class="kpi-label">App Store clicks</div>
        <div class="kpi-val" id="kpi-store">—</div>
        <div class="kpi-foot"><span id="kpi-ctr">—% visitor CTR</span><span class="delta up" id="kpi-store-tag">Conversion</span></div>
      </article>

      <article class="card kpi-card">
        <div class="kpi-label">Visits</div>
        <div class="kpi-val" id="kpi-visits">—</div>
        <div class="kpi-foot"><span>total sessions</span><span class="delta flat" id="kpi-visits-delta">—</span></div>
      </article>

      <article class="card kpi-card">
        <div class="kpi-label">Bounce rate</div>
        <div class="kpi-val" id="kpi-bounce">—</div>
        <div class="kpi-foot"><span>single-page visits</span><span class="delta flat" id="kpi-bounce-delta">—</span></div>
      </article>

      <article class="card kpi-card">
        <div class="kpi-label">Avg. visit time</div>
        <div class="kpi-val" id="kpi-duration">—</div>
        <div class="kpi-foot"><span>active session</span><span class="delta flat" id="kpi-duration-delta">—</span></div>
      </article>
    </section>

    <section class="card chart-card">
      <div class="card-head">
        <div>
          <h2 class="card-title">Traffic over time</h2>
          <div class="card-sub" id="chart-sub">Page views and unique sessions (Europe/London)</div>
        </div>
        <div class="legend">
          <span><i class="swatch" style="background:var(--accent)"></i>Page views</span>
          <span><i class="swatch" style="background:var(--emerald)"></i>Sessions</span>
        </div>
      </div>
      <div class="chart-wrap" id="chart-wrap">
        <div class="chart-tooltip" id="chart-tooltip"></div>
      </div>
    </section>

    <section class="grid-2">
      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">App Store clicks by app</h2>
            <div class="card-sub">Which apps visitors click through to download</div>
          </div>
        </div>
        <div id="panel-store-apps"></div>
      </article>

      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Where clicks convert</h2>
            <div class="card-sub">App Store clicks by page placement</div>
          </div>
        </div>
        <div id="panel-store-placements"></div>
      </article>
    </section>

    <section class="grid-2">
      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Content &amp; interest</h2>
            <div class="card-sub">Pages, UK SEO guides and TestFlight demand</div>
          </div>
          <div class="tabs" data-tabs="content">
            <button type="button" data-tab="pages" class="active">Pages</button>
            <button type="button" data-tab="guides">Guides</button>
            <button type="button" data-tab="testflight">TestFlight</button>
          </div>
        </div>
        <div id="panel-content"></div>
      </article>

      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Acquisition &amp; social</h2>
            <div class="card-sub">Referrers, UTM campaigns and social clicks</div>
          </div>
          <div class="tabs" data-tabs="acquisition">
            <button type="button" data-tab="referrers" class="active">Referrers</button>
            <button type="button" data-tab="utm">Campaigns</button>
            <button type="button" data-tab="social">Social</button>
          </div>
        </div>
        <div id="panel-acquisition"></div>
      </article>
    </section>

    <section class="grid-2">
      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Countries</h2>
            <div class="card-sub">Approximate visitor regions (cookieless)</div>
          </div>
        </div>
        <div id="panel-countries"></div>
      </article>

      <article class="card">
        <div class="card-head">
          <div>
            <h2 class="card-title">Devices &amp; platforms</h2>
            <div class="card-sub">Mobile vs desktop and Apple platform share</div>
          </div>
          <div class="tabs" data-tabs="tech">
            <button type="button" data-tab="devices" class="active">Devices</button>
            <button type="button" data-tab="os">OS</button>
            <button type="button" data-tab="browsers">Browsers</button>
          </div>
        </div>
        <div id="panel-tech"></div>
      </article>
    </section>

    <section class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">Custom events overview</h2>
          <div class="card-sub">All tracked interactions from analytics.js</div>
        </div>
      </div>
      <div id="panel-events"></div>
    </section>

    <footer class="footer">
      <span>Protected by Cloudflare Access · Cookieless Self-hosted Umami</span>
      <span id="footer-meta">Europe/London</span>
    </footer>
  </main>

  <script>
    (() => {
      const APP_META = {
        'better-coffee': { label: 'Better Coffee', colour: '#dc7b41' },
        'perfect-coffee': { label: 'Better Coffee', colour: '#dc7b41' },
        'better-pictures': { label: 'Better Pictures', colour: '#e89b3c' },
        'better-pics': { label: 'Better Pictures', colour: '#e89b3c' },
        'my-world': { label: 'My World', colour: '#2ec987' },
        'sentences': { label: 'Sentences', colour: '#f4c95d' },
        'countdowns': { label: 'Countdowns', colour: '#f0764a' },
        'travel-plans': { label: 'Travel Plans', colour: '#f0956a' },
        'differences': { label: 'Differences', colour: '#34d399' },
        'book-trails': { label: 'Book Trails', colour: '#60a5fa' },
        'family-memories': { label: 'Family Memories', colour: '#7dd3fc' },
        'paw-care': { label: 'Paw Care', colour: '#a78bfa' },
        'weddings': { label: 'Weddings', colour: '#f48fb1' },
      };

      const PLACEMENT_LABELS = {
        spotlight: 'Homepage spotlight',
        product_card: 'App cards',
        closing_grid: 'Direct download grid',
        guide: 'UK SEO guides',
        upcoming_card: 'In the works',
        nav: 'Top navigation',
        mobile_drawer: 'Mobile menu',
        footer: 'Footer',
        cta: 'Call to action',
        hero: 'Hero',
        light_table: 'Light table',
        page: 'Product page',
      };

      const SOCIAL_LABELS = {
        x: 'X (Twitter)',
        instagram: 'Instagram',
        tiktok: 'TikTok',
        youtube: 'YouTube',
      };

      const PALETTE = ['#e89b3c', '#34d399', '#38bdf8', '#a78bfa', '#f0764a', '#f4c95d'];
      const numFmt = new Intl.NumberFormat('en-GB');
      const regionNames = typeof Intl.DisplayNames === 'function'
        ? new Intl.DisplayNames('en-GB', { type: 'region' })
        : null;

      let currentRange = '7d';
      let lastReport = null;
      const activeTabs = { content: 'pages', acquisition: 'referrers', tech: 'devices' };

      function esc(str) {
        return String(str)
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')
          .replaceAll('"', '&quot;')
          .replaceAll("'", '&#39;');
      }

      function fmtDuration(sec) {
        const s = Math.max(0, Math.round(Number(sec) || 0));
        if (s < 60) return s + 's';
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return m + 'm ' + String(rem).padStart(2, '0') + 's';
      }

      function setDelta(elId, current, prev, invertGood = false) {
        const el = document.getElementById(elId);
        if (!el) return;
        if (prev === null || prev === undefined || (prev === 0 && current === 0)) {
          el.className = 'delta flat';
          el.textContent = '—';
          return;
        }
        if (prev === 0 && current > 0) {
          el.className = 'delta ' + (invertGood ? 'down' : 'up');
          el.textContent = '+100%';
          return;
        }
        const pct = Math.round(((current - prev) / prev) * 100);
        if (pct === 0) {
          el.className = 'delta flat';
          el.textContent = '0%';
          return;
        }
        const positive = pct > 0;
        const good = invertGood ? !positive : positive;
        el.className = 'delta ' + (good ? 'up' : 'down');
        el.textContent = (positive ? '+' : '') + pct + '%';
      }

      function countryFlag(code) {
        if (!/^[A-Z]{2}$/i.test(code)) return '🌐';
        const upper = code.toUpperCase();
        return String.fromCodePoint(upper.charCodeAt(0) + 127397, upper.charCodeAt(1) + 127397);
      }

      function countryLabel(code) {
        if (!/^[A-Z]{2}$/i.test(code)) return code;
        try {
          return regionNames ? (regionNames.of(code.toUpperCase()) || code) : code;
        } catch {
          return code;
        }
      }

      function renderBarList(containerId, rows, { colour = 'var(--accent)', formatLabel = (r) => esc(r.name), emptyText = 'No data recorded in this period yet.', showSegBar = false } = {}) {
        const el = document.getElementById(containerId);
        if (!el) return;
        if (!rows || !rows.length) {
          el.innerHTML = '<div class="empty">' + esc(emptyText) + '</div>';
          return;
        }
        const total = rows.reduce((sum, r) => sum + r.count, 0) || 1;
        const max = rows[0].count || 1;
        let segHtml = '';
        if (showSegBar) {
          segHtml = '<div class="seg-bar">' + rows.slice(0, 6).map((r, i) => {
            const pct = Math.max(2, (r.count / total) * 100);
            return '<span style="width:' + pct.toFixed(1) + '%;background:' + PALETTE[i % PALETTE.length] + '" title="' + esc(r.name) + ': ' + numFmt.format(r.count) + '"></span>';
          }).join('') + '</div>';
        }
        const listHtml = '<div class="rows">' + rows.map((r, i) => {
          const width = Math.max(4, Math.round((r.count / max) * 100));
          const share = Math.round((r.count / total) * 100);
          const barColour = typeof colour === 'function' ? colour(r, i) : colour;
          return '<div class="row-item">' +
            '<div class="row-bar" style="width:' + width + '%;background:' + barColour + '"></div>' +
            '<div class="row-label">' + formatLabel(r, i) + '</div>' +
            '<div class="row-val"><span>' + numFmt.format(r.count) + '</span><span class="row-pct">' + share + '%</span></div>' +
          '</div>';
        }).join('') + '</div>';
        el.innerHTML = segHtml + listHtml;
      }

      function formatBucketLabel(raw, unit) {
        const d = new Date(raw);
        if (Number.isNaN(d.getTime())) return String(raw);
        if (unit === 'hour') {
          return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
        }
        if (unit === 'month') {
          return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'Europe/London' });
        }
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' });
      }

      function renderChart(report) {
        const wrap = document.getElementById('chart-wrap');
        const tooltip = document.getElementById('chart-tooltip');
        const pvs = report.series?.pageviews || [];
        const sess = report.series?.sessions || [];
        const unit = report.window?.unit || 'day';

        if (!pvs.length && !sess.length) {
          wrap.innerHTML = '<div class="empty" style="margin-top:46px">No traffic points yet for this window — visit letsbuildappshq.com to see live data appear here.</div><div class="chart-tooltip" id="chart-tooltip"></div>';
          return;
        }

        const map = new Map();
        for (const p of pvs) map.set(p.x, { x: p.x, pv: Number(p.y) || 0, sess: 0 });
        for (const s of sess) {
          const cur = map.get(s.x) || { x: s.x, pv: 0, sess: 0 };
          cur.sess = Number(s.y) || 0;
          map.set(s.x, cur);
        }
        const points = [...map.values()].sort((a, b) => String(a.x).localeCompare(String(b.x)));

        const W = 1000, H = 230, padL = 42, padR = 16, padT = 16, padB = 30;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const maxVal = Math.max(4, ...points.map((p) => Math.max(p.pv, p.sess)));
        const niceMax = Math.ceil(maxVal / 4) * 4;

        const xPos = (i) => points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
        const yPos = (v) => padT + plotH - (v / niceMax) * plotH;

        const pvCoords = points.map((p, i) => [xPos(i), yPos(p.pv)]);
        const sessCoords = points.map((p, i) => [xPos(i), yPos(p.sess)]);

        const linePath = (coords) => coords.map((c, i) => (i === 0 ? 'M' : 'L') + c[0].toFixed(1) + ',' + c[1].toFixed(1)).join(' ');
        const areaPath = (coords) => linePath(coords) + ' L' + coords[coords.length - 1][0].toFixed(1) + ',' + (padT + plotH) + ' L' + coords[0][0].toFixed(1) + ',' + (padT + plotH) + ' Z';

        const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const val = Math.round(niceMax * t);
          return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--line)" stroke-dasharray="3 4"/>' +
            '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="var(--muted-2)" font-size="11" font-family="var(--mono)">' + val + '</text>';
        }).join('');

        const labelStep = Math.max(1, Math.ceil(points.length / 7));
        const xLabels = points.map((p, i) => {
          if (i % labelStep !== 0 && i !== points.length - 1) return '';
          return '<text x="' + xPos(i) + '" y="' + (H - 6) + '" text-anchor="middle" fill="var(--muted-2)" font-size="11" font-family="var(--mono)">' + esc(formatBucketLabel(p.x, unit)) + '</text>';
        }).join('');

        const hitTargets = points.map((p, i) => {
          const cx = xPos(i);
          const bw = points.length === 1 ? plotW : plotW / points.length;
          return '<rect class="chart-hit" data-idx="' + i + '" x="' + Math.max(padL, cx - bw / 2) + '" y="' + padT + '" width="' + bw + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
        }).join('');

        wrap.innerHTML =
          '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Traffic over time chart">' +
            '<defs>' +
              '<linearGradient id="pvGrad" x1="0" y1="0" x2="0" y2="1">' +
                '<stop offset="0%" stop-color="var(--accent)" stop-opacity="0.34"/>' +
                '<stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>' +
              '</linearGradient>' +
              '<linearGradient id="sessGrad" x1="0" y1="0" x2="0" y2="1">' +
                '<stop offset="0%" stop-color="var(--emerald)" stop-opacity="0.22"/>' +
                '<stop offset="100%" stop-color="var(--emerald)" stop-opacity="0"/>' +
              '</linearGradient>' +
            '</defs>' +
            gridLines + xLabels +
            '<path d="' + areaPath(pvCoords) + '" fill="url(#pvGrad)"/>' +
            '<path d="' + areaPath(sessCoords) + '" fill="url(#sessGrad)"/>' +
            '<path d="' + linePath(pvCoords) + '" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
            '<path d="' + linePath(sessCoords) + '" fill="none" stroke="var(--emerald)" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>' +
            '<line id="chart-crosshair" x1="0" y1="' + padT + '" x2="0" y2="' + (padT + plotH) + '" stroke="var(--line-strong)" stroke-width="1" opacity="0"/>' +
            '<circle id="chart-dot-pv" r="4.5" fill="var(--accent)" stroke="var(--surface-solid)" stroke-width="2" opacity="0"/>' +
            '<circle id="chart-dot-sess" r="4" fill="var(--emerald)" stroke="var(--surface-solid)" stroke-width="2" opacity="0"/>' +
            hitTargets +
          '</svg>' +
          '<div class="chart-tooltip" id="chart-tooltip"></div>';

        const tip = document.getElementById('chart-tooltip');
        const cross = document.getElementById('chart-crosshair');
        const dotPv = document.getElementById('chart-dot-pv');
        const dotSess = document.getElementById('chart-dot-sess');

        wrap.querySelectorAll('.chart-hit').forEach((rect) => {
          rect.addEventListener('mouseenter', () => {
            const i = Number(rect.dataset.idx);
            const p = points[i];
            const [cx, cyPv] = pvCoords[i];
            const [, cySess] = sessCoords[i];
            cross.setAttribute('x1', cx);
            cross.setAttribute('x2', cx);
            cross.setAttribute('opacity', '1');
            dotPv.setAttribute('cx', cx);
            dotPv.setAttribute('cy', cyPv);
            dotPv.setAttribute('opacity', '1');
            dotSess.setAttribute('cx', cx);
            dotSess.setAttribute('cy', cySess);
            dotSess.setAttribute('opacity', '1');

            tip.innerHTML =
              '<strong>' + esc(formatBucketLabel(p.x, unit)) + '</strong>' +
              '<div>Page views: <b>' + numFmt.format(p.pv) + '</b></div>' +
              '<div>Sessions: <b>' + numFmt.format(p.sess) + '</b></div>';
            tip.style.left = ((cx / W) * 100) + '%';
            tip.style.top = ((Math.min(cyPv, cySess) / H) * 100) + '%';
            tip.classList.add('visible');
          });
        });

        wrap.addEventListener('mouseleave', () => {
          tip.classList.remove('visible');
          cross.setAttribute('opacity', '0');
          dotPv.setAttribute('opacity', '0');
          dotSess.setAttribute('opacity', '0');
        });
      }

      function renderTabbedPanels(report) {
        const b = report.breakdowns;

        /* Content panel */
        if (activeTabs.content === 'pages') {
          renderBarList('panel-content', b.pages, {
            colour: 'var(--accent)',
            emptyText: 'No page views recorded yet.',
          });
        } else if (activeTabs.content === 'guides') {
          renderBarList('panel-content', b.guides, {
            colour: 'var(--sky)',
            formatLabel: (r) => esc(r.name === 'hub' ? 'Guides Hub (/guides/)' : r.name.replaceAll('-', ' ')),
            emptyText: 'No UK guide clicks recorded yet.',
          });
        } else {
          renderBarList('panel-content', b.testflight, {
            colour: 'var(--violet)',
            formatLabel: (r) => {
              const meta = APP_META[r.name];
              const dot = '<span class="app-dot" style="background:' + (meta ? meta.colour : 'var(--violet)') + '"></span>';
              return dot + esc(meta ? meta.label : (r.name === 'any' ? 'General TestFlight page' : r.name));
            },
            emptyText: 'No TestFlight clicks recorded yet.',
          });
        }

        /* Acquisition panel */
        if (activeTabs.acquisition === 'referrers') {
          renderBarList('panel-acquisition', b.referrers, {
            colour: 'var(--emerald)',
            emptyText: 'No referring sites recorded yet.',
          });
        } else if (activeTabs.acquisition === 'utm') {
          const combined = [
            ...b.utmCampaigns.map((r) => ({ name: 'campaign: ' + r.name, count: r.count })),
            ...b.utmSources.map((r) => ({ name: 'source: ' + r.name, count: r.count })),
          ];
          renderBarList('panel-acquisition', combined, {
            colour: 'var(--accent)',
            emptyText: 'No UTM campaign visits yet — tag social links with ?utm_source=...&utm_campaign=...',
          });
        } else {
          renderBarList('panel-acquisition', b.social, {
            colour: 'var(--sky)',
            formatLabel: (r) => esc(SOCIAL_LABELS[r.name] || r.name),
            emptyText: 'No social profile clicks recorded yet.',
          });
        }

        /* Tech panel */
        if (activeTabs.tech === 'devices') {
          renderBarList('panel-tech', b.devices, {
            colour: (_, i) => PALETTE[i % PALETTE.length],
            showSegBar: true,
            emptyText: 'No device data yet.',
          });
        } else if (activeTabs.tech === 'os') {
          renderBarList('panel-tech', b.os, {
            colour: (_, i) => PALETTE[i % PALETTE.length],
            showSegBar: true,
            emptyText: 'No OS data yet.',
          });
        } else {
          renderBarList('panel-tech', b.browsers, {
            colour: (_, i) => PALETTE[i % PALETTE.length],
            showSegBar: true,
            emptyText: 'No browser data yet.',
          });
        }
      }

      function renderReport(report) {
        lastReport = report;
        const s = report.stats;

        document.getElementById('live-count').textContent = numFmt.format(report.active) + ' online';
        document.getElementById('kpi-visitors').textContent = numFmt.format(s.visitors.value);
        setDelta('kpi-visitors-delta', s.visitors.value, s.visitors.prev);

        document.getElementById('kpi-pageviews').textContent = numFmt.format(s.pageviews.value);
        document.getElementById('kpi-vpv').textContent = s.viewsPerVisit.toFixed(2) + ' views / visit';
        setDelta('kpi-pageviews-delta', s.pageviews.value, s.pageviews.prev);

        document.getElementById('kpi-store').textContent = numFmt.format(s.appStoreClicks.value);
        document.getElementById('kpi-ctr').textContent = s.conversionRate.value.toFixed(1) + '% visitor CTR';

        document.getElementById('kpi-visits').textContent = numFmt.format(s.visits.value);
        setDelta('kpi-visits-delta', s.visits.value, s.visits.prev);

        document.getElementById('kpi-bounce').textContent = s.bounceRate.value.toFixed(1) + '%';
        setDelta('kpi-bounce-delta', s.bounceRate.value, s.bounceRate.prev, true);

        document.getElementById('kpi-duration').textContent = fmtDuration(s.avgDurationSec.value);
        setDelta('kpi-duration-delta', s.avgDurationSec.value, s.avgDurationSec.prev);

        const updatedTime = new Date(report.fetchedAt).toLocaleTimeString('en-GB', {
          hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/London',
        });
        document.getElementById('updated-line').textContent =
          report.window.label + ' · Updated ' + updatedTime + ' UK';

        renderChart(report);

        renderBarList('panel-store-apps', report.breakdowns.appStoreByApp, {
          colour: (r) => (APP_META[r.name]?.colour || 'var(--accent)'),
          formatLabel: (r) => {
            const meta = APP_META[r.name];
            return '<span class="app-dot" style="background:' + (meta ? meta.colour : 'var(--accent)') + '"></span>' +
              esc(meta ? meta.label : r.name);
          },
          emptyText: 'No App Store clicks recorded in this period yet.',
        });

        renderBarList('panel-store-placements', report.breakdowns.appStoreByPlacement, {
          colour: 'var(--emerald)',
          formatLabel: (r) => esc(PLACEMENT_LABELS[r.name] || r.name),
          emptyText: 'Click placements appear here as visitors tap App Store links.',
        });

        renderBarList('panel-countries', report.breakdowns.countries, {
          colour: 'var(--sky)',
          formatLabel: (r) => '<span>' + countryFlag(r.name) + '</span><span>' + esc(countryLabel(r.name)) + '</span>',
          emptyText: 'No country data recorded yet.',
        });

        renderTabbedPanels(report);

        const eventsEl = document.getElementById('panel-events');
        if (!report.breakdowns.events.length) {
          eventsEl.innerHTML = '<div class="empty">Custom events (App Store clicks, scroll depth, engaged reads, spotlight tabs, guide clicks) will populate here automatically.</div>';
        } else {
          eventsEl.innerHTML = '<div class="event-chips">' + report.breakdowns.events.map((ev) =>
            '<div class="event-chip"><small>' + esc(ev.name) + '</small><strong>' + numFmt.format(ev.count) + '</strong></div>'
          ).join('') + '</div>';
        }

        const banner = document.getElementById('status-banner');
        if (report.warnings && report.warnings.length) {
          banner.className = 'banner info visible';
          banner.textContent = 'Some optional breakdowns are still warming up (' + report.warnings.length + ' skipped). Core stats are up to date.';
        } else {
          banner.className = 'banner';
        }
      }

      async function loadReport(range = currentRange) {
        currentRange = range;
        const main = document.getElementById('app-main');
        const banner = document.getElementById('status-banner');
        main.classList.add('loading');
        try {
          const res = await fetch('/api/report?range=' + encodeURIComponent(range), { credentials: 'same-origin' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || ('Request failed (' + res.status + ')'));
          renderReport(data);
        } catch (err) {
          banner.className = 'banner visible';
          banner.textContent = 'Could not load Umami analytics: ' + (err.message || 'Unknown error');
        } finally {
          main.classList.remove('loading');
        }
      }

      async function pollLive() {
        try {
          const res = await fetch('/api/active', { credentials: 'same-origin' });
          if (!res.ok) return;
          const data = await res.json();
          document.getElementById('live-count').textContent = numFmt.format(data.active || 0) + ' online';
        } catch { /* ignore transient poll errors */ }
      }

      /* Range buttons */
      document.querySelectorAll('#range-picker button').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#range-picker button').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          loadReport(btn.dataset.range);
        });
      });

      /* Card sub-tabs */
      document.querySelectorAll('.tabs[data-tabs]').forEach((group) => {
        const key = group.dataset.tabs;
        group.querySelectorAll('button').forEach((btn) => {
          btn.addEventListener('click', () => {
            group.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            activeTabs[key] = btn.dataset.tab;
            if (lastReport) renderTabbedPanels(lastReport);
          });
        });
      });

      /* Refresh & Theme toggle */
      document.getElementById('refresh-btn').addEventListener('click', () => loadReport(currentRange));

      const themeBtn = document.getElementById('theme-btn');
      function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;
        themeBtn.textContent = theme === 'light' ? '☀ Light' : '☾ Night';
        try { localStorage.setItem('lbhq_stats_theme', theme); } catch {}
      }
      try {
        const saved = localStorage.getItem('lbhq_stats_theme');
        if (saved === 'light' || saved === 'dark') applyTheme(saved);
      } catch {}
      themeBtn.addEventListener('click', () => {
        applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
      });

      loadReport('7d');
      setInterval(pollLive, 30_000);
    })();
  </script>
</body>
</html>`;
}
