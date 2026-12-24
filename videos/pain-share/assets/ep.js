// EPISODE "PAIN SHARE" (EN) — complete furnished rooms, R6 avatars, limb collision, real mirror, TV render target.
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
const KEEP_CASE = new Set(["jake", "tyler", "i", "i'm"]);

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
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
const bolt = (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(146, 52); g.lineTo(84, 146); g.lineTo(124, 146); g.lineTo(104, 220); g.lineTo(176, 116); g.lineTo(134, 116); g.closePath(); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.stroke(); };
const txt = (t, col, size, y) => (g, w) => { g.fillStyle = col; g.font = `bold ${size}px sans-serif`; g.textAlign = "center"; g.fillText(t, w / 2, y); };
const jake = makeChar({ skin: SKIN, hair: "spiky", hairColor: "#5b3421", shirtColor: "#2f8fe8", sleeves: "short", pants: "#39415c", shoes: "#ffffff", shirt: bolt, seed: 4 });
const momO = { skin: SKIN, hair: "long", hairColor: "#5b3421", lashes: true, shirtColor: "#3aa99a", pants: "#34344f", shoes: "#5a3a2a", seed: 11,
  shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 36, w, 9); } };
const mom = makeChar(momO);
const momN = makeChar({ ...momO, sleeves: "short" }); // same outfit, sleeves rolled up
for (const a of momN.arms) { const c = rbm(1.08, 0.3, 1.08, sm("#328f83", { roughness: 0.7 }), 0.1); c.position.y = -0.72; a.add(c); }
const girl = makeChar({ skin: "#e8b98e", hair: "pigtails", hairColor: "#f2bd4b", bow: "#ff4f9a", lashes: true, shirtColor: "#ff8fbf", sleeves: "short", pants: "#6fa8e8", shoes: "#ffffff", seed: 3,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; const x = w / 2, y = h / 2 + 10; g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 70, y - 10, x - 40, y - 60, x, y - 25); g.bezierCurveTo(x + 40, y - 60, x + 70, y - 10, x, y + 40); g.fill(); } });
const dad = makeChar({ skin: "#e8b98e", hair: "short", hairColor: "#c98a2e", shirtColor: "#f08a3c", sleeves: "short", pants: "#3b4a6b", shoes: "#444", seed: 9,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 110, w, 34); g.fillRect(0, 160, w, 12); } });
const grandma = makeChar({ skin: "#8a5a3c", hair: "bun", hairColor: "#d6d6dc", lashes: true, glasses: true, shirtColor: "#c06ab8", pants: "#5a4a6b", shoes: "#f0c0d0", seed: 5,
  shirt: (g, w, h) => { g.fillStyle = "#fff4e0"; g.fillRect(50, 70, w - 100, h - 70); g.fillStyle = "#ff9fb8"; for (const [x, y] of [[90, 120], [160, 150], [100, 200], [170, 215]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } } });
const tyler = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#f3c623", sleeves: "short", pants: "#3a5a9a", shoes: "#d23b3b", seed: 8, shirt: txt("COOL", "#222", 58, 150) });
const kid2 = makeChar({ skin: "#e8b98e", hair: "slick", hairColor: "#1d1d22", shirtColor: "#8e63d6", sleeves: "short", pants: "#333a48", shoes: "#333", seed: 2, shirt: txt("LOL", "#fff", 76, 155) });
const kid3 = makeChar({ skin: "#8a5a3c", hair: "short", hairColor: "#111", shirtColor: "#46b45a", sleeves: "short", pants: "#2c2c35", shoes: "#fff", seed: 6, shirt: txt("23", "#fff", 80, 160) });
const doctor = makeChar({ skin: "#d9a57c", hair: "bun", hairColor: "#2a2a30", lashes: true, glasses: true, shirtColor: "#ffffff", pants: "#7fb8c8", shoes: "#fff", seed: 7,
  shirt: (g, w, h) => { g.fillStyle = "#7fd0d8"; g.beginPath(); g.moveTo(w / 2 - 50, 0); g.lineTo(w / 2, 100); g.lineTo(w / 2 + 50, 0); g.fill(); g.fillStyle = "#e53935"; g.fillRect(172, 74, 34, 12); g.fillRect(183, 63, 12, 34); g.strokeStyle = "#c9ced6"; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 100); g.lineTo(w / 2, h); g.stroke(); } });
const politician = makeChar({ skin: "#efc39b", hair: "slick", hairColor: "#b9b9c0", shirtColor: "#1e2433", pants: "#1e2433", seed: 2 });
const CH = [jake, mom, momN, girl, dad, grandma, tyler, kid2, kid3, doctor];
for (const ch of CH) { scene.add(ch.root); ch.root.rotation.order = "YXZ"; ch.pains = []; }

// ---- the rule made visible: pain glows red on the body of whoever feels it ----
const PARTS = {
  handR: (c) => [c.arms[1], rbm(0.96, 0.62, 0.96, null, 0.15), [0, -1.66, 0]], handL: (c) => [c.arms[0], rbm(0.96, 0.62, 0.96, null, 0.15), [0, -1.66, 0]],
  armR: (c) => [c.arms[1], rbm(0.96, 1.16, 0.96, null, 0.15), [0, -1.38, 0]], armL: (c) => [c.arms[0], rbm(0.96, 1.16, 0.96, null, 0.15), [0, -1.38, 0]],
  sleeveR: (c) => [c.arms[1], rbm(1.04, 0.8, 1.04, null, 0.15), [0, -0.95, 0]], shoulderR: (c) => [c.arms[1], rbm(1.04, 0.7, 1.04, null, 0.15), [0, -0.35, 0]],
  footR: (c) => [c.legs[1], rbm(1.09, 0.52, 1.17, null, 0.15), [0, -1.8, 0.04]], kneeR: (c) => [c.legs[1], rbm(1.04, 0.6, 1.04, null, 0.15), [0, -0.95, 0]],
  head: (c) => [c.head, new THREE.Mesh(new THREE.CylinderGeometry(0.665, 0.665, 0.34, 40, 1, true, -1.2, 2.4)), [0, 0.98, 0]],
};
function pain(ch, part, k) {
  const key = "pain_" + part;
  if (!ch.extras[key]) {
    const [par, mesh, pos] = PARTS[part](ch);
    mesh.material = new THREE.MeshStandardMaterial({ color: "#ff1a10", emissive: "#ff1208", emissiveIntensity: 1.1, transparent: true, opacity: 0, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -3 });
    mesh.castShadow = false; mesh.position.set(...pos); par.add(mesh); ch.extras[key] = mesh;
  }
  const m = ch.extras[key]; m.visible = k > 0.01; m.material.opacity = clamp(k, 0, 1) * 0.86; m.material.emissiveIntensity = 0.7 + 0.5 * k; ch.pains.push({ m, k });
}
const painL = new THREE.PointLight("#ff2a18", 0, 9, 1.6); scene.add(painL);
function painLights(vis, t) { painL.intensity = 0; for (const c of vis) for (const p of c.pains) { p.m.getWorldPosition(painL.position); painL.position.y += 0.3; painL.position.addScaledVector(new THREE.Vector3().subVectors(camera.position, painL.position).normalize(), 1.1 * c.scale); painL.intensity = 6 * p.k * (0.85 + 0.15 * Math.sin(t * 9)); } }

