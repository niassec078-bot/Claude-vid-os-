// fast parallel capture: node tools/render.cjs <first> <last> <outdir> — same page, same renderAt(t) as HyperFrames, resumable
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), MT = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.png': 'image/png' };
(async () => {
  const [A, B, OUT] = [+process.argv[2], +process.argv[3], process.argv[4]]; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  let bad = null; p.on('pageerror', (e) => { bad = e.stack; }); p.setDefaultTimeout(180000);
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.evaluate(() => Promise.race([window.__hf.buildReady['sb-3d'], new Promise((r, j) => setTimeout(() => j(new Error('timeout')), 170000))]));
  const t0 = Date.now(); let n = 0;
  for (let i = A; i <= B; i++) {
    const f = path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`); if (fs.existsSync(f)) continue;
    await p.evaluate((t) => window.__renderAt(t), i / 30); await p.screenshot({ path: f + '.tmp', type: 'jpeg', quality: 97 }); fs.renameSync(f + '.tmp', f);
    if (bad) throw new Error(bad); n++;
  }
  console.log(`${A}-${B}: ${n} frames, ${((Date.now() - t0) / Math.max(n, 1)).toFixed(0)} ms/frame`); await b.close(); srv.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
