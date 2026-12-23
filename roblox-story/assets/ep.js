// EPISODE "TIME GIFT" (EN) — complete furnished rooms, R6 avatars, limb collision, real mirror, TV render target.
// Copy this file per episode: keep the renderer/mirror/TV/helpers/captions/render blocks, rewrite characters, sets and SHOTS.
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
await Promise.all(["700 50px Montserrat", "900 50px Montserrat"].map((f) => document.fonts.load(f)));
const { W, cue, DUR } = window.EP;
// ===== EPISODE SETTINGS (edit per episode) =====
// words that keep a capital letter in the captions (names, "I", "I'm" in English). lowercase, no punctuation.
const KEEP_CASE = new Set(["emma", "emma's", "noah", "i", "i'm"]);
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
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.04; key.shadow.radius = 4;Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 140 });
scene.add(key); scene.add(key.target);
// ---------------- characters ----------------
const SKIN = "#f2c8a0", GINGER = "#d9692a", HOOD = "#e0392f", GOLD = "#ffc21f";
const bolt = (g, w, h) => { g.fillStyle = "#ffe14d"; g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 5; g.beginPath(); for (const [x, y] of [[142, 74], [88, 152], [122, 152], [106, 218], [172, 132], [134, 132], [162, 74]]) g.lineTo(x, y); g.closePath(); g.stroke(); g.fill(); };
const starS = (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 24 : 56; g.lineTo(w / 2 + Math.cos(a) * r, 142 + Math.sin(a) * r); } g.fill(); };
const word = (t, col = "#fff", size = 46) => (g, w) => { g.fillStyle = col; g.font = `900 ${size}px Montserrat, sans-serif`; g.textAlign = "center"; g.fillText(t, w / 2, 150); };
const emma = makeChar({ skin: SKIN, hair: "pigtails", hairColor: GINGER, bow: "#39b7ff", lashes: true, shirtColor: "#22b3a6", sleeves: "short", pants: "#4f79c9", shoes: "#ffffff", shirt: starS, seed: 3 });
// Noah = the same red bolt hoodie at every age, so the viewer always knows it is him
const noah = makeChar({ skin: "#ecc3a0", hair: "short", hairColor: "#d5d6db", glasses: true, shirtColor: HOOD, shirt: bolt, pants: "#33456b", shoes: "#fafafa", oldHands: true, seed: 11 });
noah.faceBase = { wr: 1, browColor: "#c4c5cb", brows: "up" };
const noahM = makeChar({ skin: SKIN, hair: "short", hairColor: "#a98468", shirtColor: HOOD, shirt: bolt, pants: "#33456b", shoes: "#fafafa", seed: 11 });
noahM.faceBase = { wr: 0.55 };
const noah8 = makeChar({ skin: SKIN, hair: "spiky", hairColor: GINGER, shirtColor: HOOD, shirt: bolt, pants: "#33456b", shoes: "#fafafa", seed: 11 });
const giver = makeChar({ skin: "#eebf95", hair: "short", hairColor: "#4a2a17", shirtColor: "#3f7fe8", shirt: word("BRO", "#fff", 62), pants: "#39404f", shoes: "#e9e9e9", seed: 5 });
const trader = makeChar({ skin: "#e8b98e", hair: "spiky", hairColor: "#1d1d22", shirtColor: "#7a43d6", shirt: word("GAMER", "#7dffb0", 48), pants: "#333a48", shoes: "#d23b3b", seed: 4 });
const kid2 = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#ecc455", shirtColor: "#f58b1f", pants: "#3a5a9a", shoes: "#333", seed: 8,
  shirt: (g, w, h) => { g.lineWidth = 8; g.strokeStyle = "#222"; g.fillStyle = "#222"; g.beginPath(); g.arc(w / 2, 136, 50, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 - 18, 124, 7, 0, 7); g.arc(w / 2 + 18, 124, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, 142, 25, 0.2, Math.PI - 0.2); g.stroke(); } });
const kid3 = makeChar({ skin: "#8a5a3c", hair: "short", hairColor: "#111", shirtColor: "#46b45a", pants: "#2c2c35", shoes: "#fff", seed: 6, shirt: word("23", "#fff", 84) });
const girl4 = makeChar({ skin: "#c98f66", hair: "long", hairColor: "#2a1a14", lashes: true, shirtColor: "#ff7fb4", pants: "#6a4fb0", shoes: "#fff", seed: 9,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; const x = w / 2, y = h / 2 + 16; g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 70, y - 10, x - 40, y - 60, x, y - 25); g.bezierCurveTo(x + 40, y - 60, x + 70, y - 10, x, y + 40); g.fill(); } });
const teacher = makeChar({ skin: "#d9a57c", hair: "bun", hairColor: "#6b4a3a", lashes: true, glasses: true, shirtColor: "#4f8a55", pants: "#4a3f35", shoes: "#3a2a1a",
  shirt: (g, w, h) => { g.fillStyle = "#f5f0e0"; g.fillRect(w / 2 - 28, 0, 56, h); g.fillStyle = "#e6d98a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 40, 50 + i * 50, 6, 0, 7); g.fill(); } } });
const doctor = makeChar({ skin: "#a8714d", hair: "slick", hairColor: "#22201f", shirtColor: "#f4f7fa", pants: "#5d87a8", shoes: "#fff", seed: 2,
  shirt: (g, w, h) => { g.fillStyle = "#7fc0dd"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 92); g.lineTo(w / 2 + 44, 0); g.fill(); g.strokeStyle = "#39424d"; g.lineWidth = 9; g.beginPath(); g.moveTo(70, 0); g.quadraticCurveTo(80, 120, 128, 130); g.quadraticCurveTo(176, 120, 186, 0); g.stroke(); g.fillStyle = "#c8ced6"; g.beginPath(); g.arc(128, 142, 15, 0, 7); g.fill(); g.fillStyle = "#dfe5ea"; g.fillRect(160, 160, 62, 60); g.fillStyle = "#d33"; g.fillRect(186, 176, 10, 30); g.fillRect(176, 186, 30, 10); } });
const rich = makeChar({ skin: "#efc39b", hair: "slick", hairColor: "#3a2616", shirtColor: "#1c1c26", pants: "#1c1c26", shoes: "#0c0c0f", seed: 2,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w / 2 - 50, 0); g.lineTo(w / 2, 130); g.lineTo(w / 2 + 50, 0); g.fill(); g.fillStyle = "#f2c230"; g.beginPath(); g.moveTo(w / 2 - 14, 16); g.lineTo(w / 2 + 14, 16); g.lineTo(w / 2 + 20, 150); g.lineTo(w / 2, 174); g.lineTo(w / 2 - 20, 150); g.fill(); g.font = "900 44px Montserrat"; g.fillText("$", 44, 100); } });
const baby = makeChar({ skin: "#f7d3b4", hair: "slick", hairColor: GINGER, shirtColor: "#ffffff", pants: "#ffffff", shoes: "#ffffff", seed: 2 });
const CH = [emma, noah, noahM, noah8, giver, trader, kid2, kid3, girl4, teacher, doctor, rich, baby];
for (const ch of CH) scene.add(ch.root);
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
const extra = (ch, name, parent, o) => { parent.add(o); ch.extras[name] = o; o.visible = false; return o; };
function stache(col, k = 1) { const g = new THREE.Group(); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), sm(col, { roughness: 0.8 })); a.scale.set(1.15 * k, 0.5 * k, 0.55); a.position.set(s * 0.17 * k, 0.4, 0.64); a.rotation.set(0, s * 0.3, -s * 0.28); a.castShadow = true; g.add(a); } return g; }
extra(trader, "stache", trader.head, stache("#1d1d22", 1.1));
extra(giver, "stache", giver.head, stache("#d5d6db", 1.0));
extra(rich, "stache", rich.head, stache("#3a2616", 0.75));
const nst = stache("#d5d6db", 0.95); noah.head.add(nst);
// props held in the hand (arm local space: the hand is at y = -1.9)
{ const g = new THREE.Group(); g.position.set(0, -1.95, 0.2); const c0 = rbm(1.5, 0.62, 0.34, sm("#2a2c34"), 0.16); g.add(c0);
  for (const [x, y, col] of [[0.42, 0.12, "#e33"], [0.58, -0.02, "#3b7"], [0.42, -0.14, "#38f"], [0.27, -0.02, "#fc3"]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), sm(col)); b.position.set(x, y, 0.17); g.add(b); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), sm("#666")); st.rotation.x = Math.PI / 2; st.position.set(-0.4, 0, 0.18); g.add(st); g.rotation.x = Math.PI / 2; extra(noah, "pad", noah.arms[1], g); }
{ const g = new THREE.Group(); g.position.set(0, -2.1, 0.2); const sh = new THREE.Shape(); sh.moveTo(-0.55, 0.75); sh.quadraticCurveTo(0, 0.95, 0.55, 0.75); sh.lineTo(0, -0.75); sh.closePath();
  const sl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), sm("#ffcf4d", { roughness: 0.4 })); g.add(sl); const cr = rbm(1.25, 0.26, 0.28, sm("#c9803a"), 0.12); cr.position.set(0, 0.82, 0.06); g.add(cr);
  for (const [x, y] of [[-0.2, 0.45], [0.22, 0.4], [0, 0.02], [0.02, -0.35]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), sm("#c0301f")); p.rotation.x = Math.PI / 2; p.position.set(x, y, 0.14); g.add(p); } g.rotation.set(Math.PI / 2, 0, Math.PI); g.position.set(0, -2.05, 0.95); g.traverse((m) => { m.castShadow = true; }); extra(noah, "pizza", noah.arms[1], g); }
function signBoard() { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 10), sm("#b98250")); st.position.y = 0.6; g.add(st);
  const t = cvTex(512, 300, (c2, w, h) => { c2.fillStyle = "#fffdf0"; c2.fillRect(0, 0, w, h); c2.strokeStyle = "#ff5a5a"; c2.lineWidth = 16; c2.strokeRect(12, 12, w - 24, h - 24); c2.textAlign = "center"; c2.font = "900 110px Montserrat"; c2.fillStyle = "#2f6fe0"; c2.fillText("GO", w / 2, 128); c2.fillStyle = "#ff5a5a"; c2.fillText("EMMA!", w / 2, 240); });
  const w = sm("#fffdf0"); const b = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 0.1), [w, w, w, w, sm("#fff", { map: t }), w]); b.position.set(0, 1.7, 0.06); b.castShadow = true; g.add(b); return g; }
{ const g = signBoard(); g.position.set(0, -1.95, 0); g.rotation.x = Math.PI; g.scale.set(1, 1, 1); const h = new THREE.Group(); h.add(g); extra(noah, "sign", noah.arms[1], h); }
{ const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 12), sm("#7a4b2a")); st.position.y = -1.25; st.castShadow = true; g.add(st); const top = rbm(0.24, 0.24, 0.8, sm("#5b3522"), 0.1); top.position.z = 0.05; g.add(top); g.position.set(0, -1.75, 0.05); extra(noah, "cane", noah.arms[0], g); }
// ---- glowing life-clock on everyone's wrist (the rule of the world, always visible)
const bandM = sm("#23252c", { roughness: 0.35 }), scrM = new THREE.MeshStandardMaterial({ color: "#3a2a00", emissive: GOLD, emissiveIntensity: 1.7, roughness: 0.4 });
for (const ch of CH) for (const arm of ch.arms) { const g = new THREE.Group(); g.position.y = -1.42; const b = rbm(1.06, 0.3, 1.06, bandM, 0.06); g.add(b); for (const [x, z, ry] of [[0, 0.54, 0], [0, -0.54, Math.PI], [0.54, 0, Math.PI / 2], [-0.54, 0, -Math.PI / 2]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.17), scrM); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); } arm.add(g); (ch.bands ||= []).push(g); }

// ---------------- holograms + golden time flow ----------------
const holoCache = new Map();
function holoTex(text, col) { const k = text + col; if (!holoCache.has(k)) holoCache.set(k, cvTex(640, 200, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.font = "900 104px Montserrat, sans-serif"; const tw = Math.min(600, g.measureText(text).width + 76), x0 = (w - tw) / 2;
  g.fillStyle = "rgba(20,12,4,0.93)"; g.beginPath(); g.roundRect(x0, 24, tw, 152, 46); g.fill(); g.lineWidth = 9; g.strokeStyle = col; g.stroke();
  g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = col; g.shadowBlur = 5; g.fillText(text, w / 2, 106, 560); })); return holoCache.get(k); }
