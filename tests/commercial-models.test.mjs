import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../public/', import.meta.url);
const read = (relativePath) => readFileSync(new URL(relativePath, root), 'utf8');

test('product pages describe the verified commercial models', () => {
  const expectations = [
    ['sentences/index.html', /free starter experience/i, /one-time premium/i],
    ['countdowns/index.html', /Start free\. Unlock once\./i, /one-time purchase/i],
    ['my-world/index.html', /essentials stay free/i, /monthly, annual and lifetime/i],
    ['better-pics/index.html', /Free core\. One-time Pro\./i, /one lifetime purchase/i],
    ['family-memories/index.html', /Private TestFlight/i, /no public App Store or public TestFlight link/i],
    ['family-trips/index.html', /Retired/i, /no longer accepts testers/i],
    ['travel-plans/index.html', /unlimited local trips/i, /no account required/i],
    ['paw-care/index.html', /no subscription/i, /no account/i],
    ['perfect-coffee/index.html', /essentials stay free/i, /monthly, annually or with one lifetime purchase/i],
    ['differences/index.html', /18 levels free/i, /£3\.99 UK one-time purchase/i, /Zero ads and zero subscriptions/i],
    ['book-trails/index.html', /Free on the App Store/i, /no subscription/i, /no account required/i],
  ];

  for (const [relativePath, ...patterns] of expectations) {
    const html = read(relativePath);
    for (const pattern of patterns) {
      assert.match(html, pattern, `${relativePath} is missing ${pattern}`);
    }
  }
});

test('Better Coffee describes its free and Pro boundary accurately', () => {
  const coffee = read('perfect-coffee/index.html');
  const privacy = read('privacy/index.html');

  assert.doesNotMatch(coffee, /No extras to buy/i);
  assert.match(coffee, /Manual logging, manual beans, every experience level, basic coaching and full backup stay free/i);
  assert.match(privacy, /Better Coffee Pro monthly, annual and lifetime options are processed by Apple through StoreKit/i);
});
