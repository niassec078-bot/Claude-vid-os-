// Procedural winter world: terrain, trees, rocks, logs, tracks, sky, night, fire, camp, border, tanks.
// Everything is coded (no external models) and deterministic.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SimplexNoise } from "three/addons/math/SimplexNoise.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { V, clamp, lerp, rng, ctex, M, woodTex, knitTex, leatherTex, TM, noiseFill, folds, stitches } from "./toon.js";
const SN = new SimplexNoise({ random: rng(1234) });
export const fbm = (x, z, oct = 4) => { let a = 0, f = 1, amp = 1, n = 0; for (let i = 0; i < oct; i++) { a += SN.noise(x * f, z * f) * amp; n += amp; f *= 2.03; amp *= 0.5; } return a / n; };
const C = (h) => new THREE.Color(h);
// colour a geometry with a single colour (+ optional per-vertex function)
function paint(g, col, fn) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), base = C(col), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { tmp.copy(base); if (fn) fn(tmp, p.getX(i), p.getY(i), p.getZ(i), n ? n.getY(i) : 1, i); c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute("uv");
  return g;
}
const vcMat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...o });
// ================= SNOW GROUND =================
let snowMatCache = null;
export function snowMaterial() {
  if (snowMatCache) return snowMatCache;
  const S = 512;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    // tileable: sample on a torus
    const a = u * Math.PI * 2, b = v * Math.PI * 2;
    h[y * S + x] = SN.noise4d(Math.cos(a) * 1.2, Math.sin(a) * 1.2, Math.cos(b) * 1.2, Math.sin(b) * 1.2) * 0.6 + SN.noise4d(Math.cos(a) *4, Math.sin(a) * 4, Math.cos(b) * 4, Math.sin(b) * 4) * 0.3 + SN.noise4d(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(b) * 12, Math.sin(b)* 12) * 0.1;
  }
  const col = ctex(S, S, (g) => {
    const img = g.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const k = h[i]; const r = 222 + k * 16, gg = 230 + k * 12, bb = 243 + k * 6; img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = clamp(bb, 0, 255); img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    const r = rng(77); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; g.fillRect(r() * S, r() *S, 1.2, 1.2); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(150,170,200,${0.1 + r() * 0.12})`; g.fillRect(r() * S, r() * S, 1.5, 1.5); }
  });
  const nrm = new THREE.CanvasTexture((() => {
    const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); const img = g.createImageData(S, S);    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)], dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
      const nx = -dx * 3, ny = -dy * 3, nz = 1, l = Math.hypot(nx, ny, nz);
      img.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  })());
  for (const t of [col, nrm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 18); t.anisotropy = 8; }
  snowMatCache = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.92, color: "#ffffff" });
  return snowMatCache;
}
export function terrain(size, segs, heightFn) {
  const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightFn(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, snowMaterial()); m.receiveShadow = true; m.userData.noGBInk = true; return m;
}
// drift / snowbank: displaced half ellipsoid with soft wind ridges, closed at the bottom
export function drift(w, h, d, seed = 1) {
  const g = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + fbm(x * 1.7 + seed, z * 1.7 - seed,3) * 0.18 + Math.sin(x * 6 + seed) * 0.02; p.setXYZ(i, x * n, y * (0.9 + 0.2 * n), z * n); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, snowMaterial()); m.scale.set(w, h, d); m.castShadow = true; m.receiveShadow = true; return m;
}
// ================= TREES =================
function tierGeo(rad, ht, seed, snow) {
  const seg = 28;
  const g = new THREE.ConeGeometry(rad, ht, seg, 6, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (ht / 2 - y) / ht; // 0 top .. 1 bottom
    const ang = Math.atan2(z, x), tip = Math.pow(0.5 + 0.5 * Math.cos(ang * 9 + seed), 2);   // 9 branch tips around the skirt
    let s = 1 + (tip * 0.3 + fbm(ang * 2 + seed, y * 0.5 + seed, 2) * 0.12) * k;
    let dy = -tip * k * ht * 0.2 - k * k * ht * 0.1;
    if (snow) { // patchy snow: lower edge follows noise, uncovered parts tuck inside the green
      const cov = 0.45 + 0.5 * (0.5 + 0.5 * fbm(ang * 1.6 + seed * 3, seed, 2));
      if (k > cov) { s *= 0.78; dy -= 0.02; }
      s *= 1 + Math.abs(fbm(x * 3 + seed, z * 3, 2)) * 0.06;
    }
    p.setXYZ(i, x * s, y + dy, z * s);
  }
  g.computeVertexNormals();
  return g;
}
export function pineGeo(seed = 1, h = 7) {
  const r = rng(seed), parts = [];
  const trunk = new THREE.CylinderGeometry(0.1 * h / 7, 0.24 * h / 7, h * 0.42, 10, 4); trunk.translate(0, h * 0.21, 0);
  parts.push(paint(trunk, "#5b3a24", (c, x, y, z) => c.offsetHSL(0, 0, Math.sin(Math.atan2(z, x) * 9 + y * 3) * 0.05)));
  const n = 5 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), rad = lerp(1.75, 0.45, k) * h / 7 * (0.9 + r() * 0.2), ht = lerp(2.0, 1.25, k) * h / 7, y = h * 0.2 + k * h *0.66;
    const rot = r() * 3;
    const tg = tierGeo(rad, ht, seed * 13 + i, false); tg.rotateY(rot); tg.translate(0, y + ht / 2, 0);
    const top = y + ht;
    parts.push(paint(tg, "#3d7a52", (c, x, yy, z, ny) => { const kk = clamp((top - yy) / ht, 0, 1); c.offsetHSL(0.005 * fbm(x * 2, z * 2, 1), 0.02, 0.05 - kk * 0.09 + fbm(x * 4 + i, z * 4 + yy, 2) * 0.05 + (ny < 0 ? -0.08 : 0)); }));
    const sg = tierGeo(rad * 1.015, ht * 0.97, seed * 13 + i, true); sg.rotateY(rot); sg.translate(0, y + ht / 2 + 0.035, 0);
    parts.push(paint(sg, "#e4ebf4", (c, x, yy, z, ny) => c.offsetHSL(0, 0, (ny < 0.35 ? -0.07 : 0) + fbm(x * 5, z * 5 + yy, 2) * 0.025)));    for (let j = 0; j < 6; j++) { const a = r() * Math.PI * 2, rr = rad * (0.75 + r() * 0.25); const cl = new THREE.IcosahedronGeometry(0.07 + r() * 0.06, 1); cl.scale(1.5, 0.65, 1.5); cl.translate(Math.cos(a) * rr, y + ht * 0.12, Math.sin(a) * rr); parts.push(paint(cl, "#e8eef6")); }
  }
  const tip = new THREE.ConeGeometry(0.14 * h / 7, 0.7 * h / 7, 10); tip.translate(0, h * 0.2 + h * 0.66 + 1.35 * h / 7, 0); parts.push(paint(tip, "#e4ebf4"));
  return mergeGeometries(parts.map((g) => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!["position", "normal", "color"].includes(k)) x.deleteAttribute(k); return x; }));
}
const treeMat = vcMat({ roughness: 0.85, side: THREE.DoubleSide });
// forest of instanced pines. list = [{x,z,s,ry}]
export function forest(list, y = () => 0, variants = 6, seed = 10) {
  const g = new THREE.Group(); const geos = Array.from({ length: variants }, (_, i) => pineGeo(seed + i * 7, 7));
  const buckets = geos.map(() => []); list.forEach((t, i) => buckets[i % variants].push(t));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  buckets.forEach((b, i) => {
    if (!b.length) return;
    const im = new THREE.InstancedMesh(geos[i], treeMat, b.length); im.castShadow = true; im.receiveShadow = true;
    b.forEach((t, j) => { q.setFromAxisAngle(V(0, 1, 0), t.ry ?? j * 2.1); s.setScalar(t.s ?? 1); p.set(t.x, y(t.x, t.z) - 0.05, t.z); m4.compose(p, q, s); im.setMatrixAt(j, m4); });
    im.computeBoundingSphere(); g.add(im);
  });
  return g;
}
// birch: white bark with black marks, bare branches with snow
let birchBark = null;
export function birch(h = 7, seed = 3) {
  if (!birchBark) { birchBark = ctex(128, 512, (g, w, hh) => { g.fillStyle = "#ece9e1"; g.fillRect(0, 0, w, hh); const r = rng(5); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(25,22,20,${0.5 + r() * 0.5})`; const y = r() * hh; g.fillRect(r() * w, y, 10 + r() * 40, 2 + r() * 5); } for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(120,110,100,0.25)"; g.fillRect(0, r() * hh, w, 1); } }); birchBark.wrapS = birchBark.wrapT = THREE.RepeatWrapping; }
  const r = rng(seed), g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ map: birchBark, roughness: 0.8 });
  const t = M(new THREE.CylinderGeometry(0.09, 0.16, h, 12), bm); t.position.y = h / 2; g.add(t);
  for (let i = 0; i < 14; i++) {
    const y = h * (0.45 + r() * 0.5), a = r() * Math.PI * 2, L = 0.8 + r() * 1.4;
    const pts = [V(0, y, 0), V(Math.cos(a) * L * 0.5, y + L * 0.35, Math.sin(a) * L * 0.5), V(Math.cos(a) * L, y + L * 0.5 + r() * 0.3, Math.sin(a) * L)];
    const br = M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.025, 5), new THREE.MeshStandardMaterial({ color: "#4a3a30", roughness: 0.9 })); g.add(br);
    const sn = M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(V(0, 0.025, 0)))), 8, 0.02, 4), new THREE.MeshStandardMaterial({ color: "#e6ecf4", roughness: 0.9 })); g.add(sn);
  }
  return g;
}
// small snowy spruce bush / sapling cluster
export function bushGeo(seed = 1) {
  const r = rng(seed), parts = [];
  for (let i = 0; i < 7; i++) {
    const s = 0.25 + r() * 0.3, x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.9;
    const b = new THREE.IcosahedronGeometry(s, 1); b.scale(1, 0.8, 1); b.translate(x, s * 0.6, z); parts.push(paint(b, "#2e5c40", (c, X,Y, Z, ny) => c.offsetHSL(0, 0, (ny < 0 ? -0.08 : 0) + (r() - 0.5) * 0.05)));
    const cap = new THREE.SphereGeometry(s * 0.92, 12, 6, 0, Math.PI * 2, 0, 1.1); cap.translate(x, s * 0.72, z); parts.push(paint(cap, "#e6ecf4"));
  }
  return mergeGeometries(parts.map((g) => { for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k))g.deleteAttribute(k); return g; }));
}
export function rockGeo(seed = 1, s = 1) {
  const g = new THREE.IcosahedronGeometry(s, 3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + fbm(x * 1.3 + seed, y * 1.3 + z, 3)* 0.35; p.setXYZ(i, x * n * 1.2, Math.max(-0.2 * s, y * n * 0.75), z * n); }
  g.computeVertexNormals();
  const rock = paint(g, "#80868f", (c, x, y, z, ny) => { const l = fbm(x * 4, z * 4 + y * 3, 2); c.offsetHSL(0, 0, l * 0.08); if (l > 0.35) c.set("#7d8a5a"); });
  const cap = new THREE.IcosahedronGeometry(s, 3); const cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); const n = 1 + fbm(x * 1.3 + seed, y * 1.3 +z, 3) * 0.35; cp.setXYZ(i, x * n * 1.24, y > 0.2 * s ? y * n * 0.8 + 0.05 : -9, z * n * 1.04); }
  // drop the bottom triangles of the cap
  const capNI = cap.toNonIndexed(); const q = capNI.attributes.position; const keep = [];
  for (let i = 0; i < q.count; i += 3) if (q.getY(i) > -5 && q.getY(i + 1) > -5 && q.getY(i + 2) > -5) keep.push(i);
  const arr = new Float32Array(keep.length * 9); keep.forEach((i, j) => { for (let k = 0; k < 3; k++) { arr[j * 9 + k * 3] = q.getX(i +k); arr[j * 9 + k * 3 + 1] = q.getY(i + k); arr[j * 9 + k * 3 + 2] = q.getZ(i + k); } });
  const capG = new THREE.BufferGeometry(); capG.setAttribute("position", new THREE.BufferAttribute(arr, 3)); capG.computeVertexNormals();   return mergeGeometries([rock, paint(capG, "#e6ecf4")].map((g) => { for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; }));
}
export function scatter(geo, list, y = () => 0, mat = vcMat()) {
  const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = true; im.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  list.forEach((t, j) => { q.setFromAxisAngle(V(0, 1, 0), t.ry ?? j * 1.7); s.setScalar(t.s ?? 1); p.set(t.x, y(t.x, t.z) + (t.dy ?? 0),t.z); m4.compose(p, q, s); im.setMatrixAt(j, m4); });
  im.computeBoundingSphere(); return im;
}
// bark texture + log with ringed end caps and snow on top
let barkT = null, ringT = null;
function bark() {
  if (!barkT) { barkT = ctex(256, 256, (g, w, h) => { g.fillStyle = "#5e3f28"; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i< 160; i++) { g.strokeStyle = r() < 0.6 ? "rgba(25,12,5,0.5)" : "rgba(160,120,85,0.3)"; g.lineWidth = 1 + r() * 3; const x = r() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + (r() - 0.5) * 8, y); g.stroke(); } }); barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping; }
  if (!ringT) ringT = ctex(256, 256, (g, w, h) => { g.fillStyle = "#c79a64"; g.fillRect(0, 0, w, h); for (let i = 12; i > 0; i--) { g.strokeStyle = `rgba(110,70,35,${0.35 + (i % 2) * 0.2})`; g.lineWidth = 2; g.beginPath(); g.arc(128 + Math.sin(i) * 3, 128, i * 10, 0, 7); g.stroke(); } g.strokeStyle = "rgba(60,30,10,0.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 128); g.lineTo(200, 60); g.stroke(); g.fillStyle = "#4a2e1a"; g.beginPath(); g.arc(128, 128, 125, 0, 7); g.lineWidth = 10; g.strokeStyle = "#4a2e1a"; g.stroke(); });
  return { bark: new THREE.MeshStandardMaterial({ map: barkT, roughness: 0.95 }), ring: new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.8 }) };
}
export function log(len = 3, r0 = 0.34) {
  const g = new THREE.Group(), m = bark();
  const l = M(new THREE.CylinderGeometry(r0, r0 * 1.08, len, 20, 1, false), [m.bark, m.ring, m.ring]); l.rotation.z = Math.PI / 2; l.position.y = r0 * 0.85; g.add(l);
  const sg = new THREE.CylinderGeometry(r0 * 1.02, r0 * 1.1, len * 0.96, 20, 1, false, Math.PI / 2 - 0.95, 1.9); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setY(i, sp.getY(i)); sg.computeVertexNormals();
  const s = M(sg, new THREE.MeshStandardMaterial({ color: "#e6ecf4", roughness: 0.9 })); s.rotation.z = Math.PI / 2; s.position.y = r0 *0.88; s.scale.set(1.06, 1, 1.0); g.add(s);
  const knot = M(new THREE.CylinderGeometry(0.06, 0.08, 0.25, 8), m.bark); knot.position.set(len * 0.2, r0 * 1.4, 0.1); knot.rotation.z = -0.6; g.add(knot);
  g.userData.prop = true; return g;
}
export function stump(r0 = 0.35, h = 0.5) {
  const g = new THREE.Group(), m = bark();
  const s = M(new THREE.CylinderGeometry(r0, r0 * 1.25, h, 18), [m.bark, m.ring, m.ring]); s.position.y = h / 2; g.add(s);
  const cap = M(new THREE.SphereGeometry(r0 * 1.02, 18, 8, 0, Math.PI * 2, 0, 1.1), new THREE.MeshStandardMaterial({ color: "#e6ecf4", roughness: 0.9 })); cap.scale.y = 0.45; cap.position.y = h - 0.02; g.add(cap);
  return g;
}
// footprints / ski tracks draped on terrain
let printT = null;
export function footprints(path, y = () => 0, step = 0.55, seed = 1) {
  if (!printT) printT = ctex(64, 128, (g) => { const gr = g.createRadialGradient(32, 64, 4, 32, 64, 30); gr.addColorStop(0, "rgba(120,140,175,0.55)"); gr.addColorStop(0.7, "rgba(150,170,200,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath();g.ellipse(32, 64, 26, 56, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(36, 30, 18, 8, 0, 0, 7); g.fill(); });
  const curve = new THREE.CatmullRomCurve3(path); const L = curve.getLength(), n = Math.floor(L / step);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: printT, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1);
  for (let i = 0; i < n; i++) { const u = i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u); const side = (i % 2 ? 1 : -1) * 0.13;const nx = -t.z, nz = t.x; const P = V(p.x + nx * side, 0, p.z + nz * side); P.y = y(P.x, P.z) + 0.02; q.setFromAxisAngle(V(0, 1, 0), Math.atan2(t.x, t.z)); m4.compose(P, q, s); im.setMatrixAt(i, m4); }
  im.receiveShadow = true; return im;
}
export function skiTracks(path, y = () => 0) {
  const g = new THREE.Group(); const curve = new THREE.CatmullRomCurve3(path); const N = 200;
  for (const side of [-0.13, 0.13]) {
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), nx = -t.z, nz = t.x; for (const w of [-0.045, 0.045]) { const x = p.x + nx * (side + w), z = p.z + nz * (side + w); pos.push(x, y(x, z) + 0.015, z); } if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#b9c8dc", roughness: 1, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide })));
  }
  return g;
}
// glitter on the snow (camera-facing twinkles)
export function glitter(n, area, y = () => 0, seed = 5) {
  const r = rng(seed), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = area.x0 + r() * (area.x1 - area.x0), z = area.z0 + r() * (area.z1 - area.z0); pos[i * 3] = x; pos[i * 3 + 1] = y(x, z) + 0.03; pos[i * 3 + 2] = z; ph[i] = r() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("ph", new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float ph; uniform float t; varying float a; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); a = pow(max(0.0, sin(t*2.3 + ph)), 18.0); gl_PointSize = (2.0 + 5.0*a) * clamp(18.0 / -mv.z, 0.4, 3.0); gl_Position = projectionMatrix * mv; }`,
     fragmentShader: `varying float a; void main(){ vec2 d = gl_PointCoord - 0.5; float s = max(0.0, 1.0 - (abs(d.x)+abs(d.y))*3.0) + max (0.0, 1.0 - length(d)*4.0); gl_FragColor = vec4(vec3(1.0,0.98,0.92), s * a); }` });
   const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.update = (t) => (m.uniforms.t.value = t); return p;
}
// ================= SKY =================
export function skyDome() {
   const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
     uniforms: { top: { value: C("#6f9fd8") }, mid: { value: C("#bcd5ee") }, hor: { value: C("#eef3f8") }, sunDir: { value: V(0.4, 0.3, - 1).normalize() }, sunCol: { value: C("#fff3d6") }, sunAmt: { value: 1 }, night: { value: 0 } },
     vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
     fragmentShader: `uniform vec3 top, mid, hor, sunDir, sunCol; uniform float sunAmt, night; varying vec3 vD;
       void main(){ float h = clamp(vD.y, -0.2, 1.0); vec3 c = h < 0.18 ? mix(hor, mid, smoothstep(-0.02, 0.18, h)) : mix(mid, top, smoothstep(0.18, 0.75, h));
         float s = max(0.0, dot(normalize(vD), normalize(sunDir)));
         c += sunCol * (pow(s, 600.0) * 2.5 + pow(s, 12.0) * 0.35) * sunAmt;
         gl_FragColor = vec4(c, 1.0); }` });
   const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), m); mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.noGB = true;
   return mesh;
}
export const SKIES = {
   day: { top: "#5f93d4", mid: "#b5cfec", hor: "#eef3f8", sun: "#fff3d6", sunAmt: 1 },
   grey: { top: "#9fb2c8", mid: "#c9d4e0", hor: "#e3e8ee", sun: "#ffffff", sunAmt: 0.25 },
   dawn: { top: "#6d86c2", mid: "#e9b9a2", hor: "#ffd9b5", sun: "#ffcf8f", sunAmt: 1.4 },
   night: { top: "#03061a", mid: "#0c1738", hor: "#1d2f55", sun: "#bcd0ff", sunAmt: 0 },
};
export function setSky(dome, k, sunDir) { const s = SKIES[k], u = dome.material.uniforms; u.top.value.set(s.top); u.mid.value.set(s.mid); u.hor.value.set(s.hor); u.sunCol.value.set(s.sun); u.sunAmt.value = s.sunAmt; if (sunDir) u.sunDir.value.copy(sunDir).normalize(); }
// painted cartoon clouds on far billboards
export function clouds(n = 14, R = 380, seed = 3) {
   const g = new THREE.Group(), r = rng(seed);
   const tex = [0, 1, 2].map((v) => ctex(512, 256, (c, w, h) => {
     const rr = rng(seed + v * 9);
     const blobs = Array.from({ length: 9 }, () => [60 + rr() * 390, 120 + rr() * 60, 40 + rr() * 70]);
     for (const [x, y, s] of blobs) { const gr = c.createRadialGradient(x, y - s * 0.3, s * 0.2, x, y, s); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.75, "rgba(242,246,252,0.98)"); gr.addColorStop(1, "rgba(220,230,245,0)"); c.fillStyle = gr; c.beginPath();c.arc(x, y, s, 0, 7); c.fill(); }
     c.globalCompositeOperation = "source-atop"; const sh = c.createLinearGradient(0, 100, 0, 250); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(120,140,175,0.45)"); c.fillStyle = sh; c.fillRect(0, 0, w, h);
   }));
   for (let i = 0; i < n; i++) {
     const a = (i / n) * Math.PI * 2 + r() * 0.3, el = 0.12 + r() * 0.25;
     const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: tex[i % 3], transparent: true, depthWrite: false, fog: false }));
     s.position.set(Math.cos(a) * R, Math.sin(el) * R, Math.sin(a) * R); s.lookAt(0, s.position.y * 0.6, 0); s.scale.setScalar(110 + r() *90); s.userData.noGB = true; s.renderOrder = -9; g.add(s);
   }
   g.userData.tint = (col, op) => g.children.forEach((c) => { c.material.color.set(col); c.material.opacity = op; });
   return g;
}
// distant mountain ridges (two layers, aerial perspective)
export function mountains(R = 300, seed = 2) {
   const g = new THREE.Group();
   [[R, "#9fb3cc", 38, 0.0], [R * 0.8, "#b9c9dc", 26, 1.3]].forEach(([rad, col, hgt, off], L) => {
     const N = 200, pos = [], idx = [];
     for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, hh = (0.35 + 0.65 * Math.abs(fbm(Math.cos(a) * 2 + off, Math.sin(a) *2 + seed, 4))) * hgt; const x = Math.cos(a) * rad, z = Math.sin(a) * rad; pos.push(x, -2, z, x, hh, z); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
     const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
     // snow caps via vertex colour
     const c = new Float32Array((N + 1) * 6); for (let i = 0; i <= N; i++) { const top = C(L ? "#e9eff6" : "#dfe7f1"), bot = C(col); c.set([bot.r, bot.g, bot.b, top.r, top.g, top.b], i * 6); }
     geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
     const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.userData.noGB = true; m.renderOrder = -8; g.add(m);
   });
   g.userData.tint = (col) => g.children.forEach((c) => c.material.color.set(col));
   return g;
}
// ================= NIGHT =================
export function stars(n = 2600, R = 450, seed = 8) {
   const r = rng(seed), pos = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n);
   for (let i = 0; i < n; i++) { const u = r(), v = r() * 0.95 + 0.05; const th = u * Math.PI * 2, el = Math.asin(v); pos.set([Math.cos(th)* Math.cos(el) * R, Math.sin(el) * R, Math.sin(th) * Math.cos(el) * R], i * 3); ph[i] = r() * 50; sz[i] = r() < 0.05 ? 4 + r() * 3 : 1.2 +r() * 2; }
   const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("ph", new THREE.BufferAttribute(ph, 1)); g.setAttribute("sz", new THREE.BufferAttribute(sz, 1));
   const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, fog: false,
     vertexShader: `attribute float ph; attribute float sz; uniform float t; varying float a; void main(){ a = 0.65 + 0.35 * sin(t * 3.0 +ph); gl_PointSize = sz; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; }`,
     fragmentShader: `varying float a; void main(){ vec2 d = gl_PointCoord - 0.5; float s = max(0.0, 1.0 - length(d) * 2.2); s += max(0.0,1.0 - abs(d.x) * 12.0) * max(0.0, 1.0 - abs(d.y) * 2.0) * 0.5 + max(0.0, 1.0 - abs(d.y) * 12.0) * max(0.0, 1.0 - abs(d.x) * 2.0) * 0.5; gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), s * a); }` });
   const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -9; p.userData.update = (t) => (m.uniforms.t.value = t); return p;
}
export function moon() {
   const g = new THREE.Group();
   const t = ctex(256, 256, (c, w, h) => { c.fillStyle = "#e9e6da"; c.fillRect(0, 0, w, h); const r = rng(11); for (let i = 0; i < 40; i++){ const x = r() * w, y = r() * h, s = 4 + r() * 20; c.fillStyle = "rgba(150,145,135,0.35)"; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill();c.strokeStyle = "rgba(255,255,250,0.5)"; c.lineWidth = 2; c.beginPath(); c.arc(x - 1, y - 1, s, 3.6, 5.6); c.stroke(); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshBasicMaterial({ map: t, fog: false })); g.add(m);
  const glowT = ctex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, "rgba(220,230,255,0.6)"); gr.addColorStop(1, "rgba(220,230,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(70); g.add(s);
  g.traverse((o) => (o.userData.noGB = true)); return g;
}
export function aurora(R = 260) {
  const g = new THREE.Group(); const mats = [];
  for (let k = 0; k < 3; k++) {
    const N = 160, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const a = -1.2 + (i / N) * 2.4 + k * 0.4, rad = R + k * 25 + Math.sin(i * 0.11 + k) * 18; const x = Math.cos(a) * rad, z = -Math.abs(Math.sin(a)) * rad - 60; pos.push(x, 40 + k * 8, z, x, 120 + k * 15 + Math.sin(i * 0.2 + k) * 12, z); uv.push(i / N, 0, i / N, 1); if (i < N) { const j = i * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: k } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float t; uniform float k; varying vec2 vUv;
        void main(){ float curtain = 0.55 + 0.45 * sin(vUv.x * 60.0 + t * 0.8 + k * 3.0) * sin(vUv.x * 17.0 - t * 0.5);
          float fadeY = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          float ends = smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
          vec3 c = mix(vec3(0.15, 1.0, 0.55), vec3(0.55, 0.3, 1.0), smoothstep(0.35, 1.0, vUv.y));
          gl_FragColor = vec4(c, curtain * fadeY * ends * 0.55); }` });
    mats.push(m); const mesh = new THREE.Mesh(geo, m); mesh.userData.noGB = true; mesh.renderOrder = -8; g.add(mesh);
  }
  g.userData.update = (t) => mats.forEach((m) => (m.uniforms.t.value = t)); return g;
}
// ================= FIRE / CAMP =================
export function campfire() {
  const g = new THREE.Group(); const m = bark();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const st = M(new THREE.DodecahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: "#6f747c", roughness: 0.9 })); st.position.set(Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75); st.scale.set(1.2, 0.8, 1); g.add(st); }
  for (let i = 0; i < 6; i++) { const l = M(new THREE.CylinderGeometry(0.07, 0.09, 1.1, 10), [m.bark, m.ring, m.ring]); l.rotation.set(Math.PI / 2 - 0.45, (i / 6) * Math.PI * 2, 0, "YXZ"); l.position.y = 0.25; g.add(l); }
  const embers = M(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: "#ff5a1a" })); embers.rotation.x = -Math.PI / 2; embers.position.y = 0.04; g.add(embers);
  const fireT = ctex(128, 256, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "rgba(255,240,180,1)"); gr.addColorStop(0.35, "rgba(255,170,40,0.95)"); gr.addColorStop(0.75, "rgba(255,70,10,0.6)"); gr.addColorStop(1, "rgba(255,40,0,0)"); c.fillStyle = gr; c.beginPath(); c.moveTo(w / 2, 0); c.quadraticCurveTo(w, h * 0.55, w * 0.8, h); c.lineTo(w * 0.2, h); c.quadraticCurveTo(0, h* 0.55, w / 2, 0); c.fill(); });
  const flames = []; for (let i = 0; i < 7; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.center.set(0.5, 0); g.add(f); flames.push(f); }
  const emT = ctex(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,220,120,1)"); gr.addColorStop(1, "rgba(255,100,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
  const sparks = []; for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.06); g.add(s); sparks.push(s); }
  const light = new THREE.PointLight("#ff9a3c", 30, 16, 1.6); light.position.y = 1.0; light.castShadow = false; g.add(light);
  g.traverse((o) => { if (o.isSprite) o.userData.noGB = true; });
  g.userData.update = (t) => {
    flames.forEach((f, i) => { const a = (i / flames.length) * Math.PI * 2; f.position.set(Math.cos(a) * 0.16 * (i % 2), 0.05, Math.sin(a)* 0.16 * (i % 2)); const s = 0.9 + Math.sin(t * (9 + i) + i * 2) * 0.18 + Math.sin(t * 23 + i) * 0.08; f.scale.set(0.55 * s, (1.2 + (i %3) * 0.25) * s, 1); f.material.rotation = Math.sin(t * 5 + i) * 0.12; });
    const r = rng(3); sparks.forEach((s, i) => { const ph = r(), sp = 0.6 + r() * 0.8, a = ((t * sp + ph) % 1.6) / 1.6; s.position.set(Math.sin(i * 3 + t * 2) * 0.25 * a + (r() - 0.5) * 0.3, 0.3 + a * 3.2, Math.cos(i * 5 + t) * 0.25 * a + (r() - 0.5) * 0.3); s.material.opacity = (1 - a) * (a > 0.03 ? 1 : 0); });
    light.intensity = 26 + Math.sin(t * 17) * 5 + Math.sin(t * 7.3) * 4;
  };
  return g;
}
export function tent(seed = 1) {
  const g = new THREE.Group();
  const t = ctex(256, 256, (c, w, h) => { c.fillStyle = "#5b6440"; c.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(r() * w, r() * h, 2, 2); } c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth =3; for (let x = 32; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.fillStyle = "rgba(60,40,25,0.5)"; c.fillRect(0, h - 30, w, 30); });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide });
  // ridge tent: triangular prism, closed back, open door flap in front
  const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(0, 2.1); sh.lineTo(1.6, 0); sh.lineTo(-1.6, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: false }); geo.translate(0, 0, -1.6);
  g.add(M(geo, m));
  const door = M(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0, 1.5); s.lineTo(0.5, 0); return s; })()), new THREE.MeshStandardMaterial({ color: "#1a1a14", roughness: 1 })); door.position.z = 1.61; g.add(door);
  const snow = M(new THREE.BoxGeometry(0.5, 0.12, 3.3), new THREE.MeshStandardMaterial({ color: "#e6ecf4", roughness: 0.9 })); snow.position.y = 2.05; g.add(snow);
  const ropeM = new THREE.MeshStandardMaterial({ color: "#c9b78f", roughness: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1.5, 1.5]) { const a = V(sx * 0.9, 1.25, sz), b = V(sx * 2.6, 0, sz * 1.15); const r = M(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.012, 4), ropeM); g.add(r); const peg = M(new THREE.CylinderGeometry(0.03, 0.01, 0.3,6), new THREE.MeshStandardMaterial({ color: "#6b4a30" })); peg.position.copy(b).add(V(0, 0.05, 0)); peg.rotation.z = sx * 0.4; g.add(peg);}
  g.userData.prop = true; return g;
}
export function crate(label = "", seed = 2) {
  const t = ctex(256, 256, (c, w, h) => { c.drawImage(woodTex("#8a6a42", seed).image, 0, 0, w, h); c.strokeStyle = "rgba(40,25,10,0.7)";c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.beginPath(); c.moveTo(6, 6); c.lineTo(w - 6, h - 6); c.stroke(); if (label) { c.fillStyle = "rgba(20,20,20,0.85)"; c.font = "bold 48px sans-serif"; c.textAlign = "center"; c.fillText(label, w / 2, h / 2 + 16); } });
  const b = M(new RoundedBoxGeometry(0.9, 0.55, 0.6, 2, 0.02), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
  const g = new THREE.Group(); b.position.y = 0.275; g.add(b);
  const s = M(new RoundedBoxGeometry(0.88, 0.07, 0.58, 2, 0.03), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); s.position.y = 0.58; g.add(s);
  g.userData.prop = true; return g;
}
export function lantern() {
  const g = new THREE.Group(); const metal = new THREE.MeshStandardMaterial({ color: "#2b2b2b", metalness: 0.6, roughness: 0.4 });
  const post = M(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), new THREE.MeshStandardMaterial({ map: woodTex("#6b4a30", 4) })); post.position.y = 1.1; g.add(post);
  const arm = M(new THREE.BoxGeometry(0.5, 0.05, 0.05), metal); arm.position.set(0.22, 2.1, 0); g.add(arm);
  const cage = M(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 10, 1, true), metal); cage.position.set(0.42, 1.88, 0); g.add(cage);
  const glass = M(new THREE.CylinderGeometry(0.085, 0.1, 0.24, 12), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); glass.position.set(0.42, 1.88, 0); g.add(glass);
  const top = M(new THREE.ConeGeometry(0.14, 0.1, 10), metal); top.position.set(0.42, 2.05, 0); g.add(top);
  const L = new THREE.PointLight("#ffc06a", 6, 7, 1.8); L.position.set(0.42, 1.88, 0.05); g.add(L);
  g.userData.prop = true; return g;
}
export function kettleTripod() {
  const g = new THREE.Group(); const metal = new THREE.MeshStandardMaterial({ color: "#2a2a2a", metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = M(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 6), new THREE.MeshStandardMaterial({ map: woodTex("#5a3b26", 6) })); l.position.set(Math.cos(a) * 0.45, 0.95, Math.sin(a) * 0.45); l.lookAt(0, 2.0, 0);l.rotateX(Math.PI / 2); g.add(l); }
  const pot = M(new THREE.SphereGeometry(0.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), metal); pot.rotation.x = Math.PI; pot.position.y= 1.05; g.add(pot);
  const lid = M(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 18), metal); lid.position.y = 1.08; g.add(lid);
  const chain = M(new THREE.CylinderGeometry(0.008, 0.008, 0.75, 4), metal); chain.position.y = 1.5; g.add(chain);
  g.userData.prop = true; return g;
}
export function rifleStack(rifleFn) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = rifleFn(false); const a = (i / 3) * Math.PI * 2; r.position.set(Math.cos(a) * 0.25, 0.75, Math.sin(a) * 0.25); r.rotation.set(-Math.PI / 2 + 0.28, 0, 0); r.rotation.y = -a + Math.PI / 2; const w = new THREE.Group(); w.add(r); g.add(w); r.rotation.order = "YXZ"; r.rotation.set(-Math.PI / 2 + 0.3, -a - Math.PI / 2, 0); } g.userData.prop = true; return g; }
// ================= BORDER / ARMY =================
export function barbedWire(len = 30, seed = 1) {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ map: woodTex("#5a3b26", 8), roughness: 0.9 }); const wireM = new THREE.MeshStandardMaterial({ color: "#5c5c5c", metalness: 0.6, roughness: 0.5 });
  const r = rng(seed);
  for (let x = -len / 2; x <= len / 2; x += 3) { const p = M(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 7), wood); p.position.set(x, 0.6,0); p.rotation.z = (r() - 0.5) * 0.12; g.add(p); const c = M(new THREE.SphereGeometry(0.08, 8, 5, 0, 7, 0, 1.2), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); c.position.set(x, 1.3, 0); g.add(c); }
  for (const h of [0.35, 0.7, 1.05]) {
     const pts = []; for (let x = -len / 2; x <= len / 2; x += 0.5) pts.push(V(x, h - Math.abs(Math.sin(x / 3 * Math.PI)) * 0.08, 0));
     g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.008, 4), wireM));
     for (let x = -len / 2; x < len / 2; x += 0.35) { const b = M(new THREE.OctahedronGeometry(0.025, 0), wireM); b.position.set(x, h - Math.abs(Math.sin(x / 3 * Math.PI)) * 0.08, 0); b.scale.set(1, 1, 2); b.rotation.y = x * 7; g.add(b); }
  }
  g.userData.prop = true; return g;
}
export function tank(seed = 1) {
  const g = new THREE.Group();
  const camo = ctex(512, 256, (c, w, h) => { c.fillStyle = "#4f5a34"; c.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.1})`; c.fillRect(r() * w, r() * h, 3, 3); } for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(240,244,248,0.85)"; c.beginPath(); c.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); c.fill(); } c.strokeStyle ="rgba(0,0,0,0.35)"; c.lineWidth = 2; for (let x = 20; x < w; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for
(let x = 10; x < w; x += 30) for (let y = 10; y < h; y += 60) { c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); } });
  const olive = new THREE.MeshStandardMaterial({ map: camo, roughness: 0.75, metalness: 0.2 }), dark = new THREE.MeshStandardMaterial({ color: "#262822", roughness: 0.7, metalness: 0.3 }), rubber = new THREE.MeshStandardMaterial({ color: "#1c1c1a", roughness: 0.9 });
  const hull = M(new RoundedBoxGeometry(2.4, 0.85, 4.6, 3, 0.12), olive); hull.position.y = 0.95; g.add(hull);
  const glacis = M(new RoundedBoxGeometry(2.3, 0.5, 0.9, 3, 0.1), olive); glacis.position.set(0, 1.15, 2.35); glacis.rotation.x = 0.6; g.add(glacis);
  for (const sx of [-1, 1]) {
     // track loop as instanced links along a rounded rectangle
     const path = new THREE.CurvePath(); const L = 2.3, R = 0.42;
     path.add(new THREE.LineCurve3(V(0, R * 2, -L), V(0, R * 2, L))); path.add(new THREE.EllipseCurve(0, 0, R, R, Math.PI / 2, -Math.PI / 2, true) && new THREE.CatmullRomCurve3([V(0, R * 2, L), V(0, R * 1.7, L + R * 0.7), V(0, R, L + R), V(0, R * 0.3, L + R * 0.7), V(0, 0,L)]));
     path.add(new THREE.LineCurve3(V(0, 0, L), V(0, 0, -L))); path.add(new THREE.CatmullRomCurve3([V(0, 0, -L), V(0, R * 0.3, -L - R * 0.7), V(0, R, -L - R), V(0, R * 1.7, -L - R * 0.7), V(0, R * 2, -L)]));
     const n = 70, link = new THREE.InstancedMesh(new RoundedBoxGeometry(0.6, 0.08, 0.16, 2, 0.02), rubber, n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
     for (let i = 0; i < n; i++) { const u = i / n, p = path.getPointAt(u), t = path.getTangentAt(u); q.setFromUnitVectors(V(0, 0, 1), t);m4.compose(V(sx * 1.25, p.y + 0.05, p.z), q, V(1, 1, 1)); link.setMatrixAt(i, m4); }
     link.castShadow = true; g.add(link);
     for (let i = 0; i < 5; i++) { const w = M(new THREE.CylinderGeometry(0.33, 0.33, 0.45, 20), dark); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.25, 0.42, -1.7 + i * 0.85); g.add(w); const hub = M(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), olive); hub.rotation.z= Math.PI / 2; hub.position.copy(w.position); g.add(hub); }
     for (const z of [-2.35, 2.35]) { const sp = M(new THREE.CylinderGeometry(0.36, 0.36, 0.42, 12), dark); sp.rotation.z = Math.PI / 2; sp.position.set(sx * 1.25, 0.5, z); g.add(sp); }
     const fender = M(new RoundedBoxGeometry(0.66, 0.06, 4.9, 2, 0.02), olive); fender.position.set(sx * 1.25, 0.96, 0); g.add(fender);
     const box = M(new RoundedBoxGeometry(0.4, 0.3, 0.8, 2, 0.04), olive); box.position.set(sx * 1.25, 1.12, -1.2); g.add(box);
     const lamp = M(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 12), dark); lamp.rotation.x = Math.PI / 2; lamp.position.set(sx * 0.8, 1.42, 2.55); g.add(lamp);
  }
  const tur = M(new THREE.CylinderGeometry(0.85, 0.95, 0.65, 24), olive); tur.position.set(0, 1.7, -0.2); g.add(tur);
  const turTop = M(new THREE.SphereGeometry(0.85, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), olive); turTop.scale.y = 0.3; turTop.position.set(0, 2.02, -0.2); g.add(turTop);
  const hatch = M(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), dark); hatch.position.set(0.25, 2.3, -0.4); g.add(hatch);
  const mantlet = M(new RoundedBoxGeometry(0.6, 0.45, 0.3, 2, 0.08), olive); mantlet.position.set(0, 1.72, 0.7); g.add(mantlet);
  const gun = M(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 14), dark); gun.rotation.x = Math.PI / 2; gun.position.set(0, 1.74, 2.0); g.add(gun);
  const muzzle = M(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), dark); muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 1.74,3.3); g.add(muzzle);
  const ant = M(new THREE.CylinderGeometry(0.01, 0.015, 2.0, 5), dark); ant.position.set(-0.6, 2.9, -0.7); ant.rotation.x = -0.15; g.add(ant);
  const starT = ctex(128, 128, (c) => { c.fillStyle = "#ffffff"; const st = (r0, r1, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r1 : r0; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) *r); } c.fill(); }; st(60, 25, "#ffffff"); st(50, 20, "#c41e1e"); });
  for (const sx of [-1, 1]) { const s = M(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: starT, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); s.position.set(sx * 0.93, 1.72, -0.2); s.rotation.y = sx * Math.PI / 2; g.add(s); }
  const snow = M(new RoundedBoxGeometry(2.2, 0.1, 3.4, 2, 0.05), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); snow.position.set (0, 1.42, -0.6); g.add(snow);
  const snowT = M(new THREE.SphereGeometry(0.7, 18, 6, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); snowT.scale.y = 0.25; snowT.position.set(0, 2.2, -0.2); g.add(snowT);
  g.userData.prop = true; return g;
}
export function signBoard(text, w = 3.2, h = 1.1) {
  const g = new THREE.Group();
  const t = ctex(640, 220, (c, W2, H2) => { c.drawImage(woodTex("#d9c49a", 12).image, 0, 0, W2, H2); c.strokeStyle = "#1d4fa8"; c.lineWidth = 18; c.strokeRect(9, 9, W2 - 18, H2 - 18); c.fillStyle = "#1d4fa8"; c.font = "bold 92px Comic Sans MS, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W2 / 2, H2 / 2 + 6); });
  const wood = new THREE.MeshStandardMaterial({ map: woodTex("#6b4a30", 5) });
  const b = M(new THREE.BoxGeometry(w, h, 0.1), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), wood]); b.position.y = 2.3; g.add(b);
  for (const sx of [-1, 1]) { const p = M(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), wood); p.position.set(sx * w * 0.38, 1.2, -0.08); g.add(p); }
  const s = M(new RoundedBoxGeometry(w * 1.02, 0.14, 0.22, 2, 0.06), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); s.position.y =2.3 + h / 2 + 0.05; g.add(s);
  g.userData.prop = true; return g;
}
export function stripedPost() {
  const tx = ctex(64, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#1d4fa8"; c.fillRect(0, i * 64,w, 64); } });
  const g = new THREE.Group(); const p = M(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 12), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); p.position.y = 1.2; g.add(p);
  const c = M(new THREE.SphereGeometry(0.14, 10, 6, 0, 7, 0, 1.3), new THREE.MeshStandardMaterial({ color: "#e6ecf4" })); c.position.y =2.4; g.add(c);
  g.userData.prop = true; return g;
}
export function smokeColumn(seed = 1) {
  const g = new THREE.Group(); const r = rng(seed);
  const t = ctex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, "rgba(90,90,95,0.8)"); gr.addColorStop(1, "rgba(90,90,95,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  const puffs = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.userData.noGB = true; g.add(s); puffs.push([s, r()]); }
  g.userData.update = (time) => puffs.forEach(([s, ph], i) => { const a = ((time * 0.08 + ph) % 1); s.position.set(Math.sin(i + time * 0.2) * 2 + a * 8, a * 40, 0); s.scale.setScalar(4 + a * 14); s.material.opacity = (1 - a) * 0.7; });
  return g;
}

// =====================================================================================
//  GHOST ARMY additions: summer meadow, river, trees, rubber + steel Shermans, guns, plane,
//  boats, pontoon bridge, speaker truck, bedroom.
// =====================================================================================
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const RB = (w, h, d, r = 0.05, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const add = (g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) => { const x = M(geo, m); x.position.set(...p); x.rotation.set(...r); g.add(x); return x; };
const cyl = (r0, r1, h, s = 16) => new THREE.CylinderGeometry(r0, r1, h, s);

// merge every mesh of a group that shares a material (per bone when `bones`), for crowds
export function bake(root, bones = false) {
  root.updateMatrixWorld(true);
  const holders = new Map(); // holder object -> material -> geometries
  const inst = new THREE.Matrix4(), rel = new THREE.Matrix4();
  const list = []; root.traverse((o) => { if (o.isMesh) list.push(o); });
  for (const o of list) {
    let h = root; if (bones) for (let p = o.parent; p && p !== root; p = p.parent) if (p.name) { h = p; break; }
    if (Array.isArray(o.material)) o.material = o.material[0];
    if (!holders.has(h)) holders.set(h, new Map()); const mm = holders.get(h);
    const key = o.material.uuid + (o.userData.noGB ? "n" : "") + (o.castShadow ? "s" : "");
    if (!mm.has(key)) mm.set(key, { m: o.material, noGB: o.userData.noGB, cs: o.castShadow, ro: o.renderOrder, gs: [] });
    rel.copy(h.matrixWorld).invert().multiply(o.matrixWorld);
    const push = (m4) => { let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(m4); mm.get(key).gs.push(g); };
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, inst); push(rel.clone().multiply(inst)); } else push(rel);
  }
  for (const o of list) o.parent.remove(o);
  for (const [h, mm] of holders) for (const { m, noGB, cs, ro, gs } of mm.values()) { const x = new THREE.Mesh(mergeGeometries(gs), m); x.castShadow = cs; x.receiveShadow = true; x.renderOrder = ro; if (noGB) x.userData.noGB = true; h.add(x); }
  return root;
}
// baked group -> instanced copies; returns {group, set(i, x,y,z, ry, s, sy)}
export function crowd(root, n) {
  bake(root); const g = new THREE.Group(), ims = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const o of root.children.slice()) { const im = new THREE.InstancedMesh(o.geometry, o.material, n); im.castShadow = o.castShadow; im.receiveShadow = true; im.frustumCulled = false; if (o.userData.noGB) im.userData.noGB = true; g.add(im); ims.push(im); }
  g.userData.prop = true;
  return { group: g, set(i, x, y, z, ry = 0, s = 1, sy = s, rz = 0) { m4.compose(V(x, y, z), q.setFromEuler(e.set(0, ry, rz)), V(s, sy, s)); for (const im of ims) { im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; } } };
}

// ================= MEADOW =================
const bumpN = (() => { let t = null; return () => { if (t) return t; const S = 256, h = new Float32Array(S * S), T2 = Math.PI * 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = x / S * T2, b = y / S * T2; h[y * S + x] = SN.noise4d(Math.cos(a) * 2, Math.sin(a) * 2, Math.cos(b) * 2, Math.sin(b) * 2) * 0.6 + SN.noise4d(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(b) * 7, Math.sin(b) * 7) * 0.4; }
  const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = h[y * S + (x + 1) % S] - h[y * S + (x - 1 + S) % S], dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x], l = Math.hypot(dx * 3, dy * 3, 1); im.data.set([(-dx * 3 / l * 0.5 + 0.5) * 255, (-dy * 3 / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], i * 4); }
  g.putImageData(im, 0, 0); t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();
let grassM = null;
export function grassMaterial() {
  if (grassM) return grassM;
  const t = ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); const r = rng(31);
    for (let i = 0; i < 30000; i++) { const x = r() * w, y = r() * h, L = 5 + r() * 12, a = -1.57 + (r() - 0.5) * 1.3, v = r(); g.strokeStyle = v < 0.55 ? `rgba(40,70,20,${0.10 + r() * 0.16})` : `rgba(255,255,190,${0.12 + r() * 0.25})`; g.lineWidth = 1.2 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,95,55,${0.06 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(46, 46);
  const n = bumpN().clone(); n.repeat.set(40, 40); n.needsUpdate = true;
  return (grassM = new THREE.MeshStandardMaterial({ map: t, normalMap: n, normalScale: new THREE.Vector2(0.5, 0.5), vertexColors: true, roughness: 0.95 }));
}
// colFn(x,z,y,color) may repaint (mud, sand...)
export function meadow(size, segs, heightFn, colFn) {
  const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = heightFn(x, z); p.setY(i, y); const n = fbm(x * 0.04 + 3, z * 0.04, 3), n2 = fbm(x * 0.3, z * 0.3 + 7, 2); k.set("#94b85a").offsetHSL(n * 0.03, n * 0.06, n * 0.05 + n2 * 0.025); if (colFn) colFn(x, z, y, k); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, grassMaterial()); m.receiveShadow = true; return m;
}
export function tufts(list, y = () => 0, seed = 4) {
  const r = rng(seed), pos = [], col = [], a = C("#577d2c"), b = C("#a5c75c");
  for (let i = 0; i < 9; i++) { const an = r() * 7, d = r() * 0.12, x = Math.cos(an) * d, z = Math.sin(an) * d, h = 0.16 + r() * 0.2, lx = Math.cos(an) * h * 0.5, lz = Math.sin(an) * h * 0.5, wx = -Math.sin(an) * 0.022, wz = Math.cos(an) * 0.022; pos.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x + lx, h, z + lz); col.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const im = scatter(g, list, y, vcMat({ side: THREE.DoubleSide, roughness: 1 })); im.castShadow = false; return im;
}
export function flowers(list, y = () => 0, colr = "#ffffff") {
  const parts = [paint(cyl(0.008, 0.01, 0.3, 4).translate(0, 0.15, 0), "#5c8a34"), paint(new THREE.SphereGeometry(0.03, 6, 5).translate(0, 0.31, 0), "#f2c12e")];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; parts.push(paint(new THREE.SphereGeometry(0.035, 6, 4).scale(1, 0.35, 1).translate(Math.cos(a) * 0.055, 0.305, Math.sin(a) * 0.055), colr)); }
  const im = scatter(mergeGeometries(parts), list, y, vcMat()); im.castShadow = false; return im;
}
export function leafTreeGeo(seed = 1, h = 7, slim = false) {
  const r = rng(seed), parts = []; const tr = cyl(0.12, 0.26, h * 0.5, 9).translate(0, h * 0.25, 0); parts.push(paint(tr, "#6b4a2e", (c, x, y, z) => c.offsetHSL(0, 0, Math.sin(Math.atan2(z, x) * 7 + y * 2) * 0.05)));
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); parts.push(paint(cyl(0.04, 0.09, h * 0.28, 6).translate(0, h * 0.14, 0).rotateZ(0.7).rotateY(a).translate(0, h * 0.4, 0), "#6b4a2e")); }
  const n = slim ? 6 : 9;
  for (let i = 0; i < n; i++) {
    const s = slim ? h * (0.16 - i * 0.012) : h * (0.17 + r() * 0.08), a = r() * 7, d = slim ? 0.1 : (i ? h * 0.2 : 0); const b = new THREE.IcosahedronGeometry(s, 2), p = b.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = 1 + fbm(x * 2.3 / s * 0.5 + i, z * 2.3 / s * 0.5 + y / s, 2) * 0.32; p.setXYZ(j, x * k, y * k * (slim ? 1.3 : 0.86), z * k); }
    { const nn = b.attributes.normal; for (let j = 0; j < p.count; j++) { const l = Math.hypot(p.getX(j), p.getY(j), p.getZ(j)); nn.setXYZ(j, p.getX(j) / l, p.getY(j) / l, p.getZ(j) / l); } } const cy = slim ? h * (0.35 + i * 0.12) : h * (0.62 + r() * 0.25); b.translate(Math.cos(a) * d, cy, Math.sin(a) * d);
    parts.push(paint(b, ["#74a548", "#82b352", "#679945"][i % 3], (c, x, y, z, ny) => c.offsetHSL(fbm(x, z, 1) * 0.015, 0, (ny > 0.3 ? 0.04 : ny < -0.2 ? -0.09 : 0) + fbm(x * 4, z * 4 + y * 3, 2) * 0.06)));
  }
  return mergeGeometries(parts);
}
const leafM = vcMat({ roughness: 0.95 });
export function grove(list, y = () => 0, seed = 2, slim = false) {
  const g = new THREE.Group(), V3 = 4, b = [[], [], [], []]; list.forEach((t, i) => b[i % V3].push(t));
  b.forEach((l, i) => { if (l.length) g.add(scatter(leafTreeGeo(seed + i * 5, 7, slim), l, y, leafM)); }); return g;
}
export function hedgeGeo(seed = 1) {
  const r = rng(seed), parts = []; for (let i = 0; i < 9; i++) { const s = 0.4 + r() * 0.25, b = new THREE.SphereGeometry(s, 10, 7); b.translate((i - 4) * 0.4, s * 0.8 + r() * 0.3, (r() - 0.5) * 0.35); parts.push(paint(b, i % 2 ? "#6f9d48" : "#639040", (c, x, y, z, ny) => c.offsetHSL(0, 0, (ny > 0.2 ? 0.04 : -0.04) + fbm(x * 5, z * 5 + y, 1) * 0.04))); }
  return mergeGeometries(parts);
}
export function fence(len = 12) {
  const g = new THREE.Group(), w = std("#ffffff", { map: woodTex("#9a7650", 17) }); const r = rng(len);
  for (let x = -len / 2; x <= len / 2; x += 2) add(g, cyl(0.07, 0.08, 1.3, 8), w, [x, 0.62, 0], [0, 0, (r() - 0.5) * 0.1]);
  for (const y of [0.55, 1.0]) for (let x = -len / 2; x < len / 2; x += 2) add(g, RB(2.1, 0.12, 0.05, 0.02), w, [x + 1, y + (r() - 0.5) * 0.06, 0.07], [0, 0, (r() - 0.5) * 0.05]);
  g.userData.prop = true; return g;
}
export function hayBale() {
  const t = ctex(256, 256, (g, w, h) => { g.fillStyle = "#d9b75c"; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 3500; i++) { g.strokeStyle = r() < 0.5 ? "rgba(120,85,25,0.3)" : "rgba(255,240,170,0.4)"; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); g.stroke(); } });
  const g = new THREE.Group(); add(g, cyl(0.8, 0.8, 1.2, 28), std("#ffffff", { map: t, roughness: 1 }), [0, 0.78, 0], [0, 0, Math.PI / 2]); for (const x of [-0.3, 0.3]) add(g, new THREE.TorusGeometry(0.805, 0.015, 6, 36), std("#7a5a2a"), [x, 0.78, 0], [0, Math.PI / 2, 0]); g.userData.prop = true; return g;
}
export function farmhouse() {
  const g = new THREE.Group();
  const wall = ctex(512, 256, (c, w, h) => { noiseFill(c, w, h, "#e8d9b8", 0.08, 8000, 3, 3); const r = rng(8); c.fillStyle = "rgba(170,120,80,0.35)"; for (let i = 0; i < 40; i++) c.fillRect(r() * w, r() * h, 22, 9); });
  const roof = ctex(512, 256, (c, w, h) => { c.fillStyle = "#b2553a"; c.fillRect(0, 0, w, h); const r = rng(4); for (let y = 0; y < h; y += 22) for (let x = 0; x < w; x += 26) { c.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,190,140"},${r() * 0.18})`; c.beginPath(); c.arc(x + (y / 22 % 2) * 13, y, 13, 0, Math.PI); c.fill(); c.strokeStyle = "rgba(60,15,5,0.4)"; c.stroke(); } });
  const wm = std("#ffffff", { map: wall }), rm = std("#ffffff", { map: roof }), dk = std("#3c4a58", { roughness: 0.3 }), tr = std("#7a5434"), sh = std("#4d7a6a");
  add(g, new THREE.BoxGeometry(8, 4, 5.5), wm, [0, 2, 0]); const s = new THREE.Shape(); s.moveTo(-2.75, 0); s.lineTo(0, 2.4); s.lineTo(2.75, 0); s.lineTo(-2.75, 0); add(g, new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }).translate(0, 0, -4).rotateY(Math.PI / 2), wm, [0, 4, 0]);
  for (const k of [-1, 1]) add(g, new THREE.BoxGeometry(8.7, 0.18, 3.95), rm, [0, 5.15, k * 1.45], [k * 0.717, 0, 0]);
  add(g, new THREE.BoxGeometry(0.8, 2, 0.8), std("#9c5a44"), [2.4, 6.4, 0]);
  for (const k of [-1, 1]) { for (const x of [-2.5, 2.5]) { add(g, new THREE.BoxGeometry(1, 1.2, 0.12), dk, [x, 2.4, k * 2.76]); add(g, new THREE.BoxGeometry(1.15, 0.1, 0.2), tr, [x, 1.75, k * 2.8]); for (const q of [-0.8, 0.8]) add(g, new THREE.BoxGeometry(0.5, 1.25, 0.1), sh, [x + q, 2.4, k * 2.8]); } add(g, new THREE.BoxGeometry(1.1, 2.2, 0.14), tr, [0, 1.1, k * 2.77]); }
  g.userData.prop = true; return bake(g);
}
// painted flowing water
export function river(w, d) {
  const t = ctex(512, 512, (g) => { g.fillStyle = "#5fa3c4"; g.fillRect(0, 0, 512, 512); const r = rng(6); for (let i = 0; i < 900; i++) { const x = r() * 512, y = r() * 512, L = 14 + r() * 50; g.strokeStyle = r() < 0.5 ? `rgba(30,85,125,${0.12 + r() * 0.2})` : `rgba(225,245,255,${0.12 + r() * 0.35})`; g.lineWidth = 1.5 + r() * 2.5; for (const o of [0, -512]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + L / 2, y - 5 - r() * 5, x + o + L, y); g.stroke(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 16, d / 16); const n = bumpN().clone(); n.repeat.set(w / 7, d / 7); n.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, normalMap: n, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.28, metalness: 0.05 })); m.receiveShadow = true;
  m.userData.update = (time) => { t.offset.x = -time * 0.06; n.offset.set(-time * 0.09, Math.sin(time) * 0.01); }; return m;
}
export function ribbon(path, y, w, m, lift = 0.02, rep = 1) {
  const cv = new THREE.CatmullRomCurve3(path), L = cv.getLength(), N = Math.max(8, Math.floor(L * 1.5)), pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = cv.getPointAt(i / N), t = cv.getTangentAt(i / N), l = Math.hypot(t.x, t.z), nx = -t.z / l, nz = t.x / l; [-1, 1].forEach((s) => { const x = p.x + nx * w * s / 2, z = p.z + nz * w * s / 2; pos.push(x, y(x, z) + lift, z); uv.push((s + 1) / 2, i / N * L * rep); }); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const k = new THREE.Mesh(g, m); k.receiveShadow = true; return k;
}
let trackM = null;
export function tankTracks(path, y, gap = 3.25) {
  if (!trackM) { const t = ctex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = "rgba(112,82,48,0.92)"; g.fillRect(10, 0, 108, 128); g.fillStyle = "rgba(66,44,24,0.9)"; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(14, i * 32 + 14); g.lineTo(64, i * 32 + 4); g.lineTo(114, i * 32 + 14); g.lineTo(114, i * 32 + 24); g.lineTo(64, i * 32 + 14); g.lineTo(14, i * 32 + 24); g.fill(); } g.fillStyle = "rgba(170,135,85,0.7)"; g.fillRect(6, 0, 7, 128); g.fillRect(115, 0, 7, 128); }); t.wrapT = THREE.RepeatWrapping; trackM = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }); }
  const g = new THREE.Group(), cv = new THREE.CatmullRomCurve3(path);
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 24; i++) { const p = cv.getPointAt(i / 24), t = cv.getTangentAt(i / 24), l = Math.hypot(t.x, t.z); pts.push(V(p.x - t.z / l * gap / 2 * s, 0, p.z + t.x / l * gap / 2 * s)); } const r = ribbon(pts, y, 0.85, trackM, 0.03, 0.9); r.renderOrder = 1; g.add(r); }
  return g;
}

