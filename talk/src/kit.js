import { THREE, V3, C3, U, GL, mat, mesh, plane, clamp, lerp, E, canvasTex, tex, onTex, url, FONT, rng, pending, bytes } from './lib.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { makeMotion, dress } from './xiaotong-motion.mjs';
import PATHS from './paths.json';
// ---------- 光 ----------
export const Env = (o = {}) => U({ uT: 0, uL: V3(-.45, .8, .55).normalize(), uLC: '#fff1da', uAm: '#a9b8c4', uGr: '#8a7f6e', uFog: '#f5ecdc', uFogD: 0, ...o });
const LV = `varying vec3 vN,vW; varying vec2 vUv;
#ifdef INST
attribute mat4 aM; attribute vec4 aC; varying vec4 vC;
#endif
void main(){ vUv=uv; mat4 M=modelMatrix;
#ifdef INST
M=modelMatrix*aM; vC=aC;
#endif
vec4 w=M*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(M)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const LF = `uniform vec3 uCol,uL,uLC,uAm,uGr,uFog,uEm; uniform float uFogD,uSpec,uRim,uA,uUseMap,uT; uniform sampler2D uMap; varying vec3 vN,vW; varying vec2 vUv;
#ifdef INST
varying vec4 vC;
#endif
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N; vec4 tx=uUseMap>.5?texture2D(uMap,vUv):vec4(1.); vec3 b=uCol*tx.rgb; float a=uA*tx.a;
#ifdef INST
b*=vC.rgb; a*=vC.a;
#endif
if(a<.5&&uUseMap>.5) discard; float d=max(dot(N,uL),0.); vec3 hemi=mix(uGr,uAm,N.y*.5+.5); vec3 c=b*(hemi+uLC*d); vec3 H=normalize(uL+V); c+=uLC*pow(max(dot(N,H),0.),42.)*uSpec; c+=uAm*pow(1.-max(dot(N,V),0.),3.)*uRim; c+=uEm; c=mix(c,uFog,1.-exp(-length(vW-cameraPosition)*uFogD)); gl_FragColor=vec4(c,a); }`;
export const lit = (env, { color = '#ffffff', map = null, spec = 0, rim = .15, em = '#000000', a = 1, inst = false, ...o } = {}) => new THREE.ShaderMaterial({ uniforms: { ...env, uCol: { value: C3(color) }, uMap: { value: map }, uUseMap: { value: map ? 1 : 0 }, uSpec: { value: spec }, uRim: { value: rim }, uEm: { value: C3(em) }, uA: { value: a } }, vertexShader: (inst ? '#define INST\n' : '') + LV, fragmentShader: GL + (inst ? '#define INST\n' : '') + LF, transparent: a < 1, ...o });
export const basic = (map, { color = '#ffffff', a = 1, ...o } = {}) => mat(`varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `uniform sampler2D uMap; uniform vec3 uCol; uniform float uA,uUse; varying vec2 vUv; varying vec3 vW; void main(){ vec4 t=uUse>.5?texture2D(uMap,vUv):vec4(1.); gl_FragColor=vec4(t.rgb*uCol,t.a*uA); if(gl_FragColor.a<.004) discard; }`, { uMap: { value: map }, uUse: { value: map ? 1 : 0 }, uCol: { value: C3(color) }, uA: { value: a } }, { transparent: true, side: THREE.DoubleSide, ...o });
// 实例化：给一组矩阵和颜色
export function inst(geo, m, list) { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); const M = new Float32Array(list.length * 16), C = new Float32Array(list.length * 4), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach((o, i) => { q.setFromEuler(e.set(...(o.r || [0, 0, 0]), 'YXZ')); t.compose(V3(...o.p), q, V3(...(o.s || [1, 1, 1]))); t.toArray(M, i * 16); C.set(o.c || [1, 1, 1, 1], i * 4); }); g.setAttribute('aM', new THREE.InstancedBufferAttribute(M, 16)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = list.length; const q2 = new THREE.Mesh(g, m); q2.frustumCulled = false; return q2; }
// ---------- 一行字 ----------
export function label(s, { size = 1, font = FONT.hei, wt = 400, color = '#111111', ls = 0, px = 150, shadow } = {}) { const g0 = document.createElement('canvas').getContext('2d'); g0.font = `${wt} ${px}px ${font}`; const cs = [...s], ws = cs.map(c => g0.measureText(c).width + ls * px), W = Math.ceil(ws.reduce((a, b) => a + b, 0)) + 40, H = Math.ceil(px * 1.5); const t = canvasTex(W, H, g => { g.clearRect(0, 0, W, H); g.font = `${wt} ${px}px ${font}`; g.textBaseline = 'middle'; g.fillStyle = color; if (shadow) { g.shadowColor = shadow; g.shadowBlur = px * .25; } let x = 20; cs.forEach((c, i) => { g.fillText(c, x, H / 2 + px * .04); x += ws[i]; }); }); const m = mesh(plane(W / px * size, H / px * size), basic(t)); m.w = (W - 40) / px * size; m.h = size; return m; }
// ---------- 立体的字 ----------
export function solid(ch, env, { size = 1, depth = .16, color = '#111111', bevel = .012 } = {}) { const P = PATHS[ch], sp = new THREE.ShapePath(); let cx = 0, cy = 0; for (const [o, ...a] of P.p) { if (o === 'M') sp.moveTo(a[0], a[1]); else if (o === 'L') sp.lineTo(a[0], a[1]); else if (o === 'C') sp.bezierCurveTo(...a); else if (o === 'Q') sp.quadraticCurveTo(...a); } const g = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .6, bevelSegments: 2, curveSegments: 6 }); g.translate(-P.a / 2, -.38, -depth / 2); g.scale(size, size, size); const m = mesh(g, lit(env, { color, spec: .5, rim: .25 })); m.a = P.a * size; return m; }
// ---------- 网页窗口 ----------
export function win(name, { w = 16, env, bar = true, url: u = 'loveeti.top', r = .28 } = {}) { const t = tex(name), h = w * .625, H = h + (bar ? w * .042 : 0); const top = canvasTex(1600, 68, (g, W, Hh) => { g.fillStyle = '#ece3d2'; g.fillRect(0, 0, W, Hh); ['#d96a54', '#e2b452', '#6fa586'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(38 + i * 34, Hh / 2, 10, 0, 7); g.fill(); }); g.fillStyle = '#fbf6ec'; g.beginPath(); g.roundRect(W * .28, 12, W * .44, Hh - 24, 22); g.fill(); g.fillStyle = '#38505f'; g.font = `500 28px ${FONT.hei}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u, W / 2, Hh / 2 + 1); });
  const uu = { uMap: { value: t }, uTop: { value: top }, uSz: { value: new THREE.Vector2(w, H) }, uBar: { value: bar ? w * .042 : 0 }, uR: { value: r }, uA: { value: 1 }, uSh: { value: 1 }, uOff: { value: 0 }, uZ: { value: 1 }, uC: { value: new THREE.Vector2(.5, .5) } };
  const m = mesh(plane(w, H, 24, 16), mat(`uniform float uSh; varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv=uv; vec3 p=position; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*q; }`, `uniform sampler2D uMap,uTop; uniform vec2 uSz,uC; uniform float uBar,uR,uA,uOff,uZ; varying vec2 vUv; varying vec3 vN,vW; void main(){ vec2 p=(vUv-.5)*uSz; vec2 q=abs(p)-uSz*.5+uR; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uR; float al=smoothstep(.02,-.02,d); if(al<.01) discard; float y=(1.-vUv.y)*uSz.y; vec3 c; if(y<uBar) c=texture2D(uTop,vec2(vUv.x,1.-y/uBar)).rgb; else { vec2 t=vec2(vUv.x,1.-(y-uBar)/(uSz.y-uBar)); t=(t-uC)/uZ+uC; c=texture2D(uMap,t).rgb; } c*=.97; c+=.05*pow(sat(1.-abs(vUv.x+vUv.y*.5-.62)*1.8),3.); gl_FragColor=vec4(c,al*uA); }`, uu, { transparent: true, side: THREE.DoubleSide }));
  const sh = mesh(plane(w * 1.35, H * 1.45), mat(`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `uniform float uA; varying vec2 vUv; void main(){ vec2 p=abs(vUv-.5)*2.; float d=length(max(p-vec2(.55,.5),0.)); gl_FragColor=vec4(.03,.08,.13,smoothstep(.45,0.,d)*.42*uA); }`, { uA: uu.uA }, { transparent: true, depthWrite: false })); sh.position.set(.3, -.8, -.35); const G = new THREE.Group(); G.add(sh, m); G.u = uu; G.h = H; G.w = w; return G; }
