/* Cookieless custom event instrumentation for Umami Analytics on letsbuildappshq.com.
 * Uses no cookies, no browser storage and no personal data.
 * Fails silently if window.umami is blocked or unavailable.
 */
(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__lbhqAnalyticsBound) return;
  window.__lbhqAnalyticsBound = true;

  const PRODUCT_ROUTES = new Set([
    'sentences',
    'countdowns',
    'my-world',
    'paw-care',
    'perfect-coffee',
    'family-memories',
    'family-trips',
    'travel-plans',
    'better-pics',
    'differences',
    'book-trails',
  ]);

  function normalisePath(pathname) {
    if (!pathname || pathname === '/index.html') return '/';
    const cleaned = pathname.replace(/\/index\.html$/i, '/');
    return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
  }

  function send(eventName, data) {
    try {
      const umami = window.umami;
      if (!umami || typeof umami.track !== 'function') return;
      umami.track(eventName, data);
    } catch {
      /* Never interrupt visitor navigation or interactions. */
    }
  }

  function inferPlacement(el) {
    if (!el || typeof el.closest !== 'function') return 'page';
    if (el.closest('.hq-mobile-nav, #mobile-nav-drawer, .mobileDrawer')) return 'mobile_drawer';
    if (el.closest('header, .hq-nav')) return 'nav';
    if (el.closest('footer, .hq-footer')) return 'footer';
    if (el.closest('.sp-section')) return 'spotlight';
    if (el.closest('.kd-lighttable')) return 'light_table';
    if (el.closest('.downloadList, .hq-download, .closingDownloads')) return 'closing_grid';
    if (el.closest('.hq-coming, #in-the-works')) return 'upcoming_card';
    if (el.closest('.hq-appcard, .appPanel, #products')) return 'product_card';
    if (el.closest('.ctaSection, .ctaBox')) return 'cta';
    if (el.closest('.nf-hero, .hero')) return 'hero';
    if (currentPage().startsWith('/guides/')) return 'guide';
    return 'page';
  }

  function parseAppStoreLink(url) {
    const idMatch = url.pathname.match(/\/id(\d+)/i);
    const slugMatch = url.pathname.match(/\/app\/([^/]+)\//i);
    const rawSlug = slugMatch ? slugMatch[1].toLowerCase() : 'unknown';
    const app = rawSlug.replace(/^lets-build-/, '');
    return {
      app,
      app_id: idMatch ? idMatch[1] : 'unknown',
    };
  }

  function socialNetwork(hostname) {
    const host = hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'x.com' || host === 'twitter.com') return 'x';
    if (host === 'instagram.com') return 'instagram';
    if (host === 'tiktok.com') return 'tiktok';
    if (host === 'youtube.com' || host === 'youtu.be') return 'youtube';
    return null;
  }

  function currentPage() {
    return normalisePath(window.location.pathname);
  }

  /* 1. Click tracking across navigation, spotlight, apps, guides, TestFlight, social and outbound links */
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      const page = currentPage();

      /* Homepage 1-screen spotlight tabs, hero dock, filters and quick-look previews */
      const spTab = target.closest('.sp-tab[data-spotlight]');
      if (spTab) {
        send('spotlight_select', { control: 'spotlight_tab', value: spTab.dataset.spotlight || 'unknown', page });
        return;
      }
      const featureBtn = target.closest('button[data-feature]');
      if (featureBtn) {
        send('spotlight_select', { control: 'hero_dock', value: featureBtn.dataset.feature || 'unknown', page });
        return;
      }
      const filterBtn = target.closest('.hq-filter[data-filter]');
      if (filterBtn) {
        send('spotlight_select', { control: 'filter', value: filterBtn.dataset.filter || 'unknown', page });
        return;
      }
      const previewBtn = target.closest('button[data-preview]');
      if (previewBtn) {
        send('spotlight_select', { control: 'quick_look', value: previewBtn.dataset.preview || 'unknown', page });
        return;
      }

      /* Mobile navigation summary open */
      const mobileSummary = target.closest('.hq-mobile-nav > summary');
      if (mobileSummary) {
        const details = mobileSummary.parentElement;
        if (details && !details.open) {
          send('demo_interact', { action: 'mobile_menu_open', page });
        }
        return;
      }

      /* Sentences page interactive demo */
      if (target.closest('#reset-sentence')) {
        send('demo_interact', { action: 'sentence_reset', page });
        return;
      }
      if (target.closest('#replay-trace')) {
        send('demo_interact', { action: 'trace_replay', page });
        return;
      }
      if (target.closest('#word-bank .word-card')) {
        if (!window.__lbhqSentenceStarted) {
          window.__lbhqSentenceStarted = true;
          send('demo_interact', { action: 'sentence_start', page });
        }
        if (typeof queueMicrotask === 'function') {
          queueMicrotask(() => {
            const msg = document.querySelector('#demo-message')?.textContent || '';
            if (!window.__lbhqSentenceCompleted && /You built it!/i.test(msg)) {
              window.__lbhqSentenceCompleted = true;
              send('demo_interact', { action: 'sentence_complete', page });
            }
          });
        }
        return;
      }

      const link = target.closest('a[href]');
      if (!link) return;

      const rawHref = (link.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#')) return;

      const placement = inferPlacement(link);

      let url;
      try {
        url = new URL(rawHref, window.location.href);
      } catch {
        return;
      }
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

      const host = url.hostname.toLowerCase();

      /* App Store outbound conversion clicks */
      if (host === 'apps.apple.com') {
        const { app, app_id } = parseAppStoreLink(url);
        send('app_store_click', { app, app_id, placement, page });
        return;
      }

      /* Official social profile clicks (X, Instagram, TikTok, YouTube) */
      const network = socialNetwork(host);
      if (network) {
        send('social_click', { network, placement, page });
        return;
      }

      /* Weddings subdomain links */
      if (host === 'weddings.letsbuildappshq.com') {
        const isSupport = url.pathname.toLowerCase().includes('support');
        send(isSupport ? 'contact_click' : 'product_page_click', {
          ...(isSupport ? { channel: 'weddings_support' } : { app: 'weddings' }),
          placement,
          page,
        });
        return;
      }

      /* Internal links on the same origin */
      if (url.origin === window.location.origin) {
        const destPath = normalisePath(url.pathname);
        if (destPath === page && !url.search) return;
        const segments = destPath.split('/').filter(Boolean);
        const first = segments[0] || '';
        const last = segments[segments.length - 1] || '';

        if (first === 'testflight') {
          const app = (url.searchParams.get('app') || 'any').toLowerCase();
          send('testflight_click', { app, placement, page });
          return;
        }
        if (first === 'guides') {
          const guide = segments[1] || 'hub';
          send('guide_click', { guide, placement, page });
          return;
        }
        if (last === 'privacy') {
          send('navigation_click', {
            target: 'privacy',
            app: PRODUCT_ROUTES.has(first) ? first : 'site',
            placement,
            page,
          });
          return;
        }
        if (first === 'support') {
          const topic = (url.searchParams.get('topic') || 'general').toLowerCase();
          send('navigation_click', { target: 'support', topic, placement, page });
          return;
        }
        if (PRODUCT_ROUTES.has(first) && segments.length === 1) {
          send('product_page_click', { app: first, placement, page });
        }
        return;
      }

      /* Any other external link (host only, no query/PII) */
      send('outbound_click', { host, placement, page });
    },
    true,
  );

  /* 2. Support & TestFlight form submissions (selected app & topic only — zero PII) */
  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!form || form.id !== 'support-form') return;
      const appField = form.querySelector('[name="app"]');
      const topicField = form.querySelector('[name="topic"]');
      const app = (appField && appField.value ? appField.value : 'unknown').toLowerCase();
      const topic = (topicField && topicField.value ? topicField.value : 'unknown').toLowerCase();
      const formType = topic === 'testflight' || currentPage() === '/testflight/' ? 'testflight' : 'support';
      send('form_submit', { form: formType, app, topic, page: currentPage() });
    },
    true,
  );

  /* 3. Scroll depth milestones (50% and 90%, once per page load) */
  const scrollMilestones = [50, 90];
  const firedScroll = new Set();
  let scrollQueued = false;

  function checkScroll() {
    scrollQueued = false;
    const docEl = document.documentElement;
    const body = document.body;
    const scrollHeight = Math.max(docEl ? docEl.scrollHeight : 0, body ? body.scrollHeight : 0);
    const viewport = window.innerHeight || (docEl ? docEl.clientHeight : 0) || 0;
    const maxScroll = scrollHeight - viewport;
    if (maxScroll <= 0) return;

    const scrollTop = window.scrollY || (docEl ? docEl.scrollTop : 0) || 0;
    const percent = Math.round(((scrollTop + viewport) / scrollHeight) * 100);
    const page = currentPage();

    for (const milestone of scrollMilestones) {
      if (percent >= milestone && !firedScroll.has(milestone)) {
        firedScroll.add(milestone);
        send('scroll_depth', { depth: milestone, page });
      }
    }
    if (firedScroll.size === scrollMilestones.length) {
      window.removeEventListener('scroll', onScroll);
    }
  }

  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(checkScroll);
    } else {
      checkScroll();
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  /* 4. Engaged read timer (30s of active foreground tab time, once per page load) */
  const ENGAGED_MS = 30_000;
  let elapsedMs = 0;
  let visibleSince = document.hidden ? null : Date.now();
  let engagedTimer = null;
  let engagedSent = false;

  function scheduleEngaged() {
    if (engagedSent || document.hidden) return;
    const remaining = Math.max(0, ENGAGED_MS - elapsedMs);
    engagedTimer = window.setTimeout(() => {
      engagedTimer = null;
      if (engagedSent || document.hidden) return;
      engagedSent = true;
      send('engaged_read', { seconds: 30, page: currentPage() });
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }, remaining);
  }

  function onVisibilityChange() {
    if (engagedSent) return;
    if (document.hidden) {
      if (visibleSince !== null) {
        elapsedMs += Date.now() - visibleSince;
        visibleSince = null;
      }
      if (engagedTimer !== null) {
        window.clearTimeout(engagedTimer);
        engagedTimer = null;
      }
    } else {
      visibleSince = Date.now();
      scheduleEngaged();
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  scheduleEngaged();
})();