const glowT = cvTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,236,170,1)"); r.addColorStop(0.25, "rgba(255,205,90,0.6)"); r.addColorStop(1, "rgba(255,180,40,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const HOLO = [], GLOW = [], Q = { h: [], g: [], L: null };
// isLine2 = true: keeps these see-through planes out of the GTAO depth pass (no dark halo)
for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 200 / 640), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false })); m.material.color.setScalar(1.7); m.isLine2 = true; m.renderOrder = 20; m.visible = false; scene.add(m); HOLO.push(m); }
for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.isLine2 = true; m.renderOrder = 10; m.visible = false; scene.add(m); GLOW.push(m); }
const flowL = new THREE.PointLight(GOLD, 0, 16, 1.3); scene.add(flowL);
const hand = (ch, i, y = -1.6) => { ch.root.updateMatrixWorld(true); return ch.arms[i].localToWorld(new THREE.Vector3(0, y, 0)); };
// floating number above a wrist. o: { i: arm, w: width, dy, col, k: pop 0..1 }
function holo(ch, text, o = {}) { Q.h.push(() => ({ p: (o.at ? o.at() : hand(ch, o.i ?? 1)).add(V(o.dx || 0, o.dy ?? 0.95, o.dz || 0)), text, w: o.w || 2.3, col: o.col || GOLD, k: o.k ?? 1 })); }
function glow(pf, size, a = 1) { Q.g.push(() => ({ p: pf(), size, a })); }
// stream of golden light from hand (a, ia) to hand (b, ib)
function flow(a, ia, b, ib, t, pw = 1, o = {}) {
  const A = o.A || (() => hand(a, ia, -1.75)), B = o.B || (() => hand(b, ib, -1.75)), up = o.up ?? 0.9, n = o.n || 16;
  for (let j = 0; j < n; j++) { const u = (((j / n + t * 0.55) % 1) + 1) % 1; glow(() => { const p = A().lerp(B(), u); p.y += Math.sin(u * Math.PI) * up + Math.sin(t * 5 + j * 2.4) * 0.09; p.z += Math.cos(t * 4 + j * 1.7) * 0.09; return p; }, (0.34 + 0.16 * Math.sin(j * 5)) * (o.s || 1), Math.sin(u * Math.PI) * 0.95 * pw); }
  glow(A, 1.5 * (o.s || 1), 0.6 * pw); glow(B, 1.7 * (o.s || 1), 0.7 * pw);
  Q.L = () => ({ p: A().lerp(B(), 0.5).add(V(0, 0.9, 0)), k: (o.L ?? 38) * 0.42 * pw * (0.92 + 0.08 * Math.sin(t * 9)) });
}
for (const p of [...baby.arms, ...baby.legs, baby.torso]) p.visible = false;

function paperMesh() { const t = cvTex(512, 640, (g, w, h) => { g.fillStyle = "#f6ecd2"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(150,110,50,0.12)"; g.fillRect(0, h / 2 - 3, w, 6); g.fillRect(w / 2 - 3, 0, 6, h); g.fillStyle = "#5d9fc0"; g.fillRect(0, 0, w, 86); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 46px Montserrat"; g.fillText("BLOX HOSPITAL", w / 2, 60); g.fillStyle = "#2b2b2b"; g.font = "900 74px Montserrat"; g.fillText("BABY EMMA", w / 2, 210); g.font = "800 50px Montserrat"; g.fillText("TIME LEFT:", w / 2, 320); g.fillStyle = "#d50000"; g.font = "900 128px Montserrat"; g.fillText("1 DAY", w / 2, 462); g.lineWidth = 9; g.strokeStyle = "#d50000"; g.strokeRect(54, 344, w - 108, 150); g.fillStyle = "#b9ab88"; for (let i = 0; i < 3; i++) g.fillRect(70, 530 + i * 28, w - 140 - i * 60, 9); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.875), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 })); m.castShadow = true; m.visible = false; return m; }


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
    "loungeSofa", "cabinetTelevision", "televisionModern", "rugRectangle", "rugRound", "rugRounded", "lampRoundFloor", "pottedPlant", "plantSmall1", "plantSmall2", "bookcaseOpen", "bookcaseClosedWide", "coatRackStanding", "books",    "desk", "chairDesk", "chairModernCushion", "trashcan", "toilet", "bathtub", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender", "loungeChair"]);
  // ================= STREET =================
  {
    const S = addSet("street", 0);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fe0"); gr.addColorStop(0.5, "#8fd0ff"); gr.addColorStop(1, "#e8f7ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    S.add(sky); REF.streetSky = sky; REF.skyDay = sky.material.map; REF.skySun = cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#6d5aa8"); gr.addColorStop(0.28, "#d9789a"); gr.addColorStop(0.42, "#ff9d6b"); gr.addColorStop(0.52, "#ffd08a"); gr.addColorStop(1, "#ffd08a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const grassT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68be47"; g.fillRect(0, 0, w, h); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5db23f" : "#78cf55"; g.fillRect(r() * w, r() * h, 3, 7); } }, [60, 40]);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; S.add(grass);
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
      const mb = new THREE.Group(); mb.position.set(4.5, 0, 12.6); h.add(mb);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), sm("#6b4a2f")); post.position.y = 1.2; mb.add(post);
      const mbox = rbm(0.8, 0.7, 1.2, sm(["#2b6cb0", "#c0392b", "#444"][i % 3]), 0.2); mbox.position.y = 2.6; mb.add(mbox);
    }
    for (let i = 0; i < 8; i++) {
      const tx = -46 + i * 15;
      const t = new THREE.Group(); t.position.set(tx, 0, -1.6); S.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), sm("#7a5233")); tr.position.y = 2; tr.castShadow = true; t.add(tr);
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + (k % 2) * 0.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.2, 4.6 + (k % 2) * 1.2, Math.cos(k * 2.1) * 1.2); b.castShadow = true; t.add(b); }
      const lp = new THREE.Group(); lp.position.set(tx + 7, 0, 3.6); S.add(lp);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 10), sm("#2f3438", { metalness: 0.5 })); pole.position.y = 3.5; lp.add(pole);
      const hd = rbm(0.9, 0.5, 0.9, sm("#2f3438"), 0.1); hd.position.y = 7.1; lp.add(hd);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), sm("#fff7d6", { emissive: "#fff0b0", emissiveIntensity: 0.6 })); gl.position.y = 6.75; lp.add(gl);
    }
    const car = new THREE.Group(); car.position.set(14, 0, 8); S.add(car);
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
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",      openings: [{ wall: "N", at: -4.66, w: 5.2, h: 4.2, y0: 5.0, kind: "window" }, { wall: "S", at: -6, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#c9e3f2" }, { wall: "S", at: 7, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#c9e3f2" },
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
    REF.chairMom = model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 0, z: -3.7, ry: 0 });
    REF.chairLily = model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 0, z: 3.7, ry: Math.PI });
    model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 5.6, z: 0, ry: -Math.PI / 2 });
    const plateM = sm("#ffffff", { roughness: 0.25 });
    const mkPlate = () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.12, 32), plateM); p.castShadow = p.receiveShadow = true; g.add(p); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 8, 32), plateM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.07; g.add(rim);
      const egg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24), sm("#fffdf5")); egg.position.set(-0.22, 0.1, 0.05); g.add(egg); const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), sm("#ffb21e", { roughness: 0.3 })); yolk.scale.y = 0.6; yolk.position.set(-0.22, 0.15, 0.05); g.add(yolk);
      for (let k = 0; k < 2; k++) { const b = rbm(0.55, 0.08, 0.16, sm("#b5442f"), 0.04); b.position.set(0.3, 0.12, -0.15 + k * 0.25); b.rotation.y = 0.3; g.add(b); }
      const toast = rbm(0.42, 0.1, 0.42, sm("#d9a55a"), 0.06); toast.position.set(0.2, 0.14, 0.35); toast.rotation.y = 0.5; g.add(toast); return g; };
    REF.plateA = mkPlate(); REF.plateB = mkPlate(); S.add(REF.plateA); S.add(REF.plateB);
    const forkM = sm("#c9ccd1", { metalness: 0.9, roughness: 0.25 });
    for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 1.0), forkM); f.position.set(s * 1.1, REF.tableTop + 0.02, z); S.add(f); }
    for (const [x, z, col] of [[1.9, -1.0, "#7ec8e3"], [-1.9, 1.0, "#ff9fb8"]]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.7, 24), sm(col, { roughness: 0.3 })); cup.position.set(x, REF.tableTop + 0.35, z); cup.castShadow = true; S.add(cup); }
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.9, 20), sm("#e8eef7", { roughness: 0.2 })); vase.position.set(-2.4, REF.tableTop + 0.45, -0.1); vase.castShadow = true; S.add(vase);
    for (let i = 0; i < 4; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sm(["#ff6f91", "#ffd23f", "#ff8c42", "#c77dff"][i])); fl.position.set(-2.4 + Math.sin(i * 1.6) * 0.3, REF.tableTop + 1.25 + (i % 2) * 0.2, -0.1 + Math.cos(i * 1.6) * 0.3); S.add(fl); }
    const billT = cvTex(128, 160, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#bbb"; for (let i = 0; i < 8; i++) g.fillRect(14, 36 + i * 14, 100, 5); g.fillStyle = "#d32f2f"; g.font = "bold 18px sans-serif"; g.fillText("BILL", 44, 24); });
    REF.billHouse = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 1.3), sm("#fff", { map: billT })); b.position.y = i * 0.025; b.rotation.y = i * 0.3; REF.billHouse.add
