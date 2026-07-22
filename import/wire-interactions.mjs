// =============================================================================
// PenPot prototype-interaction wiring — flow map to navigate interactions
// -----------------------------------------------------------------------------
// Purpose: Wire click->navigate prototype interactions between named top-level
//          boards of PenPot files from a project-agnostic flow-map JSON, and
//          set each file's prototype start frame (page flow). Idempotent:
//          managed frame interactions are overwritten in full and stale
//          'proto-hotspot-*' rects are deleted before re-adding.
// Model:   A journey chain [A, B, C] yields directed edges A->B, B->C (deduped
//          across journeys). A source board with exactly ONE outgoing edge gets
//          the interaction on the board frame itself (whole-board click). A
//          source with N>1 outgoing edges gets N invisible equal-width
//          full-height column rects named 'proto-hotspot-<n>-<dest-slug>'
//          (fillOpacity 0), each carrying one navigate interaction — PenPot
//          interactions attach to shapes, and one shape navigates to one
//          destination per click event.
// Schema (discovered via /api/main/doc + live probe, PenPot 2.17.0):
//          - shape attr `interactions`: [{action-type, event-type, destination,
//            preserve-scroll}] — enum values are EDN keywords and destination
//            is a uuid, so the mod-obj `set` operation (val is schema-typed
//            `anything`, never coerced) MUST be sent as application/transit+json
//            ("~:navigate", "~u<uuid>"); a plain-JSON body passes change
//            validation but fails server shape validation (HTTP 500 assertion).
//          - `set-flow` change {type, page-id, id, params {id, name,
//            starting-frame}} sets the prototype start frame; stored at
//            page.flows (map id->flow).
//          - `add-obj`/`del-obj` obj payloads are schema-coerced, so the plain
//            JSON client (lib/rpc.mjs) handles hotspot rect creation.
// Usage:   node wire-interactions.mjs <flow-map.json> [fileKey ...]
//          Prints human progress to stderr and a verification JSON (per-board
//          interaction counts read back over RPC) to stdout.
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN (access-token RPC auth only,
//          §11.4.220(6)(a)).
// Flow-map shape (project data arrives as configuration, §11.4.28):
//   { "files": [ { "key", "fileId", "pageId"?, "startFrame"?, "flowName"?,
//                  "journeys": [ { "name", "chains": [[boardName, ...], ...] } ] } ] }
// =============================================================================
import { readFileSync } from 'node:fs';
import { getFile, updateFile, geom, ROOT } from './lib/rpc.mjs';

const BASE = process.env.PENPOT_URL;
const TOKEN = process.env.PENPOT_ACCESS_TOKEN;

const mapPath = process.argv[2];
if (!mapPath) { console.error('usage: node wire-interactions.mjs <flow-map.json> [fileKey ...]'); process.exit(2); }
const only = process.argv.slice(3);
const flowMap = JSON.parse(readFileSync(mapPath, 'utf8'));

// --- minimal transit-json writer (subset: maps, arrays, keywords, uuids) -----
const kw = (s) => ({ $kw: s });
const uu = (s) => ({ $uuid: s });
const kebab = (k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
function enc(v) {
  if (v === null || typeof v === 'number' || typeof v === 'boolean') return v;
  if (typeof v === 'string') return /^[~^`]/.test(v) ? '~' + v : v;
  if (Array.isArray(v)) return v.map(enc);
  if (v.$kw !== undefined) return '~:' + v.$kw;
  if (v.$uuid !== undefined) return '~u' + v.$uuid;
  const out = ['^ '];
  for (const [k, val] of Object.entries(v)) out.push('~:' + kebab(k), enc(val));
  return out;
}

/** update-file with an application/transit+json body (fresh revn/vern). */
async function updateFileTransit(fileId, changes) {
  const f = await getFile(fileId);
  const payload = {
    id: uu(fileId), sessionId: uu(crypto.randomUUID()),
    revn: f.revn, vern: f.vern, changes,
  };
  const r = await fetch(`${BASE}/api/rpc/command/update-file`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${TOKEN}`, Accept: 'application/json',
      'Content-Type': 'application/transit+json',
    },
    body: JSON.stringify(enc(payload)),
  });
  if (!r.ok) throw new Error(`update-file (transit) -> HTTP ${r.status}: ${(await r.text()).slice(0, 800)}`);
  return r.json();
}

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const navigate = (destId) => ({
  actionType: kw('navigate'), eventType: kw('click'),
  destination: uu(destId), preserveScroll: false,
});
const setInteractions = (pageId, shapeId, val) => ({
  type: kw('mod-obj'), pageId: uu(pageId), id: uu(shapeId),
  operations: [{ type: kw('set'), attr: kw('interactions'), val }],
});

const report = { verifiedAt: new Date().toISOString(), instance: BASE, mechanism: 'wire-interactions.mjs', files: [] };

