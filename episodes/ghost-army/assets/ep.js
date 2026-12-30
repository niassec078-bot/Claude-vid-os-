// GHOST ARMY — inflatable tanks. Built on the reference episode engine.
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
const hero = makeToon({ kit: "gi", hat: "beanie", paint: true, seed: 1 });
const sgt = makeToon({ kit: "gi", hat: "m1", stripes: true, stache: true, bayonet: true, wide: 1.14, seed: 2, body: "#6c6d3e" });
const pilot = makeToon({ kit: "pilot", hat: "aviator", stache: true, seed: 3 });
const E = [0, 1, 2].map((i) => makeToon({ kit: "enemy", hat: "helmet", helmetColor: "#59625f", stache: i === 1, wide: 1 + i * 0.06, seed: 11 + i, body: ["#6f7a78", "#667270", "#78827c"][i] }));
const GI = [0, 1, 2, 3].map((i) => makeToon({ kit: "gi", hat: "m1", net: i % 2 === 0, stache: i === 3, wide: 0.96 + i * 0.05, seed: 21 + i, body: ["#7d7a4a", "#727044", "#868250", "#77784a"][i] }));
const pj = makeToon({ kit: "pyjama", stache: true, wide: 1.14, seed: 31 });
const old = makeToon({ kit: "gi", hat: "beanie", beanieColor: "#8b8675", stache: true, paint: true, seed: 32, body: "#8d8a68" });
{ const bm = new THREE.MeshStandardMaterial({ map: knitTex("#f4f2ec", null), roughness: 1 }); for (const [x, y, z, q] of [[0, -0.42, 0.2, 0.26], [-0.2, -0.33, 0.22, 0.17], [0.2, -0.33, 0.22, 0.17], [0, -0.6, 0.2, 0.17]]) { const b = M(new THREE.SphereGeometry(q, 18, 12), bm); b.position.set(x, y, z); b.userData.inkGroup = "beard"; old.head.add(b); } }
const CH = [hero, sgt, pilot, ...E, ...GI, pj, old];
for (const c of CH) { scene.add(c.root); ink.tagParts(c.root); }
const armyProto = [0, 1, 2].map((i) => { const p = makeToon({ kit: "gi", hat: "m1", net: i !== 1, stache: i === 1, seed: 40 + i, body: ["#7d7a4a", "#727044", "#868250"][i] }); p.setFace({ eyes: ["round", "angry", "wide"][i], brows: ["flat", "angry", "up"][i], mouth: ["flat", "frown", "grit"][i] }); const rf = rifle(false); rf.position.set(0.32, 1.45, -0.36); rf.rotation.set(-1.2, 0, 0.32); p.rig.add(rf); WL.bake(p.root, true); return p; });
const ARMY = [];

