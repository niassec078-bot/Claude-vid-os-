// EPISODE "STEPS LEFT" (EN) — complete furnished rooms, R6 avatars, limb collision.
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
const KEEP_CASE = new Set(["lily", "lily's", "i", "i'm"]);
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
// ---------------- characters ----------------
const SKIN = "#f2c8a0";
const heart = (g, w, h) => { g.fillStyle = "#ffffff"; g.beginPath(); const x = w / 2, y = 120; g.moveTo(x, y + 50); g.bezierCurveTo(x - 80, y, x - 50, y - 60, x, y - 22); g.bezierCurveTo(x + 50, y - 60, x + 80, y, x, y + 50); g.fill(); };
const moons = (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.85)"; for (const [x, y] of [[70, 70], [180, 110], [100, 190], [200, 210], [40, 150]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = "#b08ee8"; g.beginPath(); g.arc(x + 8, y - 6, 15, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.85)"; } };
const flannel = (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.16)"; for (let i = 0; i < 6; i++) { g.fillRect(i * 48, 0, 18, h); g.fillRect(0, i * 48, w, 18); } g.fillStyle = "rgba(255,255,255,0.10)"; for (let i = 0; i < 6; i++) g.fillRect(i * 48 + 26, 0, 5, h); g.fillStyle = "#e9e2d0"; g.beginPath(); g.moveTo(w / 2 - 36, 0); g.lineTo(w / 2, 60); g.lineTo(w / 2 + 36, 0); g.fill(); };
const lily = makeChar({ skin: SKIN, hair: "pigtails", hairColor: "#d9692b", bow: "#ffd23f", lashes: true, shirtColor: "#ff6fa8", sleeves: "short", pants: "#3a5a9a", shoes: "#ffffff", shirt: heart, seed: 21 });
const lilyPJ = makeChar({ skin: SKIN, hair: "pigtails", hairColor: "#d9692b", bow: "#ffd23f", lashes: true, shirtColor: "#c9a6ff", sleeves: "short", pants: "#c9a6ff", shoes: "#ffffff", shirt: moons, seed: 21 });
const dad = makeChar({ skin: "#e3b48c", hair: "short", hairColor: "#4a2e1a", shirtColor: "#3f7f5f", sleeves: "long", pants: "#3a4256", shoes: "#5a3a2a", shirt: flannel, seed: 22 });
const dadUp = makeChar({ skin: "#e3b48c", hair: "short", hairColor: "#4a2e1a", shirtColor: "#3f7f5f", sleeves: "short", pants: "#3a4256", shoes: "#5a3a2a", shirt: flannel, seed: 22 });
const kid1 = makeChar({ skin: "#e8b98e", hair: "short", hairColor: "#1d1d22", shirtColor: "#e0473c", sleeves: "short", pants: "#333a48", shoes: "#222", seed: 4,
  shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(58, 160, w - 116, 70); g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("COOL", w / 2, 116); } });
const kid2 = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#f3c623", sleeves: "short", pants: "#3a5a9a", shoes: "#333", seed: 8,
  shirt: (g, w, h) => { g.lineWidth = 8; g.strokeStyle = "#222"; g.fillStyle = "#222"; g.beginPath(); g.arc(w / 2, 130, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 - 18, 118, 7, 0, 7); g.arc(w / 2 + 18, 118, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, 136, 26, 0.2, Math.PI - 0.2); g.stroke(); } });
