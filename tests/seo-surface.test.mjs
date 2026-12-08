import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../public/', import.meta.url);
const livePages = [
  ['sentences/index.html', '6761413051'],
  ['countdowns/index.html', '6777798794'],
  ['my-world/index.html', '6790905052'],
  ['better-pics/index.html', '6794868739'],
  ['perfect-coffee/index.html', '6785081962'],
  ['differences/index.html', '6839370198'],
  ['book-trails/index.html', '6829547706'],
];

test('robots exposes the root sitemap', () => {
  const robots = readFileSync(new URL('robots.txt', root), 'utf8');
  assert.match(robots, /^User-agent: \*/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/letsbuildappshq\.com\/sitemap\.xml$/m);
});

test('sitemap lists canonical public pages and excludes legacy redirects', () => {
  const sitemap = readFileSync(new URL('sitemap.xml', root), 'utf8');
  for (const route of ['/', '/sentences/', '/countdowns/', '/my-world/', '/better-pics/', '/differences/', '/differences/privacy/', '/book-trails/', '/book-trails/privacy/', '/family-memories/', '/family-memories/privacy/', '/privacy/', '/support/', '/testflight/']) {
    assert.match(sitemap, new RegExp(`<loc>https://letsbuildappshq\\.com${route.replaceAll('/', '\\/')}</loc>`));
  }
  assert.doesNotMatch(sitemap, /\/portaflow\/|\/press\//);
});

test('every live app page has canonical, social, Smart App Banner and software metadata', () => {
  for (const [page, appleId] of livePages) {
    const html = readFileSync(new URL(page, root), 'utf8');
    assert.match(html, /<link rel="canonical" href="https:\/\/letsbuildappshq\.com\//);
    assert.match(html, /<meta property="og:title"/);
    assert.match(html, /<meta property="og:image"/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(html, new RegExp(`<meta name="apple-itunes-app" content="app-id=${appleId}">`));
    assert.match(html, /"@type":"SoftwareApplication"/);
    assert.match(html, new RegExp(`"downloadUrl":"https://apps\\.apple\\.com/gb/app/[^\"]+/id${appleId}"`));
    assert.doesNotMatch(html, /aggregateRating|reviewRating/);
  }
});

test('retired press route is removed and redirected cleanly to the homepage', () => {
  assert.equal(existsSync(new URL('press/index.html', root)), false);
  const redirects = readFileSync(new URL('_redirects', root), 'utf8');
  assert.match(redirects, /^\/press \/ 301$/m);
  assert.match(redirects, /^\/press\/ \/ 301$/m);
});
