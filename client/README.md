# client/ — PenPot RPC API client utilities

**Status: NOT LANDED — see [../MECHANISMS.md](../MECHANISMS.md) rows 5 and 9.**

What lands here:

- RPC API client utilities for the token-authenticated headless write path:
  access-token auth handling (token supplied via env per §11.4.10, never
  hardcoded, never logged) and helpers for the `/api/rpc/command/*` endpoint
  family (file creation, page/object mutation, media upload, queries).
- The MCP wiring surface for PenPot automation (shared with `docs/` for the
  operational side) — row 9 of MECHANISMS.md.

Binding rules (§11.4.220(6)(a)):

- Access tokens are the ONLY automation auth. Interactive OAuth relays and
  session-cookie scraping are FORBIDDEN as automation auth mechanisms.
- Files created through this client REQUIRE the `hydrate/` browser-hydration
  pass before any render-ready handoff claim.

Where it comes from:

- Being authored right now by the deployment work stream (temporary authoring
  happens in the `helix_thready` project context); MOVED here when complete,
  with all project literals stripped (§11.4.28(B)).
