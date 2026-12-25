// tools/render.cjs — deterministic frame renderer (Playwright + software WebGL), resumable.
// usage: node tools/render.cjs <framesDir> <worker k> <workers n> [fps=30] ; then see tools/encode.sh
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), [, , out, k, n, fps = 30] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => {
  const mt = { ".js": "text/javascript", ".html": "text/html", ".ttf": "font/ttf" };
  const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": mt[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(0, "127.0.0.1");
  await new Promise((r) => s.on("listening", r));
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", (e) => { console.error(e.stack); process.exit(1); });
  await p.goto(`http://127.0.0.1:${s.address().port}/index.html`); await p.waitForFunction("window.__shots");
  const D = await p.evaluate("window.EP.DUR"), N = Math.round(D * fps);
  for (let i = +k; i < N; i += +n) { const f = path.join(out, String(i).padStart(5, "0") + ".jpg"); if (fs.existsSync(f)) continue; await p.evaluate(`window.__renderAt(${i / fps})`); await p.screenshot({ path: f + ".tmp", type: "jpeg", quality: 95 }); fs.renameSync(f + ".tmp", f); }
  console.log("done", k, N); await b.close(); s.close();
})();
