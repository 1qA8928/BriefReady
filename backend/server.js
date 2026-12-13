const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
// Optional private lock. When unset the server stays open (local-first) but is still rate-limited.
const ACCESS_TOKEN = process.env.BRIEFREADY_TOKEN || '';
const DEFAULT_RATE_LIMIT = Number(process.env.RATE_LIMIT) || 120;
const WINDOW_MS = 60 * 1000;
const ROOT = path.join(__dirname, '..', 'frontend');
const MAX_URL_LENGTH = 2048;

// Only these public paths are ever served. Everything else returns 404.
const PUBLIC_FILES = new Set(['/', '/index.html', '/engine.js', '/favicon.ico', '/favicon.svg', '/robots.txt']);
const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
};

// Applied to every response, including errors, so no path leaves the browser unprotected.
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // One external script (engine.js), inline scripts/styles, fonts from Google only. The page makes no network calls.
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'",
};

function createServer(options = {}) {
  const token = options.token !== undefined ? options.token : ACCESS_TOKEN;
  const rateLimit = options.rateLimit || DEFAULT_RATE_LIMIT;

  // Per-instance rate-limit state, so separate servers (and tests) never share counters.
  const hits = new Map(); // ip -> { count, reset }
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [ip, v] of hits) if (v.reset <= now) hits.delete(ip);
  }, WINDOW_MS);
  sweeper.unref();

  // Returns the retry-after seconds when the caller is over the limit, otherwise 0.
  function rateLimited(ip) {
    const now = Date.now();
    let v = hits.get(ip);
    if (!v || v.reset <= now) { v = { count: 0, reset: now + WINDOW_MS }; hits.set(ip, v); }
    v.count += 1;
    return v.count > rateLimit ? Math.ceil((v.reset - now) / 1000) : 0;
  }

  function isDenied(url, headers) {
    if (!token) return false;
    if (url.searchParams.get('token') === token) return false;
    return (headers.authorization || '') !== 'Bearer ' + token;
  }

  function sendText(res, status, body, extra = {}) {
    res.writeHead(status, Object.assign({ 'Content-Type': TYPES.txt, 'Cache-Control': 'no-store' }, extra));
    res.end(body);
  }

  function handle(req, res) {
    Object.entries(SECURITY_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
    const ip = (req.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendText(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    }
    if (req.url.length > MAX_URL_LENGTH) return sendText(res, 414, 'URI too long');

    const url = new URL(req.url, 'http://localhost');
    if (isDenied(url, req.headers)) return sendText(res, 401, 'Unauthorized');

    const retry = rateLimited(ip);
    if (retry) return sendText(res, 429, 'Too many requests — slow down', { 'Retry-After': String(retry) });

    const pathname = decodeURIComponent(url.pathname);
    if (!PUBLIC_FILES.has(pathname)) return sendText(res, 404, 'Not found');

    if (pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
    if (pathname === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': TYPES.txt, 'Cache-Control': 'public, max-age=300' });
      return res.end(req.method === 'HEAD' ? undefined : 'User-agent: *\nDisallow: /\n');
    }

    const isEngine = pathname === '/engine.js';
    const isIcon = pathname === '/favicon.svg';
    const file = path.join(ROOT, isEngine ? 'engine.js' : isIcon ? 'favicon.svg' : 'index.html');
    const type = isEngine ? TYPES.js : isIcon ? TYPES.svg : TYPES.html;
    // HTML is never cached so a fresh deploy is visible immediately; static assets may be.
    const cache = isEngine || isIcon ? 'public, max-age=300' : 'no-cache';

    fs.readFile(file, (err, data) => {
      if (err) return sendText(res, 500, 'Server error');
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': cache });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  const server = http.createServer((req, res) => {
    try {
      handle(req, res);
    } catch (_) {
      // Malformed request target (e.g. bad percent-encoding) or an unexpected failure.
      if (!res.headersSent) sendText(res, 400, 'Bad request');
      else res.destroy();
    }
  });

  // Hardening: drop slowloris-style drips and cap header count.
  server.headersTimeout = 10 * 1000;
  server.requestTimeout = 10 * 1000;
  server.keepAliveTimeout = 5 * 1000;
  server.maxHeadersCount = 40;
  server.on('close', () => clearInterval(sweeper));
  return server;
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, HOST, () => {
    const lock = ACCESS_TOKEN ? ' (token-locked)' : ' (open; set BRIEFREADY_TOKEN to lock)';
    console.log(`BriefReady running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}${lock}`);
  });
  const stop = (sig) => {
    console.log(`\n${sig} received — shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', () => stop('SIGINT'));
  process.on('SIGTERM', () => stop('SIGTERM'));
}

module.exports = { createServer, SECURITY_HEADERS };