// ---------------- props ----------------
const P = {}; // name -> object, hidden every frame unless a shot shows it
function prop(name, o) { P[name] = o; scene.add(o); o.traverse((x) => { if (x.userData.prop) ink.tagParts(x); }); return o; }
const tk = prop("tk", WL.sherman(true));
const pump = prop("pump", WL.handPump()), hoseA = prop("hoseA", WL.hose(V(3.55, 0.12, 1.6), V(1.8, 1.3, -2.36)));
const plane = prop("plane", WL.spyPlane()), cactus = prop("cactus", WL.potCactus()), duck = prop("duck", WL.duckRing()), roller = prop("roller", WL.trackRoller());
const signS = prop("sign", WL.arrowSign([["REAL CROSSING|10 MILES", 1], ["BALLOONS", -1]]));
const looseHelmet = prop("helmet", sgt.hat.clone(true)); looseHelmet.userData.prop = true; ink.tagParts(looseHelmet);
const truck = prop("truck", WL.speakerTruck());
const dozer = prop("dozer", WL.sherman(false));
const flag = prop("flag", (() => { const g = new THREE.Group(); const s = M(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), mat("#8a6238")); s.position.y = 0.5; g.add(s); const f = new THREE.PlaneGeometry(0.95, 0.65, 14, 8); const c = M(f, new THREE.MeshStandardMaterial({ color: "#fbfaf4", side: THREE.DoubleSide, roughness: 1 })); c.position.set(0.48, 1.0, 0); g.add(c); g.userData.wave = (t) => { const p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6 - t * 14) * 0.09 * (p.getX(i) + 0.47)); f.computeVertexNormals(); }; g.userData.prop = true; return g; })());
const note = prop("note", (() => { const g = new THREE.Group(); const b = M(new RoundedBoxGeometry(0.62, 0.8, 0.04, 2, 0.015), mat("#6b4a30")); g.add(b); const pt = ctex(256, 330, (c, w, h) => { c.fillStyle = "#f7f1dd"; c.fillRect(0, 0, w, h); c.fillStyle = "#1b1720"; c.font = "bold 44px 'Comic Sans MS'"; c.textAlign = "center"; c.fillText("TANKS", w / 2, 54); c.lineWidth = 7; c.strokeStyle = "#c0342c"; for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const x = 40 + q * 105, y = 90 + r * 56; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 16, y); c.lineTo(x + i * 16 - 3, y + 38); c.stroke(); } c.beginPath(); c.moveTo(x - 10, y + 30); c.lineTo(x + 60, y + 6); c.stroke(); } }); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.7), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); f.position.z = 0.024; f.userData.noGB = true; g.add(f); g.userData.prop = true; return g; })());
const folder = prop("folder", (() => { const g = new THREE.Group(); const t = ctex(512, 384, (c, w, h) => { c.fillStyle = "#d9b878"; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(90,60,20,${r() * 0.12})`; c.fillRect(r() * w, r() * h, 3, 3); } c.save(); c.translate(w / 2, h / 2); c.rotate(-0.16); c.strokeStyle = c.fillStyle = "#c0261f"; c.lineWidth = 12; c.strokeRect(-205, -72, 410, 144); c.font = "bold 100px 'Comic Sans MS'"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SECRET", 0, 8); c.restore(); }); const s = mat("#c9a765"); g.add(M(new THREE.BoxGeometry(1.25, 0.94, 0.09), [s, s, s, s, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), s])); const tab = M(new RoundedBoxGeometry(0.4, 0.14, 0.06, 2, 0.02), mat("#d9b878")); tab.position.set(-0.35, 0.5, 0); g.add(tab); const pg = M(new THREE.BoxGeometry(1.18, 0.9, 0.05), mat("#f7f1dd")); pg.position.set(0.05, 0.03, 0.0); g.add(pg); g.userData.prop = true; return g; })());
const jet = prop("jet", (() => { const g = new THREE.Group(), b = mat("#f6f8fb"), s = new THREE.IcosahedronGeometry(1, 3); for (let i = 0; i < 12; i++) g.add(M(s, b)); return g; })());
function airJet(p, dir, t) { show(jet, 0, 0, 0, 0); jet.children.forEach((m, i) => { const a = (t * 2.2 + i / 12) % 1, q = p.clone().addScaledVector(dir, a * 5.5); m.position.set(q.x + Math.sin(i * 9) * a * 0.9, q.y + Math.cos(i * 7) * a * 0.6, q.z + Math.sin(i * 5) * a * 0.9); m.scale.setScalar(Math.max(0.001, (0.22 + a * 0.75) * (1 - seg(a, 0.7, 0.3)))); }); }
const sandwich = prop("sandwich", (() => { const g = new THREE.Group(); const b = mat("#d79a4e"); const s = new THREE.CapsuleGeometry(0.11, 0.36, 8, 16); for (const y of [0.07, -0.07]) { const x = M(s, b); x.rotation.z = Math.PI / 2; x.scale.y = 1; x.scale.x = 0.6; x.position.y = y; g.add(x); } const h = M(new RoundedBoxGeometry(0.56, 0.03, 0.26, 2, 0.012), mat("#e88a8a")); g.add(h); const l = M(new RoundedBoxGeometry(0.6, 0.025, 0.28, 2, 0.01), mat("#7fb84a")); l.position.y = 0.03; g.add(l); g.userData.prop = true; return g; })());

// breath puffs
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
// spy-camera sound rings
const RINGS = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 48), new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, depthWrite: false })); m.userData.noGB = true; m.visible = false; scene.add(m); return m; });
let ringN = 0; function ring(p, dir, a, life, r) { if (a < 0 || a > life || ringN >= RINGS.length) return; const m = RINGS[ringN++]; m.visible = true; m.position.copy(p).addScaledVector(dir, a * 5); m.lookAt(m.position.clone().add(dir)); m.scale.setScalar(r * (0.4 + a / life * 1.6)); m.material.opacity = 0.9 * (1 - a / life); }

// ---------------- sets ----------------
const SETS = {}; let REF = {};
const ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const tagProps = (g) => g.traverse((o) => { if (o.userData.prop) ink.tagParts(o); });
// river profile helper: bed between z0 and z1
const bank = (z, z0, z1, d = 2.6) => -d * ss(z0 - 4, z0 + 1.5, z) * (1 - ss(z1 - 1.5, z1 + 4, z));
const hField = (x, z) => WL.fbm(x * 0.02, z * 0.02, 3) * 5 * ss(70, 130, Math.hypot(x, z - 30)) + bank(z, 42, 84) + 0.05 * WL.fbm(x * 0.25, z * 0.25, 2) * ss(4, 9, Math.hypot(x, z));
const hCross = (x, z) => WL.fbm(x * 0.02 + 5, z * 0.02, 3) * 5 * ss(60, 120, Math.hypot(x, z)) + bank(z, -22, 22);
const mudCol = (z0, z1) => (x, z, y, k) => { const m = ss(-0.1, -0.8, y); if (m > 0) k.lerp(new THREE.Color("#c9ab74"), m); };
const FAKES = []; for (let j = 0; j < 9; j++) for (let i = -7; i <= 7; i++) { const x = i * 9.5 + (j % 2) * 3, z = -10 - j * 12.5; FAKES.push([x, z, ((i * 7 + j * 13) % 5) * 0.03 - 0.06, (Math.abs(i) + j) ]); }
function buildField() {
  const g = new THREE.Group(); g.add(WL.meadow(420, 230, hField, mudCol()));
  const rv = WL.river(420, 48); rv.position.set(0, -0.75, 63); g.add(rv); g.userData.anim = [rv];
  const r = rng(5), tl = [], sl = []; for (let i = 0; i < 520; i++) { const x = (r() - 0.5) * 380, z = (r() - 0.5) * 380 + 10; if ((Math.abs(x) < 82 && z < 40 && z > -128) || (z > 34 && z < 100) || (z >= 100 && z < 112 && Math.abs(x) < 24)) continue; (i % 5 ? tl : sl).push({ x, z, s: 0.8 + r() * 0.8 }); }
  for (const [x, z, s] of [[-24, 25, 1.1], [30, 28, 1.2], [-40, 12, 1.3], [46, 8, 1.2]]) tl.push({ x, z, s });
  g.add(WL.grove(tl, hField, 3), WL.grove(sl, hField, 50, true));
  const hd = []; for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; hd.push({ x: s * (78 + r() * 3), z: 30 - i * 2.6, ry: Math.PI / 2 + r() * 0.2, s: 1.2 + r() * 0.6 }); } for (let i = 0; i < 40; i++) hd.push({ x: (i - 20) * 4.6, z: 104 + r() * 3, s: 1.3 + r() * 0.6, ry: r() * 0.3 }); g.add(WL.scatter(WL.hedgeGeo(2), hd, hField));
  const tf = []; for (let i = 0; i < 5200; i++) { const x = (r() - 0.5) * 60, z = -34 + r() * 70; if (Math.abs(x) < 2.6 && Math.abs(z) < 4) continue; tf.push({ x, z, s: 0.7 + r() * 0.9, ry: r() * 6 }); } for (let i = 0; i < 900; i++) tf.push({ x: (r() - 0.5) * 50, z: 88 + r() * 14, s: 0.8 + r() * 0.9, ry: r() * 6 }); g.add(WL.tufts(tf, hField));
  const fl = [[], [], []]; for (let i = 0; i < 520; i++) { const x = (r() - 0.5) * 50, z = -26 + r() * 58; if (Math.abs(x) < 6 && Math.abs(z) < 6) continue; fl[i % 3].push({ x, z, s: 0.8 + r() * 0.7, ry: r() * 6 }); } fl.forEach((l, i) => g.add(WL.flowers(l, hField, ["#ffffff", "#f07a6a", "#b79af0"][i])));
  const add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, hField(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
  add(WL.farmhouse(), -52, -8, 1.2, 1.3); add(WL.farmhouse(), 34, 122, -0.4, 1.4); add(WL.farmhouse(), 62, 20, -1.4, 1.2);
  for (const [x, z, ry] of [[-13, 9, 0.4], [-16, 13, 1.2], [15, 14, 2], [21, 9, 0.8]]) add(WL.hayBale(), x, z, ry);
  add(WL.fence(16), -15, 20, 0.1); add(WL.fence(14), 17, 22, -0.12);
  // tank tracks on the grass
  for (let i = -2; i <= 2; i++) g.add(WL.tankTracks([V(i * 9.5, 0, -8), V(i * 9.5 + 1, 0, -60), V(i * 9.5 - 2, 0, -110)], hField)); g.add(WL.tankTracks([V(0, 0, -2), V(0.4, 0, -10), V(-0.5, 0, -30)], hField));
  // props near the main tank
  add(WL.crateG("AIR", 1.1, 0.6, 0.8), 6.2, -1.6, 0.4); add(WL.crateG("PATCHES", 0.9, 0.5, 0.7), 6.4, -0.2, -0.3); { const c = add(WL.crateG("AIR", 0.8, 0.45, 0.6), 6.2, -1.6, 0.1); c.position.y += 0.6; }
  // enemy bank
  REF.guns = []; for (const x of [-13, -6.5, 0, 6.5, 13]) { const gn = WL.fieldGun(); add(gn, x, 92, Math.PI, 1.15); REF.guns.push(gn); add(WL.sandbags(4.6, 3, x + 20), x, 88.8, 0); }
  for (const x of [-9.7, 9.7, 3.3]) add(WL.shellCrate(), x, 93, 0.3); add(WL.barbed ? WL.barbed() : WL.sandbags(3, 2, 9), -18, 90, 0.4);
  // all the other balloons, instanced
  const proto = WL.sherman(true, {}); proto.userData.inflate(1); proto.userData.droop(0); REF.fakes = WL.crowd(proto, FAKES.length); g.add(REF.fakes.group);
  tagProps(g); scene.add(g); return g;
}
function fakes(k = () => 1) { FAKES.forEach(([x, z, ry, o], i) => { const u = clamp(k(o, i, x, z), 0, 1.15); REF.fakes.set(i, x, u <= 0.001 ? -20 : hField(x, z), z, ry, 0.9 + 0.1 * u, Math.max(0.05, u)); }); }
function buildCross() {
  const g = new THREE.Group(); g.position.set(400, 0, 0); g.add(WL.meadow(360, 200, hCross, mudCol()));
  const rv = WL.river(360, 50); rv.position.y = -0.75; g.add(rv); g.userData.anim = [rv];
  const r = rng(15), tl = [], sl = []; for (let i = 0; i < 460; i++) { const x = (r() - 0.5) * 330, z = (r() - 0.5) * 330; if (Math.abs(z) < 33 || (Math.abs(x) < 26 && Math.abs(z) < 90)) continue; (i % 4 ? tl : sl).push({ x, z, s: 0.8 + r() * 0.8 }); } g.add(WL.grove(tl, hCross, 13), WL.grove(sl, hCross, 60, true));
  const tf = []; for (let i = 0; i < 3600; i++) { const x = (r() - 0.5) * 56, z = (i % 2 ? 1 : -1) * (26 + r() * 26); if (Math.abs(x) < 4) continue; tf.push({ x, z, s: 0.8 + r(), ry: r() * 6 }); } g.add(WL.tufts(tf, hCross)); const fl = []; for (let i = 0; i < 160; i++) fl.push({ x: (r() - 0.5) * 50, z: (i % 2 ? 1 : -1) * (28 + r() * 18), s: 1 + r() * 0.5 }); g.add(WL.flowers(fl, hCross, "#ffffff"));
  const br = WL.pontoonBridge(56); br.position.y = 0.14; g.add(br); REF.bridge = br; g.add(WL.tankTracks([V(0, 0, -28), V(0, 0, -50), V(3, 0, -90)], hCross)); g.add(WL.tankTracks([V(0, 0, 28), V(0, 0, 50), V(-2, 0, 90)], hCross));
  const add = (o, x, z, ry = 0, s = 1) => { o.position.set(x, hCross(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
  add(WL.farmhouse(), -30, 62, 0.6, 1.3); add(WL.farmhouse(), 40, -58, 2.6, 1.3); add(WL.sandbags(4.4, 3, 4), 6.5, 28, 0); add(WL.crateG("LUNCH", 0.9, 0.5, 0.7), 8.6, 30.5, 0.4); add(WL.fence(14), -16, 34, 0.1); add(WL.hayBale(), -10, 38, 0.8);
  REF.boats = []; for (let i = 0; i < 7; i++) { const b = WL.assaultBoat(); g.add(b); REF.boats.push(b); }
  REF.tanks = []; for (let i = 0; i < 5; i++) { const t = WL.sherman(false); g.add(t); REF.tanks.push(t); }
  for (let i = 0; i < 42; i++) { const c = armyProto[i % 3].root.clone(true); c.visible = true; g.add(c); ARMY.push({ root: c, i, seed: r() }); }
  tagProps(g); for (const a of ARMY) ink.tagParts(a.root); for (const p of armyProto) p.root.visible = false; for (const b of REF.boats) {}
  scene.add(g); return g;
}
function buildRoom() { const g = new THREE.Group(); g.position.set(-400, 0, 0); const b = WL.bedroom(); g.add(b); REF.blanket = M(new RoundedBoxGeometry(2.5, 0.5, 3.0, 5, 0.22), b.userData.blanket); REF.blanket.position.set(-1.9, 1.15, -0.45); b.add(REF.blanket); const l = new THREE.PointLight("#9fc0ff", 14, 12, 1.4); l.position.set(1.4, 3.4, -1.6); g.add(l); tagProps(g); scene.add(g); return g; }

// ---------------- light presets ----------------
function light(preset) {
  const L = { day: ["#d5e6dc", 70, 330, "#e8f2ff", "#98a570", 1.42, "#fff0d2", 2.35, 0.95, "#ffffff", "#a9c2b4"], grey: ["#c9d4d8", 50, 260, "#dde6ee", "#808c68", 1.25, "#fff2e0", 1.8, 0.95, "#dfe5ec", "#93a8a4"], dawn: ["#f3cfae", 26, 170, "#ffdcc0", "#a08c68", 1.3, "#ffbd80", 2.3, 0.95, "#ffd9c0", "#c79c94"], night: ["#141d3a", 26, 130, "#8ea4e6", "#3c4a6a", 1.5, "#b9caff", 1.5, 1.1, "#26345c", "#223052"], room: ["#141d3a", 40, 160, "#8fa6e0", "#4a4a66", 0.95, "#a9beff", 0.7, 1.05, "#26345c", "#223052"] }[preset];
  scene.fog.color.set(L[0]); scene.fog.near = L[1]; scene.fog.far = L[2]; hemi.color.set(L[3]); hemi.groundColor.set(L[4]); hemi.intensity = L[5]; sun.color.set(L[6]); sun.intensity = L[7]; renderer.toneMappingExposure = L[8];
  const nt = preset === "night" || preset === "room"; nightG.visible = nt; auroraG.visible = false; clouds.userData.tint(L[9], nt ? 0.45 : 1); mtns.userData.tint(L[10]);
  WL.setSky(dome, nt ? "night" : preset, V(0.5, 0.35, 1)); if (!nt) dome.material.uniforms.hor.value.set(L[0]);
}
function sunAt(target, dir) { sun.position.copy(target).addScaledVector(dir.clone().normalize(), 50); sun.target.position.copy(target); sun.target.updateMatrixWorld(); }

// ---------------- shot helpers ----------------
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
// hero pumping: k 0..1 = handle height
const PUMP = V(3.9, 0, 1.9), PRY = 0.5;
function pumping(t, rate = 9, face) {
  const k = 0.5 + 0.5 * Math.sin(t * rate); show(pump, PUMP.x, 0, PUMP.z, PRY); pump.userData.set(k); pump.updateMatrixWorld(true); hoseA.visible = true;
  const back = V(-Math.sin(PRY), 0, -Math.cos(PRY)).multiplyScalar(0.62); put(hero, PUMP.x + back.x, 0, PUMP.z + back.z, PRY);
  hero.rig.rotation.x = lerp(0.3, 0.02, k); hero.rig.position.z = lerp(-0.22, 0, k); hero.legs.forEach((l) => { l.rotation.x = -lerp(0.55, 0.12, k); l.userData.kn.rotation.x = lerp(0.6, 0.2, k); }); hero.rig.position.y = lerp(-0.12, -0.01, k); hero.headG.rotation.x = -lerp(0.25, 0, k);
  hero.root.updateMatrixWorld(true); for (const i of [0, 1]) ik(hero, i, pump.userData.handle(i ? 1 : -1).add(V(0, 0.03, 0)), DR(hero, i ? 1 : -1, 0.2, -0.4));
  hero.setFace(face || { eyes: "smug", brows: "flat", mouth: "smirk", sweat: true }); return k;
}
const mainTank = (k = 1, wob = 0) => { show(tk, 0, 0, 0, 0); tk.userData.inflate(k, wob); };
const others = (n = 99) => fakes((o) => (o <= n ? 1 : 0));
const none = () => fakes(() => 0);
const sqk = (a, f = 34, d = 7) => (a > 0 ? Math.exp(-a * d) * Math.sin(a * f) : 0);
const tw = (n, x) => T(n, x);

// ================= SHOTS =================
// 1 "He blew up a": hero pumps, flat tank swelling
S(0, "field", "day", 40, C(V(11, 3.8, 15), V(1.7, 2.2, 0.6), V(10.2, 3.4, 13.8), V(1.7, 2.2, 0.6)), (t) => { none(); const k = pumping(t + 0.1, 17); mainTank(0.06 + eout(seg(t, 0, 0.75)) * 0.42 + (1 - k) * 0.03, sqk(t % 0.37, 30, 6) * 0.6); });
// 2 "forty ton tank": it pops to full size
S(tw("40", 0.6), "field", "day", 44, C(V(8.4, 1.3, 14.6), V(0.3, 2.3, 0.6), V(7.8, 1.2, 13.6), V(0.3, 2.5, 0.6)), (t) => { none(); const u = seg(t, 0, 0.34); mainTank(lerp(0.45, 1, u < 1 ? eout(u) : 1), sqk(t - 0.22, 24, 4)); });
// 3 "with an air pump"
S(tw("with", 1.38), "field", "day", 32, C(V(5.3, 1.9, 7.6), V(3.72, 1.55, 1.6), V(5.1, 1.9, 7.0), V(3.72, 1.55, 1.6)), (t) => { none(); pumping(t, 19, { eyes: "wide", brows: "up", mouth: "grit", sweat: true }); mainTank(1, 0); }, { K: 1.15 });
// 4 "and parked it": carries it over his head
S(tw("and", 1.94), "field", "day", 40, C(V(12.6, 1.6, 13.2), V(0, 3.0, 0.2), V(12, 1.5, 13.2), V(0, 3.0, 1.0)), (t, d) => { none(); const D = 1.7 * t + 0.4; put(hero, 0, 0, -1.6 + D, 0); walk(hero, D, { noArms: true }); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk" }); tk.userData.ropes.visible = false; show(tk, 0, 3.02 + Math.abs(Math.sin(D * 4)) * 0.06, -1.6 + D, 0); tk.userData.inflate(1, 0.12 * Math.sin(t * 11)); hero.root.updateMatrixWorld(true); for (const i of [0, 1]) ik(hero, i, L2W(hero, (i ? 1 : -1) * 0.62, 3.05, 0.12), DR(hero, i ? 1 : -1, -0.2, 0)); });
// 5 "right across from the enemy"
S(tw("right", 2.62), "field", "day", 38, C(V(2.2, 7.0, -17.5), V(1.6, 1.4, 40), V(2.0, 6.2, -15), V(1.6, 1.4, 40)), (t) => { none(); mainTank(1, sqk(t, 22, 6) * 0.8); put(hero, 3.4, 0, 0.2, 0.4); hips(hero); E.forEach((e, i) => { put(e, [-3, 3.4, 9.6][i], 0.0, 90.4, Math.PI); idle(e, t); }); });
// 6 "His sergeant pokes it"
const SG = V(3.9, 0, 0.6);
S(tw("his", 3.76), "field", "day", 34, C(V(4.6, 2.5, 11.0), V(3.0, 2.0, 0.6), V(4.4, 2.5, 10.0), V(3.0, 2.0, 0.6)), (t) => { others(4); const h = T("pokes", 4.28) - T("his", 3.76), a = t - h, k = seg(t, h - 0.16, 0.16) * (1 - seg(t, h + 0.18, 0.15)); mainTank(1, a > 0 ? sqk(a, 26, 5) : 0); put(sgt, SG.x, 0, SG.z, -0.95); idle(sgt, t); sgt.headG.rotation.y = 0.35; sgt.arms[0].rotation.z = -0.5; ik(sgt, 1, V(lerp(2.95, 1.98, k), 1.86, 0.55), V(0.2, -1, 0.4)); sgt.setFace({ eyes: "squint", brows: "raise", mouth: "frown", look: [0.4, 0] }); });
// 7 "it squeaks"
S(tw("it", 4.82), "field", "day", 28, C(V(5.4, 2.6, 8.4), V(3.5, 2.2, 0.8), V(5.2, 2.6, 7.6), V(3.5, 2.25, 0.8)), (t) => { others(4); const a = t - 0.06; mainTank(1, sqk(a, 40, 4) * 1.2); put(sgt, SG.x, 0, SG.z, 0.1); ik(sgt, 0, V(2.02, 1.9, 0.75), V(-0.3, -1, 0.3)); sgt.setFace({ eyes: "wide", brows: "up", mouth: "o", look: [-0.7, 0] }); sgt.hat.position.y += Math.max(0, sqk(a, 12, 6)) * 0.25; });
// 8 "and he goes, you're gonna win a war"
S(tw("and", 5.26), "field", "day", 28, C(V(4.6, 2.4, 6.4), V(3.9, 2.35, 0.6), V(4.4, 2.45, 5.2), V(3.9, 2.45, 0.6)), (t) => { others(4); mainTank(1); put(sgt, SG.x, 0, SG.z, 0.12); idle(sgt, t, 1.5); sgt.arms[1].rotation.set(-1.45 + Math.sin(t * 9) * 0.15, 0, 0.3); sgt.arms[1].userData.el.rotation.x = -0.2; sgt.setFace({ eyes: "angry", brows: "angry", mouth: talk(t) }); sgt.tint("#a8328c", seg(t, 0.2, 1.2) * 0.75); });
// 9 "with a pool toy?" duck ring
S(tw("with", 6.8), "field", "day", 32, C(V(4.9, 2.0, 7.6), V(3.75, 1.75, 0.6), V(4.7, 2.0, 7.0), V(3.75, 1.75, 0.6)), (t) => { others(4); mainTank(1); put(sgt, SG.x, 0, SG.z, 0.12); show(duck, SG.x, 1.22 + Math.abs(Math.sin(t * 9)) * 0.07, SG.z, 1.15); for (const i of [0, 1]) { sgt.arms[i].rotation.set(-0.5, 0, (i ? 1 : -1) * (1.5 + Math.sin(t * 13) * 0.15)); } sgt.setFace({ eyes: "angry", brows: "angry", mouth: talk(t, "shout", "o") }); sgt.tint("#a8328c", 0.7); });
// 10 "But he doesn't even stop pumping"
S(tw("but", 7.74), "field", "day", 34, C(V(5.6, 2.1, 8.6), V(3.4, 1.8, 1.3), V(5.4, 2.0, 7.6), V(3.4, 1.8, 1.3)), (t) => { others(4); const k = pumping(t, 12, { eyes: "smug", brows: "flat", mouth: "smirk", look: [-0.3, 0] }); mainTank(1, (1 - k) * 0.25); put(sgt, 1.95 + 0.4, 0, 3.4, 1.0); sgt.root.position.set(1.9, 0, 2.6); idle(sgt, t); hips(sgt); sgt.setFace({ eyes: "angry", brows: "angry", mouth: "frown", look: [0.6, 0] }); sgt.tint("#a8328c", 0.5); });
// 11 "He just goes, they'll never get close enough"
S(tw("he", 9.3), "field", "day", 28, C(V(4.6, 2.4, 6.6), V(3.6, 2.35, 1.35), V(4.45, 2.4, 5.6), V(3.6, 2.4, 1.35)), (t) => { others(4); mainTank(1); put(hero, 3.6, 0, 1.35, 0.15); idle(hero, t); show(pump, 4.35, 0, 1.7, 0.5); ik(hero, 1, pump.userData.handle(-1), V(1, 0, -0.3)); hero.setFace({ eyes: "smug", brows: "flat", mouth: t > 0.55 && Math.sin(t * 18) > 0 ? "o" : "smirk" }); });
// 12 "to hear it squeak": pat + wink
S(tw("enough", 10.76), "field", "day", 34, C(V(6.8, 2.3, 9.0), V(1.9, 2.0, 1.0), V(6.2, 2.2, 8.2), V(1.9, 2.0, 1.0)), (t) => { others(4); const b = [0.18, 0.62]; let w = 0, k = 0; for (const x of b) { w += sqk(t - x, 34, 7); k = Math.max(k, 1 - Math.abs(t - x) / 0.14); } mainTank(1, w); put(hero, 3.0, 0, 1.9, 0.5); idle(hero, t); ik(hero, 0, V(1.95, lerp(2.45, 2.12, clamp(k, 0, 1)), 1.35), V(-0.3, 0.6, 0.6)); hero.setFace({ eyes: "happy", brows: "up", mouth: "grin" }); });

// 13 "You see, the Americans"
function army(t, z0 = -80) { ARMY.forEach((a) => { const c = a.i % 6, r = Math.floor(a.i / 6); const x = (c - 2.5) * 1.75 + (c > 2 ? 4.4 : -4.4) + (a.seed - 0.5) * 0.4, z = z0 + r * 3.3 + t * 2.4 + a.seed; a.root.visible = true; a.root.position.set(x, hCross(x, z), z); a.root.rotation.y = 0; gait(a.root, t * 2.4 + a.seed * 1.5, { lean: 0.08 }); }); }
function convoy(t, z0, gap = 11, v = 2.6, y = 0.16) { REF.tanks.forEach((k, i) => { const z = z0 - i * gap + t * v; k.visible = true; k.position.set(0, Math.abs(z) < 28 ? y : hCross(0, z), z); k.userData.treads.forEach((f) => f(-(t * v) / k.userData.trackLen)); }); }
S(tw("you", 11.8), "cross", "day", 40, C(V(411, 2.4, -36), V(403.6, 1.6, -50), V(410.4, 2.2, -35), V(403.6, 1.6, -49)), (t) => { army(t, -66); convoy(t, -50); });
// 14 "have to cross a giant river"
S(tw("have", 12.76), "cross", "day", 46, C(V(414, 9, -44), V(402, -1, 0), V(410, 19, -50), V(401, -2, 4)), (t) => { army(t, -56); convoy(0, -32); }, { noBridge: true });
// 15 "and the enemy is waiting"
const EN = [[-3.1, 90.5], [0.1, 90.7], [3.2, 90.5]];
S(tw("and", 14.1), "field", "grey", 36, C(V(4.6, 2.5, 78.4), V(3.25, 1.75, 90), V(4.2, 2.4, 79.8), V(3.25, 1.8, 90)), (t) => { none(); E.forEach((e, i) => { put(e, 3.25 + (i - 1) * 1.45, 0, EN[i][1] - 0.2, Math.PI + (i - 1) * -0.12); idle(e, t + i); if (i !== 1) crossArms(e); else hips(e); e.setFace({ eyes: ["angry", "squint", "angry"][i], brows: "angry", mouth: ["grin", "smirk", "grin"][i], look: [Math.sin(t * 2 + i) * 0.6, 0] }); }); });
// 16 "with every gun it has"
S(tw("with", 16.0), "field", "grey", 40, C(V(9, 1.4, 82.0), V(-2, 1.9, 90.5), V(6, 1.3, 81.6), V(-3, 1.9, 90.5)), (t) => { none(); REF.guns.forEach((g, i) => { g.userData.barrel.rotation.x = -0.32 * eout(seg(t, i * 0.1, 0.35)) + 0.05; g.userData.up.rotation.y = 0.35 * (1 - eout(seg(t, i * 0.1, 0.35))); }); E.forEach((e, i) => { put(e, [-3.3, 3.3, 9.7][i], 0, 91.4, Math.PI); e.setFace({ eyes: "angry", brows: "angry", mouth: "grin" }); ik(e, 1, L2W(e, 0.6, 3.0, 0.3), V(-1, 0, 0)); }); });
// 17 "Cross where they expect you": nervous boat
const inBoat = (b, t, hit = -1) => GI.forEach((c, i) => { const x = i % 2 ? 0.6 : -0.6, z = i < 2 ? 1.6 : -0.1; const p = b.localToWorld(V(x, 0.18, z)); put(c, p.x, p.y, p.z, b.rotation.y); });
S(tw("cross", 17.24), "cross", "grey", 36, C(V(410.6, 2.2, 8.6), V(408, 1.6, 0), V(410.2, 2.0, 7.4), V(408, 1.6, 0)), (t) => { const b = REF.boats[0]; b.visible = true; b.position.set(8, -0.72 + Math.sin(t * 5) * 0.06, -1 + t * 1.0); b.rotation.set(Math.sin(t * 5) * 0.03, 0, Math.sin(t * 4) * 0.04); b.updateMatrixWorld(true); inBoat(b, t); REF.bridge.visible = false; GI.forEach((c, i) => c.setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true, look: [i % 2 ? 0.5 : -0.5, -0.3] })); for (const [x, z, t0] of [[2.5, -9, 0.15], [15, -6, 0.6]]) splash(V(400 + x, -0.6, z), t - t0, 1.5); });
// 18 "and nobody makes it"
S(tw("and", 18.38), "cross", "grey", 54, C(V(411.5, 3.0, 16.5), V(408, 3.0, 0.5), V(411.8, 3.2, 17), V(408, 3.4, 0.5)), (t) => { const b = REF.boats[0], a = Math.max(0, t - 0.12); b.visible = true; b.position.set(8, -0.72 + a * 6 - a * a * 6.4, 0.2); b.rotation.set(-a * 1.1, 0, a * 0.9); b.updateMatrixWorld(true); GI.forEach((c, i) => { const vx = [-1.9, 1.9, -0.8, 1.0][i], vy = [8.6, 7.8, 10, 9][i]; put(c, 408 + (i % 2 ? 0.6 : -0.6) + vx * a, -0.4 + vy * a - 6.4 * a * a, i < 2 ? 1.8 : 0.1, a * (i - 1.5) * 1.4); c.root.rotation.z = a * [3, -3.4, 2.2, -2.5][i]; c.arms.forEach((q, j) => q.rotation.set(-0.4, 0, (j ? 1 : -1) * (2.2 + Math.sin(t * 25 + i) * 0.3))); c.setFace(a > 0.18 ? { eyes: "x", mouth: "shout" } : { eyes: "wide", mouth: "shout" }); }); burst(V(408, 1.6, -4.5), a, 2.0); splash(V(408, -0.6, -3.6), a, 2.6); }, { noBridge: true, shake: () => T("and", 18.38) + 0.12 });

// 19 "So he sets up hundreds of fake tanks": wave of inflation
S(tw("so", 19.48), "field", "day", 46, C(V(6, 6.5, 15), V(0, 1.2, -18), V(9, 17, 21), V(0, -3, -24)), (t) => { mainTank(1); fakes((o) => { const a = t * 11 - o; const u = clamp(a / 2.2, 0, 1); return u <= 0 ? 0 : u < 1 ? eout(u) * 1.08 : 1 + sqk((a - 2.2) / 11, 26, 6) * 0.1; }); put(hero, 3.4, 0, 1.6, 0.5); hero.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 8) * 0.2); hero.setFace({ eyes: "happy", mouth: "grin" }); });
// 20 "ten miles from the real crossing": sign
S(tw("ten", 21.4), "field", "day", 34, C(V(13.4, 2.6, 20.6), V(8.6, 2.3, 5), V(12.8, 2.5, 19.2), V(8.6, 2.3, 5)), (t) => { others(); mainTank(1); show(signS, 9.2, 0, 5, 0.32); signS.rotation.z = sqk(t, 22, 5) * 0.08; put(hero, 6.7, 0, 5.6, 0.3); idle(hero, t); ik(hero, 1, L2W(hero, 0.75, 1.9, 0.5), V(0, -1, 0)); hero.setFace({ eyes: "smug", mouth: "grin" }); });
// 21 "And the sergeant stands there all day": time-lapse
S(tw("and", 22.7), "field", "day", 36, C(V(7.6, 2.0, 9.6), V(3.3, 1.9, 1.8), V(7.2, 2.0, 8.9), V(3.3, 1.9, 1.8)), (t, d) => { others(); mainTank(1); put(sgt, 3.6, 0, 2.6, 0.35); idle(sgt, t * 3); crossArms(sgt); sgt.legs[1].userData.ft.rotation.x = -0.3 * Math.abs(Math.sin(t * 16)); sgt.setFace({ eyes: "angry", brows: "angry", mouth: "frown", look: [Math.sin(t * 5) * 0.8, 0] }); }, { sunDir: (u) => V(lerp(-1.6, 1.6, u), 0.45 + Math.sin(u * Math.PI) * 0.9, 0.7), cloudSpin: 1.2 });
// 22 "just to watch it fail"
S(tw("just", 24.48), "field", "day", 27, C(V(4.6, 2.5, 7.8), V(3.6, 2.4, 2.6), V(4.4, 2.45, 7.0), V(3.6, 2.45, 2.6)), (t) => { others(); mainTank(1); put(sgt, 3.6, 0, 2.6, 0.18); idle(sgt, t); crossArms(sgt); sgt.setFace({ eyes: "smug", brows: "raise", mouth: "smirk", look: [-0.6, 0] }); });
// 23 "Hope nobody brings a cactus!"
S(tw("hope", 25.86), "field", "day", 30, C(V(5.0, 2.2, 9.4), V(3.9, 2.0, 2.6), V(4.8, 2.2, 8.7), V(3.9, 2.0, 2.6)), (t) => { others(); mainTank(1); put(sgt, 3.6, 0, 2.6, 0.18); sgt.rig.rotation.x = -0.08 + Math.sin(t * 19) * 0.03; sgt.headG.rotation.z = Math.sin(t * 19) * 0.06; const h = L2W(sgt, 0.72, 1.62 + Math.sin(t * 19) * 0.03, 0.62); show(cactus, h.x, h.y, h.z, 0.2); ik(sgt, 1, h.clone().add(V(0.02, 0, 0)), DR(sgt, 1, -1, 0)); ik(sgt, 0, L2W(sgt, -0.3, 1.35, 0.5), DR(sgt, -1, -0.4, 0)); sgt.setFace({ eyes: "happy", mouth: "laugh" }); });

// 24 "Then an enemy spy plane"
function inPlane() { plane.updateMatrixWorld(true); const p = plane.localToWorld(V(0, -0.72, 0.02)); pilot.root.visible = true; pilot.root.position.copy(p); pilot.root.quaternion.copy(plane.quaternion); pilot.legs.forEach((l) => (l.visible = false)); pilot.root.scale.setScalar(0.98); pilot.root.updateMatrixWorld(true); }
function cloudBank(t, x0, y0, z0, n = 16, s = 9, v = 0) { for (let i = 0; i < n; i++) { const a = i * 2.399; puffAt(V(x0 + Math.cos(a) * (4 + i * 0.9), y0 + Math.sin(i * 1.7) * 2.2, z0 + Math.sin(a) * (4 + i * 0.9) - t * v), 0.35, 1.2, s * (1 + (i % 3) * 0.3), i % 4 ? "#ffffff" : "#dfe8f4", 0.95); } }
S(tw("then", 27.02), "field", "day", 34, C(V(4.6, 41.4, 10.5), V(0, 40.6, 1.2), V(3.4, 41.2, 10.0), V(0, 40.6, 1.2)), (t) => { others(); show(plane, 0, 40 + Math.sin(t * 5) * 0.12, 0, 0); plane.rotation.z = Math.sin(t * 3) * 0.08; inPlane(); pilot.setFace({ eyes: "squint", brows: "angry", mouth: "smirk", look: [Math.sin(t * 5) * 0.7, 0.4] }); cloudBank(t, 0, 36.5, -14, 18, 11, 14); });
// 25 "drops out of the clouds"
S(tw("drops", 28.32), "field", "day", 42, C(V(9, 27, 34), V(0, 33, 4), V(8, 25, 33), V(0, 26, 10)), (t) => { others(); const u = t / 1.3; show(plane, 0, lerp(41, 22, u), lerp(-6, 16, u), 0); plane.rotation.order = "YXZ"; plane.rotation.set(0.72, 0, Math.sin(t * 4) * 0.25); inPlane(); pilot.setFace({ eyes: "squint", brows: "angry", mouth: "grin" }); cloudBank(0, 0, 43, -24, 24, 13); for (let i = 0; i < 6; i++) puffAt(plane.position.clone().add(V((i % 2 ? 1 : -1) * 3, 1.2 + i * 1.3, -2 - i * 1.4)), 0.3 + i * 0.1, 1.2, 3); });
// 26 "and flies right over the sergeant"
S(tw("and", 29.22), "field", "day", 42, C(V(6.6, 1.3, 11.5), V(3.2, 3.2, 1), V(6.4, 1.2, 11.2), V(3.2, 3.3, 1)), (t) => { others(); mainTank(1, sqk(t - 0.75, 18, 3) * 0.7); const z = lerp(-46, 44, t / 1.66), a = t - 0.82; show(plane, 2.6, 6.6, z, 0); plane.rotation.z = 0.18; inPlane(); pilot.setFace({ eyes: "squint", mouth: "grin", brows: "angry" }); put(sgt, 3.7, 0, 3.4, 0.35); const k = eout(seg(a, -0.25, 0.2)); sgt.rig.position.y = -0.42 * k; sgt.legs.forEach((l) => { l.rotation.x = -0.9 * k; l.userData.kn.rotation.x = 1.6 * k; }); if (k > 0.1) for (const i of [0, 1]) ik(sgt, i, sgt.headWorld().add(V((i ? 0.42 : -0.42), 0.25, 0.2)), V(i ? 1 : -1, 0, 0)); if (a > 0) { sgt.hat.visible = false; const q = sgt.headWorld(); looseHelmet.visible = true; looseHelmet.position.set(q.x + a * 1.2, q.y + 0.1 + a * 4.4 - a * a * 3.5, q.z + a * 3.0); looseHelmet.rotation.set(a * 9, a * 4, 0); looseHelmet.scale.setScalar(1); } sgt.setFace(k > 0.1 ? { eyes: "wide", brows: "up", mouth: "shout", look: [0, -0.8] } : { eyes: "smug", mouth: "smirk", brows: "raise" }); }, { shakeSoft: () => T("and", 29.22) + 0.75 });

// 27 "Ever see a coat on a chair at night"
S(tw("ever", 30.88), "room", "room", 42, C(V(-399.2, 2.6, 5.4), V(-398.9, 1.9, -2.4), V(-399.0, 2.4, 4.0), V(-398.8, 1.9, -2.4)), () => {});
// 28 "and swear it was a person?"
function inBed(t) { put(pj, -401.9, 0.45, 2.3, Math.PI); pj.rig.rotation.x = -0.35; pj.headG.rotation.x = 0.3; pj.legs.forEach((l) => (l.visible = false)); pj.root.updateMatrixWorld(true); }
S(tw("and", 32.32), "room", "room", 38, C(V(-400.6, 2.9, -3.35), V(-401.85, 2.05, 1.8), V(-400.8, 2.75, -2.5), V(-401.88, 2.1, 1.8)), (t) => { inBed(t); pj.root.position.x += Math.sin(t * 60) * 0.012; REF.blanket.position.set(-1.9, 1.52, 0.22); REF.blanket.rotation.set(0.12, 0, 0); REF.blanket.scale.y = 2.0; for (const i of [0, 1]) ik(pj, i, V(-401.9 + (i ? -0.42 : 0.42), 1.98 + Math.sin(t * 50 + i) * 0.015, 1.45), V(i ? -1 : 1, -0.3, 0)); pj.setFace({ eyes: "wide", brows: "up", mouth: t % 0.5 > 0.25 ? "grit" : "shout", sweat: true, look: [0.35, 0] }); pj.tint("#bcd4ff", 0.25); });
// 29 diagram
S(tw("your", 33.8), "field", "day", 30, C(V(0, 2, 6), V(0, 1, 0)), () => {}, { diagram: true });
// 30 "So from the sky"
S(tw("so", 36.8), "field", "day", 40, C(V(2, 46, 26), V(0, 0, -30), V(0, 44, 16), V(0, 0, -36)), (t) => { others(); mainTank(1); show(plane, 1.2, 37.5, 12.5 - t * 5, Math.PI); plane.rotation.set(0, Math.PI, Math.sin(t * 3) * 0.1); inPlane(); pilot.setFace({}); }, { shadow: 40 });
// 31 "a rubber tank with a big shadow"
S(tw("a", 37.66), "field", "day", 42, C(V(3, 22, 13), V(1.0, 0, 0.6), V(2, 18.5, 11), V(1.4, 0, 0.6)), (t) => { others(); mainTank(1); put(hero, -3.6, 0, 2.6, 0.5); hero.setFace({ eyes: "happy", mouth: "grin", look: [0, -0.5] }); hero.arms[1].rotation.set(0, 0, 2.7 + Math.sin(t * 9) * 0.25); hero.headG.rotation.x = -0.6; }, { sunDir: () => V(-1.5, 0.75, 0.3) });
// 32 "and real tracks behind it": hero with the track roller
S(tw("and", 38.96), "field", "day", 38, C(V(4.4, 2.0, -6.2), V(0.2, 1.3, -12.0), V(4.2, 1.9, -5.4), V(0.2, 1.3, -10.8)), (t) => { fakes((o, i, x) => (Math.abs(x) < 6 ? 0 : 1)); mainTank(1); const D = t * 2.0; const z = -13.2 + D; put(hero, 0.1, 0, z - 1.75, 0); walk(hero, D, { noArms: true }); show(roller, 0.1, 0.02, z, 0); roller.userData.wheel.rotation.x = D / 0.5; roller.updateMatrixWorld(true); for (const i of [0, 1]) ik(hero, i, roller.localToWorld(V((i ? 1 : -1) * 0.25, 1.38, -1.54)), DR(hero, i ? 1 : -1, -0.6, -0.4)); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk", sweat: true }); });
// 33 "is just a tank": viewfinder
const vf = (x, z, h = 34, zz = 8) => (u) => ({ pos: V(x + 3 - u * 1.5, h, z + zz), look: V(x + lerp(0.4, 0, eout(clamp(u * 3, 0, 1))), 0, z) });
S(tw("is", 40.2), "field", "day", 27, vf(0, 0.4), () => { others(); mainTank(1); }, { scope: true });
// 34 "And at night, giant speakers"
S(tw("and", 41.22), "field", "night", 44, C(V(13.6, 1.7, 12.0), V(0.9, 2.3, -0.4), V(12.6, 1.6, 11.2), V(0.9, 2.4, -0.4)), (t) => { others(); show(truck, -1.2, 0, 0, -0.35); truck.updateMatrixWorld(true); const p = 1 + Math.abs(Math.sin(t * 16)) * 0.09; truck.userData.cones.forEach((c) => c.scale.setScalar(p)); truck.userData.sp.scale.setScalar(1 + Math.abs(Math.sin(t * 16)) * 0.015); const dir = V(1, 0.05, 0).applyQuaternion(truck.quaternion); for (let i = 0; i < 6; i++) ring(truck.localToWorld(V(1.0, 2.9, -1.5)), dir, ((t * 1.4 + i / 6) % 1) * 1.1, 1.1, 1.0); put(hero, 3.3, 0, -2.9, 0.75); idle(hero, t); hero.rig.position.y = -Math.abs(Math.sin(t * 8)) * 0.07; for (const i of [0, 1]) ik(hero, i, hero.headWorld().add(DR(hero, i ? 0.56 : -0.56, -0.02, 0.05)), DR(hero, i ? 1 : -1, 0.1, 0)); hero.setFace({ eyes: "closed", mouth: "grin", brows: "up" }); }, { sunDir: () => V(0.8, 1, 0.8) });
// 35 "play the sound of engines": terrified enemy
S(tw("the", 42.64), "field", "night", 32, C(V(4.6, 2.4, 79.2), V(3.25, 1.75, 90), V(4.2, 2.3, 80.6), V(3.25, 1.8, 90)), (t) => { others(); E.forEach((e, i) => { put(e, 3.25 + (i - 1) * 1.35 + Math.sin(t * 55 + i) * 0.012, -0.25, 90.2 + (i === 1 ? 0.3 : 0), Math.PI + (i - 1) * -0.1); for (const j of [0, 1]) ik(e, j, e.headWorld().add(DR(e, j ? 0.5 : -0.5, -0.35, 0.3)), DR(e, j ? 1 : -1, -0.5, 0)); e.setFace({ eyes: "wide", brows: "up", mouth: ["grit", "o", "shout"][i], sweat: true, look: [Math.sin(t * 9 + i) * 0.7, 0] }); }); }, { sunDir: () => V(0.5, 1, -0.9) });
// 36 "So the enemy pilot starts counting"
function pilotCount(t, writing) { others(); plane.userData.blades.visible = false; show(plane, 0, 40 + Math.sin(t * 5) * 0.08, 0, 0); inPlane(); pilot.root.updateMatrixWorld(true); note.visible = true; note.position.copy(plane.localToWorld(V(-0.45, 1.05, 0.85))); note.rotation.set(-0.35, 0.15, 0.1); ik(pilot, 0, plane.localToWorld(V(-0.62, 0.8, 0.8)), V(-1, -0.6, 0)); ik(pilot, 1, writing ? plane.localToWorld(V(-0.2 + Math.sin(t * 20) * 0.08, 1.1 + Math.sin(t * 27) * 0.05, 0.98)) : plane.localToWorld(V(0.75, 1.35 + Math.sin(t * 14) * 0.12, 0.85)), V(1, -0.4, 0)); cloudBank(t, 0, 36, -14, 16, 11, 10); }
S(tw("so", 43.68), "field", "day", 30, C(V(1.6, 42.0, 7.6), V(-0.05, 41.45, 0.4), V(1.2, 41.9, 6.9), V(-0.05, 41.5, 0.4)), (t) => { pilotCount(t, false); pilot.setFace({ eyes: "round", brows: "up", mouth: Math.sin(t * 18) > 0 ? "o" : "flat", look: [0.5, 0.7] }); });
// 37 "Tank. Tank. Tank."
[[45.5, 19, -10], [45.98, -16, -35], [46.4, 9.5, -60]].forEach(([w, x, z], i) => { const f = FAKES.reduce((b, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? q : b)); S(T("tank", w) - 0.03, "field", "day", [27, 24, 29][i], vf(f[0] + [0, 0.8, -0.8][i], f[1] + 0.6, 34, [8, 15, 3][i]), (t) => { others(); mainTank(1); if (i === 1) { put(hero, f[0] + 3.4, 0, f[1] + 2.6, 0.5); hero.headG.rotation.x = -0.8; hero.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 14) * 0.35); hero.setFace({ eyes: "happy", mouth: "grin" }); } if (i === 2) { put(sgt, f[0] - 3.6, 0, f[1] + 1.4, -0.3); sgt.headG.rotation.x = -0.9; crossArms(sgt); sgt.setFace({ eyes: "angry", brows: "angry", mouth: "frown", look: [0, -0.8] }); } }, { scope: true, snap: () => T("tank", w) + 0.05 }); });
// 38 "And he never even notices"
S(tw("and", 46.86), "field", "day", 28, C(V(0.6, 41.9, 7.3), V(-0.1, 41.45, 0.4), V(0.5, 41.85, 6.6), V(-0.1, 41.5, 0.4)), (t) => { pilotCount(t, true); pilot.setFace({ eyes: "closed", brows: "up", mouth: "grin" }); });
// 39 "the one with the floppy gun"
S(tw("the", 47.84), "field", "day", 38, C(V(6.4, 2.2, 14.6), V(-0.35, 1.8, 3.2), V(5.9, 2.1, 13.4), V(-0.35, 1.8, 3.2)), (t) => { others(); mainTank(1); tk.userData.droop(1.55 + Math.sin(t * 9) * 0.12); put(hero, -1.35, 0, 4.7, 0.55); idle(hero, t); tk.updateMatrixWorld(true); const m = tk.userData.muzzle.getWorldPosition(V(0, 0, 0)); ik(hero, 1, m.clone().add(V(-0.1, 0.05, 0.1)), V(0, -1, 0.4)); hero.arms[0].rotation.set(-0.3, 0, -2.4 - Math.sin(t * 14) * 0.2); hero.setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true, look: [0.7, 0.2] }); });
// 40 "The enemy points its guns"
S(tw("the", 49.14), "field", "day", 46, C(V(2.0, 5.2, 103), V(0.3, 1.9, 88), V(1.8, 4.7, 101.8), V(0.3, 2.0, 86)), (t) => { others(); mainTank(1); const u = eout(seg(t, 0.15, 0.4)); REF.guns.forEach((g) => { g.userData.up.rotation.y = lerp(0.7, 0, u); g.userData.barrel.rotation.x = lerp(0.05, -0.12, u) + sqk(t - 0.55, 40, 9) * 0.05; }); E.forEach((e, i) => { put(e, [-1.95, 2.0, 8.5][i], 0, 93.0, Math.PI + 0.1); idle(e, t); ik(e, 0, L2W(e, -0.35, 2.05, 1.0), V(1, -0.5, 0)); }); });
// 41 "at the balloons"
S(tw("at", 50.2), "field", "day", 14, C(V(2.2, 4.4, 97), V(0, 2.2, 0), V(1.6, 4.0, 96), V(0, 2.4, 0)), (t) => { others(); mainTank(1); put(hero, 5.2, 0, 2.2, 0); hero.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 12) * 0.35); hero.setFace({ eyes: "happy", mouth: "grin" }); });
// 42 "But the real army is already"
const boats = (t, z0 = -14) => REF.boats.forEach((b, i) => { b.visible = true; const x = [-9, 9, -16, 16, -23, 23, -30][i], z = z0 + t * 3 - (i % 3) * 3.5; b.position.set(x, -0.72 + Math.sin(t * 5 + i) * 0.07, z); b.rotation.set(Math.sin(t * 5 + i) * 0.03 - 0.05, 0, 0); for (let k = 0; k < 2; k++) puffAt(V(400 + x + (k ? 1.2 : -1.2), -0.45, z - 3.4 - ((t * 2 + k * 0.5) % 1) * 2), ((t * 2 + k * 0.5) % 1) * 0.8, 1, 2.0, "#ffffff", 0.8); });
const boatCrew = (n = 24) => ARMY.forEach((a) => { const b = REF.boats[Math.floor(a.i / 6)]; a.root.visible = a.i < 42; if (!a.root.visible) return; const k = a.i % 6; a.root.position.set(b.position.x + (k % 2 ? 0.65 : -0.65), b.position.y + 0.18, b.position.z + 1.9 - Math.floor(k / 2) * 1.35); a.root.rotation.y = 0; gait(a.root, 0, { amp: 0.001, lean: 0.03 }); });
S(tw("but", 51.1), "cross", "day", 40, C(V(415.5, 3.4, 16.5), V(407, 0.7, -4), V(415, 3.0, 17), V(407, 0.8, -2)), (t) => { boats(t, -5); boatCrew(); convoy(t, 6); });
// 43 "crossing the river": tank thunders over the bridge
S(tw("crossing", 52.3), "cross", "day", 44, C(V(404.6, 0.6, 19.6), V(400, 1.7, 8), V(404.4, 0.55, 20.4), V(400, 1.8, 10)), (t) => { boats(t, -4); boatCrew(); convoy(t, 9.5, 10.5, 3.2); });
// 44 "ten miles away": wide
S(tw("ten", 53.02), "cross", "day", 46, C(V(424, 17, 36), V(400, -1, -4), V(420, 14, 34), V(400, -1, -2)), (t) => { boats(t + 0.7, -4); boatCrew(); convoy(t, 14); });
// 45 "and there's almost nobody left"
const LONE = V(406.5, 0, 29.6);
S(tw("and", 53.94), "cross", "day", 34, C(V(408.6, 2.2, 21.2), V(406.4, 1.9, 29.6), V(408.2, 2.1, 22.4), V(406.4, 1.95, 29.6)), (t) => { put(E[0], LONE.x, 0, LONE.z, Math.PI - 0.2); idle(E[0], t); const h = E[0].mouthWorld().add(DR(E[0], 0.05, -0.12, 0.42)); show(sandwich, h.x, h.y, h.z, 0.2); for (const i of [0, 1]) ik(E[0], i, h.clone().add(DR(E[0], i ? 0.25 : -0.25, -0.05, 0)), DR(E[0], i ? 1 : -1, -0.6, 0)); const s = t > 0.55; E[0].setFace(s ? { eyes: "wide", brows: "up", mouth: "o" } : { eyes: "happy", mouth: Math.sin(t * 20) > 0 ? "puff" : "mumble" }); });
// 46 "to stop it": white flag in front of the convoy
S(tw("left", 54.96), "cross", "day", 40, C(V(411.6, 1.7, 38.2), V(403.2, 2.0, 28), V(411.0, 1.6, 37.4), V(403.4, 2.0, 28)), (t) => { boats(t, 9); boatCrew(); convoy(t, 25.5, 10, 2.8); put(E[0], 405.4, 0, 31.4, 0.25); E[0].root.position.x += Math.sin(t * 50) * 0.012; const h = L2W(E[0], 0.62, 2.75, 0.25); show(flag, h.x, h.y - 0.1, h.z, 0); flag.rotation.z = Math.sin(t * 13) * 0.22; flag.userData.wave(t); ik(E[0], 1, h, V(1, -0.3, 0)); E[0].arms[0].rotation.set(0, 0, -2.7); E[0].setFace({ eyes: "wide", brows: "up", mouth: "grit", sweat: true }); });
// 47 "That fake army stayed secret"
S(tw("that", 55.78), "field", "night", 30, C(V(4.8, 2.3, 9.8), V(3.4, 2.05, 2.8), V(4.6, 2.3, 9.0), V(3.4, 2.1, 2.8)), (t) => { others(); mainTank(1); put(hero, 3.4, 0, 2.8, 0.2); idle(hero, t); show(folder, 0, 0, 0); folder.scale.setScalar(0.78); folder.position.copy(L2W(hero, -0.25, 1.2, 0.62)); folder.rotation.set(-0.1, 0.25, 0.08); ik(hero, 0, L2W(hero, -0.7, 1.05, 0.66), DR(hero, -1, -0.6, 0)); shh(hero); hero.setFace({ eyes: "smug", brows: "flat", mouth: "o", look: [Math.sin(t * 5) * 0.8, 0] }); }, { sunDir: () => V(0.8, 1, 1.2) });
// 48 "for decades": same pose, old
S(tw("for", 57.16), "field", "dawn", 30, C(V(4.8, 2.3, 9.8), V(3.4, 2.05, 2.8), V(4.7, 2.3, 9.4), V(3.4, 2.1, 2.8)), (t) => { none(); put(old, 3.4, 0, 2.8, 0.2); idle(old, t, 0.6); old.rig.rotation.x = 0.1; old.headG.rotation.x = -0.08; show(folder, 0, 0, 0); folder.scale.setScalar(0.78); folder.position.copy(L2W(old, -0.25, 1.15, 0.72)); folder.rotation.set(-0.1, 0.25, 0.08); ik(old, 0, L2W(old, -0.7, 1.0, 0.74), DR(old, -1, -0.6, 0)); shh(old); old.setFace({ eyes: "tired", brows: "up", mouth: "smile", stacheColor: "#f4f4f4" }); }, { sunDir: () => V(-0.6, 0.6, 1) });
// 49 "They called it, the": balloons looming in the mist
S(tw("they", 58.02), "field", "dawn", 40, C(V(0.5, 0.9, 15.5), V(0, 2.4, -8), V(0.4, 0.8, 14.8), V(0, 2.6, -8)), (t) => { others(); mainTank(1, Math.sin(t * 3) * 0.05); for (let i = 0; i < 14; i++) puffAt(V((i - 7) * 2.6 + t * 1.2, 0.5 + (i % 3) * 0.3, 5 - (i % 5) * 4), 0.4, 1.4, 6, "#ffe9d6", 0.5); }, { sunDir: () => V(-0.7, 0.5, 0.9) });
// 50 "Ghost Army": hero shot
S(tw("ghost", 58.78), "field", "dawn", 36, C(V(1.5, 0.75, 9.0), V(0.35, 2.7, 1), V(1.35, 0.7, 8.4), V(0.35, 2.8, 1)), (t) => { others(); mainTank(1); show(tk, 0, 0, -1.6, 0); put(hero, 0.5, 0, 3.6, 0.08); idle(hero, t, 0.5); hips(hero); hero.setFace({ eyes: "smug", brows: "flat", mouth: "smirk" }); for (let i = 0; i < 10; i++) puffAt(V((i - 5) * 2.4 + t * 1.2, 0.3, 1.2 - (i % 4) * 2), 0.4, 1.4, 5, "#ffe9d6", 0.4); }, { sunDir: () => V(-0.7, 0.6, 1) });
// 51 "While the sergeant finally sits down on a tank"
const SEAT = V(1.72, 2.12, 0.0);
function seated(y = SEAT.y) { put(sgt, SEAT.x, y - 0.93, SEAT.z - 0.2, Math.PI / 2); sit(sgt); sgt.root.updateMatrixWorld(true); }
S(tw("while", 59.34), "field", "day", 38, C(V(11.4, 3.0, 5.4), V(1.6, 2.5, 0.0), V(10.0, 3.0, 4.4), V(1.6, 2.6, 0.0)), (t) => { others(); const s = T("sits", 60.46) - T("while", 59.34), k = eio(seg(t, s - 0.25, 0.3)), a = t - s - 0.05; mainTank(1, a > 0 ? sqk(a, 20, 4) * 1.1 : 0); seated(); if (k < 1) { sit(sgt, k); sgt.root.position.x += (1 - k) * 1.1; sgt.root.position.y = lerp(0.0, SEAT.y - 0.93, k) + Math.sin(k * Math.PI) * 1.1; } else sgt.root.position.y += -Math.max(0, sqk(a, 20, 4)) * 0.18; for (const i of [0, 1]) sgt.arms[i].rotation.set(-0.35, 0, (i ? 1 : -1) * 0.45); sgt.setFace(k < 1 ? { eyes: "tired", brows: "up", mouth: "flat", sweat: true } : { eyes: "closed", brows: "up", mouth: "smile" }); });
// 52 "and forgets the bayonet": hip close-up
S(tw("and", 61.46), "field", "day", 26, C(V(4.6, 3.3, -6.2), V(1.75, 2.75, -0.5), V(3.0, 2.6, -2.9), V(1.8, 2.28, -0.65)), (t) => { others(); mainTank(1, 0.05 * Math.sin(t * 30) * seg(t, 0.35, 0.3)); seated(); sgt.arms.forEach((q, i) => q.rotation.set(-0.2, 0, (i ? 1 : -1) * 2.5)); sgt.setFace({ eyes: "closed", mouth: "smile" }); }, { sunDir: () => V(0.8, 1, -0.8) });
// 53 "bayonet on his belt": PFFFT
const POP = () => T("bayonet", 62.18) + 0.22;
S(tw("bayonet", 62.18), "field", "day", 44, (u) => { const k = seg(u, 0.17, 0.83); return { pos: V(13.5, 2.6, 12.5), look: V(0.8, lerp(2.4, 6.2, eio(k)), 0) }; }, (t) => {
  others(); const a = t - 0.22; if (a <= 0) { mainTank(1, 0.1 * Math.sin(t * 70)); seated(); sgt.setFace({ eyes: "wide", brows: "up", mouth: "o" }); return; }
  tk.userData.ropes.visible = false; const an = a * 5.2, R = 1.6 * Math.min(1, a * 1.6), y = a * 5.2 + Math.sin(a * 11) * 0.35; show(tk, Math.sin(an) * R, y, Math.cos(an) * R - R, 0); tk.userData.inflate(lerp(1, 0.42, clamp(a / 1.1, 0, 1)), Math.sin(a * 45) * 0.5); tk.rotation.set(-0.35 + Math.sin(a * 14) * 0.2, a * 2.6, Math.sin(a * 17) * 0.3); tk.updateMatrixWorld(true);
  const s = tk.localToWorld(V(0.9, lerp(2.9, 1.6, clamp(a / 1.1, 0, 1)), 0.2)); put(sgt, s.x, s.y - 0.4, s.z + 0.2, 0.75); sgt.root.rotation.z = 0.35 * Math.sin(a * 13); sgt.legs.forEach((l, i) => { l.rotation.x = 0.5 + Math.sin(a * 28 + i * 3) * 0.6; l.userData.kn.rotation.x = 0.5; }); sgt.arms.forEach((q, i) => q.rotation.set(-0.3, 0, (i ? 1 : -1) * (2.4 + Math.sin(a * 30 + i) * 0.35))); sgt.setFace({ eyes: "wide", brows: "up", mouth: "shout" });
  const back = tk.localToWorld(V(0.6, 0.9, -2.8)), dir = V(0, -0.6, -1).applyQuaternion(tk.quaternion).normalize(); airJet(back, dir, t);
}, { pop: POP });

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
  txt = txt.replace(/\b40\b/, "40");
  if (capEl.textContent !== txt) capEl.textContent = txt;
}

function drawDiagram(t, d) {
  const g = dg, Wd = 1080, Hd = 1920, ink = "#1b1720"; g.fillStyle = "#f3ecd8"; g.fillRect(0, 0, Wd, Hd);
  g.strokeStyle = "rgba(120,150,190,0.35)"; g.lineWidth = 2; for (let x = 0; x < Wd; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hd); g.stroke(); } for (let y = 0; y < Hd; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y); g.stroke(); }
  g.lineCap = g.lineJoin = "round"; const pop = (t0, x, y, f) => { const u = seg(t, t0, 0.16); if (u <= 0) return; const s = u < 1 ? 0.3 + 0.85 * eout(u) : 1; g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
  const tank = (mode) => { // side view, facing right. mode: "balloon" | "black" | "steel"
    const F = mode === "balloon" ? "#a9ba63" : mode === "steel" ? "#66733c" : ink, fr = mode === "balloon" ? 46 : 12; g.strokeStyle = ink; g.lineWidth = 9; g.fillStyle = mode === "black" ? ink : mode === "balloon" ? "#5d6142" : "#33342c"; g.beginPath(); g.roundRect(-165, 25, 330, 88, 44); g.fill(); g.stroke();
    if (mode !== "black") for (let i = 0; i < 5; i++) { g.fillStyle = F; g.beginPath(); g.arc(-115 + i * 57, 70, 25, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); } g.lineWidth = 9; g.fillStyle = F; g.beginPath(); g.roundRect(55, -92, 195, mode === "balloon" ? 40 : 24, 18); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-160, -42, 320, 76, fr); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-85, -122, 165, 84, fr); g.fill(); g.stroke();
    if (mode !== "black") { g.fillStyle = "#f8f6ec"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 30; g.lineTo(-5 + Math.cos(a) * r, -80 + Math.sin(a) * r); } g.fill(); }
    if (mode === "balloon") { g.setLineDash([10, 9]); g.lineWidth = 4; g.strokeStyle = "rgba(60,65,30,0.8)"; g.beginPath(); g.moveTo(-60, -40); g.lineTo(-60, 30); g.moveTo(60, -40); g.lineTo(60, 30); g.stroke(); g.setLineDash([]); g.strokeStyle = ink; g.lineWidth = 7; g.fillStyle = "#d0a848"; g.fillRect(-190, -14, 34, 20); g.strokeRect(-190, -14, 34, 20); g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 10; g.beginPath(); g.arc(-105, -8, 26, 3.4, 4.6); g.stroke(); } };
  const arrow = (x1, y1, x2, y2, col, k) => { if (k <= 0) return; g.strokeStyle = g.fillStyle = col; g.lineWidth = 15; g.setLineDash([26, 22]); const xm = lerp(x1, x2, k), ym = lerp(y1, y2, k), a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x1, y1); g.lineTo(xm, ym); g.stroke(); g.setLineDash([]); g.beginPath(); for (const q of [0, 2.4, -2.4]) g.lineTo(xm + Math.cos(a + q) * 36, ym + Math.sin(a + q) * 36); g.fill(); };
  const txt = (s, x, y, sz, col = ink, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `bold ${sz}px "Comic Sans MS"`; g.textAlign = "center"; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  const tb = T("brain", 35.52) - T("your", 33.8), ts = T("shape", 34.92) - T("your", 33.8), tr = T("rest", 36.28) - T("your", 33.8);
  pop(-1, 290, 370, () => { g.scale(1.05, 1.05); tank("balloon"); }); txt("balloon", 290, 560, 62, "#5b6a2c");
  arrow(560, 370, 690, 370, "#d62b2b", eout(seg(t, 0.05, 0.3)));
  pop(0.12, 865, 370, () => { g.fillStyle = "#fff"; g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(-150, 0); g.quadraticCurveTo(0, -165, 150, 0); g.quadraticCurveTo(0, 165, -150, 0); g.fill(); g.stroke(); g.fillStyle = "#4c8fc4"; g.beginPath(); g.arc(-22, 0, 62, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(-28, 0, 30, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(-40, -14, 11, 0, 7); g.fill(); for (const x of [-90, -30, 30, 90]) { g.beginPath(); g.moveTo(x, -92 + Math.abs(x) * 0.3); g.lineTo(x * 1.2, -132 + Math.abs(x) * 0.35); g.stroke(); } }); if (t > 0.12) txt("your eye", 865, 560, 62);
  arrow(850, 610, 790, 740, "#d62b2b", eout(seg(t, ts - 0.35, 0.3)));
  pop(ts - 0.12, 735, 940, () => { g.fillStyle = "#fffdf5"; g.strokeStyle = ink; g.lineWidth = 9; g.setLineDash([22, 16]); g.beginPath(); g.ellipse(20, 0, 265, 170, 0, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); g.scale(0.95, 0.95); tank("black"); }); if (t > ts) txt("just a shape", 755, 1185, 62);
  arrow(450, 940, 395, 940, "#2a7fd6", eout(seg(t, tb - 0.2, 0.2)));
  pop(tb - 0.05, 215, 930, () => { g.fillStyle = "#f2a0b0"; g.strokeStyle = ink; g.lineWidth = 10; const B = [[-75, 20, 62], [-50, -55, 62], [25, -80, 66], [90, -30, 62], [85, 40, 55], [0, 45, 70]]; g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.stroke(); g.fill(); g.lineWidth = 7; for (const [x, y, r, a, b] of [[-45, -20, 34, 3.4, 5.8], [20, -40, 32, 0.4, 2.6], [50, 10, 36, 3.2, 5.6], [-20, 35, 30, 0.2, 2.4], [-70, 20, 22, 4, 6.4]]) { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); } }); if (t > tb) txt("your brain", 215, 1185, 62);
  arrow(290, 1430, 400, 1530, "#2a7fd6", eout(seg(t, tr - 0.4, 0.3)));
  pop(tr - 0.12, 700, 1620, () => { g.scale(1.25, 1.25); tank("steel"); }); if (t > tr - 0.05) txt("TANK!!!", 300, 1710, 110, "#d62b2b", -0.12);
}

// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return; t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt0 = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t, u = clamp(lt0 / d, 0, 1);
  for (const k in SETS) SETS[k].visible = k === sh.set;
  plane.userData.blades.visible = true; REF.bridge.visible = !sh.o.noBridge; REF.blanket.scale.y = 1; for (const c of CH) { c.reset(); c.root.visible = false; c.legs.forEach((l) => (l.visible = true)); c.root.scale.setScalar(c.scale); }
  tk.userData.ropes.visible = true; for (const k in P) { P[k].visible = false; P[k].scale.setScalar(1); P[k].rotation.order = "XYZ"; }
  for (const a of ARMY) a.root.visible = false; for (const b of [...REF.boats, ...REF.tanks]) b.visible = false;
  for (const g of REF.guns) { g.userData.up.rotation.y = 0; g.userData.barrel.rotation.x = -0.05; }
  for (const p of PUFFS) p.visible = false; puffN = 0; for (const r of RINGS) r.visible = false; ringN = 0; FLASH.visible = false;
  light(sh.lp); for (const a of SETS[sh.set].userData.anim || []) a.userData.update(t); stars.userData.update(t); plane.userData.update(t);
  sh.fn(lt0, d);
  const cm = sh.cam(u); camera.fov = sh.fov; camera.position.copy(cm.pos);
  if (sh.o.K) camera.position.sub(cm.look).multiplyScalar(sh.o.K).add(cm.look);
  const jt = sh.o.scope ? 0.05 : 0.015; camera.position.x += Math.sin(t * 1.3 * (sh.o.scope ? 4 : 1)) * jt; camera.position.y += Math.sin(t * 1.7 + 1) * jt * 0.8;
  const sk = (f, amp, len) => { const a = t - f(); if (a > 0 && a < len) { const k = (1 - a / len) * amp; camera.position.x += Math.sin(a * 90) * k; camera.position.y += Math.cos(a * 77) * k; } };
  if (sh.o.shake) sk(sh.o.shake, 0.16, 0.4); if (sh.o.shakeSoft) sk(sh.o.shakeSoft, 0.1, 0.5); if (sh.o.pop) sk(sh.o.pop, 0.12, 0.4);
  if (window.DBGCAM) { const D = window.DBGCAM; camera.position.set(D[0], D[1], D[2]); cm.look = V(D[3], D[4], D[5]); camera.fov = D[6] || 30; }
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); skyG.position.copy(camera.position); mtns.position.y = -Math.max(0, camera.position.y - 2); clouds.rotation.y = t * 0.004 + (sh.o.cloudSpin ? lt0 * sh.o.cloudSpin * 0.4 : 0);
  const R = sh.o.shadow || clamp(camera.position.distanceTo(cm.look) * 0.8, 9, 34), sc = sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.far = 140; sc.updateProjectionMatrix(); } sun.shadow.normalBias = 0.02 + R * 0.0015;
  sunAt(cm.look, sh.o.sunDir ? sh.o.sunDir(u) : sh.set === "field" && cm.look.z > 80 && camera.position.z < cm.look.z ? V(-0.6, 1, -0.7) : V(-0.4, 0.85, 0.95));
  scopeEl.style.opacity = sh.o.scope ? 1 : 0; diag.style.opacity = sh.o.diagram ? 1 : 0;
  if (sh.o.diagram) drawDiagram(lt0, d);
  else { ink.renderGB(scene, camera); renderer.setRenderTarget(colRT); renderer.render(scene, camera); renderer.setRenderTarget(null); ink.composite(colRT.texture, null); }
  let fl = 0; for (const [f, s] of [[sh.o.shake, 0.55], [sh.o.snap, 0.7], [sh.o.pop, 0.4]]) if (f) { const a = t - f(); if (a >= 0 && a < 0.12) fl = s * (1 - a / 0.12); } flashEl.style.opacity = fl;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time)); window.__renderAt = renderAt; window.SHOTS = SH;
(async () => {
  await document.fonts.load("bold 84px 'Comic Sans MS'"); await document.fonts.ready;
  SETS.field = buildField(); SETS.cross = buildCross(); SETS.room = buildRoom();
  ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady();
})();
