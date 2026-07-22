// =============================================================================
// PenPot workspace UI driver helpers (project-agnostic mechanism)
// -----------------------------------------------------------------------------
// Purpose: Shared CDP flows against the PenPot frontend: login, open a file's
//          workspace, import design tokens (native DTCG importer), import SVGs
//          as editable vectors (native client-side SVG parser via the
//          image-upload input).
// Config:  PENPOT_URL, PENPOT_EMAIL, PENPOT_PASSWORD (login is performed
//          through PenPot's own login form in the automation browser).
// =============================================================================
import { sleep } from './cdp.mjs';

const BASE = process.env.PENPOT_URL;

const fillExpr = (sel, val) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  if (!el) return 'MISSING ${sel}';
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(val)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return 'ok';
})()`;

/** Log in through the real login form; resolves when dashboard is reached. */
export async function login(c) {
  const email = process.env.PENPOT_EMAIL;
  const password = process.env.PENPOT_PASSWORD;
  if (!email || !password) throw new Error('PENPOT_EMAIL and PENPOT_PASSWORD are required for UI flows');
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Page.navigate', { url: `${BASE}/#/auth/login` });
  await c.waitFor(`document.querySelector('input[name=email]') || !location.hash.includes('auth/login')`);
  if (!(await c.eval('location.href')).includes('auth/login')) return; // already logged in
  await sleep(500);
  for (const [sel, val] of [['input[name=email]', email], ['input[name=password]', password]]) {
    const r = await c.eval(fillExpr(sel, val));
    if (r !== 'ok') throw new Error(`login form: ${r}`);
  }
  await sleep(300);
  await c.eval(`(document.querySelector('button[type=submit]') || [...document.querySelectorAll('button')].find(b => /continue|login|sign/i.test(b.textContent))).click()`);
  const t0 = Date.now();
  while ((await c.eval('location.href')).includes('auth/login')) {
    if (Date.now() - t0 > 30000) throw new Error('login did not complete (still on /auth/login)');
    await sleep(1000);
  }
}

/** Navigate to a file's workspace and wait for the viewport to be live. */
export async function openWorkspace(c, teamId, fileId, { settleMs = 4000 } = {}) {
  await c.send('Page.navigate', { url: `${BASE}/#/workspace?team-id=${teamId}&file-id=${fileId}&page-id=` });
  await c.waitFor(`location.hash.includes('page-id=') && location.hash.split('page-id=')[1].length > 10`, { timeout: 60000 });
  // Workspace shell: left sidebar tab buttons present means the app booted.
  await c.waitFor(`[...document.querySelectorAll('button')].some(b => /^tokens$/i.test((b.getAttribute('aria-label') || b.title || b.textContent || '').trim()))`, { timeout: 90000 });
  await sleep(settleMs); // let file data + renderer settle
}

const clickByText = (scopeSel, re) => `(() => {
  const els = [...document.querySelectorAll(${JSON.stringify(scopeSel)})];
  const el = els.find(e => ${re}.test((e.getAttribute('aria-label') || e.title || e.textContent || '').trim()));
  if (!el) return 'MISSING';
  el.click();
  return 'ok';
})()`;

/**
 * Import a DTCG design-tokens JSON (container-side path) through the native
 * Tokens panel importer. Overrides all existing tokens/sets/themes in file.
 */
export async function importTokensUI(c, containerJsonPath) {
  for (const [label, expr] of [
    ['tokens tab', clickByText('button,[role=tab]', '/^tokens$/i')],
    ['tools', clickByText('button', '/^tools$/i')],
    ['import', clickByText('[role=menuitem], li, button, a', '/^import$/i')],
  ]) {
    const r = await c.eval(expr);
    if (r !== 'ok') throw new Error(`tokens import: ${label} not found`);
    await sleep(900);
  }
  await c.setFileInput('input[type=file]', [containerJsonPath], { attrFilter: (a) => a.accept === '.json' });
  await sleep(2500);
  // Some builds show a confirm dialog before overriding.
  await c.eval(`(() => {
    const b = [...document.querySelectorAll('[class*=modal] button, [class*=modal] input[type=button]')]
      .find(e => /import|accept|override|confirm/i.test(e.textContent || e.value || ''));
    if (b) b.click();
    return 'ok';
  })()`);
  await sleep(2000);
}

/**
 * Import SVG files (container-side paths) as editable vectors via the
 * workspace image-upload input. Pans the viewport down between imports so
 * successive imports land stacked instead of overlapping. `heights` are the
 * intrinsic SVG heights (world px) used to size each pan step.
 */
export async function importSvgsUI(c, entries, { panRight = 0 } = {}) {
  // entries: [{ containerPath, height }]
  // Reset zoom to 100% so wheel deltas map ~1:1 to world px.
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '0', code: 'Digit0', modifiers: 8, windowsVirtualKeyCode: 48 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '0', code: 'Digit0', modifiers: 8, windowsVirtualKeyCode: 48 });
  await sleep(500);
  // Optional initial horizontal pan so imports land clear of existing content.
  for (let left = panRight; left > 0; left -= 800) {
    await c.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 800, y: 500, deltaX: Math.min(800, left), deltaY: 0 });
    await sleep(100);
  }
  for (const e of entries) {
    await c.setFileInput('#image-upload', [e.containerPath]);
    await sleep(5000); // client-side SVG parse + update-file round-trip
    const pan = Math.ceil((e.height || 800) + 400);
    for (let left = pan; left > 0; left -= 800) {
      await c.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 800, y: 500, deltaX: 0, deltaY: Math.min(800, left) });
      await sleep(120);
    }
    await sleep(400);
  }
}
