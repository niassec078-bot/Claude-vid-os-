// tools/covers.cjs <t> — clean frame (no captions/bubbles) at time t, then both thumbnails
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"); const ROOT = path.dirname(__dirname);
const MIME = { ".js": "text/javascript", ".html": "text/html" };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b || ""); }); }).listen(0);
  const U = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto(U + "index.html"); await p.evaluate(() => window.__hf.buildReady["sb-3d"]);
  await p.addStyleTag({ content: "#caps,#bubbles{display:none!important}" }); await p.evaluate((t) => { const s = window.__SH.filter((x) => x.t <= t).pop(); s.fov = 62; window.__renderAt(t); }, +process.argv[2]);
  for (const d of ["34", "916"]) await p.screenshot({ path: `${ROOT}/cover/${d}/assets/bg.png` });
  for (const [d, h, o] of [["34", 1440, "couverture-3x4"], ["916", 1920, "couverture-9x16"]]) { await p.setViewportSize({ width: 1080, height: h }); await p.goto(U + `cover/${d}/index.html`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${ROOT}/renders/${o}.png` }); }
  await b.close(); srv.close();
})();
