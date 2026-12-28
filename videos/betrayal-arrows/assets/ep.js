// EPISODE "BETRAYAL ARROWS" (EN) — complete furnished rooms, R6 avatars, limb collision, real mirror, TV render target.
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
const { W, cue, DUR } = window.EP;
// ===== EPISODE SETTINGS (edit per episode) =====
// words that keep a capital letter in the captions (names, "I", "I'm" in English). lowercase, no punctuation.
const KEEP_CASE = new Set(["mia", "mia's", "leo", "zoe", "monday", "i", "i'm"]);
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
const SKIN = "#f2c8a0";
const heart = (g, w, h) => { g.fillStyle = "#fff"; const x = w / 2, y = h / 2 + 10; g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 70, y - 10, x - 40, y - 60, x, y - 25); g.bezierCurveTo(x + 40, y - 60, x + 70, y - 10, x, y + 40); g.fill(); };
const MIA_HAIR = "#7a4326", YEL = "#ffc81f";
const star = (g, w, h) => { g.fillStyle = "#ffe066"; const x = w / 2, y = h / 2 + 14; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 24 : 54; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
const coatFront = (g, w, h) => { // quilted puffer jacket with zip and pockets
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(140,80,0,0.22)"; g.fillRect(0, 44 + i * 46, w, 6); g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, 52 + i * 46, w, 8); }
  g.fillStyle = "#6a6f78"; g.fillRect(w / 2 - 5, 0, 10, h); g.fillStyle = "#c9ccd1"; for (let y = 0; y < h; y += 10) g.fillRect(w / 2 - 4, y, 8, 4);
  g.fillStyle = "rgba(120,70,0,0.35)"; g.fillRect(24, 170, 66, 8); g.fillRect(w - 90, 170, 66, 8); };
const mia = makeChar({ skin: SKIN, hair: "pigtails", hairColor: MIA_HAIR, bow: "#ff4f9a", lashes: true, shirtColor: "#8e63d6", sleeves: "short", pants: "#5f9be0", shoes: "#ffffff", shirt: star, seed: 3 });
const miaCoat = makeChar({ skin: SKIN, hair: "pigtails", hairColor: MIA_HAIR, bow: "#ff4f9a", lashes: true, shirtColor: YEL, pants: "#5f9be0", shoes: "#ffffff", shirt: coatFront, seed: 3 });
const leo = makeChar({ skin: SKIN, hair: "spiky", hairColor: MIA_HAIR, shirtColor: "#f1f3f6", sleeves: "short", pants: "#33435e", shoes: "#c0392b", seed: 5, shirt: (g, w, h) => { g.fillStyle = "#3f8fd8"; g.fillRect(0, 108, w, 30); } });
const leoCoat = makeChar({ skin: SKIN, hair: "spiky", hairColor: MIA_HAIR, shirtColor: YEL, pants: "#33435e", shoes: "#c0392b", shirt: coatFront, seed: 5 });
const zoe = makeChar({ skin: "#f6d3b3", hair: "long", hairColor: "#f2bd4b", lashes: true, shirtColor: "#ff6fa8", sleeves: "short", pants: "#ffffff", shoes: "#ff6fa8", seed: 9, shirt: heart });
const girl = makeChar({ skin: "#c98f63", hair: "bun", hairColor: "#2a1a14", lashes: true, shirtColor: "#35b8a6", sleeves: "short", pants: "#3a3f58", shoes: "#fff", seed: 12, shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 4; i++) g.fillRect(0, 70 + i * 44, w, 14); } });
const kid1 = makeChar({ skin: "#e8b98e", hair: "spiky", hairColor: "#1d1d22", shirtColor: "#2f6fe0", pants: "#333a48", shoes: "#d23b3b", seed: 4,
  shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(58, 160, w - 116, 70); g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("COOL", w / 2, 116); } });
const kid2 = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#f3c623", pants: "#3a5a9a", shoes: "#333", seed: 8,
  shirt: (g, w, h) => { g.lineWidth = 8; g.strokeStyle = "#222"; g.fillStyle = "#222"; g.beginPath(); g.arc(w / 2, 130, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 - 18, 118, 7, 0, 7); g.arc(w / 2 + 18, 118, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, 136, 26, 0.2, Math.PI - 0.2); g.stroke(); } });
