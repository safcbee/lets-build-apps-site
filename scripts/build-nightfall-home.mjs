import { readFile, writeFile } from 'node:fs/promises';

const catalogue = JSON.parse(await readFile('marketing/apps.json', 'utf8'));
const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const spotlightApps = [
  {
    key: 'better-coffee',
    panelId: 'perfect-coffee',
    short: 'Better Coffee',
    accent: '#dc7b41',
    tabGlow: 'rgba(220,123,65,0.24)',
    glow: 'rgba(220,123,65,0.36)',
    world: './assets/nb3/world-coffee.jpg',
    icon: './assets/nightfall/site-v5-icon-coffee-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Make your next shot a better one.',
    summary: 'Simple espresso logging, bean shelves and one clear adjustment at a time.',
    pills: ['iOS live · Android soon', 'Free essentials', 'Optional Better Coffee Pro · £9.99 once', 'No account'],
    price: 'Essentials stay free · Optional Better Coffee Pro',
    phones: [
      { stem: 'site-v8/coffee-eric-onboarding', width: 780, height: 1696, alt: 'Let’s Build Better Coffee Meet Eric Espresso guided onboarding screen' },
      { stem: 'site-v8/coffee-live-pour', width: 780, height: 1696, alt: 'Let’s Build Better Coffee full-screen live pouring HUD' },
    ],
  },
  {
    key: 'better-pictures',
    panelId: 'better-pics',
    short: 'Better Pictures',
    accent: '#e89b3c',
    tabGlow: 'rgba(232,155,60,0.24)',
    glow: 'rgba(232,155,60,0.36)',
    world: './assets/nb3/world-pictures.jpg',
    icon: './assets/nightfall/site-v4-icon-better-pics-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Walk up to the shot with a plan.',
    summary: 'Starting camera settings across six brands plus private on-device photo review.',
    pills: ['iOS live · Android soon', 'Free core', 'One-time Pro', 'On-device only'],
    price: 'Free core · One-time Pro',
    phones: [
      { stem: 'site-v8/better-pics-home', width: 644, height: 1400, alt: 'Let’s Build Better Pictures Shot Coach home screen' },
      { stem: 'site-v8/better-pics-plan', width: 644, height: 1400, alt: 'Let’s Build Better Pictures guided camera settings plan' },
    ],
  },
  {
    key: 'my-world',
    panelId: 'my-world',
    short: 'My World',
    accent: '#2ec987',
    tabGlow: 'rgba(46,201,135,0.22)',
    glow: 'rgba(46,201,135,0.34)',
    world: './assets/nb3/world-my-world.jpg',
    icon: './assets/nightfall/site-v4-icon-my-world-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Every journey, part of your story.',
    summary: 'Map countries, cities and US states into routes, miles and private yearbooks.',
    pills: ['iOS live · Android soon', 'Free atlas', 'Optional My World+', 'iPhone Duo'],
    price: 'Free core · Optional My World+',
    phones: [
      { stem: 'site-v8/my-world-atlas', width: 780, height: 1694, alt: 'Let’s Build My World dark mode personal travel atlas' },
      { stem: 'site-v8/my-world-routes', width: 780, height: 1682, isLight: true, alt: 'Let’s Build My World Paper Yearbook routes and journeys' },
    ],
  },
  {
    key: 'sentences',
    panelId: 'sentences',
    short: 'Sentences',
    accent: '#f4c95d',
    tabGlow: 'rgba(244,201,93,0.22)',
    glow: 'rgba(244,201,93,0.32)',
    world: './assets/nb3/world-sentences.jpg',
    icon: './assets/nightfall/site-v4-icon-sentences-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    iconInset: true,
    headline: 'Their next sentence starts here.',
    summary: 'Calm early writing practice with Pip the Pencil — from letter sounds to full sentences.',
    pills: ['iOS live · Android soon', 'Free starter', 'One-time Premium', 'iPhone Duo'],
    price: 'Free starter · One-time Premium',
    phones: [
      { stem: 'site-v8/sentences-adventures', width: 780, height: 1694, isLight: true, alt: 'Let’s Build Sentences Pip’s adventures starter screen' },
      { stem: 'site-v8/sentences-check', width: 780, height: 1694, isLight: true, alt: 'Let’s Build Sentences letter-by-letter handwriting check' },
    ],
  },
  {
    key: 'countdowns',
    panelId: 'countdowns',
    short: 'Countdowns',
    accent: '#f0764a',
    tabGlow: 'rgba(240,118,74,0.22)',
    glow: 'rgba(240,118,74,0.34)',
    world: './assets/nb3/world-countdowns.jpg',
    icon: './assets/nightfall/site-v3-icon-countdowns-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Something good to look forward to.',
    summary: 'Visual Moments for birthdays and trips, with widgets and Memory Mode after the date.',
    pills: ['iOS live · Android soon', 'Free starter', 'One-time Plus', 'Widgets'],
    price: 'Free starter · One-time Plus',
    phones: [
      { stem: 'site-v8/countdowns-next', width: 780, height: 1588, isLight: true, alt: 'Let’s Build Countdowns Next Up and Moment Templates' },
      { stem: 'site-v8/countdowns-list', width: 780, height: 1588, isLight: true, alt: 'Let’s Build Countdowns visual list of upcoming Moments' },
    ],
  },
  {
    key: 'travel-plans',
    panelId: 'travel-plans',
    short: 'Travel Plans',
    accent: '#f0956a',
    tabGlow: 'rgba(240,149,106,0.24)',
    glow: 'rgba(240,149,106,0.36)',
    world: './assets/nb3/world-travel.jpg',
    icon: './assets/duo/travel-plans-icon.jpg',
    iconWidth: 120,
    iconHeight: 120,
    headline: 'Plan one trip free. Unlock once.',
    summary: 'Photo-led trip shelf with daily mapped itineraries, saved ideas and essentials.',
    pills: ['iOS live · Android soon', '1 trip free', '£3.99 once', 'iPhone Duo'],
    price: 'Free to start · £3.99 one-time full unlock',
    phones: [
      { stem: 'site-v8/travel-plans-day', width: 780, height: 1694, isLight: true, alt: 'Let’s Build Travel Plans mapped day itinerary' },
      { stem: 'site-v8/travel-plans-full', width: 780, height: 1694, isLight: true, alt: 'Let’s Build Travel Plans £3.99 one-time full unlock overview' },
    ],
  },
  {
    key: 'differences',
    panelId: 'differences',
    short: 'Differences',
    accent: '#34d399',
    tabGlow: 'rgba(52,211,153,0.24)',
    glow: 'rgba(52,211,153,0.34)',
    world: './assets/nb3/world-differences.jpg',
    icon: './assets/nightfall/site-v8-icon-differences-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Spot & relax across 92 puzzles.',
    summary: 'Hand-crafted storybook scenes and K-Pop Spirit Hunters stages — zero ads, zero timers.',
    pills: ['iOS live · Android soon', '22 free levels', '£3.99 once', 'Zero ads'],
    price: '22 free levels · £3.99 one-time Full Unlock',
    phones: [
      { stem: 'site-v8/differences-packs', width: 780, height: 1696, isLight: true, alt: 'Let’s Build Differences Puzzle Packs screen featuring K-Pop Spirit Hunters and storybook worlds' },
      { stem: 'site-v8/differences-gameplay', width: 780, height: 1696, isLight: true, alt: 'Let’s Build Differences Cosy Cat Lounge gameplay with zoom and hint controls' },
    ],
  },
  {
    key: 'book-trails',
    panelId: 'book-trails',
    short: 'Book Trails',
    accent: '#60a5fa',
    tabGlow: 'rgba(96,165,250,0.24)',
    glow: 'rgba(96,165,250,0.34)',
    world: './assets/nb3/world-book-trails.jpg',
    icon: './assets/nightfall/site-v8-icon-book-trails-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    headline: 'Good books. Real journeys.',
    summary: 'Release physical books with a printable QR passport and follow the cities and notes they gather.',
    pills: ['iOS live · Android soon', 'Free', 'No account', 'No GPS tracking'],
    price: 'Free · No account or ads',
    phones: [
      { stem: 'site-v8/book-trails-stories', width: 780, height: 1691, isLight: true, alt: 'Let’s Build Book Trails Stories feed with travelling book handover note' },
      { stem: 'site-v8/book-trails-map', width: 780, height: 1691, isLight: true, alt: 'Let’s Build Book Trails illustrated world book map' },
    ],
  },
];

