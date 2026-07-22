# import/import-svgs.mjs

Import SVG files as **editable vectors** by driving PenPot's own client-side
SVG importer in the disposable CDP browser: the SVG is fed to the workspace
`#image-upload` file input; the frontend parses it into real shapes
(groups/paths/rects/circles; unsupported nodes — notably SVG `<text>` —
land as `svg-raw` leaves, still vector and rendered verbatim).

- **Usage:** `node import-svgs.mjs <manifest.json> [targetKey ...]`
- **Auth/config:** `PENPOT_URL`, `PENPOT_ACCESS_TOKEN` (verification reads),
  `PENPOT_EMAIL`/`PENPOT_PASSWORD` (UI login through PenPot's own form),
  `PENPOT_CDP_HOST` (default `127.0.0.1:9224`).
- **Manifest keys:** `teamId`, `designRootHost`, `designRootContainer`,
  `svgPanRight?`, `svgs[{path,target}]` (+ state file).
- **Placement:** PenPot drops uploads at the viewport centre; the driver
  resets zoom to 100%, optionally pans right (`svgPanRight`, default 4000 —
  clear of PNG board columns), and pans down by each SVG's intrinsic height
  between imports so files stack without overlap.
- **Idempotent:** a target that already has a top-level object named like the
  SVG basename is skipped.
- **Verified result shape (PenPot 2.17):** each SVG arrives as one top-level
  group named after the file, fully editable geometry.
