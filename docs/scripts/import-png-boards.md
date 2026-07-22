# import/import-png-boards.mjs

Import raster screen renders as **named boards with image underlays**, pure
RPC (no browser). For each manifest `pngs` entry the PNG is uploaded via
`upload-file-media-object` (multipart) and placed with `update-file`
`add-obj` changes: a `frame` (board) plus an `image` shape carrying the
media `metadata`, both with full geometry (`selrect`/`points`/transforms).

- **Usage:** `node import-png-boards.mjs <manifest.json> [targetKey ...]`
- **Auth:** `PENPOT_URL` + `PENPOT_ACCESS_TOKEN`.
- **Manifest keys:** `designRootHost`, `darkBoardFill?`,
  `pngs[{path,target,screen,variant,board?,scale?}]` (+ state file).
- **Layout:** per target file — one row per `screen`, variants side by side
  (light then dark), `scale` default 0.5 (for @2x renders).
- **Idempotent:** existing top-level boards with the same names are replaced
  (`del-obj` first).
- **Known backend limit:** images taller than 16384px are rejected by the
  backend's ImageMagick policy (`invalid-image` / "height exceeds user
  limit"). Provide a downscaled derivative and set `scale: 1.0` for it.
- **Hydration required:** API-created content must receive the hydrate pass
  (`hydrate/hydrate.mjs`) before handoff (§11.4.220(6)(b)).
