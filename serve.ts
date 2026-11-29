// Ember Clash — local static server for play-testing. Serves game/ at
// http://localhost:8080 (or --port <n>). Nothing is fetched from the network.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[process.argv.indexOf('--port') + 1] ?? 8080) || 8080;
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = join(here, 'game', decodeURIComponent(url.pathname).replace(/^\/+/, ''));
  if (!path.startsWith(join(here, 'game'))) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  let file = path;
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
  } catch {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).on('error', () => {
    if (!res.headersSent) res.writeHead(404);
    res.end('not found');
  }).pipe(res);
});
server.listen(port, () => {
  console.log(`Ember Clash at http://localhost:${port}/`);
});