const live = spotlightApps.map((meta) => {
  const entry = catalogue.apps.find((a) => a.key === meta.key);
  if (!entry || entry.stage !== 'live' || !entry.appStoreUrl) {
    throw new Error(`Every featured app must have a verified live listing: ${meta.key}`);
  }
  return { ...entry, ...meta };
});

const upcomingMeta = {
  'family-memories': {
    colour: '#7dd3fc',
    icon: './assets/nightfall/site-v6-icon-family-memories-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    world: './assets/nb3/world-family-memories.jpg',
    copy: 'Catch photos, voices, quotes and children’s artwork in a private Family Circle.',
    androidSoon: true,
  },
  'paw-care': {
    colour: '#a78bfa',
    icon: './assets/nightfall/site-v4-icon-paw-care-160.webp',
    iconWidth: 160,
    iconHeight: 160,
    world: './assets/nb3/world-paw-care.jpg',
    copy: 'Keep your dog’s meals, medication, reminders and walks in one calm care log.',
    androidSoon: true,
  },
  weddings: {
    colour: '#f48fb1',
    icon: './assets/site-v8/icon-weddings-120.jpg',
    iconWidth: 120,
    iconHeight: 120,
    world: './assets/nb3/world-weddings.jpg',
    copy: 'Timelines, budgets, guests, tables and a private Planning Circle in one HQ.',
  },
};

