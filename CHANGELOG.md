# Changelog

## [Unreleased]

### Added
- Governance + distribution round (2026-07-22, operator decisions):
  - `LICENSE` — MIT, copyright holder "Vasic Digital" (closes the README
    license `[OPEN]` item). Honest note: the Containers module carries NO
    LICENSE file of its own at this time, so the holder string could not be
    copied verbatim from it — "Vasic Digital" is the operator's ruled
    fallback and the discrepancy is recorded here, not papered over.
    Referenced from README (header table + License section).
  - `GEMINI.md` — Gemini CLI governance pointer mirroring the established
    `QWEN.md` pointer pattern (§11.4.157 lockstep mirrors); README
    governance references updated.
  - `upstreams/gitlab.sh` — GitLab mirror recipe (§11.4.36,
    `git@gitlab.com:vasic-digital/PenPot.git`); the GitLab repository
    https://gitlab.com/vasic-digital/PenPot was created 2026-07-22 via
    authenticated `glab repo create` and `main` pushed, closing the README
    GitLab-mirror `[OPEN]` item.
- Import + hydration mechanisms landed (2026-07-22) — MECHANISMS.md rows
  5/7/8 LANDED (authored directly here by the import work stream;
  project-agnostic, env/manifest-driven, no credentials committed):
  - `import/lib/rpc.mjs` — token-authenticated PenPot RPC client
    (§11.4.220(6)(a)): JSON + multipart `/api/rpc/command/*` helpers,
    `update-file` change helper, shape-geometry builders (row 5).
  - `import/lib/cdp.mjs` — dependency-free Chrome DevTools Protocol client
    (per-command timeouts, polling waits, file-input injection, screenshots).
  - `import/lib/ui.mjs` — PenPot frontend flows: form login, workspace
    open/settle, native DTCG tokens import, native editable SVG import.
  - `import/cdp-browser.sh` — disposable `--network host` headless-shell
    container for the UI flows (2g /dev/shm).
  - `import/create-structure.mjs` — project + files from a manifest
    (idempotent); `import/import-png-boards.mjs` — PNG underlays as named
    boards, pure RPC; `import/import-svgs.mjs` — SVGs as editable vectors
    via the frontend importer; `import/import-tokens.mjs` — W3C
    design-tokens (sets + themes) + theme activation over RPC (row 8).
  - `hydrate/hydrate.mjs` — mandatory browser-hydration pass over
    API-created files (§11.4.220(6)(b)) with per-file screenshot +
    `hydration-log.jsonl` evidence capture (§11.4.69) (row 7).
  - Per-script docs: `docs/scripts/hydrate.md`, `create-structure.md`,
    `import-png-boards.md`, `import-svgs.md`, `import-tokens.md`,
    `cdp-browser.md`.
  Proof: first credentialed run 2026-07-22 against a consumer's self-hosted
  2.17.0 instance — 7 files (~2000 objects), PNG boards + 16 editable SVG
  vectors + DTCG tokens, all 7 files hydrated; evidence recorded in the
  consumer's repo (§11.4.220(5)). MECHANISMS.md bumped to revision 3.
- Deployment mechanism landed (2026-07-22) — MECHANISMS.md rows 1–3 MOVED
  (template move per the CONST-051(B) consumption pattern) from the verified
  `helix_thready` interim implementation, project literals stripped per
  §11.4.28(B):
  - `deploy/compose.penpot.template.yml` — canonical 5-service stack template
    (frontend/backend/exporter 2.17.0-verified, postgres:16-alpine,
    valkey:8.1; policy-conformant resource caps; host port / container
    prefix / network / volume names / nginx-template path parameterized with
    documented defaults).
  - `deploy/nginx.conf.template` — patched frontend nginx template
    (worker_processes 8 / worker_connections 4096 vs upstream auto/65535)
    with the full OOM defect record + provenance (extracted from
    `penpotapp/frontend:2.17.0`).
  - `deploy/.env.example` — env contract, variable NAMES only (§11.4.10).
  - `scripts/penpot_boot.sh` — project-agnostic boot/teardown/status wrapper
    (consumer compose/env as parameters; anti-bluff `/readyz` + HTML gate);
    `bash -n` clean (§11.4.67); companion `docs/scripts/penpot_boot.md`.
  - `deploy/README.md` — real ops doc: consumption steps, env-var NAME
    contract table, parameterization map, verified quirks (nginx worker OOM
    under caps, rootless cpuset unavailable, late-join network TCP quirk,
    resource-policy alignment).
  - `docs/OPERATIONS.md` — stack verification recipe (readyz, RPC login,
    access-token mint/use/revoke) with recorded 2026-07-22 runtime probe
    evidence (§11.4.220(5)).
  MECHANISMS.md bumped to revision 2 (rows 1–3 MOVED; rows 7–8 annotated
  IN AUTHORING (other agent); rows 6/12 marked PARTIAL).
- Repository scaffold (2026-07-22): governance set (`CONSTITUTION.md`,
  `CLAUDE.md`, `AGENTS.md`, `QWEN.md`), `helix-deps.yaml` dependency manifest
  (§11.4.31 — one dep: `vasic-digital/Containers`), `MECHANISMS.md`
  decoupling/migration contract, directory skeleton with per-directory README
  stubs (`deploy/`, `client/`, `scripts/`, `hydrate/`, `import/`, `docs/`),
  `.gitignore` (§11.4.30), `upstreams/github.sh` recipe (§11.4.36).
  NO mechanisms have landed yet — see `MECHANISMS.md` for the honest
  inventory; they are being authored by the deployment work stream and will
  be MOVED here.
