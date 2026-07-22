# MECHANISMS.md — Decoupling contract for PenPot mechanisms

| Field | Value |
|---|---|
| Revision | 3 |
| Created | 2026-07-22 |
| Last modified | 2026-07-22T00:00:00Z (rev 3: rows 5/7/8 LANDED — RPC client lib, hydration driver, import tooling) |
| Status | active — rows 1–3 MOVED (template move, 2026-07-22); rows 5/7/8 LANDED (2026-07-22); rows 4/9 in authoring; rows 10–12 partially open |

This document is the single source of truth for the migration of every PenPot
mechanism into this submodule, per HelixConstitution §11.4.220(2): ALL PenPot
mechanisms and utilities live HERE, and projects consume them ONLY via this
submodule. Mechanisms currently being authored by the deployment work stream
(in the `helix_thready` consuming project) will be MOVED here — moved, not
copied — with every project-specific literal stripped per §11.4.28(B).

## Migration rules

1. **Move, never fork.** When a mechanism lands here, its temporary copy in
   the consuming project is deleted in the same change-window; the consumer
   keeps only configuration DATA (env var values, instance URLs, submodule
   pointer).
2. **Strip project literals.** No `helix_thready` path, hostname, port choice,
   or credential may survive the move (§11.4.28(B) / §11.4.177). Consumer
   specifics (e.g. "host port 9001 because 9000 is taken by sonarqube")
   become consumer-owned configuration, documented as an example only.
3. **Secrets never migrate.** Only the variable-NAME contract migrates
   (`.env.example` style, §11.4.10). Gitignored value files
   (`.env.penpot`, `.penpot-credentials`) stay local to each deployment and
   are never committed anywhere.
4. **Every landed mechanism carries proof.** Runtime-probe evidence
   (§11.4.220(5) / §11.4.201) + tests per §11.4.27 land with the mechanism,
   not after it.

**Template-move clarification (2026-07-22, rows 1–2).** Under the Containers
CONST-051(B) consumption pattern, the per-project compose instantiation and
boot wrapper legitimately live at each consumer's root. For these rows,
rule 1's "consumer copy deleted" therefore materializes as: the canonical
TEMPLATE + docs live HERE; the consumer's files are demoted to header-marked
thin instantiations carrying only consumer configuration DATA (port choice,
paths, env file) — which is exactly the "configuration DATA" rule 1 already
permits the consumer to keep. Other projects instantiate from THIS module,
never by copying another consumer's instantiation.

## Mechanism inventory

Status vocabulary: `NOT MOVED` (exists today at its temporary location),
`IN AUTHORING` (being written by the deployment agent, not yet landed
anywhere tracked), `MOVED` (lives here, consumer copy deleted),
`LANDED` (authored directly HERE — no prior consumer copy existed to
delete; same decoupling rules as MOVED), `[OPEN]` (required but not
started).

