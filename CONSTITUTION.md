# PenPot Module Constitution

## INHERITED FROM constitution/Constitution.md

All rules in `constitution/Constitution.md` apply unconditionally. This file's
rules below extend them — they MUST NOT weaken any inherited rule. Use
`constitution/find_constitution.sh` from the parent project root to resolve
the absolute path of the submodule from any nested location.

## INHERITED FROM the Helix Constitution

This module is governed by the Helix Constitution. All rules in the
constitution's `CONSTITUTION.md` and the `Constitution.md` it references apply
unconditionally. Locate the constitution from any nested depth via its
`find_constitution.sh` helper — do NOT hardcode a path (this module stays
fully decoupled and project-agnostic per §11.4.28).

Canonical reference: https://github.com/HelixDevelopment/HelixConstitution

## Scope

`vasic-digital/PenPot` is the dedicated, reusable, project-agnostic home of
ALL PenPot mechanisms and utilities for governed projects, mandated by
§11.4.220 (open-first design tooling): the self-hosted PenPot deployment
recipe (consuming the Containers submodule per §11.4.76 / §11.4.161), RPC
client utilities, access-token minting, design-import tooling,
browser-hydration automation, and MCP wiring. Its own-org dependency graph is
declared in `helix-deps.yaml` (§11.4.31).

Current state: SCAFFOLD — mechanisms are in authoring and migrate here per
`MECHANISMS.md`. No mechanism claim is made until its runtime probe is
recorded (§11.4.220(5)).

## Module-Specific Invariants

1. **Mechanisms/utilities ONLY, never design content.** Per §11.4.220(2),
   per-project design sources (SVG masters, tokens, screens, brand assets)
   stay in each consuming project's repository. This module carries the
   machinery.
2. **Project-agnostic.** No hardcoded project names, instance URLs, ports,
   credentials, or paths. All consumer specifics arrive as configuration
   (env vars per §11.4.10, config files, parameters) — §11.4.28(B).
3. **Containers is the sole orchestration layer.** The PenPot stack boots
   through the `vasic-digital/Containers` submodule (declared in
   `helix-deps.yaml`), rootless per §11.4.161. Ad-hoc `docker`/`podman`
   command workflows are prohibited in any consumer (§11.4.76).
4. **Access-token RPC auth only for automation.** Tokens minted under
   `enable-access-tokens`, handled per §11.4.10. Interactive OAuth relays and
   session-cookie scraping are FORBIDDEN as automation auth (§11.4.220(6)(a)).
5. **Hydration before handoff.** Every API-created file receives the
   browser-hydration pass, with recorded execution evidence (§11.4.69),
   before any render-ready handoff claim (§11.4.220(6)(b)).
6. **Runtime-probed capability claims.** Every "it works" claim cites a
   recorded runtime probe (§11.4.220(5) / §11.4.201); a cloud/instance push
   claimed without a real credentialed run is a §11.4 fabrication.
7. **Extend upstream, never work around.** A missing capability is added
   HERE (§11.4.74); consuming projects MUST NOT hand-roll PenPot deployment
   or client code in their own trees (§11.4.220(2)).
