// fast check + parallel render: node tools/shoot.js shots <from> <to> <out.jpg> | times t1,t2 <out.jpg> | info
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.dirname(__dirname), MT = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('PAGEERROR', e.stack)); p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.evaluate(() => Promise.race([window.__hf.buildReady['sb-3d'], new Promise((r, j) => setTimeout(() => j(new Error('timeout')), 100000))]));
  const [m, a, c, o] = process.argv.slice(2), S = await p.evaluate(() => [...window.__shots, window.EP.DUR]);
  if (m === 'info') { console.log(S.length - 1, 'shots, longest', Math.max(...S.slice(1).map((x, i) => x - S[i])).toFixed(2), 'shortest', Math.min(...S.slice(1).map((x, i) => x - S[i])).toFixed(2)); console.log(S.map((x) => x.toFixed(2)).join(' ')); }
  else { let T, out; if (m === 'shots') { T = []; for (let i = +a; i <= Math.min(+c, S.length - 1); i++) T.push(S[i - 1] + (S[i] - S[i - 1]) * 0.62); out = o; } else { T = a.split(',').map(Number); out = c; }
    const tmp = fs.mkdtempSync('/tmp/shoot-'); let i = 0; const t0 = Date.now(); for (const t of T) { await p.evaluate((t) => window.__renderAt(t), t); await p.screenshot({ path: `${tmp}/f${String(i++).padStart(3, '0')}.png` }); } console.log(T.length, 'frames', ((Date.now() - t0) / T.length).toFixed(0), 'ms/frame');
    const col = Math.min(T.length, 5); execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${tmp}/f%03d.png`, '-vf', `scale=378:672,tile=${col}x${Math.ceil(T.length / col)}`, '-frames:v', '1', out]); if (T.length === 1 || process.env.KEEP) console.log(tmp); else fs.rmSync(tmp, { recursive: true }); }
  await b.close(); srv.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