const upcoming = catalogue.apps.filter((a) => a.stage !== 'live' && a.stage !== 'retired');
const route = (a) => (a.sitePath.startsWith('https:') ? a.sitePath : `.${a.sitePath}`);

const tabsHtml = live.map((a, index) => `        <button type="button" class="sp-tab" role="tab" id="tab-${a.panelId}" aria-controls="${a.panelId}" aria-selected="${index === 0}" data-spotlight="${a.panelId}" data-accent="${a.accent}" data-glow="${a.tabGlow}" data-world="${a.world}">
          <span class="apple-icon"><img${a.iconInset ? ' class="is-inset"' : ''} src="${a.icon}" width="${a.iconWidth}" height="${a.iconHeight}" loading="eager" decoding="async" alt="${escape(a.name)} app icon"></span>
          <span>${escape(a.short)}</span>
        </button>`).join('\n');

const panelsHtml = live.map((a, index) => {
  const iconLoading = index === 0 ? 'eager' : 'lazy';
  const phonesHtml = a.phones.map((p) => `            <div class="sp-phone${p.isLight ? ' is-light' : ''}"><img src="./assets/${p.stem}-180.jpg" srcset="./assets/${p.stem}-180.jpg 180w, ./assets/${p.stem}-780.jpg 780w" sizes="(max-width: 640px) 44vw, 220px" width="${p.width}" height="${p.height}" loading="${iconLoading}" decoding="async" alt="${escape(p.alt)}"></div>`).join('\n');
  return `        <article class="sp-panel" id="${a.panelId}" role="tabpanel" aria-labelledby="tab-${a.panelId}"${index === 0 ? '' : ' hidden'}>
          <div class="sp-copy">
            <div class="sp-head">
              <div class="sp-id">
                <span class="apple-icon"><img${a.iconInset ? ' class="is-inset"' : ''} src="${a.icon}" width="${a.iconWidth}" height="${a.iconHeight}" loading="${iconLoading}" decoding="async" alt="${escape(a.name)} app icon"></span>
                <div><small>${escape(a.category)}</small><strong>${escape(a.name)}</strong></div>
              </div>
              <span class="ed-status">Available on App Store</span>
            </div>
            <h2>${escape(a.headline)}</h2>
            <p>${escape(a.summary)}</p>
            <div class="sp-pills">${a.pills.map((pill) => `<span>${escape(pill)}</span>`).join('')}</div>
            <div class="sp-actions">
              <a class="ed-btn" href="${escape(a.appStoreUrl)}">Download on App Store ↗</a>
              <a class="ed-btn is-alt" href="${escape(route(a))}">View product page</a>
              <a class="sp-tf" href="./testflight/?app=${a.key}">TestFlight ↗</a>
            </div>
          </div>
          <div class="sp-phones">
${phonesHtml}
          </div>
        </article>`;
}).join('\n\n');