const kid3 = makeChar({ skin: "#8a5a3c", hair: "long", hairColor: "#111", lashes: true, shirtColor: "#46b45a", sleeves: "short", pants: "#2c2c35", shoes: "#fff", seed: 6,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.fillText("23", w / 2, 160); } });
const auntie = makeChar({ skin: "#d9a57c", hair: "long", hairColor: "#2b1a12", lashes: true, shirtColor: "#ff7a59", sleeves: "short", pants: "#34344f", shoes: "#5a3a2a", seed: 9,
  shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.2)"; for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 36, w, 9); } });
const boyHug = makeChar({ skin: "#f3d0b0", hair: "spiky", hairColor: "#f2bd4b", shirtColor: "#7a5cd6", sleeves: "short", pants: "#2c3e63", shoes: "#fff", seed: 13 });
const momB = makeChar({ skin: "#efc39b", hair: "long", hairColor: "#f2bd4b", lashes: true, shirtColor: "#4fb3a8", sleeves: "short", pants: "#3b4d6b", shoes: "#fff", seed: 14 });
const baby = makeChar({ skin: "#f7d6bd", hair: "short", hairColor: "#f2d27a", shirtColor: "#ffd1e0", sleeves: "short", pants: "#ffd1e0", shoes: "#ffffff", seed: 15 });
const uncle = makeChar({ skin: "#e3b48c", hair: "slick", hairColor: "#3b2a20", shirtColor: "#7c8a5a", sleeves: "short", pants: "#3a3a3a", shoes: "#2a2a2a", seed: 16,
  shirt: (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.18)"; for (let i = 0; i < 5; i++) g.fillRect(i * 56, 0, 22, h); g.fillStyle = "rgba(255,200,80,0.55)"; g.beginPath(); g.arc(90, 170, 14, 0, 7); g.arc(170, 120, 10, 0, 7); g.fill(); } });
const CH = [lily, lilyPJ, dad, dadUp, kid1, kid2, kid3, auntie, boyHug, momB, baby, uncle];
for (const ch of CH) scene.add(ch.root);
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
// the rule of this world: a glowing step-counter band on the right wrist
for (const ch of CH) {
  if (ch.o.sleeves !== "short") continue;
  const arm = ch.arms[0], g = new THREE.Group(); g.position.y = -1.08; arm.add(g);
  g.add(rbm(1.08, 0.36, 1.08, sm("#1b2030", { roughness: 0.35 }), 0.12));
  const mat = new THREE.MeshStandardMaterial({ color: "#06202c", emissive: "#38e1ff", emissiveIntensity: 1.8, roughness: 0.3 });
  for (const [x, z, ry] of [[0, 0.55, 0], [-0.55, 0, -Math.PI / 2], [0.55, 0, Math.PI / 2]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.22), mat); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); }
  ch.extras.band = g; ch.bandMat = mat;
}
// Lily's props: school bag, ball, birthday gift, party hat
{
  const bag = new THREE.Group(); lily.torso.add(bag); bag.position.set(0, 0.1, -0.85); lily.extras.bag = bag;
  bag.add(rbm(1.6, 1.9, 0.7, sm("#8e5bd6", { roughness: 0.6 }), 0.25));
  const p = rbm(1.1, 0.8, 0.2, sm("#6f43b5", { roughness: 0.6 }), 0.1); p.position.set(0, -0.4, -0.42); bag.add(p);
  for (const s of [-1, 1]) { const st = rbm(0.22, 1.9, 0.12, sm("#333", { roughness: 0.6 }), 0.05); st.position.set(s * 0.55, 0.2, 1.37); bag.add(st); }
  const ballT = cvTex(256, 128, (g, w, h) => { const cols = ["#ff4f4f", "#ffd23f", "#3fa9ff", "#ffffff", "#45d16a", "#ffffff"]; for (let i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.fillRect(i * w / 6, 0, w / 6 + 1, h); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 20), new THREE.MeshStandardMaterial({ map: ballT, roughness: 0.35 })); ball.castShadow = true; ball.position.set(0, -0.35, 1.35); lily.torso.add(ball); lily.extras.ball = ball;
  const gift = new THREE.Group(); gift.position.set(0, -0.45, 1.3); lily.torso.add(gift); lily.extras.gift = gift;
  gift.add(rbm(1.3, 1.0, 1.0, sm("#3fa9ff", { roughness: 0.4 }), 0.06));
  const rb = sm("#ffd23f", { roughness: 0.3 }); const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.04, 0.2), rb); gift.add(r1); const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.04, 1.04), rb); gift.add(r2);
  for (const s of [-1, 1]) { const bw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 16), rb); bw.position.set(s * 0.18, 0.6, 0); bw.rotation.y = Math.PI / 2; bw.rotation.x = s * 0.5; gift.add(bw); }
  const hat = new THREE.Group(); hat.position.set(0.15, 1.55, 0.05); hat.rotation.z = -0.18; lily.head.add(hat); lily.extras.hat = hat;
  const hatT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#ff4fa0"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe14f"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 37) % w, (i * 53) % h, 7, 0, 7); g.fill(); } });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 24), new THREE.MeshStandardMaterial({ map: hatT, roughness: 0.5 })); cone.position.y = 0.5; cone.castShadow = true; hat.add(cone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), sm("#ffffff")); pom.position.y = 1.02; hat.add(pom);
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
    "bedDouble", "lampRoundTable", "loungeChair", "bench", "loungeSofa", "cabinetTelevision", "televisionModern", "rugRectangle", "rugRound", "rugRounded", "lampRoundFloor", "pottedPlant", "plantSmall1", "plantSmall2", "bookcaseOpen", "bookcaseClosedWide", "coatRackStanding", "books",    "desk", "chairDesk", "chairModernCushion", "trashcan", "toilet", "bathtub", "bedSingle", "sideTableDrawers", "lampSquareTable", "bear", "rugDoormat", "laptop", "kitchenBlender"]);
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
      const mb = new THREE.Group(); mb.position.set(4.5, 0, 12.6); mb.visible = false; h.add(mb);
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
    REF.sofa = model(S, "loungeSofa", { w: 8.5, x: 6.2, z: 4, ry: Math.PI / 2, colors: { carpet: "#4f6fae" } });
    model(S, "cabinetTelevision", { w: 7, x: 13.8, z: 4, ry: -Math.PI / 2 });
    REF.tvModel = model(S, "televisionModern", { w: 6.4, x: 13.9, y: 2.7, z: 4, ry: -Math.PI / 2 });
    model(S, "lampRoundFloor", { h: 8, x: 13.6, z: 9.8 }); lamp(S, 12.6, 7.2, 9.2, "#ffcf8a", 130, 28, ["night"]);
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
    room(S, { cx: 0, cz: 0, w: 28, d: 24, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.6, trim: "#ffffff",      openings: [{ wall: "W", at: -6, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 1.5, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" }, { wall: "W", at: 9, w: 5, h: 4.6, y0: 4, kind: "window", outside: "school" },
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
    ceilingLight(S, -7, -4, 12); ceilingLight(S, 7, -4, 12); ceilingLight(S, -7, 6, 12); ceilingLight(S, 7, 6, 12);    for (const [x, col, t] of [[-11, "#ff8a80", "READ!"], [11, "#82b1ff", "MATH"]]) picture(S, x, 7.4, -11.95, 0, 3, 2.2, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 54px sans-serif"; g.textAlign = "center"; g.fillText(t, w / 2, h / 2 + 18); }, "#ffffff");
    picture(S, 0, 10.2, -11.95, 0, 1.4, 1.4, (g, w, h) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.strokeStyle = "#333"; g.lineWidth = 10; g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, 40); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 50, h / 2 + 20); g.stroke(); }, "#333");
  }
  // ================= SCHOOL GATE (outside) =================
  {
    const S = addSet("gate", 200);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: cvTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fe0"); gr.addColorStop(0.5, "#8fd0ff"); gr.addColorStop(1, "#8ef7ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    S.add(sky);
    const grassT = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#68be47"; g.fillRect(0, 0, w, h); let s = 5; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "#5db23f" : "#78cf55"; g.fillRect(r() * w, r() * h, 3, 7); } }, [60, 40]);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; S.add(grass);
    const walkT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#dcdcd6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9b9b2"; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [130, 3]);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(400, 0.3, 7), new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.8 })); sw.position.set(0, 0.15, 1.5); sw.receiveShadow = true; S.add(sw);
    const roadT = cvTex(512, 128, (g, w, h) => { g.fillStyle = "#4a4d55"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2d24b"; for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 24, h / 2 - 4, 72, 8); }, [40, 1]);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 14), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 12); road.receiveShadow = true; S.add(road);
    // school building
    const brick = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#c9c2b8"; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { g.fillStyle = (x * 7 + y * 3) % 5 ? "#c0563f" : "#b44a36"; g.fillRect(x * 32 + (y % 2) * 16 + 2, y * 16 + 2, 28, 12); } }, [12, 5]);
    const body = new THREE.Mesh(new THREE.BoxGeometry(60, 16, 10), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 })); body.position.set(0, 8, -24); body.castShadow = body.receiveShadow = true; S.add(body);
    const roof = rbm(62, 1.2, 12, sm("#5a6070"), 0.2); roof.position.set(0, 16.4, -24); S.add(roof);
    for (let i = 0; i < 10; i++) for (const y of [5, 11.5]) { const x = -27 + i * 6; if (Math.abs(x) < 4 && y < 8) continue; const wf = rbm(3.4, 3.4, 0.3, sm("#ffffff"), 0.05); wf.position.set(x, y, -18.9); S.add(wf); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), sm("#9fd3f5", { roughness: 0.1, metalness: 0.3 })); gl.position.set(x, y, -18.7); S.add(gl); const mu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.05), sm("#fff")); mu.position.set(x, y, -18.65); S.add(mu); }
    const door = rbm(6, 6.5, 0.4, sm("#2f6fe0"), 0.1); door.position.set(0, 3.25, -18.9); S.add(door);
    const dl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.4, 0.1), sm("#1d3f80")); dl.position.set(0, 3.25, -18.65); S.add(dl);
    const signT = cvTex(1024, 192, (g, w, h) => { g.fillStyle = "#1e4fa8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd84a"; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#fff"; g.font = "bold 92px 'Comic Sans MS', sans-serif"; g.textAlign = "center"; g.fillText("MAPLE SCHOOL", w / 2, 128); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.6 })); sign.position.set(0, 8.6, -18.8); S.add(sign);
    // fence + gate pillars + arch
    const fenceM = sm("#2f3438", { metalness: 0.4, roughness: 0.4 });
    for (let x = -60; x <= 60; x += 1.2) { if (Math.abs(x) < 4.8) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), fenceM); b.position.set(x, 1.6, -3.2); S.add(b); }
    for (const y of [0.6, 2.8]) for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(56, 0.18, 0.18), fenceM); r.position.set(s * 33, y, -3.2); S.add(r); }
    for (const s of [-1, 1]) { const p = rbm(1.6, 6, 1.6, new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 }), 0.08); p.position.set(s * 5, 3, -3.2); S.add(p); const cap = rbm(2, 0.4, 2, sm("#d8d2c8"), 0.08); cap.position.set(s * 5, 6.2, -3.2); S.add(cap);
      const gate = new THREE.Group(); gate.position.set(s * 4.1, 0, -3.2); gate.rotation.y = s * 1.1; S.add(gate); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.14), fenceM); b.position.set(-s * (0.3 + i * 0.55), 1.9, 0); gate.add(b); } for (const y of [0.5, 3.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.16), fenceM); r.position.set(-s * 1.9, y, 0); gate.add(r); } }
    const archT = cvTex(512, 96, (g, w, h) => { g.fillStyle = "#ffd84a"; g.fillRect(0, 0, w, h); g.fillStyle = "#1e4fa8"; g.font = "bold 62px sans-serif"; g.textAlign = "center"; g.fillText("SCHOOL", w / 2, 70); });
    const arch = new THREE.Mesh(new THREE.BoxGeometry(9, 1.5, 0.3), [sm("#ffd84a"), sm("#ffd84a"), sm("#ffd84a"), sm("#ffd84a"), new THREE.MeshStandardMaterial({ map: archT }), new THREE.MeshStandardMaterial({ map: archT })]); arch.position.set(0, 7.2, -3.2); S.add(arch);
    // path to the door, trees, lamp posts, bench, flag
    const path = new THREE.Mesh(new THREE.BoxGeometry(7, 0.08, 16), sm("#d8d2c4")); path.position.set(0, 0.04, -11); path.receiveShadow = true; S.add(path);
    for (const x of [-20, -12, 12, 20, 30, -30]) { const t = new THREE.Group(); t.position.set(x, 0, -8); S.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 10), sm("#7a5233")); tr.position.y = 2; tr.castShadow = true; t.add(tr); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + (k % 2) * 0.4, 1), sm(["#4caf50", "#43a047", "#66bb6a"][k % 3], { flatShading: true })); b.position.set(Math.sin(k * 2.1) * 1.2, 4.6 + (k % 2) * 1.2, Math.cos(k * 2.1) * 1.2); b.castShadow = true; t.add(b); } }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 14, 10), sm("#d8d8d8", { metalness: 0.6 })); pole.position.set(9, 7, -14); S.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: cvTex(128, 80, (g, w, h) => { g.fillStyle = "#1e4fa8"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.fill(); }) })); flag.position.set(10.5, 12.8, -14); S.add(flag);
    model(S, "bench", { w: 4, x: -9, z: -1.2, ry: 0 });
    const car = new THREE.Group(); car.position.set(-16, 0, 11); S.add(car);
    const cb = rbm(8, 1.8, 3.6, sm("#2f8fe0", { roughness: 0.3, metalness: 0.2 }), 0.5); cb.position.y = 1.5; car.add(cb);
    const ct = rbm(4.6, 1.5, 3.3, sm("#2f8fe0", { roughness: 0.3 }), 0.5); ct.position.set(-0.4, 2.9, 0); car.add(ct);
    const cw = rbm(4.3, 1.1, 3.36, sm("#2a3a4a", { roughness: 0.1, metalness: 0.5 }), 0.4); cw.position.set(-0.4, 3.0, 0); car.add(cw);
    for (const [x, z] of [[-2.6, 1.7], [2.6, 1.7], [-2.6, -1.7], [2.6, -1.7]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 20), sm("#1d1d1f")); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.75, z); car.add(wh); }
  }
  // ================= GRANDMA'S BEDROOM + HALLWAY =================
  {
    const S = addSet("gran", 500);
    const floorM = new THREE.MeshStandardMaterial({ map: planks("#b98a5e", "#a8774c", [4, 4]), roughness: 0.5 });
    const wallM = new THREE.MeshStandardMaterial({ map: paint("#e9d8f0", [1, 1], "dots"), roughness: 0.85 });
    const lowM = new THREE.MeshStandardMaterial({ map: planks("#9c6b45", "#8a5c3a", [3, 1]), roughness: 0.6 });
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: floorM, wall: wallM, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 4.5, w: 4.4, h: 4.4, y0: 4, kind: "window", curtains: "#c9a0dc" }, { wall: "S", at: 5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f4f1ea", open: -1.0 }] });
    REF.granBed = model(S, "bedDouble", { w: 7, x: -3.5, z: -4.2, ry: 0, colors: { carpet: "#c58fd8", carpetWhite: "#ffffff" } });
    REF.granBed.updateMatrixWorld(true); REF.granBedBox = new THREE.Box3().setFromObject(REF.granBed);
    REF.granMat = topAt(REF.granBed, 496.5, (REF.granBedBox.min.z + REF.granBedBox.max.z) / 2 + 1);
    { const qt = cvTex(256, 256, (g, w, h) => { g.fillStyle = "#c58fd8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#f3d27a" : "#f7c6d9"; g.fillRect(i * 64 + 6, j * 64 + 6, 52, 52); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(i * 64 + 32, j * 64 + 32, 9, 0, 7); g.fill(); } });
      const q = rbm(6.6, 0.5, 4.2, sm("#fff", { map: qt, roughness: 0.95 }), 0.2); q.position.set(-3.5, REF.granMat + 0.15, (REF.granBedBox.min.z + REF.granBedBox.max.z) / 2 + 0.6); S.add(q); }
    model(S, "sideTableDrawers", { h: 3, x: 1.8, z: -8 + 1.05 });
    model(S, "lampRoundTable", { h: 2.6, x: 1.8, y: 3, z: -8 + 1.0 });
    lamp(S, 1.6, 5.6, -5.4, "#ffc27a", 90, 24, ["night", "morning", "day"]);
    model(S, "bookcaseClosedWide", { h: 7.5, x: 8.9 - 1.05, z: -3.5, ry: -Math.PI / 2 });
    model(S, "loungeChair", { h: 4.6, x: 6.2, z: 3.8, ry: -2.3 });
    model(S, "rugRound", { w: 6.5, x: -1.5, z: 2.8, colors: { carpet: "#e8a0b4", carpetDarker: "#d98aa0" } });
    model(S, "pottedPlant", { h: 5, x: -7.8, z: 6.6 });
    picture(S, -8.95, 6.8, -1, Math.PI / 2, 2.4, 3, (g, w, h) => { g.fillStyle = "#fbe7c6"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f7f5f"; g.fillRect(70, 120, 60, 110); g.fillStyle = "#e3b48c"; g.fillRect(78, 70, 44, 44); g.fillStyle = "#4a2e1a"; g.fillRect(74, 60, 52, 16); g.fillStyle = "#ff6fa8"; g.fillRect(140, 160, 40, 70); g.fillStyle = "#f2c8a0"; g.fillRect(144, 126, 32, 32); }, "#c9a47a");
    picture(S, -3.5, 8.2, -7.95, 0, 4, 1.6, (g, w, h) => { g.fillStyle = "#fff8ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#b0507a"; g.font = "bold 46px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("Family = Love", w / 2, h / 2 + 16); }, "#c9a47a");
    ceilingLight(S, 0, 0, 12);
    // hallway behind the door
    const hFloor = new THREE.MeshStandardMaterial({ map: planks("#b98250", "#9c6a3a", [5, 2]), roughness: 0.45 });
    const hWall = new THREE.MeshStandardMaterial({ map: paint("#cfe3d8", [1, 1], "stripes"), roughness: 0.85 });
    room(S, { cx: 0, cz: 12.6, w: 18, d: 8, h: 12, floor: hFloor, wall: hWall, low: lowM, lowH: 3.4, trim: "#ffffff",
      openings: [{ wall: "N", at: 5, w: 3.8, h: 8, y0: 0, kind: "gap" }, { wall: "W", at: 12.6, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f4f1ea" }, { wall: "S", at: -2, w: 4, h: 4, y0: 4, kind: "window", curtains: "#cfe3d8" }] });
    model(S, "rugRectangle", { w: 10, x: 0, z: 12.6, ry: Math.PI / 2, colors: { carpet: "#5b8fd0", carpetDarker: "#4a7ab8" } });
    picture(S, -2, 6.6, 8.75, 0, 2.6, 2, (g, w, h) => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#4caf50"; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 80); g.lineTo(170, h); g.fill(); g.fillStyle = "#f2d24b"; g.beginPath(); g.arc(200, 50, 26, 0, 7); g.fill(); });
    model(S, "coatRackStanding", { h: 6.8, x: -7.6, z: 15 });
    const nl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.1), sm("#fff", { emissive: "#9fd8ff", emissiveIntensity: 1.5 })); nl.position.set(-6, 1.2, 16.55); S.add(nl);
    lamp(S, -6, 1.8, 15.6, "#9fd8ff", 25, 12, ["night"]);
    lamp(S, 5, 4.5, 7.2, "#ffc27a", 45, 10, ["night"]);
    // photo album (two open pages; page texture switched per shot)
    const alb = new THREE.Group(); S.add(alb); REF.album = alb;
    const cov = rbm(3.0, 0.12, 2.1, sm("#7a3b2a", { roughness: 0.5 }), 0.05); alb.add(cov);
    REF.pageL = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.95), new THREE.MeshStandardMaterial({ roughness: 0.9 })); REF.pageL.rotation.x = -Math.PI / 2; REF.pageL.position.set(-0.74, 0.075, 0); alb.add(REF.pageL);
    REF.pageR = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.95), new THREE.MeshStandardMaterial({ roughness: 0.9 })); REF.pageR.rotation.x = -Math.PI / 2; REF.pageR.position.set(0.74, 0.075, 0); alb.add(REF.pageR);
  }

}
// ---------------- notebook pages (canvas drawings) ----------------
function fig(g, x, y, s, o) {
  // blocky Roblox-ish figure, feet at (x, y)
  const u = s;
  g.fillStyle = o.pants || "#2c3e63"; g.fillRect(x - 20 * u, y - 50 * u, 18 * u, 50 * u); g.fillRect(x + 2 * u, y - 50 * u, 18 * u, 50 * u);
  g.fillStyle = o.shirt || "#2f8fe0"; g.fillRect(x - 22 * u, y - 100 * u, 44 * u, 52 * u);
  g.fillStyle = o.skin || "#f2c8a0";
  if (o.armsUp) { g.save(); g.translate(x - 22 * u, y - 98 * u); g.rotate(0.9); g.fillRect(-18 * u, 0, 16 * u, 48 * u); g.restore(); g.save(); g.translate(x + 22 * u, y - 98 * u); g.rotate(-0.9); g.fillRect(2 * u, 0, 16 * u, 48 * u); g.restore(); }
  else { g.fillRect(x - 38 * u, y - 98 * u, 15 * u, 48 * u); g.fillRect(x + 23 * u, y - 98 * u, 15 * u, 48 * u); }
  g.fillStyle = o.skin || "#f2c8a0"; g.beginPath(); g.roundRect(x - 18 * u, y - 136 * u, 36 * u, 34 * u, 9 * u); g.fill();
  g.fillStyle = o.hair || "#6a3d1f"; g.beginPath(); g.roundRect(x - 19 * u, y - 140 * u, 38 * u, 12 * u, 6 * u); g.fill();
  if (o.pig) { g.beginPath(); g.arc(x - 22 * u, y - 132 * u, 8 * u, 0, 7); g.arc(x + 22 * u, y - 132 * u, 8 * u, 0, 7); g.fill(); }
  g.fillStyle = "#111"; g.beginPath(); g.arc(x - 7 * u, y - 122 * u, 2.6 * u, 0, 7); g.arc(x + 7 * u, y - 122 * u, 2.6 * u, 0, 7); g.fill();
  g.strokeStyle = "#111"; g.lineWidth = 2.2 * u; g.beginPath(); g.arc(x, y - 116 * u, 6 * u, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
}
const DADF = { skin: "#e3b48c", shirt: "#3f7f5f", pants: "#3a4256", hair: "#4a2e1a" };
const LILYF = { shirt: "#ff6fa8", hair: "#d9692b", pants: "#3a5a9a", pig: true };
function pageTex(kind) {
  return cvTex(512, 704, (g, w, h) => {
    g.fillStyle = "#f6ecd8"; g.fillRect(0, 0, w, h);
    if (kind === "list") {
      g.strokeStyle = "rgba(120,90,60,0.25)"; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(40, 130 + i * 56); g.lineTo(w - 40, 130 + i * 56); g.stroke(); }
      g.fillStyle = "#3b3b5a"; g.font = "bold 44px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("Walks with Lily \u2665", w / 2, 90);
      g.font = "34px 'Comic Sans MS', cursive"; g.textAlign = "left";
      const L = [["School", "-812"], ["Park", "-1,430"], ["Ice cream", "-604"], ["Party", "-2,210"], ["Doctor", "-990"], ["School", "-812"], ["Zoo!", "-3,050"], ["School", "-812"], ["Park", "-1,388"]];
      L.forEach(([a, b], i) => { g.fillStyle = "#3b3b5a"; g.fillText(a, 56, 120 + i * 56); g.fillStyle = "#c0392b"; g.textAlign = "right"; g.fillText(b, w - 56, 120 + i * 56); g.textAlign = "left"; });
      return;
    }
    g.save(); g.translate(w / 2, 300); g.rotate(kind === "born" ? -0.04 : kind === "school" ? 0.035 : -0.02);
    g.fillStyle = "#ffffff"; g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 14; g.fillRect(-210, -230, 420, 470); g.shadowBlur = 0;
    g.save(); g.beginPath(); g.rect(-190, -210, 380, 380); g.clip();
    const sky = kind === "born" ? ["#1d2b5a", "#4a5a9a"] : ["#8fd0ff", "#dff3ff"]; const gr = g.createLinearGradient(0, -210, 0, 170); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(-190, -210, 380, 380);
    g.fillStyle = kind === "born" ? "#5a6a5a" : "#7ccf5a"; g.fillRect(-190, 90, 380, 80);
    if (kind === "born") {
      g.fillStyle = "#fff8e0"; for (const [x, y] of [[-150, -170], [120, -150], [60, -190], [-40, -180]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
      g.fillStyle = "#eef2f6"; g.fillRect(-180, -110, 200, 200); g.fillStyle = "#e53935"; g.fillRect(-95, -95, 30, 80); g.fillRect(-120, -70, 80, 30);
      g.fillStyle = "#ffe9a0"; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(-170 + i * 64, 0 + j * 44, 40, 28);
      fig(g, 90, 160, 1.6, DADF); g.fillStyle = "#ffd1e0"; g.beginPath(); g.ellipse(90, -10, 44, 28, 0, 0, 7); g.fill(); g.fillStyle = "#f2c8a0"; g.beginPath(); g.arc(66, -18, 18, 0, 7); g.fill();
    }
    if (kind === "school") { g.fillStyle = "#c0563f"; g.fillRect(-190, -120, 380, 210); g.fillStyle = "#ffd84a"; g.fillRect(-90, -150, 180, 44); g.fillStyle = "#1e4fa8"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.fillText("SCHOOL", 0, -116); fig(g, -50, 160, 1.5, DADF); fig(g, 45, 160, 1.0, LILYF); g.fillStyle = "#8e5bd6"; g.fillRect(62, 30, 34, 50); }
    if (kind === "park") {
      g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(130, -150, 34, 0, 7); g.fill();
      g.fillStyle = "#7a5233"; g.fillRect(-160, -40, 24, 140); g.fillStyle = "#43a047"; g.beginPath(); g.arc(-148, -70, 70, 0, 7); g.fill();
      g.strokeStyle = "#555"; g.lineWidth = 8; g.beginPath(); g.moveTo(-60, 100); g.lineTo(-30, -90); g.lineTo(150, -90); g.lineTo(180, 100); g.stroke();
      fig(g, -10, 160, 1.5, DADF); fig(g, 90, 150, 1.0, { ...LILYF, armsUp: true }); g.fillStyle = "#ff5d8f"; g.font = "bold 70px sans-serif"; g.fillText("\u2665", 130, -40);
    }
    g.restore();
    g.fillStyle = "#3b3b5a"; g.font = "bold 40px 'Comic Sans MS', cursive"; g.textAlign = "center";
    g.fillText({ born: "The night you were born", school: "1st day of school!", park: "Park, every Sunday" }[kind], 0, 220);
    g.restore();
    g.fillStyle = "#c0392b"; g.font = "bold 50px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText({ born: "-3,402 steps \u2665", school: "-1,218 steps \u2665", park: "-2,050 steps \u2665" }[kind], w / 2, 640);
  });
}
const PAGES = { list: pageTex("list"), born: pageTex("born"), school: pageTex("school"), park: pageTex("park") };
const PAGE_R = cvTex(512, 704, (g, w, h) => { g.fillStyle = "#f6ecd8"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,90,60,0.25)"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(60, 120 + i * 60); g.lineTo(w - 60, 120 + i * 60); g.stroke(); } g.fillStyle = "#c0392b"; g.font = "bold 56px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("Worth every", w / 2, 340); g.fillText("step \u2665", w / 2, 410); });
// ---------------- wagon + balloon (scene-level props) ----------------
{
  const wg = new THREE.Group(); scene.add(wg); REF.wagon = wg; wg.visible = false;
  const red = sm("#d63a2f", { roughness: 0.35 }), dark = sm("#2a2a2e", { roughness: 0.6 }), wood = sm("#c9a06a", { roughness: 0.6 });
  const fl = rbm(4.4, 0.15, 2.6, wood, 0.04); fl.position.y = 0.8; wg.add(fl);
  for (const [x, z, w, d] of [[0, 1.25, 4.4, 0.15], [0, -1.25, 4.4, 0.15], [2.15, 0, 0.15, 2.6], [-2.15, 0, 0.15, 2.6]]) { const wl = rbm(w, 1.0, d, red, 0.05); wl.position.set(x, 1.25, z); wg.add(wl); }
  for (const [x, z] of [[-1.5, 1.45], [1.5, 1.45], [-1.5, -1.45], [1.5, -1.45]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 24), dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.5, z); wh.castShadow = true; wg.add(wh); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 16), sm("#dddddd", { metalness: 0.6 })); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.5, z); wg.add(hub); }
  const len = Math.hypot(2.4, 0.9), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 10), dark); bar.position.set(2.2 + 1.2, 1.0 + 0.45, 0); bar.rotation.z = -Math.PI / 2 + Math.atan2(0.9, 2.4); wg.add(bar);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 12), sm("#222")); grip.rotation.x = Math.PI / 2; grip.position.set(4.6, 1.9, 0); wg.add(grip);
  const bl = new THREE.Group(); scene.add(bl); REF.balloon = bl; bl.visible = false;
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6), sm("#eeeeee")); str.position.y = 1.3; bl.add(str);
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 18), sm("#ff3b5c", { roughness: 0.2 })); bb.scale.y = 1.18; bb.position.y = 3.25; bb.castShadow = true; bl.add(bb);
}

