// oyunu bu bilgisayarda açar: node tools/yerel.js [port]  → http://localhost:8080 (önbelleksiz: kod değişince sayfayı yenilemek yeter)
const http = require('http'), fs = require('fs'), path = require('path'), KOK = path.resolve(__dirname, '..'), PORT = +process.argv[2] || 8080;
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let f; try { f = path.join(KOK, decodeURIComponent(q.url.split('?')[0])); } catch { return r.writeHead(400).end(); } if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(KOK + path.sep) || path.relative(KOK, f).startsWith('.')) return r.writeHead(403).end(); fs.readFile(f, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b)); });
const host = '127.0.0.1', base = 'http://' + host + ':' + PORT;
const day = process.argv.includes('--gunduz');
const probe = day ? 'lib/gunduz.js' : 'assets/beykent/layout.json';
const preview = process.platform === 'win32' && (day || process.argv.includes('--beykent'));
function openGame() {
  require('node:child_process').execFile('explorer.exe', [base + (day ? '/?gunduz=1' : '/telefon.html?beykent=1') + '&fps=1&kalite=orta'], { windowsHide: true });
}
server.on('error', err => {
  if (!preview || err.code !== 'EADDRINUSE') throw err;
  // A second double-click should reuse the running copy of this game.
  const check = http.get(base + '/' + probe, res => {
    const expected = fs.readFileSync(path.join(KOK,probe));
    let bytes = 0, same = res.statusCode === 200;
    res.on('data', buf => {
      if (!expected.subarray(bytes, bytes+buf.length).equals(buf)) same=false;
      bytes += buf.length;
    });
    res.on('end', () => {
      if (same && bytes === expected.length) openGame();
      else { console.error('Bu portta baska bir sunucu var.'); process.exitCode = 1; }
    });
  });
  check.setTimeout(3000, () => check.destroy(new Error('Sunucu yanit vermedi.')));
  check.on('error', e => { console.error(e.message); process.exitCode = 1; });
});
server.listen(PORT, host, () => {
  console.log(base);
  if (preview) openGame();
});