const upcomingHtml = upcoming.map((a) => {
  const u = upcomingMeta[a.key];
  const primaryHref = route(a);
  const primaryLabel = a.key === 'weddings' ? 'Visit wedding site ↗' : 'View product page →';
  return `        <article class="sp-mini-card" id="${a.key}" style="--c:${u.colour}">
          <div class="sp-mini-visual" aria-hidden="true">
            <div class="sp-mini-art" style="background-image:url('${u.world}')"></div>
            <span class="sp-mini-badge">${escape(a.stageLabel)}</span>
          </div>
          <div class="sp-mini-body">
            <div class="sp-mini-top">
              <span class="apple-icon"><img src="${u.icon}" width="${u.iconWidth}" height="${u.iconHeight}" loading="lazy" decoding="async" alt="${escape(a.name)} app icon"></span>
              <div><small>${escape(a.stageLabel)}${u.androidSoon ? ' · Android soon' : ''}</small><h3>${escape(a.name)}</h3></div>
            </div>
            <p>${escape(u.copy)}</p>
            <div class="sp-mini-links">
              <a href="${escape(primaryHref)}">${primaryLabel}</a>
              <a href="./testflight/?app=${a.key}">TestFlight ↗</a>
            </div>
          </div>
        </article>`;
}).join('\n\n');

const catalogueOrder = ['my-world', 'travel-plans', 'sentences', 'better-coffee', 'better-pictures', 'countdowns', 'differences', 'book-trails'];
const catalogueData = catalogueOrder.map((key) => {
  const a = live.find((item) => item.key === key);
  return {
    key: a.key,
    name: a.short,
    fullName: a.name,
    category: a.category,
    image: `./assets/${a.phones[0].stem}-780.jpg`,
    secondImage: `./assets/${a.phones[1].stem}-780.jpg`,
    icon: a.icon,
    accent: a.accent,
    glow: a.glow,
    description: a.promise,
    price: a.price,
    commercialModel: a.commercialModel,
    url: a.appStoreUrl,
    page: route(a),
    testflight: `./testflight/?app=${a.key}`,
    points: a.claims.slice(0, 3),
  };
});

const json = JSON.stringify(catalogueData).replaceAll('<', '\\u003c');
const webAnalytics = await readFile('scripts/templates/web-analytics.html', 'utf8');
const counterTotal = String(live.length).padStart(2, '0');

