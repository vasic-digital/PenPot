// =============================================================================
// Minimal Chrome DevTools Protocol client (project-agnostic mechanism)
// -----------------------------------------------------------------------------
// Purpose: Drive the disposable headless browser (see cdp-browser.sh) for the
//          PenPot UI-import flows (design-tokens DTCG import, editable SVG
//          import) and the hydration pass. Zero dependencies (Node >= 22).
// Note:    `eval` here is CDP Runtime.evaluate against a disposable automation
//          browser this tooling owns — browser automation by design, not
//          evaluation of untrusted input.
// Config:  host passed by caller (default PENPOT_CDP_HOST or 127.0.0.1:9224).
// =============================================================================
import { writeFileSync } from 'node:fs';

export class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); this.listeners = []; }

  /** Open a new blank tab on the browser at `host` and attach. */
  static async newTab(host) {
    const r = await fetch(`http://${host}/json/new?url=about:blank`, { method: 'PUT' });
    const t = await r.json();
    const c = new CDP(t.webSocketDebuggerUrl);
    await c.connect();
    c.targetId = t.id;
    c.host = host;
    return c;
  }

  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => res();
      this.ws.onerror = () => rej(new Error('CDP websocket error'));
      this.ws.onmessage = (m) => {
        const d = JSON.parse(m.data);
        if (d.id && this.pending.has(d.id)) {
          const { resolve, reject } = this.pending.get(d.id);
          this.pending.delete(d.id);
          d.error ? reject(new Error(`${d.error.message}: ${d.error.data || ''}`)) : resolve(d.result);
        } else if (d.method) {
          for (const l of this.listeners) l(d.method, d.params);
        }
      };
    });
  }

  send(method, params = {}, { timeout = 20000 } = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout ${method} after ${timeout}ms`));
      }, timeout);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(fn) { this.listeners.push(fn); }

  /** Runtime.evaluate with returnByValue; retries transient CDP timeouts. */
  async eval(expr, { awaitPromise = true, retries = 3 } = {}) {
    for (let i = 0; ; i++) {
      try {
        const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise, returnByValue: true });
        if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
        return r.result.value;
      } catch (e) {
        if (i >= retries || !/CDP timeout/.test(String(e))) throw e;
        await sleep(1000);
      }
    }
  }

  /** Poll until `expr` is truthy in the page. */
  async waitFor(expr, { timeout = 60000, interval = 500 } = {}) {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = await this.eval(`!!(${expr})`, { retries: 0 }); } catch { /* page busy */ }
      if (v) return true;
      if (Date.now() - t0 > timeout) throw new Error(`waitFor timeout: ${expr}`);
      await sleep(interval);
    }
  }

  /** Set files (container-side paths) on a file input matched by `selector`. */
  async setFileInput(selector, files, { attrFilter } = {}) {
    await this.send('DOM.enable');
    const doc = await this.send('DOM.getDocument');
    const q = await this.send('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector });
    for (const nodeId of q.nodeIds) {
      if (attrFilter) {
        const a = await this.send('DOM.getAttributes', { nodeId });
        const map = {};
        for (let i = 0; i < a.attributes.length; i += 2) map[a.attributes[i]] = a.attributes[i + 1];
        if (!attrFilter(map)) continue;
      }
      await this.send('DOM.setFileInputFiles', { files, nodeId });
      return true;
    }
    throw new Error(`no file input matched ${selector}`);
  }

  async screenshot(path) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' }, { timeout: 30000 });
    writeFileSync(path, Buffer.from(r.data, 'base64'));
    return path;
  }

  async closeTab() {
    if (this.targetId && this.host) {
      await fetch(`http://${this.host}/json/close/${this.targetId}`).catch(() => {});
    }
    try { this.ws.close(); } catch { /* already closed */ }
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
