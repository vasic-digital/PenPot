# hydrate/hydrate.mjs

The mandatory browser-hydration pass for API-created PenPot files
(§11.4.220(6)(b)): opens every target file's workspace in the disposable CDP
browser so the PenPot runtime materializes thumbnails and text layout (the
RPC write API does not compute them), and records evidence (§11.4.69).

- **Usage:** `node hydrate.mjs <manifest.json> <evidence-dir> [targetKey ...]`
- **Auth/config:** `PENPOT_URL`, `PENPOT_ACCESS_TOKEN`, `PENPOT_EMAIL`,
  `PENPOT_PASSWORD`, `PENPOT_CDP_HOST` (default `127.0.0.1:9224`).
- **Evidence:** per-file screenshot `hydrate-<key>.png` plus an appended
  `hydration-log.jsonl` record `{ts, instance, target, fileId, fileName,
  durationMs, screenshot}` in `<evidence-dir>`.
- **Prereqs:** `import/cdp-browser.sh up`; state file from
  `create-structure.mjs`.
