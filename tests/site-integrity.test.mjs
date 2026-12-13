import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const pages = [
  'index.html',
  'sentences/index.html',
  'countdowns/index.html',
  'paw-care/index.html',
  'paw-care/privacy/index.html',
  'perfect-coffee/index.html',
  'family-memories/index.html',
  'family-memories/privacy/index.html',
  'family-trips/index.html',
  'travel-plans/index.html',
  'travel-plans/privacy/index.html',
  'better-pics/index.html',
  'better-pics/privacy/index.html',
  'differences/index.html',
  'differences/privacy/index.html',
  'book-trails/index.html',
  'book-trails/privacy/index.html',
  'my-world/index.html',
  'privacy/index.html',
  'support/index.html',
  'testflight/index.html',
  'portaflow/index.html',
];

const appPages = [
  'sentences/index.html',
  'countdowns/index.html',
  'paw-care/index.html',
  'perfect-coffee/index.html',
  'family-memories/index.html',
  'family-trips/index.html',
  'travel-plans/index.html',
  'better-pics/index.html',
  'differences/index.html',
  'book-trails/index.html',
  'my-world/index.html',
];

const root = new URL('../public/', import.meta.url);

function read(page) {
  return readFileSync(new URL(page, root), 'utf8');
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
}

for (const page of pages) {
  const html = read(page);
  assert.match(html, /Let(?:'|&apos;|’)s Build Apps/, `${page} keeps site branding`);

  for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    const target = match[1];
    if (
      target.startsWith('http') ||
      target.startsWith('mailto:') ||
      target.startsWith('data:') ||
      target.startsWith('#')
    ) {
      continue;
    }

    const cleanTarget = target.split('#')[0].split('?')[0];
    if (!cleanTarget) continue;

    const candidate = normalize(join(dirname(page), cleanTarget));
    const resolved = cleanTarget.endsWith('/') ? join(candidate, 'index.html') : candidate;
    assert.equal(existsSync(new URL(resolved, root)), true, `${page} links to existing local file: ${target}`);
  }

  for (const match of html.matchAll(/\bhref=["']#([^"']+)["']/gi)) {
    const id = match[1];
    assert.match(html, new RegExp(`\\bid=["']${id}["']`), `${page} has target for #${id}`);
  }

  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    assert.match(tag, /\balt=["'][^"']+["']/i, `${page} image has non-empty alt text: ${tag}`);
  }
}

