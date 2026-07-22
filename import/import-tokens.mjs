// =============================================================================
// PenPot design-tokens importer — native DTCG import via the Tokens panel
// -----------------------------------------------------------------------------
// Purpose: Drive PenPot's own W3C-DTCG tokens importer (Tokens panel → Tools →
//          Import) in the disposable CDP browser for each manifest target file,
//          then activate the configured theme over RPC and verify the
//          resulting tokensLib. The import file must use first-level keys as
//          set names and may carry $themes/$metadata (Tokens-Studio style).
//          NOTE: a stray top-level "$description" key makes PenPot fall back
//          to single-set mode — strip non-set keys from the import file.
// Usage:   node import-tokens.mjs <manifest.json> [targetKey ...]
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN, PENPOT_EMAIL, PENPOT_PASSWORD,
//          PENPOT_CDP_HOST (default 127.0.0.1:9224).
//          Manifest: teamId, designRootContainer,
//          tokens{path,targets[],activateTheme?}. Requires state file.
// =============================================================================
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CDP, sleep } from './lib/cdp.mjs';
import { login, openWorkspace, importTokensUI } from './lib/ui.mjs';
import { getFile, rpc } from './lib/rpc.mjs';

const manifestPath = process.argv[2];
if (!manifestPath) { console.error('usage: node import-tokens.mjs <manifest.json> [targetKey ...]'); process.exit(2); }
const only = process.argv.slice(3);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const state = JSON.parse(readFileSync(manifestPath.replace(/\.json$/, '') + '.state.json', 'utf8'));
const CDP_HOST = process.env.PENPOT_CDP_HOST || '127.0.0.1:9224';

const targets = (manifest.tokens.targets || []).filter((t) => !only.length || only.includes(t));
const containerJson = join(manifest.designRootContainer, manifest.tokens.path);

const c = await CDP.newTab(CDP_HOST);
try {
  await login(c);
  for (const target of targets) {
    const file = state.files[target];
    if (!file) { console.error(`[SKIP] no state for target '${target}'`); continue; }
    console.log(`== tokens -> ${target} (${file.id})`);
    await openWorkspace(c, manifest.teamId, file.id);
    await importTokensUI(c, containerJson);
    if (manifest.tokens.activateTheme) {
      const f = await getFile(file.id);
      await rpc('update-file', {
        id: file.id, sessionId: crypto.randomUUID(), revn: f.revn, vern: f.vern,
        changes: [{ type: 'set-active-token-themes', themePaths: [manifest.tokens.activateTheme] }],
      });
    }
    const after = await getFile(file.id);
    const lib = after.data.tokensLib || {};
    const sets = Object.keys(lib).filter((k) => !k.startsWith('$'));
    console.log(`   sets: ${sets.join(', ')} | themes: ${(lib.$themes || []).map((t) => `${t.group}/${t.name}`).join(', ')} | active: ${(lib.$metadata || {}).activeThemes}`);
  }
} finally {
  await c.closeTab();
}
process.exit(0);
