const assert = require('node:assert/strict');
const http = require('node:http');
const { start } = require('../server.cjs');

(async () => {
  const servers = [];
  try {
    let opened = [];
    const first = await start({ port:0, log:() => {} });
    servers.push(first.server);
    const port = Number(new URL(first.url).port);
    const second = await start({ port, open:true, opener:url => opened.push(url), log:() => {} });
    assert(second.reused && second.server === null, 'repeat launch reuses own workspace service');
    assert.deepEqual(opened, [first.url], 'reopens the same origin without starting another browser in tests');
    assert.equal((await fetch(first.url)).status, 200);
    const other = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type':'application/json' });
      res.end(JSON.stringify({ app:'shiyu-island', identity:'different-workspace' }));
    });
    await new Promise(resolve => other.listen(0, '127.0.0.1', resolve)); servers.push(other);
    await assert.rejects(start({ port:other.address().port, open:true, opener:url => opened.push(url), log:() => {} }), { code:'EADDRINUSE' });
    assert.equal(opened.length, 1, 'never opens an unrelated service');
    assert.equal((await fetch('http://127.0.0.1:' + other.address().port)).status, 200, 'unrelated service is still running');
    for (const port of [-1, 65536, NaN, 1.5]) await assert.rejects(start({ port }), /PORT/);
    console.log('PASS: repeat launch, workspace identity, unchanged origin, unrelated port owner retained, invalid ports.');
  } catch (error) { console.error(error); process.exitCode = 1; }
  finally { for (const server of servers) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); } }
})();
