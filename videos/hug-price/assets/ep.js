// EPISODE "HUG PRICE" (EN) — complete furnished rooms, R6 avatars, limb collision, real mirror, TV render target.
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
const KEEP_CASE = new Set(["leo", "i", "i'm"]);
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
const star = (g, w, h) => { g.fillStyle = "#ffd84a"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 26 : 62; g.lineTo(w / 2 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill(); };
const leo = makeChar({ skin: SKIN, hair: "short", hairColor: "#6b3e22", shirtColor: "#3f7fe0", sleeves: "short", pants: "#3a3f4f", shoes: "#e8473a", shirt: star, seed: 5 });
const moon = (g, w, h) => { g.fillStyle = "#fff6c0"; g.beginPath(); g.arc(w / 2, 120, 52, 0, 7); g.fill(); g.fillStyle = "#8fb6ef"; g.beginPath(); g.arc(w / 2 + 26, 104, 46, 0, 7); g.fill(); g.fillStyle = "#fff6c0"; for (const [x, y] of [[60, 60], [200, 70], [180, 200], [70, 190]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } };
const leoPJ = makeChar({ skin: SKIN, hair: "short", hairColor: "#6b3e22", shirtColor: "#8fb6ef", sleeves: "long", pants: "#8fb6ef", shoes: "#f4f4f4", shirt: moon, seed: 5 });
const cardigan = (g, w, h) => { g.fillStyle = "#f6efe2"; g.beginPath(); g.moveTo(w / 2 - 40, 0); g.lineTo(w / 2, 70); g.lineTo(w / 2 + 40, 0); g.fill(); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(w / 2 - 3, 70, 6, h); g.fillStyle = "#f3e3c3"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 16, 96 + i * 42, 8, 0, 7); g.fill(); } g.fillStyle = "rgba(255,255,255,0.12)"; for (let y = 0; y < h; y += 14) g.fillRect(0, y, w, 4); };
const granny = makeChar({ skin: "#efc6a4", hair: "bun", hairColor: "#d9d9df", lashes: true, glasses: true, shirtColor: "#b8566f", sleeves: "long", pants: "#5a4a63", shoes: "#5a3a2a", shirt: cardigan, seed: 9 });
const nightie = (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(26 + i * 52, 26 + j * 52, 7, 0, 7); g.fill(); } g.fillStyle = "#fff"; g.fillRect(w / 2 - 40, 0, 80, 14); };
const grannyN = makeChar({ skin: "#efc6a4", hair: "bun", hairColor: "#d9d9df", lashes: true, glasses: true, shirtColor: "#9c8ad0", sleeves: "long", pants: "#9c8ad0", shoes: "#e9e3f5", shirt: nightie, seed: 9 });
const kid1 = makeChar({ skin: "#e8b98e", hair: "spiky", hairColor: "#1d1d22", shirtColor: "#2f6fe0", pants: "#333a48", shoes: "#d23b3b", seed: 4,
  shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(58, 160, w - 116, 70); g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("COOL", w / 2, 116); } });
const kid2 = makeChar({ skin: "#f3cfae", hair: "pigtails", hairColor: "#c8502a", bow: "#ffd23f", lashes: true, shirtColor: "#f3c623", pants: "#3a5a9a", shoes: "#333", seed: 8,
  shirt: (g, w, h) => { g.lineWidth = 8; g.strokeStyle = "#222"; g.fillStyle = "#222"; g.beginPath(); g.arc(w / 2, 130, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 - 18, 118, 7, 0, 7); g.arc(w / 2 + 18, 118, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, 136, 26, 0.2, Math.PI - 0.2); g.stroke(); } });
const kid3 = makeChar({ skin: "#8a5a3c", hair: "curly", hairColor: "#111", shirtColor: "#46b45a", pants: "#2c2c35", shoes: "#fff", seed: 6,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.fillText("23", w / 2, 160); } });
const mom = makeChar({ skin: "#e7b48c", hair: "long", hairColor: "#2b1a12", lashes: true, shirtColor: "#ff7aa8", pants: "#34344f", shoes: "#ffffff", seed: 12,
  shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.2)"; for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 36, w, 9); } });
const dad = makeChar({ skin: "#d9a57c", hair: "slick", hairColor: "#3b2414", shirtColor: "#2a9d8f", pants: "#2b3a4a", shoes: "#222", seed: 2,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 50); g.lineTo(w / 2 + 44, 0); g.fill(); g.fillStyle = "#1f7a6f"; g.fillRect(w / 2 - 3, 50, 6, 60); } });
const teacher = makeChar({ skin: "#d9a57c", hair: "long", hairColor: "#9a5a2a", lashes: true, glasses: true, shirtColor: "#4f8a55", pants: "#4a3f35", shoes: "#3a2a1a", seed: 13 });
const CH = [leo, leoPJ, granny, grannyN, kid1, kid2, kid3, mom, dad, teacher];
for (const ch of CH) scene.add(ch.root);
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
// ---- wool hat (Roblox accessory: smooth knit beanie + folded brim + pompom) ----
const knitT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#d8453f"; g.fillRect(0, 0, w, h); for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { g.fillStyle = (x + y) % 2 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.08)"; g.beginPath(); g.ellipse(x * 16 + 8, y * 16 + 8, 5, 8, 0, 0, 7); g.fill(); } g.fillStyle = "#f4ead8"; g.fillRect(0, 150, w, 26); g.fillRect(0, 196, w, 14); }, [3, 1]);
function makeHat() {
  const g = new THREE.Group();
  const km = sm("#ffffff", { map: knitT, roughness: 0.95 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.84, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), km); dome.scale.set(1, 1.15, 1); dome.position.y = 1.08; dome.castShadow = true; g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.42, 40), sm("#b8332f", { roughness: 0.95 })); brim.position.y = 1.1; brim.castShadow = true; g.add(brim);
  const rib = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.08, 10, 40), sm("#b8332f", { roughness: 0.95 })); rib.rotation.x = Math.PI / 2; rib.position.y = 0.9; g.add(rib);
  const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 2), sm("#f4ead8", { roughness: 1 })); pom.position.y = 2.1; pom.castShadow = true; g.add(pom);
  return g;
}
granny.hat = makeHat(); granny.head.add(granny.hat);
grannyN.hat = makeHat(); grannyN.head.add(grannyN.hat);
// hair hidden under the hat (the hat replaces the bun)
const hairOf = (ch) => ch.head.children.find((c) => c.isGroup && c !== ch.hat && c.children.length > 1);
granny.hairG = hairOf(granny); grannyN.hairG = hairOf(grannyN);
for (const g of [granny, grannyN]) g.hairG.children.forEach((m) => { if (m.material && m.material.color && m.material.color.getHexString() === "1a1a1a") m.userData.glasses = true; });
// props held in the hand (arm group: hand at y ~ -1.9)
const cookieT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#d9a05a"; g.fillRect(0, 0, w, h); g.fillStyle = "#5a3420"; for (const [x, y] of [[30, 40], [80, 30], [60, 80], [96, 90], [36, 96]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } });
const mkCookie = () => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), [sm("#c98d48"), sm("#fff", { map: cookieT }), sm("#fff", { map: cookieT })]); c.castShadow = true; return c; };
{ const ck = mkCookie(); ck.rotation.x = Math.PI / 2; ck.position.set(0, -2.15, 0.45); granny.arms[1].add(ck); granny.extras.cookie = ck;
  const ck2 = mkCookie(); ck2.rotation.x = Math.PI / 2; ck2.position.set(0, -2.15, 0.45); grannyN.arms[1].add(ck2); grannyN.extras.cookie = ck2; }
{ const pT = cvTex(256, 320, (g, w, h) => { g.fillStyle = "#fffef6"; g.fillRect(0, 0, w, h); g.fillStyle = "#9fc5ff"; for (let i = 0; i < 9; i++) g.fillRect(0, 80 + i * 26, w, 3); g.fillStyle = "#d32f2f"; g.font = "bold 150px 'Comic Sans MS', sans-serif"; g.textAlign = "center"; g.fillText("A+", w / 2, 190); g.strokeStyle = "#d32f2f"; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 140, 110, 0, 7); g.stroke(); g.fillStyle = "#333"; g.font = "bold 26px sans-serif"; g.fillText("MATH TEST", w / 2, 40); });
  const paper = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.03), [sm("#fff"), sm("#fff"), sm("#fff"), sm("#fff"), sm("#fff", { map: pT, roughness: 0.9 }), sm("#fff")]); paper.position.set(0, 1.25, 0.95); paper.rotation.x = -0.15; leo.hips.add(paper); leo.extras.paper = paper; }
