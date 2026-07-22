# AGENTS.md - PenPot Module

## INHERITED FROM constitution/AGENTS.md

All rules in `constitution/AGENTS.md` (and the `constitution/Constitution.md`
it references) apply unconditionally. This file's rules below extend them —
they MUST NOT weaken any inherited rule. Use
`constitution/find_constitution.sh` from the parent project root to resolve
the absolute path of the submodule from any nested location.

## INHERITED FROM the Helix Constitution

This module is governed by the Helix Constitution. All rules in the
constitution's `AGENTS.md` and the `Constitution.md` it references apply
unconditionally. Locate the constitution from any nested depth via its
`find_constitution.sh` helper — do NOT hardcode a path (this module stays
fully decoupled and project-agnostic per §11.4.28).

Canonical reference: https://github.com/HelixDevelopment/HelixConstitution

## Module Overview

`vasic-digital/PenPot` is the dedicated reusable carrier of ALL PenPot
mechanisms and utilities for governed projects (HelixConstitution §11.4.220):
the self-hosted PenPot deployment recipe (consuming the
`vasic-digital/Containers` submodule — declared in `helix-deps.yaml` per
§11.4.31), RPC client utilities, access-token minting, design-import tooling,
browser-hydration automation, and MCP wiring. Mechanisms/utilities ONLY —
never per-project design content (§11.4.220(2)).

## Directory responsibilities

| Directory | Responsibility |
|---|---|
| `deploy/` | Containers-framework service definition: frontend / backend / exporter / postgres / valkey (rootless, §11.4.161) |
| `client/` | RPC API client utilities — token auth, `/api/rpc/command/*` helpers; MCP wiring surface |
| `scripts/` | Access-token minting, health checks, account provisioning, §11.4.31 verification challenge |
| `hydrate/` | Headless-browser hydration pass for API-created files (+ evidence capture) |
| `import/` | Design bundle import — SVG vectors, PNG underlays, W3C design-tokens |
| `docs/` | Operational docs (exports via the docs pipeline, §11.4.65/§11.4.106) |

## Current state — SCAFFOLD

Structure and governance only; NO mechanism has landed yet. `MECHANISMS.md`
is the authoritative migration inventory (current temporary locations in the
`helix_thready` consuming project, destinations here, statuses). Do not report
any mechanism as present or working from this repository until it has landed
here with recorded runtime-probe evidence (§11.4.220(5), §11.4.6).

## Binding operational rules

1. Access-token RPC auth ONLY for automation; OAuth relays / session-cookie
   scraping forbidden (§11.4.220(6)(a)); token handling per §11.4.10.
2. Browser-hydration pass required for API-created files before handoff, with
   recorded evidence (§11.4.220(6)(b) / §11.4.69).
3. Orchestration exclusively through the Containers submodule, rootless
   (§11.4.76 / §11.4.161).
4. Project-agnostic always (§11.4.28(B)); consumer specifics are data.
5. `helix-deps.yaml` (§11.4.31) is the canonical own-org dependency manifest.
