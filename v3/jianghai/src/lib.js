import * as THREE from 'three';
export { THREE };
THREE.ColorManagement.enabled = false;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C3 = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const E = {
  lin: x => x, io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out: x => 1 - Math.pow(1 - x, 3), out5: x => 1 - Math.pow(1 - x, 5), in: x => x * x * x,
  sine: x => -(Math.cos(Math.PI * x) - 1) / 2, back: x => { const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  exp: x => (Math.exp(2.2 * x) - 1) / (Math.exp(2.2) - 1),
};
// 时间段进度：k(t, 起, 止, 缓动)
export const k = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
export function rng(seed) { let s = seed * 9301 + 49297 | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 平滑噪声
export const n1 = (x, s = 0) => { const f = i => { const v = Math.sin((i + s * 57.3) * 127.1) * 43758.5453; return v - Math.floor(v); }; const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return f(i) * (1 - u) + f(i + 1) * u; };
// ---------- 贴图 ----------
const cache = new Map(); let base = 'assets/';
export const setBase = b => { base = b; };
const loader = new THREE.TextureLoader();
export const pending = new Set();
export function tex(name, { repeat = false, aniso = 4, mip = true } = {}) {
  const key = name + (repeat ? '#r' : ''); if (cache.has(key)) return cache.get(key);
  const t = loader.load(base + name + '.webp', im => { t.userData.ready = true; t.userData.aspect = im.image.width / im.image.height; pending.delete(key); (t.userData.cb || []).forEach(f => f(t)); }, undefined, () => { pending.delete(key); console.error('贴图缺失 ' + name); });
  pending.add(key); t.userData = { aspect: 1.5 }; t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(aniso, (typeof window !== 'undefined' && window.__aniso) || 16); t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(key, t); return t;
}
export const onTex = (t, f) => { if (t.userData.ready) f(t); else (t.userData.cb ||= []).push(f); };
// ---------- 环境（同一世界里的材质共用） ----------
export function makeEnv(o = {}) {
  const u = { uT: { value: 0 }, uSun: { value: V3(-.35, .28, -.9).normalize() }, uSunCol: { value: C3('#fff0d2') }, uAmb: { value: C3('#b9c6cd') }, uFog: { value: C3('#efe6d4') }, uFogD: { value: .0085 },
    uSkyTop: { value: C3('#9fbccb') }, uSkyMid: { value: C3('#d9dfd9') }, uSkyLow: { value: C3('#f6ead2') }, uDisc: { value: C3('#e8603c') }, uDiscR: { value: .055 }, uNight: { value: 0 }, uWind: { value: 1 } };
  for (const n in o) if (u[n]) u[n].value = typeof o[n] === 'string' ? C3(o[n]) : o[n]; return u;
}
export const MOODS = {
  noon:  { uSkyTop: '#6f9fbd', uSkyMid: '#bcd3d8', uSkyLow: '#f3e9d3', uFog: '#dfe0d6', uSunCol: '#fff0d0', uAmb: '#a9bcc8', uDisc: '#f08a4a', sun: [-.46, .40, -.79], uFogD: .0030, uDiscR: .05, uNight: 0 },
  dawn:  { uSkyTop: '#7fa3bd', uSkyMid: '#f0d3b4', uSkyLow: '#fbc98d', uFog: '#f3d3ae', uSunCol: '#ffd9a0', uAmb: '#a9aeb8', uDisc: '#ef5a32', sun: [.12, .075, -.99], uFogD: .0034, uDiscR: .085, uNight: 0 },
  dusk:  { uSkyTop: '#5f7f9f', uSkyMid: '#e9b79a', uSkyLow: '#f6a56a', uFog: '#e2b694', uSunCol: '#ffc88a', uAmb: '#94a0b0', uDisc: '#e2482a', sun: [-.3, .1, -.95], uFogD: .0034, uDiscR: .075, uNight: 0 },
  night: { uSkyTop: '#0d2238', uSkyMid: '#23486a', uSkyLow: '#5f86a0', uFog: '#31566f', uSunCol: '#cfe0ea', uAmb: '#4c6780', uDisc: '#f4efe0', sun: [.34, .42, -.84], uFogD: .0048, uDiscR: .034, uNight: 1 },
  deep:  { uSkyTop: '#0e304c', uSkyMid: '#28617f', uSkyLow: '#9cc3c9', uFog: '#6d9db0', uSunCol: '#eaf4ee', uAmb: '#9dbac6', uDisc: '#f3efe0', sun: [.30, .46, -.84], uFogD: .0036, uDiscR: .038, uNight: .12 },
  mist:  { uSkyTop: '#b9cbd2', uSkyMid: '#e4e6de', uSkyLow: '#f5efe0', uFog: '#ebe7db', uSunCol: '#fff6e6', uAmb: '#bccad0', uDisc: '#f3b27c', sun: [.2, .5, -.85], uFogD: .0062, uDiscR: .045, uNight: 0 },
};
export function setMood(env, a, b = a, t = 0) {
  const A = MOODS[a], B = MOODS[b];
  for (const n of ['uSkyTop', 'uSkyMid', 'uSkyLow', 'uFog', 'uSunCol', 'uAmb', 'uDisc']) env[n].value.copy(C3(A[n])).lerp(C3(B[n]), t);
  for (const n of ['uFogD', 'uDiscR', 'uNight']) env[n].value = lerp(A[n], B[n], t);
  env.uSun.value.set(...A.sun).lerp(V3(...B.sun), t).normalize();
}
export const toScreen = (v, cam) => { const p = v.clone().project(cam); return [p.x * .5 + .5, -p.y * .5 + .5, p.z]; };
