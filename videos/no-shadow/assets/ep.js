// EPISODE "NO SHADOW" (EN) — built on the LIE COLOR example of the kit.
// Rule on screen: every character casts a flat living shadow ("puppet"), except Noah's dad. Noah's puppet is his dad's body, hat included.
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
const KEEP_CASE = new Set(["noah", "noah's", "i", "grandma", "friday"]);
// ---------------- renderer ----------------
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 500);
// stencil: overlapping body parts of a flat shadow must darken the floor only once
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, stencilBuffer: true, samples: 4 }));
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
const SKIN = "#f2c8a0";
const star = (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 24 : 56; g.lineTo(w / 2 + Math.cos(a) * r, 136 + Math.sin(a) * r); } g.fill(); };
const NOAH_O = { skin: SKIN, hair: "spiky", hairColor: "#6b3f22", shirtColor: "#f2a51f", sleeves: "short", pants: "#3a5a9a", shoes: "#e23b3b", shirt: star, seed: 5 };
const DAD_O = { skin: SKIN, hair: "short", hairColor: "#6b3f22", shirtColor: "#7a5a3c", pants: "#39404f", shoes: "#3a2a1a", seed: 9,
  shirt: (g, w, h) => { g.fillStyle = "#f4f0e6"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 120); g.lineTo(w / 2 + 44, 0); g.fill(); g.fillStyle = "#2f7a6a"; g.beginPath(); g.moveTo(w / 2 - 12, 14); g.lineTo(w / 2 + 12, 14); g.lineTo(w / 2 + 6, 112); g.lineTo(w / 2 - 6, 112); g.fill(); g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 120); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = "#3a2a1a"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w / 2 + 16, 145 + i * 36, 7, 0, 7); g.fill(); } g.strokeRect(34, 170, 54, 48); g.strokeRect(168, 170, 54, 48); } };
