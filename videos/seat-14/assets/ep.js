// EPISODE "SEAT 14" — a school-bus mystery. One continuous world: driveable bus (interior + exterior),
// a street that scrolls past, three seasons, and the yellow house with Leo's room upstairs.
// Units: adult avatar = 5.2 high. Bus floor y = 0, road y = RD. The bus faces -z, its door is on the +x side.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { V, clamp, lerp, seg, eio, eout, rng } from "./sb.js";
import { makeChar } from "./char.js";
import { loadModels, model, picture, cvTex, planks, paint } from "./world.js";

const { W, cue: c, DUR } = window.EP;
const KEEP_CASE = new Set(["zoe", "max", "ruby", "owen", "leo", "friday", "monday", "i'm", "i"]);
const PI = Math.PI, RD = -2.6;

// ---------------- renderer ----------------
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.1, 420);
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(1080, 1920);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1080, 1920);
gtao.blendIntensity = 0.7;
gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 8 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
composer.addPass(gtao); composer.addPass(new OutputPass());
if (new URLSearchParams(location.search).has("fast")) gtao.enabled = false;

const hemi = new THREE.HemisphereLight("#eef6ff", "#a08a70", 1.2); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff4e0", 2.4); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
scene.add(key, key.target);

const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
const add = (p, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m; };
const bx = (p, w, h, d, mat, x, y, z, cast = true) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast);
const rb = (p, w, h, d, mat, x, y, z, r = 0.1, cast = true) => add(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), mat, x, y, z, cast);
const cy = (p, r0, r1, h, mat, x, y, z, s = 24) => add(p, new THREE.CylinderGeometry(r0, r1, h, s), mat, x, y, z);
const sp = (p, r, mat, x, y, z) => add(p, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);

// ---------------- characters ----------------
const star = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2 - PI / 2, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
const word = (t, col = "#fff", size = 52) => (g, w, h) => { g.fillStyle = col; g.font = `900 ${size}px sans-serif`; g.textAlign = "center"; g.fillText(t, w / 2, 150); };
const zoe = makeChar({ skin: "#b97b50", hair: "curly", hairColor: "#2a1712", lashes: true, shirtColor: "#17a398", sleeves: "long", pants: "#2f4a7d", shoes: "#ff6b57",
  shirt: (g, w) => { g.strokeStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.arc(w / 2 - 10, 120, 34, 0, 7); g.stroke(); g.lineCap = "round"; g.lineWidth = 15; g.beginPath(); g.moveTo(w / 2 + 16, 148); g.lineTo(w / 2 + 48, 184); g.stroke(); } });
const driver = makeChar({ skin: "#e2ae86", hair: "slick", hairColor: "#8d8f97", shirtColor: "#2b3f66", pants: "#3a3f49", shoes: "#1f1f22",
  shirt: (g, w, h) => { g.fillStyle = "#dfe6ef"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 74); g.lineTo(w / 2 + 44, 0); g.fill(); g.fillStyle = "#c33d3d"; g.fillRect(w / 2 - 9, 26, 18, 130); g.fillStyle = "#f4c531"; g.fillRect(150, 84, 62, 26); g.fillStyle = "#2b3f66"; g.font = "bold 19px sans-serif"; g.fillText("BUS 9", 153, 104); } });
{ // cap + moustache
  const capM = sm("#24365a", { roughness: 0.6 }), h = driver.head;
  const top = cy(h, 0.86, 0.8, 0.42, capM, 0, 1.32, -0.02, 40); top.rotation.x = -0.05;
  const br = cy(h, 0.72, 0.74, 0.09, sm("#16181d", { roughness: 0.25 }), 0, 1.13, 0.34, 40); br.scale.z = 0.9; br.rotation.x = 0.12;
  cy(h, 0.815, 0.815, 0.12, sm("#f4c531"), 0, 1.17, -0.02, 40);
  for (const s of [-1, 1]) { const m = rb(h, 0.4, 0.15, 0.14, sm("#8d8f97", { roughness: 0.8 }), s * 0.18, 0.4, 0.65, 0.07); m.rotation.set(0, s * 0.3, -s * 0.22); }
}
const max = makeChar({ skin: "#f1c7a0", hair: "spiky", hairColor: "#e8c04c", shirtColor: "#4fae4b", sleeves: "short", pants: "#50453c", shoes: "#fff",
  shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 4; i++) g.fillRect(0, 70 + i * 48, w, 18); } });