const html = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Let’s Build Apps HQ — Small Apps. Big Everyday.</title>
  <meta name="description" content="Independent Apple apps for coffee, photography, travel memories, early writing, everyday moments, trip planning, spot-the-difference puzzles and travelling books. Zero ads.">
  <meta name="theme-color" content="#080a0f"><link rel="canonical" href="https://letsbuildappshq.com/">
  <meta property="og:type" content="website"><meta property="og:url" content="https://letsbuildappshq.com/"><meta property="og:title" content="Let’s Build Apps HQ — Small Apps. Big Everyday."><meta property="og:description" content="Independent Apple apps for the places you go, the things you make and the little rituals in between."><meta property="og:image" content="https://letsbuildappshq.com/og-editorial.png">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@letsbuildappshq">
  <link rel="stylesheet" href="./assets/nightfall.css?v=20261231-craft"><link rel="stylesheet" href="./assets/nightfall-pages.css?v=20261231-craft"><script src="./assets/nightfall.js?v=20261231-craft" defer></script>
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: catalogue.brand.name, url: catalogue.brand.siteUrl, sameAs: [catalogue.brand.social.xUrl, catalogue.brand.social.instagramUrl, 'https://www.tiktok.com/@letsbuildappshq', catalogue.brand.social.youtubeUrl] })}</script>
  <script defer src="https://metrics.letsbuildappshq.com/script.js" data-website-id="fab9ea66-0dc3-4c96-8ee6-5e44e3d76300" data-domains="letsbuildappshq.com,www.letsbuildappshq.com"></script>
  <script defer src="./assets/analytics.js"></script>
</head>
<body class="nightfall homePage"><a class="skip" href="#products">Skip to the apps</a><div class="hq-page">
<header class="hq-nav">
  <a class="hq-logo" href="./" aria-label="Let’s Build Apps HQ home"><span class="hq-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>let’s build<small>apps hq</small></span></a>
  <nav class="hq-navlinks" aria-label="Primary navigation"><a href="#products">The apps</a><a href="./guides/">Guides</a><a href="#in-the-works">In the works</a><a href="./privacy/">Privacy</a><a href="./support/">Support</a><a class="hq-navcta" href="#download">Eight apps live ↗</a></nav>
  <details class="hq-mobile-nav"><summary>Menu <span aria-hidden="true">+</span></summary><nav aria-label="Mobile navigation"><a href="#products">The apps (8 live)</a><a href="./guides/">UK Guides</a><a href="#in-the-works">In the works (${upcoming.length})</a><a href="./testflight/">TestFlight</a><a href="./privacy/">Privacy</a><a href="./support/">Support</a></nav></details>
</header>

<main id="main">
  <section class="sp-section" id="products" aria-labelledby="hero-title" style="--spot-accent:#dc7b41;--spot-glow:rgba(220,123,65,0.22)">
    <canvas class="kd-canvas" aria-hidden="true"></canvas>
    <div class="sp-wrap">
      <div class="sp-top">
        <h1 id="hero-title">Small apps.<br><em>Big everyday.</em></h1>
        <p class="sp-lead">Tap an app to explore — eight indie apps live on the App Store, native Android versions on the way, zero ads.</p>
      </div>

      <div class="sp-picker" role="tablist" aria-label="Choose a live app">
        <span class="sp-tab-indicator" aria-hidden="true"></span>
${tabsHtml}
      </div>

      <div class="sp-stage" id="download">
        <div class="sp-stage-worlds" aria-hidden="true">
          <div class="sp-world-layer is-active" id="sp-world-a" style="background-image:url('${live[0].world}')"></div>
          <div class="sp-world-layer" id="sp-world-b"></div>
          <div class="sp-world-scrim"></div>
        </div>
${panelsHtml}

        <div class="sp-controls" aria-label="Switch spotlight app">
          <span class="sp-counter" id="sp-counter">01 / ${counterTotal}</span>
          <div class="sp-dots" aria-label="Jump to live app">