(b); } REF.billHouse.position.set(-2.6, REF.tableTop + 0.02, -1.3); S.add(REF.billHouse); REF.billHouse.userData.off = true;
    pendant(S, 0, 0, 12); lamp(S, 0, 8.6, 0, "#ffd9a0", 150, 34, ["night"]);
    ceilingLight(S, -8, -6, 12); ceilingLight(S, 9, 4, 12);
    model(S, "rugRectangle", { w: 10, x: 9.5, z: 4, ry: Math.PI / 2, colors: { carpet: "#d9a6b8", carpetDarker: "#c48aa0" } });
    REF.sofa = model(S, "loungeSofa", { w: 8.5, x: 6.2, z: 4, ry: Math.PI / 2, colors: { carpet: "#4f6fae" } });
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
    { const g = new THREE.Group(); const t = cvTex(512, 320, (c2, w, h) => { const gr = c2.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#2b1a6b"); gr.addColorStop(1, "#0b7bd8"); c2.fillStyle = gr; c2.fillRect(0, 0, w, h); c2.fillStyle = "#fff"; c2.font = "900 92px Montserrat"; c2.textAlign = "center"; c2.fillText("GAME", w / 2, 130); c2.fillStyle = "#7dffb0"; c2.fillText("BOX 9", w / 2, 230); }); const e = sm("#2b1a6b"), f = sm("#fff", { map: t }); const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.7, 1), [e, e, e, e, f, f]); b.castShadow = true; g.add(b); g.visible = false; S.add(g); REF.console = g; }
  }
  // ================= CLASSROOM =================
  {
    const S = addSet("class", 100);
    const floorM = new THREE.MeshStandardMaterial({ map: tiles("#e9e2d3", "#dcd3c0", 6, "#cfc6b3", [6, 5]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#d6ecd9", [1, 1]), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#9fc9a8", [1, 1]), roughness: 0.8 });
    room(S, { cx: 0, cz: 0, w: 28, d: 24, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.6, trim: "#ffffff",      openings: [{ wall: "W", at: -6, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 1.5, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 9, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" },
        { wall: "E", at: 8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#c8a46e" }] });
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Homework due TODAY!", 110, 140); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 140, 280); g.fillText("Show & Tell: Friday", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.82); S.add(board);
    const bf = rbm(14.6, 5.6, 0.2, sm("#8a6a45"), 0.05); bf.position.set(0, 6.6, -11.97); S.add(bf);
    const tray = rbm(14, 0.2, 0.5, sm("#8a6a45"), 0.04); tray.position.set(0, 3.85, -11.75); S.add(tray);
    for (let i = 0; i < 4; i++) { const chk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), sm(["#fff", "#ffe066", "#ff9fb8", "#9fd8ff"][i])); chk.rotation.z = Math.PI / 2; chk.position.set(-4 + i * 0.8, 4.02, -11.7); S.add(chk); }
    const tdesk = model(S, "desk", { w: 7, x: 0, z: -7, ry: Math.PI, solid: true }); REF.tdeskTop = topAt(tdesk, 100, -7);
    model(S, "chairDesk", { h: 5, x: 0, z: -9.6 });
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), sm("#e53935", { roughness: 0.3 })); apple.position.set(1.7, REF.tdeskTop + 0.32, -6.8); S.add(apple);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), sm("#5d4037")); stem.position.set(1.7, REF.tdeskTop + 0.7, -6.8); S.add(stem);
    model(S, "books", { w: 1.5, x: 2.9, y: REF.tdeskTop, z: -7 });
    const globe = new THREE.Group(); globe.position.set(-2.9, REF.tdeskTop, -7.2); S.add(globe);
    const gs = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), sm("#3f8fd8", { map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#3f8fd8"; g.fillRect(0, 0, w, h); g.fillStyle = "#5bbf5b"; for (const [x, y, rx, ry] of [[50, 50, 30, 22], [120, 60, 22, 30], [190, 45, 34, 18], [200, 95, 14, 10]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }) })); gs.position.y = 0.95; globe.add(gs);
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.15, 16), sm("#8a6a45")); gb.position.y = 0.08; globe.add(gb);
    const ga = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), sm("#c9a86a", { metalness: 0.6 })); ga.position.y = 0.35; globe.add(ga);
    lamp(S, 0, 8.5, -3, "#fff0d8", 30, 26, ["morning"]);
     REF.studentChairs = [];
    for (const z of [0.5, 6.5]) for (const x of [-8, 0, 8]) {
      (REF.studentDesks ||= []).push(model(S, "desk", { h: 2.7, sx: 0.8, x, z, ry: Math.PI, solid: true }));
      REF.studentChairs.push(model(S, "chairModernCushion", { h: 4.0, sx: 1.4, sz: 1.4, x, z: z + 2.6, ry: Math.PI, colors: { carpetBlue: "#3a6fd6" } }));
    }
    model(S, "bookcaseOpen", { h: 7.5, x: 13.6 - 1.1, z: -6, ry: -Math.PI / 2 });
    model(S, "bookcaseOpen", { h: 7.5, x: 13.6 - 1.1, z: -1.5, ry: -Math.PI / 2 });
    model(S, "pottedPlant", { h: 5, x: -12.8, z: -10.8 });
    model(S, "trashcan", { h: 2.6, x: 5.6, z: -10.8 });
    model(S, "rugRectangle", { w: 9, x: -8, z: -6.5, colors: { carpet: "#f2c14e", carpetDarker: "#e0a93a" } });
    ceilingLight(S, -7, -4, 12); ceilingLight(S, 7, -4, 12); ceilingLight(S, -7, 6, 12); ceilingLight(S, 7, 6, 12);    for (const [x, col, t] of [[-11, "#ff8a80", "READ!"], [11, "#82b1ff", "MATH"]]) picture(S, x, 7.4, -11.95, 0, 3, 2.2, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 54px sans-serif"; g.textAlign = "center"; g.fillText(t, w / 2, h / 2 + 18); }, "#ffffff");
    picture(S, 0, 10.2, -11.95, 0, 1.4, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.strokeStyle = "#333"; g.lineWidth = 10; g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, 40); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 50, h / 2 + 20); g.stroke(); }, "#333");
    REF.paperC = paperMesh(); S.add(REF.paperC);
  }
  // ================= BEDROOM =================
  {
    const S = addSet("bed", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#cfeaf2", [1, 1], "dots"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#ffcf5a" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 0.72, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#39b2a8", carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, 496, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#39b2a8"; g.fillRect(0, 0, w, h); g.fillStyle = "#7fd3cb"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 0.62, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + 0.3, -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 0.6, y: 3, z: -8 + 1.0 });
    S.children[S.children.length - 1].traverse((x) => { if (x.isMesh && x.material.name === "lamp") { x.material = x.material.clone(); x.material.emissive.set("#ffc978"); x.material.emissiveIntensity = 0.75; x.castShadow = false; } });
    lamp(S, 0.6, 5, -6.6, "#ffb765", 11, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#c9b3ff", carpetDarker: "#b59cf0" } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#22a396"; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("EMMA", w / 2, h / 2 + 24); }, "#ffcf5a");
    ceilingLight(S, 0, 0, 12);
    REF.paper = paperMesh(); S.add(REF.paper);
  }
  // ================= SCHOOL YARD (race day) =================
  {
    const S = addSet("yard", 700);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h * 0.55); gr.addColorStop(0, "#3d8fe0"); gr.addColorStop(1, "#d3f0ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); let s = 5; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); g.fillStyle = "rgba(255,255,255,0.9)"; for (let i = 0; i < 16; i++) { const x = r() * w, y = 130 + r() * 80; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 13, y + Math.sin(k * 2) * 4, 14 + r() * 7, 8 + r() * 5, 0, 0, 7); g.fill(); } } }) }));
    S.add(sky);
    const grassT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68be47"; g.fillRect(0, 0, w, h); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5db23f" : "#78cf55"; g.fillRect(r() * w, r() * h, 3, 7); } }, [50, 40]);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(360, 260), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; S.add(grass);
    const trT = cvTex(512, 512, (g, w, h) => { g.fillStyle = "#c9553a"; g.fillRect(0, 0, w, h); let s = 3; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 3000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * w, r() * h, 3, 3); } g.fillStyle = "#fff"; for (let i = 0; i <= 5; i++) g.fillRect(0, i * (h - 9) / 5, w, 9); }, [8, 1]);
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(130, 15), new THREE.MeshStandardMaterial({ map: trT, roughness: 0.9 })); tr.rotation.x = -Math.PI / 2; tr.position.set(0, 0.04, 0); tr.receiveShadow = true; S.add(tr);
    const chk = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 15), new THREE.MeshStandardMaterial({ map: cvTex(32, 256, (g) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#fff"; g.fillRect(i * 16, j * 16, 16, 16); } }), roughness: 0.8 })); chk.rotation.x = -Math.PI / 2; chk.position.set(9, 0.06, 0); S.add(chk);
    // finish arch
    for (const z of [-8.4, 8.4]) { const p = rbm(0.6, 11, 0.6, sm("#2f6fe0"), 0.1); p.position.set(9, 5.5, z); S.add(p); }
    const bT = cvTex(1400, 200, (g, w, h) => { g.fillStyle = "#2f6fe0"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 130px Montserrat"; g.fillText("FINISH", w / 2, 146); for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) for (const x0 of [0, w - 100]) { g.fillStyle = (i + j) % 2 ? "#111" : "#fff"; g.fillRect(x0 + i * 50, j * 25, 50, 25); } });
    const ban = new THREE.Mesh(new THREE.BoxGeometry(17, 2.4, 0.2), [sm("#2f6fe0"), sm("#2f6fe0"), sm("#2f6fe0"), sm("#2f6fe0"), sm("#fff", { map: bT }), sm("#fff", { map: bT })]); ban.rotation.y = Math.PI / 2; ban.position.set(9, 10, 0); ban.castShadow = true; S.add(ban);
    // school building
    const brick = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#c4664a"; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = (x * 3 + y * 5) % 4 ? "#bb5b41" : "#cf7557"; g.fillRect(x * 34 + (y % 2) * 17, y * 16, 32, 14); } }, [9, 3]);
    const bld = new THREE.Mesh(new THREE.BoxGeometry(56, 17, 12), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 })); bld.position.set(-4, 8.5, -32); bld.receiveShadow = true; S.add(bld);
    const cor = rbm(57.5, 1.2, 13.4, sm("#f3ead8"), 0.1); cor.position.set(-4, 17.4, -32); S.add(cor);
    for (let i = 0; i < 9; i++) for (const y of [5, 12]) { if (Math.abs(-28 + i * 6 + 4) < 3 && y === 5) continue; const f = rbm(4, 4, 0.4, sm("#ffffff"), 0.06); f.position.set(-28 + i * 6, y, -25.9); S.add(f); const gl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), sm("#8fcaf0", { roughness: 0.1, metalness: 0.3 })); gl.position.set(-28 + i * 6, y, -25.67); S.add(gl); const m = rbm(0.18, 3.4, 0.08, sm("#fff"), 0.02); m.position.set(-28 + i * 6, y, -25.62); S.add(m); }
    const ent = rbm(5.4, 7, 1.4, sm("#f3ead8"), 0.1); ent.position.set(-4, 3.5, -25.6); S.add(ent);
    for (const s of [-1, 1]) { const d = rbm(2, 5.6, 0.2, sm("#2c5f8a"), 0.05); d.position.set(-4 + s * 1.05, 2.8, -24.85); S.add(d); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.4), sm("#fff", { map: cvTex(1024, 164, (g, w, h) => { g.fillStyle = "#f3ead8"; g.fillRect(0, 0, w, h); g.fillStyle = "#2c3e63"; g.font = "900 104px Montserrat"; g.textAlign = "center"; g.fillText("BLOX SCHOOL", w / 2, 118); }) })); sg.position.set(-4, 8.6, -25.5); S.add(sg);
    // bleachers behind the track
    for (let i = 0; i < 3; i++) { const b = rbm(20, 0.4, 1.8, sm("#3f7fd0"), 0.06); b.position.set(-9, 1.2 + i * 1.2, -11 - i * 1.8); S.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(20, 1.2 + i * 1.2, 0.2), sm("#8b949c")); r.position.set(-9, (1.2 + i * 1.2) / 2, -10.3 - i * 1.8); r.castShadow = r.receiveShadow = true; S.add(r); }
    // bunting, trees and fence all around
    const cols = ["#ff5a5a", "#ffd23f", "#39b7ff", "#5fd06a", "#c77dff"];
    for (let i = 0; i < 44; i++) { const sh = new THREE.Shape(); sh.moveTo(-0.55, 0); sh.lineTo(0.55, 0); sh.lineTo(0, -1.2); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), sm(cols[i % 5], { side: THREE.DoubleSide })); f.position.set(-26 + i * 1.25, 8.4 - Math.sin(((i % 11) / 11) * Math.PI) * 1.1, -9.2); S.add(f); }
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 8.6, 10), sm("#ffffff")); p.position.set(-26.5 + i * 13.75, 4.3, -9.2); p.castShadow = true; S.add(p); }
    const tree = (x, z, k = 1) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(k); S.add(t); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 4, 10), sm("#7a5233")); tk.position.y = 2; tk.castShadow = true; t.add(tk); for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 + (j % 2) * 0.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][j % 3], { flatShading: true })); b.position.set(Math.sin(j * 2.1) * 1.2, 4.8 + (j % 2) * 1.2, Math.cos(j * 2.1) * 1.2); b.castShadow = true; t.add(b); } };
    for (let i = 0; i < 15; i++) tree(-52 + i * 7.6, 24 + (i % 3) * 2.5, 1.2 + (i % 2) * 0.3);
    for (let i = 0; i < 8; i++) { tree(34 + (i % 2) * 5, -24 + i * 7, 1.3); tree(-46 - (i % 2) * 5, -24 + i * 7, 1.3); }
    for (let i = 0; i < 46; i++) { const f = rbm(0.35, 2.4, 0.2, sm("#ffffff"), 0.06); f.position.set(-52 + i * 2.2, 1.2, 18); S.add(f); } for (const y of [0.8, 1.8]) { const r = rbm(100, 0.22, 0.12, sm("#ffffff"), 0.03); r.position.set(-2, y, 18.1); S.add(r); }
  }

  // (fallen sign)
  REF.sign = signBoard(); REF.sign.visible = false; SETS.yard.add(REF.sign);

  // ================= HOSPITAL ROOM (9 years ago) =================
  {
    const S = addSet("hosp", 850);
    const floorM = new THREE.MeshStandardMaterial({ map: tiles("#e8f1f5", "#d5e4eb", 6, "#bccdd6", [4, 4]), roughness: 0.35 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#d3e9f2", [1, 1]), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#8fc3d8", [1, 1]), roughness: 0.75 });
    room(S, { cx: 0, cz: 0, w: 20, d: 18, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "N", at: 3.6, w: 5, h: 4.6, y0: 4, kind: "window", curtains: "#a9d8ea" }, { wall: "W", at: 3, w: 4, h: 8, y0: 0, kind: "door", color: "#eaf3f6" }, { wall: "S", at: 0, w: 5, h: 4.6, y0: 4, kind: "window", curtains: "#a9d8ea" }] });
    // crib: clear bassinet on a white cart
    const g = new THREE.Group(); g.position.set(0, 0, -1.5); S.add(g); REF.crib = g;
    const cart = rbm(3.2, 1.5, 2.2, sm("#ffffff", { roughness: 0.35 }), 0.12); cart.position.y = 1.15; g.add(cart);
    for (let i = 0; i < 2; i++) { const d = rbm(2.8, 0.56, 0.08, sm("#e3eef3"), 0.04); d.position.set(0, 0.8 + i * 0.68, 1.12); g.add(d); const k = rbm(0.7, 0.1, 0.12, sm("#aab6be", { metalness: 0.6 }), 0.04); k.position.set(0, 0.88 + i * 0.68, 1.19); g.add(k); }
    for (const x of [-1.3, 1.3]) for (const z of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), sm("#444a52")); w.position.set(x, 0.2, z); g.add(w); }
    const matt = rbm(3.3, 0.36, 2.0, sm("#fff6d9", { roughness: 0.9 }), 0.14); matt.position.y = 2.1; g.add(matt); REF.cribTop = 2.28;
    const gm = new THREE.MeshStandardMaterial({ color: "#d9f2ff", transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
    for (const [x, z, ry, w] of [[0, 1.1, 0, 3.5], [0, -1.1, 0, 3.5], [1.75, 0, Math.PI / 2, 2.2], [-1.75, 0, Math.PI / 2, 2.2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.8), gm); p.isLine2 = true; p.position.set(x, 2.4, z); p.rotation.y = ry; g.add(p); const r = rbm(w, 0.08, 0.08, sm("#ffffff"), 0.03); r.position.set(x, 2.8, z); r.rotation.y = ry; g.add(r); }
    // the baby: swaddled bundle + little head
    const wrapT = cvTex(128, 128, (c2, w, h) => { c2.fillStyle = "#ffe9a8"; c2.fillRect(0, 0, w, h); c2.fillStyle = "#fff"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c2.beginPath(); c2.arc(16 + i * 32, 16 + j * 32 + (i % 2) * 8, 6, 0, 7); c2.fill(); } });
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), sm("#fff", { map: wrapT, roughness: 0.95 })); bun.scale.set(1.55, 0.72, 0.95); bun.position.set(0.45, 2.62, 0); bun.castShadow = true; g.add(bun);
    // heart monitor + drip
    const mon = new THREE.Group(); mon.position.set(-3.3, 0, -3.4); S.add(mon); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 12), sm("#c3ccd2", { metalness: 0.7 })); pole.position.y = 2.5; mon.add(pole); const base = rbm(1.8, 0.24, 1.4, sm("#aab4bb"), 0.08); base.position.y = 0.14; mon.add(base);
    const mb = rbm(2.8, 2, 0.6, sm("#e9eef1"), 0.12); mb.position.set(0, 5.6, 0); mon.add(mb); const ms = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ toneMapped: false, map: cvTex(384, 256, (c2, w, h) => { c2.fillStyle = "#06171d"; c2.fillRect(0, 0, w, h); c2.strokeStyle = "#3dff9a"; c2.lineWidth = 7; c2.beginPath(); c2.moveTo(0, 110); for (const [x, y] of [[90, 110], [110, 90], [130, 110], [150, 40], [172, 180], [192, 110], [260, 110], [280, 95], [300, 110], [384, 110]]) c2.lineTo(x, y); c2.stroke(); c2.fillStyle = "#ff5a5a"; c2.font = "900 52px Montserrat"; c2.fillText("1 DAY", 24, 232); }) })); ms.position.set(0, 5.6, 0.32); mon.add(ms);
    const drip = new THREE.Group(); drip.position.set(3.4, 0, -4); S.add(drip); const dp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7, 10), sm("#c3ccd2", { metalness: 0.7 })); dp.position.y = 3.5; drip.add(dp); const bag = rbm(0.8, 1.2, 0.3, sm("#cfeaf7", { roughness: 0.15 }), 0.14); bag.position.set(0.35, 6.2, 0); drip.add(bag); const db = rbm(1.4, 0.2, 1.4, sm("#aab4bb"), 0.06); db.position.y = 0.12; drip.add(db);
    model(S, "loungeChair", { h: 4, x: 7.2, z: -4.8, ry: -Math.PI / 3, colors: { carpet: "#5d9fc0" } });
    model(S, "sideTableDrawers", { h: 3, x: -7.6, z: -7.9 }); model(S, "plantSmall1", { h: 1.8, x: -7.6, y: 3, z: -7.8 });
    model(S, "pottedPlant", { h: 5.4, x: 8.6, z: -7.6 }); model(S, "bookcaseClosedWide", { h: 5, x: -4, z: 7.9, ry: Math.PI });
    model(S, "rugRound", { w: 7, x: 0, z: -0.6, colors: { carpet: "#bfe3f2", carpetDarker: "#a4d3e6" } });
    picture(S, -4, 7.4, -8.95, 0, 2.6, 2.6, (c2, w, h) => { c2.fillStyle = "#fff"; c2.fillRect(0, 0, w, h); c2.fillStyle = "#ff8fa8"; const x = w / 2, y = h / 2; c2.beginPath(); c2.moveTo(x, y + 70); c2.bezierCurveTo(x - 120, y - 20, x - 60, y - 100, x, y - 36); c2.bezierCurveTo(x + 60, y - 100, x + 120, y - 20, x, y + 70); c2.fill(); }, "#8fc3d8");
    ceilingLight(S, 0, 1, 12); lamp(S, 0, 9, 3, "#ffe3b8", 45, 34, ["night"]); lamp(S, -6, 5, -6, "#9fd8ff", 30, 14, ["night"]);
  }

  // ================= BILLIONAIRE'S DINING HALL =================
  {
    const S = addSet("rich", 1000);
    const floorM = new THREE.MeshStandardMaterial({ map: tiles("#f6efe2", "#3b2a3f", 4, "#c9a15a", [5, 5]), roughness: 0.15 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#8e2436", [1, 1], "stripes"), roughness: 0.8 });
    const lowM = new THREE.MeshStandardMaterial({ map: planks("#6b3f22", "#5a331b", [2, 1]), roughness: 0.4 });
    room(S, { cx: 0, cz: 0, w: 30, d: 24, h: 14, floor: floorM, wall: wallM, low: lowM, lowH: 4, trim: "#e0b84e",
      openings: [{ wall: "N", at: -9, w: 4.4, h: 6.6, y0: 4.6, kind: "window", curtains: "#d9a92f" }, { wall: "N", at: 9, w: 4.4, h: 6.6, y0: 4.6, kind: "window", curtains: "#d9a92f" }, { wall: "W", at: 0, w: 5, h: 7, y0: 4.4, kind: "window", curtains: "#d9a92f" }, { wall: "E", at: 0, w: 5, h: 7, y0: 4.4, kind: "window", curtains: "#d9a92f" }] });
    picture(S, 0, 9, -11.95, 0, 5, 5, (g, w, h) => { g.fillStyle = "#1f5f4a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd24a"; g.font = "900 210px Montserrat"; g.textAlign = "center"; g.fillText("$", w / 2, 202); }, "#e0b84e");
    const goldM = sm("#e8bd4c", { metalness: 0.75, roughness: 0.25 });
    for (const x of [-13, 13]) for (const z of [-9.8, 9.8]) { const c0 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 13, 24), sm("#f3ead8", { roughness: 0.3 })); c0.position.set(x, 6.5, z); c0.castShadow = true; S.add(c0); for (const y of [0.4, 12.8]) { const r = rbm(2.3, 0.8, 2.3, goldM, 0.1); r.position.set(x, y, z); S.add(r); } }
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.3, 64), sm("#ffffff", { roughness: 0.6 })); tb.position.set(0, 2.9, 0); tb.castShadow = tb.receiveShadow = true; S.add(tb);
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 2.8, 64, 1, true), sm("#fff", { roughness: 0.9, side: THREE.DoubleSide, map: cvTex(1024, 64, (g, w, h) => { for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? "#f4e9da" : "#ffffff"; g.fillRect(i * 16, 0, 16, h); } }) })); sk.position.set(0, 1.45, 0); S.add(sk);
    // 3-tier cake + 400 real candles
    const tiers = [[3.9, 1.5, "#ffc2d9", 3.05], [2.75, 1.3, "#fff4e6", 4.55], [1.6, 1.2, "#ffc2d9", 5.85]], spots = [];
    for (const [r, h, col, y] of tiers) { const c0 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), sm(col, { roughness: 0.55 })); c0.position.y = y + h / 2; c0.castShadow = c0.receiveShadow = true; S.add(c0); for (let i = 0; i < Math.round(r * 9); i++) { const a = (i / Math.round(r * 9)) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), sm("#ffffff")); b.position.set(Math.cos(a) * r, y + h, Math.sin(a) * r); S.add(b); const b2 = b.clone(); b2.position.y = y + 0.1; S.add(b2); } }
    const ringOf = (r, y, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r; spots.push([Math.cos(a) * r, y, Math.sin(a) * r]); } };
    ringOf(3.6, 4.55, 72); ringOf(3.32, 4.55, 66); ringOf(3.05, 4.55, 60); ringOf(2.5, 5.85, 52); ringOf(2.22, 5.85, 46); ringOf(1.94, 5.85, 38); ringOf(1.35, 7.05, 28); ringOf(1.0, 7.05, 20); ringOf(0.65, 7.05, 12); ringOf(0.28, 7.05, 6);
    const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 8), sm("#ffffff"), spots.length), fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 1.15, 0.08) }), spots.length); const M = new THREE.Matrix4(), cc = ["#ff5a7a", "#39b7ff", "#ffd23f", "#6fd36f", "#b07dff"];
    spots.forEach((p, i) => { M.makeTranslation(p[0], p[1] + 0.31, p[2]); sticks.setMatrixAt(i, M); sticks.setColorAt(i, new THREE.Color(cc[i % 5])); M.makeScale(1, 1.9, 1).setPosition(p[0], p[1] + 0.77, p[2]); fl.setMatrixAt(i, M); }); S.add(sticks); S.add(fl); REF.flames = { fl, spots };
    for (const [x, z, col, s] of [[-7.4, 3, "#39b7ff", 1.9], [-8.6, 0.6, "#ff5a7a", 1.4], [8, 2, "#6fd36f", 1.8], [7.2, 4.2, "#b07dff", 1.3]]) { const b = rbm(s, s, s, sm(col), 0.08); b.position.set(x, s / 2, z); S.add(b); const r1 = rbm(s * 1.03, s * 1.03, s * 0.2, sm("#ffe27a"), 0.03); r1.position.copy(b.position); S.add(r1); const r2 = rbm(s * 0.2, s * 1.03, s * 1.03, sm("#ffe27a"), 0.03); r2.position.copy(b.position); S.add(r2); }
    const ch = new THREE.Group(); ch.position.set(0, 11.6, 0); S.add(ch); const cr = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 12, 48), goldM); cr.rotation.x = Math.PI / 2; ch.add(cr); const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), goldM); cs.position.y = 1.2; ch.add(cs); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), sm("#fff", { emissive: "#ffe2a0", emissiveIntensity: 1.6 })); b.position.set(Math.cos(a) * 2.2, 0.28, Math.sin(a) * 2.2); ch.add(b); }
    lamp(S, 0, 8.6, 4, "#ffc86a", 90, 26, ["day", "morning", "night"]);
  }
}