const ruby = makeChar({ skin: "#f5d3b8", hair: "long", hairColor: "#c1401f", lashes: true, shirtColor: "#8b52c9", pants: "#3b3550", shoes: "#f4c531", shirt: (g, w) => star(g, w / 2, 128, 52, "#ffd84d") });
const owen = makeChar({ skin: "#7d4f33", hair: "short", hairColor: "#141212", glasses: true, shirtColor: "#f08a24", sleeves: "short", pants: "#34495e", shoes: "#c0392b", shirt: word("ZAP") });
const mia = makeChar({ skin: "#efc39b", hair: "pigtails", hairColor: "#1c1c22", bow: "#4fc3f7", lashes: true, shirtColor: "#ff7eb0", pants: "#6a5acd", shoes: "#fff", shirt: (g, w) => { g.fillStyle = "#fff"; for (const [x, y] of [[90, 90], [165, 110], [110, 170], [175, 190]]) { g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); } } });
const theo = makeChar({ skin: "#d8a077", hair: "short", hairColor: "#6b4223", shirtColor: "#d33f49", pants: "#2c2c35", shoes: "#eee", shirt: word("9", "#fff", 110) });
const pj = (g, w, h) => { for (const [x, y] of [[60, 70], [190, 90], [120, 140], [60, 200], [200, 205]]) star(g, x, y, 17, "#ffe27a"); };
const leoP = { skin: "#f3cba5", hair: "spiky", hairColor: "#7a3f1d" };
const leo = makeChar({ ...leoP, shirtColor: "#4a78c9", pants: "#4a78c9", shirt: pj });
const leoOut = makeChar({ ...leoP, shirtColor: "#f2b632", pants: "#3c5a85", shoes: "#e34b3d", shirt: word("LEO", "#7a3f1d", 60) });
const CH = [zoe, driver, max, ruby, owen, mia, theo, leo, leoOut];
for (const ch of CH) scene.add(ch.root);
const castM = sm("#f7f7f2", { roughness: 0.95, map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,.09)"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16 - 10); g.stroke(); } }) });
for (const l of leo.legs) rb(l, 1.2, 1.75, 1.22, castM, 0, -1.2, 0.02, 0.25);
rb(leoOut.legs[1], 1.16, 0.9, 1.2, castM, 0, -1.55, 0.05, 0.2);
for (const [ch, col] of [[zoe, "#ffb02e"], [leoOut, "#3b7dd8"]]) { const b = new THREE.Group(); ch.hips.add(b); rb(b, 1.7, 1.75, 0.75, sm(col, { roughness: 0.7 }), 0, 1.05, -0.85, 0.25); rb(b, 1.2, 0.75, 0.3, sm(col, { roughness: 0.7 }), 0, 0.7, -1.3, 0.12); ch.extras.bag = b; }
{ // crutches: left arm + right arm
  const wood = sm("#c98b4d"), pad = sm("#444"); const cr = [];
  for (const i of [0, 1]) { const g = new THREE.Group(); leoOut.arms[i].add(g); for (const s of [-.16, .16]) cy(g, 0.06, 0.06, 2.4, wood, s, -0.9, 0.62, 8); cy(g, 0.07, 0.08, 1.8, wood, 0, -2.9, 0.62, 10); rb(g, 0.55, 0.16, 0.24, pad, 0, 0.32, 0.62, .07); rb(g, 0.42, 0.1, 0.14, pad, 0, -1.75, 0.62, .04); cy(g, 0.13, 0.15, 0.2, pad, 0, -3.8, 0.62, 12); cr.push(g); }
  leoOut.extras.cr0 = cr[0]; leoOut.extras.cr1 = cr[1];
  // magnifier
  const m = new THREE.Group(); zoe.hips.add(m); const gold = sm("#d4a017", { metalness: .7, roughness: .25 }), LP = V(.3, 2.78, 1.3);
  const t = add(m, new THREE.TorusGeometry(.62, .09, 12, 40), gold); t.position.copy(LP);
  const eye = add(m, new THREE.CircleGeometry(.6, 40), sm("#fff", { roughness: .25, map: cvTex(256, 256, (g) => { g.fillStyle = "#c98a5e"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 9; g.beginPath(); g.ellipse(128, 138, 78, 88, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#111"; g.beginPath(); g.arc(128, 142, 42, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(112, 124, 15, 0, 7); g.fill(); g.lineCap = "round"; for (const a of [-.6, 0, .6]) { g.beginPath(); g.moveTo(128 + Math.sin(a) * 78, 138 - Math.cos(a) * 90); g.lineTo(128 + Math.sin(a) * 98, 138 - Math.cos(a) * 118); g.stroke(); } }) })); eye.position.copy(LP);
  const A = V(.72, 2.32, 1.33), B = V(1.42, 1.5, 1.95), hd = cy(m, .1, .12, A.distanceTo(B) + .5, sm("#5b3a22"), 0, 0, 0, 12); hd.position.copy(A).lerp(B, .6); hd.quaternion.setFromUnitVectors(V(0, 1, 0), A.clone().sub(B).normalize()); zoe.extras.mag = m;
  const w = new THREE.Group(); driver.arms[0].add(w); rb(w, 1.02, 0.24, 1.02, sm("#5b3a22"), 0, -1.55, 0, 0.05); const f = cy(w, 0.3, 0.3, 0.1, sm("#f4c531", { metalness: .7, roughness: .3 }), 0, -1.55, 0.54); f.rotation.x = PI / 2; const f2 = cy(w, 0.24, 0.24, 0.11, sm("#fff"), 0, -1.55, 0.55); f2.rotation.x = PI / 2;
  const wr = new THREE.Group(); owen.arms[1].add(wr); rb(wr, 0.2, 0.3, 1.8, sm("#aab2bd", { metalness: .8, roughness: .3 }), 0, -2.0, .7, .08); rb(wr, 0.26, 0.75, 0.5, sm("#aab2bd", { metalness: .8, roughness: .3 }), 0, -2.0, 1.7, .12); owen.extras.wr = wr;
}
// spy costume on Ruby's theory: a dedicated avatar
const spy = makeChar({ skin: "#e8b98e", hair: "short", hairColor: "#111", shirtColor: "#8a7350", pants: "#6d5a3e", shoes: "#1a1a1a", shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(w / 2 - 4, 0, 8, h); g.fillStyle = "#4a3b26"; g.fillRect(0, 176, w, 26); g.fillStyle = "#2b2b2b"; for (const y of [60, 120, 225]) for (const x of [90, 166]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } } });
{ const h = spy.head, fe = sm("#4a3b26", { roughness: .8 }); cy(h, 1.25, 1.25, 0.1, fe, 0, 1.12, 0, 40); cy(h, 0.72, 0.84, 0.65, fe, 0, 1.45, 0, 40); cy(h, 0.855, 0.855, 0.16, sm("#1a1a1a"), 0, 1.2, 0, 40); for (const s of [-1, 1]) rb(h, 0.52, 0.34, 0.12, sm("#0c0c0f", { roughness: .1 }), s * 0.29, 0.72, 0.62, .1); rb(h, .2, .08, .1, sm("#0c0c0f"), 0, .76, .68, .03); }
CH.push(spy); scene.add(spy.root);

// ---------------- hand-made signs ----------------
const card = "#fffdf3";
function signTex(lines, o = {}) {
  return cvTex(720, 480, (g, w, h) => {
    g.fillStyle = o.bg || card; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = o.col || "#1d2a57";
    const n = lines.length, s = o.size || (n > 1 ? 150 : 190); g.font = `${s}px Marker`;
    lines.forEach((l, i) => { g.save(); g.translate(w / 2, h / 2 + (i - (n - 1) / 2) * s * 1.05 + (o.dy || 0)); g.rotate(i % 2 ? 0.02 : -0.025); g.fillText(l, 0, 0, w - 60); g.restore(); });
    o.draw && o.draw(g, w, h);
  });
}
const pen = (g, col, lw = 12) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = "round"; g.fillStyle = col; };
const horse = (g) => { pen(g, "#7a4a25", 14); g.beginPath(); g.ellipse(360, 260, 150, 62, 0.05, 0, 7); g.stroke();
  for (const [x, dx] of [[250, -30], [300, 14], [430, -10], [480, 40]]) { g.beginPath(); g.moveTo(x, 310); g.lineTo(x + dx, 420); g.stroke(); }
  g.beginPath(); g.moveTo(490, 230); g.lineTo(540, 120); g.stroke(); g.beginPath(); g.ellipse(585, 110, 66, 36, 0.3, 0, 7); g.stroke(); g.beginPath(); g.arc(575, 98, 15, 0, 7); g.stroke(); g.beginPath(); g.arc(612, 100, 9, 0, 7); g.stroke();
  g.beginPath(); g.arc(610, 122, 18, 0.1, 2.6); g.stroke(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(212, 240); g.lineTo(120 - i * 5, 170 + i * 36); g.stroke(); }
  g.beginPath(); g.moveTo(545, 80); g.lineTo(535, 36); g.lineTo(572, 72); g.stroke(); g.font = "64px Marker"; g.fillStyle = "#c0392b"; g.fillText("HORSE", 230, 70); };
const fish = (g) => { pen(g, "#1a8bbf", 12); g.beginPath(); g.ellipse(350, 370, 110, 45, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(460, 370); g.lineTo(530, 325); g.lineTo(530, 415); g.closePath(); g.stroke(); g.beginPath(); g.arc(285, 360, 8, 0, 7); g.fill(); };
let SIGN = {};
const holder = {};
function buildSigns() {
  SIGN = {
    who: signTex(["WHO", "ARE YOU?"], { col: "#c0392b" }), fish: signTex(["FISH."], { dy: -90, draw: fish, col: "#1d2a57" }),
    leo: signTex(["I'M LEO!"], { col: "#1f7a3d", size: 170 }), legs: signTex(["BROKE", "BOTH LEGS"], { col: "#1f7a3d" }), lunch: signTex(["WHAT'S", "FOR LUNCH?"], { col: "#1f7a3d", size: 130 }),
    never: signTex(["NEVER MIND.", "I'M STAYING", "HOME."], { col: "#1f7a3d", size: 108 }),
    horse: signTex([], { draw: horse }), joke: signTex(["KNOCK", "KNOCK!"], { bg: "#fff3a8", col: "#b3227a" }), joke2: signTex(["WHY DID THE", "BUS STOP?"], { bg: "#d8f3ff", size: 105 }),
    hi: signTex(["HI LEO!"], { bg: "#ffd9e8", col: "#6a2bb0", size: 160 }), sun: signTex([], { bg: "#d8f3ff", draw: (g) => { pen(g, "#f39c12", 16); g.beginPath(); g.arc(360, 240, 92, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.beginPath(); g.moveTo(360 + Math.cos(a) * 120, 240 + Math.sin(a) * 120); g.lineTo(360 + Math.cos(a) * 180, 240 + Math.sin(a) * 180); g.stroke(); } pen(g, "#222", 9); g.beginPath(); g.arc(360, 250, 48, .2, PI - .2); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(360 + s * 32, 215, 9, 0, 7); g.fill(); } } }),
    robot: signTex([], { bg: "#e6ffd9", draw: (g) => { pen(g, "#444", 14); g.strokeRect(260, 60, 200, 140); g.strokeRect(230, 225, 260, 170); pen(g, "#d33f49", 12); for (const s of [-1, 1]) { g.beginPath(); g.arc(360 + s * 45, 120, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(360 + s * 130, 260); g.lineTo(360 + s * 220, 180); g.stroke(); } g.strokeRect(315, 160, 90, 16); star(g, 360, 310, 50, "#f1c40f"); } }),
    well: signTex(["GET WELL", "SOON!"], { bg: "#ffe3c2", col: "#c0392b", size: 130 }), miss: signTex(["SEAT 14", "= LEO"], { bg: "#fffdf3", col: "#1d2a57", size: 135 }), wb: signTex(["WELCOME", "BACK!"], { bg: "#fff3a8", col: "#c0392b", size: 140 }),
  };
  const back = sm("#e9dfc6", { roughness: .95 });
  for (const ch of [zoe, max, ruby, owen, mia, theo, leo]) { const fm = sm("#fff", { roughness: .9, map: SIGN.who, emissive: "#fff", emissiveMap: SIGN.who, emissiveIntensity: .32 }); const m = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.47, 0.08), [back, back, back, back, fm, back]); m.castShadow = m.receiveShadow = true; m.position.set(0, 1.0, 2.1); ch.hips.add(m); ch.extras.sign = m; ch.signMat = fm; }
}
function hold(ch, k, lt = 0, up = 1) { ch.extras.sign.visible = up > .02; ch.signMat.map = ch.signMat.emissiveMap = SIGN[k]; ch.extras.sign.position.set(0, lerp(ch === leo ? .1 : -1.6, ch === leo ? .85 : .78, up) + Math.sin(lt * 3) * 0.05, 2.1); ch.extras.sign.rotation.z = Math.sin(lt * 2.1) * 0.03; ch.arms[0].rotation.set(lerp(-.6, -1.38, up), 0, 0); ch.arms[1].rotation.set(lerp(-.6, -1.38, up), 0, 0); }

// ---------------- the bus ----------------
const BUS = new THREE.Group(); scene.add(BUS);
const G = new THREE.Group(); scene.add(G); // scenery, slides along z when the bus drives
const REF = { shell: [], wheels: [] };
const ROW = (r) => -14 + (r - 1) * 5;
function buildBus() {
  const Y = sm("#f6b21b", { roughness: .35 }), IN = sm("#fff1cf", { roughness: .7 }), low = new THREE.MeshStandardMaterial({ map: paint("#9fc4b8", [6, 1]), roughness: .7 }), BL = sm("#1b1c20", { roughness: .4 }), CR = sm("#cfd5db", { metalness: .85, roughness: .25 });
  const shell = (w, h, d, m, x, y, z) => { const b = bx(BUS, w, h, d, m, x, y, z, false); REF.shell.push(b); return b; };
  const floorT = new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g, w, h) => { g.fillStyle = "#59636e"; g.fillRect(0, 0, w, h); g.fillStyle = "#4b545e"; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 0, 6, h); }, [4, 1]), roughness: .7 });
  shell(10.8, .3, 44, floorT, -1.1, -.15, -2); shell(2.2, .3, 1.5, floorT, 5.4, -.15, -23.25); shell(2.2, .3, 38.5, floorT, 5.4, -.15, .75);
  shell(2.9, .06, 38, sm("#3f4851"), 0, .03, 1); for (const s of [-1, 1]) shell(.1, .08, 38, sm("#f6b21b"), s * 1.45, .05, 1);
  shell(1.1, .3, 4, floorT, 4.85, -.95, -20.5); shell(1.1, .3, 4, floorT, 5.95, -1.75, -20.5); for (const [x, y] of [[4.35, -.5], [5.4, -1.35]]) shell(.1, .9, 4, IN, x, y, -20.5); for (const [x, y] of [[4.32, -.02], [5.42, -.82], [6.48, -1.62]]) shell(.14, .07, 4, sm("#f6d21b"), x, y, -20.5);
  // side walls: outer yellow skin + inner panel
  const wall = (s, z0, z1, y0, y1, inner = IN) => { const L = z1 - z0, z = (z0 + z1) / 2, H = y1 - y0, y = (y0 + y1) / 2; shell(.16, H, L, Y, s * 6.62, y, z); shell(.16, H, L, inner, s * 6.46, y, z); };
  for (const s of [-1, 1]) {
    const z0 = s > 0 ? -18.5 : -24;
    wall(s, z0, 20, 0, 3.3, low); wall(s, -24, 20, 7.2, 9.1); shell(.16, 1.7, 20 - z0, Y, s * 6.62, -.85, (20 + z0) / 2);
    if (s > 0) wall(s, -24, -22.5, -1.7, 7.2); else wall(s, -24, -23.2, 3.3, 7.2);
    for (let k = 0; k <= 7; k++) wall(s, -17 + k * 5, -16 + k * 5, 3.3, 7.2); wall(s, 19, 20, 3.3, 7.2); wall(s, s > 0 ? -18.5 : -18, -17, 3.3, 7.2);
    for (let r = 1; r <= 7; r++) { const z = ROW(r); bx(BUS, .3, .12, 4.1, BL, s * 6.54, 3.36, z); bx(BUS, .3, .12, 4.1, BL, s * 6.54, 7.14, z); if (s < 0) bx(BUS, .1, .1, 4.0, BL, s * 6.54, 5.9, z); }
    for (const y of [2.4, .6, -.9]) shell(.06, .22, 20 - z0, BL, s * 6.72, y, (20 + z0) / 2);
    const r = shell(2.6, .2, 44, Y, s * 5.55, 9.35, -2); r.rotation.z = -s * .28;
    const t = add(BUS, new THREE.PlaneGeometry(17, 1.5), sm("#fff", { transparent: true, map: cvTex(1360, 120, (g, w, h) => { g.fillStyle = "#1b1c20"; g.font = "900 100px sans-serif"; g.textAlign = "center"; g.fillText("SCHOOL BUS", w / 2, 95); }) }), s * 6.72, 8.2, 2, false); t.rotation.y = s * PI / 2;
    for (const z of [12.5, -27]) { const wh = cy(BUS, 1.65, 1.65, 1.1, sm("#17181a", { roughness: .9 }), s * 5.95, RD + 1.65, z, 36); wh.rotation.z = PI / 2; const hub = cy(BUS, .8, .8, 1.16, CR, s * 5.97, RD + 1.65, z, 8); hub.rotation.z = PI / 2; REF.wheels.push(wh, hub); const arch = add(BUS, new THREE.CylinderGeometry(2.05, 2.05, .14, 36), BL, s * 6.64, RD + 1.75, z, false); arch.rotation.z = PI / 2; if (z < 0) arch.position.x = s * 5.32; }
  }
  shell(10.8, .2, 44, Y, 0, 9.68, -2); shell(12.9, .1, 44, sm("#fff8e6"), 0, 9.05, -2);
  for (let k = 0; k < 6; k++) bx(BUS, 1.4, .1, 3, sm("#fff", { emissive: "#fffbe8", emissiveIntensity: .9 }), 0, 8.98, -16 + k * 6.6, false);
  // rear wall
  shell(13.2, 4.2, .3, Y, 0, 1.1, 20.15); shell(13, 3.6, .1, low, 0, 1.8, 19.98); shell(13.2, 2.2, .3, IN, 0, 8.1, 20.05); for (const x of [-5.4, 0, 5.4]) { shell(2.4, 3.8, .3, IN, x, 5.2, 20.05); shell(2.4, 3.8, .1, Y, x, 5.2, 20.27); } shell(13.2, 1, .3, IN, 0, 3.6, 20.05); shell(13.2, 2.4, .1, Y, 0, 8.2, 20.27); shell(13.2, 1, .1, Y, 0, 3.6, 20.27);
  { const t = add(BUS, new THREE.PlaneGeometry(9, 1.1), sm("#fff", { map: cvTex(900, 110, (g, w, h) => { g.fillStyle = "#1b1c20"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd21f"; g.font = "900 84px sans-serif"; g.textAlign = "center"; g.fillText("SCHOOL BUS", w / 2, 86); }) }), 0, 8.3, 20.36, false); rb(BUS, 12.6, 1, .6, BL, 0, -1.3, 20.5, .2); for (const y of [2.6, .9]) shell(13.2, .24, .06, BL, 0, y, 20.33);
    for (const x of [-5.4, 5.4]) { for (const [y, c] of [[2, "#d3202a"], [.2, "#ff7a1a"]]) { const l = cy(BUS, .55, .55, .2, sm(c, { emissive: c, emissiveIntensity: .35 }), x, y, 20.42, 24); l.rotation.x = PI / 2; } } for (const x of [-1.9, 1.9]) shell(.1, 7.4, .06, BL, x, 3.2, 20.35); }
  // front wall, dash, hood
  shell(13.2, 3.1, .3, Y, 0, 1.55, -24.1); shell(13, 3.1, .1, IN, 0, 1.55, -23.9); shell(13.2, 1.4, .3, Y, 0, 8.6, -24.1); for (const s of [-1, 1]) shell(.7, 5.2, .3, Y, s * 6.3, 5.5, -24.1); REF.pillar = shell(.25, 4.9, .25, BL, 0, 5.4, -24.1); shell(13.2, 1.6, .3, Y, 0, -.8, -24.1);
  rb(BUS, 11.5, 1, 1.5, sm("#30343b"), -.6, 2.7, -23.2, .25);
  rb(BUS, 10.4, 4.2, 8, Y, 0, .7, -28, .6); rb(BUS, 7.2, 2.6, .3, BL, 0, .4, -32, .1); for (let k = 0; k < 5; k++) bx(BUS, 6.8, .14, .1, CR, 0, -.6 + k * .5, -32.18); for (const s of [-1, 1]) { const l = cy(BUS, .62, .62, .3, sm("#fff", { emissive: "#fff6d0", emissiveIntensity: .7 }), s * 4.4, 1.2, -32, 28); l.rotation.x = PI / 2; rb(BUS, .9, .5, .5, sm("#ff7a1a", { emissive: "#ff5a00", emissiveIntensity: .4 }), s * 4.4, 2.2, -31.8, .1); } rb(BUS, 11.6, .9, .6, BL, 0, -1.5, -32.3, .2);
  { const sg = add(BUS, new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicMaterial({ map: cvTex(800, 100, (g, w, h) => { g.fillStyle = "#1b1c20"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd21f"; g.font = "900 74px sans-serif"; g.textAlign = "center"; g.fillText("SCHOOL BUS", w / 2, 76); }) }), 0, 8.65, -24.28, false); sg.rotation.y = PI; }
  REF.red = sm("#ff2d20", { emissive: "#ff1500", emissiveIntensity: .3 }); for (const s of [-1, 1]) { const l = cy(BUS, .42, .42, .3, REF.red, s * 5.2, 8.65, -24.3, 20); l.rotation.x = PI / 2; }
  // steering wheel, driver seat, lever, rail
  const st = add(BUS, new THREE.TorusGeometry(1.15, .11, 10, 36), BL, -3, 3.55, -22.05); st.rotation.x = .75; bx(BUS, 2.1, .1, .15, BL, -3, 3.55, -22.05).rotation.x = .75;
  rb(BUS, 2.7, .6, 2.4, sm("#3b4048"), -3, 1.6, -18.9, .2); rb(BUS, 2.7, 4.2, .55, sm("#3b4048"), -3, 3.4, -17.4, .25); cy(BUS, .5, .7, 1.4, BL, -3, .7, -18.9);
  REF.lever = new THREE.Group(); REF.lever.position.set(.3, 2.9, -22.3); BUS.add(REF.lever); cy(REF.lever, .08, .08, 1.7, CR, 0, .8, 0, 10); sp(REF.lever, .24, sm("#d33f49", { roughness: .2 }), 0, 1.7, 0);
  for (const x of [-1.5, 3.4]) { cy(BUS, .08, .08, 9, CR, x, 4.5, -17, 12); } 
  // folding doors (two leaves)
  REF.door = [];
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(6.55, -1.7, -20.5 + s * 2); BUS.add(h); const lf = new THREE.Group(); lf.position.z = -s * 1; h.add(lf); for (const [w, hh, y, z] of [[2, .5, .25, 0], [2, .4, 8.65, 0], [2, .3, 4.3, 0], [.25, 8.8, 4.45, -.87], [.25, 8.8, 4.45, .87]]) bx(lf, .14, hh, w, BL, 0, y, z); const gl = bx(lf, .05, 8, 1.6, sm("#bfe3f5", { transparent: true, opacity: .3, roughness: .05 }), 0, 4.4, 0, false); REF.door.push([h, s]); }
  // stop arm
  REF.arm = new THREE.Group(); REF.arm.position.set(-6.75, 2, -16.5); BUS.add(REF.arm); const oc = cy(REF.arm, 1, 1, .1, sm("#d3202a"), 0, 0, 0, 8);
  // seats
  const seatT = (a, b) => new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < 5; i++) g.fillRect(i * 52 + 24, 0, 5, h); }), roughness: .55 });
  const grn = seatT("#35705f", "#2b5c4e"), red = seatT("#d63a35", "#b52b28"); const leg = sm("#6c747d", { metalness: .6 });
  for (let r = 1; r <= 7; r++) for (const s of [-1, 1]) {
    const n = (r - 1) * 2 + (s < 0 ? 1 : 2), z = ROW(r), m = n === 14 ? red : grn, x = s * 4.15;
    rb(BUS, 4.2, .65, 2.5, m, x, 1.38, z, .22); const bk = rb(BUS, 4.2, 2.7, .55, m, x, 2.85, z + 1.35, .24); bk.rotation.x = .07;
    for (const q of [-1.6, 1.6]) bx(BUS, .16, 1.1, 1.8, leg, x + q, .55, z);
    const pl = add(BUS, new THREE.CircleGeometry(.62, 32), new THREE.MeshStandardMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = n === 14 ? "#d63a35" : "#23423a"; g.font = "900 74px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 64, 70); }), roughness: .4 }), x, 3.3, z + 1.03, false); pl.rotation.y = PI; pl.rotation.x = -.07;
  }
  // signs waiting on seat 14 for the finale
  REF.notes = new THREE.Group(); BUS.add(REF.notes);
  const nt = (k, w, x, y, z, rx, ry, rz) => { const m = add(REF.notes, new THREE.BoxGeometry(w, w * .667, .05), sm("#fff", { map: SIGN[k], roughness: .9 }), x, y, z); m.rotation.set(rx, ry, rz); };
  nt("wb", 2.3, 4.2, 3.55, ROW(7) + .92, 0, PI, .04); nt("horse", 1.5, 3.0, 2.35, ROW(7) + .85, .1, PI, -.12); nt("sun", 1.5, 5.3, 2.4, ROW(7) + .85, .1, PI, .14);
  nt("hi", 1.6, 5.2, 5.3, ROW(7) + 1.6 + 1.9, 0, PI, -.08); nt("robot", 1.6, 3.2, 5.6, ROW(7) + 3.5, 0, PI, .08); nt("miss", 1.7, 4.2, 1.78, ROW(7) - .5, -PI / 2, 0, PI + .1); nt("well", 1.5, 5.1, 7.4, ROW(7) + 3.5, 0, PI, .06); nt("joke", 1.5, 3.4, 7.3, ROW(7) + 3.5, 0, PI, -.05);
}
function doors(k) { for (const [h, s] of REF.door) h.rotation.y = s * k * 1.45; REF.lever.rotation.z = lerp(.5, -.5, k); }

// ---------------- the street + the yellow house ----------------
const HZ = 8; // z of Leo's window when the bus is parked
const SEAS = {
  fall: { grass: "#a9ad4c", leaf: ["#e58b2b", "#d85f2a", "#efb93b"], sky: ["#2f8fe8", "#a9d8ff"], roof: null, snow: 0 },
  winter: { grass: "#eef4fb", leaf: ["#eaf2fb", "#f7fbff", "#dfeaf6"], sky: ["#6fa9e0", "#cfe6fb"], snow: 1 },
  spring: { grass: "#6cc24a", leaf: ["#ffb3d1", "#59b84f", "#ffc9de"], sky: ["#1f86ec", "#9fd8ff"], snow: 0 },
};
const MAT = { grass: null, leaf: [], sky: {}, snowcap: sm("#f8fbff", { roughness: .95 }) };
function siding(col, rep = [4, 4]) { return new THREE.MeshStandardMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.08)"; for (let i = 0; i < 6; i++) g.fillRect(0, i * 21.3 + 17, w, 4); }, rep), roughness: .8 }); }
function shingle(col) { return new THREE.MeshStandardMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = (x + y) % 3 ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.07)"; g.fillRect(x * 16 - (y % 2) * 8, y * 16, 15, 14); } }, [.35, .35]), roughness: .75 }); }
function buildStreet() {
  const skyG = new THREE.SphereGeometry(260, 32, 16);
  for (const k of ["fall", "winter", "spring", "night"]) { const cs = k === "night" ? ["#0c1440", "#39467f"] : SEAS[k].sky; MAT.sky[k] = cvTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h * .55); gr.addColorStop(0, cs[0]); gr.addColorStop(1, cs[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(5); if (k === "night") { g.fillStyle = "#fff"; for (let i = 0; i < 260; i++) { g.globalAlpha = .3 + r() * .7; g.fillRect(r() * w, r() * h * .5, 2, 2); } g.globalAlpha = 1; g.fillStyle = "#fff6d5"; g.beginPath(); g.arc(500, 175, 13, 0, 7); g.fill(); } else { g.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 16; i++) { const x = r() * w, y = 110 + r() * 95; for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(x + q * 11, y + Math.sin(q * 1.4) * 3, 13 + r() * 6, 6 + r() * 3, 0, 0, 7); g.fill(); } } } }); }
  REF.sky = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: MAT.sky.fall })); scene.add(REF.sky);
  MAT.grass = new THREE.MeshStandardMaterial({ roughness: .95, map: cvTex(256, 256, (g, w, h) => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, w, h); const r = rng(2); for (let i = 0; i < 1500; i++) { g.fillStyle = r() > .5 ? "#dedede" : "#fff"; g.fillRect(r() * w, r() * h, 3, 7); } }, [40, 60]) });
  const gr = add(G, new THREE.PlaneGeometry(300, 440), MAT.grass, 0, RD - .05, 0, false); gr.rotation.x = -PI / 2;
  const road = add(G, new THREE.PlaneGeometry(26, 440), new THREE.MeshStandardMaterial({ roughness: .9, map: cvTex(256, 256, (g, w, h) => { g.fillStyle = "#565a63"; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 1300; i++) { g.fillStyle = r() > .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; g.fillRect(r() * w, r() * h, 3, 3); } g.fillStyle = "#f3d04a"; g.fillRect(123, 40, 7, 150); }, [1, 24]) }), -3.6, RD, 0, false); road.rotation.x = -PI / 2;
  const wk = new THREE.MeshStandardMaterial({ roughness: .85, map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#dad9d2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b7b6ae"; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [1, 88]) });
  for (const x of [12, -19.2]) { bx(G, 5, .4, 440, wk, x, RD + .1, 0, false); bx(G, .5, .5, 440, sm("#bfc0ba"), x - Math.sign(x) * 2.7, RD + .1, 0, false); }
  for (const i of [0, 1, 2]) MAT.leaf.push(sm("#fff", { roughness: .9, flatShading: true }));
  const tree = (x, z, s = 1) => { const t = new THREE.Group(); t.position.set(x, RD, z); t.scale.setScalar(s); G.add(t); cy(t, .35, .5, 5, sm("#6f4b30", { roughness: .9 }), 0, 2.5, 0, 9); for (let k = 0; k < 5; k++) { const b = add(t, new THREE.IcosahedronGeometry(1.7 + (k % 2) * .5, 1), MAT.leaf[k % 3], Math.sin(k * 2.2) * 1.5, 5.4 + (k % 3) * 1.1, Math.cos(k * 2.2) * 1.5); } };
  for (let i = -8; i < 9; i++) { if (i !== 0 && i !== 1) tree(17, i * 13 - 3, 1); tree(-24, i * 13 + 4, 1.05); }
  tree(19.5, HZ - 15.5, 1.1);
  const lampP = sm("#2f3438", { metalness: .5 }); for (let i = -4; i < 5; i++) { cy(G, .14, .18, 9, lampP, -17.4, RD + 4.5, i * 24, 10); sp(G, .45, sm("#fff7d6", { emissive: "#ffe9a0", emissiveIntensity: .8 }), -17.4, RD + 9.2, i * 24); }
  // generic neighbours
  const gable = (w, d, hgt) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, hgt); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  MAT.snowRoofs = [];
  const roofOn = (p, w, d, hgt, y, col) => { const r = add(p, gable(w, d, hgt), shingle(col), 0, y, -d / 2); const s = add(p, gable(w + .1, d + .1, hgt + .25), MAT.snowcap, 0, y + .12, -d / 2 - .05); MAT.snowRoofs.push(s); return r; };
  const winM = sm("#a9d6f2", { roughness: .1, metalness: .3 }), WHT = sm("#ffffff");
  const win = (p, x, y, z, w = 2.6, h = 2.8, sh = null) => { rb(p, w + .5, h + .5, .2, WHT, x, y, z, .05); bx(p, w, h, .1, winM, x, y, z + .1, false); bx(p, .12, h, .1, WHT, x, y, z + .16, false); bx(p, w, .12, .1, WHT, x, y, z + .16, false); if (sh) for (const s of [-1, 1]) rb(p, .75, h + .4, .14, sh, x + s * (w / 2 + .7), y, z + .05, .04); };
  const cols = [["#cfe3f7", "#3f5f9e"], ["#f7d0d8", "#6b3f8a"], ["#e3f2cf", "#8a5a3f"], ["#f4efe6", "#4c5a66"], ["#ffd9b8", "#7c3b2d"]];
  const house = (x, z, ry, i) => { const [wc, rc] = cols[i % 5], h = new THREE.Group(); h.position.set(x, RD, z); h.rotation.y = ry; G.add(h); bx(h, 14, 10, 11, siding(wc), 0, 5, 0); roofOn(h, 16, 13, 5, 10, rc); rb(h, 2.4, 4.8, .3, sm(["#7a4b2a", "#c0392b", "#2c5f8a"][i % 3]), -2.6, 2.6, 5.6); rb(h, 3.8, .5, 1.8, sm("#cfcfc8"), -2.6, .25, 6.2); const sm2 = sm(rc); win(h, 3.2, 3.2, 5.55, 3, 2.8, sm2); win(h, 3.2, 7.6, 5.55, 2.6, 2.6, sm2); win(h, -3.2, 7.6, 5.55, 2.6, 2.6, sm2); };
  for (let i = -4; i < 6; i++) { house(-34, i * 21 + 6, PI / 2, i + 7); if (i !== 0) house(29, i * 21 + HZ - 1, -PI / 2, i + 5); }
  // ----- THE yellow house (front at x = 21, faces the bus) -----
  const Hs = new THREE.Group(); Hs.position.set(0, 0, HZ); G.add(Hs); REF.house = Hs;
  const Ys = siding("#ffd23f", [2, 2]), X0 = 21, top = 10.6, WY0 = 4.7, WY1 = 9.5, WZ = 3.1; // window opening |z| < WZ
  const fw = (z0, z1, y0, y1) => { const m = Ys.clone(); m.map = Ys.map.clone(); m.map.repeat.set((z1 - z0) / 4, (y1 - y0) / 4); m.map.needsUpdate = true; return bx(Hs, .5, y1 - y0, z1 - z0, m, X0 + .25, (y0 + y1) / 2, (z0 + z1) / 2); };
  fw(-11, 5, RD, WY0); fw(-11, 5, WY1, top); fw(-11, -WZ, WY0, WY1); fw(WZ, 5, WY0, WY1);
  bx(Hs, 11, top - RD, .5, Ys, X0 + 5.5, (top + RD) / 2, 5); bx(Hs, 11, top - RD, .5, Ys, X0 + 5.5, (top + RD) / 2, -11);
  { const rg = new THREE.Group(); rg.position.set(X0 + 5.5, 0, -3); rg.rotation.y = -PI / 2; Hs.add(rg); roofOn(rg, 18.5, 13, 6, top, "#a5402f"); const at = add(rg, gable(16, .5, 5.2), Ys, 0, top, 5.2); win(rg, 0, top + 1.9, 5.75, 1.6, 1.6); bx(rg, 1.6, 4, 1.6, sm("#9c5240"), 5, top + 4.4, -2); }
  // window trim, sill, flower box, blue shutters
  for (const s of [-1, 1]) { bx(Hs, .3, WY1 - WY0 + .8, .4, WHT, X0 - .1, (WY0 + WY1) / 2, s * (WZ + .2)); rb(Hs, .2, WY1 - WY0 + .4, 1.5, sm("#2f6db3"), X0 - .1, (WY0 + WY1) / 2, s * (WZ + 1.2), .05); }
  bx(Hs, .3, .4, WZ * 2 + .8, WHT, X0 - .1, WY1 + .2, 0); bx(Hs, .8, .3, WZ * 2 + 1.2, WHT, X0 - .25, WY0 - .12, 0);
  rb(Hs, .9, .8, 5, sm("#8a5a35"), X0 - .7, WY0 - .75, 0, .1); REF.flow = new THREE.Group(); Hs.add(REF.flow); for (let i = 0; i < 9; i++) sp(REF.flow, .26, sm(["#ff5d73", "#ffffff", "#ff9f1c"][i % 3]), X0 - .7 + (i % 2) * .2, WY0 - .2, -2.1 + i * .53);
  // ground floor: door, porch, window
  { const fg = new THREE.Group(); fg.position.set(X0, RD, 0); fg.rotation.y = -PI / 2; Hs.add(fg); rb(fg, 2.9, 5.2, .3, sm("#c0392b"), -6.4, 3.1, .1); rb(fg, 3.5, 5.7, .15, WHT, -6.4, 3.1, .05); sp(fg, .15, sm("#e0b84c", { metalness: .8 }), -5.4, 3, .35); rb(fg, 5, .55, 2.6, sm("#cfcfc8"), -6.4, .28, 1.3); win(fg, 0, 3.3, .1, 3.6, 2.8, sm("#2f6db3")); win(fg, -7, 9.2, .1, 2.8, 3, sm("#2f6db3")); bx(fg, 3, .1, 6, sm("#d8d2c4"), -6.4, .06, 4.5, false); for (let b = 0; b < 4; b++) add(fg, new THREE.IcosahedronGeometry(1, 1), MAT.leaf[1], -3 + b * 1.7, .8, 1.2);
    rb(fg, .25, 3, .25, WHT, -3.4, 1.5, 6.6); const mb = rb(fg, 1, .9, 1.6, sm("#2b6cb0"), -3.4, 3.2, 6.6, .3); }
  // Leo's bedroom behind the window
  const RY = 3.2; const wl = new THREE.MeshStandardMaterial({ map: paint("#7fb2e5", [2, 2], "stars"), roughness: .85 }); REF.RY = RY;
  bx(Hs, 10, .2, 13, new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [2, 3]), roughness: .5 }), X0 + 5.4, RY - .1, -1.5, false); bx(Hs, 10, .2, 13, sm("#f7f4ee"), X0 + 5.4, top - .1, -1.5, false);
  bx(Hs, .2, 7.4, 13, wl, X0 + 9.6, 6.9, -1.5, false); bx(Hs, 9, 7.4, .2, wl, X0 + 5, 6.9, 4.6, false); bx(Hs, 9, 7.4, .2, wl, X0 + 5, 6.9, -7.6, false); bx(Hs, .1, 7.4, 4.6, wl, X0 + .56, 6.9, -5.4, false); bx(Hs, .1, 7.4, 1.6, wl, X0 + .56, 6.9, 3.95, false); bx(Hs, .1, 1.5, 6.2, wl, X0 + .56, 3.95, 0, false);
  REF.chair = model(Hs, "loungeChair", { h: 3.9, sx: 1.25, x: X0 + 5.2, y: RY, z: 0, ry: -PI / 2, colors: { carpet: "#e2574c" } });
  model(Hs, "loungeSofaOttoman", { w: 3.2, sy: .75, x: X0 + 2.35, y: RY, z: 0, ry: -PI / 2, colors: { carpet: "#e2574c" } });
  model(Hs, "bookcaseOpen", { h: 5.6, x: X0 + 8.9, y: RY, z: -4.2, ry: -PI / 2 }); model(Hs, "lampRoundFloor", { h: 5.8, x: X0 + 8.4, y: RY, z: 3.4 }); model(Hs, "bear", { h: 1.8, x: X0 + 8.4, y: RY, z: -1.2, ry: -PI / 2 });
  picture(Hs, X0 + 9.48, 8.3, 1.4, -PI / 2, 2.6, 1.9, (g, w, h) => { g.fillStyle = "#20305e"; g.fillRect(0, 0, w, h); g.fillStyle = "#f6b21b"; g.fillRect(50, 80, 150, 60); g.fillStyle = "#222"; g.beginPath(); g.arc(85, 145, 16, 0, 7); g.arc(165, 145, 16, 0, 7); g.fill(); }, "#fff");
  // curtains
  const cm = new THREE.MeshStandardMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#f2f6ff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "rgba(60,90,160,.16)" : "rgba(60,90,160,.05)"; g.fillRect(i * 21.3, 0, 21.3, h); } }), roughness: .95 });
  REF.cur = [-1, 1].map((s) => [bx(Hs, .3, WY1 - WY0 + .7, 1, cm, X0 + .85, (WY0 + WY1) / 2, 0), s]);
  REF.WZ = WZ; REF.WY = (WY0 + WY1) / 2; REF.X0 = X0;
  REF.roomL = new THREE.PointLight("#ffe2b0", 60, 18, 1.4); REF.roomL.position.set(X0 + 4, 9.2, HZ + 1); G.add(REF.roomL);
  // cartoon ghost for Max's theory
  const gh = new THREE.Group(); Hs.add(gh); REF.ghost = gh; const gm = sm("#ffffff", { emissive: "#cfe4ff", emissiveIntensity: .55, roughness: .8 });
  const gp = []; for (let i = 0; i <= 14; i++) { const a = i / 14; gp.push(new THREE.Vector2(a < .5 ? 1.35 + (1 - a * 2) * .35 : 1.35 * Math.cos((a - .5) * PI), a < .5 ? a * 2 * 2.6 : 2.6 + 1.35 * Math.sin((a - .5) * PI))); } add(gh, new THREE.LatheGeometry(gp, 40), gm);
  for (const s of [-1, 1]) { const e = sp(gh, .24, sm("#111"), -1.2, 3.0, s * .48); e.scale.set(.4, 1.3, 1); const a = sp(gh, .42, gm, -.9, 2.1, s * 1.5); } const mo = sp(gh, .28, sm("#111"), -1.32, 2.3, 0); mo.scale.set(.35, 1.2, 1);
  // snow + confetti + smoke
  const N = 700, r = rng(9), pos = new Float32Array(N * 3); REF.snowSeed = []; for (let i = 0; i < N; i++) REF.snowSeed.push([r() * 60 - 22, r() * 22, r() * 70 - 35, r() * 6]); const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); REF.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#fff", size: .26, transparent: true, opacity: .95, map: cvTex(32, 32, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); }), alphaTest: .3 })); REF.snow.frustumCulled = false; scene.add(REF.snow);
  REF.conf = []; const cc = ["#ff5d73", "#ffd21f", "#38c6f4", "#6ddc6a", "#b47cff"]; for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({ color: cc[i % 5], side: THREE.DoubleSide })); m.userData.s = [r(), r(), r(), r()]; scene.add(m); REF.conf.push(m); }
  REF.smoke = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.8, 2), sm("#c9ccd2", { transparent: true, opacity: .8 })); scene.add(m); REF.smoke.push(m); }
  REF.leafs = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.24, 5), sm(SEAS.fall.leaf[i % 3], { side: THREE.DoubleSide })); m.userData.s = [r(), r(), r()]; scene.add(m); REF.leafs.push(m); }
}
function curtain(k) { for (const [m, s] of REF.cur) { const w = lerp(REF.WZ + .1, .75, k); m.scale.z = w; m.position.z = s * (REF.WZ + .1 - w / 2); } }