| # | Mechanism | Current (temporary) location | Destination here | Migration status |
|---|---|---|---|---|
| 1 | PenPot stack definition — frontend / backend / exporter / PostgreSQL 16 / Valkey 8, `enable-access-tokens` + PREPL flags, resource caps, patched frontend nginx template (OOM fix) | Canonical HERE; `helix_thready/compose.penpot.yml` + `configs/penpot/nginx.conf.template` remain only as the header-marked thin CONST-051(B) instantiation (consumer DATA) | `deploy/compose.penpot.template.yml` + `deploy/nginx.conf.template` (+ ops doc `deploy/README.md`) | MOVED (template move, 2026-07-22) |
| 2 | Stack boot / teardown / status script — rootless podman-compose, `.env` secrets loading, anti-bluff verification ("user can load PenPot and log in", not "compose returned 0") | Canonical HERE; `helix_thready/scripts/penpot_boot.sh` remains only as the header-marked thin instantiation | `scripts/penpot_boot.sh` (+ companion `docs/scripts/penpot_boot.md`) | MOVED (template move, 2026-07-22) |
| 3 | Secrets contract — variable NAMES: `PENPOT_VERSION`, `PENPOT_PG_USERNAME`, `PENPOT_PG_PASSWORD`, `PENPOT_SECRET_KEY`, `PENPOT_PUBLIC_URI` (+ optional instantiation vars, see `deploy/.env.example`) | Canonical HERE; values stay in each deployment's gitignored `.env.penpot` + `.penpot-credentials` (local only, NEVER migrate) | `deploy/.env.example` — names only, per §11.4.10 | MOVED (2026-07-22; name-contract only, values never move) |
| 4 | Access-token minting (backend `enable-access-tokens` flag path) | IN AUTHORING by the deployment agent (not yet landed in any tracked file) | `scripts/` | IN AUTHORING |
| 5 | RPC API client utilities — token-auth headers, `/api/rpc/command/*` helpers (JSON + multipart commands, `update-file` change helper, shape-geometry builders) | Authored directly HERE by the import work stream | `import/lib/rpc.mjs` (§11.4.220(6)(a) token auth; shared by import + hydrate) | LANDED (2026-07-22; first credentialed run against a consumer's self-hosted 2.17.0 instance, evidence in the consumer's repo) |
| 6 | Health checks + account provisioning | Partial: boot-time verification landed HERE inside `scripts/penpot_boot.sh` (moved with row 2); provisioning remainder IN AUTHORING | `scripts/` | PARTIAL — boot-time checks MOVED with row 2 (2026-07-22); remainder IN AUTHORING |
| 7 | Browser-hydration automation — headless-browser pass over API-created files (thumbnails + text layout materialize only on first browser open), with recorded execution evidence (§11.4.69) | Authored directly HERE by the import work stream | `hydrate/hydrate.mjs` (+ `docs/scripts/hydrate.md`; drives `import/cdp-browser.sh`, shares `import/lib/`) | LANDED (2026-07-22; first credentialed run hydrated 7 files with per-file screenshot + `hydration-log.jsonl` evidence in the consumer's repo) |
| 8 | Design bundle import tooling — SVG vectors, PNG underlays, W3C design-tokens | Authored directly HERE by the import work stream | `import/` — `create-structure.mjs`, `import-png-boards.mjs`, `import-svgs.mjs`, `import-tokens.mjs`, `cdp-browser.sh`, `lib/cdp.mjs`, `lib/ui.mjs` (+ `lib/rpc.mjs`, row 5) (+ per-script docs `docs/scripts/`) | LANDED (2026-07-22; first credentialed run against a consumer's self-hosted 2.17.0 instance — 7 files, PNG boards + editable SVG vectors + DTCG tokens; evidence in the consumer's repo) |
| 9 | MCP wiring — MCP server/config surface for PenPot automation | IN AUTHORING | `client/` + `docs/` | IN AUTHORING |
| 10 | §11.4.31 manifest verification proof — Challenge that bootstraps a throwaway consumer, runs `incorporate-submodule`, verifies layout, runs this module's tests, captures wire evidence | nowhere | `scripts/` (challenge + evidence capture) | [OPEN] |
| 11 | Test suites — all supported types per §11.4.27, anti-bluff per §11.4 | nowhere | alongside each mechanism | [OPEN] |
| 12 | Operational docs — deployment guide, token handling, hydration guide, import guide, MCP guide (+ §11.4.65 exports via the docs pipeline) | Research notes only: `helix_thready/docs/public/research/mvp/design/opendesign/TOOLING.md` (project-side, stays there) | `docs/` (generic operational docs only) | PARTIAL — deployment + verification docs landed 2026-07-22 (`deploy/README.md`, `docs/OPERATIONS.md`, `docs/scripts/penpot_boot.md`); hydration + import per-script docs landed 2026-07-22 (`docs/scripts/hydrate.md`, `create-structure.md`, `import-png-boards.md`, `import-svgs.md`, `import-tokens.md`, `cdp-browser.md`); token-handling / MCP guides + §11.4.65 exports [OPEN] |

## Honest state summary (2026-07-22, rev 3)

- Rows 1–3 MOVED (template move, see clarification above): canonical
  `deploy/compose.penpot.template.yml`, `deploy/nginx.conf.template`,
  `deploy/.env.example`, `scripts/penpot_boot.sh` + docs
  (`deploy/README.md`, `docs/OPERATIONS.md`, `docs/scripts/penpot_boot.md`)
  live here. Runtime-probe evidence (§11.4.220(5)) recorded 2026-07-22
  against the live reference deployment (2.17.0): `/readyz` 200 "OK",
  frontend HTML 200, `login-with-password` 200 + auth-token cookie,
  `get-profile` 200 (cookie AND `Authorization: Token`),
  `create-access-token` 200, `delete-access-token` 204 — recipe + evidence
  in `docs/OPERATIONS.md`. The template itself has not been booted FROM this
  module in a fresh consumer yet — that end-to-end instantiation proof is
  row 10's Challenge and remains [OPEN] (§11.4.6: no claim beyond the
  recorded probes).
- `helix_thready`'s repo-root `compose.penpot.yml`, `scripts/penpot_boot.sh`
  and `configs/penpot/nginx.conf.template` are now header-marked thin
  CONST-051(B) instantiations (consumer configuration DATA). Other projects
  MUST NOT copy them — instantiate from `deploy/` here.
- Rows 5/7/8 LANDED (2026-07-22, rev 3): the RPC client lib
  (`import/lib/rpc.mjs`), the hydration driver (`hydrate/hydrate.mjs`) and
  the import tooling (`import/`) were authored directly here by the import
  work stream — env/manifest-driven, no project literals, no credentials.
  Proof: first credentialed run 2026-07-22 against a consumer's self-hosted
  2.17.0 instance — 7 files created and imported (PNG boards, editable SVG
  vectors, DTCG tokens) and all 7 hydrated with per-file screenshot +
  `hydration-log.jsonl` evidence recorded in the consumer's repo
  (§11.4.220(5)/(6)(b), §11.4.69). Not yet re-proven from a fresh throwaway
  consumer — that remains row 10's Challenge.
- Rows 4 and 9 are still being authored by the deployment work stream.
  Rows 10–11 not started; row 12 partially landed (`docs/OPERATIONS.md`,
  `docs/scripts/*.md` for boot, hydrate and all import scripts).
