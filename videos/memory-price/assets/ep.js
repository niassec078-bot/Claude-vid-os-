// EPISODE "MEMORY PRICE" (EN) — complete furnished rooms, R6 avatars, limb collision.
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
const KEEP_CASE = new Set(["mia", "zoe", "i", "i'm"]);
// ---------------- renderer ----------------
await Promise.all(['700 40px Montserrat', '800 40px Montserrat'].map((f) => document.fonts.load(f)));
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
const heart = (g, w, h) => { g.fillStyle = "#ffffff"; g.beginPath(); const x = w / 2, y = 120; g.moveTo(x, y + 50); g.bezierCurveTo(x - 80, y, x - 50, y - 60, x, y - 22); g.bezierCurveTo(x + 50, y - 60, x + 80, y, x, y + 50); g.fill(); };
const mia = makeChar({ skin: SKIN, hair: "long", hairColor: "#5a3018", lashes: true, shirtColor: "#ff6fa8", sleeves: "short", pants: "#ff9cc4", shoes: "#ffffff", shirt: heart, seed: 31 });
const miaPJ = makeChar({ skin: SKIN, hair: "long", hairColor: "#5a3018", lashes: true, shirtColor: "#c9a6ff", sleeves: "short", pants: "#c9a6ff", shoes: "#ffffff", seed: 31 });
const tiny = makeChar({ skin: "#f4d3b8", hair: "short", hairColor: "#5a3018", lashes: true, shirtColor: "#bfe6f2", sleeves: "short", pants: "#bfe6f2", shoes: "#ffffff", seed: 33, shirt: (g, w, h) => { g.fillStyle = "#ffffff"; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(30 + i * 50, 30 + j * 50, 8, 0, 7); g.fill(); } } });
const hoodie = (g, w, h) => { g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(62, 160, w - 124, 70); g.strokeStyle = "#ffffff"; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 22, 30); g.lineTo(w / 2 - 22, 100); g.moveTo(w / 2 + 22, 30); g.lineTo(w / 2 + 22, 86); g.stroke(); };
const dad = makeChar({ skin: "#e8bd94", hair: "short", hairColor: "#5a3018", glasses: true, shirtColor: "#2f7fb8", sleeves: "long", pants: "#4a4438", shoes: "#5a3a2a", shirt: hoodie, seed: 32 });
const dadPJ = makeChar({ skin: "#e8bd94", hair: "short", hairColor: "#5a3018", shirtColor: "#8fb4d8", sleeves: "long", pants: "#8fb4d8", shoes: "#5a3a2a", seed: 32 });
const kid1 = makeChar({ skin: "#e8b98e", hair: "short", hairColor: "#1d1d22", shirtColor: "#e0473c", sleeves: "short", pants: "#333a48", shoes: "#222", seed: 4,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("COOL", w / 2, 116); } });
const kid2 = makeChar({ skin: "#f3cfae", hair: "curly", hairColor: "#c8502a", shirtColor: "#f3c623", sleeves: "short", pants: "#3a5a9a", shoes: "#333", seed: 8,
  shirt: (g, w, h) => { g.lineWidth = 8; g.strokeStyle = "#222"; g.fillStyle = "#222"; g.beginPath(); g.arc(w / 2, 130, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 - 18, 118, 7, 0, 7); g.arc(w / 2 + 18, 118, 7, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, 136, 26, 0.2, Math.PI - 0.2); g.stroke(); } });
const zoe = makeChar({ skin: "#8a5a3c", hair: "pigtails", hairColor: "#141014", bow: "#ffd23f", lashes: true, shirtColor: "#46b45a", sleeves: "short", pants: "#2c2c35", shoes: "#fff", seed: 6,
  shirt: (g, w, h) => { g.fillStyle = "#fff"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.fillText("ZOE", w / 2, 160); } });