// ---------------- state per frame ----------------
const E = {};
function defaults() { Object.assign(E, { season: "fall", night: 0, scroll: 0, door: 0, cur: 1, sun: 1, ext: false, conf: -1, smoke: -1, leaf: -1, ghost: -1, notes: false, stamp: "", red: false, room: 60, pillar: true }); }
function applyWorld(t) {
  const s = SEAS[E.season], n = E.night; MAT.grass.color.set(n ? "#33503f" : s.grass); MAT.leaf.forEach((m, i) => m.color.set(n ? "#7d4a2c" : s.leaf[i])); MAT.snowRoofs.forEach((m) => (m.visible = !!s.snow)); REF.flow.visible = !s.snow;
  REF.sky.material.map = MAT.sky[n ? "night" : E.season]; G.position.z = E.scroll; doors(E.door); curtain(E.cur); REF.notes.visible = E.notes; REF.pillar.visible = REF.lever.visible = E.pillar;
  REF.ghost.visible = E.ghost >= 0; if (E.ghost >= 0) { REF.ghost.position.set(REF.X0 - .6 - E.ghost * 2.2, 4.3 + Math.sin(t * 5) * .25, Math.sin(t * 3) * .3); REF.ghost.scale.setScalar(.6 + .55 * E.ghost); }
  REF.red.emissiveIntensity = E.red && Math.sin(t * 9) > 0 ? 3 : .3; REF.wheels.forEach((w) => (w.rotation.x = -E.scroll / 1.65));
  REF.snow.visible = !!s.snow && !n; if (REF.snow.visible) { const p = REF.snow.geometry.attributes.position; REF.snowSeed.forEach(([x, y, z, k], i) => { let px = x + Math.sin(t + k) * .7; if (Math.abs(px) < 6.9) px = px < 0 ? px - 7 : px + 7; p.setXYZ(i, px, ((y - t * 3.2) % 22 + 22) % 22 + RD, z); }); p.needsUpdate = true; }
  REF.conf.forEach((m) => { m.visible = E.conf >= 0; if (m.visible) { const [a, b, d, e] = m.userData.s, k = E.conf; m.position.set((a - .5) * 9, 8.4 - ((k * (2.5 + b * 2) + d * 5) % 7), -10 + e * 26); m.rotation.set(k * 5 + a * 6, k * 4 + b * 6, 0); } });
  REF.smoke.forEach((m, i) => { m.visible = E.smoke >= 0; if (m.visible) { const u = (E.smoke * .7 + i / 12) % 1; m.position.set(Math.sin(i * 2.4) * 2.4, 2.6 + u * 6, -28.5 + Math.cos(i * 1.7) * 1.6); m.scale.setScalar(.5 + u * 1.5); m.material.opacity = .85 * (1 - u); } });
  REF.leafs.forEach((m, i) => { m.visible = E.leaf >= 0; if (m.visible) { const [a, b, d] = m.userData.s, k = E.leaf; m.position.set(9 + b * 6, RD + .5 + Math.abs(Math.sin(k * 2 + a * 6)) * 1.4, -28 + ((a * 16 + k * 5) % 16)); m.rotation.set(k * 4 + a * 5, k * 3, b * 5); } });
  for (const m of REF.shell) m.castShadow = E.ext;
  hemi.color.set(n ? "#8ea0d8" : "#f4f8ff"); hemi.groundColor.set(n ? "#3a3040" : s.snow ? "#c9d6e6" : "#b09a7c"); hemi.intensity = n ? 1.1 : E.ext ? 1.5 : 1.75;
  key.color.set(n ? "#9fb4ff" : E.season === "fall" ? "#ffe2b4" : "#fff3dc"); key.intensity = n ? .9 : E.ext ? 2.5 : 1.7; scene.environmentIntensity = n ? .25 : .45; renderer.toneMappingExposure = n ? 1.05 : 1.2;
  REF.roomL.intensity = E.room;
}