${live.map((a, index) => `            <button type="button" class="sp-dot" data-dot="${index}" aria-label="Show ${escape(a.short)}" aria-current="${index === 0 ? 'true' : 'false'}" style="--dot-accent:${a.accent}"></button>`).join('\n')}
          </div>
          <div class="sp-arrows">
            <button type="button" id="sp-prev" aria-label="Previous live app">←</button>
            <button type="button" id="sp-next" aria-label="Next live app">→</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="sp-craft" id="philosophy" aria-labelledby="craft-title">
    <div class="sp-wrap">
      <div class="sp-rowhead">
        <h2 id="craft-title">Built small. Built to last.</h2>
        <span>Every app in the studio follows the same quiet rules.</span>
      </div>
      <div class="sp-craft-grid">
        <article class="sp-craft-card" style="--craft-accent:#e89b3c">
          <div class="sp-craft-art">
            <img src="./assets/nb3/craft-focus-180.jpg" srcset="./assets/nb3/craft-focus-180.jpg 180w, ./assets/nb3/craft-focus-440.jpg 440w" sizes="(max-width: 640px) 128px, 148px" width="180" height="180" loading="lazy" decoding="async" alt="Smoked crystal prism refracting an amber light beam above a brushed titanium ring">
          </div>
          <small>01 · Zero ads</small>
          <h3>Calm, focused tools</h3>
          <p>No banners, pop-ups or attention traps. Every screen stays quiet and built for the moment in front of you.</p>
        </article>
        <article class="sp-craft-card" style="--craft-accent:#34d399">
          <div class="sp-craft-art">
            <img src="./assets/nb3/craft-privacy-180.jpg" srcset="./assets/nb3/craft-privacy-180.jpg 180w, ./assets/nb3/craft-privacy-440.jpg 440w" sizes="(max-width: 640px) 128px, 148px" width="180" height="180" loading="lazy" decoding="async" alt="Matte black anodized titanium aperture shield with an emerald optical core">
          </div>
          <small>02 · Private by default</small>
          <h3>Yours on your device</h3>
          <p>Photos, logs, routes and journals stay local by default — no forced accounts and no advertising SDKs.</p>
        </article>
        <article class="sp-craft-card" style="--craft-accent:#60a5fa">
          <div class="sp-craft-art">
            <img src="./assets/nb3/craft-apple-180.jpg" srcset="./assets/nb3/craft-apple-180.jpg 180w, ./assets/nb3/craft-apple-440.jpg 440w" sizes="(max-width: 640px) 128px, 148px" width="180" height="180" loading="lazy" decoding="async" alt="Brushed titanium and brass precision jewel compass with sapphire and amber highlights">
          </div>
          <small>03 · Apple-native craft</small>
          <h3>Honest pricing, real utility</h3>
          <p>Thoughtfully built for iPhone, iPad and widgets, with generous free starters and transparent unlocks.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="sp-upcoming" id="in-the-works" aria-labelledby="upcoming-title">
    <div class="sp-wrap">
      <div class="sp-rowhead">
        <h2 id="upcoming-title">In the works</h2>
        <span>Three more in TestFlight &amp; App Store prep.</span>
      </div>
      <div class="sp-mini-grid">
${upcomingHtml}
      </div>

      <div class="sp-social-bar" aria-label="Let’s Build Apps HQ social profiles">
        <span><strong>Follow @letsbuildappshq</strong> — release notes, demos &amp; walkthroughs</span>
        <div class="sp-social-links">
          <a href="https://www.instagram.com/letsbuildappshq/" rel="me noopener" target="_blank">Instagram ↗</a>
          <a href="https://www.tiktok.com/@letsbuildappshq" rel="me noopener" target="_blank">TikTok ↗</a>
          <a href="https://x.com/letsbuildappshq" rel="me noopener" target="_blank">X ↗</a>
          <a href="https://www.youtube.com/@letsbuildappshq" rel="me noopener" target="_blank">YouTube ↗</a>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="hq-footer"><span>© 2026 Let’s Build Apps HQ</span><div><a href="./guides/">Guides</a><a href="./testflight/">TestFlight</a><a href="./support/">Support</a><a href="./privacy/">Privacy</a><a href="https://www.instagram.com/letsbuildappshq/" rel="me noopener" target="_blank">Instagram</a><a href="https://www.tiktok.com/@letsbuildappshq" rel="me noopener" target="_blank">TikTok</a><a href="https://x.com/letsbuildappshq" rel="me noopener" target="_blank">X</a></div></footer>
</div>
<script type="application/json" id="site-catalogue">${json}</script>
${webAnalytics.trimEnd()}
</body></html>`;

await writeFile('public/index.html', html);