for (const page of appPages) {
  const html = read(page);
  assert.match(html, /href=["']\.\.\/["']/, `${page} links back to the homepage`);
  if (
    page === 'travel-plans/index.html' ||
    page === 'family-memories/index.html' ||
    page === 'family-trips/index.html' ||
    page === 'paw-care/index.html' ||
    page === 'better-pics/index.html' ||
    page === 'differences/index.html' ||
    page === 'book-trails/index.html'
  ) {
    assert.match(html, /href=["']\.\/privacy\/["']/, `${page} links to its app-specific Privacy policy`);
  } else {
    assert.match(html, /href=["']\.\.\/privacy\/(?:#[^"']+)?["']/, `${page} links to Privacy`);
  }
  assert.match(html, /href=["'][^"']*support\//g, `${page} links to support`);
}

const home = read('index.html');
assert.match(home, /href=["']\.\/support\/["']/, 'homepage links to support');
assert.match(home, /href=["']\.\/privacy\/["']/, 'homepage links to Privacy');
assert.doesNotMatch(home, /href=["']\.\/press\/["']/, 'homepage does not link to retired press page');
assert.match(home, /href=["']https:\/\/x\.com\/letsbuildappshq["']/, 'homepage links to the verified X profile');
assert.match(home, /href=["']https:\/\/www\.instagram\.com\/letsbuildappshq\/["']/, 'homepage links to the verified Instagram profile');
assert.match(home, /href=["']https:\/\/www\.tiktok\.com\/@letsbuildappshq["']/, 'homepage links to the verified TikTok profile');
assert.match(home, /href=["']https:\/\/www\.youtube\.com\/@letsbuildappshq["']/, 'homepage links to the verified YouTube channel');
assert.match(home, /"sameAs":\["https:\/\/x\.com\/letsbuildappshq","https:\/\/www\.instagram\.com\/letsbuildappshq\/","https:\/\/www\.tiktok\.com\/@letsbuildappshq","https:\/\/www\.youtube\.com\/@letsbuildappshq"\]/, 'homepage publishes social identity metadata');
assert.match(home, /Small apps\.<br><em>Big everyday\.<\/em>/, 'homepage uses the selected Nightfall experience');
assert.equal((visibleText(home).match(/\bView product page\b/g) || []).length, 10, 'homepage has a visible product page link for each active product page');
assert.doesNotMatch(home, /testflight\/\?app=family-trips/, 'retired Family Trips is not promoted for testing');
assert.match(
  home,
  /Let’s Build My World[\s\S]*?Available on App Store[\s\S]*?https:\/\/apps\.apple\.com\/gb\/app\/lets-build-my-world\/id6790905052/,
  'homepage reports My World as live and links to its verified listing',
);
assert.match(
  home,
  /Let’s Build Better Pictures[\s\S]*?Available on App Store[\s\S]*?https:\/\/apps\.apple\.com\/gb\/app\/lets-build-better-pictures\/id6794868739/,
  'homepage reports Better Pictures as live and links to its verified listing',
);
assert.match(
  home,
  /Let’s Build Differences[\s\S]*?Available on App Store[\s\S]*?https:\/\/apps\.apple\.com\/gb\/app\/lets-build-differences\/id6839370198/,
  'homepage reports Differences as live and links to its verified listing',
);
assert.match(
  home,
  /Let’s Build Book Trails[\s\S]*?Available on App Store[\s\S]*?https:\/\/apps\.apple\.com\/gb\/app\/lets-build-book-trails\/id6829547706/,
  'homepage reports Book Trails as live and links to its verified listing',
);

const privacy = read('privacy/index.html');
assert.match(privacy, /Last updated:\s*13 December 2026/, 'privacy policy shows its current revision date');
assert.match(privacy, /href=["'][^"']*support\//g, 'privacy page exposes the private support form');
assert.match(
  privacy,
  /Better Coffee Pro monthly, annual and lifetime options are processed by Apple through StoreKit/,
  'privacy page describes the optional Better Coffee Pro purchase model',
);

const sentences = read('sentences/index.html');
const sentencesPrivacySection = privacy.match(
  /<section\s+id=["']sentences-privacy["'][^>]*>[\s\S]*?<\/section>/i,
);
assert.ok(sentencesPrivacySection, 'privacy page contains the Let’s Build Sentences section');
const sentencesPersonalVoiceClaims = [
  ['sentences/index.html', visibleText(sentences)],
  ['privacy/index.html#sentences-privacy', visibleText(sentencesPrivacySection[0])],
]
  .filter(([, text]) => /\bPersonal Voice\b/i.test(text))
  .map(([page]) => page);
assert.deepEqual(
  sentencesPersonalVoiceClaims,
  [],
  'Sentences product and privacy copy stays fail-closed against Personal Voice claims until authoritative current source and entitlement evidence explicitly enable the feature',
);

const coffee = read('perfect-coffee/index.html');
assert.match(coffee, /Essentials stay free/i, 'Better Coffee describes its free essentials');
assert.match(coffee, /Optional Better Coffee Pro/i, 'Better Coffee describes its optional Pro model');
assert.match(coffee, /Available on (?:the )?App Store/i, 'Better Coffee reports its verified public release');
assert.match(coffee, /£2\.99 monthly, £19\.99 annually or £39\.99 lifetime/i, 'Better Coffee publishes its confirmed UK Pro prices');
assert.match(coffee, /34 roaster sources/i, 'Better Coffee publishes the current roaster discovery breadth');
assert.doesNotMatch(coffee, /No extras to buy/i, 'Better Coffee does not imply there is no purchase');
assert.match(home, /Optional Better Coffee Pro/, 'homepage describes the Better Coffee Pro model');
assert.match(home, /id=["']perfect-coffee["'][\s\S]*?Available on App Store[\s\S]*?Let’s Build Better Coffee/, 'homepage reports Better Coffee is live');

const travelPlans = read('travel-plans/index.html');
assert.match(travelPlans, /Plan · Ideas · Essentials/, 'Travel Plans reflects the journal navigation');
assert.match(travelPlans, /Unlimited local trips/, 'Travel Plans reflects the current unlimited local experience');
assert.match(travelPlans, /No account required/, 'Travel Plans explains the current account-free experience');
assert.match(travelPlans, /photo-covered trips/, 'Travel Plans describes its photo-led journal shelf');
assert.match(travelPlans, /tapping their dates/, 'Travel Plans describes tappable day dates');
assert.doesNotMatch(travelPlans, /Travel Plans Plus|first trip is free|£2\.99 monthly|Trip Ready|Trips, Current and Me/i, 'Travel Plans removes retired subscription and navigation claims');

const travelPrivacy = read('travel-plans/privacy/index.html');
assert.match(travelPrivacy, /does not require an account, Sign in with Apple login or Supabase account/, 'Travel Plans privacy reflects the mounted V2 app');
assert.match(travelPrivacy, /booking files only: trip facts remain stored locally/, 'Travel Plans privacy describes the optional iCloud Drive boundary');
assert.match(travelPrivacy, /stops loading trips and preserves the existing store and files/, 'Travel Plans privacy describes fail-closed local-store access');
assert.match(travelPrivacy, /does not automatically move, delete or replace an unreadable database/, 'Travel Plans never promises automatic database replacement');
assert.match(travelPrivacy, /covers Travel Plans 2\.0/, 'Travel Plans privacy identifies the current implementation');

const familyMemories = read('family-memories/index.html');
assert.match(familyMemories, /Keep the <em>little things\.<\/em>/, 'Family Memories uses the approved Design 1 headline');
assert.match(familyMemories, /Art Alive/, 'Family Memories explains Art Alive');
assert.match(familyMemories, /voice or video/i, 'Family Memories keeps voice and video with artwork');
assert.match(familyMemories, /Journaling Suggestions/, 'Family Memories explains the explicit Apple suggestion flow');
assert.match(familyMemories, /Private TestFlight/, 'Family Memories reports its current private distribution state');

const familyMemoriesPrivacy = read('family-memories/privacy/index.html');
assert.match(familyMemoriesPrivacy, /Last updated:\s*5 September 2026/, 'Family Memories privacy shows its current revision date');
assert.match(familyMemoriesPrivacy, /Apple CloudKit and CKShare/, 'Family Memories privacy explains optional Apple family sharing');
assert.match(familyMemoriesPrivacy, /does not send this information to a developer server or an external language-model provider/i, 'Family Memories privacy explains Day Weave processing');

const betterPics = read('better-pics/index.html');
assert.match(betterPics, /Available on App Store/, 'Better Pictures reports its live availability');
assert.match(betterPics, /https:\/\/apps\.apple\.com\/gb\/app\/lets-build-better-pictures\/id6794868739/, 'Better Pictures links to its verified App Store listing');
assert.match(betterPics, /Canon, Nikon, Sony, Fujifilm, OM System and Panasonic/, 'Better Pictures reflects its current multi-brand kit');
assert.match(betterPics, /one lifetime purchase/i, 'Better Pictures describes the current one-time Pro model');
assert.match(betterPics, /what you(?:’|')re photographing, which lens is mounted/i, 'Better Pictures explains the guided settings workflow');
assert.match(betterPics, /original is not uploaded/i, 'Better Pics explains its on-device photo handling');
assert.match(betterPics, /not endorsed by Canon, Nikon, Sony, Fujifilm, OM System or Panasonic/i, 'Better Pictures includes its manufacturer independence disclaimer');
assert.match(betterPics, /href=["']\.\/privacy\/["']/, 'Better Pics links to its dedicated privacy policy');
assert.match(betterPics, /https:\/\/letsbuildappshq\.com\/og-editorial\.png/, 'Better Pictures publishes the refreshed Let’s Build Apps HQ social card');

const myWorld = read('my-world/index.html');
assert.match(myWorld, /Available on App Store/, 'My World reports its live availability');
assert.match(myWorld, /https:\/\/apps\.apple\.com\/gb\/app\/lets-build-my-world\/id6790905052/, 'My World links to its verified App Store listing');
assert.match(myWorld, /countries, regions, cities, airports and all 50 US states/i, 'My World describes the current place coverage');
assert.match(myWorld, /Photo Discovery analyses dates and locations on-device/i, 'My World explains on-device Photo Discovery');
assert.match(myWorld, /href=["']\.\.\/privacy\/#my-world-privacy["']/, 'My World links to its privacy summary');

const betterPicsPrivacy = read('better-pics/privacy/index.html');
assert.match(betterPicsPrivacy, /Last updated:\s*5 September 2026/, 'Better Pics privacy shows its current revision date');
assert.match(betterPicsPrivacy, /up to 20 small review summaries/i, 'Better Pics privacy describes local review history');
assert.match(betterPicsPrivacy, /GPS coordinates and camera serial number are not displayed or written to review history/, 'Better Pics privacy excludes sensitive metadata from history');
assert.match(betterPicsPrivacy, /href=["'][^"']*support\//g, 'Better Pics privacy exposes the privacy contact');

const differences = read('differences/index.html');
assert.match(differences, /Available on App Store/, 'Differences reports its live availability');
assert.match(differences, /https:\/\/apps\.apple\.com\/gb\/app\/lets-build-differences\/id6839370198/, 'Differences links to its verified App Store listing');
assert.match(differences, /72 original, hand-crafted storybook scenes/i, 'Differences reflects its 72 hand-crafted scenes');
assert.match(differences, /K-Pop Spirit Hunters/i, 'Differences describes the K-Pop Spirit Hunters Special World');
assert.match(differences, /Data Not Collected/, 'Differences discloses its Data Not Collected App Store label');
assert.match(differences, /href=["']\.\/privacy\/["']/, 'Differences links to its dedicated privacy policy');

const differencesPrivacy = read('differences/privacy/index.html');
assert.match(differencesPrivacy, /Data Not Collected/, 'Differences privacy confirms Data Not Collected');
assert.match(differencesPrivacy, /href=["'][^"']*support\//g, 'Differences privacy exposes the privacy contact');

const bookTrails = read('book-trails/index.html');
assert.match(bookTrails, /Available on App Store/, 'Book Trails reports its live availability');
assert.match(bookTrails, /https:\/\/apps\.apple\.com\/gb\/app\/lets-build-book-trails\/id6829547706/, 'Book Trails links to its verified App Store listing');
assert.match(bookTrails, /QR book passport/i, 'Book Trails explains QR book passports');
assert.match(bookTrails, /No GPS tracking/i, 'Book Trails makes its no-GPS-tracking boundary explicit');
assert.match(bookTrails, /href=["']\.\/privacy\/["']/, 'Book Trails links to its dedicated privacy policy');

const bookTrailsPrivacy = read('book-trails/privacy/index.html');
assert.match(bookTrailsPrivacy, /Opt-in shared journeys/i, 'Book Trails privacy explains opt-in sharing');
assert.match(bookTrailsPrivacy, /Photos always stay on your device/i, 'Book Trails privacy confirms photos remain local');
assert.match(bookTrailsPrivacy, /href=["'][^"']*support\//g, 'Book Trails privacy exposes the privacy contact');

const allText = pages.map((page) => visibleText(read(page))).join(' ');
const allHtml = pages.map((page) => read(page)).join(' ');
assert.doesNotMatch(allText, /support@letsbuildapps\.io/i, 'old support email is removed');
assert.doesNotMatch(allText, /leary\.cloud|SAFCMedia/i, 'legacy domains and company references are removed');
assert.match(allText, /© 2026 Let’s Build Apps HQ/, 'copyright is attributed to Let’s Build Apps HQ');
assert.doesNotMatch(allHtml, /Brian Leary/i, 'personal name is removed from public pages and structured metadata');
assert.doesNotMatch(allText, /Good Habits/i, 'retired Good Habits product is removed');
assert.doesNotMatch(allText, /Portaflow cards|Portaflow navigation/i, 'Portaflow does not appear as primary product content');
assert.doesNotMatch(allText, /Future Projects|Concept Stage/i, 'placeholder homepage sections are removed');
assert.doesNotMatch(
  allText,
  /No pretend launch dates|invented claims|The house rules|not a marketing mock-up|Generated from the submitted app|Name withheld until supplied/i,
  'internal audit and placeholder language is not published',
);
assert.doesNotMatch(home, /experimental|View preview page/i, 'production homepage has no preview promotion copy');

const portaflow = read('portaflow/index.html');
assert.match(portaflow, /http-equiv=["']refresh["']/i, 'Portaflow legacy route redirects');
assert.match(portaflow, /url=\.\.\/perfect-coffee\//i, 'Portaflow redirects to Perfect Coffee');

assert.match(travelPlans, /Free to start\. £3\.99 one-time full unlock\./, 'Travel Plans has the verified 2.1 free-first-trip and one-time unlock model');
assert.match(travelPlans, /Available on the App Store/, 'Travel Plans shows verified live availability');
assert.equal((travelPlans.match(/<figure class="screenCard">/g) || []).length, 6, 'Four journal screens plus two convenience screens are published');
for (const image of ['journal-home-shelf.png', 'journal-plan-day-switching.png', 'journal-ideas-entry.png', 'journal-essentials.png', 'convenience-share-itinerary.png', 'convenience-move-activity.png']) {
  assert.ok(travelPlans.includes(`travel-plans-journal/${image}`), `Journal screenshot is published: ${image}`);
}
assert.match(travelPrivacy, /Wikimedia Commons/, 'Optional photo search provider is disclosed');
assert.match(travelPrivacy, /IP address/, 'Photo search network information is disclosed');
assert.match(travelPrivacy, /collection and retention of search terms, IP addresses, User-Agent information and technical request metadata/, 'Optional photo-search collection is disclosed, not only transmission');
assert.match(travelPrivacy, /coarse geographical location derived from the IP address, not GPS location/, 'Provider-derived coarse location is distinct from device GPS');
assert.match(travelPrivacy, /service operation, security, diagnostics and analytics/, 'Provider processing purposes are disclosed');
assert.match(travelPrivacy, /may be associated with your IP address before later deletion, aggregation or de-identification/, 'Raw request linkage is not confused with a Travel Plans account');
assert.match(travelPrivacy, /generally provide for deletion, aggregation or de-identification of IP and search-term records within 90 days/, 'Provider retention is accurately qualified');
assert.match(travelPrivacy, /occasional 180-day web-request retention and longer retention for backups, legal or security needs/, 'Provider retention exceptions remain explicit');
assert.match(travelPrivacy, /not a guarantee that every request is kept for exactly 90 days or that all copies disappear within 90 days/, 'Privacy does not promise universal 90-day deletion');
assert.match(travelPrivacy, /not generative AI/, 'Guides are not misrepresented as AI');
assert.match(travelPrivacy, /not an encrypted vault/, 'Backup privacy warning is explicit');
