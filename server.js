// Tiny static file server for the public/ folder. No dependencies.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public', import.meta.url));
// By default only this computer can connect. "npm run phone" also lets in devices on the same network.
const phone = process.argv.includes('--phone');
const port = Number(process.env.PORT) || (phone ? 5174 : 5173); // separate ports, so both can run
const host = process.env.HOST || (phone ? '0.0.0.0' : '127.0.0.1');
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = normalize(join(root, path.endsWith('/') ? path + 'index.html' : path));
    if (!file.startsWith(root + sep)) throw new Error('outside root');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Close the other Chesska window first, or set PORT to another number.` : e.message);
  process.exitCode = 1;
}).listen(port, host, () => {
  console.log(`Chesska is running at http://localhost:${port}`);
  if (!phone) return;
  console.log('\nOn a phone connected to the same Wi-Fi, open:');
  const wifiFirst = Object.entries(networkInterfaces()).sort(([a], [b]) => /wi-?fi|wlan/i.test(b) - /wi-?fi|wlan/i.test(a));
  for (const [name, list] of wifiFirst) {
    for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`  http://${a.address}:${port}   (${name})`);
  }
  console.log('\nIf Windows asks, allow access on private networks. Press Ctrl+C to stop.');
});
