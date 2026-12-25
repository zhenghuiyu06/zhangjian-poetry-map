import * as THREE from 'three';
export { THREE };
THREE.ColorManagement.enabled = false;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C3 = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const E = {
  lin: x => x, io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out: x => 1 - Math.pow(1 - x, 3), out5: x => 1 - Math.pow(1 - x, 5), in: x => x * x * x, in2: x => x * x,
  sine: x => -(Math.cos(Math.PI * x) - 1) / 2, back: x => { const c = 1.45; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, exp: x => (Math.exp(2.2 * x) - 1) / (Math.exp(2.2) - 1),
  bounce: x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; },
};
export const k = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
export function rng(seed) { let s = seed * 9301 + 49297 | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hs = (i, s) => { const v = Math.sin((i + s * 57.3) * 127.1) * 43758.5453; return v - Math.floor(v); };
export const n1 = (x, s = 0) => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return hs(i, s) * (1 - u) + hs(i + 1, s) * u; };
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };
export const fb2 = (x, y) => n2(x, y) * .55 + n2(x * 2.1 + 7, y * 2.1 + 3) * .28 + n2(x * 4.3 + 1, y * 4.3 + 9) * .17;
// ---------- 素材：单文件时从包里取，网站上按需取 ----------
const urls = {}; export const pending = new Set();
export const url = n => { if (urls[n]) return urls[n]; const P = window.__PACK; if (P && P[n]) { const [m, b] = P[n], s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); P[n] = null; return urls[n] = URL.createObjectURL(new Blob([a], { type: m })); } return urls[n] = (window.__BASE || '') + n; };
export const bytes = async n => { const P = window.__PACK; if (P && P[n]) { const s = atob(P[n][1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; } const r = await fetch((window.__BASE || '') + n); if (!r.ok) throw 0; return r.arrayBuffer(); };
const cache = new Map(), loader = new THREE.TextureLoader();
export function tex(name, { repeat = false, aniso = 8, mip = true } = {}) {
  if (cache.has(name)) return cache.get(name);
  const t = loader.load(url('tex/' + name + '.webp'), im => { t.userData.ready = true; t.userData.aspect = im.image.width / im.image.height; pending.delete(name); (t.userData.cb || []).forEach(f => f(t)); }, undefined, () => { pending.delete(name); console.error('贴图缺失 ' + name); });
  pending.add(name); t.userData = { aspect: 1.6 }; t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(aniso, window.__aniso || 16); t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(name, t); return t;
}
export const onTex = (t, f) => { if (t.userData.ready) f(t); else (t.userData.cb ||= []).push(f); };
export const canvasTex = (w, h, draw, { mip = true, aniso = 8 } = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(aniso, window.__aniso || 16); t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.userData = { ready: true, aspect: w / h, redraw: () => { draw(g, w, h); t.needsUpdate = true; } }; return t; };
export const toScreen = (v, cam) => { const p = v.clone().project(cam); return [p.x * .5 + .5, -p.y * .5 + .5, p.z]; };
export const FONT = { song: '"SongT","Noto Serif CJK SC","Noto Serif SC",serif', brush: '"BrushT","Ma Shan Zheng",serif', hei: '"HeiT","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif' };
// GLSL 小工具
export const GL = `
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08; }
float sat(float x){ return clamp(x,0.,1.); }
`;
export const PAL = { paper: '#f5ecdc', ink: '#12324a', red: '#c8382a', gold: '#d8a548', teal: '#1d5e58', deep: '#0c2438', mist: '#cfdcdc' };
export const U = o => { const u = {}; for (const n in o) u[n] = { value: typeof o[n] === 'string' ? C3(o[n]) : o[n] }; return u; };
export const mat = (vs, fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: GL + fs, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.frustumCulled = false; return q; };
export const plane = (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b);