const text = (s, col, size = 46, y = 150) => (g, w) => { g.fillStyle = col; g.font = `bold ${size}px sans-serif`; g.textAlign = "center"; g.fillText(s, w / 2, y); };
const DEF = {
  noah: NOAH_O, dad: DAD_O,
  kid1: { skin: "#e8b98e", hair: "short", hairColor: "#1d1d22", shirtColor: "#2f6fe0", sleeves: "short", pants: "#333a48", shoes: "#d23b3b", seed: 4, shirt: text("COOL", "#fff") },
  kid2: { skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#46b45a", sleeves: "short", pants: "#3a5a9a", shoes: "#333", seed: 8, shirt: text("GG", "#fff", 80, 160) },
  kid3: { skin: "#8a5a3c", hair: "pigtails", hairColor: "#111", bow: "#ffd23f", lashes: true, shirtColor: "#b05ad0", sleeves: "short", pants: "#2c2c35", shoes: "#fff", seed: 6, shirt: text("23", "#fff", 80, 160) },
  teacher: { skin: "#d9a57c", hair: "bun", hairColor: "#4a2f25", lashes: true, glasses: true, shirtColor: "#4f8a55", pants: "#4a3f35", shoes: "#3a2a1a", shirt: (g, w, h) => { g.fillStyle = "#f5f0e0"; g.fillRect(w / 2 - 28, 0, 56, h); g.fillStyle = "#e6d98a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 40, 50 + i * 50, 6, 0, 7); g.fill(); } } },
  neighbor: { skin: "#f0c39a", hair: "long", hairColor: "#d9a03a", lashes: true, shirtColor: "#e8604c", pants: "#4a6fa5", shoes: "#ffffff", shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(30 + i * 50, 60 + j * 44, 9, 0, 7); g.fill(); } } },
  grandma: { skin: "#f0c8a8", hair: "bun", hairColor: "#d6d6dc", glasses: true, lashes: true, shirtColor: "#8a6fb8", pants: "#5a4a6a", shoes: "#6a4a5a", shirt: (g, w, h) => { g.fillStyle = "#fff8ee"; g.fillRect(60, 96, w - 120, h); g.fillStyle = "#ff9fb8"; g.fillRect(60, 96, w - 120, 10); } },
  singer: { skin: "#c98f68", hair: "slick", hairColor: "#20222e", shirtColor: "#f4f4fa", pants: "#e9e9f4", shoes: "#d4b25a", shirt: (g, w, h) => { g.fillStyle = "#ffd23f"; let s = 5; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 5, 0, 7); g.fill(); } } },
  fan1: { skin: "#f3cfae", hair: "long", hairColor: "#7a3fa0", lashes: true, shirtColor: "#ff6fa5", pants: "#333", seed: 12, shirt: text("FAN", "#fff", 70, 150) },
  fan2: { skin: "#a8744e", hair: "spiky", hairColor: "#222", shirtColor: "#2aa6a0", pants: "#444a5a", seed: 14, shirt: text("#1", "#fff", 80, 150) },
  fan3: { skin: "#e8b98e", hair: "curly", hairColor: "#8a5a2a", shirtColor: "#ffb52e", pants: "#2b3a4a", seed: 15, shirt: text("WOW", "#7a3a00", 64, 150) },
};
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
function fedora(ch) {
  const g = new THREE.Group(); ch.head.add(g); const m = sm("#4a3222", { roughness: 0.8 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.25, 0.1, 48), m); brim.position.y = 1.2; g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.78, 48), m); crown.position.y = 1.6; g.add(crown);
  const dent = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 12), m); dent.scale.y = 0.2; dent.position.y = 1.98; g.add(dent);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.825, 0.86, 0.2, 48), sm("#c9402f")); band.position.y = 1.36; g.add(band);
  ch.hat = g; return ch;
}
const C1 = {}; for (const k in DEF) C1[k] = makeChar(DEF[k]);
const { noah, dad, kid1, kid2, kid3, teacher, neighbor, grandma, singer, fan1, fan2, fan3 } = C1;
fedora(dad);
const CH = Object.values(C1);
// ---------------- living shadows ----------------
// Each character owns a black twin, flattened on the floor (or on a wall) every frame. Noah's twin is built like his dad.
const shadowMat = new THREE.MeshBasicMaterial({ color: "#0a0a22", transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false, depthWrite: false,
  stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
const SHADOW0 = { on: true, dx: -0.5, dz: -0.62, ox: 0, oz: 0, y0: null, wall: null, pose: null, op: 0.82 };
for (const k in C1) {
  const ch = C1[k]; scene.add(ch.root); ch.root.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  const p = k === "noah" ? fedora(makeChar(DAD_O)) : makeChar(DEF[k]);
  p.ratio = k === "noah" ? 1.28 : 1;
  p.root.traverse((m) => { if (m.isMesh) { m.material = shadowMat; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 5; if (m.geometry.type === "CylinderGeometry" && m.geometry.parameters.openEnded) m.visible = false; } });
  p.holder = new THREE.Group(); p.holder.matrixAutoUpdate = false; p.holder.add(p.root); scene.add(p.holder); ch.puppet = p; ch.sh = { ...SHADOW0 };
}
function castPuppet(ch, set) {
  const p = ch.puppet, s = ch.sh; p.holder.visible = ch.root.visible && s.on; if (!p.holder.visible) return;
  p.root.position.copy(ch.root.position); p.root.rotation.copy(ch.root.rotation); p.root.scale.copy(ch.root.scale).multiplyScalar(p.ratio);
  p.hips.position.copy(ch.hips.position); p.hips.rotation.copy(ch.hips.rotation); p.neck.rotation.copy(ch.neck.rotation);
  for (const i of [0, 1]) { p.arms[i].rotation.copy(ch.arms[i].rotation); p.legs[i].rotation.copy(ch.legs[i].rotation); }
  if (s.pose) s.pose(p);
  shadowMat.opacity = s.op;
  const y0 = s.y0 ?? (set === "street" || set === "porch" ? 0.3 : 0);
  if (s.wall) { // { x: wall x (local), z, k: size, kz: extra width } — wall facing +x
    const w = s.wall, zc = ch.root.position.z;
    p.holder.matrix.set(0.0004, 0, 0, X[set] + w.x, 0, w.k, 0, 0, 0, 0, w.k * (w.kz || 1), w.z - zc * w.k * (w.kz || 1), 0, 0, 0, 1);
    p.holder.matrix.elements[12] -= 0.0004 * ch.root.position.x;
  } else p.holder.matrix.set(1, s.dx, 0, s.ox - y0 * s.dx, 0, 0.0005, 0, y0 + 0.05, 0, s.dz, 1, s.oz - y0 * s.dz, 0, 0, 0, 1);
  p.holder.matrixWorldNeedsUpdate = true;
}
// flat shadows are excluded from the contact-shadow pass (their edge-on triangles would sparkle)
const gtaoRender = gtao.render.bind(gtao);
gtao.render = (...a) => { const v = CH.filter((c) => c.puppet.holder.visible); for (const c of v) c.puppet.holder.visible = false; gtaoRender(...a); for (const c of v) c.puppet.holder.visible = true; };
// ---------------- props held by characters ----------------
{
  const f = new THREE.Group(); f.position.set(0, -2.0, 0.35); f.rotation.x = Math.PI; // points along the arm
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 20), sm("#c9302c", { roughness: 0.3 })); f.add(body);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 0.36, 24), sm("#2b2b30", { roughness: 0.3 })); hd.position.y = 0.6; f.add(hd);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), sm("#fff", { emissive: "#fff3c0", emissiveIntensity: 3 })); lens.rotation.x = -Math.PI / 2; lens.position.y = 0.79; f.add(lens);
  noah.arms[1].add(f); noah.extras.torch = f; noah.torchLens = lens;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.8), sm("#fff", { map: cvTex(320, 200, (g, w, h) => { g.fillStyle = "#e23b3b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(10, 62, w - 20, h - 74); g.font = "bold 36px sans-serif"; g.textAlign = "center"; g.fillText("HELLO, I AM", w / 2, 46); g.fillStyle = "#1a3a9a"; g.font = "bold 50px 'Comic Sans MS', cursive"; g.fillText("Noah's Dad", w / 2, 140); }) }));
  tag.position.set(-0.3, 1.25, 0.53); dad.hips.add(tag); dad.extras.tag = tag;
  const pies = new THREE.Group(); pies.position.set(0, 0.62, 1.75); dad.hips.add(pies); dad.extras.pies = pies;
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.68, 0.26, 32), sm("#c9ccd1", { metalness: 0.5 })); b.position.set((i % 2) * 0.1 - 0.05, i * 0.42, 0); pies.add(b); const c = new THREE.Mesh(new THREE.SphereGeometry(0.8, 28, 14), sm(["#d9913f", "#c9782f"][i % 2], { roughness: 0.8 })); c.scale.y = 0.26; c.position.set(b.position.x, i * 0.42 + 0.12, 0); pies.add(c); }
  const fl = new THREE.Group(); fl.position.set(0, -2.0, 0.5); noah.arms[0].add(fl); noah.extras.flowers = fl; fl.rotation.x = 1.45;
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 20, 1, true), sm("#f7e6ef", { side: THREE.DoubleSide })); wrap.rotation.x = Math.PI; fl.add(wrap);
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), sm(["#ff6f91", "#ffd23f", "#c77dff"][i % 3])); const a = i * 1.05, r = i ? 0.27 : 0; b.position.set(Math.cos(a) * r, 0.58 + (i ? 0 : 0.1), Math.sin(a) * r); fl.add(b); }
  const mic = new THREE.Group(); mic.position.set(0, -2.0, 0.3); mic.rotation.x = Math.PI * 0.75; singer.arms[1].add(mic); singer.extras.mic = mic;
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 12), sm("#222")); mic.add(mh); const mb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), sm("#9a9aa2", { metalness: 0.6 })); mb.position.y = 0.5; mic.add(mb);
  for (const ch of CH) for (const k in ch.extras) ch.extras[k].visible = false;
}
const torch = new THREE.SpotLight("#fff0c0", 0, 40, 0.42, 0.5, 1.0); scene.add(torch); scene.add(torch.target);
function resetProps() {
  for (const l of REF.lamps) l.visible = true;
  torch.intensity = 0; REF.lid.rotation.x = 0; REF.halo.visible = false; REF.porchDoor.rotation.y = 0;
  REF.bracelet.visible = REF.photo.visible = REF.letter.visible = false;
}
// aims the real light from Noah's flashlight (local set coordinates)
function shine(set, from, to, power = 220) { torch.intensity = power; torch.position.set(from[0] + X[set], from[1], from[2]); torch.target.position.set(to[0] + X[set], to[1], to[2]); torch.target.updateMatrixWorld(); }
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
    "desk", "chairDesk", "chairModernCushion", "trashcan", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender", "cardboardBoxClosed", "cardboardBoxOpen", "washer"]);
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
      const mb = new THREE.Group(); mb.position.set(4.5, 0, 8.6); h.add(mb);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), sm("#6b4a2f")); post.position.y = 1.2; mb.add(post);
      const mbox = rbm(0.8, 0.7, 1.2, sm(["#2b6cb0", "#c0392b", "#444"][i % 3]), 0.2); mbox.position.y = 2.6; mb.add(mbox);
    }
    for (let i = 0; i < 8; i++) {
      const tx = -46 + i * 15;
      const t = new THREE.Group(); t.position.set(tx, 0, -4.4); S.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), sm("#7a5233")); tr.position.y = 2; tr.castShadow = true; t.add(tr);
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + (k % 2) * 0.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.2, 4.6 + (k % 2) * 1.2, Math.cos(k * 2.1) * 1.2); b.castShadow = true; t.add(b); }
      const lp = new THREE.Group(); lp.position.set(tx + 7, 0, 4.4); S.add(lp); (REF.lamps ||= []).push(lp);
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
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Happy FRIDAY!", 110, 140); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 140, 280); g.fillText("Parents welcome :)", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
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
  // ================= HALLWAY + BASEMENT DOOR =================
  {
    const S = addSet("bath", 400);
    const hFloor = new THREE.MeshStandardMaterial({ map: planks("#b98250", "#9c6a3a", [5, 2]), roughness: 0.45 });
    const hWall = new THREE.MeshStandardMaterial({ map: paint("#d3dcc6", [1, 1]), roughness: 0.85 });
    const hLow = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 5.6, w: 24, d: 10, h: 12, floor: hFloor, wall: hWall, low: hLow, lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "N", at: 0, w: 3.8, h: 8, y0: 0, kind: "door", open: 1.45, color: "#7a4b2a" }, { wall: "N", at: -8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#9fc0ec" }, { wall: "W", at: 5.6, w: 3.8, h: 8, y0: 0, kind: "door" }, { wall: "S", at: 6, w: 4, h: 4.4, y0: 4, kind: "window", curtains: "#e8d3b0" }] });
    const stone = new THREE.MeshStandardMaterial({ map: tiles("#8d8a94", "#7f7c88", 5, "#5f5c66", [2, 2]), roughness: 0.9 });
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 22, 14), stone); w.position.set(s * 2.35, 0, -7); S.add(w); }
    const bk = new THREE.Mesh(new THREE.BoxGeometry(6, 22, 0.4), stone); bk.position.set(0, 0, -11); S.add(bk);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 15), stone); cl.position.set(0, 8.4, -7.5); S.add(cl);
    const wood = new THREE.MeshStandardMaterial({ map: planks("#8a5a34", "#6f4526", [1, 1]), roughness: 0.7 });
    for (let i = 0; i < 12; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.6, 1.0), wood); st.position.set(0, -0.32 - i * 0.6, -0.4 - i * 0.9); st.receiveShadow = true; S.add(st); const ns = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.14), sm("#3a2416")); ns.position.set(0, -0.02 - i * 0.6, -0.8 - i * 0.9); S.add(ns); }
    lamp(S, 0, 2.6, -6.5, "#ffb255", 160, 20, ["night"]);
    model(S, "sideTableDrawers", { h: 3.2, x: 6.5, z: 0.6 + 1.05, solid: true });
    model(S, "lampSquareTable", { h: 2.6, x: 6.1, y: 3.2, z: 0.6 + 1.0 });
    lamp(S, 6, 5.4, 2.6, "#ffcf8a", 60, 20, ["night"]);
    model(S, "plantSmall1", { h: 1.8, x: 7.6, y: 3.2, z: 0.6 + 1.0 });
    model(S, "pottedPlant", { h: 5, x: 10.9, z: 9.6 });
    model(S, "coatRackStanding", { h: 6.8, x: -10.8, z: 1.8 });
    model(S, "rugRectangle", { w: 14, sy: 0.15, x: 0, z: 6, colors: { carpet: "#a8475a", carpetDarker: "#8a3a4a" } });
    picture(S, -3.9, 6.2, 0.62, 0, 2, 2.6, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2a51f"; g.fillRect(100, 190, 60, 150); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(130, 160, 36, 0, 7); g.fill(); g.fillStyle = "#6b3f22"; g.fillRect(94, 116, 72, 24); });
    picture(S, 3.9, 6.6, 0.62, 0, 2.2, 1.6, (g, w, h) => { g.fillStyle = "#2f7a6a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 56px Georgia, serif"; g.textAlign = "center"; g.fillText("HOME", w / 2, h / 2 + 20); }, "#ffffff");
    picture(S, -3.6, 6.2, 10.55, Math.PI, 3, 2.2, (g, w, h) => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#4caf50"; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 80); g.lineTo(170, h); g.fill(); g.fillStyle = "#66bb6a"; g.beginPath(); g.moveTo(100, h); g.lineTo(190, 100); g.lineTo(w, h); g.fill(); });
    ceilingLight(S, -6, 5.6, 12);
  }
  // ================= BEDROOM =================
  {
    const S = addSet("bed", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#cfe0f7", [1, 1], "stars"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#4f78c9" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.7, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#4f78c9", carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, 496, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#4f78c9"; g.fillRect(0, 0, w, h); g.fillStyle = "#6f97e0"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 0.9, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + 0.54, -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 0.6, y: 3, z: -8 + 1.0 });
    lamp(S, 0.6, 5, -6.6, "#ffcf8a", 70, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#f2c14e", carpetDarker: "#e0a93a" } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f5fb8"; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("NOAH", w / 2, h / 2 + 24); }, "#4f78c9");
    ceilingLight(S, 0, 0, 12);
  }
  const seeded = (n) => { let s = n; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const skyDome = (S, cols) => { const m = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h * 0.55); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = seeded(7); g.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 16; i++) { const x = r() * w, y = 150 + r() * 75; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 11, y + Math.sin(k * 1.7) * 3, 7 + r() * 6, 0, 7); g.fill(); } } }) })); S.add(m); };
  // ================= BEACH =================
  {
    const S = addSet("beach", X.beach); skyDome(S, ["#2f86dd", "#7cc8ff", "#dff5ff"]);
    const sandT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#f3dca2"; g.fillRect(0, 0, w, h); const r = seeded(4); for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.5 ? "#e8cd8c" : "#fbe9ba"; g.fillRect(r() * w, r() * h, 3, 2); } }, [30, 14]);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(300, 130), new THREE.MeshStandardMaterial({ map: sandT, roughness: 0.95 })); sand.rotation.x = -Math.PI / 2; sand.position.z = 48; sand.receiveShadow = true; S.add(sand);
    const seaT = cvTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d7fc9"); gr.addColorStop(0.8, "#37b6dd"); gr.addColorStop(1, "#9ff0ea"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 2; const r = seeded(9); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 4, x + 28, y); g.stroke(); } });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(360, 170), new THREE.MeshStandardMaterial({ map: seaT, roughness: 0.25 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.04, -99); S.add(sea);
    const foam = new THREE.Mesh(new THREE.BoxGeometry(360, 0.16, 1.4), sm("#ffffff", { roughness: 0.9 })); foam.position.set(0, 0.04, -14); S.add(foam);
    const towelT = cvTex(128, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff6f61"; g.fillRect(0, i * 32, w, 32); } });
    const tw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 6), sm("#fff", { map: towelT, roughness: 0.9 })); tw.position.set(3.4, 0.02, -2.5); tw.receiveShadow = true; S.add(tw);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 12), sm("#f4f4f4")); pole.position.set(-6, 4.5, -4.5); pole.castShadow = true; S.add(pole);
    const um = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.9, 32, 1, true), sm("#fff", { side: THREE.DoubleSide, map: cvTex(512, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#3f8fe0"; g.fillRect(i * 64, 0, 64, h); } }) })); um.position.set(-6, 9, -4.5); um.castShadow = true; S.add(um);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 28, 20), sm("#fff", { roughness: 0.3, map: cvTex(256, 32, (g, w, h) => { ["#ff5252", "#fff", "#ffd23f", "#fff", "#3f8fe0", "#fff"].forEach((c, i) => { g.fillStyle = c; g.fillRect((i * w) / 6, 0, w / 6 + 1, h); }); }) })); ball.position.set(-3, 0.8, -6); ball.rotation.z = 0.5; ball.castShadow = true; S.add(ball);
    const cool = rbm(2.2, 1.4, 1.4, sm("#e8473a"), 0.12); cool.position.set(-8, 0.7, -2.4); S.add(cool); const cl = rbm(2.3, 0.35, 1.5, sm("#ffffff"), 0.1); cl.position.set(-8, 1.5, -2.4); S.add(cl);
    for (const [px, pz, k] of [[13, -9, 1], [-15, -10, 1.15], [19, -4, 0.9]]) { const p = new THREE.Group(); p.position.set(px, 0, pz); p.scale.setScalar(k); S.add(p);
      for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4 - i * 0.015, 0.5 - i * 0.015, 1.3, 10), sm(i % 2 ? "#a87a4a" : "#96693c")); t.position.set(i * i * 0.03, 0.6 + i * 1.2, 0); t.castShadow = true; p.add(t); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (let j = 0; j < 4; j++) { const lf = rbm(1.5, 0.12, 0.9 - j * 0.16, sm(i % 2 ? "#3fa34d" : "#4fb85c"), 0.05); const R = 0.6 + j * 1.2; lf.position.set(2.2 + Math.cos(a) * R, 11.2 - j * j * 0.28, Math.sin(a) * R); lf.rotation.set(0, -a, -0.15 - j * 0.24, "YXZ"); lf.castShadow = true; p.add(lf); } } }
  }
  // ================= CONCERT =================
  {
    const S = addSet("stage", X.stage);
    room(S, { cx: 0, cz: 0, w: 30, d: 34, h: 16, floor: new THREE.MeshStandardMaterial({ map: planks("#5a4a6a", "#4a3c58", [5, 5]), roughness: 0.4 }), wall: new THREE.MeshStandardMaterial({ map: paint("#5b3f8a", [1, 1], "stars"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#3d2b63", [1, 1]), roughness: 0.8 }), lowH: 4, ceil: "#3a2c58", trim: "#d4b25a", openings: [{ wall: "S", at: 0, w: 7, h: 9, y0: 0, kind: "door", color: "#b8433a" }] });
    const st = new THREE.Mesh(new THREE.BoxGeometry(26, 1.6, 10), new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [4, 2]), roughness: 0.35 })); st.position.set(0, 0.8, -11.6); st.receiveShadow = true; S.add(st);
    const lip = rbm(26.2, 0.3, 0.3, sm("#d4b25a", { metalness: 0.5 }), 0.05); lip.position.set(0, 1.55, -6.6); S.add(lip);
    const curT = cvTex(512, 256, (g, w, h) => { for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? "#a81f2b" : "#cf3340"; g.fillRect(i * 16, 0, 16, h); } g.fillStyle = "#e0b84a"; g.fillRect(0, h - 14, w, 8); });
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(27, 13.4), sm("#fff", { map: curT, roughness: 0.9 })); cur.position.set(0, 8.2, -16.7); S.add(cur);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: cvTex(720, 208, (g, w, h) => { g.font = "900 130px sans-serif"; g.textAlign = "center"; g.shadowColor = "#ffd23f"; g.shadowBlur = 24; g.fillStyle = "#fff3b8"; g.fillText("LIVE!", w / 2, 150); g.fillText("LIVE!", w / 2, 150); }) })); sign.position.set(0, 12.4, -16.5); S.add(sign);
    for (const [x, c] of [[-8, "#ff6fd0"], [0, "#ffe08a"], [8, "#6fd0ff"]]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.4, 20), sm("#222")); can.position.set(x, 14.6, -9); S.add(can);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.8, 13, 32, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.set(x * 0.65, 8, -10.6); beam.rotation.z = -x * 0.03; S.add(beam);
    }
    lamp(S, 0, 13, -7, "#fff0d0", 130, 34, ["day", "night"]); lamp(S, -9, 9, -4, "#ff7fd8", 60, 26, ["day", "night"]); lamp(S, 9, 9, -4, "#7fd0ff", 60, 26, ["day", "night"]);
    for (const x of [-11, 11]) for (let i = 0; i < 2; i++) { const sp = rbm(3, 3, 2.4, sm("#26262c"), 0.1); sp.position.set(x, 3.1 + i * 3.05, -13); S.add(sp); for (const [r, y] of [[1, -0.3], [0.4, 1]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 24), sm("#55555f")); c.position.set(x, 3.1 + i * 3.05 + y, -11.78); S.add(c); } }
  }
  // ================= GRANDMA'S PORCH =================
  {
    const S = addSet("porch", X.porch); skyDome(S, ["#2f86dd", "#7cc8ff", "#dff5ff"]);
    const gT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68be47"; g.fillRect(0, 0, w, h); const r = seeded(2); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5db23f" : "#78cf55"; g.fillRect(r() * w, r() * h, 3, 7); } }, [50, 50]);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: gT, roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; S.add(gr);
    const deckM = new THREE.MeshStandardMaterial({ map: planks("#d8c8ae", "#c4b294", [4, 2]), roughness: 0.6 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 11), deckM); deck.position.set(0, 0.15, 1.5); deck.receiveShadow = true; S.add(deck);
    const siding = new THREE.MeshStandardMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = "#cfe3ea"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.08)"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32 + 27, w, 5); }, [3, 4]), roughness: 0.8 });
    const part = (x, y, w, h) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), siding); b.position.set(x, y, -4.3); b.receiveShadow = true; S.add(b); };
    part(-8, 7, 12, 14); part(8, 7, 12, 14); part(0, 11.2, 4.01, 5.8);
    const white = sm("#ffffff");
    for (const [x, y, w, h] of [[-2.15, 4.4, 0.4, 8.6], [2.15, 4.4, 0.4, 8.6], [0, 8.55, 4.7, 0.4]]) { const b = rbm(w, h, 0.9, white, 0.04); b.position.set(x, y, -4.2); S.add(b); }
    // warm entrance hall behind the door
    const inW = new THREE.MeshStandardMaterial({ map: paint("#f7dfb8", [1, 1], "stripes"), roughness: 0.9 });
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), inW); bk.position.set(0, 6, -11); S.add(bk);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(7, 12), inW); w.position.set(s * 4.5, 6, -7.6); w.rotation.y = -s * Math.PI / 2; S.add(w); }
    const inf = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 6.6), new THREE.MeshStandardMaterial({ map: planks("#c08a52", "#a8743f", [2, 1]) })); inf.position.set(0, 0.15, -7.4); S.add(inf);
    const inc = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), sm("#fff8ee")); inc.rotation.x = Math.PI / 2; inc.position.set(0, 9.4, -8); S.add(inc);
    picture(S, -1.5, 6.4, -10.95, 0, 2.2, 2.6, (g, w, h) => { g.fillStyle = "#bfe0ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff9fb8"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(128 + Math.cos(i * 1.26) * 40, 140 + Math.sin(i * 1.26) * 40, 28, 0, 7); g.fill(); } g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(128, 140, 24, 0, 7); g.fill(); });
    lamp(S, 0, 8, -7.5, "#ffe0b0", 60, 14, ["day", "morning"]);
    REF.porchDoor = new THREE.Group(); REF.porchDoor.position.set(-1.92, 0.3, -4.3); S.add(REF.porchDoor);
    const dr = rbm(3.84, 7.95, 0.25, sm("#c0504d"), 0.05); dr.position.set(1.92, 4.0, 0); REF.porchDoor.add(dr);
    for (const y of [2.2, 5.6]) { const pn = rbm(2.8, 2.7, 0.1, sm("#cf625e"), 0.05); pn.position.set(1.92, y, 0.12); REF.porchDoor.add(pn); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), sm("#d4b25a", { metalness: 0.8, roughness: 0.25 })); kn.position.set(3.4, 3.9, 0.25); REF.porchDoor.add(kn);
    for (const s of [-1, 1]) {
      const wf = rbm(4, 4.4, 0.3, white, 0.05); wf.position.set(s * 6.2, 5.6, -3.95); S.add(wf);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), sm("#9fd3f5", { roughness: 0.1, metalness: 0.3 })); gl.position.set(s * 6.2 + a * 0.9, 5.6 + b * 1.0, -3.78); S.add(gl); }
      const po = rbm(0.6, 11.5, 0.6, white, 0.06); po.position.set(s * 8.4, 6, 6.4); S.add(po);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.65, 1.3, 24), sm("#b5623f")); pot.position.set(s * 3.9, 0.95, -3); S.add(pot);
      for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), sm(i % 3 ? "#4caf50" : s > 0 ? "#ff6f91" : "#ffd23f")); f.position.set(s * 3.9 + Math.cos(i * 2.4) * 0.55, 1.8 + (i % 3) * 0.3, -3 + Math.sin(i * 2.4) * 0.55); S.add(f); }
    }
    const mat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 1.8), sm("#fff", { roughness: 1, map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#8a6a45"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3e6d2"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("GRANDMA'S", w / 2, 76); }) })); mat.position.set(0, 0.31, -2.6); S.add(mat);
    const lt = rbm(0.6, 1, 0.5, sm("#fff2c8", { emissive: "#ffdf9a", emissiveIntensity: 0.6 }), 0.08); lt.position.set(3.1, 7, -3.7); S.add(lt);
    for (let i = 0; i < 9; i++) { const t = new THREE.Group(); t.position.set(-40 + i * 10, 0, 42 + (i % 3) * 5); S.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 5, 10), sm("#7a5233")); tr.position.y = 2.5; t.add(tr); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.6, 6.4 + (k % 2) * 1.6, Math.cos(k * 2.1) * 1.6); t.add(b); } }
  }
  // ================= BASEMENT =================
  {
    const S = addSet("base", X.base);
    const stone = new THREE.MeshStandardMaterial({ map: tiles("#a39fae", "#9693a3", 4, "#76727f", [1, 1]), roughness: 0.9 });
    room(S, { cx: 0, cz: 0, w: 18, d: 18, h: 13, floor: new THREE.MeshStandardMaterial({ map: tiles("#8f8a86", "#87827f", 3, "#6b6764", [3, 3]), roughness: 0.8 }), wall: stone, ceil: "#6a5a4a", trim: "#6b4a2f", openings: [{ wall: "E", at: -7.2, w: 3.0, h: 6, y0: 6, kind: "door", color: "#7a4b2a" }] });
    for (let i = 0; i < 6; i++) { const bm = rbm(18, 0.6, 0.6, sm("#5a4029", { roughness: 0.8 }), 0.05); bm.position.set(0, 12.6, -7.5 + i * 3); S.add(bm); }
    const wood = new THREE.MeshStandardMaterial({ map: planks("#8a5a34", "#6f4526", [1, 1]), roughness: 0.7 });
    for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(i === 9 ? 1.5 : 0.96, (i + 1) * 0.6, 3.2), wood); st.position.set(i === 9 ? 8.3 : -0.5 + i * 0.9, (i + 1) * 0.3, -7.35); st.castShadow = st.receiveShadow = true; S.add(st); }
    // hanging bulb
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3, 6), sm("#222")); cord.position.set(-1.5, 11.4, 0.5); S.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), sm("#fff", { emissive: "#ffd98a", emissiveIntensity: 2.4 })); bulb.position.set(-1.5, 9.8, 0.5); S.add(bulb);
    REF.bulb = lamp(S, -1.5, 9.4, 0.5, "#ffb860", 105, 26, ["night"]);
    model(S, "bookcaseOpen", { h: 7.5, x: 8, z: 0.5, ry: -Math.PI / 2 }); model(S, "bookcaseOpen", { h: 7.5, x: 8, z: 5, ry: -Math.PI / 2 });
    model(S, "washer", { h: 4, x: 3.5, z: 7.6, ry: Math.PI, solid: true });
    for (const [x, y, z, r, k] of [[4.6, 0, 1.0, 0.2, 2.7], [4.5, 2.7, 1.0, -0.15, 2.0], [-7, 0, -7.2, 0.1, 3], [-6.6, 3, -7.2, -0.3, 2.2], [-3.6, 0, -7.4, 0.25, 2.4], [-1, 0, 7.4, 0.2, 2.8]]) model(S, "cardboardBoxClosed", { h: k, x, y, z, ry: r });
    // the old wooden box
    const B = new THREE.Group(); B.position.set(-2.5, 0, -1.5); S.add(B);
    const wd = new THREE.MeshStandardMaterial({ map: planks("#9a6236", "#7c4a26", [1, 1]), roughness: 0.6 }), iron = sm("#4a4650", { metalness: 0.6, roughness: 0.4 });
    for (const [w, h, d, x, y, z] of [[3.6, 0.2, 2.4, 0, 0.1, 0], [3.6, 1.6, 0.2, 0, 0.8, -1.1], [3.6, 1.6, 0.2, 0, 0.8, 1.1], [0.2, 1.6, 2.4, -1.7, 0.8, 0], [0.2, 1.6, 2.4, 1.7, 0.8, 0]]) { const b = rbm(w, h, d, wd, 0.04); b.position.set(x, y, z); B.add(b); }
    for (const x of [-1.2, 1.2]) { const b = rbm(0.24, 1.62, 2.46, iron, 0.03); b.scale.set(1, 1, 1); b.position.set(x, 0.8, 0); b.visible = false; B.add(b); const f = rbm(0.24, 1.6, 0.06, iron, 0.02); f.position.set(x, 0.8, 1.22); B.add(f); }
    const cloth = rbm(3.2, 0.1, 2.0, sm("#7a2f3a", { roughness: 1 }), 0.04); cloth.position.y = 0.85; B.add(cloth);
    REF.lid = new THREE.Group(); REF.lid.position.set(0, 1.62, -1.2); B.add(REF.lid);
    const ld = rbm(3.8, 0.26, 2.5, wd, 0.08); ld.position.set(0, 0.13, 1.2); REF.lid.add(ld); for (const x of [-1.2, 1.2]) { const f = rbm(0.24, 0.3, 2.54, iron, 0.04); f.position.set(x, 0.13, 1.2); REF.lid.add(f); }
    const lock = rbm(0.5, 0.5, 0.16, sm("#d4b25a", { metalness: 0.7, roughness: 0.3 }), 0.05); lock.position.set(0, 0, 2.5); REF.lid.add(lock);
    S.userData.solids.push(new THREE.Box3(V(X.base - 4.4, 0, -2.8), V(X.base - 0.6, 1.7, -0.2)));
    // hospital bracelet
    REF.bracelet = new THREE.Group(); REF.bracelet.position.set(0, 1.2, 0.1); REF.bracelet.rotation.x = 0.25; B.add(REF.bracelet);
    const brT = cvTex(1536, 192, (g, w, h) => { g.fillStyle = "#f7fbff"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f8fe0"; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22); g.fillStyle = "#1a2a4a"; g.textAlign = "center"; g.font = "900 104px sans-serif"; g.translate(w, 0); g.scale(-1, 1); /* read from inside the loop */ for (const x of [384, 1152]) g.fillText("NOAH", x, 134); });
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 64, 1, true), sm("#fff", { map: brT, side: THREE.DoubleSide, roughness: 0.35 })); br.rotation.y = Math.PI / 2; REF.bracelet.add(br);
    const clip = rbm(0.3, 0.6, 0.16, sm("#3f8fe0"), 0.05); clip.position.set(-0.72, 0, 0); clip.rotation.y = Math.PI / 2; REF.bracelet.add(clip);
    // photo of the baby: the bear has a shadow, the baby has none
    const photoT = cvTex(768, 880, (g, w, h) => { g.fillStyle = "#fdfbf4"; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(44, 44, w - 88, 640); g.clip(); g.fillStyle = "#bcd9ee"; g.fillRect(0, 0, w, 420); g.fillStyle = "#f3e2bd"; g.fillRect(0, 420, w, 300); g.fillStyle = "rgba(255,255,255,0.4)"; for (let i = 0; i < 12; i++) g.fillRect(i * 70, 0, 26, 420);
      g.fillStyle = "rgba(30,25,60,0.55)"; g.beginPath(); g.ellipse(640, 604, 130, 34, 0.12, 0, 7); g.fill();
      const c = (col, x, y, rx, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry ?? rx, 0, 0, 7); g.fill(); };
      c("#a8703f", 560, 530, 74, 80); c("#a8703f", 560, 410, 60); c("#a8703f", 512, 362, 24); c("#a8703f", 608, 362, 24); c("#e3c19a", 560, 428, 28, 22); c("#111", 540, 402, 7); c("#111", 580, 402, 7); c("#111", 560, 420, 9, 7); c("#a8703f", 510, 600, 34, 24); c("#a8703f", 610, 600, 34, 24);
      c("#ffffff", 270, 540, 112, 92); g.fillStyle = "#f2c8a0"; g.beginPath(); g.roundRect(168, 246, 204, 200, 74); g.fill(); c("#f2c8a0", 160, 500, 30, 34); c("#f2c8a0", 380, 500, 30, 34); c("#f2c8a0", 214, 618, 40, 26); c("#f2c8a0", 326, 618, 40, 26); c("#6b3f22", 270, 246, 44, 20);
      c("#111", 226, 344, 15, 20); c("#111", 314, 344, 15, 20); c("#fff", 221, 337, 6); c("#fff", 309, 337, 6); c("rgba(255,120,140,0.5)", 200, 384, 22, 14); c("rgba(255,120,140,0.5)", 340, 384, 22, 14); g.strokeStyle = "#111"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.arc(270, 374, 30, 0.3, Math.PI - 0.3); g.stroke(); g.restore();
      g.fillStyle = "#33384a"; g.font = "bold 66px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("Noah, day 1", w / 2, 800); });
    REF.photo = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.03, 2.0), sm("#d2cbc0", { map: photoT, roughness: 0.5 })); REF.photo.position.set(0, 0.95, 0); B.add(REF.photo);
    const letT = cvTex(900, 1000, (g, w, h) => { g.fillStyle = "#f3e4bd"; g.fillRect(0, 0, w, h); const r = seeded(3); for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(120,80,30,0.06)"; g.beginPath(); g.arc(r() * w, r() * h, r() * 16, 0, 7); g.fill(); } g.strokeStyle = "#8a6a3a"; g.lineWidth = 8; g.strokeRect(34, 34, w - 68, h - 68); g.textAlign = "center"; g.fillStyle = "#2a1d10"; g.font = "bold 104px Georgia, serif"; g.fillText("ONE SHADOW", w / 2, 210); g.font = "italic 62px Georgia, serif"; g.fillText("given by the father", w / 2, 320); g.fillRect(170, 390, w - 340, 5); g.fillStyle = "#c01818"; g.font = "bold 92px Georgia, serif"; g.fillText("WARNING", w / 2, 540); g.font = "bold 62px Georgia, serif"; g.fillText("the world", w / 2, 650); g.fillText("will forget you", w / 2, 730); g.fillStyle = "#101020"; g.font = "italic 66px 'Comic Sans MS', cursive"; g.fillText("Signed: Dad", w / 2, 890); });
    REF.letter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.03, 2.0), sm("#dcd4c4", { map: letT, roughness: 0.8 })); REF.letter.position.set(0, 0.95, 0); B.add(REF.letter);
    // flashlight halo on the west wall
    REF.halo = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: cvTex(256, 256, (g, w, h) => { const q = g.createRadialGradient(128, 128, 10, 128, 128, 128); q.addColorStop(0, "rgba(255,226,150,0.75)"); q.addColorStop(0.6, "rgba(255,205,120,0.45)"); q.addColorStop(0.75, "rgba(255,190,100,0.12)"); q.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }) })); REF.halo.rotation.y = Math.PI / 2; REF.halo.position.set(-8.97, 6.0, 3); REF.halo.renderOrder = 1; S.add(REF.halo);
  }
}
// ---------------- lighting presets ----------------
const OUTDOOR = new Set(["street", "beach", "porch"]);
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  if (REF.billHouse) REF.billHouse.visible = mode === "night";
  if (OUTDOOR.has(setName)) {
    if (mode === "morning") { scene.background = new THREE.Color("#ffd2a0"); hemi.color.set("#ffe2c4"); hemi.groundColor.set("#8f8a5a"); hemi.intensity = 1.15; key.intensity = 2.7; key.color.set("#ffc27a"); key.position.set(x + 30, 26, 32); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.02; return; }
    scene.background = new THREE.Color("#8fd0ff"); hemi.color.set("#dff1ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.3;
    key.intensity = 2.9; key.color.set("#fff3dc"); key.position.set(x + 25, 45, 35); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.5; renderer.toneMappingExposure = 1.0; return;
  }
  scene.background = new THREE.Color("#000000");
  if (mode === "night") { hemi.color.set("#8ea0d8"); hemi.groundColor.set("#3a3040"); hemi.intensity = setName === "stage" ? 0.95 : 0.6; key.intensity = 0.55; key.color.set("#9fb4ff"); scene.environmentIntensity = 0.28; renderer.toneMappingExposure = 1.05; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.15; key.intensity = 1.8; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}
// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, house: 300, bath: 400, bed: 500, beach: 700, stage: 1100, porch: 1500, base: 1900 };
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
function F(ch, o) { return (u) => { const hc = headC(ch); const K = (o.k ?? 1.62) * (ch === dad ? 1.14 : 1); const d = K * lerp(o.d, o.d1 ?? o.d, u), yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; const pos = hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.05, Math.cos(a) * d)); const look = hc.clone().add(V(0, ((o.ly || 0) + (ch === dad ? 0.6 : 0.35)) * ch.scale, 0)); return { pos, look }; }; }
function OTS(a, b, o) { return (u) => { const ha = headC(a), hb = headC(b); const dir = hb.clone().sub(ha).setY(0).normalize(); const right = V(dir.z, 0, -dir.x); const back = lerp(o.back, o.back1 ?? o.back, u); const pos = ha.clone().addScaledVector(dir, -back).addScaledVector(right, o.side || 0).add(V(0, o.up || 0.6, 0)); return { pos, look: hb.clone().add(V(0, o.ly || 0, 0)) }; }; }
function CR(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
// C = CR pulled back for the narrow 9:16 frame, kept inside the room
const BOUND = { class: [-13.4, 13.4, -11.4, 11.4], house: [-14.4, 14.4, -11.4, 11.4], bath: [-11.4, 11.4, 1.2, 10.2], bed: [-8.5, 8.5, -7.5, 7.5], base: [-8.5, 8.5, -8.5, 8.5], stage: [-14.4, 14.4, -16, 16.4] };
function C(set, p0, l0, p1, l1, k = 1.25, up = 0.5) {
  const f = (p, l) => { const q = l.map((v, i) => v + (p[i] - v) * k), b = BOUND[set]; if (b) { q[0] = clamp(q[0], b[0], b[1]); q[2] = clamp(q[2], b[2], b[3]); } return q; }, u = (l) => [l[0], l[1] + up, l[2]];
  return CR(set, f(p0, l0), u(l0), f(p1, l1), u(l1));
}
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t, set, light, fov, cam, fn }); }
const c = cue, PI = Math.PI, K = 0.8;
const arm = (ch, i, x, y, z) => ch.arms[i].rotation.set(x, y, z);
const desk = (ch) => { ch.arms[0].rotation.x = ch.arms[1].rotation.x = -0.95; };
const sdir = (dx, dz, ...chs) => { for (const ch of chs) { ch.sh.dx = dx; ch.sh.dz = dz; } };
// parent + child hand in hand, both facing ry; Noah stands on dad's right-hand side (local -x)
function handInHand(set, x, y, z, ry, t, sp = 0) {
  put(dad, set, x, y, z, ry); const o = 3.75; put(noah, set, x - Math.cos(ry) * o, y, z + Math.sin(ry) * o, ry, K);
  if (sp) { walk(dad, t, sp); walk(noah, t, sp); } else { idle(dad, t); idle(noah, t); }
  arm(dad, 0, 0, 0, -0.34); arm(noah, 1, 0, 0, 0.52);
}
const lookUp = (ch, other) => { const a = Math.atan2(other.root.position.x - ch.root.position.x, other.root.position.z - ch.root.position.z) - ch.root.rotation.y; ch.neck.rotation.y = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.9, 0.9); };