// ---------------- TV: a little obby game running on the screen ----------------
const tvScene = new THREE.Scene(), tvCam = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
const tvRT = new THREE.WebGLRenderTarget(960, 540, { samples: 4 }); tvRT.texture.colorSpace = THREE.SRGBColorSpace;
let tvMan = null;
{
  tvScene.background = new THREE.Color("#58b8ff"); tvScene.add(new THREE.HemisphereLight("#ffffff", "#667", 2)); const d = new THREE.DirectionalLight("#fff", 2.2); d.position.set(4, 8, 10); tvScene.add(d);
  for (let i = 0; i < 14; i++) { const b = rbm(2.6, 0.7, 2.6, sm(["#ff5a5a", "#ffd23f", "#5fd06a", "#c77dff"][i % 4]), 0.1); b.position.set(i * 3.4, Math.sin(i * 1.3) * 0.7, 0); tvScene.add(b); const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 20), sm("#ffd24a", { metalness: 0.5, emissive: "#a06a00" })); cn.rotation.x = Math.PI / 2; cn.position.set(i * 3.4 + 1.7, 2.8 + Math.sin(i * 1.3) * 0.7, 0); tvScene.add(cn); }
  tvMan = makeChar({ skin: "#ffd23f", hair: "none", shirtColor: "#2f6fe0", pants: "#3aa84a", seed: 1 }); tvMan.root.scale.setScalar(0.42); tvScene.add(tvMan.root);
}
function renderTV(t) { const x = t * 3.2; tvMan.root.position.set(x, 0.4 + Math.sin(x / 3.4 * 1.3) * 0.7 + Math.abs(Math.sin((x / 3.4) * Math.PI)) * 1.2, 0); tvMan.root.rotation.y = Math.PI / 2; walk(tvMan, t, 1.4); tvCam.position.set(x + 1, 3.4, 11); tvCam.lookAt(x + 1.4, 1.6, 0); tvCam.updateMatrixWorld(); renderer.setRenderTarget(tvRT); renderer.render(tvScene, tvCam); renderer.setRenderTarget(null); }

