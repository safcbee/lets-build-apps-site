import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const visibleText = html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ');

assert.doesNotMatch(html, /data-app-search|Search apps/i, 'production homepage has no dead search control');
assert.match(visibleText, /Small apps\. Big everyday\./, 'production homepage has the selected Nightfall hero');
assert.match(html, /href=["']#products["']/, 'homepage has a products anchor CTA');
assert.match(html, /href=["']#in-the-works["']/, 'homepage links to the pre-release catalogue');
assert.match(html, /href=["']#download["']|id=["']download["']/, 'homepage has a live-app download section');
assert.doesNotMatch(html, /href=["']\.\/press\/["']/, 'homepage does not link to retired press page');

for (const id of ['sentences', 'countdowns', 'my-world', 'family-memories', 'travel-plans', 'paw-care', 'perfect-coffee', 'better-pics', 'differences', 'book-trails', 'weddings']) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `homepage exposes ${id} product section`);
}
