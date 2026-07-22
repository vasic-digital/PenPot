// =============================================================================
// PenPot PNG-underlay importer — screens as named boards (mechanism)
// -----------------------------------------------------------------------------
// Purpose: For each manifest `pngs` entry, upload the PNG as file media (RPC)
//          and place it on a named board via update-file add-obj. Boards are
//          laid out per target file: one row per screen, variants (light|dark)
//          side by side, at `scale` (default 0.5 for @2x renders). Idempotent:
//          an existing top-level board with the same name is replaced.
// Usage:   node import-png-boards.mjs <manifest.json> [targetKey ...]
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN. Manifest keys used:
//          designRootHost, pngs[{path,target,screen,variant,board?,scale?}].
//          Requires <manifest>.state.json from create-structure.mjs.
// =============================================================================
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFile, updateFile, uploadMedia, frameShape, imageShape, ROOT } from './lib/rpc.mjs';

const manifestPath = process.argv[2];
if (!manifestPath) { console.error('usage: node import-png-boards.mjs <manifest.json> [targetKey ...]'); process.exit(2); }
const only = process.argv.slice(3);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const state = JSON.parse(readFileSync(manifestPath.replace(/\.json$/, '') + '.state.json', 'utf8'));

/** Read PNG intrinsic size from the IHDR chunk. */
function pngSize(path) {
  const b = readFileSync(path);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

const GAP_X = 120, GAP_Y = 160;
const byTarget = new Map();
for (const e of manifest.pngs) {
  if (only.length && !only.includes(e.target)) continue;
  if (!byTarget.has(e.target)) byTarget.set(e.target, []);
  byTarget.get(e.target).push(e);
}

for (const [target, entries] of byTarget) {
  const file = state.files[target];
  if (!file) { console.error(`[SKIP] no state for target '${target}'`); continue; }
  console.log(`== ${target} -> file ${file.id} (${entries.length} PNGs)`);

  // group into rows by screen, variants ordered light,dark
  const rows = new Map();
  for (const e of entries) {
    if (!rows.has(e.screen)) rows.set(e.screen, []);
    rows.get(e.screen).push(e);
  }
  for (const r of rows.values()) r.sort((a, b) => (a.variant === 'light' ? -1 : 1) - (b.variant === 'light' ? -1 : 1));

  // replace existing same-named boards
  const current = await getFile(file.id);
  const page = current.data.pagesIndex[file.pageId];
  const wanted = new Set(entries.map((e) => e.board || `${e.screen} · ${e.variant}`));
  const dels = Object.values(page.objects)
    .filter((o) => o.parentId === ROOT && o.id !== ROOT && wanted.has(o.name))
    .map((o) => ({ type: 'del-obj', id: o.id, pageId: file.pageId }));
  if (dels.length) {
    await updateFile(file.id, dels);
    console.log(`   replaced ${dels.length} existing board(s)`);
  }

  const changes = [];
  let y = 0;
  for (const [screen, list] of rows) {
    let x = 0, rowH = 0;
    for (const e of list) {
      const host = join(manifest.designRootHost, e.path);
      const scale = e.scale ?? 0.5;
      const { width, height } = pngSize(host);
      const w = width * scale, h = height * scale;
      const media = await uploadMedia(file.id, host, e.board || `${screen} · ${e.variant}`);
      const boardName = e.board || `${screen} · ${e.variant}`;
      const fill = e.variant === 'dark' ? (manifest.darkBoardFill || '#020817') : '#ffffff';
      const fid = crypto.randomUUID(), iid = crypto.randomUUID();
      changes.push({ type: 'add-obj', id: fid, pageId: file.pageId, frameId: ROOT, parentId: ROOT, obj: frameShape(fid, boardName, x, y, w, h, { fill }) });
      changes.push({ type: 'add-obj', id: iid, pageId: file.pageId, frameId: fid, parentId: fid, obj: imageShape(iid, e.path.split('/').pop(), media, x, y, w, h, fid) });
      console.log(`   board '${boardName}' ${w}x${h} @ (${x},${y})`);
      x += w + GAP_X;
      rowH = Math.max(rowH, h);
    }
    y += rowH + GAP_Y;
  }
  await updateFile(file.id, changes);
  console.log(`   applied ${changes.length} changes`);
}
