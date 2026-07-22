# import/import-tokens.mjs

Import a W3C-DTCG design-tokens JSON through PenPot's **native tokens
importer** (Tokens panel → Tools → Import) in the disposable CDP browser,
then activate a theme over RPC (`set-active-token-themes`) and verify the
resulting `tokensLib` via `get-file`.

- **Usage:** `node import-tokens.mjs <manifest.json> [targetKey ...]`
- **Auth/config:** `PENPOT_URL`, `PENPOT_ACCESS_TOKEN`, `PENPOT_EMAIL`,
  `PENPOT_PASSWORD`, `PENPOT_CDP_HOST`.
- **Manifest keys:** `tokens{path,targets[],activateTheme?}` (+ state file).
- **Import-file contract (verified on 2.17):**
  - first-level keys = token **set** names; `$themes` (Tokens-Studio style,
    `selectedTokenSets`) creates real PenPot themes; `$metadata.tokenSetOrder`
    orders sets.
  - **any other top-level `$…` key (e.g. `$description`) silently flips the
    importer into single-set mode** (everything under one set named
    "tokens") — strip such keys first.
  - unsupported DTCG types are silently dropped (`duration`, `cubicBezier`
    are not PenPot token types in 2.17).
  - import **overrides** all existing tokens/sets/themes in the file.
- **Scope note:** PenPot tokens are file-scoped; run per target file.
