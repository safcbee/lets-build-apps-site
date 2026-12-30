#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GO_APPS } from './go-links-config.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PUBLIC = resolve(ROOT, 'public');

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const UMAMI_HEAD = `<script defer src="https://metrics.letsbuildappshq.com/script.js" data-website-id="fab9ea66-0dc3-4c96-8ee6-5e44e3d76300" data-domains="letsbuildappshq.com,www.letsbuildappshq.com"></script>`;

function renderGoPage(app) {
  const iconRel = `../..${app.iconPath}`;
  const productRel = `../..${app.productPath}`;
  const canonical = `https://letsbuildappshq.com${app.productPath}`;
  const androidLive = Boolean(app.androidUrl);
  const configJson = JSON.stringify({
    slug: app.slug,
    name: app.name,
    appStoreUrl: app.appStoreUrl,
    androidUrl: app.androidUrl,
  });

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(app.name)} — Download | Let’s Build Apps HQ</title>
  <meta name="description" content="${esc(app.tagline)}">
  <meta name="robots" content="noindex,follow">
  <meta name="theme-color" content="#080a0f">
  <meta name="apple-itunes-app" content="app-id=${esc(app.appleId)}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="stylesheet" href="../../assets/nightfall.css?v=20261230-craft">
  <link rel="stylesheet" href="../../assets/nightfall-pages.css?v=20261230-craft">
  ${UMAMI_HEAD}
  <script defer src="../../assets/analytics.js"></script>
  <style>
    .go-shell{min-height:calc(100svh - 90px);display:grid;place-items:center;padding:24px 16px 48px}
    .go-card{width:min(100%,440px);background:#10141d;border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:28px 24px;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,.45)}
    .go-icon{width:84px;height:84px;margin:0 auto 16px;border-radius:22.5%;overflow:hidden;border:1px solid rgba(255,255,255,.14);box-shadow:0 12px 28px rgba(0,0,0,.35)}
    .go-icon img{width:100%;height:100%;object-fit:cover;display:block}
    .go-pill{display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:rgba(255,255,255,.08);color:${esc(app.accent)};margin-bottom:12px}
    .go-card h1{margin:0 0 10px;font-size:clamp(24px,6vw,30px);line-height:1.15;color:#fff;text-wrap:balance}
    .go-card p{margin:0 0 20px;font-size:15px;line-height:1.5;color:#c2c9d6;text-wrap:balance}
    .go-status{font-size:14px;color:#e5ebf5;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:12px 14px;margin:0 0 18px}
    .go-actions{display:grid;gap:10px}
    .go-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:13px 18px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;background:${esc(app.accent)};color:#090b10;transition:transform 160ms cubic-bezier(.22,1,.36,1),opacity 160ms cubic-bezier(.22,1,.36,1)}
    .go-btn:hover{transform:translateY(-1px)}
    .go-btn:active{transform:scale(.98)}
    .go-btn.is-secondary{background:rgba(255,255,255,.07);color:#fff;border:1px solid rgba(255,255,255,.14)}
    .go-btn.is-secondary:hover{background:rgba(255,255,255,.12)}
    .go-links{margin-top:12px;display:flex;justify-content:center;gap:16px;font-size:13px}
    .go-links a{min-height:44px;display:inline-flex;align-items:center;color:#9aa4b5;text-decoration:none;transition:color 160ms cubic-bezier(.22,1,.36,1)}
    .go-links a:hover{color:#fff}
    @media (prefers-reduced-motion:reduce){.go-btn,.go-links a{transition:none}.go-btn:hover,.go-btn:active{transform:none}}
  </style>
</head>
<body class="nightfall goPage">
<div class="hq-page">
  <header class="hq-nav">
    <a class="hq-logo" href="../../" aria-label="Let’s Build Apps HQ home"><span class="hq-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>let’s build<small>apps hq</small></span></a>
    <nav class="hq-navlinks" aria-label="Primary navigation"><a href="../../apps/">All 8 apps</a><a href="../../guides/">Guides</a><a href="../../support/">Support</a></nav>
    <details class="hq-mobile-nav"><summary>Menu <span aria-hidden="true">+</span></summary><nav aria-label="Mobile navigation"><a href="../../apps/">All 8 apps</a><a href="../../">Home</a><a href="../../guides/">UK Guides</a><a href="../../support/">Support</a></nav></details>
  </header>
  <main class="go-shell" id="main">
    <section class="go-card" aria-labelledby="go-title">
      <div class="go-icon"><img src="${esc(iconRel)}" width="${app.iconW}" height="${app.iconH}" alt="${esc(app.name)} app icon"></div>
      <span class="go-pill" id="go-pill">${androidLive ? 'iOS & Android' : 'iOS Live · Native Android Soon'}</span>
      <h1 id="go-title">${esc(app.name)}</h1>
      <p>${esc(app.tagline)}</p>
      <div class="go-status" id="go-status">Opening the App Store…</div>
      <div class="go-actions" id="go-actions">
        <a class="go-btn" id="go-primary" href="${esc(app.appStoreUrl)}">Download on the App Store ↗</a>
        <a class="go-btn is-secondary" href="${esc(productRel)}">Explore ${esc(app.shortName)}</a>
      </div>
      <div class="go-links">
        <a href="../../apps/">All 8 apps</a>
        <a href="../../support/">Android launch updates</a>
      </div>
    </section>
  </main>
</div>
<script>
(() => {
  const cfg = ${configJson};
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const statusEl = document.getElementById('go-status');
  const pillEl = document.getElementById('go-pill');
  const primaryEl = document.getElementById('go-primary');

  function fireUmami(dest) {
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track('go_redirect', { app: cfg.slug, platform: isAndroid ? 'android' : 'apple_or_other', dest });
      }
    } catch {}
  }

  if (isAndroid) {
    if (cfg.androidUrl) {
      statusEl.textContent = 'Opening Google Play…';
      primaryEl.textContent = 'Get it on Google Play ↗';
      primaryEl.href = cfg.androidUrl;
      fireUmami('google_play');
      setTimeout(() => { window.location.replace(cfg.androidUrl); }, 140);
    } else {
      pillEl.textContent = 'Native Android Coming Soon';
      statusEl.textContent = 'Native Android version is built and in final testing — iPhone & iPad live now.';
      primaryEl.textContent = 'Request Android launch ping →';
      primaryEl.href = '../../support/?topic=android-' + encodeURIComponent(cfg.slug);
      fireUmami('android_coming_soon');
    }
    return;
  }

  fireUmami('app_store');
  setTimeout(() => { window.location.replace(cfg.appStoreUrl); }, 140);
})();
</script>
<noscript><meta http-equiv="refresh" content="0; url=${esc(app.appStoreUrl)}"></noscript>
</body>
</html>
`;
}

function renderAppsLauncher() {
  const itemsHtml = GO_APPS.map((app) => {
    const iconRel = `..${app.iconPath}`;
    return `      <a class="bio-tile" href="../go/${esc(app.slug)}/" style="--tile-accent:${esc(app.accent)}">
        <span class="bio-icon"><img src="${esc(iconRel)}" width="${app.iconW}" height="${app.iconH}" loading="eager" decoding="async" alt="${esc(app.name)} icon"></span>
        <span class="bio-meta">
          <strong>${esc(app.shortName)}</strong>
          <small>${esc(app.category)}</small>
        </span>
        <span class="bio-cta" aria-hidden="true">Get ↗</span>
      </a>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Get the Apps — Let’s Build Apps HQ</title>
  <meta name="description" content="One-tap download launcher for all 8 calm, zero-ad UK apps from Let’s Build Apps HQ. Live on iOS, native Android coming soon.">
  <meta name="theme-color" content="#080a0f">
  <link rel="canonical" href="https://letsbuildappshq.com/apps/">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://letsbuildappshq.com/apps/">
  <meta property="og:title" content="Get the Apps — Let’s Build Apps HQ">
  <meta property="og:description" content="Tap any app to open the App Store directly. 8 calm UK apps live on iOS, native Android coming soon, zero ads.">
  <meta property="og:image" content="https://letsbuildappshq.com/og-editorial.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="../assets/nightfall.css?v=20261230-craft">
  <link rel="stylesheet" href="../assets/nightfall-pages.css?v=20261230-craft">
  ${UMAMI_HEAD}
  <script defer src="../assets/analytics.js"></script>
  <style>
    .bio-wrap{max-width:760px;margin:0 auto;padding:24px 16px 48px}
    .bio-head{text-align:center;margin-bottom:22px}
    .bio-badge{display:inline-block;padding:5px 12px;border-radius:999px;font-family:var(--kd-mono);font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:rgba(232,155,60,.12);color:#e89b3c;border:1px solid rgba(232,155,60,.3);margin-bottom:12px;text-wrap:balance}
    .bio-head h1{margin:0 0 8px;font-size:clamp(26px,6vw,36px);line-height:1.1;color:#fff;text-wrap:balance}
    .bio-head p{margin:0 auto;max-width:500px;font-size:14.5px;color:#b8c0ce;text-wrap:balance}
    .bio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    @media (min-width:640px){.bio-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}}
    .bio-tile{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:16px 10px;border-radius:18px;background:#0e121b;border:1px solid rgba(255,255,255,.11);text-decoration:none;color:#fff;transition:transform 160ms cubic-bezier(.22,1,.36,1),border-color 160ms cubic-bezier(.22,1,.36,1),background-color 160ms cubic-bezier(.22,1,.36,1)}
    .bio-tile:hover,.bio-tile:focus-visible{transform:translateY(-2px);border-color:var(--tile-accent);background:#131824}
    .bio-tile:active{transform:scale(.97)}
    .bio-icon{width:62px;height:62px;border-radius:22.5%;overflow:hidden;border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 20px rgba(0,0,0,.32)}
    .bio-icon img{width:100%;height:100%;object-fit:cover;display:block}
    .bio-meta{display:flex;flex-direction:column;gap:2px}
    .bio-meta strong{font-size:14px;line-height:1.2;color:#fff}
    .bio-meta small{font-size:11.5px;color:#9aa4b5}
    .bio-cta{margin-top:2px;font-size:12px;font-weight:700;color:var(--tile-accent)}
    .bio-foot{margin-top:20px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
    .bio-foot a{min-height:44px;display:inline-flex;align-items:center;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:600;text-decoration:none;background:rgba(255,255,255,.06);color:#e6ebf3;border:1px solid rgba(255,255,255,.12);transition:background-color 160ms cubic-bezier(.22,1,.36,1),border-color 160ms cubic-bezier(.22,1,.36,1),transform 160ms cubic-bezier(.22,1,.36,1)}
    .bio-foot a:hover{background:rgba(255,255,255,.11);border-color:rgba(255,255,255,.22)}
    .bio-foot a:active{transform:scale(.97)}
    .bio-social-wrap{margin-top:26px;padding-top:20px;border-top:1px solid rgba(255,255,255,.1);text-align:center}
    .bio-social-label{display:block;font-family:var(--kd-mono);font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#8a95a8;margin-bottom:12px}
    .bio-social{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
    .bio-social a{min-height:44px;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;font-size:13px;font-weight:700;text-decoration:none;color:#f3f6fb;background:#101521;border:1px solid rgba(255,255,255,.12);transition:transform 160ms cubic-bezier(.22,1,.36,1),border-color 160ms cubic-bezier(.22,1,.36,1),background-color 160ms cubic-bezier(.22,1,.36,1)}
    .bio-social a:hover,.bio-social a:focus-visible{transform:translateY(-1px);border-color:var(--soc-color);background:#171d2c}
    .bio-social a:active{transform:scale(.97)}
    .bio-social .soc-ic{width:22px;height:22px;border-radius:7px;display:inline-grid;place-items:center;background:var(--soc-bg);color:var(--soc-fg);flex-shrink:0}
    .bio-social svg{width:14px;height:14px;display:block;fill:currentColor}
    @media (prefers-reduced-motion:reduce){.bio-tile,.bio-foot a,.bio-social a{transition:none}.bio-tile:hover,.bio-tile:active,.bio-foot a:active,.bio-social a:hover,.bio-social a:active{transform:none}}
  </style>
</head>
<body class="nightfall appsLauncherPage">
<div class="hq-page">
  <header class="hq-nav">
    <a class="hq-logo" href="../" aria-label="Let’s Build Apps HQ home"><span class="hq-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>let’s build<small>apps hq</small></span></a>
    <nav class="hq-navlinks" aria-label="Primary navigation"><a href="../">Full site</a><a href="../guides/">UK Guides</a><a href="../testflight/">TestFlight</a><a href="../support/">Support</a></nav>
    <details class="hq-mobile-nav"><summary>Menu <span aria-hidden="true">+</span></summary><nav aria-label="Mobile navigation"><a href="../">Full site</a><a href="../guides/">UK Guides</a><a href="../testflight/">TestFlight</a><a href="../privacy/">Privacy</a><a href="../support/">Support</a></nav></details>
  </header>
  <main class="bio-wrap" id="main">
    <div class="bio-head">
      <span class="bio-badge">8 Live iOS Apps · Android Soon · Zero Ads</span>
      <h1>Tap an app to download</h1>
      <p>1-tap App Store launcher on iPhone &amp; iPad — Android routes straight to Google Play as each app launches.</p>
    </div>
    <section class="bio-grid" aria-label="One-tap app downloads">
${itemsHtml}
    </section>
    <div class="bio-foot">
      <a href="../">Explore full site</a>
      <a href="../guides/">Free UK Guides</a>
      <a href="../support/?topic=android-updates">Android launch updates</a>
    </div>
    <div class="bio-social-wrap">
      <span class="bio-social-label">Follow @letsbuildappshq</span>
      <nav class="bio-social" aria-label="Follow Let’s Build Apps HQ">
        <a href="https://www.youtube.com/@letsbuildappshq" rel="noopener noreferrer" style="--soc-color:#ff2d46;--soc-bg:rgba(255,0,51,.18);--soc-fg:#ff3b53">
          <span class="soc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg></span>
          <span>YouTube</span>
        </a>
        <a href="https://www.instagram.com/letsbuildappshq/" rel="noopener noreferrer" style="--soc-color:#e1306c;--soc-bg:linear-gradient(135deg,rgba(245,133,41,.28),rgba(221,42,123,.28),rgba(129,52,175,.28));--soc-fg:#ff6ea1">
          <span class="soc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1ZM12 0C8.7 0 8.3 0 7 .1 5.8.1 4.9.3 4.1.6c-.8.3-1.5.7-2.1 1.4C1.3 2.6.9 3.3.6 4.1.3 4.9.1 5.8.1 7 0 8.3 0 8.7 0 12s0 3.7.1 5c.1 1.2.2 2.1.6 2.9.3.8.7 1.5 1.4 2.1.6.6 1.3 1.1 2.1 1.4.8.3 1.7.5 2.9.6 1.3.1 1.7.1 5 .1s3.7 0 5-.1c1.2-.1 2.1-.2 2.9-.6.8-.3 1.5-.7 2.1-1.4.6-.6 1.1-1.3 1.4-2.1.3-.8.5-1.7.6-2.9.1-1.3.1-1.7.1-5s0-3.7-.1-5c-.1-1.2-.2-2.1-.6-2.9a5.9 5.9 0 0 0-1.4-2.1A5.9 5.9 0 0 0 19.9.6C19.1.3 18.2.1 17 .1 15.7 0 15.3 0 12 0Zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9Z"/></svg></span>
          <span>Instagram</span>
        </a>
        <a href="https://www.tiktok.com/@letsbuildappshq" rel="noopener noreferrer" style="--soc-color:#25f4ee;--soc-bg:linear-gradient(135deg,rgba(37,244,238,.22),rgba(254,44,85,.22));--soc-fg:#ffffff">
          <span class="soc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.7h-3.4v13.2a2.9 2.9 0 1 1-2-2.7V9a6.3 6.3 0 1 0 5.4 6.2V8.5a8.2 8.2 0 0 0 4.8 1.5V6.7h-1Z"/></svg></span>
          <span>TikTok</span>
        </a>
        <a href="https://x.com/letsbuildappshq" rel="noopener noreferrer" style="--soc-color:#ffffff;--soc-bg:rgba(255,255,255,.14);--soc-fg:#ffffff">
          <span class="soc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M18.2 2.25h3.3l-7.2 8.23 8.48 11.27h-6.64l-5.2-6.8-5.95 6.8H1.7l7.7-8.8L1.25 2.25h6.8l4.7 6.22 5.45-6.22Zm-1.16 17.52h1.83L7.02 4.13H5.06l11.98 15.64Z"/></svg></span>
          <span>X</span>
        </a>
        <a href="https://bsky.app/profile/letsbuildappshq.com" rel="noopener noreferrer" style="--soc-color:#1185fe;--soc-bg:rgba(17,133,254,.2);--soc-fg:#389cff">
          <span class="soc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M5.2 3.4C7.9 5.5 10.9 9.7 12 12c1.1-2.3 4.1-6.5 6.8-8.6 2-1.5 5.2-2.7 5.2 1 0 .7-.4 6.1-.7 7-.9 3-3.9 3.8-6.6 3.3 4.7.8 5.9 3.5 3.3 6.2-4.9 5-7.1-1.3-7.6-2.9-.1-.3-.2-.5-.4-.5s-.3.2-.4.5c-.5 1.6-2.7 7.9-7.6 2.9-2.6-2.7-1.4-5.4 3.3-6.2-2.7.5-5.7-.3-6.6-3.3-.3-.9-.7-6.3-.7-7 0-3.7 3.2-2.5 5.2-1Z"/></svg></span>
          <span>Bluesky</span>
        </a>
      </nav>
    </div>
  </main>
</div>
</body>
</html>
`;
}

// 1. Write public/apps/index.html
await mkdir(resolve(PUBLIC, 'apps'), { recursive: true });
await writeFile(resolve(PUBLIC, 'apps/index.html'), renderAppsLauncher(), 'utf8');

// 2. Write public/go/<slug>/index.html for all 8 apps
for (const app of GO_APPS) {
  const dir = resolve(PUBLIC, 'go', app.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, 'index.html'), renderGoPage(app), 'utf8');
}

// 3. Ensure short aliases in public/_redirects (preserve existing rules)
const redirectsPath = resolve(PUBLIC, '_redirects');
const existingRedirects = await readFile(redirectsPath, 'utf8');
const lines = existingRedirects.split('\n').filter((l) => !l.startsWith('/go/'));
const aliasLines = [];
for (const app of GO_APPS) {
  for (const alias of app.aliases || []) {
    aliasLines.push(`/go/${alias} /go/${app.slug}/ 302`);
    aliasLines.push(`/go/${alias}/ /go/${app.slug}/ 302`);
  }
}
const merged = [...lines.filter((l) => l.trim().length > 0), ...aliasLines].join('\n') + '\n';
await writeFile(redirectsPath, merged, 'utf8');

console.log(`Built /apps/ launcher + ${GO_APPS.length} smart /go/<slug>/ pages + ${aliasLines.length / 2} aliases.`);
