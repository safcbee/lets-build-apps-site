import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../public/', import.meta.url);
const guides = [
  ['uk-family-holiday-packing-and-itinerary-guide', '6808593913'],
  ['private-travel-map-and-memory-journal-guide', '6790905052'],
  ['calm-uk-handwriting-and-sentence-practice-guide', '6761413051'],
  ['family-countdowns-and-milestone-widgets-guide', '6777798794'],
  ['camera-starting-settings-for-kids-pets-and-changing-light', '6794868739'],
  ['home-espresso-dial-in-guide', '6785081962'],
];

test('guides hub and all 6 SEO guide pages exist with canonical, Smart App Banner, FAQ JSON-LD and sitemap entries', () => {
  const sitemap = readFileSync(new URL('sitemap.xml', root), 'utf8');
  assert.ok(existsSync(new URL('guides/index.html', root)));
  assert.match(sitemap, /https:\/\/letsbuildappshq\.com\/guides\//);

  for (const [slug, appleId] of guides) {
    const html = readFileSync(new URL(`guides/${slug}/index.html`, root), 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://letsbuildappshq\\.com/guides/${slug}/">`));
    assert.match(html, new RegExp(`<meta name="apple-itunes-app" content="app-id=${appleId}">`));
    assert.match(html, /"@type":\s*"FAQPage"/);
    assert.doesNotMatch(html, /apps\.leary\.cloud|aggregateRating|reviewRating/);
    assert.match(sitemap, new RegExp(`https://letsbuildappshq\\.com/guides/${slug}/`));
    assert.match(html, /https:\/\/www\.instagram\.com\/letsbuildappshq\//);
    assert.match(html, /https:\/\/www\.tiktok\.com\/@letsbuildappshq/);
    assert.match(html, /https:\/\/x\.com\/letsbuildappshq/);
  }

  for (const page of ['index.html', 'guides/index.html']) {
    const html = readFileSync(new URL(page, root), 'utf8');
    assert.match(html, /https:\/\/www\.instagram\.com\/letsbuildappshq\//);
    assert.match(html, /https:\/\/www\.tiktok\.com\/@letsbuildappshq/);
    assert.match(html, /https:\/\/x\.com\/letsbuildappshq/);
  }
});
