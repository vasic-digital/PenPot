# hydrate/ — browser-hydration automation for API-created files

**Status: LANDED (first credentialed run 2026-07-22, 7 files hydrated with
per-file screenshot + JSONL evidence in the consumer's repo).
Registered in MECHANISMS.md rev 3 (row 7, 2026-07-22).**

- `hydrate.mjs` — the headless-browser hydration pass that every API-created
  PenPot file MUST receive before handoff. Rationale (research-verified,
  §11.4.220(6)(b)): thumbnails and text layout are materialized by the
  PenPot browser runtime on first open — the RPC write API does not compute
  them. A file created headlessly and handed off without hydration is not
  render-ready, and claiming it is would be a §11.4 PASS-bluff at the
  design-handoff layer.
- Evidence capture per run (§11.4.69): `hydrate-<key>.png` screenshot plus a
  `hydration-log.jsonl` record (instance, file id, timestamp, duration) in
  the consumer-supplied evidence directory, so a handoff can cite the
  recorded hydration as proof.
- Browser driving uses the disposable CDP container from
  [`../import/cdp-browser.sh`](../import/cdp-browser.sh); shared client/UI
  libs from `../import/lib/`. No hardcoded instance URLs — the target
  instance comes from consumer configuration (env + manifest).
  Per-script doc: [`../docs/scripts/hydrate.md`](../docs/scripts/hydrate.md).
