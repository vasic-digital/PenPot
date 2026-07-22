# scripts/penpot_boot.sh — user guide (§11.4.18 companion)

| Field | Value |
|---|---|
| Revision | 1 |
| Created | 2026-07-22 |
| Last modified | 2026-07-22 |
| Status | active |

Boots, stops, or inspects a PenPot stack instantiated from
`deploy/compose.penpot.template.yml`, via rootless podman-compose. PASS on
`up` is anti-bluff: the backend must answer `/readyz` through the frontend
proxy AND the frontend must serve HTML at `PENPOT_PUBLIC_URI` — compose exit
status alone is never trusted.

## Usage

```bash
penpot_boot.sh [options] [up|down|status]

  -f, --compose FILE   compose file      (default: ./compose.penpot.yml)
  -e, --env FILE       secrets env file  (default: ./.env.penpot)
  -p, --prefix NAME    container prefix  (default: penpot)
  -h, --help           print the header doc block
```

Defaults resolve relative to the current working directory — run it from the
consumer project root (CONST-051(B) pattern), or pass explicit paths.

Environment overrides (flags win): `PENPOT_COMPOSE_FILE`, `PENPOT_ENV_FILE`,
`PENPOT_CONTAINER_PREFIX`, `PENPOT_READY_TIMEOUT` (seconds, default 120).

## Actions

| Action | Behavior | Exit 0 means |
|---|---|---|
| `up` (default) | `podman-compose up -d`, then poll `${PENPOT_PUBLIC_URI}/readyz` up to `PENPOT_READY_TIMEOUT` s, then verify the frontend returns HTML | user-reachable instance |
| `down` | `podman-compose down` | stack stopped |
| `status` | `podman ps` filtered by `<prefix>-` | listing printed |

## Requirements

- `podman-compose` on PATH; rootless podman (§11.4.161).
- The env file must define `PENPOT_VERSION`, `PENPOT_PG_USERNAME`,
  `PENPOT_PG_PASSWORD`, `PENPOT_SECRET_KEY`, `PENPOT_PUBLIC_URI`
  (contract: `deploy/.env.example`). Values are sourced for compose `${VAR}`
  substitution and never echoed (§11.4.10).

## Notes

- The frontend-HTML check buffers the body before grepping: `grep -q` in a
  pipe under `pipefail` turns curl's SIGPIPE (exit 23) into a false negative
  on large bodies.
- If a `.penpot-credentials` file sits next to the env file, the success
  message points at it; the script never prints its contents.
- Full post-boot verification (RPC login, access-token flow):
  [`../OPERATIONS.md`](../OPERATIONS.md).

## Verification

`bash -n` clean (§11.4.67). Boot-gate logic is the generalized form of the
flow verified live 2026-07-22 on the reference consumer deployment
(recorded in `../OPERATIONS.md`).
