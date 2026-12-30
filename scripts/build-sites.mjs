import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
await import('./build-nightfall-home.mjs');
await import('./apply-nightfall-assets.mjs');
await import('./build-go-links.mjs');

const canonicalAssetOrigin = 'https://letsbuildappshq.com/assets/';

const pages = {
  '/': 'public/index.html',
  '/sentences/': 'public/sentences/index.html',
  '/countdowns/': 'public/countdowns/index.html',
  '/my-world/': 'public/my-world/index.html',
  '/paw-care/': 'public/paw-care/index.html',
  '/paw-care/privacy/': 'public/paw-care/privacy/index.html',
  '/perfect-coffee/': 'public/perfect-coffee/index.html',
  '/family-memories/': 'public/family-memories/index.html',
  '/family-memories/privacy/': 'public/family-memories/privacy/index.html',
  '/family-trips/': 'public/family-trips/index.html',
  '/travel-plans/': 'public/travel-plans/index.html',
  '/better-pics/': 'public/better-pics/index.html',
  '/better-pics/privacy/': 'public/better-pics/privacy/index.html',
  '/differences/': 'public/differences/index.html',
  '/differences/privacy/': 'public/differences/privacy/index.html',
  '/book-trails/': 'public/book-trails/index.html',
  '/book-trails/privacy/': 'public/book-trails/privacy/index.html',
  '/support/': 'public/support/index.html',
  '/testflight/': 'public/testflight/index.html',
  '/privacy/': 'public/privacy/index.html',
  '/travel-plans/privacy/': 'public/travel-plans/privacy/index.html',
  '/family-trips/privacy/': 'public/family-trips/privacy/index.html',
  '/guides/': 'public/guides/index.html',
  '/guides/uk-family-holiday-packing-and-itinerary-guide/': 'public/guides/uk-family-holiday-packing-and-itinerary-guide/index.html',
  '/guides/private-travel-map-and-memory-journal-guide/': 'public/guides/private-travel-map-and-memory-journal-guide/index.html',
  '/guides/calm-uk-handwriting-and-sentence-practice-guide/': 'public/guides/calm-uk-handwriting-and-sentence-practice-guide/index.html',
  '/guides/family-countdowns-and-milestone-widgets-guide/': 'public/guides/family-countdowns-and-milestone-widgets-guide/index.html',
  '/guides/camera-starting-settings-for-kids-pets-and-changing-light/': 'public/guides/camera-starting-settings-for-kids-pets-and-changing-light/index.html',
  '/guides/home-espresso-dial-in-guide/': 'public/guides/home-espresso-dial-in-guide/index.html',
};

await rm('dist', { recursive: true, force: true });
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
await cp('public/assets', 'dist/assets', { recursive: true });
for (const asset of ['og.png', 'og-editorial.png', 'favicon.ico', 'apple-touch-icon.png']) {
  await cp(`public/${asset}`, `dist/${asset}`);
}

const brandMark = await readFile('public/assets/brand/lets-build-apps-hq-mark.webp');
const css = (await readFile('public/assets/site-v2.css', 'utf8')).replace(
  'url("/assets/brand/lets-build-apps-hq-mark.webp")',
  `url("data:image/webp;base64,${brandMark.toString('base64')}")`,
);
const sentencesCss = (await readFile('public/assets/sentences-refresh.css', 'utf8')).replace(
  'url("/assets/brand/lets-build-apps-hq-mark.webp")',
  `url("data:image/webp;base64,${brandMark.toString('base64')}")`,
);
const familyMemoriesCss = await readFile('public/assets/family-memories.css', 'utf8');
const nightfallCss = (await readFile('public/assets/nightfall.css', 'utf8'))
  .replaceAll('./nightfall/fonts/', canonicalAssetOrigin + 'nightfall/fonts/')
  .replaceAll('./brand/', canonicalAssetOrigin + 'brand/')
  .replaceAll('./nb3/', canonicalAssetOrigin + 'nb3/');
const nightfallPagesCss = (await readFile('public/assets/nightfall-pages.css', 'utf8'))
  .replaceAll('./nb3/', canonicalAssetOrigin + 'nb3/')
  .replaceAll('./site-v6/', canonicalAssetOrigin + 'site-v6/');