// ---------------- pose helpers ----------------
function put(ch, x, y, z, ry = 0, s = 1) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.y = ry; ch.root.scale.setScalar(s); ch.scale = s; return ch; }
function seat(ch, r, side, ry = PI) { put(ch, side * 4.15, 1.7 + (.47 - 2) * .8, ROW(r) + .25, ry, .8); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -PI / 2; return ch; }
function stand(ch, r) { put(ch, 4.45, 2.15, ROW(r) - .32, PI / 2, .8); return ch; } // kneeling up at the right-hand window
function drv(ry = PI) { put(driver, -3, 1.9 + .47 - 2, -19.1, PI, 1); driver.legs[0].rotation.x = driver.legs[1].rotation.x = -PI / 2; driver.arms[0].rotation.x = driver.arms[1].rotation.x = -1.15; return driver; }
function leoSit() { put(leo, REF.X0 + 5.0, REF.RY + 1.75 + (.47 - 2) * .8, HZ + E.scroll, -PI / 2, .8); leo.legs[0].rotation.set(-PI / 2, 0, -.06); leo.legs[1].rotation.set(-PI / 2, 0, .06); return leo; }
function idle(ch, t, a = 1) { ch.hips.position.y += Math.sin(t * 2.2) * .02 * a; ch.arms[0].rotation.z -= .05 + Math.sin(t * 2.2) * .02 * a; ch.arms[1].rotation.z += .05 + Math.sin(t * 2.2) * .02 * a; ch.neck.rotation.y += Math.sin(t * .9) * .05 * a; ch.neck.rotation.x += Math.sin(t * 1.3) * .025 * a; }
function walk(ch, t, sp = 1) { const p = t * 7 * sp, a = Math.sin(p) * .6; ch.legs[0].rotation.x = a; ch.legs[1].rotation.x = -a; ch.arms[0].rotation.x = -a * .8; ch.arms[1].rotation.x = a * .8; ch.hips.position.y = 2 + Math.abs(Math.cos(p)) * .07; }
function talk(ch, t, base, open = "talk") { ch.face({ ...base, mouth: Math.sin(t * 24) > -.1 ? open : base.mouth || "smile" }); }
function headC(ch) { const v = new THREE.Vector3(); ch.root.updateMatrixWorld(true); ch.head.getWorldPosition(v); v.y += .6 * ch.scale; return v; }
function F(ch, o) { return (u) => { const hc = headC(ch), d = lerp(o.d, o.d1 ?? o.d, u), a = ch.root.rotation.y + lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u); return { pos: hc.clone().add(V(Math.sin(a) * d, o.dy || 0, Math.cos(a) * d)), look: hc.clone().add(V(0, o.ly || 0, 0)) }; }; }
function C(p0, l0, p1, l1) { return (u) => ({ pos: V(...p0).lerp(V(...p1), u), look: V(...l0).lerp(V(...l1), u) }); }
const kids = [[ruby, 6, -1], [max, 5, -1], [owen, 5, 1], [mia, 4, 1], [theo, 3, -1]];
function crowd(t, skip = [], f = null) { kids.forEach(([ch, r, s], i) => { if (skip.includes(ch)) return; seat(ch, r, s); idle(ch, t + i); ch.arms[0].rotation.x = ch.arms[1].rotation.x = -.75; ch.face({ eyes: "open", mouth: "smile" }); f && f(ch, r, s, i); }); }
const winKids = [[theo, 1, "sun"], [ruby, 2, "joke"], [max, 3, "horse"], [mia, 4, "hi"], [owen, 5, "robot"], [zoe, 6, "joke2"]];
const wx = REF; const HW = () => [REF.X0, REF.WY, HZ];