// ---------------- lighting presets ----------------
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  if (REF.billHouse) REF.billHouse.visible = false;
  if (setName === "street" || setName === "gate") {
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
const X = { street: 0, class: 100, gate: 200, house: 300, gran: 500 };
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
function bandPos(ch) { const v = new THREE.Vector3(); ch.extras.band.getWorldPosition(v); return v; }
// camera on a wrist counter: yaw around the character, height dy, distance d -> d1
function WR(ch, o) { return (u) => { const p = bandPos(ch); const d = lerp(o.d, o.d1 ?? o.d, u); const a = ch.root.rotation.y + (o.yaw || 0); return { pos: p.clone().add(V(Math.sin(a) * d, o.dy ?? 0.5, Math.cos(a) * d)), look: p.clone().add(V(0, o.ly || 0, 0)) }; }; }
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// a counter label next to the wrist band (also lights the band)
function ctr(ch, n, o = {}) { return { ctr: ch, text: fmt(n) + (Math.round(n) === 1 ? " step" : " steps"), red: !!o.red, green: !!o.green, at: o.at || 0, blink: !!o.blink, big: !!o.big }; }
// hug: adult A at (x, z) facing ry, kid K in front of A facing back
function hugAt(set, x, y, z, ry, A, K, u, sa = 1, sk = 0.8) {
  const gap = 1.4 * (sa + sk) / 1.8;
  put(A, set, x, y, z, ry, sa); A.neck.rotation.x = 0.2;
  A.arms[0].rotation.set(lerp(0, -1.5, u), 0, lerp(0, 0.3, u)); A.arms[1].rotation.set(lerp(0, -1.5, u), 0, lerp(0, -0.3, u));
  put(K, set, x + Math.sin(ry) * gap, y, z + Math.cos(ry) * gap, ry + Math.PI, sk); K.neck.rotation.x = -0.35;
  K.arms[0].rotation.set(lerp(0, -1.35, u), 0, lerp(0, -0.32, u)); K.arms[1].rotation.set(lerp(0, -1.35, u), 0, lerp(0, 0.32, u));
}
// hug camera: 3/4 behind the kid, looking at the adult's face over the kid's head
function HC(A, K, o = {}) { return (u) => { const ap = A.root.position, kp = K.root.position; const dir = V(ap.x - kp.x, 0, ap.z - kp.z).normalize(), perp = V(dir.z, 0, -dir.x).multiplyScalar(o.side || 1);
  const b = lerp(o.back ?? 3.6, o.back1 ?? o.back ?? 3.6, u), sd = lerp(o.sd ?? 5.0, o.sd1 ?? o.sd ?? 5.0, u);
  return { pos: kp.clone().addScaledVector(dir, -b).addScaledVector(perp, sd).add(V(0, o.h ?? 5.4, 0)), look: kp.clone().lerp(ap, 0.5).add(V(0, o.ly ?? 3.8, 0)) }; }; }
function album(page, ox = 0, oz = 0) {
  // album on grandma's lap (set-local coords), page = key of PAGES
  REF.album.visible = true; REF.pageL.material.map = PAGES[page]; REF.pageL.material.needsUpdate = true; REF.pageR.material.map = PAGE_R; REF.pageR.material.needsUpdate = true;
  REF.album.position.set(REF.lapX + ox, REF.lapY, REF.lapZ + oz); REF.album.rotation.set(0, 0, 0); REF.album.scale.setScalar(0.62);
}
function granSit(ch, lt, a = 0.4) {
  put(ch, "gran", -3.5, REF.granMat + 0.47 - 2, REF.granBedBox.max.z - 0.9, 0);
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.legs[0].rotation.y = -0.08; ch.legs[1].rotation.y = 0.08;
  idle(ch, lt, a); ch.arms[0].rotation.set(-0.95, 0, 0.12); ch.arms[1].rotation.set(-0.95, 0, -0.12); ch.neck.rotation.x = 0.45;
}
// ---------------- episode helpers ----------------
const STEPS = (lt, sp = 1) => Math.floor((lt * 7 * sp) / Math.PI);
function stroll(ch, set, x0, z, vx, lt, sp, s = 1, y = 0.3) { put(ch, set, x0 + vx * lt, y, z, vx >= 0 ? Math.PI / 2 : -Math.PI / 2, s); walk(ch, lt, sp); return ch; }
// tracking camera: follows a character's root
function TR(ch, o) { return (u) => { const p = ch.root.position; const k = (a, b) => lerp(a, b ?? a, u); return { pos: V(p.x + k(o.dx, o.dx1), k(o.y, o.y1), p.z + k(o.dz, o.dz1)), look: V(p.x + k(o.lx || 0, o.lx1), k(o.ly, o.ly1), p.z + (o.lz || 0)) }; }; }
function sofaSit(ch, lt) { sitOn(ch, REF.sofa, Math.PI / 2, 1, 0.25); idle(ch, lt, 0.3); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; }
function asleep(ch, lt) { sofaSit(ch, lt); ch.neck.rotation.set(0.42, 0, 0.32 + Math.sin(lt * 1.6) * 0.03); ch.arms[0].rotation.set(-0.95, 0, 0.14); ch.arms[1].rotation.set(-0.95, 0, -0.14); ch.face({ eyes: "closed", mouth: "o" }); }
function notebook(page) {
  const a = REF.album; a.visible = true; REF.pageL.material.map = PAGES[page]; REF.pageL.material.needsUpdate = true; REF.pageR.material.map = PAGE_R; REF.pageR.material.needsUpdate = true;
  a.position.copy(REF.lap); a.rotation.set(0, Math.PI / 2, 0); a.scale.setScalar(0.62);
}
const NB = (page, x0 = 0.6, x1 = 0.45) => (u) => { const p = REF.album.getWorldPosition(new THREE.Vector3()).add(V(0, 0.05, 0.46)); return { pos: p.clone().add(V(lerp(x0, x1, u), 1.85 - u * 0.2, 0)), look: p }; };
function lilySit(ch, lt) {
  put(ch, "gran", -3.5, REF.granMat + 0.47 * 0.8 - 2 * 0.8, REF.granBedBox.max.z - 0.9, 0, 0.8);
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; idle(ch, lt, 0.3); ch.arms[0].rotation.set(-0.8, 0, 0.1); ch.arms[1].rotation.set(-0.8, 0, -0.1);
}
// Lily pulls the wagon (walking +x); returns wagon world x
function pull(set, lx, z, lt, sp = 1) {
  put(lily, set, lx, 0.3, z - 0.8, Math.PI / 2, 0.8); walk(lily, lt, sp); lily.arms[0].rotation.set(0.55, 0, -0.1);
  REF.wagon.visible = true; REF.wagon.position.set(X[set] + lx - 5.0, 0.3, z); REF.wagon.rotation.y = 0;
  return lx - 5.0;
}
function inWagon(ch, set, wx, z, lt) {
  put(ch, set, wx - 0.9, 0.3 + 0.85 + 0.47 - 2, z, Math.PI / 2, 1); idle(ch, lt, 0.3);
  ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.arms[1].rotation.set(-0.3, 0, 0.1); ch.arms[0].rotation.set(-0.35, 0, -0.55);
}
function balloonAt(ch) { ch.root.updateMatrixWorld(true); const p = ch.arms[1].localToWorld(V(0, -1.5, 0)); REF.balloon.visible = true; REF.balloon.position.copy(p); REF.balloon.scale.setScalar(0.85); }
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t, set, light, fov, cam, fn }); }
const c = cue;
// 1 — hook: everyone walks, every step ticks the counter down
S(0, "street", "day", 44, C("street", [-9.6, 4.6, 14.5], [-12.2, 3.0, 1.8], [-8.4, 4.6, 14.0], [-10.6, 3.0, 1.8]), (lt) => {
  stroll(auntie, "street", -14, 1.8, 1.5, lt, 1); auntie.face({ eyes: "open", mouth: "smile" });
  stroll(kid3, "street", -5.5, 0.2, -1.2, lt, 1.1, 0.8); kid3.face({ eyes: "happy", mouth: "smile" });
  return [ctr(auntie, 12045880 - STEPS(lt), { at: 0.3 })];
});
// 2 — a glowing counter on your wrist
S(c("a", 2) - 0.1, "street", "day", 40, F(auntie, { d: 4.6, d1: 4.0, yaw: -0.35, dy: 0.3, ly: -0.8 }), (lt) => {
  put(auntie, "street", -11.4, 0.3, 1.8, 0.15); idle(auntie, lt);
  const u = eio(seg(lt, 0.05, 0.45)); auntie.arms[0].rotation.set(lerp(0, -1.45, u), 0, lerp(0, 0.6, u)); auntie.neck.rotation.set(0.25, -0.25, 0);
  auntie.face({ eyes: "open", mouth: "smile", look: [-0.5, 0.6] });
  return [ctr(auntie, 12045876, { at: 0.45 })];
});
// 3 — goes down with every step you take
S(c("goes") - 0.1, "street", "day", 40, TR(boyHug, { dx: 2.6, dx1: 3.4, y: 3.0, dz: 9.4, lx: 0.6, ly: 2.3 }), (lt) => {
  stroll(boyHug, "street", -3.2, 2.2, 1.6, lt, 1.2, 0.8); boyHug.face({ eyes: "open", mouth: "grin" });
  return [ctr(boyHug, 8213004 - STEPS(lt, 1.2), { at: 0, big: true })];
});
// 4 — babies get carried everywhere
S(c("that's") - 0.12, "street", "day", 40, F(momB, { d: 4.8, d1: 4.3, yaw: 0.25, dy: 0.2, ly: -1.0 }), (lt) => {
  put(momB, "street", 3.4, 0.3, 2.2, -0.15); idle(momB, lt, 0.6); momB.face({ eyes: "happy", mouth: "smile", blush: true }); momB.neck.rotation.x = 0.35;
  momB.arms[0].rotation.set(-0.85, 0, 0.55); momB.arms[1].rotation.set(-0.85, 0, -0.55);
  put(baby, "street", 3.4 + Math.sin(-0.15) * 1.45, 2.7, 2.2 + Math.cos(-0.15) * 1.45, -0.15, 0.42); baby.face({ eyes: "sparkle", mouth: "grin", blush: true }); baby.legs[0].rotation.x = baby.legs[1].rotation.x = -1.2; baby.arms[0].rotation.set(-1.0 + Math.sin(lt * 8) * 0.2, 0, -0.5); baby.arms[1].rotation.set(-1.6, 0, -0.3);
  return [ctr(baby, 99999999, { at: 0.35 })];
});
// 5 — your lazy uncle hasn't left his couch in years
S(c("and") - 0.1, "house", "day", 46, C("house", [14.2, 5.8, -3.8], [6.4, 3.4, 4.0], [13.8, 5.6, -3.0], [6.4, 3.4, 4.0]), (lt) => {
  sofaSit(uncle, lt); uncle.face({ eyes: "squint", mouth: "flat" }); uncle.arms[0].rotation.set(-0.9, 0, 0.1); uncle.arms[1].rotation.set(-0.5, 0, -0.3); uncle.neck.rotation.x = -0.1;
  return [ctr(uncle, 31204556, { at: 0.4 })];
});
// 6 — his couch, in years
S(c("couch") - 0.1, "house", "day", 38, F(uncle, { d: 4.4, d1: 4.0, yaw: 0.45, dy: 0.25, ly: -0.3 }), (lt) => {
  sofaSit(uncle, lt); talk(uncle, lt, { eyes: "squint", mouth: "flat" }, "talk"); uncle.arms[0].rotation.set(-0.9, 0, 0.1); uncle.arms[1].rotation.set(-0.5, 0, -0.3);
  return [{ who: uncle, text: "Walking? Nah.", at: 0.1, size: 48 }];
});
// 7 — but Lily's dad walked everywhere
S(c("but") - 0.1, "street", "day", 42, TR(dad, { dx: 7.4, dx1: 6.4, y: 5.0, dz: 10.0, dz1: 9.4, lx: 0.4, ly: 3.4, lz: 1.0 }), (lt) => {
  stroll(dad, "street", -32, 1.0, 1.4, lt, 0.85); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "street", -31.4, 2.5, 1.4, lt, 1.1, 0.8); lily.extras.bag.visible = true; lily.face({ eyes: "open", mouth: "grin" });
  return [ctr(lily, 4812300 - STEPS(lt, 1.1), { at: 0.6 })];
});
// 8 — he walked her to school every morning
S(c("he") - 0.1, "gate", "morning", 46, C("gate", [4.0, 4.8, 11.5], [-3.4, 3.2, 1.8], [3.4, 4.8, 10.8], [-2.8, 3.2, 1.8]), (lt) => {
  stroll(dad, "gate", -4.6, 1.2, 0.9, lt, 0.6); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "gate", -3.6, 2.7, 0.9, lt, 0.75, 0.8); lily.extras.bag.visible = true; lily.face({ eyes: "happy", mouth: "smile" });
  put(kid1, "gate", 3.4, 0.3, 0.0, -0.3, 0.8); idle(kid1, lt); kid1.face({ eyes: "open", mouth: "smile" });
  put(kid2, "gate", 5.2, 0.3, 0.8, -0.6, 0.8); idle(kid2, lt); kid2.face({ eyes: "open", mouth: "smile" });
  return [ctr(lily, 4810915 - STEPS(lt, 0.75), { at: 0.5 })];
});
// 9 — even though they had a car
S(c("even") - 0.12, "street", "day", 44, C("street", [3.6, 4.2, 15.0], [10.2, 2.8, 2.0], [4.4, 4.2, 15.0], [10.8, 2.8, 2.0]), (lt) => {
  stroll(dad, "street", 7.6, 1.0, 1.3, lt, 0.8); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "street", 8.2, 2.5, 1.3, lt, 1.0, 0.8); lily.extras.bag.visible = true; lily.face({ eyes: "squint", mouth: "flat", look: [0.6, 0] });
});
// 10 — he walked her to the park
S(c("he", 2) - 0.1, "street", "day", 46, C("street", [-11.8, 2.2, 9.8], [-18.2, 3.4, 1.2], [-12.2, 2.4, 9.2], [-17.6, 3.6, 1.2]), (lt) => {
  stroll(dad, "street", -19.4, 1.0, 1.2, lt, 0.75); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "street", -18.8, 2.5, 1.2, lt, 0.95, 0.8); lily.extras.ball.visible = true; lily.arms[0].rotation.set(-1.05, 0, 0.35); lily.arms[1].rotation.set(-1.05, 0, -0.35); lily.face({ eyes: "happy", mouth: "grin" });
});
// 11 — he walked her to every birthday party
S(c("he", 3) - 0.1, "street", "day", 42, F(lily, { d: 5.2, d1: 4.6, yaw: 0.55, dy: 0.5, ly: -0.4 }), (lt) => {
  stroll(dad, "street", 17.4, 1.0, 1.1, lt, 0.7); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "street", 18.0, 2.5, 1.1, lt, 0.9, 0.8); lily.extras.gift.visible = lily.extras.hat.visible = true; lily.arms[0].rotation.set(-1.0, 0, 0.3); lily.arms[1].rotation.set(-1.0, 0, -0.3); lily.face({ eyes: "sparkle", mouth: "grin", blush: true });
  balloonAt(lily);
});
// 12 — "Dad, just take the car!"
const argue = (lt) => {
  put(dad, "street", 9.0, 0.3, 1.8, Math.PI / 2 - 0.25); idle(dad, lt);
  put(lily, "street", 11.2, 0.3, 2.2, -Math.PI / 2 + 0.2, 0.8); idle(lily, lt, 1.3); lily.extras.bag.visible = true;
};
S(c("dad", 2) - 0.1, "street", "day", 40, F(lily, { d: 3.8, d1: 3.4, yaw: 0.5, dy: 0.3 }), (lt) => {
  argue(lt); dad.face({ eyes: "happy", mouth: "smile" });
  talk(lily, lt, { eyes: "squint", mouth: "frown", brows: "angry" }, "open"); lily.arms[0].rotation.set(-2.3, 0, -0.35); lily.arms[1].rotation.set(-2.3, 0, 0.35);
  return [{ who: lily, text: "Dad, just take the car!", at: 0.1, size: 44 }];
});
// 13 — "You're wasting your steps!"
S(c("you're", 2) - 0.1, "street", "day", 40, OTS(dad, lily, { back: 3.0, back1: 2.7, side: -2.4, up: 0.5, ly: -0.6 }), (lt) => {
  argue(lt); dad.face({ eyes: "happy", mouth: "smile" });
  talk(lily, lt, { eyes: "wide", mouth: "frown", brows: "angry" }, "open"); lily.arms[0].rotation.set(-1.55, 0, 0.1);
  return [{ who: lily, text: "You're wasting your steps!", at: 0.1, size: 42 }, ctr(lily, 4809811, { at: 0.5 })];
});
// 14 — he just smiled
S(c("he", 4) - 0.1, "street", "day", 38, F(dad, { d: 3.4, d1: 3.1, yaw: -0.45, dy: 0.2 }), (lt) => {
  argue(lt); dad.face({ eyes: "happy", mouth: "grin", blush: true }); dad.neck.rotation.x = 0.12;
});
// 15 — pulled his sleeve over his wrist
S(c("pulled") - 0.15, "street", "day", 40, F(dad, { d: 3.6, d1: 3.2, yaw: 0.5, dy: -0.5, ly: -1.2 }), (lt) => {
  put(dad, "street", 9.0, 0.3, 1.8, 0.7); dad.face({ eyes: "happy", mouth: "smile", look: [0.4, 0.6] }); dad.neck.rotation.x = 0.3;
  const u = eio(seg(lt, 0, 0.7)); dad.arms[0].rotation.set(-1.2, 0, 0.45); dad.arms[1].rotation.set(-1.15 - 0.15 * Math.sin(u * 3), 0, -0.85 + u * 0.15);
});
// 16 — and kept walking next to her
S(c("and", 2) - 0.1, "street", "day", 44, C("street", [3.0, 5.0, 8.0], [13, 3.0, 1.6], [4.0, 5.2, 8.6], [15, 3.0, 1.6]), (lt) => {
  stroll(dad, "street", 9.2, 1.0, 1.3, lt, 0.8); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "street", 9.8, 2.5, 1.3, lt, 1.0, 0.8); lily.extras.bag.visible = true; lily.face({ eyes: "squint", mouth: "smirk" });
});
// 17 — at school, the other kids laughed
const kidsGate = (lt) => {
  const b = Math.abs(Math.sin(lt * 9)) * 0.08;
  for (const [k, x, z, ry] of [[kid1, 3.2, 0.2, -0.6], [kid2, 5.0, 0.9, -0.9], [kid3, 1.4, -0.4, -0.2]]) { put(k, "gate", x, 0.3 + b, z, ry, 0.8); k.face({ eyes: "happy", mouth: "laugh" }); }
  kid1.arms[1].rotation.set(-1.6, 0, 0); kid2.arms[1].rotation.set(-2.6, 0, -0.1); kid3.arms[0].rotation.set(-2.4, 0, 0.2);
};
S(c("at") - 0.1, "gate", "morning", 46, C("gate", [-1.4, 4.8, 12.0], [1.2, 3.0, 0.8], [-0.8, 4.8, 11.0], [1.2, 3.0, 0.8]), (lt) => {
  kidsGate(lt);
  stroll(dad, "gate", -6.4, 1.6, 0.8, lt, 0.55); dad.face({ eyes: "happy", mouth: "smile" });
  stroll(lily, "gate", -5.4, 3.0, 0.8, lt, 0.7, 0.8); lily.extras.bag.visible = true; lily.face({ eyes: "open", mouth: "flat" });
});
// 18 — "Your dad walks like he has a million steps!"
S(c("your", 4) - 0.1, "gate", "morning", 40, F(kid1, { d: 3.8, d1: 3.3, yaw: 0.55, dy: 0.2 }), (lt) => {
  kidsGate(lt); talk(kid1, lt, { eyes: "squint", mouth: "grin" }, "laugh");
  return [{ who: kid1, text: "Your dad has a MILLION steps!", at: 0.05, size: 40 }];
});
// 19 — Lily didn't care
S(c("lily") - 0.1, "gate", "morning", 38, F(lily, { d: 3.6, d1: 3.2, yaw: 0.3, dy: 0.25 }), (lt) => {
  put(lily, "gate", -1.6, 0.3, 2.6, 0.35, 0.8); idle(lily, lt); lily.extras.bag.visible = true;
  lily.arms[0].rotation.set(-1.35, 0, 0.85); lily.arms[1].rotation.set(-1.25, 0, -0.85); lily.neck.rotation.x = -0.22; lily.face({ eyes: "closed", mouth: "smirk" });
});
// 20 — her dad was strong (he lifts her up high)
S(c("strong") - 0.5, "gate", "morning", 44, C("gate", [3.2, 4.6, 13.4], [0, 4.6, 2.2], [2.6, 4.6, 12.4], [0, 5.0, 2.2]), (lt) => {
  const u = eio(seg(lt, 0, 0.55));
  put(dad, "gate", 0, 0.3, 2.0, 0.15); dad.face({ eyes: "happy", mouth: "grin" }); dad.arms[0].rotation.set(lerp(-1.2, -2.95, u), 0, 0.12); dad.arms[1].rotation.set(lerp(-1.2, -2.95, u), 0, -0.12); dad.neck.rotation.x = -0.25 * u;
  put(lily, "gate", Math.sin(0.15) * 0.5, lerp(2.6, 4.6, u), 2.0 + Math.cos(0.15) * 0.5, 0.15, 0.8); lily.face({ eyes: "happy", mouth: "laugh", blush: true });
  lily.arms[0].rotation.set(-2.7, 0, -0.45); lily.arms[1].rotation.set(-2.7, 0, 0.45); lily.legs[0].rotation.x = 0.3; lily.legs[1].rotation.x = -0.2; lily.extras.bag.visible = true;
});
// 21 — he could walk forever, she thought
S(c("could") - 0.1, "gate", "morning", 38, F(lily, { d: 3.6, d1: 3.2, yaw: -0.35, dy: 0.3 }), (lt) => {
  put(lily, "gate", -1.6, 0.3, 2.6, 0.35, 0.8); idle(lily, lt); lily.extras.bag.visible = true; lily.neck.rotation.x = -0.2;
  lily.arms[0].rotation.set(-0.7, 0, 0.6); lily.arms[1].rotation.set(-0.7, 0, -0.6); lily.face({ eyes: "sparkle", mouth: "grin", look: [0.4, -0.6] });
  return [{ who: lily, text: "He can walk forever!", at: 0.15, size: 44 }];
});
// 22 — that night, she couldn't sleep
S(c("that") - 0.2, "gran", "night", 44, C("gran", [5.0, 5.2, 9.6], [-3.4, 3.0, -1.5], [4.2, 5.0, 7.8], [-3.4, 3.0, -1.5]), (lt) => {
  lilySit(lilyPJ, lt); lilyPJ.face({ eyes: "open", mouth: "flat", brows: "sad", look: [0.3, -0.4] });
});
// 23 — the light was on in the living room
S(c("light") - 0.2, "gran", "night", 46, C("gran", [7.0, 5.2, 15.4], [-2, 3.0, 12.4], [6.6, 5.1, 15.0], [-1, 3.0, 12.4]), (lt) => {
  stroll(lilyPJ, "gran", -4.2, 12.4, 1.4, lt, 0.6, 0.8, 0); lilyPJ.face({ eyes: "open", mouth: "o", look: [0.5, 0] });
  return [ctr(lilyPJ, 4806240 - STEPS(lt, 0.6), { at: 0.7 })];
});
// 24 — her dad was asleep on the couch
S(c("asleep") - 0.45, "house", "night", 46, C("house", [14.2, 5.8, -3.8], [6.4, 3.2, 4.0], [13.8, 5.6, -3.0], [6.4, 3.2, 4.0]), (lt) => {
  asleep(dad, lt); notebook("list");
});
// 25 — with an old notebook on his lap
S(c("with", 3) - 0.15, "house", "night", 38, F(dad, { d: 3.6, d1: 3.2, yaw: 0.5, dy: 0.9, ly: -1.4 }), (lt) => {
  asleep(dad, lt); notebook("list");
});
// 26-29 — every page was a walk with Lily (notebook inserts)
S(c("every", 4) - 0.1, "house", "night", 40, NB("list"), (lt) => { asleep(dad, lt); dad.root.visible = false; notebook("list"); });
S(c("to", 5) - 0.08, "house", "night", 40, NB("born"), (lt) => { asleep(dad, lt); dad.root.visible = false; notebook("born"); });
S(c("to", 6) - 0.08, "house", "night", 40, NB("school"), (lt) => { asleep(dad, lt); dad.root.visible = false; notebook("school"); });
S(c("to", 7) - 0.08, "house", "night", 40, NB("park", 0.8, 0.55), (lt) => { asleep(dad, lt); dad.root.visible = false; notebook("park"); });
// 30 — then his sleeve slipped
S(c("then") - 0.1, "house", "night", 40, F(dadUp, { d: 4.6, d1: 4.0, yaw: -0.75, dy: 0.2, ly: -1.4 }), (lt) => {
  asleep(dadUp, lt); notebook("park"); const u = eio(seg(lt, 0.1, 0.6));
  dadUp.arms[0].rotation.set(lerp(-0.95, -0.15, u), 0, lerp(0.14, -0.3, u));
  return [ctr(dadUp, 90, { red: true, blink: true, at: 0.7 })];
});
// 31 — his counter was blinking red (insert)
S(c("counter", 2) - 0.2, "house", "night", 36, WR(dadUp, { d: 3.8, d1: 3.3, yaw: -0.6, dy: 1.2, ly: 0.3 }), (lt) => {
  asleep(dadUp, lt); notebook("park"); dadUp.arms[0].rotation.set(-0.15, 0, -0.3);
  return [ctr(dadUp, 90, { red: true, blink: true, at: 0, big: true })];
});
// 32 — ninety steps left: Lily, shocked
S(c("90") - 0.1, "gran", "night", 40, F(lilyPJ, { d: 3.4, d1: 2.9, yaw: 0.25, dy: 0.15 }), (lt) => {
  put(lilyPJ, "gran", 4.8, 0, 9.4, Math.PI + 0.25, 0.8); idle(lilyPJ, lt, 1.4); lilyPJ.face({ eyes: "wide", mouth: "wobble", brows: "up", tears: seg(lt, 0.2, 0.8) * 0.7 });
  lilyPJ.arms[0].rotation.set(-0.5, 0, 0.25); lilyPJ.arms[1].rotation.set(-0.5, 0, -0.25);
});
// 33 — the next morning, her dad stood up
S(c("next", 2) - 0.25, "house", "morning", 42, F(dad, { d: 4.6, d1: 4.2, yaw: 0.45, dy: 0.3, ly: -0.4 }), (lt) => {
  sofaSit(dad, lt); const u = eio(seg(lt, 0.2, 0.7)); dad.arms[0].rotation.set(lerp(-0.9, -2.7, u), 0, lerp(0.2, -0.7, u)); dad.arms[1].rotation.set(lerp(-0.9, -2.7, u), 0, lerp(-0.2, 0.7, u));
  dad.face({ eyes: u > 0.3 ? "closed" : "squint", mouth: u > 0.3 ? "o" : "smile" });
});
// 34 — to walk her to school, like always
S(c("stood") - 0.1, "house", "morning", 44, C("house", [-9.0, 5.2, 10.6], [-3.0, 3.4, 7.0], [-9.6, 5.2, 10.2], [-5.0, 3.4, 7.0]), (lt) => {
  stroll(dad, "house", 0.0, 7.4, -1.3, lt, 0.8, 1, 0); dad.face({ eyes: "happy", mouth: "grin" });
});
// 35 — but Lily stopped him at the door
S(c("but", 2) - 0.1, "house", "morning", 44, C("house", [-9.0, 4.8, 11.4], [-11.0, 3.2, 6], [-9.2, 4.6, 10.8], [-11.0, 3.2, 6]), (lt) => {
  put(lily, "house", -12.2, 0, 6, Math.PI / 2, 0.8); idle(lily, lt); lily.arms[0].rotation.set(-1.75, 0, 0); lily.face({ eyes: "open", mouth: "flat", brows: "angry" });
  const k = eout(seg(lt, 0, 0.45)); put(dad, "house", lerp(-7.8, -9.6, k), 0, 6, -Math.PI / 2); if (k < 1) walk(dad, lt, 0.8); dad.face({ eyes: "wide", mouth: "o", brows: "up" });
});
// 36 — she was pulling her old red wagon
S(c("pulling") - 0.25, "street", "day", 48, TR(lily, { dx: -1.6, dx1: -2.0, y: 4.4, dz: 12.5, dz1: 11.8, lx: -2.0, ly: 2.2, lz: 0.8 }), (lt) => {
  pull("street", 31.0 + lt * 1.3, 1.6, lt, 1.0); lily.face({ eyes: "happy", mouth: "grin" });
  put(dad, "street", 35.6, 0.3, -1.0, -0.6); idle(dad, lt); dad.face({ eyes: "wide", mouth: "o", brows: "up" });
});
// 37 — "Get in, Dad."
const offer = (lt) => {
  put(lily, "street", 16.0, 0.3, 1.2, Math.PI / 2 + 0.35, 0.8); idle(lily, lt);
  REF.wagon.visible = true; REF.wagon.position.set(11.0, 0.3, 1.6); REF.wagon.rotation.y = 0;
  put(dad, "street", 19.4, 0.3, 0.4, -Math.PI / 2 - 0.2); idle(dad, lt);
};
S(c("get", 2) - 0.1, "street", "day", 40, F(lily, { d: 3.8, d1: 3.4, yaw: 1.0, dy: 0.3 }), (lt) => {
  offer(lt); talk(lily, lt, { eyes: "happy", mouth: "grin" }, "talk"); lily.arms[1].rotation.set(-0.9, 0, -0.9);
  dad.face({ eyes: "wide", mouth: "o" });
  return [{ who: lily, text: "Get in, Dad.", at: 0.08, size: 50 }];
});
// 38 — "Today, I'm walking you."
S(c("today") - 0.15, "street", "day", 40, OTS(dad, lily, { back: 3.0, back1: 2.7, side: 2.4, up: 0.5, ly: -0.6 }), (lt) => {
  offer(lt); talk(lily, lt, { eyes: "open", mouth: "smile", tears: 0.3 }, "talk"); dad.face({ eyes: "wide", mouth: "o", tears: seg(lt, 0.5, 1) * 0.4 });
  return [{ who: lily, text: "Today, I'm walking you.", at: 0.08, size: 44 }];
});
// 39 — his counter stopped
S(c("counter", 3) - 0.25, "street", "day", 36, WR(dadUp, { d: 3.6, d1: 3.2, yaw: -0.9, dy: 1.3, ly: 0.2 }), (lt) => {
  const wx = pull("street", 23.0 + lt * 1.2, 1.6, lt, 0.9); inWagon(dadUp, "street", wx, 1.6, lt); dadUp.face({ eyes: "happy", mouth: "smile", tears: 0.5 });
  return [ctr(dadUp, 90, { at: 0, big: true })];
});
// 40 — hers went down
S(c("hers") - 0.1, "street", "day", 36, WR(lily, { d: 3.4, d1: 3.0, yaw: -1.0, dy: 1.2, ly: 0.2 }), (lt) => {
  const wx = pull("street", 24.3 + lt * 1.2, 1.6, lt, 0.9); inWagon(dadUp, "street", wx, 1.6, lt); lily.face({ eyes: "happy", mouth: "grin" });
  return [ctr(lily, 4806198 - STEPS(lt, 0.9), { at: 0, big: true })];
});
// 41 — and for the first time...
S(c("and", 3) - 0.1, "street", "day", 40, F(dadUp, { d: 4.4, d1: 3.9, yaw: -0.55, dy: 0.4, ly: -0.8 }), (lt) => {
  const wx = pull("street", 25.4 + lt * 1.2, 1.6, lt, 0.9); inWagon(dadUp, "street", wx, 1.6, lt); dadUp.face({ eyes: "happy", mouth: "smile", tears: 0.7, blush: true });
  lily.face({ eyes: "happy", mouth: "grin" });
  return [ctr(dadUp, 90, { at: 0.2 })];
});
// 42 — he didn't pull down his sleeve (final pull-back)
S(c("didn't", 2) - 0.15, "street", "day", 44, TR(lily, { dx: -3.4, dx1: -2.8, y: 4.6, y1: 7.6, dz: 15.5, dz1: 21.0, lx: -3.3, ly: 2.6, ly1: 2.4, lz: 0.8 }), (lt) => {
  const wx = pull("street", 29.0 + lt * 1.2, 1.6, lt, 0.9); inWagon(dadUp, "street", wx, 1.6, lt); dadUp.face({ eyes: "happy", mouth: "smile", tears: 0.6, blush: true });
  lily.face({ eyes: "happy", mouth: "grin" }); dadUp.neck.rotation.y = 0.3;
  return [ctr(dadUp, 90, { at: 0.2 }), ctr(lily, 4806190 - STEPS(lt, 0.9), { at: 0.4 })];
});
SH.sort((a, b) => a.t - b.t);