const tie = (col) => (g, w, h) => { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(w / 2 - 44, 0); g.lineTo(w / 2, 120); g.lineTo(w / 2 + 44, 0); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(w / 2 - 12, 8); g.lineTo(w / 2 + 12, 8); g.lineTo(w / 2 + 18, 130); g.lineTo(w / 2, 156); g.lineTo(w / 2 - 18, 130); g.fill(); };
const dadA = makeChar({ skin: "#e8b98e", hair: "slick", hairColor: "#1d1d22", shirtColor: "#3b4a63", sleeves: "long", pants: "#2b3445", shoes: "#1c1c1c", shirt: tie("#e0473c"), seed: 41 });
const dadB = makeChar({ skin: "#7d5036", hair: "short", hairColor: "#111", shirtColor: "#f08a3c", sleeves: "short", pants: "#33405a", shoes: "#eee", seed: 42, shirt: (g, w, h) => { g.fillStyle = "rgba(255,255,255,0.3)"; for (let i = 0; i < 4; i++) g.fillRect(0, 50 + i * 50, w, 16); } });
const clerk = makeChar({ skin: "#d9a57c", hair: "bun", hairColor: "#2b1a12", lashes: true, shirtColor: "#ffffff", sleeves: "short", pants: "#34344f", shoes: "#5a3a2a", seed: 9, shirt: (g, w, h) => { g.fillStyle = "#ff5d8f"; g.fillRect(50, 50, w - 100, h); g.fillRect(60, 0, 18, 60); g.fillRect(w - 78, 0, 18, 60); } });
const boy = makeChar({ skin: "#f3d0b0", hair: "spiky", hairColor: "#f2bd4b", shirtColor: "#7a5cd6", sleeves: "short", pants: "#2c3e63", shoes: "#fff", seed: 13 });
const racer = makeChar({ skin: "#e3b48c", hair: "spiky", hairColor: "#3b2a20", shirtColor: "#24262e", sleeves: "short", pants: "#3a5a9a", shoes: "#eeeeee", seed: 16, shirt: (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(150, 40); g.lineTo(90, 140); g.lineTo(125, 140); g.lineTo(105, 225); g.lineTo(175, 112); g.lineTo(135, 112); g.fill(); } });
const rich = makeChar({ skin: "#f0c6a4", hair: "slick", hairColor: "#cfcfcf", shirtColor: "#4b2a6b", sleeves: "long", pants: "#2a2233", shoes: "#111", seed: 17, shirt: (g, w, h) => { tie("#e8b830")(g, w, h); g.fillStyle = "#e8b830"; g.font = "bold 70px sans-serif"; g.fillText("$", 26, 200); } });
const doctor = makeChar({ skin: "#c98f68", hair: "bun", hairColor: "#22160f", lashes: true, shirtColor: "#f7fafc", sleeves: "long", pants: "#4fa3a8", shoes: "#ffffff", seed: 18, shirt: (g, w, h) => { g.fillStyle = "#4fa3a8"; g.beginPath(); g.moveTo(w / 2 - 40, 0); g.lineTo(w / 2, 100); g.lineTo(w / 2 + 40, 0); g.fill(); g.strokeStyle = "#444"; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 50, 62, 0.1, Math.PI - 0.1); g.stroke(); g.fillStyle = "#e53935"; g.fillRect(186, 130, 14, 44); g.fillRect(171, 145, 44, 14); } });
const baby = makeChar({ skin: "#f7d6bd", hair: "short", hairColor: "#5a3018", shirtColor: "#ffd1e0", sleeves: "short", pants: "#ffd1e0", shoes: "#ffd1e0", seed: 15 });
const CH = [mia, miaPJ, tiny, dad, dadPJ, kid1, kid2, zoe, dadA, dadB, clerk, boy, racer, rich, doctor, baby];
for (const ch of CH) scene.add(ch.root);
const rbm = (w, h, d, m, r = 0.08) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); x.castShadow = x.receiveShadow = true; return x; };
const sm = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, ...o });
function heartGeo(s, dep) { const p = new THREE.Shape(); p.moveTo(0, -0.9 * s); p.bezierCurveTo(-1.5 * s, 0.1 * s, -0.8 * s, 1.15 * s, 0, 0.45 * s); p.bezierCurveTo(0.8 * s, 1.15 * s, 1.5 * s, 0.1 * s, 0, -0.9 * s); const g = new THREE.ExtrudeGeometry(p, { depth: dep, bevelEnabled: true, bevelSize: 0.06 * s, bevelThickness: 0.06 * s, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -dep / 2); return g; }
// ---- the rule of this world: memories are lights floating above the head ----
const NMAX = 20, HALO = new Map();
const LCOL = ["#ffb31a", "#ff4f9a", "#1fc4ff", "#ffc83d", "#8f66ff", "#35e07a"].map((x) => new THREE.Color(x));
const glowT = cvTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,0.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
for (const ch of CH) {
  const core = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({}), NMAX); core.frustumCulled = false; scene.add(core);
  for (let i = 0; i < NMAX; i++) core.setColorAt(i, LCOL[i % 6].clone().multiplyScalar(2.6));
  const mk = (size, op) => { const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NMAX * 3), 3)); const col = new Float32Array(NMAX * 3); for (let i = 0; i < NMAX; i++) LCOL[i % 6].toArray(col, i * 3); pg.setAttribute("color", new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(pg, new THREE.PointsMaterial({ size, map: glowT, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; scene.add(p); return p; };
  HALO.set(ch, { core, pts: [mk(1.5, 0.75), mk(1.5, 0.75)], c: new THREE.Vector3() });
}
const DEF_N = new Map([[mia, 16], [miaPJ, 16], [dad, 1], [dadPJ, 1], [tiny, 3], [baby, 1], [rich, 0], [zoe, 9], [kid1, 8], [kid2, 8]]);
const glowL = new THREE.PointLight("#ffd890", 0, 16, 1.5); scene.add(glowL);
function haloPos(ch) { return headC(ch).add(V(0, 1.35 * ch.scale, 0)); }
// o: { n, fly: {to:Vector3, t0, stag, dur, keep}, pop: seconds at which the last light is born, glow, big }
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function updateHalo(ch, o, t, lt) {
  const H = HALO.get(ch), on = ch.root.visible, n = on ? (o.n ?? DEF_N.get(ch) ?? 8) : 0, s = o.lone ? 1 : ch.scale, hc = on ? headC(ch) : null;
  H.core.visible = n > 0; for (const p of H.pts) p.visible = n > 0; if (!n) return;
  for (let i = 0; i < NMAX; i++) {
    let r = 0;
    if (i < n) {
      const few = n <= 2; r = few ? 0.2 : 0.125;
      if (few) { const ry = ch.root.rotation.y, off = n === 1 ? 0 : (i ? 0.55 : -0.55) * (o.pop !== undefined ? eio(seg(lt, o.pop - 0.35, 0.5)) : 1); _p.set(Math.cos(ry) * off, 1.32, -Math.sin(ry) * off); }
      else { const a = (i / n) * Math.PI * 2 + t * 0.35, rr = 1.2 + 0.22 * (i % 2); _p.set(Math.cos(a) * rr, 1.0 + 0.3 * (i % 3), Math.sin(a) * rr); }
      _p.y += Math.sin(t * 2 + i * 1.7) * 0.06; _p.multiplyScalar(s).add(hc); r *= s;
      if (o.fly && i >= (o.fly.keep || 0)) { const u = seg(lt, o.fly.t0 + (i - (o.fly.keep || 0)) * (o.fly.stag || 0), o.fly.dur), e = eio(u); _p.lerp(o.fly.to, e); _p.y += Math.sin(e * Math.PI) * 0.8; if (u >= 1) r = 0; else r *= 1 + 0.5 * Math.sin(u * Math.PI); }
      if (o.pop !== undefined && i === n - 1) { const k = seg(lt, o.pop, 0.35); r *= k <= 0 ? 0 : k < 0.6 ? (k / 0.6) * 1.7 : lerp(1.7, 1, (k - 0.6) / 0.4); }
      if (o.big) r *= o.big;
    }
    _m4.compose(_p, _q, _s.setScalar(Math.max(r, 1e-5))); H.core.setMatrixAt(i, _m4);
    for (const pt of H.pts) pt.geometry.attributes.position.setXYZ(i, r > 0.001 ? _p.x : 0, r > 0.001 ? _p.y : -999, r > 0.001 ? _p.z : 0);
  }
  H.core.instanceMatrix.needsUpdate = true;
  for (const pt of H.pts) { pt.geometry.attributes.position.needsUpdate = true; pt.material.size = (n <= 2 ? 2.3 : 1.15) * s * (o.big || 1); }
}
// ---- held props ----
{
  const bag = new THREE.Group(); mia.torso.add(bag); bag.position.set(0, 0.1, -0.85); mia.extras.bag = bag;
  bag.add(rbm(1.6, 1.9, 0.7, sm("#ffb3d1", { roughness: 0.6 }), 0.25));
  const p = rbm(1.1, 0.8, 0.2, sm("#ff7fb0", { roughness: 0.6 }), 0.1); p.position.set(0, -0.4, -0.42); bag.add(p);
  for (const s of [-1, 1]) { const st = rbm(0.22, 1.9, 0.12, sm("#d14f86", { roughness: 0.6 }), 0.05); st.position.set(s * 0.55, 0.2, 1.37); bag.add(st); }
  const hat = new THREE.Group(); hat.position.set(0.1, 1.5, 0.05); hat.rotation.z = -0.15; mia.head.add(hat); mia.extras.hat = hat;
  const hatT = cvTex(128, 128, (g, w, h) => { g.fillStyle = "#4fb8ff"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe14f"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 37) % w, (i * 53) % h, 7, 0, 7); g.fill(); } });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 24), new THREE.MeshStandardMaterial({ map: hatT, roughness: 0.5 })); cone.position.y = 0.5; cone.castShadow = true; hat.add(cone);
  const book = new THREE.Group(); book.position.set(0, -0.15, 1.35); book.rotation.x = -0.25; mia.torso.add(book); mia.extras.book = book;
  const cover = cvTex(384, 512, (g, w, h) => { g.fillStyle = "#ff5d9e"; g.fillRect(0, 0, w, h); g.fillStyle = "#d63f7e"; g.fillRect(0, 0, 40, h); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(80, 90, 260, 170, 20); g.fill(); g.fillStyle = "#3b3b5a"; g.font = "bold 58px Montserrat"; g.textAlign = "center"; g.fillText("DAD", 210, 160); g.fillText("& ME", 210, 228); g.fillStyle = "#ffe14f"; for (const [x, y] of [[100, 340], [210, 390], [310, 330], [130, 450], [290, 450]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); } });
  const cm = new THREE.MeshStandardMaterial({ map: cover, roughness: 0.5 }), pk = sm("#ff5d9e"); const bk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 0.3), [sm("#fff8ea"), pk, sm("#fff8ea"), sm("#fff8ea"), cm, pk]); bk.castShadow = true; book.add(bk);
  const pap = new THREE.Group(); pap.position.set(0, -0.1, 1.3); pap.rotation.x = -0.45; miaPJ.torso.add(pap); miaPJ.extras.paper = pap;
  pap.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.03), sm("#ffffff", { roughness: 0.9 })));
  const ht = new THREE.Mesh(heartGeo(0.42, 0.1), sm("#e0142f", { emissive: "#ff0a30", emissiveIntensity: 0.55, roughness: 0.3 })); ht.position.set(0, 0.35, 0.56); miaPJ.torso.add(ht); miaPJ.extras.heart = ht; ht.castShadow = false;
  const blk = rbm(2.0, 0.9, 1.2, sm("#8fc7e8", { roughness: 0.95 }), 0.25); blk.position.set(0, -0.35, 1.35); miaPJ.torso.add(blk); miaPJ.extras.blanket = blk;
  const cr = new THREE.Group(); cr.position.set(0, -1.95, 0.35); zoe.arms[0].add(cr); zoe.extras.crayon = cr; const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 16), sm("#ff4f4f")); cy.rotation.x = Math.PI / 2; cr.add(cy); const ct = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 16), sm("#ff8f8f")); ct.rotation.x = Math.PI / 2; ct.position.z = 0.6; cr.add(ct);
  const th = new THREE.Group(); th.position.y = 1.42; rich.head.add(th); rich.extras.top = th; const tm = sm("#1b1720", { roughness: 0.35 }); const br = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32), tm); th.add(br); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.6, 1.0, 32), tm); tb.position.y = 0.52; th.add(tb); const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.625, 0.615, 0.22, 32), sm("#e8b830", { metalness: 0.5 })); bd.position.y = 0.18; th.add(bd); th.traverse((x) => { x.castShadow = true; });
}
const dog = new THREE.Group(); scene.add(dog); dog.visible = false;
{
  const f = sm("#c98a4b", { roughness: 0.7 }), d2 = sm("#8a5a2f", { roughness: 0.7 }), w = sm("#fff3e0", { roughness: 0.7 }), bk = sm("#1a1a1a", { roughness: 0.2 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); dog.add(m); return m; };
  add(rbm(1.1, 1.0, 1.9, f, 0.25), 0, 1.15, -0.2); for (const [x, z] of [[-0.35, 0.5], [0.35, 0.5], [-0.35, -0.85], [0.35, -0.85]]) add(rbm(0.35, 0.8, 0.35, f, 0.1), x, 0.4, z);
  add(rbm(1.15, 1.05, 1.0, f, 0.28), 0, 2.05, 0.85); add(rbm(0.62, 0.45, 0.5, w, 0.15), 0, 1.85, 1.45); add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), bk), 0, 2.03, 1.7);
  for (const s of [-1, 1]) { add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), bk), s * 0.3, 2.25, 1.32); add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), w), s * 0.3 + 0.04, 2.3, 1.43); const e = add(rbm(0.3, 0.75, 0.4, d2, 0.12), s * 0.68, 2.2, 0.8); e.rotation.z = s * 0.25; }
  dog.userData.tail = add(rbm(0.25, 0.8, 0.25, d2, 0.1), 0, 1.8, -1.2); const col = add(rbm(1.22, 0.2, 1.05, sm("#e0473c"), 0.08), 0, 1.55, 0.72);
  const tag = cvTex(64, 64, (g) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#333"; g.font = "bold 50px sans-serif"; g.textAlign = "center"; g.fillText("?", 32, 50); }); add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), new THREE.MeshStandardMaterial({ map: tag, roughness: 0.4 })), 0, 1.35, 1.3).rotation.set(Math.PI / 2, Math.PI / 2, 0);
}
function dogAt(set, x, y, z, ry, lt, s = 1) { dog.visible = true; dog.position.set(X[set] + x, y, z); dog.rotation.y = ry; dog.scale.setScalar(s); dog.userData.tail.rotation.set(-0.6, 0, Math.sin(lt * 14) * 0.5); }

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
    const car = new THREE.Group(); car.position.set(62, 0, 8); S.add(car);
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
    const bt = cvTex(1400, 500, (g, w, h) => { g.fillStyle = "#2f5040"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 30; i++) g.fillRect(i * 47, 0, 20, h); g.fillStyle = "rgba(255,255,255,0.92)"; g.font = "bold 78px Montserrat"; g.fillText("My dad is the BEST!", 110, 140); g.font = "60px Montserrat"; g.fillText("Tell us a story about", 140, 280); g.fillText("your kid today!", 140, 400); g.fillStyle = "#ffe066"; g.beginPath(); g.arc(1220, 360, 50, 0, 7); g.fill(); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), sm("#fff", { map: bt, roughness: 0.9 })); board.position.set(0, 6.6, -11.83); S.add(board);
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
    const signT = cvTex(1024, 192, (g, w, h) => { g.fillStyle = "#1e4fa8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd84a"; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = "#fff"; g.font = "bold 92px Montserrat"; g.textAlign = "center"; g.fillText("MAPLE SCHOOL", w / 2, 128); });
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
    picture(S, -3.5, 8.2, -7.95, 0, 4, 1.6, (g, w, h) => { g.fillStyle = "#fff8ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#b0507a"; g.font = "bold 46px Montserrat"; g.textAlign = "center"; g.fillText("Family = Love", w / 2, h / 2 + 16); }, "#c9a47a");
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

  miaPJ.extras.paper.children[0].material.map = RCP.beach.paid; miaPJ.extras.paper.children[0].material.needsUpdate = true;
  // ---- episode props in existing sets ----
  {
    const S = SETS.house; const cake = new THREE.Group(); S.add(cake); REF.cake = cake; cake.position.set(-0.6, REF.tableTop, 0.2); cake.scale.setScalar(0.72);
    const cyl = (r, h, y, m) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), m); x.position.y = y; x.castShadow = x.receiveShadow = true; cake.add(x); };
    cyl(1.35, 0.08, 0.04, sm("#ffffff", { roughness: 0.2 })); cyl(1.1, 0.6, 0.38, sm("#ff9cc4")); cyl(1.13, 0.14, 0.66, sm("#fff6fa")); cyl(0.72, 0.5, 0.96, sm("#ffb9d6")); cyl(0.75, 0.12, 1.2, sm("#fff6fa"));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), sm(["#4fb8ff", "#ffd23f", "#6dee9c"][i % 3])); cd.position.set(Math.cos(a) * 0.5, 1.45, Math.sin(a) * 0.5); cake.add(cd); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), sm("#ffb21e", { emissive: "#ff9a1e", emissiveIntensity: 2.5 })); fl.scale.y = 1.7; fl.position.set(Math.cos(a) * 0.5, 1.76, Math.sin(a) * 0.5); cake.add(fl); }
    // family day banner
    const K = SETS.class; const bn = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.7), new THREE.MeshStandardMaterial({ roughness: 0.8, map: cvTex(1100, 170, (g, w, h) => { g.fillStyle = "#ff5d9e"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe14f"; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillStyle = "#fff"; g.font = "bold 108px Montserrat"; g.textAlign = "center"; g.fillText("FAMILY DAY \u2665", w / 2, 124); }) })); bn.position.set(0, 10.35, -11.7); K.add(bn);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), sm(["#ff5d9e", "#4fb8ff", "#ffd23f"][i % 3], { roughness: 0.2 })); b.scale.y = 1.18; b.position.set((i < 3 ? -7.2 : 6.0) + (i % 3) * 0.6, 9.6 + (i % 2) * 0.8, -11.1); K.add(b); }
    // sports car
    const car = new THREE.Group(); SETS.street.add(car); REF.scar = car; const Y = sm("#ffc21a", { roughness: 0.18, metalness: 0.25 }), G = sm("#1d2733", { roughness: 0.08, metalness: 0.6 }), B = sm("#17181b", { roughness: 0.5 });
    const P = (m, x, y, z, rz = 0) => { m.position.set(x, y, z); m.rotation.z = rz; car.add(m); return m; };
    P(rbm(8.2, 1.0, 3.8, Y, 0.4), 0, 1.15, 0); P(rbm(3.4, 0.5, 3.6, Y, 0.22), 2.3, 1.62, 0, -0.1); P(rbm(3.4, 1.1, 3.1, G, 0.45), -0.7, 2.05, 0); P(rbm(2.4, 0.18, 2.9, Y, 0.08), -0.9, 2.6, 0); P(rbm(0.7, 0.14, 4.0, B, 0.05), -3.7, 2.55, 0); for (const s of [-1, 1]) { P(rbm(0.2, 0.9, 0.14, B, 0.04), -3.6, 2.1, s * 1.4); P(rbm(0.12, 0.3, 0.9, sm("#fff", { emissive: "#dff4ff", emissiveIntensity: 1.6 }), 0.05), 4.06, 1.3, s * 1.2); P(rbm(3.2, 0.1, 0.35, B, 0.03), 2.2, 1.9, s * 0.45, -0.1); }
    P(rbm(0.15, 0.4, 1.4, B, 0.05), 4.06, 0.95, 0); for (const [x, z] of [[-2.6, 1.75], [2.6, 1.75], [-2.6, -1.75], [2.6, -1.75]]) { const wh = P(new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.65, 28), B), x, 0.82, z); wh.rotation.x = Math.PI / 2; const hb = P(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.68, 12), sm("#d8dde3", { metalness: 0.8, roughness: 0.25 })), x, 0.82, z); hb.rotation.x = Math.PI / 2; }
    car.traverse((x) => { x.castShadow = true; });
    // wardrobe in Mia's bedroom (west wall)
    const R = SETS.gran; const w = new THREE.Group(); w.position.set(-8.9 + 1.3, 0, 2.9); w.rotation.y = Math.PI / 2; R.add(w); REF.ward = w; const wd = new THREE.MeshStandardMaterial({ map: planks("#e9d3b0", "#dcc29a", [1, 1]), roughness: 0.6 }), wd2 = new THREE.MeshStandardMaterial({ map: planks("#b98a5e", "#a8774c", [1, 1]), roughness: 0.7 });
    const Q = (ww, h, d, x, y, z, m = wd) => { const b = rbm(ww, h, d, m, 0.05); b.position.set(x, y, z); w.add(b); return b; };
    Q(5, 8.4, 0.15, 0, 4.2, -1.15, wd2); Q(0.2, 8.4, 2.4, -2.5, 4.2, 0); Q(0.2, 8.4, 2.4, 2.5, 4.2, 0); Q(5.3, 0.25, 2.6, 0, 8.45, 0); Q(5, 0.3, 2.4, 0, 0.15, 0); Q(4.8, 0.15, 2.2, 0, 2.3, 0, wd2); Q(4.8, 0.15, 2.2, 0, 5.6, 0, wd2);
    for (const [x, y, c0, hh] of [[-1.2, 6.1, "#ff9cc4", 0.8], [-1.2, 6.8, "#ffe08a", 0.6], [1.2, 6.05, "#a8e0b4", 0.75], [-1.3, 0.75, "#a98bff", 0.8], [1.1, 0.7, "#ffb27a", 0.7]]) { const b = rbm(1.9, hh, 1.7, sm(c0, { roughness: 0.95 }), 0.22); b.position.set(x, y, 0); w.add(b); }
    REF.blanket = rbm(3.6, 1.7, 0.7, sm("#8fc7e8", { roughness: 0.95 }), 0.3); w.add(REF.blanket);
    REF.doorL = new THREE.Group(); REF.doorL.position.set(-2.5, 0, 1.25); w.add(REF.doorL); REF.doorR = new THREE.Group(); REF.doorR.position.set(2.5, 0, 1.25); w.add(REF.doorR);
    for (const [g, s] of [[REF.doorL, 1], [REF.doorR, -1]]) { const d = rbm(2.45, 8.0, 0.14, wd, 0.04); d.position.set(s * 1.24, 4.3, 0); g.add(d); for (const y of [2.4, 6.3]) { const p = rbm(1.7, 3.0, 0.06, sm("#f6e6c8"), 0.03); p.position.set(s * 1.24, y, 0.08); g.add(p); } const k = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), sm("#d4b25a", { metalness: 0.8, roughness: 0.25 })); k.position.set(s * 2.2, 4.2, 0.18); g.add(k); }
    // old cardboard box (moves between the shelf and the floor)
    const bx = new THREE.Group(); R.add(bx); REF.box = bx; const cb = new THREE.MeshStandardMaterial({ roughness: 0.9, map: cvTex(128, 128, (g, ww, h) => { g.fillStyle = "#b98a55"; g.fillRect(0, 0, ww, h); g.fillStyle = "rgba(0,0,0,0.05)"; for (let i = 0; i < 32; i++) g.fillRect(i * 4, 0, 1, h); g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(0, 50, ww, 18); }) });
    const E = (ww, h, d, x, y, z, rx = 0, rz = 0) => { const b = rbm(ww, h, d, cb, 0.02); b.position.set(x, y, z); b.rotation.set(rx, 0, rz); bx.add(b); };
    E(2.4, 0.08, 1.7, 0, 0.04, 0); E(2.4, 1.3, 0.08, 0, 0.65, 0.85); E(2.4, 1.3, 0.08, 0, 0.65, -0.85); E(0.08, 1.3, 1.7, 1.2, 0.65, 0); E(0.08, 1.3, 1.7, -1.2, 0.65, 0); E(2.4, 0.06, 0.8, 0, 1.45, 1.17, -0.55); E(0.8, 0.06, 1.7, 1.5, 1.45, 0, 0, 0.5); E(0.8, 0.06, 1.7, -1.5, 1.45, 0, 0, -0.5);
    REF.boxPapers = new THREE.Group(); bx.add(REF.boxPapers); for (let i = 0; i < 11; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), new THREE.MeshStandardMaterial({ map: RCP[["steps", "word", "beach", "zoo", "bike"][i % 5]].fold, side: THREE.DoubleSide, roughness: 0.9 })); p.position.set(Math.sin(i * 2.3) * 0.62, 1.1 + i * 0.025, Math.cos(i * 1.7) * 0.2); p.rotation.set(-Math.PI / 2 + 0.12 * Math.sin(i * 3), 0.1 * Math.cos(i * 2), Math.sin(i * 1.9) * 0.9); REF.boxPapers.add(p); }
    // loose receipts on the floor + close-up receipt + photo
    REF.loose = new THREE.Group(); R.add(REF.loose); const LK = ["steps", "word", "beach", "zoo", "bike", "tooth", "snow"];
    for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshStandardMaterial({ map: RCP[LK[i % 7]].paid, roughness: 0.9 })); p.rotation.set(-Math.PI / 2, 0, Math.sin(i * 2.7) * 0.7); p.position.set(((i % 5) - 2) * 1.15 + Math.sin(i) * 0.2, 0.1 + i * 0.012, Math.floor(i / 5) * 1.35 - 1.2); p.receiveShadow = true; REF.loose.add(p); }
    REF.rcp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.35), new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: "#ffffff", emissiveIntensity: 0.4 })); REF.rcp.rotation.x = -Math.PI / 2; R.add(REF.rcp);
    const ph = new THREE.Group(); R.add(ph); REF.photo = ph; const card = rbm(1.9, 0.04, 2.3, sm("#fffdf8", { roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.18 }), 0.015); ph.add(card);
    REF.photoF = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.66), new THREE.MeshBasicMaterial()); REF.photoF.rotation.x = -Math.PI / 2; REF.photoF.position.set(0, 0.03, -0.18); ph.add(REF.photoF);
    REF.photoB = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.26), new THREE.MeshStandardMaterial({ map: PHOTO_BACK, roughness: 0.9, emissive: "#ffffff", emissiveMap: PHOTO_BACK, emissiveIntensity: 0.4 })); REF.photoB.rotation.x = -Math.PI / 2; REF.photoB.position.y = 0.03; ph.add(REF.photoB);
  }
  // ================= CANDY SHOP =================
  {
    const S = addSet("shop", 600);
    room(S, { cx: 0, cz: 0, w: 20, d: 18, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#ffffff", "#ffc4da", 6, "#f0b0c8", [4, 4]), roughness: 0.4 }), wall: new THREE.MeshStandardMaterial({ map: paint("#c8f0e4", [1, 1], "stripes"), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#ff9cc4", [1, 1], "dots"), roughness: 0.8 }), lowH: 3.4,
      openings: [{ wall: "W", at: 2, w: 5, h: 5, y0: 3.4, kind: "window", curtains: "#ff9cc4" }, { wall: "E", at: 4, w: 3.8, h: 8, y0: 0, kind: "door", color: "#ff7fb0" }, { wall: "S", at: 0, w: 6, h: 5, y0: 3.4, kind: "window", curtains: "#ff9cc4" }] });
    const ct = rbm(11, 3.0, 2.2, new THREE.MeshStandardMaterial({ map: planks("#ffd7e6", "#ffc4da", [2, 1]), roughness: 0.6 }), 0.1); ct.position.set(0, 1.5, -2.6); S.add(ct); const top = rbm(11.4, 0.25, 2.6, sm("#ffffff", { roughness: 0.2 }), 0.08); top.position.set(0, 3.1, -2.6); S.add(top);
    S.updateMatrixWorld(true); S.userData.solids.push(new THREE.Box3().setFromObject(ct), new THREE.Box3().setFromObject(top));
    const cols = ["#ff4f6d", "#ffd23f", "#4fb8ff", "#6dee9c", "#a98bff", "#ff8c42"];
    for (let r = 0; r < 3; r++) { const y = 4.0 + r * 2.3; const sh = rbm(15, 0.2, 1.4, sm("#ffffff"), 0.05); sh.position.set(0, y, -8.2); S.add(sh);
      for (let i = 0; i < 9; i++) { const x = -6.4 + i * 1.6, col = cols[(i + r * 2) % 6]; const j = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 24), sm(col, { roughness: 0.25 })); j.position.set(x, y + 0.7, -8.2); j.castShadow = true; S.add(j); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.18, 24), sm("#ffffff")); l.position.set(x, y + 1.4, -8.2); S.add(l); const lb = rbm(0.6, 0.45, 0.05, sm("#fffdf5"), 0.02); lb.position.set(x, y + 0.65, -7.64); S.add(lb); } }
    for (const [x, col] of [[-4.4, "#ff4f6d"], [-3.7, "#4fb8ff"], [-4.0, "#ffd23f"]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), sm("#fff")); st.position.set(x, 3.85, -2.4); S.add(st); const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 28), sm(col, { roughness: 0.2 })); lp.rotation.x = Math.PI / 2; lp.position.set(x, 4.6, -2.4); S.add(lp); }
    const wrap = cvTex(256, 96, (g, w, h) => { g.fillStyle = "#e0362f"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 22, h); g.fillRect(w - 22, 0, 22, h); g.fillStyle = "#fff"; g.font = "bold 50px sans-serif"; g.textAlign = "center"; g.fillText("CANDY", w / 2, 66); }); const wm = new THREE.MeshStandardMaterial({ map: wrap, roughness: 0.3 });
    for (let i = 0; i < 5; i++) { const b = rbm(1.7, 0.28, 0.65, [sm("#ffd23f"), sm("#ffd23f"), wm, wm, wm, wm], 0.06); b.position.set(0.1 + (i % 2) * 0.08, 3.38 + Math.floor(i / 2) * 0.3, -2.75 + (i % 2) * 0.72); b.rotation.y = 0.06 * i; S.add(b); }
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.35), new THREE.MeshStandardMaterial({ roughness: 0.7, map: cvTex(520, 270, (g, w, h) => { g.fillStyle = "#fffbe8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ff5d9e"; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16); g.textAlign = "center"; g.fillStyle = "#333"; g.font = "bold 58px Montserrat"; g.fillText("CANDY BAR", w / 2, 98); g.fillStyle = "#e0362f"; g.font = "bold 66px Montserrat"; g.fillText("1 memory", w / 2, 196); }) })); tag.position.set(0.2, 2.2, -1.46); S.add(tag);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 28, 1, true), sm("#dff6ff", { transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); jar.position.set(3.0, 4.1, -2.5); S.add(jar); const jb = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 28), sm("#c9a86a", { metalness: 0.5 })); jb.position.set(3.0, 3.3, -2.5); S.add(jb);
    for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: LCOL[i % 6], toneMapped: false })); o.position.set(3.0 + Math.sin(i * 2.4) * 0.45, 3.6 + (i % 4) * 0.24, -2.5 + Math.cos(i * 2.4) * 0.45); S.add(o); }
    REF.jar = V(603.0, 4.7, -2.5); model(S, "pottedPlant", { h: 5, x: -8.6, z: -5.5 }); model(S, "rugRound", { w: 6, x: 0, z: 3, colors: { carpet: "#ffe08a", carpetDarker: "#f2c95e" } }); ceilingLight(S, -4, 1, 12); ceilingLight(S, 4, 1, 12);
  }
  // ================= HOSPITAL ROOM =================
  {
    const S = addSet("hosp", 700);
    room(S, { cx: 0, cz: 0, w: 20, d: 17, h: 12, floor: new THREE.MeshStandardMaterial({ map: tiles("#eef5f7", "#dcebef", 5, "#c6d8de", [5, 4]), roughness: 0.35 }), wall: new THREE.MeshStandardMaterial({ map: paint("#e4f3f6", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#8fd0d6", [1, 1]), roughness: 0.8 }), lowH: 3.6,
      openings: [{ wall: "N", at: 4.6, w: 4.6, h: 4.6, y0: 4.4, kind: "window", curtains: "#bfe6ea" }, { wall: "W", at: 4, w: 3.8, h: 8, y0: 0, kind: "door", color: "#dff0f2" }, { wall: "E", at: 1, w: 5, h: 4.6, y0: 4, kind: "window", curtains: "#bfe6ea" }] });
    const bed = model(S, "bedSingle", { w: 5.4, sy: 1.5, x: -3, z: -3.6, colors: { wood: "#f4f8fa", woodDark: "#d5e2e6", carpet: "#8ec9ea", carpetWhite: "#ffffff" } }); bed.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(bed); REF.hBox = bb; REF.hMat = topAt(bed, 697, (bb.min.z + bb.max.z) / 2 + 0.5);
    REF.hBlk = rbm(4.2, 1.5, 3.4, new THREE.MeshStandardMaterial({ map: paint("#ffc9dc", [1, 1], "stars"), roughness: 0.95 }), 0.35); S.add(REF.hBlk); { const pw = rbm(3.6, 2.4, 0.9, sm("#ffffff", { roughness: 0.9 }), 0.4); pw.position.set(-3, REF.hMat + 1.0, bb.min.z + 1.0); pw.rotation.x = -0.45; S.add(pw); }
    if (0) for (const s of [-1, 1]) for (const y of [0.5, 1.0]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 10), sm("#cfd8dc", { metalness: 0.7, roughness: 0.25 })); r.rotation.x = Math.PI / 2; r.position.set(-3 + s * ((bb.max.x - bb.min.x) / 2 - 0.05), REF.hMat + y - 0.3, bb.max.z - 2.2); S.add(r); }
    // monitor
    const mon = new THREE.Group(); mon.position.set(-7.6, 0, -5.6); mon.rotation.y = 0.5; S.add(mon); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.4, 12), sm("#b8c4c9", { metalness: 0.6 })); pl.position.y = 2.7; mon.add(pl); const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.2, 24), sm("#8a979c")); ft.position.y = 0.1; mon.add(ft); const mb = rbm(2.8, 2.1, 0.5, sm("#e9eff1"), 0.12); mb.position.y = 6; mon.add(mb);
    const ec = cvTex(256, 180, (g, w, h) => { g.fillStyle = "#06222a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#45f0a0"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 100); for (let k = 0; k < 2; k++) { const x = k * 128; g.lineTo(x + 40, 100); g.lineTo(x + 54, 40); g.lineTo(x + 70, 150); g.lineTo(x + 82, 100); g.lineTo(x + 128, 100); } g.stroke(); g.fillStyle = "#ff5d7a"; g.font = "bold 40px sans-serif"; g.fillText("\u2665 72", 150, 168); }); const es = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshBasicMaterial({ map: ec })); es.position.set(0, 6, 0.27); mon.add(es);
    // memory machine with a big glass heart
    const M = new THREE.Group(); M.position.set(4.4, 0, -5.8); S.add(M); const mbx = rbm(3.4, 3.4, 2.2, sm("#f3f7f9", { roughness: 0.3 }), 0.2); mbx.position.y = 1.7; M.add(mbx); const pn = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.5), new THREE.MeshBasicMaterial({ map: cvTex(432, 240, (g, w, h) => { g.fillStyle = "#0d2a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#bff3ff"; g.textAlign = "center"; g.font = "bold 50px sans-serif"; g.fillText("PRICE", w / 2, 78); g.fillStyle = "#ff6f91"; g.font = "bold 44px sans-serif"; g.fillText("ALL MEMORIES", w / 2, 160); }) })); pn.position.set(0, 2.0, 1.12); M.add(pn);
    REF.bigHeart = new THREE.Mesh(heartGeo(1.15, 0.55), sm("#e0142f", { emissive: "#ff0a30", emissiveIntensity: 0.3, roughness: 0.2 })); REF.bigHeart.position.set(0, 4.75, 0); M.add(REF.bigHeart); REF.heartW = V(704.4, 4.75, -5.6);
    S.updateMatrixWorld(true); S.userData.solids.push(new THREE.Box3().setFromObject(mbx));
    picture(S, -3, 9.0, -8.45, 0, 6.4, 1.5, (g, w, h) => { g.fillStyle = "#2f9fb0"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 25px sans-serif"; g.textAlign = "center"; g.fillText("Children's Hospital", w / 2, h / 2 + 9); }, "#ffffff");
    model(S, "loungeChair", { h: 4.6, x: 7.6, z: 2.6, ry: -1.9, colors: { carpet: "#6cc0c8" } }); model(S, "bear", { h: 1.9, x: -7.4, y: 0, z: -2.0, ry: 0.6 }); model(S, "pottedPlant", { h: 5, x: 8.6, z: -7.0 }); model(S, "sideTableDrawers", { h: 3, x: 0.9, z: -7.3 }); model(S, "plantSmall1", { h: 1.5, x: 0.9, y: 3, z: -7.3 });
    ceilingLight(S, -3, 1, 12); ceilingLight(S, 5, 1, 12); lamp(S, 3.6, 7.5, -2, "#fff0d8", 60, 24, ["night"]); lamp(S, -3, 9.5, 2, "#d8f0ff", 60, 26, ["night"]);
  }
  // ================= DAD'S BEDROOM =================
  {
    const S = addSet("dadr", 800);
    room(S, { cx: 0, cz: 0, w: 18, d: 16, h: 12, floor: new THREE.MeshStandardMaterial({ map: planks("#a87a4e", "#94683f", [4, 4]), roughness: 0.5 }), wall: new THREE.MeshStandardMaterial({ map: paint("#bcd0e6", [1, 1]), roughness: 0.85 }), low: new THREE.MeshStandardMaterial({ map: paint("#f4f1ea", [1, 1]), roughness: 0.7 }), lowH: 3.4,
      openings: [{ wall: "N", at: -5.6, w: 4, h: 4.4, y0: 4, kind: "window", curtains: "#5b7fae" }, { wall: "E", at: 3.5, w: 3.8, h: 8, y0: 0, kind: "door", color: "#f4f1ea" }] });
    const bed = model(S, "bedDouble", { w: 6.6, x: 0, z: -3.9, colors: { carpet: "#5b7fae", carpetWhite: "#ffffff" } }); bed.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(bed); REF.dBox = bb; REF.dMat = topAt(bed, 800, (bb.min.z + bb.max.z) / 2 + 1);
    const qd = bb.max.z + 0.05 - (bb.min.z + 2.95); const q = rbm(5.9, 2.0, qd, sm("#ffffff", { roughness: 0.95, map: cvTex(256, 256, (g, w, h) => { g.fillStyle = "#5b7fae"; g.fillRect(0, 0, w, h); g.fillStyle = "#7f9fc8"; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 26, h); } g.fillStyle = "rgba(255,255,255,0.25)"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, w, 26); }) }), 0.4); q.position.set(0, REF.dMat + 0.78, bb.max.z + 0.05 - qd / 2); S.add(q);
    model(S, "sideTableDrawers", { h: 3, x: 4.9, z: -6.9 }); model(S, "lampRoundTable", { h: 2.6, x: 4.9, y: 3, z: -6.9 }); lamp(S, 4.9, 6.0, -5.6, "#ffc27a", 70, 24, ["night"]); lamp(S, -1, 9.5, 4, "#9fb8ff", 45, 26, ["night"]);
    model(S, "bookcaseOpen", { h: 7.5, x: -7.9, z: 2.5, ry: Math.PI / 2 }); model(S, "rugRectangle", { w: 9, x: 0, z: 3.6, colors: { carpet: "#e8b46a", carpetDarker: "#d69c4c" } }); model(S, "pottedPlant", { h: 5, x: 7.8, z: 6.8 });
    picture(S, 2.2, 8.0, -7.95, 0, 3, 2.4, (g, w, h) => { g.fillStyle = "#fbe7c6"; g.fillRect(0, 0, w, h); fig(g, 90, 200, 1.25, DADF); fig(g, 170, 200, 0.85, MIAF); }, "#c9a47a"); ceilingLight(S, 0, 1, 12);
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
const DADF = { skin: "#e8bd94", shirt: "#2f7fb8", pants: "#4a4438", hair: "#5a3018" };
const MIAF = { shirt: "#ff6fa8", hair: "#5a3018", pants: "#ff9cc4", pig: true };
function scenePic(g, kind) { // 400x360 drawing, origin top-left
  g.save(); g.beginPath(); g.rect(0, 0, 400, 360); g.clip();
  const inn = kind === "steps" || kind === "word" || kind === "tooth"; const gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, inn ? "#ffe9c8" : "#7cc8ff"); gr.addColorStop(1, inn ? "#ffd9a8" : "#dff3ff"); g.fillStyle = gr; g.fillRect(0, 0, 400, 360);
  g.fillStyle = { steps: "#c9905a", word: "#c9905a", tooth: "#c9905a", beach: "#ffe0a0", snow: "#ffffff" }[kind] || "#7ccf5a"; g.fillRect(0, 280, 400, 80);
  const tn = { ...MIAF, pig: false };
  if (kind === "steps") { fig(g, 290, 330, 1.7, DADF); fig(g, 120, 330, 0.9, { ...tn, armsUp: true }); g.fillStyle = "#7a5233"; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(30 + i * 26, 342, 9, 5, 0, 0, 7); g.fill(); } }
  if (kind === "word") { fig(g, 110, 330, 1.7, DADF); fig(g, 285, 330, 0.95, tn); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(215, 60, 160, 90, 30); g.fill(); g.beginPath(); g.moveTo(270, 148); g.lineTo(285, 184); g.lineTo(305, 148); g.fill(); g.fillStyle = "#e0362f"; g.font = "bold 50px Montserrat"; g.textAlign = "center"; g.fillText("Dada!", 295, 122); }
  if (kind === "beach") { g.fillStyle = "#38a9e0"; g.fillRect(0, 200, 400, 85); g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) g.fillRect(i * 90, 230, 50, 6); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(340, 60, 36, 0, 7); g.fill(); g.fillStyle = "#ff5d5d"; g.beginPath(); g.arc(70, 130, 62, Math.PI, 0); g.fill(); g.fillStyle = "#fff"; g.fillRect(67, 130, 7, 180); fig(g, 185, 335, 1.5, DADF); fig(g, 290, 335, 0.95, { ...tn, armsUp: true }); }
  if (kind === "zoo" || kind === "bike" || kind === "tooth" || kind === "snow") { fig(g, 130, 330, 1.6, DADF); fig(g, 270, 330, 1.0, { ...MIAF, armsUp: true }); }
  if (kind === "bike") { g.strokeStyle = "#e0362f"; g.lineWidth = 9; for (const x of [235, 325]) { g.beginPath(); g.arc(x, 312, 26, 0, 7); g.stroke(); } }
  if (kind === "zoo") { g.fillStyle = "#e8b04a"; g.fillRect(345, 110, 28, 220); g.fillRect(320, 90, 60, 32); }
  g.restore();
}
function receipt(kind, title, paid, fold) {
  return cvTex(512, 802, (g, w, h) => {
    g.fillStyle = "#fffdf5"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9e3d2"; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(i * 20, 0); g.lineTo(i * 20 + 10, 12); g.lineTo(i * 20 + 20, 0); g.fill(); }
    g.textAlign = "center"; g.fillStyle = "#333"; g.font = "bold 46px 'Courier New', monospace"; g.fillText("MEMORY RECEIPT", w / 2, 70); g.fillStyle = "#888"; g.fillRect(40, 92, w - 80, 4);
    g.save(); g.translate(56, 112); scenePic(g, kind); g.restore(); g.strokeStyle = "#333"; g.lineWidth = 6; g.strokeRect(56, 112, 400, 360);
    g.fillStyle = "#222"; g.font = "bold 48px Montserrat"; g.fillText(title, w / 2, 545);
    if (fold) { g.fillStyle = "#e2dac6"; g.fillRect(0, 700, w, h - 700); const sg = g.createLinearGradient(0, 670, 0, 702); sg.addColorStop(0, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = sg; g.fillRect(0, 670, w, 32); } else { g.fillStyle = "#888"; g.fillRect(40, 680, w - 80, 4); g.fillStyle = "#e53935"; g.fillRect(40, 716, 14, 44); g.fillRect(25, 731, 44, 14); g.fillStyle = "#12707f"; g.font = "bold 36px sans-serif"; g.fillText("Children's Hospital", w / 2 + 30, 752); }
    if (paid) { g.save(); g.translate(w / 2, 610); g.rotate(-0.12); g.strokeStyle = g.fillStyle = "#d8232a"; g.lineWidth = 10; g.strokeRect(-140, -48, 280, 96); g.font = "bold 84px sans-serif"; g.fillText("PAID", 0, 30); g.restore(); }
  });
}
const RCP = {}; for (const [k, tt] of [["steps", "Her first steps"], ["word", "Her first word"], ["beach", "Trip to the beach"], ["zoo", "Day at the zoo"], ["bike", "Her first bike"], ["tooth", "Her first tooth"], ["snow", "Her first snow"]]) RCP[k] = { open: receipt(k, tt, false, true), fold: receipt(k, tt, true, true), paid: receipt(k, tt, true) };
const PHOTO_BACK = cvTex(620, 754, (g, w, h) => { g.fillStyle = "#fbf5e6"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,90,50,0.08)"; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20); g.fillStyle = "#24407a"; g.textAlign = "center"; g.font = "bold 50px Montserrat"; ["The doctor says", "her heart costs", "every memory", "I have.", "", "Easiest choice", "of my life."].forEach((s, i) => g.fillText(s, w / 2, 120 + i * 78)); g.fillStyle = "#d8232a"; g.font = "bold 54px Montserrat"; g.fillText("- Dad \u2665", w / 2 + 130, 690); });
const PAGES = { one: cvTex(512, 704, (g, w, h) => { g.fillStyle = "#fff8e8"; g.fillRect(0, 0, w, h); g.fillStyle = "#e0362f"; g.font = "bold 54px Montserrat"; g.textAlign = "center"; g.fillText("Page 1: You", w / 2, 84); g.save(); g.translate(56, 130); g.scale(1, 1.25); scenePic(g, "bike"); g.restore(); g.fillStyle = "#3b3b5a"; g.font = "bold 40px Montserrat"; g.fillText("My dad, my hero \u2665", w / 2, 650); }) };
const PAGE_R = cvTex(512, 704, (g, w, h) => { g.fillStyle = "#fff8e8"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(90,130,200,0.35)"; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(30, 100 + i * 60); g.lineTo(w - 30, 100 + i * 60); g.stroke(); } g.fillStyle = "#3b3b5a"; g.font = "bold 39px Montserrat"; ["You hum when", "you cook.", "You're scared", "of bees.", "You laugh when", "you get lost.", "You never let", "go of my hand."].forEach((s, i) => g.fillText(s, 44, 148 + i * 60)); });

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
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 18), sm("#2f8dff", { roughness: 0.2 })); bb.scale.y = 1.18; bb.position.y = 3.25; bb.castShadow = true; bl.add(bb);
}

// ---------------- lighting presets ----------------
function lightPreset(setName, mode) {
  const S = SETS[setName], x = S.userData.x;
  setMode(mode);
  for (const k in SETS) for (const L of SETS[k].userData.lamps) L.l.intensity = k === setName && L.modes.includes(mode) ? L.power * (mode === 'night' ? 0.4 : 1) : 0;
  if (REF.clock) REF.clock.material.map = mode === "night" ? REF.clockNight : REF.clockDay;
  if (REF.billHouse) REF.billHouse.visible = false;
  if (setName === "street" || setName === "gate") {
    scene.background = new THREE.Color("#8fd0ff"); hemi.color.set("#dff1ff"); hemi.groundColor.set("#7aa860"); hemi.intensity = 1.3;
    key.intensity = 2.9; key.color.set("#fff3dc"); key.position.set(x + 25, 45, 35); key.target.position.set(x, 0, 0); scene.environmentIntensity = 0.5; renderer.toneMappingExposure = 1.0; return;
  }
  scene.background = new THREE.Color(mode === "night" ? "#1b2550" : "#a9d8f7");
  if (mode === "night") { hemi.color.set("#8ea0d8"); hemi.groundColor.set("#3a3040"); hemi.intensity = 0.62; key.intensity = 0.5; key.color.set("#9fb4ff"); scene.environmentIntensity = 0.16; renderer.toneMappingExposure = 1.05; }
  else if (mode === "morning") { hemi.color.set("#fff0d8"); hemi.groundColor.set("#a08060"); hemi.intensity = 1.35; key.intensity = 2.1; key.color.set("#ffd7a0"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  else { hemi.color.set("#fffaf0"); hemi.groundColor.set("#a89078"); hemi.intensity = 1.4; key.intensity = 2.0; key.color.set("#fff2dc"); scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 1.05; }
  key.position.set(x + 10, 30, 22); key.target.position.set(x, 0, -2);
}
// ---------------- helpers for shots ----------------
const X = { street: 0, class: 100, gate: 200, house: 300, gran: 500, shop: 600, hosp: 700, dadr: 800 };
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
// ---------------- episode helpers ----------------
function stroll(ch, set, x0, z, vx, lt, sp, s = 1, y = 0.3) { put(ch, set, x0 + vx * lt, y, z, vx >= 0 ? Math.PI / 2 : -Math.PI / 2, s); walk(ch, lt, sp); return ch; }
function TR(ch, o) { return (u) => { const p = ch.root.position; const k = (a, b) => lerp(a, b ?? a, u); return { pos: V(p.x + k(o.dx, o.dx1), k(o.y, o.y1), p.z + k(o.dz, o.dz1)), look: V(p.x + k(o.lx || 0, o.lx1), k(o.ly, o.ly1), p.z + (o.lz || 0)) }; }; }
function pill(ch, text, o = {}) { return { ctr: ch, text, red: !!o.red, at: o.at || 0, big: !!o.big, dx: o.dx, dy: o.dy }; }
const LI = (ch, o) => ({ light: ch, ...o });
function sofaSit(ch, dz, s, lt) { sitOn(ch, REF.sofa, Math.PI / 2, s, s < 1 ? 0.75 : 0.25); ch.root.position.z += dz; idle(ch, lt, 0.3); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; }
function floorSit(ch, set, x, z, ry, lt) { put(ch, set, x, 0.47 * 0.8 - 1.6 + 0.08, z, ry, 0.8); idle(ch, lt, 0.4); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; ch.legs[0].rotation.y = -0.12; ch.legs[1].rotation.y = 0.12; }
function bedSit(ch, lt) { put(ch, "gran", -3.5, REF.granMat + 0.47 * 0.8 - 1.6, REF.granBedBox.max.z - 0.9, 0, 0.8); ch.legs[0].rotation.x = ch.legs[1].rotation.x = -Math.PI / 2; idle(ch, lt, 0.3); ch.arms[0].rotation.set(-0.8, 0, 0.1); ch.arms[1].rotation.set(-0.8, 0, -0.1); }
function lie(ch, set, x, y, zFeet, s, lt) { put(ch, set, x, y + 0.5 * s, zFeet, 0, s); ch.root.rotation.set(-Math.PI / 2, 0, 0); ch.hips.position.y = 2; ch.arms[0].rotation.z = -0.1; ch.arms[1].rotation.z = 0.1; ch.torso.scale.z = 1 + Math.sin(lt * 1.8) * 0.02; }
const wardrobe = (open, blanketOut, boxOn = true) => { REF.doorL.rotation.y = -1.9 * open; REF.doorR.rotation.y = 1.9 * open; REF.blanket.visible = blanketOut < 1; REF.blanket.position.set(0, 3.25 - 0.0 * blanketOut, 0.95 + blanketOut * 1.6); if (boxOn) { REF.box.visible = true; REF.box.position.set(-8.1, 2.38, 2.9); REF.box.rotation.y = Math.PI / 2; REF.box.scale.setScalar(0.84); } };
const FL = V(1.2, 0.12, 4.9); // floor spot (Mia's bedroom) for the close-up inserts
function insert(kind, paid, lt, tPaid) { REF.loose.visible = true; REF.loose.position.set(FL.x, 0, FL.z); REF.rcp.visible = true; const on = paid || lt >= tPaid, k = seg(lt, tPaid, 0.16); REF.rcp.material.map = REF.rcp.material.emissiveMap = on ? (paid ? RCP[kind].paid : RCP[kind].fold) : RCP[kind].open; REF.rcp.material.needsUpdate = true; REF.rcp.position.set(FL.x, 0.55 - (on && !paid ? Math.sin(k * Math.PI) * 0.12 : 0), FL.z); REF.rcp.rotation.z = 0.05; }
const INS = (h0, h1, dz = 0, dx = 0) => (u) => ({ pos: V(500 + FL.x + dx, FL.y + lerp(h0, h1, u), FL.z + dz + 0.7), look: V(500 + FL.x + dx, FL.y + 0.4, FL.z + dz) });
function notebook(z) { const a = REF.album; a.visible = true; REF.pageL.material.map = PAGES.one; REF.pageR.material.map = PAGE_R; REF.pageL.material.needsUpdate = REF.pageR.material.needsUpdate = true; a.position.copy(REF.lap); a.position.z += z; a.rotation.set(0, Math.PI / 2, 0); a.scale.setScalar(0.72); }
const NB = (z0, z1, h0, h1) => (u) => { const p = REF.album.getWorldPosition(new THREE.Vector3()).add(V(0, 0.05, 0)); const q = p.clone().add(V(0, 0, lerp(z0, z1, u))); return { pos: q.clone().add(V(0.7, lerp(h0, h1, u), 0)), look: q }; };
function holdBaby(set, x, z, ry, lt) { put(dad, set, x, 0, z, ry); idle(dad, lt, 0.5); dad.arms[0].rotation.set(-0.95, 0, 0.6); dad.arms[1].rotation.set(-0.95, 0, -0.6); dad.neck.rotation.x = 0.32; put(baby, set, x + Math.sin(ry) * 1.35, 1.75, z + Math.cos(ry) * 1.35, ry, 0.42); baby.legs[0].rotation.x = baby.legs[1].rotation.x = -1.3; baby.arms[0].rotation.set(-1.0 + Math.sin(lt * 7) * 0.2, 0, -0.4); baby.arms[1].rotation.set(-1.4, 0, 0.3); baby.face({ eyes: "closed", mouth: "smile", blush: true }); }
function hospBed(lt) { const s = 0.76, rz = REF.hBox.min.z + 4.7; lie(tiny, "hosp", -3, REF.hMat - 0.1, rz, s, lt); tiny.root.rotation.x = -1.0; REF.hBlk.position.set(-3, REF.hMat + 0.5, rz - 0.35); tiny.face({ eyes: "closed", mouth: "flat" }); }
function bigHeart(lt, k) { const b = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(lt * 7)), 4) * (0.3 + k); REF.bigHeart.scale.setScalar(b); REF.bigHeart.material.emissiveIntensity = 0.15 + k * 0.6; }
function balloonAt(ch) { ch.root.updateMatrixWorld(true); const p = ch.arms[1].localToWorld(V(0, -1.6, 0.2)); REF.balloon.visible = true; REF.balloon.position.copy(p); REF.balloon.scale.setScalar(0.85); }
// start time of a phrase in the voice-over (n-th occurrence)
const nrm = (s) => s.replace(/[\u2019]/g, "'").replace(/[^a-z0-9']/gi, "").toLowerCase();
function P(phrase, n = 1) { const q = phrase.split(" "); let k = 0; for (let i = 0; i < W.length; i++) if (q.every((x, j) => W[i + j] && nrm(W[i + j].w) === x) && ++k === n) return W[i].s; throw new Error("phrase " + phrase); }
// ---------------- SHOTS ----------------
const SH = [];
function S(t, set, light, fov, cam, fn) { SH.push({ t, set, light, fov, cam, fn }); }
// 1 — hook: the lights stream out of a buyer's head into the till
S(0, "shop", "day", 46, C("shop", [6.8, 5.6, 8.4], [0.7, 4.3, -1.2], [6.2, 5.4, 7.6], [0.9, 4.3, -1.3]), (lt) => {
  put(clerk, "shop", 0.6, 0, -4.7, 0); idle(clerk, lt); clerk.face({ eyes: "happy", mouth: "smile" });
  put(racer, "shop", 0.2, 0, 0.6, Math.PI - 0.15); idle(racer, lt); racer.arms[0].rotation.set(-1.2, 0, 0); racer.face({ eyes: "open", mouth: "smile" });
  return [LI(racer, { n: 10, fly: { to: REF.jar, t0: 0.35, stag: 0.32, dur: 0.6, keep: 5 } })];
});
// 2 — you pay with your memories
S(P("you pay with") - 0.1, "shop", "day", 38, F(clerk, { d: 4.4, d1: 4.0, yaw: -0.05, dy: 0.25, ly: 0.35 }), (lt) => {
  put(clerk, "shop", -1.7, 0, -4.7, 0.1); idle(clerk, lt); talk(clerk, lt, { eyes: "happy", mouth: "smile" }); clerk.arms[1].rotation.set(-1.5, 0, -0.2);
  return [{ who: clerk, text: "That's 1 memory, please!", at: 0.1, size: 42 }];
});
// 3 — every memory is a little light
S(P("every memory is") - 0.1, "street", "day", 40, F(zoe, { d: 4.4, d1: 3.5, yaw: -0.25, dy: 0.25, ly: 0.55 }), (lt) => {
  put(zoe, "street", 10, 0.3, 1.8, 0.1, 0.8); idle(zoe, lt); zoe.neck.rotation.x = -0.3; zoe.face({ eyes: "sparkle", mouth: "grin", look: [0, -0.8] }); zoe.arms[0].rotation.set(-2.3, 0, -0.35);
});
// 4 — floating above your head
S(P("floating above") - 0.08, "street", "day", 46, C("street", [10.2, 4.8, 14.5], [10.4, 4.0, 1.5], [10.8, 5.0, 13.2], [10.8, 4.2, 1.5]), (lt) => {
  stroll(dadB, "street", 8.6, 1.0, 0.9, lt, 0.7); dadB.face({ eyes: "happy", mouth: "smile" });
  stroll(zoe, "street", 9.4, 2.7, 0.9, lt, 0.9, 0.8); zoe.face({ eyes: "happy", mouth: "grin" });
  stroll(clerk, "street", 13.4, 0.2, -0.8, lt, 0.8); clerk.face({ eyes: "open", mouth: "smile" });
});
// 5 — a candy bar
S(P("a candy bar") - 0.1, "shop", "day", 40, C("shop", [1.2, 5.4, 4.0], [0.3, 3.0, -2.4], [0.9, 5.0, 3.0], [0.3, 3.0, -2.4]), () => {});
// 6 — costs one boring Monday
S(P("costs one") - 0.05, "shop", "day", 42, F(boy, { d: 4.2, d1: 3.9, yaw: 0.5, dy: 0.3, ly: 0.45 }), (lt) => {
  put(boy, "shop", 0.4, 0, 0.6, 0.15, 0.8); idle(boy, lt); boy.arms[0].rotation.set(-2.5, 0, -0.3); boy.face({ eyes: "happy", mouth: "laugh" });
  return [LI(boy, { n: 8, fly: { to: REF.jar, t0: 0.15, dur: 0.75, keep: 7 } }), { who: boy, text: "Bye bye, Monday!", at: 0.12, size: 48 }];
});
// 7 — a sports car
S(P("a sports car") - 0.08, "street", "day", 54, C("street", [-14.6, 3.4, 19.6], [-17.9, 2.8, 8.0], [-15.2, 3.2, 18.4], [-17.9, 2.8, 8.0]), (lt) => {
  REF.scar.visible = true; REF.scar.position.set(-19.0, 0.04, 7.4); REF.scar.rotation.y = -1.0 + lt * 0.12;
});
// 8 — costs your whole summer
S(P("costs your") - 0.05, "street", "day", 44, F(racer, { d: 4.8, d1: 4.4, yaw: -0.2, dy: 0.25, ly: 0.35 }), (lt) => {
  REF.scar.visible = true; REF.scar.position.set(-20.6, 0.04, 6.0); REF.scar.rotation.y = -0.9;
  put(racer, "street", -16.8, 0.04, 9.6, 0.15); idle(racer, lt); racer.arms[1].rotation.set(-0.2, 0, 0.25);
  const g = lt > 0.8; racer.face({ eyes: g ? "wide" : "happy", mouth: g ? "o" : "grin" });
  return [LI(racer, { n: 12, fly: { to: V(-20.6, 2.2, 6.2), t0: 0.05, stag: 0.05, dur: 0.5, keep: 0 } }), { who: racer, text: "Worth it! Wait... who am I?", at: 0.75, size: 40 }];
});
// 9 — that's why rich people
S(P("that's why") - 0.1, "street", "day", 44, F(rich, { d: 4.9, d1: 4.4, yaw: 0.2, dy: 0.2, ly: -0.2 }), (lt) => {
  put(rich, "street", 10.2, 0.3, 1.6, 0); idle(rich, lt); rich.extras.top.visible = true; rich.face({ eyes: "squint", mouth: "smirk" }); rich.arms[0].rotation.set(-0.5, 0, -0.5);
  dogAt("street", 12.0, 0.3, 2.2, -0.3, lt, 0.85);
  return [pill(rich, "0 memories", { at: 0.35, red: true, dy: -30 })];
});
// 10 — can't remember their own dog's name
S(P("can't remember") - 0.1, "street", "day", 44, C("street", [9.4, 4.0, 14.4], [10.9, 4.9, 1.9], [9.8, 3.9, 13.6], [10.9, 4.8, 1.9]), (lt) => {
  put(rich, "street", 9.7, 0.3, 1.6, 0.9); idle(rich, lt); rich.extras.top.visible = true; rich.neck.rotation.x = 0.25; rich.arms[0].rotation.set(-1.1, 0, 0.1); talk(rich, lt, { eyes: "wide", mouth: "flat", brows: "up" });
  dogAt("street", 12.1, 0.3, 2.8, -0.9, lt, 0.95);
  return [{ who: rich, text: "Come here... uh... Dog?", at: 0.15, size: 42 }];
});
// 11 — Mia had so many lights
S(P("mia had") - 0.1, "street", "day", 40, F(mia, { d: 4.6, d1: 3.9, yaw: 0.25, dy: 0.2, ly: 0.35 }), (lt) => {
  put(mia, "street", 10, 0.3, 1.8, 0, 0.8); idle(mia, lt, 1.4); mia.extras.bag.visible = true; mia.face({ eyes: "sparkle", mouth: "grin", blush: true }); mia.arms[0].rotation.set(-0.4, 0, -0.9); mia.arms[1].rotation.set(-0.4, 0, 0.9);
});
// 12 — she glowed in the dark
S(P("she glowed") - 0.1, "gran", "night", 42, F(miaPJ, { d: 4.6, d1: 4.1, yaw: 0.0, dy: 0.3, ly: 0.3 }), (lt) => {
  put(miaPJ, "gran", 3.0, 0, 0.2, -0.1, 0.8); idle(miaPJ, lt, 1.2); miaPJ.face({ eyes: "happy", mouth: "laugh", blush: true }); miaPJ.arms[0].rotation.set(-0.3, 0, -1.1); miaPJ.arms[1].rotation.set(-0.3, 0, 1.1); wardrobe(0, 0);
  return [LI(miaPJ, { glow: 60, big: 1.25 }), { dim: 0.45 }];
});
// 13 — but her dad had only one
S(P("but her dad had") - 0.05, "house", "morning", 38, F(dad, { d: 4.2, d1: 3.6, yaw: -0.2, dy: 0.2, ly: 0.5 }), (lt) => {
  put(dad, "house", -9.0, 0, 1.2, 0.2); idle(dad, lt); dad.face({ eyes: "open", mouth: "smile" });
  return [pill(dad, "1 memory left", { at: 0.45 })];
});
// 14 — and he forgot everything
S(P("and he forgot") - 0.1, "house", "morning", 40, F(dad, { d: 4.4, d1: 4.0, yaw: 0.35, dy: 0.2, ly: 0.35 }), (lt) => {
  put(dad, "house", -9.0, 0, 1.2, 0.2); idle(dad, lt); dad.neck.rotation.y = Math.sin(lt * 6) * 0.5; dad.arms[0].rotation.set(-0.7, 0, -0.75); dad.arms[1].rotation.set(-0.7, 0, 0.75); talk(dad, lt, { eyes: "wide", mouth: "flat", brows: "up" });
  return [{ who: dad, text: "Where are my glasses?", at: 0.1, size: 46 }];
});
// 15 — he forgot her birthday
S(P("he forgot her birthday") - 0.1, "house", "day", 46, C("house", [1.4, 7.0, 10.6], [1.0, 5.1, -2.6], [1.3, 6.8, 9.6], [1.0, 5.0, -2.6]), (lt) => {
  REF.cake.visible = true; sitOn(mia, REF.chairMom, 0, 0.8, 0.5); idle(mia, lt, 0.4); mia.legs[0].rotation.x = mia.legs[1].rotation.x = -Math.PI / 2; mia.extras.hat.visible = true; mia.face({ eyes: "sad", mouth: "frown", look: [0.7, -0.4] });
  put(dad, "house", 2.9, 0, -4.4, -0.35); idle(dad, lt); talk(dad, lt, { eyes: "happy", mouth: "grin" }); dad.arms[0].rotation.set(-0.9, 0, 0.3);
  return [{ who: dad, text: "Ooh! Whose cake is this?", at: 0.1, size: 42 }];
});
// 16 — he forgot her favorite color
S(P("he forgot her favorite") - 0.1, "house", "day", 42, C("house", [-8.6, 5.2, 10.8], [-9.4, 4.7, -1.4], [-8.7, 5.1, 10.0], [-9.4, 4.7, -1.4]), (lt) => {
  put(dad, "house", -10.6, 0, -1.8, 0.7); idle(dad, lt); dad.face({ eyes: "happy", mouth: "grin" }); dad.arms[1].rotation.set(-1.3, 0, 0.1); balloonAt(dad);
  put(mia, "house", -8.0, 0, -1.2, -0.6, 0.8); idle(mia, lt); mia.face({ eyes: "squint", mouth: "flat", brows: "angry" }); mia.arms[0].rotation.set(-0.8, 0, -0.5); mia.arms[1].rotation.set(-0.8, 0, 0.5);
  return [{ who: mia, text: "It's PINK, Dad.", at: 0.15, size: 46 }];
});
// 17 — he even forgot the way to her school
S(P("he even") - 0.1, "gate", "morning", 46, TR(dad, { dx: 0.2, dx1: 0.0, y: 5.0, dz: 13.6, dz1: 12.8, lx: -0.7, ly: 4.7 }), (lt) => {
  stroll(dad, "gate", 1.8, 1.2, 1.1, lt, 0.75); dad.arms[1].rotation.set(-1.55, 0, 0); dad.face({ eyes: "happy", mouth: "grin" });
  stroll(mia, "gate", -0.7, 2.4, 1.1, lt, 0.9, 0.8); mia.extras.bag.visible = true; mia.face({ eyes: "squint", mouth: "flat" });
  return [{ who: dad, text: "School is this way!", at: 0.2, size: 44 }];
});
// 18 — "Dad, it's on the left!"
S(P("dad it's") - 0.1, "gate", "morning", 40, F(mia, { d: 4.0, d1: 3.6, yaw: -0.35, dy: 0.25, ly: 0.35 }), (lt) => {
  put(mia, "gate", 0.6, 0.3, 2.4, 0.2, 0.8); idle(mia, lt); mia.extras.bag.visible = true; mia.arms[0].rotation.set(-0.3, 0, -1.45); talk(mia, lt, { eyes: "squint", mouth: "smirk" }, "open");
  return [{ who: mia, text: "Dad, it's on the LEFT!", at: 0.08, size: 44 }];
});
// 19 — every single morning
S(P("she'd say") - 0.05, "gate", "morning", 46, C("gate", [1.6, 5.0, 14.6], [1.6, 3.9, 1.2], [1.4, 4.9, 13.4], [1.4, 3.9, 1.2]), (lt) => {
  put(mia, "gate", 0.0, 0.3, 2.2, 0.5, 0.8); idle(mia, lt); mia.extras.bag.visible = true; mia.arms[0].rotation.set(-0.3, 0, -1.45); mia.face({ eyes: "closed", mouth: "smirk" });
  const k = eio(seg(lt, 0.25, 0.7)); put(dad, "gate", 3.0, 0.3, 1.4, lerp(Math.PI / 2, -0.6, k)); idle(dad, lt); dad.face({ eyes: "wide", mouth: "o", brows: "up" });
});
// 20 — he'd just laugh and scratch his head
S(P("he'd just") - 0.1, "gate", "morning", 40, F(dad, { d: 4.6, d1: 4.2, yaw: -0.3, dy: 0.2, ly: 0.35 }), (lt) => {
  put(dad, "gate", 2.6, 0.3, 1.8, 0.0); idle(dad, lt); dad.face({ eyes: "happy", mouth: "laugh", blush: true }); dad.arms[1].rotation.set(-2.85 + Math.sin(lt * 18) * 0.12, 0, -0.24); dad.neck.rotation.z = -0.1;
});
// 21 — "Sorry, sweetie."
S(P("sorry sweetie") - 0.1, "gate", "morning", 40, F(dad, { d: 4.2, d1: 3.8, yaw: -0.3, dy: 0.1, ly: 0.35 }), (lt) => {
  put(dad, "gate", 2.6, 0.3, 1.8, 0.0); idle(dad, lt); talk(dad, lt, { eyes: "happy", mouth: "smile", blush: true });
  return [{ who: dad, text: "Sorry, sweetie!", at: 0.08, size: 48 }];
});
// 22 — "What would I do without you?"
S(P("what would") - 0.1, "gate", "morning", 44, C("gate", [0.4, 4.8, 14.6], [0.2, 4.9, 2.0], [0.2, 4.7, 13.4], [0.2, 4.9, 2.0]), (lt) => {
  put(dad, "gate", -1.0, 0.3, 1.8, 0.35); idle(dad, lt); talk(dad, lt, { eyes: "happy", mouth: "smile" }); dad.arms[1].rotation.set(0, 0, 0.35);
  put(mia, "gate", 1.35, 0.3, 2.2, -0.3, 0.8); idle(mia, lt); mia.extras.bag.visible = true; mia.face({ eyes: "happy", mouth: "smile", blush: true });
  return [{ who: dad, text: "What would I do without you?", at: 0.1, size: 40 }];
});
// ---- family day ----
const audience = (lt) => { for (const [k, i] of [[mia, 0], [zoe, 1], [kid1, 2], [kid2, 4]]) { sitOn(k, REF.studentChairs[i], Math.PI, 0.8, 0.45); idle(k, lt, 0.5); k.legs[0].rotation.x = k.legs[1].rotation.x = -Math.PI / 2; } };
// 23 — then came family day at school
S(P("then came") - 0.1, "class", "day", 48, C("class", [2.6, 7.2, 9.6], [0, 6.0, -6], [2.0, 7.0, 8.0], [0, 6.0, -6]), (lt) => {
  audience(lt); put(dadA, "class", -1.5, 0, -3.6, 0.2); put(dadB, "class", 1.5, 0, -3.6, -0.2); for (const d of [dadA, dadB]) { idle(d, lt); d.face({ eyes: "happy", mouth: "grin" }); } dadA.arms[0].rotation.set(-2.7, 0, -0.3 + Math.sin(lt * 9) * 0.2);
});
// 24 — the other dads told stories about their kids
S(P("the other dads") - 0.1, "class", "day", 42, F(dadA, { d: 4.8, d1: 4.3, yaw: 0.3, dy: 0.2, ly: 0.2 }), (lt) => {
  put(dadA, "class", 0, 0, -3.6, 0); idle(dadA, lt); talk(dadA, lt, { eyes: "happy", mouth: "grin" }, "laugh"); dadA.arms[0].rotation.set(-1.4, 0, -0.5 + Math.sin(lt * 5) * 0.2); dadA.arms[1].rotation.set(-1.4, 0, 0.5 - Math.sin(lt * 5) * 0.2);
  return [{ who: dadA, text: "My boy won 3 trophies!", at: 0.1, size: 42 }];
});
// 25 — "When Zoe was two..."
S(P("when zoe") - 0.1, "class", "day", 40, F(dadB, { d: 4.4, d1: 4.0, yaw: -0.3, dy: 0.2, ly: 0.25 }), (lt) => {
  put(dadB, "class", 0, 0, -3.6, 0); idle(dadB, lt); talk(dadB, lt, { eyes: "happy", mouth: "grin" }); dadB.arms[0].rotation.set(-0.7, 0, 0.1); dadB.arms[1].rotation.set(-1.5, 0, 0.2);
  return [{ who: dadB, text: "When Zoe was two...", at: 0.08, size: 46 }];
});
// 26 — "...she ate a crayon!"
S(P("she ate") - 0.1, "class", "day", 40, F(zoe, { d: 3.9, d1: 3.5, yaw: -0.3, dy: 0.25, ly: 0.35 }), (lt) => {
  put(zoe, "class", 0, 0, -3.4, 0, 0.8); idle(zoe, lt); zoe.extras.crayon.visible = true; zoe.arms[0].rotation.set(-1.55, 0, 0.3); zoe.face({ eyes: "wide", mouth: "wobble", blush: true });
  return [{ who: zoe, text: "Daaad! Stop!", at: 0.12, size: 48 }];
});
// 27 — everybody laughed
S(P("everybody laughed") - 0.1, "class", "day", 44, C("class", [5.6, 5.6, -8.0], [6.7, 4.1, 3.6], [5.9, 5.5, -7.2], [6.7, 4.1, 3.6]), (lt) => {
  const b = Math.abs(Math.sin(lt * 9)) * 0.07; sitOn(kid1, REF.studentChairs[2], Math.PI, 0.8, 0.45); kid1.root.position.y += b; put(kid2, "class", 5.1, b, 4.0, Math.PI, 0.8); for (const k of [kid1, kid2]) k.face({ eyes: "happy", mouth: "laugh" }); kid2.arms[0].rotation.set(-2.3, 0, 0.2); kid1.arms[1].rotation.set(-1.6, 0, 0);
});
// 28 — then it was her dad's turn
S(P("then it was") - 0.1, "class", "day", 40, F(mia, { d: 4.2, d1: 3.8, yaw: 0.25, dy: 0.3, ly: 0.3 }), (lt) => {
  sitOn(mia, REF.studentChairs[0], Math.PI, 0.8, 0.45); idle(mia, lt); mia.legs[0].rotation.x = mia.legs[1].rotation.x = -Math.PI / 2; mia.face({ eyes: "sparkle", mouth: "grin", blush: true }); const cl = Math.sin(lt * 16) * 0.12; mia.arms[0].rotation.set(-1.7, 0, 0.35 + cl); mia.arms[1].rotation.set(-1.7, 0, -0.35 - cl);
  return [{ who: mia, text: "Go, Dad!", at: 0.2, size: 52 }];
});
// 29 — he stood up
S(P("he stood") - 0.1, "class", "day", 44, F(dad, { d: 5.0, d1: 4.6, yaw: 0.25, dy: 0.0, ly: 0.1 }), (lt) => {
  put(dad, "class", 0, 0, -3.6, 0); idle(dad, lt); dad.face({ eyes: "wide", mouth: "smile", brows: "up" }); dad.arms[0].rotation.x = -0.12; dad.arms[1].rotation.x = -0.12;
});
// 30 — he opened his mouth
S(P("he opened") - 0.05, "class", "day", 36, F(dad, { d: 3.7, d1: 3.1, yaw: -0.15, dy: 0.1, ly: 0.35 }), (lt) => {
  put(dad, "class", 0, 0, -3.6, 0); idle(dad, lt, 0.5); dad.face({ eyes: "wide", mouth: lt > 0.2 ? "o" : "flat", brows: "up" });
});
// 31 — and nothing came out
S(P("nothing came") - 0.2, "class", "day", 46, C("class", [-3.8, 7.4, 8.8], [0, 4.6, -3.6], [-3.4, 7.0, 7.6], [0, 4.7, -3.6]), (lt) => {
  audience(lt); put(dad, "class", 0, 0, -3.6, -0.1); idle(dad, lt, 0.4); dad.face({ eyes: "wide", mouth: "flat", brows: "sad" });
  return [{ who: dad, text: ". . .", at: 0.12, size: 64 }];
});
// 32 — "He doesn't know anything about her"
S(P("he doesn't") - 0.1, "class", "day", 42, C("class", [3.6, 4.9, -7.2], [4.0, 4.2, 2.6], [3.7, 4.8, -6.4], [4.0, 4.2, 2.6]), (lt) => {
  put(kid1, "class", 5.2, 0, 2.6, Math.PI + 0.6, 0.8); put(kid2, "class", 2.9, 0, 2.6, Math.PI - 0.4, 0.8); idle(kid1, lt); idle(kid2, lt); kid1.arms[1].rotation.set(-1.9, 0, -0.35); talk(kid1, lt, { eyes: "squint", mouth: "smirk", look: [0.6, 0] }); kid2.face({ eyes: "wide", mouth: "o", look: [-0.6, 0] });
  return [{ who: kid1, text: "He knows NOTHING about her!", at: 0.1, size: 40 }];
});
// 33 — a boy whispered (Mia hears it)
S(P("a boy") - 0.1, "class", "day", 36, F(mia, { d: 3.7, d1: 3.2, yaw: -0.2, dy: 0.2, ly: 0.2 }), (lt) => {
  sitOn(mia, REF.studentChairs[0], Math.PI, 0.8, 0.45); mia.legs[0].rotation.x = mia.legs[1].rotation.x = -Math.PI / 2; mia.neck.rotation.x = 0.12; mia.face({ eyes: "sad", mouth: "wobble", blush: true, tears: seg(lt, 0, 0.7) * 0.8 });
});
// 34 — Mia ran all the way home
S(P("mia ran") - 0.05, "street", "day", 46, TR(mia, { dx: 5.4, dx1: 5.0, y: 3.8, dz: 9.4, dz1: 8.8, lx: 0.5, ly: 3.0 }), (lt) => {
  stroll(mia, "street", 8.0, 1.8, 3.6, lt, 2.1, 0.8); mia.root.rotation.x = 0.0; mia.extras.bag.visible = true; mia.face({ eyes: "closed", mouth: "wobble", brows: "sad", tears: 1 });
});
// 35 — "You spent them all!"
const fight = (who) => { put(mia, "house", -10.0, 0, 5.4, Math.PI / 2 + 0.1, 0.8); put(dad, "house", -7.0, 0, 5.2, -Math.PI / 2); if (who) for (const k of [mia, dad]) if (k !== who) k.root.visible = false; };
S(P("you spent them") - 0.1, "house", "day", 38, F(mia, { d: 3.9, d1: 3.4, yaw: 0.35, dy: 0.2, ly: 0.35 }), (lt) => {
  fight(mia); idle(mia, lt, 1.5); talk(mia, lt, { eyes: "squint", mouth: "frown", brows: "angry", tears: 0.9 }, "open"); mia.arms[0].rotation.set(-0.5, 0, -0.5); mia.arms[1].rotation.set(-0.5, 0, 0.5); dad.face({ eyes: "sad", mouth: "o" });
  return [{ who: mia, text: "You spent them ALL!", at: 0.05, size: 50 }];
});
// 36 — she screamed (dad's reaction)
S(P("she screamed") - 0.1, "house", "day", 40, F(dad, { d: 4.2, d1: 3.8, yaw: 0.35, dy: 0.05, ly: 0.35 }), (lt) => {
  fight(dad); idle(dad, lt); dad.face({ eyes: "wide", mouth: "o", brows: "sad" });
});
// 37 — "You spent every memory of me!"
S(P("you spent every") - 0.1, "house", "day", 36, F(mia, { d: 3.3, d1: 2.9, yaw: 0.3, dy: 0.15, ly: 0.25 }), (lt) => {
  fight(mia); idle(mia, lt, 1.5); talk(mia, lt, { eyes: "sad", mouth: "wobble", brows: "sad", tears: 1 }, "open"); dad.face({ eyes: "sad", mouth: "flat" });
  return [{ who: mia, text: "Every memory of ME!", at: 0.1, size: 48 }];
});
// 38 — "What did you even buy?"
S(P("what did you") - 0.1, "house", "day", 46, C("house", [-8.9, 5.4, -6.6], [-8.5, 4.7, 5.2], [-8.8, 5.3, -5.8], [-8.5, 4.7, 5.2]), (lt) => {
  fight(); mia.root.position.x += 0.35; dad.root.position.x -= 0.3; idle(mia, lt); idle(dad, lt); talk(mia, lt, { eyes: "squint", mouth: "frown", brows: "angry", tears: 1 }, "open"); mia.arms[1].rotation.set(-1.3, 0, 0.1); dad.face({ eyes: "sad", mouth: "flat" });
  return [{ who: mia, text: "What did you even BUY?", at: 0.05, size: 44 }];
});
// 39 — her dad looked down at the floor
S(P("her dad looked") - 0.1, "house", "day", 40, F(dad, { d: 4.3, d1: 3.9, yaw: -0.4, dy: -0.1, ly: 0.2 }), (lt) => {
  fight(dad); idle(dad, lt, 0.5); dad.neck.rotation.x = 0.42 * eio(seg(lt, 0, 0.6)); dad.face({ eyes: "sad", mouth: "frown", look: [0, 0.8] });
});
// 40 — "I don't remember"
S(P("i don't remember") - 0.1, "house", "day", 36, F(dad, { d: 3.5, d1: 3.1, yaw: 0.25, dy: 0.05, ly: 0.35 }), (lt) => {
  fight(dad); idle(dad, lt, 0.5); dad.neck.rotation.x = 0.15; talk(dad, lt, { eyes: "sad", mouth: "flat", brows: "sad", tears: 0.35 });
  return [{ who: dad, text: "I don't remember.", at: 0.05, size: 48 }];
});
// 41 — and it was the truth
S(P("and it was") - 0.1, "house", "day", 38, F(dad, { d: 3.3, d1: 3.9, yaw: 0.1, dy: 0.3, ly: 0.6 }), (lt) => {
  fight(dad); idle(dad, lt, 0.5); dad.face({ eyes: "closed", mouth: "frown", brows: "sad", tears: 0.6 });
});
// ---- the night ----
// 42 — that night, Mia couldn't sleep
S(P("that night") - 0.1, "gran", "night", 44, C("gran", [4.6, 5.2, 7.4], [-3.4, 3.6, -1.5], [3.8, 5.0, 6.4], [-3.4, 3.6, -1.5]), (lt) => {
  wardrobe(0, 0); bedSit(miaPJ, lt); miaPJ.face({ eyes: "open", mouth: "flat", brows: "sad", look: [0.3, -0.4] }); return [LI(miaPJ, { glow: 22 })];
});
// 43 — she opened the closet to get a blanket
S(P("she opened") - 0.1, "gran", "night", 46, C("gran", [2.8, 5.8, 6.4], [-6.4, 3.8, 2.9], [1.8, 5.6, 5.8], [-6.4, 3.8, 2.9]), (lt) => {
  wardrobe(eio(seg(lt, 0.15, 0.7)), 0); put(miaPJ, "gran", -4.0, 0, 2.9, -Math.PI / 2, 0.8); idle(miaPJ, lt); const u = seg(lt, 0, 0.8); miaPJ.arms[0].rotation.set(-1.3, 0, -0.5 * u); miaPJ.arms[1].rotation.set(-1.3, 0, 0.5 * u); return [LI(miaPJ, { glow: 25 })];
});
// 44 — behind it, she found an old box
S(P("behind it") - 0.1, "gran", "night", 42, C("gran", [-0.6, 5.8, 5.0], [-7.4, 3.5, 2.9], [-2.0, 5.4, 4.2], [-7.6, 3.3, 2.9]), (lt) => {
  const u = eio(seg(lt, 0.0, 0.6)); wardrobe(1, 0); REF.blanket.position.set(0 + u * 1.2, 3.25 - u * 2.6, 1.0 + u * 1.2); return [{ glowAt: V(495, 6.6, 3.4), power: 30 }];
});
// 45 — full of receipts
S(P("full of") - 0.15, "gran", "night", 42, C("gran", [-1.2, 5.6, 6.6], [-1.6, 1.4, 4.2], [-1.4, 4.4, 5.6], [-1.6, 1.4, 4.1]), (lt) => {
  wardrobe(1, 1); REF.box.position.set(-1.6, 0.03, 4.2); REF.box.scale.setScalar(1); REF.box.rotation.y = 0.1; return [{ glowAt: V(498.4, 4.4, 3.4), power: 22 }];
});
// 46-48 — paid receipts
const rcpShot = (ph, kind, paidN) => { const t0 = P(ph) - 0.08; S(t0, "gran", "night", 40, INS(4.7, 4.1, 0.1, 0), (lt) => { wardrobe(1, 1); REF.box.visible = false; insert(kind, false, lt, P("paid", paidN) - t0); return [{ glowAt: V(500.6, 4.8, 6.9), power: 14 }]; }); };
rcpShot("her first steps", "steps", 1); rcpShot("her first word", "word", 2); rcpShot("their trip", "beach", 3);
// 49 — and every receipt came from the same place
S(P("and every receipt") - 0.1, "gran", "night", 44, C("gran", [-0.8, 4.4, 7.7], [-1.5, 2.7, 1.8], [-0.9, 4.2, 7.2], [-1.5, 2.7, 1.8]), (lt) => {
  wardrobe(1, 1); REF.box.position.set(-4.0, 0.03, 2.6); REF.box.scale.setScalar(1); REF.box.rotation.y = 0.5; REF.loose.visible = true; REF.loose.position.set(-1.0, 0, 4.4); floorSit(miaPJ, "gran", -1.3, 1.2, 0.0, lt); miaPJ.extras.paper.visible = true; miaPJ.arms[0].rotation.set(-1.0, 0, 0.3); miaPJ.arms[1].rotation.set(-1.0, 0, -0.3); miaPJ.neck.rotation.x = 0.35; miaPJ.face({ eyes: "wide", mouth: "o", brows: "up", look: [0, 0.6] }); return [LI(miaPJ, { glow: 25 })];
});
// 50 — the children's hospital
S(P("the children's") - 0.1, "gran", "night", 34, INS(4.9, 4.2, 0.85, 0.1), (lt) => { wardrobe(1, 1); REF.box.visible = false; insert("beach", true, lt, 0); return [{ glowAt: V(500.6, 4.8, 6.9), power: 14 }]; });
// 51 — at the bottom, there was a photo
S(P("at the bottom") - 0.1, "gran", "night", 40, C("gran", [-1.4, 6.0, 6.2], [-1.6, 1.0, 4.1], [-1.5, 5.0, 5.4], [-1.6, 1.2, 4.15]), (lt) => {
  wardrobe(1, 1); REF.box.position.set(-1.6, 0.03, 4.2); REF.box.rotation.y = 0.05; REF.box.scale.setScalar(1); REF.boxPapers.visible = false; REF.photo.visible = true; REF.photoB.visible = false; REF.photo.position.set(-1.6, lerp(0.25, 1.5, eio(seg(lt, 0.3, 0.8))), 4.2); REF.photo.rotation.set(0, 0.06, 0); REF.photo.scale.setScalar(0.72); return [{ glowAt: V(498.4, 4.4, 3.4), power: 22 }];
});
// 52 — a tiny girl in a hospital bed (flashback)
S(P("a tiny girl") - 0.08, "hosp", "day", 44, C("hosp", [-0.4, 7.0, 5.2], [-2.9, 5.6, -5.0], [-1.7, 6.5, 1.6], [-3.0, 5.2, -5.6]), (lt) => { hospBed(lt); bigHeart(lt, 0); return [{ flash: 0.4 }]; });
// 53 — it was her
S(P("it was her", 2) - 0.1, "gran", "night", 36, F(miaPJ, { d: 3.4, d1: 3.0, yaw: 0.2, dy: 0.1, ly: 0.2 }), (lt) => {
  wardrobe(1, 1); floorSit(miaPJ, "gran", -1.3, 2.4, 0.0, lt); miaPJ.face({ eyes: "wide", mouth: "wobble", brows: "up", tears: seg(lt, 0, 0.5) * 0.8 }); return [LI(miaPJ, { glow: 25 })];
});
// 54 — and on the back, her dad had written
S(P("and on the back") - 0.1, "gran", "night", 40, INS(4.6, 3.9, 0.0, 0), (lt) => {
  REF.box.visible = false; REF.photo.visible = true; REF.photo.position.set(FL.x, 0.5, FL.z); REF.photo.scale.setScalar(0.9); const k = eio(seg(lt, 0.15, 0.45)); REF.photo.rotation.set(0, 0, 0); REF.photo.scale.x = 0.9 * Math.max(0.03, Math.abs(1 - 2 * k)); REF.photoF.visible = k < 0.5; REF.photoB.visible = k >= 0.5; return [{ glowAt: V(500.6, 4.8, 6.9), power: 14 }];
});
// 55 — "The doctor says"
S(P("the doctor") - 0.08, "hosp", "night", 50, C("hosp", [2.4, 5.2, 8.2], [2.3, 4.8, -1.6], [2.3, 5.0, 7.6], [2.3, 4.8, -1.6]), (lt) => {
  hospBed(lt); bigHeart(lt, 0); put(doctor, "hosp", 3.9, 0, -1.6, -0.75); idle(doctor, lt); talk(doctor, lt, { eyes: "sad", mouth: "flat", brows: "sad" }); doctor.arms[1].rotation.set(-0.9, 0, 0.1);
  put(dad, "hosp", 0.8, 0, -1.4, 0.85); idle(dad, lt); dad.face({ eyes: "sad", mouth: "o", brows: "sad" });
  return [{ flash: 0.3 }, LI(dad, { n: 16 }), { who: doctor, text: "Her heart is very sick.", at: 0.05, size: 42 }];
});
// 56 — "her heart costs every memory I have"
S(P("her heart costs") - 0.08, "hosp", "night", 46, C("hosp", [0.2, 5.4, 6.8], [2.6, 4.5, -3.6], [0.6, 5.2, 6.0], [2.7, 4.5, -3.6]), (lt) => {
  hospBed(lt); put(dad, "hosp", 1.4, 0, -1.6, 2.3); idle(dad, lt); dad.neck.rotation.x = -0.1; dad.arms[0].rotation.set(-1.35, 0, 0.1); dad.arms[1].rotation.set(-1.35, 0, -0.1); dad.face({ eyes: "closed", mouth: "smile", tears: 0.8 }); bigHeart(lt, seg(lt, 0.3, 1.4));
  return [LI(dad, { n: 16, fly: { to: REF.heartW, t0: 0.1, stag: 0.075, dur: 0.6, keep: 1 } })];
});
// 57 — "Easiest choice of my life."
S(P("easiest choice") - 0.08, "hosp", "night", 38, F(dad, { d: 3.9, d1: 3.4, yaw: 0.2, dy: 0.15, ly: 0.45 }), (lt) => {
  hospBed(lt); bigHeart(lt, 1); put(dad, "hosp", 2.2, 0, -1.6, 0.1); idle(dad, lt, 0.5); talk(dad, lt, { eyes: "happy", mouth: "smile", tears: 1, blush: true });
  return [pill(dad, "1 memory left", { at: 0.15 })];
});
// 58 — Mia put her hand on her chest
S(P("mia put") - 0.05, "gran", "night", 38, F(miaPJ, { d: 4.0, d1: 3.5, yaw: -0.2, dy: 0.1, ly: -0.1 }), (lt) => {
  put(miaPJ, "gran", -1.0, 0, 2.6, 0.1, 0.8); idle(miaPJ, lt, 0.5); const u = eio(seg(lt, 0.1, 0.6)); miaPJ.arms[0].rotation.set(lerp(0, -0.85, u), 0, lerp(0, 0.95, u)); miaPJ.neck.rotation.x = 0.25; miaPJ.face({ eyes: "sad", mouth: "wobble", tears: 1, look: [0, 0.7] }); miaPJ.extras.heart.visible = true; wardrobe(1, 1); REF.box.visible = false; return [LI(miaPJ, { glow: 25 })];
});
// 59 — her heart was beating
S(P("her heart was") - 0.08, "gran", "night", 34, F(miaPJ, { d: 3.0, d1: 2.4, yaw: 0.1, dy: -0.9, ly: -1.3 }), (lt) => {
  put(miaPJ, "gran", -1.0, 0, 2.6, 0.1, 0.8); miaPJ.neck.rotation.x = 0.25; miaPJ.face({ eyes: "closed", mouth: "smile", tears: 1 }); miaPJ.extras.heart.visible = true; const b = Math.pow(Math.max(0, Math.sin(lt * 8.5)), 3); miaPJ.extras.heart.scale.setScalar(1 + 0.35 * b); wardrobe(1, 1); REF.box.visible = false; return [LI(miaPJ, { glow: 25 }), { heart: b }];
});
// 60 — he didn't forget her
S(P("he didn't") - 0.1, "gran", "night", 36, F(miaPJ, { d: 3.4, d1: 3.0, yaw: 0.25, dy: 0.1, ly: 0.2 }), (lt) => {
  put(miaPJ, "gran", -1.0, 0, 2.6, 0.1, 0.8); idle(miaPJ, lt, 0.8); miaPJ.arms[0].rotation.set(-0.85, 0, 0.95); miaPJ.extras.heart.visible = true; miaPJ.face({ eyes: "wide", mouth: "wobble", brows: "sad", tears: 1 }); wardrobe(1, 1); REF.box.visible = false; return [LI(miaPJ, { glow: 25 })];
});
// 61 — he saved her
S(P("he saved") - 0.1, "hosp", "night", 44, C("hosp", [0.4, 6.4, 6.2], [-0.7, 5.5, -5.0], [0.2, 6.2, 5.4], [-0.7, 5.4, -5.0]), (lt) => {
  hospBed(lt); tiny.face({ eyes: "happy", mouth: "smile", blush: true }); bigHeart(lt, 1); put(dad, "hosp", 1.1, 0, -5.0, -Math.PI / 2 + 0.75); idle(dad, lt, 0.5); dad.neck.rotation.x = 0.3; dad.arms[1].rotation.x = -0.3; dad.arms[0].rotation.x = -0.3; dad.face({ eyes: "happy", mouth: "smile", tears: 1 }); return [{ flash: 0.3 }];
});
// ---- the last light ----
// 62 — she ran to his room
S(P("she ran to") - 0.1, "gran", "night", 46, C("gran", [7.0, 5.0, 15.2], [-1, 3.4, 12.4], [6.6, 4.9, 14.9], [1, 3.4, 12.4]), (lt) => {
  stroll(miaPJ, "gran", -4.6, 12.4, 4.4, lt, 1.9, 0.8, 0); miaPJ.face({ eyes: "wide", mouth: "o", tears: 1 }); return [LI(miaPJ, { glow: 30 })];
});
const dadBed = (lt) => { lie(dadPJ, "dadr", 0, REF.dMat + 0.5, REF.dBox.min.z + 1.1 + 5.2, 1, lt); dadPJ.face({ eyes: "closed", mouth: lt % 2.4 < 1.2 ? "o" : "flat" }); };
// 63 — her dad was asleep
S(P("her dad was") - 0.1, "dadr", "night", 46, C("dadr", [3.0, 9.0, 4.4], [0.3, 4.0, -4.8], [2.4, 8.6, 3.4], [0.3, 4.0, -5.0]), (lt) => { dadBed(lt); return [LI(dadPJ, { glow: 45 })]; });
// 64 — his one last light above his head
S(P("his one last") - 0.1, "dadr", "night", 40, (u) => { const p = haloPos(dadPJ); return { pos: p.clone().add(V(lerp(2.2, 1.6, u), lerp(3.4, 2.7, u), lerp(6.0, 5.0, u))), look: p.clone().add(V(0, -0.7, 0)) }; }, (lt) => { dadBed(lt); return [LI(dadPJ, { glow: 45, big: 1.25 })]; });
// 65 — she looked inside
S(P("she looked") - 0.1, "dadr", "night", 38, F(miaPJ, { d: 4.0, d1: 3.2, yaw: 0.5, dy: 0.1, ly: 0.1 }), (lt) => {
  dadBed(lt); dadPJ.root.visible = false; put(miaPJ, "dadr", 4.6, 0, -3.4, -Math.PI / 2 + 0.5, 0.8); idle(miaPJ, lt, 0.5); miaPJ.face({ eyes: "sparkle", mouth: "o", tears: 0.8, look: [0.5, 0] }); return [LI(miaPJ, { n: 0 }), { glowAt: V(803.5, 3.3, -2.45), power: 16, orb: true }];
});
// 66 — it was the day she was born
S(P("it was the day") - 0.08, "hosp", "day", 42, F(dad, { d: 5.0, d1: 4.4, yaw: 0.25, dy: 0.2, ly: -0.2 }), (lt) => {
  holdBaby("hosp", 2.4, 0.4, 0.0, lt); dad.face({ eyes: "sparkle", mouth: "smile", tears: 0.8, blush: true }); REF.hBlk.visible = true; REF.hBlk.position.set(-3, REF.hMat + 0.1, REF.hBox.max.z - 2.4); bigHeart(0, 0); return [{ flash: 0.5 }, LI(dad, { n: 12 }), LI(baby, { n: 0 })];
});
// 67 — the only one he refused to sell
S(P("the only one") - 0.1, "dadr", "night", 38, (u) => { const p = haloPos(dadPJ); return { pos: p.clone().add(V(lerp(-1.6, -1.0, u), lerp(2.8, 2.3, u), lerp(7.4, 6.4, u))), look: p.clone().add(V(0.2, -0.7, 0)) }; }, (lt) => {
  dadBed(lt); dadPJ.face({ eyes: "closed", mouth: "smile" }); return [LI(dadPJ, { glow: 45, big: 1.25 }), pill(dadPJ, "NOT FOR SALE", { at: 0.35 })];
});
// ---- the next morning ----
const couch = (lt) => { sofaSit(dad, 1.45, 1, lt); sofaSit(mia, -1.35, 0.8, lt); };
// 68 — the next morning
S(P("the next morning") - 0.1, "house", "morning", 50, C("house", [13.4, 5.8, -3.6], [6.6, 4.6, 4.0], [13.0, 5.7, -3.2], [6.6, 4.5, 4.0]), (lt) => {
  couch(lt); const u = eout(seg(lt, 0.75, 0.4)); mia.root.position.y += (1 - u) * 1.2; mia.arms[0].rotation.set(-1.0, 0, 0.35); mia.arms[1].rotation.set(-1.0, 0, -0.35); mia.extras.book.visible = true; mia.face({ eyes: "happy", mouth: "grin" }); dad.face({ eyes: "open", mouth: "smile" }); if (lt < 0.72) mia.root.visible = false;
});
// 69 — with a big notebook
S(P("with a big") - 0.1, "house", "morning", 38, F(mia, { d: 3.9, d1: 3.3, yaw: -0.15, dy: -0.1, ly: -0.6 }), (lt) => {
  couch(lt); mia.arms[0].rotation.set(-1.0, 0, 0.35); mia.arms[1].rotation.set(-1.0, 0, -0.35); mia.extras.book.visible = true; mia.face({ eyes: "happy", mouth: "smile", blush: true });
});
// 70 — "What's that?" he asked
S(P("what's that") - 0.1, "house", "morning", 38, F(dad, { d: 4.0, d1: 3.6, yaw: 0.3, dy: 0.15, ly: 0.4 }), (lt) => {
  couch(lt); dad.neck.rotation.y = 0.35; talk(dad, lt, { eyes: "open", mouth: "smile", brows: "up", look: [0.6, 0.3] }); return [{ who: dad, text: "What's that?", at: 0.08, size: 50 }];
});
// 71 — "It's us," she said
S(P("it's us") - 0.1, "house", "morning", 38, F(mia, { d: 3.7, d1: 3.3, yaw: -0.3, dy: 0.1, ly: 0.2 }), (lt) => {
  couch(lt); mia.neck.rotation.y = -0.35; mia.extras.book.visible = true; mia.arms[0].rotation.set(-1.0, 0, 0.35); mia.arms[1].rotation.set(-1.0, 0, -0.35); talk(mia, lt, { eyes: "happy", mouth: "smile", blush: true }); return [{ who: mia, text: "It's us.", at: 0.08, size: 56 }];
});
// 72 — "You forgot, Dad."
S(P("you forgot") - 0.1, "house", "morning", 46, C("house", [13.2, 5.6, -3.4], [6.6, 4.5, 3.9], [12.7, 5.5, -2.8], [6.6, 4.5, 3.9]), (lt) => {
  couch(lt); mia.neck.rotation.y = -0.5; mia.neck.rotation.x = -0.15; dad.neck.rotation.y = 0.5; dad.neck.rotation.x = 0.15; mia.extras.book.visible = true; mia.arms[0].rotation.set(-1.0, 0, 0.35); mia.arms[1].rotation.set(-1.0, 0, -0.35); talk(mia, lt, { eyes: "open", mouth: "smile", tears: 0.4 }); dad.face({ eyes: "sad", mouth: "flat", tears: 0.3 });
});
// 73 — "But I remember everything."
S(P("but i remember") - 0.1, "house", "morning", 38, F(mia, { d: 3.8, d1: 3.2, yaw: -0.25, dy: 0.1, ly: 0.4 }), (lt) => {
  couch(lt); mia.neck.rotation.y = -0.3; talk(mia, lt, { eyes: "sparkle", mouth: "smile", tears: 0.6, blush: true }); return [LI(mia, { n: 20, big: 1.2 }), { who: mia, text: "But I remember EVERYTHING.", at: 0.1, size: 42 }];
});
// 74 — and she read him the first page
S(P("and she read") - 0.1, "house", "morning", 42, NB(0.12, -0.12, 5.9, 5.2), (lt) => { couch(lt); mia.root.visible = dad.root.visible = false; notebook(-0.6); return []; });
// 75 — her dad smiled
S(P("her dad smiled") - 0.1, "house", "morning", 36, F(dad, { d: 3.7, d1: 3.2, yaw: 0.2, dy: 0.1, ly: 0.35 }), (lt) => {
  couch(lt); const k = lt > 0.35; dad.neck.rotation.y = 0.2; dad.face({ eyes: k ? "happy" : "sad", mouth: k ? "smile" : "flat", tears: 0.9, blush: k });
});
// 76 — and above his head, a second light
{ const t0 = P("and above his") - 0.1; S(t0, "house", "morning", 38, F(dad, { d: 3.8, d1: 3.4, yaw: 0.05, dy: 0.5, ly: 0.35, ly1: 0.8 }), (lt) => {
  couch(lt); const tp = P("second") - t0; dad.neck.rotation.x = -0.22 * eio(seg(lt, 0.5, 0.5)); dad.face({ eyes: lt > tp ? "sparkle" : "open", mouth: lt > tp ? "o" : "smile", tears: 0.9, blush: true, look: [0, -0.7] }); return [LI(dad, { n: 2, pop: tp, glow: lt > tp ? 40 * (1 - 0.6 * seg(lt, tp, 0.6)) : 0 })];
}); }
// 77 — turned on (final pull-back)
S(P("turned on") - 0.05, "house", "morning", 48, C("house", [12.6, 5.6, -2.4], [6.6, 4.8, 4.0], [14.2, 6.4, -4.8], [6.6, 4.8, 4.0]), (lt) => {
  couch(lt); notebook(0.1); dad.neck.rotation.y = 0.35; mia.neck.rotation.y = -0.35; dad.face({ eyes: "happy", mouth: "smile", tears: 0.9, blush: true }); mia.face({ eyes: "happy", mouth: "grin", tears: 0.4, blush: true }); return [LI(dad, { n: 2, big: 1.15 })];
});
SH.sort((a, b) => a.t - b.t);
window.__shots = SH.map((s) => s.t);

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
{ const st = document.createElement("style"); st.textContent = `.ctr{position:absolute;left:0;top:0;opacity:0;transform-origin:0 50%;padding:12px 26px 12px 20px;border-radius:26px;background:rgba(40,26,8,0.88);border:5px solid #ffc83d;color:#fff3cf;font-weight:800;font-size:40px;white-space:nowrap;box-shadow:0 0 26px rgba(255,200,70,0.75),inset 0 0 12px rgba(255,200,70,0.35);letter-spacing:0.02em}
.ctr .i{display:inline-block;width:30px;height:30px;margin-right:12px;vertical-align:-3px;border-radius:50%;background:#ffe08a;box-shadow:0 0 16px #ffc83d}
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
  REF.album.visible = false; REF.wagon.visible = false; REF.balloon.visible = false; dog.visible = false;
  REF.cake.visible = REF.scar.visible = REF.rcp.visible = REF.loose.visible = REF.photo.visible = false; REF.box.visible = false; REF.boxPapers.visible = true; REF.photoF.visible = REF.photoB.visible = true; REF.hBlk.visible = true; REF.photo.scale.setScalar(1); wardrobe(0, 0);
  for (const ch of CH) { ch.torso.scale.setScalar(1); if (ch.extras.heart) ch.extras.heart.scale.setScalar(1); }
  lightPreset(sh.set, sh.light);
  const res = sh.fn(lt, d) || [];
  // the rule is always visible: every head wears its floating memory lights
  const lo = new Map(); let flash = 0, dim = 1; glowL.intensity = 0; REF.orb.visible = false;
  for (const b of res) { if (b.light) { lo.set(b.light, b); if (b.glow) { b.light.root.updateMatrixWorld(true); glowL.intensity = b.glow * 0.3; glowL.position.copy(haloPos(b.light)); glowL.position.addScaledVector(V(Math.sin(b.light.root.rotation.y), 0, Math.cos(b.light.root.rotation.y)), 1.7); } } if (b.glowAt) { glowL.intensity = b.power * 0.6; glowL.position.copy(b.glowAt); } if (b.orb) { REF.orb.visible = true; REF.orb.position.copy(b.glowAt); } if (b.flash) flash = 0.9 * (1 - seg(lt, 0, b.flash)); if (b.dim) dim = b.dim; }
  if (dim !== 1) { hemi.intensity *= dim; key.intensity *= dim; scene.environmentIntensity *= dim; }
  document.getElementById("flash").style.opacity = flash;
  REF.plateA.visible = REF.plateB.visible = !REF.cake.visible;
  const T0 = REF.tableTop + 0.07;
  REF.plateA.position.set(0, T0, -1.3); REF.plateB.position.set(0, T0, 1.3);
  const solids = SETS[sh.set].userData.solids;
  const vis = CH.filter((c) => c.root.visible);
  for (const ch of vis) { ch.root.updateMatrixWorld(true); }
  const bodyBox = (c) => [new THREE.Box3().setFromObject(c.torso), new THREE.Box3().setFromObject(c.head.children[0])];
  for (const ch of vis) resolveLimbs(ch, [...solids, ...vis.filter((o) => o !== ch).flatMap(bodyBox)]);
  for (const ch of CH) updateHalo(ch, lo.get(ch) || {}, t, lt);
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
      const p = project(haloPos(b.ctr));
      el.className = "ctr" + (b.red ? " red" : b.green ? " green" : "") + (b.big ? " big" : "");
      el.querySelector(".n").textContent = b.text;
      const w = el.offsetWidth || 300, h = el.offsetHeight || 80;
      const x = clamp(p[0] + (b.dx ?? 90), 30, 1050 - w), y = clamp(p[1] - h / 2 + (b.dy || 0), 610, 1760 - h);
      const pop = k < 0 ? 0 : k < 0.12 ? 0.6 + (k / 0.12) * 0.48 : k < 0.2 ? 1.08 - ((k - 0.12) / 0.08) * 0.08 : 1;
      const on = k >= 0 && p[2] < 1 && (!b.blink || Math.sin(t * 12) > -0.6);
      el.style.transform = `translate(${x}px, ${y}px) scale(${pop})`; el.style.opacity = on ? 1 : 0;
      continue;
    }
    if (!b.text) continue;
    const el = bubbleEl(n++), k = lt - b.at;
    const p = project(headC(b.who).add(V(0, 1.45 * b.who.scale, 0)));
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
  { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), new THREE.MeshBasicMaterial({ color: LCOL[0].clone().multiplyScalar(2.6) })); scene.add(o); REF.orb = o; o.visible = false; }
  // the photo in the box = a real render of the hospital flashback
  { const rt = new THREE.WebGLRenderTarget(768, 768, { samples: 4, colorSpace: THREE.LinearSRGBColorSpace, type: THREE.HalfFloatType }); for (const k in SETS) SETS[k].visible = k === "hosp"; for (const ch of CH) { ch.reset(); ch.root.visible = false; HALO.get(ch).core.visible = false; for (const p of HALO.get(ch).pts) p.visible = false; }
    lightPreset("hosp", "day"); hospBed(0); bigHeart(0, 0); scene.updateMatrixWorld(true); const pc = new THREE.PerspectiveCamera(33, 1, 0.1, 100); pc.position.set(698.8, 6.4, 1.6); pc.lookAt(697, 4.7, -5.6); pc.updateMatrixWorld(); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(scene, pc); renderer.setRenderTarget(null); renderer.toneMapping = tm; REF.photoF.material.map = rt.texture; REF.photoF.material.color.setScalar(0.75); REF.photoF.material.needsUpdate = true; }
  await document.fonts.ready;
  ready = true;
  renderAt(window.__hfThreeTime || 0);
  window.__sceneReady && window.__sceneReady();
})();