// held props
const towelM = sm("#f7f7fb", { roughness: 1 });
const towelG = new THREE.Group(); { const a = rbm(1.0, 0.3, 0.42, towelM, 0.13); a.position.set(0, 0.36, 0.72); towelG.add(a); const b = rbm(0.44, 1.0, 0.24, towelM, 0.1); b.position.set(-0.42, -0.02, 0.86); b.rotation.z = 0.08; towelG.add(b); const s = rbm(0.46, 0.09, 0.26, sm("#ff9fb8", { roughness: 1 }), 0.03); s.position.set(-0.4, -0.36, 0.86); towelG.add(s); } momN.neck.add(towelG); momN.extras.towel = towelG;
const mkPhone = (ch) => { const g = new THREE.Group(); const b = rbm(0.5, 0.95, 0.12, sm("#16181d", { roughness: 0.2 }), 0.06); g.add(b); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.82), sm("#fff", { emissive: "#7fd4ff", emissiveIntensity: 0.7 })); sc.position.z = 0.07; g.add(sc); g.position.set(0, -2.1, 0.35); g.rotation.x = 1.6; ch.arms[1].add(g); ch.extras.phone = g; };
mkPhone(tyler);
{ const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 16), sm("#cfeeff", { transparent: true, opacity: 0.85 })); g.add(t); const q = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.45, 16), sm("#ff7ac0")); q.position.y = -0.15; g.add(q); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), sm("#ddd", { metalness: 0.9, roughness: 0.2 })); n.position.y = -0.72; g.add(n); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), sm("#fff")); p.position.y = 0.72; g.add(p); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), sm("#fff")); r.position.y = 0.55; g.add(r); g.position.set(0, -2.3, 0.1); doctor.arms[1].add(g); doctor.extras.syr = g; }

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
    "desk", "chairDesk", "chairModernCushion", "trashcan", "toilet", "bathtub", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender", "bathroomCabinet"]);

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
      const lp = new THREE.Group(); lp.position.set(tx + 7, 0, -1.4); S.add(lp);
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
    pendant(S, 0, 0, 12); lamp(S, 0, 8.6, 0, "#ffd9a0", 95, 34, ["night"]);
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
    picture(S, -14.6, 6.5, -4, Math.PI / 2, 3.4, 2.6, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#87c4ff"; g.fillRect(0, 0, w, h * 0.55); g.fillStyle = "#2f8fe8"; g.fillRect(90, 90, 34, 80); g.fillStyle = "#3aa99a"; g.fillRect(140, 70, 44, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(107, 78, 16, 0, 7); g.arc(162, 56, 19, 0, 7); g.fill(); g.fillStyle = "#4a2c17"; g.fillRect(92, 60, 30, 10); g.fillStyle = "#5b3421"; g.fillRect(142, 34, 40, 12); });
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
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px 'Comic Sans MS', cursive"; g.fillText("Good morning, class!", 110, 140); g.font = "60px 'Comic Sans MS', cursive"; g.fillText("2 + 2 = 4      7 x 3 = 21", 140, 280); g.fillText("Show & Tell: Friday", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.88); S.add(board);
    const bf = rbm(14.6, 5.6, 0.2, sm("#8a6a45"), 0.05); bf.position.set(0, 6.6, -12.0); S.add(bf);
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
      openings: [{ wall: "S", at: 0, w: 3.6, h: 8, y0: 0, kind: "door", open: -1.35, ref: (h) => (REF.bathDoor = h) }] });
    const hFloor = new THREE.MeshStandardMaterial({ map: planks("#b98250", "#9c6a3a", [5, 2]), roughness: 0.45 });
    const hWall = new THREE.MeshStandardMaterial({ map: paint("#e9dcc6", [1, 1]), roughness: 0.85 });
    const hLow = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 5.6, w: 24, d: 10, h: 12, floor: hFloor, wall: hWall, low: hLow, lowH: 3.6, trim: "#ffffff",      openings: [{ wall: "N", at: 0, w: 3.6, h: 8, y0: 0, kind: "gap" }, { wall: "N", at: -8, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f7c6d9" }, { wall: "W", at: 5.6, w: 3.8, h: 8, y0: 0, kind: "door" }, { wall: "S", at: 6, w: 4, h: 4.4, y0: 4, kind: "window", curtains: "#e8d3b0" }] });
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
    for (const [col, a] of [["#ff4f9a", 0.15], ["#3f8fd8", -0.15]]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), sm(col)); tb.position.set(1.4 + a, vh + 0.75, vz - 0.8); tb.rotation.z = a; VG.add(tb); }    model(VG, "plantSmall2", { h: 1.3, x: -2.6, y: vh, z: vz - 0.6 });
    REF.mirrorZ = -10 + 0.12; REF.mirrorY = 7.1; REF.mirrorW = 6.2; REF.mirrorH = 4.4;
    const mf = rbm(REF.mirrorW + 0.5, REF.mirrorH + 0.5, 0.2, sm("#d8b98a", { metalness: 0.5, roughness: 0.3 }), 0.12); mf.position.set(0, REF.mirrorY, -10 - 0.03); VG.add(mf);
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
    lamp(S, 0, 9.5, -6.5, "#fff1d6", 110, 30, ["morning", "day"]); lamp(S, 0, 9.5, -6.5, "#cfdcff", 30, 30, ["night"]);
    model(S, "sideTableDrawers", { h: 3.2, x: 6.5, z: 0.6 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 5.4, y: 3.2, z: 0.6 + 1.0 });
    lamp(S, 5.4, 5.2, 2.2, "#ffcf8a", 45, 18, ["night"]);
    model(S, "plantSmall1", { h: 1.8, x: 7.6, y: 3.2, z: 0.6 + 1.0 });
    model(S, "pottedPlant", { h: 5, x: 10.9, z: 9.6 });
    model(S, "rugRectangle", { w: 14, x: 0, z: 6, colors: { carpet: "#a8475a", carpetDarker: "#8a3a4a" } });
    picture(S, -3.6, 6.2, 10.55, Math.PI, 3, 2.2, (g, w, h) => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2d24b"; g.beginPath(); g.arc(200, 50, 26, 0, 7); g.fill(); g.fillStyle = "#4caf50"; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 80); g.lineTo(170, h); g.fill(); g.fillStyle = "#66bb6a"; g.beginPath(); g.moveTo(100, h); g.lineTo(190, 100); g.lineTo(w, h); g.fill(); });
    picture(S, -11.95, 6.2, 8.6, Math.PI / 2, 2.2, 2.8, (g, w, h) => { g.fillStyle = "#ffcf7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f8fe8"; g.fillRect(70, 110, 40, 100); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(90, 90, 24, 0, 7); g.fill(); g.fillStyle = "#4a2c17"; g.fillRect(66, 62, 48, 14); });
    picture(S, 3.6, 6.4, 0.62, 0, 2.2, 1.6, (g, w, h) => { g.fillStyle = "#8e63d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.fillText("HOME", w / 2, h / 2 + 14); }, "#ffffff");
    ceilingLight(S, -6, 5.6, 12);
    const nl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.1), sm("#fff", { emissive: "#9fd8ff", emissiveIntensity: 1.5 })); nl.position.set(-10, 1.2, 10.55); S.add(nl);
    lamp(S, -10, 1.6, 9.8, "#9fd8ff", 20, 10, ["night"]);
  }

  // ================= BEDROOM =================
  {
    const S = addSet("bed", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#d9b892", "#c9a47a", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#cfe4fb", [1, 1], "stars"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: paint("#ffffff", [1, 1]), roughness: 0.7 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#5b8fe0" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ffffff" }] });
    REF.bed = model(S, "bedSingle", { w: 5.8, sy: 1.7, x: -4, z: -8 + 4.8, ry: 0, colors: { carpet: "#3f7fd8", carpetWhite: "#ffffff" } });
    REF.mattress = topAt(REF.bed, 496, -3.2);
    { const bt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#3f7fd8"; g.fillRect(0, 0, w, h); g.fillStyle = "#6fa5ee"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, 26); });
      REF.blanket = rbm(5.4, 0.9, 6.2, sm("#fff", { map: bt, roughness: 0.95 }), 0.3); REF.blanket.position.set(-4, REF.mattress + 0.42, -1.9); S.add(REF.blanket); }
    model(S, "sideTableDrawers", { h: 3, x: 0.6, z: -8 + 1.05 });
    model(S, "lampSquareTable", { h: 2.6, x: 0.6, y: 3, z: -8 + 1.0 });
    lamp(S, 0.6, 5, -6.6, "#ffcf8a", 70, 20, ["night"]);
    model(S, "bookcaseOpen", { h: 7.2, x: 8.9 - 1.05, z: -4.5, ry: -Math.PI / 2 });
    model(S, "desk", { w: 5.4, x: 8.9 - 1.5, z: 2.4, ry: -Math.PI / 2 });
    model(S, "chairDesk", { h: 4.4, x: 5.2, z: 2.4, ry: Math.PI / 2 });
    model(S, "rugRound", { w: 6.5, x: 2.4, z: 2.2, colors: { carpet: "#ffd166", carpetDarker: "#f0b93f" } });
    model(S, "bear", { h: 1.9, x: -1.6, z: 4.6, ry: -0.5 });
    model(S, "laptop", { w: 1.6, x: 7.6, y: 3.0, z: 2.4, ry: -Math.PI / 2 });
    picture(S, -8.95, 6.6, 0.5, Math.PI / 2, 2.6, 3.2, (g, w, h) => { g.fillStyle = "#7ec8e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff59d"; g.beginPath(); g.arc(w / 2, 110, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("DREAM", w / 2, h - 50); }, "#ffffff");
    picture(S, -4, 8.4, -7.95, 0, 3, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f6fe0"; g.font = "bold 70px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("JAKE", w / 2, h / 2 + 24); }, "#5b8fe0");
    ceilingLight(S, 0, 0, 12);
  }

  // ================= CLINIC =================
  {
    const S = addSet("clinic", 600);
    room(S, { cx: 0, cz: 0, w: 20, d: 16, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#eef4f6", "#d8e8ee", 6, "#c2d0d8", [4, 3]), roughness: 0.35 }), wall: new THREE.MeshStandardMaterial({ map: paint("#e2f3f1", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#9ed6cf", [1, 1]), roughness: 0.7 }), lowH: 3.6, trim: "#ffffff",
      openings: [{ wall: "N", at: 5.5, w: 4.6, h: 4.4, y0: 4.2, kind: "window", curtains: "#bfe5dd" }, { wall: "W", at: 3, w: 3.8, h: 8, y0: 0, kind: "door", color: "#cfe6ea" }, { wall: "E", at: 0, w: 4.6, h: 4.4, y0: 4.2, kind: "window" }] });
    const steel = sm("#d9dde2", { metalness: 0.8, roughness: 0.25 });
    const cot = rbm(7, 0.7, 3.2, sm("#4fb3bf", { roughness: 0.6 }), 0.2); cot.position.set(-3, 2.2, -5.4); S.add(cot);
    const paper = rbm(5.4, 0.06, 2.6, sm("#ffffff", { roughness: 1 }), 0.02); paper.position.set(-2.4, 2.58, -5.4); S.add(paper);
    const pil = rbm(1.4, 0.5, 2.4, sm("#ffffff", { roughness: 1 }), 0.2); pil.position.set(-5.6, 2.8, -5.4); S.add(pil);
    for (const x of [-6, 0]) for (const z of [-6.6, -4.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 10), steel); l.position.set(x, 0.95, z); S.add(l); }
    REF.clinicChair = model(S, "chairCushion", { h: 4.8, sx: 1.35, sz: 1.35, x: 4.6, z: -5.4, ry: 0 });
    model(S, "sideTableDrawers", { h: 3, x: 8.2, z: -6.6 }); model(S, "plantSmall1", { h: 1.6, x: 8.2, y: 3, z: -6.6 });
    model(S, "pottedPlant", { h: 5.5, x: -8.8, z: -6.4 }); model(S, "trashcan", { h: 2.2, x: 1.6, z: -7 });
    picture(S, -5.6, 7.4, -7.95, 0, 2.4, 3, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.textAlign = "center"; ["E", "F P", "T O Z", "L P E D"].forEach((x, i) => { g.font = `bold ${92 - i * 20}px sans-serif`; g.fillText(x, w / 2, 86 + i * 68); }); }, "#ffffff");
    picture(S, -1.2, 7.6, -7.95, 0, 3, 2.2, (g, w, h) => { g.fillStyle = "#ffe08a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e53935"; g.fillRect(w / 2 - 14, 24, 28, 80); g.fillRect(w / 2 - 40, 50, 80, 28); g.fillStyle = "#333"; g.font = "bold 36px sans-serif"; g.textAlign = "center"; g.fillText("BE BRAVE!", w / 2, h - 30); }, "#ffffff");
    model(S, "rugRound", { w: 5, x: 1, z: 1, colors: { carpet: "#8fd3c8", carpetDarker: "#6fbfb2" } });
    ceilingLight(S, -4, -1, 12); ceilingLight(S, 5, -1, 12);
  }

  // ================= YARD =================
  {
    const S = addSet("yard", 700);
    S.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5a6fc0"); gr.addColorStop(0.3, "#d98fb0"); gr.addColorStop(0.46, "#ffb27a"); gr.addColorStop(0.52, "#ffd9a0"); gr.addColorStop(1, "#ffe6c0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
    const grassT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68b447"; g.fillRect(0, 0, w, h); let s = 2; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5aa53d" : "#78c455"; g.fillRect(r() * w, r() * h, 3, 7); } }, [40, 40]);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; S.add(gr);
    // house back wall
    const siding = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#f7e3c3"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.08)"; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16 + 13, w, 3); }, [7, 3]);
    const body = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 8), new THREE.MeshStandardMaterial({ map: siding, roughness: 0.8 })); body.position.set(-4, 5, -17); body.receiveShadow = body.castShadow = true; S.add(body);
    const tri = new THREE.Shape(); tri.moveTo(-13.5, 0); tri.lineTo(0, 6); tri.lineTo(13.5, 0); tri.lineTo(-13.5, 0);
    const shT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#b9473f"; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 3 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.06)"; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 14); } }, [0.3, 0.3]);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 9.6, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: shT, roughness: 0.7 })); roof.position.set(-4, 10, -21.6); roof.castShadow = true; S.add(roof);
    REF.yardWin = [];
    for (const [wx, wy, ww, wh] of [[-10, 5.4, 4, 3.4], [-1.6, 5.4, 4.6, 3.4], [4.6, 5.4, 3.4, 3.4]]) {
      const f = rbm(ww + 0.6, wh + 0.6, 0.3, sm("#ffffff"), 0.05); f.position.set(wx, wy, -12.95); S.add(f);
      const gm = sm("#ffe2a0", { emissive: "#ffc860", emissiveIntensity: 0.9 }); const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), gm); gl.position.set(wx, wy, -12.78); S.add(gl); REF.yardWin.push(gm);
      for (const b of [new THREE.Mesh(new THREE.BoxGeometry(0.16, wh, 0.08), sm("#fff")), new THREE.Mesh(new THREE.BoxGeometry(ww, 0.16, 0.08), sm("#fff"))]) { b.position.set(wx, wy, -12.74); S.add(b); }
    }
    const door = rbm(3, 6, 0.3, sm("#2c5f8a"), 0.06); door.position.set(-5.8, 3.1, -12.95); S.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), sm("#d4b25a", { metalness: 0.8 })); knob.position.set(-4.7, 3, -12.7); S.add(knob);
    const step = rbm(4.4, 0.5, 2, sm("#cfcfc8"), 0.05); step.position.set(-5.8, 0.25, -12); S.add(step);
    // fence + bushes all around
    const fm = sm("#fff6ea", { roughness: 0.8 }), bm = [sm("#3f9a3a", { flatShading: true }), sm("#55ad48", { flatShading: true })];
    const pk = new THREE.InstancedMesh(new RoundedBoxGeometry(0.8, 4, 0.22, 2, 0.08), fm, 200); pk.castShadow = pk.receiveShadow = true; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = V(1, 1, 1), up = V(0, 1, 0); let n = 0;
    for (let i = 0; i < 50; i++) for (const s of [-1, 1]) { M.compose(V(s * 18, 2, -20 + i), Q.setFromAxisAngle(up, Math.PI / 2), one); pk.setMatrixAt(n++, M); }
    for (let i = 0; i < 37; i++) { M.compose(V(-18 + i, 2, 29), Q.identity(), one); pk.setMatrixAt(n++, M); } for (let i = 0; i < 11; i++) { M.compose(V(8 + i, 2, -15), Q.identity(), one); pk.setMatrixAt(n++, M); }
    pk.count = n; S.add(pk);
    for (const s of [-1, 1]) for (const y of [1.2, 3]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 50), fm); r.position.set(s * 18.15, y, 5); S.add(r); }
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + (i % 3), 1), bm[i % 2]); const a = i % 2 ? 1 : -1; b.position.set(a * (24 + (i % 3) * 2), 3.5 + (i % 3), -20 + i * 3.4); S.add(b); }
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4 + (i % 3), 1), bm[i % 2]); b.position.set(-20 + i * 5, 3.6, 35); S.add(b); const c2 = b.clone(); c2.position.set(10 + i * 4, 4, -22); S.add(c2); }
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), bm[i % 2]); b.position.set([-14, -11.6, -1.8, 0.8, 5][i], 0.9, -12); b.castShadow = true; S.add(b); }
    for (let i = 0; i < 26; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), sm(["#ff6f91", "#ffd23f", "#ffffff"][i % 3])); f.position.set(((i * 7.3) % 30) - 15, 0.25, ((i * 5.1) % 26) - 10); S.add(f); }
    // the big tree
    const bark = new THREE.MeshStandardMaterial({ roughness: 0.95, map: cvTex(128, 256, (g, w, h) => { g.fillStyle = "#7a5233"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(40,20,8,0.35)"; g.lineWidth = 4; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 11, 0); g.bezierCurveTo(i * 11 + 8, 80, i * 11 - 8, 160, i * 11 + 3, h); g.stroke(); } }, [2, 2]) });
    const T = new THREE.Group(); T.position.set(5, 0, -4); S.add(T);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 13, 20), bark); tr.position.y = 6.5; tr.castShadow = tr.receiveShadow = true; T.add(tr);
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.4, 10), bark); const a = i * 1.26; r.position.set(Math.cos(a) * 1.4, 0.3, Math.sin(a) * 1.4); r.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * -1.0); T.add(r); }
    const lm = ["#4caf50", "#43a047", "#66bb6a"].map((x) => sm(x, { flatShading: true }));
    for (const [x, y, z, r, k] of [[0, 15, 0, 4.4, 0], [3.2, 13.6, 1, 3.2, 1], [-3.4, 14, -0.6, 3.2, 2], [0.5, 13.4, 3, 2.8, 1], [0, 13.8, -3, 3, 0], [1, 18, 0, 3, 2]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lm[k]); b.position.set(x, y, z); b.castShadow = true; T.add(b); }
    const br = new THREE.Group(); br.position.set(-0.8, 7.6, 0); T.add(br); REF.branch = br;
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 6, 14), bark); bl.rotation.z = Math.PI / 2 + 0.06; bl.position.set(-3, 0.15, 0); bl.castShadow = true; br.add(bl);
    for (const [x, y, r] of [[-6, 0.5, 1.0], [-5.2, 1.1, 0.8]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lm[0]); b.position.set(x, y, 0); b.castShadow = true; br.add(b); }
    const stub = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.9, 7), sm("#e0b47a", { roughness: 1 })); stub.rotation.z = Math.PI / 2; stub.position.set(-1.25, 7.65, 0); T.add(stub);
    for (const s of [-1, 1]) { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.4, 8), sm("#e8d8b0")); rp.position.set(4.2 + s * 0.9, 8.4 - 2.7, 0); T.add(rp); }
    const seat = rbm(2.2, 0.2, 0.9, sm("#d23b3b"), 0.05); seat.position.set(4.2, 3, 0); T.add(seat);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 5.6, 12), bark); b2.rotation.z = -Math.PI / 2; b2.position.set(3.2, 8.4, 0); b2.castShadow = true; T.add(b2);
  }

  // ================= PROPS =================
  const addP = (name, set, o) => { SETS[set].add(o); REF[name] = o; PROPS.push({ o, set }); o.visible = false; return o; };
  {
    const bk = new THREE.Group(); const fr = sm("#e8473a", { roughness: 0.25, metalness: 0.2 }), dk = sm("#222"), st = sm("#cfd4da", { metalness: 0.8, roughness: 0.25 });
    const tube = (a, b, r, m) => { const A = V(...a), B = V(...b), d = B.clone().sub(A); const c2 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), m); c2.position.copy(A).add(B).multiplyScalar(0.5); c2.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c2.castShadow = true; bk.add(c2); };
    for (const x of [-1.35, 1.35]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.13, 12, 36), dk); w.position.set(x, 0.85, 0); w.castShadow = true; bk.add(w); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 8, 30), st); r2.position.copy(w.position); bk.add(r2); for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 6), st); sp.position.copy(w.position); sp.rotation.z = (k * Math.PI) / 4; bk.add(sp); } }
    tube([-1.35, 0.85, 0], [-0.1, 0.8, 0], 0.08, fr); tube([-1.35, 0.85, 0], [-0.5, 1.85, 0], 0.08, fr); tube([-0.5, 1.95, 0], [-0.1, 0.8, 0], 0.1, fr); tube([-0.1, 0.8, 0], [0.95, 1.9, 0], 0.1, fr); tube([-0.45, 1.8, 0], [0.95, 1.95, 0], 0.1, fr); tube([1.35, 0.85, 0], [0.9, 2.5, 0], 0.09, fr); tube([0.9, 2.5, -0.95], [0.9, 2.5, 0.95], 0.07, st);
    for (const z of [-0.95, 0.95]) { const g2 = rbm(0.2, 0.2, 0.45, dk, 0.08); g2.position.set(0.9, 2.5, z); bk.add(g2); }
    const se = rbm(0.9, 0.2, 0.5, dk, 0.1); se.position.set(-0.55, 2.02, 0); bk.add(se); const ck = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), st); ck.position.set(-0.1, 0.8, 0.12); bk.add(ck);
    addP("bike", "street", bk);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), sm("#8d9098", { flatShading: true })); rock.scale.set(1.2, 0.75, 1); rock.castShadow = true; addP("rock", "street", rock);
    const ball = new THREE.Group(); const bs = new THREE.Mesh(new THREE.SphereGeometry(0.72, 40, 28), sm("#fff", { roughness: 0.08, map: cvTex(256, 128, (g, w, h) => { g.fillStyle = "#3a2a9e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "rgba(90,120,255,0.35)" : "rgba(180,60,220,0.3)"; g.beginPath(); g.ellipse((i * 67) % w, (i * 41) % h, 26, 9, i, 0, 7); g.fill(); } }) })); bs.castShadow = true; ball.add(bs);
    for (const [a, b] of [[0, 0.25], [0.3, 0.05], [-0.3, 0.05]]) { const d = V(Math.sin(a + 0.8), Math.sin(b + 0.4), Math.cos(a + 0.8)).normalize(); const h = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), sm("#0c0a1e")); h.position.copy(d).multiplyScalar(0.722); h.lookAt(d.clone().multiplyScalar(3)); ball.add(h); }
    addP("ball", "house", ball);
    const tt = model(SETS.house, "sideTableDrawers", { h: 3, x: -10.6, z: 11.0, ry: Math.PI }); model(SETS.house, "plantSmall2", { h: 1.4, x: -10.6, y: 3, z: 11.0 }); REF.toe = tt;
    // stove: glowing burner + frying pan
    const bu = new THREE.Group(); for (let i = 0; i < 4; i++) { const t2 = new THREE.Mesh(new THREE.TorusGeometry(0.14 + i * 0.13, 0.045, 8, 32), sm("#ff5a20", { emissive: "#ff3a08", emissiveIntensity: 1.6 })); t2.rotation.x = Math.PI / 2; bu.add(t2); } bu.position.set(-0.1, 3.98, -9.2); addP("burner", "house", bu);
    const pan = new THREE.Group(); const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.62, 0.28, 32), sm("#2a2c32", { metalness: 0.4, roughness: 0.35 })); pb.castShadow = true; pan.add(pb); const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24), sm("#fffdf5")); pe.position.y = 0.15; pan.add(pe); const py = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10), sm("#ffb21e", { roughness: 0.3 })); py.scale.y = 0.6; py.position.y = 0.19; pan.add(py); const ph = rbm(0.18, 0.14, 1.3, sm("#1a1a1c"), 0.05); ph.position.set(-0.3, 0.05, 1.2); ph.rotation.y = -0.25; pan.add(ph); pan.position.set(-1.75, 4.12, -9.4); addP("pan", "house", pan);
    // notebook
    const cover = cvTex(512, 640, (g, w, h) => { g.fillStyle = "#c23b4b"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 0, 54, h); g.fillStyle = "#fff8ec"; g.beginPath(); g.roundRect(100, 150, 350, 210, 18); g.fill(); g.fillStyle = "#3a2a2a"; g.textAlign = "center"; g.font = "bold 104px 'Montserrat'"; g.fillText("JAKE", 275, 292); g.fillStyle = "#ffd6dc"; g.font = "120px sans-serif"; g.fillText("♥", 275, 520); });
    const nb = new THREE.Group(); const cvm = sm("#c23b4b", { roughness: 0.7 }); const top = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.26, 2.12, 3, 0.05), cvm); top.position.y = 0.14; top.castShadow = true; nb.add(top); const pg = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.16, 2.14), sm("#fff8ec")); pg.position.set(0.05, 0.14, 0); nb.add(pg); const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.12), sm("#fff", { map: cover, roughness: 0.7 })); cp.rotation.x = -Math.PI / 2; cp.position.y = 0.275; nb.add(cp);
    addP("nbClosed", "bath", nb);
    const page = (draw) => cvTex(900, 1120, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(90,140,220,0.35)"; g.lineWidth = 3; for (let y = 150; y < h; y += 92) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = "rgba(230,80,90,0.5)"; g.beginPath(); g.moveTo(90, 0); g.lineTo(90, h); g.stroke(); g.fillStyle = "#26305c"; draw(g, w, h); });
    const hand = (g, t, x, y, s = 70, col = "#26305c") => { g.fillStyle = col; g.textAlign = "left"; g.font = `italic 700 ${s}px 'Montserrat'`; g.fillText(t, x, y); };
    const rows = (R) => page((g) => R.forEach(([d, t], i) => { hand(g, d, 110, 138 + i * 92, 46, "#8a8fa8"); hand(g, t, 330, 138 + i * 92, 58); hand(g, "♥", 800, 138 + i * 92, 58, "#e53946"); }));
    REF.pages = {
      list: [rows([["Mar 2", "Scooter"], ["Mar 9", "Stairs"], ["Apr 1", "Tooth"], ["Apr 20", "Skateboard"], ["May 5", "Bee sting"], ["Jun 11", "Swing"], ["Jun 30", "Flu"], ["Jul 8", "Knee"], ["Jul 9", "Same knee"], ["Aug 3", "Slide"], ["Aug 22", "Finger"]]), rows([["Sep 4", "Splinter"], ["Sep 18", "Soccer"], ["Oct 2", "Bike"], ["Oct 5", "Door"], ["Oct 6", "Bowling ball"], ["Oct 9", "Big tree"]])],
      first: [page(() => {}), page((g, w) => { hand(g, "Day 1", 130, 230, 130, "#e53946"); hand(g, "Jake bumped his", 130, 414, 78); hand(g, "tiny hand.", 130, 506, 78); hand(g, "I felt it. ♥", 130, 690, 104, "#e53946"); g.translate(190, 610); g.scale(0.55, 0.55); g.lineCap = "round"; g.lineWidth = 12; g.strokeStyle = "#3aa99a"; g.fillStyle = "#3aa99a"; g.fillRect(330, 560, 260, 300); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(460, 430, 130, 0, 7); g.fill(); g.fillStyle = "#5b3421"; g.beginPath(); g.arc(460, 400, 145, Math.PI, 0); g.fill(); g.fillRect(315, 400, 50, 190); g.fillRect(555, 400, 50, 190); g.strokeStyle = "#111"; g.lineWidth = 8; g.beginPath(); g.arc(415, 440, 18, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(505, 440, 18, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(460, 470, 34, 0.2, 2.9); g.stroke(); g.fillStyle = "#bfe0ff"; g.beginPath(); g.ellipse(460, 700, 170, 90, -0.2, 0, 7); g.fill(); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(570, 660, 62, 0, 7); g.fill();  })],
      last: [page((g) => { hand(g, "My brave boy...", 130, 230, 76, "#8a8fa8"); }), page((g) => { hand(g, "Never", 130, 230, 150, "#e53946"); hand(g, "tell him.", 130, 414, 150, "#e53946"); hand(g, "A kid should", 130, 690, 104); hand(g, "run without", 130, 828, 104); hand(g, "being scared.", 130, 966, 104); })],
    };
    const mkOpen = (sc) => { const o = new THREE.Group(); const cb = rbm(3.6, 0.08, 2.3, cvm, 0.03); cb.position.y = 0.04; o.add(cb); const pp = []; for (const s of [-1, 1]) { const b = rbm(1.7, 0.12, 2.16, sm("#fff8ec"), 0.03); b.position.set(s * 0.87, 0.14, 0); b.rotation.z = s * -0.03; o.add(b); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 2.09), sm("#fff", { roughness: 0.95 })); p.rotation.x = -Math.PI / 2; const w = new THREE.Group(); w.position.set(s * 0.87, 0.207, 0); w.rotation.z = s * -0.03; w.add(p); o.add(w); pp.push(p.material); } o.userData.set = (k) => { const T2 = REF.pages[k]; pp[0].map = T2[0]; pp[1].map = T2[1]; }; o.userData.set("list"); o.scale.setScalar(sc); return o; };
    addP("nbOpen", "bath", mkOpen(1));
    const held = mkOpen(0.5); held.position.set(0, 0.7, 1.35); held.rotation.x = 0.7; jake.hips.add(held); jake.extras.book = held;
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
  mirrorMat.uniforms.tm.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);  mirrorMesh.visible = false;
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -(zM + 0.02))];
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
  renderer.clippingPlanes = []; mirrorMesh.visible = true;
}