// ---- the rule ----
S(0, "street", "day", 44, C("street", [5.4, 8.2, 10.6], [-0.9, 1.9, 0.8], [5.4, 7.8, 10.0], [0.0, 1.9, 0.8]), (lt) => {
  put(kid1, "street", -0.6 + lt * 1.6, 0.3, 2.0, PI / 2 - 0.5, K); walk(kid1, lt); kid1.face({ eyes: "open", mouth: "grin" }); sdir(-0.75, -0.55, kid1);
});
S(c("lose") - 0.08, "street", "day", 44, C("street", [3.6, 8.6, 11.2], [-0.8, 1.8, 0.6], [2.8, 8.4, 11.0], [-1.6, 1.7, 0.4]), (lt) => {
  put(kid1, "street", 0.9, 0.3, 2.0, 0.35, K); idle(kid1, lt, 1.5); const u = eio(seg(lt, 0.05, 0.8));
  kid1.face(u > 0.35 ? { eyes: "wide", mouth: "o", brows: "up" } : { eyes: "open", mouth: "smile" }); lookUp(kid1, { root: { position: V(-6, 0, 0) } }); kid1.neck.rotation.x = 0.25; arm(kid1, 0, -1.2, 0, -0.5); arm(kid1, 1, -0.6, 0, 0.7);
  sdir(-0.75, -0.5, kid1); kid1.sh.ox = -u * 4.6; kid1.sh.oz = -u * 0.5; kid1.sh.pose = (p) => { const a = Math.sin(lt * 20) * 0.7 * u; p.legs[0].rotation.x = a; p.legs[1].rotation.x = -a; arm(p, 0, -2.6 * u, 0, -0.4); arm(p, 1, -2.6 * u, 0, 0.4); };
});
S(c("everyone") - 0.08, "street", "day", 46, C("street", [-3.2, 5.6, 14.6], [0.3, 3.1, 1.5], [-2.8, 5.4, 13.8], [0.3, 3.1, 1.5]), (lt) => {
  put(kid1, "street", -2.4, 0.3, 1.6, 0.9, K); idle(kid1, lt); kid1.sh.on = false; kid1.face({ eyes: "sad", mouth: "frown" }); arm(kid1, 0, -2.5, 0, -0.4 + Math.sin(lt * 9) * 0.25);
  put(kid2, "street", 1.0, 0.3, 2.0, -0.7, K); idle(kid2, lt); kid2.face({ eyes: "squint", mouth: "flat", brows: "up" }); put(kid3, "street", 3.3, 0.3, 1.2, -0.7, K); idle(kid3, lt + 1); kid3.face({ eyes: "wide", mouth: "o" }); arm(kid2, 0, -2.85, 0, -0.1);
  return [{ who: kid2, text: "Do we know you?", at: 0.12, size: 46 }];
});
S(c("leave") - 0.08, "beach", "day", 44, C("beach", [2.8, 9.4, 11.4], [1.4, 1.2, 0.2], [2.4, 9.0, 11.0], [1.3, 1.4, 0.4], 1.35), (lt) => {
  put(kid1, "beach", 0.6 - lt * 1.1, 0, 2.2 + lt * 0.7, -0.75, K); walk(kid1, lt, 0.9); kid1.face({ eyes: "happy", mouth: "grin" });
  kid1.sh.dx = 0.02; kid1.sh.dz = -1.25; kid1.sh.ox = 2.8 + lt * 1.1; kid1.sh.oz = -1.9 - lt * 0.7; kid1.sh.op = 0.9; kid1.sh.pose = (p) => { for (const l of p.legs) l.rotation.x = 0; p.root.rotation.y = 0; p.hips.position.y = 2; arm(p, 0, 0, 0, -2.5); arm(p, 1, 0, 0, 0.35 + Math.sin(lt * 6) * 0.15); };
  return [{ at3: [3.4, 0.6, -5.4], text: "zzz", at: 0.15, size: 44 }];
});
S(c("best") - 0.12, "beach", "day", 42, F(kid2, { d: 5.0, d1: 4.4, yaw: 0.35, dy: 0.25, ly: -0.3 }), (lt) => {
  put(kid2, "beach", 1.5, 0, 0, -0.5, K); idle(kid2, lt, 1.3); talk(kid2, lt, { eyes: "squint", mouth: "flat", brows: "up" }); arm(kid2, 1, -2.85, 0, 0.12); kid2.neck.rotation.z = 0.12;
  return [{ who: kid2, text: "Uh... who are you?", at: 0.2, size: 48 }];
});
S(c("one") - 0.08, "stage", "night", 48, C("stage", [2.6, 7.4, 6.5], [0, 5.0, -10], [2.0, 7.0, 5.0], [0, 5.0, -10]), (lt) => {
  put(singer, "stage", 0, 1.6, -9.6, 0.1); idle(singer, lt, 2); singer.extras.mic.visible = true; arm(singer, 1, -1.75, 0, -0.55); arm(singer, 0, -2.8, 0, -0.5); talk(singer, lt, { eyes: "closed", mouth: "open" }, "laugh"); singer.sh.y0 = 1.6; sdir(-0.35, -0.55, singer);
  [[fan1, -2.8, -3.6], [fan2, 0.2, -2.6], [fan3, 3.1, -3.6]].forEach(([f, x, z], i) => { put(f, "stage", x, Math.abs(Math.sin(lt * 9 + i)) * 0.35, z, PI); arm(f, 0, -2.8, 0, -0.2 + Math.sin(lt * 8 + i) * 0.2); arm(f, 1, -2.8, 0, 0.2 + Math.sin(lt * 8 + i) * 0.2); sdir(0.2, 0.5, f); });
});
S(c("stage") - 0.32, "stage", "night", 44, C("stage", [1.0, 11.0, -0.6], [-0.9, 3.2, -10], [0.4, 10.6, -0.8], [-1.6, 3.0, -10.2]), (lt) => {
  put(singer, "stage", 0.4, 1.6, -9.4, 0.2); idle(singer, lt); singer.extras.mic.visible = true; arm(singer, 1, -1.2, 0, -0.3); const u = eio(seg(lt, 0.02, 0.8)); singer.face({ eyes: "wide", mouth: "o", brows: "up" }); singer.neck.rotation.set(0.35, -0.7, 0);
  singer.sh.y0 = 1.6; sdir(-0.55, -0.45, singer); singer.sh.op = 0.9; singer.sh.ox = -u * 4.4; singer.sh.pose = (p) => { const a = Math.sin(lt * 20) * 0.7 * u; p.legs[0].rotation.x = a; p.legs[1].rotation.x = -a; arm(p, 0, 0, 0, -2.6); arm(p, 1, 0, 0, 0.3); };
});
S(c("whole") - 0.1, "stage", "night", 50, C("stage", [2.4, 6.0, 12.6], [0, 4.2, -3], [2.2, 6.2, 13.4], [0, 4.2, -3]), (lt) => {
  put(singer, "stage", 0.3, 1.6, -9.0, 0); singer.sh.on = false; singer.extras.mic.visible = true; arm(singer, 1, -0.3, 0, 0); arm(singer, 0, -1.5, 0, -0.3); singer.face({ eyes: "sad", mouth: "frown", tears: 0.5 });
  [[fan1, -3.2, -0.4], [fan2, 0.0, 1.0], [fan3, 3.3, -0.2]].forEach(([f, x, z], i) => { put(f, "stage", x, 0, z + lt * 1.7, 0); walk(f, lt + i * 0.3, 0.9); f.face({ eyes: ["closed", "squint", "open"][i], mouth: ["flat", "open", "flat"][i] }); sdir(-0.4, -0.45, f); });
  return [{ who: fan2, text: "Who was that guy?", at: 0.15, size: 44 }];
});
// ---- Noah and his dad ----
S(c("but") - 0.1, "street", "day", 46, C("street", [11.0, 5.8, 1.6], [0, 3.0, 1.5], [11.6, 5.6, 1.6], [0.6, 3.0, 1.5]), (lt) => {
  handInHand("street", -1.6 + lt * 1.8, 0.3, -0.5, PI / 2, lt, 0.7); dad.face({ eyes: "happy", mouth: "smile" }); noah.face({ eyes: "open", mouth: "grin" }); sdir(-0.6, 0.12, noah);
});
S(c("no") - 0.12, "street", "day", 42, C("street", [0.4, 10.6, 11.4], [0.1, 2.0, 0.6], [0.6, 9.6, 10.6], [0.5, 2.0, 0.5]), (lt) => {
  handInHand("street", 1.9, 0.3, 0.9, 0, lt); dad.face({ eyes: "open", mouth: "flat", brows: "sad" }); noah.face({ eyes: "open", mouth: "smile" }); noah.neck.rotation.x = -0.1; sdir(-0.62, -0.3, noah);
});
S(c("nobody") - 0.1, "street", "day", 46, C("street", [1.0, 5.4, 15.5], [0, 3.6, 1], [0.6, 5.2, 14.6], [0, 3.6, 1]), (lt) => {
  put(dad, "street", 0, 0.3, 0.4, 0); idle(dad, lt); dad.face({ eyes: "sad", mouth: "smile" }); arm(dad, 1, -2.7, 0, 0.3 + Math.sin(lt * 9) * 0.25);
  put(neighbor, "street", -5.2 + lt * 3.0, 0.3, 3.0, PI / 2); walk(neighbor, lt); neighbor.face({ eyes: "closed", mouth: "smile" }); put(kid3, "street", 5.4 - lt * 2.6, 0.3, 2.9, -PI / 2, K); walk(kid3, lt); kid3.face({ eyes: "open", mouth: "flat" });
});
S(c("welcome") - 0.12, "street", "day", 42, F(neighbor, { d: 4.8, d1: 4.3, yaw: -0.3, dy: 0.2, ly: -0.4 }), (lt) => {
  put(neighbor, "street", 0, 0.3, 1.4, 0.4); idle(neighbor, lt); talk(neighbor, lt, { eyes: "happy", mouth: "smile", blush: true }, "grin"); arm(neighbor, 0, -2.8, 0, -0.45 + Math.sin(lt * 9) * 0.25);
  return [{ who: neighbor, text: "Welcome to the street!", at: 0.06, size: 46 }];
});
S(c("every") - 0.12, "street", "day", 42, F(dad, { d: 5.4, d1: 5.0, yaw: -0.3, dy: 0.35, ly: -1.0 }), (lt) => {
  put(dad, "street", 0, 0.3, 1.2, 0); idle(dad, lt, 0.6); dad.extras.pies.visible = true; arm(dad, 0, -0.95, 0, 0.12); arm(dad, 1, -0.95, 0, -0.12); dad.face({ eyes: "squint", mouth: "smile", brows: "sad" }); dad.neck.rotation.y = 0.15;
  return [{ who: dad, text: "Pie number 412...", at: 0.1, size: 44 }];
});
S(c("sorry") - 0.12, "class", "day", 44, F(teacher, { d: 5.0, d1: 4.4, yaw: 0.35, dy: 0.2, ly: -0.4 }), (lt) => {
  put(teacher, "class", 0.5, 0, -4.0, 0); idle(teacher, lt); talk(teacher, lt, { eyes: "squint", mouth: "flat", brows: "up" }); arm(teacher, 1, -0.9, 0, 0.25);
  return [{ who: teacher, text: "Sorry sir, who are you?", at: 0.06, size: 46 }];
});
S(c("asked") - 0.35, "class", "day", 46, C("class", [4.0, 5.6, 7.0], [3.7, 3.4, -4], [4.0, 5.4, 6.2], [3.7, 3.4, -4]), (lt) => {
  handInHand("class", 5.4, 0, -4.2, 0, lt); dad.extras.tag.visible = true; dad.face({ eyes: "open", mouth: "flat", brows: "sad" }); noah.face({ eyes: "closed", mouth: "flat", brows: "sad" }); arm(noah, 0, -2.75, 0, 0.35); sdir(-0.4, -0.35, noah);
});
S(c("every", 2) - 0.12, "class", "day", 42, F(dad, { d: 4.0, d1: 3.5, yaw: 0.15, dy: -0.1, ly: -0.9 }), (lt) => {
  put(dad, "class", 1.2, 0, -4.2, 0); idle(dad, lt, 0.6); dad.extras.tag.visible = true; arm(dad, 0, -0.1, 0, -0.12); dad.face({ eyes: "happy", mouth: "smile", brows: "sad" });
});
S(c("even") - 0.12, "porch", "day", 46, C("porch", [4.6, 6.0, 12.6], [-0.1, 3.8, -1], [3.2, 5.8, 12.0], [-0.1, 3.8, -1]), (lt) => {
  put(dad, "porch", 1.6, 0.3, 1.0, PI + 0.1); idle(dad, lt); put(noah, "porch", -2.0, 0.3, 1.0, PI - 0.1, K); idle(noah, lt); noah.extras.flowers.visible = true; arm(noah, 0, -1.3, 0, 0.1); sdir(-0.45, -0.3, noah);
  REF.porchDoor.rotation.y = eio(seg(lt, 0.25, 0.7)) * 1.7; put(grandma, "porch", 0, 0.3, -5.2, 0); idle(grandma, lt); grandma.face({ eyes: "open", mouth: "smile" }); grandma.sh.dx = 0; grandma.sh.dz = -0.5;
});
S(c("can") - 0.12, "porch", "day", 42, F(grandma, { d: 4.2, d1: 3.7, yaw: 0.12, dy: 0.15, ly: -0.3 }), (lt) => {
  put(grandma, "porch", 0, 0.3, -4.6, 0); idle(grandma, lt); talk(grandma, lt, { eyes: "open", mouth: "smile", brows: "up" }); REF.porchDoor.rotation.y = 1.7; arm(grandma, 1, -0.6, 0, 0.1); grandma.sh.dz = -0.4; grandma.sh.dx = 0;
  return [{ who: grandma, text: "Can I help you?", at: 0.06, size: 50 }];
});
S(c("her", 2) - 0.12, "porch", "day", 40, F(dad, { d: 3.4, d1: 2.8, yaw: -0.2, dy: 0.05 }), (lt) => {
  put(dad, "porch", 1.0, 0.3, 0.6, 0.3); idle(dad, lt, 0.5); dad.face({ eyes: "sad", mouth: "flat", tears: 0.35 });
});
S(c("dad", 2) - 0.12, "porch", "day", 42, F(dad, { d: 4.6, d1: 4.2, yaw: -0.3, dy: 0.1, ly: -0.1 }), (lt) => {
  put(dad, "porch", 1.0, 0.3, 0.6, 0); idle(dad, lt, 0.5); const u = eio(seg(lt, 0.15, 0.4)) * (1 - eio(seg(lt, 1.0, 0.4)));
  arm(dad, 1, -2.95 * Math.max(u, seg(lt, 0, 0.2) * 0.4 * (1 - seg(lt, 1.2, 0.3))), 0, -0.1 * u); dad.hat.position.set(0.1 * u, 0.55 * u, 0.15 * u); dad.hat.rotation.set(0.35 * u, 0, -0.2 * u); dad.neck.rotation.x = 0.16 * u; dad.face({ eyes: lt > 0.9 ? "happy" : "sad", mouth: "smile", brows: "sad" });
});
S(c("held") - 0.15, "porch", "day", 38, CR("porch", [-0.9, 2.9, 7.4], [-0.95, 2.45, 1.4], [-0.95, 2.7, 6.2], [-0.95, 2.4, 1.4]), (lt) => {
  handInHand("porch", 1.2, 0.3, 1.4, 0, lt); const u = eio(seg(lt, 0.3, 0.8)); arm(dad, 0, 0, 0, -0.34 - 0.02 * u); arm(noah, 1, 0, 0, 0.5 + 0.03 * u);
});
// ---- the doubt ----
S(c("but", 2) - 0.1, "house", "day", 42, F(noah, { d: 4.4, d1: 3.8, yaw: 0.35, dy: 0.45, ly: -0.2 }), (lt) => {
  sitOn(noah, REF.chairLily, PI, K); idle(noah, lt); desk(noah); arm(noah, 1, -2.9, 0, -0.15); noah.face({ eyes: "squint", mouth: "flat", brows: "up", look: [0.6, -0.5] }); noah.sh.y0 = 0;
  return [{ who: noah, text: "???", at: 0.2, size: 60 }];
});
S(c("why") - 0.12, "house", "day", 46, OTS(noah, dad, { back: 2.4, back1: 2.0, side: 1.8, up: 1.7, ly: -0.6 }), (lt) => {
  sitOn(noah, REF.chairLily, PI, K); desk(noah); idle(noah, lt); sitOn(dad, REF.chairMom, 0); idle(dad, lt); desk(dad); dad.face({ eyes: "open", mouth: "smile", brows: "sad" });
});
S(c("ask") - 0.12, "house", "day", 40, F(dad, { d: 4.2, d1: 3.7, yaw: 0.25, dy: 0.2, ly: -0.2 }), (lt) => {
  sitOn(dad, REF.chairMom, 0); idle(dad, lt); desk(dad); talk(dad, lt, { eyes: lt > 1 ? "sad" : "open", mouth: "smile", brows: "sad" }); if (lt > 1.1) dad.face({ eyes: "sad", mouth: "flat" }); dad.neck.rotation.y = lt > 1.1 ? -0.35 * eio(seg(lt, 1.1, 0.4)) : dad.neck.rotation.y;
  return [{ who: dad, text: "Ask me when you're older.", at: 0.06, size: 44 }];
});
const pupils = (lt) => { sitOn(kid1, REF.studentChairs[0], PI, K); sitOn(kid2, REF.studentChairs[1], PI, K); sitOn(kid3, REF.studentChairs[2], PI, K); for (const k of [kid1, kid2, kid3]) { desk(k); idle(k, lt, 0.6); } };
S(c("school") - 0.2, "class", "day", 48, CR("class", [-2.2, 6.4, -9.0], [-1.3, 3.5, 3.0], [-2.0, 6.2, -7.8], [-1.3, 3.5, 3.0]), (lt) => {
  pupils(lt); put(kid3, "class", -3.0, 0, 2.2, 1.1, K); kid3.legs[0].rotation.x = kid3.legs[1].rotation.x = 0; arm(kid3, 0, -1.7, 0, 0.35); arm(kid3, 1, 0, 0, 0); kid3.face({ eyes: "squint", mouth: "o" });
  kid1.face({ eyes: "wide", mouth: "o" }); lookUp(kid1, kid3); kid2.face({ eyes: "wide", mouth: "flat" }); lookUp(kid2, kid3);
  return [{ who: kid3, text: "psst...", at: 0.1, size: 48 }];
});
S(c("people") - 0.1, "class", "day", 40, F(kid3, { d: 3.9, d1: 3.4, yaw: -0.25, dy: 0.2, ly: -0.1 }), (lt) => {
  sitOn(kid3, REF.studentChairs[1], PI, K); idle(kid3, lt); desk(kid3); arm(kid3, 1, -1.45, 0, -0.45); talk(kid3, lt, { eyes: "squint", mouth: "flat", brows: "angry" }, "o");
  return [{ who: kid3, text: "People without shadows...", at: 0.05, size: 44 }];
});
S(c("something") - 0.15, "class", "day", 42, F(kid2, { d: 3.4, d1: 2.8, yaw: 0.15, dy: 0.05 }), (lt) => {
  sitOn(kid2, REF.studentChairs[1], PI, K); idle(kid2, lt, 2); arm(kid2, 0, -2.6, 0, -0.5); arm(kid2, 1, -2.6, 0, 0.5); kid2.face({ eyes: "wide", mouth: "wobble", brows: "up" });
  return [{ who: kid2, text: "...did something TERRIBLE", at: 0.05, size: 44 }];
});
S(c("slowly") - 0.15, "class", "day", 40, F(noah, { d: 4.0, d1: 3.3, yaw: 0.2, dy: 0.2, ly: -0.1 }), (lt) => {
  sitOn(noah, REF.studentChairs[2], PI, K); idle(noah, lt, 0.5); desk(noah); noah.face({ eyes: "sad", mouth: "frown", look: [0, 0.6] }); noah.neck.rotation.x = 0.12; noah.sh.on = false;
});
S(c("started") - 0.12, "street", "day", 46, C("street", [1.2, 5.4, 14.6], [0, 3.2, 1], [0.8, 5.2, 13.8], [0, 3.2, 1]), (lt) => {
  put(dad, "street", 2.3, 0.3, 1.0, -0.9); idle(dad, lt); arm(dad, 0, -1.15, 0, 0); dad.face({ eyes: "sad", mouth: "flat" });
  put(noah, "street", -2.0 - eio(seg(lt, 0.2, 0.9)) * 0.9, 0.3, 1.4, 0.75, K); idle(noah, lt); noah.face({ eyes: "sad", mouth: "wobble", brows: "sad" }); arm(noah, 0, -0.9, 0, 0.5); arm(noah, 1, -0.9, 0, -0.5); noah.neck.rotation.y = -0.7; sdir(-0.55, -0.3, noah);
});
// ---- the night ----
const inBed = () => { put(noah, "bed", -4, REF.mattress + 0.47 * K - 2 * K, -5.7, 0, K); noah.legs[0].rotation.x = noah.legs[1].rotation.x = -PI / 2; noah.sh.on = false; };
S(c("then") - 0.12, "bed", "night", 46, CR("bed", [1.2, 10.6, 1.4], [-3.6, 3.7, -5.6], [0.6, 10.2, 0.8], [-3.8, 3.7, -5.8]), (lt) => {
  put(noah, "bed", -4, REF.mattress + 0.28, -2.2, 0, K); noah.root.rotation.set(-PI / 2, 0, 0); noah.sh.on = false; noah.face({ eyes: "closed", mouth: "smile" });
  return [{ who: noah, text: "zzz", at: 0.0, size: 44 }];
});
S(c("heard") - 0.08, "bed", "night", 42, F(noah, { d: 4.6, d1: 3.9, yaw: 0.45, dy: 0.5, ly: -0.2 }), (lt) => {
  inBed(); const j = Math.exp(-lt * 5) * Math.sin(lt * 40) * 0.06; noah.root.position.y += Math.abs(j); noah.face({ eyes: "wide", mouth: "o", brows: "up" }); noah.neck.rotation.y = 0.45 * eio(seg(lt, 0.4, 0.5)); arm(noah, 0, -0.9, 0, 0.1); arm(noah, 1, -0.9, 0, -0.1);
  return [{ at3: [-3.0, 2.0, -3.0], text: "THUMP!", at: 0.15, size: 64 }];
});
S(c("basement") - 0.18, "bath", "night", 48, CR("bath", [1.6, 7.4, 10.0], [0, 2.6, -2], [0.9, 7.6, 7.6], [0, 1.4, -3]), () => {});
S(c("it", 2) - 0.12, "bath", "night", 42, F(noah, { d: 4.2, d1: 3.5, yaw: -0.25, dy: 0.15, ly: -0.1 }), (lt) => {
  put(noah, "bath", 0.2, 0, 3.4, 0.2, K); idle(noah, lt, 1.6); noah.face({ eyes: "wide", mouth: "wobble", brows: "up" }); arm(noah, 0, -0.7, 0, -0.1); arm(noah, 1, -0.7, 0, 0.1); noah.sh.on = false;
});
S(c("noah", 3) - 0.12, "bath", "night", 44, C("bath", [4.6, 4.8, 9.6], [0.2, 3.0, 2.6], [4.0, 4.6, 8.8], [0.2, 3.0, 2.4]), (lt) => {
  put(noah, "bath", 0.6, 0, 3.0, 0.7, K); idle(noah, lt); const u = eio(seg(lt, 0.1, 0.35)); noah.extras.torch.visible = true; arm(noah, 1, -1.5 * u, 0, -0.1); noah.face({ eyes: "squint", mouth: "flat", brows: "angry" }); noah.sh.on = false;
  if (lt > 0.55) shine("bath", [1.6, 2.6, 4.4], [7, 2.8, 10], 40);
});
S(c("walked") - 0.15, "base", "night", 48, C("base", [-2.0, 7.4, 5.6], [5.0, 5.4, -6.8], [-2.6, 7.0, 4.8], [3.8, 4.6, -6.8]), (lt) => {
  const n = 8 - lt * 2.2, i = Math.max(4, Math.ceil(n)); const fx = clamp(n, 4, 9); put(noah, "base", -0.5 + fx * 0.9, (i + 1) * 0.6 - 0.6 * eio(clamp(i - fx, 0, 1)), -7.0, -PI / 2, K); walk(noah, lt, 0.6); noah.extras.torch.visible = true; arm(noah, 1, -1.3, 0, -0.1); noah.face({ eyes: "wide", mouth: "o", brows: "up" }); noah.sh.on = false; noah.neck.rotation.y = 0.5;
});
const kneel = (lt) => { put(dad, "base", -2.5, -1.45, 0.9, PI); dad.legs[0].rotation.x = dad.legs[1].rotation.x = PI / 2 - 0.05; dad.neck.rotation.x = 0.3 + Math.sin(lt * 7) * 0.03; dad.hips.position.y = 2 + Math.abs(Math.sin(lt * 7)) * 0.04; };
S(c("dad", 4) - 0.15, "base", "night", 48, C("base", [5.6, 6.8, 7.4], [-2.2, 2.2, -0.6], [4.6, 6.2, 6.4], [-2.3, 2.2, -0.6]), (lt) => {
  kneel(lt); arm(dad, 0, -0.8, 0, 0.1); arm(dad, 1, -0.8, 0, -0.1); dad.face({ eyes: "closed", mouth: "frown", tears: 0.8 });
});
S(c("old") - 0.1, "base", "night", 44, CR("base", [-6.0, 2.7, -4.9], [-2.5, 3.0, 0.6], [-5.6, 2.7, -4.5], [-2.5, 3.1, 0.6]), (lt) => {
  kneel(lt); dad.neck.rotation.x = 0.04 + Math.sin(lt * 7) * 0.03; dad.neck.rotation.y = 0.35; arm(dad, 0, -0.8, 0, 0.1); arm(dad, 1, -0.8, 0, -0.1); dad.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.5 + 0.5 * seg(lt, 0, 1.2) });
});
S(c("noah", 4) - 0.12, "base", "night", 44, C("base", [-0.6, 5.0, -3.4], [4.4, 3.2, 3.6], [-0.2, 4.8, -2.8], [4.4, 3.2, 3.6]), (lt) => {
  put(noah, "base", 4.4 - 0.9 * (1 - eio(seg(lt, 0, 0.3))) * 0, 0, 3.7, PI + 0.65, K); noah.root.position.y = 0.5 * eio(seg(lt, 0.1, 0.4)) - 0.2; idle(noah, lt); noah.face({ eyes: "wide", mouth: "flat", brows: "up", look: [Math.sin(lt * 5) * 0.8, 0] }); noah.sh.on = false;
});
// ---- the box ----
const atBox = (lt) => { put(noah, "base", -2.5, 0, 0.75, PI, K); idle(noah, lt, 0.6); noah.neck.rotation.x = 0.35; REF.lid.rotation.x = -1.9; };
S(c("then", 2) - 0.12, "base", "night", 46, C("base", [2.6, 6.4, 4.6], [-2.4, 2.0, -0.9], [1.6, 5.8, 3.8], [-2.5, 1.8, -1.0]), (lt) => {
  atBox(lt); const u = eio(seg(lt, 0.15, 0.8)); REF.lid.rotation.x = -1.9 * u; arm(noah, 0, lerp(-0.8, -1.7, u), 0, 0); arm(noah, 1, lerp(-0.8, -1.7, u), 0, 0); noah.face({ eyes: "wide", mouth: "o" }); REF.bracelet.visible = u > 0.05; noah.sh.on = false;
});
S(c("inside") - 0.12, "base", "night", 40, CR("base", [-2.5, 6.2, 3.0], [-2.5, 1.4, -1.9], [-2.5, 5.2, 1.8], [-2.5, 1.5, -2.0]), () => { REF.lid.rotation.x = -1.9; REF.bracelet.visible = true; });
S(c("hospital") - 0.15, "base", "night", 34, CR("base", [-2.4, 4.3, 1.9], [-2.5, 1.6, -2.2], [-2.5, 3.9, 1.4], [-2.5, 1.6, -2.2]), () => { REF.lid.rotation.x = -1.9; REF.bracelet.visible = true; });
S(c("photo") - 0.2, "base", "night", 36, CR("base", [-2.4, 6.0, 0.4], [-2.5, 0.95, -1.75], [-2.5, 5.5, 0.0], [-2.5, 0.95, -1.75]), () => { REF.lid.rotation.x = -1.9; REF.photo.visible = true; });
S(c("baby", 2) - 0.25, "base", "night", 34, CR("base", [-2.5, 5.5, -0.2], [-2.5, 0.95, -1.75], [-2.46, 4.95, -0.4], [-2.46, 0.95, -1.7]), () => { REF.lid.rotation.x = -1.9; REF.photo.visible = true; });
S(c("under", 2) - 0.12, "base", "night", 42, C("base", [-4.6, 4.2, -5.0], [-2.5, 3.1, 0.6], [-4.3, 4.0, -4.6], [-2.5, 3.1, 0.6]), (lt) => {
  put(noah, "base", -2.5, 0, 1.0, PI, K); idle(noah, lt, 0.6); noah.neck.rotation.x = 0.25; noah.face({ eyes: "wide", mouth: "o", brows: "up" }); arm(noah, 0, -1.1, 0, 0); arm(noah, 1, -1.1, 0, 0); noah.sh.on = false;
});
S(c("one", 4) - 0.15, "base", "night", 36, CR("base", [-2.4, 6.0, 0.2], [-2.5, 0.95, -1.95], [-2.5, 5.6, -0.1], [-2.5, 0.95, -1.95]), () => { REF.lid.rotation.x = -1.9; REF.letter.visible = true; });
S(c("warning") - 0.15, "base", "night", 34, CR("base", [-2.5, 5.4, 0.0], [-2.5, 0.95, -1.8], [-2.5, 5.1, -0.2], [-2.5, 0.95, -1.85]), () => { REF.lid.rotation.x = -1.9; REF.letter.visible = true; });
S(c("noah's", 3) - 0.12, "base", "night", 40, F(noah, { d: 4.2, d1: 3.6, yaw: 0.3, dy: 0.1, ly: -0.5 }), (lt) => {
  put(noah, "base", -3.2, 0, 3.2, 0.9, K); const q = Math.sin(lt * 45) * 0.05; arm(noah, 0, -1.35 + q, 0, 0.2); arm(noah, 1, -1.35 - q, 0, -0.2); noah.neck.rotation.x = 0.15; noah.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: 0.3 }); noah.sh.on = false;
});
// ---- the reveal: the shadow on the wall is not his ----
const wallShadow = (lt, o = {}) => {
  put(noah, "base", -4.4, 0, 3.0, -PI / 2, K); idle(noah, lt, 0.7); noah.sh.wall = { x: -8.94, z: 3.0, k: 1.4, kz: 1.06 }; noah.sh.op = 0.86; REF.halo.visible = true; REF.bulb.intensity = 45; Object.assign(noah.sh, o);
};
S(c("slowly", 2) - 0.12, "base", "night", 52, CR("base", [2.9, 5.0, 5.4], [-2.7, 3.7, 2.8], [2.5, 4.8, 5.0], [-2.7, 3.7, 2.8]), (lt) => {
  put(noah, "base", -3.0, 0, 2.8, 0.9, K); idle(noah, lt); const u = eio(seg(lt, 0.3, 1.0)); noah.extras.torch.visible = true; arm(noah, 1, lerp(-1.2, -1.7, u), 0, lerp(0, 0.5, u)); noah.face({ eyes: "wide", mouth: "flat", brows: "up" }); noah.sh.on = false;
  if (lt > 0.7) shine("base", [2, 4.5, 6], [-3.0, 3, 2.8], 14);
});
S(c("looked") - 0.12, "base", "night", 44, F(noah, { d: 4.2, d1: 3.6, yaw: 0.55, yaw1: 0.35, dy: 0.1, k: 1.0, ly: -0.1 }), (lt) => {
  put(noah, "base", -3.4, 0, 3.0, -PI / 2, K); idle(noah, lt, 0.6); noah.neck.rotation.x = lerp(0.1, -0.35, eio(seg(lt, 0.2, 0.5))); noah.face({ eyes: "wide", mouth: "o", brows: "up", look: [0, -0.7] }); noah.sh.on = false;
});
S(c("his", 5) - 0.15, "base", "night", 50, CR("base", [6.6, 4.6, 3.4], [-8, 4.9, 3.0], [5.2, 4.6, 3.3], [-8, 5.0, 3.0]), (lt) => wallShadow(lt));
S(c("its") - 0.12, "base", "night", 40, CR("base", [1.6, 5.2, 3.0], [-8.9, 5.7, 3.0], [0.4, 5.4, 3.0], [-8.9, 6.0, 3.0]), (lt) => wallShadow(lt));
S(c("wearing") - 0.4, "base", "night", 36, CR("base", [0.4, 6.0, 3.6], [-8.9, 6.4, 3.0], [-1.4, 6.8, 3.2], [-8.9, 8.2, 3.0]), (lt) => wallShadow(lt));
S(c("noah", 5) - 0.12, "base", "night", 42, F(noah, { d: 4.0, d1: 3.3, yaw: 0.2, dy: 0.1, ly: 0 }), (lt) => {
  put(noah, "base", -3.6, 0, 3.0, PI / 2, K); idle(noah, lt, 0.8); noah.face({ eyes: "wide", mouth: "wobble", brows: "up", tears: 0.25 * seg(lt, 0.8, 0.8) }); const u = eio(seg(lt, 0.2, 0.5)); arm(noah, 0, -2.95 * u, 0, 0.22 * u); arm(noah, 1, -2.95 * u, 0, -0.22 * u); noah.neck.rotation.x = -0.05;
  noah.sh.wall = { x: -8.94, z: 3.0, k: 1.25, kz: 1.05 }; noah.sh.op = 0.86; REF.halo.visible = true;
});
// ---- the truth ----
S(c("born") - 0.25, "base", "night", 48, C("base", [-3.4, 4.4, 5.4], [4.6, 7.6, -7], [-2.6, 4.8, 4.2], [4.6, 7.7, -7]), (lt) => {
  put(dad, "base", 4.9, 4.2, -7.0, -0.85); idle(dad, lt); talk(dad, lt, { eyes: "sad", mouth: "smile" }); REF.bulb.intensity = 170;
  return [{ who: dad, text: "You were born without one.", at: 0.05, size: 44 }];
});
S(c("so") - 0.12, "base", "night", 42, F(dad, { d: 3.6, d1: 3.0, yaw: 0.2, dy: 0.0, ly: 0 }), (lt) => {
  put(dad, "base", 1.0, 0, -2.0, -0.2); idle(dad, lt, 0.5); talk(dad, lt, { eyes: "happy", mouth: "smile", brows: "sad", tears: 0.8 });
  return [{ who: dad, text: "So I gave you mine.", at: 0.05, size: 48 }];
});
S(c("ran") - 0.2, "base", "night", 46, C("base", [-7.4, 5.0, 4.6], [-0.4, 3.3, 0.2], [-6.6, 4.8, 4.2], [0.2, 3.4, -0.2]), (lt) => {
  const u = eio(seg(lt, 0, 0.55)), h = eio(seg(lt, 0.4, 0.4)); put(dad, "base", 0.6, 0, -2.0, 0); dad.neck.rotation.x = 0.25; dad.face({ eyes: "closed", mouth: "smile", tears: 0.8 }); arm(dad, 0, -1.5 * h, 0, 0.3 * h); arm(dad, 1, -1.5 * h, 0, -0.3 * h);
  put(noah, "base", 0.6, 0, lerp(4.2, -0.55, u), PI, K); if (u < 0.98) walk(noah, lt, 1.4); arm(noah, 0, -1.35 * h, 0, -0.32 * h); arm(noah, 1, -1.35 * h, 0, 0.32 * h); noah.neck.rotation.x = -0.3; noah.face({ eyes: "closed", mouth: "wobble", tears: 0.8 }); sdir(-0.5, 0.1, noah);
});
// ---- he is my dad ----
S(c("friday", 2) - 0.22, "class", "day", 46, C("class", [5.0, 6.2, 8.4], [0.4, 3.4, -4.6], [4.4, 6.0, 7.4], [0.4, 3.4, -4.6]), (lt) => {
  put(dad, "class", 2.6, 0, -4.4, -0.6); idle(dad, lt); dad.face({ eyes: "sad", mouth: "flat" }); put(noah, "class", 5.0, 0, -5.4, -0.5, K); idle(noah, lt); noah.face({ eyes: "squint", mouth: "flat" }); noah.sh.on = false;
  put(teacher, "class", -1.7, 0, -4.4, 0.7); idle(teacher, lt); teacher.face({ eyes: "squint", mouth: "flat", brows: "up" }); arm(teacher, 0, -0.9, 0, -0.2);
});
S(c("sorry", 2) - 0.12, "class", "day", 42, F(teacher, { d: 4.4, d1: 3.9, yaw: 0.2, dy: 0.1, ly: -0.2 }), (lt) => {
  put(teacher, "class", -1.7, 0, -4.4, 0.5); idle(teacher, lt); talk(teacher, lt, { eyes: "squint", mouth: "flat", brows: "up" });
  return [{ who: teacher, text: "Sorry sir, who are you?", at: 0.06, size: 46 }];
});
const stand = (lt, u) => { put(dad, "class", 7.6, 0, -5.8, -0.15); idle(dad, lt); put(noah, "class", 4.6, 0, lerp(-5.4, -2.2, u), 0, K); noah.sh.dx = -0.5; noah.sh.dz = -0.3; noah.sh.op = 0.9; };
S(c("but", 3) - 0.1, "class", "day", 44, F(noah, { d: 5.0, d1: 4.4, yaw: -0.25, dy: 0.2, ly: -0.4 }), (lt) => {
  const u = eio(seg(lt, 0.75, 0.6)); stand(lt, u); if (u > 0 && u < 1) walk(noah, lt, 0.9); else idle(noah, lt); noah.face({ eyes: "open", mouth: "flat", brows: "angry" }); dad.face({ eyes: "wide", mouth: "o" }); 
});
S(c("tall", 2) - 0.25, "class", "day", 46, CR("class", [5.4, 11.2, 7.4], [3.9, 1.9, -3.4], [5.2, 11.0, 6.8], [3.7, 1.9, -3.2]), (lt) => {
  const u = eio(seg(lt, 0.45, 0.7)); stand(lt, 0.5 + u * 0.5); if (u > 0 && u < 1) walk(noah, lt, 0.8); noah.face({ eyes: "open", mouth: "flat", brows: "angry" }); dad.face({ eyes: "wide", mouth: "o" }); 
});
S(c("he's") - 0.12, "class", "day", 42, F(noah, { d: 3.6, d1: 3.0, yaw: 0.1, dy: 0.0 }), (lt) => {
  put(noah, "class", 4.6, 0, -2.2, 0, K); idle(noah, lt, 0.7); talk(noah, lt, { eyes: "open", mouth: "smile", brows: "angry", tears: 0.3 }, "laugh"); arm(noah, 0, -0.9, 0, 0.5);
  return [{ who: noah, text: "HE'S MY DAD!", at: 0.04, size: 62 }];
});
S(c("whole", 2) - 0.1, "street", "morning", 48, C("street", [0.4, 6.2, 17.0], [-0.2, 3.6, 0.4], [0.2, 5.8, 15.6], [-0.2, 3.6, 0.4]), (lt) => {
  handInHand("street", 1.7, 0.3, -0.6, 0, lt); dad.face({ eyes: "open", mouth: "smile", brows: "sad" }); noah.face({ eyes: "open", mouth: "smile" }); sdir(-0.3, -0.35, noah);
  put(neighbor, "street", -6.4 + lt * 3.2, 0.3, 3.3, PI / 2); walk(neighbor, lt); neighbor.face({ eyes: "closed", mouth: "smile" }); put(grandma, "street", 6.6 - lt * 2.6, 0.3, 3.4, -PI / 2); walk(grandma, lt + 0.4); grandma.face({ eyes: "open", mouth: "flat" });
});
S(c("noah", 8) - 0.35, "street", "morning", 42, F(noah, { d: 4.4, d1: 3.8, yaw: 0.35, dy: 0.0, ly: 0.1 }), (lt) => {
  handInHand("street", 1.7, 0.3, 0.6, 0, lt); noah.neck.rotation.set(-0.22, 0.6, 0); noah.face({ eyes: "happy", mouth: "grin", blush: true, tears: 0.25 }); dad.neck.rotation.set(0.25, -0.6, 0); dad.face({ eyes: "happy", mouth: "smile", tears: 0.4 });
});
S(c("been") - 0.25, "street", "morning", 46, C("street", [-9.5, 7.8, 8.6], [0.2, 2.4, 1.2], [-12.4, 9.6, 10.2], [-0.6, 2.2, 1.2]), (lt) => {
  handInHand("street", -0.6 + lt * 1.5, 0.3, -0.6, PI / 2, lt, 0.6); sdir(-0.95, -0.28, noah); REF.lamps[2].visible = false; noah.sh.op = 0.9; noah.neck.rotation.y = 0.4; dad.neck.rotation.y = -0.3; noah.face({ eyes: "happy", mouth: "smile" }); dad.face({ eyes: "happy", mouth: "smile" });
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
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.sh = { ...SHADOW0, on: ch !== dad }; }
  dad.hat.position.set(0, 0, 0); dad.hat.rotation.set(0, 0, 0); resetProps();
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  REF.plateA.position.set(0, REF.tableTop + 0.07, -1.3); REF.plateB.position.set(0, REF.tableTop + 0.07, 1.3);
  const solids = SETS[sh.set].userData.solids;
  const vis = CH.filter((c) => c.root.visible);
  for (const ch of vis) { ch.root.updateMatrixWorld(true); }
  const bodyBox = (c) => [new THREE.Box3().setFromObject(c.torso), new THREE.Box3().setFromObject(c.head.children[0])];
  for (const ch of vis) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch).flatMap(bodyBox)]);
  for (const ch of CH) castPuppet(ch, sh.set);
  const u = eio(clamp(lt / d, 0, 1));
  const cm = sh.cam(u);
  camera.fov = sh.fov; camera.position.copy(cm.pos);
  camera.position.x += Math.sin(t * 1.3) * 0.02; camera.position.y += Math.sin(t * 1.7 + 1) * 0.018;
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.updateMatrixWorld();
  composer.render();
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.at3 ? project(V(b.at3[0] + X[sh.set], b.at3[1], b.at3[2])) : project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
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
window.__renderAt = renderAt; window.__shots = SH.map((s) => s.t); window.__SH = SH;
(async () => {
  await buildSets();
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
