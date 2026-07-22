// =============================================================================
// PenPot SVG importer — editable vectors via the native frontend parser
// -----------------------------------------------------------------------------
// Purpose: For each manifest `svgs` entry, drive the PenPot workspace UI in the
//          disposable CDP browser (cdp-browser.sh) and feed the SVG through the
//          image-upload input — PenPot's client-side importer turns it into
//          real editable geometry (groups/paths/rects; svg-raw only for exotic
//          nodes). The viewport is panned between imports so files stack.
//          Idempotent: targets that already contain a top-level object named
//          like the SVG basename are skipped.
// Usage:   node import-svgs.mjs <manifest.json> [targetKey ...]
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN (verification reads),
//          PENPOT_EMAIL, PENPOT_PASSWORD (UI login),
//          PENPOT_CDP_HOST (default 127.0.0.1:9224).
//          Manifest: teamId, designRootHost, designRootContainer,
//          svgs[{path,target}]. Requires <manifest>.state.json.
// =============================================================================
import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { CDP, sleep } from './lib/cdp.mjs';
import { login, openWorkspace, importSvgsUI } from './lib/ui.mjs';
import { getFile, ROOT } from './lib/rpc.mjs';

const manifestPath = process.argv[2];
if (!manifestPath) { console.error('usage: node import-svgs.mjs <manifest.json> [targetKey ...]'); process.exit(2); }
const only = process.argv.slice(3);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const state = JSON.parse(readFileSync(manifestPath.replace(/\.json$/, '') + '.state.json', 'utf8'));
const CDP_HOST = process.env.PENPOT_CDP_HOST || '127.0.0.1:9224';

/** Intrinsic SVG height in px (height attr, else viewBox, else 800). */
function svgHeight(path) {
  const s = readFileSync(path, 'utf8').slice(0, 2000);
  const h = s.match(/<svg[^>]*\sheight="([\d.]+)(px)?"/);
  if (h) return parseFloat(h[1]);
  const vb = s.match(/viewBox="[\d.\s-]*?([\d.]+)"/);
  return vb ? parseFloat(vb[1]) : 800;
}

const byTarget = new Map();
for (const e of manifest.svgs) {
  if (only.length && !only.includes(e.target)) continue;
  if (!byTarget.has(e.target)) byTarget.set(e.target, []);
  byTarget.get(e.target).push(e);
}

const c = await CDP.newTab(CDP_HOST);
try {
  await login(c);
  for (const [target, entries] of byTarget) {
    const file = state.files[target];
    if (!file) { console.error(`[SKIP] no state for target '${target}'`); continue; }
    const current = await getFile(file.id);
    const page = current.data.pagesIndex[file.pageId];
    const existing = new Set(Object.values(page.objects).filter((o) => o.parentId === ROOT).map((o) => o.name));
    const todo = entries.filter((e) => {
      const name = basename(e.path, '.svg');
      if (existing.has(name)) { console.log(`   [SKIP] '${name}' already in ${target}`); return false; }
      return true;
    });
    if (!todo.length) continue;
    console.log(`== ${target} -> file ${file.id}: importing ${todo.map((e) => basename(e.path)).join(', ')}`);
    await openWorkspace(c, manifest.teamId, file.id);
    await importSvgsUI(c, todo.map((e) => ({
      containerPath: join(manifest.designRootContainer, e.path),
      height: svgHeight(join(manifest.designRootHost, e.path)),
    })), { panRight: manifest.svgPanRight ?? 4000 });
    await sleep(2000);
    // verify landing via RPC
    const after = await getFile(file.id);
    const objsAfter = Object.values(after.data.pagesIndex[file.pageId].objects)
      .filter((o) => o.parentId === ROOT && o.id !== ROOT).map((o) => o.name);
    console.log(`   top-level now: ${objsAfter.join(' | ')}`);
  }
} finally {
  await c.closeTab();
}
process.exit(0);
