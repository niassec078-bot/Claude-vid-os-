// tools/snap.cjs — fast check: one page stays loaded, renders the given times (or every shot middle)
// usage: node tools/snap.cjs out.jpg shots 0 12      (shot indexes from..to)   |   node tools/snap.cjs out.jpg at 1.2 3.4
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.dirname(__dirname), [, , out, mode, ...a] = process.argv;
const MIME = { ".js": "text/javascript", ".html": "text/html", ".glb": "model/gltf-binary", ".ttf": "font/ttf", ".wav": "audio/wav" };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(b || ""); }); }).listen(0);
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("C", m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await p.evaluate(() => window.__hf.buildReady["sb-3d"]);
  const { s, D } = await p.evaluate(() => ({ s: window.__shots, D: window.EP.DUR }));
  let T = mode === "at" ? a.map(Number) : s.map((t, i) => [t, i, (s[i + 1] ?? D) - t]).slice(+a[0], +a[1]).map(([t, , d]) => t + d * 0.6);
  if (process.env.EDGES) T = s.map((t, i) => [t, (s[i + 1] ?? D) - t]).slice(+a[0], +a[1]).flatMap(([t, d]) => [t + 0.03, t + d - 0.04]);
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "snap-")); const t0 = Date.now();
  for (let i = 0; i < T.length; i++) { await p.evaluate((t) => window.__renderAt(t), T[i]); await p.screenshot({ path: `${dir}/${String(i).padStart(3, "0")}.jpg`, type: "jpeg", quality: 92 }); }
  console.log(T.map((t, i) => `${mode === "at" ? "" : "#" + (+a[0] + i) + "="}${t.toFixed(2)}`).join(" "), "| ms/frame", Math.round((Date.now() - t0) / T.length));
  const n = Math.min(process.env.EDGES ? 10 : 6, T.length); execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${dir}/%03d.jpg`, "-vf", `scale=${process.env.EDGES ? "216:384" : "360:640"},tile=${n}x${Math.ceil(T.length / n)}:padding=4`, "-frames:v", "1", out]);
  fs.rmSync(dir, { recursive: true }); await b.close(); srv.close();
})().catch((e) => { console.log("FAIL", e.message); process.exit(1); });
