const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
// usage: node asmr/bench.js asmr/short-NN 1,5,9   -> GPU ms per frame (render + readback)
const CH = require('path').resolve(__dirname, '..'), dir = process.argv[2], ts = (process.argv[3]||'3,10,21').split(',').map(Number);
const srv = http.createServer((q, r) => { const f = path.join(CH, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {'Content-Type': f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'}); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: (process.env.GLARGS||'--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist').split(' ') });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`http://localhost:${srv.address().port}/${dir}/short.html?headless`); await p.evaluate(() => window.ready);
  for (const t of ts) { const r = await p.evaluate(t => { const a = performance.now(); render(t); const g = performance.now(); const u = document.getElementById('c').toDataURL('image/jpeg', .94); return [g - a, performance.now() - g]; }, t); console.log(t, 'render', r[0].toFixed(0), 'ms, encode', r[1].toFixed(0), 'ms'); }
  await b.close(); srv.close();
})();