// ---------- 印章（网站护照上的样子：一个“通”，底下是地名） ----------
export const sealTex = (nm, S = 512) => canvasTex(S, S, g => { g.clearRect(0, 0, S, S); const r = rng(nm.charCodeAt(0)); g.fillStyle = '#b8372a'; g.beginPath(); g.roundRect(S * .05, S * .05, S * .9, S * .9, S * .04); g.fill(); g.strokeStyle = '#fff3e0'; g.lineWidth = S * .014; g.strokeRect(S * .10, S * .10, S * .80, S * .80); g.fillStyle = '#fff3e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${S * .44}px ${FONT.song}`; g.fillText('通', S / 2, S * .40); g.font = `900 ${S * .15}px ${FONT.song}`; g.fillText(nm, S / 2, S * .755); g.fillRect(S * .20, S * .735, S * .10, S * .010); g.fillRect(S * .20, S * .765, S * .10, S * .010); g.fillRect(S * .70, S * .735, S * .10, S * .010); g.fillRect(S * .70, S * .765, S * .10, S * .010); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) { const x = r() * S, y = r() * S * (i % 3 ? .68 : 1), q = r() * r() * S * .012; g.globalAlpha = .25 + r() * .6; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
// ---------- 小通 ----------
// 模型带骨骼和贴图。贴图自己从 GLB 里取（不走 blob 地址，单文件离线、网页沙箱里都能用）
let glb = null;
async function loadWolf() {
  const buf = await bytes('xiaotong-wolf.glb'), dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), b0 = 20 + jl + 8, pics = await Promise.all(J.images.map(m => { const v = J.bufferViews[m.bufferView]; return createImageBitmap(new Blob([new Uint8Array(buf, b0 + (v.byteOffset || 0), v.byteLength)], { type: m.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }));
  const of = t => pics[J.textures[t.index].extensions?.EXT_texture_webp?.source ?? J.textures[t.index].source], M = J.materials[0], P = M.pbrMetallicRoughness, I = [of(P.baseColorTexture), of(M.normalTexture), of(P.metallicRoughnessTexture)];
  delete J.images; delete J.textures; delete J.samplers; J.materials = [{ name: 'Xiaotong' }]; for (const k of ['extensionsUsed', 'extensionsRequired']) if (J[k]) J[k] = J[k].filter(x => x !== 'EXT_texture_webp');
  let js = new TextEncoder().encode(JSON.stringify(J)); const pad = (4 - js.length % 4) % 4, jp = new Uint8Array(js.length + pad).fill(32); jp.set(js); const bin = new Uint8Array(buf, b0 - 8), out = new Uint8Array(20 + jp.length + bin.length), o = new DataView(out.buffer); o.setUint32(0, 0x46546C67, true); o.setUint32(4, 2, true); o.setUint32(8, out.length, true); o.setUint32(12, jp.length, true); o.setUint32(16, 0x4E4F534A, true); out.set(jp, 20); out.set(bin, 20 + jp.length);
  const g = await new Promise((ok, no) => new GLTFLoader().parse(out.buffer, '', ok, no)), tx = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const mt = new THREE.MeshStandardMaterial({ map: tx(I[0], true), normalMap: tx(I[1]), roughnessMap: tx(I[2]), aoMap: null, metalness: 0, roughness: 1 }); mt.aoMap = mt.roughnessMap; dress(mt); const f0 = mt.onBeforeCompile;
  // 这套画面直接按显示值合成，所以在这里就把亮度压好、转成显示值
  mt.onBeforeCompile = s => { f0(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '{ vec3 x = gl_FragColor.rgb * 1.02; x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); gl_FragColor.rgb = pow(clamp(x, 0., 1.), vec3(1. / 2.2)); }'); };
  g.scene.traverse(m => { if (m.isMesh) { m.material = mt; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; } }); return g.scene;
}
export function wolf(env) {
  const G = new THREE.Group(); G.ok = false; G.y0 = 0; let x = null, last = null, runP = 0; pending.add('wolf');
  const key = new THREE.DirectionalLight('#fff0da', 2.9), back = new THREE.DirectionalLight('#cfe4ff', 1.5), sky = new THREE.HemisphereLight('#fffdf6', '#8fa2a6', 2.0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .05; key.shadow.bias = -.0008; key.shadow.radius = 4;
  (glb ||= loadWolf()).then(s => { const m = cloneRig(s); G.add(m); G.model = m; G.ball = m.getObjectByName('Football'); x = makeMotion(m, { seed: 13 }); G.x = x; G.ok = true; x.set('idle', 0); }).catch(e => console.error('小通没到场', e)).finally(() => pending.delete('wolf'));
  // 姿势：run 跑动量；dist 跑过的路（有它脚就不打滑）；wave 挥手；kick 0..1 踢球；talk 说话；ball 是否带球
  G.pose = (t, { run = 0, wave = 0, kick = 0, talk = 0, ball = 1, look = 0, dist = null } = {}) => {
    if (!G.ok) return; const k = G.scale.x, S = x.state;
    if (!key.parent && G.parent) G.parent.add(key, key.target, back, back.target, sky);
    const at = G.position; key.position.set(at.x - 3.4 * k, at.y + 7.2 * k, at.z + 5.4 * k); key.target.position.set(at.x, at.y + 2 * k, at.z); back.position.set(at.x + 4 * k, at.y + 4 * k, at.z - 5 * k); back.target.position.copy(key.target.position); const c = key.shadow.camera, h = 3.4 * k; if (c.right !== h) { c.left = -h; c.right = h; c.top = h; c.bottom = -h; c.near = .5; c.far = 18 * k; c.updateProjectionMatrix(); }
    let dt = last === null ? 9 : t - last; last = t; const jump = dt < 0 || dt > .4, clip = kick > 0 && kick < 1 ? 'kick' : run > .04 ? 'run' : ball > 0 ? 'idle' : 'stand';
    if (dist !== null) runP = dist / (2.72 * k); else runP += clamp(dt, 0, .1) * 1.6;
    S.at = { run: runP, kick }; S.runK = .55 + .5 * run; S.clip = clip; S.rate = clip === 'kick' ? 26 : 9; x.over(wave > .05 ? 'wave' : talk ? 'talk' : null); x.lookAt(look, 0);
    if (jump) { for (const n in S.w) S.w[n] = n === clip ? 1 : 0; for (let i = 0; i < 24; i++) x.update(1 / 60); } else x.update(clamp(dt, 0, .1));
    G.phase = runP; G.ball.visible = ball > 0;
  };
  return G;
}
export { C3, V3 };
