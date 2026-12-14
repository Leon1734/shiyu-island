const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

(async () => {
  const child = spawn(process.execPath, [path.join(__dirname, '../server.cjs')], {
    cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverError = '';
  child.stderr.on('data', bytes => { serverError += bytes.toString(); });
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Test server did not become ready')), 4000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error('Test server exited early: ' + code)); });
      child.stdout.on('data', bytes => {
        const match = bytes.toString().match(/127\.0\.0\.1:(\d+)/);
        if (match) { clearTimeout(timer); resolve(Number(match[1])); }
      });
    });
    function request(target, method = 'GET') {
      return new Promise((resolve, reject) => {
        const req = http.request({ hostname:'127.0.0.1', port, path:target, method }, res => {
          let body = '';
          res.setEncoding('utf8'); res.on('data', part => { body += part; });
          res.on('end', () => resolve({ status:res.statusCode, headers:res.headers, body }));
        });
        req.on('error', reject); req.setTimeout(3000, () => req.destroy(new Error('Request timeout: ' + target))); req.end();
      });
    }
    for (const target of ['/', '/styles.css', '/journey.css', '/world.css', '/trails.css', '/trails.js', '/offline.css', '/offline.js', '/sw.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/mobile-preview.html', '/mobile-preview.css', '/mobile-preview.js', '/poems.js', '/world-data.js', '/world.js', '/router.js', '/logic.js', '/progress-store.js', '/app.js', '/favicon.svg']) {
      const response = await request(target);
      assert.equal(response.status, 200, target);
      assert(response.headers['content-type'], target + ' has content type');
      assert(response.headers['content-security-policy'].includes("script-src 'self'"), 'local scripts only');
    }
    assert.equal((await request('/does-not-exist')).status, 404);
    assert((await request('/manifest.webmanifest')).headers['content-type'].startsWith('application/manifest+json'));
    assert.equal((await request('/%2e%2e%5cserver.cjs')).status, 403);
    assert.equal((await request('/%ZZ')).status, 400);
    assert.equal((await request('/%00')).status, 400, 'null-byte path must not crash the server');
    assert.equal((await request('/')).status, 200, 'server stays healthy after bad requests');
    const head = await request('/app.js', 'HEAD');
    assert.equal(head.status, 200); assert.equal(head.body, '');
    assert.equal((await request('/', 'POST')).status, 405);
    console.log('PASS: local HTTP assets, traversal protection, malformed URLs, null-byte handling, HEAD, method restrictions, server survival.');
  } catch (error) {
    console.error(error.message + (serverError ? '\n' + serverError.slice(0, 700) : ''));
    process.exitCode = 1;
  } finally { child.kill(); }
})();
