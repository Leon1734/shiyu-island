const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'public');
const workspace = fs.realpathSync(__dirname);
const identity = require('node:crypto').createHash('sha256').update(process.platform === 'win32' ? workspace.toLowerCase() : workspace).digest('hex');
const version = require('./package.json').version;
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json; charset=utf-8' };
function createServer() { return http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src 'self'");
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow:'GET, HEAD' }); return res.end('Method not allowed');
  }
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (/[\x00-\x1f\x7f]/.test(name)) { res.writeHead(400); return res.end('Bad request'); }
  if (name === '/__shiyu/status') {
    res.writeHead(200, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
    return res.end(JSON.stringify({ app:'shiyu-island', identity, version }));
  }
  const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (error, bytes) => {
    if (error) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-cache' });
    res.end(bytes);
  });
}); }
function openBrowser(url) {
  if (process.platform === 'win32') {
    const child = require('node:child_process').spawn('powershell.exe', ['-NoProfile','-Command',`Start-Process '${url}'`], { windowsHide:true, stdio:'ignore' });
    child.on('error', () => console.log('请手动在浏览器中打开上面的地址。'));
  }
}
async function isThisApp(url) {
  try {
    const response = await fetch(url + '/__shiyu/status', { signal:AbortSignal.timeout(1200), redirect:'error' });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) return false;
    const data = await response.json();
    return data.app === 'shiyu-island' && data.identity === identity;
  } catch { return false; }
}
async function start({ port = Number(process.env.PORT || 4173), open = false, opener = openBrowser, log = console.log } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT 必须是 0 到 65535 之间的整数。');
  require('./tools/build-offline.cjs').buildOffline();
  const server = createServer();
  let reused = false;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', () => { server.removeListener('error', reject); resolve(); });
    });
  } catch (error) {
    if (error.code !== 'EADDRINUSE' || !await isThisApp('http://127.0.0.1:' + port)) throw error;
    reused = true;
  }
  const url = 'http://127.0.0.1:' + (reused ? port : server.address().port);
  log((reused ? '诗屿已在运行：' : '诗屿已就绪：') + url);
  if (open) opener(url);
  return { server:reused ? null : server, url, reused };
}
if (require.main === module) start({ open:process.argv.includes('--open') }).catch(error => {
  console.error(error.code === 'EADDRINUSE' ? '这个地址正由其他程序使用，未改动它。请关闭占用程序后重试，或手动设置 PORT。不同地址的学习足迹独立。' : error.message);
  process.exitCode = 1;
});
module.exports = { createServer, start };
