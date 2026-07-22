# CLAUDE.md - PenPot Module

## INHERITED FROM constitution/CLAUDE.md

All rules in `constitution/CLAUDE.md` (and the `constitution/Constitution.md`
it references) apply unconditionally. This file's rules below extend them —
they MUST NOT weaken any inherited rule. Use
`constitution/find_constitution.sh` from the parent project root to resolve
the absolute path of the submodule from any nested location.

## INHERITED FROM the Helix Constitution

This module is governed by the Helix Constitution. All rules in the
constitution's `CLAUDE.md` and the `Constitution.md` it references apply
unconditionally. Locate the constitution from any nested depth via its
`find_constitution.sh` helper — do NOT hardcode a path (this module stays
fully decoupled and project-agnostic per §11.4.28).

Canonical reference: https://github.com/HelixDevelopment/HelixConstitution

## Overview

`vasic-digital/PenPot` is the dedicated reusable carrier of ALL PenPot
mechanisms and utilities for governed projects (HelixConstitution §11.4.220):
deployment recipe (via the Containers submodule), RPC client utilities,
access-token minting, design-import tooling, browser-hydration automation,
MCP wiring. Read `README.md` (entry point, §11.4.212), `CONSTITUTION.md`
(module invariants), and `MECHANISMS.md` (migration contract) before any work.

**Dependency manifest**: `helix-deps.yaml` (§11.4.31) — ONE own-org dep:
`vasic-digital/Containers`, consumed from the parent project's root at
`<root>/containers/` (flat layout, never nested).

## Current state — SCAFFOLD (do not overclaim)

- Directory skeleton + governance only. NO mechanism has moved here yet;
  `MECHANISMS.md` is the authoritative inventory of what exists where.
- The working temporary implementation lives in the `helix_thready` consuming
  project (`compose.penpot.yml`, `scripts/penpot_boot.sh`); it is MOVED here
  by the deployment work stream, not re-implemented.
- Never claim a mechanism present/working from this repo until it has landed
  here WITH its recorded runtime probe (§11.4.220(5), §11.4.6 no-guessing).

## Hard rules for work in this module

1. **Access-token RPC auth is the only automation auth** (§11.4.220(6)(a));
   OAuth relays / session-cookie scraping are forbidden. Tokens per §11.4.10 —
   never committed, never echoed.
2. **API-created files require the browser-hydration pass before handoff**
   (§11.4.220(6)(b)), with recorded evidence (§11.4.69).
3. **All orchestration through the Containers submodule**, rootless
   (§11.4.76 / §11.4.161). No ad-hoc compose workflows.
4. **Stay project-agnostic** (§11.4.28(B)): consumer data arrives as
   configuration; no project literals in this tree.
5. **helix-deps.yaml is canonical** for own-org deps (§11.4.31); keep it, the
   README, and this governance trio in sync when deps change.
6. **Every script** ships the §11.4.18 doc block + `docs/scripts/<name>.md`
   companion and parses clean per §11.4.67.

## Commit Style

Conventional Commits: `feat(deploy): add exporter health check`
