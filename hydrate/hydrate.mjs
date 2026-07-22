// =============================================================================
// PenPot browser-hydration pass for API-created files (mechanism)
// -----------------------------------------------------------------------------
// Purpose: Open every target file in the disposable CDP browser so the PenPot
//          runtime materializes thumbnails and text layout (the RPC write API
//          does not compute them — §11.4.220(6)(b): API-created files MUST be
//          hydrated before handoff). Captures per-file screenshot evidence and
//          appends a JSONL evidence log (§11.4.69).
// Usage:   node hydrate.mjs <manifest.json> <evidence-dir> [targetKey ...]
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN, PENPOT_EMAIL, PENPOT_PASSWORD,
//          PENPOT_CDP_HOST (default 127.0.0.1:9224).
//          Uses <manifest>.state.json (create-structure.mjs) for file ids.
// =============================================================================
import { readFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { CDP, sleep } from '../import/lib/cdp.mjs';
import { login, openWorkspace } from '../import/lib/ui.mjs';

const [manifestPath, evidenceDir] = process.argv.slice(2, 4);
if (!manifestPath || !evidenceDir) { console.error('usage: node hydrate.mjs <manifest.json> <evidence-dir> [targetKey ...]'); process.exit(2); }
const only = process.argv.slice(4);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const state = JSON.parse(readFileSync(manifestPath.replace(/\.json$/, '') + '.state.json', 'utf8'));
const CDP_HOST = process.env.PENPOT_CDP_HOST || '127.0.0.1:9224';
mkdirSync(evidenceDir, { recursive: true });
const logPath = join(evidenceDir, 'hydration-log.jsonl');

const c = await CDP.newTab(CDP_HOST);
try {
  await login(c);
  for (const [key, file] of Object.entries(state.files)) {
    if (only.length && !only.includes(key)) continue;
    const t0 = Date.now();
    await openWorkspace(c, manifest.teamId, file.id, { settleMs: 6000 });
    // let thumbnails/text layout compute and persist
    await c.waitFor(`document.readyState === 'complete'`);
    await sleep(4000);
    const shot = join(evidenceDir, `hydrate-${key}.png`);
    await c.screenshot(shot);
    const rec = {
      ts: new Date().toISOString(), instance: process.env.PENPOT_URL,
      target: key, fileId: file.id, fileName: file.name,
      durationMs: Date.now() - t0, screenshot: shot,
    };
    appendFileSync(logPath, JSON.stringify(rec) + '\n');
    console.log(`hydrated ${key} (${file.name}) -> ${shot}`);
  }
} finally {
  await c.closeTab();
}
process.exit(0);
