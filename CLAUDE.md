# letsbuildappshq.com

This repository serves public app and marketing routes. Preserve route behavior, site identity, and generated public surfaces.

## Safety invariants

- Public deployment, DNS, hosting, and publication require explicit approval; never infer approval from a build or content edit.
- Do not place tokens, credentials, private data, or server-only configuration in browser-delivered files.
- Keep public URLs, metadata, sitemap entries, and asset paths consistent when a task changes them.
- Do not schedule or publish social/marketing activity unless explicitly requested.

## Task guidance

- Read the smallest relevant part of `README.md`, `marketing/README.md`, or the affected route before editing.
- Verify commands from `package.json`: use `npm run build` and `npm test` only when they suit the changed surface.
- Treat scripts that contact external services or prepare publication as side-effecting; inspect before running.
- Preserve generated assets and unrelated uncommitted work unless the task explicitly replaces them.
- Make content claims only from the task's supplied or verified source material.

Read `../../CLAUDE.md` for shared policy.
