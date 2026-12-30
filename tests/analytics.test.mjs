import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = new URL('../public/', import.meta.url);
const analyticsSource = readFileSync(new URL('assets/analytics.js', root), 'utf8');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

function makeElement({ tag = 'a', href = null, dataset = {}, id = '', classes = [], parent = null, open = false, fields = {} } = {}) {
  const el = {
    tagName: tag.toUpperCase(),
    id,
    dataset,
    open,
    parentElement: parent,
    getAttribute(name) {
      if (name === 'href') return href;
      return null;
    },
    hasAttribute(name) {
      return name === 'href' && href !== null;
    },
    querySelector(sel) {
      const match = sel.match(/^\[name="([^"]+)"\]$/);
      if (match && match[1] in fields) return { value: fields[match[1]] };
      return null;
    },
    closest(selector) {
      const parts = selector.split(',').map((s) => s.trim());
      let cur = el;
      while (cur) {
        for (const part of parts) {
          if (part === 'a[href]' && cur.tagName === 'A' && cur.getAttribute('href') !== null) return cur;
          if (part === 'header' && cur.tagName === 'HEADER') return cur;
          if (part === 'footer' && cur.tagName === 'FOOTER') return cur;
          if (part.startsWith('.') && !part.includes('[') && !part.includes('>') && cur._classes.includes(part.slice(1))) return cur;
          if (part.startsWith('#') && cur.id === part.slice(1)) return cur;
          if (part === '.sp-tab[data-spotlight]' && cur._classes.includes('sp-tab') && cur.dataset.spotlight) return cur;
          if (part === 'button[data-feature]' && cur.tagName === 'BUTTON' && cur.dataset.feature) return cur;
          if (part === '.hq-filter[data-filter]' && cur._classes.includes('hq-filter') && cur.dataset.filter) return cur;
          if (part === 'button[data-preview]' && cur.tagName === 'BUTTON' && cur.dataset.preview) return cur;
          if (part === '.hq-mobile-nav > summary' && cur.tagName === 'SUMMARY' && cur.parentElement?._classes?.includes('hq-mobile-nav')) return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    },
    _classes: classes,
  };
  return el;
}

function runAnalytics({ pathname = '/', withUmami = true } = {}) {
  const events = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const timers = [];

  const document = {
    hidden: false,
    documentElement: { scrollHeight: 2000, clientHeight: 500, scrollTop: 0 },
    body: { scrollHeight: 2000 },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      docListeners.set(type, (docListeners.get(type) || []).filter((f) => f !== fn));
    },
    querySelector() {
      return null;
    },
  };

  const window = {
    location: {
      origin: 'https://letsbuildappshq.com',
      href: `https://letsbuildappshq.com${pathname}`,
      pathname,
    },
    innerHeight: 500,
    scrollY: 0,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      winListeners.set(type, (winListeners.get(type) || []).filter((f) => f !== fn));
    },
    requestAnimationFrame(fn) {
      fn();
      return 1;
    },
    setTimeout(fn, ms) {
      const id = timers.length + 1;
      timers.push({ id, fn, ms, cleared: false });
      return id;
    },
    clearTimeout(id) {
      const entry = timers.find((t) => t.id === id);
      if (entry) entry.cleared = true;
    },
  };

  if (withUmami) {
    window.umami = {
      track(name, data) {
        events.push({ name, data: JSON.parse(JSON.stringify(data)) });
      },
    };
  }

  vm.runInNewContext(analyticsSource, {
    window,
    document,
    URL,
    Date,
    Math,
    Set,
    queueMicrotask,
  });

  return {
    window,
    document,
    events,
    timers,
    click(target) {
      for (const fn of docListeners.get('click') || []) fn({ target });
    },
    submit(target) {
      for (const fn of docListeners.get('submit') || []) fn({ target });
    },
    scroll(y) {
      window.scrollY = y;
      for (const fn of winListeners.get('scroll') || []) fn({});
    },
  };
}