// ---------------- captions + bubbles + counters ----------------
const groups = [];
{
  let cur = [];
  const flush = () => { if (cur.length) groups.push({ s: cur[0].s, text: cur.map((w) => w.t).join(" ") }); cur = []; };
  for (const w of W) {
    const raw = w.w.trim(), clean = raw.replace(/[.,!?;:"]/g, ""), low = clean.toLowerCase();
    const t = KEEP_CASE.has(low) ? clean[0].toUpperCase() + clean.slice(1).toLowerCase() : low;
    cur.push({ s: w.s, t }); if (/[.,!?;:]$/.test(raw) || cur.length >= 3) flush();
  }
  flush();
}
const capEl = document.getElementById("cap");
function caption(t) { let g = null; for (const x of groups) { if (x.s - 0.02 <= t) g = x; else break; } capEl.textContent = g ? g.text : ""; }
const bubLayer = document.getElementById("bubbles"), BUBS = [], CTRS = [];
{ const st = document.createElement("style"); st.textContent = `.ctr{position:absolute;left:0;top:0;opacity:0;transform-origin:0 50%;padding:12px 26px 12px 20px;border-radius:26px;background:rgba(8,20,38,0.88);border:5px solid #38e1ff;color:#c8f8ff;font-weight:800;font-size:40px;white-space:nowrap;box-shadow:0 0 26px rgba(56,225,255,0.75),inset 0 0 12px rgba(56,225,255,0.35);letter-spacing:0.02em}
.ctr .i{display:inline-block;width:30px;height:30px;margin-right:12px;vertical-align:-3px;border-radius:50%;border:5px solid currentColor;position:relative}
.ctr .i:after{content:"";position:absolute;left:8px;top:2px;width:5px;height:10px;background:currentColor;border-radius:2px}
.ctr.red{border-color:#ff3b3b;color:#ffd6d6;box-shadow:0 0 30px rgba(255,59,59,0.95),inset 0 0 12px rgba(255,59,59,0.4)}
.ctr.green{border-color:#45f07a;color:#d8ffe4;box-shadow:0 0 30px rgba(69,240,122,0.9),inset 0 0 12px rgba(69,240,122,0.4)}
.ctr.big{font-size:58px;padding:16px 34px 16px 26px}`; document.head.appendChild(st); }
function bubbleEl(i) { if (!BUBS[i]) { const d = document.createElement("div"); d.className = "bub"; d.innerHTML = '<div class="b"></div><div class="tail"></div>'; bubLayer.appendChild(d); BUBS[i] = d; } return BUBS[i]; }
function ctrEl(i) { if (!CTRS[i]) { const d = document.createElement("div"); d.className = "ctr"; d.innerHTML = '<span class="i"></span><span class="n"></span>'; bubLayer.appendChild(d); CTRS[i] = d; } return CTRS[i]; }
const tmpV = new THREE.Vector3();
function project(p) { tmpV.copy(p).project(camera); return [(tmpV.x * 0.5 + 0.5) * 1080, (-tmpV.y * 0.5 + 0.5) * 1920, tmpV.z]; }
// ---------------- render ----------------
let ready = false;
function renderAt(t) {
  if (!ready) return;
  t = clamp(t, 0, DUR - 0.001);
  let i = 0; while (i < SH.length - 1 && SH[i + 1].t <= t) i++;
  const sh = SH[i], lt = t - sh.t, d = (i < SH.length - 1 ? SH[i + 1].t : DUR) - sh.t;
  for (const k in SETS) SETS[k].visible = k === sh.set;
  for (const ch of CH) { ch.reset(); ch.root.visible = false; }
  REF.album.visible = false; REF.wagon.visible = false; REF.balloon.visible = false;
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  // the rule is always visible: every bare wrist wears its glowing counter band
  const lab = new Map(); for (const b of res) if (b.ctr) lab.set(b.ctr, b);
  for (const ch of CH) {
    if (!ch.extras.band || !ch.root.visible) continue;
    ch.extras.band.visible = true;
    const b = lab.get(ch), red = b && b.red, green = b && b.green;
    ch.bandMat.emissive.set(red ? "#ff2a2a" : green ? "#45f07a" : "#38e1ff");
    ch.bandMat.emissiveIntensity = b && b.blink ? (Math.sin(t * 12) > 0 ? 2.6 : 0.5) : 1.8;
  }
  const T0 = REF.tableTop + 0.07;
  REF.plateA.position.set(0, T0, -1.3); REF.plateB.position.set(0, T0, 1.3);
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
  composer.render();
  let n = 0, m = 0;
  for (const b of res) {
    if (b.ctr) {
      const el = ctrEl(m++), k = lt - b.at;
      const p = project(bandPos(b.ctr));
      el.className = "ctr" + (b.red ? " red" : b.green ? " green" : "") + (b.big ? " big" : "");
      el.querySelector(".n").textContent = b.text;
      const w = el.offsetWidth || 300, h = el.offsetHeight || 80;
      const x = clamp(p[0] + 50, 30, 1050 - w), y = clamp(p[1] - h / 2, 640, 1760 - h);
      const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
      const on = k >= 0 && p[2] < 1 && (!b.blink || Math.sin(t * 12) > -0.6);
      el.style.transform = `translate(${x}px, ${y}px) scale(${pop})`; el.style.opacity = on ? 1 : 0;
      continue;
    }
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
  for (let j = m; j < CTRS.length; j++) CTRS[j].style.opacity = 0;
  caption(t);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
window.__renderAt = renderAt;
(async () => {
  await buildSets();
  SETS.house.add(REF.album); { const st = seatOf(REF.sofa); REF.lap = V(st.x - 300 + 0.25 + 1.15, st.y + 0.47 + 0.58, st.z); }
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
