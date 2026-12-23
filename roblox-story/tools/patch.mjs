// re-renders whole shots as PNG frames: node tools/patch.mjs <outdir> shotA,shotB k/n   (k/n = parallel split)
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path"; import { execSync } from "child_process";
const require = createRequire("/usr/local/lib/node_modules/"); let pw; try { pw = require("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const [out, spec, scaleA] = process.argv.slice(2); const root = process.cwd(); const mt = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".glb": "model/gltf-binary", ".wav": "audio/wav" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": mt[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", (e) => { console.log("ERR", e.message, (e.stack || "").split("\n").slice(1,3).join(" ")); process.exit(1); }); p.on("console", (m) => { if (m.type() === "error") console.log(m.type(), m.text().slice(0, 300)); });
const T = Date.now(); await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 70000 }); console.log("load", Date.now() - T);
const sh = await p.evaluate(() => window.__shots); const ts=[]; { const [k,n]=scaleA.split("/").map(Number); for(const i of spec.split(",").map(Number)) for(let f=Math.ceil(sh[i].t*30-1e-6);f<(sh[i].t+sh[i].d)*30-1e-6;f++) ts.push(f); for(let j=ts.length-1;j>=0;j--) if(j%n!==k) ts.splice(j,1); }
/*
if (spec === "list") { console.log(sh.map((s, i) => `${i}:${s.t.toFixed(2)}(${s.d.toFixed(2)})${s.set}`).join(" ")); ts = []; }
else if (spec.startsWith("mid:")) { const [a, z] = spec.slice(4).split("-").map(Number); ts = sh.slice(a, z + 1).map((s) => s.t + s.d * 0.62); } else if (spec.startsWith("idx:")) ts = spec.slice(4).split(",").map((i) => sh[+i].t + sh[+i].d * 0.62); else ts = spec.split(",").map(Number);
*/
fs.mkdirSync(out,{recursive:true}); for(const f of ts){ await p.evaluate((t)=>window.__renderAt(t),f/30); await p.screenshot({path:`${out}/${String(f).padStart(5,"0")}.png`}); }
console.log("frames",ts.length); await b.close(); srv.close();