const kid3 = makeChar({ skin: "#8a5a3c", hair: "short", hairColor: "#111", shirtColor: "#46b45a", pants: "#2c2c35", shoes: "#fff", seed: 6,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.fillText("23", w / 2, 160); } });
const CH = [mia, miaCoat, leo, leoCoat, zoe, girl, kid1, kid2, kid3];
for (const ch of CH) scene.add(ch.root);
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
// glow light (always in the scene so shaders never recompile), moved per shot
const glow = new THREE.PointLight("#ff2a1c", 0, 9, 1.6); scene.add(glow);
// ----- betrayal arrow: glowing shaft + fletching + name tag, sticks out along -z -----
const arrowM = new THREE.MeshStandardMaterial({ color: "#ff3426", emissive: "#ff1d10", emissiveIntensity: 1.3, roughness: 0.35 });
const fletM = new THREE.MeshStandardMaterial({ color: "#ffb09a", emissive: "#ff5a3c", emissiveIntensity: 1.0, roughness: 0.5, side: THREE.DoubleSide });
function mkArrow(name) {
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 14), arrowM); sh.rotation.x = Math.PI / 2; sh.position.z = -0.7; sh.castShadow = true; g.add(sh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 24), arrowM); ring.position.z = -0.03; g.add(ring);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 6; const f = rbm(0.05, 0.3, 0.5, fletM, 0.02); f.position.set(-Math.sin(a) * 0.19, Math.cos(a) * 0.19, -1.12); f.rotation.z = a; g.add(f); }
  const tag = new THREE.Group(); tag.position.z = -1.47; g.add(tag);
  const w = 0.42 + name.length * 0.17;
  const rim = rbm(w + 0.1, 0.5, 0.06, arrowM, 0.028); tag.add(rim);
  const tex = cvTex(Math.round(w * 256), 104, (c, W2, H2) => { c.fillStyle = "#5e0a08"; c.fillRect(0, 0, W2, H2); c.fillStyle = "#fff"; c.font = "900 78px Montserrat, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, W2 / 2, H2 / 2 + 6); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.4), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.7, roughness: 0.6 })); pl.rotation.y = Math.PI; pl.position.z = -0.035; tag.add(pl);
  g.userData.tag = tag; return g;
}
function arrowOn(ch, key, name, x, y, s, tilt = 0, up = 0, z = -0.5) { const a = mkArrow(name); a.position.set(x, y, z); a.rotation.set(up, tilt, 0); a.scale.setScalar(s); a.userData.s = s; a.userData.p = a.position.clone(); ch.hips.add(a); ch.extras[key] = a; a.visible = false; const rst = ch.reset; ch.reset = () => { rst(); a.position.copy(a.userData.p); a.scale.setScalar(s); a.userData.tag.visible = true; a.userData.tag.scale.setScalar(1); }; return a; }
arrowOn(kid1, "big", "TOM", 0, 1.1, 1.15); arrowOn(kid3, "tiny", "TOM", 0.1, 1.15, 0.5); arrowOn(girl, "big", "BEN", 0, 1.1, 1.3);
arrowOn(mia, "zoe", "ZOE", 0, 1.0, 1.15); arrowOn(miaCoat, "mia", "MIA", 0, 1.0, 1.15, 0, 0, -0.75);
// Leo's back: arrows fan out around the centre (kept free for MIA)
const BACK = [["k1", "TOM", 0.72, 1.72, 0.45, 0.3], ["k2", "BEN", 0.0, 1.78, 0, 0.42], ["k3", "KAI", -0.72, 1.72, -0.45, 0.3], ["k4", "LILY", 0.8, 1.15, 0.5, 0.06], ["zoe", "ZOE", -0.8, 1.15, -0.5, 0.06], ["k5", "EMMA", 0.76, 0.62, 0.45, -0.2], ["dad", "DAD", -0.76, 0.62, -0.45, -0.2], ["k6", "NOAH", 0.42, 0.22, 0.24, -0.42], ["k7", "MAX", -0.42, 0.22, -0.24, -0.42]];
for (const [k, n, x, y, ti, up] of BACK) arrowOn(leo, k, n, x, y, 0.8, -ti, up);
const ALL_ARROWS = BACK.map((b) => b[0]);
arrowOn(leo, "mia", "MIA", 0, 1.02, 1.2);
{ const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 28), new THREE.MeshStandardMaterial({ color: "#ffd98a", emissive: "#ffc04a", emissiveIntensity: 1.2 })); h.position.set(0, 1.02, -0.52); leo.hips.add(h); leo.extras.hole = h; }
// ----- big yellow puffer coat -----
function addCoat(ch) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, map: cvTex(128, 256, (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(140,80,0,0.24)"; g.fillRect(0, 44 + i * 46, w, 6); g.fillStyle = "rgba(255,255,255,0.24)"; g.fillRect(0, 52 + i * 46, w, 8); } }) });
  const plain = sm(YEL, { roughness: 0.6 }), dark = sm("#e0a400", { roughness: 0.7 });
  const back = rbm(1.98, 1.96, 0.55, m, 0.2); back.position.set(0, 0.98, -0.5); ch.hips.add(back);
  const hood = rbm(1.55, 0.62, 0.62, plain, 0.26); hood.position.set(0, 1.98, -0.68); ch.hips.add(hood);
  for (const s of [-1, 1]) { const co = rbm(0.42, 0.34, 0.9, plain, 0.14); co.position.set(s * 0.72, 2.05, 0.05); ch.hips.add(co); const cu = rbm(1.06, 0.24, 1.06, dark, 0.08); cu.position.set(0, -1.55, 0); ch.arms[s < 0 ? 0 : 1].add(cu); }
  const sk = new THREE.Group(); ch.hips.add(sk); const skb = rbm(2.12, 0.62, 1.2, plain, 0.12); skb.position.y = -0.2; sk.add(skb); const hem = rbm(2.16, 0.14, 1.24, dark, 0.06); hem.position.y = -0.48; sk.add(hem); ch.extras.skirt = sk;
  const sh = new THREE.Shape(); sh.moveTo(-0.46, 0); sh.lineTo(0.46, 0); sh.lineTo(0, -1.6); sh.lineTo(-0.46, 0);
  const v = new THREE.Mesh(new THREE.ShapeGeometry(sh), sm(ch === miaCoat ? "#8e63d6" : "#f1f3f6", { roughness: 0.7 })); v.position.set(0, 1.93, 0.507); ch.hips.add(v);
  const pull = rbm(0.16, 0.26, 0.1, sm("#8a8f98", { metalness: 0.7, roughness: 0.3 }), 0.04); pull.position.set(0, 1.72, 0.55); ch.hips.add(pull);
  ch.zip = { v, pull };
}
addCoat(leoCoat); addCoat(miaCoat);
// fries + photo
{ const f = new THREE.Group(); const bx = rbm(0.62, 0.7, 0.4, sm("#e53935"), 0.05); f.add(bx); for (let i = 0; i < 9; i++) { const s = rbm(0.1, 0.75, 0.1, sm("#ffd54a"), 0.02); s.position.set(-0.22 + (i % 5) * 0.11, 0.42 + (i % 3) * 0.07, i < 5 ? 0.08 : -0.08); s.rotation.z = ((i * 0.37) % 0.3) - 0.15; f.add(s); } f.position.set(0, -2.1, 0.55); f.rotation.x = Math.PI / 2; kid3.arms[1].add(f); kid3.extras.fries = f; }
{ const f = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = rbm(0.1, 0.8, 0.1, sm("#ffd54a"), 0.02); s.position.set(-0.12 + i * 0.12, 0, 0); f.add(s); } f.position.set(0, -2.15, 0.3); f.rotation.x = Math.PI / 2; kid2.arms[0].add(f); kid2.extras.fry = f; }
function mkPhoto(s) {
  const g = new THREE.Group(); g.add(rbm(1.2 * s, 1.4 * s, 0.1, sm("#d4a24a", { metalness: 0.3, roughness: 0.35 }), 0.05));
  const t = cvTex(384, 456, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffe2b8"); gr.addColorStop(1, "#ffc1cf"); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = MIA_HAIR; c.beginPath(); c.roundRect(104, 84, 176, 250, 70); c.fill(); c.fillStyle = "#35a07a"; c.beginPath(); c.roundRect(84, 318, 216, 160, 26); c.fill(); c.fillStyle = SKIN; c.beginPath(); c.roundRect(126, 124, 132, 176, 48); c.fill(); c.fillStyle = MIA_HAIR; c.beginPath(); c.roundRect(118, 100, 148, 56, 28); c.fill(); c.strokeStyle = "#111"; c.lineWidth = 7; c.lineCap = "round"; for (const x of [164, 220]) { c.beginPath(); c.arc(x, 214, 15, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.arc(192, 234, 26, 0.5, Math.PI - 0.5); c.stroke(); c.fillStyle = "#e0405e"; c.font = "bold 44px Montserrat, sans-serif"; c.textAlign = "center"; c.fillText("MOM", w / 2, 60); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.02 * s, 1.22 * s), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.15 })); p.position.z = 0.056; g.add(p); return g;
}
{ const f = mkPhoto(0.8); f.position.set(0.9, -2.0, 0.62); f.rotation.x = Math.PI / 2 - 0.4; mia.arms[0].add(f); mia.extras.photo = f; }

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
    "desk", "chairDesk", "chairModernCushion", "trashcan", "toilet", "bathtub", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender"]);
  // ================= STREET =================
  {
    const S = addSet("street", 0);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fe0"); gr.addColorStop(0.5, "#8fd0ff"); gr.addColorStop(1, "#e8f7ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    S.add(sky);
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
    REF.chairMom = model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 0, z: -3.7, ry: 0 });
    REF.chairLily = model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 0, z: 3.7, ry: Math.PI });
    model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: -5.6, z: 0, ry: Math.PI / 2 });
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
    picture(S, -14.6, 6.5, -4, Math.PI / 2, 3.4, 2.6, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#87c4ff"; g.fillRect(0, 0, w, h * 0.55); g.fillStyle = "#8e63d6"; g.fillRect(90, 90, 34, 80); g.fillStyle = "#ffc81f"; g.fillRect(140, 70, 44, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(107, 78, 16, 0, 7); g.arc(162, 56, 19, 0, 7); g.fill(); g.fillStyle = "#7a4326"; g.fillRect(92, 60, 30, 10); g.fillStyle = "#5b3421"; g.fillRect(142, 34, 40, 12); });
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
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Happy Monday!", 110, 140); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 140, 280); g.fillText("Show & Tell: Friday", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.84); S.add(board);
    const bf = rbm(14.6, 5.6, 0.2, sm("#8a6a45"), 0.05); bf.position.set(0, 6.6, -11.97); S.add(bf);
    const tray = rbm(14, 0.2, 0.5, sm("#8a6a45"), 0.04); tray.position.set(0, 3.85, -11.75); S.add(tray);
    for (let i = 0; i < 4; i++) { const chk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), sm(["#fff", "#ffe066", "#ff9fb8", "#9fd8ff"][i])); chk.rotation.z = Math.PI / 2; chk.position.set(-4 + i * 0.8, 4.02, -11.7); S.add(chk); }
    const tdesk = model(S, "desk", { w: 7, x: 0, z: -9, ry: Math.PI, solid: true }); REF.tdeskTop = topAt(tdesk, 100, -9);
    
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), sm("#e53935", { roughness: 0.3 })); apple.position.set(2.2, REF.tdeskTop + 0.32, -8.8); S.add(apple);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), sm("#5d4037")); stem.position.set(2.2, REF.tdeskTop + 0.7, -8.8); S.add(stem);
    model(S, "books", { w: 1.5, x: -2.2, y: REF.tdeskTop, z: -9 });
    const globe = new THREE.Group(); globe.position.set(-0.2, REF.tdeskTop, -9.2); S.add(globe);
    const gs = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), sm("#3f8fd8", { map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#3f8fd8"; g.fillRect(0, 0, w, h); g.fillStyle = "#5bbf5b"; for (const [x, y, rx, ry] of [[50, 50, 30, 22], [120, 60, 22, 30], [190, 45, 34, 18], [200, 95, 14, 10]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }) })); gs.position.y = 0.95; globe.add(gs);
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.15, 16), sm("#8a6a45")); gb.position.y = 0.08; globe.add(gb);
    const ga = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), sm("#c9a86a", { metalness: 0.6 })); ga.position.y = 0.35; globe.add(ga);
    REF.studentChairs = [];
    for (const z of [0.5, 6.5]) for (const x of z < 3 ? [-8.6, 8.6] : [-8.6]) { // centre aisle kept free for the cameras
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
      openings: [{ wall: "S", at: 0, w: 3.6, h: 8, y0: 0, kind: "door", open: -1.65 }] });
    const hFloor = new THREE.MeshStandardMaterial({ map: planks("#b98250", "#9c6a3a", [5, 2]), roughness: 0.45 });
    const hWall = new THREE.MeshStandardMaterial({ map: paint("#e9dcc6", [1, 1]), roughness: 0.85 });
    const hLow = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 5.6, w: 24, d: 10, h: 12, floor: hFloor, wall: hWall, low: hLow, lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "N", at: 0, w: 3.6, h: 8, y0: 0, kind: "gap" }, { wall: "N", at: -8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f7c6d9" }, { wall: "W", at: 5.6, w: 3.8, h: 8, y0: 0, kind: "door" }, { wall: "S", at: 6, w: 4, h: 4.4, y0: 4, kind: "window", curtains: "#e8d3b0" }] });
    const sill = rbm(3.6, 0.1, 0.9, sm("#c89a68"), 0.03); sill.position.set(0, -0.02, 0.3); S.add(sill);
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
    {
      const tub = new THREE.Group(); tub.position.set(1.9, vh, vz + 0.3); VG.add(tub); REF.tub = tub; tub.visible = false;
      const prof = []; for (const [r, y] of [[0, 0], [0.58, 0], [0.62, 0.04], [0.62, 0.62], [0.58, 0.66], [0.54, 0.66], [0.54, 0.08], [0, 0.08]]) prof.push(new THREE.Vector2(r, y));
      const label = cvTex(512, 128, (g, w, h) => { g.fillStyle = "#f1dccd"; g.fillRect(0, 0, w, h); g.fillStyle = "#c9a27e"; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.fillStyle = "#6b4630"; g.textAlign = "center"; for (const cx of [128, 384]) { g.font = "bold 40px Georgia, serif"; g.fillText("COVER+", cx, 66); g.font = "bold 22px sans-serif"; g.fillText("FULL COVERAGE", cx, 100); } });
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), sm("#f1dccd", { map: label, roughness: 0.35 })); body.castShadow = true; tub.add(body);
      const inside = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.56, 48, 1, true), sm("#e9cdb6", { side: THREE.BackSide, roughness: 0.6 })); inside.position.y = 0.36; tub.add(inside);
      const rest = new THREE.Mesh(new THREE.CircleGeometry(0.53, 48), sm("#e2b48f", { roughness: 0.9 })); rest.rotation.x = -Math.PI / 2; rest.position.y = 0.1; tub.add(rest);
      for (let i = 0; i < 5; i++) { const swl = new THREE.Mesh(new THREE.TorusGeometry(0.2 + i * 0.05, 0.02, 6, 20, 1.6), sm("#d7a27c", { roughness: 0.9 })); swl.rotation.x = -Math.PI / 2; swl.rotation.z = i * 1.3; swl.position.y = 0.12; tub.add(swl); }
      const lid = new THREE.Group(); lid.position.set(1.15, 0, 0.35); tub.add(lid);
      const lidb = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.22, 48), sm("#2b2b2e", { roughness: 0.25 })); lidb.position.y = 0.11; lidb.castShadow = true; lid.add(lidb);
      const lidr = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 48), sm("#d4b25a", { metalness: 0.9, roughness: 0.2 })); lidr.rotation.x = Math.PI / 2; lidr.position.y = 0.2; lid.add(lidr);
      const brush = new THREE.Group(); brush.position.set(-0.4, 0.1, 0.9); brush.rotation.y = 0.6; tub.add(brush);
      const bh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 12), sm("#1d1d1f", { roughness: 0.3 })); bh.rotation.z = Math.PI / 2; brush.add(bh);
      const bfz = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 12), sm("#e8c6a8", { roughness: 0.95 })); bfz.rotation.z = Math.PI / 2; bfz.position.x = 0.9; brush.add(bfz);
      const bfr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), sm("#d4b25a", { metalness: 0.9, roughness: 0.2 })); bfr.rotation.z = Math.PI / 2; bfr.position.x = 0.62; brush.add(bfr);
    }
    {
      const billTex = cvTex(256, 320, (g, w, h) => { g.fillStyle = "#fdfdf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#9a9a9a"; for (let i = 0; i < 10; i++) g.fillRect(24, 120 + i * 18, 200 - (i % 3) * 30, 7); g.fillStyle = "#333"; g.font = "bold 20px sans-serif"; g.fillText("AMOUNT DUE: $1,240", 24, 300); g.save(); g.translate(w / 2, 70); g.rotate(-0.12); g.strokeStyle = "#d50000"; g.lineWidth = 7; g.strokeRect(-110, -36, 220, 72); g.fillStyle = "#d50000"; g.font = "bold 33px sans-serif"; g.textAlign = "center"; g.fillText("FINAL NOTICE", 0, 12); g.restore(); });
      const pile = new THREE.Group(); pile.position.set(-1.9, vh, vz + 0.4); VG.add(pile); REF.pile = pile; pile.visible = false;
      for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.025, 1.6), sm("#fff", { map: billTex, roughness: 0.9 })); b.position.y = 0.02 + i * 0.03; b.rotation.y = ((i * 0.37) % 0.7) - 0.35; b.castShadow = b.receiveShadow = true; pile.add(b); }
      const env = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.9), sm("#f1e3c4")); env.position.set(0.5, 0.24, 0.6); env.rotation.y = 0.5; pile.add(env);
    }
    REF.mirrorZ = -10 + 0.3; REF.mirrorY = 7.1; REF.mirrorW = 6.2; REF.mirrorH = 4.4;
    const mf = rbm(REF.mirrorW + 0.5, REF.mirrorH + 0.5, 0.2, sm("#d8b98a", { metalness: 0.5, roughness: 0.3 }), 0.12); mf.position.set(0, REF.mirrorY, -10 + 0.17); VG.add(mf);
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
    lamp(S, 0, 9.5, -6.5, "#fff1d6", 120, 30, ["night", "morning", "day"]);
    model(S, "sideTableDrawers", { h: 3.2, x: 6.5, z: 0.6 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 5.4, y: 3.2, z: 0.6 + 1.0 });
    lamp(S, 5.4, 5.2, 2.2, "#ffcf8a", 45, 18, ["night"]);
    model(S, "plantSmall1", { h: 1.8, x: 7.6, y: 3.2, z: 0.6 + 1.0 });
    model(S, "pottedPlant", { h: 5, x: 10.9, z: 9.6 });
    model(S, "rugRectangle", { w: 14, x: 0, z: 6, colors: { carpet: "#a8475a", carpetDarker: "#8a3a4a" } });
    picture(S, -3.6, 6.2, 10.55, Math.PI, 3, 2.2, (g, w, h) => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2d24b"; g.beginPath(); g.arc(200, 50, 26, 0, 7); g.fill(); g.fillStyle = "#4caf50"; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 80); g.lineTo(170, h); g.fill(); g.fillStyle = "#66bb6a"; g.beginPath(); g.moveTo(100, h); g.lineTo(190, 100); g.lineTo(w, h); g.fill(); });
    picture(S, -11.95, 6.2, 8.6, Math.PI / 2, 2.2, 2.8, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff8fbf"; g.fillRect(70, 110, 40, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(90, 90, 24, 0, 7); g.fill(); g.fillStyle = "#f2bd4b"; g.fillRect(66, 62, 48, 14); });
    picture(S, 3.6, 6.4, 0.62, 0, 2.2, 1.6, (g, w, h) => { g.fillStyle = "#8e63d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.fillText("HOME", w / 2, h / 2 + 14); }, "#ffffff");
    ceilingLight(S, -6, 5.6, 12);
    const nl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.1), sm("#fff", { emissive: "#9fd8ff", emissiveIntensity: 1.5 })); nl.position.set(-10, 1.2, 10.55); S.add(nl);
    lamp(S, -10, 1.6, 9.8, "#9fd8ff", 20, 10, ["night"]);
  }
  // ================= BEDROOM =================
  for (const Bd of [{ n: "bed", x: 500, wall: "#ffd9e8", pat: "dots", cur: "#ff9cc4", c1: "#ff8fbf", c2: "#ffb6d5", rug: "#c9b3ff", rug2: "#b59cf0", name: "MIA", nc: "#ff4f9a" }, { n: "bedleo", x: 600, wall: "#cfe2f7", pat: "stars", cur: "#5f8fd6", c1: "#3f6fc0", c2: "#6f9be0", rug: "#f2c14e", rug2: "#e0a93a", name: "LEO", nc: "#2f5fb0" }]) {
    const S = addSet(Bd.n, Bd.x);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint(Bd.wall, [1, 1], Bd.pat), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: Bd.cur }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.7, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: Bd.c1, carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, Bd.x - 4, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = Bd.c1; g.fillRect(0, 0, w, h); g.fillStyle = Bd.c2; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 0.9, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + (Bd.n === "bed" ? 0.42 : 0.6), -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 1.75, y: 3, z: -8 + 0.95 });
    lamp(S, 2.2, 6.2, -5.2, "#ffcf8a", 34, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: Bd.rug, carpetDarker: Bd.rug2 } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = Bd.nc; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText(Bd.name, w / 2, h / 2 + 24); }, Bd.cur);
    if (Bd.n === "bed") { REF.photo = mkPhoto(1.5); REF.photo.position.set(0.6 - 0.1, 3.02 + 0.95, -8 + 1.75); REF.photo.rotation.x = -0.12; S.add(REF.photo); }
    ceilingLight(S, 0, 0, 12);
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
  if (REF.billHouse) REF.billHouse.visible = false;
  if (setName === "street") {
    scene.background = new THREE.Color("#8fd0ff"); hemi.color.set("#dff1ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.3;
    key.intensity = 2.9; key.color.set("#fff3dc"); key.position.set(x + 25, 45, 35); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.5; renderer.toneMappingExposure = 1.0; return;
  }
  scene.background = new THREE.Color("#000000");
  if (mode === "night") { hemi.color.set("#8ea0d8"); hemi.groundColor.set("#3a3040"); hemi.intensity = 0.95; key.intensity = 0.9; key.color.set("#9fb4ff"); scene.environmentIntensity = 0.28; renderer.toneMappingExposure = 1.05; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.4; key.intensity = 2.0; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}
// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, house: 300, bath: 400, bed: 500, bedleo: 600 };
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
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }
function F(ch, o) { return (u) => { const hc = headC(ch); const K = o.k ?? 1.45; const d = K * lerp(o.d, o.d1 ?? o.d, u), yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; const pos = hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.05, Math.cos(a) * d)); const look = hc.clone().add(V(0, (o.ly || 0) * ch.scale, 0)); return { pos, look }; }; }
function OTS(a, b, o) { return (u) => { const ha = headC(a), hb = headC(b); const dir = hb.clone().sub(ha).setY(0).normalize(); const right = V(dir.z, 0, -dir.x); const back = lerp(o.back, o.back1 ?? o.back, u); const pos = ha.clone().addScaledVector(dir, -back).addScaledVector(right, o.side || 0).add(V(0, o.up || 0.6, 0)); return { pos, look: hb.clone().add(V(0, o.ly || 0, 0)) }; }; }
function C(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
const plates = { a: 0, b: 0 };
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t: Math.max(0, t), set, light, fov, cam, fn }); }
const nrm = (s) => s.replace(/[^a-z0-9']/gi, "").toLowerCase();
// start time of the n-th occurrence of a phrase
function ph(phrase, n = 1) { const P = phrase.split(" "); let k = 0; for (let i = 0; i <= W.length - P.length; i++) if (P.every((p, j) => nrm(W[i + j].w) === p) && ++k === n) return W[i].s; throw new Error("phrase " + phrase); }
const LS = 0.98, KS = 0.8, MS = 0.78; // Leo, kids, Mia
const PI = Math.PI;
const pop = (k) => (k <= 0 ? 0.001 : k < 0.14 ? (k / 0.14) * 1.35 : k < 0.26 ? 1.35 - ((k - 0.14) / 0.12) * 0.35 : 1);
function show(ch, key, k = 1) { const a = ch.extras[key]; a.visible = k > 0.002; a.scale.setScalar(a.userData.s * k); return a; }
function glowAt(ch, key, power) { const v = new THREE.Vector3(0, 0, -0.9); ch.root.updateMatrixWorld(true); ch.extras[key].localToWorld(v); glow.position.copy(v); glow.intensity = power * 0.4; }
const pulse = (t) => 0.5 + 0.5 * Math.sin(t * 7);
const arms = (ch, x) => { ch.arms[0].rotation.x = ch.arms[1].rotation.x = x; };
const zip = (ch, u) => { ch.zip.v.scale.y = Math.max(0.001, 1 - u); ch.zip.v.visible = u < 0.98; ch.zip.pull.position.y = lerp(0.35, 1.72, u); };
// camera behind a character's back. yaw offset from straight behind
function B(ch, o) { return (u) => { const v = new THREE.Vector3(o.x || 0, o.y ?? 1.1, o.z ?? -1.25); ch.root.updateMatrixWorld(true); ch.hips.localToWorld(v); const d = lerp(o.d, o.d1 ?? o.d, u), a = ch.root.rotation.y + PI + lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u); return { pos: v.clone().add(V(Math.sin(a) * d, o.dy || 0.6, Math.cos(a) * d)), look: v.clone().add(V(0, o.ly || 0, 0)) }; }; }
const backFull = (lt, tagMia, gone) => { for (const k of ALL_ARROWS) show(leo, k, 1); if (!gone) { show(leo, "mia", 1); leo.extras.mia.userData.tag.visible = !!tagMia; } };

// --- hook
S(0, "street", "day", 44, C("street", [4.4, 5.2, 13.6], [-0.6, 4.3, 2], [4.2, 5.0, 12.2], [0.9, 4.3, 2]), (lt) => {
  put(kid1, "street", -1.2 + lt * 1.5, 0.3, 2.6, PI / 2 - 0.35, KS); walk(kid1, lt); kid1.face({ eyes: "happy", mouth: "grin" });
  put(kid2, "street", -3.0 + lt * 1.5, 0.3, 1.6, PI / 2 - 0.35, KS); walk(kid2, lt + 0.25); kid2.face({ eyes: "squint", mouth: "smirk", brows: "angry", look: [0.8, 0] });
  return [{ who: kid1, text: "Best friends forever!", at: 0.1, size: 46 }];
});
S(ph("a glowing") - 0.12, "street", "day", 42, B(kid1, { d: 8.0, d1: 6.6, yaw: 0.3, dy: 1.2, ly: 0.5 }), (lt) => {
  put(kid1, "street", 2, 0.3, 2.2, PI * 0.9, KS); const k = lt - 0.18; idle(kid1, lt); show(kid1, "big", pop(k));
  if (k > 0) { glowAt(kid1, "big", 26 + 14 * pulse(lt)); const j = Math.exp(-k * 5) * 0.25; kid1.arms[0].rotation.set(-0.5 - j, 0, -0.7 - j); kid1.arms[1].rotation.set(-0.5 - j, 0, 0.7 + j); kid1.neck.rotation.x = -0.25 * Math.exp(-k * 3); }
});
S(ph("with their") - 0.08, "street", "day", 38, B(kid1, { d: 5.4, d1: 4.2, yaw: 0.1, dy: 0.4, y: 1.1 }), (lt) => {
  put(kid1, "street", 2, 0.3, 2.2, PI * 0.9, KS); idle(kid1, lt); show(kid1, "big"); glowAt(kid1, "big", 26 + 14 * pulse(lt));
});
S(ph("steal") - 0.08, "street", "day", 44, C("street", [0.4, 4.8, 14.0], [0.05, 4.2, 2], [0.2, 4.6, 12.6], [0.05, 4.1, 2]), (lt) => {
  put(kid3, "street", -1.35, 0.3, 2, 0.5, KS); idle(kid3, lt); kid3.face({ eyes: lt > 0.8 ? "wide" : "happy", mouth: lt > 0.8 ? "o" : "smile" }); kid3.extras.fries.visible = true; kid3.arms[1].rotation.set(-1.35, 0, 0); kid3.neck.rotation.y = 0.3;
  put(kid2, "street", 1.5, 0.3, 2, -0.75, KS); idle(kid2, lt); kid2.face({ eyes: "squint", mouth: "smirk", look: [-0.6, 0.2] });
  const u = eio(seg(lt, 0.25, 0.4)), v = eio(seg(lt, 0.8, 0.4)); kid2.arms[0].rotation.set(lerp(-0.2, -1.5, u) - v * 0.4, 0, lerp(0, 0.25, u) - v * 0.3); kid2.extras.fry.visible = v > 0.02;
  return [{ who: kid2, text: "Yoink!", at: 0.75, size: 54 }];
});
S(ph("and he gets") - 0.08, "street", "day", 40, B(kid3, { z: -0.8, d: 7.0, d1: 5.6, yaw: -0.4, dy: 1.0, ly: 0.7 }), (lt) => {
  put(kid3, "street", -1.5, 0.3, 2, PI + 0.2, KS); kid3.neck.rotation.y = 0.9; kid3.face({ eyes: "squint", mouth: "flat", brows: "angry" });
  show(kid3, "tiny", pop(lt - 0.3)); if (lt > 0.3) glowAt(kid3, "tiny", 12);
  return [{ who: kid3, text: "Really?!", at: 0.5, size: 50 }];
});
S(ph("tell your sister's") - 0.08, "class", "day", 46, C("class", [0.4, 5.2, 5.4], [-0.35, 4.2, -4.6], [0.2, 5.0, 4.0], [-0.35, 4.1, -4.6]), (lt) => {
  put(kid1, "class", -1.7, 0, -4.6, 0.75, KS); kid1.neck.rotation.y = 0.35; talk(kid1, lt, { eyes: "squint", mouth: "smirk" }, "talk"); kid1.arms[1].rotation.set(-2.3, 0, -0.25);
  put(kid2, "class", 1.0, 0, -4.6, -0.6, KS); idle(kid2, lt); kid2.face({ eyes: "wide", mouth: "grin", brows: "up" });
  return [{ who: kid1, text: "Psst... she likes Tom!", at: 0.08, size: 44 }];
});
S(ph("and she gets") - 0.08, "class", "day", 42, B(girl, { d: 7.4, d1: 6.2, yaw: 0.6, dy: 1.1, ly: 0.6 }), (lt) => {
  put(girl, "class", -4.2, 0, -5.4, PI + 0.4, KS); girl.neck.rotation.y = -0.95; girl.face({ eyes: "wide", mouth: "o", brows: "up" });
  const k = lt - 0.3; show(girl, "big", pop(k)); if (k > 0) glowAt(girl, "big", 28); girl.arms[0].rotation.set(-0.5, 0, -0.8); girl.arms[1].rotation.set(-0.5, 0, 0.8);
});
// --- Mia
S(ph("but mia never") - 0.1, "street", "day", 40, F(mia, { d: 5.0, d1: 4.2, yaw: 0.25, dy: 0.3, ly: -0.6 }), (lt) => {
  put(mia, "street", 4, 0.3, 2, -0.1, MS); idle(mia, lt, 1.5); mia.face({ eyes: "sparkle", mouth: "grin", blush: true }); mia.arms[0].rotation.set(-0.2, 0, -0.9 - Math.sin(lt * 6) * 0.1); mia.arms[1].rotation.set(-0.2, 0, 0.9 + Math.sin(lt * 6) * 0.1);
});
S(ph("not one") - 0.35, "street", "day", 40, B(mia, { z: -0.5, d: 6.4, d1: 5.6, yaw: 0.35, dy: 0.9, ly: 0.6 }), (lt) => {
  put(mia, "street", 4, 0.3, 2, PI + 0.1, MS); idle(mia, lt, 0.5); mia.neck.rotation.y = -1.0; mia.face({ eyes: "happy", mouth: "grin", blush: true });
});
S(ph("you're just lucky") - 0.08, "house", "day", 46, C("house", [-3.6, 5.2, 14.0 - 3], [-8.3, 4.5, 1.6], [-4.0, 5.1, 10.4], [-8.4, 4.4, 1.6]), (lt) => {
  put(leoCoat, "house", -9.4, 0, 1.4, 0.75, LS); idle(leoCoat, lt); zip(leoCoat, 0); talk(leoCoat, lt, { eyes: "happy", mouth: "smile" }, "grin"); leoCoat.neck.rotation.set(0.18, 0.25, 0);
  put(mia, "house", -6.9, 0, 2.6, -0.35, MS); idle(mia, lt); mia.face({ eyes: "open", mouth: "smile", look: [-0.6, -0.5] }); mia.neck.rotation.set(-0.2, -0.5, 0);
  leoCoat.arms[1].rotation.set(-1.0, 0, 0.1);
  return [{ who: leoCoat, text: "You're just lucky!", at: 0.08, size: 46 }];
});
S(ph("her big brother") - 0.08, "house", "day", 38, F(leoCoat, { d: 3.6, d1: 3.1, yaw: 0.2, dy: 0.1, ly: -0.25 }), (lt) => {
  put(leoCoat, "house", -6, 0, 2.2, 0.2, LS); idle(leoCoat, lt); zip(leoCoat, 0); leoCoat.face({ eyes: "open", mouth: "smile", blush: true });
});
S(ph("and he zipped") - 0.05, "house", "day", 38, F(leoCoat, { d: 4.4, d1: 3.9, yaw: 0.15, dy: 0.1, ly: -1.15 }), (lt, d) => {
  put(leoCoat, "house", -6, 0, 2.2, 0.2, LS); const u = eio(seg(lt, 0.2, d * 0.55)); zip(leoCoat, u); leoCoat.face({ eyes: "open", mouth: u > 0.9 ? "smile" : "flat", look: [0, u > 0.9 ? 0 : 0.6] }); leoCoat.neck.rotation.x = lerp(0.2, 0, u);
  leoCoat.arms[1].rotation.set(lerp(-0.75, -1.28, u), 0, -0.7);
});
S(ph("he wore it at") - 0.06, "house", "morning", 46, C("house", [3.4, 6.2, 4.6], [0, 4.5, -3.4], [2.8, 6.0, 3.8], [0, 4.5, -3.4]), (lt) => {
  sitOn(leoCoat, REF.chairMom, 0, LS); leoCoat.extras.skirt.visible = false; leoCoat.face({ eyes: "happy", mouth: "smile" }); idle(leoCoat, lt); arms(leoCoat, -0.95);
});
S(ph("he wore it in") - 0.06, "street", "day", 44, C("street", [9.0, 4.8, 13.4], [8.1, 3.9, 2], [8.6, 4.6, 12.0], [8.1, 3.8, 2]), (lt) => {
  put(leoCoat, "street", 7.0, 0.3, 2, 0.15, LS); idle(leoCoat, lt); leoCoat.face({ eyes: "squint", mouth: "wobble", brows: "sad", tears: 0.0, blush: true }); leoCoat.arms[1].rotation.set(-2.5, 0, -0.35);
  put(kid2, "street", 9.6, 0.3, 2.2, -0.3, KS); idle(kid2, lt); kid2.face({ eyes: "wide", mouth: "o", brows: "up" });
  return [{ who: kid2, text: "Aren't you HOT?!", at: 0.1, size: 48 }];
});
const lie = (ch, set, sc) => { put(ch, set, -4, REF.mattress + 0.6, -2.2, 0, sc); ch.root.rotation.set(-PI / 2, 0, 0); };
S(ph("he even wore") - 0.06, "bedleo", "night", 42, (u) => ({ pos: V(597.4, 10.2, 1.6).lerp(V(597.1, 9.4, 0.4), u), look: V(596.0, REF.mattress + 1.2, -4.9) }), (lt) => {
  lie(leoCoat, "bedleo", LS); leoCoat.root.position.y = REF.mattress + 0.42; leoCoat.extras.skirt.visible = false; leoCoat.face({ eyes: "closed", mouth: "smile" });
  return [{ who: leoCoat, text: "zzz", at: 0.25, size: 46, dx: 270 }];
});
// --- the secret
const crowd = (lt, a = 1) => {
  const b = (k) => Math.abs(Math.sin(lt * 9 + k)) * 0.12 * a;
  put(kid1, "class", -3.0, b(0), -4.8, 0.85, KS); kid1.face({ eyes: "happy", mouth: "laugh" }); kid1.arms[1].rotation.set(-1.45, 0, -0.1);
  put(kid2, "class", 3.0, b(1), -4.6, -0.85, KS); kid2.face({ eyes: "happy", mouth: "laugh", tears: 0.25 }); kid2.arms[0].rotation.set(-1.45, 0, 0.1);
  put(kid3, "class", -1.1, b(2), -7.0 + 1.9, 0.2, KS); kid3.root.position.z = -6.0; kid3.face({ eyes: "happy", mouth: "grin" });
  put(girl, "class", 1.1, b(3), -6.0, -0.2, KS); girl.face({ eyes: "happy", mouth: "laugh" }); girl.arms[1].rotation.set(-2.6, 0, 0.2);
};
S(ph("then one monday") - 0.12, "class", "day", 54, C("class", [0.4, 6.4, 8.8], [0, 3.3, -3], [0.3, 6.0, 7.0], [0, 3.3, -3]), (lt) => {
  crowd(lt, 0.4); put(mia, "class", 0, 0, -1.6, PI - 0.05, MS); mia.face({ eyes: "wide", mouth: "o" }); idle(mia, lt);
  return [{ who: kid1, text: "Did you hear?!", at: 0.35, size: 44 }];
});
S(ph("knew mia's") - 0.05, "class", "day", 38, F(mia, { d: 3.6, d1: 2.9, yaw: 0.1, dy: 0.1, ly: -0.1 }), (lt) => {
  put(mia, "class", 0, 0, -1.6, 0, MS); idle(mia, lt); mia.face({ eyes: "wide", mouth: "wobble", brows: "sad" });
});
S(ph("she still talked") - 0.08, "bed", "night", 44, C("bed", [2.9, 5.5, 6.4], [1.0, 4.0, -2.2], [2.4, 5.2, 5.2], [1.0, 4.0, -2.2]), (lt) => {
  REF.photo.visible = false; put(mia, "bed", 1.1, 0, -2.2, 0.25, MS); idle(mia, lt); mia.face({ eyes: "happy", mouth: "smile", tears: 0.25 }); mia.neck.rotation.x = 0.2; mia.extras.photo.visible = true; glow.color.set("#ffdcb0"); glow.position.set(502.4, 5.4, 1.6); glow.intensity = 16; mia.arms[0].rotation.set(-1.15, 0, 0.3); mia.arms[1].rotation.set(-1.15, 0, -0.3);
  return [{ who: mia, text: "Goodnight, Mom.", at: 0.1, size: 46 }];
});
S(ph("mom's photo") - 0.08, "bed", "night", 36, (u) => ({ pos: V(501.0, 5.6, 0.4).lerp(V(500.8, 5.1, -1.2), u), look: V(500.6, 4.2, -6.4) }), () => { REF.photo.visible = true; });
S(ph("baby") - 0.12, "class", "day", 54, C("class", [-0.2, 5.2, 7.2], [0, 4.0, -4.8], [0, 5.0, 6.0], [0, 4.0, -4.8]), (lt) => {
  crowd(lt, 1.2);
  return [{ who: kid1, text: "BABY!", at: 0.03, size: 60 }, { who: kid2, text: "HAHAHA", at: 0.4, size: 50 }];
});
S(ph("leo ran in") - 0.1, "class", "day", 46, C("class", [3.2, 5.4, 9.2 - 2], [11.4, 4.6, 7.8], [1.6, 5.2, 5.6], [8.6, 4.3, 6.4]), (lt) => {
  put(leoCoat, "class", 12.2 - lt * 5, 0, 8 - lt * 2.4, -PI / 2 - 0.4, LS); walk(leoCoat, lt, 1.7); leoCoat.face({ eyes: "wide", mouth: "open", brows: "sad" });
  return [{ who: leoCoat, text: "MIA!", at: 0.05, size: 60 }];
});
const hugC = (lt, set, x, z, ry, big, small, u, sB = LS) => { // big faces ry, small faces back
  const dx = Math.sin(ry) * 1.32, dz = Math.cos(ry) * 1.32;
  put(big, set, x, 0, z, ry, sB); big.neck.rotation.x = 0.22; put(small, set, x + dx, 0, z + dz, ry + PI, MS); small.neck.rotation.x = -0.25;
  big.arms[0].rotation.set(lerp(0, -1.4, u), 0, lerp(0, 0.3, u)); big.arms[1].rotation.set(lerp(0, -1.4, u), 0, lerp(0, -0.3, u));
  small.arms[0].rotation.set(-1.3 * u, 0, -0.32); small.arms[1].rotation.set(-1.3 * u, 0, 0.32);
};
S(ph("and hugged her") - 0.05, "class", "day", 42, C("class", [4.6, 5.2, 3.4], [0, 3.7, -3], [4.0, 5.0, 2.6], [0, 3.7, -3]), (lt) => {
  hugC(lt, "class", -0.6, -3, PI / 2 - 0.35, leoCoat, mia, eio(seg(lt, 0, 0.35))); leoCoat.face({ eyes: "closed", mouth: "smile", brows: "sad" }); mia.face({ eyes: "closed", mouth: "wobble", tears: 0.6 });
});
S(ph("but when mia") - 0.08, "class", "day", 40, F(mia, { d: 4.2, d1: 3.7, yaw: -0.5, dy: 0.2, ly: -0.4 }), (lt) => {
  put(mia, "class", 0, 0, -2, 0.1, MS); const u = eio(seg(lt, 0.15, 0.6)); mia.neck.rotation.y = -1.0 * u; mia.hips.rotation.y = -0.35 * u; mia.face({ eyes: "wide", mouth: "flat", tears: 0.3, brows: "up", look: [-0.7, 0] }); mia.arms[0].rotation.set(0.5 * u, 0, -0.3);
});
S(ph("there was no") - 0.08, "class", "day", 38, B(mia, { z: -0.5, d: 7.0, d1: 6.0, yaw: 0.25, dy: 0.8, ly: 1.5 }), (lt) => {
  put(mia, "class", 0, 0, -2, PI, MS); mia.neck.rotation.y = -0.95; mia.face({ eyes: "wide", mouth: "o", brows: "up" }); idle(mia, lt, 0.4);
  return [{ who: mia, text: "No arrow...?", at: 0.2, size: 46 }];
});
S(ph("ask your brother") - 0.08, "class", "day", 42, C("class", [-4.3, 5.0, 4.2], [-5.4, 4.1, -4.6], [-4.5, 4.8, 3.2], [-5.4, 4.0, -4.6]), (lt) => {
  put(mia, "class", -6.5, 0, -4.4, 0.35, MS); idle(mia, lt); mia.face({ eyes: "sad", mouth: "frown", brows: "sad", tears: 0.3 });
  put(zoe, "class", -4.3, 0, -4.8, -0.75, MS); zoe.neck.rotation.y = -0.3; talk(zoe, lt, { eyes: "squint", mouth: "smirk" }, "talk"); zoe.arms[0].rotation.set(-2.3, 0, 0.25);
  return [{ who: zoe, text: "Ask your brother...", at: 0.08, size: 44 }];
});
S(ph("whispered her best") - 0.08, "class", "day", 38, F(zoe, { d: 3.4, d1: 2.8, yaw: 0.15, dy: 0.1, ly: -0.1 }), (lt) => {
  put(zoe, "class", -4.3, 0, -4.8, 0.1, MS); idle(zoe, lt); zoe.face({ eyes: "squint", mouth: "smirk", brows: "angry", look: [-0.7, 0] });
});
// --- the clash
const clash = (lt) => {
  put(leoCoat, "house", -9.6, 0, 0.6, 0.9, LS); put(mia, "house", -6.4, 0, 3.0, PI + 0.9, MS); leoCoat.neck.rotation.x = 0.2; mia.neck.rotation.x = -0.25;
};
S(ph("so mia screamed") - 0.08, "house", "day", 42, OTS(leoCoat, mia, { back: 1.9, back1: 1.5, side: -1.9, up: 1.3, ly: 0.35 }), (lt) => {
  clash(lt); idle(mia, lt, 2); talk(mia, lt, { eyes: "wide", mouth: "frown", brows: "angry", tears: 0.5 }, "open"); mia.arms[1].rotation.set(-1.5, 0, -0.15); leoCoat.face({ eyes: "wide", mouth: "o" });
  return [{ who: mia, text: "YOU TOLD THEM!", at: 0.55, size: 54 }];
});
S(ph("you're not my") - 0.06, "house", "day", 38, F(mia, { d: 3.7, d1: 3.0, yaw: 0.25, dy: 1.5, ly: 0.35 }), (lt) => {
  clash(lt); leoCoat.root.visible = false; talk(mia, lt, { eyes: "squint", mouth: "frown", brows: "angry", tears: 0.8 }, "open"); mia.arms[0].rotation.x = mia.arms[1].rotation.x = -0.2; mia.neck.rotation.y = Math.sin(lt * 12) * 0.08;
  return [{ who: mia, text: "You're NOT my brother!", at: 0.08, size: 46 }];
});
S(ph("leo didn't") - 0.1, "house", "day", 40, F(leoCoat, { d: 4.2, d1: 3.7, yaw: -0.25, dy: 0.1, ly: -0.3 }), (lt) => {
  clash(lt); mia.root.visible = false; idle(leoCoat, lt, 0.5); leoCoat.face({ eyes: "sad", mouth: "flat", brows: "sad" }); leoCoat.neck.rotation.x = 0.15;
});
S(ph("he just smiled") - 0.05, "house", "day", 36, F(leoCoat, { d: 3.1, d1: 2.7, yaw: -0.1, dy: 0.05 }), (lt) => {
  clash(lt); mia.root.visible = false; leoCoat.neck.rotation.x = 0; leoCoat.face({ eyes: "sad", mouth: lt > 0.25 ? "smile" : "flat", brows: "sad", tears: Math.round(seg(lt, 0.2, 0.7) * 10) / 20 });
});
// --- the reveal
S(ph("that night") - 0.1, "bath", "night", 48, C("bath", [5.4, 5.4, 10.0], [0.4, 4.0, -1], [4.6, 5.2, 9.4], [-0.4, 4.0, -2.5]), (lt) => {
  put(mia, "bath", 3.0 - lt * 0.7, 0, 7.4 - lt * 1.3, PI + 0.42, MS); walk(mia, lt, 0.5); mia.face({ eyes: "open", mouth: "o" });
});
S(ph("leo was standing") - 0.06, "bath", "night", 46, (u) => ({ pos: V(400.5, 6.3, 6.6).lerp(V(400.0, 6.1, 4.8), u), look: V(399.1, 4.5, -6.5) }), (lt) => {
  put(mia, "bath", 0.7, 0, 1.2, PI + 0.25, MS); mia.neck.rotation.y = 0.2; mia.face({ eyes: "wide", mouth: "o" });
  put(leo, "bath", -1.0, 0, -6.0, PI, LS); idle(leo, lt); leo.face({ eyes: "sad", mouth: "flat", brows: "sad" }); backFull(lt, false); arms(leo, -0.5);
});
S(ph("his back was") - 0.06, "bath", "night", 56, B(leo, { d: 7.0, d1: 5.6, yaw: 0.12, yaw1: 0.02, dy: 1.0, ly: 0.3 }), (lt) => {
  put(leo, "bath", -1.0, 0, -6.0, PI, LS); idle(leo, lt); leo.face({ eyes: "sad", mouth: "frown", brows: "sad" }); backFull(lt, false); arms(leo, -0.5); glowAt(leo, "mia", 10 + 10 * pulse(lt));
});
S(ph("she read the") - 0.08, "bath", "night", 38, F(mia, { d: 3.4, d1: 2.9, yaw: -0.15, dy: 0.05 }), (lt) => {
  put(mia, "bath", 0.6, 0, 1.6, 0.1, MS); mia.face({ eyes: "wide", mouth: "o", brows: "up", look: [Math.round(Math.sin(lt * 6) * 2) / 3, 0] }); idle(mia, lt);
});
const tagShot = (t, key, d, d1) => S(t, "bath", "night", 38, (u) => { const a = leo.extras[key]; leo.root.updateMatrixWorld(true); const v = a.localToWorld(V(0, 0, -1.5)); const q = a.localToWorld(V(0, 0.25, -1.5 - lerp(d, d1, u) / a.userData.s)); return { pos: q, look: v.add(V(0, 0.25, 0)) }; }, (lt) => {
  put(leo, "bath", -1.0, 0, -6.0, PI - leo.extras[key].rotation.y * 0.9, LS); leo.face({ eyes: "sad", mouth: "frown" }); backFull(lt, false); arms(leo, -0.5); leo.extras[key].scale.multiplyScalar(1 + 0.18 * eout(seg(lt, 0, 0.2))); glowAt(leo, key, 9);
});
tagShot(ph("the kids at") - 0.06, "k5", 3.4, 2.7);
tagShot(ph("her dad") - 0.05, "dad", 3.4, 2.7);
tagShot(ph("zoe", 2) - 0.08, "zoe", 3.4, 2.6);
S(ph("they weren't") - 0.06, "bath", "night", 38, F(mia, { d: 3.2, d1: 2.6, yaw: 0.15, dy: 0.05 }), (lt) => {
  put(mia, "bath", 0.6, 0, 1.6, 0.1, MS); idle(mia, lt); mia.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: Math.round(seg(lt, 0.4, 0.8) * 8) / 10 });
});
// flashback: the classroom hug seen from behind Mia
S(ph("with every hug") - 0.08, "class", "day", 42, B(mia, { d: 7.6, d1: 6.6, yaw: 0.45, dy: 1.6, ly: 0.8 }), (lt) => {
  hugC(lt, "class", 0, -4.6, 0, leoCoat, mia, 1); leoCoat.face({ eyes: "closed", mouth: "smile", brows: "sad" }); mia.face({ eyes: "closed", mouth: "wobble", tears: 0.6 }); show(mia, "zoe"); glowAt(mia, "zoe", 22 + 8 * pulse(lt));
});
S(ph("he had pulled") - 0.05, "class", "day", 40, B(mia, { d: 7.4, d1: 7.0, yaw: 0.55, dy: 1.4, ly: 0.6 }), (lt, d) => {
  hugC(lt, "class", 0, -4.6, 0, leoCoat, mia, 1); leoCoat.face({ eyes: "open", mouth: "flat", brows: "sad", look: [0, 0.6] }); mia.face({ eyes: "closed", mouth: "smile", tears: 0.4 });
  const u = eio(seg(lt, 0.25, d * 0.6)); const a = show(mia, "zoe"); a.position.z = -0.5 - u * 0.9; glowAt(mia, "zoe", 24); leoCoat.arms[0].rotation.set(-1.75, 0, 0.12);
});
S(ph("and put it") - 0.06, "bath", "night", 54, B(leo, { d: 6.0, d1: 5.2, yaw: 0.1, dy: 1.0, ly: 0.3 }), (lt, d) => {
  put(leo, "bath", -1.0, 0, -6.0, PI, LS); idle(leo, lt, 0.4); for (const k of ALL_ARROWS) if (k !== "zoe") show(leo, k, 1);
  const u = eio(seg(lt, 0.15, d * 0.45)), a = show(leo, "zoe"); a.position.copy(a.userData.p).add(V((1 - u) * -0.6, (1 - u) * 0.8, -(1 - u) * 1.8)); glowAt(leo, "zoe", 14 + 26 * Math.exp(-Math.abs(lt - 0.15 - d * 0.45) * 5));
  leo.neck.rotation.x = 0.3 * u; leo.face({ eyes: "closed", mouth: "wobble", brows: "sad" }); arms(leo, -0.5);
});
S(ph("so mia would") - 0.06, "bed", "night", 42, (u) => ({ pos: V(498.7, 7.8, 7.0).lerp(V(498.5, 7.5, 5.6), u), look: V(497.9, REF.mattress + 1.7, -4.6) }), (lt) => {
  lie(mia, "bed", MS); mia.root.position.y = REF.mattress + 0.45; mia.root.position.z = -2.9; mia.face({ eyes: "closed", mouth: "smile", blush: true });
  put(leoCoat, "bed", -0.3, 0, -4.6, -PI / 2 + 0.75, LS); leoCoat.neck.rotation.x = 0.3; leoCoat.face({ eyes: "happy", mouth: "smile", tears: 0.4 }); idle(leoCoat, lt, 0.5);
});
S(ph("but the biggest") - 0.08, "bath", "night", 54, B(leo, { d: 6.6, d1: 5.0, yaw: -0.16, yaw1: -0.06, dy: 0.9, ly: 0.1 }), (lt) => {
  put(leo, "bath", -1.0, 0, -6.0, PI, LS); idle(leo, lt, 0.4); backFull(lt, false); arms(leo, -0.5); leo.extras.mia.scale.multiplyScalar(1 + 0.06 * pulse(lt)); glowAt(leo, "mia", 26 + 22 * pulse(lt)); leo.face({ eyes: "sad", mouth: "frown" });
});
S(ph("was still glowing") - 0.05, "bath", "night", 38, F(mia, { d: 3.2, d1: 2.7, yaw: 0.05, dy: 0.05 }), (lt) => {
  put(mia, "bath", 0.6, 0, 1.6, 0.1, MS); mia.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: 0.8 }); glow.position.set(400.8, 3.6, 4.4); glow.intensity = 18 + 14 * pulse(lt);
});
S(ph("it said mia") - 0.06, "bath", "night", 38, B(leo, { z: -2.0, d: 5.2, d1: 3.7, yaw: -0.05, dy: 0.25, y: 1.0 }), (lt) => {
  const k = lt - 0.44;
  put(leo, "bath", -1.0, 0, -6.0, PI, LS); backFull(lt, k > 0); arms(leo, -0.5); const tg = leo.extras.mia.userData.tag; tg.scale.setScalar(pop(k)); leo.extras.mia.scale.multiplyScalar(1.08); glowAt(leo, "mia", k > 0 ? 34 + 14 * pulse(lt) : 14); leo.face({ eyes: "sad", mouth: "frown" });
});
// --- morning
S(ph("the next morning") - 0.1, "bedleo", "morning", 44, F(leo, { d: 4.8, d1: 4.2, yaw: 0.55, dy: 0.7, ly: -0.3 }), (lt) => {
  const u = eio(seg(lt, 0.3, 0.6)); put(leo, "bedleo", -4, REF.mattress + 0.47 * LS - 2 * LS, -5.1, 0, LS); leo.legs[0].rotation.x = leo.legs[1].rotation.x = -PI / 2;
  leo.face({ eyes: u > 0.6 ? "wide" : "closed", mouth: u > 0.6 ? "o" : "smile", brows: u > 0.6 ? "up" : "none" }); leo.neck.rotation.x = lerp(0.3, 0, u); leo.arms[0].rotation.set(lerp(0, -2.5, u), 0, -0.3); leo.arms[1].rotation.x = -0.5;
});
S(ph("and one arrow") - 0.06, "bedleo", "morning", 52, B(leo, { d: 7.0, d1: 5.4, yaw: 0.2, yaw1: 0.05, dy: 0.7, ly: 0.2 }), (lt) => {
  put(leo, "bedleo", 1.0, 0, -1.0, PI - 0.1, LS); idle(leo, lt); backFull(lt, false, true); leo.neck.rotation.y = -0.9; leo.face({ eyes: "wide", mouth: "o", brows: "up" }); leo.arms[0].rotation.set(0.4, 0, -0.2);
  leo.extras.hole.visible = true; leo.extras.hole.scale.setScalar(1 + 0.15 * pulse(lt));
});
S(ph("he ran to") - 0.06, "house", "morning", 46, (u) => ({ pos: V(lerp(295.0, 297.4, u), 5.4, lerp(10.4, 9.8, u)), look: headC(leo).add(V(0.4, 0.1, 0)) }), (lt) => {
  put(leo, "house", -12.2 + lt * 4.6, 0, 6 - lt * 1.6, PI / 2 + 0.3, LS); walk(leo, lt, 1.7); leo.face({ eyes: "wide", mouth: "open", brows: "sad" }); for (const k of ALL_ARROWS) show(leo, k, 1);
  return [{ who: leo, text: "Mia?!", at: 0.15, size: 56 }];
});
S(ph("mia was already") - 0.08, "house", "morning", 40, F(mia, { d: 4.4, d1: 3.7, yaw: 0.2, dy: 0.2, ly: -0.35 }), (lt) => {
  put(mia, "house", 0.4, 0, 6.6, 0.1 - PI / 2, MS); idle(mia, lt); mia.face({ eyes: "happy", mouth: "smile", tears: 0.4, blush: true });
});
S(ph("and she hugged") - 0.06, "house", "morning", 44, C("house", [-1.4, 5.9, 0.6], [-5.2, 4.0, 6], [-1.7, 5.7, 1.2], [-5.2, 4.0, 6]), (lt) => {
  hugC(lt, "house", -5.8, 6, PI / 2, leo, mia, eio(seg(lt, 0, 0.4))); leo.face({ eyes: "wide", mouth: "wobble", tears: 0.6, brows: "sad" }); mia.face({ eyes: "closed", mouth: "smile", tears: 0.6 }); for (const k of ALL_ARROWS) show(leo, k, 1);
});
S(ph("you're just lucky", 2) - 0.08, "house", "morning", 38, F(mia, { d: 3.4, d1: 2.9, yaw: 0.2, dy: 0.1, ly: -0.05 }), (lt) => {
  put(mia, "house", 0, 0, 6.8, -PI / 2 + 0.2, MS); mia.neck.rotation.x = -0.15; talk(mia, lt, { eyes: "happy", mouth: "smile", tears: 0.6, blush: true }, "talk");
  return [{ who: mia, text: "You're just lucky.", at: 0.06, size: 48 }];
});
S(ph("she whispered") - 0.05, "house", "morning", 36, F(leo, { d: 3.2, d1: 2.8, yaw: -0.2, dy: 0.05 }), (lt) => {
  put(leo, "house", -3, 0, 6.8, PI / 2, LS); leo.neck.rotation.x = 0.1; leo.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: 0.7 }); for (const k of ALL_ARROWS) show(leo, k, 1);
});
S(ph("and she zipped") - 0.05, "house", "morning", 38, F(miaCoat, { d: 4.6, d1: 4.0, yaw: 0.15, dy: 0.15, ly: -1.1 }), (lt, d) => {
  put(miaCoat, "house", 0, 0, 6.8, -PI / 2 + 0.2, MS); const u = eio(seg(lt, 0.15, d * 0.7)); zip(miaCoat, u); miaCoat.face({ eyes: "happy", mouth: "smile", tears: 0.6, blush: true }); miaCoat.arms[1].rotation.set(lerp(-0.75, -1.28, u), 0, -0.7);
});
S(ph("big yellow coat", 2) - 0.05, "house", "morning", 44, (u) => ({ pos: V(302.0, 4.6, 8.0).lerp(V(304.2, 5.6, 8.8), u), look: V(296.9, 3.2, 6.8).lerp(V(296.4, 3.4, 6.8), u) }), (lt) => {
  put(miaCoat, "house", -3.8, 0, 6.8, -PI / 2, MS); zip(miaCoat, 1); miaCoat.face({ eyes: "happy", mouth: "smile", tears: 0.6 }); idle(miaCoat, lt, 0.5); show(miaCoat, "mia", 1); glowAt(miaCoat, "mia", 20 + 16 * pulse(lt));
  put(leo, "house", -6.7, 0, 6.8, PI / 2, LS); leo.neck.rotation.x = 0.2; leo.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.9 }); idle(leo, lt, 0.5);
});
SH.sort((a, b) => a.t - b.t);
window.__shots = SH.map((s, i) => [s.t, i < SH.length - 1 ? SH[i + 1].t : DUR]);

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
  REF.photo.visible = true;
  plates.a = 0; plates.b = 0; glow.intensity = 0; glow.color.set("#ff2a1c");
  for (const ch of [leoCoat, miaCoat]) { ch.extras.skirt.visible = true; zip(ch, 1); }
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  const T0 = REF.tableTop + 0.07;
  REF.plateA.position.set(lerp(0, 0.9, plates.a), T0, lerp(-1.3, -0.2, plates.a));
  REF.plateB.position.set(-lerp(0, 0.6, plates.b), T0, lerp(1.3, 0.15, plates.b));
  const solids = SETS[sh.set].userData.solids;
  const vis = CH.filter((c) => c.root.visible);
  for (const ch of vis) { ch.root.updateMatrixWorld(true); }
  const bodyBox = (c) => [new THREE.Box3().setFromObject(c.torso), new THREE.Box3().setFromObject(c.head.children[0])];
  for (const ch of vis) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch).flatMap(bodyBox)]);
  const u = eio(clamp(lt / d, 0, 1));
  const cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos);
  camera.position.x += Math.sin(t * 1.3) * 0.02; camera.position.y += Math.sin(t * 1.7 + 1) * 0.018;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.updateMatrixWorld();
  if (sh.set === "bath") renderMirror();
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
    el.querySelector(".b").textContent = b.text; el.querySelector(".b").style.fontSize = (b.size || 44) + "px";
    const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
    const w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    const x = clamp(p[0] - w / 2 + (b.dx || 0), 30, 1050 - w), y = clamp(p[1] - h - 30, 640, 1700);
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
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ toneMapped: false, map: cvTex(640, 360, (g, w, h) => { g.fillStyle = "#79c8f5"; g.fillRect(0, 0, w, h); g.fillStyle = "#6cc24a"; g.fillRect(0, 250, w, 110); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(320, 190, 80, 0, 7); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(292, 175, 11, 0, 7); g.arc(348, 175, 11, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.arc(320, 195, 40, 0.3, 2.84); g.stroke(); }) }));
  scr.position.copy(REF.tvScreenPos); scr.rotation.y = -Math.PI / 2; H.add(scr);
  mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(REF.mirrorW, REF.mirrorH), mirrorMat); mirrorMesh.position.set(-1.5, REF.mirrorY, REF.mirrorZ); SETS.bath.add(mirrorMesh);
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
