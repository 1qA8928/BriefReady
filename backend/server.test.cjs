'use strict';
// HTTP-level tests for the BriefReady static server. Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('./server.js');

let server;
let base;

test.before(async () => {
  server = createServer({ rateLimit: 1000, token: '' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

test('serves the page, engine and icon from the allow-list', async () => {
  for (const [p, type] of [['/', /text\/html/], ['/index.html', /text\/html/], ['/engine.js', /javascript/], ['/favicon.svg', /svg/]]) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200, p);
    assert.match(r.headers.get('content-type'), type, p);
  }
});

test('every response carries security headers, including errors', async () => {
  for (const p of ['/', '/nope', '/server.js']) {
    const r = await fetch(base + p);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff', p);
    assert.equal(r.headers.get('x-frame-options'), 'DENY', p);
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'/, p);
  }
});

test('source, config and traversal paths are not served', async () => {
  for (const p of ['/server.js', '/package.json', '/.git/config', '/backend/server.js', '/frontend/engine.js', '/%2e%2e/package.json']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 404, p);
    await r.arrayBuffer();
  }
});

test('malformed percent-encoding returns 400 instead of crashing', async () => {
  const r = await fetch(base + '/%E0%A4%A');
  assert.equal(r.status, 400);
  await r.arrayBuffer();
  assert.equal((await fetch(base + '/')).status, 200); // server still healthy afterwards
});

test('non-GET methods are rejected with 405 and an Allow header', async () => {
  const r = await fetch(base + '/', { method: 'POST' });
  assert.equal(r.status, 405);
  assert.equal(r.headers.get('allow'), 'GET, HEAD');
  await r.arrayBuffer();
});

test('HEAD returns headers with no body', async () => {
  const r = await fetch(base + '/', { method: 'HEAD' });
  assert.equal(r.status, 200);
  assert.ok(Number(r.headers.get('content-length')) > 0);
});

test('robots.txt disallows crawling', async () => {
  const r = await fetch(base + '/robots.txt');
  assert.match(await r.text(), /Disallow: \//);
});

test('rate limiter returns 429 with Retry-After once the limit is exceeded', async () => {
  const limited = createServer({ rateLimit: 3, token: '' });
  await new Promise((resolve) => limited.listen(0, '127.0.0.1', resolve));
  const b = 'http://127.0.0.1:' + limited.address().port;
  const statuses = [];
  for (let i = 0; i < 5; i++) {
    const r = await fetch(b + '/');
    statuses.push(r.status);
    if (r.status === 429) assert.ok(Number(r.headers.get('retry-after')) > 0);
    await r.arrayBuffer();
  }
  assert.deepEqual(statuses, [200, 200, 200, 429, 429]);
  await new Promise((resolve) => limited.close(resolve));
});

test('token lock rejects missing token and accepts ?token= or Bearer', async () => {
  const locked = createServer({ rateLimit: 1000, token: 's3cret' });
  await new Promise((resolve) => locked.listen(0, '127.0.0.1', resolve));
  const b = 'http://127.0.0.1:' + locked.address().port;
  const denied = await fetch(b + '/');
  assert.equal(denied.status, 401); await denied.arrayBuffer();
  assert.equal((await fetch(b + '/?token=s3cret')).status, 200);
  assert.equal((await fetch(b + '/', { headers: { Authorization: 'Bearer s3cret' } })).status, 200);
  await new Promise((resolve) => locked.close(resolve));
});
