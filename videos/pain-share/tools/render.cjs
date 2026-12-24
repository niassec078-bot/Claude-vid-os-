// tools/render.cjs — frame-by-frame renderer for machines without a GPU (same page as HyperFrames, resumable).
// usage: node tools/render.cjs <framesDir> <worker> <workers> [fps]   then encode with ffmpeg (see tools/render.sh)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
(async () => {
  const root = path.join(__dirname, '..'), [, , out, w, n, fps = 30] = process.argv; fs.mkdirSync(out, { recursive: true });
  const mt = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wav': 'audio/wav' };
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mt[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => { console.error(e.stack); process.exit(1); });
  await p.goto('http://localhost:' + srv.address().port + '/index.html'); await p.waitForFunction('window.__painReady', null, { timeout: 180000 });
  const total = Math.round((await p.evaluate('window.EP.DUR')) * fps);
  for (let i = +w; i < total; i += +n) {
    const f = path.join(out, String(i).padStart(5, '0') + '.jpg'); if (fs.existsSync(f)) continue;
    await p.evaluate((t) => window.__renderAt(t), i / fps); await p.screenshot({ path: f + '.tmp', type: 'jpeg', quality: 96 }); fs.renameSync(f + '.tmp', f);
  }
  await b.close(); srv.close();
})();