// ================= SHERMANS =================
const starTex = (() => { let t; return () => t || (t = ctex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.fillStyle = "#f4f2e8"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 48 : 122; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); })); })();
const starM = () => new THREE.MeshStandardMaterial({ map: starTex(), transparent: true, alphaTest: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
let SHM = null;
function shermanMats() {
  if (SHM) return SHM;
  const steelT = ctex(512, 512, (c, w, h) => { noiseFill(c, w, h, "#667040", 0.1, 14000, 6, 3); const r = rng(9); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, L = 20 + r() * 70, g = c.createLinearGradient(x, y, x, y + L); g.addColorStop(0, "rgba(60,40,20,0.35)"); g.addColorStop(1, "rgba(60,40,20,0)"); c.fillStyle = g; c.fillRect(x, y, 4 + r() * 5, L); } c.strokeStyle = "rgba(20,22,10,0.4)"; c.lineWidth = 3; for (let x = 0; x < w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let x = 12; x < w; x += 32) for (let y = 12; y < h; y += 128) { c.fillStyle = "rgba(25,28,12,0.55)"; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
  const rubT = ctex(512, 512, (c, w, h) => { noiseFill(c, w, h, "#a5a45f", 0.05, 6000, 8, 3); folds(c, w, h, 12, 0.14, 34); c.strokeStyle = "rgba(45,52,20,0.55)"; c.lineWidth = 5; for (const x of [128, 384]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); stitches(c, x - 10, 0, x - 10, h, "rgba(240,240,190,0.6)"); stitches(c, x + 10, 0, x + 10, h, "rgba(240,240,190,0.6)"); } c.beginPath(); c.moveTo(0, 256); c.lineTo(w, 256); c.stroke(); stitches(c, 0, 246, w, 246, "rgba(240,240,190,0.6)"); });
  for (const t of [steelT, rubT]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (SHM = { steel: new THREE.MeshStandardMaterial({ map: steelT, roughness: 0.7, metalness: 0.2 }), rub: new THREE.MeshStandardMaterial({ map: rubT, roughness: 0.38 }), dark: std("#2b2c26", { metalness: 0.3, roughness: 0.6 }), rdark: std("#5f5f45", { roughness: 0.45 }), tread: std("#1f1f1c", { roughness: 0.9 }), rtread: std("#3a3c30", { roughness: 0.5 }), star: starM(), patch: std("#c9794a", { roughness: 0.6 }), rope: std("#d8c79a", { roughness: 1 }), brass: std("#d0a848", { metalness: 0.7, roughness: 0.3 }), canvas: std("#a59a6c", { roughness: 1 }) });
}
// rubber=true: the inflatable (fat rounded volumes, seams, valve, ropes). Faces +z. ~7.2 long, 3.9 wide, 3.7 high
export function sherman(rubber = false, o = {}) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); b.scale.setScalar(1.35); const m = shermanMats();
  const hullM = rubber ? m.rub : m.steel, dk = rubber ? m.rdark : m.dark, R = rubber ? 0.26 : 0.07, sg = rubber ? 4 : 2;
  // hull: side profile extruded, bevelled (very round for rubber)
  const s = new THREE.Shape(); s.moveTo(-2.2, 0.55); s.lineTo(-2.35, 1.35); s.lineTo(-2.1, 1.6); s.lineTo(1.25, 1.6); s.lineTo(2.2, 0.95); s.lineTo(2.3, 0.6); s.quadraticCurveTo(2.2, 0.35, 1.9, 0.35); s.lineTo(-2.0, 0.35); s.lineTo(-2.2, 0.55);
  const bev = rubber ? 0.16 : 0.04, hg = new THREE.ExtrudeGeometry(s, { depth: 1.55 - bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: rubber ? 6 : 2 }); hg.translate(0, 0, -(1.55 - bev) / 2); hg.rotateY(-Math.PI / 2); { const u = hg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.3, u.getY(i) * 0.4); }
  add(b, hg, hullM);
  // sponsons over the tracks
  for (const sx of [-1, 1]) add(b, RB(0.62, 0.5, 3.5, R, sg), hullM, [sx * 1.0, 1.32, -0.45]);
  for (const sx of [-1, 1]) add(b, RB(0.62, 0.09, 1.2, 0.04, 2), hullM, [sx * 1.02, 1.12, 1.75], [0.12, 0, 0]);
  add(b, cyl(0.3, 0.3, 1.5, 20), hullM, [0, 0.66, 2.05], [0, 0, Math.PI / 2]);
  // running gear
  for (const sx of [-1, 1]) {
    const pts = [[-2.0, 0.98], [1.9, 0.98], [2.28, 0.86], [2.36, 0.6], [2.2, 0.36], [1.5, 0.06], [-1.6, 0.06], [-2.15, 0.3], [-2.32, 0.6], [-2.2, 0.88]]; const cv = new THREE.CatmullRomCurve3(pts.map(([z, y]) => V(0, y, z)), true, "catmullrom", 0.12);
    if (rubber) { const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.27, 0.11, 0, Math.PI * 2, false, 0); const tg = new THREE.TubeGeometry(cv, 90, 0.12, 10, true); const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 2.25); tg.computeVertexNormals(); add(b, tg, m.rtread, [sx * 1.03, 0.03, 0]); const n = 34, im = new THREE.InstancedMesh(RB(0.56, 0.07, 0.09, 0.03, 1), m.rtread, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const p2 = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), nn = V(0, -t.z, t.y); if (i < 0) nn.negate(); q.setFromUnitVectors(V(0, 0, 1), t); m4.compose(V(sx * 1.03, p2.y + 0.03 + t.z * 0.1, p2.z - t.y * 0.1), q, V(1, 1, 1)); im.setMatrixAt(i, m4); } im.castShadow = true; b.add(im); }
    else { const n = 62, im = new THREE.InstancedMesh(RB(0.56, 0.08, 0.17, 0.02, 1), m.tread, n); im.castShadow = true; b.add(im); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); const setT = (off) => { for (let i = 0; i < n; i++) { const u = (((i / n + off) % 1) + 1) % 1, p = cv.getPointAt(u), t = cv.getTangentAt(u); q.setFromUnitVectors(V(0, 0, 1), t); m4.compose(V(sx * 1.03, p.y, p.z), q, V(1, 1, 1)); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; }; setT(0); (g.userData.treads ||= []).push(setT); g.userData.trackLen = cv.getLength() * 1.35; }
    for (let i = 0; i < 3; i++) { const z = -1.3 + i * 1.25; add(b, RB(0.4, 0.34, 0.42, rubber ? 0.14 : 0.05), hullM, [sx * 1.03, 0.62, z]); for (const d of [-0.3, 0.3]) { add(b, cyl(0.25, 0.25, 0.42, 20), dk, [sx * 1.03, 0.34, z + d], [0, 0, Math.PI / 2]); add(b, cyl(0.11, 0.11, 0.48, 12), hullM, [sx * 1.03, 0.34, z + d], [0, 0, Math.PI / 2]); } }
    add(b, cyl(0.31, 0.31, 0.4, rubber ? 20 : 13), dk, [sx * 1.03, 0.6, 1.95], [0, 0, Math.PI / 2]); add(b, cyl(0.13, 0.13, 0.5, 12), hullM, [sx * 1.03, 0.6, 1.95], [0, 0, Math.PI / 2]); add(b, cyl(0.28, 0.28, 0.4, 18), dk, [sx * 1.03, 0.58, -1.95], [0, 0, Math.PI / 2]);
  }
  // turret
  const tur = new THREE.Group(); tur.position.set(0, 1.6, -0.1); b.add(tur); g.userData.turret = tur;
  const tp = [[0.001, 0.86], [0.45, 0.84], [0.74, 0.74], [0.9, 0.5], [0.94, 0.25], [0.88, 0.02], [0.8, -0.04], [0.001, -0.05]].reverse().map(([x, y]) => new THREE.Vector2(x * (rubber ? 1.04 : 1), y)); const tg = new THREE.LatheGeometry(new THREE.SplineCurve(tp).getPoints(rubber ? 26 : 18), 36); tg.scale(0.95, 1, 1.1); add(tur, tg, hullM);
  add(tur, RB(0.9, 0.46, 0.6, rubber ? 0.2 : 0.09, sg), hullM, [0, 0.38, -1.05]); add(tur, RB(0.95, 0.5, 0.36, rubber ? 0.17 : 0.1, sg), hullM, [0, 0.38, 0.95]);
  add(tur, cyl(0.3, 0.32, 0.12, 20), dk, [0.32, 0.86, -0.25]); add(tur, cyl(0.24, 0.24, 0.06, 20), hullM, [0.32, 0.94, -0.25]); add(tur, cyl(0.2, 0.2, 0.08, 18), dk, [-0.38, 0.85, -0.05]);
  for (const sx of [-1, 1]) { add(tur, new THREE.PlaneGeometry(0.62, 0.62), m.star, [sx * (rubber ? 0.985 : 0.945), 0.34, 0], [0, sx * Math.PI / 2, 0]).castShadow = false; add(b, new THREE.PlaneGeometry(0.5, 0.5), m.star, [sx * 1.32, 1.33, -0.6], [0, sx * Math.PI / 2, 0]).castShadow = false; }
  // glacis star, lamps, hull MG, hatches
  add(b, new THREE.PlaneGeometry(0.62, 0.62), m.star, [0, 1.33 + (rubber ? 0.13 : 0.03), 1.73 + (rubber ? 0.1 : 0.03)], [-0.96, 0, 0]).castShadow = false;
  for (const sx of [-1, 1]) { add(b, cyl(0.09, 0.07, 0.1, 14), dk, [sx * 0.62, 1.5, 1.75], [Math.PI / 2, 0, 0]); add(b, cyl(0.2, 0.22, 0.07, 18), hullM, [sx * 0.4, 1.63 + (rubber ? 0.1 : 0), 0.98]); }
  add(b, new THREE.SphereGeometry(0.14, 14, 10), hullM, [-0.42, 1.36, 1.7]); add(b, cyl(0.03, 0.03, 0.35, 8), dk, [-0.42, 1.4, 1.92], [Math.PI / 2 - 0.1, 0, 0]);
  if (!rubber) { add(b, RB(1.6, 0.3, 0.45, 0.12, 3), m.canvas, [0, 1.78, -2.05]); add(b, cyl(0.012, 0.018, 2, 6), dk, [-0.55, 3.2, -0.9], [-0.12, 0, 0]); for (const x of [-0.5, 0, 0.5]) add(b, RB(0.4, 0.05, 0.7, 0.02), dk, [x, 1.64, -1.4]); add(tur, cyl(0.03, 0.03, 0.9, 8), dk, [0.32, 1.16, 0.1], [Math.PI / 2 - 0.15, 0, 0]); add(tur, RB(0.12, 0.14, 0.4, 0.03), dk, [0.32, 1.12, -0.4]); }
  else {
    add(b, cyl(0.055, 0.075, 0.14, 12), m.brass, [1.28, 0.98, -1.75], [0, 0, -Math.PI / 2]); add(b, new THREE.TorusGeometry(0.07, 0.018, 8, 16), m.dark, [1.24, 0.98, -1.75], [0, Math.PI / 2, 0]);
    for (const [p, r, z] of [[[0.55, 1.79, -1.2], [-Math.PI / 2, 0, 0.4], 0.32], [[1.325, 1.25, 0.6], [0, Math.PI / 2, 0.3], 0.26]]) { const pt = add(b, RB(z, z * 0.8, 0.02, 0.01), m.patch, p, r); pt.castShadow = false; }
    const rp = new THREE.Group(); b.add(rp); g.userData.ropes = rp; for (const sx of [-1, 1]) for (const z of [-1.8, 1.8]) { const a = V(sx * 1.25, 1.1, z), c = V(sx * 2.05, 0.02, z * 1.15); rp.add(M(new THREE.TubeGeometry(new THREE.LineCurve3(a, c), 1, 0.014, 5), m.rope)); add(rp, cyl(0.03, 0.012, 0.3, 6), std("#8a6238"), [c.x, 0.08, c.z], [0, 0, sx * 0.35]); }
  }
  // gun: chain of segments so the rubber one can droop
  const gun = new THREE.Group(); gun.position.set(0, 0.42, 1.08); gun.userData.inkGroup = "gun"; tur.add(gun); const segs = [gun]; let p = gun; const r0 = rubber ? 0.135 : 0.085, L = 0.34, N = 7;
  for (let i = 0; i < N; i++) { const rr = r0 * (1 - i * 0.035); add(p, cyl(rr * 0.98, rr, L, 14), i === N - 1 && !rubber ? dk : hullM, [0, 0, L / 2], [Math.PI / 2, 0, 0]); add(p, new THREE.SphereGeometry(rr * 0.99, 14, 10), hullM, [0, 0, L]); const q = new THREE.Group(); q.position.z = L; p.add(q); p = q; segs.push(q); }
  add(p, cyl(r0 * 1.12, r0 * 1.12, 0.2, 16), hullM, [0, 0, 0.03], [Math.PI / 2, 0, 0]); add(p, new THREE.CircleGeometry(r0 * 0.75, 16), std("#111111"), [0, 0, 0.135]);
  g.userData.droop = (k) => segs.forEach((x, i) => (x.rotation.x = i < N ? k * (0.12 + i * 0.05) : 0)); g.userData.body = b; g.userData.muzzle = p;
  if (rubber) g.userData.inflate = (k, wob = 0) => { b.scale.set(1.35 * (1.12 - 0.12 * k + wob * 0.05), 1.35 * (0.1 + 0.9 * k - wob * 0.07), 1.35 * (1.05 - 0.05 * k + wob * 0.03)); g.userData.droop(clamp(1.5 - k * 1.5, 0, 1.4) + wob * 0.3); };
  g.userData.prop = true; return g;
}
export function handPump() {
  const g = new THREE.Group(), red = std("#c8402f", { roughness: 0.4 }), dk = std("#2c2e33", { metalness: 0.4, roughness: 0.5 }), st = std("#c3c8cc", { metalness: 0.7, roughness: 0.25 }), wd = std("#ffffff", { map: woodTex("#a46a34", 5) });
  add(g, RB(0.8, 0.07, 0.34, 0.03), dk, [0, 0.04, 0]); add(g, cyl(0.13, 0.13, 0.95, 22), red, [0, 0.54, 0]); add(g, cyl(0.15, 0.15, 0.08, 22), dk, [0, 0.1, 0]); add(g, cyl(0.15, 0.15, 0.07, 22), dk, [0, 1.02, 0]);
  add(g, new THREE.TorusGeometry(0.135, 0.012, 6, 24), std("#f0e9d2"), [0, 0.75, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(0.135, 0.012, 6, 24), std("#f0e9d2"), [0, 0.35, 0], [Math.PI / 2, 0, 0]);
  add(g, cyl(0.09, 0.09, 0.05, 18), std("#f4f1e6"), [0, 0.42, 0.14], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(0.09, 0.014, 6, 20), st, [0, 0.42, 0.165]); add(g, RB(0.01, 0.07, 0.01, 0.003), red, [0.015, 0.44, 0.17], [0, 0, -0.5]);
  const h = new THREE.Group(); g.add(h); add(h, cyl(0.03, 0.03, 0.75, 12), st, [0, 0.35, 0]); add(h, cyl(0.045, 0.045, 0.8, 14), wd, [0, 0.72, 0], [0, 0, Math.PI / 2]); for (const x of [-0.4, 0.4]) add(h, new THREE.SphereGeometry(0.055, 12, 8), dk, [x, 0.72, 0]);
  g.userData.set = (k) => { h.position.y = lerp(0.42, 0.95, k); }; g.userData.handle = (sx) => g.localToWorld(V(sx * 0.27, h.position.y + 0.72, 0)); g.userData.set(1); g.userData.prop = true; return g;
}
export function hose(a, b, sag = 0) { const g = new THREE.Group(), mid = a.clone().lerp(b, 0.5); const m = std("#26282c", { roughness: 0.6 }); g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.15).setY(0.06), mid.clone().add(V(0.3, 0, 0.5)).setY(0.06), a.clone().lerp(b, 0.85).setY(0.08), b]), 50, 0.045, 8), m)); g.userData.prop = true; return g; }

