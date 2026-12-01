import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
const truth = JSON.parse(read('tests/fixtures/app-truth-2026-11.json'));
const catalog = JSON.parse(read('marketing/apps.json'));
const travel = catalog.apps.find(app => app.key === 'travel-plans');
test('Travel Plans public identity and every purchase surface agree with pinned evidence', () => {
  assert.equal(travel.appleId, truth.travel.appleId);
  assert.equal(travel.publicVersion, truth.travel.version);
  assert.equal(travel.stage, 'live'); assert.equal(travel.appStoreUrl, truth.travel.listing);
  for (const file of ['public/index.html','public/travel-plans/index.html','public/travel-plans/privacy/index.html','public/privacy/index.html','public/press/index.html']) {
    const html = read(file);
    assert.match(html, /one.time.*Full Version|Full Version.*one.time/i, file);
    assert.match(html, /Previous paid buyers keep full access/i, file);
    assert.match(html, /(?:trip sync|synchronisation|CloudKit trip sync).*disabled|automatic trip sync.*not enabled/i, file);
    assert.match(html, /iCloud Drive/, file);
    assert.doesNotMatch(html, /build 37|Travel Plans Plus|Plus iCloud/, file);
  }
  assert.doesNotMatch(JSON.stringify(travel), /6770116855|£2.99|£19.99|TestFlight|CloudKit sync, sharing/);
});
test('Paw Care local-default and opted-in disclosures agree across public surfaces', () => {
  const policy = read('public/paw-care/privacy/index.html');
  for (const file of ['public/paw-care/privacy/index.html','public/privacy/index.html','public/index.html','public/paw-care/index.html']) {
    const html = read(file);
    assert.match(html, /optional.*(?:iCloud|CloudKit)|iCloud sync.*optional|iCloud sync or accept/i, file);
    assert.doesNotMatch(html, /local-only|does not transmit or sync|does not currently sync|100% private local|background location access is disabled/i, file);
  }
  for (const pattern of [/private CloudKit database/, /shared database/, /Invited participants/, /precise walk routes/, /sensitive/, /pauses transfers/, /owner.only deletion/, /Widgets, Live Activities/, /iPhone is locked/]) assert.match(policy, pattern);
});
test('built routes preserve the corrected disclosure text', async () => {
  execFileSync(process.execPath, ['scripts/build-sites.mjs'], {stdio:'pipe'});
  const {default: worker} = await import(new URL('../dist/server/index.js?truth', import.meta.url));
  for (const route of ['/travel-plans/','/travel-plans/privacy/','/paw-care/privacy/','/privacy/']) {
    const response = await worker.fetch(new Request('https://fixture.invalid'+route));
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, route.includes('paw-care') ? /CloudKit/ : /Full Version/);
    assert.doesNotMatch(html, /build 37|does not transmit or sync/);
  }
});