// ---------------- TV (politician studio) ----------------
const tvScene = new THREE.Scene(), tvCam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
const tvRT = new THREE.WebGLRenderTarget(960, 540, { samples: 4 }); tvRT.texture.colorSpace = THREE.SRGBColorSpace;{
  tvScene.background = new THREE.Color("#173a8a");
  tvScene.add(new THREE.HemisphereLight("#ffffff", "#334", 1.6));
  const d = new THREE.DirectionalLight("#fff", 2.2); d.position.set(4, 8, 10); tvScene.add(d);
  tvScene.environment = scene.environment;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: cvTex(512, 256, (g, w, h) => { g.fillStyle = "#1b3f95"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#c62828" : "#f5f5f5"; g.fillRect(0, 150 + i * 12, w, 12); } g.fillStyle = "#fff"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(30 + (i % 10) * 48, 30 + Math.floor(i / 10) * 36, 7, 0, 7); g.fill(); } }) }));
  back.position.set(0, 5, -4); tvScene.add(back);
  const pod = rbm(3.4, 3.4, 1.7, sm("#5b3a22"), 0.1); pod.position.set(0, 1.7, 1.4); tvScene.add(pod);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), sm("#e8c547", { metalness: 0.4 })); seal.position.set(0, 2.2, 2.26); tvScene.add(seal);
  for (const s of [-1, 1]) { const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), sm("#222")); mic.position.set(s * 0.45, 3.7, 1.2); mic.rotation.set(0.5, 0, -s * 0.2); tvScene.add(mic); }
  const lower = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.45), new THREE.MeshBasicMaterial({ map: cvTex(1024, 140, (g, w, h) => { g.fillStyle = "#c40f0f"; g.fillRect(0, 0, 300, h); g.fillStyle = "#fff"; g.fillRect(300, 0, w - 300, h); g.font = "bold 54px sans-serif"; g.fillText("LIVE", 70, 92); g.fillStyle = "#111"; g.font = "bold 50px sans-serif"; g.fillText("SUNNY ALL WEEK", 330, 92); }), toneMapped: false }));
  tvScene.userData.lower = lower; tvScene.add(lower);
  tvScene.add(politician.root);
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
  if (setName === "yard") {
    scene.background = new THREE.Color("#ffb98a"); hemi.color.set("#ffe2cf"); hemi.groundColor.set("#6f8a58"); hemi.intensity = 1.25;
    key.intensity = 2.7; key.color.set("#ffb27a"); key.position.set(x - 22, 26, 30); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.42; renderer.toneMappingExposure = 1.02; return;
  }
  scene.background = new THREE.Color("#000000");
  if (mode === "night") { hemi.color.set("#8ea0d8"); hemi.groundColor.set("#3a3040"); hemi.intensity = 0.95; key.intensity = 0.9; key.color.set("#9fb4ff"); scene.environmentIntensity = 0.28; renderer.toneMappingExposure = 1.05; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.4; key.intensity = 2.0; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}

// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, house: 300, bath: 400, bed: 500, clinic: 600, yard: 700 };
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
function headC(ch) { const v = new THREE.Vector3(); ch.head.getWorldPosition(v); v.y += 0.6 * ch.scale; return v; }function F(ch, o) { return (u) => { const hc = headC(ch); const K = o.k ?? 1.68; const d = K * lerp(o.d, o.d1 ?? o.d, u), yw = lerp(o.yaw || 0, o.yaw1 ?? (o.yaw || 0), u), dy = lerp(o.dy || 0, o.dy1 ?? (o.dy || 0), u); const a = ch.root.rotation.y + yw; const pos = hc.clone().add(V(Math.sin(a) * d, dy * ch.scale + 0.05, Math.cos(a) * d)); const look = hc.clone().add(V(0, (o.ly || 0) * ch.scale, 0)); return { pos, look }; }; }
function OTS(a, b, o) { return (u) => { const ha = headC(a), hb = headC(b); const dir = hb.clone().sub(ha).setY(0).normalize(); const right = V(dir.z, 0, -dir.x); const back = lerp(o.back, o.back1 ?? o.back, u); const pos = ha.clone().addScaledVector(dir, -back).addScaledVector(right, o.side || 0).add(V(0, o.up || 0.6, 0)); return { pos, look: hb.clone().add(V(0, o.ly || 0, 0)) }; }; }
function C(set, p0, l0, p1, l1) { const dx = X[set]; return (u) => ({ pos: V(p0[0] + dx, p0[1], p0[2]).lerp(V(p1[0] + dx, p1[1], p1[2]), u), look: V(l0[0] + dx, l0[1], l0[2]).lerp(V(l1[0] + dx, l1[1], l1[2]), u) }); }
const plates = { a: 0, b: 0 };

