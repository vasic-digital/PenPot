# deploy/ — PenPot stack deployment (canonical templates)

| Field | Value |
|---|---|
| Revision | 2 |
| Created | 2026-07-22 |
| Last modified | 2026-07-22 |
| Status | LANDED — MECHANISMS.md rows 1–3 MOVED here 2026-07-22 |

Canonical, project-agnostic deployment mechanism for the self-hosted PenPot
stack: **frontend, backend, exporter (verified at 2.17.0) + PostgreSQL 16
(alpine) + Valkey 8.1**, rootless podman (§11.4.161), resource caps aligned
with the Containers submodule resource policy
(`containers/scripts/resource-policy/policy.yaml`).

Files:

| File | Role |
|---|---|
| `compose.penpot.template.yml` | Canonical stack template (5 services). Instantiated per consumer — never run directly from here. |
| `nginx.conf.template` | Patched frontend nginx template (OOM fix). Header carries the full defect record + upstream provenance (extracted from `penpotapp/frontend:2.17.0`). |
| `.env.example` | The env contract, variable NAMES only (§11.4.10). |

## Consumption pattern (CONST-051(B))

This is a **template move**, not a run-from-submodule mechanism: the submodule
carries the canonical template + docs; each consumer keeps a thin
instantiation holding only consumer DATA.

1. Copy `compose.penpot.template.yml` to the consumer repo root as
   `compose.penpot.yml`, header-marked as the project instantiation.
2. Copy `nginx.conf.template` into the consumer (e.g.
   `configs/penpot/nginx.conf.template`) and point `PENPOT_NGINX_TEMPLATE`
   (or the volume line in the instantiation) at it.
3. Create the gitignored `.env.penpot` at the consumer root from
   `.env.example` — values never leave the consumer machine.
