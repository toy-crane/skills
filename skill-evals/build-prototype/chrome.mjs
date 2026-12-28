// Opens a page in a headless Chrome over the DevTools protocol, with nothing to install.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const program = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((path) => path && existsSync(path));

export async function chrome() {
  if (!program) throw new Error('These checks need Google Chrome. Install it or set CHROME_PATH.');
  const dir = mkdtempSync(join(tmpdir(), 'shell-check-'));
  const child = spawn(program, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(dir, 'profile')}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  const portFile = join(dir, 'profile/DevToolsActivePort');
  for (let i = 0; !existsSync(portFile) || !readFileSync(portFile, 'utf8').includes('\n'); i++) {
    if (i > 300) throw new Error('Chrome did not start.');
    await wait(100);
  }
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const [target] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === 'page');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0;
  const waiting = new Map(), events = [], errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) { waiting.get(message.id)(message); waiting.delete(message.id); return; }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    events.splice(0).forEach((event) => (event.name === message.method ? event.done() : events.push(event)));
  };
  const send = (method, params = {}) => new Promise((done, fail) => {
    waiting.set(++id, ({ result, error }) => (error ? fail(new Error(`${method}: ${error.message}`)) : done(result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');

  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  // Runs `body` in the page after two frames, so that a resize or a scroll has been handled.
  const run = async (body) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression: `(async () => { const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await settle(); ${body} })()`,
      awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return {
    size, run, errors,
    // A real pointer: `press` false only moves it there.
    async mouse(x, y, press = true) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      if (press) for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async open(html, width = 1512, height = 860) {
      const path = join(dir, 'page.html');
      writeFileSync(path, html);
      errors.length = 0;
      await size(width, height);
      await send('Page.navigate', { url: 'about:blank' });
      const loaded = new Promise((done) => events.push({ name: 'Page.loadEventFired', done }));
      await send('Page.navigate', { url: pathToFileURL(path).href });
      await loaded;
    },
    async close() {
      const gone = new Promise((done) => child.once('exit', done));
      socket.close();
      child.kill();
      await gone;
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
