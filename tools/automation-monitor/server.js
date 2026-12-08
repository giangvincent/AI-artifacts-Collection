'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const E = require('./envelope');

function parseArgs(argv) {
  const out = { envelope: null, port: 4173 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--envelope' || a === '-e') { out.envelope = argv[++i]; }
    else if (a === '--port' || a === '-p') { out.port = parseInt(argv[++i], 10); }
    else if (a.startsWith('--envelope=')) { out.envelope = a.split('=').slice(1).join('='); }
    else if (a.startsWith('--port=')) { out.port = parseInt(a.split('=').slice(1).join('='), 10); }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (!args.envelope) {
  console.error('Usage: node server.js --envelope <path> [--port 4173]');
  process.exit(1);
}
const envelopePath = path.resolve(args.envelope);
const port = args.port || 4173;
const publicDir = path.join(__dirname, 'public');

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname || '/';
  if (pathname === '/api/envelope') {
    const data = E.buildEnvelopeData(envelopePath);
    const json = JSON.stringify(data);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(json);
    return;
  }
  let filePath = pathname === '/' ? path.join(publicDir, 'index.html') : path.join(publicDir, pathname.replace(/^\//, ''));
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(publicDir))) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(resolved, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': E.contentType(resolved) });
    res.end(buf);
  });
});

server.listen(port, () => {
  console.log('automation-monitor listening on http://localhost:' + port);
  console.log('envelope: ' + envelopePath);
});

server.on('error', (e) => {
  console.error('Server error:', e && e.message ? e.message : e);
  process.exit(1);
});