const nightfallJs = await readFile('public/assets/nightfall.js', 'utf8');
const betterPicsSocialCard = await readFile('public/assets/site-v3/better-pics-social.jpg');
const robots = await readFile('public/robots.txt', 'utf8');
const sitemap = await readFile('public/sitemap.xml', 'utf8');
const sourcePages = Object.fromEntries(
  await Promise.all(
    Object.entries(pages).map(async ([route, file]) => [
      route,
      await readFile(file, 'utf8'),
    ]),
  ),
);
const builtPages = {};
for (const [route, sourceHTML] of Object.entries(sourcePages)) {
  // The analytics property measures the public custom hostname only.
  let html = sourceHTML.replace(/<!-- Cloudflare Web Analytics -->[\s\S]*?<!-- End Cloudflare Web Analytics -->\n?/g, '');
  html = html.replace(/<link rel="stylesheet" href="(?:(?:\.\.\/)+|\.\/)assets\/site-v2\.css">/g, `<style>${css}</style>`);
  html = html.replace(/<link rel="stylesheet" href="(?:(?:\.\.\/)+|\.\/)assets\/sentences-refresh\.css">/g, `<style>${sentencesCss}</style>`);
  html = html.replace(/<link rel="stylesheet" href="(?:(?:\.\.\/)+|\.\/)assets\/family-memories\.css">/g, `<style>${familyMemoriesCss}</style>`);
  html = html.replace(/<link rel="stylesheet" href="(?:(?:\.\.\/)+|\.\/)assets\/nightfall\.css(?:\?[^"]*)?">/g, `<style>${nightfallCss}</style>`);
  html = html.replace(/<link rel="stylesheet" href="(?:(?:\.\.\/)+|\.\/)assets\/nightfall-pages\.css(?:\?[^"]*)?">/g, `<style>${nightfallPagesCss}</style>`);
  html = html.replace(/<script src="(?:(?:\.\.\/)+|\.\/)assets\/nightfall\.js(?:\?[^"]*)?" defer><\/script>/g, '');
  html = html.replace('</body>', `<script>${nightfallJs}</script></body>`);
  html = html.replace(
    /(?:(?:\.\.\/)+|\.\/)assets\/([^"'?#\s>]+)/g,
    (_, assetPath) => `${canonicalAssetOrigin}${assetPath}`,
  );
  builtPages[route] = html;
}

const worker = `
const PAGES = ${JSON.stringify(builtPages)};
const BETTER_PICS_SOCIAL_CARD = ${JSON.stringify(betterPicsSocialCard.toString('base64'))};
const TEXT_FILES = ${JSON.stringify({
  '/robots.txt': { body: robots, type: 'text/plain; charset=UTF-8' },
  '/sitemap.xml': { body: sitemap, type: 'application/xml; charset=UTF-8' },
})};
const headers = {
  'content-type': 'text/html; charset=UTF-8',
  'cache-control': 'private, no-cache',
  'x-content-type-options': 'nosniff',
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const textFile = TEXT_FILES[url.pathname];
    if (textFile) {
      return new Response(textFile.body, {
        status: 200,
        headers: {
          'content-type': textFile.type,
          'cache-control': 'private, no-cache',
          'x-content-type-options': 'nosniff',
        },
      });
    }
    if (url.pathname === '/assets/site-v3/better-pics-social.jpg') {
      const bytes = Uint8Array.from(atob(BETTER_PICS_SOCIAL_CARD), (character) => character.charCodeAt(0));
      return new Response(bytes, {
        status: 200,
        headers: {
          'content-type': 'image/jpeg',
          'cache-control': 'public, max-age=86400',
          'x-content-type-options': 'nosniff',
        },
      });
    }
    if (url.pathname === '/portaflow' || url.pathname === '/portaflow/') {
      return Response.redirect(new URL('/perfect-coffee/', url), 302);
    }
    if (url.pathname === '/press' || url.pathname === '/press/') {
      return Response.redirect(new URL('/', url), 301);
    }
    const route = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
    const html = PAGES[route];
    if (html) return new Response(html, { status: 200, headers });
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=UTF-8' } });
  },
};
`;

await writeFile('dist/server/index.js', worker);
await cp('.openai/hosting.json', 'dist/.openai/hosting.json');