// ================= ENEMY GUNS / WORKS =================
export function fieldGun() {
  const g = new THREE.Group(), gr = std("#ffffff", { map: ctex(256, 256, (c, w, h) => { noiseFill(c, w, h, "#7b8380", 0.1, 5000, 3, 3); for (let x = 16; x < w; x += 56) for (let y = 16; y < h; y += 112) { c.fillStyle = "rgba(20,24,24,0.5)"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }), metalness: 0.2, roughness: 0.6 }), dk = std("#2a2d30", { metalness: 0.4, roughness: 0.5 }), rb = std("#1c1c1c"), wd = std("#ffffff", { map: woodTex("#6b5138", 6) });
  for (const sx of [-1, 1]) { add(g, new THREE.TorusGeometry(0.62, 0.1, 12, 36), rb, [sx * 1.0, 0.72, 0], [0, Math.PI / 2, 0]); add(g, cyl(0.16, 0.16, 0.26, 18), dk, [sx * 1.0, 0.72, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, RB(0.07, 0.5, 0.07, 0.02), wd, [sx * 1.0, 0.72 + Math.cos(a) * 0.36, Math.sin(a) * 0.36], [a, 0, 0]); } add(g, RB(0.16, 0.16, 2.8, 0.04), gr, [sx * 0.55, 0.45, -1.5], [0.15, sx * -0.22, 0]); add(g, RB(0.3, 0.4, 0.1, 0.03), dk, [sx * 0.88, 0.2, -2.8]); }
  add(g, cyl(0.09, 0.09, 2.0, 12), dk, [0, 0.72, 0], [0, 0, Math.PI / 2]); add(g, RB(0.7, 0.4, 0.8, 0.08), gr, [0, 0.85, 0]);
  const up = new THREE.Group(); up.position.set(0, 1.25, 0); g.add(up); g.userData.up = up;
  for (const sx of [-1, 1]) add(up, RB(0.95, 1.35, 0.07, 0.03), gr, [sx * 0.68, 0.25, 0.5], [-0.12, sx * 0.18, 0]); add(up, RB(0.5, 0.5, 0.07, 0.03), gr, [0, 0.68, 0.5], [-0.12, 0, 0]);
  const br = new THREE.Group(); up.add(br); g.userData.barrel = br;
  add(br, cyl(0.12, 0.17, 3.2, 20), gr, [0, 0.12, 1.5], [Math.PI / 2, 0, 0]); add(br, cyl(0.17, 0.17, 0.4, 20), dk, [0, 0.12, 3.15], [Math.PI / 2, 0, 0]); add(br, cyl(0.1, 0.1, 1.5, 16), dk, [0, -0.14, 0.8], [Math.PI / 2, 0, 0]); add(br, RB(0.42, 0.42, 0.55, 0.06), dk, [0, 0.12, -0.3]); add(br, new THREE.CircleGeometry(0.11, 18), std("#0a0a0a"), [0, 0.12, 3.355]);
  g.userData.muzzle = V(0, 0.12, 3.4); g.userData.prop = true; return g;
}
export function sandbags(len = 4, rows = 3, seed = 1) {
  const r = rng(seed), g = new THREE.Group(), t = std("#ffffff", { map: knitTex("#b9a57c", null), roughness: 1 }), geo = new THREE.SphereGeometry(0.4, 14, 10); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = (v, k) => Math.sign(v) * Math.pow(Math.abs(v) / 0.4, k) * 0.4; p.setXYZ(i, f(p.getX(i), 0.7), f(p.getY(i), 0.8) * 0.42, f(p.getZ(i), 0.8) * 0.62); } geo.computeVertexNormals(); }
  for (let y = 0; y < rows; y++) for (let x = 0; x < len / 0.74 - y * 0.5; x++) add(g, geo, t, [-len / 2 + x * 0.74 + (y % 2) * 0.37 + r() * 0.05, 0.15 + y * 0.28, (r() - 0.5) * 0.12], [0, (r() - 0.5) * 0.3, (r() - 0.5) * 0.12]);
  g.userData.prop = true; return g;
}
export function shellCrate() { const g = crateG("BOOM"); const br = std("#d0a848", { metalness: 0.7, roughness: 0.3 }), rd = std("#8a3a2a"); for (let i = 0; i < 3; i++) { add(g, cyl(0.09, 0.09, 0.6, 16), br, [-0.28 + i * 0.28, 0.65, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.ConeGeometry(0.09, 0.25, 16), rd, [-0.28 + i * 0.28, 0.65, 0.42], [Math.PI / 2, 0, 0]); } return g; }
export function crateG(label = "", w = 1, h = 0.55, d = 0.7) {
  const t = ctex(256, 256, (c, W2, H2) => { c.drawImage(woodTex("#a98a55", 8).image, 0, 0, W2, H2); c.strokeStyle = "rgba(40,25,10,0.7)"; c.lineWidth = 8; c.strokeRect(6, 6, W2 - 12, H2 - 12); for (const y of [90, 170]) { c.lineWidth = 3; c.beginPath(); c.moveTo(6, y); c.lineTo(W2 - 6, y); c.stroke(); } if (label) { c.fillStyle = "rgba(25,20,15,0.85)"; c.font = "bold 58px 'Comic Sans MS', sans-serif"; c.textAlign = "center"; c.fillText(label, W2 / 2, 150); } });
  const g = new THREE.Group(); add(g, RB(w, h, d, 0.02), std("#ffffff", { map: t }), [0, h / 2, 0]); g.userData.prop = true; return g;
}
export function arrowSign(lines, col = "#7a2f22", flip = 1) { // wooden arrow boards on a post
  const g = new THREE.Group(), wd = std("#ffffff", { map: woodTex("#7a5836", 5) }); add(g, cyl(0.09, 0.11, 3.2, 10), wd, [0, 1.6, 0]);
  lines.forEach(([txt, dir], i) => {
    const y = 2.75 - i * 0.95, t = ctex(768, 256, (c, w, h) => { c.drawImage(woodTex("#e2cd9c", 12 + i).image, 0, 0, w, h); c.fillStyle = i ? "#22314a" : col; c.font = `bold ${txt.length > 12 ? 68 : 92}px 'Comic Sans MS', sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const L = txt.split("|"); L.forEach((q, j) => c.fillText(q, w / 2 + dir * (txt.length > 12 ? 4 : -20), h / 2 + (j - (L.length - 1) / 2) * 108 + 6)); });
    const s = new THREE.Shape(); const a = 1.35 * dir; s.moveTo(-a, -0.42); s.lineTo(a, -0.42); s.lineTo(a + 0.45 * dir, 0); s.lineTo(a, 0.42); s.lineTo(-a, 0.42); s.lineTo(-a, -0.42); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); const u = geo.attributes.uv, p = geo.attributes.position; for (let j = 0; j < u.count; j++) u.setXY(j, (p.getX(j) + 1.8) / 3.6, (p.getY(j) + 0.42) / 0.84);
    add(g, geo, std("#ffffff", { map: t }), [dir * 0.3, y, 0.08]); for (const x of [-0.1, 0.1]) add(g, new THREE.SphereGeometry(0.025, 8, 6), std("#444444"), [x, y, 0.17]);
  });
  g.userData.prop = true; return g;
}
// ================= SPY PLANE =================
export function spyPlane() {
  const g = new THREE.Group(); const skin = ctex(512, 256, (c, w, h) => { noiseFill(c, w, h, "#8d9a94", 0.06, 6000, 5, 3); c.fillStyle = "rgba(70,84,72,0.55)"; const r = rng(4); for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 50, 12 + r() * 26, r() * 3, 0, 7); c.fill(); } c.strokeStyle = "rgba(20,25,25,0.4)"; c.lineWidth = 2; for (let x = 0; x < w; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); for (let y = 6; y < h; y += 14) { c.fillStyle = "rgba(20,25,25,0.35)"; c.fillRect(x + 4, y, 2, 2); } } });
  const sk = std("#ffffff", { map: skin, roughness: 0.5, metalness: 0.15 }), dk = std("#26292c", { metalness: 0.4, roughness: 0.4 }), yl = std("#e3b63a"), rb = std("#1b1b1b");
  const pf = [[0.001, 3.05], [0.32, 3.0], [0.62, 2.75], [0.78, 2.2], [0.86, 1.2], [0.86, 0], [0.74, -1.4], [0.48, -3], [0.24, -4.4], [0.06, -4.9], [0.001, -4.95]].reverse().map(([x, y]) => new THREE.Vector2(x, y)); add(g, new THREE.LatheGeometry(new THREE.SplineCurve(pf).getPoints(40), 32), sk, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(g, new THREE.TorusGeometry(0.72, 0.1, 10, 36), yl, [0, 0, 2.45]);
  const w = new THREE.Shape(); w.moveTo(0, -0.95); w.lineTo(4.6, -0.6); w.quadraticCurveTo(5.3, -0.2, 5.1, 0.35); w.lineTo(0, 0.95); w.lineTo(0, -0.95); const wg = new THREE.ExtrudeGeometry(w, { depth: 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }); { const u = wg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.2, u.getY(i) * 0.4); }
  for (const sx of [-1, 1]) { const x = add(g, wg.clone().rotateX(Math.PI / 2), sk, [sx * 0.5, -0.35, 0.7], [0, 0, sx * 0.09]); if (sx < 0) x.rotation.set(0, 0, Math.PI - 0.09); add(g, RB(1.1, 0.24, 0.1, 0.03), yl, [sx * 4.6, 0.02, 0.62], [0, 0, sx * 0.09]); add(g, cyl(0.07, 0.07, 1.5, 10), dk, [sx * 1.7, -1.0, 0.8], [0, 0, sx * -0.12]); add(g, new THREE.TorusGeometry(0.27, 0.12, 10, 24), rb, [sx * 1.78, -1.75, 0.8], [0, Math.PI / 2, 0]); add(g, RB(0.3, 0.8, 0.5, 0.1), sk, [sx * 1.72, -0.85, 0.78]); const t = add(g, wg.clone().rotateX(Math.PI / 2), sk, [sx * 0.15, 0.1, -4.2], [0, 0, 0]); t.scale.set(0.36, 0.7, 0.55); if (sx < 0) t.rotation.z = Math.PI; }
  const f = new THREE.Shape(); f.moveTo(-0.9, 0); f.lineTo(0.7, 0); f.lineTo(-0.3, 1.3); f.quadraticCurveTo(-0.9, 1.5, -1.0, 1.0); f.lineTo(-0.9, 0); add(g, new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).translate(0, 0, -0.05).rotateY(-Math.PI / 2), sk, [0, 0.1, -4.2]);
  add(g, new THREE.TorusGeometry(0.52, 0.09, 10, 30), std("#6b4a30"), [0, 0.8, 0.1], [Math.PI / 2, 0, 0]); add(g, new THREE.CircleGeometry(0.52, 24), std("#191512"), [0, 0.79, 0.1], [-Math.PI / 2, 0, 0]);
  const gl = add(g, new THREE.SphereGeometry(0.55, 24, 10, Math.PI * 1.08, Math.PI * 0.84, 0.35, 1.2), new THREE.MeshStandardMaterial({ color: "#bfe6f5", transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide }), [0, 0.62, 0.42], [0, 0, 0]); gl.scale.set(1, 1.1, 1); gl.castShadow = false;
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) add(g, cyl(0.05, 0.05, 0.3, 8), dk, [sx * 0.78, 0.15 - i * 0.02, 1.9 - i * 0.28], [0.6, 0, sx * -0.9]);
  add(g, RB(0.34, 0.3, 0.6, 0.06), dk, [0, -0.95, -0.3]); add(g, cyl(0.17, 0.2, 0.3, 18), dk, [0, -1.18, -0.3]); add(g, new THREE.CircleGeometry(0.14, 18), std("#6fc0ff", { emissive: "#1c5a8a" }), [0, -1.335, -0.3], [Math.PI / 2, 0, 0]);
  const pr = new THREE.Group(); pr.position.z = 3.1; g.add(pr); add(pr, new THREE.SphereGeometry(0.3, 20, 14).scale(1, 1, 1.4), yl); for (let i = 0; i < 3; i++) { const b = add(pr, RB(0.18, 1.5, 0.05, 0.02), dk, [0, 0, 0]); b.geometry = b.geometry.clone().translate(0, 0.85, 0); b.rotation.z = i * Math.PI * 2 / 3; }
  const dt = ctex(256, 256, (c) => { const q = c.createRadialGradient(128, 128, 20, 128, 128, 126); q.addColorStop(0, "rgba(40,40,45,0.5)"); q.addColorStop(0.85, "rgba(60,60,65,0.22)"); q.addColorStop(0.95, "rgba(230,190,60,0.5)"); q.addColorStop(1, "rgba(60,60,65,0)"); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }); const ds = new THREE.Mesh(new THREE.CircleGeometry(1.65, 40), new THREE.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, side: THREE.DoubleSide })); ds.userData.noGB = true; ds.position.z = 3.12; g.add(ds);
  g.userData.blades = pr; g.userData.update = (t) => (pr.rotation.z = t * 27); g.userData.prop = true; return g;
}
// ================= CROSSING =================
export function assaultBoat() {
  const g = new THREE.Group(), m = std("#ffffff", { map: ctex(512, 256, (c, w, h) => { noiseFill(c, w, h, "#8a8f86", 0.08, 6000, 2, 3); c.strokeStyle = "rgba(20,25,25,0.45)"; c.lineWidth = 3; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }), roughness: 0.65 }), wd = std("#ffffff", { map: woodTex("#8a6a42", 7) }), dk = std("#2b2e30");
  for (const sx of [-1, 1]) { add(g, RB(0.16, 1.4, 6.0, 0.05), m, [sx * 1.45, 0.55, 0]); add(g, RB(0.26, 0.12, 6.1, 0.05), dk, [sx * 1.45, 1.28, 0]); for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(0.22, 0.08, 8, 20), std("#1d1d1d"), [sx * 1.6, 0.6, -2.1 + i * 1.4], [0, Math.PI / 2, 0]); }
  add(g, RB(2.9, 0.16, 6, 0.05), wd, [0, 0.1, 0]); add(g, RB(2.9, 1.4, 0.16, 0.05), m, [0, 0.55, -2.95]); add(g, RB(2.9, 1.7, 0.16, 0.05), m, [0, 0.8, 3.15], [0.32, 0, 0]); add(g, new THREE.PlaneGeometry(0.8, 0.8), starM(), [0, 0.95, 3.31], [0.32, 0, 0]).castShadow = false; for (const y of [0.5, 0.9]) add(g, RB(2.9, 0.08, 0.06, 0.02), dk, [0, y + 0.5, 3.33 + y * 0.12], [0.32, 0, 0]);
  add(g, RB(0.9, 0.8, 0.6, 0.08), dk, [0, 0.75, -2.5]); g.userData.prop = true; return g;
}
export function pontoonBridge(len, w = 4.6) { // along z, deck top at y=0
  const g = new THREE.Group(), wd = std("#ffffff", { map: woodTex("#a98a5c", 4) }), rb = std("#59603f", { roughness: 0.5 }), st = std("#4c5258", { metalness: 0.4, roughness: 0.5 });
  const n = Math.floor(len / 0.42), pl = new THREE.InstancedMesh(RB(w, 0.1, 0.38, 0.03, 1), wd, n), m4 = new THREE.Matrix4(); const r = rng(5); for (let i = 0; i < n; i++) { m4.makeRotationY((r() - 0.5) * 0.02).setPosition((r() - 0.5) * 0.1, -0.05, -len / 2 + i * 0.42); pl.setMatrixAt(i, m4); } pl.castShadow = pl.receiveShadow = true; g.add(pl);
  for (const x of [-1.5, 1.5]) add(g, RB(0.25, 0.25, len, 0.04), st, [x, -0.22, 0]); for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) add(g, RB(0.18, 0.18, len, 0.04), wd, [x, 0.08, 0]);
  for (let z = -len / 2 + 1.5; z < len / 2; z += 3.4) for (const k of [-0.45, 0.45]) { add(g, new THREE.CapsuleGeometry(0.42, w + 1.6, 8, 18), rb, [0, -0.62, z + k], [0, 0, Math.PI / 2]); }
  g.userData.prop = true; return g;
}
// ================= NIGHT: SPEAKER TRUCK =================
export function speakerTruck() {
  const g = new THREE.Group(), m = shermanMats(), ol = m.steel, dk = m.dark, rb = m.tread, wd = std("#ffffff", { map: woodTex("#6b5a3a", 3) }), cone = std("#d8d2be", { roughness: 0.6 });
  add(g, RB(2.3, 0.3, 6.2, 0.06), dk, [0, 0.95, 0]); add(g, RB(1.7, 1.0, 1.7, 0.16, 4), ol, [0, 1.55, 2.5]); for (let i = 0; i < 7; i++) add(g, RB(0.08, 0.7, 0.06, 0.02), dk, [-0.54 + i * 0.18, 1.5, 3.38]); add(g, RB(2.2, 1.5, 1.3, 0.12, 3), ol, [0, 1.95, 1.0]); add(g, RB(1.9, 0.55, 0.06, 0.03), std("#9fc6d6", { roughness: 0.1 }), [0, 2.3, 1.66]); add(g, RB(2.5, 0.2, 0.25, 0.05), dk, [0, 0.95, 3.5]);
  for (const sx of [-1, 1]) { for (const z of [2.4, -1.0, -2.3]) { add(g, new THREE.TorusGeometry(0.42, 0.18, 12, 28), rb, [sx * 1.15, 0.6, z], [0, Math.PI / 2, 0]); add(g, cyl(0.26, 0.26, 0.3, 14), ol, [sx * 1.15, 0.6, z], [0, 0, Math.PI / 2]); } add(g, RB(0.55, 0.1, 1.5, 0.05), ol, [sx * 1.15, 1.2, 2.4]); add(g, cyl(0.15, 0.12, 0.14, 16), std("#ffe9a8", { emissive: "#ffcf60", emissiveIntensity: 1.2 }), [sx * 0.72, 1.75, 3.42], [Math.PI / 2, 0, 0]); add(g, new THREE.PlaneGeometry(0.7, 0.7), starM(), [sx * 1.11, 1.8, 1.0], [0, sx * Math.PI / 2, 0]).castShadow = false; }
  add(g, RB(2.4, 0.5, 3.4, 0.06), wd, [0, 1.35, -1.5]);
  const sp = new THREE.Group(); sp.position.set(0, 1.6, -1.5); g.add(sp); g.userData.sp = sp; // horn wall, facing +x
  add(sp, RB(0.8, 2.5, 3.2, 0.08), std("#ffffff", { map: woodTex("#5c4a2e", 9) }), [0, 1.3, 0]);
  const prof = [[0.12, -0.35], [0.16, -0.1], [0.26, 0.12], [0.5, 0.3], [0.58, 0.34], [0.56, 0.38], [0.47, 0.36], [0.22, 0.16], [0.1, -0.06], [0.001, -0.08]].map(([x, y]) => new THREE.Vector2(x, y)); const cones = []; for (const y of [0.72, 1.95]) for (const z of [-0.8, 0.8]) { const c = new THREE.Group(); c.position.set(0.5, y, z); c.rotation.z = -Math.PI / 2; add(c, new THREE.LatheGeometry(prof, 32), cone).material.side = THREE.DoubleSide; add(c, new THREE.SphereGeometry(0.15, 16, 10), dk, [0, 0.0, 0]); sp.add(c); cones.push(c); }
  g.userData.cones = cones; g.userData.prop = true; return g;
}
export function potCactus() { const g = new THREE.Group(), gr = std("#4f9a4a"), cl = std("#c4683c"), sp = std("#f3efd8"); add(g, cyl(0.2, 0.15, 0.26, 20), cl, [0, 0.13, 0]); add(g, cyl(0.225, 0.225, 0.07, 20), cl, [0, 0.27, 0]); const c = [[0, 0.62, 0, 0.13, 0.5], [0.2, 0.7, 0, 0.065, 0.16], [-0.2, 0.6, 0, 0.065, 0.16]]; for (const [x, y, z, r, h] of c) { add(g, new THREE.CapsuleGeometry(r, h, 8, 16), gr, [x, y, z]); const n = r > 0.1 ? 34 : 12; for (let i = 0; i < n; i++) { const a = i * 2.4, yy = y + (i / n - 0.5) * (h + r), d = V(Math.cos(a), 0.15, Math.sin(a)); const s = M(new THREE.ConeGeometry(0.008, 0.07, 4), sp); s.position.set(x + d.x * r, yy, z + d.z * r); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(s); } } add(g, cyl(0.055, 0.055, 0.12, 10), gr, [0.13, 0.62, 0], [0, 0, Math.PI / 2]); add(g, cyl(0.055, 0.055, 0.12, 10), gr, [-0.13, 0.52, 0], [0, 0, Math.PI / 2]); add(g, new THREE.SphereGeometry(0.06, 10, 8), std("#ee6fa0"), [0, 1.02, 0]); g.userData.prop = true; return g; }
export function duckRing() { const g = new THREE.Group(), y = std("#ffd23a", { roughness: 0.3 }), o = std("#f08a24", { roughness: 0.3 }); add(g, new THREE.TorusGeometry(0.72, 0.24, 18, 44), y, [0, 0, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.SphereGeometry(0.17, 18, 12).scale(1, 1.6, 1), y, [0, 0.3, 0.82]); add(g, new THREE.SphereGeometry(0.28, 24, 16), y, [0, 0.62, 0.86]); add(g, new THREE.ConeGeometry(0.12, 0.24, 14).scale(1.3, 1, 0.6), o, [0, 0.58, 1.2], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.045, 10, 8), std("#111111"), [s * 0.14, 0.7, 1.08]); add(g, new THREE.ConeGeometry(0.16, 0.35, 12), y, [0, 0.2, -0.95], [-0.9, 0, 0]); g.userData.prop = true; return g; }
export function trackRoller() { const g = new THREE.Group(), m = shermanMats(), wd = std("#ffffff", { map: woodTex("#9a6a3a", 5) }); const w = new THREE.Group(); w.position.y = 0.5; g.add(w); for (const sx of [-1, 1]) { add(w, cyl(0.42, 0.42, 0.62, 24), m.dark, [sx * 0.75, 0, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(w, RB(0.64, 0.09, 0.12, 0.02), m.tread, [sx * 0.75, Math.cos(a) * 0.45, Math.sin(a) * 0.45], [a, 0, 0]); } } add(w, cyl(0.06, 0.06, 2.4, 12), m.brass, [0, 0, 0], [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) add(g, cyl(0.04, 0.04, 1.75, 8), wd, [sx * 0.24, 0.92, -0.78], [-1.05, 0, 0]); add(g, cyl(0.045, 0.045, 0.75, 10), wd, [0, 1.36, -1.54], [0, 0, Math.PI / 2]); g.userData.wheel = w; g.userData.prop = true; return g; }
// ================= BEDROOM (coat on a chair) =================
export function bedroom() {
  const g = new THREE.Group(); const wp = ctex(512, 512, (c) => { c.fillStyle = "#6f86a8"; c.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 64) { c.fillStyle = "rgba(255,255,255,0.10)"; c.fillRect(x, 0, 30, 512); for (let y = 20; y < 512; y += 64) { c.fillStyle = "rgba(255,230,180,0.4)"; c.beginPath(); c.arc(x + 47, y + (x / 64 % 2) * 32, 6, 0, 7); c.fill(); } } }); wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(3, 2);
  const wall = std("#ffffff", { map: wp, roughness: 1 }), fl = std("#ffffff", { map: (() => { const t = woodTex("#8a5a34", 8).clone(); t.repeat.set(2, 5); t.needsUpdate = true; return t; })() }), wd = std("#ffffff", { map: woodTex("#7a4a28", 6) }), wh = std("#e9ecf2"), bl = std("#ffffff", { map: knitTex("#a34a4a", "#e8d9b0") });
  add(g, new THREE.BoxGeometry(10, 0.2, 10), fl, [0, -0.1, 0]); add(g, new THREE.BoxGeometry(10, 5.5, 0.2), wall, [0, 2.75, -4]); add(g, new THREE.BoxGeometry(0.2, 5.5, 10), wall, [-4.2, 2.75, 0]); add(g, RB(10, 0.3, 0.1, 0.03), wd, [0, 0.15, -3.87]);
  const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.2), new THREE.MeshBasicMaterial({ map: ctex(256, 330, (c) => { const q = c.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, "#0d1a44"); q.addColorStop(1, "#35549a"); c.fillStyle = q; c.fillRect(0, 0, 256, 330); const r = rng(2); c.fillStyle = "#fff"; for (let i = 0; i < 50; i++) c.fillRect(r() * 256, r() * 240, 2, 2); c.fillStyle = "#f6f0cf"; c.beginPath(); c.arc(170, 90, 42, 0, 7); c.fill(); c.fillStyle = "rgba(180,170,130,0.5)"; for (const [x, y, s] of [[160, 80, 9], [185, 100, 7], [172, 112, 5]]) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } }) })); wn.position.set(1.6, 2.9, -3.88); g.add(wn); for (const [w, h, x, y] of [[1.95, 0.14, 0, 1.15], [1.95, 0.14, 0, -1.15], [0.14, 2.4, -0.92, 0], [0.14, 2.4, 0.92, 0], [0.08, 2.3, 0, 0], [1.8, 0.08, 0, 0]]) add(g, RB(w, h, 0.14, 0.03), wh, [1.6 + x, 2.9 + y, -3.84]); for (const s of [-1, 1]) { const c = add(g, new THREE.CylinderGeometry(0.28, 0.42, 2.9, 14, 1), std("#b7655a", { roughness: 1 }), [1.6 + s * 1.3, 2.75, -3.75]); c.scale.z = 0.35; }
  // chair with coat + hat = "a person"
  const ch = new THREE.Group(); ch.position.set(1.2, 0, -2.4); ch.rotation.y = -0.25; g.add(ch); for (const x of [-0.45, 0.45]) { add(ch, cyl(0.05, 0.045, 1.0, 10), wd, [x, 0.5, 0.45]); add(ch, cyl(0.055, 0.045, 2.5, 10), wd, [x, 1.25, -0.42]); } add(ch, RB(1.05, 0.1, 1.0, 0.04), wd, [0, 1.0, 0]); for (const y of [1.5, 1.9, 2.3]) add(ch, RB(0.95, 0.16, 0.06, 0.03), wd, [0, y, -0.42]);
  const cm = TM(ctex(512, 512, (c, w, h) => { noiseFill(c, w, h, "#4d4a55", 0.1, 12000, 4, 3); folds(c, w, h, 5, 0.25, 40); c.strokeStyle = "rgba(0,0,0,0.6)"; c.lineWidth = 6; c.beginPath(); c.moveTo(256, 0); c.lineTo(256, 512); c.stroke(); })); const cp = [[0.001, 2.75], [0.2, 2.72], [0.34, 2.58], [0.62, 2.35], [0.66, 1.9], [0.6, 1.5], [0.72, 1.05], [0.8, 0.45], [0.74, 0.38], [0.001, 0.4]].reverse().map(([x, y]) => new THREE.Vector2(x, y)); const co = add(ch, new THREE.LatheGeometry(new THREE.SplineCurve(cp).getPoints(40), 40, Math.PI), cm, [0, 0, -0.2]); co.scale.z = 0.62; for (const s of [-1, 1]) { add(ch, new THREE.CapsuleGeometry(0.17, 1.15, 8, 16), cm, [s * 0.72, 1.62, -0.15], [0.1, 0, s * 0.16]); add(ch, new THREE.CylinderGeometry(0.19, 0.2, 0.16, 16), std("#2c2a33"), [s * 0.83, 0.98, -0.21], [0.1, 0, s * 0.16]); add(ch, RB(0.24, 0.55, 0.06, 0.03), std("#38353f"), [s * 0.15, 2.28, 0.17], [-0.2, 0, s * 0.45]); } for (const y of [1.0, 1.4, 1.8]) add(ch, cyl(0.045, 0.045, 0.03, 12), std("#c9a24a", { metalness: 0.6, roughness: 0.3 }), [0.12, y, 0.27], [Math.PI / 2, 0, 0]);
  add(ch, cyl(0.62, 0.62, 0.05, 32), std("#3a3340"), [0, 2.92, -0.2], [0.1, 0, 0]); add(ch, cyl(0.32, 0.38, 0.42, 28), std("#3a3340"), [0, 3.12, -0.2], [0.1, 0, 0]); add(ch, cyl(0.385, 0.39, 0.1, 28), std("#a34a4a"), [0, 2.99, -0.2], [0.1, 0, 0]);
  // bed
  const bd = new THREE.Group(); bd.position.set(-1.9, 0, 1.0); g.add(bd); add(bd, RB(2.3, 0.5, 4.2, 0.08), wd, [0, 0.45, 0]); add(bd, RB(2.2, 0.45, 4.1, 0.2, 4), wh, [0, 0.85, 0]); add(bd, RB(2.4, 1.9, 0.18, 0.08), wd, [0, 1.0, 2.1]); add(bd, RB(2.4, 1.2, 0.18, 0.08), wd, [0, 0.7, -2.1]); g.userData.bed = bd; g.userData.blanket = bl;
  const rug = add(g, cyl(1.6, 1.6, 0.04, 40), std("#ffffff", { map: knitTex("#8a5a7a", "#e8d9b0") }), [1.0, 0.02, 0.2]); rug.castShadow = false;
  g.userData.prop = true; return g;
}

// ================= BOCAGE (hedgerow country) =================
const strip = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k); return g; };
export const BANK = { h: 3.6, w: 2.5 };
// raised earth bank along x: noisy closed mound, strata, roots crawling out, embedded rocks, grassy crown
export function bankGeo(len = 9, seed = 1, rich = true) {
  const r = rng(seed), nx = Math.round(len * (rich ? 2.6 : 1.1)), na = rich ? 18 : 8, P = [], I = [], parts = [];
  const surf = (x, a, k = 1) => { const e = Math.min(1, (len / 2 - Math.abs(x)) / 0.7), tp = 0.72 + 0.28 * Math.sqrt(Math.max(0, e)), n = fbm(x * 0.45 + seed * 9, a * 1.4, 3) * 0.34 + fbm(x * 1.7 + seed, a * 4, 2) * 0.14; return V(x, Math.pow(Math.max(0, Math.sin(a)), 0.62) * BANK.h * tp * (1 + n * 0.35) * k - 0.1, Math.cos(a) * (BANK.w + n) * tp * k); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) { const p = surf(-len / 2 + (i / nx) * len, (j / na) * Math.PI); P.push(p.x, p.y, p.z); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const e of [0, 1]) { const c = P.length / 3, x = (e ? 1 : -1) * (len / 2 + 0.25); P.push(x, 1.4, 0); const o = e ? nx * (na + 1) : 0; for (let j = 0; j < na; j++) e ? I.push(c, o + j + 1, o + j) : I.push(c, o + j, o + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const grass = C("#7fa64a"); parts.push(strip(paint(g, "#96683c", (c, x, y, z, ny) => { const l = fbm(x * 1.1 + seed, y * 2.6 + z, 3); c.offsetHSL(l * 0.02, 0, l * 0.09 + Math.sin(y * 7 + x * 0.6) * 0.018 - (y < 0.5 ? 0.05 : 0)); const q = clamp((y / BANK.h - 0.74 + l * 0.22) * 6, 0, 1); if (q > 0) c.lerp(grass, q); })));
  if (rich) {
    for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, x0 = (r() - 0.5) * (len - 1.2), pts = []; let x = x0, a = s > 0 ? 1.25 - r() * 0.25 : Math.PI - 1.25 + r() * 0.25; for (let k = 0; k < 6; k++) { const p = surf(x, a, 1.012); pts.push(p); x += (r() - 0.5) * 0.7; a += s * -0.19 * (0.7 + r() * 0.6); } parts.push(strip(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.05 + r() * 0.05, 5), "#5b3c24", (c, x2, y2) => c.offsetHSL(0, 0, Math.sin(y2 * 30) * 0.03)))); }
    for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, a = s > 0 ? 0.2 + r() * 0.75 : Math.PI - 0.2 - r() * 0.75, p = surf((r() - 0.5) * (len - 1), a), q = 0.16 + r() * 0.3, b = new THREE.IcosahedronGeometry(q, 1), bp = b.attributes.position; for (let j = 0; j < bp.count; j++) { const n = 1 + fbm(bp.getX(j) * 3 + i, bp.getY(j) * 3 + bp.getZ(j) * 2, 2) * 0.4; bp.setXYZ(j, bp.getX(j) * n * 1.25, bp.getY(j) * n * 0.85, bp.getZ(j) * n); } b.computeVertexNormals(); b.translate(p.x, p.y, p.z); parts.push(strip(paint(b, ["#9a968c", "#857f74", "#b0a998"][i % 3], (c, x, y) => c.offsetHSL(0, 0, fbm(x * 5, y * 5, 1) * 0.05)))); }
  }
  return mergeGeometries(parts);
}
export function bankVeg(len = 9, seed = 1, lo = false) { // thick hedge crown with a few saplings
  const r = rng(seed * 7 + 3), parts = [];
  if (lo) { for (const q of [-2.4, 2.6]) parts.push(strip(paint(cyl(0.12, 0.2, 2.2, 6).translate(q, BANK.h + 0.9, 0), "#6b4a2e")));
    for (let i = 0; i < 25; i++) { const tr = i > 12, s = tr ? 0.8 + r() * 0.3 : 0.85 + r() * 0.35, b = leafBall(s, 1, seed + i, ["#6f9d48", "#639040", "#7aa850"][i % 3]); b.scale(1.15, tr ? 0.85 : 0.95, 1.25); b.translate(tr ? (i % 2 ? -2.4 : 2.6) + Math.cos(i * 2.2) * 0.85 : -len / 2 + 0.6 + i * (len - 1.2) / 12, tr ? BANK.h + 1.8 + (i % 3) * 0.55 : BANK.h + 0.1 + r() * 0.5, (r() - 0.5) * 0.7); parts.push(b); } return mergeGeometries(parts); } const n = Math.round(len / 1.5);
  for (let i = 0; i < n; i++) for (const z of [-0.75, 0.55]) { const g = strip(hedgeGeo(seed * 11 + i * 3 + (z > 0 ? 1 : 0))); g.scale(0.72, 1.15 + r() * 0.45, 1.7); g.rotateY((r() - 0.5) * 0.5); g.translate(-len / 2 + 0.75 + i * (len - 1.5) / Math.max(1, n - 1), BANK.h - 0.75, z + (r() - 0.5) * 0.4); parts.push(g); }
  for (let i = 0; i < 2; i++) { const g = strip(leafTreeGeo(seed + i * 5, 4.2 + r() * 1.4)); g.translate((r() - 0.5) * (len - 2), BANK.h - 0.5, (r() - 0.5) * 0.8); parts.push(g); }
  return mergeGeometries(parts);
}
export function leafBall(s, det, seed, col) { const b = new THREE.IcosahedronGeometry(s, det), p = b.attributes.position, nn = b.attributes.normal; for (let j = 0; j < p.count; j++) { const x = p.getX(j) / s, y = p.getY(j) / s, z = p.getZ(j) / s, n = 1 + fbm(x * 1.6 + seed * 3, y * 1.6 + z * 1.3, 2) * 0.38; nn.setXYZ(j, x, y, z); p.setXYZ(j, x * s * n, y * s * n, z * s * n); } return strip(paint(b, col, (c, x, y, z, ny) => c.offsetHSL(0, 0, ny * 0.05 + fbm(x * 3, z * 3 + y * 2, 1) * 0.04))); }
export const earthM = vcMat({ roughness: 1 });
export function chunkGeo(seed = 1, leaf = false) {
  if (leaf) { const ps = []; for (let k = 0; k < 4; k++) ps.push(leafBall(0.62, 2, seed + k, ["#74a548", "#679945"][k % 2]).translate(Math.cos(k * 1.7) * 0.45, Math.sin(k * 2.3) * 0.35, Math.sin(k * 1.7) * 0.4)); return mergeGeometries(ps); }
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + fbm(p.getX(i) * 1.5 + seed * 5, p.getY(i) * 1.5 + p.getZ(i), 2) * 0.5; p.setXYZ(i, p.getX(i) * n * 1.1, p.getY(i) * n * 0.85, p.getZ(i) * n); } g.computeVertexNormals();
  return strip(paint(g, seed % 3 === 2 ? "#8f897c" : "#8b5f36", (c, x, y, z, ny) => { c.offsetHSL(0, 0, fbm(x * 3, z * 3 + y * 2, 2) * 0.09); if (seed % 3 === 0 && y > 0.45) c.set("#7fa64a"); }));
}
// flying debris: pure function of time a; lands on the ground
export function debris(n = 90, seed = 1) {
  const g = new THREE.Group(), kinds = [chunkGeo(3), chunkGeo(4), chunkGeo(5), chunkGeo(7, true)], ims = kinds.map((k) => { const im = new THREE.InstancedMesh(k, earthM, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; }), r = rng(seed), D = [];
  for (let i = 0; i < n; i++) D.push({ x: (r() - 0.5) * 5, y: 0.4 + r() * 4.2, vx: (r() - 0.5) * 7, vy: 1.5 + r() * 7.5, vz: 3 + r() * 9, s: (0.16 + r() * r() * 0.62), rx: r() * 9 - 4, rz: r() * 9 - 4, k: i % 4 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  g.userData.set = (a, o, dir = 1, pw = 1, fr = 1, sz = 1) => { const c = [0, 0, 0, 0]; D.forEach((d, i) => { if (i >= fr * n) return; const s = d.s * sz * (d.k === 3 ? 1.5 : 1), fl = s * 0.4, G = 15, vy = d.vy * pw, tl = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, d.y - fl))) / G, t = Math.min(a, tl); m4.compose(V(o.x + d.x + d.vx * pw * t, o.y + Math.max(fl, d.y + vy * t - G / 2 * t * t), o.z + dir * d.vz * pw * t), q.setFromEuler(e.set(d.rx * t, d.rz * t * 0.6, d.rz * t)), V(s, s, s)); ims[d.k].setMatrixAt(c[d.k]++, m4); }); ims.forEach((im, i) => { im.count = c[i]; im.instanceMatrix.needsUpdate = true; }); };
  return g;
}
// ================= RHINO TEETH / BEACH OBSTACLES =================
let rustM = null; const rust = () => { if (rustM) return rustM; const t = ctex(256, 256, (c, w, h) => { noiseFill(c, w, h, "#70707a", 0.13, 7000, 5, 3); const r = rng(12); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "170,92,48" : "60,62,70"},${0.15 + r() * 0.25})`; c.beginPath(); c.ellipse(r() * w, r() * h, 5 + r() * 24, 3 + r() * 12, r() * 3, 0, 7); c.fill(); } }); return (rustM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.35 })); };
export function rhinoTeeth() {
  const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: "#aeb6bd", roughness: 0.32, metalness: 0.55 }), ru = rust(), wl = std("#d9a24a", { metalness: 0.5, roughness: 0.4 });
  add(g, RB(4.1, 0.34, 0.3, 0.04), ru, [0, 0.95, 3.42]); add(g, RB(4.1, 0.08, 0.5, 0.02), ru, [0, 1.13, 3.4]); add(g, RB(4.1, 0.08, 0.5, 0.02), ru, [0, 0.77, 3.4]);
  for (const x of [-1.0, 1.0]) add(g, RB(0.24, 0.3, 0.7, 0.03), ru, [x, 0.95, 3.1]);
  const s = new THREE.Shape(); s.moveTo(0, -0.42); s.lineTo(0, 0.42); s.lineTo(0.5, 0.34); s.lineTo(1.5, -0.06); s.lineTo(1.5, -0.14); s.lineTo(0.4, -0.38); s.lineTo(0, -0.42);
  const tg = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -0.07).rotateY(-Math.PI / 2);
  for (const x of [-1.85, -0.95, 0, 0.95, 1.85]) { const big = Math.abs(x) > 1.5 ? 1.12 : 0.95, t = add(g, tg, st, [x, 0.97, 3.52]); t.scale.set(1, big, big); add(g, RB(0.3, 0.62, 0.1, 0.03), ru, [x, 0.97, 3.58]); for (let k = 0; k < 5; k++) for (const q of [-1, 1]) add(g, new THREE.SphereGeometry(0.045, 8, 6), wl, [x + q * 0.11, 0.75 + k * 0.11, 3.64]); }
  g.userData.prop = true; return g;
}
export function hedgehog() { // steel beach obstacle: three crossed I-beams + gusset plates
  const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const ru = rust(); q.quaternion.setFromUnitVectors(V(1, 1, 1).normalize(), V(0, 1, 0)); q.position.y = 1.16;
  const beam = (rot, off) => { const b = new THREE.Group(); b.rotation.set(...rot); b.position.set(...off); q.add(b); add(b, RB(0.28, 4.1, 0.07, 0.02), ru); for (const x of [-0.15, 0.15]) add(b, RB(0.06, 4.1, 0.36, 0.02), ru, [x, 0, 0]); };
  beam([0, 0, 0], [0.18, 0, 0.18]); beam([0, 0, Math.PI / 2], [0, 0.18, -0.18]); beam([Math.PI / 2, 0, 0], [-0.18, -0.18, 0]); add(q, RB(0.8, 0.8, 0.07, 0.03), ru, [0, 0, 0]); for (const x of [-0.28, 0.28]) for (const y of [-0.28, 0.28]) add(q, new THREE.SphereGeometry(0.05, 8, 6), std("#3a3430"), [x, y, 0.05]);
  g.userData.prop = true; return g;
}
// ================= GAG PROPS =================
export function gardenFork() { const g = new THREE.Group(), st = std("#b4bcc2", { metalness: 0.6, roughness: 0.3 }), wd = std("#ffffff", { map: woodTex("#a46a34", 5) }); add(g, cyl(0.035, 0.04, 1.3, 12), wd, [0, 0.95, 0]); add(g, new THREE.TorusGeometry(0.11, 0.028, 8, 20), wd, [0, 1.68, 0]); add(g, cyl(0.05, 0.045, 0.24, 12), st, [0, 0.3, 0]); add(g, RB(0.56, 0.07, 0.06, 0.02), st, [0, 0.18, 0]); for (const x of [-0.25, -0.083, 0.083, 0.25]) { add(g, cyl(0.026, 0.022, 0.55, 8), st, [x, -0.1, 0]); add(g, new THREE.ConeGeometry(0.024, 0.14, 8), st, [x, -0.44, 0], [Math.PI, 0, 0]); } g.userData.prop = true; return g; }
export function lawnChair() { // folding chair, userData.fold(k)
  const g = new THREE.Group(), al = std("#dfe4e8", { metalness: 0.6, roughness: 0.3 }), t = ctex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#f5f1e4" : "#3f9a6a"; c.fillRect(i * 32, 0, 32, 256); } c.strokeStyle = "rgba(0,0,0,0.15)"; for (let y = 0; y < 256; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } }), cl = std("#ffffff", { map: t });
  const fr = (h, w2) => { const q = new THREE.Group(); for (const x of [-w2, w2]) add(q, cyl(0.03, 0.03, h, 10), al, [x, h / 2, 0]); add(q, cyl(0.03, 0.03, w2 * 2, 10), al, [0, h, 0], [0, 0, Math.PI / 2]); add(q, cyl(0.03, 0.03, w2 * 2, 10), al, [0, 0, 0], [0, 0, Math.PI / 2]); return q; };
  const seat = new THREE.Group(), back = new THREE.Group(), la = fr(0.9, 0.42), lb = fr(0.9, 0.38); seat.position.y = 0.75; g.add(seat); add(seat, RB(0.84, 0.05, 0.8, 0.02), cl, [0, 0, 0.35]); seat.add(back); const bf = fr(1.05, 0.42); back.add(bf); add(back, RB(0.78, 0.95, 0.045, 0.02), cl, [0, 0.52, 0]); g.add(la, lb); la.position.set(0, 0, 0.55); lb.position.set(0, 0, 0.1);
  g.userData.fold = (k) => { back.rotation.x = lerp(-0.25, 1.5, k); seat.position.y = lerp(0.75, 0.2, k); seat.rotation.x = lerp(0, -0.1, k); la.rotation.x = lerp(-0.55, -1.45, k); lb.rotation.x = lerp(0.55, 1.45, k); }; g.userData.fold(0); g.userData.prop = true; return g; }
