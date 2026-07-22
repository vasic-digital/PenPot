# import/create-structure.mjs

Create (idempotently, matched by name) the PenPot project and files described
by a consumer manifest, over the token-authenticated RPC API only.

- **Usage:** `node create-structure.mjs <manifest.json>`
- **Auth:** `PENPOT_URL` + `PENPOT_ACCESS_TOKEN` (§11.4.220(6)(a)).
- **Manifest keys:** `teamId`, `project.name`, `files[{key,name}]`.
- **Output:** `<manifest>.state.json` with `projectId` and per-key
  `{id, name, pageId}` — consumed by every other import/hydrate script.
- **RPC commands used:** `get-projects`, `create-project`,
  `get-project-files`, `create-file`, `get-file`.
