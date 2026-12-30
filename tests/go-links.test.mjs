import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GO_APPS } from '../scripts/go-links-config.mjs';

const publicRoot = new URL('../public/', import.meta.url);

test('/apps/ bio launcher links directly to all 8 smart /go/<slug>/ routes', () => {
  const html = readFileSync(new URL('apps/index.html', publicRoot), 'utf8');
  assert.match(html, /<link rel="canonical" href="https:\/\/letsbuildappshq\.com\/apps\/">/);
  assert.match(html, /metrics\.letsbuildappshq\.com\/script\.js/);
  assert.match(html, /\.\.\/assets\/analytics\.js/);
  for (const app of GO_APPS) {
    assert.match(html, new RegExp(`href="\\.\\.\/go\/${app.slug}\/"`), `/apps/ links to /go/${app.slug}/`);
  }
});

test('all 8 /go/<slug>/ smart links have exact App Store ID, Umami tracking, noindex and Android handling', () => {
  for (const app of GO_APPS) {
    const rel = `go/${app.slug}/index.html`;
    assert.equal(existsSync(new URL(rel, publicRoot)), true, `${rel} exists`);
    const html = readFileSync(new URL(rel, publicRoot), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex,follow">/);
    assert.match(html, new RegExp(`app-id=${app.appleId}`));
    assert.match(html, new RegExp(app.appStoreUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(html, /metrics\.letsbuildappshq\.com\/script\.js/);
    assert.match(html, /\.\.\/\.\.\/assets\/analytics\.js/);
    assert.match(html, /Native Android Coming Soon/);
  }
});

test('friendly /go/<alias> redirects exist in public/_redirects', () => {
  const redirects = readFileSync(new URL('_redirects', publicRoot), 'utf8');
  for (const app of GO_APPS) {
    for (const alias of app.aliases || []) {
      assert.match(redirects, new RegExp(`^/go/${alias} /go/${app.slug}/ 302$`, 'm'));
    }
  }
});