for (const fileCfg of flowMap.files) {
  if (only.length && !only.includes(fileCfg.key)) continue;
  console.error(`== ${fileCfg.key} -> file ${fileCfg.fileId}`);
  const f = await getFile(fileCfg.fileId);
  const pageId = fileCfg.pageId || f.data.pages[0];
  const page = f.data.pagesIndex[pageId];
  if (!page) throw new Error(`${fileCfg.key}: page ${pageId} not found`);

  const frames = new Map();
  for (const o of Object.values(page.objects)) {
    if (o.id !== ROOT && o.parentId === ROOT && o.type === 'frame') frames.set(o.name, o);
  }

  // -- derive deduped directed edges from journey chains ----------------------
  const edges = new Map(); // "fromId|toId" -> {from, to, journeys:Set}
  const missing = new Set();
  for (const j of fileCfg.journeys || []) {
    for (const chain of j.chains || []) {
      for (const n of chain) if (!frames.has(n)) missing.add(n);
      for (let i = 0; i + 1 < chain.length; i++) {
        const from = frames.get(chain[i]), to = frames.get(chain[i + 1]);
        if (!from || !to) continue;
        const key = `${from.id}|${to.id}`;
        if (!edges.has(key)) edges.set(key, { from, to, journeys: new Set() });
        edges.get(key).journeys.add(j.name);
      }
    }
  }
  if (missing.size) throw new Error(`${fileCfg.key}: boards not found: ${[...missing].join(', ')}`);

  const bySource = new Map(); // frameId -> {frame, outs:[{to, journeys}]}
  for (const e of edges.values()) {
    if (!bySource.has(e.from.id)) bySource.set(e.from.id, { frame: e.from, outs: [] });
    bySource.get(e.from.id).outs.push(e);
  }
  for (const s of bySource.values()) s.outs.sort((a, b) => a.to.name.localeCompare(b.to.name));

  // -- batch 1 (plain JSON): drop stale hotspots, add new hotspot rects -------
  const dels = Object.values(page.objects)
    .filter((o) => typeof o.name === 'string' && o.name.startsWith('proto-hotspot-'))
    .map((o) => ({ type: 'del-obj', id: o.id, pageId }));
  const adds = [];
  const hotspots = []; // {id, name, destId, sourceFrame}
  for (const s of bySource.values()) {
    if (s.outs.length < 2) continue;
    const n = s.outs.length;
    const colW = s.frame.width / n;
    s.outs.forEach((e, i) => {
      const id = crypto.randomUUID();
      const name = `proto-hotspot-${i + 1}-${slug(e.to.name)}`;
      adds.push({
        type: 'add-obj', id, pageId, frameId: s.frame.id, parentId: s.frame.id,
        obj: {
          id, name, type: 'rect', parentId: s.frame.id, frameId: s.frame.id,
          fills: [{ fillColor: '#ffffff', fillOpacity: 0 }], strokes: [],
          ...geom(s.frame.x + i * colW, s.frame.y, colW, s.frame.height),
        },
      });
      hotspots.push({ id, name, destId: e.to.id, source: s.frame });
    });
  }
  if (dels.length || adds.length) {
    await updateFile(fileCfg.fileId, [...dels, ...adds]);
    console.error(`   hotspots: removed ${dels.length} stale, added ${adds.length}`);
  }

  // -- batch 2 (transit): interactions on frames + hotspots, start-frame flow -
  const changes = [];
  for (const s of bySource.values()) {
    changes.push(setInteractions(pageId, s.frame.id,
      s.outs.length === 1 ? [navigate(s.outs[0].to.id)] : []));
  }
  for (const h of hotspots) changes.push(setInteractions(pageId, h.id, [navigate(h.destId)]));

  if (fileCfg.startFrame) {
    const start = frames.get(fileCfg.startFrame);
    if (!start) throw new Error(`${fileCfg.key}: startFrame board '${fileCfg.startFrame}' not found`);
    const flowName = fileCfg.flowName || 'primary';
    const existing = Object.values(page.flows || {}).find((fl) => fl.name === flowName);
    if (existing && existing.startingFrame === start.id) {
      console.error(`   flow '${flowName}' already targets '${fileCfg.startFrame}' — skipped`);
    } else {
      const flowId = existing ? existing.id : crypto.randomUUID();
      changes.push({
        type: kw('set-flow'), pageId: uu(pageId), id: uu(flowId),
        params: { id: uu(flowId), name: flowName, startingFrame: uu(start.id) },
      });
      console.error(`   flow '${flowName}' -> starting frame '${fileCfg.startFrame}'`);
    }
  }
  await updateFileTransit(fileCfg.fileId, changes);
  console.error(`   applied ${changes.length} interaction/flow change(s)`);

  // -- RPC read-back verification --------------------------------------------
  const f2 = await getFile(fileCfg.fileId);
  const page2 = f2.data.pagesIndex[pageId];
  const boards = [];
  let total = 0;
  for (const o of Object.values(page2.objects)) {
    if (o.id === ROOT || o.parentId !== ROOT || o.type !== 'frame') continue;
    const hs = (o.shapes || [])
      .map((cid) => page2.objects[cid])
      .filter((c) => c && typeof c.name === 'string' && c.name.startsWith('proto-hotspot-'))
      .map((c) => ({
        name: c.name,
        interactions: (c.interactions || []).length,
        destinations: (c.interactions || []).map((i) => page2.objects[i.destination]?.name ?? i.destination),
      }));
    const frameIx = (o.interactions || []).length;
    const hsIx = hs.reduce((a, h) => a + h.interactions, 0);
    if (frameIx + hsIx === 0) continue;
    total += frameIx + hsIx;
    boards.push({
      board: o.name,
      frameInteractions: frameIx,
      frameDestinations: (o.interactions || []).map((i) => page2.objects[i.destination]?.name ?? i.destination),
      hotspots: hs,
    });
  }
  boards.sort((a, b) => a.board.localeCompare(b.board));
  const flows = Object.values(page2.flows || {}).map((fl) => ({
    name: fl.name, startingFrame: page2.objects[fl.startingFrame]?.name ?? fl.startingFrame,
  }));
  report.files.push({
    key: fileCfg.key, fileId: fileCfg.fileId, pageId,
    revn: f2.revn, totalInteractions: total, flows, boards,
  });
  console.error(`   read-back: ${total} interaction(s) across ${boards.length} board(s); flows: ${flows.map((x) => x.name).join(', ') || 'none'}`);
}

console.log(JSON.stringify(report, null, 2));
