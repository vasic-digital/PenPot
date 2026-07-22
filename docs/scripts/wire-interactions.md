# import/wire-interactions.mjs

Wire **prototype interactions** (click → navigate between named top-level
boards) and the **prototype start frame** from a project-agnostic flow-map
JSON, pure RPC (no browser). A journey chain `[A, B, C]` yields directed
edges `A→B`, `B→C`, deduped across journeys.

- **Usage:** `node wire-interactions.mjs <flow-map.json> [fileKey ...]` —
  human progress on stderr, verification JSON (RPC read-back of per-board
  interaction counts + destinations + flows) on stdout.
- **Auth:** `PENPOT_URL` + `PENPOT_ACCESS_TOKEN` (§11.4.220(6)(a)).
- **Flow map:** `files[{key, fileId, pageId?, startFrame?, flowName?,
  journeys[{name, chains[[boardName, ...], ...]}]}]` — board names must match
  top-level frames of the file's page; consumer data arrives as
  configuration only (§11.4.28).
- **Edge placement:** a source board with ONE outgoing edge carries the
  interaction on the board frame itself (whole-board click); a source with
  N>1 edges gets N invisible equal-width full-height column rects named
  `proto-hotspot-<n>-<dest-slug>` (`fillOpacity` 0), one navigate
  interaction each. Hotspots are NOT aligned to underlay UI controls.
- **Schema (discovered via `/api/main/doc` + live probe, PenPot 2.17.0):**
  shape attr `interactions` = `[{action-type, event-type, destination,
  preserve-scroll}]`; start frame via `set-flow` change (stored at
  `page.flows`). The `mod-obj` `set` operation's `val` is schema-typed
  `anything` and is never coerced, so interaction payloads MUST be sent as
  `application/transit+json` (`~:navigate`, `~u<uuid>`); a plain-JSON body
  passes change validation but fails server shape validation (HTTP 500
  assertion). The script embeds a minimal transit-JSON writer;
  `add-obj`/`del-obj` (hotspot rects) go through the plain-JSON client
  (`lib/rpc.mjs`) because `obj` is schema-coerced.
- **Idempotent:** managed source frames get `interactions` overwritten in
  full; stale `proto-hotspot-*` shapes are deleted before re-adding; an
  existing page flow with the same name is reused (skipped when it already
  targets the requested start frame).
- **Hydration required:** API-written files must receive the hydrate pass
  (`hydrate/hydrate.mjs`) before handoff (§11.4.220(6)(b)).
