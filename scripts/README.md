# scripts/ — boot wrapper, token minting, health checks, account provisioning

**Status: PARTIALLY LANDED — see [../MECHANISMS.md](../MECHANISMS.md).**

Landed (2026-07-22):

- **`penpot_boot.sh`** — project-agnostic stack boot / teardown / status
  wrapper (MECHANISMS.md row 2, MOVED): rootless podman-compose, consumer
  compose + env file as parameters, anti-bluff readiness gate (`/readyz`
  through the frontend proxy + frontend-HTML verify). `bash -n` clean
  (§11.4.67); companion guide:
  [../docs/scripts/penpot_boot.md](../docs/scripts/penpot_boot.md).

Still to land here (rows 4, 6 remainder, 10):

- **Access-token minting** — automation for minting PenPot access tokens
  (backend `enable-access-tokens` flag), handled per §11.4.10: tokens go to
  gitignored env files, are never echoed, never committed.
- **Health checks beyond boot-time** — the boot-time gate landed inside
  `penpot_boot.sh`; standalone/periodic checks remain to land. PASS always
  means "an end user can reach and use the instance", never "compose exited
  0" (§11.4 covenant).
- **Account provisioning** — automated account setup for automation users.
- **§11.4.31 manifest verification Challenge** — bootstraps a throwaway
  consuming project in a temp dir, runs `incorporate-submodule` against this
  module's `helix-deps.yaml`, asserts the produced layout matches the
  manifest, runs this module's tests, captures wire evidence. Required by
  §11.4.31; currently `[OPEN]`.

Conventions:

- Every script carries the §11.4.18 in-source doc block AND a companion
  `docs/scripts/<name>.md` user guide, updated in the same commit.
- Every script parses clean under its declared shell (`bash -n` / `sh -n`,
  §11.4.67).

Where it comes from:

- `penpot_boot.sh`: MOVED (generalized per §11.4.28(B)) from the verified
  interim implementation in the `helix_thready` consuming project, which
  keeps only a thin CONST-051(B) instantiation wrapper. Token minting +
  provisioning: being authored by the deployment work stream, MOVED here
  when complete.
