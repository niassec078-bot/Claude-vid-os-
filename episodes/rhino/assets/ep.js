// THE RHINO — steel teeth on a tank to cut through Normandy hedgerows. Built on the reference episode engine.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { V, clamp, lerp, seg, eio, eout, ein, rng, mat, ol, M, ctex, makeToon, idle, walk, gait, prone, aimArms, rifle, puffTex, ik, woodTex, knitTex } from "./toon.js";
import { makeInk } from "./ink.js";
import * as WL from "./world.js";
const { W, cue, DUR } = window.EP;
// ---------------- renderer ----------------
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 900);
const colRT = new THREE.WebGLRenderTarget(1080, 1920, { samples: 4, type: THREE.HalfFloatType });
const ink = makeInk(renderer, 1080, 1920);
const hemi = new THREE.HemisphereLight("#dfeaff", "#9aa6b8", 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff0dc", 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 1.5;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 100 });
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog("#dfe8f2", 30, 140);
// sky group follows the camera: gradient dome + sun, clouds, mountains, night stars, moon, aurora
const skyG = new THREE.Group(); scene.add(skyG);
const dome = WL.skyDome(); skyG.add(dome);
const clouds = WL.clouds(); skyG.add(clouds);
const mtns = WL.mountains(); skyG.add(mtns);
const nightG = new THREE.Group(); skyG.add(nightG);
const stars = WL.stars(); nightG.add(stars);
const moonG = WL.moon(); moonG.position.set(-120, 170, -300); nightG.add(moonG);
const auroraG = WL.aurora(); auroraG.rotation.y = Math.PI; nightG.add(auroraG);

// ---------------- characters ----------------
const hero = makeToon({ kit: "weld", hat: "weld", seed: 1 });
const cap = makeToon({ kit: "capt", hat: "peaked", stache: true, wide: 1.16, seed: 2 });
const drv = makeToon({ kit: "gi", hat: "aviator", seed: 3, body: "#7d7a4a" });
const E = [0, 1, 2].map((i) => makeToon({ kit: "enemy", hat: "helmet", helmetColor: "#59625f", stache: i === 0, wide: 1 + i * 0.07, seed: 11 + i, body: ["#6f7a78", "#667270", "#78827c"][i] }));
const GI = [0, 1, 2, 3, 4, 5].map((i) => makeToon({ kit: "gi", hat: "m1", net: i % 2 === 0, stache: i === 3, wide: 0.96 + (i % 4) * 0.05, seed: 21 + i, body: ["#7d7a4a", "#727044", "#868250", "#77784a", "#7f7b50", "#6f7044"][i] }));
const CH = [hero, cap, drv, ...E, ...GI];
for (const c of CH) { scene.add(c.root); ink.tagParts(c.root); }

// ---------------- props ----------------
const P = {};
function prop(name, o) { P[name] = o; scene.add(o); o.traverse((x) => { if (x.userData.prop) ink.tagParts(x); }); return o; }
const nm = prop("nm", WL.sherman(false)), rh = prop("rh", WL.sherman(false)), teeth = WL.rhinoTeeth(); rh.add(teeth); ink.tagParts(teeth);
const hat = WL.hedgeHat(); hat.position.set(0, 3.45, -0.5); rh.add(hat); const cover = WL.hedgeHat(true); rh.add(cover);
const fork = prop("fork", WL.gardenFork()), chair = prop("chair", WL.lawnChair()), cute = prop("cute", WL.cuteHedge()), can = prop("can", WL.wateringCan()), couch = prop("couch", WL.sofa()), dog = prop("dog", WL.dog()), torch = prop("torch", WL.torch()), hog = prop("hog", WL.hedgehog());
const deb = prop("deb", WL.debris(110, 3)), saw = prop("saw", (() => { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0.1); s.lineTo(1.0, 0.06); for (let i = 0; i <= 20; i++) s.lineTo(1.0 - i * 0.05, -0.04 - (i % 2) * 0.045); s.lineTo(0, 0.1); g.add(M(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#c3c9ce", metalness: 0.6, roughness: 0.3 }))); const h = M(new RoundedBoxGeometry(0.26, 0.28, 0.07, 3, 0.03), mat("#a46a34")); h.position.set(-0.1, 0.02, 0.01); g.add(h); g.userData.prop = true; return g; })());
const web = prop("web", (() => { const t = ctex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = "rgba(255,255,255,0.95)"; c.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * 125, 128 + Math.sin(a) * 125); c.stroke(); } for (let r = 20; r < 125; r += 19) { c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * 6.283, a0 = a - 0.39; if (!i) c.moveTo(128 + r, 128); else c.quadraticCurveTo(128 + Math.cos(a0) * r * 0.82, 128 + Math.sin(a0) * r * 0.82, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.userData.noGB = true; const g = new THREE.Group(); g.add(m); return g; })());

// ---------------- effects ----------------
const PT = puffTex();
const PUFFS = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PT, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });
let puffN = 0;
function puffAt(p, a, life, size, tint = "#ffffff", op = 0.9) {
  if (a < 0 || a > life || puffN >= PUFFS.length) return;
  const s = PUFFS[puffN++]; const k = a / life;
  s.visible = true; s.position.copy(p); s.scale.setScalar(size * (0.12 + eout(k) * 1.05));
  s.material.opacity = op * (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88); s.material.color.set(tint);
}
// breath from a character's mouth: spawn every `per` seconds; t = absolute time
function breathe(ch, t, per = 1.1, phase = 0, size = 0.9, fwd = null) {
  const m = ch.mouthWorld();
  const dir = fwd || new THREE.Vector3(0, 0, 1).applyQuaternion(ch.head.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  const n0 = Math.floor((t - phase) / per);
  for (let n = n0 - 3; n <= n0; n++) {
    const a = t - (phase + n * per); if (a < 0) continue;
    const p = m.clone().addScaledVector(dir, 0.3 + a * 0.5).add(V(0, 0.05 + a * 0.8, 0));
    puffAt(p, a, 2.2, size);
  }
}
function puffsList(ch, t, times, size = 1.0) {
  const m = ch.mouthWorld(); const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(ch.head.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  for (const t0 of times) { const a = t - t0; if (a < 0) continue; puffAt(m.clone().addScaledVector(dir, 0.3 + a * 0.45).add(V(0, 0.05 + a* 0.85, 0)), a, 2.4, size); }
}
// muzzle flash + smoke
const flashTex = ctex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,220,1)"); gr.addColorStop(0.25, "rgba(255,200,80,0.95)"); gr.addColorStop(0.6, "rgba(255,120,20,0.5)"); gr.addColorStop(1, "rgba(255,80,0, 0)"); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 50 : 128; g.lineTo(128+ Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); });
const FLASH = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(FLASH);
function muzzle(rf, a) {
  if (a < 0 || a > 1.6) return;
  const p = rf.localToWorld(rf.userData.muzzle.clone().add(V(0, 0, 0.1)));
  if (a < 0.12) { FLASH.visible = true; FLASH.position.copy(p); FLASH.scale.setScalar(1.2 * (1 - a / 0.12) + 0.4); FLASH.material.rotation= a * 20; }
  const d = new THREE.Vector3(0, 0, 1).applyQuaternion(rf.getWorldQuaternion(new THREE.Quaternion()));
  for (let i = 0; i < 4; i++) puffAt(p.clone().addScaledVector(d, 0.2 + i * 0.25 + a * 0.4).add(V(0, a * 0.3, 0)), a - i * 0.04, 1.5, 0.9 + i * 0.2, "#d8d8d8", 0.75);
}

function burst(p, a, s = 1, cols = ["#ffd76a", "#ff9a3c", "#6d6a68"]) { // cartoon fireball + smoke
  if (a < 0) return; for (let i = 0; i < 9; i++) { const an = i * 2.4, r = (0.5 + (i % 3) * 0.45) * s; puffAt(p.clone().add(V(Math.cos(an) * r * eout(clamp(a * 2, 0, 1)), (i % 4) * 0.45 * s + a * 1.4, Math.sin(an) * r * 0.6)), a - i * 0.012, 0.95, 2.3 * s, cols[i % 3], 0.95); }
  if (a < 0.12) { FLASH.visible = true; FLASH.position.copy(p); FLASH.scale.setScalar(5 * s); }
}
function splash(p, a, s = 1) { if (a < 0) return; for (let i = 0; i < 14; i++) { const an = i * 2.4, v = 2.2 + (i % 5) * 1.5; puffAt(p.clone().add(V(Math.cos(an) * a * 1.5 * s, v * a * 1.8 * s - 5.0 * a * a * s, Math.sin(an) * a * 1.5 * s)), a, 1.2, 1.7 * s, i % 3 ? "#ffffff" : "#bfe3f5", 0.95); } }
// jet of air
function air(p, dir, t, n = 7, s = 0.7) { for (let i = 0; i < n; i++) { const a = ((t * 3 + i / n) % 1) * 0.5; puffAt(p.clone().addScaledVector(dir, a * 5).add(V(Math.sin(i * 9) * a * 0.5, Math.cos(i * 7) * a * 0.5, 0)), a + 0.02, 0.55, s, "#ffffff", 0.85); } }

// welding: hot streaks + flickering arc
const SPK = Array.from({ length: 70 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.17), new THREE.MeshBasicMaterial({ color: "#ffd968" })); m.userData.noGB = true; m.visible = false; scene.add(m); return m; });
const arcL = new THREE.PointLight("#cfe6ff", 0, 9, 1.6); scene.add(arcL);
function weld(p, t, dir = V(0, 0.4, 1)) {
  const r = rng(77), LF = 0.5; SPK.forEach((m, i) => { const ph = r(), sp = 2.2 + r() * 3.4, ax = (r() - 0.5) * 3.2, ay = r() * 3.4, az = (r() - 0.5) * 2.4, a = ((t / LF + ph) % 1) * LF, v = dir.clone().multiplyScalar(sp).add(V(ax, ay, az)); m.visible = true; m.position.copy(p).addScaledVector(v, a).add(V(0, -6 * a * a, 0)); v.y -= 12 * a; m.lookAt(m.position.clone().add(v)); const k = 1 - a / LF; m.scale.set(0.5 + k, 0.5 + k, 0.4 + k); m.material.color.set(k > 0.6 ? "#fffbe0" : k > 0.3 ? "#ffd35a" : "#ff8a2a"); if (m.position.y < 0.03) m.visible = false; });
  const f = 0.7 + 0.3 * Math.sin(t * 90) * Math.sin(t * 37); FLASH.visible = true; FLASH.position.copy(p); FLASH.scale.setScalar(0.75 * f); FLASH.material.rotation = t * 31; arcL.position.copy(p).add(V(0, 0.25, 0.5)); arcL.intensity = 16 * f;
}

// ---------------- sets ----------------
const SETS = {}; let REF = {};
const ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const tagProps = (g) => g.traverse((o) => { if (o.userData.prop) ink.tagParts(o); });
const hField = (x, z) => WL.fbm(x * 0.02, z * 0.02, 3) * 7 * ss(95, 150, Math.max(Math.abs(x), Math.abs(z))) + 0.05 * WL.fbm(x * 0.25, z * 0.25, 2) * ss(5, 10, Math.hypot(x, z + 10));
const CROPS = ["#94b85a", "#d9bf62", "#86b04e", "#a98355", "#a5c46a", "#c9cf78", "#7fae52"];
const ROWZ = [-92, -46, 0, 34, 80], COLX = [-80, -40, 40, 80];
const fieldCol = (x, z, y, k) => { const i = COLX.filter((q) => x > q).length, j = ROWZ.filter((q) => z > q).length; if (i === 2 && j >= 2 && j <= 3) return; const c = new THREE.Color(CROPS[(i * 3 + j * 2 + 1) % 7]); const st = Math.sin((i + j) % 2 ? x * 2.6 : z * 2.6) * 0.035; k.lerp(c.offsetHSL(0, 0, st), 0.85); };
function buildField() {
  const g = new THREE.Group(); g.add(WL.meadow(420, 260, hField, fieldCol)); const r = rng(5);
  const near = [[], [], []], far = [[], []]; let n = 0; const B = (x, z, ry, f) => { (f ? far[n % 2] : near[n % 3]).push({ x, z, ry: ry + (n % 2) * Math.PI }); n++; };
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { B(s * (6.9 + i * 8.2), 0, 0, i > 2); B(s * (7.0 + i * 8.2), 34, 0, i > 2); for (const k of [0, 46]) B(s * (48 + i * 8.2), i > 3 ? 1e4 : [0, 34][k ? 1 : 0], 0, 1); }
  for (const x of COLX) for (let z = -88; z < 78; z += 8.2) B(x, z, Math.PI / 2, 1); for (const z of [-92, -46, 80]) for (let x = -78; x < 80; x += 8.2) B(x, z, 0, 1);
  near.forEach((l, i) => { g.add(WL.scatter(WL.bankGeo(9, 3 + i), l, hField, WL.earthM), WL.scatter(WL.bankVeg(9, 3 + i), l, hField, WL.earthM)); }); far.forEach((l, i) => { g.add(WL.scatter(WL.bankGeo(9, 8 + i, false), l, hField, WL.earthM), WL.scatter(WL.bankVeg(9, 8 + i, true), l, hField, WL.earthM)); });
  // the breakable plug
  const pg = new THREE.Group(); g.add(pg); REF.plug = pg; const mk = (q) => { const m = new THREE.Mesh(q, WL.earthM); m.castShadow = m.receiveShadow = true; pg.add(m); return m; }; REF.dirt = mk(WL.bankGeo(6.2, 21)); REF.veg = mk(WL.bankVeg(5.6, 21));
  const tl = []; for (let i = 0; i < 190; i++) { const x = (r() - 0.5) * 380, z = (r() - 0.5) * 380; if (Math.abs(x) < 86 && Math.abs(z) < 96) continue; tl.push({ x, z, s: 0.8 + r() * 0.8 }); } for (const [x, z] of [[-30, -38], [33, -12], [-34, 14], [34, 22], [-30, 26], [60, 15], [-62, -20], [64, -60], [-20, 62], [22, 66], [-60, 58]]) tl.push({ x, z, s: 0.9 + r() * 0.4 }); g.add(WL.grove(tl, hField, 3));
  const tf = []; for (let i = 0; i < 4300; i++) { const x = (r() - 0.5) * 62, z = -42 + r() * 74; if (Math.abs(z) < 2.6 || (Math.abs(x) < 2.3 && z < 4 && z > -28)) continue; tf.push({ x, z, s: 0.7 + r() * 0.8, ry: r() * 6 }); } g.add(WL.tufts(tf, hField));
  const fl = [[], [], []]; for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * 56, z = -42 + r() * 74; if (Math.abs(z) < 3 || Math.abs(x) < 4) continue; fl[i % 3].push({ x, z, s: 0.8 + r() * 0.7, ry: r() * 6 }); } fl.forEach((l, i) => g.add(WL.flowers(l, hField, ["#ffffff", "#e8503c", "#8fa0f0"][i])));
  const add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, hField(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
  add(WL.farmhouse(), -24, -36, 0.5, 1.2); add(WL.farmhouse(), 27, 70, -2.6, 1.3); add(WL.farmhouse(), -60, 12, 1.4, 1.2);
  // workshop yard
  add(WL.canvasShed(), -8.5, -32, 0.25, 1.1); add(WL.workBench(), -8.2, -30.2, 0.25); add(WL.gasBottles(), 4.6, -23.6, -0.5); add(WL.crateG("TEETH", 1.1, 0.6, 0.8), 6.4, -25.2, 0.4); add(WL.crateG("BOLTS", 0.9, 0.5, 0.7), 6.2, -23.2, -0.3); add(WL.hedgehog(), 10.5, -30, 0.4, 1.05); add(WL.hedgehog(), 13.5, -27, 1.3, 0.95); add(WL.hedgehog(), -15, -24, 0.8, 1); add(WL.hayBale(), 17, -35, 0.5); add(WL.hayBale(), 20, -33, 1.4); add(WL.hayBale(), -18, 20, 0.5); add(WL.hayBale(), 19, 24, 1.4);
  REF.guns = []; for (let i = 0; i < 3; i++) { const q = WL.fieldGun(); g.add(q); REF.guns.push(q); } REF.gate = add(WL.fieldGate(), 0, 34); REF.bags = [0, 1].map((i) => add(WL.sandbags(4, 2, 5 + i), i ? 9 : -8.5, 15.2, 0)); add(WL.shellCrate(), 5.2, 11.8, 0.5); add(WL.shellCrate(), -5.6, 13.6, -0.4);
  for (const x of [-9, 9, 0]) g.add(WL.tankTracks([V(x, 0, -44), V(x * 0.6, 0, -30), V(0, 0, -18), V(0, 0, -3)], hField));
  tagProps(g); scene.add(g); return g;
}
const hBeach = (x, z) => -2.2 * ss(14, 34, z) + WL.fbm(x * 0.05, z * 0.05, 3) * 0.5 * ss(-5, -25, z) + WL.fbm(x * 0.02, z * 0.02 + 4, 3) * 6 * ss(-140, -180, z) + 0.06 * WL.fbm(x * 0.5, z * 0.5, 2);
const RH = []; for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) RH.push([i * 7.4 + (j % 2) * 3, -46 - j * 10.5]);
function buildBeach() {
  const g = new THREE.Group(); g.position.set(400, 0, 0); const sand = new THREE.Color("#e6d09a"), wet = new THREE.Color("#b99c68"); g.add(WL.meadow(420, 200, hBeach, (x, z, y, k) => { const u = ss(-26, -16, z + WL.fbm(x * 0.1, z * 0.1, 2) * 8); if (u > 0) k.lerp(z > 13 ? wet : sand, u * (z > 13 ? 0.95 : 0.9)); }));
  const rv = WL.river(420, 150); rv.position.set(0, -0.85, 96); g.add(rv); g.userData.anim = [rv]; const r = rng(8);
  const add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, hBeach(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
  const hl = []; for (let j = 0; j < 3; j++) for (let i = -6; i <= 6; i++) if (!(j === 0 && Math.abs(i) < 1)) hl.push([i * 6.2 + (j % 2) * 3, 2 + j * 7.5, r() * 6, 0.95 + r() * 0.2]); const c = WL.crowd(WL.hedgehog(), hl.length); hl.forEach(([x, z, ry, s], i) => c.set(i, x, hBeach(x, z), z, ry, s)); g.add(c.group);
  const p = WL.sherman(false); p.add(WL.rhinoTeeth()); REF.herd = WL.crowd(p, RH.length); g.add(REF.herd.group);
  const tf = []; for (let i = 0; i < 2600; i++) tf.push({ x: (r() - 0.5) * 90, z: -22 - r() * 70, s: 0.8 + r(), ry: r() * 6 }); g.add(WL.tufts(tf, hBeach)); const tl = []; for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 380, z = -40 - r() * 150; if (Math.abs(x) < 46 && z > -150) continue; tl.push({ x, z, s: 0.8 + r() * 0.8 }); } g.add(WL.grove(tl, hBeach, 13));
  REF.sign = add(WL.arrowSign([["PLEASE DO|NOT STEAL", 1]]), 2.3, 5.6, -0.15); add(WL.sandbags(6, 3, 3), -9, -8, 0.1); add(WL.fence(12), 14, -17, 0.1);
  tagProps(g); scene.add(g); return g;
}

// ---------------- light presets ----------------
function light(preset) {
  const L = { day: ["#d5e6dc", 70, 330, "#e8f2ff", "#98a570", 1.42, "#fff0d2", 2.35, 0.95, "#ffffff", "#a9c2b4"], grey: ["#c9d4d8", 50, 260, "#dde6ee", "#808c68", 1.25, "#fff2e0", 1.8, 0.95, "#dfe5ec", "#93a8a4"], dawn: ["#f3cfae", 26, 170, "#ffdcc0", "#a08c68", 1.3, "#ffbd80", 2.3, 0.95, "#ffd9c0", "#c79c94"], night: ["#141d3a", 26, 130, "#8ea4e6", "#3c4a6a", 1.5, "#b9caff", 1.5, 1.1, "#26345c", "#223052"], room: ["#141d3a", 40, 160, "#8fa6e0", "#4a4a66", 0.95, "#a9beff", 0.7, 1.05, "#26345c", "#223052"] }[preset];
  scene.fog.color.set(L[0]); scene.fog.near = L[1]; scene.fog.far = L[2]; hemi.color.set(L[3]); hemi.groundColor.set(L[4]); hemi.intensity = L[5]; sun.color.set(L[6]); sun.intensity = L[7]; renderer.toneMappingExposure = L[8];
  const nt = preset === "night" || preset === "room"; nightG.visible = nt; auroraG.visible = false; clouds.userData.tint(L[9], nt ? 0.45 : 1); mtns.userData.tint(L[10]);
  WL.setSky(dome, nt ? "night" : preset, V(0.5, 0.35, 1)); if (!nt) dome.material.uniforms.hor.value.set(L[0]);
}
function sunAt(target, dir) { sun.position.copy(target).addScaledVector(dir.clone().normalize(), 50); sun.target.position.copy(target); sun.target.updateMatrixWorld(); }


const SH = []; function S(t, set, lp, fov, cam, fn, o = {}) { SH.push({ t, set, lp, fov, cam, fn, o }); }
const C = (p0, l0, p1, l1, e = eio) => (u) => ({ pos: p0.clone().lerp(p1 || p0, e(u)), look: l0.clone().lerp(l1 || l0, e(u)) });
const T = (w, x) => { const nm = (q) => q.replace(/[^a-z0-9']/gi, "").toLowerCase(); let best = null; for (const o of W) if (nm(o.w) === w && (best === null || Math.abs(o.s - (x ?? 0)) < Math.abs(best - (x ?? 0)))) { best = o.s; if (x === undefined) break; } if (best === null) throw new Error("cue " + w); return best; };
function put(ch, x, y, z, ry = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.y = ry; ch.root.updateMatrixWorld(true); }
function show(o, x, y, z, ry = 0) { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrixWorld(true); return o; }
const L2W = (ch, x, y, z) => ch.root.localToWorld(V(x, y, z)), DR = (ch, x, y, z) => V(x, y, z).applyQuaternion(ch.root.quaternion);
const talk = (t, a = "shout", b = "grit") => (Math.sin(t * 22) > -0.2 ? a : b);
function sit(ch, k = 1) { ch.legs.forEach((l) => { l.rotation.x = -1.45 * k; l.userData.kn.rotation.x = 1.4 * k; }); }
function crossArms(ch) { ch.root.updateMatrixWorld(true); ik(ch, 0, L2W(ch, 0.3, 1.62, 0.62), DR(ch, -1, -0.5, 1.1)); ik(ch, 1, L2W(ch, -0.3, 1.5, 0.66), DR(ch, 1, -0.5, 1.1)); }
function hips(ch) { ch.root.updateMatrixWorld(true); ik(ch, 0, L2W(ch, -0.45, 1.3, 0.12), DR(ch, -1, 0.1, -0.3)); ik(ch, 1, L2W(ch, 0.45, 1.3, 0.12), DR(ch, 1, 0.1, -0.3)); }
function shh(ch, i = 1) { const m = ch.mouthWorld(); ik(ch, i, m.add(DR(ch, i ? 0.05 : -0.05, -0.05, 0.16)), DR(ch, i ? 1 : -1, -0.6, 0)); }
const tw = (n, x) => T(n, x);
const sqk = (a, f = 34, d = 7) => (a > 0 ? Math.exp(-a * d) * Math.sin(a * f) : 0);

// tank placement: pitch > 0 = nose up
function tank(o, x, y, z, ry = 0, pitch = 0, dist = 0, roll = 0) { show(o, x, y, z, 0); o.rotation.order = "YXZ"; o.rotation.set(-pitch, ry, roll); o.updateMatrixWorld(true); o.userData.treads.forEach((f) => f(-dist / o.userData.trackLen)); return o; }
function ride(ch, o, yaw = 0, lift = 0) { const p = o.localToWorld(V(0.43, 1.75 + lift, -0.47)); ch.root.visible = true; ch.root.position.copy(p); ch.root.quaternion.copy(o.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); ch.root.updateMatrixWorld(true); }
function driver(ch, o, yaw = 0) { const p = o.localToWorld(V(0.8, 0.5, 1.7)); ch.root.visible = true; ch.root.position.copy(p); ch.root.quaternion.copy(o.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); ch.arms.forEach((a) => (a.visible = false)); ch.root.updateMatrixWorld(true); }
const YT = V(0, 0, -24); // tank in the yard, nose toward +z
const yard = (o = rh) => tank(o, YT.x, 0, YT.z, 0);
const WP = V(1.85, 1.3, -19.55), HP = V(2.75, 0, -18.9);
function welding(t, mk = 1, on = true) { put(hero, HP.x, 0, HP.z, -1.75); idle(hero, t); hero.hat.userData.mask(mk); hero.rig.rotation.x = 0.1; const h = WP.clone().lerp(HP.clone().setY(1.35), 0.55); torch.visible = true; torch.position.copy(h); torch.lookAt(WP); ik(hero, 0, h, V(-0.3, -1, 0.2)); ik(hero, 1, h.clone().add(V(0.2, -0.05, 0.28)), V(1, -1, 0)); if (on) weld(WP, t, V(0.2, 0.3, 0.8)); }
function point(ch, i, P2) { ch.root.updateMatrixWorld(true); ik(ch, i, P2, V(0, -1, 0)); }
const guns = (l) => REF.guns.forEach((q, i) => { const p = l[i]; q.visible = !!p; if (!p) return; q.position.set(p[0], 0, p[1]); q.rotation.y = p[2]; q.userData.barrel.rotation.x = -(p[3] || 0); q.updateMatrixWorld(true); });
const gunMouth = (i) => REF.guns[i].userData.barrel.localToWorld(REF.guns[i].userData.muzzle.clone());
const plug = (v = true, d = true) => { REF.veg.visible = v; REF.dirt.visible = d; };
const climb = (t, k = 1, dist = 0) => tank(nm, 0, lerp(0, 2.25, k), lerp(-7.2, -2.1, k), 0, 0.82 * k, dist);
const leaves = (p, t, n = 8, s = 1) => { for (let i = 0; i < n; i++) puffAt(p.clone().add(V(Math.sin(i * 5.1) * 2.4 * s, 0.4 + (i % 4) * 0.7, Math.cos(i * 3.3) * 0.8)), (t * 1.3 + i * 0.13) % 1, 1, 1.5 * s, i % 2 ? "#a98a5c" : "#c9b184", 0.55); };
const soot = (ch, k = 0.72) => ch.tint("#2a2422", k);
const smoke = (p, t, n = 9, s = 1) => { for (let i = 0; i < n; i++) { const a = (t * 0.7 + i / n) % 1; puffAt(p.clone().add(V(Math.sin(i * 4 + a * 2) * 0.5 * s, a * 4.5 * s, Math.cos(i * 3) * 0.4)), a + 0.05, 1.15, (1.5 + a * 1.6) * s, i % 3 ? "#3c3836" : "#6a6460", 0.85); } };

// ================= SHOTS =================
// 1 "He welded giant"
S(0, "field", "day", 34, C(V(-3.6, 2.0, -13.6), V(1.8, 1.75, -19.3), V(-2.9, 1.9, -14.4), V(2.0, 1.75, -19.2)), (t) => { yard(); welding(t); }, { sunDir: () => V(-0.5, 0.9, 0.9) });
// 2 "steel teeth"
S(tw("steel", 0.7), "field", "day", 32, C(V(-4.6, 1.7, -15.2), V(-0.6, 1.0, -19.6), V(-2.0, 1.4, -14.6), V(1.1, 1.05, -19.6)), (t) => { yard(); welding(t); }, { sunDir: () => V(-0.3, 0.9, 1) });
// 3 "onto the front of a tank"
S(tw("onto", 1.22), "field", "day", 42, C(V(-8.5, 2.6, -10.5), V(0.2, 1.9, -21.5), V(-7.4, 2.3, -11.5), V(0.2, 1.9, -21.5)), (t) => { yard(); put(hero, 3.0, 0, -18.6, -0.45); hips(hero); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk" }); idle(hero, t, 0.6); }, { sunDir: () => V(-0.4, 0.9, 1) });
// 4 "and told the driver"
S(tw("and", 2.46), "field", "day", 38, C(V(4.6, 3.2, -13.0), V(2.1, 2.1, -20.4), V(4.3, 3.1, -13.8), V(2.1, 2.2, -20.4)), (t) => { yard(); driver(drv, rh, 0.25); drv.setFace({ eyes: "wide", brows: "up", mouth: "o", look: [0.5, -0.2] }); put(hero, 3.1, 0, -19.6, -2.0); hero.rig.rotation.y = 0.6; point(hero, 1, V(1.5, 2.2, -17.6)); hero.headG.rotation.y = 0.5; hero.setFace({ eyes: "round", brows: "flat", mouth: talk(t, "shout", "smirk") }); }, { sunDir: () => V(0.5, 0.9, 1) });
// 5 "to go bite a wall"
S(tw("to", 3.12), "field", "day", 48, C(V(12.4, 1.8, -11.6), V(0.4, 2.5, -5.4), V(11.6, 1.7, -11.0), V(0.4, 2.6, -4.6)), (t) => { const z = -9.8 + t * 1.6; tank(rh, 0, 0, z, 0, Math.max(0, sqk(t, 16, 4)) * 0.05, t * 1.6); driver(drv, rh, 0.4); drv.setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true }); });
// 6 "His captain takes one look"
const CP = V(-3.0, 0, -18.0);
S(tw("his", 4.08), "field", "day", 32, C(V(-0.6, 2.5, -10.0), V(-2.2, 2.0, -18.2), V(-1.2, 2.5, -11.2), V(-2.4, 2.1, -18.2)), (t) => { yard(); const D = 1.5 * Math.min(t, 0.62), m = seg(t, 0.55, 0.15); put(cap, CP.x - 0.95 + D, 0, CP.z, 1.35 - 0.9 * m); walk(cap, D, { amp: 0.42 * (1 - m) }); cap.hat.position.y += Math.max(0, sqk(t - 0.66, 12, 5)) * 0.35; cap.setFace(m < 0.5 ? { eyes: "smug", brows: "flat", mouth: "smirk" } : { eyes: "wide", brows: "up", mouth: "o", look: [0.6, -0.3] }); }, { sunDir: () => V(0.3, 0.9, 1) });
// 7 "and goes, what is that"
S(tw("and", 5.44), "field", "day", 28, C(V(-1.4, 2.5, -12.2), V(-2.7, 2.35, -18), V(-1.6, 2.5, -13.0), V(-2.7, 2.4, -18)), (t) => { yard(); put(cap, CP.x, 0, CP.z, 0.2); idle(cap, t, 1.4); cap.arms[1].rotation.set(-0.5, 0, 1.5 + Math.sin(t * 12) * 0.12); cap.setFace({ eyes: "angry", brows: "angry", mouth: talk(t) }); }, { sunDir: () => V(0.3, 0.9, 1) });
// 8 "a tank"
S(tw("a", 6.7), "field", "day", 46, C(V(0.4, 2.1, -10.2), V(-1.35, 1.95, -19), V(0.3, 2.1, -11.0), V(-1.35, 1.95, -19)), (t) => { yard(); put(cap, -2.0, 0, -17.3, 0.75); point(cap, 1, V(-0.95, 1.25, -18.6)); cap.setFace({ eyes: "angry", brows: "raise", mouth: talk(t, "shout", "o"), look: [0.7, 0] }); }, { sunDir: () => V(0.3, 0.9, 1) });
// 9 "or a garden fork?"
S(tw("or", 7.22), "field", "day", 34, C(V(-1.2, 2.1, -10.9), V(-2.55, 1.95, -18), V(-1.4, 2.1, -11.7), V(-2.55, 1.95, -18)), (t) => { yard(); put(cap, CP.x, 0, CP.z, 0.25); idle(cap, t); const h = L2W(cap, 0.95, 1.95 + Math.sin(t * 16) * 0.07, 0.35); show(fork, h.x, h.y - 0.75, h.z, 0.3); fork.rotation.z = Math.sin(t * 16) * 0.12; ik(cap, 1, h, V(1, -0.6, 0)); cap.arms[0].rotation.set(-0.3, 0, -1.9); cap.setFace({ eyes: "angry", brows: "angry", mouth: talk(t) }); cap.tint("#c0304a", seg(t, 0, 0.8) * 0.45); }, { sunDir: () => V(0.3, 0.9, 1) });
// 10 "One hedge, and it"
S(tw("one", 8.24), "field", "day", 26, C(V(-1.9, 2.6, -12.8), V(-2.9, 2.5, -18), V(-2.1, 2.6, -13.8), V(-2.9, 2.55, -18)), (t) => { yard(); put(cap, CP.x, 0, CP.z, 0.16); idle(cap, t, 1.6); const h = L2W(cap, 0.5, 2.0, 0.75); ik(cap, 1, h, V(1, -0.6, 0)); cap.headG.rotation.z = Math.sin(t * 14) * 0.05; cap.setFace({ eyes: "angry", brows: "angry", mouth: talk(t) }); cap.tint("#c0304a", 0.45 + 0.3 * seg(t, 0, 0.8)); }, { sunDir: () => V(0.3, 0.9, 1) });
// 11 "folds like a lawn chair": chair snaps shut on him
S(tw("folds", 9.12), "field", "day", 38, C(V(0.9, 2.0, -11.6), V(-3.05, 1.35, -18), V(0.7, 1.9, -12.2), V(-3.05, 1.3, -18)), (t) => { yard(); const k = ein(seg(t, 0.52, 0.16)), w = sqk(t - 0.68, 30, 6); show(chair, CP.x + 0.1, 0, CP.z - 0.2, -0.35); chair.scale.setScalar(1.2); chair.userData.fold(k * 0.62 + w * 0.06); put(cap, CP.x, lerp(0.16, -0.2, k), CP.z + 0.1, -0.35); sit(cap, 1); cap.headG.rotation.y = 0.7; cap.rig.position.set(0, -0.1, 0); cap.root.position.y -= 0.1; cap.rig.rotation.x = lerp(-0.12, 0.3, k); cap.legs.forEach((l) => { l.rotation.x = lerp(-1.45, -2.5, k); }); cap.arms.forEach((a, i) => a.rotation.set(-0.4 - k * 1.2, 0, (i ? 1 : -1) * (0.6 + k * 1.3 + w * 0.3))); cap.headG.rotation.x = lerp(0, -0.25, k); cap.hat.position.y += Math.max(0, Math.sin(seg(t, 0.62, 0.5) * Math.PI)) * 0.5; cap.setFace(k < 0.5 ? { eyes: "angry", brows: "angry", mouth: "shout" } : { eyes: "wide", brows: "up", mouth: "grit", sweat: true }); cap.tint("#c0304a", 0.5); }, { sunDir: () => V(0.3, 0.9, 1), shakeSoft: () => T("lawn", 9.66) });
// 12 "But he doesn't even look up"
S(tw("but", 10.24), "field", "day", 40, C(V(-3.6, 2.2, -12.8), V(3.3, 1.85, -19.2), V(-3.0, 2.1, -13.5), V(3.3, 1.85, -19.2)), (t) => { yard(); welding(t); put(cap, 4.9, 0, -18.6, -0.95); idle(cap, t, 1.6); cap.arms.forEach((a, i) => a.rotation.set(-1.1, 0, (i ? 1 : -1) * (1.3 + Math.sin(t * 17 + i) * 0.35))); cap.headG.rotation.y = -0.5; cap.setFace({ eyes: "angry", brows: "angry", mouth: talk(t), look: [-0.4, 0] }); cap.tint("#c0304a", 0.55); }, { sunDir: () => V(-0.7, 0.9, 0.8) });
// 13 "He just flips his mask down"
const HF = V(2.9, 0, -17.6);
S(tw("he", 11.38), "field", "day", 26, C(V(3.9, 2.5, -11.4), V(2.95, 2.4, -17.6), V(3.8, 2.5, -12.3), V(2.95, 2.42, -17.6)), (t) => { yard(); put(hero, HF.x, 0, HF.z, 0.12); idle(hero, t); const q = T("mask", 12.04) - T("he", 11.38), k = eout(seg(t, q - 0.08, 0.16)); hero.hat.userData.mask(k); const up = seg(t, q - 0.42, 0.25) * (1 - seg(t, q + 0.25, 0.2)); hero.root.updateMatrixWorld(true); if (up > 0) ik(hero, 1, L2W(hero, lerp(0.5, 0.62, up), lerp(1.3, lerp(3.15, 2.55, k), up), lerp(0.2, 0.42, up)), V(1, 0.1, 0)); hero.headG.rotation.x = sqk(t - q - 0.05, 26, 7) * 0.12; hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk", look: [-0.3, 0] }); }, { sunDir: () => V(0.4, 0.9, 1) });
// 14 "and goes, then bring me"
S(tw("and", 12.54), "field", "day", 30, C(V(4.6, 1.5, -11.6), V(2.8, 2.1, -17.8), V(4.3, 1.5, -12.4), V(2.8, 2.15, -17.8)), (t) => { yard(); put(hero, HF.x, 0, HF.z, 0.2); idle(hero, t); hero.hat.userData.mask(1); hero.headG.rotation.x = -Math.max(0, Math.sin(t * 15)) * 0.06; hips(hero); const u = seg(t, 0.6, 0.2); if (u > 0) { torch.visible = true; const h = L2W(hero, 0.62, 2.0, 0.55); ik(hero, 1, L2W(hero, 0.6, lerp(1.3, 2.0, u), 0.5), V(1, -0.5, 0)); torch.position.copy(h); torch.lookAt(h.clone().add(V(0.35, 1, 0.3))); torch.updateMatrixWorld(true); weld(torch.localToWorld(V(0, 0, 0.75)), t, V(0.1, 0.6, 0.3)); } }, { sunDir: () => V(0.4, 0.9, 1) });
// 15 "a bigger hedge"
S(tw("a", 13.68), "field", "day", 50, C(V(5.0, 1.0, -14.5), V(0.5, 2.0, -2), V(4.8, 0.9, -15.0), V(0.3, 3.4, -1)), (t) => { put(hero, 0.6, 0, -6.2, Math.PI - 0.5); hips(hero); hero.headG.rotation.x = -0.45 * seg(t, 0.05, 0.3); hero.hat.userData.mask(0); });
// 16 "You see, the Americans"
S(tw("you", 14.36), "field", "day", 38, C(V(3.0, 2.3, -5.6), V(0, 1.9, -13.5), V(2.6, 2.2, -4.9), V(0, 1.9, -12.5)), (t) => { GI.forEach((c, i) => { const D = t * 1.7 + i * 0.4; put(c, [-2.5, 0.1, 2.5, -1.3, 1.4, -4.2][i], 0, [-13, -12.2, -13.2, -15.2, -15.6, -15][i] + t * 1.7, 0); walk(c, D); c.setFace({ eyes: ["round", "angry", "round", "tired", "wide", "round"][i], brows: ["flat", "angry", "up", "flat", "up", "angry"][i], mouth: ["flat", "frown", "smile", "flat", "grit", "frown"][i] }); }); tank(nm, -7.2, 0, -19 + t * 1.7, 0, 0, t * 1.7); }, { sunDir: () => V(0.5, 0.9, 1) });
// 17 "are stuck": bonk into the bank
S(tw("are", 15.2), "field", "day", 40, C(V(6.4, 2.6, -11.6), V(0.2, 1.9, -3.2), V(5.9, 2.5, -10.8), V(0.2, 2.0, -3.0)), (t) => { GI.slice(0, 4).forEach((c, i) => { const q = Math.abs(Math.sin(t * 7 + i)) * 0.1; put(c, -3.2 + i * 2.1, 0, -3.35 + q - (i === 3 ? 1.2 : 0), i === 3 ? 2.6 : 0.0); c.rig.rotation.x = i === 3 ? 0 : 0.22; if (i < 3) { c.headG.rotation.y = i === 1 ? 2.3 : 2.0; for (const k of [0, 1]) ik(c, k, L2W(c, k ? 0.42 : -0.42, 2.0, 0.85), V(k ? 1 : -1, -0.5, 0)); c.legs[i % 2].rotation.x = 0.5; } else hips(c); c.setFace({ eyes: i === 3 ? "tired" : "wide", brows: "up", mouth: "grit", sweat: true }); }); });
// 18 "because every field"
S(tw("because", 15.88), "field", "day", 50, C(V(26, 64, -66), V(0, 0, 0), V(18, 50, -52), V(0, 0, 2)), () => {}, { shadow: 60 });
// 19 "has a wall around it"
S(tw("has", 16.58), "field", "day", 46, C(V(19, 26, -24), V(1, 0, 15), V(14, 17, -17), V(0, 0, 14)), (t) => { GI.slice(0, 3).forEach((c, i) => { put(c, -4 + i * 4, 0, 12 + i * 2, i * 2 + t); walk(c, t * 1.2 + i); }); }, { shadow: 36 });
// 20 "Not a cute garden hedge"
S(tw("not", 17.7), "field", "day", 36, C(V(1.9, 2.0, -8.6), V(0.5, 1.45, -16), V(1.7, 1.95, -9.4), V(0.5, 1.45, -16)), (t) => { show(cute, 1.25, 0, -15.6); cute.rotation.z = Math.sin(t * 8) * 0.03; put(GI[3], -0.5, 0, -16, 0.55); idle(GI[3], t); const h = L2W(GI[3], 0.5, 1.95, 0.85); show(can, h.x, h.y - 0.28, h.z, 0.9); can.rotation.order = "YXZ"; can.rotation.x = 0.5; ik(GI[3], 1, h, V(1, -0.6, 0)); GI[3].arms[0].rotation.set(-0.4, 0, -0.9); GI[3].setFace({ eyes: "happy", brows: "up", mouth: "smile", blush: true }); can.updateMatrixWorld(true); const q = can.localToWorld(V(0, 0.2, 0.62)); for (let i = 0; i < 12; i++) { const a = (t * 2 + i / 12) % 1 * 0.5; puffAt(q.clone().add(V(0.5 * a + Math.sin(i * 7) * 0.05, -4 * a * a, 0.5 * a)), a + 0.05, 0.7, 0.2, "#7fc4ee", 1); } }, { sunDir: () => V(0.5, 0.9, 1) });
// 21 "A giant bank of"
S(tw("a", 18.94), "field", "day", 52, C(V(-10, 1.2, -13), V(1, 3.2, 0), V(-7.5, 1.1, -11.5), V(1.5, 3.4, 0)), () => {}, { sunDir: () => V(-0.6, 0.9, -1) });
// 22 "dirt, rocks and roots"
S(tw("dirt", 19.68), "field", "day", 36, C(V(-5.2, 1.5, -8.6), V(-4.2, 1.7, -1.5), V(1.6, 1.9, -8.2), V(2.4, 1.9, -1.5), (u) => u), () => {}, { sunDir: () => V(-0.7, 0.9, -1) });
// 23 "taller than a man"
S(tw("taller", 20.78), "field", "day", 44, C(V(3.6, 1.8, -14.2), V(0.4, 2.9, -2.6), V(3.2, 1.7, -13.2), V(0.4, 3.0, -2.6)), (t) => { put(GI[0], 0.5, 0, -3.7, Math.PI - 2.6); GI[0].root.rotation.y = 2.7; idle(GI[0], t); const j = Math.abs(Math.sin(t * 9)); GI[0].root.position.y = j * 0.35; GI[0].root.updateMatrixWorld(true); ik(GI[0], 1, L2W(GI[0], 0.35, 3.75, 0.15), V(1, 0, 0)); GI[0].headG.rotation.y = 0.5; GI[0].setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true }); }, { sunDir: () => V(0.3, 0.9, -1) });
// 24 "And the enemy hides": helmets pop up over the bank
S(tw("and", 21.68), "field", "day", 32, C(V(1.6, 3.2, -12.4), V(0, 4.1, 0), V(1.3, 3.3, -11.4), V(0, 4.2, 0)), (t) => { plug(false); E.forEach((e, i) => { const u = eout(seg(t, 0.12 + i * 0.12, 0.18)); put(e, -1.9 + i * 1.9, lerp(-0.6, 1.75, u), 1.35, Math.PI); idle(e, t); e.setFace({ eyes: "angry", brows: "angry", mouth: i === 1 ? "grin" : "smirk", look: [Math.sin(t * 7 + i) * 0.6, 0] }); }); }, { sunDir: () => V(0.4, 0.9, -1) });
// 25 "behind every single one"
S(tw("behind", 22.38), "field", "day", 48, C(V(13, 9.5, 14), V(0.5, 1.4, 1.5), V(11, 8.2, 12.6), V(0.5, 1.4, 1.0)), (t) => { guns([[-6.5, 6.4, Math.PI, 0.1], [6.4, 6.4, Math.PI, 0.1]]); E.forEach((e, i) => { put(e, -2.5 + i * 2.4, 0, 3.7, Math.PI + 0.1); e.rig.rotation.x = 0.1; idle(e, t); for (const k of [0, 1]) ik(e, k, L2W(e, k ? 0.4 : -0.4, 2.0, 0.8), V(k ? 1 : -1, -0.5, 0)); }); GI.slice(0, 3).forEach((c, i) => { put(c, -2 + i * 2.2, 0, -5, 0.1); idle(c, t); }); });
// 26 "So the captain tries it his way"
S(tw("so", 23.52), "field", "day", 32, C(V(4.6, 3.3, -13.2), V(0.2, 3.4, -24), V(4.1, 3.3, -14.6), V(0.3, 3.5, -24)), (t) => { tank(nm, 0, 0, -24); ride(cap, nm, 0.25, 0.55); idle(cap, t); hips(cap); cap.setFace({ eyes: "smug", brows: "raise", mouth: Math.sin(t * 18) > 0.1 ? "o" : "smirk" }); }, { sunDir: () => V(0.5, 0.9, 1) });
// 27 "with a normal tank"
S(tw("with", 24.94), "field", "day", 38, C(V(10.5, 1.9, -14.5), V(0, 1.9, -23.4), V(9.3, 1.8, -14.8), V(0, 1.9, -23.2)), (t) => { tank(nm, 0, 0, -24); ride(cap, nm, 0.6, 0.4); idle(cap, t); cap.arms[1].rotation.set(-0.5, 0, 1.3); cap.arms[0].rotation.set(0, 0, -0.3); nm.updateMatrixWorld(true); cap.setFace({ eyes: "smug", brows: "flat", mouth: "grin" }); }, { sunDir: () => V(0.6, 0.9, 1) });
// 28 "Full speed!"
S(tw("full", 25.86), "field", "day", 44, (u) => { const z = -19 + u * 7.5; return { pos: V(6.2 - u, 1.1, z + 6.2), look: V(0.2, 2.2, z) }; }, (t, d) => { const z = -19 + t / d * 7.5; tank(nm, 0, Math.abs(Math.sin(t * 20)) * 0.07, z, 0, 0.05 + Math.sin(t * 20) * 0.02, t * 12); ride(cap, nm, 0.1, 0.4); cap.rig.rotation.x = 0.15; point(cap, 1, cap.root.localToWorld(V(0.5, 2.3, 1.2))); cap.hat.rotation.x = -0.25 - Math.abs(Math.sin(t * 24)) * 0.1; cap.setFace({ eyes: "angry", brows: "angry", mouth: "shout" }); for (let i = 0; i < 14; i++) { const a = (t * 2.2 + i / 14) % 1; puffAt(V((i % 2 ? 1 : -1) * (1.5 + a * 0.8), 0.3 + a * 1.1, z - 3.4 - a * 4), a, 1, 2.4, "#cdb98c", 0.7); } }, { sunDir: () => V(0.5, 0.9, 1) });
// 29 "But it climbs straight up"
S(tw("but", 26.58), "field", "day", 50, C(V(13.5, 2.9, -12.5), V(0.2, 2.9, -5.6), V(12.6, 2.7, -12.5), V(0.2, 3.3, -4.6)), (t) => { plug(false); const k = eio(seg(t, 0.05, 0.75)); climb(t, k, t * 9); ride(cap, nm, 0.5, 0.35); cap.arms.forEach((a, i) => a.rotation.set(-0.5, 0, (i ? 1 : -1) * (1.2 + k * 1.1 + Math.sin(t * 20 + i) * 0.2))); cap.setFace({ eyes: "wide", brows: "up", mouth: "shout", sweat: true }); leaves(V(0, 0.4, -2.2), t, 8, 0.8); }, { sunDir: () => V(0.8, 0.9, -0.7) });
// 30 "like a dog on a couch"
S(tw("like", 27.66), "field", "day", 46, C(V(16.2, 2.6, -13.6), V(4.6, 2.5, -6.1), V(15.4, 2.5, -13.1), V(4.6, 2.6, -6.0)), (t) => { plug(false); climb(t, 1, t * 5); ride(cap, nm, 0.5, 0.35); cap.setFace({ eyes: "wide", brows: "up", mouth: "grit" }); show(couch, 7.6, 0, -5.0, 0); show(dog, 7.6, 1.45 + Math.abs(Math.sin(t * 9)) * 0.04, -6.1, 0); dog.rotation.x = -0.82; dog.userData.tail.rotation.z = Math.sin(t * 26) * 0.7; dog.userData.head.rotation.set(0.55, 0.75, 0); dog.userData.front.forEach((l) => (l.rotation.x = -0.15)); dog.userData.hind.forEach((l) => (l.rotation.x = 0.55)); }, { sunDir: () => V(0.9, 0.9, -0.6) });
// 31 "and shows the enemy its belly"
S(tw("and", 28.8), "field", "day", 42, C(V(3.4, 1.4, 12.8), V(0, 3.6, 0), V(2.8, 1.3, 11.6), V(0, 3.9, 0)), (t) => { plug(false); tank(nm, 0, 3.0 + Math.sin(t * 9) * 0.06, -1.5, 0, 0.98 + Math.sin(t * 9) * 0.03, t * 6);  E.forEach((e, i) => { put(e, [-3.4, 4.4, -5.2][i], 0, [5.6, 5.2, 6.4][i], [2.7, 3.7, 2.5][i]); idle(e, t); e.headG.rotation.x = -0.3; e.arms[1].rotation.set(-2.2, 0, 0.3); }); }, { sunDir: () => V(0.3, 0.7, 1) });
// 32 "The thinnest part it has": through the gun sight
S(tw("the", 30.12), "field", "day", 20, C(V(1.0, 2.0, 13), V(0.2, 4.1, 0), V(1.0, 2.0, 13), V(-0.1, 4.3, 0)), (t) => { plug(false); tank(nm, 0, 3.0 + Math.sin(t * 9) * 0.05, -1.5, 0, 1.02, t * 6); }, { scope: true, sunDir: () => V(0.3, 0.7, 1) });
// 33 "Behind the hedge, the enemy gunner"
const GP = V(-1.9, 0, 11.2), GUN1 = [[0.3, 10.4, Math.PI, 0.27]];
S(tw("behind", 31.16), "field", "day", 38, C(V(-6.4, 2.6, 4.4), V(-1.0, 1.75, 11), V(-5.7, 2.5, 4.9), V(-1.1, 1.8, 11)), (t) => { guns(GUN1); plug(false); put(E[0], GP.x, 0, GP.z, Math.PI + 0.35); idle(E[0], t); ik(E[0], 0, V(-0.55, 1.5, 10.9), V(0, -1, 0)); E[0].setFace({ eyes: "tired", brows: "flat", mouth: "flat", look: [0.2, -0.2] }); }, { sunDir: () => V(-0.6, 0.9, -0.9) });
// 34 "can't believe his eyes"
S(tw("can't", 32.56), "field", "day", 26, C(V(-3.0, 2.5, 5.8), V(-1.9, 2.4, 11.2), V(-2.9, 2.5, 6.7), V(-1.9, 2.42, 11.2)), (t) => { guns(GUN1); plug(false); put(E[0], GP.x, 0, GP.z, Math.PI + 0.1); idle(E[0], t); const rb = t < 0.42; E[0].root.updateMatrixWorld(true); if (rb) for (const i of [0, 1]) ik(E[0], i, L2W(E[0], (i ? 0.2 : -0.2) + Math.sin(t * 30) * 0.04, 2.52, 0.62), V(i ? 1 : -1, -0.4, 0)); else E[0].hat.position.y += Math.max(0, sqk(t - 0.42, 11, 4)) * 0.3; E[0].setFace(rb ? { eyes: "closed", brows: "flat", mouth: "flat" } : { eyes: "wide", brows: "up", mouth: "wide", look: [0, -0.4] }); }, { sunDir: () => V(-0.4, 0.9, -1) });
// 35 "He aims"
S(tw("he", 33.66), "field", "day", 15, C(V(0.6, 2.0, 13), V(1.5, 3.2, 0), V(0.6, 2.0, 13), V(0.0, 4.0, 0)), (t) => { plug(false); tank(nm, 0, 3.0 + Math.sin(t * 9) * 0.05, -1.5, 0, 1.02, t * 6); ride(cap, nm, 0, 0.4); }, { scope: true, sunDir: () => V(0.3, 0.7, 1) });
// 36 "He smiles"
S(tw("he", 34.24), "field", "day", 24, C(V(-2.8, 2.45, 6.6), V(-1.9, 2.35, 11.2), V(-2.7, 2.45, 7.2), V(-1.9, 2.38, 11.2)), (t) => { guns(GUN1); plug(false); put(E[0], GP.x, 0, GP.z, Math.PI + 0.1); E[0].headG.rotation.z = 0.1 * seg(t, 0.1, 0.3); E[0].setFace({ eyes: "squint", brows: "angry", mouth: t > 0.15 ? "grin" : "smirk", look: [0, -0.1] }); }, { sunDir: () => V(-0.4, 0.9, -1) });
// 37 "Boom!"
S(tw("boom", 34.92), "field", "day", 42, C(V(6.6, 3.4, 16.6), V(1.1, 3.2, 3), V(7.0, 3.5, 17.0), V(1.1, 3.4, 3)), (t) => { guns(GUN1); plug(false); const a = t - 0.03, gn = REF.guns[0]; gn.position.z += a > 0 ? 0.6 * Math.exp(-a * 7) : 0; gn.updateMatrixWorld(true); put(E[0], GP.x, 0, GP.z, Math.PI); for (const i of [0, 1]) ik(E[0], i, E[0].headWorld().add(V(i ? -0.55 : 0.55, 0, 0)), V(i ? -1 : 1, 0, 0)); tank(nm, 0, 3.0 + (a > 0 ? sqk(a, 18, 4) * 0.3 : 0), -1.5 - eout(seg(a, 0.05, 0.4)) * 1.4, 0, 1.02 - eout(seg(a, 0.05, 0.4)) * 0.2); burst(V(0, 4.3, 0.6), a - 0.05, 1.5); if (a >= 0 && a < 0.1) { const m = gunMouth(0); FLASH.visible = true; FLASH.position.copy(m); FLASH.scale.setScalar(3.4); } for (let i = 0; i < 5; i++) puffAt(gunMouth(0).add(V(0, a * 0.7, -0.5 - i * 0.4)), a - i * 0.02, 1.2, 1.4, "#dcdcdc", 0.8); }, { shake: () => T("boom", 34.92) + 0.03, sunDir: () => V(0.3, 0.7, 1) });
// 38 "And the captain walks home"
S(tw("and", 35.42), "field", "day", 42, C(V(-1.4, 2.0, -19.0), V(0.5, 2.5, -8), V(-1.2, 2.0, -20.0), V(0.5, 2.5, -8)), (t) => { plug(false); tank(nm, 0, 2.25, -2.1, 0, 0.82); nm.position.x = 1.6; }, { sunDir: () => V(-0.5, 0.9, -1) });
// 39 "without his eyebrows"
S(tw("without", 36.36), "field", "day", 24, C(V(-0.7, 2.5, -16.2), V(0.0, 2.45, -11), V(-0.5, 2.5, -15.5), V(0.0, 2.45, -11)), (t) => { plug(false); tank(nm, 1.9, 2.25, -2.1, 0, 0.82); put(cap, 0, 0, -11, Math.PI + 0.1); idle(cap, t, 0.6); soot(cap); cap.hat.rotation.z = 0.28; cap.setFace({ eyes: "wide", mouth: "flat", look: [Math.sin(t * 5) * 0.3, 0.2] }); smoke(cap.headWorld().add(V(-0.1, 0.75, -0.25)), t, 6, 0.35); }, { sunDir: () => V(-0.3, 0.9, -1) });
// 40 diagram "Ever poke a baked potato with a spoon..."
S(tw("ever", 37.22), "field", "day", 40, C(V(0, 2, 10), V(0, 2, 0), V(0, 2, 10), V(0, 2, 0)), () => {}, { diagram: true });
// 41 "So the teeth bite into the dirt"
const pushed = (t, z0, v, sh = 1) => { const z = z0 + t * v; tank(rh, Math.sin(t * 40) * 0.02 * sh, 0, z, 0, Math.sin(t * 31) * 0.008, t * v * 2.2); return z; };
S(tw("so", 41.6), "field", "day", 42, C(V(8.6, 1.8, -8.4), V(0.8, 1.5, -3.9), V(7.8, 1.6, -7.8), V(0.8, 1.5, -3.5)), (t) => { const z = lerp(-9.8, -7.1, eout(seg(t, 0, 0.75))), a = t - 0.55; tank(rh, 0, 0, z, 0, a > 0 ? -sqk(a, 20, 5) * 0.04 : 0, z * 1.5); driver(drv, rh, 0.5); drv.setFace({ eyes: "angry", brows: "angry", mouth: "grit" }); if (a > 0) { REF.plug.position.x = sqk(a, 30, 5) * 0.1; leaves(V(0, 0.4, -2.9), t, 9, 0.8); deb.visible = true; deb.userData.set(a * 0.8, V(0, -2.2, -2.2), -1, 0.4, 0.5, 0.45); } }, { shakeSoft: () => T("so", 41.6) + 0.55, sunDir: () => V(0.9, 0.8, -0.7) });
// 42 "the tank can't climb"
S(tw("the", 42.96), "field", "day", 46, C(V(13.0, 2.6, -13.2), V(0.3, 2.3, -5.6), V(12.2, 2.5, -12.4), V(0.3, 2.3, -5.2)), (t) => { pushed(t, -7.0, 0.5); driver(drv, rh, 0.6); drv.setFace({ eyes: "angry", brows: "angry", mouth: "grit", sweat: true }); REF.plug.position.set(Math.sin(t * 43) * 0.05, Math.sin(t * 37) * 0.03, t * 0.25); leaves(V(0, 0.3, -2.4), t, 9, 0.9); for (let i = 0; i < 8; i++) { const a = (t * 1.6 + i / 8) % 1; puffAt(V(i % 2 ? 1.4 : -1.4, 0.3 + a * 0.9, -10 - a * 2.6), a, 1, 1.9, "#b99a68", 0.7); } }, { sunDir: () => V(0.9, 0.9, -0.7) });
// 43 "and thirty tons of steel"
S(tw("and", 44.02), "field", "day", 46, C(V(-8.8, 1.2, -9.4), V(0.0, 2.1, -4.4), V(-7.9, 1.0, -8.4), V(0, 2.1, -4.0)), (t) => { pushed(t, -6.4, 0.8, 1.6); driver(drv, rh, -0.4); drv.setFace({ eyes: "angry", brows: "angry", mouth: talk(t, "shout", "grit") }); REF.plug.position.set(Math.sin(t * 47) * 0.07, Math.sin(t * 39) * 0.04, 0.2 + t * 0.5); leaves(V(0, 0.5, -1.9), t, 9, 1); }, { sunDir: () => V(-0.8, 0.9, -0.8) });
// 44 "push straight through"
S(tw("push", 44.92), "field", "day", 46, C(V(4.6, 2.0, 15.2), V(0, 2.1, 0), V(5.0, 2.1, 16.2), V(0, 2.0, 3)), (t) => { const a = t - 0.1; const z = a < 0 ? -5.3 : -5.3 + a * 9.5; tank(rh, 0, 0, z, 0, a > 0 ? sqk(a, 12, 3) * 0.05 : 0, z * 1.3); hat.visible = a > 0.05; driver(drv, rh, 0.3); drv.setFace({ eyes: "wide", brows: "angry", mouth: "shout" }); if (a > 0) { plug(false, false); deb.visible = true; deb.userData.set(a, V(0, 0, 0.6), 1, 0.95, 0.6);  } }, { shakeSoft: () => T("push", 44.92) + 0.1, sunDir: () => V(0.4, 0.8, 1) });
// 45 "So the next morning"
const MG = [[-2.5, 12.6, 0, 0.04], [2.5, 12.6, 0, 0.04], [-8.5, 13, 0.1, 0.04]], EP = [V(-4.6, 0, 11.5), V(0, 0, 11.2), V(4.7, 0, 11.5)];
function post(t, f) { guns(MG); E.forEach((e, i) => { put(e, EP[i].x, 0, EP[i].z, 0); idle(e, t + i); f && f(e, i); }); }
S(tw("so", 45.8), "field", "dawn", 54, C(V(5.5, 6.6, 1.8), V(0.2, 1.0, 17), V(4.6, 6.0, 2.6), V(0.2, 1.2, 17)), (t) => { post(t); }, { sunDir: () => V(0.7, 0.45, 0.6) });
// 46 "the enemy points every gun at the gate"
S(tw("the", 46.48), "field", "dawn", 50, C(V(-1.0, 4.4, 4.2), V(0, 1.2, 18), V(-0.4, 4.0, 5.2), V(0, 1.4, 22)), (t) => { post(t, (e, i) => point(e, i ? 0 : 1, L2W(e, i ? -1.0 : 1.0, 1.9, 0.8))); const u = eout(seg(t, 0.35, 0.4)); REF.guns.forEach((g2, i) => { g2.userData.up.rotation.y = lerp(i ? 0.7 : -0.7, i === 1 ? -0.1 : 0.1, u); }); }, { sunDir: () => V(-0.7, 0.5, -0.5) });
// 47 "and waits"
S(tw("and", 48.4), "field", "dawn", 32, C(V(0.9, 2.3, 20.6), V(0, 2.1, 11), V(0.7, 2.3, 19.9), V(0, 2.1, 11)), (t) => { post(t, (e, i) => { e.setFace({ eyes: "squint", brows: "angry", mouth: "frown" }); crossArms(e); }); }, { sunDir: () => V(0.5, 0.6, 1) });
// 48 "And waits": cobwebs, asleep
S(tw("and", 49.0), "field", "dawn", 26, C(V(-4.9, 2.5, 18.4), V(-4.4, 2.25, 11.5), V(-4.8, 2.5, 17.8), V(-4.4, 2.25, 11.5)), (t) => { post(t, (e) => { e.headG.rotation.set(0.12 + Math.sin(t * 5) * 0.06, 0, 0.2); e.setFace({ eyes: "closed", brows: "flat", mouth: "o" }); }); const h = E[0].headWorld(); show(web, h.x + 0.72, h.y - 0.35, h.z + 0.15, 0); web.scale.setScalar(0.95); }, { sunDir: () => V(0.5, 0.6, 1) });
// 49 "Then the hedge behind them starts to shake"
S(tw("then", 49.6), "field", "dawn", 44, C(V(1.6, 4.9, 21), V(0.7, 2.4, 5), V(1.4, 4.7, 19.8), V(0.6, 2.5, 4)), (t) => { post(t, (e, i) => e.setFace(t > 0.95 ? { eyes: "wide", brows: "up", mouth: "flat", look: [i ? -0.9 : 0.9, 0] } : { eyes: "tired", brows: "flat", mouth: "flat" })); const k = seg(t, 0.35, 0.5); REF.plug.position.set(Math.sin(t * 48) * 0.16 * k, Math.abs(Math.sin(t * 41)) * 0.14 * k, 0); REF.plug.rotation.z = Math.sin(t * 44) * 0.025 * k; if (k > 0) leaves(V(0, 2.6, 2.4), t, 9, 1.1 * k); }, { sunDir: () => V(0.5, 0.6, 1) });
// 50-52 "Crack. Crack. Crack!"
const poke = (t, z) => { tank(rh, 0, 0, z + eout(seg(t, 0, 0.1)) * 0.5, 0, 0, 0); deb.visible = true; deb.userData.set(t, V(0, -2.2, 2.6), 1, 0.4, 0.7, 0.42); leaves(V(0, 0.9, 2.6), t + 0.3, 7, 0.8); };
S(tw("crack", 51.4), "field", "dawn", 34, C(V(5.0, 1.6, 10.2), V(0.3, 1.5, 2), V(4.8, 1.6, 9.7), V(0.3, 1.5, 2)), (t) => { poke(t, -2.45); }, { shakeSoft: () => T("crack", 51.4), sunDir: () => V(0.5, 0.6, 1) });
S(tw("crack", 51.82), "field", "dawn", 24, C(V(0.9, 2.5, 16.8), V(0, 2.4, 11.2), V(0.8, 2.5, 16.2), V(0, 2.42, 11.2)), (t) => { post(t, (e) => { e.headG.rotation.y = 0.0; e.setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true, look: [0.9, 0] }); e.hat.position.y += Math.max(0, sqk(t, 14, 6)) * 0.3; }); REF.plug.position.x = Math.sin(t * 50) * 0.15; }, { shakeSoft: () => T("crack", 51.82), sunDir: () => V(0.5, 0.6, 1) });
S(tw("crack", 52.2), "field", "dawn", 36, C(V(-4.2, 1.5, 9.6), V(0, 1.8, 1.6), V(-4.0, 1.5, 9.0), V(0, 1.8, 1.6)), (t) => { poke(t, -1.8); REF.plug.position.x = Math.sin(t * 50) * 0.12; }, { shakeSoft: () => T("crack", 52.2), sunDir: () => V(-0.5, 0.6, 1) });
// 53 "And the tank walks out"
const panic = (t) => { guns(MG); E.forEach((e, i) => { const D = t * 3.4; put(e, EP[i].x + [0, 3.3, 0.6][i] + [-0.55, 0.5, 0.7][i] * D, 0, EP[i].z + [0.5, 0.1, 0.5][i] * D, [-0.8, 1.2, 0.9][i]); walk(e, D, { noArms: true }); e.arms.forEach((a, k) => a.rotation.set(-0.3, 0, (k ? 1 : -1) * (2.4 + Math.sin(t * 24 + k) * 0.3))); e.setFace({ eyes: "wide", brows: "up", mouth: "shout", sweat: true }); }); };
S(tw("and", 52.62), "field", "dawn", 46, C(V(1.6, 2.6, 21.0), V(0, 2.5, 6), V(1.3, 2.5, 20.4), V(0, 2.5, 7)), (t) => { panic(t); plug(false, false); const z = -1.4 + t * 6; tank(rh, 0, 0, z, 0, Math.max(0, sqk(t, 9, 3)) * 0.06, t * 5); hat.visible = true; hat.rotation.z = sqk(t, 10, 3) * 0.1; driver(hero, rh, 0.1); hero.setFace({ eyes: "smug", brows: "flat", mouth: "grin" }); deb.visible = true; deb.userData.set(t + 0.16, V(0, 0, 0.6), 1, 0.7, 0.5, 0.8);  }, { shakeSoft: () => T("and", 52.62), sunDir: () => V(0.5, 0.6, 1) });
// 54 "wearing the hedge like a hat"
S(tw("wearing", 53.72), "field", "dawn", 38, C(V(7.0, 2.6, 18.5), V(0.1, 3.0, 6.2), V(6.2, 2.5, 17.7), V(0.1, 3.2, 6.6)), (t) => { plug(false, false); tank(rh, 0, 0, 5.2 + t * 0.9, 0, Math.sin(t * 15) * 0.008, t * 0.9); hat.visible = true; hat.position.y = 3.45 + Math.abs(Math.sin(t * 10)) * 0.12; hat.rotation.z = Math.sin(t * 10) * 0.05; driver(hero, rh, 0.45); hero.setFace({ eyes: "happy", brows: "up", mouth: "grin" }); deb.visible = true; deb.userData.set(3, V(0, 0, -1.5), 1, 0.5); }, { sunDir: () => V(0.6, 0.6, 1) });
// 55 "And the best part?"
S(tw("and", 54.76), "field", "day", 26, C(V(3.6, 2.5, -11.4), V(2.9, 2.35, -17.6), V(3.5, 2.5, -12.4), V(2.9, 2.38, -17.6)), (t) => { yard(); put(hero, HF.x, 0, HF.z, 0.1); idle(hero, t); ik(hero, 1, L2W(hero, 0.5, 2.15, 0.55), V(1, -0.8, 0)); hero.headG.rotation.z = -0.08; hero.setFace({ eyes: "smug", brows: "raise", mouth: Math.sin(t * 18) > 0 ? "o" : "smirk" }); }, { sunDir: () => V(0.4, 0.9, 1) });
// 56 "Those teeth were made from"
S(tw("those", 55.78), "beach", "day", 46, C(V(397.6, 3.8, -12), V(400.6, 1.1, 8), V(398, 3.3, -10.6), V(400.6, 1.1, 8)), (t) => { show(hog, 400, hBeach(0, 2), 2, 0.6); put(hero, 401.9, hBeach(1.9, 0), 0.0, 2.6); D2(t); REF.sign.rotation.y = Math.PI + 0.15; }, { sunDir: () => V(-0.5, 0.9, -0.8) });
// 57 "the enemy's own beach traps"
function D2(t) { put(hero, 401.7, 0.02, 0.5, -0.85); const s = Math.sin(t * 17) * 0.22, d = V(-0.75, 0, 0.66); const a = V(401.35, 1.55, 0.95); saw.visible = true; saw.position.copy(a).addScaledVector(d, s - 0.15); saw.rotation.set(0, -2.42, 0); saw.updateMatrixWorld(true); idle(hero, t); ik(hero, 1, saw.localToWorld(V(-0.1, 0.0, 0.02)), V(1, -0.6, 0)); ik(hero, 0, V(400.9, 1.95, 1.2), V(-0.5, 0.5, 0)); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk", look: [0.5, 0] }); const q = a.clone().addScaledVector(d, 0.45); for (let i = 0; i < 8; i++) { const k = (t * 3 + i / 8) % 1; puffAt(q.clone().add(V(Math.sin(i * 5) * k * 0.4, 0.2 * k - k * k * 0.8, Math.cos(i * 5) * k * 0.3)), k * 0.4 + 0.03, 0.5, 0.25, "#ffcf6a", 1); } }
S(tw("the", 56.76), "beach", "day", 46, C(V(396.2, 2.2, -5.7), V(400.95, 1.75, 1.2), V(396.7, 2.1, -5.1), V(400.95, 1.75, 1.2)), (t) => { show(hog, 400, hBeach(0, 2), 2, 0.6); D2(t); hero.root.rotation.y = -1.25; REF.sign.rotation.y = Math.PI + 0.48; hero.headG.rotation.y = -0.45; }, { sunDir: () => V(-0.7, 0.9, -0.9) });
// 58 "Soon, hundreds of tanks had them"
const herd = (t, v = 1.6) => RH.forEach(([x, z], i) => REF.herd.set(i, x, hBeach(x, z + t * v) + Math.abs(Math.sin(t * 12 + i)) * 0.03, z + t * v, 0));
S(tw("soon", 58.2), "beach", "day", 44, C(V(405, 4.4, -28), V(400, 1.0, -62), V(410, 15, -24), V(400, -1, -70)), (t) => { herd(t, 2.2); for (let i = 0; i < 16; i++) { const a = (t * 1.2 + i / 16) % 1; puffAt(V(400 + (i - 8) * 4, 0.5 + a, -50 - (i % 5) * 9), a, 1, 3.2, "#d9c69a", 0.45); } }, { sunDir: () => V(0.5, 0.8, 1), shadow: 34 });
// 59 "They called it"
S(tw("they", 59.76), "beach", "dawn", 34, C(V(400.4, 1.0, -33.6), V(400, 1.5, -46), V(400.3, 0.9, -34.6), V(400, 1.6, -46)), (t) => { herd(t, 0.8); }, { sunDir: () => V(-0.6, 0.5, 1) });
// 60 "the Rhino"
S(tw("the", 60.5), "field", "dawn", 40, C(V(4.6, 0.9, -11.0), V(0.9, 2.0, -20.5), V(4.1, 0.8, -12.0), V(0.9, 2.15, -20.5)), (t) => { yard(); put(hero, 2.7, 0, -17.4, 0.2); idle(hero, t, 0.5); crossArms(hero); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk" }); }, { sunDir: () => V(0.5, 0.6, 1) });
// 61 "While the captain finally"
const LZ = -14.0; const bush = (x, t = 0, v = 0) => { tank(rh, x, 0, LZ - 2.6, Math.PI / 2, 0, v * t); cover.visible = true; };
S(tw("while", 61.2), "field", "day", 38, C(V(3.4, 2.3, -3.4), V(-0.2, 2.0, -14), V(3.0, 2.3, -4.2), V(0, 2.0, -14)), (t) => { bush(0); const D = t * 1.7; put(cap, -1.9 + D, 0, LZ + 0.9, Math.PI / 2 - 0.35); walk(cap, D, { lean: 0.14 }); cap.headG.rotation.y = -0.6; soot(cap, 0.6); cap.hat.rotation.z = 0.25; cap.setFace({ eyes: "tired", mouth: "frown", sweat: true }); }, { sunDir: () => V(0.3, 0.9, 1) });
// 62 "leans on a hedge to rest"
function lean(t, k) { put(cap, 0.1, 0, LZ + 0.55, 0.12); cap.rig.rotation.x = -0.2 * k; cap.rig.position.z = 0.2 * k; cap.legs.forEach((l, i) => (l.rotation.x = i ? -0.28 * k : -0.1 * k)); soot(cap, 0.6); cap.hat.rotation.z = 0.25; }
S(tw("leans", 62.04), "field", "day", 34, C(V(2.2, 2.3, -4.6), V(0.1, 1.8, -13.6), V(1.9, 2.3, -5.4), V(0.1, 1.85, -13.6)), (t) => { bush(0); lean(t, eout(seg(t, 0.05, 0.3))); crossArms(cap); cap.setFace(t < 0.35 ? { eyes: "tired", mouth: "flat" } : { eyes: "closed", mouth: "smile" }); const a = t - 0.7; if (a > 0) for (let i = 0; i < 4; i++) puffAt(cap.headWorld().add(V(0.5 + i * 0.12, 0.5 + a * 0.6 + i * 0.1, 0)), a, 1, 0.3, "#ffffff", 0.6); }, { sunDir: () => V(0.3, 0.9, 1) });
// 63 "And the hedge drives away"
S(tw("and", 63.42), "field", "day", 46, C(V(2.9, 2.4, -4.6), V(0.9, 1.7, -14), V(2.7, 2.4, -4.3), V(1.2, 1.6, -14)), (t) => { const a = Math.max(0, t - 0.12), x = a * a * 5.2; bush(x, 1, x); rh.rotation.z = Math.sin(t * 20) * 0.01; const f = ein(seg(t, 0.28, 0.34)), w = Math.max(0, sqk(t - 0.62, 18, 7)); lean(t, 1); cap.rig.rotation.x = lerp(-0.2, -1.12, f) + w * 0.2; cap.headG.rotation.x = 0.75 * f; cap.rig.position.set(0, lerp(0, -0.22, f), lerp(0.2, 0.6, f)); cap.legs.forEach((l, i) => (l.rotation.x = lerp(i ? -0.28 : -0.1, i ? -0.55 : -0.38, f) - w)); cap.arms.forEach((q, i) => q.rotation.set(-0.3, 0, (i ? 1 : -1) * lerp(0.6, 2.2, f))); cap.hat.position.y += Math.sin(seg(t, 0.5, 0.6) * Math.PI) * 0.4; cap.setFace(f < 0.05 ? { eyes: "closed", mouth: "smile" } : { eyes: "wide", mouth: "shout" }); if (t > 0.6) for (let i = 0; i < 8; i++) puffAt(V(0.1 + Math.cos(i) * 1.1, 0.3, LZ - 0.4 + Math.sin(i * 2) * 0.8), t - 0.6, 0.7, 1.2, "#d8c79a", 0.35); for (let i = 0; i < 8; i++) { const q = (t * 2 + i / 8) % 1; if (a > 0) puffAt(V(x - 3.8 - q * 2, 0.6 + q, LZ - 2.6 + (i % 2 ? 1 : -1)), q, 1, 1.9, "#8d8a84", 0.7); } }, { shakeSoft: () => T("drives", 63.76) + 0.25, sunDir: () => V(0.3, 0.9, 1) });
// smoke behind the walking captain is drawn on top of shot 38
{ const s38 = SH.find((s) => Math.abs(s.t - T("and", 35.42)) < 0.01), f0 = s38.fn; s38.fn = (t, d) => { f0(t, d); smoke(V(1.6, 4.4, -3.0), t, 12, 1.5); const D = t * 1.5; put(cap, -0.5, 0, -9.6 - D, Math.PI + 0.06); walk(cap, D, { lean: 0.02, arms: 0.3 }); soot(cap); cap.hat.rotation.z = 0.28; cap.setFace({ eyes: "wide", mouth: "flat" }); smoke(cap.headWorld().add(V(-0.1, 0.75, -0.25)), t, 6, 0.4); }; }

// ---------------- DOM overlays ----------------
const capEl = document.getElementById("cap");
const scopeEl = document.getElementById("scope");
const flashEl = document.getElementById("flash");
const diag = document.getElementById("diag"), dg = diag.getContext("2d");
// caption chunks: 1-2 words
const CH_ = [];
{ let i = 0; while (i < W.length) { let w = W[i].w, s = W[i].s, j = i + 1; const clean = (x) => x.replace(/[^a-z']/gi, ""); if (clean(W[i].w).length <= 3 && j < W.length && (clean(W[i].w) + clean(W[j].w)).length <= 9 && !/[.,?!]$/.test(W[i].w)) { w += " " + W[j].w; j++; } CH_.push({ w, s }); i = j; } }
for (let k = 0; k < CH_.length; k++) CH_[k].e = k + 1 < CH_.length ? CH_[k + 1].s : DUR;
function caption(t) {
  let txt = ""; for (const c of CH_) if (t >= c.s && t < c.e) { txt = c.w; break; }
  if (capEl.textContent !== txt) capEl.textContent = txt;
}


function drawDiagram(t, d) {
  const g = dg, Wd = 1080, Hd = 1920, ink = "#1b1720"; g.fillStyle = "#f3ecd8"; g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = "rgba(120,150,190,0.35)"; g.lineWidth = 2; for (let x = 0; x < Wd; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hd); g.stroke(); } for (let y = 0; y < Hd; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y); g.stroke(); }
  g.lineCap = g.lineJoin = "round"; const t0 = T("ever", 37.22), at = (w, x) => T(w, x) - t0, pop = (s0, x, y, f) => { const u = seg(t, s0, 0.16); if (u <= 0) return; const s = u < 1 ? 0.3 + 0.85 * eout(u) : 1; g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
  const txt = (s, x, y, sz, col = ink, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `bold ${sz}px "Comic Sans MS"`; g.textAlign = "center"; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  const potato = (dent, hole) => { g.fillStyle = "#c98d4e"; g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(-210, 20); g.bezierCurveTo(-230, -120, -90, -150, 20, -128); g.bezierCurveTo(150, -140, 250, -60, 225, 40); g.bezierCurveTo(200, 150, 60, 140, -40, 135); g.bezierCurveTo(-150, 140, -205, 110, -210, 20); g.fill(); g.stroke(); g.fillStyle = "rgba(90,50,20,0.55)"; for (const [x, y, r] of [[-130, 20, 11], [-60, 70, 9], [60, 60, 12], [150, 10, 9], [110, -60, 8], [-120, -60, 8]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0.3, 0, 7); g.fill(); } g.strokeStyle = "rgba(255,225,170,0.75)"; g.lineWidth = 12; g.beginPath(); g.arc(-90, -10, 90, 3.6, 4.5); g.stroke(); g.strokeStyle = "rgba(120,120,130,0.7)"; g.lineWidth = 8; for (const x of [-30, 40]) { const w = Math.sin(t * 5 + x) * 9; g.beginPath(); g.moveTo(x, -165); g.bezierCurveTo(x + 22 + w, -190, x - 22 + w, -215, x + w, -245); g.stroke(); } };
  const handle = () => { g.beginPath(); g.roundRect(-15, -330, 30, 235, 15); g.fill(); g.stroke(); };
  const spoon = () => { g.fillStyle = "#cfd6dc"; g.strokeStyle = ink; g.lineWidth = 10; handle(); g.beginPath(); g.ellipse(0, -40, 50, 74, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 9; g.beginPath(); g.arc(-4, -44, 30, 3.3, 4.4); g.stroke(); };
  const forkD = (c = "#cfd6dc") => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 10; handle(); g.beginPath(); g.moveTo(-62, -100); g.lineTo(62, -100); for (const x of [62, 26, -10, -46]) { g.lineTo(x, 42); g.lineTo(x - 9, 60); g.lineTo(x - 18, 42); g.lineTo(x - 18, -50); if (x > -46) g.lineTo(x - 36 + 2, -50); } g.lineTo(-62, -100); g.fill(); g.stroke(); };
  const pot = at("baked", 37.78), sp = at("spoon", 38.54), sl = at("slides", 39.26), fk = at("fork", 40.14), dg2 = at("digs", 40.3), ho = at("holds", 41.08);
  const zz = 1 - eio(seg(t, fk - 0.42, 0.28)); g.save(); g.translate(lerp(0, 540, zz), lerp(0, 700, zz)); g.scale(1 + 0.25 * zz, 1 + 0.25 * zz); g.translate(-560 * zz, -560 * zz);
  // top row: spoon slides off
  pop(-1, 400, 560, () => potato()); { const u = eout(seg(t, sp - 0.35, 0.3)), s = eio(seg(t, sl - 0.05, 0.42)), bump = Math.sin(clamp((t - sp + 0.05) * 9, 0, 9.4)) * 8; if (u > 0) { g.save(); g.translate(lerp(430, 700, s), lerp(120, 420, u) + lerp(0, 190, s * s) + (s > 0 ? 0 : bump)); g.rotate(lerp(0.12, 0.8, s)); spoon(); g.restore(); } } if (t > sp - 0.3) txt("spoon", 820, 300, 74); pop(at("off", 39.5), 880, 830, () => { g.strokeStyle = "#d62b2b"; g.lineWidth = 30; g.beginPath(); g.moveTo(-62, -62); g.lineTo(62, 62); g.moveTo(62, -62); g.lineTo(-62, 62); g.stroke(); });
  g.restore();
  // bottom row: fork digs in
  if (t > fk - 0.25) { g.save(); g.setLineDash([26, 22]); g.strokeStyle = "rgba(27,23,32,0.5)"; g.lineWidth = 8; g.beginPath(); g.moveTo(60, 890 - 20); g.lineTo(700, 870); g.stroke(); g.restore(); } const fu = ein(seg(t, dg2 - 0.15, 0.16)); pop(fk - 0.2, 400, 1160 + (fu > 0 ? Math.sin(seg(t, dg2, 0.25) * Math.PI) * 12 : 0), () => { g.save(); g.beginPath(); g.rect(-600, -900, 1400, lerp(780, 790, fu)); g.clip(); g.restore(); potato(); });
  if (t > fk - 0.1) { g.save(); g.beginPath(); g.rect(0, 0, Wd, 1060); g.clip(); g.translate(430, lerp(880, 1052, fu)); forkD(); g.restore(); if (fu >= 1) { g.strokeStyle = ink; g.lineWidth = 8; for (const x of [-52, -16, 20, 56]) { g.beginPath(); g.ellipse(430 + x - 2, 1060, 13, 6, 0, 0, 7); g.stroke(); } } txt("fork", 800, 1010, 74); }
  pop(ho - 0.1, 890, 1170, () => { g.strokeStyle = "#2f9a46"; g.lineWidth = 30; g.beginPath(); g.moveTo(-70, 5); g.lineTo(-20, 58); g.lineTo(78, -62); g.stroke(); });
  // below the caption: the same trick on a tank
  pop(at("in", 40.62), 300, 1680, () => { g.scale(1.15, 1.15); g.strokeStyle = ink; g.lineWidth = 9; g.fillStyle = "#33342c"; g.beginPath(); g.roundRect(-165, 25, 330, 88, 44); g.fill(); g.stroke(); for (let i = 0; i < 5; i++) { g.fillStyle = "#66733c"; g.beginPath(); g.arc(-115 + i * 57, 70, 25, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); } g.lineWidth = 9; g.beginPath(); g.roundRect(55, -92, 150, 24, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-160, -42, 320, 76, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-85, -122, 165, 84, 12); g.fill(); g.stroke(); g.fillStyle = "#cfd6dc"; for (const y of [-8, 26, 60]) { g.beginPath(); g.moveTo(165, y - 16); g.lineTo(262, y); g.lineTo(165, y + 14); g.closePath(); g.fill(); g.stroke(); } });
  pop(at("in", 40.62) + 0.1, 830, 1690, () => { g.fillStyle = "#96683c"; g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(-190, 130); g.bezierCurveTo(-185, -10, -120, -80, 0, -85); g.bezierCurveTo(120, -80, 185, -10, 190, 130); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#6f9d48"; g.beginPath(); for (const [x, y, r] of [[-95, -95, 52], [-30, -130, 62], [45, -125, 60], [105, -85, 48]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.stroke(); g.fill(); g.strokeStyle = "#5b3c24"; g.lineWidth = 8; for (const x of [-90, -10, 80]) { g.beginPath(); g.moveTo(x, -40); g.quadraticCurveTo(x - 25, 20, x + 8, 70); g.stroke(); } });
}

// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return; t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt0 = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t, u = clamp(lt0 / d, 0, 1);
  for (const k in SETS) SETS[k].visible = k === sh.set;
  for (const c of CH) { c.reset(); c.root.quaternion.identity(); c.root.visible = false; c.arms.forEach((a) => (a.visible = true)); c.root.scale.setScalar(c.scale); } hero.hat.userData.mask(0);
  for (const k in P) { P[k].visible = false; P[k].scale.setScalar(1); P[k].rotation.order = "XYZ"; P[k].rotation.set(0, 0, 0); } hat.visible = cover.visible = false; hat.position.set(0, 3.45, -0.5); hat.rotation.set(0, 0, 0);
  REF.plug.position.set(0, 0, 0); REF.plug.rotation.set(0, 0, 0); plug(); guns([]); for (const g of REF.guns) g.userData.up.rotation.y = 0; REF.herd.group.visible = Math.abs(sh.t - T("soon", 58.2)) < 0.01 || Math.abs(sh.t - T("they", 59.76)) < 0.01; REF.sign.rotation.y = -0.15;
  for (const p of PUFFS) p.visible = false; puffN = 0; for (const s of SPK) s.visible = false; FLASH.visible = false; arcL.intensity = 0;
  light(sh.lp); for (const a of SETS[sh.set].userData.anim || []) a.userData.update(t); stars.userData.update(t);
  sh.fn(lt0, d);
  const cm = sh.cam(u); camera.fov = sh.fov; camera.position.copy(cm.pos);
  const jt = sh.o.scope ? 0.05 : 0.015; camera.position.x += Math.sin(t * 1.3 * (sh.o.scope ? 4 : 1)) * jt; camera.position.y += Math.sin(t * 1.7 + 1) * jt * 0.8;
  const sk = (f, amp, len) => { const a = t - f(); if (a > 0 && a < len) { const k = (1 - a / len) * amp; camera.position.x += Math.sin(a * 90) * k; camera.position.y += Math.cos(a * 77) * k; } };
  if (sh.o.shake) sk(sh.o.shake, 0.18, 0.45); if (sh.o.shakeSoft) sk(sh.o.shakeSoft, 0.09, 0.4);
  if (window.DBGCAM) { const D = window.DBGCAM; camera.position.set(D[0], D[1], D[2]); cm.look = V(D[3], D[4], D[5]); camera.fov = D[6] || 30; }
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); skyG.position.copy(camera.position); mtns.position.y = -Math.max(0, camera.position.y - 2); clouds.rotation.y = t * 0.004;
  const R = sh.o.shadow || clamp(camera.position.distanceTo(cm.look) * 0.85, 9, 34), sc = sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.far = 140; sc.updateProjectionMatrix(); } sun.shadow.normalBias = 0.02 + R * 0.0015;
  sunAt(cm.look, sh.o.sunDir ? sh.o.sunDir(u) : camera.position.z < cm.look.z ? V(-0.5, 0.95, -0.85) : V(0.5, 0.9, 0.95));
  scopeEl.style.opacity = sh.o.scope ? 1 : 0; diag.style.opacity = sh.o.diagram ? 1 : 0;
  capEl.style.webkitTextStroke = sh.o.diagram ? "16px #17121c" : "";
  if (sh.o.diagram) drawDiagram(lt0, d);
  else { ink.renderGB(scene, camera); renderer.setRenderTarget(colRT); renderer.render(scene, camera); renderer.setRenderTarget(null); ink.composite(colRT.texture, null); }
  let fl = 0; if (sh.o.shake) { const a = t - sh.o.shake(); if (a >= 0 && a < 0.12) fl = 0.55 * (1 - a / 0.12); } flashEl.style.opacity = fl;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time)); window.__renderAt = renderAt; window.SHOTS = SH;
(async () => {
  await document.fonts.load("bold 84px 'Comic Sans MS'"); await document.fonts.ready;
  SETS.field = buildField(); SETS.beach = buildBeach();
  ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady();
})();