// ---- dog (blocky Roblox pet) ----
const dog = new THREE.Group(); scene.add(dog);
{
  const fur = sm("#c98b4f", { roughness: 0.6 }), dark = sm("#7a4a26", { roughness: 0.6 }), white = sm("#fff4e6", { roughness: 0.6 });
  const body = rbm(1.4, 1.1, 2.4, fur, 0.3); body.position.y = 1.35; dog.add(body);
  const belly = rbm(1.2, 0.3, 1.8, white, 0.12); belly.position.y = 0.86; dog.add(belly);
  for (const [x, z] of [[-0.45, 0.8], [0.45, 0.8], [-0.45, -0.8], [0.45, -0.8]]) { const l = rbm(0.42, 0.9, 0.42, fur, 0.12); l.position.set(x, 0.45, z); dog.add(l); const p = rbm(0.46, 0.2, 0.5, white, 0.08); p.position.set(x, 0.1, z + 0.04); dog.add(p); }
  const head = new THREE.Group(); head.position.set(0, 2.2, 1.25); dog.add(head); dog.userData.head = head;
  head.add(rbm(1.25, 1.1, 1.1, fur, 0.3));
  const snout = rbm(0.7, 0.5, 0.5, white, 0.15); snout.position.set(0, -0.2, 0.68); head.add(snout);
  const nose = rbm(0.26, 0.18, 0.12, sm("#222", { roughness: 0.2 }), 0.06); nose.position.set(0, -0.02, 0.95); head.add(nose);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), sm("#111", { roughness: 0.2 })); e.position.set(s * 0.28, 0.18, 0.56); head.add(e); const sh = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), sm("#fff", { emissive: "#fff", emissiveIntensity: 1 })); sh.position.set(s * 0.28 + 0.04, 0.23, 0.66); head.add(sh);
    const ear = rbm(0.34, 0.7, 0.18, dark, 0.08); ear.position.set(s * 0.7, 0.05, -0.05); ear.rotation.z = s * 0.25; head.add(ear); }
  const tongue = rbm(0.22, 0.05, 0.3, sm("#ff7a8a"), 0.02); tongue.position.set(0, -0.48, 0.8); tongue.rotation.x = 0.5; head.add(tongue);
  const tail = new THREE.Group(); tail.position.set(0, 1.7, -1.15); dog.add(tail); dog.userData.tail = tail;
  const tl = rbm(0.22, 0.9, 0.22, fur, 0.1); tl.position.y = 0.4; tail.add(tl); tail.rotation.x = -0.6;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 8, 24), sm("#e53935")); collar.position.set(0, 1.75, 0.95); collar.rotation.x = 1.2; dog.add(collar);
  dog.traverse((m) => { if (m.isMesh) m.castShadow = true; });
}
function putDog(set, x, z, ry, t) { dog.visible = true; dog.position.set(X[set] + x, 0, z); dog.rotation.y = ry; dog.userData.tail.rotation.z = Math.sin(t * 14) * 0.5; dog.userData.head.rotation.x = Math.sin(t * 3) * 0.05; }
// ---- overhead day counter (Roblox name-tag style, always faces the camera) ----
const tagCache = new Map();
function tagTex(n, red, pop) {
  const k = n + "|" + red + "|" + pop;
  if (!tagCache.has(k)) tagCache.set(k, cvTex(512, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    const txt = pop ? n : n.toLocaleString("en-US");
    g.font = "900 104px Montserrat, sans-serif";
    const tw = g.measureText(txt).width, hx = pop ? 0 : 70, cx = w / 2 + hx / 2;
    if (!pop) { const x = cx - tw / 2 - 62, y = h / 2 + 4; g.fillStyle = red ? "#ff2d3c" : "#ff5f7e"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.beginPath(); g.moveTo(x, y + 30); g.bezierCurveTo(x - 52, y - 8, x - 30, y - 48, x, y - 20); g.bezierCurveTo(x + 30, y - 48, x + 52, y - 8, x, y + 30); g.closePath(); g.stroke(); g.fill(); }
    g.lineWidth = 16; g.strokeStyle = "#1a1a1a"; g.strokeText(txt, cx, h / 2 + 6);
    g.fillStyle = red ? "#ff3b47" : "#ffffff"; g.fillText(txt, cx, h / 2 + 6);
  }));
  return tagCache.get(k);
}
const TAGS = [], tagScene = new THREE.Scene(); // tags are drawn on top (like Roblox name tags), outside the GTAO composer
function tagSprite() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false, depthWrite: false })); s.scale.set(2.6, 0.81, 1); s.renderOrder = 5; s.material.depthTest = false; tagScene.add(s); return s; }
// ch.tag = { n, red, drop: time since the -1 (seconds) } ; drawn after the poses
function drawTags(t) {
  let i = 0;
  for (const ch of CH) {
    if (!ch.root.visible || !ch.tag) continue;
    if (!TAGS[i]) TAGS[i] = { main: tagSprite(), pop: tagSprite() };
    const T = TAGS[i++], g = ch.tag, sc = ch.scale * (g.size || 1);
    const p = headC(ch).add(V(0, (g.up ?? 1.25) * ch.scale, 0));
    T.main.visible = true; T.main.position.copy(p); T.main.scale.set(2.6 * sc, 0.81 * sc, 1);
    const k = g.drop ?? -1, shown = k >= 0 ? g.n - 1 : g.n;
    const bump = k >= 0 && k < 0.25 ? 1 + Math.sin((k / 0.25) * Math.PI) * 0.25 : 1;
    { // keep the counter out of the caption band (y 360-660 px): lift it above
      const q = p.clone().project(camera), y = (-q.y * 0.5 + 0.5) * 1920, d0 = camera.position.distanceTo(p), ppu = 1920 / (2 * d0 * Math.tan((camera.fov * Math.PI) / 360));
      if (y > 340 && y < 680) p.y += (y - 330) / ppu; }
    T.main.position.copy(p);
    const dist = camera.position.distanceTo(p), px = (0.81 * sc) / (2 * dist * Math.tan((camera.fov * Math.PI) / 360)) * 1920, lim = 92 * (g.size || 1), cap = px > lim ? lim / px : 1;
    T.main.scale.multiplyScalar(bump * cap);
    T.main.material.map = tagTex(shown, !!g.red, false); T.main.material.needsUpdate = true;
    if (k >= 0 && k < 1.6) { T.pop.visible = true; T.pop.material.map = tagTex("-1", true, true); T.pop.material.opacity = 1 - clamp((k - 1.1) / 0.5, 0, 1); T.pop.position.copy(p).add(V(1.3 * sc * cap, (0.2 + k * 0.5) * sc * cap, 0)); T.pop.scale.set(1.9 * sc * cap, 0.6 * sc * cap, 1); T.pop.material.needsUpdate = true; }
    else T.pop.visible = false;
  }
  for (; i < TAGS.length; i++) { TAGS[i].main.visible = false; TAGS[i].pop.visible = false; }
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
  leoPJ.extras.bear = model(leoPJ.hips, "bear", { h: 1.9, x: 0, y: 0.9, z: 0.85 });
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
    REF.plateA = mkPlate(); REF.plateB = mkPlate(); S.add(REF.plateA); S.add(REF.plateB); REF.plateA.position.set(0, REF.tableTop + 0.07, -1.3); REF.plateB.position.set(0, REF.tableTop + 0.07, 1.3);
    { const cp = new THREE.Group(); cp.position.set(2.3, REF.tableTop + 0.02, 0.4); S.add(cp); REF.cookiePlate = cp; const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.8, 0.12, 32), sm("#bfe3ff", { roughness: 0.25 })); pl.position.y = 0.06; pl.castShadow = pl.receiveShadow = true; cp.add(pl);
      for (let i = 0; i < 6; i++) { const c = mkCookie(); c.scale.setScalar(0.75); const a = i * 1.05; c.position.set(i < 5 ? Math.cos(a) * 0.5 : 0, 0.16 + (i < 5 ? 0 : 0.1), i < 5 ? Math.sin(a) * 0.5 : 0); c.rotation.set(0.08 * Math.sin(i * 3), 0, 0.08 * Math.cos(i * 2)); cp.add(c); } }
    const forkM = sm("#c9ccd1", { metalness: 0.9, roughness: 0.25 });
    for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 1.0), forkM); f.position.set(s * 1.1, REF.tableTop + 0.02, z); S.add(f); }
    for (const [x, z, col] of [[1.9, -1.0, "#7ec8e3"], [-1.9, 1.0, "#ff9fb8"]]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.7, 24), sm(col, { roughness: 0.3 })); cup.position.set(x, REF.tableTop + 0.35, z); cup.castShadow = true; S.add(cup); }
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.9, 20), sm("#e8eef7", { roughness: 0.2 })); vase.position.set(-2.4, REF.tableTop + 0.45, -0.1); vase.castShadow = true; S.add(vase);
    for (let i = 0; i < 4; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sm(["#ff6f91", "#ffd23f", "#ff8c42", "#c77dff"][i])); fl.position.set(-2.4 + Math.sin(i * 1.6) * 0.3, REF.tableTop + 1.25 + (i % 2) * 0.2, -0.1 + Math.cos(i * 1.6) * 0.3); S.add(fl); }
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
    // summer calendar + desk fan (she wears the wool hat even in summer)
    picture(S, 3.6, 7.8, -11.95, 0, 2.6, 3.0, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff8a3d"; g.fillRect(0, 0, w, 70); g.fillStyle = "#fff"; g.font = "bold 52px sans-serif"; g.textAlign = "center"; g.fillText("JULY", w / 2, 54); g.fillStyle = "#ffcf3a"; g.beginPath(); g.arc(w / 2, 150, 46, 0, 7); g.fill(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 8; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 58, 150 + Math.sin(a) * 58); g.lineTo(w / 2 + Math.cos(a) * 78, 150 + Math.sin(a) * 78); g.stroke(); } g.fillStyle = "#999"; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) g.fillRect(14 + c * 40, 240 + r * 22, 28, 12); }, "#ffffff");
    { const fan = new THREE.Group(); fan.position.set(10.2, 0, -1.2); S.add(fan); REF.fan = fan; const fm = sm("#f4f6f8", { roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.3, 32), fm); base.position.y = 0.15; base.castShadow = true; fan.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.6, 12), sm("#c9ccd1", { metalness: 0.7, roughness: 0.3 })); pole.position.y = 2.4; fan.add(pole);
      const headF = new THREE.Group(); headF.position.y = 5.0; headF.rotation.y = -1.9; fan.add(headF);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.8, 20), fm); motor.rotation.x = Math.PI / 2; motor.position.z = -0.35; headF.add(motor);
      const cage = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 40), fm); headF.add(cage);
      const grill = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), sm("#ffffff", { transparent: true, opacity: 0.18, side: THREE.DoubleSide })); grill.position.z = 0.12; headF.add(grill);
      const rot = new THREE.Group(); rot.position.z = 0.02; headF.add(rot); REF.fanRot = rot;
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.5, 1.0, 0.05, 2, 0.02), sm("#8fd3ff", { roughness: 0.3 })); b.position.y = 0.55; const p = new THREE.Group(); p.rotation.z = (i * Math.PI * 2) / 3; p.add(b); rot.add(p); }
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), fm); hub.position.z = 0.1; headF.add(hub); }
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
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Homework due TODAY!", 110, 140); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 140, 280); g.fillText("Show & Tell: Friday", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.88); S.add(board);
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
  // ================= BEDROOM =================
  {
    const S = addSet("bed", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#cfe4ff", [1, 1], "stars"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#3f7fe0" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.7, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#3f7fe0", carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, 496, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#3f7fe0"; g.fillRect(0, 0, w, h); g.fillStyle = "#6fa0f0"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 0.9, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + 0.42, -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 0.6, y: 3, z: -8 + 1.0 });
    lamp(S, 0.6, 5, -6.6, "#ffcf8a", 70, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#ffd56b", carpetDarker: "#f0c04e" } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f7fe0"; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("LEO", w / 2, h / 2 + 24); }, "#8fb6ef");
    ceilingLight(S, 0, 0, 12);
    REF.floorHat = makeHat(); REF.floorHat.scale.setScalar(0.9); REF.floorHat.rotation.set(0, 0.6, 0.12); REF.floorHat.position.set(0.4, -0.78, 1.8); S.add(REF.floorHat);
    lamp(S, 5, 1.2, 7.4, "#9fd8ff", 14, 9, ["night"]);
  }
}
// ---------------- lighting presets ----------------
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  if (REF.billHouse) REF.billHouse.visible = mode === "night";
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
const X = { street: 0, class: 100, house: 300, bath: 400, bed: 500 };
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
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t, set, light, fov, cam, fn }); }
const c = cue;
const LEO_N = 25550, GRAN_N = 12;
// adult a hugs child b: b stands 1.35 in front of a
function hugPose(a, b, set, x, z, ry, u = 1, sb = 0.8) {
  put(a, set, x, 0, z, ry); put(b, set, x + Math.sin(ry) * 1.35, 0, z + Math.cos(ry) * 1.35, ry + Math.PI, sb);
  a.neck.rotation.x = 0.25 * u; b.neck.rotation.x = -0.3 * u;
  a.arms[0].rotation.set(lerp(0, -1.5, u), 0, lerp(0, 0.3, u)); a.arms[1].rotation.set(lerp(0, -1.5, u), 0, lerp(0, -0.3, u));
  b.arms[0].rotation.set(lerp(0, -1.35, u), 0, lerp(0, -0.32, u)); b.arms[1].rotation.set(lerp(0, -1.35, u), 0, lerp(0, 0.32, u));
}
function pat(a, t, k = 1) { a.arms[1].rotation.set(-1.85 + Math.abs(Math.sin(t * 9)) * 0.16 * k, 0, -0.4); }
// kitchen spot (house set): granny by the west door, Leo in front of her
const KX = -7.4, KZ = 4.6, KR = 0.9;
const GX = KX, GZ = KZ - 0.6, LX = GX + 1.7 * Math.sin(KR), LZ = GZ + 1.7 * Math.cos(KR);
const PX = -Math.cos(KR), PZ = Math.sin(KR); // side direction (towards the room)
function kPair(g, l) { put(g, "house", GX, 0, GZ, KR - 0.45); put(l, "house", LX, 0, LZ, KR + Math.PI + 0.6, 0.8); }
// side camera on the pair: distance d -> d1, height y, look height ly, slide along the pair line by a
function KS(d, d1, y, ly, a = 0.85, a1 = a) { return (u) => { const D = lerp(d, d1, u), A = lerp(a, a1, u), mx = GX + Math.sin(KR) * A, mz = GZ + Math.cos(KR) * A; return { pos: V(300 + mx + PX * D, y, mz + PZ * D), look: V(300 + mx, ly, mz) }; }; }
// Leo + Granny in bed (bed set): Leo on his back, Granny on her side behind him, facing the camera side (+x)
function bedHug(u, sq = 0) {
  const m = REF.mattress;
  put(leoPJ, "bed", -3.3, m + 0.42, -2.6, 0, 0.8); leoPJ.root.rotation.set(-Math.PI / 2, 0, 0);
  put(grannyN, "bed", -6.1, m + 0.47 - 2, -5.4, Math.PI / 2); grannyN.legs[0].rotation.x = grannyN.legs[1].rotation.x = -Math.PI / 2;
  grannyN.hatOff = true; grannyN.hips.rotation.x = lerp(0, 0.42 + sq * 0.08, u);
  grannyN.arms[0].rotation.set(lerp(0, -1.05 - sq * 0.1, u), 0, lerp(0, 0.55 + sq * 0.1, u)); grannyN.arms[1].rotation.set(lerp(0, -0.95 - sq * 0.1, u), 0, lerp(0, -0.6 - sq * 0.1, u));
  grannyN.neck.rotation.x = -0.15;
}
// camera floating above a lying character's face (offset from the head, world axes)
function Up(ch, o0, o1, lk = [0, 0, 0]) { return (u) => { const h = headC(ch); return { pos: h.clone().add(V(lerp(o0[0], o1[0], u), lerp(o0[1], o1[1], u), lerp(o0[2], o1[2], u))), look: h.clone().add(V(...lk)) }; }; }
// ===== P1 =====
S(0, "street", "day", 44, C("street", [7.5, 5.2, 16], [0.5, 3.2, 1.5], [6.8, 5.0, 14.6], [0.8, 3.2, 1.5]), (lt, d, t) => {
  hugPose(mom, kid2, "street", -0.4, 0.8, Math.PI / 2, eio(seg(t, 0.4, 0.7))); mom.root.position.y = kid2.root.position.y = 0.3;
  mom.face({ eyes: "happy", mouth: "smile" }); kid2.face({ eyes: "happy", mouth: "grin" });
  mom.tag = { n: 18250, drop: t - c("hug") }; kid2.tag = { n: 26113 };
  put(kid3, "street", 8 - lt * 1.6, 0.3, 2.6, -Math.PI / 2, 0.8); walk(kid3, lt); kid3.face({ eyes: "open", mouth: "smile" }); kid3.tag = { n: 24790 };
});
S(c("takes") - 0.12, "street", "day", 40, F(mom, { d: 3.8, d1: 3.4, yaw: -0.75, dy: 0.5, ly: 0.7 }), (lt, d, t) => {
  hugPose(mom, kid2, "street", -0.4, 0.8, Math.PI / 2); mom.root.position.y = kid2.root.position.y = 0.3; idle(mom, lt, 0.5);
  mom.face({ eyes: "closed", mouth: "smile", blush: true }); kid2.face({ eyes: "happy", mouth: "grin" });
  mom.tag = { n: 18250, drop: t - c("hug") };
});
S(c("your", 2) - 0.12, "street", "day", 42, F(kid3, { d: 4.2, d1: 4.8, yaw: 0.25, dy: -0.6, dy1: -0.3, ly: 0.1, ly1: 0.6 }), (lt) => {
  put(kid3, "street", 3, 0.3, 2.2, 0.15, 0.8); idle(kid3, lt); kid3.neck.rotation.x = -0.35; kid3.face({ eyes: "sparkle", mouth: "o", look: [0, -1] });
  kid3.arms[1].rotation.set(-2.4, 0, 0.3); kid3.tag = { n: 24790 };
});
S(c("so") - 0.12, "street", "day", 46, C("street", [-2, 4.8, 15.5], [-6, 3.4, 1.5], [-1, 4.8, 15.5], [-4.5, 3.4, 1.5]), (lt) => {
  put(dad, "street", -12 + lt * 2.2, 0.3, 1.0, Math.PI / 2); walk(dad, lt); dad.face({ eyes: "open", mouth: "smile" }); dad.tag = { n: 13402 };
  put(teacher, "street", -1.5 - lt * 2.0, 0.3, 2.4, -Math.PI / 2); walk(teacher, lt + 0.4); teacher.face({ eyes: "happy", mouth: "smile" }); teacher.tag = { n: 15077 };
  put(kid1, "street", -7.5 + lt * 1.6, 0.3, 3.0, Math.PI / 2, 0.8); walk(kid1, lt + 0.2); kid1.face({ eyes: "open", mouth: "grin" }); kid1.tag = { n: 25302 };
});
S(c("hug", 2) - 0.12, "street", "day", 44, C("street", [-1.6, 4.6, 5.0], [3.6, 2.6, -2.6], [-1.0, 4.4, 4.2], [3.6, 2.6, -2.6]), (lt, d, t) => {
  putDog("street", 3, -3.5, 0, t);
  put(kid1, "street", 4.55, 0, -2.25, -Math.PI / 2, 0.8); kid1.hips.rotation.x = 0.18;
  kid1.arms[0].rotation.set(-1.15, 0, 0.25); kid1.arms[1].rotation.set(-1.15, 0, -0.25);
  const k = t - c("lose"); kid1.face(k > 0 ? { eyes: "wide", mouth: "o", brows: "up" } : { eyes: "happy", mouth: "grin" }); kid1.tag = { n: 25302, drop: k };
});
S(c("that's") - 0.12, "street", "day", 44, C("street", [-1.2, 4.4, 14.0], [-2.3, 4.2, 1.0], [-1.4, 4.4, 13.0], [-2.3, 4.4, 1.0]), (lt) => {
  const u = eio(seg(lt, 0.1, 0.45)), hit = lt > 0.55 && lt < 0.9;
  put(dad, "street", -3.7, 0.3, 1.0, Math.PI / 2); dad.arms[0].rotation.set(lerp(0, -2.75, u), 0, lerp(0, -0.25, u)); dad.face({ eyes: hit ? "closed" : "happy", mouth: "grin" }); dad.tag = { n: 13402 };
  put(kid3, "street", -2.2, 0.3, 1.0, -Math.PI / 2, 0.8); kid3.arms[1].rotation.set(lerp(0, -2.95, u), 0, lerp(0, 0.3, u)); kid3.face({ eyes: "happy", mouth: "laugh" }); kid3.tag = { n: 24790 };
  return [{ who: dad, text: "High five!", at: 0.15, size: 50 }];
});
S(c("leo") - 0.15, "house", "day", 46, C("house", [-11.0, 7.2, 10.6], [-2.0, 3.2, -3.0], [-10.6, 7.0, 10.0], [-2.0, 3.2, -3.0]), (lt) => {
  put(granny, "house", -0.92, 0, -7.3, Math.PI); idle(granny, lt);
  granny.arms[0].rotation.x = granny.arms[1].rotation.x = -0.9;
  put(leo, "house", -6.4, 0, 4.6 - lt * 0.7, Math.PI + 0.5, 0.8); walk(leo, lt, 0.7); leo.face({ eyes: "open", mouth: "smile" }); leo.tag = { n: LEO_N };
});
S(c("never") - 0.12, "house", "day", 40, F(leo, { d: 3.4, d1: 3.0, yaw: -0.35, dy: 0.3, ly: 0.35 }), (lt) => {
  put(leo, "house", -4.6, 0, 4.2, Math.PI + 0.45, 0.8); idle(leo, lt); leo.face({ eyes: "sad", mouth: "flat", look: [0.4, -0.2] }); leo.tag = { n: LEO_N };
  put(granny, "house", -0.92, 0, -7.3, Math.PI); granny.arms[0].rotation.x = granny.arms[1].rotation.x = -0.9;
});
S(c("not") - 0.06, "house", "day", 38, F(granny, { d: 3.0, d1: 2.7, yaw: 0.35, dy: 0.3, ly: 0.2 }), (lt) => {
  put(granny, "house", -0.92, 0, -7.3, 0.15); idle(granny, lt, 0.5); granny.face({ eyes: "open", mouth: "flat" }); granny.arms[0].rotation.x = -0.5;
});
S(c("grandma", 2) - 0.15, "house", "day", 44, KS(7.4, 6.8, 4.6, 3.5, 1.4, 1.0), (lt) => {
  kPair(granny, leo); idle(granny, lt); granny.face({ eyes: "open", mouth: "flat" });
  const u = eio(seg(lt, 0, 0.55)); leo.root.position.x += (1 - u) * 3.2 * Math.sin(KR); leo.root.position.z += (1 - u) * 3.2 * Math.cos(KR); if (u < 1) walk(leo, lt, 1.3);
  leo.arms[0].rotation.set(-0.3, 0, lerp(0, -1.35, u)); leo.arms[1].rotation.set(-0.3, 0, lerp(0, 1.35, u)); leo.face({ eyes: "sparkle", mouth: "grin" }); leo.tag = { n: LEO_N };
  return [{ who: leo, text: "Grandma, hug me!", at: 0.2, size: 46 }];
});
S(c("just") - 0.3, "house", "day", 44, KS(7.2, 6.4, 4.8, 3.7), (lt) => {
  kPair(granny, leo); idle(granny, lt, 0.5); granny.face({ eyes: "happy", mouth: "smile" }); pat(granny, lt);
  leo.face({ eyes: "sad", mouth: "frown" }); leo.arms[0].rotation.z = -0.4; leo.arms[1].rotation.z = 0.4; leo.tag = { n: LEO_N };
});
S(c("grandma", 3) - 0.15, "house", "day", 40, F(leo, { d: 3.6, d1: 3.2, yaw: 0.6, dy: 0.1, ly: -0.3 }), (lt) => {
  kPair(granny, leo); idle(leo, lt, 1.5); leo.extras.paper.visible = true; leo.arms[0].rotation.set(-1.0, 0, 0.3); leo.arms[1].rotation.set(-1.0, 0, -0.3);
  talk(leo, lt, { eyes: "sparkle", mouth: "grin" }, "laugh"); leo.tag = { n: LEO_N };
  return [{ who: leo, text: "I got an A!", at: 0.15, size: 50 }];
});
S(c("pat") - 0.12, "house", "day", 40, KS(4.6, 4.2, 4.9, 4.1, 1.15), (lt) => {
  kPair(granny, leo); granny.face({ eyes: "happy", mouth: "smile" }); pat(granny, lt);
  leo.extras.paper.visible = true; leo.arms[0].rotation.set(-1.0, 0, 0.3); leo.arms[1].rotation.set(-1.0, 0, -0.3); leo.face({ eyes: "closed", mouth: "flat" }); leo.tag = { n: LEO_N };
  return [{ who: granny, text: "*pat pat*", at: 0.1, size: 40 }];
});
S(c("grandma", 4) - 0.15, "house", "night", 40, F(leoPJ, { d: 3.6, d1: 3.1, yaw: 0.6, dy: 0.2, ly: -0.1 }), (lt) => {
  kPair(grannyN, leoPJ); idle(leoPJ, lt, 0.6); leoPJ.extras.bear.visible = true;
  leoPJ.arms[0].rotation.set(-0.9, 0, 0.35); leoPJ.arms[1].rotation.set(-0.9, 0, -0.35); leoPJ.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 0.3 }); leoPJ.tag = { n: LEO_N };
  return [{ who: leoPJ, text: "I had a bad dream...", at: 0.15, size: 44 }];
});
S(c("cookie") - 0.15, "house", "night", 42, KS(6.6, 6.0, 4.6, 3.4), (lt) => {
  kPair(grannyN, leoPJ); grannyN.face({ eyes: "happy", mouth: "smile" });
  const u = eio(seg(lt, 0, 0.45)), p2 = lt > 0.75;
  if (p2) pat(grannyN, lt); else { grannyN.arms[1].rotation.set(lerp(0, -1.35, u), 0, -0.2); grannyN.extras.cookie.visible = true; }
  leoPJ.extras.bear.visible = true; leoPJ.arms[0].rotation.set(-0.9, 0, 0.35); leoPJ.arms[1].rotation.set(-0.9, 0, -0.35);
  leoPJ.face({ eyes: p2 ? "closed" : "sad", mouth: "flat", tears: 0.2 }); leoPJ.tag = { n: LEO_N };
});
S(c("always") - 0.25, "house", "day", 40, F(granny, { d: 4.2, d1: 2.9, yaw: 0.2, dy: 0.6, ly: 0.9, k: 1.45 }), (lt) => {
  sitOn(granny, REF.sofa, Math.PI / 2); idle(granny, lt, 0.4); granny.face({ eyes: "happy", mouth: "smile" }); granny.arms[0].rotation.x = granny.arms[1].rotation.x = -0.7;
});
S(c("even") - 0.1, "house", "day", 46, C("house", [12.6, 6.4, 11.2], [6.6, 3.6, 1.6], [12.0, 6.2, 10.4], [6.8, 3.6, 2.0]), (lt, d, t) => {
  sitOn(granny, REF.sofa, Math.PI / 2); idle(granny, lt, 0.4); granny.face({ eyes: "squint", mouth: "smile", blush: true });
  granny.arms[1].rotation.set(-2.1 + Math.sin(t * 10) * 0.25, 0, 0.35); granny.arms[0].rotation.x = -0.7;
  return [{ who: granny, text: "*phew*", at: 0.6, size: 40 }];
});
// ===== P2 =====
S(c("leo", 2) - 0.15, "bed", "day", 42, F(leo, { d: 4.2, d1: 3.7, yaw: 0.35, dy: 0.5, ly: 0.2 }), (lt) => {
  const m = REF.mattress; put(leo, "bed", -1.4, m + 0.47 * 0.8 - 1.6, -2.6, Math.PI / 2, 0.8); leo.legs[0].rotation.x = leo.legs[1].rotation.x = -Math.PI / 2;
  idle(leo, lt, 0.4); leo.neck.rotation.x = 0.3; leo.face({ eyes: "sad", mouth: "frown", brows: "sad" }); leo.arms[0].rotation.x = leo.arms[1].rotation.x = -0.6; leo.tag = { n: LEO_N };
});
S(c("at") - 0.1, "class", "day", 48, C("class", [9.0, 7.8, 11.4], [-1, 3.0, 1.0], [8.4, 7.4, 10.8], [-1, 3.0, 1.0]), (lt) => {
  put(teacher, "class", 0, 0, -9.4, 0); idle(teacher, lt); teacher.face({ eyes: "happy", mouth: "smile" }); teacher.tag = { n: 15077 };
  sitOn(leo, REF.studentChairs[4], Math.PI, 0.8); leo.face({ eyes: "sad", mouth: "flat" }); leo.arms[0].rotation.x = leo.arms[1].rotation.x = -1.1; leo.tag = { n: LEO_N };
  put(kid2, "class", -3.4, 0, 4.4, 0.62, 0.8); idle(kid2, lt); talk(kid2, lt, { eyes: "happy", mouth: "grin" }, "laugh"); kid2.tag = { n: 26113 };
  put(kid1, "class", 3.6, 0, 4.6, -0.67, 0.8); idle(kid1, lt); kid1.face({ eyes: "squint", mouth: "smirk" }); kid1.tag = { n: 25302 };
  sitOn(kid3, REF.studentChairs[3], Math.PI, 0.8); kid3.face({ eyes: "open", mouth: "smile" }); kid3.arms[0].rotation.x = kid3.arms[1].rotation.x = -1.1; kid3.tag = { n: 24790 };
});
S(c("my") - 0.12, "class", "day", 40, F(kid2, { d: 3.6, d1: 3.2, yaw: 0.3, dy: 0.3, ly: 0.35 }), (lt) => {
  put(kid2, "class", -3.4, 0, 4.4, 0.62, 0.8); idle(kid2, lt, 1.4); talk(kid2, lt, { eyes: "happy", mouth: "grin" }, "laugh"); kid2.arms[0].rotation.set(-0.4, 0, -0.9); kid2.arms[1].rotation.set(-0.4, 0, 0.9); kid2.tag = { n: 26113 };
  sitOn(leo, REF.studentChairs[4], Math.PI, 0.8); leo.tag = { n: LEO_N };
  return [{ who: kid2, text: "My mom hugs me every day!", at: 0.1, size: 42 }];
});
S(c("your", 5) - 0.12, "class", "day", 44, OTS(leo, kid1, { back: 2.0, back1: 1.6, side: -1.6, up: 1.4, ly: 0.2 }), (lt) => {
  sitOn(leo, REF.studentChairs[4], Math.PI, 0.8); leo.face({ eyes: "sad", mouth: "flat" }); leo.arms[0].rotation.x = leo.arms[1].rotation.x = -1.1; leo.tag = { n: LEO_N };
  put(kid1, "class", 3.6, 0, 4.6, -0.67, 0.8); idle(kid1, lt, 1.2); talk(kid1, lt, { eyes: "squint", mouth: "smirk", brows: "angry" }, "laugh"); kid1.arms[1].rotation.set(-1.6, 0, -0.2); kid1.tag = { n: 25302 };
  return [{ who: kid1, text: "Your grandma doesn't even like you!", at: 0.1, size: 40 }];
});
S(c("leo", 3) - 0.12, "class", "day", 38, F(leo, { d: 3.0, d1: 2.6, yaw: -0.2, dy: 0.25, ly: 0.3 }), (lt, d, t) => {
  sitOn(leo, REF.studentChairs[4], Math.PI, 0.8); idle(leo, lt, 0.3); leo.arms[0].rotation.x = leo.arms[1].rotation.x = -1.1; leo.tag = { n: LEO_N };
  const w = clamp((t - c("eyes")) / 0.6, 0, 1); leo.face({ eyes: "sad", mouth: w > 0.3 ? "wobble" : "flat", brows: "sad", tears: w * 0.55 });
});
S(c("that") - 0.15, "bed", "night", 46, C("bed", [2.6, 9.0, 0.6], [-3.4, 5.0, -5.4], [2.0, 8.6, -0.2], [-3.4, 5.0, -5.6]), (lt) => {
  const m = REF.mattress; put(leoPJ, "bed", -3.3, m + 0.42, -2.6, 0, 0.8); leoPJ.root.rotation.set(-Math.PI / 2, 0, 0); leoPJ.face({ eyes: "closed", mouth: "flat" }); leoPJ.tag = { n: LEO_N, up: 1.1 };
  return [{ who: leoPJ, text: "zzz", at: 0.3, size: 40 }];
});
S(c("woke") - 0.1, "bed", "night", 40, Up(leoPJ, [2.6, 3.4, 1.6], [2.2, 3.0, 1.2], [-0.6, 0, 0]), (lt, d, t) => {
  bedHug(1); grannyN.face({ eyes: "closed", mouth: "smile" });
  const o = t > c("woke") + 0.25; leoPJ.face({ eyes: o ? "open" : "closed", mouth: o ? "o" : "flat", look: o ? [-0.6, 0.3] : [0, 0] }); leoPJ.tag = { n: LEO_N, up: 1.1 };
});
S(c("it", 2) - 0.1, "bed", "night", 40, F(grannyN, { d: 3.4, d1: 3.0, yaw: 0.35, dy: 0.3, ly: -0.3 }), (lt) => {
  bedHug(1); grannyN.face({ eyes: "closed", mouth: "smile", blush: true }); leoPJ.face({ eyes: "wide", mouth: "o" });
});
S(c("her") - 0.1, "bed", "night", 40, C("bed", [2.8, 3.4, 4.4], [0.4, 0.5, 1.8], [2.4, 3.0, 3.8], [0.4, 0.5, 1.8]), () => {
  bedHug(1);
});
S(c("above", 2) - 0.2, "bed", "night", 42, F(grannyN, { d: 3.6, d1: 4.2, yaw: 0.3, dy: 0.2, dy1: 1.0, ly: 0.0, ly1: 1.5 }), (lt) => {
  bedHug(1); grannyN.face({ eyes: "closed", mouth: "smile" }); leoPJ.face({ eyes: "wide", mouth: "o" }); grannyN.tag = { n: GRAN_N, red: true, up: 1.4, size: 1.6 };
});
S(c("only", 2) - 0.2, "bed", "night", 38, Up(leoPJ, [2.4, 3.2, 0.9], [2.0, 2.8, 0.7], [-0.3, 0, 0]), (lt) => {
  bedHug(1); grannyN.face({ eyes: "closed", mouth: "smile" }); leoPJ.face({ eyes: "wide", mouth: "wobble", brows: "up", tears: 0.35, look: [-0.5, 0.4] }); grannyN.tag = { n: GRAN_N, red: true, up: 1.4, size: 1.6 };
});
S(c("squeezed") - 0.2, "bed", "night", 44, C("bed", [1.4, 8.6, -2.2], [-4.0, 5.3, -5.7], [0.9, 8.2, -2.9], [-4.0, 5.3, -5.8]), (lt) => {
  const sq = eio(seg(lt, 0.2, 0.6)); bedHug(1, sq); grannyN.face({ eyes: "closed", mouth: "smile", blush: true }); leoPJ.face({ eyes: "open", mouth: "wobble", tears: 0.4, look: [-0.5, 0.3] });
  grannyN.tag = { n: GRAN_N, red: true, up: 1.4, size: 1.6 };
});
S(c("dropped") - 0.3, "bed", "night", 40, F(grannyN, { d: 3.6, d1: 3.3, yaw: 0.3, dy: 1.0, ly: 1.2 }), (lt, d, t) => {
  bedHug(1, 1); grannyN.face({ eyes: "closed", mouth: "smile" }); grannyN.tag = { n: GRAN_N, red: true, up: 1.4, size: 1.6, drop: t - c("eleven") };
});
S(c("leo", 4) - 0.1, "bed", "night", 36, C("bed", [1.6, 8.8, -2.0], [-4.0, 5.2, -5.6], [1.2, 8.4, -2.5], [-4.0, 5.2, -5.7]), (lt) => {
  bedHug(1, 1); grannyN.face({ eyes: "closed", mouth: "smile" }); leoPJ.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.8 }); grannyN.tag = { n: GRAN_N - 1, red: true, up: 1.4, size: 1.6 };
});
S(c("every", 3) - 0.2, "bed", "night", 46, C("bed", [4.6, 9.0, 5.6], [-3.6, 4.8, -4.6], [5.6, 9.6, 7.2], [-3.6, 4.8, -4.4]), (lt) => {
  bedHug(1, 1); grannyN.face({ eyes: "closed", mouth: "smile" }); leoPJ.face({ eyes: "closed", mouth: "smile" }); grannyN.tag = { n: GRAN_N - 1, red: true, up: 1.4, size: 1.6 };
});
S(c("so", 2) - 0.25, "bed", "night", 40, F(grannyN, { d: 3.2, d1: 2.8, yaw: 0.35, dy: 0.4, ly: 0.2 }), (lt) => {
  bedHug(1, 1); grannyN.face({ eyes: "closed", mouth: "smile", tears: 0.5 }); grannyN.tag = { n: GRAN_N - 1, red: true, up: 1.4, size: 1.6 };
});
// ===== P3 =====
S(c("next") - 0.15, "house", "morning", 46, KS(8.4, 7.6, 5.6, 3.4, 3.2, 1.6), (lt) => {
  put(granny, "house", GX, 0, GZ, KR); idle(granny, lt); granny.face({ eyes: "open", mouth: "smile" });
  const u = seg(lt, 0, 1.7), D = lerp(6.5, 1.5, u); put(leo, "house", GX + Math.sin(KR) * D, 0, GZ + Math.cos(KR) * D, KR + Math.PI, 0.8); walk(leo, lt, 1.6);
  leo.face({ eyes: "sad", mouth: "open", tears: 0.3 }); leo.tag = { n: LEO_N };
});
S(c("threw") - 0.2, "house", "morning", 42, KS(6.2, 5.4, 5.0, 3.6, 0.7), (lt) => {
  const u = eio(seg(lt, 0, 0.35)); hugPose(granny, leo, "house", GX, GZ, KR, u);
  granny.arms[0].rotation.set(-0.4, 0, 0.2); granny.arms[1].rotation.set(-0.4, 0, -0.2);
  granny.face({ eyes: "wide", mouth: "o", brows: "up" }); leo.face({ eyes: "closed", mouth: "smile", tears: 0.5 }); leo.tag = { n: LEO_N };
});
S(c("leo", 6) - 0.1, "house", "morning", 40, F(granny, { d: 3.4, d1: 3.1, yaw: 0.5, dy: 0.1, ly: -0.45 }), (lt) => {
  hugPose(granny, leo, "house", GX, GZ, KR); granny.arms[0].rotation.set(-0.6, 0, 0.5); granny.arms[1].rotation.set(-0.6, 0, -0.5);
  talk(granny, lt, { eyes: "wide", mouth: "o", brows: "sad" }, "open"); leo.face({ eyes: "closed", mouth: "smile", tears: 0.5 });
  return [{ who: granny, text: "Leo, no! You'll lose a day!", at: 0.1, size: 42 }];
});
S(c("he", 4) - 0.15, "house", "morning", 42, KS(6.0, 5.4, 4.8, 3.8, 1.1), (lt) => {
  hugPose(granny, leo, "house", GX, GZ, KR); granny.arms[0].rotation.set(-0.6, 0, 0.5); granny.arms[1].rotation.set(-0.6, 0, -0.5);
  leo.arms[0].rotation.set(-1.45, 0, -0.42); leo.arms[1].rotation.set(-1.45, 0, 0.42);
  granny.face({ eyes: "sad", mouth: "wobble", tears: 0.4 }); leo.face({ eyes: "closed", mouth: "smile", tears: 0.6 }); leo.tag = { n: LEO_N };
});
S(c("my", 2) - 0.15, "house", "morning", 38, KS(6.4, 6.0, 5.0, 4.0, 1.1), (lt) => {
  hugPose(granny, leo, "house", GX, GZ, KR); granny.arms[0].rotation.set(-1.0, 0, 0.45); granny.arms[1].rotation.set(-1.0, 0, -0.45); talk(leo, lt, { eyes: "happy", mouth: "smile", tears: 0.6 }, "talk"); leo.neck.rotation.x = -0.35; leo.tag = { n: LEO_N };
  return [{ who: leo, text: "My turn, Grandma.", at: 0.1, size: 46 }];
});
S(c("his", 6) - 0.15, "house", "morning", 40, KS(7.4, 7.0, 5.8, 4.7, 1.1), (lt, d, t) => {
  hugPose(granny, leo, "house", GX, GZ, KR, 1); granny.arms[0].rotation.set(-1.0, 0, 0.45); granny.arms[1].rotation.set(-1.0, 0, -0.45);
  granny.face({ eyes: "closed", mouth: "smile", tears: 0.6 }); leo.face({ eyes: "closed", mouth: "smile", tears: 0.5 }); leo.tag = { n: LEO_N, drop: t - c("down") };
});
S(c("best") - 0.2, "house", "morning", 44, KS(4.6, 9.0, 5.6, 3.6, 0.7, 0.7), (lt) => {
  hugPose(granny, leo, "house", GX, GZ, KR, 1); granny.arms[0].rotation.set(-1.0, 0, 0.45); granny.arms[1].rotation.set(-1.0, 0, -0.45);
  granny.face({ eyes: "closed", mouth: "smile", tears: 0.6, blush: true }); leo.face({ eyes: "closed", mouth: "smile", tears: 0.5 }); leo.tag = { n: LEO_N - 1 };
});
SH.sort((a, b) => a.t - b.t);
// ---------------- captions + bubbles ----------------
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
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.tag = null; ch.hatOff = false; ch.head.visible = true; ch.hips.rotation.set(0, 0, 0); }
  dog.visible = false;
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d, t) || [];
  for (const g of [granny, grannyN]) { g.hat.visible = !g.hatOff; g.hairG.children.forEach((m, j) => { if (j > 0 && !m.userData.glasses) m.visible = !!g.hatOff; }); }
  if (REF.fanRot) REF.fanRot.rotation.z = -t * 14;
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
  drawTags(t);
  composer.render();
  renderer.autoClear = false; renderer.render(tagScene, camera); renderer.autoClear = true;
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.tv ? project(V(313.4, 7.4, 4)) : project(headC(b.who).add(V(0, (b.who.tag ? 2.35 : 1.05) * b.who.scale, 0)));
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
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