4. Add a thin `scripts/penpot_boot.sh` wrapper at the consumer (or call this
   module's `../scripts/penpot_boot.sh` with `--compose`/`--env`).
5. Boot: `scripts/penpot_boot.sh up` — PASS is gated on `/readyz` + HTML at
   `PENPOT_PUBLIC_URI`, not on compose exit status.

Reference consumer: `helix_thready` (frontend on host port 9001 because 9000
is occupied by sonarqube there; postgres/valkey deliberately NOT published
because host 5432/6379 are taken by unrelated stacks). Those choices are
consumer configuration DATA — documented here as an example only
(MECHANISMS.md rule 2).

## Env-var NAME contract (§11.4.10 — names only, values never migrate)

| Variable | Required | Purpose |
|---|---|---|
| `PENPOT_VERSION` | yes | Image tag for `penpotapp/{frontend,backend,exporter}`. Verified: `2.17.0`. |
| `PENPOT_PG_USERNAME` | yes | PostgreSQL role for the `penpot` database (also used by the pg healthcheck). |
| `PENPOT_PG_PASSWORD` | yes | PostgreSQL password (generate locally). |
| `PENPOT_SECRET_KEY` | yes | Backend secret key (generate locally, e.g. `openssl rand -hex 64`). |
| `PENPOT_PUBLIC_URI` | yes | Public base URI users hit; also the boot script's verification target. |
| `PENPOT_HTTP_PORT` | no (9001) | Host port published for the frontend. |
| `PENPOT_CONTAINER_PREFIX` | no (`penpot`) | Container-name prefix = DNS names on the stack network. |
| `PENPOT_NETWORK_NAME` | no (`penpot-network`) | Podman network name. |
| `PENPOT_PG_VOLUME` | no (`penpot-pg-data`) | Named volume for postgres data. |
| `PENPOT_ASSETS_VOLUME` | no (`penpot-assets`) | Named volume for uploaded assets. |
| `PENPOT_NGINX_TEMPLATE` | no (`./nginx.conf.template`) | Path to the patched nginx template, relative to the compose file dir. |

## Parameterization map (template ↔ verified consumer instantiation)

Every project literal stripped per §11.4.28(B):

| Live literal (helix_thready, verified 2026-07-22) | Template expression | Default |
|---|---|---|
| `"9001:8080"` | `"${PENPOT_HTTP_PORT:-9001}:8080"` | `9001` |
| `container_name: penpot-frontend` (etc. ×5) | `${PENPOT_CONTAINER_PREFIX:-penpot}-frontend` … | `penpot` |
| `http://penpot-backend:6060` / `:6061` / `:8080`, `postgresql://penpot-postgres/penpot`, `redis://penpot-valkey/0` | same URIs with `${PENPOT_CONTAINER_PREFIX:-penpot}-…` hosts | `penpot` |
| `name: penpot-network` | `name: ${PENPOT_NETWORK_NAME:-penpot-network}` | `penpot-network` |
| volumes `penpot-pg-data` / `penpot-assets` (implicitly project-prefixed by compose) | explicit `name: ${PENPOT_PG_VOLUME:-penpot-pg-data}` / `name: ${PENPOT_ASSETS_VOLUME:-penpot-assets}` | `penpot-pg-data` / `penpot-assets` |
| `./configs/penpot/nginx.conf.template` mount | `${PENPOT_NGINX_TEMPLATE:-./nginx.conf.template}` | `./nginx.conf.template` |
| healthcheck `pg_isready -U penpot` | `pg_isready -U ${PENPOT_PG_USERNAME}` | — (required var) |

Deliberately NOT parameterized: the `PENPOT_FLAGS` automation baseline
(`enable-access-tokens` is mandated by §11.4.220(6)(a)), the resource caps
(they follow the org resource policy, not project taste), and the internal
container ports (8080/6060/6061 — upstream contract).

## Verified quirks (deployment evidence, 2026-07-22)

- **nginx worker OOM under memory caps** — upstream `worker_processes auto`
  spawns one worker per host core; on a 64-core host the preallocated
  connection tables (~1.8 GB) blew through a 1g cap and the cgroup OOM-killer
  reaped workers mid-response (browser: `ERR_EMPTY_RESPONSE` while the
  container stayed "Up"). Fixed by the patched `nginx.conf.template`
  (workers pinned to 8, connections 4096) + a 2g cap. Full record in that
  file's header.
- **Rootless cpuset unavailable** — `cpuset:` limits cannot be used: rootless
  cgroup delegation on the reference host exposes no cpuset controller. Do
  not add `cpuset` to the template; pin nginx workers instead (above).
- **Late-join network TCP quirk** — under rootless podman/netavark, a
  container that joins the stack network after its peers are already running
  was observed not to get immediate TCP connectivity with those peers. Boot
  the stack as a single compose unit and gate readiness on the `/readyz`
  wait (which exercises the full frontend→backend proxy path) instead of
  probing services individually; when recreating a single service, expect
  its dependents to need a reconnect/restart.
- **Resource-policy alignment** — caps mirror
  `containers/scripts/resource-policy/policy.yaml`: postgres 4g, valkey 1g,
  browser-heavy exporter 3g / pids 4096, default 2g; `oom_score_adj: 500`
  everywhere so the stack yields before host-critical processes.
- **Postgres stop signal** — `stop_signal: SIGINT` gives postgres a fast
  shutdown instead of the default SIGTERM smart-shutdown wait.
- **`/readyz` through the frontend** — the frontend nginx proxies `/readyz`
  to the backend, so one probe verifies proxy + backend together; the boot
  script additionally buffers the frontend body before grepping for `<html`
  (a `grep -q` pipe under `pipefail` turns curl's SIGPIPE exit 23 into a
  false negative on large bodies).

## Verification

The full anti-bluff verification recipe (readyz, RPC login,
create-access-token flow) lives in [`../docs/OPERATIONS.md`](../docs/OPERATIONS.md).
Boot-time verification is built into
[`../scripts/penpot_boot.sh`](../scripts/penpot_boot.sh)
(companion doc: [`../docs/scripts/penpot_boot.md`](../docs/scripts/penpot_boot.md)).

Constitution §11.4.76 note: the end-state orchestration layer is the
Containers submodule (`pkg/boot` / `pkg/compose` / `pkg/health`); the boot
wrapper is the verified interim entry point moved with the mechanism and will
be folded into that flow as the Containers integration lands.