export function cuteHedge() { // tiny manicured topiary in a pot
  const g = new THREE.Group(), pot = std("#c4683c"), lf = std("#ffffff", { map: ctex(256, 256, (c, w, h) => { noiseFill(c, w, h, "#6aa544", 0.16, 9000, 3, 5); }) }); add(g, cyl(0.34, 0.25, 0.4, 24), pot, [0, 0.2, 0]); add(g, new THREE.TorusGeometry(0.34, 0.04, 8, 28), pot, [0, 0.4, 0], [Math.PI / 2, 0, 0]); add(g, cyl(0.04, 0.05, 0.4, 10), std("#6b4a2e"), [0, 0.55, 0]); add(g, new THREE.SphereGeometry(0.34, 28, 20), lf, [0, 0.95, 0]); add(g, new THREE.SphereGeometry(0.22, 24, 16), lf, [0, 1.42, 0]); add(g, new THREE.SphereGeometry(0.13, 20, 14), lf, [0, 1.72, 0]);
  const pk = std("#f07aa0"); for (const sx of [-1, 1]) { const b = add(g, new THREE.ConeGeometry(0.1, 0.2, 12), pk, [sx * 0.1, 1.2, 0.27], [0, 0, sx * 1.57]); b.scale.z = 0.5; } add(g, new THREE.SphereGeometry(0.045, 12, 8), pk, [0, 1.2, 0.29]); g.userData.prop = true; return g; }
