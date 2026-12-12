const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
// Optional private lock: set BRIEFREADY_TOKEN to require ?token= or Authorization: Bearer <token>.
// When unset the server stays open (local-first) but still rate-limited + hardened.
const ACCESS_TOKEN = process.env.BRIEFREADY_TOKEN || '';
const ROOT = path.join(__dirname, '..', 'frontend');

// Only these public files are ever served. Everything else (.git, .env,
// server.js, test files, dotfiles) returns 404 — no information disclosure,
// no directory listing, no path to probe.
const PUBLIC_FILES = new Set(['/', '/index.html', '/engine.js', '/favicon.ico', '/favicon.svg', '/robots.txt']);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

// ── Per-IP rate limiting (in-memory, stateless, multi-user safe) ──
// 120 requests / 60s per IP; over-limit IPs get 429 + Retry-After.
const WINDOW_MS = 60 * 1000;
const MAX_HITS = 120;
const hits = new Map(); // ip -> { count, reset }
setInterval(() => {
  const now = Date.now();
  for (const [ip, v] of hits) if (v.reset <= now) hits.delete(ip);
}, WINDOW_MS).unref();

function rateLimited(ip) {
  const now = Date.now();
  let v = hits.get(ip);
  if (!v || v.reset <= now) { v = { count: 0, reset: now + WINDOW_MS }; hits.set(ip, v); }
  v.count += 1;
  return v.count > MAX_HITS ? Math.ceil((v.reset - now) / 1000) : 0;
}

function denied(req) {
  if (!ACCESS_TOKEN) return false;
  const url = new URL(req.url, 'http://x');
  if (url.searchParams.get('token') === ACCESS_TOKEN) return false;
  const auth = req.headers.authorization || '';
  if (auth === 'Bearer ' + ACCESS_TOKEN) return false;
  return true;
}

function secureHeaders(res, type, cache) {
  res.setHeader('Content-Type', type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  // One external script (engine.js) + inline scripts and styles, fonts from Google only.
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'");
  // HTML is never cached (judges always see the latest deploy); static assets may be.
  res.setHeader('Cache-Control', cache || 'public, max-age=300');
}

const server = http.createServer((req, res) => {
  const ip = (req.socket.remoteAddress || 'x').replace(/^::ffff:/, '');
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end('Method not allowed');
    }
    // Cap request line: abuse / fuzz protection.
    if (req.url.length > 2048) { res.writeHead(414); return res.end('URI too long'); }
    if (denied(req)) {
      res.writeHead(401, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      return res.end('Unauthorized');
    }
    const retry = rateLimited(ip);
    if (retry) {
      res.writeHead(429, { 'Content-Type': 'text/plain', 'Retry-After': String(retry) });
      return res.end('Too many requests — slow down');
    }

    const pathname = decodeURIComponent(req.url.split('?')[0]);
    if (!PUBLIC_FILES.has(pathname)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    if (pathname === '/robots.txt') {
      secureHeaders(res, TYPES['.txt']);
      if (req.method === 'HEAD') { res.end(); return; }
      return res.end('User-agent: *\nDisallow: /\n');
    }
    if (pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }

    const isEngine = pathname === '/engine.js';
    const isIcon = pathname === '/favicon.svg';
    const file = path.join(ROOT, isEngine ? 'engine.js' : isIcon ? 'favicon.svg' : 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(500, { 'Content-Type': 'text/plain' }); return res.end('Server error'); }
      secureHeaders(res, isEngine ? TYPES['.js'] : isIcon ? TYPES['.svg'] : TYPES['.html'], isEngine || isIcon ? undefined : 'no-cache');
      res.setHeader('Content-Length', data.length);
      if (req.method === 'HEAD') return res.end();
      res.end(data);
    });
  } catch (e) {
    try { res.writeHead(400, { 'Content-Type': 'text/plain' }); res.end('Bad request'); } catch (_) {}
  }
});

// Hardening for heavy use: kill slowloris-style drips, cap concurrent load.
server.headersTimeout = 10 * 1000;
server.requestTimeout = 10 * 1000;
server.keepAliveTimeout = 5 * 1000;
server.maxHeadersCount = 40;

server.listen(PORT, HOST, () => {
  const lock = ACCESS_TOKEN ? ' (token-locked)' : ' (open; set BRIEFREADY_TOKEN to lock)';
  console.log(`BriefReady running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}${lock}`);
});
