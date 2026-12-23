// Drives a headless Chrome over its DevTools protocol, with Node alone: serves the repo, opens pages, evaluates code.
// CHROME=/path/to/chrome overrides the default.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join, normalize, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const CHROME = process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

export async function launch() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    try {
      const body = await readFile(join(ROOT, path === '/' ? 'index.html' : path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/html' }).end(body);
    } catch { res.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const dir = await mkdtemp(join(tmpdir(), 'sporeling-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--host-resolver-rules=MAP gc.zgo.at 127.0.0.1', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => {
    let log = '';
    chrome.on('error', no);
    chrome.stderr.on('data', d => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  });
  const ws = new WebSocket(url);
  await once(ws, 'open');
  let id = 0;
  const waiting = new Map(), listeners = new Set();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); } else for (const f of listeners) f(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  // A page at this size, with `save` (a plain state object) as its stored game. Everything thrown or logged as an error lands in page.errors.
  async function open({ width = 1280, height = 800, save = null, lang = 'en' } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const cmd = (method, params) => send(method, params, sessionId), errors = [];
    const on = m => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value).join(' '));
    };
    listeners.add(on);
    await cmd('Runtime.enable'); await cmd('Page.enable');
    const phone = width < 940;
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: phone });
    if (phone) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:' && !localStorage.getItem('e2e')) { localStorage.setItem('e2e', '1'); localStorage.setItem('sporeling-lang', ${JSON.stringify(lang)}); ${save ? `localStorage.setItem('sporeling-save-v1', ${JSON.stringify(JSON.stringify(save))});` : ''} }` });
    const evaluate = async code => {
      const r = await cmd('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    await cmd('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
    const page = {
      errors, evaluate,
      wait: ms => new Promise(ok => setTimeout(ok, ms)),
      async until(cond, what = cond) { for (let i = 0; i < 100; i++) { if (await evaluate(`return !!(${cond})`).catch(() => false)) return; await page.wait(50); } throw new Error(`timed out waiting for ${what}`); },
      click: sel => evaluate(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.checkVisibility() || e.disabled) throw new Error(${JSON.stringify(sel)} + ' is not clickable'); e.click(); await new Promise(r => setTimeout(r, 60));`),
      text: sel => evaluate(`return document.querySelector(${JSON.stringify(sel)})?.textContent ?? null`),
      visible: sel => evaluate(`return !!document.querySelector(${JSON.stringify(sel)})?.checkVisibility()`),
      state: () => evaluate(`return JSON.parse(JSON.stringify((await import('/src/ui/state.js')).S))`),
      screenshot: async () => Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
      close: async () => { listeners.delete(on); await send('Target.disposeBrowserContext', { browserContextId }); },
    };
    await page.until(`document.querySelector('#season')?.textContent`, 'the game to start').catch(e => { if (errors.length) throw new Error(errors.join('\n')); throw e; });
    return page;
  }
  async function close() { ws.close(); chrome.kill(); await once(chrome, 'exit'); server.close(); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
  return { open, close };
}
