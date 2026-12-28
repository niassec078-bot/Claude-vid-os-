// EPISODE "LOVE FLOWER" (EN) — in this world a flower grows on your head when you fall in love.
// Built from the kit episode: same renderer / helpers / captions, new characters, sets, props and shots.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { V, clamp, lerp, seg, eio, eout } from "./sb.js";
import { makeChar } from "./char.js";
import { loadModels, model, seatOf, topAt, room, picture, cvTex, planks, tiles, paint, setMode, resolveLimbs } from "./world.js";
const { W, cue, DUR } = window.EP;
// ===== EPISODE SETTINGS (edit per episode) =====
// words that keep a capital letter in the captions (names, "I", "I'm" in English). lowercase, no punctuation.
const KEEP_CASE = new Set(["ruby", "sam", "sam's", "mia", "grandma", "grandma's", "grandpa", "grandpa's", "valentine's", "i", "i'm"]);
// ---------------- renderer ----------------
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 500);
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(1080, 1920);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1080, 1920);
gtao.blendIntensity = 0.75;
gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 12 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
composer.addPass(gtao);
composer.addPass(new OutputPass());
const hemi = new THREE.HemisphereLight("#eef6ff", "#a08a70", 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff4e0", 2.0); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.04; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 140 });
scene.add(key); scene.add(key.target);
// ---------------- characters ----------------
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
const RSK = "#f4cda6", SSK = "#e6b288", OLD = "#ecebe8";
const dots = (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(28 + i * 50 + (j % 2) * 25, 62 + j * 46, 7, 0, 7); g.fill(); } };
const jacket = (g, w, h) => { g.fillStyle = "#f4f4f4"; g.fillRect(w / 2 - 30, 0, 60, h); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 30, 0); g.lineTo(w / 2 + s * 30, h); g.stroke(); g.strokeRect(w / 2 + s * 78 - 26, 150, 52, 50); } };
const cardigan = (btn) => (g, w, h) => { g.fillStyle = "#fbf6ea"; g.beginPath(); g.moveTo(w / 2 - 50, 0); g.lineTo(w / 2, 120); g.lineTo(w / 2 + 50, 0); g.fill(); g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 120); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = btn; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w / 2 + 14, 145 + i * 38, 8, 0, 7); g.fill(); } };
const plaid = (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.22)"; for (let i = 0; i < 6; i++) { g.fillRect(i * 46, 0, 14, h); g.fillRect(0, i * 46 + 20, w, 14); } };
const tux = (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w / 2 - 50, 0); g.lineTo(w / 2, 170); g.lineTo(w / 2 + 50, 0); g.fill(); g.fillStyle = "#c62839"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, 28); g.lineTo(w / 2 + s * 34, 10); g.lineTo(w / 2 + s * 34, 46); g.fill(); } };
const lace = (g, w, h) => { g.strokeStyle = "rgba(190,170,200,0.55)"; g.lineWidth = 4; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(22 + i * 44, 70 + j * 42, 20, 0, Math.PI); g.stroke(); } };
const star = (g, w, h) => { g.fillStyle = "#ffe066"; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 24 : 56; g.lineTo(w / 2 + Math.cos(a) * r, 140 + Math.sin(a) * r); } g.fill(); };
const HR = "#a63c22", HS = "#2b1c14";
const ruby = makeChar({ skin: RSK, hair: "long", hairColor: HR, lashes: true, shirtColor: "#f2b632", sleeves: "long", pants: "#3f5f9e", shoes: "#8a3b2a", shirt: dots });
const sam = makeChar({ skin: SSK, hair: "short", hairColor: HS, shirtColor: "#2f6f62", pants: "#33405a", shoes: "#3a2a1a", shirt: jacket });
const rubyWed = makeChar({ skin: RSK, hair: "long", hairColor: HR, lashes: true, shirtColor: "#ffffff", pants: "#ffffff", shoes: "#f3e9ee", shirt: lace });
const samWed = makeChar({ skin: SSK, hair: "short", hairColor: HS, shirtColor: "#1f2430", pants: "#1f2430", shoes: "#111", shirt: tux });
const ruby10 = makeChar({ skin: RSK, hair: "bun", hairColor: "#a3533b", lashes: true, shirtColor: "#3fa7a0", sleeves: "short", pants: "#4a4a66", shoes: "#5a3a2a", shirt: dots });
const sam10 = makeChar({ skin: SSK, hair: "short", hairColor: "#5b4a40", glasses: true, shirtColor: "#c0473f", pants: "#33405a", shoes: "#3a2a1a", shirt: plaid });
const rubyOld = makeChar({ skin: RSK, hair: "bun", hairColor: OLD, lashes: true, glasses: true, shirtColor: "#b58adf", pants: "#6a5a86", shoes: "#5a3a4a", shirt: cardigan("#7a4bb0") });
const samOld = makeChar({ skin: SSK, hair: "slick", hairColor: OLD, shirtColor: "#8a6440", pants: "#4d4a45", shoes: "#3a2a1a", shirt: cardigan("#5a3a1f") });
const mia = makeChar({ skin: RSK, hair: "pigtails", hairColor: "#c9622f", bow: "#35b6e6", lashes: true, shirtColor: "#ff7f6b", sleeves: "short", pants: "#5a8fe0", shoes: "#ffffff", shirt: star });
const boy = makeChar({ skin: "#e8b98e", hair: "spiky", hairColor: "#1d1d22", shirtColor: "#2f6fe0", sleeves: "short", pants: "#333a48", shoes: "#d23b3b",
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.fillText("07", w / 2, 160); } });
const girl = makeChar({ skin: "#8a5a3c", hair: "bun", hairColor: "#1c1210", lashes: true, shirtColor: "#46b45a", sleeves: "short", pants: "#f0e6d2", shoes: "#fff", shirt: dots });
const kid3 = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#f3c623", sleeves: "short", pants: "#3a5a9a", shoes: "#333", shirt: star });
const barber = makeChar({ skin: "#d9a57c", hair: "slick", hairColor: "#191919", shirtColor: "#f4f4f4", sleeves: "short", pants: "#22262e", shoes: "#111",
  shirt: (g, w, h) => { g.fillStyle = "#c8323c"; g.fillRect(50, 70, w - 100, h); g.fillStyle = "#fff"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.fillText("CUTS", w / 2, 140); } });