// ---------------- SHOTS ----------------
const SH = []; const S = (t, fov, cam, fn) => SH.push({ t, fov, cam, fn });
function shots() {
  const red7 = [4.15, 3, 16];
  // --- the rule of the bus
  S(0, 50, C([-3.6, 6.2, 5.6], [2.6, 3.7, 16], [-2.9, 5.5, 8.6], [3.4, 3.3, 16.4]), (t) => { E.scroll = t * 14;
    put(owen, 4.7, .75, 11.2, .1, .8); idle(owen, t); owen.neck.rotation.set(.25, .05, 0); owen.face({ eyes: "wide", mouth: "o", brows: "up", look: [0, .6] }); owen.root.rotation.y = -2.6; owen.neck.rotation.y = -.35;
    put(ruby, .75, 0, 17.2, 2.5, .8); idle(ruby, t); ruby.arms[1].rotation.set(-1.45 + Math.sin(t * 9) * .06, 0, .55); ruby.face({ eyes: "wide", mouth: "wobble", brows: "up" }); });
  S(c("seat") - .1, 40, C([-3.0, 5.0, 9.2], red7, [-1.4, 4.4, 11.4], [4.15, 3.1, 17]), (t) => { E.scroll = 20 + t * 14; });
  S(c("new") - .1, 48, C([.3, 5.0, -4.5], [0, 3.9, -14], [.2, 4.9, -5.5], [0, 3.9, -13]), (t) => { E.door = 0; drv(); put(zoe, 0, 0, -15 + t * 1.6, 0, .8); walk(zoe, t); zoe.extras.bag.visible = true; zoe.face({ eyes: "sparkle", mouth: "grin" }); seat(theo, 3, -1); theo.arms[0].rotation.x = theo.arms[1].rotation.x = -.8; });
  S(c("found") - .1, 50, C([-3.4, 5.6, 8.6], [3.6, 3.2, 15.6], [-2.9, 5.3, 9.4], [3.8, 3.1, 15.6]), (t) => { const u = eio(seg(t, .1, .7)); put(zoe, 3.3, lerp(0, -.35, u), 13.9, PI, .8); zoe.root.position.z = lerp(13.6, 14.6, u); zoe.legs[0].rotation.x = zoe.legs[1].rotation.x = -.9 * u; zoe.hips.rotation.x = .25 * u; zoe.extras.bag.visible = false; zoe.face({ eyes: "happy", mouth: "smile" }); seat(owen, 5, 1); owen.root.rotation.y = .4; owen.legs[0].rotation.x = owen.legs[1].rotation.x = -.9; owen.face({ eyes: "wide", mouth: "o", brows: "up" }); });
  S(c("not") - .08, 45, C([-1.6, 5.5, -26.6], [-2.6, 4.9, -18], [-2.0, 5.4, -25.8], [-2.8, 5.0, -18]), (t) => { drv(); driver.neck.rotation.set(-.05, .1, 0); talk(driver, t, { eyes: "squint", mouth: "flat", brows: "angry" }); driver.arms[1].rotation.set(-2.4, 0, -.3); crowd(t, [], (ch) => ch.face({ eyes: "wide", mouth: "flat" })); return [{ who: driver, text: "Not THAT one.", at: .02, size: 54 }]; });
  S(c("and") - .08, 40, F(zoe, { d: 9, d1: 7.6, yaw: .1, dy: .3, ly: -.2 }), (t) => { put(zoe, 0, 0, 11, PI, .8); idle(zoe, t, 1.5); zoe.face({ eyes: "wide", mouth: "wobble", brows: "up", look: [t > .5 ? .9 : -.9, 0] }); seat(ruby, 6, -1); ruby.face({ eyes: "squint", mouth: "smirk" }); });
  // --- the stop
  S(c("every") - .1, 50, (u) => ({ pos: V(13.2, 2.6, -56).lerp(V(12.8, 3.6, -52), u), look: V(1.5, 3.2, -22) }), (t, d) => { E.ext = true; E.red = t > d * .6; E.scroll = -26 * (1 - eout(clamp(t / d, 0, 1))); drv(); crowd(t); });
  S(c("yellow") - .25, 50, C([-2, 8.0, -14], [21, 5.0, 4], [2, 7.0, -8], [21, 5.6, 5]), () => { E.ext = true; E.sun = -1; E.cur = 0; BUS.visible = false; });
  S(c("doors") - .15, 46, C([17.5, 2.6, -25.5], [5.5, 2.6, -20.3], [16.2, 2.6, -24.4], [5.2, 2.8, -20.3]), (t) => { E.ext = true; E.door = eio(seg(t, .05, .5)); E.red = true; E.leaf = t; drv(); });
  S(c("nobody", 2) - .1, 56, C([-1.2, 5.4, -20.5], [12, .8, -20.2], [-.2, 5.2, -20.5], [12, .8, -20.2]), (t) => { E.door = 1; E.leaf = t + 1; E.sun = -1; });
  S(c("driver", 2) - .15, 45, C([-1.2, 5.6, -26.4], [-3, 5.0, -18.8], [-1.6, 5.5, -25.6], [-3, 5.1, -18.8]), (t, d) => { drv(); E.door = 1; const n = clamp(Math.floor(t / d * 10.5) + 1, 1, 10); driver.neck.rotation.x = Math.sin(t * 14) * .05; driver.face({ eyes: "closed", mouth: n % 2 ? "talk" : "flat" }); driver.arms[1].rotation.set(-2.2 + Math.sin(t * 14) * .1, 0, -.25); crowd(t); return [{ who: driver, text: String(n), at: 0, size: 90 }]; });
  S(c("closed") - .1, 44, C([15.5, 2.4, -26.5], [6, 2.8, -20], [15, 2.6, -26.5], [6, 2.8, -20]), (t) => { E.ext = true; E.door = 1 - eio(seg(t, 0, .4)); drv(); driver.arms[1].rotation.x = -1.5; });
  S(c("drove") - .1, 48, (u) => ({ pos: V(12.6, 5.4, 42), look: V(2.5, 3.6, 12) }), (t) => { E.ext = true; E.camScroll = true; E.scroll = 14 * t * t + 2 * t; E.sun = -1; });
  // --- three theories
  S(c("everyone") - .1, 52, C([0, 6.6, -10], [0, 3.7, 8], [.2, 6.3, -7], [0, 3.8, 8]), (t) => { E.scroll = t * 14; crowd(t, [], (ch, r, s, i) => { ch.root.position.x = s * 2.9; ch.root.rotation.z = s * .1; ch.neck.rotation.y = s * .7; talk(ch, t + i * .13, { eyes: i % 2 ? "wide" : "squint", mouth: "o" });  }); return [{ who: owen, text: "psst…", at: .15, size: 44 }]; });
  S(c("ghost") - .5, 46, C([5, 6.4, HZ - 5], [21, 6.4, HZ], [9, 6.2, HZ - 3], [21, 6.4, HZ]), (t) => { E.night = 1; E.cur = 1; E.ext = true; E.sun = -1; BUS.visible = false; E.ghost = eout(seg(t, .15, .7)); E.room = 160; });
  S(c("max") - .5, 40, F(max, { d: 8.2, d1: 7.2, yaw: -.35, dy: 1.9, ly: -.1 }), (t) => { E.scroll = 40 + t * 14; seat(max, 5, -1); idle(max, t); talk(max, t, { eyes: "wide", mouth: "o", brows: "up" }); max.arms[0].rotation.set(-2.6, 0, -.5 + Math.sin(t * 16) * .1); max.arms[1].rotation.set(-2.6, 0, .5 - Math.sin(t * 16) * .1); return [{ who: max, text: "Boooo!", at: .02, size: 60 }]; });
  S(c("spy") - .5, 42, C([4.6, 1.8, HZ - 11.5], [16.5, 1.6, HZ - 14.2], [6.6, 1.8, HZ - 12], [16.5, 1.9, HZ - 14.3]), (t) => { E.ext = true; E.sun = -1; BUS.visible = false; put(spy, lerp(18.2, 17.0, eio(seg(t, .1, .6))), RD, HZ - 13.6 + lerp(-1.4, 0, eio(seg(t, .1, .6))) , -PI / 2 + .15, 1); idle(spy, t); spy.face({ eyes: "open", mouth: "smirk" }); spy.arms[1].rotation.set(-2.7, 0, -.35); });
  S(c("ruby") - .5, 40, F(ruby, { d: 7.6, d1: 6.8, yaw: -.35, dy: 1.9, ly: -.1 }), (t) => { E.scroll = 80 + t * 14; seat(ruby, 6, -1); idle(ruby, t); talk(ruby, t, { eyes: "squint", mouth: "smirk", brows: "angry" }, "grin"); ruby.arms[1].rotation.set(-2.5, 0, .5); ruby.arms[0].rotation.x = -.8; return [{ who: ruby, text: "Total spy.", at: .02, size: 54 }]; });
  S(c("owen") - .1, 46, C([10.5, 4.0, -48], [5.0, 1.9, -32], [10, 3.8, -46.5], [5.0, 2.0, -32]), (t) => { E.ext = true; E.smoke = t + 1; put(owen, 6.4, RD, -35, 2.8, .8); idle(owen, t); owen.extras.wr.visible = true; owen.arms[1].rotation.set(-1.7 + Math.sin(t * 6) * .3, 0, 0); owen.arms[0].rotation.set(-2.6, 0, .3); owen.neck.rotation.y = -.2; owen.face({ eyes: "squint", mouth: "wobble", brows: "up" }); drv(); return [{ who: owen, text: "Yep. Broken.", at: .3, size: 54 }]; });
  // --- the investigation
  S(c("so") - .1, 38, F(zoe, { d: 8, d1: 6.2, yaw: .12, dy: .2, ly: -.15 }), (t) => { E.scroll = t * 14; put(zoe, 0, 0, 6, PI, .8); idle(zoe, t); zoe.extras.mag.visible = true; zoe.arms[1].rotation.set(-1.42, 0, -.06); zoe.face({ eyes: "squint", mouth: "smirk", brows: "angry" }); });
  S(c("she") - .1, 40, C([15.5, 5.6, 7.2], [4.5, 5.1, 11], [14.0, 5.5, 8.2], [4.5, 5.2, 11]), (t) => { E.ext = true; stand(zoe, 6); idle(zoe, t); zoe.arms[0].rotation.set(-2.3, 0, -.05); zoe.arms[1].rotation.set(-2.3, 0, .05); zoe.face({ eyes: "squint", mouth: "flat", look: [0, .3] }); });
  const watch = (day, wob) => (t) => { E.ext = true; E.sun = -1; BUS.visible = false; E.cur = wob ? .32 * Math.abs(Math.sin(clamp(t - .5, 0, 9) * 3.4)) : 0; E.stamp = "DAY " + day; E.stampAt = t; if (day === 2) E.season = "fall"; };
  S(c("day", 2) - .1, 40, C([5, 6.4, HZ + 1], [21, 6.8, HZ], [6.4, 6.4, HZ + .8], [21, 6.8, HZ]), watch(1));
  S(c("day", 3) - .1, 40, C([13.6, 5.9, 9.6], [4.5, 5.9, 11], [12.8, 5.8, 10.2], [4.5, 5.9, 11]), (t) => { E.ext = true; stand(zoe, 6); idle(zoe, t); E.stamp = "DAY 2"; E.stampAt = t; zoe.face({ eyes: "closed", mouth: "open" }); zoe.neck.rotation.set(.12, 0, .32); zoe.arms[1].rotation.set(-2.2, 0, -.1); zoe.arms[0].rotation.set(-.6, 0, 0); return [{ who: zoe, text: "zzz…", at: .45, size: 50 }]; });
  S(c("day", 4) - .1, 36, C([7, 6.5, HZ], [21, 6.9, HZ], [11, 6.6, HZ], [21, 6.9, HZ]), watch(3, true));
  S(c("upstairs") - .1, 40, C([6, 6.8, HZ - 1], [22, 7.0, HZ], [11, 7.0, HZ - .4], [23, 7.1, HZ]), (t) => { E.ext = true; E.sun = -1; BUS.visible = false; E.cur = eout(seg(t, 0, .5)); leoSit(); idle(leo, t); leo.face({ eyes: "wide", mouth: "smile", brows: "up" }); });
  S(c("waving") - .35, 64, C([30.2, 8.5, HZ + 1.9], [14, 5.9, HZ + .6], [29.9, 8.4, HZ + 1.8], [14, 5.9, HZ + .7]), (t) => { E.cur = 1; E.sun = -1; leoSit(); leo.arms[1].rotation.set(-2.8, 0, .1 + Math.sin(t * 11) * .3); leo.face({ eyes: "happy", mouth: "grin" }); stand(zoe, 6); zoe.face({ eyes: "wide", mouth: "o", brows: "up" }); stand(owen, 5); owen.face({ eyes: "wide", mouth: "o" }); });
  S(c("so", 2) - .1, 53, C([14.5, 5.7, 9.6], [5, 5.6, 11], [12.6, 5.6, 10.4], [5, 5.6, 11]), (t) => { E.ext = true; stand(zoe, 6); hold(zoe, "who", t, eout(seg(t, .15, .4))); zoe.face({ eyes: "open", mouth: "grin", brows: "up" }); });
  // --- the sign war
  const leoWin = (k, face, extra) => (t, d) => { E.ext = true; E.sun = -1; BUS.visible = false; leoSit(); hold(leo, k, t, extra === "up" ? eout(seg(t, d * .45, .4)) : 1); leo.face(face); if (extra === "close") E.cur = 1 - .72 * eio(seg(t, d - .55, .5)); };
  S(c("after") - .5, 38, C([10.2, 6.6, HZ - 1], [22.5, 6.8, HZ], [11.6, 6.6, HZ - .6], [22.5, 6.8, HZ]), leoWin("leo", { eyes: "sparkle", mouth: "smile" }, "up"));
  S(c("i'm") - .1, 34, C([12, 6.5, HZ], [22.5, 6.7, HZ], [12.8, 6.5, HZ], [22.5, 6.7, HZ]), leoWin("leo", { eyes: "happy", mouth: "grin" }));
  S(c("broke") - .1, 54, C([22.3, 8.3, HZ - 6.7], [25.1, 5.6, HZ], [22.4, 8.1, HZ - 6.2], [25.1, 5.5, HZ]), (t) => { E.sun = -1; BUS.visible = false; leoSit(); idle(leo, t); leo.arms[0].rotation.set(-1.2, 0, -.35); leo.arms[1].rotation.set(-1.2, 0, .35); leo.neck.rotation.y = -.7; leo.face({ eyes: "squint", mouth: "wobble", brows: "up" }); return [{ who: leo, text: "Trampoline.", at: .1, size: 52 }]; });
  S(c("what's") - .1, 34, C([12, 6.5, HZ], [22.5, 6.7, HZ], [12.8, 6.5, HZ], [22.5, 6.7, HZ]), leoWin("lunch", { eyes: "sparkle", mouth: "o", brows: "up" }));
  S(c("wrote") - .4, 50, C([13.6, 5.3, 12.4], [5, 4.9, 11], [12.6, 5.3, 11.8], [5, 4.9, 11]), (t, d) => { E.ext = true; stand(zoe, 6); hold(zoe, "fish", t, eout(seg(t, .2, .4))); zoe.face({ eyes: "squint", mouth: "wobble" }); stand(owen, 5); owen.face({ eyes: "closed", mouth: "frown" }); });
  S(c("leo", 2) - .1, 34, C([11.6, 6.6, HZ + .4], [22.5, 6.7, HZ], [12.8, 6.5, HZ], [22.5, 6.7, HZ]), leoWin("never", { eyes: "squint", mouth: "flat" }, "close"));
  // --- winter: the whole bus joins in
  const sides = (t, up = 1) => winKids.forEach(([ch, r, k], i) => { stand(ch, r); hold(ch, k, t + i * .7, eout(seg(t, i * .06, .35)) * up + (1 - up)); ch.root.position.y += Math.abs(Math.sin(t * 6 + i)) * .12; ch.face({ eyes: i % 2 ? "happy" : "open", mouth: "grin" }); });
  S(c("by") - .1, 44, C([13.4, 6.0, -30], [6.2, 4.8, -6], [13.2, 6.0, -25], [6.2, 4.9, -4]), (t) => { E.season = "winter"; E.ext = true; sides(t); });
  S(c("jokes") - .1, 42, C([14, 5.2, -8.4], [5.4, 4.9, -9], [13.4, 5.2, -8.8], [5.4, 4.9, -9]), (t) => { E.season = "winter"; E.ext = true; sides(t + 2); });
  S(c("drawings") - .1, 42, C([14, 5.2, 6.4], [5.4, 4.9, 6], [13.4, 5.2, 6.1], [5.4, 4.9, 6]), (t) => { E.season = "winter"; E.ext = true; sides(t + 2); });
  S(c("one", 3) - .1, 45, C([14.2, 5.7, -3.2], [5.4, 5.6, -4], [12.0, 5.6, -3.8], [5.4, 5.6, -4]), (t) => { E.season = "winter"; E.ext = true; sides(t + 2); max.face({ eyes: "happy", mouth: "grin", blush: true }); max.extras.sign.rotation.z = Math.sin(t * 9) * .06; });
  S(c("finally") - .4, 44, C([-.6, 6.0, -32], [-1.4, 4.5, -18.6], [-.8, 5.9, -30.6], [-1.4, 4.5, -18.6]), (t) => { E.pillar = false; E.season = "winter"; drv(); idle(driver, t); driver.face({ eyes: "open", mouth: "flat", look: [.8, 0] }); put(zoe, .3, 0, -18.7, PI + .35, .8); idle(zoe, t); talk(zoe, t, { eyes: "open", mouth: "smile", brows: "up" }); zoe.extras.bag.visible = true; return [{ who: zoe, text: "Why do you still stop?", at: c("why") - c("finally") + .35, size: 48 }]; });
  S(c("he", 2) - .1, 43, C([-1.4, 5.4, -26.2], [-3, 5.1, -18.8], [-1.8, 5.4, -25.0], [-3, 5.1, -18.8]), (t) => { E.season = "winter"; drv(); const u = seg(t, .05, .2) - seg(t, .5, .25); driver.arms[0].position.y = 1.9 + .22 * u; driver.arms[1].position.y = 1.9 + .22 * u; driver.neck.rotation.set(0, .15, .1 * u); driver.face({ eyes: t > .8 ? "open" : "closed", mouth: "flat", brows: "up" }); if (t > c("it's", 3) - c("he", 2)) talk(driver, t, { eyes: "open", mouth: "smile", brows: "none" }); return [{ who: driver, text: "It's his stop.", at: c("it's", 3) - c("he", 2) + .1, size: 54 }]; });
  // --- the Monday
  S(c("then") - .1, 40, C([4, 6.6, HZ - 5], [21, 6.6, HZ], [9.5, 6.8, HZ - 2], [22, 7.0, HZ]), () => { E.season = "spring"; E.ext = true; E.sun = -1; BUS.visible = false; E.cur = 1; });
  S(c("empty") - .1, 40, C([14.6, 5.6, 9.4], [4.5, 5.2, 11], [13.4, 5.5, 10], [4.5, 5.3, 11]), (t) => { E.season = "spring"; E.ext = true; stand(zoe, 6); idle(zoe, t); zoe.face({ eyes: "sad", mouth: "frown" }); zoe.arms[0].rotation.set(-2.3, 0, .1); zoe.arms[1].rotation.set(-2.3, 0, -.1); stand(owen, 5); owen.face({ eyes: "sad", mouth: "flat" }); });
  S(c("doors", 3) - .15, 46, C([17.5, 2.6, -25.5], [5.5, 2.6, -20.3], [16.2, 2.6, -24.4], [5.2, 2.8, -20.3]), (t) => { E.season = "spring"; E.ext = true; E.red = true; E.door = eio(seg(t, .05, .5)); drv(); });
  S(c("one", 5) - .08, 43, C([-1.2, 5.5, -26.4], [-3, 5.0, -18.8], [-2.0, 5.4, -24.6], [-3, 5.1, -18.8]), (t) => { E.season = "spring"; E.door = 1; drv(); const a = c("one", 5) - .08, n = t > c("three", 2) - a ? 3 : t > c("two", 2) - a ? 2 : 1; driver.face({ eyes: "open", mouth: "flat", brows: "sad", look: [.9, 0] }); driver.neck.rotation.y = -.25; driver.arms[1].rotation.set(-2.2, 0, -.25); return [{ who: driver, text: String(n), at: 0, size: 90 }]; });
  S(c("nobody", 3) - .1, 56, C([-1.2, 5.4, -20.5], [12, .8, -20.2], [-.6, 5.3, -20.5], [12, .8, -20.2]), () => { E.season = "spring"; E.door = 1; E.sun = -1; });
  S(c("seven") - .1, 52, C([0, 6.0, -8], [0, 3.9, 8], [0, 5.6, -5], [0, 4.0, 8]), (t) => { E.season = "spring"; crowd(t, [], (ch, r, s) => { ch.root.position.x = s * 2.7; ch.root.position.y += .5; ch.root.rotation.z = s * .12; ch.arms[0].rotation.x = ch.arms[1].rotation.x = -1.5; ch.face({ eyes: "wide", mouth: "flat", brows: "up" }); }); seat(zoe, 6, 1); zoe.root.position.x = 2.4; zoe.root.position.y += .8; zoe.face({ eyes: "wide", mouth: "wobble", brows: "sad" }); });
  S(c("nine") - .1, 44, C([-1.2, 5.5, -27], [-2.3, 4.7, -18.8], [-1.6, 5.4, -25.8], [-2.4, 4.8, -18.8]), (t) => { E.season = "spring"; E.door = 1; E.pillar = false; drv(); driver.face({ eyes: "sad", mouth: "flat", brows: "sad" }); driver.neck.rotation.set(.12, -.1, 0); driver.arms[0].rotation.set(lerp(-1.1, -1.6, eio(seg(t, .1, .5))), 0, -.35); return [{ who: driver, text: "9…", at: 0, size: 90 }]; });
  S(cueNear("crutch") - .55, 44, C([12.6, .9, -28.4], [6.6, -.9, -20.8], [11.8, .7, -27.4], [6.5, -.8, -20.8]), (t, d) => { E.season = "spring"; E.ext = true; E.door = 1; const u = seg(t, c("landed") - (cueNear("crutch") - .55) - .15, .16); E.hit = u; put(leoOut, 8.15, RD + .3, -19.9, -PI / 2, .8); leoOut.extras.cr0.visible = leoOut.extras.cr1.visible = leoOut.extras.bag.visible = true; leoOut.arms[0].rotation.x = lerp(-1.3, -.6, u * u); leoOut.arms[1].rotation.x = -.1; leoOut.face({ eyes: "open", mouth: "smirk", brows: "angry" }); });
  S(c("whole", 2) - .15, 54, C([0, 5.6, -5], [0, 4.2, 8], [0, 5.9, -3.2], [0, 4.4, 8]), (t) => { E.season = "spring"; E.conf = t; crowd(t, [], (ch, r, s, i) => { ch.root.position.y = .9 + Math.abs(Math.sin(t * 9 + i)) * .5; ch.root.position.x = s * 3.8; ch.legs[0].rotation.x = ch.legs[1].rotation.x = 0; ch.arms[0].rotation.set(-2.9, 0, -.3); ch.arms[1].rotation.set(-2.9, 0, .3); ch.face({ eyes: "happy", mouth: "laugh" }); }); put(zoe, 0, Math.abs(Math.sin(t * 9)) * .6, 3.5, PI, .8); zoe.arms[0].rotation.set(-2.9, 0, -.45); zoe.arms[1].rotation.set(-2.9, 0, .45); zoe.face({ eyes: "happy", mouth: "laugh" }); return [{ who: zoe, text: "LEO!!!", at: .05, size: 84 }]; });
  const hop = (t) => { const p = Math.abs(Math.sin(t * 5.2)); leoOut.extras.cr0.visible = leoOut.extras.cr1.visible = leoOut.extras.bag.visible = true; leoOut.root.position.y = p * .45; leoOut.arms[0].rotation.set(-.25 - p * .3, 0, -.12); leoOut.arms[1].rotation.set(-.25 - p * .3, 0, .12); leoOut.legs[1].rotation.x = .5; };
  S(c("leo", 3) - .1, 50, (u) => ({ pos: V(.2, 5.2, lerp(2.5, 10, u)), look: V(0, 3.7, lerp(-8, 0, u)) }), (t, d) => { E.season = "spring"; E.conf = t + 1.5; const u = t / d; put(leoOut, 0, 0, lerp(-9, 0, u), 0, .8); hop(t); leoOut.face({ eyes: "happy", mouth: "grin" }); drv(); [[mia, 4, 1], [theo, 3, -1], [owen, 5, 1], [max, 5, -1]].forEach(([ch, r, s], i) => { seat(ch, r, s); ch.root.rotation.y = s < 0 ? PI / 2 : -PI / 2; ch.root.position.x = s * 4.6; ch.arms[0].rotation.set(-1.4 + Math.sin(t * 20 + i) * .1, 0, .3); ch.arms[1].rotation.set(-1.4 - Math.sin(t * 20 + i) * .1, 0, -.3); ch.face({ eyes: "happy", mouth: "laugh" }); }); });
  S(c("covered") - .35, 46, C([-3.2, 5.6, 6.4], [3.9, 4.6, 17], [-2.4, 5.3, 8.4], [4.0, 4.3, 17]), () => { E.season = "spring"; E.notes = true; });
  // --- the punchline
  S(c("checked") - .4, 45, C([-1.9, 7.3, -26.4], [-2.8, 4.5, -18.8], [-2.1, 7.1, -25.6], [-2.8, 4.5, -18.8]), (t) => { E.season = "spring"; drv(); driver.arms[0].rotation.set(-1.2, 0, .5); driver.neck.rotation.set(.32, -.12, 0); driver.face({ eyes: "squint", mouth: "flat", brows: "angry", look: [-.2, .9] }); });
  S(c("you're") - .1, 41, C([-1.6, 5.4, -25.6], [-3, 5.1, -18.8], [-2.2, 5.4, -24.6], [-3, 5.1, -18.8]), (t) => { E.season = "spring"; drv(); talk(driver, t, { eyes: "squint", mouth: "flat", brows: "angry" }); driver.neck.rotation.y = .1; return [{ who: driver, text: "You're late.", at: .05, size: 56 }]; });
  const last = (t) => { E.season = "spring"; E.notes = false; };
  S(cueNear("91") - .15, 44, C([-2.4, 5.8, 6.6], [2.6, 4.2, 15.4], [-2.8, 5.9, 5.4], [2.6, 4.2, 15.4]), (t) => { E.season = "spring"; E.notes = true; seat(leoOut, 7, 1); leoOut.root.position.z = ROW(7) - .35; leoOut.face({ eyes: "happy", mouth: "laugh", blush: true }); leoOut.arms[0].rotation.x = leoOut.arms[1].rotation.x = -.8; put(zoe, .5, 0, 14.6, PI + .1, .8); zoe.neck.rotation.y = .1; idle(zoe, t); zoe.face({ eyes: "happy", mouth: "laugh" }); zoe.arms[1].rotation.set(-2.8, 0, .3); });
  S(c("late", 2) + .02, 42, C([-1.8, 5.5, -26.2], [-3, 4.9, -18.8], [-2.3, 5.4, -25.0], [-3, 5.0, -18.8]), (t) => { E.season = "spring"; E.scroll = t * t * 8; drv(); driver.neck.rotation.y = .06; const u = t > .22; driver.face({ eyes: u ? "happy" : "open", mouth: u ? "smile" : "flat", blush: u }); });
  SH.sort((a, b) => a.t - b.t);
}
function cueNear(w) { for (const x of W) if (x.w.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(w)) return x.s; throw new Error("cue " + w); }