// ---------------- lighting presets ----------------
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  REF.billHouse.visible = false;
  REF.streetSky.material.map = mode === "sunset" ? REF.skySun : REF.skyDay;
  if (mode === "sunset") { scene.background = new THREE.Color("#ffb98a"); hemi.color.set("#ffd9bd"); hemi.groundColor.set("#7a6a70"); hemi.intensity = 1.1; key.intensity = 2.9; key.color.set("#ff9a4d"); key.position.set(x + 45, 17, 30); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.35; renderer.toneMappingExposure = 1.0; return; }
  if (setName === "street" || setName === "yard") {
    scene.background = new THREE.Color("#8fd0ff"); hemi.color.set("#dff1ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.3;
    key.intensity = 2.9; key.color.set("#fff3dc"); key.position.set(x + 25, 45, 35); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.5; renderer.toneMappingExposure = 1.0; return;
  }
  scene.background = new THREE.Color("#000000");
  if (mode === "night") { hemi.color.set("#7f98e6"); hemi.groundColor.set("#3a3450"); hemi.intensity = 0.72; key.intensity = 0.62; key.color.set("#8fa8ff"); scene.environmentIntensity = 0.16; renderer.toneMappingExposure = 1.0; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 0.93; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.25; key.intensity = 1.9; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 0.93; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}
// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, house: 300, bed: 500, yard: 700, hosp: 850, rich: 1000 };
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
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }let FOV = 40; const drop = (d, k) => 2 * Math.tan((FOV * Math.PI) / 360) * d * k; // lowers the subject by k screen heights
function F(ch, o) { return (u) => { const hc = headC(ch); const K = (o.k ?? 1.45) * 1.22; const d = K * lerp(o.d, o.d1 ?? o.d, u), yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; const pos = hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.05, Math.cos(a) * d)); const look = hc.clone().add(V(0, (o.ly || 0) * ch.scale + drop(d, 0.11), 0)); return { pos, look }; }; }
function OTS(a, b, o) { return (u) => { const ha = headC(a), hb = headC(b); const dir = hb.clone().sub(ha).setY(0).normalize(); const right = V(dir.z, 0, -dir.x); const back = lerp(o.back, o.back1 ?? o.back, u); const pos = ha.clone().addScaledVector(dir, -back).addScaledVector(right, o.side || 0).add(V(0, o.up || 0.6, 0)); return { pos, look: hb.clone().add(V(0, o.ly || 0, 0)) }; }; }
function C(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ drop: 1, pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }

// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn, open = false) { SH.push({ t, set, light, fov, cam, fn, open }); }
const c = cue, PI = Math.PI;
// episode poses
const stoop = (ch, a) => { ch.hips.rotation.x = a; for (const l of ch.legs) l.rotation.x -= a; ch.neck.rotation.x -= a * 0.75; };
const kneel = (ch) => { ch.hips.position.y = 0.56; ch.legs[0].rotation.x = ch.legs[1].rotation.x = PI / 2 - 0.04; };
const band = (ch, i) => { ch.bands[0].visible = i === 0; ch.bands[1].visible = i === 1; };
const legsWalk = (ch, t, sp, k = 0.35) => { const a = Math.sin(t * 7 * sp) * k; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.hips.position.y = 2 + Math.abs(Math.cos(t * 7 * sp)) * 0.04; };
const old = (set, x, z, ry, lt, o = {}) => { put(noah, set, x, o.y || 0, z, ry, 1); idle(noah, lt, 0.8); stoop(noah, o.a ?? 0.13); if (o.cane !== false) { noah.extras.cane.visible = true; noah.arms[0].rotation.set(-0.42 - (o.a ?? 0.13), 0, -0.08); } return noah; };
// a (left, arm 0) gives time to b (right, arm 1); hands meet at (x, z)
function pair(a, b, set, x, z, o = {}) {
  const sa = o.sa ?? 1, sb = o.sb ?? 1, La = 1.86 * sa, Lb = 1.86 * sb, ha = 3.9 * sa, hb = 3.9 * sb, yh = o.yh ?? Math.min(ha, hb) - 0.25;
  const ta = Math.acos(clamp((ha - yh) / La, -1, 1)), tb = Math.acos(clamp((hb - yh) / Lb, -1, 1));
  put(a, set, x - Math.sin(ta) * La, o.y || 0, z - 1.5 * sa, PI / 2, sa); put(b, set, x + Math.sin(tb) * Lb, o.y || 0, z - 1.5 * sb, -PI / 2, sb);
  a.arms[0].rotation.x = -ta; b.arms[1].rotation.x = -tb; band(a, 0); band(b, 1); a.neck.rotation.y = -(o.turn ?? 0.6); b.neck.rotation.y = o.turn ?? 0.6;
}
const over = (a, b, dy = 1.5) => () => headC(a).lerp(headC(b), 0.5).setY(Math.max(headC(a).y, headC(b).y) + dy);
const count = (a, b, u) => String(Math.round(lerp(a, b, clamp(u, 0, 1))));