const CH = [ruby, sam, rubyWed, samWed, ruby10, sam10, rubyOld, samOld, mia, boy, girl, kid3, barber];
for (const ch of CH) scene.add(ch.root);
// ---- the rule of the world: a flower on the head ----
const RED = "#f0263c", BLUE = "#2f7bff", PINK = "#ff6fae", YEL = "#ffc928";
function bloom(col) {
  const g = new THREE.Group(), pm = sm(col, { roughness: 0.55, emissive: col, emissiveIntensity: 0.18 }), pm2 = sm(new THREE.Color(col).offsetHSL(0, 0, 0.08), { roughness: 0.55, emissive: col, emissiveIntensity: 0.12 });
  for (const [n, r, s, z, m] of [[7, 0.33, 1, 0, pm], [7, 0.2, 0.72, 0.09, pm2]]) for (let i = 0; i < n; i++) { const a = ((i + (z ? 0.5 : 0)) / n) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m); p.scale.set(0.8 * s, 1.15 * s, 0.32 * s); p.position.set(Math.cos(a) * r, Math.sin(a) * r, z); p.rotation.z = a - Math.PI / 2; p.castShadow = true; g.add(p); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), sm("#ffd23f", { roughness: 0.8, emissive: "#ffb300", emissiveIntensity: 0.25 })); c.scale.z = 0.6; c.position.z = 0.13; g.add(c);
  g.userData.mats = [pm, pm2]; g.userData.col = new THREE.Color(col); return g;
}
const greenM = sm("#3fa142", { roughness: 0.6 });
function leaf(s) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), greenM); l.scale.set(1.25, 0.35, 0.6); l.position.set(s * 0.19, 0.22, 0); l.rotation.z = s * 0.5; l.castShadow = true; return l; }
function flower(col, stem = 0.62) {
  const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, stem, 10), greenM); st.position.y = stem / 2; st.castShadow = true; g.add(st, leaf(-1), leaf(1));
  const b = bloom(col); b.position.set(0, stem + 0.16, 0.04); b.rotation.x = -0.12; g.add(b); g.userData.bloom = b; return g;
}
function headFlower(ch, name, col, x = 0, y = 1.44) { const f = flower(col); f.position.set(x, y, 0.08); ch.head.add(f); ch.extras[name] = f; }
for (const [ch, a, b] of [[ruby, "red", RED], [sam, "blue", BLUE], [rubyWed, "red", RED], [samWed, "blue", BLUE], [ruby10, "red", RED], [sam10, "blue", BLUE], [rubyOld, "red", RED], [samOld, "blue", BLUE], [boy, "fl", YEL], [girl, "fl", PINK], [kid3, "fl", "#b05cff"]]) headFlower(ch, a, b);
headFlower(rubyOld, "blue", BLUE); headFlower(rubyOld, "red2", RED, 0.55, 1.28);
// k = growth 0..1 (springy)
function grow(ch, name, k, t = 0, size = 1) { const f = ch.extras[name]; f.visible = k > 0.001; const s = k <= 0 ? 0.001 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.35; f.scale.setScalar(Math.max(0.001, s * size)); f.rotation.set(0, 0, Math.sin(t * 2.4) * 0.06); const b = f.userData.bloom; b.rotation.set(-0.12, 0, 0); b.scale.setScalar(1); for (const m of b.userData.mats) { m.color.copy(b.userData.col); m.emissive.copy(b.userData.col); } }
// accessories
{ // Sam's hat (worn / in Mia's hand)
  const mk = () => { const g = new THREE.Group(), m = sm("#6b4a2f", { roughness: 0.85 }); const pr = [[0, 0.62], [0.5, 0.62], [0.68, 0.52], [0.76, 0.1], [0.78, 0.04], [1.12, 0.0], [1.14, -0.05], [0.78, -0.06]].map((p) => new THREE.Vector2(...p)); const h = new THREE.Mesh(new THREE.LatheGeometry(pr.reverse(), 40), m); m.side = THREE.DoubleSide; h.castShadow = true; g.add(h); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.755, 0.785, 0.18, 40, 1, true), sm("#2a1c12")); band.position.y = 0.15; g.add(band); return g; };
  const h = mk(); h.position.y = 1.16; samOld.head.add(h); samOld.extras.hat = h;
  const h2 = mk(); h2.position.set(0, -2.15, 0); h2.rotation.x = Math.PI; mia.arms[1].add(h2); mia.extras.hat = h2;
}
for (const ch of [samOld]) for (const s of [-1, 1]) { const mu = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), sm("#f4f3f0", { roughness: 0.9 })); mu.scale.set(1.15, 0.42, 0.5); mu.position.set(s * 0.13, 0.47, 0.63); mu.rotation.z = -s * 0.25; ch.head.add(mu); }
for (const s of [-1, 1]) { const mu = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), sm("#191919", { roughness: 0.8 })); mu.scale.set(1.2, 0.35, 0.5); mu.position.set(s * 0.12, 0.47, 0.63); mu.rotation.z = s * 0.3; barber.head.add(mu); }
{ const v = rbm(1.5, 2.6, 0.12, sm("#ffffff", { roughness: 0.9, transparent: true, opacity: 0.92 }), 0.05); v.position.set(0, 0.1, -0.88); v.rotation.x = 0.1; rubyWed.head.add(v); const cr = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 10, 40), sm("#ffffff")); cr.rotation.x = Math.PI / 2 - 0.15; cr.position.set(0, 1.22, 0); rubyWed.head.add(cr); }
{ const pot = new THREE.Group(), pm = sm("#c8683c", { roughness: 0.85 }); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.6, 0.7, 32), pm), b = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.24, 32), pm), d = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.05, 32), sm("#4a2f1e", { roughness: 1 })); a.position.y = 0.35; b.position.y = 0.76; d.position.y = 0.88; for (const m of [a, b, d]) { m.castShadow = true; pot.add(m); } pot.position.y = 1.3; boy.head.add(pot); boy.extras.pot = pot; const pf = flower(YEL, 0.8); pf.position.set(0, 2.15, 0.08); pf.scale.setScalar(1.25); boy.head.add(pf); boy.extras.potfl = pf; }
function scissors() { const g = new THREE.Group(), st = sm("#d5dae0", { metalness: 0.85, roughness: 0.25 }), rd = sm("#d8323c", { roughness: 0.4 }); const L = []; for (const s of [-1, 1]) { const p = new THREE.Group(); const bl = rbm(0.11, 1.0, 0.05, st, 0.02); bl.position.set(0, -0.5, s * 0.03); p.add(bl); const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), rd); r.position.set(s * 0.18, 0.36, 0); p.add(r); const ar = rbm(0.09, 0.35, 0.05, st, 0.02); ar.position.set(s * 0.05, 0.12, 0); p.add(ar); g.add(p); L.push(p); } g.userData.open = (k) => { L[0].rotation.z = 0.32 * k; L[1].rotation.z = -0.32 * k; }; return g; }
for (const ch of [samOld, barber]) { const s = scissors(); s.position.set(0, -2.35, 0.1); ch.arms[1].add(s); ch.extras.sc = s; }
{ const f = flower(BLUE, 0.7); f.rotation.x = Math.PI; f.position.set(0, -1.75, 0.35); const w = new THREE.Group(); w.add(f); samOld.arms[0].add(w); samOld.extras.hf = w; f.rotation.set(Math.PI * 0.5, 0, 0); f.position.set(0, -1.95, 0.2); }
{ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.2, 10), greenM); st.position.set(0, 1.5, 0.08); samOld.head.add(st); samOld.extras.stub = st; }
{ const b = new THREE.Group(); for (let i = 0; i < 5; i++) { const f = flower([RED, PINK, "#ffffff", YEL, BLUE][i], 0.5); f.position.set(Math.cos(i * 1.26) * 0.22, 0, Math.sin(i * 1.26) * 0.22); f.rotation.set(Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4); f.scale.setScalar(0.75); b.add(f); } b.rotation.x = Math.PI * 0.5; b.position.set(0, -2.0, 0.35); rubyWed.arms[0].add(b); rubyWed.extras.bq = b; }
// ---- shared props (world space): umbrella, hearts, petals, rain ----
const umb = new THREE.Group(); scene.add(umb);
{ const R = 2.7, cols = ["#ffc93c", "#fff4d6"]; for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(R, 10, 14, (i / 8) * Math.PI * 2, Math.PI / 4, 0, 1.12), sm(cols[i % 2], { side: THREE.DoubleSide, roughness: 0.7 })); c.scale.y = 0.62; c.position.y = 4.3 - R * 0.62; c.castShadow = true; umb.add(c); }
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 12), sm("#6b4a2f")); p.position.y = 2.1; umb.add(p); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 12), sm("#6b4a2f")); tip.position.y = 4.5; umb.add(tip); const hk = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 20, Math.PI), sm("#6b4a2f")); hk.rotation.z = Math.PI; hk.position.set(0.24, -0.2, 0); umb.add(hk); }
let post = [];
const handW = (ch, i, d = 1.95) => ch.arms[i].localToWorld(V(0, -d, 0));
// umbrella held in hand i, tilted so its canopy is centred over (x,z) of target
function holdUmb(ch, i, over, open = 1, tilt = 0.75) { post.push(() => { const h = handW(ch, i); umb.visible = true; umb.position.copy(h); const T = over ? headC(over) : h.clone().add(V(0, 4, 0)); const dir = V((T.x - h.x) * tilt, 4.2, (T.z - h.z) * tilt).normalize(); umb.quaternion.setFromUnitVectors(V(0, 1, 0), dir); umb.scale.set(lerp(0.16, 1, open), 1, lerp(0.16, 1, open)); const top = h.clone().addScaledVector(dir, 3.6); cover = { x: top.x, z: top.z, r: 2.4 * open, y: top.y }; }); }
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -0.5); heartShape.bezierCurveTo(-0.9, 0.05, -0.5, 0.65, 0, 0.25); heartShape.bezierCurveTo(0.5, 0.65, 0.9, 0.05, 0, -0.5);
const hearts = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), sm(i % 2 ? "#ff5f8f" : "#ff2f55", { emissive: "#ff2f55", emissiveIntensity: 0.35 })); scene.add(m); hearts.push(m); }
function puff(p, lt, n = 9, sp = 1.1) { for (let i = 0; i < n; i++) { const m = hearts[i], a = i * 2.4, k = lt - i * 0.03; if (k <= 0 || k > 1.7) continue; m.visible = true; m.position.set(p.x + Math.cos(a) * sp * eout(clamp(k / 0.7, 0, 1)) * (0.7 + (i % 3) * 0.25), p.y + 0.3 + Math.sin(a) * 0.4 + k * 1.0, p.z + 0.5); m.scale.setScalar(0.42 * Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 1.1) / 0.6))); m.rotation.set(0, Math.sin(k * 5 + i) * 0.5, Math.sin(k * 4 + i) * 0.25); } }
const petals = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), sm("#8a5a48")); m.scale.set(0.8, 1.1, 0.25); scene.add(m); petals.push(m); }
const NR = 1500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.85, 0.022), new THREE.MeshBasicMaterial({ color: "#dcebff", transparent: true, opacity: 0.55, depthWrite: false }), NR); rain.isLine = true; rain.frustumCulled = false; scene.add(rain); // isLine: GTAO skips it
const NS = 120, splash = new THREE.InstancedMesh(new THREE.TorusGeometry(0.2, 0.018, 5, 16), new THREE.MeshBasicMaterial({ color: "#e8f3ff", transparent: true, opacity: 0.6, depthWrite: false }), NS); splash.isLine = true; splash.frustumCulled = false; scene.add(splash);
let cover = null, raining = false;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), fr = (x) => x - Math.floor(x);
function drawRain(t, cx) {
  rain.visible = splash.visible = raining; if (!raining) return;
  for (let i = 0; i < NR; i++) { const a = fr(i * 0.61803), b = fr(i * 0.75488 + 0.3), z = -9 + b * 21, x = cx + (a - 0.5) * 24, y = (1 - fr(t * (1.5 + fr(i * 0.37) * 0.4) + fr(i * 0.917))) * 17; let s = 1; if (cover && y < cover.y + 0.4 && Math.hypot(x - cover.x, z - cover.z) < cover.r) s = 0; if (camera.position.distanceTo(_p.set(x, y, z)) < 7) s = 0; _m.compose(_p.set(x, y, z), _q.identity(), _s.set(s, s, s)); rain.setMatrixAt(i, _m); }
  rain.instanceMatrix.needsUpdate = true; _q.setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
  for (let i = 0; i < NS; i++) { const c = t * 2.2 + fr(i * 0.77), n = Math.floor(c), k = c - n, x = cx + (fr(i * 0.618 + n * 0.37) - 0.5) * 20, z = -1 + fr(i * 0.445 + n * 0.59) * 13; const onW = z < 4.3, hid = cover && Math.hypot(x - cover.x, z - cover.z) < cover.r; _m.compose(_p.set(x, onW ? 0.33 : 0.06, z), _q, _s.setScalar(hid ? 0 : 0.3 + k * 1.1)); splash.setMatrixAt(i, _m); }
  splash.instanceMatrix.needsUpdate = true; _q.identity();
}
// ---------------- sets ----------------
const SETS = {}, REF = {};
function addSet(name, x) { const g = new THREE.Group(); g.position.x = x; scene.add(g); g.updateMatrixWorld(true); g.userData.x = x; g.userData.solids = []; g.userData.lamps = []; SETS[name] = g; return g; }
function lamp(set, x, y, z, color, power, dist = 34, modes = ["night"]) { const l = new THREE.PointLight(color, 0, dist, 1.4); l.position.set(x, y, z); set.add(l); set.userData.lamps.push({ l, power, modes }); return l; }
function pendant(set, x, z, h, shadeColor = "#fff2cc") {
  const g = new THREE.Group(); g.position.set(x, 0, z); set.add(g);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), sm("#222")); cord.position.y = h - 1.1; g.add(cord);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.4, 1.1, 32, 1, true), sm(shadeColor, { side: THREE.DoubleSide, emissive: "#ffd28a", emissiveIntensity: 0.25 })); shade.position.y = h - 2.6; g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), sm("#fff", { emissive: "#fff1c8", emissiveIntensity: 2 })); bulb.position.y = h - 2.9; g.add(bulb);
}
function ceilingLight(set, x, z, h) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.3, 32), sm("#ffffff", { emissive: "#fff6e0", emissiveIntensity: 1.2 })); b.position.set(x, h - 0.15, z); set.add(b);
  const r = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 32), sm("#c9a86a", { metalness: 0.6, roughness: 0.3 })); r.rotation.x = Math.PI / 2; r.position.set(x, h - 0.3, z); set.add(r);
}
async function buildSets() {
  await loadModels(["tableCloth", "chairCushion", "kitchenCabinet", "kitchenSink", "kitchenStove", "kitchenFridge", "kitchenCabinetUpper", "hoodModern", "kitchenMicrowave", "kitchenCoffeeMachine", "toaster",
    "loungeSofa", "cabinetTelevision", "televisionModern", "rugRectangle", "rugRound", "rugRounded", "lampRoundFloor", "pottedPlant", "plantSmall1", "plantSmall2", "bookcaseOpen", "bookcaseClosedWide", "coatRackStanding", "books",
    "desk", "chairDesk", "chairModernCushion", "trashcan", "toilet", "bathtub", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender", "bedDouble"]);
  // ================= STREET =================
  {
    const S = addSet("street", 0);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fe0"); gr.addColorStop(0.5, "#8fd0ff"); gr.addColorStop(1, "#e8f7ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    S.add(sky); REF.sky = sky; REF.skyDay = sky.material.map; REF.skyRain = cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#64788f"); gr.addColorStop(0.5, "#9fb0c0"); gr.addColorStop(1, "#c6d2dc"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const grassT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68be47"; g.fillRect(0, 0, w, h); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5db23f" : "#78cf55"; g.fillRect(r() * w, r() * h, 3, 7); } }, [60, 40]);
    REF.grassT = grassT; const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; S.add(grass);
    const roadT = cvTex(512, 128, (g, w, h) => { g.fillStyle = "#4a4d55"; g.fillRect(0, 0, w, h); let s = 3; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * w, r() * h, 3, 3); } g.fillStyle = "#f2d24b"; for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 24, h / 2 - 4, 72, 8); }, [40, 1]);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 14), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 11); road.receiveShadow = true; S.add(road);
    const walkT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#dcdcd6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9b9b2"; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [130, 2]);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(400, 0.3, 5), new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.8 })); sw.position.set(0, 0.15, 1.5); sw.receiveShadow = true; S.add(sw);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(400, 0.45, 0.5), sm("#c8c8c2")); curb.position.set(0, 0.22, 4.1); curb.receiveShadow = true; S.add(curb);
    const houseCols = [["#f7e3c3", "#b9473f"], ["#cfe3f7", "#3f5f9e"], ["#f7d0d8", "#6b3f8a"], ["#e3f2cf", "#8a5a3f"], ["#fff3b0", "#2f7a4a"]];
    const sidingT = (col) => cvTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.07)"; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16 + 13, w, 3); }, [4, 3]);
    const shingle = (col) => cvTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 3 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.06)"; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 14); } }, [3, 3]);
    for (let i = 0; i < 9; i++) {
      const [wc, rc] = houseCols[i % 5], hx = -52 + i * 15;
      const h = new THREE.Group(); h.position.set(hx, 0, -12); S.add(h);
      const body = new THREE.Mesh(new THREE.BoxGeometry(11, 8, 9), new THREE.MeshStandardMaterial({ map: sidingT(wc), roughness: 0.8 })); body.position.y = 4; body.castShadow = body.receiveShadow = true; h.add(body);
      const tri = new THREE.Shape(); tri.moveTo(-6.4, 0); tri.lineTo(0, 4.2); tri.lineTo(6.4, 0); tri.lineTo(-6.4, 0);
      const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 10.4, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: shingle(rc), roughness: 0.7 })); roof.position.set(0, 8, -5.2); roof.castShadow = true; h.add(roof);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3, 1.2), sm("#a0523d")); chim.position.set(3, 10.5, -1.5); chim.castShadow = true; h.add(chim);
      const door = rbm(2, 3.8, 0.3, sm(["#7a4b2a", "#c0392b", "#2c5f8a"][i % 3]), 0.06); door.position.set(-2.4, 2.2, 4.6); h.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), sm("#d4b25a", { metalness: 0.8 })); knob.position.set(-1.7, 2.2, 4.8); h.add(knob);
      const step = rbm(3.2, 0.4, 1.4, sm("#cfcfc8"), 0.05); step.position.set(-2.4, 0.2, 5.1); h.add(step);
      for (const [wx, wy] of [[2.4, 2.7], [2.4, 6.2], [-2.4, 6.2]]) {
        const wf = rbm(2.6, 2.2, 0.25, sm("#ffffff"), 0.04); wf.position.set(wx, wy, 4.55); h.add(wf);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.7), sm("#9fd3f5", { roughness: 0.1, metalness: 0.3 })); gl.position.set(wx, wy, 4.69); h.add(gl);
        const mu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 0.05), sm("#fff")); mu.position.set(wx, wy, 4.72); h.add(mu);
        for (const s of [-1, 1]) { const sh = rbm(0.6, 2.2, 0.15, sm(rc), 0.03); sh.position.set(wx + s * 1.65, wy, 4.62); h.add(sh); }
      }
      for (let b = 0; b < 3; b++) { const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), sm("#3f9a3a", { flatShading: true })); bush.position.set(1 + b * 1.6, 0.7, 5.6); bush.castShadow = true; h.add(bush); }
      const path = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 9), sm("#d8d2c4")); path.position.set(-2.4, 0.04, 9.5); path.receiveShadow = true; h.add(path);
      if (i === 3) continue; // no mailbox behind the bus stop
      const mb = new THREE.Group(); mb.position.set(4.5, 0, 12.6); h.add(mb);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), sm("#6b4a2f")); post.position.y = 1.2; mb.add(post);
      const mbox = rbm(0.8, 0.7, 1.2, sm(["#2b6cb0", "#c0392b", "#444"][i % 3]), 0.2); mbox.position.y = 2.6; mb.add(mbox);
    }
    for (let i = 0; i < 8; i++) {
      const tx = -46 + i * 15; if (i === 3) continue; // bus stop goes here
      const t = new THREE.Group(); t.position.set(tx, 0, -1.6); S.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), sm("#7a5233")); tr.position.y = 2; tr.castShadow = true; t.add(tr);
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + (k % 2) * 0.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.2, 4.6 + (k % 2) * 1.2, Math.cos(k * 2.1) * 1.2); b.castShadow = true; t.add(b); }
      if (i === 2) continue; // no street lamp in front of the walk to the bus stop
      const lp = new THREE.Group(); lp.position.set(tx + 7, 0, 3.6); S.add(lp);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 10), sm("#2f3438", { metalness: 0.5 })); pole.position.y = 3.5; lp.add(pole);
      const hd = rbm(0.9, 0.5, 0.9, sm("#2f3438"), 0.1); hd.position.y = 7.1; lp.add(hd);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), sm("#fff7d6", { emissive: "#fff0b0", emissiveIntensity: 0.6 })); gl.position.y = 6.75; lp.add(gl);
    }
    const car = new THREE.Group(); car.position.set(30, 0, 8); S.add(car);
    const cb = rbm(8, 1.8, 3.6, sm("#e8473a", { roughness: 0.3, metalness: 0.2 }), 0.5); cb.position.y = 1.5; car.add(cb);
    const ct = rbm(4.6, 1.5, 3.3, sm("#e8473a", { roughness: 0.3 }), 0.5); ct.position.set(-0.4, 2.9, 0); car.add(ct);
    const cw = rbm(4.3, 1.1, 3.36, sm("#2a3a4a", { roughness: 0.1, metalness: 0.5 }), 0.4); cw.position.set(-0.4, 3.0, 0); car.add(cw);
    for (const [x, z] of [[-2.6, 1.7], [2.6, 1.7], [-2.6, -1.7], [2.6, -1.7]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 20), sm("#1d1d1f")); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.75, z); wh.castShadow = true; car.add(wh); }
  }
  // ================= HOUSE (kitchen + dining + living) =================
  {
    const S = addSet("house", 300);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [5, 4]), roughness: 0.45 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#f3e6d2", [1, 1], "stripes"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: -4.66, w: 5.2, h: 4.2, y0: 5.0, kind: "window" }, { wall: "S", at: -6, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#c9e3f2" }, { wall: "S", at: 7, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#c9e3f2" },
        { wall: "E", at: -5, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#c9e3f2" }, { wall: "W", at: 6, w: 3.8, h: 8, y0: 0, kind: "door", open: 0 }] });
    const kz = -12 + 1.96;
    model(S, "kitchenFridge", { s: 8.7, x: -12.2, z: -12 + 1.3, solid: true });
    model(S, "kitchenCabinet", { s: 8.7, x: -8.4, z: kz, solid: true });
    model(S, "kitchenSink", { s: 8.7, x: -4.66, z: kz, solid: true });
    model(S, "kitchenStove", { s: 8.7, x: -0.92, z: kz, solid: true });
    model(S, "kitchenCabinet", { s: 8.7, x: 2.82, z: kz, solid: true });
    model(S, "kitchenCabinetUpper", { s: 8.7, x: -8.4, y: 7.2, z: -12 + 0.96 });
    model(S, "kitchenCabinetUpper", { s: 8.7, x: 2.82, y: 7.2, z: -12 + 0.96 });
    model(S, "hoodModern", { s: 8.7, x: -0.92, y: 6.9, z: -12 + 1.25 });
    model(S, "kitchenMicrowave", { s: 8.7, x: -8.4, y: 3.92, z: kz - 0.2 });
    model(S, "kitchenCoffeeMachine", { s: 8.7, x: 3.3, y: 3.92, z: kz - 0.4 });
    model(S, "toaster", { s: 8.7, x: 1.4, y: 3.92, z: kz });
    model(S, "kitchenBlender", { s: 8.7, x: -6.4, y: 3.92, z: kz - 0.6 });
    const bs = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 3.2), new THREE.MeshStandardMaterial({ map: tiles("#e7f1f4", null, 6, "#c3cfd5", [6, 1]), roughness: 0.3 })); bs.position.set(-4.7, 5.5, -11.98); S.add(bs);
    const table = model(S, "tableCloth", { w: 8.6, x: 0, z: 0, solid: true, colors: { carpet: "#ffffff" } });
    REF.tableTop = topAt(table, 300 - 0.3, 0.1);
    REF.chairMom = model(S, "chairCushion", { h: 4.0, sx: 1.35, sz: 1.35, x: 0, z: -3.7, ry: 0 });
    REF.chairLily = model(S, "chairCushion", { h: 4.0, sx: 1.35, sz: 1.35, x: 0, z: 3.7, ry: Math.PI });
    const plateM = sm("#ffffff", { roughness: 0.25 });
    const mkPlate = () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.12, 32), plateM); p.castShadow = p.receiveShadow = true; g.add(p); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 8, 32), plateM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.07; g.add(rim);
      for (let k = 0; k < 4; k++) { const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.52 - k * 0.02, 0.54 - k * 0.02, 0.13, 28), sm(k % 2 ? "#d9964a" : "#e2a85c", { roughness: 0.8 })); pc.position.set(Math.sin(k * 2) * 0.03, 0.13 + k * 0.135, Math.cos(k * 2) * 0.03); pc.castShadow = true; g.add(pc); }
      const sy = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.04, 24), sm("#a8561a", { roughness: 0.15 })); sy.position.y = 0.61; g.add(sy); const bu = rbm(0.2, 0.1, 0.2, sm("#ffe88a", { roughness: 0.4 }), 0.03); bu.position.y = 0.67; bu.rotation.y = 0.5; g.add(bu);
      for (let k = 0; k < 3; k++) { const be = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), sm(k % 2 ? "#3f5fc0" : "#e03a4a", { roughness: 0.3 })); be.position.set(Math.cos(k * 2.1) * 0.64, 0.14, Math.sin(k * 2.1) * 0.64); g.add(be); } return g; };
    REF.plateA = mkPlate(); REF.plateB = mkPlate(); S.add(REF.plateA); S.add(REF.plateB); REF.plateC = mkPlate(); scene.add(REF.plateC);
    const forkM = sm("#c9ccd1", { metalness: 0.9, roughness: 0.25 });
    for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 1.0), forkM); f.position.set(s * 1.1, REF.tableTop + 0.02, z); S.add(f); }
    for (const [x, z, col] of [[1.9, -1.0, "#7ec8e3"], [-1.9, 1.0, "#ff9fb8"]]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.7, 24), sm(col, { roughness: 0.3 })); cup.position.set(x, REF.tableTop + 0.35, z); cup.castShadow = true; S.add(cup); }
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.9, 20), sm("#e8eef7", { roughness: 0.2 })); vase.position.set(-2.4, REF.tableTop + 0.45, -0.1); vase.castShadow = true; S.add(vase);
    for (let i = 0; i < 4; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sm(["#ff6f91", "#ffd23f", "#ff8c42", "#c77dff"][i])); fl.position.set(-2.4 + Math.sin(i * 1.6) * 0.3, REF.tableTop + 1.25 + (i % 2) * 0.2, -0.1 + Math.cos(i * 1.6) * 0.3); S.add(fl); }
    const billT = cvTex(128, 160, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#bbb"; for (let i = 0; i < 8; i++) g.fillRect(14, 36 + i * 14, 100, 5); g.fillStyle = "#d32f2f"; g.font = "bold 18px sans-serif"; g.fillText("BILL", 44, 24); });
    REF.billHouse = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 1.3), sm("#fff", { map: billT })); b.position.y = i * 0.025; b.rotation.y = i * 0.3; REF.billHouse.add(b); } REF.billHouse.position.set(-2.6, REF.tableTop + 0.02, -1.3); S.add(REF.billHouse);
    pendant(S, 0, 0, 12); lamp(S, 0, 8.6, 0, "#ffd9a0", 150, 34, ["night"]);
    ceilingLight(S, -8, -6, 12); ceilingLight(S, 9, 4, 12);
    model(S, "rugRectangle", { w: 10, x: 9.5, z: 4, ry: Math.PI / 2, colors: { carpet: "#d9a6b8", carpetDarker: "#c48aa0" } });
    model(S, "loungeSofa", { w: 8.5, x: 6.2, z: 4, ry: Math.PI / 2, colors: { carpet: "#4f6fae" } });
    model(S, "cabinetTelevision", { w: 7, x: 13.8, z: 4, ry: -Math.PI / 2 });
    REF.tvModel = model(S, "televisionModern", { w: 6.4, x: 13.9, y: 2.7, z: 4, ry: -Math.PI / 2 });
    model(S, "lampRoundFloor", { h: 8, x: 13.6, z: 9.8 });
    model(S, "pottedPlant", { h: 5.5, x: 13.3, z: -9.8 });
    model(S, "pottedPlant", { h: 5.5, x: -13.2, z: 10.5 });
    model(S, "bookcaseClosedWide", { h: 7.5, x: 0.5, z: 12 - 1.15, ry: Math.PI });
    model(S, "coatRackStanding", { h: 6.8, x: -13.6, z: 1.6 });
    model(S, "rugDoormat", { w: 4, x: -13.2, z: 6, ry: Math.PI / 2 });
    REF.tvScreenPos = V(13.9 - 0.42, 2.7 + 2.15, 4);
    picture(S, -14.6, 6.5, -4, Math.PI / 2, 3.4, 2.6, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#87c4ff"; g.fillRect(0, 0, w, h * 0.55); g.fillStyle = "#ff8fbf"; g.fillRect(90, 90, 34, 80); g.fillStyle = "#8e63d6"; g.fillRect(140, 70, 44, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(107, 78, 16, 0, 7); g.arc(162, 56, 19, 0, 7); g.fill(); g.fillStyle = "#f2bd4b"; g.fillRect(92, 60, 30, 10); g.fillStyle = "#5b3421"; g.fillRect(142, 34, 40, 12); });
    picture(S, 7.5, 7, -11.95, 0, 2.4, 3, (g, w, h) => { g.fillStyle = "#e9f5e1"; g.fillRect(0, 0, w, h); g.fillStyle = "#4caf50"; g.beginPath(); g.ellipse(w / 2, h / 2, 50, 90, 0.3, 0, 7); g.fill(); g.strokeStyle = "#2e7d32"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h - 30); g.lineTo(w / 2, 40); g.stroke(); });
    const clockFace = (hh, mm) => cvTex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = "#333"; g.stroke(); g.fillStyle = "#333"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
      const ha = (((hh % 12) + mm / 60) / 12) * Math.PI * 2, ma = (mm / 60) * Math.PI * 2; g.lineCap = "round"; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ha) * 52, 128 - Math.cos(ha) * 52); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ma) * 80, 128 - Math.cos(ma) * 80); g.stroke(); g.fillStyle = "#c33"; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill(); });
    REF.clockDay = clockFace(7, 30); REF.clockNight = clockFace(2, 0);
    REF.clock = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), sm("#fff", { map: REF.clockDay })); REF.clock.position.set(-14.62, 8.2, 2); REF.clock.rotation.y = Math.PI / 2; S.add(REF.clock);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.12, 10, 40), sm("#6b4a2f")); ring.position.copy(REF.clock.position); ring.rotation.y = Math.PI / 2; S.add(ring);
  }
  // ================= CLASSROOM =================
  {
    const S = addSet("class", 100);
    const floorM = new THREE.MeshStandardMaterial({ map: tiles("#e9e2d3", "#dcd3c0", 6, "#cfc6b3", [6, 5]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#d6ecd9", [1, 1]), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#9fc9a8", [1, 1]), roughness: 0.8 });
    room(S, { cx: 0, cz: 0, w: 28, d: 24, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "W", at: -6, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 1.5, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 9, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" },
        { wall: "E", at: 8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#c8a46e" }] });
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Happy Valentine's Day!", 300, 262); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 390, 352); g.fillText("Class party: 2 PM", 400, 432); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.84); S.add(board);
    const bf = rbm(14.6, 5.6, 0.2, sm("#8a6a45"), 0.05); bf.position.set(0, 6.6, -11.97); S.add(bf);
    const tray = rbm(14, 0.2, 0.5, sm("#8a6a45"), 0.04); tray.position.set(0, 3.85, -11.75); S.add(tray);
    for (let i = 0; i < 4; i++) { const chk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), sm(["#fff", "#ffe066", "#ff9fb8", "#9fd8ff"][i])); chk.rotation.z = Math.PI / 2; chk.position.set(-4 + i * 0.8, 4.02, -11.7); S.add(chk); }
    const tdesk = model(S, "desk", { w: 7, x: 0, z: -7, ry: Math.PI, solid: true }); REF.tdeskTop = topAt(tdesk, 100, -7);
    model(S, "chairDesk", { h: 5, x: 0, z: -9.6 });
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), sm("#e53935", { roughness: 0.3 })); apple.position.set(2.2, REF.tdeskTop + 0.32, -6.8); S.add(apple);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), sm("#5d4037")); stem.position.set(2.2, REF.tdeskTop + 0.7, -6.8); S.add(stem);
    model(S, "books", { w: 1.5, x: -2.2, y: REF.tdeskTop, z: -7 });
    const globe = new THREE.Group(); globe.position.set(-0.2, REF.tdeskTop, -7.2); S.add(globe);
    const gs = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), sm("#3f8fd8", { map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#3f8fd8"; g.fillRect(0, 0, w, h); g.fillStyle = "#5bbf5b"; for (const [x, y, rx, ry] of [[50, 50, 30, 22], [120, 60, 22, 30], [190, 45, 34, 18], [200, 95, 14, 10]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }) })); gs.position.y = 0.95; globe.add(gs);
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.15, 16), sm("#8a6a45")); gb.position.y = 0.08; globe.add(gb);
    const ga = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), sm("#c9a86a", { metalness: 0.6 })); ga.position.y = 0.35; globe.add(ga);
    REF.studentChairs = [];
    for (const z of [0.5, 6.5]) for (const x of [-8, 0, 8]) {
      model(S, "desk", { h: 2.7, sx: 0.8, x, z, ry: Math.PI, solid: true });
      REF.studentChairs.push(model(S, "chairModernCushion", { h: 4.0, sx: 1.4, sz: 1.4, x, z: z + 2.6, ry: Math.PI, colors: { carpetBlue: "#3a6fd6" } }));
    }
    model(S, "bookcaseOpen", { h: 7.5, x: 13.6 - 1.1, z: -6, ry: -Math.PI / 2 });
    model(S, "bookcaseOpen", { h: 7.5, x: 13.6 - 1.1, z: -1.5, ry: -Math.PI / 2 });
    model(S, "pottedPlant", { h: 5, x: -12.8, z: -10.8 });
    model(S, "trashcan", { h: 2.6, x: 5.6, z: -10.8 });
    model(S, "rugRectangle", { w: 9, x: -8, z: -6.5, colors: { carpet: "#f2c14e", carpetDarker: "#e0a93a" } });
    ceilingLight(S, -7, -4, 12); ceilingLight(S, 7, -4, 12); ceilingLight(S, -7, 6, 12); ceilingLight(S, 7, 6, 12);
    for (const [x, col, t] of [[-11, "#ff8a80", "READ!"], [11, "#82b1ff", "MATH"]]) picture(S, x, 7.4, -11.95, 0, 3, 2.2, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 54px sans-serif"; g.textAlign = "center"; g.fillText(t, w / 2, h / 2 + 18); }, "#ffffff");
    picture(S, 0, 10.2, -11.95, 0, 1.4, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.strokeStyle = "#333"; g.lineWidth = 10; g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, 40); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 50, h / 2 + 20); g.stroke(); }, "#333");
  }
  // ================= BATHROOM + HALLWAY =================
  {
    const S = addSet("bath", 400);
    const bFloor = new THREE.MeshStandardMaterial({ map: tiles("#f4f6f8", "#dde7ee", 8, "#c4ced6", [4, 3]), roughness: 0.3 });
    const bLow = new THREE.MeshStandardMaterial({ map: tiles("#ffffff", "#eef5f8", 6, "#cdd8de", [1, 1]), roughness: 0.25 });
    const bWall = new THREE.MeshStandardMaterial({ map: paint("#bfe5dd", [1, 1]), roughness: 0.8 });
    room(S, { cx: 0, cz: -5, w: 14, d: 10, h: 12, floor: bFloor, wall: bWall, low: bLow, lowH: 5, trim: "#ffffff",
      openings: [{ wall: "S", at: 0, w: 3.6, h: 8, y0: 0, kind: "door", open: -1.35 }] });
    const hFloor = new THREE.MeshStandardMaterial({ map: planks("#b98250", "#9c6a3a", [5, 2]), roughness: 0.45 });
    const hWall = new THREE.MeshStandardMaterial({ map: paint("#e9dcc6", [1, 1]), roughness: 0.85 });
    const hLow = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 5.65, w: 24, d: 10, h: 12, floor: hFloor, wall: hWall, low: hLow, lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "N", at: 0, w: 3.6, h: 8, y0: 0, kind: "gap" }, { wall: "N", at: -8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f7c6d9" }, { wall: "W", at: 5.6, w: 3.8, h: 8, y0: 0, kind: "door" }, { wall: "S", at: 6, w: 4, h: 4.4, y0: 4, kind: "window", curtains: "#e8d3b0" }] });
    const VG = new THREE.Group(); VG.position.x = -1.5; S.add(VG);
    const vz = -10 + 1.35, vw = 6.4, vh = 3.6;
    const cab = rbm(vw, vh - 0.3, 2.5, sm("#ffffff", { roughness: 0.4 }), 0.06); cab.position.set(0, (vh - 0.3) / 2, vz); VG.add(cab);
    for (let i = 0; i < 4; i++) { const dpan = rbm(vw / 4 - 0.25, vh - 0.9, 0.08, sm("#f4f7f9", { roughness: 0.35 }), 0.04); dpan.position.set(-vw / 2 + vw / 8 + (i * vw) / 4, (vh - 0.3) / 2 + 0.1, vz + 1.27); VG.add(dpan); const hd = rbm(0.08, 0.6, 0.12, sm("#c9ccd1", { metalness: 0.9, roughness: 0.2 }), 0.03); hd.position.set(-vw / 2 + vw / 8 + (i * vw) / 4 + (i % 2 ? -0.7 : 0.7), (vh - 0.3) / 2 + 0.6, vz + 1.36); VG.add(hd); }
    const marble = cvTex(512, 256, (g, w, h) => { g.fillStyle = "#f4f2ef"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,120,130,0.25)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 60, 0); g.bezierCurveTo(i * 60 + 40, 80, i * 60 - 30, 160, i * 60 + 20, h); g.stroke(); } });
    const top = rbm(vw + 0.3, 0.3, 2.8, sm("#fff", { map: marble, roughness: 0.15 }), 0.05); top.position.set(0, vh - 0.15, vz + 0.1); VG.add(top);
    REF.vTop = vh; S.userData.solids.push(new THREE.Box3(V(398.5 - vw / 2 - 0.15, 0, vz - 1.3), V(398.5 + vw / 2 + 0.15, vh, vz + 1.5)));
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.7, 0.35, 32), sm("#ffffff", { roughness: 0.1 })); basin.scale.z = 0.75; basin.position.set(0, vh + 0.05, vz + 0.1); VG.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), sm("#dbe8ee", { roughness: 0.05 })); water.rotation.x = -Math.PI / 2; water.scale.y = 0.75; water.position.set(0, vh + 0.12, vz + 0.1); VG.add(water);
    const chrome = sm("#d9dde2", { metalness: 1, roughness: 0.15 });
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 16), chrome); fp.position.set(0, vh + 0.45, vz - 0.9); VG.add(fp);
    const fs = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 12), chrome); fs.rotation.x = Math.PI / 2; fs.position.set(0, vh + 0.85, vz - 0.6); VG.add(fs);
    for (const s of [-1, 1]) { const hk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), chrome); hk.position.set(s * 0.45, vh + 0.4, vz - 0.9); VG.add(hk); }
    const soap = rbm(0.45, 0.6, 0.45, sm("#ffb6c9", { roughness: 0.2 }), 0.1); soap.position.set(-1.5, vh + 0.3, vz - 0.7); VG.add(soap);
    const cupT = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.55, 16), sm("#9fd8ff", { roughness: 0.3 })); cupT.position.set(1.4, vh + 0.28, vz - 0.8); VG.add(cupT);
    for (const [col, a] of [["#ff4f9a", 0.15], ["#3f8fd8", -0.15]]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), sm(col)); tb.position.set(1.4 + a, vh + 0.75, vz - 0.8); tb.rotation.z = a; VG.add(tb); }
    model(VG, "plantSmall2", { h: 1.3, x: -2.6, y: vh, z: vz - 0.6 });
    REF.mirrorZ = -10 + 0.2; REF.mirrorY = 7.1; REF.mirrorW = 6.2; REF.mirrorH = 4.4;
    const mf = rbm(REF.mirrorW + 0.5, REF.mirrorH + 0.5, 0.2, sm("#d8b98a", { metalness: 0.5, roughness: 0.3 }), 0.12); mf.position.set(0, REF.mirrorY, -10 + 0.02); VG.add(mf);
    const bar = rbm(REF.mirrorW, 0.4, 0.4, sm("#e0e0e0", { metalness: 0.6, roughness: 0.3 }), 0.1); bar.position.set(0, REF.mirrorY + REF.mirrorH / 2 + 0.7, -9.75); VG.add(bar);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), sm("#fff", { emissive: "#fff3d6", emissiveIntensity: 1.6 })); b.position.set(-2.4 + i * 1.6, REF.mirrorY + REF.mirrorH / 2 + 0.45, -9.5); VG.add(b); }
    model(S, "toilet", { h: 3.4, x: -5.4, z: -2.8, ry: Math.PI / 2 });
    model(S, "bathtub", { w: 8.4, x: 4.9, z: -5.6, ry: -Math.PI / 2 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 9.4, 12), chrome); rod.rotation.x = Math.PI / 2; rod.position.set(2.9, 8.4, -5.3); S.add(rod);
    const curtT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#8fd3ff"; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(20 + i * 44 + (j % 2) * 22, 20 + j * 44, 8, 0, 7); g.fill(); } for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.1)"; g.fillRect(i * 32, 0, 32, h); } });
    const curt = rbm(0.25, 6.6, 3.2, sm("#fff", { map: curtT, roughness: 0.9 }), 0.1); curt.position.set(2.9, 5.0, -8.3); S.add(curt);
    const tbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 10), chrome); tbar.rotation.x = Math.PI / 2; tbar.position.set(-6.8, 6.2, -7.4); S.add(tbar);
    const towel = rbm(0.35, 2.6, 2.6, sm("#ff9fb8", { roughness: 1 }), 0.12); towel.position.set(-6.75, 5.0, -7.4); S.add(towel);
    const towel2 = rbm(0.3, 0.4, 2.7, sm("#ffffff", { roughness: 1 }), 0.1); towel2.position.set(-6.7, 4.0, -7.4); S.add(towel2);
    model(S, "rugRounded", { w: 4.2, x: 0, z: -5.6, colors: { carpet: "#8fd3ff", carpetDarker: "#6cbbe8" } });
    model(S, "trashcan", { h: 1.8, x: -5.9, z: -5.2 });
    ceilingLight(S, 0, -5, 12);
    { const th = rbm(3.6, 0.1, 0.8, sm("#a8743f"), 0.02); th.position.set(0, 0.0, 0.3); S.add(th); } lamp(S, -1.5, 8.6, -8.6, "#ffe9c8", 42, 22, ["night", "morning", "day"]); lamp(S, 0, 9.5, -5.5, "#fff1d6", 45, 30, ["night", "morning", "day"]);
    model(S, "sideTableDrawers", { h: 3.2, x: 6.5, z: 0.6 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 5.4, y: 3.2, z: 0.6 + 1.0 });
    lamp(S, 5.4, 5.2, 2.2, "#ffcf8a", 45, 18, ["night"]);
    model(S, "plantSmall1", { h: 1.8, x: 7.6, y: 3.2, z: 0.6 + 1.0 });
    model(S, "pottedPlant", { h: 5, x: 10.9, z: 9.6 });
    model(S, "rugRectangle", { w: 14, x: 0, z: 6, colors: { carpet: "#a8475a", carpetDarker: "#8a3a4a" } });
    picture(S, -3.6, 6.2, 10.55, Math.PI, 3, 2.2, (g, w, h) => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2d24b"; g.beginPath(); g.arc(200, 50, 26, 0, 7); g.fill(); g.fillStyle = "#4caf50"; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 80); g.lineTo(170, h); g.fill(); g.fillStyle = "#66bb6a"; g.beginPath(); g.moveTo(100, h); g.lineTo(190, 100); g.lineTo(w, h); g.fill(); });
    picture(S, -11.95, 6.2, 9.3, Math.PI / 2, 2.2, 2.8, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff8fbf"; g.fillRect(70, 110, 40, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(90, 90, 24, 0, 7); g.fill(); g.fillStyle = "#f2bd4b"; g.fillRect(66, 62, 48, 14); });
    picture(S, 3.6, 6.4, 0.62, 0, 2.2, 1.6, (g, w, h) => { g.fillStyle = "#8e63d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.fillText("HOME", w / 2, h / 2 + 14); }, "#ffffff");
    ceilingLight(S, -6, 5.6, 12); lamp(S, -5, 8.5, 8.5, "#ffdfae", 40, 24, ["night"]);
    const nl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.1), sm("#fff", { emissive: "#9fd8ff", emissiveIntensity: 1.5 })); nl.position.set(-10, 1.2, 10.55); S.add(nl);
    lamp(S, -10, 1.6, 9.8, "#9fd8ff", 20, 10, ["night"]);
  }
  // ================= BEDROOM =================
  {
    const S = addSet("mia", 700);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#ffd9e8", [1, 1], "dots"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#ff9cc4" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.7, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#ff8fbf", carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, 696, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#ff8fbf"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffb6d5"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 1.15, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + 0.5, -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 0.6, y: 3, z: -8 + 1.0 });
    lamp(S, 0.6, 5, -6.6, "#ffcf8a", 70, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#c9b3ff", carpetDarker: "#b59cf0" } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff4f9a"; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("MIA", w / 2, h / 2 + 24); }, "#ff9cc4");
    ceilingLight(S, 0, 0, 12);
  }
  // ================= BEDROOM =================
  {
    const S = addSet("bed", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#dfe9d8", [1, 1], "stripes"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#c9a7d8" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed2 = model(S, "bedDouble", { w: 8.2, sy: 1.5, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#7f9fd0", carpetWhite: "#ffffff" } });
    REF.mattress2 = topAt(REF.bed2, 496, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#6f8fc8"; g.fillRect(0, 0, w, h); g.fillStyle = "#8fabdc"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket2 = rbm(8.0, 1.4, 5.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket2.position.set(-4, REF.mattress2 + 0.6, -1.5); S.add(REF.blanket2); }
    model(S, "sideTableDrawers", { h: 3, x: 2.4, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 2.4, y: 3, z: -8 + 1.0 });
    lamp(S, 2.4, 5, -6.6, "#ffcf8a", 70, 20, ["night"]);
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#c9b3ff", carpetDarker: "#b59cf0" } });
    // family photo wall (E): the pictures fade out one by one
    REF.photos = [];
    const ph = [["#ffd9a0", "bus"], ["#cfe8ff", "wed"], ["#ffe3ee", "house"], ["#e4f6d8", "cake"], ["#fff2c0", "baby"], ["#e3dcff", "old"]];
    ph.forEach(([bg, kind], i) => { const g = picture(S, 8.95, 8.75 - Math.floor(i / 2) * 2.35, -2.5 + (i % 2) * 2.3, -Math.PI / 2, 1.75, 1.75, (g, w, h) => {
        g.fillStyle = bg; g.fillRect(0, 0, w, h); const gr = kind === "wed" || kind === "bus" ? "#8fcf7a" : "#e9c79a"; g.fillStyle = gr; g.fillRect(0, h * 0.78, w, h);
        const pp = (x, y, s, sk, hr, sh, fl) => { g.fillStyle = sh; g.fillRect(x - 26 * s, y, 52 * s, 62 * s); g.fillStyle = sk; g.beginPath(); g.roundRect(x - 19 * s, y - 42 * s, 38 * s, 42 * s, 10 * s); g.fill(); g.fillStyle = hr; g.beginPath(); g.roundRect(x - 23 * s, y - 52 * s, 46 * s, 20 * s, 10 * s); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(x - 8 * s, y - 22 * s, 3.2 * s, 0, 7); g.arc(x + 8 * s, y - 22 * s, 3.2 * s, 0, 7); g.fill(); g.lineWidth = 3 * s; g.strokeStyle = "#111"; g.beginPath(); g.arc(x, y - 16 * s, 8 * s, 0.3, 2.84); g.stroke(); if (fl) { g.fillStyle = fl; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.05) * 9 * s, y - 66 * s + Math.sin(q * 1.05) * 9 * s, 7 * s, 0, 7); g.fill(); } g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x, y - 66 * s, 6 * s, 0, 7); g.fill(); } };
        if (kind === "house") { g.fillStyle = "#fff3b0"; g.fillRect(62, 110, 130, 90); g.fillStyle = "#2f7a4a"; g.beginPath(); g.moveTo(46, 112); g.lineTo(127, 46); g.lineTo(208, 112); g.fill(); g.fillStyle = "#7a4b2a"; g.fillRect(112, 146, 30, 54); }
        const ho = kind === "old" ? "#ecebe8" : "#a63c22", hs = kind === "old" ? "#ecebe8" : "#2b1c14";
        if (kind !== "house") { pp(82, 138, 1.05, "#e6b288", hs, kind === "wed" ? "#1f2430" : "#2f6f62", "#2f7bff"); pp(172, 138, 1.05, "#f4cda6", ho, kind === "wed" ? "#ffffff" : "#f2b632", "#f0263c"); }
        if (kind === "baby") pp(127, 178, 0.62, "#f4cda6", "#c9622f", "#ff7f6b"); if (kind === "cake") { g.fillStyle = "#fff"; g.fillRect(98, 176, 60, 34); g.fillStyle = "#ff6fae"; g.fillRect(98, 172, 60, 10); }
      }, ["#8a6a45", "#d4b25a"][i % 2]);
      const fade = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshStandardMaterial({ color: "#e9e6df", transparent: true, opacity: 0, roughness: 0.9 })); fade.isLine = true; fade.position.z = 0.19; g.add(fade); REF.photos.push(fade); });
    model(S, "sideTableDrawers", { h: 2.8, x: 7.6, z: -1.4, ry: -Math.PI / 2 }); model(S, "plantSmall1", { h: 1.2, x: 7.7, y: 2.8, z: -1.4 }); lamp(S, 5.4, 8.5, -1.4, "#ffdfae", 60, 16, ["night"]);
    ceilingLight(S, 0, 0, 12);
  }
  // ---- bus stop + SOLD sign (street) ----
  {
    const S = SETS.street, B = new THREE.Group(); B.position.set(0, 0.3, 0); S.add(B);
    const wood = new THREE.MeshStandardMaterial({ map: planks("#b5793f", "#9a6232", [1, 1]), roughness: 0.6 }), iron = sm("#2f3438", { metalness: 0.5 });
    for (let i = 0; i < 3; i++) { const s = rbm(6, 0.16, 0.42, wood, 0.05); s.position.set(0, 1.75, -0.9 + i * 0.48); B.add(s); const b = rbm(6, 0.42, 0.14, wood, 0.05); b.position.set(0, 2.35 + i * 0.52, -1.25); B.add(b); }
    for (const x of [-2.5, 2.5]) { const l = rbm(0.18, 3.6, 0.18, iron, 0.05); l.position.set(x, 1.8, -1.35); B.add(l); const f = rbm(0.18, 1.7, 0.18, iron, 0.05); f.position.set(x, 0.85, 0.05); B.add(f); const a = rbm(0.18, 0.18, 1.5, iron, 0.05); a.position.set(x, 1.6, -0.65); B.add(a); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 9.2, 14), iron); pole.position.set(-3.9, 4.6, -0.6); pole.castShadow = true; B.add(pole);
    const sign = rbm(2.5, 2.5, 0.18, sm("#1d5fd0"), 0.12); sign.position.set(-3.9, 8.3, -0.45); B.add(sign);
    const sf = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), sm("#fff", { map: cvTex(256, 256, (g, w, h) => { g.fillStyle = "#1d5fd0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(68, 40, 120, 92, 16); g.fill(); g.fillStyle = "#1d5fd0"; g.fillRect(82, 56, 92, 36); g.fillStyle = "#fff"; g.beginPath(); g.arc(94, 134, 13, 0, 7); g.arc(162, 134, 13, 0, 7); g.fill(); g.font = "bold 42px sans-serif"; g.textAlign = "center"; g.fillText("BUS STOP", w / 2, 208, 210); }) })); sf.position.set(-3.9, 8.3, -0.35); B.add(sf);
    const tt = rbm(1.1, 1.6, 0.12, sm("#f4f4f0"), 0.05); tt.position.set(-3.9, 4.6, -0.42); B.add(tt); for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.8 - (i % 2) * 0.2, 0.07, 0.02), sm("#7a8694")); l.position.set(-3.9, 5.1 - i * 0.24, -0.35); B.add(l); }
    const so = new THREE.Group(); so.position.set(10.6, 0, -4.8); S.add(so); REF.sold = so; const sp = rbm(0.22, 3.6, 0.22, sm("#ffffff"), 0.04); sp.position.y = 1.8; so.add(sp);
    const sb = rbm(3, 1.6, 0.16, sm("#fff"), 0.05); sb.position.set(0, 3.2, 0.12); so.add(sb); const st = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), sm("#fff", { map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#e0303c"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 82px sans-serif"; g.textAlign = "center"; g.fillText("SOLD", w / 2, 94); }) })); st.position.set(0, 3.2, 0.21); so.add(st);
    REF.puddles = new THREE.Group(); S.add(REF.puddles); for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(1 + (i % 3) * 0.6, 32), sm("#7f95a8", { roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.6 })); p.isLine = true; p.rotation.x = -Math.PI / 2; p.scale.set(1.5, 0.6, 1); p.position.set(-9 + i * 2.4, i % 2 ? 0.315 : 0.05, i % 2 ? 2.6 : 6.4 + (i % 4)); REF.puddles.add(p); }
  }
  // ================= WEDDING GARDEN =================
  {
    const S = addSet("garden", 600); S.add(REF.sky.clone());
    const g1 = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: REF.grassT, roughness: 0.95 })); g1.rotation.x = -Math.PI / 2; g1.receiveShadow = true; S.add(g1);
    const ais = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 30), sm("#fbf3ee", { map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#fbf1ec"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(200,150,160,0.35)"; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); }, [2, 12]) })); ais.position.set(0, 0.04, 8); ais.receiveShadow = true; S.add(ais);
    const wh = sm("#ffffff", { roughness: 0.4 }); for (const s of [-1, 1]) { const p = rbm(0.45, 8, 0.45, wh, 0.08); p.position.set(s * 4.1, 4, -3); S.add(p); }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.24, 14, 48, Math.PI), wh); arc.position.set(0, 8, -3); arc.castShadow = true; S.add(arc);
    for (let i = 0; i < 34; i++) { const u = i / 33, L = 6 + Math.PI * 4.1 + 6, q = u * L; let x, y; if (q < 6) { x = -4.1; y = 2 + q; } else if (q > L - 6) { x = 4.1; y = 2 + (L - q); } else { const a = Math.PI - (q - 6) / 4.1; x = Math.cos(a) * 4.1; y = 8 + Math.sin(a) * 4.1; } const f = i % 3 === 2 ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), sm("#4caf50", { flatShading: true })) : bloom([RED, "#ffffff", PINK, BLUE][i % 4]); f.position.set(x, y, i % 3 === 2 ? -2.95 : -2.55); if (i % 3 !== 2) f.scale.setScalar(1.35); S.add(f); }
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const c = new THREE.Group(); c.position.set(s * (5 + k * 3), 0, 3 + r * 4); S.add(c); const se = rbm(2, 0.2, 2, wh, 0.06), ba = rbm(2, 2.4, 0.2, wh, 0.06); se.position.y = 2; ba.position.set(0, 3.2, 0.95); c.add(se, ba); for (const a of [-0.85, 0.85]) for (const b of [-0.85, 0.85]) { const l = rbm(0.16, 2, 0.16, wh, 0.03); l.position.set(a, 1, b); c.add(l); } }
    for (let i = 0; i < 16; i++) { const h = rbm(5, 4.4, 2.6, new THREE.MeshStandardMaterial({ map: REF.grassT, color: "#8fc98a", roughness: 1 }), 0.4); h.position.set(-37 + i * 5, 2.2, -13); S.add(h); }
    for (let i = 0; i < 9; i++) { const t = new THREE.Group(); t.position.set(-36 + i * 9, 0, -18); S.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 5, 10), sm("#7a5233")); tr.position.y = 2.5; t.add(tr); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3 + (k % 2) * 0.5, 1), sm(["#ffb7d5", "#ff9fc6", "#ffcfe2"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.6, 6.4 + (k % 2) * 1.6, Math.cos(k * 2.1) * 1.6); b.castShadow = true; t.add(b); } }
  }
  // ================= BARBER SHOP =================
  {
    const S = addSet("salon", 800);
    room(S, { cx: 0, cz: 0, w: 20, d: 18, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#f7f7f7", "#30343c", 4, "#aab0b6", [5, 4]), roughness: 0.3 }), wall: new THREE.MeshStandardMaterial({ map: paint("#ffe3b8", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#c8323c", [1, 1]), roughness: 0.6 }), lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "W", at: 0, w: 5, h: 5, y0: 3.8, kind: "window" }, { wall: "E", at: 3, w: 3.8, h: 8, y0: 0, kind: "door", color: "#c8323c" }] });
    const ct = rbm(16, 0.3, 2.2, sm("#fff", { roughness: 0.2 }), 0.06); ct.position.set(0, 3.5, -7.9); S.add(ct); const cb = rbm(15.6, 3.2, 1.8, sm("#5b3a22"), 0.06); cb.position.set(0, 1.7, -8.05); S.add(cb);
    for (const x of [-5.2, 0, 5.2]) { const f = rbm(3.8, 4.8, 0.2, sm("#d4b25a", { metalness: 0.6, roughness: 0.3 }), 0.1); f.position.set(x, 6.8, -8.9); S.add(f); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.4), new THREE.MeshBasicMaterial({ map: cvTex(128, 160, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#eaf6fb"); q.addColorStop(0.45, "#bfdbe6"); q.addColorStop(0.5, "#f3fbff"); q.addColorStop(1, "#a9cbd8"); g.fillStyle = q; g.fillRect(0, 0, w, h); }) })); m.position.set(x, 6.8, -8.78); S.add(m);
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7 + (i % 2) * 0.3, 16), sm(["#e2504a", "#3f8fd8", "#f2c14e", "#5bbf7b"][i], { roughness: 0.25 })); b.position.set(x - 1.2 + i * 0.6, 4.05, -7.9); b.castShadow = true; S.add(b); } }
    const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.4, 24), sm("#fff", { map: cvTex(128, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.lineWidth = 26; for (let i = -2; i < 6; i++) { g.strokeStyle = i % 2 ? "#d8323c" : "#2f6fd0"; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64 + 64); g.stroke(); } }), roughness: 0.3 })); bp.position.set(8.9, 7, -8.4); S.add(bp); for (const y of [5.2, 8.8]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), sm("#c9ccd1", { metalness: 0.8, roughness: 0.25 })); c.position.set(8.9, y, -8.4); S.add(c); }
    REF.barChair = model(S, "chairDesk", { h: 5, sx: 1.3, sz: 1.3, x: 0, z: -1.5, ry: 0 }); model(S, "chairDesk", { h: 5, sx: 1.3, sz: 1.3, x: -6, z: -1.5 });
    model(S, "pottedPlant", { h: 5.4, x: -8.6, z: -7.6 }); model(S, "coatRackStanding", { h: 6.8, x: 8.6, z: 7 }); model(S, "trashcan", { h: 2.4, x: 8.4, z: -5.6 });
    picture(S, 0, 10.4, -8.95, 0, 5, 1.2, (g, w, h) => { g.fillStyle = "#1d2230"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.fillText("BARBER SHOP", w / 2, h / 2 + 12); });
    ceilingLight(S, -4, 0, 12); ceilingLight(S, 4, 0, 12);
  }
}
// ---------------- mirror (planar reflection) ----------------
const mirrorRT = new THREE.WebGLRenderTarget(1024, 768, { samples: 4 }); mirrorRT.texture.colorSpace = THREE.SRGBColorSpace;
const mirrorCam = new THREE.PerspectiveCamera();
const mirrorMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: mirrorRT.texture }, tm: { value: new THREE.Matrix4() } },
  vertexShader: "uniform mat4 tm; varying vec4 vU; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vU = tm * wp; gl_Position = projectionMatrix * viewMatrix * wp; }",
  fragmentShader: "uniform sampler2D tex; varying vec4 vU; void main(){ vec4 c = texture2DProj(tex, vU); gl_FragColor = vec4(c.rgb * vec3(0.93,0.97,1.0) + 0.03, 1.0); }",
});
let mirrorMesh = null;
function renderMirror() {
  const zM = REF.mirrorZ;
  mirrorCam.copy(camera); mirrorCam.position.z = 2 * zM - camera.position.z;
  const tgt = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position); tgt.z = 2 * zM - tgt.z;
  mirrorCam.up.set(0, 1, 0); mirrorCam.lookAt(tgt); mirrorCam.updateMatrixWorld(); mirrorCam.updateProjectionMatrix();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  mirrorMat.uniforms.tm.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  mirrorMesh.visible = false;
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -(zM + 0.02))];
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  renderer.clippingPlanes = []; mirrorMesh.visible = true;
}
// ---------------- lighting presets ----------------
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  REF.billHouse.visible = false;
  REF.sky.material.map = mode === "rain" ? REF.skyRain : REF.skyDay; REF.puddles.visible = mode === "rain";
  if (mode === "rain") {
    scene.background = new THREE.Color("#9fb0c0"); hemi.color.set("#dbe6f2"); hemi.groundColor.set("#7c8a80"); hemi.intensity = 1.75; key.intensity = 1.35; key.color.set("#f2f4ff"); key.position.set(x + 14, 45, 40); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.55; renderer.toneMappingExposure = 1.0; return;
  }
  if (setName === "street" || setName === "garden") {
    scene.background = new THREE.Color("#8fd0ff"); hemi.color.set("#dff1ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.3;
    key.intensity = 2.9; key.color.set("#fff3dc"); key.position.set(x + 25, 45, 35); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.5; renderer.toneMappingExposure = 1.0; return;
  }
  scene.background = new THREE.Color("#000000");
  if (mode === "night") { hemi.color.set("#8ea0d8"); hemi.groundColor.set("#3a3040"); hemi.intensity = 0.7; key.intensity = 0.55; key.color.set("#9fb4ff"); scene.environmentIntensity = 0.16; renderer.toneMappingExposure = 0.98; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.4; key.intensity = 2.0; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}
// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, house: 300, bath: 400, bed: 500, garden: 600, mia: 700, salon: 800 };
function put(ch, set, x, y, z, ry = 0, s = 1) { ch.root.visible = true; ch.root.position.set(X[set] + x, y, z); ch.root.rotation.y = ry; ch.root.scale.setScalar(s); ch.scale = s; return ch; }
function sitOn(ch, chair, ry, s = 1, fwd = 0.25) {
  if (!chair.userData.seat) chair.userData.seat = seatOf(chair);
  const st = chair.userData.seat;
  ch.root.visible = true; ch.root.scale.setScalar(s); ch.scale = s; ch.root.rotation.y = ry;
  ch.root.position.set(st.x + Math.sin(ry) * fwd, st.y + 0.47 * s - 2 * s, st.z + Math.cos(ry) * fwd);
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2;
  return ch;
}
function idle(ch, t, a = 1) { ch.hips.position.y = 2 + Math.sin(t * 2.2) * 0.02 * a; ch.arms[0].rotation.z = -0.05 - Math.sin(t * 2.2) * 0.02 * a; ch.arms[1].rotation.z = 0.05 + Math.sin(t * 2.2) * 0.02 * a; ch.neck.rotation.y += Math.sin(t * 0.9) * 0.05 * a; ch.neck.rotation.x += Math.sin(t * 1.3) * 0.025 * a; }
function walk(ch, t, sp = 1) { const p = t * 7 * sp, a = Math.sin(p) * 0.6; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * 0.8; ch.arms[1].rotation.x = a * 0.8; ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * 0.07; }
function talk(ch, t, base, open = "talk") { ch.face({ ...base, mouth: Math.sin(t * 22) > -0.1 ? open : base.mouth || "smile" }); }
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }function F(ch, o) { return (u) => { const hc = headC(ch); const K = o.k ?? 1.45; const d = K * lerp(o.d, o.d1 ?? o.d, u), yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; const pos = hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.05, Math.cos(a) * d)); const look = hc.clone().add(V(0, (o.ly || 0) * ch.scale, 0)); return { pos, look }; }; }
function OTS(a, b, o) { return (u) => { const ha = headC(a), hb = headC(b); const dir = hb.clone().sub(ha).setY(0).normalize(); const right = V(dir.z, 0, -dir.x); const back = lerp(o.back, o.back1 ?? o.back, u); const pos = ha.clone().addScaledVector(dir, -back).addScaledVector(right, o.side || 0).add(V(0, o.up || 0.6, 0)); return { pos, look: hb.clone().add(V(0, o.ly || 0, 0)) }; }; }
function C(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
const plates = { held: null }, photos = { k: 0 };
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t, set, light, fov, cam, fn }); }
const c = cue, PI = Math.PI;
const arm = (ch, i, x, y = 0, z = 0) => ch.arms[i].rotation.set(x, y, z);
const topOf = (ch) => headC(ch).add(V(0, 1.4 * ch.scale, 0));
// face shot that leaves room for the flower under the captions
const FF = (ch, o) => F(ch, { d: 4.9, d1: 4.5, ly: 1.0, dy: 0.5, ...o });
const wet = () => { raining = true; };
// ===== HOOK =====
S(0, "street", "day", 42, FF(boy, { d: 5.0, d1: 4.4, ly: 1.15, yaw: 0.3, yaw1: 0.15 }), (lt) => {
  put(boy, "street", 12, 0.3, 2.2, 0, 0.8); idle(boy, lt); const k = seg(lt, 0.75, 0.45); grow(boy, "fl", k, lt, 1.25);
  boy.face({ eyes: k > 0.1 ? "wide" : "open", mouth: k > 0.1 ? "o" : "smile", brows: k > 0.1 ? "up" : "none", look: k > 0.1 ? [0, -1] : [0.6, 0], blush: k > 0.1 });
  if (k > 0.3) { arm(boy, 0, -2.4, 0, -0.5); arm(boy, 1, -2.4, 0, 0.5); }
});
S(c("moment") - 0.1, "street", "day", 46, C("street", [11.8, 5.0, 14.5], [11.8, 4.1, 2], [11.8, 4.9, 13.4], [11.8, 4.2, 2]), (lt) => {
  put(boy, "street", 10.2, 0.3, 2.2, 0.85, 0.8); put(girl, "street", 13.4, 0.3, 2.2, -0.85, 0.8); idle(boy, lt); idle(girl, lt + 1); grow(boy, "fl", 1, lt, 1.25); grow(girl, "fl", seg(lt, 0.3, 0.4), lt, 1.25);
  boy.face({ eyes: "sparkle", mouth: "grin", blush: true }); girl.face({ eyes: "sparkle", mouth: "smile", blush: true }); arm(boy, 1, -0.9, 0, 0.1); arm(girl, 0, -0.9, 0, -0.1);
  puff(V(11.8, 4.6, 2.4), lt - 0.35);
});
const front = (lt) => { put(boy, "class", -1.7, 0, -4.0, 0.75, 0.8); put(girl, "class", 1.7, 0, -4.0, -0.75, 0.8); idle(boy, lt); idle(girl, lt + 1); };
S(c("smile") - 0.08, "class", "day", 46, C("class", [0, 6.0, 9.4], [0, 4.6, -4], [0, 5.8, 8.6], [0, 4.6, -4]), (lt) => {
  front(lt); boy.face({ eyes: "happy", mouth: "grin", blush: true }); girl.face({ eyes: "happy", mouth: "smile", blush: true }); arm(boy, 1, -2.6, 0, 0.2 + Math.sin(lt * 14) * 0.25);
  return [{ who: boy, text: "Hi…", at: 0.15, size: 58 }];
});
S(c("pop", 1) - 0.12, "class", "day", 44, F(boy, { d: 6.2, d1: 5.6, yaw: -0.55, dy: 0.7, ly: 1.5 }), (lt) => {
  front(lt); const k = seg(lt, 0.02, 0.35); boy.extras.pot.visible = true; boy.extras.pot.scale.setScalar(Math.max(0.01, k)); grow(boy, "potfl", seg(lt, 0.12, 0.4), lt, 1.1);
  boy.face({ eyes: "wide", mouth: lt > 0.7 ? "wobble" : "o", brows: "up", blush: true, look: [0, -0.8] }); arm(boy, 0, -0.3, 0, -0.5); arm(boy, 1, -0.3, 0, 0.5); girl.face({ eyes: "happy", mouth: "laugh" });
});
S(c("barbers") - 0.12, "salon", "day", 56, C("salon", [2.0, 6.4, 8.2], [1.5, 5.0, -2], [1.8, 6.3, 7.7], [1.5, 5.0, -2]), (lt) => {
  sitOn(kid3, REF.barChair, 0, 0.9); kid3.face({ eyes: "sparkle", mouth: "grin", blush: true }); grow(kid3, "fl", 1, lt, 1.35); arm(kid3, 0, -0.8); arm(kid3, 1, -0.8);
  put(barber, "salon", 2.9, 0, -2.2, -0.45); idle(barber, lt); barber.face({ eyes: "squint", mouth: "frown", brows: "angry", look: [-0.6, 0.2] }); arm(barber, 0, -0.5, 0, -0.1); arm(barber, 1, -2.0, 0, 0.1); barber.extras.sc.visible = true; barber.extras.sc.userData.open(0.5 + 0.5 * Math.sin(lt * 16));
  return [{ who: barber, text: "NOT AGAIN!", at: 0.3, size: 54 }];
});
// ===== THE BUS STOP =====
S(c("ruby", 1) - 0.12, "street", "rain", 44, C("street", [1.0, 5.4, 16.5], [-0.9, 4.6, 1], [0.6, 5.2, 14.5], [-0.8, 4.6, 1]), (lt) => {
  wet(); put(ruby, "street", 0.2, 0.3, 1.5, 0.2); idle(ruby, lt); ruby.face({ eyes: "sad", mouth: "wobble" }); arm(ruby, 0, -1.0, 0, 0.45 + Math.sin(lt * 30) * 0.03); arm(ruby, 1, -1.0, 0, -0.45);
  return lt > 0.1 ? [{ who: ruby, text: "Brrr…", at: 0.15, size: 48 }] : [];
});
S(c("pouring") - 0.35, "street", "rain", 40, F(ruby, { d: 4.4, d1: 4.0, yaw: -0.2, ly: 0.35 }), (lt) => {
  wet(); put(ruby, "street", 0.2, 0.3, 1.5, 0.1); idle(ruby, lt); ruby.root.position.x += Math.sin(lt * 40) * 0.02; ruby.face({ eyes: "closed", mouth: "wobble", brows: "sad" }); arm(ruby, 0, -1.0, 0, 0.45); arm(ruby, 1, -1.0, 0, -0.45);
});
S(c("he", 1) - 0.1, "street", "rain", 46, C("street", [-2.4, 5.4, 13.6], [-2.4, 5.0, 1.8], [-2.0, 5.3, 13.0], [-2.0, 5.0, 1.8]), (lt) => {
  wet(); put(sam, "street", -2.6, 0.3, 2.0, 0.35); idle(sam, lt); sam.face({ eyes: "open", mouth: "smile", look: [0.8, 0] }); arm(sam, 1, -1.6, 0, 0); holdUmb(sam, 1, sam, 1, 0.8);
});
const duo = (A, B, lt, o = {}) => { wet(); put(A, "street", -1.75, 0.3, 1.9, 0.75); put(B, "street", 1.75, 0.3, 1.9, -0.75); idle(A, lt); idle(B, lt + 1); arm(A, 1, -1.75, 0, 0.12); holdUmb(A, 1, B, o.open ?? 1, 0.9); };
const DUO = C("street", [0.2, 5.0, 17.5], [0.2, 4.6, 1.9], [0.2, 4.9, 16.4], [0.2, 4.6, 1.9]);
S(c("held", 1) - 0.12, "street", "rain", 44, DUO, (lt) => {
  duo(sam, ruby, lt); sam.face({ eyes: "open", mouth: "smile", look: [0.7, 0], blush: true }); ruby.face({ eyes: "wide", mouth: "o", look: [-0.7, 0] });
});
S(c("completely") - 0.1, "street", "rain", 42, F(sam, { d: 4.4, d1: 4.0, yaw: -0.35, ly: 0.35 }), (lt) => {
  duo(sam, ruby, lt); sam.face({ eyes: "happy", mouth: "wobble", tears: 0.55 }); ruby.face({ eyes: "open", mouth: "smile" });
  return [{ who: sam, text: "I'm fine!", at: 0.15, size: 48 }];
});
S(c("pop", 2) - 0.3, "street", "rain", 42, C("street", [0.2, 5.4, 17.6], [0.2, 5.0, 1.9], [0.2, 5.4, 17.0], [0.2, 5.0, 1.9]), (lt) => {
  duo(sam, ruby, lt); grow(ruby, "red", seg(lt, 0.22, 0.35), lt); grow(sam, "blue", seg(lt, 0.22, 0.35), lt); sam.face({ eyes: "wide", mouth: "o", blush: true }); ruby.face({ eyes: "wide", mouth: "o", blush: true });
});
S(c("red", 1) - 0.12, "street", "rain", 40, FF(ruby, { yaw: 0.4 }), (lt) => {
  duo(sam, ruby, lt); grow(ruby, "red", 1, lt, 1.1); grow(sam, "blue", 1, lt); ruby.face({ eyes: "sparkle", mouth: "smile", blush: true, look: [-0.4, 0] }); sam.face({ eyes: "sparkle", mouth: "smile", blush: true }); 
});
S(c("blue", 1) - 0.12, "street", "rain", 40, FF(sam, { yaw: -0.3 }), (lt) => {
  duo(sam, ruby, lt); grow(ruby, "red", 1, lt); grow(sam, "blue", 1, lt, 1.1); sam.face({ eyes: "sparkle", mouth: "grin", blush: true }); ruby.face({ eyes: "happy", mouth: "smile", blush: true });
});
S(c("they", 1) - 0.1, "garden", "day", 46, C("garden", [0, 5.6, 16], [0, 5.4, -1], [0, 5.4, 14.2], [0, 5.3, -1]), (lt) => {
  put(samWed, "garden", -1.75, 0.08, -0.6, 0.7); put(rubyWed, "garden", 1.75, 0.08, -0.6, -0.7); idle(samWed, lt); idle(rubyWed, lt + 1); grow(samWed, "blue", 1, lt); grow(rubyWed, "red", 1, lt); samWed.face({ eyes: "happy", mouth: "grin", blush: true }); rubyWed.face({ eyes: "happy", mouth: "smile", blush: true });
  rubyWed.extras.bq.visible = true; arm(rubyWed, 0, -1.0, 0, 0.1); arm(samWed, 1, -0.9, 0, 0.1); puff(V(600, 5.0, 0.2), lt);
});
S(c("bought") - 0.12, "street", "day", 50, C("street", [8.0, 5.6, 12.4], [7.8, 5.2, -8], [8.0, 5.4, 11.6], [7.8, 5.2, -8]), (lt) => {
  REF.sold.visible = true; put(sam, "street", 5.0, 0, -4.2, 0.25); put(ruby, "street", 7.9, 0, -4.2, -0.2); idle(sam, lt); idle(ruby, lt + 1); grow(sam, "blue", 1, lt); grow(ruby, "red", 1, lt); sam.face({ eyes: "happy", mouth: "grin", blush: true }); ruby.face({ eyes: "happy", mouth: "laugh", blush: true }); arm(ruby, 0, -2.9, 0, -0.2); arm(ruby, 1, -2.9, 0, 0.2); ruby.root.position.y += Math.abs(Math.sin(lt * 8)) * 0.35;
});
// ===== PANCAKES =====
const bring = (R, Q, lt, z = 1) => { sitOn(R, REF.chairMom, 0); arm(R, 0, -0.95); arm(R, 1, -0.95); put(Q, "house", 3.5, 0, -4.3, -0.75); idle(Q, lt); arm(Q, 0, -1.25); arm(Q, 1, -1.25); plates.held = Q; };
S(c("every", 1) - 0.25, "house", "morning", 50, C("house", [2.4, 7.0, 9.6], [2.0, 4.6, -4], [2.3, 6.8, 9.0], [1.9, 4.6, -4]), (lt) => {
  bring(ruby, sam, lt); const u = eout(seg(lt, 0, 1.1)); sam.root.position.x = 300 + lerp(6.2, 3.5, u); sam.root.position.z = lerp(-5.6, -4.3, u); if (u < 0.98) { const a = Math.sin(lt * 9) * 0.45; sam.legs[0].rotation.x = a; sam.legs[1].rotation.x = -a; }
  grow(ruby, "red", 1, lt); grow(sam, "blue", 1, lt); ruby.face({ eyes: "closed", mouth: "smile" }); sam.face({ eyes: "happy", mouth: "smile" });
});
S(c("brought") - 0.15, "house", "morning", 42, C("house", [2.6, 7.0, 6.6], [1.7, 4.0, -4], [2.5, 6.6, 5.6], [1.8, 3.9, -4]), (lt) => {
  bring(ruby, sam, lt); grow(ruby, "red", 1, lt); grow(sam, "blue", 1, lt); ruby.face({ eyes: "sparkle", mouth: "grin", look: [0.7, 0.3] }); sam.face({ eyes: "happy", mouth: "smile" }); 
});
S(c("still", 1) - 0.12, "house", "morning", 42, FF(sam, { d: 5.4, d1: 5.0, yaw: 0.35, dy: 1.2, ly: 0.75 }), (lt) => {
  bring(ruby, sam, lt); grow(ruby, "red", 1, lt); grow(sam, "blue", 1, lt); ruby.face({ eyes: "happy", mouth: "smile", blush: true }); talk(sam, lt, { eyes: "happy", mouth: "smile", blush: true });
  return [{ who: sam, text: "Still blooming, my love.", at: 0.08, size: 44, dy: -2.6 }];
});
const YR = C("house", [2.0, 6.8, 10.2], [1.9, 4.8, -4], [2.0, 6.7, 9.8], [1.9, 4.8, -4]);
const yr = (R, Q) => (lt) => { bring(R, Q, lt); grow(R, R === rubyOld ? "blue" : "red", 1, lt); if (Q !== samOld) grow(Q, "blue", 1, lt); else Q.extras.hat.visible = true; R.face({ eyes: "happy", mouth: "smile", blush: true }); Q.face({ eyes: "happy", mouth: "smile", blush: true }); };
S(c("one", 2) - 0.1, "house", "morning", 46, YR, yr(ruby, sam));
S(c("ten") - 0.1, "house", "morning", 46, YR, yr(ruby10, sam10));
S(c("fifty", 1) - 0.1, "house", "morning", 46, YR, yr(rubyOld, samOld));
S(c("granddaughter") - 0.25, "house", "day", 40, F(mia, { d: 4.6, d1: 4.0, yaw: -0.2, ly: 0.2 }), (lt) => {
  put(mia, "house", -8.6, 0, 1.6, 0.15, 0.78); idle(mia, lt); mia.face({ eyes: "sparkle", mouth: "grin", blush: true }); arm(mia, 0, -1.35, 0, 0.42); arm(mia, 1, -1.35, 0, -0.42);
});
const cuddle = (lt) => { put(samOld, "house", -1.3, 0, 7.0, 0.35); put(rubyOld, "house", 1.3, 0, 7.0, -0.35); idle(samOld, lt, 0.5); idle(rubyOld, lt, 0.5); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.neck.rotation.y = 0.35; rubyOld.neck.rotation.y = -0.35; arm(samOld, 1, -1.0, 0, 0.1); arm(rubyOld, 0, -1.0, 0, -0.1); };
S(c("greatest") - 0.15, "house", "day", 50, C("house", [-7.4, 5.7, -5.8], [-7.6, 4.8, 6], [-7.4, 5.6, -5.2], [-7.6, 4.8, 6]), (lt) => {
  cuddle(lt); for (const [q, x, r] of [[samOld, -1.35, PI - 0.35], [rubyOld, 1.35, PI + 0.35]]) { q.root.rotation.y = r; q.root.position.set(292.4 - x, 0, 6.4); } arm(samOld, 1, 0); arm(samOld, 0, 0); arm(rubyOld, 0, 0); arm(rubyOld, 1, 0); samOld.neck.rotation.y = -0.2; rubyOld.neck.rotation.y = 0.2;
  samOld.face({ eyes: "happy", mouth: "smile", blush: true }); rubyOld.face({ eyes: "happy", mouth: "smile", blush: true }); puff(V(292.4, 6.2, 5.2), lt);
});
// ===== THE HAT =====
const HATC = C("house", [-7.0, 5.8, -6.2], [-7.4, 4.5, 5], [-7.1, 5.7, -5.4], [-7.4, 4.6, 5]);
const hatSc = (lt, on) => { put(samOld, "house", -8.9, 0, 5.4, PI + 0.0); idle(samOld, lt); put(mia, "house", -6.0, 0, 5.0, PI - 0.55, 0.78); idle(mia, lt); samOld.extras.hat.visible = on; };
S(c("then", 1) - 0.1, "house", "day", 50, HATC, (lt) => {
  hatSc(lt, true); samOld.face({ eyes: "happy", mouth: "smile" }); mia.face({ eyes: "squint", mouth: "smirk", look: [0.6, -0.8] }); mia.neck.rotation.x = -0.3; arm(mia, 0, -0.6); arm(mia, 1, -0.6);
});
S(c("pulled") - 0.12, "house", "day", 50, HATC, (lt) => {
  const j = seg(lt, 0, 0.75), up = Math.sin(j * PI) * 1.9, got = lt > 0.36; hatSc(lt, !got); mia.root.position.y = up; mia.root.position.x -= Math.sin(j * PI) * 0.5; mia.root.rotation.y = PI - 0.8; mia.extras.hat.visible = got; arm(mia, 1, -2.9, 0, 0.1); arm(mia, 0, -0.8, 0, -0.4); mia.face({ eyes: "happy", mouth: "laugh" }); samOld.face({ eyes: "wide", mouth: "o", brows: "up" });
});
S(c("no", 1) - 0.1, "house", "day", 40, F(samOld, { d: 4.2, d1: 3.6, yaw: 0.1, dy: 1.3, ly: 0.5 }), (lt) => {
  hatSc(lt, false); samOld.face({ eyes: "wide", mouth: "wobble", brows: "sad", look: [-0.4, -0.6] }); mia.face({ eyes: "wide", mouth: "o" }); mia.extras.hat.visible = true; arm(mia, 1, -0.9);
});
S(c("even") - 0.12, "house", "day", 40, F(mia, { d: 4.2, d1: 3.7, yaw: 0.35, ly: 0.2 }), (lt) => {
  hatSc(lt, false); mia.extras.hat.visible = true; arm(mia, 1, -0.75, 0, 0.25); arm(mia, 0, -0.5); mia.neck.rotation.x = -0.2; mia.face({ eyes: "wide", mouth: "o", brows: "up", look: [0, -0.4] });
});
S(c("you", 2) - 0.12, "house", "day", 40, F(mia, { d: 4.2, d1: 3.6, yaw: 0.42, ly: 0.2 }), (lt) => {
  hatSc(lt, false); mia.extras.hat.visible = true; arm(mia, 1, -1.0, 0, 0.3); arm(mia, 0, -1.7 + Math.sin(lt * 9) * 0.15, 0, 0.1); talk(mia, lt, { eyes: "open", mouth: "frown", brows: "angry", tears: 0.35 }, "open");
  return [{ who: mia, text: "You don't love Grandma anymore!", at: 0.08, size: 40 }];
});
S(c("yelled") - 0.25, "house", "day", 40, F(samOld, { d: 4.0, d1: 3.7, yaw: -0.15, ly: 0.2 }), (lt) => { hatSc(lt, false); samOld.face({ eyes: "sad", mouth: "frown", look: [0, 0.4] }); samOld.neck.rotation.x = 0.12; mia.face({ eyes: "sad", mouth: "frown" }); mia.extras.hat.visible = true; });
S(c("put") - 0.2, "house", "day", 42, F(samOld, { d: 4.6, d1: 4.2, yaw: 0.2, ly: 0.35 }), (lt) => {
  const k = eio(seg(lt, 0.1, 0.55)); hatSc(lt, true); samOld.extras.hat.position.y = lerp(2.3, 1.16, k); arm(samOld, 0, -2.75, 0, -0.35 * 0); arm(samOld, 1, -2.75, 0, 0); samOld.face({ eyes: "closed", mouth: "frown", brows: "sad" }); mia.root.visible = false;
});
S(c("please") - 0.1, "house", "day", 38, F(samOld, { d: 4.8, d1: 4.2, yaw: -0.2, ly: 0.55 }), (lt) => {
  hatSc(lt, true); samOld.neck.rotation.x = 0.1; talk(samOld, lt, { eyes: "sad", mouth: "frown", tears: 0.3, look: [0.3, 0.3] }); mia.root.visible = false;
  return [{ who: samOld, text: "Please… don't tell her.", at: 0.08, size: 44, dy: -2.3 }];
});
S(c("don't", 2) - 0.1, "house", "day", 42, F(mia, { d: 4.0, d1: 3.7, yaw: 0.4, ly: 0.2 }), (lt) => { hatSc(lt, true); mia.face({ eyes: "sad", mouth: "wobble", tears: seg(lt, 0, 0.8) }); });
S(c("cried") - 0.3, "mia", "night", 46, C("mia", [0.6, 8.2, 5.4], [-3.8, 7.3, -4.2], [0.0, 8.0, 4.4], [-3.8, 7.3, -4.2]), (lt) => {
  put(mia, "mia", -4, REF.mattress + 0.47 * 0.78 - 2 * 0.78 + 0.1, -4.6, 0.35, 0.78); mia.legs[0].rotation.x = mia.legs[1].rotation.x = -PI / 2; mia.neck.rotation.x = 0.2 + Math.sin(lt * 9) * 0.04; arm(mia, 0, -1.3, 0, 0.42); arm(mia, 1, -1.3, 0, -0.42); mia.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.6 + 0.4 * Math.abs(Math.sin(lt * 2.5)) });
  return [{ who: mia, text: "*sniff*", at: 0.35, size: 44 }];
});
S(c("grandma's") - 0.12, "house", "day", 40, FF(rubyOld, { yaw: 0.25, yaw1: 0.05 }), (lt) => { sitOn(rubyOld, REF.chairMom, 0); idle(rubyOld, lt); grow(rubyOld, "blue", 1, lt, 1.1); rubyOld.face({ eyes: "happy", mouth: "smile", blush: true }); arm(rubyOld, 0, -0.95); arm(rubyOld, 1, -0.95); });
S(c("how") - 0.1, "mia", "night", 42, (u) => ({ pos: V(697.0, 7.9, lerp(4.0, 3.0, u)), look: V(696, 6.6, -4.6) }), (lt) => {
  put(mia, "mia", -4, REF.mattress + 0.47 * 0.78 - 2 * 0.78 + 0.1, -4.6, 0.1, 0.78); idle(mia, lt); mia.hips.position.y = 2; mia.legs[0].rotation.x = mia.legs[1].rotation.x = -PI / 2; arm(mia, 0, -0.7, 0, 0.1); arm(mia, 1, -0.7, 0, -0.1); mia.face({ eyes: "sad", mouth: "frown", tears: 0.8, look: [0, 0.3] });
});
// ===== SNIP =====
S(c("night", 1) - 0.35, "mia", "night", 42, C("mia", [-2.6, 10.6, -0.6], [-4, 4.6, -6.7], [-2.8, 10.2, -1.0], [-4, 4.6, -6.7]), (lt) => {
  put(mia, "mia", -4, REF.mattress + 0.55, -1.8, 0, 0.78); mia.root.rotation.set(-PI / 2, 0, 0); const o = lt > 0.75; mia.face({ eyes: o ? "wide" : "closed", mouth: o ? "o" : "flat", brows: o ? "up" : "none", look: o ? [0.8, 0] : [0, 0] });
});
S(c("snip") - 0.12, "bath", "night", 48, C("bath", [4.2, 5.8, 10.0], [-0.6, 5.0, -3], [3.8, 5.6, 9.5], [-0.8, 5.0, -3.5]), (lt) => {
  put(mia, "bath", 2.9 - lt * 0.2, 0, 6.2 - lt * 0.6, PI + 0.35, 0.78); walk(mia, lt, 0.5); mia.face({ eyes: "open", mouth: "o" });
  put(samOld, "bath", -1.5, 0, -6.2, PI); samOld.extras.sc.visible = true; arm(samOld, 1, -2.2, 0, -0.3); grow(samOld, "blue", 1, lt);
  return [{ at: 0.05, pos: V(401.0, 7.2, -4), text: "*snip*", size: 60 }];
});
S(c("bathroom") - 0.05, "bath", "night", 42, F(mia, { d: 4.3, d1: 3.8, yaw: -0.25, ly: 0.2 }), (lt) => { put(mia, "bath", 1.0, 0, 3.2, PI - 0.2, 0.78); mia.root.rotation.y = 0.5; mia.neck.rotation.y = 0.3; idle(mia, lt); mia.face({ eyes: "wide", mouth: "flat", look: [0.8, 0] }); });
const mir = (lt, o = {}) => { put(samOld, "bath", -1.5, 0, -6.2, PI); idle(samOld, lt, 0.4); samOld.extras.sc.visible = true; };
S(c("grandpa", 1) - 0.12, "bath", "night", 46, (u) => ({ pos: V(402.0, 6.4, 5.4).lerp(V(401.6, 6.2, 4.2), u), look: V(398.7, 5.5, -7) }), (lt) => {
  put(mia, "bath", 0.6, 0, 1.4, PI - 0.1, 0.78); mia.face({ eyes: "wide", mouth: "o" }); mir(lt); grow(samOld, "blue", 1, lt); arm(samOld, 1, -1.9, 0, -0.1); samOld.face({ eyes: "sad", mouth: "flat" });
});
S(c("holding") - 0.12, "bath", "night", 40, (u) => ({ pos: V(401.2, 8.0, -1.6).lerp(V(401.0, 7.9, -2.2), u), look: V(398.9, 6.3, -9.9) }), (lt) => { mir(lt); grow(samOld, "blue", 1, lt); arm(samOld, 1, -2.2, 0, 0.05); samOld.extras.sc.userData.open(0.5 + 0.5 * Math.sin(lt * 10)); samOld.face({ eyes: "sad", mouth: "flat", look: [0, 0.2] }); });
S(c("head", 2) - 0.25, "bath", "night", 62, F(samOld, { d: 3.5, d1: 3.4, yaw: -0.55, yaw1: -0.4, dy: 0.3, ly: 0.95, k: 1 }), (lt) => { mir(lt); grow(samOld, "blue", 1, lt, 1.1); arm(samOld, 1, -0.4); samOld.face({ eyes: "sad", mouth: "smile", brows: "sad", look: [0, -0.8] }); });
S(c("brand") - 0.12, "bath", "night", 34, (u) => { const p = topOf(samOld); return { pos: p.clone().add(V(lerp(1.3, 0.8, u), 0.2, -3.0)), look: p.add(V(0, 0.15, 0)) }; }, (lt) => { mir(lt); grow(samOld, "blue", 1, lt, 1.1); samOld.face({ eyes: "sad", mouth: "smile" }); });
S(c("closed") - 0.12, "bath", "night", 62, F(samOld, { d: 3.5, d1: 3.4, yaw: -0.4, dy: 0.3, ly: 0.95, k: 1 }), (lt) => { mir(lt); grow(samOld, "blue", 1, lt, 1.1); arm(samOld, 1, lerp(-1.2, -2.75, eio(seg(lt, 0.1, 0.8))), 0, -0.42); samOld.extras.sc.userData.open(1); samOld.face({ eyes: "closed", mouth: "frown", brows: "sad" }); });
S(c("cut", 1) - 0.1, "bath", "night", 62, F(samOld, { d: 3.4, d1: 3.4, yaw: -0.4, dy: 0.3, ly: 0.95, k: 1 }), (lt) => {
  mir(lt); const k = seg(lt, 0.08, 0.5); samOld.extras.sc.userData.open(lt < 0.08 ? 1 : 0); grow(samOld, "blue", 1, 0, 1.1); const f = samOld.extras.blue; if (k > 0) { samOld.extras.stub.visible = true; f.position.y = 1.44 - k * k * 2.2 + k * 0.5; f.position.x = -k * 0.9; f.rotation.z = k * 1.8; if (k >= 1) f.visible = false; } arm(samOld, 1, -2.75, 0, -0.42); samOld.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: seg(lt, 0.1, 0.4) });
});
S(c("then", 2) - 0.08, "bath", "night", 46, C("bath", [6.8, 5.6, 6.4], [-1.0, 4.0, 5.8], [6.0, 5.5, 6.4], [-2.4, 4.0, 5.8]), (lt) => {
  put(samOld, "bath", 0.6 - lt * 1.3, 0, 5.4, PI / 2 + 0.0); samOld.root.position.x = 400 - 4.6 + lt * 1.7; walk(samOld, lt, 0.7); samOld.extras.stub.visible = true; samOld.extras.hf.visible = true; arm(samOld, 0, -1.0, 0, -0.1); samOld.face({ eyes: "open", mouth: "flat", brows: "sad", look: [Math.sin(lt * 5), 0] });
});
const sleep = (blue, lt) => { put(rubyOld, "bed", -2.1, REF.mattress2 + 0.5, -1.35, 0); rubyOld.root.rotation.set(-PI / 2, 0, 0); rubyOld.face({ eyes: "closed", mouth: "smile" }); if (blue) { grow(rubyOld, "blue", blue, 0); const f = rubyOld.extras.blue; f.position.set(0.3, 1.3, 0.35); f.rotation.x = 1.15; } };
S(c("grandma", 2) - 0.12, "bed", "night", 46, C("bed", [1.8, 9.8, 2.2], [-1.9, 5.4, -6.4], [1.3, 9.4, 1.4], [-1.9, 5.4, -6.4]), (lt) => { sleep(0, lt); return [{ who: rubyOld, text: "zzz", at: 0.1, size: 48 }]; });
S(c("bare") - 0.6, "bed", "night", 38, (u) => ({ pos: V(498.9, lerp(9.0, 8.4, u), -3.0), look: V(497.9, REF.mattress2 + 0.7, -6.1) }), (lt) => sleep(0, lt) || []);
S(c("grandma", 3) - 0.1, "bed", "night", 40, F(mia, { d: 4.2, d1: 3.7, yaw: 0.2, ly: 0.2 }), (lt) => { sleep(0, lt); put(mia, "bed", 5.0, 0, 6.2, PI + 0.55, 0.78); idle(mia, lt); mia.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: seg(lt, 0.3, 0.8) * 0.6 }); arm(mia, 0, -1.35, 0, 0.42); arm(mia, 1, -1.35, 0, -0.42); });
S(c("memories") - 0.35, "bed", "night", 54, C("bed", [-0.9, 6.4, -1.4], [8.9, 6.4, -1.4], [0.4, 6.4, -1.4], [8.9, 6.4, -1.4]), (lt, d) => { photos.k = lt / (d - 0.1); });
S(c("when") - 0.12, "house", "day", 40, FF(rubyOld, { yaw: -0.25, yaw1: -0.1 }), (lt) => {
  sitOn(rubyOld, REF.chairMom, 0); arm(rubyOld, 0, -0.95); arm(rubyOld, 1, -0.95); idle(rubyOld, lt, 0.6); rubyOld.face({ eyes: "open", mouth: "flat", brows: "sad", look: [0.6, -0.5] }); grow(rubyOld, "red", 1, lt, 1.1); wilt(rubyOld, seg(lt, 0.5, 1.4) * 0.45);
});
S(c("your", 3) - 0.1, "house", "day", 36, (u) => { const p = topOf(rubyOld); return { pos: p.clone().add(V(0.9, 0.3, lerp(6.4, 5.8, u))), look: p.add(V(0.2, 0.1, 0)) }; }, (lt) => { sitOn(rubyOld, REF.chairMom, 0); arm(rubyOld, 0, -0.95); arm(rubyOld, 1, -0.95); rubyOld.face({ eyes: "sad", mouth: "flat" }); grow(rubyOld, "red", 1, 0, 1.1); wilt(rubyOld, 0.45 + seg(lt, 0, 1.0) * 0.55); const b = topOf(rubyOld); petals.forEach((p, i) => { const k = lt - 0.25 - i * 0.1; if (k <= 0) return; p.visible = true; p.position.set(b.x + 0.55 + Math.sin(k * 5 + i) * 0.35, b.y + 0.2 - k * 1.5, b.z + 0.6 + (i % 3) * 0.1); p.rotation.set(k * 3, i, k * 2 + i); }); });
S(c("every", 2) - 0.2, "bath", "night", 46, C("bath", [-7.2, 5.8, 9.4], [-0.4, 4.5, 4.0], [-7.6, 5.7, 9.4], [-1.6, 4.5, 4.0]), (lt) => {
  put(samOld, "bath", 0.8 - lt * 1.2, 0, 4.6, -PI / 2 + 0.45); walk(samOld, lt, 0.6); samOld.extras.stub.visible = true; samOld.extras.hf.visible = true; arm(samOld, 0, -1.0, 0, -0.15); samOld.face({ eyes: "sad", mouth: "smile", tears: 0.3 });
});
S(c("three") - 0.12, "bath", "night", 40, (u) => ({ pos: V(400.9, 8.0, lerp(-1.6, -2.2, u)), look: V(398.8, 6.3, -9.9) }), (lt) => { // three years of the same gesture, sped up
  mir(lt); const p = (lt * 2.4) % 1; samOld.extras.sc.userData.open(p < 0.5 ? 1 : 0); arm(samOld, 1, -2.7, 0, -0.42); if (p < 0.55) grow(samOld, "blue", seg(p, 0, 0.25), 0, 1.1); else samOld.extras.stub.visible = true; samOld.face({ eyes: "closed", mouth: "frown", brows: "sad", tears: 0.4 });
});
S(c("cut", 2) - 0.25, "bath", "night", 42, F(samOld, { d: 5.4, d1: 5.0, yaw: -0.1, yaw1: -0.05, ly: 0.2, dy: 0.2 }), (lt) => { put(samOld, "bath", -3.4, 0, 5.2, PI / 2); idle(samOld, lt, 0.5); samOld.extras.stub.visible = true; samOld.extras.hf.visible = true; arm(samOld, 0, -1.3, 0, 0.3); samOld.neck.rotation.set(0.1, -0.1, 0); samOld.face({ eyes: "sad", mouth: "smile", tears: 0.8, look: [-0.5, 0.4] }); });
S(c("placed") - 0.2, "bed", "night", 48, C("bed", [-4.0, 9.8, 3.2], [-0.5, 5.3, -6], [-3.8, 9.4, 2.4], [-0.6, 5.3, -6]), (lt) => {
  const k = seg(lt, 0.55, 0.3); sleep(k, lt); put(samOld, "bed", 1.0, 0, -5.4, -PI / 2 + 0.1); samOld.neck.rotation.x = 0.3; samOld.extras.stub.visible = true; samOld.extras.hf.visible = k <= 0; arm(samOld, 0, -1.35 + 0.2 * eio(seg(lt, 0, 0.5)), 0, 0); arm(samOld, 1, -0.9); samOld.face({ eyes: "closed", mouth: "smile", tears: 0.6 });
});
S(c("never") - 0.55, "bed", "morning", 42, (u) => ({ pos: V(lerp(499.8, 499.4, u), 8.6, 3.4), look: V(497.9, 7.5, -5.2) }), (lt) => {
  put(rubyOld, "bed", -2.1, REF.mattress2 + 0.47 - 2 + 0.05, -5.1, 0.1); rubyOld.legs[0].rotation.x = rubyOld.legs[1].rotation.x = -PI / 2; idle(rubyOld, lt); rubyOld.hips.position.y = 2; grow(rubyOld, "blue", 1, lt, 1.1); const s = seg(lt, 0, 0.7); rubyOld.face({ eyes: s < 0.4 ? "closed" : "happy", mouth: "smile", blush: true }); arm(rubyOld, 0, lerp(-2.7, -0.7, s), 0, -0.3); arm(rubyOld, 1, lerp(-2.7, -0.7, s), 0, 0.3);
});
// ===== THE NEXT MORNING =====
const brk = (lt) => { sitOn(rubyOld, REF.chairMom, 0); sitOn(samOld, REF.chairLily, PI); for (const q of [rubyOld, samOld]) { idle(q, lt, 0.6); q.hips.position.y = 2; arm(q, 0, -0.95); arm(q, 1, -0.95); } samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); };
S(c("next") - 0.15, "house", "morning", 74, C("house", [-14.0, 6.9, -0.8], [0, 4.7, 0], [-13.2, 6.7, -0.7], [0, 4.7, 0]), (lt) => { brk(lt); rubyOld.face({ eyes: "open", mouth: "flat" }); samOld.face({ eyes: "happy", mouth: "smile" }); });
S(c("looked") - 0.1, "house", "morning", 40, FF(rubyOld, { yaw: 0.15, yaw1: 0 }), (lt) => { brk(lt); const k = lt > 0.8; rubyOld.face({ eyes: "open", mouth: k ? "smile" : "flat", brows: k ? "none" : "up" }); rubyOld.neck.rotation.z = k ? 0.08 : 0; samOld.face({ eyes: "happy", mouth: "smile" }); });
S(c("i'm") - 0.1, "house", "morning", 42, FF(rubyOld, { d: 4.6, d1: 4.3, yaw: -0.2 }), (lt) => { brk(lt); talk(rubyOld, lt, { eyes: "open", mouth: "smile", brows: "sad" }); return [{ who: rubyOld, text: "I'm sorry, sir. Do I know you?", at: 0.08, size: 42, dy: -2.6 }]; });
S(c("sam's") - 0.75, "house", "morning", 38, F(samOld, { d: 4.8, d1: 4.1, yaw: 0.1, ly: 0.55 }), (lt) => { brk(lt); const k = seg(lt, 0.7, 0.9); samOld.face({ eyes: "sad", mouth: k > 0.3 ? "wobble" : "flat", brows: "sad", tears: k }); rubyOld.face({ eyes: "open", mouth: "smile" }); });
S(c("took") - 0.25, "house", "morning", 50, C("house", [-7.4, 5.6, -5.8], [-7.6, 4.6, 6], [-7.4, 5.5, -5.2], [-7.6, 4.6, 6]), (lt) => { cuddle(lt); for (const [q, x, r] of [[samOld, 1.8, PI + 0.6], [rubyOld, -1.8, PI - 0.6]]) { q.root.rotation.y = r; q.root.position.set(292.4 + x, 0, 6.2); q.neck.rotation.set(0, 0, 0); } arm(samOld, 1, -1.25, 0, 0.15); arm(samOld, 0, 0); arm(rubyOld, 0, -1.25, 0, -0.15); samOld.face({ eyes: "happy", mouth: "smile", tears: 0.8 }); rubyOld.face({ eyes: "open", mouth: "smile", look: [-0.5, 0] }); });
S(c("walked") - 0.12, "street", "rain", 46, C("street", [-7.6, 5.2, 15.4], [-8.6, 4.6, 2], [-5.0, 5.2, 16.8], [-6.2, 4.6, 2]), (lt) => {
  wet(); const x = -9.8 + lt * 2.2; put(samOld, "street", x, 0.3, 2.9, PI / 2 - 0.5); put(rubyOld, "street", x + 2.9, 0.3, 1.5, PI / 2 - 0.5); walk(samOld, lt, 0.8); walk(rubyOld, lt + 0.3, 0.8); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.face({ eyes: "happy", mouth: "smile", tears: 0.4 }); rubyOld.face({ eyes: "open", mouth: "smile" });
});
S(c("it", 5) - 0.1, "street", "rain", 46, C("street", [0.4, 6.4, 20], [-0.4, 5.0, 1], [0.3, 6.2, 18.8], [-0.4, 5.0, 1]), (lt) => { wet(); put(samOld, "street", -1.75, 0.3, 1.9, 0.75); put(rubyOld, "street", 1.75, 0.3, 1.9, -0.75); idle(samOld, lt); idle(rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.face({ eyes: "sad", mouth: "smile" }); rubyOld.face({ eyes: "closed", mouth: "wobble" }); });
S(c("opened") - 0.15, "street", "rain", 46, F(samOld, { d: 6.8, d1: 6.4, yaw: -0.6, ly: 1.5 }), (lt) => { const k = eout(seg(lt, 0.1, 0.35)); duo(samOld, rubyOld, lt, { open: k }); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.face({ eyes: "happy", mouth: "smile" }); rubyOld.face({ eyes: "wide", mouth: "o" }); });
S(c("held", 2) - 0.1, "street", "rain", 44, DUO, (lt) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.face({ eyes: "open", mouth: "smile", look: [0.7, 0], blush: true }); rubyOld.face({ eyes: "wide", mouth: "o", look: [-0.7, 0] }); });
S(c("getting") - 0.2, "street", "rain", 42, FF(rubyOld, { yaw: 0.45 }), (lt) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); talk(rubyOld, lt, { eyes: "happy", mouth: "smile", blush: true }, "laugh"); samOld.face({ eyes: "happy", mouth: "smile" }); return [{ who: rubyOld, text: "You're getting all wet!", at: 0.05, size: 44, dy: -2.6 }]; });
S(c("laughed") - 0.12, "street", "rain", 42, F(samOld, { d: 4.9, d1: 4.6, yaw: -0.35, ly: 0.6 }), (lt) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); samOld.face({ eyes: "sad", mouth: "smile", tears: 0.7, look: [0.5, 0] }); rubyOld.face({ eyes: "happy", mouth: "laugh", blush: true }); });
const RT = (o) => (u) => { const p = topOf(rubyOld); return { pos: p.clone().add(V(0.5, 0.15, lerp(o[0], o[1], u))), look: p.add(V(0.15, -0.15, 0)) }; };
S(c("pop", 3) - 0.18, "street", "rain", 40, RT([6.6, 6.0]), (lt) => { duo(samOld, rubyOld, lt); grow(rubyOld, "blue", 1, lt); grow(rubyOld, "red2", seg(lt, 0.15, 0.4), lt, 0.62); rubyOld.face({ eyes: "wide", mouth: "o", blush: true, look: [0.2, -0.9] }); });
S(c("tiny") - 0.1, "street", "rain", 40, FF(rubyOld, { yaw: 0.35, yaw1: 0.45 }), (lt) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); grow(rubyOld, "red2", 1, lt, 0.62 + lt * 0.05); rubyOld.face({ eyes: "sparkle", mouth: "smile", blush: true }); samOld.face({ eyes: "wide", mouth: "o" }); });
S(c("not", 2) - 0.1, "street", "rain", 34, RT([5.0, 4.0]), (lt) => { duo(samOld, rubyOld, lt); grow(rubyOld, "blue", 1, lt); grow(rubyOld, "red2", 1, lt, 0.7 + seg(lt, 0.6, 0.3) * 0.3); rubyOld.face({ eyes: "sparkle", mouth: "smile", blush: true }); });
S(c("forgotten") - 0.35, "street", "rain", 40, F(samOld, { d: 4.9, d1: 4.3, yaw: -0.3, ly: 0.55 }), (lt) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; samOld.face({ eyes: "happy", mouth: "wobble", tears: 1, blush: true }); grow(rubyOld, "blue", 1, lt); grow(rubyOld, "red2", 1, lt); rubyOld.face({ eyes: "sparkle", mouth: "smile", blush: true }); });
S(c("house", 2) - 0.25, "street", "rain", 46, C("street", [8.4, 6.2, 11], [8, 5.6, -9], [8.4, 6.0, 9.8], [8, 5.6, -9]), () => { wet(); });
S(c("fifty", 2) - 0.12, "street", "rain", 44, DUO, (lt) => { duo(sam, ruby, lt); grow(sam, "blue", 1, lt); grow(ruby, "red", 1, lt); sam.face({ eyes: "happy", mouth: "smile", blush: true }); ruby.face({ eyes: "happy", mouth: "smile", blush: true }); });
const last = (lt, g) => { duo(samOld, rubyOld, lt); samOld.extras.hat.visible = true; grow(rubyOld, "blue", 1, lt); grow(rubyOld, "red2", 1, lt); samOld.face({ eyes: "happy", mouth: "smile", tears: 0.5, blush: true }); rubyOld.face({ eyes: "happy", mouth: "smile", blush: true }); };
S(c("she", 5) - 0.12, "street", "rain", 44, C("street", [0.2, 5.0, 16.4], [0.2, 4.7, 1.9], [0.2, 5.0, 14.8], [0.2, 4.8, 1.9]), (lt) => last(lt));
S(c("all", 3) - 0.12, "street", "rain", 46, C("street", [0.2, 5.2, 15.2], [0.2, 5.0, 1.9], [0.3, 6.0, 19], [0.1, 5.3, 1.7]), (lt) => {
  last(lt); const k = seg(lt, 0.15, 0.4); grow(samOld, "blue", k, lt); samOld.extras.hat.position.y = 1.16 + eout(k) * 1.6; samOld.extras.hat.rotation.z = eout(k) * 0.25; puff(V(0, 5.6, 2.6), lt - 0.15);
});
SH.sort((a, b) => a.t - b.t); window.__SH = SH.map((s) => s.t);
function wilt(ch, k) { const f = ch.extras.red; f.rotation.z = -k * 0.75; f.rotation.x = 0; const b = f.userData.bloom; b.rotation.x = k * 0.9; b.scale.setScalar(1 - k * 0.35); const dead = new THREE.Color("#7d6350"); for (const m of b.userData.mats) { m.color.copy(b.userData.col).lerp(dead, k); m.emissive.copy(b.userData.col).multiplyScalar(1 - k); } }
// ---------------- captions + bubbles ----------------
const groups = [];
{
  let cur = [];
  const flush = () => { if (cur.length) groups.push({ s: cur[0].s, text: cur.map((w) => w.t).join(" ") }); cur = []; };
  for (const w of W) {
    const raw = w.w.trim(), clean = raw.replace(/[.,!?;:"]/g, ""), low = clean.toLowerCase();
    // KEEP_CASE: proper names (and "I" in English) keep a capital, every other word is lowercase
    const t = KEEP_CASE.has(low) ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : low;
    cur.push({ s: w.s, t }); if (/[.,!?;:]$/.test(raw) || cur.length >= 3) flush();
  }
  flush();
}
const capEl = document.getElementById("cap");
function caption(t) { let g = null; for (const x of groups) { if (x.s - 0.02 <= t) g = x; else break; } capEl.textContent = g ? g.text : ""; }
const bubLayer = document.getElementById("bubbles"), BUBS = [];
function bubbleEl(i) { if (!BUBS[i]) { const d = document.createElement("div"); d.className = "bub"; d.innerHTML = '<div class="b"></div><div class="tail"></div>'; bubLayer.appendChild(d); BUBS[i] = d; } return BUBS[i]; }
const tmpV = new THREE.Vector3();
function project(p) { tmpV.copy(p).project(camera); return [(tmpV.x * 0.5 + 0.5) * 1080, (-tmpV.y * 0.5 + 0.5) * 1920]; }
// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return;
  t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t;
  for (const k in SETS) SETS[k].visible = k === sh.set;
  for (const ch of CH) { ch.reset(); ch.root.visible = false; }
  plates.held = null; photos.k = 0; post = []; cover = null; raining = false; umb.visible = false; REF.sold.visible = false; REF.plateC.visible = false;
  for (const h of hearts) h.visible = false; for (const p of petals) p.visible = false;
  for (const ch of CH) { if (ch.extras.hat && ch === samOld) { ch.extras.hat.position.y = 1.16; ch.extras.hat.rotation.z = 0; } for (const n of ["red", "blue", "fl"]) if (ch.extras[n]) ch.extras[n].position.set(0, 1.44, 0.08); ch.hips.position.set(0, 2, 0); }
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  const T0 = REF.tableTop + 0.07;
  REF.plateA.visible = !plates.held; REF.plateA.position.set(0, T0, -1.3); REF.plateB.visible = !plates.held; REF.plateB.position.set(0, T0, 1.3);
  REF.photos.forEach((f, i) => { f.material.opacity = seg(photos.k, 0.12 + i * 0.13, 0.1); });
  const solids = SETS[sh.set].userData.solids;
  const vis = CH.filter((c) => c.root.visible);
  for (const ch of vis) { ch.root.updateMatrixWorld(true); }
  const bodyBox = (c) => [new THREE.Box3().setFromObject(c.torso), new THREE.Box3().setFromObject(c.head.children[0])];
  for (const ch of vis) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch).flatMap(bodyBox)]);
  for (const ch of vis) ch.root.updateMatrixWorld(true);
  if (plates.held) { const h0 = handW(plates.held, 0), h1 = handW(plates.held, 1); REF.plateC.visible = true; REF.plateC.position.copy(h0.add(h1).multiplyScalar(0.5)).add(V(Math.sin(plates.held.root.rotation.y) * 0.35, 0.5, Math.cos(plates.held.root.rotation.y) * 0.35)); }
  for (const f of post) f();
  const u = eio(clamp(lt / d, 0, 1));
  const cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos);
  camera.position.x += Math.sin(t * 1.3) * 0.02; camera.position.y += Math.sin(t * 1.7 + 1) * 0.018;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.updateMatrixWorld();
  drawRain(t, sh.set === "street" ? cm.look.x : 0);
  if (sh.set === "bath") renderMirror();
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.pos ? project(b.pos) : project(headC(b.who).add(V(0, (1.05 + (b.dy || 0)) * b.who.scale, 0)));
    el.querySelector(".b").textContent = b.text; el.querySelector(".b").style.fontSize = (b.size || 44) + "px";
    const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
    const w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    const x = clamp(p[0] - w / 2, 30, 1050 - w), y = clamp(p[1] - h - 30, 640, 1700);
    el.style.transform = `translate(${x}px, ${y}px) scale(${pop})`; el.style.opacity = k < 0 ? 0 : 1;
  }
  for (let j = n; j < BUBS.length; j++) BUBS[j].style.opacity = 0;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
window.__renderAt = renderAt;
(async () => {
  await buildSets();
  const H = SETS.house;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ map: cvTex(512, 288, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#24344f"); q.addColorStop(1, "#10182a"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.10)"; g.beginPath(); g.moveTo(60, 0); g.lineTo(190, 0); g.lineTo(70, h); g.lineTo(-60, h); g.fill(); }), toneMapped: false }));
  scr.position.copy(REF.tvScreenPos); scr.rotation.y = -Math.PI / 2; H.add(scr);
  mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(REF.mirrorW, REF.mirrorH), mirrorMat); mirrorMesh.position.set(-1.5, REF.mirrorY, REF.mirrorZ); SETS.bath.add(mirrorMesh);
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
