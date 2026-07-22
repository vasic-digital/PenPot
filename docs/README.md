# docs/ — operational documentation

**Status: PARTIALLY LANDED — see [../MECHANISMS.md](../MECHANISMS.md) row 12.**

Landed (2026-07-22):

- [`OPERATIONS.md`](OPERATIONS.md) — stack verification recipe (readyz,
  RPC login, access-token mint/use/revoke flow) with the recorded 2026-07-22
  runtime probe evidence (§11.4.220(5)).
- [`scripts/penpot_boot.md`](scripts/penpot_boot.md) — §11.4.18 companion
  for `../scripts/penpot_boot.sh`.

Still to land here:

- Generic operational documentation for the mechanisms in this module:
  - deployment guide (Containers-framework stack bring-up, rootless);
  - access-token handling guide (minting, storage per §11.4.10, rotation);
  - hydration guide (why the pass exists, how to run it, evidence shape);
  - import guide (bundle layout expectations, RPC import flow);
  - MCP wiring guide;
  - the headless-vs-operator-interactive capability matrix + HONEST-LIMITS
    section required by §11.4.220(5);
  - `docs/scripts/<name>.md` companions for every script (§11.4.18).

Conventions:

- Every tracked doc carries the §11.4.44 revision header
  (`Revision` + `Last modified`).
- `.html` / `.pdf` exports (§11.4.65) are produced by the org's docs pipeline
  (Docs Chain, §11.4.106) — they are generated artifacts and are NOT
  hand-authored here; none are present yet because no source docs have landed.

What never lands here:

- Project-specific design documentation — that stays in each consuming
  project (§11.4.220(2)). The `helix_thready` research notes
  (`docs/public/research/mvp/design/opendesign/TOOLING.md`) remain
  project-side; only genuinely generic operational content is promoted here.