// 1 — the rule
S(0, "street", "day", 44, C("street", [0.6, 4.6, 17.4], [0.2, 3.9, 1.2], [0.3, 4.4, 15.0], [0.2, 3.9, 1.2]), (lt) => {
  pair(giver, kid2, "street", 0.3, 2.6, { sb: 0.8, y: 0.3 }); giver.face({ eyes: "happy", mouth: "grin" }); kid2.face({ eyes: "sparkle", mouth: "grin" });
  kid2.arms[0].rotation.z = -0.3 - Math.abs(Math.sin(lt * 6)) * 0.3;
  flow(giver, 0, kid2, 1, lt, seg(lt, -0.1, 0.3), { L: 24 });
  holo(giver, count(90, 60, lt / 2.2) + " DAYS", { at: () => headC(giver), dy: 1.5, dx: -0.3, w: 2.6 }); holo(kid2, count(10, 40, lt / 2.2) + " DAYS", { at: () => headC(kid2), dy: 1.4, dx: 0.3, w: 2.6 });
});
S(c("one") - 0.08, "street", "day", 34, C("street", [1.2, 5.0, 8.6], [0.3, 3.0, 2.6], [0.8, 4.4, 7.4], [0.3, 3.0, 2.6]), (lt) => {
  pair(giver, kid2, "street", 0.3, 2.6, { sb: 0.8, y: 0.3 }); flow(giver, 0, kid2, 1, lt + 2, 1, { up: 0.5, L: 26 });
});
S(c("days") - 0.35, "street", "day", 42, C("street", [0.6, 4.4, 11.2], [1.5, 3.1, 1.4], [0.9, 4.2, 10.0], [1.6, 3.1, 1.4]), (lt) => {
  pair(giver, kid2, "street", 0.3, 2.6, { sb: 0.8, y: 0.3 }); flow(giver, 0, kid2, 1, lt + 3, 1, { L: 24 }); kid2.face({ eyes: "sparkle", mouth: "laugh", blush: true }); giver.face({ eyes: "open", mouth: "smile" });
  holo(kid2, "+" + count(1, 30, lt / 0.9) + " DAYS", { at: () => headC(kid2), dy: 1.5, dx: 0.9, w: 1.9 });
});
const aging = (lt, k) => { giver.hairM.color.set("#4a2a17").lerp(new THREE.Color("#d5d6db"), k); giver.faceBase = { wr: k, browColor: k > 0.6 ? "#b9bac0" : "#3b2214", brows: "up" }; };
S(c("but") - 0.08, "street", "day", 38, F(giver, { d: 3.6, d1: 3.0, yaw: -0.35, dy: 0.2 }), (lt, d) => {
  put(giver, "street", -1.5, 0.3, 1.4, 0.35); idle(giver, lt); const k = eio(seg(lt, 0.35, 1.1)); aging(lt, k);
  giver.face({ eyes: k > 0.3 ? "wide" : "open", mouth: k > 0.3 ? "o" : "smile", look: [0, 0.4 * (1 - k)] });
  giver.arms[1].rotation.set(-1.9, 0, -0.35); glow(() => headC(giver).add(V(0, 0.4, -0.5)), 3.6, 0.5 * Math.sin(PI * k)); holo(giver, "+1 WEEK", { dx: 0.55, dy: 0.6, w: 1.7, col: "#ff7a5a", k: seg(lt, 0.5, 0.2) });
});
S(c("whole") - 0.2, "street", "day", 40, F(giver, { d: 4.2, d1: 3.6, yaw: 0.35, dy: 0.15, ly: -0.15 }), (lt) => {
  put(giver, "street", -1.5, 0.3, 1.4, 0.1); idle(giver, lt, 1.6); aging(lt, 1); if (lt > 0.35) giver.extras.stache.visible = true;
  giver.face({ eyes: "wide", mouth: "wobble" }); giver.arms[0].rotation.set(-2.6, 0, -0.62); giver.arms[1].rotation.set(-2.6, 0, 0.62);
  return [{ who: giver, text: "MY HAIR?!", at: 0.25, size: 56 }];
});
// 2 — two funny examples
S(c("boy") - 0.2, "house", "day", 54, C("house", [2.7, 5.6, 9.8], [9.9, 4.1, 5.0], [3.2, 5.5, 9.3], [9.9, 4.1, 5.0]), (lt) => {
  put(trader, "house", 9.9, 0, 5.6, -0.9 + Math.sin(lt * 3) * 0.1, 0.8); trader.root.position.y = Math.abs(Math.sin(lt * 8)) * 0.35; trader.face({ eyes: "sparkle", mouth: "laugh" });
  trader.arms[0].rotation.set(-2.7, 0, -0.35); trader.arms[1].rotation.set(-2.7, 0, 0.35); REF.console.visible = true; REF.console.position.set(9.9, 4.95 + trader.root.position.y, 5.6); REF.console.scale.setScalar(0.85); REF.console.rotation.y = trader.root.rotation.y;
  holo(trader, "-10 YEARS", { at: () => headC(trader), dy: -2.6, dx: -0.4, dz: 1, w: 3.0, col: "#ff7a5a", k: seg(lt, 0.35, 0.2) });
});
S(c("woke") - 0.15, "house", "morning", 42, F(trader, { d: 3.7, d1: 3.0, yaw: 0.25, dy: 0.2, ly: -0.1, k: 1.25 }), (lt) => {
  sitOn(trader, REF.sofa, PI / 2, 0.8, 0.4); idle(trader, lt, 1.4); trader.extras.stache.visible = true; const k = lt > 0.55;
  trader.face({ eyes: k ? "wide" : "closed", mouth: k ? "o" : "smile", brows: k ? "up" : "none" }); trader.arms[0].rotation.x = trader.arms[1].rotation.x = -0.75; if (k) { trader.arms[0].rotation.set(-1.2, 0, -0.9); trader.arms[1].rotation.set(-1.2, 0, 0.9); };
  return [{ who: trader, text: "MOOOM?!", at: 0.75, size: 56 }];
});
S(c("billionaire") - 0.12, "rich", "day", 50, C("rich", [1.5, 7.2, 11.4], [0, 8.2, -3], [0.5, 8.2, 11.4], [0, 8.6, -3]), (lt) => {
  put(rich, "rich", 0, 5.4, -6.0, 0, 1.15); idle(rich, lt); rich.extras.stache.visible = true; rich.face({ eyes: "squint", mouth: "grin", brows: "up" }); rich.arms[0].rotation.set(-0.5, 0, -1.5); rich.arms[1].rotation.set(-0.5, 0, 1.5);
  holo(rich, "9,999 YEARS", { at: () => headC(rich), dy: -1.75, dz: 0.8, w: 4.2, k: seg(lt, 0.25, 0.2) });
});
S(c("birthday") - 0.12, "rich", "day", 52, C("rich", [2.6, 10.4, 8.8], [0, 6.8, 0], [-1.4, 11.2, 10.8], [0, 6.6, 0]), (lt) => {
  put(rich, "rich", 0, 4.4, -6.4, 0, 1.15); idle(rich, lt); rich.extras.stache.visible = true; rich.face({ eyes: "closed", mouth: "o" }); rich.arms[0].rotation.x = rich.arms[1].rotation.x = -0.4;
});
// 3 — Noah
S(c("but", 2) - 0.1, "house", "day", 48, C("house", [-6.6, 4.6, 11.2], [-10.4, 3.6, 0.6], [-7.2, 4.6, 10.2], [-10.4, 3.7, 0.6]), (lt) => {
  old("house", -9.0, 0.2, PI + 0.25, lt, { cane: false }); put(emma, "house", -11.9, 0, 1.0, 1.2, 0.78); idle(emma, lt); emma.face({ eyes: "open", mouth: "flat", brows: "up" }); emma.neck.rotation.set(-0.25, 0.1, 0);
});
S(c("noah") - 0.12, "house", "day", 38, F(noah, { d: 3.7, d1: 3.1, yaw: 0.2, dy: 0.1 }), (lt) => {
  old("house", -8.4, 0.2, 0.3, lt); noah.neck.rotation.y = lerp(1.0, 0, eio(seg(lt, 0, 0.35))); noah.face({ eyes: "happy", mouth: "smile" });
  holo(noah, "AGE: 17", { at: () => headC(noah), dx: 0, dy: -1.05, dz: 0.7, w: 2.3, k: seg(lt, 0.45, 0.15) });
});
S(c("already") - 0.22, "house", "day", 48, C("house", [-6.6, 4.8, 11.6], [-8.6, 3.9, 0.2], [-7.0, 4.7, 11.0], [-8.6, 4.0, 0.2]), (lt) => {
  old("house", -8.7, 0.2, 0.25, lt, { a: 0.2 }); legsWalk(noah, lt, 0.5, 0.2); stoop(noah, 0.2); noah.root.position.z += lt * 0.7; noah.face({ eyes: "happy", mouth: "grin" }); noah.arms[1].rotation.set(-2.7, 0, 0.3 + Math.sin(lt * 9) * 0.22);
  return [{ who: noah, text: "What's up, sis!", at: 0.15, size: 46 }];
});
S(c("gray") - 0.1, "house", "day", 32, F(noah, { d: 3.6, d1: 3.2, yaw: -0.9, yaw1: -0.65, dy: 1.0, ly: 0.35 }), (lt) => { old("house", -8.4, 0.6, 0.3, lt); noah.face({ eyes: "open", mouth: "flat", look: [0, -0.6] }); });
S(c("wrinkled") - 0.1, "house", "day", 32, (u) => { const h = hand(noah, 1).lerp(hand(noah, 0), 0.5); return { pos: h.clone().add(V(0.7 - u * 0.4, 2.6, 5.0 - u * 0.7)), look: h.clone().add(V(0, 0.15, 0)) }; }, (lt) => {
  old("house", -8.4, 0.6, 0.0, lt, { cane: false }); noah.arms[0].rotation.set(-1.25, 0, 0.42 + Math.sin(lt * 3) * 0.04); noah.arms[1].rotation.set(-1.25, 0, -0.42 - Math.sin(lt * 3) * 0.04); noah.face({ eyes: "open", mouth: "flat", look: [0, 0.8] }); noah.neck.rotation.x = 0.3;
});
S(c("bad") - 0.1, "house", "day", 46, C("house", [-8.0, 4.4, 11.4], [-7.8, 3.6, 0.6], [-8.0, 4.3, 10.6], [-7.8, 3.6, 0.6]), (lt) => {
  const k = eout(seg(lt, 0.05, 0.25)); old("house", -8.4, 0.6, PI / 2 - 0.25, lt, { a: 0.2 + k * 0.4 }); noah.face({ eyes: "closed", mouth: "wobble" }); noah.arms[0].rotation.set(-0.95, 0, 0); noah.arms[1].rotation.set(0.45, 0, -0.1);
  return [{ who: noah, text: "OUCH!", at: 0.1, size: 60 }];
});
S(c("what") - 0.1, "house", "day", 40, F(emma, { d: 4.2, d1: 3.7, yaw: -0.3, dy: 0.15, ly: -0.3 }), (lt) => {
  put(emma, "house", -6.6, 0, 1.6, -0.1, 0.78); idle(emma, lt); talk(emma, lt, { eyes: "open", mouth: "frown", brows: "angry" }, "talk"); emma.arms[0].rotation.set(-0.5, 0, -0.75); emma.arms[1].rotation.set(-1.4, 0, 0.25 + Math.sin(lt * 7) * 0.12);
  return [{ who: emma, text: "What did you waste it on?!", at: 0.08, size: 44 }];
});
S(c("video") - 0.12, "house", "day", 42, F(noah, { d: 4.3, d1: 3.8, yaw: 0.45, dy: 0.25, ly: -0.45, k: 1.25 }), (lt) => {
  sitOn(noah, REF.sofa, PI / 2, 1, 0.4); noah.extras.pad.visible = true; noah.arms[1].rotation.set(-1.15, 0, -0.55); noah.arms[0].rotation.set(-1.15, 0, 0.55 + Math.sin(lt * 14) * 0.03); noah.neck.rotation.z = Math.sin(lt * 5) * 0.07;
  if (lt > 1.2) { noah.face({ eyes: "happy", mouth: "laugh" }); noah.root.position.y += Math.abs(Math.sin(lt * 10)) * 0.08; } else noah.face({ eyes: "wide", mouth: "grin" });
  return [{ who: noah, text: "Video games!", at: 0.05, size: 46 }];
});
S(c("pizza") - 0.12, "house", "day", 40, F(noah, { d: 3.9, d1: 3.4, yaw: -0.15, dy: 0.2, ly: -0.3 }), (lt) => {
  sitOn(noah, REF.chairMom, 0); idle(noah, lt, 0.5); noah.extras.pizza.visible = true; noah.arms[0].rotation.x = -0.95; noah.arms[1].rotation.set(-1.5, 0, -0.42);
  const w = lt > 1.0; noah.face(w ? { eyes: "wink", mouth: "grin" } : { eyes: "happy", mouth: Math.sin(lt * 18) > 0 ? "open" : "smile" }); noah.neck.rotation.z = w ? 0.14 : 0;
  return [{ who: noah, text: "Pizza!", at: 0.05, size: 54 }];
});
S(c("silly") - 0.2, "house", "day", 40, F(noah, { d: 4.0, d1: 3.6, yaw: 0.1, dy: 0.15, ly: -0.25 }), (lt) => {
  old("house", -8.4, 0.6, 0.25, lt, { cane: false }); talk(noah, lt, { eyes: "open", mouth: "smile", look: [0.8, -0.3] }, "talk"); const k = eout(seg(lt, 0.05, 0.3)); noah.arms[0].rotation.set(-0.7 * k, 0, -0.75 * k); noah.arms[1].rotation.set(-0.7 * k, 0, 0.75 * k);
  return [{ who: noah, text: "Just silly stuff…", at: 0.05, size: 46 }];
});
S(c("hide") - 0.28, "house", "day", 44, C("house", [-5.4, 4.6, 10.2], [-7.9, 3.7, 0.8], [-5.8, 4.4, 9.0], [-7.8, 3.6, 0.8]), (lt) => {
  old("house", -8.4, 0.6, 0.35, lt, { cane: false }); const k = eio(seg(lt, 0.45, 0.4)); noah.arms[1].rotation.set(lerp(-1.0, 0.95, k), 0, lerp(0.2, -0.22, k)); noah.face({ eyes: "open", mouth: "smile", look: [-0.8, 0.2], brows: "sad" }); noah.neck.rotation.y = -0.3;
  holo(noah, "2 YEARS LEFT", { w: 2.7, dy: 0.85, col: "#ff5a4a", k: 1 - seg(lt, 0.55, 0.15) });
});
// 4 — race day
const crowd = (lt) => { put(kid2, "yard", 2.0, 0, -3.6, 0.2, 0.8); put(trader, "yard", 4.2, 0, -3.9, -0.1, 0.8); put(girl4, "yard", 6.4, 0, -3.6, -0.3, 0.8); trader.extras.stache.visible = true; for (const [k, o] of [[kid2, 0], [trader, 1], [girl4, 2]]) idle(k, lt + o, 1.3); };
S(c("emma", 2) - 0.1, "yard", "day", 40, F(emma, { d: 4.0, d1: 3.5, yaw: 0.25, dy: 0.15, ly: -0.2 }), (lt) => {
  put(emma, "yard", -1.0, 0, 1.0, 0.1, 0.78); idle(emma, lt); emma.face({ eyes: "squint", mouth: "wobble", blush: true, brows: "sad", look: [-0.6, 0] }); emma.arms[0].rotation.set(-2.45, 0, 0.55); emma.arms[1].rotation.z = 0.12;
  put(kid3, "yard", -3.6, 0, -2.6, 0.5, 0.8); kid3.face({ eyes: "squint", mouth: "smirk" }); put(girl4, "yard", 2.2, 0, -3.2, -0.4, 0.8); girl4.face({ eyes: "squint", mouth: "smirk" });
});
S(c("race") - 0.18, "yard", "day", 52, C("yard", [9.2, 6.4, 15.8], [4.0, 3.6, 1], [8.8, 6.0, 14.6], [4.0, 3.6, 1.2]), (lt) => {
  for (const [k, z, o] of [[emma, 3.4, 0], [kid2, 0.8, 0.7], [kid3, -1.8, 1.3]]) { put(k, "yard", -1.6 + lt * 3.0 + o, 0, z, PI / 2, 0.8); walk(k, lt + o, 1.7); k.face({ eyes: "open", mouth: "grin" }); }
  old("yard", 7.4, 4.8, -0.9, lt); put(teacher, "yard", 6.6, 0, -9.4, -0.3); teacher.face({ eyes: "happy", mouth: "smile" }); teacher.arms[1].rotation.x = -2.8;
});
S(c("cheer") - 0.2, "yard", "day", 48, C("yard", [5.3, 4.8, 8.6], [5.0, 4.9, -5.6], [5.2, 4.8, 7.2], [5.0, 4.9, -5.6]), (lt) => {
  old("yard", 4.6, -5.6, 0.1, lt, { cane: false }); noah.extras.sign.visible = true; noah.arms[1].rotation.set(-3.0, 0, 0.12 + Math.sin(lt * 9) * 0.12); noah.arms[0].rotation.set(-2.6, 0, -0.5 - Math.sin(lt * 9) * 0.15); noah.face({ eyes: "happy", mouth: "laugh" });
});
S(c("other") - 0.12, "yard", "day", 50, C("yard", [4.2, 4.4, 11.4], [4.2, 2.9, -3.6], [4.2, 4.3, 10.0], [4.2, 2.9, -3.6]), (lt) => {
  crowd(lt); for (const [k, o] of [[kid2, 0], [trader, 1], [girl4, 2]]) { k.root.position.y = Math.abs(Math.sin(lt * 9 + o)) * 0.16; k.face({ eyes: "happy", mouth: "laugh", tears: o === 0 ? 0.25 : 0 }); }
  kid2.arms[0].rotation.set(-2.5, 0, -0.5); trader.arms[0].rotation.set(-0.7, 0, 0.5); trader.arms[1].rotation.set(-0.7, 0, -0.5); girl4.arms[1].rotation.set(-2.5, 0, 0.5);
  return [{ who: kid2, text: "LOL", at: 0.05, size: 60 }, { who: girl4, text: "HAHA", at: 0.3, size: 60 }];
});
S(c("is") - 0.12, "yard", "day", 38, F(kid2, { d: 3.8, d1: 3.3, yaw: -0.25, dy: 0.12, ly: -0.1 }), (lt) => {
  crowd(lt); talk(kid2, lt, { eyes: "squint", mouth: "smirk", brows: "angry" }, "grin"); kid2.arms[0].rotation.set(-1.5, 0, -0.75); trader.face({ eyes: "happy", mouth: "laugh" }); girl4.face({ eyes: "happy", mouth: "laugh" });
  return [{ who: kid2, text: "Is that your GRANDPA?!", at: 0.05, size: 46 }];
});
S(c("looked", 2) - 0.32, "yard", "day", 38, F(emma, { d: 3.6, d1: 3.2, yaw: 0.2, dy: -0.1, ly: -0.1 }), (lt) => {
  put(emma, "yard", -2.2, 0, -1.0, 0.35, 0.78); const k = eio(seg(lt, 0.1, 0.5)); emma.neck.rotation.x = 0.34 * k; emma.face({ eyes: k > 0.4 ? "sad" : "open", mouth: "frown", blush: true, brows: "sad", look: [0, k] });
  put(noah, "yard", 3.2, 0, -8.6, -0.5); noah.face({ eyes: "happy", mouth: "smile" }); noah.arms[1].rotation.set(-2.6, 0, 0.3);
});
S(c("don't") - 0.12, "yard", "day", 44, C("yard", [-2.6, 4.0, 7.4], [-0.6, 3.4, -4], [-2.5, 4.0, 6.6], [-0.4, 3.4, -4]), (lt) => {
  put(emma, "yard", -2.2, 0, -1.0, -0.35, 0.78); emma.neck.rotation.y = -0.35; talk(emma, lt, { eyes: "closed", mouth: "frown", blush: true, brows: "sad" }, "talk");
  old("yard", 2.3, -6.6, -0.35, lt, { cane: false }); noah.extras.sign.visible = true; noah.arms[1].rotation.set(lerp(-3.0, -2.6, seg(lt, 0.4, 0.5)), 0, 0.25); noah.face({ eyes: "open", mouth: lt > 0.6 ? "flat" : "smile" });
  return [{ who: emma, text: "I don't know him.", at: 0.05, size: 46 }];
});
S(c("heard") - 0.2, "yard", "day", 36, F(noah, { d: 3.5, d1: 2.9, yaw: -0.12, dy: 0.08 }), (lt) => {
  old("yard", 0.5, -6.6, -0.2, lt, { cane: false }); const k = lt > 0.35; noah.face({ eyes: k ? "sad" : "open", mouth: k ? "wobble" : "smile", brows: k ? "sad" : "up", tears: seg(lt, 0.5, 0.7) * 0.45 });
});
S(c("put") - 0.15, "yard", "day", 50, C("yard", [3.6, 5.6, 5.0], [1.5, 3.2, -5.4], [3.4, 5.3, 4.4], [1.6, 3.2, -5.2]), (lt) => {
  old("yard", 0.0, -6.8, 0.1, lt, { a: 0.3 }); noah.face({ eyes: "sad", mouth: "frown", brows: "sad", look: [0, 0.8] }); noah.arms[1].rotation.set(-0.6, 0, 0.1); const k = eout(seg(lt, 0.0, 0.5)); REF.sign.visible = true; REF.sign.position.set(2.75, lerp(1.6, 0.12, k), -4.3); REF.sign.rotation.set(lerp(-0.3, -PI / 2 + 0.12, k), 0.15, 0.12 * k);
});
S(c("walked") - 0.18, "street", "sunset", 46, C("street", [-8.6, 4.8, 8.2], [0.4, 3.6, 1.0], [-9.4, 5.6, 9.2], [1.2, 3.6, 1.0]), (lt) => {
  old("street", -1.6 + lt * 1.5, 1.6, PI / 2, lt, { y: 0.3, a: 0.26 }); legsWalk(noah, lt, 0.75, 0.32); for (const l of noah.legs) l.rotation.x -= 0.26; noah.arms[0].rotation.x = -0.75 + Math.sin(lt * 5) * 0.12; noah.face({ eyes: "sad", mouth: "frown", brows: "sad", tears: 0.4 }); noah.neck.rotation.x = 0.12;
});
// 5 — the night secret
const inBed = (o = {}) => { put(emma, "bed", -4, REF.mattress + 0.16, -2.2, 0, 0.78); emma.root.rotation.set(-PI / 2, 0, 0); emma.arms[1].rotation.set(0, 0, o.arm ?? 1.42); };
const atBed = (ch, s = 1) => { put(ch, "bed", -0.25 + (1 - s) * -0.9, 0, -5.36 + 1.5 * s + (ch === noah ? 0 : 0), -PI / 2, s); kneel(ch); band(ch, 0); ch.arms[0].rotation.x = -1.42; ch.arms[1].rotation.x = -0.35; };
S(c("night") - 0.12, "bed", "night", 46, C("bed", [-1.8, 7.6, 1.2], [-3.6, 2.7, -5.4], [-2.2, 7.2, 0.2], [-3.7, 2.7, -5.6]), (lt) => {
  inBed({ arm: 0.3 }); emma.face({ eyes: "closed", mouth: "smile" }); const g = seg(lt, 0.45, 0.6); glow(() => V(498.8, 3.4, -5.2), 4.2, g * 0.55); Q.L = () => ({ p: V(499.2, 4.0, -5.2), k: 46 * g });
  return [{ who: emma, text: "zzz", at: 0.0, size: 48 }];
});
S(c("woke", 2) - 0.12, "bed", "night", 40, C("bed", [-3.4, 6.6, -2.2], [-3.95, 2.7, -6.1], [-3.6, 6.2, -2.8], [-3.95, 2.7, -6.1]), (lt) => {
  inBed(); emma.face({ eyes: lt < 0.3 ? "closed" : lt < 0.45 ? "squint" : "open", mouth: "flat", look: [0.9, 0] }); emma.neck.rotation.y = 0.15 * seg(lt, 0.35, 0.3); Q.L = () => ({ p: V(498.6, 3.8, -4.8), k: 44 }); glow(() => V(498.7, 3.2, -5.0), 2.6, 0.5);
});
S(c("kneeling") - 0.5, "bed", "night", 50, C("bed", [-1.2, 6.3, 4.4], [-1.9, 2.3, -5.0], [-1.7, 6.0, 3.0], [-2.0, 2.3, -5.0]), (lt) => {
  inBed(); emma.face({ eyes: "squint", mouth: "flat", look: [0.9, 0] }); atBed(noah); noah.neck.rotation.x = 0.2; noah.face({ eyes: "closed", mouth: "smile", brows: "sad" }); flow(noah, 0, emma, 1, lt, 1, { up: 0.6, L: 34 });
});
S(c("holding") - 0.12, "bed", "night", 38, F(noah, { d: 4.0, d1: 3.5, yaw: 0.62, dy: 0.5, ly: -0.3 }), (lt) => {
  inBed(); emma.face({ eyes: "squint", mouth: "flat" }); atBed(noah); noah.neck.rotation.set(0.18, 0.25, 0); noah.face({ eyes: "sad", mouth: "smile", brows: "sad" }); flow(noah, 0, emma, 1, lt + 1, 1, { up: 0.6, L: 34 });
});
const handCam = (o0, o1) => (u) => { const m = hand(noah, 0).lerp(hand(emma, 1), 0.5); return { pos: m.clone().add(V(...o0).lerp(V(...o1), u)), look: m.clone().add(V(0.35, 0.45, 0)) }; };
S(c("one", 4) - 0.1, "bed", "night", 36, handCam([0.9, 3.4, 8.6], [0.8, 3.2, 8.0]), (lt) => {
  inBed(); emma.face({ eyes: "squint", mouth: "flat" }); atBed(noah); noah.face({ eyes: "closed", mouth: "smile" }); flow(noah, 0, emma, 1, lt + 2, 0.8, { up: 0.5, L: 34 });
  const k = eio(seg(lt, 0.35, 1.1)); holo(noah, "1 DAY", { at: () => hand(noah, 0).lerp(hand(emma, 1), k), dy: 0.75 + Math.sin(k * PI) * 0.5, w: 1.9 });
});
S(c("slid") - 0.1, "bed", "night", 46, C("bed", [-2.0, 6.6, -0.6], [-2.9, 2.6, -5.9], [-2.2, 6.2, -1.0], [-2.9, 2.6, -5.9]), (lt) => {
  inBed(); emma.face({ eyes: "wide", mouth: "o", brows: "up", look: [0.7, 0.4] }); atBed(noah); flow(noah, 0, emma, 1, lt + 3, 0.8, { up: 0.5, L: 34 }); holo(emma, lt > 0.55 ? "+1 DAY" : "0 DAYS", { dy: 0.8, dx: 0.1, w: 1.9, col: lt > 0.55 ? GOLD : "#ff5a4a" });
});
S(c("then") - 0.1, "bed", "night", 48, C("bed", [3.8, 5.6, 5.0], [0.3, 3.0, -3.6], [3.4, 5.7, 3.7], [0.5, 1.7, -2.8]), (lt) => {
  inBed(); atBed(noah); noah.neck.rotation.x = 0.3; noah.face({ eyes: "closed", mouth: "flat" }); const k = seg(lt, 0.55, 0.75); REF.paper.visible = true; REF.paper.position.set(0.9 + Math.sin(k * 7) * 0.45, lerp(2.0, 0.07, k), -1.5 - k * 0.15); REF.paper.rotation.set(-PI / 2 + (1 - k) * 0.9 * Math.cos(k * 9), 0, 0.2 + (1 - k) * 0.7); REF.paper.scale.setScalar(1); Q.L = () => ({ p: V(499.2, 3.8, -5), k: 30 });
});
S(c("baby") - 0.12, "bed", "night", 40, C("bed", [1.0, 7.2, 3.2], [1.0, 4.0, -1.5], [1.0, 6.9, 2.5], [1.0, 3.95, -1.5]), (lt) => {
  put(emma, "bed", 1.0, 0, -0.6, PI, 0.78); REF.paper.visible = true; REF.paper.position.set(1.0, 3.62, -1.75); REF.paper.rotation.set(-0.72, 0, Math.sin(lt * 3) * 0.02); REF.paper.scale.setScalar(1.25); emma.root.position.z = 1.0 + 3; Q.L = () => ({ p: V(501.4, 6.2, 0.6), k: 16 });
});
S(c("one", 5) - 0.12, "bed", "night", 36, F(emma, { d: 3.4, d1: 3.0, yaw: 0.1, dy: 0.15 }), (lt) => {
  put(emma, "bed", 1.0, 0, -0.6, 0.15, 0.78); emma.face({ eyes: "wide", mouth: "o", brows: "sad", tears: 0.25 }); emma.arms[0].rotation.set(-1.0, 0, 0.35); emma.arms[1].rotation.set(-1.0, 0, -0.35); Q.L = () => ({ p: V(501.6, 4.6, 2.0), k: 14 });
});
// 6 — nine years ago
const babyIn = () => { put(baby, "hosp", 1.75, 2.72, -1.5, 0, 0.5); baby.root.rotation.set(-0.75, 0, PI / 2); baby.face({ eyes: "closed", mouth: "smile", blush: true }); };
S(c("born") - 0.25, "hosp", "night", 42, C("hosp", [0.9, 7.0, 6.6], [0.1, 3.3, -1.7], [0.3, 6.2, 4.4], [0.05, 3.1, -1.6]), (lt) => {
  babyIn(); put(doctor, "hosp", 3.6, 0, -4.2, -0.6); idle(doctor, lt); doctor.face({ eyes: "sad", mouth: "frown", brows: "sad" }); doctor.neck.rotation.x = 0.2; doctor.arms[0].rotation.set(-0.8, 0, 0.6);
  holo(baby, "1 DAY LEFT", { at: () => V(849.9, 3.7, -1.5), dy: 0.75 + Math.sin(lt * 4) * 0.04, w: 2.1, col: "#ff5a4a", k: seg(lt, 0.2, 0.15) });
});
const every = (who, s) => (lt) => { inBed(); emma.face({ eyes: "closed", mouth: "smile", blush: true }); atBed(who, s); who.neck.rotation.set(0.16, 0.2, 0); who.face({ eyes: "closed", mouth: "smile" }); flow(who, 0, emma, 1, lt + 1, 1, { up: 0.55, L: 34 }); holo(who, "+1 DAY", { i: 0, dy: 1.0 + lt * 0.35, w: 1.9 }); };
const everyCam = () => C("bed", [-1.5, 6.1, 3.8], [-1.75, 2.3, -5.0], [-1.6, 6.0, 3.4], [-1.75, 2.3, -5.0]);
S(c("and", 9) - 0.12, "bed", "night", 44, everyCam(), every(noah8, 0.82));
S(c("night", 2) - 0.12, "bed", "night", 44, everyCam(), every(noahM, 0.92));
S(c("years") - 0.2, "bed", "night", 44, everyCam(), every(noah, 1));
S(c("brother", 2) - 0.2, "bed", "night", 36, F(noah, { d: 3.6, d1: 3.0, yaw: 0.5, dy: 0.45, ly: -0.05 }), (lt) => {
  inBed(); atBed(noah); noah.neck.rotation.set(0.12, 0.25, 0); noah.face({ eyes: "sad", mouth: "smile", brows: "sad", tears: 0.2 + seg(lt, 0.3, 1.0) * 0.45 }); flow(noah, 0, emma, 1, lt + 1, 1, { up: 0.6, L: 36 });
});
S(c("he", 3) - 0.12, "hosp", "night", 42, C("hosp", [0.9, 6.0, 7.0], [0.1, 3.4, -2.2], [0.4, 5.4, 5.2], [0, 3.4, -2.3]), (lt) => {
  babyIn(); put(noah8, "hosp", -0.1, 0, -3.62, 0, 0.8); idle(noah8, lt, 0.5); noah8.neck.rotation.set(0.24, 0, 0); noah8.face({ eyes: lt > 0.9 ? "happy" : "sad", mouth: "smile", brows: "sad", tears: 0.4 }); noah8.arms[0].rotation.set(-1.35, 0, 0.25); noah8.arms[1].rotation.set(-1.35, 0, -0.1);
  const B = () => V(850.2, 3.0, -1.5); flow(noah8, 1, baby, 1, lt, seg(lt, 0.2, 0.4), { B, up: 0.4, L: 26, s: 0.8 }); holo(noah8, "+1 DAY", { at: B, dy: 0.75 + lt * 0.12, dx: 0.95, w: 1.5, k: seg(lt, 0.5, 0.15) });
});
// 7 — the whole school gives
const classK = [[kid2, 0], [trader, 1], [girl4, 2], [kid3, 4]];
S(c("next", 2) - 0.12, "class", "morning", 46, C("class", [2.0, 5.8, 6.6], [0.4, 3.6, -4.2], [1.4, 5.2, 5.0], [0.3, 3.5, -4.2]), (lt) => {
  put(emma, "class", 0, 0, -4.2, 0.1, 0.78); idle(emma, lt); talk(emma, lt, { eyes: "sad", mouth: "frown", brows: "sad", tears: 0.4 }, "open"); emma.arms[0].rotation.set(-1.3, 0, 0.3); emma.arms[1].rotation.set(-1.3, 0, -0.3); REF.paperC.visible = true; REF.paperC.position.set(0.12, 2.0, -2.35); REF.paperC.rotation.set(-0.12, 0.1, 0);
  put(teacher, "class", 4.0, 0, -4.8, -0.5); teacher.face({ eyes: "sad", mouth: "frown", brows: "sad" }); idle(teacher, lt + 1);
}, true);
S(c("whole", 2) - 0.12, "class", "morning", 36, F(emma, { d: 3.5, d1: 3.0, yaw: -0.15, dy: 0.1 }), (lt) => {
  put(emma, "class", 0, 0, -4.2, 0.1, 0.78); idle(emma, lt); talk(emma, lt, { eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.7 }, "open");
  return [{ who: emma, text: "He's my BROTHER.", at: 0.1, size: 48 }];
});
S(c("nobody") - 0.12, "class", "morning", 65, C("class", [-0.6, 4.9, -6.2], [0, 3.3, 2.6], [-0.3, 4.8, -5.8], [0, 3.3, 2.6]), (lt) => {
  for (const [k, x, z, r] of [[kid2, -2.6, 3.4, 0.1], [trader, 0, 1.9, 0], [girl4, 2.75, 3.4, -0.1], [kid3, 1.15, 6.2, 0]]) { put(k, "class", x, 0, z, PI + r, 0.8); idle(k, lt + x, 0.6); k.neck.rotation.x = 0.14; k.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.25 + seg(lt, 0, 0.9) * 0.4 }); } trader.extras.stache.visible = true;
}, true);
S(c("one", 8) - 0.1, "class", "morning", 67, C("class", [0.4, 5.1, -6.2], [0, 3.5, 2.6], [0.2, 5.0, -5.8], [0, 3.5, 2.6]), (lt) => {
  const ps = [[kid2, -2.6, 3.4, 0], [trader, 0, 1.9, 0.35], [girl4, 2.75, 3.4, 0.7], [kid3, 1.15, 6.2, 1.0]]; trader.extras.stache.visible = true;
  for (const [k, x, z, o] of ps) { const u = eout(seg(lt, o * 0.8, 0.3)); put(k, "class", x, 0, z, PI, 0.8); k.root.position.y = -1.0 + u * 1.0 + Math.sin(u * PI) * 0.25; if (u < 1) k.root.position.y = Math.max(-0.75, k.root.position.y); k.arms[1].rotation.set(lerp(-0.4, -2.75, u), 0, 0.12); k.face({ eyes: "open", mouth: "flat", brows: "angry" }); }
}, true);
const give = (k, light, tag, fn) => (lt) => { pair(k, emma, "class", 0, -2.2, { sa: 0.8, sb: 0.78 }); idle(k, lt, 0); k.face({ eyes: "happy", mouth: "smile", tears: 0.35 }); emma.face({ eyes: "sad", mouth: "smile", brows: "sad", tears: 0.6 }); if (k === trader) k.extras.stache.visible = true; flow(k, 0, emma, 1, lt + 1, seg(lt, -0.05, 0.15), { L: 26, up: 0.6 }); holo(emma, tag, { at: over(k, emma, 1.25 + lt * 0.3), dy: 0, w: 2.0, k: seg(lt, 0.02, 0.12) }); };
S(c("took") - 0.12, "class", "morning", 46, C("class", [0.5, 4.6, 8.6], [0, 3.1, -2.8], [0.2, 4.4, 7.6], [0, 3.1, -2.8]), give(kid2, 0, "+1 DAY"), true);
S(c("one", 10) - 0.08, "class", "morning", 42, C("class", [1.0, 4.4, 7.4], [-0.1, 3.1, -2.8], [0.8, 4.3, 7.0], [-0.1, 3.1, -2.8]), give(girl4, 0, "+1 DAY"), true);
S(c("one", 11) - 0.08, "class", "morning", 42, C("class", [-0.9, 4.4, 7.4], [0, 3.1, -2.8], [-0.8, 4.3, 7.0], [0, 3.1, -2.8]), give(trader, 0, "+1 DAY"), true);
S(c("one", 12) - 0.08, "class", "morning", 44, C("class", [0.2, 5.0, 7.4], [0, 3.2, -2.8], [0.1, 4.8, 6.8], [0, 3.2, -2.8]), give(kid3, 0, "+1 DAY"), true);
// 8 — keep yours tonight : Emma sits on the edge of the bed, Noah kneels in front of her
const edge = (rx = 0) => { put(emma, "bed", -1.55, REF.mattress + 0.47 * 0.78 - 2 * 0.78, -3.4, PI / 2, 0.78); emma.legs[0].rotation.x = emma.legs[1].rotation.x = -PI / 2 + 0.25; band(emma, 0); };
const front = () => { put(noah, "bed", 1.75, 0, -3.4, -PI / 2, 1); kneel(noah); band(noah, 1); };
S(c("night", 3) - 0.25, "bed", "night", 50, C("bed", [0.9, 4.8, 7.4], [0.4, 3.2, -3.2], [0.6, 4.6, 6.6], [0.4, 3.2, -3.2]), (lt) => {
  edge(); front(); emma.face({ eyes: "open", mouth: "flat" }); const k = eio(seg(lt, 0.6, 0.9)); noah.arms[1].rotation.set(lerp(-0.5, -1.5, k), 0, -0.1); noah.face({ eyes: "happy", mouth: "smile", brows: "sad" }); emma.arms[0].rotation.x = -0.75;
});
S(c("pulled") - 0.3, "bed", "night", 40, F(emma, { d: 4.4, d1: 3.9, yaw: -0.62, dy: 0.2, ly: -0.3, k: 1.3 }), (lt) => {
  edge(); front(); const k = eout(seg(lt, 0.15, 0.25)); emma.arms[0].rotation.set(lerp(-1.1, -0.55, k), 0, lerp(0.1, 0.75, k)); emma.arms[1].rotation.set(lerp(-0.3, -0.9, k), 0, lerp(0, -0.6, k)); emma.face({ eyes: "open", mouth: "smile", brows: "sad" }); emma.neck.rotation.y = -0.1; noah.arms[1].rotation.x = -1.4; noah.face({ eyes: "wide", mouth: "o", brows: "up" });
});
S(c("clock") - 0.25, "bed", "night", 36, (u) => { const h = hand(emma, 0, -1.4); return { pos: h.clone().add(V(1.4 - u * 0.4, 1.3, 7.4 - u * 1.2)), look: h.clone().add(V(0.15, 0.55, 0)) }; }, (lt) => {
  edge(); front(); emma.arms[0].rotation.set(-1.75, 0, 0.05); emma.face({ eyes: "happy", mouth: "smile" }); noah.face({ eyes: "wide", mouth: "o", brows: "up", tears: 0.2 }); noah.arms[1].rotation.x = -0.4;
  const n = Math.round(300 * eout(seg(lt, 0.15, 0.85))); holo(emma, n + " DAYS", { i: 0, dy: -1.25, w: 1.6, k: 1 }); glow(() => hand(emma, 0, -1.4), 2.4, 0.8); Q.L = () => ({ p: hand(emma, 0).add(V(0.3, 1, 0.8)), k: 36 });
});
S(c("keep") - 0.12, "bed", "night", 36, F(emma, { d: 3.6, d1: 3.1, yaw: -0.5, dy: 0.12, ly: 0, k: 1.35 }), (lt) => {
  edge(); front(); emma.arms[0].rotation.x = emma.arms[1].rotation.x = -0.6; talk(emma, lt, { eyes: "happy", mouth: "smile", tears: 0.6, blush: true }, "talk"); emma.neck.rotation.y = -0.12; noah.arms[1].rotation.x = -0.4; noah.face({ eyes: "sad", mouth: "wobble", tears: 0.5 }); Q.L = () => ({ p: V(499.6, 5, -0.6), k: 16 });
  return [{ who: emma, text: "Keep yours tonight.", at: 0.05, size: 48 }];
});
S(c("first") - 0.35, "bed", "night", 36, F(noah, { d: 4.4, d1: 3.7, yaw: 0.78, dy: 0.12, ly: 0, k: 1.35 }), (lt) => {
  edge(); front(); noah.arms[1].rotation.x = -0.4; noah.face({ eyes: lt > 0.9 ? "closed" : "sad", mouth: "wobble", brows: "sad", tears: 0.35 + seg(lt, 0, 1.4) * 0.6 }); noah.neck.rotation.y = 0.5; Q.L = () => ({ p: V(501.4, 5, -0.4), k: 20 });
});
const hugP = (lt, u) => { put(emma, "bed", 0.35, 0, 0.2, PI / 2, 0.78); put(noah, "bed", 1.72, 0, 0.2, -PI / 2, 1); kneel(noah); noah.arms[0].rotation.set(lerp(-0.4, -0.98, u), 0, lerp(0, 0.34, u)); noah.arms[1].rotation.set(lerp(-0.4, -0.98, u), 0, lerp(0, -0.34, u)); emma.arms[0].rotation.set(lerp(-0.6, -1.4, u), 0, 0.12); emma.arms[1].rotation.set(lerp(-0.6, -1.4, u), 0, -0.12); band(noah, 1); band(emma, 0); noah.face({ eyes: "closed", mouth: "smile", brows: "sad", tears: 0.8 }); emma.face({ eyes: "closed", mouth: "smile", tears: 0.6, blush: true }); emma.neck.rotation.y = -0.75; noah.neck.rotation.y = 0.75; };
S(c("brother", 3) - 0.25, "bed", "night", 50, C("bed", [0.8, 4.5, 5.7], [1.05, 3.2, 0.2], [0.7, 4.8, 7.0], [1.05, 3.3, 0.0]), (lt) => {
  hugP(lt, eio(seg(lt, 0, 0.45))); Q.L = () => ({ p: V(501.0, 5.4, 2.2), k: 26 }); for (let i = 0; i < 14; i++) glow(() => V(501 + Math.sin(i * 2.3) * 2.2, 1.2 + ((i * 0.37 + lt * 0.55) % 1) * 4.6, 0.2 + Math.cos(i * 1.9) * 1.5), 0.2 + (i % 3) * 0.08, 0.75);
});
SH.sort((a, b) => a.t - b.t);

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
  for (const ch of CH) { ch.reset(); ch.root.visible = false; band(ch, 1); }
  giver.hairM.color.set("#4a2a17"); giver.faceBase = {}; Q.h.length = Q.g.length = 0; Q.L = null;
  REF.studentDesks[1].visible = REF.studentChairs[1].visible = !sh.open; REF.studentDesks[4].visible = REF.studentChairs[4].visible = !sh.open;
  for (const k of ["console", "paper", "paperC", "sign"]) REF[k].visible = false;
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  const T0 = REF.tableTop + 0.07;
  REF.plateA.position.set(0, T0, -1.3); REF.plateB.position.set(0, T0, 1.3);
  const solids = SETS[sh.set].userData.solids;
  const vis = CH.filter((c) => c.root.visible);
  for (const ch of vis) { ch.root.updateMatrixWorld(true); }
  const bodyBox = (c) => [new THREE.Box3().setFromObject(c.torso), new THREE.Box3().setFromObject(c.head.children
[0])];
  for (const ch of vis) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch).flatMap(bodyBox)]);
  const u = eio(clamp(lt / d, 0, 1));
  FOV = sh.fov; const cm = sh.cam(u); if (cm.drop) cm.look.y += drop(cm.pos.distanceTo(cm.look), 0.05);
  camera.fov = sh.fov; camera.position.copy(cm.pos);
  camera.position.x += Math.sin(t * 1.3) * 0.02; camera.position.y += Math.sin(t * 1.7 + 1) * 0.018;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.updateMatrixWorld();
  if (sh.set === "house") renderTV(t);
  if (sh.set === "rich") { const { fl, spots } = REF.flames, M = new THREE.Matrix4(); spots.forEach((p, n) => { const f = 1 + 0.22 * Math.sin(t * 17 + n * 2.7); M.makeScale(1, 1.9 * f, 1).setPosition(p[0] + Math.sin(t * 9 + n) * 0.012, p[1] + 0.77, p[2]); fl.setMatrixAt(n, M); }); fl.instanceMatrix.needsUpdate = true; }
  // holograms + golden light: placed after the limb collision pass, always facing the camera
  HOLO.forEach((m, n) => { const q = Q.h[n] && Q.h[n](); m.visible = !!q && q.k > 0.01; if (!m.visible) return; const k = q.k < 1 ? q.k * (1.6 - 0.6 * q.k) : 1; m.material.map = holoTex(q.text, q.col); m.position.copy(q.p); m.quaternion.copy(camera.quaternion); m.scale.setScalar(q.w * k);
    const [px, py] = project(m.position), dz = m.position.clone().sub(camera.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)), upp = drop(dz, 1) / 1920, hh = (q.w * 0.3125 * 0.5 * 0.8) / upp, hw = (q.w * 0.5 * Math.min(1, 0.3 + q.text.length * 0.085)) / upp;
    const ny = py + hh > 470 && py - hh < 610 ? 612 + hh : py, nx = hw * 2 > 1000 ? 540 : clamp(px, hw + 30, 1050 - hw);
    m.position.add(new THREE.Vector3((nx - px) * upp, -(ny - py) * upp, 0).applyQuaternion(camera.quaternion)); });
  GLOW.forEach((m, n) => { const q = Q.g[n] && Q.g[n](); m.visible = !!q && q.a > 0.02; if (!m.visible) return; m.position.copy(q.p); m.quaternion.copy(camera.quaternion); m.scale.setScalar(q.size); m.material.opacity = clamp(q.a, 0, 1); });
  const fl = Q.L && Q.L(); flowL.intensity = fl ? fl.k * (sh.set === "bed" ? 0.55 : 1) : 0; if (fl) flowL.position.copy(fl.p);
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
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
  await Promise.all(["700 50px Montserrat", "900 50px Montserrat"].map((f) => document.fonts.load(f))); await document.fonts.ready;
  await buildSets();
  const H = SETS.house;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ map: tvRT.texture, toneMapped: false }));
  scr.position.copy(REF.tvScreenPos); scr.rotation.y = -Math.PI / 2; H.add(scr);
    ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__shots = SH.map((s, i) => ({ t: s.t, d: (SH[i + 1]?.t ?? DUR) - s.t, set: s.set })); window.__ready = true;
  window.__sceneReady && window.__sceneReady();
})();
