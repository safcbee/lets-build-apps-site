# Private Studio Analytics Dashboard (`stats.letsbuildappshq.com`)

Private Cloudflare Worker that renders a Dark Nightfall (with Light toggle) analytics dashboard powered by self-hosted Umami Open Source (`metrics.letsbuildappshq.com`) for `letsbuildappshq.com`.

## Security boundaries

- `workers_dev` and `preview_urls` are disabled — the Worker is reachable only on `stats.letsbuildappshq.com`.
- Every route (except `/health`, which returns `{ "ok": true }`) verifies the Cloudflare Access `CF-Access-Jwt-Assertion` RS256 signature against `https://<ACCESS_TEAM_DOMAIN>/cdn-cgi/access/certs`, checks `aud === ACCESS_AUD`, and enforces the encrypted `ALLOWED_EMAILS` secret.
- `UMAMI_USERNAME`, `UMAMI_PASSWORD`, and `ALLOWED_EMAILS` are stored exclusively as encrypted Cloudflare Worker secrets and are never committed to Git or sent to the browser.

## Deployment

```sh
cd stats-dashboard
npm install
npm run deploy
```