// ---------------- props reset + 2D pain FX ----------------
const PROPS = [], FXL = [], RC = new THREE.Raycaster();
function resetProps(set) {
  for (const p of PROPS) p.o.visible = false;
  REF.bathDoor.rotation.y = -1.35; REF.branch.rotation.set(0, 0, 0); REF.branch.position.set(-0.8, 7.6, 0); REF.burner.visible = false; REF.pan.visible = false;
  for (const m of REF.yardWin) { m.emissive.set("#ffc860"); m.emissiveIntensity = 0.9; }
}
function show(name, x, y, z, ry = 0) { const o = REF[name]; o.visible = true; if (x !== undefined) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); } return o; }
const fxC = document.getElementById("fxc").getContext("2d");
const wp = (o) => o.getWorldPosition(new THREE.Vector3());
function pxScale(p) { const a = camera.position.distanceTo(p); return 960 / (Math.tan((camera.fov * Math.PI) / 360) * a); } // px per world unit
// types: star {p(), at, size} — jagged impact ; beam {a(), b(), at, dur} — the red love thread ; dust {p(), at}
function drawFX(vis, t, lt) {
  const g = fxC; g.clearRect(0, 0, 1080, 1920);
  for (const c of vis) for (const q of c.pains) {
    const p = wp(q.m), s = pxScale(p), [x, y] = project(p); if (camera.position.distanceTo(p) < 0.6) continue;
    if (REF.bathDoor.parent.parent.parent.parent.visible) { const dir = p.clone().sub(camera.position), L = dir.length(); RC.set(camera.position, dir.normalize()); RC.far = L - 0.7; if (RC.intersectObject(REF.bathDoor, true).length) continue; }
    const r = s * c.scale * 1.75 * (1 + 0.1 * Math.sin(t * 9)), gr = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    gr.addColorStop(0, `rgba(255,40,20,${0.38 * q.k})`); gr.addColorStop(1, "rgba(255,40,20,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const f of FXL) {
    const k = lt - f.at;
    if (k < 0) continue;
    if (f.type === "star" && k < 0.42) {
      const p = f.p(), [x, y] = project(p), R = pxScale(p) * (f.size || 1) * 0.6 * (k < 0.1 ? 0.4 + 7 * k : 1.1), al = k > 0.28 ? 1 - (k - 0.28) / 0.14 : 1;
      g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(0.2 + k * 0.5);
      for (const [m, col] of [[1, "#ff2a1a"], [0.72, "#ffb020"], [0.42, "#ffffff"]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = R * m * (i % 2 ? 0.55 : 1 + 0.22 * Math.sin(i * 2.7)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
      g.restore();
    } else if (f.type === "beam") {
      const A = f.a(), B = f.b(), u = clamp(k / f.dur, 0, 1), fade = clamp(1 - (k - f.dur - 0.5) / 0.3, 0, 1); if (!fade) continue;
      const mid = A.clone().add(B).multiplyScalar(0.5); mid.y += (f.arc ?? 1.6);
      const P = (v) => A.clone().multiplyScalar((1 - v) * (1 - v)).addScaledVector(mid, 2 * v * (1 - v)).addScaledVector(B, v * v);
      g.save(); g.globalAlpha = fade; g.lineCap = g.lineJoin = "round";
      for (const [w, col] of [[34, "rgba(255,40,20,0.22)"], [18, "rgba(255,50,30,0.6)"], [7, "#fff0ec"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 40; i++) { const v = (i / 40) * u, q = P(v), [x, y] = project(q); const o = Math.sin(v * 22 - t * 14) * 9 * Math.sin(Math.PI * v); i ? g.lineTo(x, y + o) : g.moveTo(x, y + o); } g.stroke(); }
      const [hx, hy] = project(P(u)); g.translate(hx, hy); const z = 1 + 0.15 * Math.sin(t * 16); g.scale(z * 1.5, z * 1.5); g.fillStyle = "#ff2a3a"; g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-52, -8, -26, -44, 0, -18); g.bezierCurveTo(26, -44, 52, -8, 0, 26); g.closePath(); g.stroke(); g.fill(); g.restore();
    } else if (f.type === "dust" && k < 0.7) {
      const p = f.p(), s = pxScale(p), u = eout(k / 0.7); for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI, d = s * u * (1.6 + (i % 3) * 0.7), [x, y] = project(p); g.fillStyle = `rgba(${i % 2 ? "245,240,228" : "226,216,196"},${0.5 * (1 - k / 0.7)})`; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.45, s * (0.13 + 0.07 * (i % 3)) * (1 + u), 0, 7); g.fill(); }
    } else if (f.type === "sweat") {
      const p = f.p(), s = pxScale(p), [x, y] = project(p); for (const [dx, o] of [[-0.62, 0], [0.62, 0.45]]) { const q = (k * 1.1 + o) % 1; g.fillStyle = `rgba(120,200,255,${0.95 * (1 - q * q)})`; g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.lineWidth = 3; const X = x + dx * s, Y = y + (-0.35 + q * 0.75) * s, r = 0.1 * s; g.beginPath(); g.moveTo(X, Y - r * 2); g.quadraticCurveTo(X + r * 1.3, Y, X, Y + r); g.quadraticCurveTo(X - r * 1.3, Y, X, Y - r * 2); g.fill(); g.stroke(); }
    }
  }
  const fl = document.getElementById("flash"); fl.style.opacity = 0;
  for (const f of FXL) if (f.type === "flash") fl.style.opacity = clamp(0.75 * (1 - (lt - f.at) / 0.16), 0, 1) * (lt >= f.at ? 1 : 0);
}
const fx = (type, at, o = {}) => FXL.push({ type, at, ...o });
const partP = (ch, part) => () => { const e = ch.extras["pain_" + part]; if (e) return wp(e); return headC(ch); };

// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn, o = {}) { SH.push({ t, set, light, fov, cam, fn, ...o }); }
const WN = W.map((w) => w.w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9']/gi, "").toLowerCase());
// q("start of phrase", which word inside, occurrence) -> absolute time of that word
function q(ph, i = 0, n = 1) { const p = ph.split(" "); let k = 0; for (let a = 0; a <= WN.length - p.length; a++) if (p.every((x, j) => WN[a + j] === x) && ++k === n) return W[a + i].s; throw new Error("phrase " + ph); }
const K = 0.8, PI = Math.PI;
const sitFloor = (ch, set, x, z, ry, s = 1, g = 0) => { put(ch, set, x, g + 0.5 * s - 2 * s, z, ry, s); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -PI / 2; ch.legs[0].rotation.y = 0.12; ch.legs[1].rotation.y = -0.12; };
const arms = (ch, a, b) => { ch.arms[0].rotation.set(...a); ch.arms[1].rotation.set(...b); };
const crossed = (ch) => arms(ch, [-0.95, 0, 0.55], [-0.95, 0, -0.55]);
const armsBack = (ch) => arms(ch, [0.55, 0, 0.32], [0.62, 0, -0.38]);

// 1 — HOOK: a girl trips while running
S(0, "street", "day", 46, C("street", [6.8, 4.4, 13.5], [1.2, 2.4, 2], [8.4, 3.8, 13.2], [5.7, 1.7, 2.4]), (lt) => {
  const f = seg(lt, 0.5, 0.38), x = Math.min(lt, 0.88) * 4.6 - 0.6; show("rock", 1.9, 0.45, 2.5);
  put(girl, "street", x, 0.3 + (f > 0 ? Math.sin(f * PI) * 0.5 + f * 0.42 : 0), 2.4, PI / 2 - 0.25, K);
  if (f <= 0) walk(girl, lt, 1.7); girl.root.rotation.x = eio(f) * 1.42;
  if (f > 0) { arms(girl, [-2.7, 0, -0.35], [-2.7, 0, 0.35]); girl.legs[0].rotation.x = 0.35 * (1 - f); girl.legs[1].rotation.x = -0.25 * (1 - f); girl.neck.rotation.x = -0.75 * f; }
  girl.face(f > 0 ? { eyes: "wide", mouth: "o", brows: "up" } : { eyes: "happy", mouth: "laugh" });
  const hp = () => headC(girl).add(V(-0.6, -1.1, 0.5)); fx("star", 0.86, { p: hp, size: 1.7 }); fx("dust", 0.86, { p: hp });
}, { shake: 0.87, chk: 0.74 });
S(q("you don't feel the pain") - 0.05, "street", "day", 40, F(girl, { d: 4.4, d1: 3.9, yaw: 0.3, dy: 0.3, ly: -0.5 }), (lt) => {
  sitFloor(girl, "street", 4.2, 2.4, 0.15, K, 0.3); idle(girl, lt); girl.hips.position.y = 2; girl.face({ eyes: "open", mouth: "smile", brows: "up", look: [0, lt < 0.4 ? 0.8 : 0] });
  const u = eio(seg(lt, 0.15, 0.3)); arms(girl, [-0.8 * u, 0, -0.75 * u], [-0.8 * u, 0, 0.75 * u]);
  return [{ who: girl, text: "I'm okay?", at: 0.2, size: 52 }];
});
S(q("the person who loves") - 0.05, "street", "day", 46, C("street", [1.6, 4.4, 8.6], [6.0, 2.8, 1.8], [2.4, 4.6, 9.4], [7.0, 3.0, 1.6]), (lt, d) => {
  sitFloor(girl, "street", 4.0, 3.0, 0.7, K, 0.3); girl.face({ eyes: "wide", mouth: "o" }); girl.neck.rotation.y = 0.5; arms(girl, [-0.6, 0, -0.4], [-0.6, 0, 0.4]);
  put(dad, "street", 7.6, 0.3, 0.7, -0.75); idle(dad, lt); const k = seg(lt, 0.72, 0.15); pain(dad, "kneeR", k); dad.face(k > 0 ? { eyes: "wide", mouth: "o", brows: "up" } : { eyes: "happy", mouth: "smile" });
  fx("beam", 0.08, { a: () => wp(girl.legs[1]).add(V(0.3, 0.2, 0.6)), b: partP(dad, "kneeR"), dur: 0.62, arc: 2.2 }); fx("star", 0.72, { p: partP(dad, "kneeR"), size: 1.1 });
});
S(q("feels it instead") - 0.05, "street", "day", 42, F(dad, { d: 5.6, d1: 4.8, yaw: 0.2, dy: -0.1, ly: -1.1 }), (lt) => {
  put(dad, "street", 7.6, 0.3 + Math.abs(Math.sin(lt * 9)) * 0.45, 0.9, 0.05); pain(dad, "kneeR", 1); dad.legs[1].rotation.x = -1.35; arms(dad, [-1.15, 0, 0.5], [-1.15, 0, -0.1]); dad.neck.rotation.x = -0.25; dad.root.rotation.z = Math.sin(lt * 9) * 0.05;
  dad.face({ eyes: "closed", mouth: "laugh", brows: "sad", tears: 0.7 }); return [{ who: dad, text: "OWWW!!", at: 0.02, size: 78 }];
});
// 5 — toe / grandma
S(q("stub your toe") - 0.08, "house", "day", 40, C("house", [-2.6, 3.6, 4.8], [-10.8, 1.9, 9.0], [-3.2, 3.2, 5.4], [-10.8, 1.6, 9.2]), (lt) => {
  const u = seg(lt, 0, 0.28); put(kid3, "house", -10.9, 0, lerp(7.2, 9.0, u), 0.0, K); if (u < 1) walk(kid3, lt, 1.4); kid3.legs[1].rotation.x = lerp(0.3, -0.5, eio(seg(lt, 0.12, 0.16))); kid3.legs[0].rotation.x = 0.12;
  kid3.face({ eyes: "wide", mouth: "o" }); const p = () => { const v = V(0.2, -1.8, 0.75); return kid3.legs[1].localToWorld(v); }; fx("star", 0.24, { p, size: 1.25 });
}, { shake: 0.25 });
S(q("your grandma screams") - 0.12, "house", "day", 46, C("house", [8.2, 5.2, 3.6], [5.0, 3.6, -6.4], [7.8, 5.0, 2.6], [5.0, 3.6, -6.4]), (lt) => {
  const j = Math.abs(Math.sin(lt * 8.5)); put(grandma, "house", 5.1, j * 0.6, -6.2, 0.35); const k = seg(lt, 0.12, 0.1); pain(grandma, "footR", k); grandma.legs[1].rotation.x = -1.15; grandma.legs[0].rotation.x = 0.1;
  arms(grandma, [-2.7, 0, -0.5], [-2.7, 0, 0.5]); grandma.face({ eyes: "wide", mouth: "laugh", brows: "up" }); grandma.neck.rotation.x = -0.1; show("pan", 2.9, 4.12, -9.4); fx("star", 0.1, { p: partP(grandma, "footR"), size: 1.0 });
  return [{ who: grandma, text: "MY TOE!!!", at: 0.12, size: 74 }];
});
// 7 — shot / dad cries
S(q("get a shot") - 0.08, "clinic", "day", 50, C("clinic", [-0.2, 5.4, 7.0], [-0.5, 3.6, -4.4], [-0.3, 5.2, 6.2], [-0.5, 3.6, -4.6]), (lt) => {
  put(kid2, "clinic", -2.6, 2.6 + 0.38 - 2 * K, -4.4, 0.15, K); kid2.legs[0].rotation.x = kid2.legs[1].rotation.x = -PI / 2; idle(kid2, lt); kid2.hips.position.y = 2; kid2.face({ eyes: "happy", mouth: "smile" });
  put(doctor, "clinic", 2.35, 0, -5.8, -PI / 2); doctor.extras.syr.visible = true; arms(doctor, [-0.2, 0, -0.05], [-1.42 - eio(seg(lt, 0.15, 0.3)) * 0.08, 0, -0.05]); doctor.root.position.x -= eio(seg(lt, 0.1, 0.35)) * 0.35; doctor.face({ eyes: "happy", mouth: "smile" });
  fx("star", 0.46, { p: () => kid2.arms[1].localToWorld(V(0.5, -0.5, 0.3)), size: 0.7 }); return [{ who: kid2, text: "Can't feel a thing!", at: 0.2, size: 46 }];
});
S(q("your dad cries") - 0.12, "clinic", "day", 42, F(dad, { d: 4.6, d1: 4.0, yaw: -0.25, dy: 0.1, ly: -0.6 }), (lt) => {
  sitOn(dad, REF.clinicChair, -0.1); dad.root.position.y += Math.abs(Math.sin(lt * 10)) * 0.08; pain(dad, "shoulderR", 1); arms(dad, [-1.3, 0, 0.85], [-0.5, 0, 0.15]); dad.neck.rotation.x = -0.22; dad.neck.rotation.z = Math.sin(lt * 7) * 0.08;
  dad.face({ eyes: "closed", mouth: "laugh", brows: "sad", tears: 1 }); return [{ who: dad, text: "WAAAAAH!", at: 0.02, size: 76 }];
});
// 9 — Jake
S(q("jake was 10") - 0.05, "street", "day", 38, F(jake, { d: 4.6, d1: 4.0, yaw: 0.28, dy: 0.15, ly: -0.55 }), (lt) => {
  put(jake, "street", -9, 0.3, 2.4, 0.1, K); idle(jake, lt, 1.4); jake.face({ eyes: "open", mouth: "smile" }); show("bike", -11.2, 0.3, 1.6, -0.35); jake.arms[1].rotation.set(-2.6, 0, 0.25 + Math.sin(lt * 14) * 0.2);
});
S(q("nobody ever screamed") - 0.15, "street", "day", 48, C("street", [-5.4, 8.0, 14], [-9, 2.2, 1.5], [-4.6, 10.5, 19], [-9, 3.0, 1.0]), (lt) => {
  put(jake, "street", -9, 0.3, 2.4, 0.35, K); idle(jake, lt); jake.face({ eyes: "sad", mouth: "flat" }); jake.neck.rotation.x = 0.12; show("bike", -11.2, 0.3, 1.6, -0.35); return [{ who: jake, text: "Hello...?", at: 0.35, size: 50 }];
});
S(q("he fell off his bike") - 0.08, "street", "day", 46, C("street", [-4.6, 3.8, 18.0], [-9.4, 2.5, 7.4], [-3.0, 3.4, 18.2], [-3.8, 1.7, 8.0]), (lt) => {
  const f = seg(lt, 0.26, 0.34), x = -11.6 + Math.min(lt, 0.3) * 9 + eout(seg(lt, 0.3, 0.5)) * 1.0; const b = show("bike", x, 0.03 + 0.1 * f, 7.4, 0); b.rotation.x = f * 1.45;
  put(jake, "street", x - 0.5 + f * 3.0, 0.52 + Math.sin(f * PI) * 0.9 + f * 0.05, 7.4 + f * 1.0, PI / 2, K); jake.root.rotation.x = f * 1.42;
  if (f > 0) { arms(jake, [-2.7, 0, -0.4], [-2.7, 0, 0.4]); jake.neck.rotation.x = -0.7 * f; jake.legs[0].rotation.x = 0.3; } else { arms(jake, [-1.0, 0, 0], [-1.0, 0, 0]); jake.legs[0].rotation.x = -0.9 + Math.sin(lt * 14) * 0.35; jake.legs[1].rotation.x = -0.9 - Math.sin(lt * 14) * 0.35; }
  jake.face({ eyes: "wide", mouth: f > 0 ? "o" : "grin", brows: "up" }); const p = () => headC(jake).add(V(-0.8, -0.7, 0.6)); fx("star", 0.58, { p, size: 1.7 }); fx("dust", 0.58, { p });
}, { shake: 0.6, chk: 0.7 });
S(q("and felt nothing") - 0.05, "street", "day", 40, F(jake, { d: 4.4, d1: 3.8, yaw: -0.25, dy: 0.35, ly: -0.5 }), (lt) => {
  sitFloor(jake, "street", -6.4, 8.0, 0.1, K, 0.04); show("bike", -9.0, 0.13, 7.0, 0.5).rotation.x = 1.45; arms(jake, [-0.5, 0, -0.2], [-1.75, 0, 0.15]); jake.neck.rotation.set(0.1, 0.12, 0); jake.face({ eyes: "open", mouth: "flat", brows: "up", look: lt < 0.45 ? [0.7, 0.4] : [0, 0] });
  return [{ who: jake, text: "...nothing.", at: 0.35, size: 52 }];
});
// 13 — did you feel that?
const HX = -9.6;
const momTalk = (lt, f, o = {}) => { put(mom, "house", HX, 0, o.z ?? -3.6, o.ry ?? 0); idle(mom, lt, 0.7); armsBack(mom); mom.neck.rotation.x = 0.12; mom.face(f); };
S(q("he asked his mom") - 0.05, "house", "day", 46, OTS(jake, mom, { back: 3.0, back1: 2.6, side: 1.5, up: 1.1, ly: -0.9 }), (lt) => {
  momTalk(lt, { eyes: "open", mouth: "smile" }); put(jake, "house", HX, 0, 0.6, PI, K); idle(jake, lt); jake.neck.rotation.x = -0.2; jake.arms[1].rotation.set(-1.5, 0, 0.2);
  return [{ who: jake, text: "Did you feel that?", at: 0.55, size: 50, low: 1 }];
});
S(q("she just smiled") - 0.05, "house", "day", 38, F(mom, { d: 3.5, d1: 2.9, yaw: 0.14, dy: 0.05, ly: -0.15 }), (lt) => { momTalk(lt, { eyes: "happy", mouth: "smile", blush: true }); });
S(q("feel what sweetie") - 0.12, "house", "day", 42, F(mom, { d: 4.2, d1: 3.8, yaw: -0.3, dy: 0.05, ly: -0.5 }), (lt) => { momTalk(lt, {}); talk(mom, lt, { eyes: "open", mouth: "smile" }, "talk"); mom.neck.rotation.z = 0.1; return [{ who: mom, text: "Feel what, sweetie?", at: 0.03, size: 50 }]; });
S(q("he bumped his head") - 0.05, "bath", "day", 44, C("bath", [-1.6, 4.8, 8.6], [-7.6, 3.4, 2.2], [-2.0, 4.6, 8.0], [-7.6, 3.4, 1.9]), (lt) => {
  const u = seg(lt, 0, 0.5), b = seg(lt, 0.52, 0.3); put(jake, "bath", -8, 0, lerp(5.2, 1.75, u) + Math.sin(b * PI / 2) * 0.55, PI, K); if (u < 1) walk(jake, lt, 1.5); jake.root.rotation.x = u < 1 ? 0.12 : -0.22 * Math.sin(b * PI);
  jake.neck.rotation.x = u < 1 ? 0.25 : -0.2; jake.face({ eyes: b > 0 ? "wide" : "open", mouth: b > 0 ? "o" : "flat" }); fx("star", 0.5, { p: () => headC(jake).add(V(0.35, 0.2, -0.65)), size: 1.3 });
  return [{ who: jake, text: "BONK!", at: 0.5, size: 76 }];
}, { shake: 0.5, chk: 0.62 });
S(q("she smiled he dropped") - 0.05, "bath", "day", 36, F(mom, { d: 3.2, d1: 2.7, yaw: 0.12, dy: 0.05, ly: -0.1 }), (lt) => { put(mom, "bath", 2.8, 0, 3.4, 0.05); idle(mom, lt, 0.4); armsBack(mom); const tw = lt > 0.28 && lt < 0.46; mom.face({ eyes: tw ? "squint" : "happy", mouth: "smile", brows: tw ? "sad" : "none" }); fx("sweat", 0.2, { p: () => headC(mom) }); });
S(q("he dropped a bowling") - 0.08, "house", "day", 42, C("house", [-4.2, 4.4, 11.0], [-9.3, 2.6, 4.8], [-4.8, 3.0, 11.0], [-9.2, 1.7, 5.2]), (lt) => {
  put(jake, "house", -9.4, 0, 4.6, 0.35, K); idle(jake, lt, 0.5); arms(jake, [-1.2, 0, 0.3], [-1.2, 0, -0.3]); const f = seg(lt, 0.42, 0.42), im = 0.84; const a = jake.root.rotation.y; const y0 = 3.05, y1 = 1.05; const bx = -9.4 + Math.sin(a) * 1.55, bz = 4.6 + Math.cos(a) * 1.55, r = seg(lt, im, 0.5);
  show("ball", lerp(bx, bx - 0.55, f) + 0.7 * r, lt < im ? lerp(y0, y1, f * f) : Math.max(0.72, y1 + 0.5 * Math.sin(r * PI) - 0.33 * r), lerp(bz, bz - 0.5, f) + r * 0.7).rotation.x = lt * 3; jake.legs[1].rotation.x = -0.14;
  jake.face({ eyes: "open", mouth: "flat", look: [0, 0.8] }); jake.neck.rotation.x = 0.35; fx("star", im, { p: () => jake.legs[1].localToWorld(V(0, -1.7, 0.6)), size: 1.7 });
}, { shake: 0.84, chk: 0.62 });
S(q("she smiled and quickly") - 0.05, "house", "day", 36, F(mom, { d: 3.0, d1: 2.6, yaw: -0.1, dy: 0.05, ly: -0.1 }), (lt) => { put(mom, "house", HX, 0, -2.4, 0); armsBack(mom); mom.neck.rotation.z = Math.sin(lt * 40) * 0.02; mom.face({ eyes: "wide", mouth: "grin", brows: "sad" }); fx("sweat", 0, { p: () => headC(mom) }); });
S(q("quickly left the room") - 0.15, "house", "day", 58, C("house", [-4.6, 5.8, 9.2], [-10.4, 3.0, 4.2], [-4.8, 5.6, 9.2], [-11.0, 3.0, 4.6]), (lt) => {
  const p = lt * 9; put(mom, "house", -8.6 - lt * 3.1, Math.abs(Math.sin(p / 2)) * 0.18, 4.4 + lt * 0.8, -PI / 2 + 0.25); walk(mom, lt, 1.2); mom.root.rotation.z = Math.sin(p) * 0.13; mom.legs[1].rotation.x *= 0.35; mom.face({ eyes: "closed", mouth: "wobble", brows: "sad" });
  return [{ who: mom, text: "Be right back!", at: 0.1, size: 48 }];
});
// 20 — he believes she doesn't love him
const onBed = (lt) => { put(jake, "bed", -1.75, REF.mattress + 0.87 + 0.42 - 2 * K, -2.0, PI / 2 - 0.5, K); jake.legs[0].rotation.x = jake.legs[1].rotation.x = -PI / 2; arms(jake, [-0.55, 0, 0.12], [-0.55, 0, -0.12]); jake.neck.rotation.x = 0.28; };
S(q("so jake believed") - 0.05, "bed", "day", 40, F(jake, { d: 4.4, d1: 3.4, yaw: 0.2, dy: 0.0, ly: -0.3 }), (lt) => { onBed(lt); jake.neck.rotation.y = Math.sin(lt) * 0.06; jake.face({ eyes: "sad", mouth: "frown", tears: seg(lt, 0.7, 1) * 0.5 }); });
S(q("his mom didn't love") - 0.08, "bed", "day", 46, C("bed", [5.4, 7.6, 5.4], [-1.9, 5.0, -2.1], [6.2, 8.6, 6.4], [-1.9, 5.0, -2.1]), (lt) => { onBed(lt); jake.neck.rotation.x = 0.45; jake.face({ eyes: "closed", mouth: "frown", tears: 0.9 }); return [{ who: jake, text: "She doesn't love me.", at: 0.1, size: 48 }]; });
// 22 — school
const seat = (ch, i, f, s = K) => { sitOn(ch, REF.studentChairs[i], PI, s); ch.arms[0].rotation.x = ch.arms[1].rotation.x = -1.1; ch.face(f); };
S(q("at school it got") - 0.08, "class", "day", 48, C("class", [4.6, 7.2, -7.2], [0.6, 3.0, 4.5], [3.6, 6.4, -5.8], [0.4, 3.0, 4.5]), (lt) => {
  seat(jake, 1, { eyes: "sad", mouth: "frown" }); jake.neck.rotation.x = 0.2; seat(kid3, 4, { eyes: "happy", mouth: "grin" }); seat(kid2, 2, { eyes: "open", mouth: "smile" }); seat(girl, 0, { eyes: "happy", mouth: "smile" });
});
S(q("tyler scraped his knee") - 0.08, "class", "day", 44, C("class", [6.4, 3.8, -2.6], [-3.4, 2.2, -4.2], [5.4, 3.2, -2.8], [-2.6, 1.7, -4.1]), (lt) => {
  const f = seg(lt, 0.12, 0.38); put(tyler, "class", -5 + Math.min(lt, 0.5) * 3.2, 0.05 + Math.sin(f * PI) * 0.35 + f * 0.42, -4.2, PI / 2 - 0.35, K); tyler.root.rotation.x = f * 1.35; arms(tyler, [-2.6, 0, -0.3], [-2.6, 0, 0.3]); tyler.neck.rotation.x = -0.7 * f; tyler.face({ eyes: "wide", mouth: "o", brows: "up" });
  const p = () => tyler.legs[1].localToWorld(V(0.3, -0.9, 0.6)); fx("star", 0.48, { p, size: 1.3 }); fx("dust", 0.48, { p }); return [{ who: tyler, text: "Whoops!", at: 0.05, size: 54 }];
}, { shake: 0.5, chk: 0.7 });
S(q("his mom called two") - 0.08, "class", "day", 40, F(tyler, { d: 4.2, d1: 3.7, yaw: -0.2, dy: 0.05, ly: -0.4 }), (lt) => {
  put(tyler, "class", -2.6, 0, -4.0, 0.1, K); idle(tyler, lt); tyler.extras.phone.visible = true; arms(tyler, [0, 0, -0.1], [-1.9, 0, -0.32]); tyler.face({ eyes: "happy", mouth: "grin" }); const v = Math.sin(lt * 60) * 0.03; tyler.arms[1].rotation.z += v;
  return [{ who: tyler, text: "📱 BABY, ARE YOU OK?!", at: 0.12, size: 46 }];
});
S(q("my mom feels everything") - 0.08, "class", "day", 40, F(tyler, { d: 3.9, d1: 3.4, yaw: 0.25, dy: 0, ly: -0.3 }), (lt) => { put(tyler, "class", -1.0, 0, -3.6, 0.05, K); idle(tyler, lt); talk(tyler, lt, { eyes: "squint", mouth: "smirk" }, "grin"); arms(tyler, [0, 0, -0.15], [-1.25, 0, -0.75]); return [{ who: tyler, text: "My mom feels EVERYTHING!", at: 0.05, size: 44 }]; });
S(q("who feels yours") - 0.08, "class", "day", 46, OTS(tyler, jake, { back: 2.6, back1: 2.2, side: -1.5, up: 1.2, ly: -0.5 }), (lt) => { put(tyler, "class", -4.2, 0, -4.5, 0.05, K); tyler.arms[1].rotation.set(-1.55, 0, -0.1); put(jake, "class", -4.0, 0, -0.9, PI + 0.05, K); idle(jake, lt); jake.neck.rotation.x = 0.12; jake.face({ eyes: "sad", mouth: "flat" }); seat(kid3, 3, { eyes: "open", mouth: "smirk" }); return [{ who: tyler, text: "Who feels YOURS?", at: 0.05, size: 50 }]; });
S(q("everybody laughed") - 0.05, "class", "day", 48, C("class", [-4, 5.0, 6.8], [-4, 2.9, -4], [-4, 4.8, 5.6], [-4, 2.9, -4]), (lt) => {
  const b = Math.abs(Math.sin(lt * 9)) * 0.14; [[kid2, -5.4, -4.4, 0.25, [-1.5, 0, 0.1]], [kid3, -2.6, -4.4, -0.25, [-1.5, 0, -0.1]], [girl, -4, -2.3, 0, [-2.6, 0, 0.3]]].forEach(([ch, x, z, ry, a], i) => { put(ch, "class", x, i === 1 ? 0.14 - b : b, z, ry, K); ch.face({ eyes: "happy", mouth: "laugh", tears: i === 2 ? 0.3 : 0 }); ch.arms[1].rotation.set(...a); ch.arms[0].rotation.set(-0.5, 0, 0.2); ch.neck.rotation.x = -0.18; });
  return [{ who: kid2, text: "HAHAHA", at: 0.03, size: 70 }, { who: kid3, text: "LOL", at: 0.25, size: 64 }];
});
S(q("nobody loves jake") - 0.08, "class", "day", 38, F(jake, { d: 3.8, d1: 3.0, yaw: 0.1, dy: 0, ly: -0.2 }), (lt) => { put(jake, "class", 0.2, 0, -4.4, 0, K); idle(jake, lt, 0.5); jake.neck.rotation.x = 0.1; jake.face({ eyes: "sad", mouth: "wobble", tears: seg(lt, 0.1, 0.8) }); });
// 29 — the fight
const fight = (lt) => { put(jake, "house", HX, 0, 0.4, PI, K); put(mom, "house", HX, 0, -3.8, 0); armsBack(mom); mom.neck.rotation.x = 0.15; };
S(q("that evening jake") - 0.08, "house", "night", 48, C("house", [-4.9, 5.6, 7.2], [-9.2, 3.1, -1.6], [-5.2, 5.4, 6.2], [-9.2, 3.1, -1.6]), (lt) => { fight(lt); arms(jake, [0.35, 0, -0.35], [0.35, 0, 0.35]); jake.neck.rotation.x = -0.25; jake.root.rotation.x = 0.1; jake.face({ eyes: "squint", mouth: "laugh", brows: "angry", tears: 0.6 }); mom.face({ eyes: "wide", mouth: "o", brows: "sad" }); return [{ who: jake, text: "MOM!!!", at: 0.5, size: 74 }]; });
S(q("you never feel anything") - 0.08, "house", "night", 40, F(jake, { d: 3.9, d1: 3.3, yaw: 0.22, dy: 0.1, ly: -0.25 }), (lt) => { fight(lt); mom.root.visible = false; arms(jake, [-0.4, 0, -0.5], [-0.4 + Math.sin(lt * 12) * 0.15, 0, 0.5]); jake.neck.rotation.x = -0.1; talk(jake, lt, { eyes: "squint", mouth: "frown", brows: "angry", tears: 0.8 }, "laugh"); return [{ who: jake, text: "You NEVER feel anything!", at: 0.05, size: 46 }]; });
S(q("because you don't love me") + 0.25, "house", "night", 46, OTS(jake, mom, { back: 2.9, back1: 2.5, side: -1.5, up: 1.2, ly: -0.8 }), (lt) => { fight(lt); jake.neck.rotation.x = -0.2; arms(jake, [0.3, 0, -0.3], [0.3, 0, 0.3]); mom.face({ eyes: "wide", mouth: "flat", brows: "sad" }); return [{ who: jake, text: "You don't love me!", at: 0.05, size: 48, low: 1 }]; });
S(q("her smile shook") - 0.08, "house", "night", 34, F(mom, { d: 3.0, d1: 2.4, yaw: 0.08, dy: 0, ly: -0.05 }), (lt) => { fight(lt); const w = lt > 0.35; mom.neck.rotation.z = w ? Math.sin(lt * 34) * 0.018 : 0; mom.face({ eyes: "open", mouth: w && Math.sin(lt * 16) > -0.2 ? "wobble" : "smile", brows: "sad", tears: seg(lt, 0.4, 0.8) * 0.35, look: [0, 0.35] }); });
S(q("but she only said") - 0.08, "house", "night", 42, F(mom, { d: 4.4, d1: 4.0, yaw: -0.28, dy: 0.05, ly: -0.5 }), (lt) => { fight(lt); talk(mom, lt, { eyes: "happy", mouth: "smile", brows: "sad" }, "talk"); if (lt < 0.7) mom.face({ eyes: "closed", mouth: "smile", brows: "sad" }); return [{ who: mom, text: "Dinner is ready, sweetie.", at: 0.72, size: 46 }]; });
// 34 — the tree
S(q("jake was so angry") - 0.06, "yard", "evening", 42, F(jake, { d: 5.2, d1: 4.4, yaw: -0.2, dy: 0, ly: -0.6 }), (lt) => { put(jake, "yard", -3.4 + lt * 0.9, 0, -6.4 + lt * 2.6, 0.32, K); walk(jake, lt, 1.5); jake.root.rotation.x = 0.1; jake.neck.rotation.x = 0.05; jake.face({ eyes: "squint", mouth: "frown", brows: "angry", tears: 0.6 }); });
S(q("he climbed the big") - 0.06, "yard", "evening", 48, C("yard", [-2.6, 1.8, 7.4], [4.2, 4.6, -3.4], [-3.0, 1.6, 7.8], [4.0, 7.4, -3.4]), (lt) => {
  const p = lt * 9; put(jake, "yard", 4.75, 1.0 + lt * 3.0, -1.95, PI, K); arms(jake, [-2.35 - Math.sin(p) * 0.5, 0, -0.1], [-2.35 + Math.sin(p) * 0.5, 0, 0.1]); jake.legs[0].rotation.x = -0.45 + Math.sin(p) * 0.4; jake.legs[1].rotation.x = -0.45 - Math.sin(p) * 0.4; jake.neck.rotation.x = -0.35; jake.face({ eyes: "squint", mouth: "flat", brows: "angry" });
});
S(q("the branch broke") - 0.12, "yard", "evening", 46, C("yard", [-2.2, 9.2, 5.4], [1.0, 8.6, -4], [-2.6, 8.8, 5.6], [0.8, 8.0, -4]), (lt) => {
  const c0 = seg(lt, 0.36, 0.12), f = seg(lt, 0.5, 0.45); REF.branch.rotation.z = 0.16 * c0 + f * 0.9; REF.branch.position.y = 7.6 - f * f * 5; REF.branch.position.x = -0.8 - f * 0.6;
  put(jake, "yard", 0.9, 7.98 + 0.4 - 2 * K - c0 * 0.35 - f * f * 6.5, -4, 0, K); jake.legs[0].rotation.x = jake.legs[1].rotation.x = -PI / 2 * (1 - f * 0.6); arms(jake, c0 ? [-2.7, 0, -0.6] : [-0.2, 0, -0.35], c0 ? [-2.7, 0, 0.6] : [-0.2, 0, 0.35]); jake.root.rotation.z = -f * 0.4; jake.face(c0 ? { eyes: "wide", mouth: "laugh", brows: "up" } : { eyes: "sad", mouth: "frown" });
  fx("star", 0.36, { p: () => V(703.6, 7.9, -4), size: 1.4 }); return [{ who: jake, text: "CRACK!", at: 0.36, size: 80 }];
}, { shake: 0.38, chk: 0.55 });
S(q("he hit the ground hard") - 0.06, "yard", "evening", 48, C("yard", [-5.2, 3.6, 10.5], [0.6, 2.2, -2.4], [-4.4, 2.8, 9.0], [0.6, 1.3, -2.4]), (lt) => {
  const f = seg(lt, 0, 0.3), y = lerp(8, 0.52, f * f); put(jake, "yard", -1.0, y + (lt > 0.3 ? Math.abs(Math.sin(seg(lt, 0.3, 0.35) * PI)) * 0.35 : 0), -2.4, PI / 2 - 0.7, K); jake.root.rotation.x = 1.42; arms(jake, [-2.3, 0, -0.6], [-2.7, 0, 0.5]); jake.neck.rotation.x = -0.5; jake.face({ eyes: lt > 0.3 ? "closed" : "wide", mouth: lt > 0.3 ? "wobble" : "o", brows: "up" });
  REF.branch.rotation.z = 0.06; REF.branch.position.set(-1.6, 0.55, 2.6 - 3); const p = () => V(700.2, 0.5, -1.2); fx("star", 0.3, { p, size: 2.3 }); fx("dust", 0.3, { p });
}, { shake: 0.31, chk: 0.4 });
S(q("and his arm felt") - 0.08, "yard", "evening", 44, F(jake, { d: 4.8, d1: 4.2, yaw: 0.05, dy: 0.45, ly: -0.1 }), (lt) => {
  sitFloor(jake, "yard", -1.4, -3.0, 0, K); arms(jake, [-0.35, 0, -0.3], [-1.9, 0, 0.2 + Math.sin(lt * 10) * 0.1]); jake.neck.rotation.set(0.05, 0.15, 0); jake.face({ eyes: "wide", mouth: "flat", brows: "up", look: [0.8, 0.1] }); REF.branch.rotation.z = 0.06; REF.branch.position.set(-1.0, 0.55, -2);
  const r = seg(lt, 0.5, 0.3) * (0.75 + 0.25 * Math.sin(lt * 18)); const m = REF.yardWin[1]; m.emissive.set("#ffc860").lerp(new THREE.Color("#ff2010"), r); m.emissiveIntensity = 0.9 + r; // easter egg: the kitchen window glows red
  return [{ who: jake, text: "Not even a scratch...", at: 0.7, size: 46 }];
});
// 38 — the night
S(q("that night jake heard") - 0.08, "bed", "night", 44, F(jake, { d: 5.0, d1: 4.3, yaw: 0.5, dy: 0.7, ly: -0.35 }), (lt) => {
  const u = eio(seg(lt, 0.3, 0.7)); put(jake, "bed", -4, REF.mattress + 0.47 * K - 2 * K, -5.6, 0, K); jake.legs[0].rotation.x = jake.legs[1].rotation.x = -PI / 2; jake.face({ eyes: u > 0.5 ? "wide" : "closed", mouth: u > 0.5 ? "o" : "flat" }); jake.neck.rotation.set(lerp(0.35, 0, u), 0.4 * u, 0); return [{ who: jake, text: "*someone's crying...*", at: 0.65, size: 44 }];
});
S(q("the bathroom door") - 0.08, "bath", "night", 48, C("bath", [4.6, 5.2, 10.0], [-0.4, 3.8, -0.5], [3.4, 5.0, 9.0], [-0.6, 3.8, -0.8]), (lt) => { REF.bathDoor.rotation.y = -0.55; put(jake, "bath", 2.4 - lt * 0.9, 0, 6.6 - lt * 1.5, PI + 0.5, K); walk(jake, lt, 0.6); jake.face({ eyes: "wide", mouth: "o" }); });
const momFloor = (lt, o = {}) => { sitFloor(momN, "bath", -0.2, -6.3, 0.12); pain(momN, "armR", o.k ?? 1); momN.arms[1].rotation.set(-0.72, 0, 0.12); const sh = Math.sin(lt * 26) * 0.02; momN.neck.rotation.set(0.12 + Math.sin(lt * 3) * 0.05, 0, sh); momN.extras.towel.visible = o.towel !== false; momN.arms[0].rotation.set(o.towel === false ? -0.72 : -1.95, 0, o.towel === false ? -0.1 : 0.42); momN.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.75 + 0.25 * Math.sin(lt * 5) }); if (!o.door) REF.bathDoor.rotation.y = 0; show("nbClosed", 2.1, 0.12, -3.9, -0.2); };
const jakeDoor = (lt, f) => { put(jake, "bath", -0.3, 0, 0.5, PI, K); jake.face(f); };
S(q("his mom was sitting") - 0.1, "bath", "night", 48, C("bath", [1.2, 4.9, 4.4], [-0.3, 2.4, -5.4], [0.8, 4.7, 3.2], [-0.3, 2.3, -5.6]), (lt) => { momFloor(lt, { door: 1 }); jakeDoor(lt, { eyes: "wide", mouth: "o" }); jake.root.position.x -= 0.9; });
S(q("biting a towel") - 0.06, "bath", "night", 40, F(momN, { d: 4.2, d1: 3.6, yaw: 0.28, dy: 0.1, ly: -0.35, k: 1.25 }), (lt) => { momFloor(lt); });
S(q("so nobody could hear") - 0.06, "bath", "night", 50, C("bath", [-5.2, 7.2, -0.9], [-0.2, 1.8, -5.8], [-5.4, 8.0, -0.7], [-0.2, 1.8, -5.8]), (lt) => { momFloor(lt); return [{ who: momN, text: "mmmph...", at: 0.1, size: 48 }]; });
S(q("her sleeve was rolled") - 0.06, "bath", "night", 44, C("bath", [3.4, 4.8, -0.5], [0.8, 2.0, -5.6], [2.9, 4.4, -1.0], [0.9, 1.9, -5.6]), (lt) => { momFloor(lt, { k: 0.75 }); });
S(q("her whole arm was") - 0.06, "bath", "night", 42, F(momN, { d: 4.6, d1: 4.1, yaw: 0.3, dy: 0.3, ly: -0.6, k: 1.25 }), (lt) => { const u = eio(seg(lt, 0, 0.5)); momFloor(lt, { towel: false }); momN.arms[1].rotation.set(lerp(-0.72, -1.45, u), 0, lerp(0.12, -0.35, u)); momN.neck.rotation.y = 0.25 * u; momN.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 1, look: [0.8, 0.6] }); });
S(q("and next to her was") + 0.1, "bath", "night", 36, C("bath", [2.7, 6.2, -0.7], [1.8, 0.4, -4.3], [2.3, 5.0, -1.7], [2.0, 0.3, -4.1]), (lt) => { momFloor(lt); });
// 45 — flashbacks: what really happened behind the smiles
const FB = (lt, ch) => { fx("flash", 0); };
S(q("the bike the door") - 0.06, "house", "day", 42, F(momN, { d: 4.4, d1: 3.9, yaw: 0.2, dy: 0.05, ly: -0.6 }), (lt) => { FB(); put(momN, "house", 4.9, 0, -5.8, 0.2); pain(momN, "armR", 1); arms(momN, [-1.25, 0, 0.75], [-0.75, 0, -0.45]); momN.neck.rotation.x = 0.1; momN.root.rotation.z = Math.sin(lt * 30) * 0.012; momN.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.6 }); return [{ who: momN, text: "ow ow ow...", at: 0, size: 50 }]; });
S(q("the door the bowling") - 0.06, "bath", "day", 42, F(mom, { d: 4.2, d1: 3.7, yaw: -0.2, dy: 0.05, ly: -0.4 }), (lt) => { FB(); put(mom, "bath", 2.6, 0, 3.2, 0.05); pain(mom, "head", 1); arms(mom, [-2.55, 0, 0.35], [-2.55, 0, -0.35]); mom.neck.rotation.x = 0.18; mom.root.rotation.z = Math.sin(lt * 30) * 0.012; mom.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.6 }); return [{ who: mom, text: "ouch...", at: 0, size: 50 }]; });
S(q("the bowling ball every") - 0.06, "bath", "day", 46, F(mom, { d: 5.4, d1: 4.8, yaw: 0.25, dy: -0.1, ly: -1.2 }), (lt) => { FB(); put(mom, "bath", 2.6, Math.abs(Math.sin(lt * 9)) * 0.35, 2.6, 0.05); pain(mom, "footR", 1); mom.legs[1].rotation.x = -1.2; arms(mom, [-1.0, 0, 0.5], [-1.0, 0, -0.1]); mom.neck.rotation.x = 0.05; mom.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 0.8 }); return [{ who: mom, text: "MMMMPH!!", at: 0, size: 56 }]; });
const bookCam = (x0, z0, y0, y1, x1 = x0, z1 = z0) => C("bath", [x0, y0, -5.1 + z0 + 1.0], [x0, 0.2, -5.3 + z0], [x1, y1, -5.1 + z1 + 0.8], [x1, 0.2, -5.3 + z1]);
S(q("every time he ever") - 0.05, "bath", "night", 40, bookCam(0.88, 0, 4.4, 3.9), (lt) => { show("nbOpen", 0, 0.05, -4.8, 0).userData.set("list"); });
S(q("since the day he") - 0.05, "bath", "night", 42, bookCam(0.88, 0, 4.9, 4.5), (lt) => { show("nbOpen", 0, 0.05, -4.8, 0).userData.set("first"); });
S(q("on the last page") - 0.05, "bath", "night", 40, F(jake, { d: 4.2, d1: 3.5, yaw: 0.18, dy: 0.1, ly: -0.55 }), (lt) => { put(jake, "bath", -0.3, 0, 1.6, 0.1, K); REF.bathDoor.rotation.y = -1.35; jake.extras.book.visible = true; arms(jake, [-0.95, 0, 0.18], [-0.95, 0, -0.18]); jake.neck.rotation.x = 0.3; jake.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: seg(lt, 0.3, 1) * 0.7, look: [0, 0.8] }); });
S(q("never tell him") - 0.1, "bath", "night", 40, bookCam(0.88, 0.02, 5.3, 4.8), (lt) => { show("nbOpen", 0, 0.05, -4.8, 0).userData.set("last"); });
S(q("a kid should run") - 0.03, "street", "day", 48, C("street", [-3.4, 4.2, 15.4], [-5.6, 2.9, 2.0], [0.6, 4.0, 15.4], [-1.2, 2.9, 2.0]), (lt) => {
  FB(); put(jake, "street", -4.4 + lt * 3.0, 0.3, 3.0, PI / 2 - 0.45, K); walk(jake, lt, 1.6); arms(jake, [-2.7 + Math.sin(lt * 9) * 0.2, 0, -0.45], [-2.7 - Math.sin(lt * 9) * 0.2, 0, 0.45]); jake.face({ eyes: "happy", mouth: "laugh", blush: true });
  put(mom, "street", -7.6 + lt * 2.5, 0.3, 0.6, 0.35); idle(mom, lt); pain(mom, "kneeR", 0.9); arms(mom, [-0.35, 0, -0.1], [-0.35, 0, 0.1]); mom.face({ eyes: "happy", mouth: "smile", tears: 0.35 }); mom.neck.rotation.y = 0.45;
  return [{ who: jake, text: "WOOHOO!", at: 0.1, size: 60 }];
});
// 52 — the hug
S(q("jake didn't say") - 0.06, "bath", "night", 38, F(jake, { d: 3.5, d1: 2.9, yaw: 0.12, dy: 0, ly: -0.15 }), (lt) => { put(jake, "bath", -0.3, 0, 1.6, 0.1, K); jake.neck.rotation.x = 0.08; jake.face({ eyes: "sad", mouth: "wobble", brows: "sad", tears: 1 }); });
S(q("he just hugged her") - 0.06, "bath", "night", 46, C("bath", [-3.0, 5.0, 0.0], [0.7, 2.2, -5.9], [-2.6, 4.7, -0.6], [0.8, 2.2, -5.9]), (lt) => {
  momFloor(lt, { towel: false }); momN.arms[0].rotation.set(-0.5, 0, -0.1); const u = eio(seg(lt, 0, 0.45)); momN.arms[1].rotation.set(-1.1, 0, 0.35 * u); momN.neck.rotation.set(0.1, 0.35 * u, -0.1 * u); momN.face({ eyes: lt > 0.5 ? "closed" : "wide", mouth: lt > 0.5 ? "smile" : "o", brows: "sad", tears: 1 });
  put(jake, "bath", lerp(3.4, 1.62, u), 0.45 * K - 2 * K, -5.55, -PI / 2 - 0.25, K); jake.legs[0].rotation.x = jake.legs[1].rotation.x = PI / 2; arms(jake, [lerp(-0.5, -1.45, u), 0, 0.25], [lerp(-0.5, -1.45, u), 0, -0.25]); jake.neck.rotation.set(-0.1, 0.2, 0); jake.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 1 });
});
// 54 — the morning after
const stove = () => { show("burner", -1.5, 3.98, -9.2); show("pan", 0.5, 4.12, -9.4); };
S(q("the next morning his") - 0.06, "house", "morning", 46, C("house", [-7.2, 5.8, -0.6], [-1.5, 3.6, -7.4], [-6.6, 5.6, -1.2], [-1.4, 3.6, -7.4]), (lt) => { stove(); put(mom, "house", -0.7, 0, -6.7, PI + 0.25); idle(mom, lt); arms(mom, [-0.5, 0, -0.1], [-1.75 + Math.sin(lt * 6) * 0.08, 0, 0.1]); mom.neck.rotation.set(0.12, 0.45, 0); mom.face({ eyes: "happy", mouth: "smile" }); });
S(q("burned her hand on") - 0.08, "house", "morning", 38, C("house", [-5.6, 6.6, -6.4], [-0.9, 4.1, -8.8], [-5.0, 6.2, -6.8], [-1.0, 4.1, -8.9]), (lt) => { stove(); put(mom, "house", 0.0, 0, -7.3, PI); const u = eio(seg(lt, 0.1, 0.3)); arms(mom, [-0.1, 0, 0], [lerp(-1.95, -1.62, u) - eout(seg(lt, 0.55, 0.15)) * 0.7, 0, 0.0]); mom.neck.rotation.x = 0.2; mom.face({ eyes: "wide", mouth: "o", brows: "up" }); fx("star", 0.45, { p: () => V(298.5, 4.3, -9.1), size: 1.3 }); }, { shake: 0.46, chk: 0.5 });
const momBurn = () => { stove(); put(mom, "house", -1.4, 0, -6.4, -2.0); };
S(q("she waited for the pain") - 0.06, "house", "morning", 40, F(mom, { d: 3.6, d1: 3.1, yaw: 0.45, dy: 0.05, ly: -0.25, k: 1.3 }), (lt) => { momBurn(); arms(mom, [-1.3, 0, 0.6], [-1.5, 0, -0.35]); mom.neck.rotation.set(0.1, 0, Math.sin(lt * 30) * 0.015); mom.face({ eyes: "closed", mouth: "wobble", brows: "sad" }); });
S(q("but she felt nothing") - 0.06, "house", "morning", 40, F(mom, { d: 3.6, d1: 3.0, yaw: 0.35, dy: 0.05, ly: -0.25, k: 1.3 }), (lt) => { momBurn(); arms(mom, [-0.2, 0, 0], [-2.05, 0, 0.32 + Math.sin(lt * 7) * 0.12]); mom.neck.rotation.set(0, 0.1, 0); mom.face({ eyes: "wide", mouth: "o", brows: "up", look: [0.7, 0] }); return [{ who: mom, text: "...?", at: 0.2, size: 64 }]; });
const jakeEnd = () => { put(jake, "house", -6.4, 0, -4.6, 0, K); jake.root.rotation.y = Math.atan2(5.0, -1.8); };
const toJake = Math.atan2(-5.0, 1.8);
S(q("she slowly turned") - 0.06, "house", "morning", 46, OTS(jake, mom, { back: 2.9, back1: 2.5, side: 1.5, up: 1.3, ly: -0.8 }), (lt) => { stove(); jakeEnd(); idle(jake, lt); armsBack(jake); put(mom, "house", -1.4, 0, -6.4, lerp(PI + 0.2, 2 * PI + toJake, eio(seg(lt, 0.1, 0.75)))); arms(mom, [0, 0, 0], [-0.9, 0, -0.2]); mom.face({ eyes: "wide", mouth: "o", brows: "sad" }); });
S(q("jake did you feel") - 0.06, "house", "morning", 38, F(mom, { d: 3.3, d1: 2.8, yaw: 0.12, dy: 0, ly: -0.2, k: 1.35 }), (lt) => { stove(); put(mom, "house", -1.4, 0, -6.4, toJake); idle(mom, lt, 0.4); talk(mom, lt, { eyes: "sad", mouth: "wobble", brows: "sad", tears: seg(lt, 0.1, 0.8) }, "talk"); return [{ who: mom, text: "Jake... did you feel that?", at: 0.35, size: 46 }]; });
S(q("he hid his glowing") - 0.08, "house", "morning", 44, (u) => ({ pos: V(lerp(286.6, 287.4, u), lerp(5.2, 4.8, u), lerp(0.2, -0.4, u)), look: V(294.8, lerp(3.1, 2.9, u), -5.3) }), (lt) => { stove(); jakeEnd(); arms(jake, [0.62, 0, 0.42], [0.72, 0, -0.5]); pain(jake, "handR", seg(lt, 0, 0.25)); jake.face({ eyes: "open", mouth: "smile" }); put(mom, "house", -1.4, 0, -6.4, toJake); mom.face({ eyes: "sad", mouth: "o", brows: "sad", tears: 0.8 }); fx("star", 0.35, { p: partP(jake, "handR"), size: 0.7 }); });
S(q("and he smiled") - 0.06, "house", "morning", 36, F(jake, { d: 3.2, d1: 2.7, yaw: -0.12, dy: 0, ly: -0.1 }), (lt) => { stove(); jakeEnd(); armsBack(jake); idle(jake, 0, 0); armsBack(jake); jake.face({ eyes: lt > 0.3 ? "happy" : "sad", mouth: "smile", tears: 0.8, blush: true }); });
S(q("feel what mom") - 0.08, "house", "morning", 50, C("house", [-7.1, 4.9, 2.8], [-7.1, 3.3, -5], [-7.1, 5.6, 5.6], [-7.1, 3.4, -5]), (lt) => {
  stove(); put(jake, "house", -6.3, 0, -4.4, -0.95, K); arms(jake, [0.55, 0, 0.3], [0.65, 0, -0.35]); pain(jake, "handR", 1); talk(jake, lt, { eyes: "happy", mouth: "smile", tears: 0.8, blush: true }, lt < 0.75 ? "talk" : "smile"); jake.neck.rotation.set(-0.14, 0, 0);
  put(mom, "house", -9.0, 0, -5.2, 0.75); idle(mom, lt, 0.5); arms(mom, [-1.0, 0, 0.5], [-1.0, 0, -0.5]); mom.neck.rotation.x = 0.18; mom.face({ eyes: "happy", mouth: "smile", brows: "sad", tears: 1, blush: true });
  return [{ who: jake, text: "Feel what, Mom?", at: 0.06, size: 54 }];
}, { chk: 0.7 });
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
  for (const ch of CH) { ch.reset(); ch.root.visible = false; ch.pains = []; }
  resetProps(sh.set); FXL.length = 0;
  plates.a = 0; plates.b = 0;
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
  if (sh.shake) { const k = Math.max(0, 1 - Math.abs(lt - sh.shake) / 0.3) * (lt >= sh.shake ? 1 : 0); camera.position.x += Math.sin(t * 90) * 0.14 * k; camera.position.y += Math.cos(t * 77) * 0.16 * k; }
  camera.lookAt(cm.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  key.target.updateMatrixWorld();
  if (sh.set === "bath") renderMirror();
  painLights(vis, t);
  composer.render();
  drawFX(vis, t, lt);
  let n = 0;
  for (const b of res) {
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = b.tv ? project(V(313.4, 7.4, 4)) : project(headC(b.who).add(V(0, 1.05 * b.who.scale, 0)));
    el.querySelector(".b").textContent = b.text; el.querySelector(".b").style.fontSize = (b.size || 44) + "px";
    const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
    const w = el.offsetWidth || 400, h = el.offsetHeight || 100;
    const tl2 = el.querySelector(".tail"); let y = p[1] - h - 30, below = false; if (y < 600 || b.low) { const q2 = project(headC(b.who).add(V(0, -0.72 * b.who.scale, 0))); y = Math.max(600, q2[1] + 26); below = true; }
    y = Math.min(y, 1700); const x = clamp(p[0] - w / 2, 30, 1050 - w); tl2.style.bottom = below ? "auto" : "-22px"; tl2.style.top = below ? "-22px" : "auto"; tl2.style.transform = below ? "rotate(180deg)" : "none";
    el.style.transform = `translate(${x}px, ${y}px) scale(${pop})`; el.style.opacity = k < 0 ? 0 : 1;
  }
  for (let j = n; j < BUBS.length; j++) BUBS[j].style.opacity = 0;
  caption(t);
}

