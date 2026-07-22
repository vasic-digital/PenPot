# vasic-digital/PenPot

| Field | Value |
|---|---|
| Revision | 1 |
| Created | 2026-07-22 |
| Last modified | 2026-07-22 |
| Status | SCAFFOLD — structure landed, mechanisms in authoring (see [MECHANISMS.md](MECHANISMS.md)) |
| Dependency manifest | [helix-deps.yaml](helix-deps.yaml) (per HelixConstitution §11.4.31) |
| Decoupling contract | [MECHANISMS.md](MECHANISMS.md) |
| Governance | [CONSTITUTION.md](CONSTITUTION.md) · [CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md) · [QWEN.md](QWEN.md) · [GEMINI.md](GEMINI.md) |
| License | [MIT](LICENSE) (operator decision 2026-07-22) |

The dedicated, reusable home of ALL PenPot mechanisms and utilities for Helix
projects, mandated by HelixConstitution §11.4.220 (open-first design tooling):
the self-hosted PenPot deployment recipe (consuming the
[vasic-digital/Containers](https://github.com/vasic-digital/Containers)
orchestration framework), RPC client utilities, access-token minting,
design-import tooling, browser-hydration automation, and MCP wiring.

Projects MUST NOT hand-roll PenPot deployment or client code in their own
trees — a missing capability is extended UPSTREAM here (§11.4.74), never
worked around locally.

## What lives here — and what never does

**Lives here (mechanisms/utilities ONLY):**

- Containers-framework service definition for the self-hosted PenPot stack
  (frontend / backend / exporter / PostgreSQL / Valkey), rootless per
  §11.4.161 / §11.4.76.
- RPC API client utilities — access-token auth, `/api/rpc/command/*` helpers.
- Access-token minting, health checks, account provisioning scripts.
- Headless-browser hydration automation for API-created files.
- Design bundle import tooling (SVG vectors, PNG underlays, W3C design-tokens).
- MCP wiring and operational documentation.

**Never lives here (per §11.4.220(2)):**

- Per-project design content (design sources, tokens, screens, brand assets)
  — those stay in each consuming project's repository in open formats.
- Project-specific configuration values (instance URLs, credentials, secrets)
  — consumers supply those as data (`.env` files per §11.4.10, variable NAMES
  documented here, values never).

## Consumption pattern

Add this repository as a submodule at the consuming project's root, alongside
the Containers submodule it depends on (flat layout per §11.4.28(C) /
CONST-051(C) — nested own-org submodule chains are forbidden; this module
reaches Containers at the project root, never as a nested submodule):

```
<project_root>/
├── containers/     # git@github.com:vasic-digital/Containers.git
├── penpot/         # git@github.com:vasic-digital/PenPot.git  (this module)
└── ...
```

```bash
git submodule add git@github.com:vasic-digital/PenPot.git penpot
```

This module declares its Containers dependency in
[helix-deps.yaml](helix-deps.yaml); `incorporate-submodule` tooling (§11.4.31)
reads it recursively and places Containers at the consuming project's root.
After clone/add, run `install_upstreams` from this module's root (§11.4.36 —
an `upstreams/` recipe directory is present).

## Repository layout

| Directory | Contents (when mechanisms land) | Status |
|---|---|---|
| [deploy/](deploy/README.md) | Containers-framework service definition for the PenPot stack (frontend/backend/exporter/postgres/valkey) | NOT LANDED |
| [client/](client/README.md) | RPC API client utilities — token auth, `/api/rpc/command/*` helpers | NOT LANDED |
| [scripts/](scripts/README.md) | Access-token minting, health checks, account provisioning | NOT LANDED |
| [hydrate/](hydrate/README.md) | Headless-browser hydration pass for API-created files | NOT LANDED |
| [import/](import/README.md) | Design bundle import tooling — SVG vectors, PNG underlays, W3C design-tokens | NOT LANDED |
| [docs/](docs/README.md) | Operational documentation | NOT LANDED |
| [upstreams/](upstreams/) | Upstreamable recipes (§11.4.36) | present |

## Operational rules (research-verified, §11.4.220(6))

1. **Access-token RPC auth is the ONLY automation auth.** The headless write
   path is the token-authenticated RPC API; tokens are minted under the
   backend's `enable-access-tokens` flag and handled per §11.4.10. Interactive
   OAuth relays and session-cookie scraping are FORBIDDEN as automation auth.
2. **API-created files REQUIRE a browser hydration pass before handoff.**
   Thumbnails and text layout are materialized by the browser runtime, not by
   the write API. Handing off an unhydrated API-created file claimed
   render-ready is a §11.4 PASS-bluff at the design-handoff layer. The
   hydration pass is automated by this module's `hydrate/` utility and its
   execution is recorded as evidence (§11.4.69).
3. **Rootless only.** The stack boots via rootless Podman through the
   Containers submodule (§11.4.161); no rootful docker, no sudo.
4. **Every capability claim cites a runtime probe.** Tooling claims ("the
   daemon runs", "import works") are established by recorded runtime evidence
   (§11.4.201 / §11.4.99), never asserted.

## Status — honest scaffold inventory

This repository is a SCAFFOLD. The mechanisms are being authored by the
deployment work stream and will be MOVED here per the
[MECHANISMS.md](MECHANISMS.md) decoupling contract. Nothing has moved yet.

Open items:

- `[OPEN]` deploy/: generalize the working `helix_thready` stack definition
  (`compose.penpot.yml` + `penpot_boot.sh`) into a project-agnostic
  Containers-framework service definition.
- `[OPEN]` client/, scripts/, hydrate/, import/: mechanisms in authoring —
  see MECHANISMS.md for each item's current temporary location and status.
- `[OPEN]` §11.4.31 anti-bluff verification proof: a Challenge script that
  bootstraps a throwaway consuming project, runs `incorporate-submodule`
  against this manifest, verifies the produced layout, and runs this module's
  tests — required by §11.4.31, not yet authored.
- `[OPEN]` Test suites (all supported types per §11.4.27) — land together
  with the first mechanisms.

Closed items (operator decisions 2026-07-22, see [CHANGELOG.md](CHANGELOG.md)):
the GitLab mirror `[OPEN]` (repository
https://gitlab.com/vasic-digital/PenPot created, `upstreams/gitlab.sh` recipe
added) and the License `[OPEN]` (MIT [LICENSE](LICENSE) landed; note the
Containers module itself carries no LICENSE file, so the holder string
"Vasic Digital" comes from the operator's ruling, not copied from Containers).

## Governance

This module is governed by the Helix Constitution
(https://github.com/HelixDevelopment/HelixConstitution), inherited BY
REFERENCE per §11.4.28 — see [CONSTITUTION.md](CONSTITUTION.md),
[CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md), [QWEN.md](QWEN.md),
[GEMINI.md](GEMINI.md). The
dependency manifest is `helix-deps.yaml` (§11.4.31). This README is the
canonical entry point for all documentation in this repository (§11.4.212).

## License

This repository is licensed under the [MIT License](LICENSE) (copyright
holder: Vasic Digital; operator decision 2026-07-22).
