// =============================================================================
// PenPot structure importer — project + files from a manifest (mechanism)
// -----------------------------------------------------------------------------
// Purpose: Create (idempotently, matched by name) the PenPot project and its
//          files described by a consumer manifest, entirely over the
//          token-authenticated RPC API. Writes/refreshes a state file with the
//          created ids next to the manifest (<manifest>.state.json).
// Usage:   node create-structure.mjs <manifest.json>
// Config:  PENPOT_URL, PENPOT_ACCESS_TOKEN. Manifest keys used:
//          teamId, project.name, files[{key,name}].
// =============================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { rpc, rpcGet, getFile } from './lib/rpc.mjs';

const manifestPath = process.argv[2];
if (!manifestPath) { console.error('usage: node create-structure.mjs <manifest.json>'); process.exit(2); }
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const statePath = manifestPath.replace(/\.json$/, '') + '.state.json';
let state = { projectId: null, files: {} };
try { state = JSON.parse(readFileSync(statePath, 'utf8')); } catch { /* fresh */ }

const teamId = manifest.teamId;
const projects = await rpcGet('get-projects', { 'team-id': teamId });
let project = projects.find((p) => p.name === manifest.project.name);
if (!project) {
  project = await rpc('create-project', { 'team-id': teamId, name: manifest.project.name });
  console.log(`created project '${project.name}' ${project.id}`);
} else {
  console.log(`project '${project.name}' exists ${project.id}`);
}
state.projectId = project.id;

const existing = await rpcGet('get-project-files', { 'project-id': project.id });
for (const spec of manifest.files) {
  let f = existing.find((x) => x.name === spec.name);
  if (!f) {
    f = await rpc('create-file', { 'project-id': project.id, name: spec.name });
    console.log(`created file '${spec.name}' ${f.id}`);
  } else {
    console.log(`file '${spec.name}' exists ${f.id}`);
  }
  const full = await getFile(f.id);
  state.files[spec.key] = { id: f.id, name: spec.name, pageId: full.data.pages[0] };
}

writeFileSync(statePath, JSON.stringify(state, null, 2));
console.log(`state -> ${statePath}`);
