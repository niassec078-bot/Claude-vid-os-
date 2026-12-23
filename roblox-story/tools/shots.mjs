// dev snapshots: node tools/shots.mjs <outfile.jpg> t1,t2,...   (or "mid:a-b" = middle of shots a..b, "list")
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path"; import { execSync } from "child_process";
const require = createRequire("/usr/local/lib/node_modules/"); let pw; try { pw = require("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const [out, spec, scaleA] = process.argv.slice(2); const root = process.cwd(); const mt = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".glb": "model/gltf-binary", ".wav": "audio/wav" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": mt[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => { console.log("ERR", e.message, (e.stack || "").split("\n").slice(1,3).join(" ")); process.exit(1); }); p.on("console", (m) => { if (m.type() === "error") console.log(m.type(), m.text().slice(0, 300)); });
const T = Date.now(); await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 70000 }); console.log("load", Date.now() - T);
const sh = await p.evaluate(() => window.__shots); let ts;
if (spec === "list") { console.log(sh.map((s, i) => `${i}:${s.t.toFixed(2)}(${s.d.toFixed(2)})${s.set}`).join(" ")); ts = []; }
else if (spec.startsWith("mid:")) { const [a, z] = spec.slice(4).split("-").map(Number); ts = sh.slice(a, z + 1).map((s) => s.t + s.d * 0.62); } else if (spec.startsWith("idx:")) ts = spec.slice(4).split(",").map((i) => sh[+i].t + sh[+i].d * 0.62); else ts = spec.split(",").map(Number);
const dir = fs.mkdtempSync("/tmp/sn-"); let i = 0;
for (const t of ts) { const t0 = Date.now(); await p.evaluate((t) => { window.__renderAt(t); }, t); await p.screenshot({ path: `${dir}/${String(i++).padStart(2, "0")}.jpg`, type: "jpeg", quality: 88 }); console.log(t.toFixed(2), Date.now() - t0, "ms"); }
if (ts.length) execSync(`ffmpeg -v error -y -framerate 1 -i ${dir}/%02d.jpg -vf "scale=${scaleA || 480}:-2,tile=${Math.min(4, ts.length)}x${Math.ceil(ts.length / 4)}:padding=6" -frames:v 1 ${out}`);
await b.close(); srv.close();