export function wateringCan() { const g = new THREE.Group(), m = std("#4c8fc4", { roughness: 0.35, metalness: 0.3 }); add(g, cyl(0.16, 0.18, 0.34, 22), m, [0, 0, 0]); add(g, cyl(0.03, 0.045, 0.5, 12), m, [0, 0.06, 0.32], [1.0, 0, 0]); add(g, cyl(0.09, 0.04, 0.08, 16), m, [0, 0.2, 0.55], [1.0, 0, 0]); add(g, new THREE.TorusGeometry(0.15, 0.022, 8, 20, Math.PI), m, [0, 0.16, 0], [0, Math.PI / 2, 0]); g.userData.prop = true; return g; }
export function sofa() { const t = ctex(256, 256, (c, w, h) => { noiseFill(c, w, h, "#b8433c", 0.08, 5000, 3, 3); c.fillStyle = "rgba(255,220,170,0.35)"; for (let y = 0; y < h; y += 42) for (let x = 0; x < w; x += 42) { c.beginPath(); c.arc(x + (y / 42 % 2) * 21, y, 6, 0, 7); c.fill(); } }), m = std("#ffffff", { map: t, roughness: 1 }), g = new THREE.Group(); add(g, RB(3.2, 0.5, 1.3, 0.12, 4), m, [0, 0.5, 0]); for (const x of [-0.72, 0.72]) add(g, RB(1.4, 0.32, 1.15, 0.13, 4), m, [x, 0.86, -0.06]); add(g, RB(3.2, 1.35, 0.42, 0.18, 4), m, [0, 1.15, 0.6], [0.12, 0, 0]); for (const sx of [-1, 1]) { add(g, RB(0.42, 0.95, 1.35, 0.18, 4), m, [sx * 1.6, 0.72, 0]); for (const z of [-0.5, 0.5]) add(g, cyl(0.07, 0.05, 0.25, 10), std("#5a3a22"), [sx * 1.4, 0.12, z]); } g.userData.prop = true; return g; }
export function dog() { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const f = std("#ffffff", { map: ctex(256, 128, (c, w, h) => { noiseFill(c, w, h, "#d79a55", 0.1, 5000, 4, 3); c.fillStyle = "#8a5426"; c.beginPath(); c.ellipse(70, 50, 40, 26, 0.4, 0, 7); c.fill(); }), roughness: 1 }), dk = std("#7a4a22"), wh = std("#f6efe2"), bk = std("#17121c", { roughness: 0.3 });
  add(b, new THREE.CapsuleGeometry(0.34, 0.85, 10, 24), f, [0, 0, 0], [Math.PI / 2, 0, 0]); add(b, new THREE.TorusGeometry(0.3, 0.05, 8, 24), std("#c8402f"), [0, 0.18, 0.55], [0.5, 0, 0]); const h = new THREE.Group(); h.position.set(0, 0.42, 0.78); b.add(h); g.userData.head = h; add(h, new THREE.SphereGeometry(0.36, 28, 20), f); add(h, new THREE.SphereGeometry(0.19, 20, 14), wh, [0, -0.09, 0.3]); add(h, new THREE.SphereGeometry(0.075, 14, 10), bk, [0, 0.0, 0.48]); add(h, RB(0.1, 0.18, 0.03, 0.015), std("#ee7a8a"), [0, -0.28, 0.4], [-0.2, 0, 0]);
  for (const sx of [-1, 1]) { add(h, new THREE.SphereGeometry(0.085, 14, 10), std("#ffffff"), [sx * 0.15, 0.13, 0.28]); add(h, new THREE.SphereGeometry(0.042, 10, 8), bk, [sx * 0.155, 0.135, 0.355]); const e = add(h, new THREE.SphereGeometry(0.15, 16, 12), dk, [sx * 0.34, 0.0, -0.02], [0, 0, sx * 0.25]); e.scale.set(0.45, 1.5, 0.9); for (const z of [-0.45, 0.45]) { const l = new THREE.Group(); l.position.set(sx * 0.2, -0.15, z); b.add(l); add(l, cyl(0.09, 0.075, 0.55, 12), f, [0, -0.28, 0]); add(l, new THREE.SphereGeometry(0.1, 12, 8), wh, [0, -0.56, 0.03]); (g.userData[z > 0 ? "front" : "hind"] ||= []).push(l); } }
  const tl = new THREE.Group(); tl.position.set(0, 0.15, -0.72); b.add(tl); add(tl, cyl(0.035, 0.07, 0.55, 10), f, [0, 0.24, -0.1], [-0.4, 0, 0]); g.userData.tail = tl; g.userData.prop = true; return g; }