test('analytics tracks App Store, product, guide, TestFlight, social, spotlight, form, scroll and engaged events', () => {
  const ctx = runAnalytics({ pathname: '/' });

  const spotlight = makeElement({ tag: 'section', classes: ['sp-section'] });
  ctx.click(makeElement({ tag: 'button', classes: ['sp-tab'], dataset: { spotlight: 'better-pics' }, parent: spotlight }));
  ctx.click(makeElement({ tag: 'a', href: 'https://apps.apple.com/gb/app/lets-build-better-coffee/id6785081962', parent: spotlight }));
  ctx.click(makeElement({ tag: 'a', href: './family-memories/', parent: spotlight }));
  ctx.click(makeElement({ tag: 'a', href: './guides/home-espresso-dial-in-guide/', parent: makeElement({ tag: 'footer' }) }));
  ctx.click(makeElement({ tag: 'a', href: './testflight/?app=paw-care', parent: makeElement({ tag: 'section', classes: ['hq-coming'] }) }));
  ctx.click(makeElement({ tag: 'a', href: 'https://www.tiktok.com/@letsbuildappshq', parent: makeElement({ tag: 'footer' }) }));
  ctx.submit(makeElement({ tag: 'form', id: 'support-form', fields: { app: 'better-coffee', topic: 'bug' } }));

  ctx.scroll(600);
  ctx.scroll(600);
  ctx.scroll(1400);
  const timer = ctx.timers.find((t) => !t.cleared);
  assert.equal(timer.ms, 30_000);
  timer.fn();

  assert.deepEqual(ctx.events, [
    { name: 'spotlight_select', data: { control: 'spotlight_tab', value: 'better-pics', page: '/' } },
    { name: 'app_store_click', data: { app: 'better-coffee', app_id: '6785081962', placement: 'spotlight', page: '/' } },
    { name: 'product_page_click', data: { app: 'family-memories', placement: 'spotlight', page: '/' } },
    { name: 'guide_click', data: { guide: 'home-espresso-dial-in-guide', placement: 'footer', page: '/' } },
    { name: 'testflight_click', data: { app: 'paw-care', placement: 'upcoming_card', page: '/' } },
    { name: 'social_click', data: { network: 'tiktok', placement: 'footer', page: '/' } },
    { name: 'form_submit', data: { form: 'support', app: 'better-coffee', topic: 'bug', page: '/' } },
    { name: 'scroll_depth', data: { depth: 50, page: '/' } },
    { name: 'scroll_depth', data: { depth: 90, page: '/' } },
    { name: 'engaged_read', data: { seconds: 30, page: '/' } },
  ]);
});

test('analytics is cookieless and fails silently when Umami is unavailable', () => {
  const codeOnly = analyticsSource.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(codeOnly, /document\.cookie|localStorage|sessionStorage/);

  const ctx = runAnalytics({ pathname: '/', withUmami: false });
  assert.doesNotThrow(() => {
    ctx.click(makeElement({ tag: 'a', href: 'https://apps.apple.com/gb/app/lets-build-my-world/id6790905052' }));
    ctx.scroll(1500);
  });
});

test('every live non-redirect public HTML page loads first-party Umami and analytics.js', () => {
  const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
  const htmlFiles = walk(publicDir)
    .filter((f) => f.endsWith('.html') && !f.endsWith('/portaflow/index.html'))
    .sort();

  assert.equal(htmlFiles.length, 39, 'covers all 39 live public HTML pages (including /apps/ and 8 /go/<app>/ links)');

  for (const file of htmlFiles) {
    const rel = relative(publicDir, file);
    const html = readFileSync(file, 'utf8');
    const depth = rel.split('/').length - 1;
    const expectedSrc = rel === '404.html'
      ? '/assets/analytics.js'
      : depth === 0
        ? './assets/analytics.js'
        : `${'../'.repeat(depth)}assets/analytics.js`;

    assert.match(
      html,
      /<script defer src="https:\/\/metrics\.letsbuildappshq\.com\/script\.js" data-website-id="fab9ea66-0dc3-4c96-8ee6-5e44e3d76300" data-domains="letsbuildappshq\.com,www\.letsbuildappshq\.com"><\/script>/,
      `${rel} includes domain-scoped first-party Umami script`,
    );
    assert.ok(
      html.includes(`<script defer src="${expectedSrc}"></script>`),
      `${rel} includes ${expectedSrc}`,
    );
  }

  const privacy = readFileSync(new URL('privacy/index.html', root), 'utf8');
  assert.match(privacy, /self-hosted.*Umami/i);
  assert.match(privacy, /metrics\.letsbuildappshq\.com/);
  assert.match(privacy, /without setting cookies/i);
});
