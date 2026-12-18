#!/usr/bin/env node
/**
 * Record any live Guagua Bench comparison or suite page into a smooth 30fps HD MP4
 * using local Chrome DevTools Protocol (Page.startScreencast) + ffmpeg.
 * Zero npm dependencies (requires Node 22+ with native WebSocket, Google Chrome, ffmpeg).
 *
 * Example:
 *   node scripts/record-compare.mjs \
 *     --path /compare/deepseek-v4-1-flash-1214-vs-gpt-6-3-astra \
 *     --selector "#cmp-pelican-bicycle" \
 *     --duration 8 \
 *     --out /tmp/1214-vs-gpt63.mp4
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    path: '/compare/deepseek-v4-1-flash-1214-vs-gpt-6-3-astra',
    selector: '#cmp-pelican-bicycle',
    offset: -78,
    width: 1280,
    height: 760,
    duration: 8,
    warmup: 2.2,
    fps: 30,
    out: path.join(os.tmpdir(), 'guagua-compare.mp4'),
    framesDir: '',
    skipFfmpeg: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--path') { args.path = v; i++; }
    else if (k === '--selector') { args.selector = v; i++; }
    else if (k === '--offset') { args.offset = Number(v); i++; }
    else if (k === '--width') { args.width = Number(v); i++; }
    else if (k === '--height') { args.height = Number(v); i++; }
    else if (k === '--duration') { args.duration = Number(v); i++; }
    else if (k === '--warmup') { args.warmup = Number(v); i++; }
    else if (k === '--fps') { args.fps = Number(v); i++; }
    else if (k === '--out') { args.out = path.resolve(v); i++; }
    else if (k === '--frames-dir') { args.framesDir = path.resolve(v); i++; }
    else if (k === '--skip-ffmpeg') { args.skipFfmpeg = true; }
  }
  return args;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(rootDir, urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + '.html')) {
        filePath = filePath + '.html';
      }
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Google Chrome not found. Set CHROME_PATH env var.');
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }
  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (err) => reject(err));
      this.ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id) {
          const p = this.pending.get(msg.id);
          if (p) {
            this.pending.delete(msg.id);
            if (msg.error) p.reject(new Error(msg.error.message));
            else p.resolve(msg.result);
          }
        } else if (msg.method) {
          const list = this.listeners.get(msg.method) || [];
          for (const fn of list) fn(msg.params);
        }
      });
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function waitForDevTools(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome DevTools endpoint');
}

async function main() {
  const args = parseArgs(process.argv);
  const chromePath = findChrome();
  const { server, port: httpPort } = await startStaticServer(ROOT);
  const cdpPort = 19222 + Math.floor(Math.random() * 1000);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'guagua-chrome-'));
  const framesDir = args.framesDir || fs.mkdtempSync(path.join(os.tmpdir(), 'guagua-frames-'));
  fs.mkdirSync(framesDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${profileDir}`,
      `--window-size=${args.width},${args.height}`,
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );

  let chromeStderr = '';
  chrome.stderr.on('data', (d) => { chromeStderr += d.toString(); });

  try {
    const wsUrl = await waitForDevTools(cdpPort);
    const cdp = new CDPClient(wsUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', {
      urls: ['*googlesyndication.com*', '*doubleclick.net*', '*google-analytics.com*'],
    });
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: args.width,
      height: args.height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const targetUrl = `http://127.0.0.1:${httpPort}${args.path}`;
    console.log(`Navigating to ${targetUrl} ...`);
    await cdp.send('Page.navigate', { url: targetUrl });
    await new Promise((r) => setTimeout(r, Math.round(args.warmup * 1000)));

    // Scroll cleanly onto the requested comparison section & hide sticky header clutter if desired
    if (args.selector) {
      await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const el = document.querySelector(${JSON.stringify(args.selector)});
          if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY + (${args.offset});
            window.scrollTo(0, Math.max(0, top));
          }
          // Force all lazy iframes visible & active immediately
          document.querySelectorAll('iframe[loading="lazy"]').forEach(f => f.removeAttribute('loading'));
          return window.scrollY;
        })()`,
      });
      await new Promise((r) => setTimeout(r, 900));
    }

    const frames = [];
    let recording = true;
    const startWall = Date.now();

    cdp.on('Page.screencastFrame', async (params) => {
      try {
        await cdp.send('Page.screencastFrameAck', { sessionId: params.sessionId });
      } catch {}
      if (!recording) return;
      const idx = frames.length;
      const file = path.join(framesDir, `frame_${String(idx).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(params.data, 'base64'));
      frames.push({
        file,
        ts: params.metadata?.timestamp ?? (Date.now() - startWall) / 1000,
      });
    });

    console.log(`Recording ${args.duration}s via CDP screencast (${args.width}x${args.height})...`);
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 94,
      maxWidth: args.width,
      maxHeight: args.height,
      everyNthFrame: 1,
    });

    await new Promise((r) => setTimeout(r, Math.round(args.duration * 1000)));
    recording = false;
    await cdp.send('Page.stopScreencast');
    cdp.close();

    if (frames.length < 2) {
      throw new Error(`Captured only ${frames.length} frames; page may not be animating.`);
    }

    // Build ffmpeg concat manifest preserving exact wall-clock timing
    const concatPath = path.join(framesDir, 'concat.txt');
    const lines = [];
    for (let i = 0; i < frames.length; i++) {
      const nextTs = i + 1 < frames.length ? frames[i + 1].ts : frames[i].ts + 1 / args.fps;
      const dur = Math.max(0.01, Math.min(0.5, nextTs - frames[i].ts));
      lines.push(`file '${frames[i].file.replace(/'/g, "'\\''")}'`);
      lines.push(`duration ${dur.toFixed(4)}`);
    }
    lines.push(`file '${frames[frames.length - 1].file.replace(/'/g, "'\\''")}'`);
    fs.writeFileSync(concatPath, lines.join('\n') + '\n');

    const totalSpan = (frames[frames.length - 1].ts - frames[0].ts).toFixed(2);
    console.log(`Captured ${frames.length} frames spanning ${totalSpan}s -> ${concatPath}`);

    if (!args.skipFfmpeg) {
      const ff = spawnSync(
        'ffmpeg',
        [
          '-y',
          '-f', 'concat',
          '-safe', '0',
          '-i', concatPath,
          '-vsync', 'cfr',
          '-r', String(args.fps),
          '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-crf', '18',
          '-movflags', '+faststart',
          args.out,
        ],
        { stdio: 'inherit' }
      );
      if (ff.error || ff.status !== 0) {
        console.error('ffmpeg failed inside script; run manually:');
        console.error(`ffmpeg -y -f concat -safe 0 -i "${concatPath}" -vsync cfr -r ${args.fps} -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart "${args.out}"`);
        process.exitCode = 1;
      } else {
        const sizeKB = Math.round(fs.statSync(args.out).size / 1024);
        console.log(`SUCCESS: ${args.out} (${sizeKB} KB)`);
      }
    }
  } finally {
    try { chrome.kill('SIGTERM'); } catch {}
    server.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
