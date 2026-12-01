# Marketing automation

This folder is the source of truth and approval layer for Let’s Build Apps HQ marketing.

Revised Phase 1 adds a private refusal-system rehearsal. It does not make any campaign approvable or publication-eligible.

## What is stored

- `apps.json` — current public stage, App Store IDs, purchase wording, approved claims and current asset allowlists for all nine apps.
- `PLAN.md` — the 90-day campaign strategy and measurement rules.
- GitHub Issues labelled `marketing-pack` — weekly review queues generated from the catalogue.
- GitHub Actions artifacts — the Markdown pack and scheduler-ready CSV for each run.
- One deduplicated GitHub Issue labelled `app-store-monitor` only when Apple’s public storefront differs from the catalogue.
- `publication-record.schema.json` — publication identity, exact-content hash inputs and state constraints.
- `approval-record.schema.json` — immutable application-level approval records bound to one publication hash.
- `blocker-report.schema.json` — machine-readable hard blockers and queue refusal.
- `operation-records.schema.json` — idempotency and reconciliation record structures.

The GitHub repository is public, so generated packs must contain public-safe marketing material only. No customer records, mailing lists, tokens or unpublished confidential material belong here.

## Authentication and services

Version 1 uses GitHub Actions and Apple’s public storefront lookup only. GitHub supplies a short-lived repository-scoped `GITHUB_TOKEN` to create issues; there is no new database, site account, paid service or visitor authentication.

The optional repository variable `APPLE_PROVIDER_TOKEN` is the public provider token used inside Apple campaign URLs. It is not an App Store Connect API credential. Without it, generated packs use the verified App Store listing and clearly flag that campaign attribution is not configured.

App Store Connect Analytics export, mailing-list storage and social auto-posting are intentionally not connected. Each would require new credentials, processors and approval rules.

The public brand profiles are `@letsbuildappshq` on X, Instagram and YouTube. Generated weekly packs currently include copy for X and Instagram; YouTube production is connected through the campaign plan. Publishing remains human-approved, and this repository stores no social login or access token.

## Private Phase 1 operating system

The isolated `letsbuild-marketing` Hermes profile owns private operational storage. Directories use mode `0700`; records use `0600`. Approval and publication records are retained for 24 months, operational logs for 90 days, and expired, skipped or superseded draft media for 30 days.

The live-publishing gate begins false. Phase 1 deliberately provides no setter or publication client. A blocked record has no approval command, cannot enter `awaiting_approval`, cannot enter the campaign queue and cannot be scheduled. The canonical SHA-256 identity covers final copy, media or storyboard manifest, destination, app/public-version evidence, commercial wording and validation, privacy wording and validation, channel, review format, spoken script, caption transcript, thumbnail brief, safety watermark and source references.

The 10 August Sentences material is a non-publishable systems test containing Instagram carousel and Reel, X and YouTube Short review units. Its outputs belong under profile-private storage, never under `public/` or the tracked repository. Private ignored previews remain untouched. The tracked synthetic tests/fixtures/stale-campaign.md exercises rejection of legacy domains and branding without reading private generated campaigns.

## Commands

Generate the next scheduled live-app pack:

```sh
npm run marketing:pack
```

Generate a specific Monday and app:

```sh
node scripts/generate-marketing-pack.mjs --week 2026-08-10 --app sentences
```

Check Apple’s public GB storefront:

```sh
npm run marketing:check
```

Generate the deliberately blocked Sentences rehearsal into profile-private storage (run from the repository root):

```sh
node scripts/generate-marketing-pack.mjs \
  --rehearsal blocked-sentences \
  --profile-home "$HOME/.hermes/profiles/letsbuild-marketing" \
  --out-dir "$HOME/.hermes/profiles/letsbuild-marketing/marketing/rehearsals/2026-08-10-sentences"
```

Validate the private profile, exact hashes, blocked state, owner-only permissions, disabled gate and stale-preview rejection (run from the repository root):

```sh
npm run marketing:validate -- \
  --profile-home "$HOME/.hermes/profiles/letsbuild-marketing" \
  --dir "$HOME/.hermes/profiles/letsbuild-marketing/marketing/rehearsals/2026-08-10-sentences"
```

Generated local files go to `marketing/generated/` and are ignored by Git. The scheduled workflow keeps its reviewable copy in a GitHub Issue and the CSV in the workflow artifact.
