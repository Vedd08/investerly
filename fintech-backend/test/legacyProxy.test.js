const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const express = require('express');
const { createLegacyProxy } = require('../middleware/legacyProxy');

const listen = (handler) =>
  new Promise((resolve) => {
    const server = http.createServer(handler).listen(0, '127.0.0.1', () => resolve(server));
  });

let oldServer;
let newServer;

before(async () => {
  // Stand-in for the previous website: reports what it received
  oldServer = await listen((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => res.end(JSON.stringify({ host: req.headers.host, url: req.url, body })));
  });
  const app = express();
  app.use(createLegacyProxy({ target: `http://127.0.0.1:${oldServer.address().port}`, agent: http.globalAgent }));
  app.use(express.json());
  app.use((req, res) => res.status(404).json({ notProxied: true }));
  newServer = await listen(app);
});

after(() => {
  for (const server of [newServer, oldServer]) {
    server.closeAllConnections();
    server.close();
  }
  http.globalAgent.destroy();
});

const call = async (path, options) =>
  (await fetch(`http://127.0.0.1:${newServer.address().port}${path}`, options)).json();

test('/legacy-login opens login.php on the old website', async () => {
  const seen = await call('/legacy-login?a=1');
  assert.equal(seen.host, 'investerly.in');
  assert.equal(seen.url, '/login.php?a=1');
});

test('/legacy-assets keeps the asset path and query', async () => {
  assert.equal((await call('/legacy-assets/css/style.css?v=2')).url, '/css/style.css?v=2');
});

test('the portal domain forwards every path, with JSON bodies intact', async () => {
  const seen = await call('/any/page.php', {
    method: 'POST',
    headers: { 'x-forwarded-host': 'portal.investerly.in', 'content-type': 'application/json' },
    body: '{"user":"a"}',
  });
  assert.deepEqual(seen, { host: 'investerly.in', url: '/any/page.php', body: '{"user":"a"}' });
});

test('other requests are not proxied', async () => {
  assert.deepEqual(await call('/api/users'), { notProxied: true });
});