// ---------------- captions + bubbles ----------------
const groups = [];
{ let cur = []; const flush = () => { if (cur.length) groups.push(cur); cur = []; };
  for (const w of W) { const raw = w.w.trim(), clean = raw.replace(/[.,!?;:"]/g, ""), low = clean.toLowerCase(); cur.push({ s: w.s, t: KEEP_CASE.has(low) ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : low }); if (/[.,!?;:]$/.test(raw) || cur.length >= 3) flush(); } flush(); }
const capEl = document.getElementById("cap"), stampEl = document.getElementById("stamp");
function caption(t) { let g = null; for (const x of groups) { if (x[0].s - .02 <= t) g = x; else break; } if (!g) { capEl.textContent = ""; return; } let a = 0; g.forEach((w, i) => { if (w.s - .02 <= t) a = i; }); capEl.innerHTML = g.map((w, i) => (i === a ? `<b>${w.t}</b>` : w.t)).join(" "); }
const bubLayer = document.getElementById("bubbles"), BUBS = [];
function bubbleEl(i) { if (!BUBS[i]) { const d = document.createElement("div"); d.className = "bub"; d.innerHTML = '<div class="b"></div><div class="tail"></div>'; bubLayer.appendChild(d); BUBS[i] = d; } return BUBS[i]; }
const tmpV = new THREE.Vector3();
function project(p) { tmpV.copy(p).project(camera); return [(tmpV.x * .5 + .5) * 1080, (-tmpV.y * .5 + .5) * 1920]; }

let ready = false;
function renderAt(t) {
  if (!ready) return; t = clamp(t, 0, DUR - .001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t;
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.arms[0].position.y = ch.arms[1].position.y = 1.9; }
  defaults(); E.cur = t < c("upstairs") - .1 ? 0 : 1; E.camScroll = false; E.hit = 0; BUS.visible = true;
  const res = sh.fn(lt, d) || []; applyWorld(t);
  const cm = sh.cam(eio(clamp(lt / d, 0, 1)));
  camera.fov = sh.fov; camera.position.copy(cm.pos); const sk = E.hit > 0 && E.hit < 1 ? .12 : 0;
  camera.position.x += Math.sin(t * 1.3) * .02; camera.position.y += Math.sin(t * 1.7 + 1) * .018 - sk;
  if (E.camScroll) { camera.position.z += E.scroll; cm.look.z += 0; }
  if (E.scroll && !E.ext) camera.position.y += Math.sin(t * 13) * .012;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  REF.sky.position.copy(camera.position);
  const f = cm.look; key.target.position.copy(f); key.position.set(f.x + (E.sun > 0 ? 28 : -30), 44, f.z - 22); key.target.updateMatrixWorld();
  composer.render();
  let n = 0;
  for (const b of res) { const el = bubbleEl(n++), k = lt - b.at, p = project(headC(b.who).add(V(0, 1.15 * b.who.scale, 0))); const q = el.querySelector(".b"); q.textContent = b.text; q.style.fontSize = (b.size || 44) + "px";
    const pop = k < 0 ? 0 : k < .12 ? .6 + (k / .12) * .48 : k < .2 ? 1.08 - ((k - .12) / .08) * .08 : 1, w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    el.style.transform = `translate(${clamp(p[0] - w / 2, 30, 1050 - w)}px, ${clamp(p[1] - h - 30, 620, 1700)}px) scale(${pop})`; el.style.opacity = k < 0 ? 0 : 1; }
  for (let j = n; j < BUBS.length; j++) BUBS[j].style.opacity = 0;
  if (E.stamp) { const k = seg(E.stampAt, 0, .14); stampEl.textContent = E.stamp; stampEl.style.opacity = 1; stampEl.style.transform = `translateX(-50%) rotate(-5deg) scale(${lerp(1.7, 1, k)})`; } else stampEl.style.opacity = 0;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
window.__renderAt = renderAt;
(async () => {
  await document.fonts.load("60px Marker"); await document.fonts.load("800 60px Montserrat"); await document.fonts.ready;
  await loadModels(["loungeChair", "loungeSofaOttoman", "bookcaseOpen", "lampRoundFloor", "bear"]);
  buildSigns(); buildBus(); buildStreet(); shots(); window.__shots = SH.map((s) => s.t);
  ready = true; renderAt(window.__hfThreeTime || 0); window.__sceneReady && window.__sceneReady();
})();