export function fieldGate() { const g = new THREE.Group(), w = std("#ffffff", { map: woodTex("#a98a5a", 17) }); for (const x of [-2.5, 2.5]) { add(g, cyl(0.17, 0.2, 2.5, 14), w, [x, 1.2, 0]); add(g, new THREE.SphereGeometry(0.19, 14, 10), w, [x, 2.45, 0]); } for (let i = 0; i < 5; i++) add(g, RB(4.7, 0.15, 0.07, 0.02), w, [0, 0.35 + i * 0.36, 0]); add(g, RB(4.9, 0.13, 0.06, 0.02), w, [0, 1.07, 0.07], [0, 0, 0.3]); for (const x of [-2.1, 2.1]) add(g, RB(0.14, 1.7, 0.08, 0.02), w, [x, 1.07, 0.06]); g.userData.prop = true; return g; }
export function workBench() { const g = new THREE.Group(), w = std("#ffffff", { map: woodTex("#9a6a3a", 8) }), st = std("#4c5157", { metalness: 0.5, roughness: 0.4 }); add(g, RB(2.6, 0.13, 0.95, 0.03), w, [0, 1.15, 0]); for (const x of [-1.15, 1.15]) for (const z of [-0.36, 0.36]) add(g, RB(0.14, 1.12, 0.14, 0.02), w, [x, 0.56, z]); add(g, RB(2.3, 0.08, 0.7, 0.02), w, [0, 0.4, 0]); add(g, RB(0.34, 0.24, 0.22, 0.04), st, [-0.85, 1.33, 0.25]); add(g, RB(0.34, 0.2, 0.08, 0.03), st, [-0.85, 1.35, 0.45]); add(g, cyl(0.02, 0.02, 0.4, 8), st, [-0.85, 1.3, 0.55], [0, 0, 1.3]); add(g, RB(0.5, 0.28, 0.26, 0.03), std("#c8402f", { roughness: 0.4 }), [0.1, 1.36, 0.1]); add(g, new THREE.TorusGeometry(0.1, 0.015, 6, 14, Math.PI), st, [0.1, 1.5, 0.1]); add(g, cyl(0.03, 0.03, 0.5, 8), w, [0.8, 1.25, 0.25], [0, 0.5, 1.57]); add(g, RB(0.1, 0.1, 0.24, 0.02), st, [1.0, 1.27, 0.14], [0, 0.5, 0]); g.userData.prop = true; return g; }
export function gasBottles() { const g = new THREE.Group(); ["#3f6fa8", "#b8433c"].forEach((c, i) => { const m = std(c, { roughness: 0.35, metalness: 0.3 }), x = i * 0.5 - 0.25; add(g, new THREE.CapsuleGeometry(0.2, 1.25, 8, 22), m, [x, 0.95, 0]); add(g, cyl(0.06, 0.08, 0.16, 12), std("#c9a24a", { metalness: 0.7, roughness: 0.3 }), [x, 1.84, 0]); add(g, new THREE.TorusGeometry(0.07, 0.02, 6, 14), std("#2c2f34"), [x, 1.95, 0], [Math.PI / 2, 0, 0]); add(g, cyl(0.07, 0.07, 0.04, 14), std("#f4f1e6"), [x, 1.84, 0.1], [Math.PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(0.205, 0.025, 6, 24), std("#2c2f34"), [x, 1.0, 0], [Math.PI / 2, 0, 0]); }); g.userData.prop = true; return g; }
export function torch() { const g = new THREE.Group(); add(g, cyl(0.045, 0.05, 0.3, 12), std("#26282c"), [0, 0, 0], [Math.PI / 2, 0, 0]); add(g, RB(0.07, 0.1, 0.1, 0.02), std("#c8402f"), [0, 0.02, 0.17]); add(g, cyl(0.014, 0.014, 0.55, 8), std("#c9cdd1", { metalness: 0.6 }), [0, 0.02, 0.45], [Math.PI / 2, 0, 0]); g.userData.prop = true; return g; }
export function canvasShed() { const g = new THREE.Group(), w = std("#ffffff", { map: woodTex("#8a6a44", 9) }), c = std("#ffffff", { map: ctex(512, 256, (k, W2, H2) => { noiseFill(k, W2, H2, "#8d8758", 0.08, 8000, 4, 3); folds(k, W2, H2, 7, 0.14, 24); stitches(k, 128, 0, 128, H2); stitches(k, 384, 0, 384, H2); }), side: THREE.DoubleSide, roughness: 1 }); for (const x of [-4, 0, 4]) { add(g, cyl(0.09, 0.11, 4.8, 10), w, [x, 2.4, 0]); for (const z of [-3, 3]) add(g, cyl(0.08, 0.1, 3.3, 10), w, [x, 1.65, z]); } add(g, cyl(0.07, 0.07, 8.4, 10), w, [0, 4.75, 0], [0, 0, Math.PI / 2]); for (const k of [-1, 1]) add(g, new THREE.BoxGeometry(8.8, 0.07, 3.6), c, [0, 3.98, k * 1.62], [k * 0.44, 0, 0]); add(g, new THREE.BoxGeometry(8.6, 2.9, 0.06), c, [0, 1.75, -3.05]); g.userData.prop = true; return g; }
// clump of hedgerow worn by the tank; full=true covers the whole vehicle
export function hedgeHat(full = false) {
  const g = new THREE.Group(), parts = [], r = rng(5); const H = (x, y, z, s, ry = 0) => { const q = strip(hedgeGeo(20 + parts.length)); q.scale(s * 0.75, s * 1.15, s); q.rotateY(ry); q.translate(x, y, z); parts.push(q); };
  if (!full) { const d = new THREE.SphereGeometry(1, 26, 12), p = d.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + fbm(p.getX(i) * 2, p.getZ(i) * 2 + p.getY(i), 2) * 0.3; p.setXYZ(i, p.getX(i) * 1.75 * n, Math.max(-0.35, p.getY(i) * 0.5) * n, p.getZ(i) * 1.95 * n); } d.computeVertexNormals(); parts.push(strip(paint(d, "#8b5f36", (c, x, y, z) => { c.offsetHSL(0, 0, fbm(x * 2, z * 2 + y, 2) * 0.1); if (y > 0.25) c.set("#7fa64a"); }))); for (const [x, z, s, ry] of [[0, -0.9, 1.5, 0.1], [0, 0.1, 1.7, -0.2], [0, 1.0, 1.35, 0.2], [-0.9, 0.1, 1.2, 1.4], [0.9, 0, 1.2, 1.7]]) H(x, 0.2, z, s, ry); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = Math.cos(a) * 1.7, z = Math.sin(a) * 1.9; parts.push(strip(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x * 0.8, 0, z * 0.8), V(x * 1.05, -0.25, z * 1.05), V(x * 1.08 + r() * 0.2, -0.75 - r() * 0.5, z * 1.06)]), 8, 0.04, 5), "#5b3c24"))); } const t = strip(leafTreeGeo(9, 3.4)); t.translate(-0.3, 0.3, -0.3); parts.push(t); }
  else { for (const sx of [-1, 1]) for (let z = -3.0; z <= 2.7; z += 0.95) for (const y of [0.75, 1.75]) H(sx * (1.75 - (y > 1 ? 0.25 : 0)), y, z, 1.25, Math.PI / 2 + (r() - 0.5) * 0.4); for (let z = -2.9; z <= 2.6; z += 0.9) for (const x of [-0.6, 0.6]) H(x, 2.5 + (Math.abs(z) < 1.9 ? 0.5 : 0), z, 1.4, r() * 0.5); for (const y of [0.8, 1.8]) { H(-0.7, y, -3.3, 1.2); H(0.8, y, -3.3, 1.2); H(0, y + 0.5, 3.0, 1.2); } }
  const m = new THREE.Mesh(mergeGeometries(parts), earthM); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}
