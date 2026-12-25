// Local preview only: answers on this computer, not the network.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { collect } from '../telemetry/store.mjs';
const dist = fileURLToPath(new URL('../dist/', import.meta.url)), port = Number(process.env.PORT ?? 4321);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
createServer(async (req, res) => {
  // Test visits (?test=on) are saved on this computer, for the private dashboard.
  if (req.method === 'POST' && req.url === '/collect') {
    let text = ''; for await (const part of req) { text += part; if (text.length > 1e5) { res.writeHead(413).end(); return; } }
    if (req.headers.origin === `http://${req.headers.host}`) collect(text); res.writeHead(204).end(); return;
  }
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p.endsWith('/')) p += 'index.html'; else if (!path.extname(p)) p += '.html';
  const file = path.join(dist, p);
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  try { const body = gzipSync(await readFile(file)); res.writeHead(200, { 'content-type': `${TYPES[path.extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'content-encoding': 'gzip', 'cache-control': 'no-store' }).end(body); }
  catch { res.writeHead(404, { 'content-type': 'text/html' }).end('<p>Page not found. <a href="/">Go to Food Label Atlas</a></p>'); }
}).listen(port, '127.0.0.1', () => console.log(`Food Label Atlas: http://localhost:${port}`));