window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
window.__renderAt = renderAt;
(async () => {
  await document.fonts.load("700 40px Montserrat"); await document.fonts.load("italic 700 40px Montserrat"); await buildSets();
  const H = SETS.house;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ map: tvRT.texture, toneMapped: false }));
  scr.position.copy(REF.tvScreenPos); scr.rotation.y = -Math.PI / 2; H.add(scr);
  mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(REF.mirrorW, REF.mirrorH), mirrorMat); mirrorMesh.position.set(-1.5, REF.mirrorY, REF.mirrorZ); SETS.bath.add(mirrorMesh);
  await document.fonts.ready;
  politician.reset(); idle(politician, 1); politician.face({ eyes: "happy", mouth: "grin" }); politician.arms[1].rotation.set(-1.6, 0, -0.2);
  { tvCam.position.set(0, 4.6, 9); tvCam.lookAt(0, 3.9, 0); tvCam.updateMatrixWorld(); const L = tvScene.userData.lower; L.quaternion.copy(tvCam.quaternion); L.position.copy(tvCam.position).add(new THREE.Vector3(0, -0.85, -4).applyQuaternion(tvCam.quaternion)); renderer.setRenderTarget(tvRT); renderer.render(tvScene, tvCam); renderer.setRenderTarget(null); }
  ready = true;
  window.__mids = SH.map((x, i) => x.t + (x.chk ?? 0.55) * ((SH[i + 1] ? SH[i + 1].t : DUR) - x.t)); window.__shots = SH.map((x) => x.t); window.__painReady = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
