// node tools/cover.cjs <t> : clean frame at time t -> 3:4 and 9:16 covers
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(__dirname, "..");
(async () => { const mt = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".ttf": "font/ttf" };
  const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split("?")[0])), (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": mt[path.extname(q.url)] || "application/octet-stream" }); r.end(d); })).listen(0, "127.0.0.1"); await new Promise((r) => s.on("listening", r)); const U = `http://127.0.0.1:${s.address().port}`;
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(U + "/index.html"); await p.waitForFunction("window.__shots"); await p.addStyleTag({ content: "#caps,#bubbles,#fx{display:none!important}" }); await p.evaluate(`window.__renderAt(${process.argv[2]})`); await p.screenshot({ path: root + "/cover/bg.png" });
  for (const [n, h] of [["3x4", 1440], ["9x16", 1920]]) { await p.setViewportSize({ width: 1080, height: h }); await p.goto(U + "/cover/cover.html"); await p.evaluate("document.fonts.ready"); await p.waitForTimeout(300); await p.screenshot({ path: `${root}/renders/couverture-${n}.png` }); }
  await b.close(); s.close(); })();
