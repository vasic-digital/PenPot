# OPERATIONS — PenPot stack verification recipe

| Field | Value |
|---|---|
| Revision | 1 |
| Created | 2026-07-22 |
| Last modified | 2026-07-22 |
| Status | active — every step below verified against a live 2.17.0 deployment (runtime probe recorded 2026-07-22, §11.4.220(5)) |

Anti-bluff verification for a deployed PenPot stack
(`deploy/compose.penpot.template.yml` instantiation). PASS means "an end
user / automation client can reach and use the instance" — never
"compose exited 0" (§11.4 covenant). All commands below use
`PENPOT_PUBLIC_URI` from the consumer's gitignored env file; secrets are
sourced, never echoed (§11.4.10).

## 1. Liveness: `/readyz` + frontend HTML

```bash
# Backend readiness THROUGH the frontend nginx proxy (verifies both at once):
curl -sf "${PENPOT_PUBLIC_URI}/readyz"          # expect: HTTP 200, body "OK"

# Frontend serves the app shell:
curl -sf "${PENPOT_PUBLIC_URI}/" | grep -qi '<html'   # expect: match
```

`scripts/penpot_boot.sh up` performs exactly this gate (120 s poll) before
declaring the stack up. Recorded probe 2026-07-22: `/readyz` → `200 OK`,
`/` → `200` with HTML.

## 2. RPC login (session-cookie auth — for verification and token minting only)

PenPot's RPC surface lives under `${PENPOT_PUBLIC_URI}/api/rpc/command/*`.
It accepts JSON with `Content-Type: application/json`; add
`Accept: application/json` to receive plain-JSON (camelCase) responses
instead of transit-encoded ones.

```bash
# Login; capture the auth-token session cookie from response headers.
# (Requires the enable-login-with-password backend flag — part of the
# template's automation baseline.)
curl -s -D headers.txt -o /dev/null \
  -X POST "${PENPOT_PUBLIC_URI}/api/rpc/command/login-with-password" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}"
# expect: HTTP 200 + "Set-Cookie: auth-token=..." header

COOKIE=$(grep -i '^set-cookie: auth-token' headers.txt | sed 's/^[Ss]et-[Cc]ookie: //; s/;.*//')

# Session sanity check:
curl -s -X POST "${PENPOT_PUBLIC_URI}/api/rpc/command/get-profile" \
  -H 'Content-Type: application/json' -H "Cookie: ${COOKIE}" -d '{}'
# expect: HTTP 200, profile object with an "id" field
```

Recorded probe 2026-07-22: login → `200` + `auth-token` cookie set;
`get-profile` → `200` with profile id present.

**Session cookies are NOT automation auth.** Interactive OAuth relays and
session-cookie scraping are forbidden as automation auth (§11.4.220(6)(a));
the cookie is used here only to verify the instance and to mint an access
token (next section), which is the sole sanctioned automation credential.

## 3. Access-token flow (the sanctioned automation auth)

Requires the `enable-access-tokens` backend flag (in the template baseline).

```bash
# Mint (session cookie required once; store the returned token per §11.4.10 —
# gitignored env file, never committed, never echoed):
curl -s -X POST "${PENPOT_PUBLIC_URI}/api/rpc/command/create-access-token" \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -H "Cookie: ${COOKIE}" \
  -d '{"name":"<token-name>","expiration":"30d"}'
# expect: HTTP 200; JSON fields:
#   createdAt, expiresAt, id, name, profileId, token, updatedAt
# "token" is the credential; "id" is needed for later revocation.

# Use — every RPC command authenticates with the Token scheme:
curl -s -X POST "${PENPOT_PUBLIC_URI}/api/rpc/command/get-profile" \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -H "Authorization: Token ${PENPOT_ACCESS_TOKEN}" -d '{}'
# expect: HTTP 200, same profile object as via cookie

# Enumerate / revoke:
#   get-access-tokens    (POST, {} body)            → 200, list of token records
#   delete-access-token  (POST, {"id":"<id>"} body) → 204, token revoked
```

Recorded probe 2026-07-22 (full cycle, probe token deleted afterwards):
`create-access-token` → `200` with all fields above; `get-profile` via
`Authorization: Token` → `200` with profile id; `delete-access-token` → `204`;
`get-access-tokens` confirmed the probe token gone.

## 4. Failure triage

| Symptom | First check |
|---|---|
| `/readyz` times out at boot | `podman logs <prefix>-backend` — usually postgres not yet healthy or bad `PENPOT_DATABASE_*` values |
| Frontend up but intermittent `ERR_EMPTY_RESPONSE` | nginx workers OOM-killed — confirm the patched `nginx.conf.template` is mounted (defect record in `deploy/nginx.conf.template`) |
| RPC returns transit gibberish | add `Accept: application/json` |
| `login-with-password` 4xx | flag baseline missing (`enable-login-with-password`) or wrong credentials |
| `create-access-token` 4xx | `enable-access-tokens` flag missing from `PENPOT_FLAGS` |
| Containers Up but inter-service TCP failing after a partial restart | late-join network quirk — see `deploy/README.md` "Verified quirks"; restart the stack as a unit |

## Scope note

This document covers stack verification. Token-minting automation
(MECHANISMS.md row 4), RPC client utilities (row 5), hydration (row 7) and
import tooling (row 8) are separate mechanisms with their own docs as they
land.
