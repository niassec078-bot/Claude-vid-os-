// CopyMaster-style toon characters: pickle body, big round white head with painted 2D face,
// stick arms/legs with ball hands, thick black inverted-hull outlines.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, d) => clamp((t - a) / d, 0, 1);
export const eio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const eout = (u) => 1 - Math.pow(1 - u, 3);
export const ein = (u) => u * u * u;
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// ---------------- materials ----------------
const cache = new Map();
export function mat(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!o.noCache && cache.has(k)) return cache.get(k);
  const { noCache, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...rest });
  if (!noCache) cache.set(k, m);
  return m;
}
const OUT = new THREE.ShaderMaterial({
  uniforms: { w: { value: 0.03 }, c: { value: new THREE.Color("#141018") } },
  vertexShader: `uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.0); }`,
  side: THREE.BackSide,
});
const outCache = new Map();
function outMat(w) { if (!outCache.has(w)) { const m = OUT.clone(); m.uniforms.w.value = w; outCache.set(w, m); } return outCache.get(w); }
// inverted hull outline (w in local units of the mesh)
export function ol(mesh) { return mesh; } // outlines now come from the ink post-pass
export function M(geo, m, sh = true) { const x = new THREE.Mesh(geo, m); x.castShadow = sh; x.receiveShadow = true; return x; }
export function ctex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// ---------------- faces ----------------
const faceCache = new Map();
function drawFace(g, W, H, f) {
  g.clearRect(0, 0, W, H);
  const cx = W / 2, ey = H * 0.42, sp = 62 * (f.eyeSpread || 1), R = 46 * (f.eyeSize || 1);
  const ink = "#16121c";
  g.lineCap = "round"; g.lineJoin = "round";
  const px = (f.look ? f.look[0] : 0) * R * 0.45, py = (f.look ? f.look[1] : 0) * R * 0.45;
  const eye = (x, side) => {
    const e = f.eyes;
    if (e === "closed") { g.lineWidth = 9; g.strokeStyle = ink; g.beginPath(); g.arc(x, ey + 6, R * 0.75, Math.PI * 1.12, Math.PI * 1.88);g.stroke(); return; }
    if (e === "happy") { g.lineWidth = 9; g.strokeStyle = ink; g.beginPath(); g.arc(x, ey + 14, R * 0.7, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
    if (e === "x") { g.lineWidth = 10; g.strokeStyle = ink; const r = R * 0.6; g.beginPath(); g.moveTo(x - r, ey - r); g.lineTo(x + r, ey + r); g.moveTo(x + r, ey - r); g.lineTo(x - r, ey + r); g.stroke(); return; }
    if (e === "line") { g.lineWidth = 10; g.strokeStyle = ink; g.beginPath(); g.moveTo(x - R * 0.7, ey); g.lineTo(x + R * 0.7, ey); g.stroke(); return; }
    const r = e === "wide" ? R * 1.18 : R;
    g.fillStyle = "#fff"; g.strokeStyle = ink; g.lineWidth = 8;
    g.beginPath(); g.ellipse(x, ey, r * 0.86, r, 0, 0, 7); g.fill(); g.stroke();
    const pr = e === "wide" ? r * 0.26 : r * 0.42;
    g.fillStyle = ink; g.beginPath(); g.arc(x + px, ey + py + 4, pr, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + px - pr * 0.35, ey + py - pr * 0.3, pr * 0.28, 0, 7); g.fill();
    // lids
    const lid = e === "smug" ? 0.5 : e === "squint" ? 0.62 : e === "angry" ? 0.32 : e === "tired" ? 0.45 : 0;
    if (lid > 0) {
      g.save(); g.beginPath(); g.ellipse(x, ey, r * 0.86, r, 0, 0, 7); g.clip();
      g.fillStyle = f.skin || "#f6f1e8";
      const tilt = e === "angry" ? (side < 0 ? 0.35 : -0.35) : 0;
      g.translate(x, ey - r + lid * 2 * r); g.rotate(tilt); g.fillRect(-r * 1.3, -r * 2.4, r * 2.6, r * 2.4);
      g.restore();
      g.strokeStyle = ink; g.lineWidth = 8; g.save(); g.translate(x, ey - r + lid * 2 * r); g.rotate(e === "angry" ? (side < 0 ? 0.35 : - 0.35) : 0);
      g.beginPath(); g.moveTo(-r * 0.9, 0); g.lineTo(r * 0.9, 0); g.stroke(); g.restore();
    }
  };
  eye(cx - sp, -1); eye(cx + sp, 1);
  // brows
  if (f.brows) {
    g.strokeStyle = ink; g.lineWidth = 12;
    const by = ey - R - 20;
    const b = f.brows;
    const seg2 = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    if (b === "angry") { seg2(cx - sp - 40, by - 14, cx - sp + 34, by + 16); seg2(cx + sp + 40, by - 14, cx + sp - 34, by + 16); }
    else if (b === "up") { seg2(cx - sp - 34, by - 4, cx - sp + 30, by - 18); seg2(cx + sp + 34, by - 4, cx + sp - 30, by - 18); }
    else if (b === "sad") { seg2(cx - sp - 34, by - 18, cx - sp + 30, by + 2); seg2(cx + sp + 34, by - 18, cx + sp - 30, by + 2); }
    else if (b === "raise") { seg2(cx - sp - 34, by + 4, cx - sp + 30, by + 4); g.beginPath(); g.arc(cx + sp, by + 14, 38, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else if (b === "flat") { seg2(cx - sp - 34, by, cx - sp + 30, by); seg2(cx + sp + 34, by, cx + sp - 30, by); }
  }
  // moustache
  const my = H * 0.66;
  if (f.stache) {
    g.fillStyle = f.stacheColor || "#3b2a1e"; g.strokeStyle = ink; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx, my - 14);
    g.bezierCurveTo(cx - 30, my - 36, cx - 92, my - 22, cx - 104, my + 8);
    g.bezierCurveTo(cx - 70, my - 2, cx - 30, my + 2, cx, my + 2);
    g.bezierCurveTo(cx + 30, my + 2, cx + 70, my - 2, cx + 104, my + 8);
    g.bezierCurveTo(cx + 92, my - 22, cx + 30, my - 36, cx, my - 14);
    g.fill(); g.stroke();
  }
  // mouth
  const mo = f.mouth || "smile", mY = H * 0.74, oy = f.stache ? 16 : 0;
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 9;
  const m = mY + oy;
  if (mo === "smile") { g.beginPath(); g.arc(cx, m - 26, 40, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (mo === "smirk") { g.beginPath(); g.moveTo(cx - 34, m); g.quadraticCurveTo(cx + 10, m + 10, cx + 40, m - 14); g.stroke(); }
  else if (mo === "flat") { g.beginPath(); g.moveTo(cx - 30, m); g.lineTo(cx + 30, m); g.stroke(); }
  else if (mo === "frown") { g.beginPath(); g.arc(cx, m + 30, 36, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }
  else if (mo === "o") { g.beginPath(); g.ellipse(cx, m, 18, 24, 0, 0, 7); g.fill(); }
  else if (mo === "grit" || mo === "grin") {
    const w = mo === "grin" ? 96 : 84, h = mo === "grin" ? 54 : 40;
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(cx - w / 2, m - h / 2, w, h, mo === "grin" ? [8, 8, 30, 30] : 12); g.fill(); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(cx - w / 2, m); g.lineTo(cx + w / 2, m);
    for (let i = 1; i < 4; i++) { const x = cx - w / 2 + (w * i) / 4; g.moveTo(x, m - h / 2); g.lineTo(x, m + h / 2); } g.stroke();
  } else if (mo === "shout" || mo === "laugh") {
    const w = mo === "laugh" ? 100 : 80, h = mo === "laugh" ? 70 : 90;
    g.fillStyle = "#3a0f16"; g.beginPath();
    if (mo === "laugh") { g.moveTo(cx - w / 2, m - h / 3); g.lineTo(cx + w / 2, m - h / 3); g.quadraticCurveTo(cx + w / 2, m + h * 0.7, cx, m + h * 0.7); g.quadraticCurveTo(cx - w / 2, m + h * 0.7, cx - w / 2, m - h / 3); }
    else g.ellipse(cx, m, w / 2, h / 2, 0, 0, 7);
    g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = "#e0606e"; g.beginPath(); g.ellipse(cx, m + h * 0.45, w * 0.36, h * 0.3, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.fillRect(cx - w / 2, m - h / 2 - 4, w, mo === "laugh" ? h * 0.22 : h * 0.18); g.restore();
  } else if (mo === "puff") {
    // cheeks full of snow: tight little mouth + bulging cheek arcs
    g.beginPath(); g.ellipse(cx, m - 4, 16, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(cx - 5, m - 6, 4, 0, 7); g.arc(cx + 6, m - 3, 3, 0, 7); g.fill();
    g.strokeStyle = "rgba(22,18,28,0.75)"; g.lineWidth = 6;
    g.beginPath(); g.arc(cx - 70, m - 18, 34, Math.PI * 0.55, Math.PI * 1.05); g.stroke();
    g.beginPath(); g.arc(cx + 70, m - 18, 34, -Math.PI * 0.05, Math.PI * 0.45); g.stroke();
  } else if (mo === "mumble") {
    g.beginPath(); g.moveTo(cx - 22, m); g.quadraticCurveTo(cx - 8, m - 10, cx, m); g.quadraticCurveTo(cx + 8, m + 10, cx + 22, m); g.stroke();
    g.strokeStyle = "rgba(22,18,28,0.75)"; g.lineWidth = 6;
    g.beginPath(); g.arc(cx - 70, m - 18, 34, Math.PI * 0.55, Math.PI * 1.05); g.stroke();
    g.beginPath(); g.arc(cx + 70, m - 18, 34, -Math.PI * 0.05, Math.PI * 0.45); g.stroke();
  } else if (mo === "wide") { // mouth full of snow wide open
    g.fillStyle = "#3a0f16"; g.beginPath(); g.ellipse(cx, m, 50, 46, 0, 0, 7); g.fill(); g.stroke();
  }
  if (f.blush) { g.fillStyle = "rgba(255,90,110,0.35)"; g.beginPath(); g.ellipse(cx - 110, H * 0.62, 34, 18, 0, 0, 7); g.ellipse(cx + 110,H * 0.62, 34, 18, 0, 0, 7); g.fill(); }
  if (f.sweat) { g.fillStyle = "#8fd3ff"; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); const x = cx + 190, y = H * 0.3; g.moveTo
(x, y - 30); g.quadraticCurveTo(x + 22, y + 6, x, y + 14); g.quadraticCurveTo(x - 22, y + 6, x, y - 30); g.fill(); g.stroke(); }
  if (f.frost) { g.fillStyle = "rgba(220,240,255,0.95)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(cx - 30 + i * 10, m + 14 + (i % 2) * 5, 5, 0, 7); g.fill(); } }
}
export function faceKey(f) { return JSON.stringify(f); }
function faceTex(f) {
  const k = faceKey(f);
  if (faceCache.has(k)) return faceCache.get(k);
  const t = ctex(512, 384, (g, w, h) => drawFace(g, w, h, f));
  faceCache.set(k, t); return t;
}
// ---------------- procedural textures ----------------
function noiseFill(g, w, h, base, amt, n, seed, size = 3) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * amt; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r()));
  }
}
function weave(g, w, h, a = 0.05) {
  g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = 1;
  for (let y = 0; y < h; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = `rgba(255,255,255,${a * 0.7})`;
  for (let x = 0; x < w; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
}
function folds(g, w, h, seed, dark = 0.12, n = 26) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = h * (0.15 + r() * 0.8), L = 40 + r() * 90, a = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI);
    const gr = g.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, `rgba(0,0,0,${dark})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.strokeStyle = gr; g.lineWidth = 3 + r() * 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * L * 0.5, y + Math.sin(a + 0.4) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${dark * 0.6})`; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + 4, y - 3); g.quadraticCurveTo(x + Math.cos(a + 0.4) * L * 0.5 + 4, y + Math.sin(a + 0.4) * L * 0.5 - 3, x + Math.cos(a) * L + 4, y + Math.sin(a) * L - 3); g.stroke();
  }
}
function stitches(g, x1, y1, x2, y2, col = "rgba(0,0,0,0.35)") { g.save(); g.setLineDash([7, 6]); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); }
const texCache = new Map();
function clothTex(kind, base, seed = 1) {
  const k = kind + base + seed; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(1024, 512, (g, w, h) => {
    noiseFill(g, w, h, base, kind === "snow" ? 0.05 : 0.09, 26000, seed, 2);
    weave(g, w, h, kind === "snow" ? 0.025 : 0.045);
    folds(g, w, h, seed + 7, kind === "snow" ? 0.09 : 0.16);
    const cx = w / 2;
    // side seams + bottom hem
    stitches(g, w * 0.25, 30, w * 0.25, h); stitches(g, w * 0.75, 30, w * 0.75, h);
    stitches(g, 0, h - 26, w, h - 26); stitches(g, 0, h - 34, w, h - 34);
    if (kind === "snow") {
      // short front opening of the anorak
      g.strokeStyle = "rgba(90,100,115,0.55)"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx, 230); g.stroke();
      stitches(g, cx - 14, 40, cx - 14, 236); stitches(g, cx + 14, 40, cx + 14, 236);
      g.fillStyle = "rgba(160,170,185,0.18)"; for (let i = 0; i < 9; i++) g.fillRect(rng(seed + i)() * w, 260 + i * 22, 50, 6);
    } else {
      g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 20); g.lineTo(cx, h - 30); g.stroke();
      stitches(g, cx - 22, 20, cx - 22, h - 30); stitches(g, cx + 22, 20, cx + 22, h - 30);
      if (kind === "soviet") { // greatcoat: back pleat + half belt
        g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 180); g.lineTo(0, h); g.moveTo(w, 180); g.lineTo
(w, h); g.stroke();
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
function leatherTex(base, seed = 3) {
  const k = "lea" + base + seed; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(256, 128, (g, w, h) => { noiseFill(g, w, h, base, 0.12, 4000, seed, 2); folds(g, w, h, seed, 0.12, 8); stitches(g, 0, 10,w, 10, "rgba(230,200,150,0.4)"); stitches(g, 0, h - 10, w, h - 10, "rgba(230,200,150,0.4)"); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
function metalTex(base, seed = 5, chips = null) {
  const k = "met" + base + seed + chips; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(512, 256, (g, w, h) => {
    noiseFill(g, w, h, base, 0.08, 9000, seed, 2);
    const r = rng(seed);
    g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h; g.beginPath (); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 12); g.stroke(); }
    if (chips) { for (let i = 0; i < 70; i++) { g.fillStyle = chips; g.beginPath(); const x = r() * w, y = r() * h, s = 2 + r() * 9; g.ellipse(x, y, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7); g.fill(); } }
  });
  t.wrapS = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
export function woodTex(base = "#8a5226", seed = 2) {
  const k = "wood" + base + seed; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(512, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 70; i++) { const y = r() * h; g.strokeStyle = r() < 0.5 ? "rgba(40,18,5,0.22)" : "rgba(255,210,150,0.12)"; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3 + (r() - 0.5) * 2); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = r() * w, y = r() * h; g.strokeStyle = "rgba(40,18,5,0.3)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14, 5, 0, 0, 7); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
function furTex(base, seed = 4) {
  const k = "fur" + base + seed; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, L = 4 + r() * 10, a = -1.2 + r() * 0.6; const v = r(); g.strokeStyle = v < 0.5 ? `rgba(0,0,0,${0.12 + r() * 0.2})` : `rgba(255,235,210,${0.08 + r() * 0.15})`; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo
(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
function knitTex(base, stripe, seed = 6) {
  const k = "knit" + base + stripe; if (texCache.has(k)) return texCache.get(k);
  const t = ctex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 10) { g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 10); g.lineTo(x + 10, y); g.stroke(); }
    if (stripe) { g.fillStyle = stripe; g.fillRect(0, h * 0.42, w, 26); g.fillRect(0, h * 0.62, w, 12); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache.set(k, t); return t;
}
function TM(map, o = {}) { return new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o }); }
// ---------------- body parts ----------------
const PROFILE = (bw, v) => bw * Math.pow(Math.sin(Math.PI * v), 0.55) * (1.06 - 0.14 * v);
function pickleGeo(rx, h) {
   const pts = [];
   for (let i = 0; i <= 32; i++) { const v = i / 32; pts.push(new THREE.Vector2(Math.max(PROFILE(rx, v), 0.001), v * h)); }
   return new THREE.LatheGeometry(pts, 56, Math.PI, Math.PI * 2); // front (+z) at u = 0.5
}
function limb(len, r, m) { const g = new THREE.CylinderGeometry(r, r * 0.92, len, 14); g.translate(0, -len / 2, 0); return M(g, m); }
// closed shell from a 2D profile (outer then inner) — used for helmets / hats (no open edges)
function shellLathe(outer, thick, segs = 56) {
   const pts = outer.map(([r, y]) => new THREE.Vector2(r, y));
   const inner = outer.slice().reverse().map(([r, y]) => new THREE.Vector2(Math.max(0.001, r - thick), y - thick * 0.6));
   return new THREE.LatheGeometry([...pts, ...inner, pts[0].clone()], segs);
}
function mitten(col, cuffCol) {
   const g = new THREE.Group(); const m = col.isMaterial ? col : mat(col);
   const palm = M(new THREE.SphereGeometry(0.075, 18, 14), m); palm.scale.set(0.95, 1.25, 0.8); palm.position.y = -0.02; g.add(palm);
   const thumb = M(new THREE.SphereGeometry(0.032, 12, 10), m); thumb.scale.set(1, 1.5, 1); thumb.position.set(0.06, 0.01, 0.035); thumb.rotation.z = -0.6; g.add(thumb);
   const cuff = M(new THREE.CylinderGeometry(0.06, 0.066, 0.06, 18), mat(cuffCol || col)); cuff.position.y = 0.075; g.add(cuff);
   return g;
}
function boot(kind) {
   // shaft stays on the shin; only the foot pivots at the ankle (no gap between boot and leg)
   const g = new THREE.Group(), shaftG = new THREE.Group(), footG = new THREE.Group(); footG.position.set(0, 0.035, -0.03);
   if (kind === "pieksu") { // finnish leather boot with upturned toe
     const lm = TM(leatherTex("#6a4428", 8), { roughness: 0.7 });
     const b = M(new RoundedBoxGeometry(0.16, 0.13, 0.27, 4, 0.06), lm); b.position.set(0, 0, 0.04); footG.add(b);
     const toe = M(new THREE.ConeGeometry(0.05, 0.12, 14), lm); toe.rotation.x = -1.0; toe.position.set(0, 0.03, 0.19); footG.add(toe);
     const tip = M(new THREE.SphereGeometry(0.022, 10, 8), lm); tip.position.set(0, 0.075, 0.22); footG.add(tip);
     const sole = M(new RoundedBoxGeometry(0.17, 0.035, 0.28, 2, 0.015), mat("#2a1b12")); sole.position.set(0, -0.065, 0.04); footG.add(sole);
     const shaft = M(new THREE.CylinderGeometry(0.066, 0.075, 0.16, 16), lm); shaft.position.set(0, 0.11, -0.01); shaftG.add(shaft);
     const lace = M(new THREE.TorusGeometry(0.068, 0.008, 6, 20), mat("#d8c8a0")); lace.rotation.x = Math.PI / 2; lace.position.set(0, 0.15, -0.01); shaftG.add(lace);
   } else if (kind === "gi") { // russet service shoe + laced canvas legging
     const lm = TM(leatherTex("#6b4327", 12), { roughness: 0.6 }), cm = TM(knitTex("#a59a6c", null), { roughness: 1 });
     const b = M(new RoundedBoxGeometry(0.16, 0.13, 0.28, 4, 0.06), lm); b.position.set(0, 0, 0.04); footG.add(b);
     const cap = M(new RoundedBoxGeometry(0.155, 0.09, 0.09, 3, 0.04), lm); cap.position.set(0, -0.005, 0.15); footG.add(cap);
     const sole = M(new RoundedBoxGeometry(0.17, 0.035, 0.29, 2, 0.015), mat("#241a14")); sole.position.set(0, -0.065, 0.04); footG.add(sole);
     const shaft = M(new THREE.CylinderGeometry(0.07, 0.08, 0.28, 16), cm); shaft.position.set(0, 0.17, -0.01); shaftG.add(shaft);
     for (let i = 0; i < 4; i++) { const h = M(new THREE.SphereGeometry(0.01, 6, 5), mat("#3a3222")); h.position.set(0.07, 0.07 + i * 0.065, 0.02); shaftG.add(h); }
     const st = M(new THREE.TorusGeometry(0.078, 0.009, 6, 20), mat("#6d6340")); st.rotation.x = Math.PI / 2; st.position.set(0, 0.05, -0.01); shaftG.add(st);
   } else if (kind === "valenki") { // russian felt boots
     const fm = TM(knitTex("#8d8a84", null), { roughness: 1 });
     const b = M(new RoundedBoxGeometry(0.16, 0.13, 0.26, 4, 0.06), fm); b.position.set(0, 0, 0.03); footG.add(b);
     const shaft = M(new THREE.CylinderGeometry(0.072, 0.078, 0.34, 16), fm); shaft.position.set(0, 0.2, -0.01); shaftG.add(shaft);
     const sole = M(new RoundedBoxGeometry(0.17, 0.03, 0.27, 2, 0.012), mat("#3a3632")); sole.position.set(0, -0.065, 0.03); footG.add(sole);
   } else { // tall black jackboots
     const lm = new THREE.MeshStandardMaterial({ color: "#1d1a19", roughness: 0.35, metalness: 0.1 });
     const b = M(new RoundedBoxGeometry(0.16, 0.13, 0.27, 4, 0.06), lm); b.position.set(0, 0, 0.04); footG.add(b);
     const shaft = M(new THREE.CylinderGeometry(0.07, 0.074, 0.38, 16), lm); shaft.position.set(0, 0.22, -0.01); shaftG.add(shaft);
     const sole = M(new RoundedBoxGeometry(0.17, 0.035, 0.28, 2, 0.015), mat("#0e0c0b")); sole.position.set(0, -0.065, 0.04); footG.add(sole);
     const heel = M(new THREE.BoxGeometry(0.15, 0.05, 0.07), mat("#0e0c0b")); heel.position.set(0, -0.08, -0.07); footG.add(heel);
   }
   for (const m of footG.children) m.position.add(V(0, -0.035, 0.03));
   return { shaftG, footG };
}
function button(col = "#c9a24a", r = 0.022) { const b = M(new THREE.CylinderGeometry(r, r, 0.012, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.7 })); b.rotation.x = Math.PI / 2; return b; }
function pocket(w, h, m, btn) {
   const g = new THREE.Group();
   const p = M(new RoundedBoxGeometry(w, h, 0.035, 2, 0.012), m); g.add(p);
   const f = M(new RoundedBoxGeometry(w * 1.08, h * 0.36, 0.045, 2, 0.014), m); f.position.set(0, h * 0.36, 0.01); g.add(f);
   if (btn) { const b = button(btn, 0.014); b.position.set(0, h * 0.3, 0.04); g.add(b); }
   return g;
}
export const KIT = {
   snow: { cloth: "snow", body: "#eef1f4", legs: "#e6eaef", limbs: "#c3cbd6", mit: "#f3f4f6", cuff: "#dfe4ea", boots: "pieksu", belt: "#5e3b22" },
   finnOff: { cloth: "finn", body: "#707e84", legs: "#5f6c72", limbs: "#2d3160", mit: "#6b4a30", cuff: "#707e84", boots: "jack", belt: "#5e3b22" },
   gi: { cloth: "gi", body: "#7d7a4a", legs: "#8a7d55", limbs: "#2d3160", mit: "#f0e6d6", cuff: "#7d7a4a", boots: "gi", belt: "#8c8058" },
  weld: { cloth: "gi", body: "#8a8450", legs: "#6a6a4c", limbs: "#2d3160", mit: "#b0703a", cuff: "#8a5226", boots: "gi", belt: "#5e3b22" },
  capt: { cloth: "gi", body: "#5c5a34", legs: "#a3946a", limbs: "#2d3160", mit: "#6b4a30", cuff: "#5c5a34", boots: "jack", belt: "#5e3b22" },
  enemy: { cloth: "enemy", body: "#6f7a78", legs: "#5c6564", limbs: "#2d3160", mit: "#4a4744", cuff: "#6f7a78", boots: "jack", belt: "#2e2622" },
  pilot: { cloth: "pilot", body: "#7a4c2c", legs: "#5c6564", limbs: "#2d3160", mit: "#3a2a20", cuff: "#c9b08a", boots: "jack", belt: "#3b2a1e" },
  pyjama: { cloth: "gi", body: "#a9c3dc", legs: "#a9c3dc", limbs: "#2d3160", mit: "#f0e6d6", cuff: "#a9c3dc", boots: "gi", belt: "#7f9dbb" },
  soviet: { cloth: "soviet", body: "#6e5d40", legs: "#5a4d36", limbs: "#2d3160", mit: "#5d5a3e", cuff: "#6e5d40", boots: "valenki", belt:"#4a3222" },
};
// opts: kit ("snow"|"finnOff"|"soviet"), hat ("hood"|"helmet"|"whiteHelmet"|"ushanka"|"ssh"), stache, scarf, binos, scale, wide, seed
export function makeToon(o = {}) {
  const K = { ...KIT[o.kit || "soviet"], ...(o.body ? { body: o.body } : {}) };
  const S = o.scale || 1, seed = o.seed || 1;
  const root = new THREE.Group(); root.scale.setScalar(S);
  const rig = new THREE.Group(); rig.name = "rig"; root.add(rig);
  const legH = o.legH || 0.95, bw = (o.wide || 1) * 0.42, bh = 1.12 * (o.tall || 1);
  const bodyM = TM(clothTex(K.cloth, K.body, seed), { roughness: 0.92 });
  bodyM.emissive = new THREE.Color(K.body); bodyM.emissiveIntensity = 0.04;
  const body = M(pickleGeo(bw, bh), bodyM); body.position.y = legH - 0.08; rig.add(body);
  const B0 = legH - 0.08;
  // place an item on the body surface: angle a (0 = front, + toward +x), height fraction v, lift
  const onBody = (obj, a, v, lift = 0) => {
    const r = PROFILE(bw, v) + lift, y = B0 + v * bh;
    const dr = (PROFILE(bw, Math.min(1, v + 0.01)) - PROFILE(bw, Math.max(0, v - 0.01))) / (0.02 * bh);
    obj.position.set(Math.sin(a) * r, y, Math.cos(a) * r); obj.rotation.set(-Math.atan(dr) * 0.9, a, 0, "YXZ"); obj.userData.inkGroup = obj.userData.inkGroup || "acc"; rig.add(obj); return obj;
  };
  const clothM = new THREE.MeshStandardMaterial({ map: clothTex(K.cloth, K.body, seed + 1), roughness: 0.92 });
  const beltM = TM(leatherTex(K.belt, seed), { roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: 0.3, metalness: 0.8 });
  const beltV = 0.3;
  const belt = M(new THREE.TorusGeometry(PROFILE(bw, beltV) + 0.012, 0.032, 10, 56), beltM); belt.userData.inkGroup = "belt"; belt.rotation.x = Math.PI / 2; belt.scale.z = 1.6; belt.position.y = B0 + beltV * bh; rig.add(belt);
  const buckle = M(new RoundedBoxGeometry(0.1, 0.085, 0.03, 2, 0.01), brass); onBody(buckle, 0, beltV, 0.035);
  if (o.kit === "snow") {
    for (const v of [0.56, 0.68, 0.8]) { const tg = M(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), mat("#8a6a48")); tg.rotation.z = Math.PI / 2; const g = new THREE.Group(); g.add(tg); onBody(g, 0, v, 0.016); }
    for (const sx of [-1, 1]) onBody(pocket(0.15, 0.14, clothM, null), sx * 0.55, 0.62, 0.02);
    for (const sx of [-1, 1]) { const pch = M(new RoundedBoxGeometry(0.12, 0.1, 0.06, 2, 0.02), beltM); onBody(pch, sx * 0.42, beltV, 0.05); const fl = M(new RoundedBoxGeometry(0.125, 0.045, 0.065, 2, 0.015), beltM); onBody(fl, sx * 0.42, beltV + 0.045, 0.055); }
    const scab = M(new THREE.CapsuleGeometry(0.02, 0.22, 4, 8), beltM); const sg = new THREE.Group(); sg.add(scab); scab.position.y = -0.1; onBody(sg, -1.25, beltV, 0.03);
    // drawstring cords at the waist
    for (const sx of [-1, 1]) { const c = M(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), mat("#b9c1cb")); const g = new THREE.Group (); g.add(c); c.position.y = -0.06; const k = M(new THREE.SphereGeometry(0.013, 8, 6), mat("#9aa3ad")); k.position.y = -0.125; g.add(k); onBody(g, sx * 0.12, 0.2, 0.02); }
  } else if (o.kit === "finnOff") {
    for (const v of [0.42, 0.55, 0.68, 0.81]) onBody(button("#c9a24a", 0.02), 0, v, 0.012);
    for (const sx of [-1, 1]) onBody(pocket(0.16, 0.14, clothM, "#c9a24a"), sx * 0.5, 0.66, 0.022);
    for (const sx of [-1, 1]) onBody(pocket(0.17, 0.15, clothM, "#c9a24a"), sx * 0.6, 0.15, 0.03);
    // cross strap (Sam Browne) over the right shoulder
    const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, a = lerp(-0.55, 0.55, u) + Math.PI * (u > 0.5 ? 0 : 0), v = lerp(beltV, 0.93, Math.sin(u * Math.PI)); pts.push(new THREE.Vector3(Math.sin(lerp(-0.6, 0.75, u) * 1) * (PROFILE(bw, v) + 0.02), B0 + v * bh, Math.cos(lerp(-0.6, 0.75, u)) * (PROFILE(bw, v) + 0.02))); }
    const strap = M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 6), beltM); strap.scale.z = 1; rig.add(strap);
    const hol = new THREE.Group(); const hb = M(new RoundedBoxGeometry(0.12, 0.2, 0.06, 3, 0.025), beltM); hb.position.y = -0.1; hol.add(hb); const hf = M(new RoundedBoxGeometry(0.13, 0.07, 0.07, 3, 0.02), beltM); hf.position.y = -0.02; hol.add(hf); onBody(hol, 1.35, beltV,0.04);
    if (o.binos) {
       const bn = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: "#1f2122", roughness: 0.5, metalness: 0.3 });
       for (const sx of [-1, 1]) { const tb = M(new THREE.CylinderGeometry(0.035, 0.04, 0.14, 16), bm); tb.rotation.x = Math.PI / 2; tb.position.x = sx * 0.045; bn.add(tb); const ln = M(new THREE.CircleGeometry(0.03, 16), new THREE.MeshStandardMaterial({ color: "#5a8fb0", roughness: 0.1, metalness: 0.5 })); ln.position.set(sx * 0.045, 0, 0.071); bn.add(ln); }
       const br = M(new THREE.BoxGeometry(0.05, 0.03, 0.06), bm); bn.add(br); onBody(bn, -0.25, 0.55, 0.08);
       const sp = [new THREE.Vector3(-0.1, B0 + 0.55 * bh + 0.03, PROFILE(bw, 0.55) + 0.06), new THREE.Vector3(-0.22, B0 + 0.85 * bh, PROFILE(bw, 0.85) * 0.8), new THREE.Vector3(-0.05, B0 + bh * 0.98, 0.02)];
    }
    // collar + tabs + shoulder boards
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.045, 10, 40), clothM); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
    for (const sx of [-1, 1]) { const tb = M(new RoundedBoxGeometry(0.06, 0.05, 0.02, 2, 0.008), mat("#9c2e34")); onBody(tb, sx * 0.35, 0.9, 0.04); const pip = M(new THREE.SphereGeometry(0.01, 8, 6), brass); onBody(pip, sx * 0.35, 0.9, 0.055); }
    for (const sx of [-1, 1]) { const sb = M(new RoundedBoxGeometry(0.1, 0.03, 0.2, 2, 0.012), clothM); sb.position.set(sx * PROFILE(bw,0.78) * 0.85, B0 + 0.86 * bh, 0); sb.rotation.z = sx * -0.5; rig.add(sb); }
  } else if (o.kit === "gi") { // US field jacket, ammo belt, canteen, stripes
    for (const v of [0.42, 0.54, 0.66, 0.78]) onBody(button("#5d5230", 0.017), 0, v, 0.012);
    for (const sx of [-1, 1]) onBody(pocket(0.16, 0.14, clothM, "#5d5230"), sx * 0.52, 0.62, 0.022);
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const pch = M(new RoundedBoxGeometry(0.1, 0.13, 0.06, 2, 0.018), beltM); g.add(pch); const fl = M(new RoundedBoxGeometry(0.105, 0.05, 0.07, 2, 0.015), beltM); fl.position.y = 0.045; g.add(fl); const sn = M(new THREE.SphereGeometry(0.01, 8, 6), brass); sn.position.set(0, 0.03, 0.037); g.add(sn); onBody(g, sx * (0.3 + i * 0.3), beltV, 0.05); }
    const can = new THREE.Group(); const cb = M(new RoundedBoxGeometry(0.15, 0.2, 0.09, 3, 0.04), TM(knitTex("#8c8058", null))); cb.position.y = -0.08; can.add(cb); const cc = M(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), mat("#2a2a2a")); cc.position.y = 0.04; can.add(cc); onBody(can, -1.6, beltV, 0.07);
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.045, 10, 40), clothM); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
    if (o.stripes) for (const sx of [-1, 1]) { // sergeant chevrons
      const pt = ctex(128, 128, (g) => { g.fillStyle = "#23283c"; g.beginPath(); g.moveTo(64, 2); g.lineTo(124, 50); g.lineTo(112, 126); g.lineTo(16, 126); g.lineTo(4, 50); g.fill(); g.strokeStyle = "#e6cf7a"; g.lineWidth = 13; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16, 66 + i * 23); g.lineTo(64, 28 + i * 23); g.lineTo(112, 66 + i * 23); g.stroke(); } });
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: pt, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 })); d.userData.noGB = true; onBody(d, sx * 0.98, 0.72, 0.03); }
    if (o.bayonet) { const g = new THREE.Group(); const sc = M(new RoundedBoxGeometry(0.06, 0.3, 0.035, 2, 0.015), mat("#4d5a3a")); sc.position.y = -0.12; g.add(sc); const hd = M(new RoundedBoxGeometry(0.045, 0.16, 0.04, 2, 0.015), TM(woodTex("#7a4a26", 9))); hd.position.y = 0.11; g.add(hd); const gd = M(new RoundedBoxGeometry(0.1, 0.02, 0.045, 2, 0.008), mat("#33363b")); gd.position.y = 0.03; g.add(gd); onBody(g, 1.75, beltV, 0.06); }
    if (o.paint) for (const [a, v, c, r] of [[-0.25, 0.5, "#e2574c", 0.04], [0.3, 0.42, "#4c8fe2", 0.03], [0.12, 0.72, "#f0c23c", 0.03], [-0.6, 0.45, "#ffffff", 0.028], [0.7, 0.2, "#e2574c", 0.035]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 9), new THREE.MeshStandardMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -3 })); d.userData.noGB = true; onBody(d, a, v, 0.008); }
  } else if (o.kit === "weld") { // leather welding apron over a work shirt
    const pts = []; for (let i = 0; i <= 16; i++) { const v = lerp(0.04, 0.8, i / 16); pts.push(new THREE.Vector2(PROFILE(bw, v) + 0.03, B0 + v * bh)); }
    const am = TM(leatherTex("#8a5a34", 4), { roughness: 0.7, side: THREE.DoubleSide }); const ap = M(new THREE.LatheGeometry(pts, 30, -0.95, 1.9), am); ap.userData.inkGroup = "apron"; rig.add(ap);
    for (const sx of [-1, 1]) { const b = M(new RoundedBoxGeometry(0.06, 0.32, 0.025, 2, 0.01), am); onBody(b, sx * 0.55, 0.86, 0.025); const rv = M(new THREE.SphereGeometry(0.018, 8, 6), brass); onBody(rv, sx * 0.55, 0.78, 0.05); }
    onBody(pocket(0.26, 0.16, TM(leatherTex("#74492a", 6)), "#c9a24a"), 0, 0.5, 0.045);
    const wr = new THREE.Group(), stl = new THREE.MeshStandardMaterial({ color: "#b9c0c6", metalness: 0.7, roughness: 0.3 }); const h = M(new RoundedBoxGeometry(0.04, 0.24, 0.02, 2, 0.008), stl); wr.add(h); const j = M(new THREE.TorusGeometry(0.04, 0.016, 8, 16, 4.6), stl); j.position.y = 0.15; j.rotation.z = 2.4; wr.add(j); onBody(wr, 0.08, 0.62, 0.065); wr.rotation.z += 0.2;
    for (const [a, v, q] of [[-0.35, 0.3, 0.05], [0.42, 0.66, 0.035], [0.3, 0.22, 0.045]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(q, 10), new THREE.MeshStandardMaterial({ color: "#3a2618", transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3 })); d.userData.noGB = true; onBody(d, a, v, 0.036); }
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.045, 10, 40), clothM); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
  } else if (o.kit === "capt") { // officer's tunic: tie, brass buttons, flap pockets, silver bars
    for (const v of [0.4, 0.5, 0.6]) onBody(button("#c9a24a", 0.022), 0, v, 0.012);
    for (const sx of [-1, 1]) { onBody(pocket(0.17, 0.15, clothM, "#c9a24a"), sx * 0.52, 0.64, 0.022); onBody(pocket(0.18, 0.14, clothM, "#c9a24a"), sx * 0.62, 0.15, 0.03); }
    const shirt = M(new RoundedBoxGeometry(0.2, 0.24, 0.05, 2, 0.02), mat("#d8c795")); onBody(shirt, 0, 0.82, 0.0); const tie = M(new RoundedBoxGeometry(0.075, 0.24, 0.03, 2, 0.012), mat("#3b3320")); onBody(tie, 0, 0.8, 0.035);
    for (const sx of [-1, 1]) { const lp = M(new RoundedBoxGeometry(0.11, 0.3, 0.03, 2, 0.012), clothM); onBody(lp, sx * 0.3, 0.8, 0.03); lp.rotation.z += sx * 0.35; }
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.05, 10, 40), clothM); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
    const sil = new THREE.MeshStandardMaterial({ color: "#e4e8ec", metalness: 0.7, roughness: 0.25 }); for (const sx of [-1, 1]) for (const q of [-0.045, 0.045]) { const b = M(new RoundedBoxGeometry(0.1, 0.03, 0.035, 2, 0.01), sil); onBody(b, sx * 0.95, 0.86, 0.045); b.position.y += q * 0.9; }
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const rb = M(new RoundedBoxGeometry(0.05, 0.03, 0.015, 1, 0.004), mat(["#c0342c", "#e6cf7a", "#3a68a8", "#f2efe4", "#4d7a3a", "#c0342c"][i * 3 + k])); onBody(rb, 0.4 + k * 0.13, 0.76 + i * 0.035, 0.03); }
  } else if (o.kit === "enemy") { // plain field-grey greatcoat, no insignia
    for (const v of [0.4, 0.52, 0.64, 0.76]) for (const sx of [-1, 1]) onBody(button("#9aa09c", 0.018), sx * 0.15, v, 0.01);
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) onBody(M(new RoundedBoxGeometry(0.08, 0.1, 0.055, 2, 0.015), beltM), sx * (0.28 + i * 0.22), beltV, 0.05);
    const tin = M(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 18), mat("#7a7f6e", { roughness: 0.5, metalness: 0.3 })); const tg = new THREE.Group(); tin.position.y = -0.1; tg.add(tin); onBody(tg, -1.5, beltV, 0.09);
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.055, 10, 40), mat("#4c5554")); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
  } else if (o.kit === "pilot") { // leather flying jacket, fur collar, harness
    const zip = M(new RoundedBoxGeometry(0.03, 0.5, 0.02, 2, 0.008), brass); onBody(zip, 0, 0.62, 0.0);
    for (const sx of [-1, 1]) onBody(pocket(0.16, 0.13, clothM, null), sx * 0.5, 0.52, 0.022);
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.98, 0.085, 12, 44), TM(furTex("#c9b08a", 9), { roughness: 1 })); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.92 * bh; rig.add(col);
  } else if (o.kit === "pyjama") {
    for (const v of [0.45, 0.6, 0.75]) onBody(button("#ffffff", 0.02), 0, v, 0.012);
  } else { // soviet greatcoat
    for (const v of [0.4, 0.52, 0.64, 0.76]) for (const sx of [-1, 1]) onBody(button("#8f8a6a", 0.018), sx * 0.16, v, 0.01);
    const star = M(new THREE.CircleGeometry(0.028, 5), new THREE.MeshStandardMaterial({ color: "#c41e1e", roughness: 0.4 })); onBody(star,0, beltV, 0.052);
    for (const sx of [-1, 1]) { const p = M(new RoundedBoxGeometry(0.13, 0.11, 0.06, 2, 0.02), beltM); onBody(p, sx * 0.4, beltV - 0.02,0.05); }
    const can = new THREE.Group(); const cb = M(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 18), mat("#4d5a3a")); can.add(cb); const cc =M(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), mat("#2a2a2a")); cc.position.y = 0.09; can.add(cc); can.position.y = -0.08; const cg =new THREE.Group(); cg.add(can); onBody(cg, -1.4, beltV, 0.06);
    const col = M(new THREE.TorusGeometry(PROFILE(bw, 0.93) * 0.95, 0.055, 10, 40), clothM); col.rotation.x = Math.PI / 2; col.position.y = B0 + 0.93 * bh; rig.add(col);
    for (const sx of [-1, 1]) { const tb = M(new RoundedBoxGeometry(0.07, 0.05, 0.02, 2, 0.008), mat("#a8243e")); onBody(tb, sx * 0.4, 0.89, 0.05); }
  }
  if (o.scarf) {
    const sm = TM(knitTex("#cfd3d8", "#9aa4af"), { roughness: 1 });
    const sc = M(new THREE.TorusGeometry(PROFILE(bw, 0.94) * 0.92, 0.075, 12, 40), sm); sc.rotation.x = Math.PI / 2; sc.position.y = B0 + 0.95 * bh; rig.add(sc);
    const tail = M(new RoundedBoxGeometry(0.11, 0.32, 0.04, 2, 0.015), sm); onBody(tail, 0.45, 0.78, 0.05); tail.rotation.z += 0.12;
  }
  // ---------------- head ----------------
  const headG = new THREE.Group(); headG.name = "headG"; headG.position.y = legH + bh - 0.06; rig.add(headG);
  const HR = 0.5 * (o.headSize || 1);
  const skin = o.head || "#f6f1e8";
  const headM = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75, emissive: skin, emissiveIntensity: 0.12 });
  const head = M(new THREE.SphereGeometry(HR, 56, 40), headM);
  head.scale.set(1.05, 0.95, 0.96); head.position.y = HR * 0.82; headG.add(head);
  const faceM = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  faceM.userData.noInk = true;
  const face = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.006, 48, 32, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.2, Math.PI * 0.6), faceM);  face.renderOrder = 2; head.add(face);
  const hat = new THREE.Group(); head.add(hat);
  const helmetShell = (colr, chips) => {
    const prof = []; // M/40 style: dome + flared skirt + rolled rim
    for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 0.46; prof.push([Math.max(0.001, Math.sin(a) * HR * 1.1), Math.cos(a) *HR * 1.1 + HR * 0.1]); }
    const last = prof[prof.length - 1]; prof.push([last[0] + 0.07, last[1] - 0.05], [last[0] + 0.12, last[1] - 0.09], [last[0] + 0.13, last[1] - 0.115]);
    const m = new THREE.MeshStandardMaterial({ map: metalTex(colr, seed + 9, chips), roughness: 0.55, metalness: 0.15 });
    const h = M(shellLathe(prof, 0.03), m);
    const rimR = last[0] + 0.13, rimY = last[1] - 0.115;
    const rim = M(new THREE.TorusGeometry(rimR, 0.014, 8, 56), m); rim.rotation.x = Math.PI / 2; rim.position.y = rimY; h.add(rim);
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const rv = M(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: "#3a3a36", metalness: 0.6, roughness: 0.4 })); rv.position.set(Math.sin(a) * HR * 1.02, HR * 0.55, Math.cos(a) * HR * 1.02); h.add(rv); }
    const strap = M(new THREE.TorusGeometry(HR * 1.0, 0.012, 6, 30, Math.PI), TM(leatherTex("#4a3222"))); strap.rotation.set(0.35, 0, Math.PI); strap.position.set(0, -HR * 0.12, 0.02); strap.scale.set(1.04, 1.02, 1); h.add(strap);
    const hg = new THREE.Group(); hg.add(h); h.position.y = HR * 0.24; h.rotation.x = -0.12; return hg;
  };
  if (o.hat === "hood") {
    // closed sphere set back so the face pokes out of the opening: a clean round hood rim
    const hm = new THREE.MeshStandardMaterial({ map: clothTex("snow", "#e9edf2", seed + 3), roughness: 0.95 });
    const hood = M(new THREE.SphereGeometry(HR * 1.16, 48, 32), hm); hood.position.set(0, HR * 0.08, -HR * 0.3); hood.scale.set(1.02, 1.04, 1); hat.add(hood);
    const peak = M(new THREE.SphereGeometry(HR * 0.3, 16, 12), hm); peak.position.set(0, HR * 1.05, -HR * 0.55); peak.scale.set(1.4, 0.7, 1.2); hat.add(peak);
    for (const sx of [-1, 1]) { const c = M(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), mat("#aeb7c2")); c.position.set(sx * HR * 0.42, -HR * 0.78, HR * 0.55); c.rotation.z = sx * 0.1; hat.add(c); const k = M(new THREE.SphereGeometry(0.018, 8, 6), mat("#8b6b4a")); k.position.set(sx * HR * 0.44, -HR * 0.98, HR * 0.55); hat.add(k); }
  } else if (o.hat === "helmet" || o.hat === "whiteHelmet") {
    const h = o.hat === "whiteHelmet" ? helmetShell("#e8ecef", "#6d7461") : helmetShell(o.helmetColor || "#5f6a58", "#3e4538");
    hat.add(h); hat.userData.helmet = true;
  } else if (o.hat === "ssh") { // soviet SSh-40
    const h = helmetShell("#4c5a3a", "#2f3826"); hat.add(h);
    const st = M(new THREE.CircleGeometry(0.06, 5), new THREE.MeshStandardMaterial({ color: "#c41e1e", roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); st.position.set(0, HR * 0.72, HR * 0.86); st.lookAt(0, HR * 0.72 * 2, HR * 0.86 * 2 + 0.5); hat.add(st);
  } else if (o.hat === "m1") { // US steel pot: deep dome, tiny flared rim, netting + strap
    const net = ctex(512, 256, (g, w, h) => { g.drawImage(metalTex("#5e6840", seed + 3, "#747c52").image, 0, 0, w, h); if (o.net) { g.strokeStyle = "rgba(35,38,20,0.65)"; g.lineWidth = 3; for (let x = -h; x < w + h; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } } });
    net.wrapS = THREE.RepeatWrapping; const hm = new THREE.MeshStandardMaterial({ map: net, roughness: 0.7, metalness: 0.1 });
    const prof = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 0.5; prof.push([Math.max(0.001, Math.sin(a) * HR * 1.13), Math.cos(a) * HR * 1.02 + HR * 0.06]); }
    prof.push([HR * 1.14, -0.02], [HR * 1.2, -0.05], [HR * 1.24, -0.055]);
    const h = M(shellLathe(prof, 0.03), hm); h.scale.set(1, 1, 1.06);
    const rim = M(new THREE.TorusGeometry(HR * 1.235, 0.012, 8, 56), hm); rim.rotation.x = Math.PI / 2; rim.position.y = -0.055; h.add(rim);
    const hg = new THREE.Group(); hg.add(h); h.position.y = HR * 0.44; h.rotation.x = -0.14; hat.add(hg);
    const strap = M(new THREE.TorusGeometry(HR * 1.0, 0.012, 6, 30, Math.PI), TM(leatherTex("#8c8058"))); strap.rotation.set(0.35, 0, Math.PI); strap.position.set(0, HR * 0.1, 0.02); strap.scale.set(1.06, 1.12, 1); hat.add(strap);
    if (o.stripes) { const bd = M(new RoundedBoxGeometry(0.05, 0.16, 0.015, 2, 0.005), mat("#f2efe4")); bd.position.set(0, HR * 0.95, -HR * 1.0); bd.rotation.x = -0.3; hat.add(bd); }
  } else if (o.hat === "beanie") { // olive knit "jeep cap" with a stubby brim
    const km = TM(knitTex(o.beanieColor || "#6f6a3c", null, 8), { roughness: 1 }); km.map = km.map.clone(); km.map.repeat.set(5, 2); km.map.needsUpdate = true;
    const prof = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 0.42; prof.push([Math.max(0.001, Math.sin(a) * HR * 1.12), Math.cos(a) * HR * 1.12]); }
    const cap = M(shellLathe(prof, 0.03), km); cap.position.y = HR * 0.06; cap.rotation.x = -0.2; hat.add(cap);
    const band = M(new THREE.TorusGeometry(HR * 1.07, 0.055, 12, 56), km); band.rotation.x = Math.PI / 2 - 0.2; band.scale.z = 1.7; band.position.set(0, HR * 0.4, -0.02); hat.add(band);
    const br = M(new THREE.CylinderGeometry(HR * 0.62, HR * 0.62, 0.035, 32, 1, false, -Math.PI / 2, Math.PI), km); br.scale.z = 0.62; br.position.set(0, HR * 0.6, HR * 0.95); br.rotation.x = 0.12; hat.add(br);
    const pom = M(new THREE.SphereGeometry(0.035, 12, 8), km); pom.position.set(0, HR * 1.18, -HR * 0.22); hat.add(pom);
  } else if (o.hat === "weld") { // knit cap + hinged welding shield (userData.mask(k): 0 up, 1 down)
    const km = TM(knitTex("#7c3f2c", null, 8), { roughness: 1 }); km.map = km.map.clone(); km.map.repeat.set(5, 2); km.map.needsUpdate = true;
    const prof = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 0.42; prof.push([Math.max(0.001, Math.sin(a) * HR * 1.09), Math.cos(a) * HR * 1.1]); }
    const cap = M(shellLathe(prof, 0.03), km); cap.position.y = HR * 0.06; cap.rotation.x = -0.28; hat.add(cap);
    const band = M(new THREE.TorusGeometry(HR * 1.05, 0.05, 12, 56), km); band.rotation.x = Math.PI / 2 - 0.28; band.scale.z = 1.5; band.position.set(0, HR * 0.43, -0.04); hat.add(band);
    const hb = M(new THREE.TorusGeometry(HR * 1.14, 0.022, 8, 50), mat("#2a211a")); hb.rotation.x = Math.PI / 2 - 0.28; hb.scale.z = 1.6; hb.position.set(0, HR * 0.4, -0.04); hat.add(hb);
    const hinge = new THREE.Group(); hinge.position.y = HR * 0.3; hat.add(hinge); const sm = new THREE.MeshStandardMaterial({ map: metalTex("#4a4f57", 7, "#8b929b"), roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide });
    const sh = M(new THREE.SphereGeometry(HR * 1.3, 40, 24, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.3, Math.PI * 0.5), sm); sh.scale.set(0.96, 1.05, 1.0); sh.position.y = -HR * 0.28; hinge.add(sh); sh.userData.inkGroup = "shield";
    const fr = M(new RoundedBoxGeometry(HR * 1.0, HR * 0.52, 0.09, 3, 0.03), mat("#2c2f34")); fr.position.set(0, -HR * 0.16, HR * 1.3); hinge.add(fr); const gl = M(new RoundedBoxGeometry(HR * 0.82, HR * 0.34, 0.05, 2, 0.02), new THREE.MeshStandardMaterial({ color: "#1d4a3a", roughness: 0.06, metalness: 0.5, emissive: "#0c3a2a", emissiveIntensity: 0.5 })); gl.position.set(0, -HR * 0.16, HR * 1.37); hinge.add(gl);
    for (const sx of [-1, 1]) { const kb = M(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), mat("#c9a24a")); kb.rotation.z = Math.PI / 2; kb.position.set(sx * HR * 1.24, 0, 0); hinge.add(kb); }
    hat.userData.mask = (k) => { hinge.rotation.x = lerp(-1.62, 0, k); }; hat.userData.mask(0);
  } else if (o.hat === "peaked") { // officer's service cap
    const cm = new THREE.MeshStandardMaterial({ map: clothTex("gi", "#5c5a34", seed + 3), roughness: 0.9 }), lth = TM(leatherTex("#5a3520", 6), { roughness: 0.35 });
    const hg = new THREE.Group(); hg.rotation.x = -0.2; hg.position.y = HR * 0.1; hat.add(hg);
    const bd = M(new THREE.CylinderGeometry(HR * 0.97, HR * 1.0, HR * 0.36, 44), cm); bd.position.y = HR * 0.64; hg.add(bd);
    const cp = [[0.001, 1.24], [0.6, 1.26], [1.15, 1.2], [1.36, 1.1], [1.3, 1.0], [0.97, 0.8], [0.001, 0.8]].map(([x, y]) => new THREE.Vector2(x * HR, y * HR)).reverse(); const cr = M(new THREE.LatheGeometry(cp, 44), cm); cr.scale.z = 1.05; hg.add(cr);
    const st = M(new THREE.TorusGeometry(HR * 1.01, 0.022, 8, 50), lth); st.rotation.x = Math.PI / 2; st.scale.z = 2; st.position.y = HR * 0.53; hg.add(st);
    const vz = M(new THREE.CylinderGeometry(HR * 0.86, HR * 0.9, 0.035, 36, 1, false, -Math.PI / 2, Math.PI), lth); vz.scale.z = 0.72; vz.position.set(0, HR * 0.47, HR * 0.72); vz.rotation.x = 0.3; hg.add(vz);
    const eg = M(new THREE.CircleGeometry(0.075, 6), new THREE.MeshStandardMaterial({ color: "#d9b24a", metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })); eg.position.set(0, HR * 0.98, HR * 1.27); eg.rotation.x = 0.35; hg.add(eg);
    for (const sx of [-1, 1]) { const w = M(new THREE.ConeGeometry(0.045, 0.12, 4), brass); w.position.set(sx * 0.08, HR * 1.0, HR * 1.25); w.rotation.z = sx * -1.2; hg.add(w); }
  } else if (o.hat === "aviator") { // leather flying cap + goggles pushed up
    const lm = TM(leatherTex("#5a3a24", 5), { roughness: 0.6 });
    const prof = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 0.46; prof.push([Math.max(0.001, Math.sin(a) * HR * 1.1), Math.cos(a) * HR * 1.1]); }
    const cap = M(shellLathe(prof, 0.03), lm); cap.rotation.x = -0.35; cap.position.y = HR * 0.06; hat.add(cap);
    for (const sx of [-1, 1]) { const e = M(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 20), lm); e.rotation.z = Math.PI / 2; e.position.set(sx * HR * 1.07, -0.02, -0.04); hat.add(e); const f = M(new RoundedBoxGeometry(0.05, 0.3, 0.2, 2, 0.02), lm); f.position.set(sx * HR * 0.98, -0.18, 0.0); f.rotation.z = sx * -0.25; hat.add(f); }
    const strap = M(new THREE.TorusGeometry(HR * 1.13, 0.025, 8, 50), mat("#2a211a")); strap.rotation.x = Math.PI / 2 - 0.3; strap.position.y = HR * 0.55; hat.add(strap);
    for (const sx of [-1, 1]) { const r = M(new THREE.TorusGeometry(0.115, 0.03, 10, 28), new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.6, roughness: 0.3 })); r.position.set(sx * 0.13, HR * 0.86, HR * 0.86); r.rotation.x = -0.75; hat.add(r); const gl = M(new THREE.SphereGeometry(0.11, 20, 12), new THREE.MeshStandardMaterial({ color: "#8fd0e8", roughness: 0.08, metalness: 0.4 })); gl.scale.z = 0.35; gl.position.copy(r.position); gl.rotation.x = -0.75; hat.add(gl); }
  } else if (o.hat === "ushanka") {
    const furM = new THREE.MeshStandardMaterial({ map: furTex("#5a4030", seed), roughness: 1 });
    const crownM = new THREE.MeshStandardMaterial({ map: clothTex("soviet", "#56603f", seed + 2), roughness: 0.9 });
    const crown = M(new THREE.CylinderGeometry(HR * 1.0, HR * 1.08, HR * 0.6, 40, 2), crownM); crown.position.y = HR * 0.78; hat.add(crown);
    const top = M(new THREE.SphereGeometry(HR * 1.0, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.18), crownM); top.position.y = HR * 0.78 + HR * 0.3 - HR * 0.95 * Math.cos(Math.PI * 0.18) + 0.02; top.scale.y = 0.6; hat.add(top);
    const bandG = new THREE.TorusGeometry(HR * 1.08, HR * 0.2, 16, 64); const p = bandG.attributes.position, r = rng(seed + 4);
    for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(i * 1.7) * 0.5 + r() - 0.5) * 0.06; p.setXYZ(i, p.getX(i) * k, p.getY(i) *k, p.getZ(i) * (1 + (r() - 0.5) * 0.08)); }
    bandG.computeVertexNormals();
    const band = M(bandG, furM); band.rotation.x = Math.PI / 2; band.position.y = HR * 0.5; hat.add(band);
    const front = M(new RoundedBoxGeometry(HR * 1.2, HR * 0.45, 0.1, 3, 0.04), furM); front.position.set(0, HR * 0.72, HR * 1.02); front.rotation.x = -0.15; hat.add(front);
    for (const sx of [-1, 1]) { const fl = M(new RoundedBoxGeometry(0.11, HR * 0.75, HR * 0.65, 3, 0.05), furM); fl.position.set(sx * HR *1.08, HR * 0.55, -0.02); fl.rotation.z = sx * 0.35; hat.add(fl); }
    const tie = M(new THREE.TorusGeometry(HR * 1.05, 0.006, 4, 40, Math.PI), mat("#3a2c20")); tie.rotation.set(0, Math.PI / 2, 0); tie.position.y = HR * 0.95; tie.scale.set(1, 0.25, 1); hat.add(tie);
    const badge = new THREE.Group();
    const bs = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.032 : 0.075; if(i === 0) bs.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else bs.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const sg = new THREE.ExtrudeGeometry(bs, { depth: 0.015, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2});
    badge.add(M(sg, new THREE.MeshStandardMaterial({ color: "#d01c1c", roughness: 0.25, metalness: 0.2 })));
    const rimS = M(new THREE.ExtrudeGeometry(bs, { depth: 0.008, bevelEnabled: false }), brass); rimS.scale.setScalar(1.18); rimS.position.z = -0.004; badge.add(rimS);
    badge.position.set(0, HR * 0.74, HR * 1.09); badge.rotation.x = -0.15; hat.add(badge);
    hat.position.y = HR * 0.22; hat.userData.baseY = HR * 0.22;
  }
  // ---------------- arms ----------------
  const limbM = mat(K.limbs);
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * bw * 0.92, legH + bh * 0.62, 0); rig.add(sh);
    const shoulder = M(new THREE.SphereGeometry(0.06, 14, 10), bodyM); sh.add(shoulder);
    sh.add(limb(0.5, 0.036, limbM));
    const el = new THREE.Group(); el.position.y = -0.5; sh.add(el);
    el.add(M(new THREE.SphereGeometry(0.036, 12, 8), limbM));
    el.add(limb(0.42, 0.034, limbM));
    const hand = mitten(K.mit, K.cuff); hand.position.y = -0.48; el.add(hand);
    sh.name = sx < 0 ? "armL" : "armR"; el.name = sh.name + "_el";
    sh.userData = { el, hand, sx }; arms.push(sh);
  }
  // ---------------- legs ----------------
  const legM = TM(clothTex(K.cloth, K.legs, seed + 5), { roughness: 0.92 });
  const legs = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.15, legH, 0); rig.add(hp);
    hp.add(limb(legH * 0.5, 0.055, legM));
    const kn = new THREE.Group(); kn.position.y = -legH * 0.5; hp.add(kn);
    kn.add(M(new THREE.SphereGeometry(0.055, 12, 8), legM));
    kn.add(limb(legH * 0.5, 0.052, legM));
    const bt = boot(K.boots); const ankle = V(0, -legH * 0.5 + 0.02, 0.0);
    bt.shaftG.position.copy(ankle); kn.add(bt.shaftG);
    const ftp = new THREE.Group(); ftp.position.copy(ankle).add(V(0, 0.035, -0.03)); kn.add(ftp); for (const c of [...bt.footG.children]) ftp.add(c); const ft = ftp;
    hp.name = sx < 0 ? "legL" : "legR"; kn.name = hp.name + "_kn"; ft.name = hp.name + "_ft";
    hp.userData = { kn, ft }; legs.push(hp);
  }
  const ch = {
    root, rig, body, headG, head, face, hat, arms, legs, headM, bodyM, HR, legH, bh, baseSkin: new THREE.Color(skin), scale: S,
    stache: !!o.stache, skinHex: skin,
    f: null,
    setFace(f) {
      const ff = { stache: this.stache, skin: this.skinHex, ...f };
      const k = faceKey(ff); if (k === this.f) return; this.f = k;
      faceM.map = faceTex(ff); faceM.needsUpdate = true;
    },
    tint(c, k) { headM.color.copy(this.baseSkin).lerp(new THREE.Color(c), k); headM.emissive.copy(headM.color); },
    reset() {
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); root.rotation.set(0, 0, 0);
      body.scale.set(1, 1, 1); headG.rotation.set(0, 0, 0); headG.position.y = legH + bh - 0.06; head.scale.set(1.05, 0.95, 0.96);
      for (const a of arms) { a.rotation.set(0, 0, a.userData.sx * 0.18); a.userData.el.rotation.set(-0.25, 0, 0); a.scale.set(1, 1, 1);a.userData.hand.scale.set(1, 1, 1); }
      for (const l of legs) { l.rotation.set(0, 0, 0); l.userData.kn.rotation.set(0, 0, 0); }
      hat.visible = true; hat.position.set(0, hat.userData.baseY || 0, 0); hat.rotation.set(0, 0, 0);
      headM.color.copy(this.baseSkin); headM.emissive.copy(this.baseSkin);
      this.setFace({ eyes: "round", mouth: "smile" });
    },
    mouthWorld() { const p = V(0, -this.HR * 0.42, this.HR * 0.95); this.head.updateMatrixWorld(true); return this.head.localToWorld(p);
},
       headWorld() { this.head.updateMatrixWorld(true); return this.head.getWorldPosition(new THREE.Vector3()); },
     };
     root.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
     face.castShadow = false;
     ch.reset();
     return ch;
}
// ---------- poses ----------
export function idle(ch, t, amp = 1) {
  const b = Math.sin(t * 2.2) * 0.02 * amp;
  ch.body.scale.y = 1 + b; ch.headG.position.y += b * ch.bh;
  for (const a of ch.arms) a.rotation.z = a.userData.sx * (0.18 + Math.sin(t * 2.2 + 1) * 0.04 * amp);
}
// Walk cycle driven by travelled distance (no foot sliding). Works on makeToon chars and on clones (by part names).
export const STRIDE = 1.55; // ground covered per full cycle (two steps)
export function gait(root, dist, o = {}) {
  const P = root.userData._parts || (root.userData._parts = {
     rig: root.getObjectByName("rig"), head: root.getObjectByName("headG"),
     L: root.getObjectByName("legL"), R: root.getObjectByName("legR"), Lk: root.getObjectByName("legL_kn"), Rk: root.getObjectByName("legR_kn"),
     Lf: root.getObjectByName("legL_ft"), Rf: root.getObjectByName("legR_ft"), aL: root.getObjectByName("armL"), aR: root.getObjectByName ("armR"),
     eL: root.getObjectByName("armL_el"), eR: root.getObjectByName("armR_el") });
  const p = (dist / STRIDE) * Math.PI * 2, A = o.amp ?? 0.42, legH = 0.95;
  const leg = (hip, kn, ft, ph) => {
     const h = A * Math.sin(ph);                                  // + = back
     const swing = Math.max(0, -Math.cos(ph));                    // leg travelling forward
     const k = 0.08 + 0.95 * Math.pow(swing, 1.6);                // knee lifts the foot during swing
     hip.rotation.set(h - k * 0.35, 0, hip.position.x < 0 ? -0.03 : 0.03); kn.rotation.set(k, 0, 0);
     ft.rotation.set(clamp(-(h - k * 0.35) - k + swing * 0.25, -0.6, 0.6), 0, 0); // keep the sole flat on contact
  };
  leg(P.L, P.Lk, P.Lf, p); leg(P.R, P.Rk, P.Rf, p + Math.PI);
  P.rig.position.y = -legH * (1 - Math.cos(A * Math.sin(p))) + 0.025 * Math.max(0, Math.cos(2 * p));
  P.rig.rotation.set(o.lean ?? 0.06, 0.07 * Math.sin(p), 0.025 * Math.sin(p));
  const arm = o.arms ?? 0.55;
  if (P.aL && !o.noArms) { P.aL.rotation.set(arm * Math.sin(p) * -1 * -1 * -1, 0, -0.12); P.aR.rotation.set(-arm * Math.sin(p) * -1, 0, 0.12);
     P.eL.rotation.set(-0.25 - 0.35 * Math.max(0, Math.sin(p)), 0, 0); P.eR.rotation.set(-0.25 - 0.35 * Math.max(0, -Math.sin(p)), 0, 0); }  if (P.head) P.head.rotation.set(-0.04, -0.05 * Math.sin(p), 0);
}
export function walk(ch, dist, o) { gait(ch.root, dist, o); }
// lying on the belly, head toward +z of root, head raised
export function prone(ch, k = 1, headUp = 1) {
  ch.rig.rotation.x = (Math.PI / 2) * k;
  ch.rig.position.y = lerp(0, 0.34, k);
  ch.rig.position.z = lerp(0, -0.25, k);
  ch.headG.rotation.x = -1.25 * k * headUp;
  for (const l of ch.legs) { l.rotation.x = 0; l.rotation.z = l === ch.legs[0] ? -0.12 * k : 0.12 * k; }
  // arms forward (toward +y local = forward world)
  for (const a of ch.arms) { a.rotation.set(lerp(0, -3.3, k), 0, a.userData.sx * lerp(0.18, 0.45, k)); a.userData.el.rotation.x = lerp(-0.25, 0.1, k); }
}
export function aimArms(ch) {
  ch.arms[0].rotation.set(-2.55, 0, -0.55); ch.arms[0].userData.el.rotation.set(0.9, 0, 0);
  ch.arms[1].rotation.set(-2.35, 0, 0.35); ch.arms[1].userData.el.rotation.set(1.3, 0, 0);
}
// ---------- props ----------
export function rifle(scope = false) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTex("#8a5226", scope ? 7 : 3), roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.32, metalness: 0.75 });
  // stock: side profile extruded (butt + wrist + fore-end)
  const s = new THREE.Shape();
  s.moveTo(-0.62, -0.16); s.lineTo(-0.6, 0.04); s.quadraticCurveTo(-0.4, 0.06, -0.2, 0.03); s.lineTo(0.95, 0.04); s.lineTo(0.97, -0.02);
  s.lineTo(0.0, -0.04); s.quadraticCurveTo(-0.08, -0.06, -0.16, -0.04); s.quadraticCurveTo(-0.38, -0.08, -0.62, -0.16);
  const sg = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 12 });
  sg.translate(0, 0, -0.035); sg.rotateY(-Math.PI / 2);
  // UVs from extrude are in shape space: fine for a stretched grain
  g.add(M(sg, wood));
  const butt = M(new RoundedBoxGeometry(0.075, 0.21, 0.02, 2, 0.006), steel); butt.position.set(0, -0.06, -0.625); butt.rotation.x = 0.05;g.add(butt);
  // barrel, bands, sights, receiver, bolt
  const bar = M(new THREE.CylinderGeometry(0.019, 0.024, 1.05, 16), steel); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.07, 0.68);g.add(bar);
  for (const z of [0.42, 0.78]) { const b = M(new THREE.TorusGeometry(0.042, 0.009, 8, 20), steel); b.position.set(0, 0.03, z); b.scale.set(1, 1.15, 1); g.add(b); }
  const fs = M(new THREE.BoxGeometry(0.008, 0.04, 0.012), steel); fs.position.set(0, 0.1, 1.17); g.add(fs);
  const hood = M(new THREE.TorusGeometry(0.026, 0.005, 6, 14, Math.PI), steel); hood.position.set(0, 0.095, 1.17); g.add(hood);
  const rs = M(new RoundedBoxGeometry(0.04, 0.03, 0.1, 2, 0.008), steel); rs.position.set(0, 0.095, 0.2); g.add(rs);
  const rec = M(new THREE.CylinderGeometry(0.034, 0.034, 0.3, 16), steel); rec.rotation.x = Math.PI / 2; rec.position.set(0, 0.075, -0.03); g.add(rec);
  const mag = M(new RoundedBoxGeometry(0.05, 0.08, 0.14, 2, 0.01), steel); mag.position.set(0, -0.05, 0.02); g.add(mag);
  const bolt = new THREE.Group(); const bs = M(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), steel); bs.rotation.z = Math.PI / 2 + 0.5; bs.position.set(0.045, 0.05, 0); bolt.add(bs); const knob = M(new THREE.SphereGeometry(0.02, 12, 10), steel); knob.position.set(0.085, 0.03, 0); bolt.add(knob); bolt.position.z = -0.12; g.add(bolt);
  const tg = M(new THREE.TorusGeometry(0.035, 0.006, 6, 16, Math.PI), steel); tg.rotation.set(0, Math.PI / 2, Math.PI); tg.position.set(0,-0.045, -0.13); g.add(tg);
  // sling
  const sl = M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.04, -0.05, 0.5), V(0.05, -0.2, 0.1), V(0.05, -0.2, -0.3), V(0.04, - 0.12, -0.5)]), 20, 0.009, 5), new THREE.MeshStandardMaterial({ map: leatherTex("#5a3a22"), roughness: 0.7 })); sl.scale.x = 1; g.add(sl);   if (scope) {
    const sc = M(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 18), steel); sc.rotation.x = Math.PI / 2; sc.position.set(0.0, 0.17, 0.0); g.add(sc);
    for (const z of [-0.17, 0.17]) { const bell = M(new THREE.CylinderGeometry(z > 0 ? 0.042 : 0.038, 0.03, 0.06, 18), steel); bell.rotation.x = z > 0 ? -Math.PI / 2 : Math.PI / 2; bell.position.set(0, 0.17, z); g.add(bell); }
    const tur = M(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 12), steel); tur.position.set(0, 0.215, 0); g.add(tur);
    const tur2 = M(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 12), steel); tur2.rotation.z = Math.PI / 2; tur2.position.set(0.045, 0.17, 0); g.add(tur2);
    for (const z of [-0.08, 0.08]) { const mt = M(new THREE.BoxGeometry(0.025, 0.06, 0.025), steel); mt.position.set(0, 0.12, z); g.add(mt); }
    const lens = M(new THREE.CircleGeometry(0.038, 18), new THREE.MeshStandardMaterial({ color: "#8fd8ff", emissive: "#3aa0ff", emissiveIntensity: 0.6, roughness: 0.05, metalness: 0.4 }));
    lens.position.set(0, 0.17, 0.201); g.add(lens); g.userData.lens = lens;
  }
  g.userData.muzzle = V(0, 0.07, 1.2);
  g.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
  return g;
}
export { knitTex, leatherTex, metalTex, shellLathe, TM, noiseFill, folds, stitches };
export function puffTex() {
  return ctex(256, 256, (g, w, h) => {
    const blob = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.6, `rgba(250,252,255,${a * 0.7})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    blob(128, 140, 90, 0.9); blob(80, 120, 60, 0.8); blob(176, 116, 64, 0.8); blob(128, 92, 62, 0.8);
  });
}
// two-bone IK: arm i of ch reaches world point P; pole = world direction elbow bends toward
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
export function ik(ch, i, P, pole) {
  const sh = ch.arms[i], el = sh.userData.el; let L1 = 0.5 * ch.scale, L2 = 0.48 * ch.scale;
  sh.scale.set(1, 1, 1); sh.userData.hand.scale.set(1, 1, 1);
  sh.parent.updateMatrixWorld(true);
  const S = sh.getWorldPosition(new THREE.Vector3());
  sh.parent.updateMatrixWorld(true);
  const toP = P.clone().sub(S); let d = toP.length();
  const st = clamp(d / ((L1 + L2) * 0.97), 1, 1.45); // noodle arms stretch a little when needed
  if (st > 1) { sh.scale.set(1, st, 1); sh.userData.hand.scale.set(1, 1 / st, 1); L1 *= st; L2 *= st; }
  d = clamp(d, 0.05, (L1 + L2) * 0.999); toP.normalize();
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const pl = (pole || new THREE.Vector3(0, -1, 0)).clone(); pl.sub(toP.clone().multiplyScalar(pl.dot(toP))); if (pl.lengthSq() < 1e-6) pl.set(1, 0, 0); pl.normalize();
  const up = toP.clone().multiplyScalar(Math.cos(a)).addScaledVector(pl, Math.sin(a)).normalize();
  const E = S.clone().addScaledVector(up, L1);
  const fo = P.clone().sub(E).normalize();
  const parentQ = sh.parent.getWorldQuaternion(new THREE.Quaternion());
  const wq = new THREE.Quaternion().setFromUnitVectors(DOWN, up);
  sh.quaternion.copy(parentQ.clone().invert().multiply(wq));
  sh.updateMatrixWorld(true);
  const shQ = sh.getWorldQuaternion(new THREE.Quaternion());
  const wq2 = new THREE.Quaternion().setFromUnitVectors(DOWN, fo);
  el.quaternion.copy(shQ.invert().multiply(wq2));
}
