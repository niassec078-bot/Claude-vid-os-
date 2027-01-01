// Lab: inspect characters / props / environment pieces with the final lighting + ink pass.
import * as THREE from "three";
import { V, makeToon, rifle, prone } from "./toon.js";
import { makeInk } from "./ink.js";
import * as WORLD from "./world.js";
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1400, 1000, false);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1400 / 1000, 0.05, 900);
const colRT = new THREE.WebGLRenderTarget(1400, 1000, { samples: 4, type: THREE.HalfFloatType });
const ink = makeInk(renderer, 1400, 1000);
const hemi = new THREE.HemisphereLight("#dfeaff", "#9aa6b8", 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff0dc", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 }); sun.position.set(-12, 20, 12); scene.add(sun);
scene.background = new THREE.Color("#c9dcef");
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#f2f5f9", roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const C = {
   hero: makeToon({ kit: "snow", hat: "hood", scarf: true, seed: 1 }),
   lt: makeToon({ kit: "finnOff", hat: "helmet", stache: true, binos: true, wide: 1.08, seed: 2 }),
   finn: makeToon({ kit: "snow", hat: "whiteHelmet", seed: 3 }),
   rus: makeToon({ kit: "soviet", hat: "ushanka", wide: 1.1, seed: 4 }),
   sov: makeToon({ kit: "soviet", hat: "ssh", seed: 5, stache: true }),
};
const xs = { hero: -2.4, lt: -1.2, finn: 0, rus: 1.2, sov: 2.4 };
for (const k in C) { C[k].root.position.set(xs[k], 0, 0); scene.add(C[k].root); ink.tagParts(C[k].root); }
C.hero.setFace({ eyes: "smug", mouth: "puff", brows: "flat" });
C.lt.setFace({ eyes: "angry", brows: "angry", mouth: "shout" });
C.rus.setFace({ eyes: "squint", brows: "angry", mouth: "grin" });
const r1 = rifle(false), r2 = rifle(true); r1.position.set(-1, 0.6, 1.4); r2.position.set(1, 0.6, 1.4); r1.rotation.y = Math.PI / 2; r2.rotation.y = Math.PI / 2; scene.add(r1, r2); ink.tagParts(r1); ink.tagParts(r2);
function render() {
   ink.renderGB(scene, camera);
   renderer.setRenderTarget(colRT); renderer.render(scene, camera); renderer.setRenderTarget(null);
   ink.composite(colRT.texture, null);
}
window.view = (name) => {
   const v = {
     line: [V(0, 2.2, 9.5), V(0, 1.3, 0), 30],
     three: [V(5, 2.6, 7.5), V(0, 1.3, 0), 30],
     back: [V(-3, 2.4, -8), V(0, 1.3, 0), 30],
     heroHead: [V(-1.6, 2.3, 2.6), V(-2.4, 1.95, 0), 26],
     ltHead: [V(-0.4, 2.3, 2.6), V(-1.2, 1.9, 0), 26],
     rusHead: [V(2.0, 2.3, 2.6), V(1.2, 1.95, 0), 26],
     finnHead: [V(0.8, 2.3, 2.6), V(0, 1.95, 0), 26],
     rifles: [V(0, 1.6, 3.6), V(0, 0.6, 1.4), 30],
     boots: [V(1.5, 0.7, 3.5), V(0, 0.3, 0), 30],
   }[name];
   camera.position.copy(v[0]); camera.fov = v[2]; camera.lookAt(v[1]); camera.updateProjectionMatrix(); render(); return name;
};
window.scene = scene; window.C = C;
window.view("line");
window.cam = (px, py, pz, tx, ty, tz, f = 26) => { camera.position.set(px, py, pz); camera.fov = f; camera.lookAt(tx, ty, tz); camera.updateProjectionMatrix(); render(); return "ok"; };
window.render = render; window.THREE = THREE; window.ink = ink;
// ---------- environment lab ----------
const W = WORLD;
const envs = {};
const hFn = (x, z) => W.fbm(x * 0.05, z * 0.05, 3) * 0.6 * Math.min(1, Math.hypot(x, z) / 12);
function buildEnv(kind) {
   const g = new THREE.Group(); scene.add(g);
   const dome = W.skyDome(); g.add(dome); const mtn = W.mountains(); g.add(mtn); const cl = W.clouds(); g.add(cl);
   g.add(W.terrain(260, 180, hFn));
   const r = (s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(7);
   const list = []; for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 120, z = -6 - r() * 90; list.push({ x, z, s: 0.8 + r() * 0.6
}); }
   list.push({ x: 4, z: -3, s: 1 }, { x: -5, z: -2, s: 1.2 });
   g.add(W.forest(list, hFn));
   const b1 = W.birch(7, 4); b1.position.set(-3, 0, -5); g.add(b1);
   g.add(W.scatter(W.bushGeo(3), [{ x: 2, z: 1 }, { x: -2.5, z: 1.5 }, { x: 6, z: -1 }], hFn));
   g.add(W.scatter(W.rockGeo(5, 0.6), [{ x: 3, z: 2.5 }, { x: -4, z: 0.5, s: 1.4 }], hFn));
   const lg = W.log(3); lg.position.set(-1, 0, 3); g.add(lg); ink.tagParts(lg);
   const st = W.stump(); st.position.set(1.5, 0, 3.5); g.add(st); ink.tagParts(st);
   const dr = W.drift(3, 0.5, 1); dr.position.set(0.5, 0, -1); g.add(dr);
   g.add(W.footprints([V(-6, 0, 6), V(-2, 0, 3.5), V(0, 0, 1.5), V(3, 0, -3)], hFn));
   g.add(W.skiTracks([V(6, 0, 8), V(4, 0, 2), V(5, 0, -6), V(9, 0, -20)], hFn));
   const gl = W.glitter(1500, { x0: -8, x1: 8, z0: -6, z1: 8 }, hFn); g.add(gl);
   if (kind === "night") {
     W.setSky(dome, "night"); cl.userData.tint("#1c2748", 0.5); mtn.userData.tint("#2a3a60"); g.add(W.stars()); const mo = W.moon(); mo.position.set(-120, 160, -300); g.add(mo); g.add(W.aurora());
     const f = W.campfire(); f.position.set(0, 0, 2); g.add(f); envs.fire = f;
     const t1 = W.tent(1); t1.position.set(-3.5, 0, -1.5); t1.rotation.y = 0.5; g.add(t1); ink.tagParts(t1);
     const cr = W.crate("ПАТРОНЫ"); cr.position.set(2.6, 0, 0.5); g.add(cr); ink.tagParts(cr);
     const la = W.lantern(); la.position.set(3.4, 0, -0.5); g.add(la); ink.tagParts(la);
     const kt = W.kettleTripod(); kt.position.set(0, 0, 2); g.add(kt); ink.tagParts(kt);
     hemi.intensity = 0.4; hemi.color.set("#4a5f9a"); sun.intensity = 0.3; sun.color.set("#8fa8ff");
   } else if (kind === "border") {
     W.setSky(dome, "grey"); const bw = W.barbedWire(30); bw.position.set(0, 0, 0); g.add(bw); ink.tagParts(bw);
     const tk = W.tank(1); tk.position.set(4, 0, -4); tk.rotation.y = -0.6; g.add(tk); ink.tagParts(tk);
     const sb = W.signBoard("FINLAND"); sb.position.set(-3, 0, 1); g.add(sb); ink.tagParts(sb);
     const sp = W.stripedPost(); sp.position.set(-5, 0, 0.5); g.add(sp); ink.tagParts(sp);
     const sm = W.smokeColumn(); sm.position.set(30, 0, -80); g.add(sm); envs.smoke = sm;
   } else W.setSky(dome, "day", V(0.4, 0.3, -1));
   g.userData.gl = gl; return g;
}
window.env = (kind) => {
   for (const k in C) C[k].root.visible = false; r1.visible = r2.visible = false; ground.visible = false; scene.background = null;
   for (const k in envs) if (envs[k].isGroup && envs[k].userData.kind) envs[k].visible = false;
   if (!envs[kind]) { envs[kind] = buildEnv(kind); envs[kind].userData.kind = kind; }
   envs[kind].visible = true;
   scene.traverse((o) => o.userData.update && o.userData.update(3.3));
   return kind;
};
