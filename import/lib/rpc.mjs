// =============================================================================
// PenPot RPC client (project-agnostic mechanism — vasic-digital/PenPot import/)
// -----------------------------------------------------------------------------
// Purpose: Minimal token-authenticated client for the PenPot RPC command API
//          (§11.4.220(6)(a): access-token auth is the only automation auth).
// Config:  PENPOT_URL          — instance base URL (e.g. http://localhost:9001)
//          PENPOT_ACCESS_TOKEN — RPC access token (never committed/echoed)
// Usage:   import { rpc, rpcGet, uploadMedia, getFile } from './rpc.mjs'
// Runtime: Node >= 22 (global fetch/FormData/Blob), zero dependencies.
// =============================================================================
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const BASE = process.env.PENPOT_URL;
const TOKEN = process.env.PENPOT_ACCESS_TOKEN;
if (!BASE || !TOKEN) throw new Error('PENPOT_URL and PENPOT_ACCESS_TOKEN are required');

const headers = { Authorization: `Token ${TOKEN}`, Accept: 'application/json' };

async function check(r, cmd) {
  if (!r.ok) throw new Error(`RPC ${cmd} -> HTTP ${r.status}: ${(await r.text()).slice(0, 800)}`);
  return r.json();
}

/** POST JSON-body RPC command. Keys may be kebab-case or camelCase. */
export async function rpc(cmd, payload = {}) {
  const r = await fetch(`${BASE}/api/rpc/command/${cmd}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return check(r, cmd);
}

/** GET query-param RPC command (read-only commands). */
export async function rpcGet(cmd, params = {}) {
  const r = await fetch(`${BASE}/api/rpc/command/${cmd}?${new URLSearchParams(params)}`, { headers });
  return check(r, cmd);
}

/** Upload a local image file as a file-media-object; returns media record. */
export async function uploadMedia(fileId, path, name = basename(path), mtype = 'image/png') {
  const fd = new FormData();
  fd.set('file-id', fileId);
  fd.set('is-local', 'true');
  fd.set('name', name);
  fd.set('content', new Blob([readFileSync(path)], { type: mtype }), basename(path));
  const r = await fetch(`${BASE}/api/rpc/command/upload-file-media-object`, {
    method: 'POST', headers, body: fd,
  });
  return check(r, 'upload-file-media-object');
}

/** Fetch full file (data incl. pagesIndex / tokensLib) as JSON. */
export const getFile = (id) => rpcGet('get-file', { id });

/** Apply update-file changes with fresh revn/vern; returns server response. */
export async function updateFile(fileId, changes, { sessionId } = {}) {
  const f = await getFile(fileId);
  return rpc('update-file', {
    id: fileId,
    sessionId: sessionId || crypto.randomUUID(),
    revn: f.revn,
    vern: f.vern,
    changes,
  });
}

// --- geometry helpers for add-obj shapes -------------------------------------
const IDENT = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Full geometry attr block (x/y/w/h + selrect + points + transforms). */
export function geom(x, y, w, h) {
  return {
    x, y, width: w, height: h,
    selrect: { x, y, width: w, height: h, x1: x, y1: y, x2: x + w, y2: y + h },
    points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }],
    transform: IDENT, transformInverse: IDENT,
  };
}

export const ROOT = '00000000-0000-0000-0000-000000000000';

/** Board (frame) shape record. */
export function frameShape(id, name, x, y, w, h, { fill = '#ffffff' } = {}) {
  return {
    id, name, type: 'frame', parentId: ROOT, frameId: ROOT,
    fills: [{ fillColor: fill, fillOpacity: 1 }], strokes: [], shapes: [],
    ...geom(x, y, w, h),
  };
}

/** Image shape record referencing an uploaded file-media-object. */
export function imageShape(id, name, media, x, y, w, h, parentId) {
  return {
    id, name, type: 'image', parentId, frameId: parentId,
    metadata: { id: media.id, width: media.width, height: media.height, mtype: media.mtype },
    strokes: [],
    ...geom(x, y, w, h),
  };
}
