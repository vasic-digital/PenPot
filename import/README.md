# import/ — design bundle import tooling

**Status: LANDED (first credentialed run 2026-07-22 against a consumer's
self-hosted 2.17.0 instance — evidence lives in the consumer's repo).
Registered in MECHANISMS.md rev 3 (rows 5 and 8, 2026-07-22).**

Mechanisms in this directory (all project-agnostic; consumer data arrives as
manifest + env config, never as literals):

- `lib/rpc.mjs` — token-authenticated PenPot RPC client (§11.4.220(6)(a)):
  JSON + multipart commands, `update-file` change helper, shape-geometry
  builders (`frame`/`image` add-obj records).
- `lib/cdp.mjs` — dependency-free Chrome DevTools Protocol client with
  per-command timeouts, polling waits, file-input injection, screenshots.
- `lib/ui.mjs` — PenPot frontend flows: login via PenPot's own form,
  workspace open/settle, native DTCG tokens import, native editable SVG
  import with viewport panning.
- `cdp-browser.sh` — disposable `--network host` headless-shell container
  for the UI flows (2g /dev/shm — render-wasm crashes under the default).
- `create-structure.mjs` — project + files from a manifest (idempotent).
- `import-png-boards.mjs` — PNG underlays as named boards, pure RPC.
- `import-svgs.mjs` — SVGs as editable vectors via the frontend importer.
- `import-tokens.mjs` — W3C design-tokens (sets + themes) via the native
  importer, theme activation over RPC.
- `wire-interactions.mjs` — prototype interactions (click→navigate between
  named boards) + start-frame flow from a flow-map JSON, pure RPC
  (transit+json `update-file` for interaction payloads).

Per-script docs: [`../docs/scripts/`](../docs/scripts/). Import runs compose
with [`../hydrate/`](../hydrate/README.md) — imported files require the
hydration pass before handoff, with recorded runtime-probe evidence per
§11.4.220(5).

What never lands here:

- The design bundles themselves. Per §11.4.220(2)/(4), per-project design
  sources stay in each consuming project's repository in open, diffable
  formats (the consumer's `import-manifest.json` + its `.state.json` live
  next to the design exports, not here). This directory carries the
  MECHANISM only.
