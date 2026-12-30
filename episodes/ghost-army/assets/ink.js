// Screen-space ink outlines: complete contours for every "inked" object (characters, props).
// Pass 1: render the whole scene with a G-buffer material (view normal + linear depth + ink flag).
// Pass 2: edge detection (depth jumps, normal creases, ink/non-ink borders) -> dark lines multiplied over the colour.
import * as THREE from "three";
const GB_VS = `
varying vec3 vN; varying float vZ;
void main(){
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    n = mat3(instanceMatrix) * n;
  #endif
  vec4 mv = modelViewMatrix * p;
  vN = normalize(normalMatrix * n);
  vZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const GB_FS = `
uniform float ink; uniform float oid;
varying vec3 vN; varying float vZ;
void main(){
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // rgb: normal (xy) + object id, a: depth (negative when not inked)
  gl_FragColor = vec4(n.xy, oid, ink > 0.5 ? vZ : -vZ);
}`;
export function makeInk(renderer, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const mats = new Map();
  const getMat = (ink, oid, side) => {
    const k = ink + "|" + oid + "|" + side;
    if (!mats.has(k)) mats.set(k, new THREE.ShaderMaterial({ vertexShader: GB_VS, fragmentShader: GB_FS, uniforms: { ink: { value: ink }, oid: { value: oid } }, side }));
    return mats.get(k);
  };
  const edge = new THREE.ShaderMaterial({
    uniforms: { gb: { value: rt.texture }, col: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, width: { value: 4.4 }, inkCol: { value: new THREE.Color("#17121c") } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D gb; uniform sampler2D col; uniform vec2 px; uniform float width; uniform vec3 inkCol;
      varying vec2 vUv;
      float edgeAt(vec2 uv, vec4 c){
        if (c.a <= 0.0) return 0.0;                // only inked pixels draw lines
        float zc = c.a, e = 0.0;
        vec3 nc = vec3(c.xy, sqrt(max(0.0, 1.0 - dot(c.xy, c.xy))));
        for (int r = 1; r <= 2; r++) {
          float w = width * float(r) * 0.5;
          for (int i = 0; i < 8; i++){
            float a = float(i) * 0.785398;
            vec4 s = texture2D(gb, uv + vec2(cos(a), sin(a)) * w * px);
            if (s.a == 0.0) { e = 1.0; continue; }                // background
            float zs = abs(s.a);
            if (s.a < 0.0 && zs < zc * 1.5) { e = 1.0; continue; } // non-inked thing touching / in front
            if (zs > zc * 1.06 + 0.02) { e = 1.0; continue; }    // neighbour much farther: silhouette
            if (r == 1 && s.a > 0.0 && abs(c.b - s.b) > 0.004 && zs >= zc * 0.985) { e = max(e, 0.9); continue; } // other part, I'm in front
            if (s.a > 0.0 && r == 1) {
              vec3 ns = vec3(s.xy, sqrt(max(0.0, 1.0 - dot(s.xy, s.xy))));
              if (dot(nc, ns) < 0.2) e = max(e, 0.6);             // sharp crease
            }
          }
        }
        return e;
      }
      void main(){
        vec4 c = texture2D(gb, vUv);
        vec4 base = texture2D(col, vUv);
        float e = edgeAt(vUv, c);
        // fade lines with distance so far-away crowds don't turn black
        float z = abs(c.a); float fade = c.a == 0.0 ? 1.0 : clamp(1.0 - (z - 30.0) / 50.0, 0.25, 1.0);
        gl_FragColor = vec4(mix(base.rgb, inkCol * 0.25, e * fade), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edge);
  const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // tag helpers
  let nextId = 1;
  function tag(obj, ink = true) { const id = (nextId++ % 97) / 97; obj.traverse((o) => { o.userData.ink = ink; o.userData.oid = id; }); }   function tagParts(obj) {
    const groups = new Map();
    obj.traverse((o) => {
      if (!o.isMesh) return; o.userData.ink = true;
      let g = null; for (let p = o; p && p !== obj.parent; p = p.parent) if (p.userData.inkGroup) { g = p.userData.inkGroup; break; }
      if (g) { if (!groups.has(g)) groups.set(g, (nextId++ % 97) / 97); o.userData.oid = groups.get(g); }
      else o.userData.oid = (nextId++ % 97) / 97;
    });
  }
  const saved = [];
  function renderGB(scene, camera) {
    saved.length = 0;
    const bg = scene.background; scene.background = null;
    scene.traverseVisible((o) => {
      if (o.isSprite || o.isPoints || o.isLine) { saved.push([o, null, o.visible]); o.visible = false; return; }
      if (!o.isMesh) return;
      if (o.userData.outline) { saved.push([o, null, o.visible]); o.visible = false; return; }
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && (m.transparent && m.opacity < 0.6 || m.userData?.noInk || o.userData.noGB)) { saved.push([o, null, o.visible]); o.visible =false; return; }
      saved.push([o, o.material, o.visible]);
      o.material = getMat(o.userData.ink ? 1 : 0, o.userData.oid || 0, m && m.side === THREE.DoubleSide ? THREE.DoubleSide : m && m.side === THREE.BackSide ? THREE.BackSide : THREE.FrontSide);
    });
    const fog = scene.fog; scene.fog = null;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    scene.fog = fog; scene.background = bg;
    for (const [o, m, v] of saved) { if (m) o.material = m; o.visible = v; }
  }
  // Pass for EffectComposer-like use: call after colour is rendered into colTex
  function composite(colTex, target = null) {
    edge.uniforms.col.value = colTex;
    renderer.setRenderTarget(target); renderer.render(qs, qc); renderer.setRenderTarget(null);
  }
  return { rt, tag, tagParts, renderGB, composite, edge };
}
