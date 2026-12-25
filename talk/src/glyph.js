import { THREE, tex, U, GL, rng } from './lib.js';
import D from './data.json';
// ---------- 字图集：每个字一格 64px 的距离场 ----------
export const CH = [...D.atlas], CI = new Map(CH.map((c, i) => [c, i])), COL = 64, ROW = Math.ceil(CH.length / 64);
export const STR = [...D.str], N = STR.length; // 48 篇诗，3413 个字
const VS = `
attribute vec4 aG; attribute vec3 pA,pB; attribute vec4 qA,qB,cA,cB; attribute vec4 aS; // aS: 大小A 大小B 延迟 随机
uniform float uP,uSpread,uFall,uArc,uT,uSwirl,uBill,uScale,uSway; uniform vec4 uLit; uniform float uLitOn; uniform vec2 uNear; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vGl;
vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
float bnc(float x){ float n=7.5625,d=2.75; if(x<1./d) return n*x*x; if(x<2./d){ x-=1.5/d; return n*x*x+.75; } if(x<2.5/d){ x-=2.25/d; return n*x*x+.9375; } x-=2.625/d; return n*x*x+.984375; }
void main(){ float e=clamp(uP*(1.+uSpread)-aS.z*uSpread,0.,1.); float s=e*e*(3.-2.*e); vec4 qb=dot(qA,qB)<0.?-qB:qB; vec4 q=normalize(mix(qA,qb,s)); vec3 p;
  if(uFall>.0){ float b=bnc(e); p=vec3(mix(pA.xz,pB.xz,min(1.,e*2.2)),mix(pA.y,pB.y,b)).xzy; float tw=(1.-min(1.,e*2.5))*6.*(aS.w-.5); q=normalize(vec4(q.xyz+vec3(tw*.3,tw,tw*.2)*.5,q.w)); }
  else { p=mix(pA,pB,s); float w=sin(3.14159*s); float a=uT*.7+aS.w*39.; p+=vec3(cos(a),sin(a*1.3)*.7,sin(a))*uSwirl*w*(.4+aS.w); p.y+=uArc*w*(.5+.5*aS.w); q=normalize(vec4(q.xyz+vec3(sin(a),cos(a*.8),sin(a*1.7))*w*.8*step(.001,uSwirl),q.w)); }
  vec4 c=mix(cA,cB,s); float sz=mix(aS.x,aS.y,s)*uScale; vGl=0.; if(uLitOn>.001){ float hit=1.-step(.5,abs(aG.z-uLit.x)); sz*=mix(1.,mix(.92,1.45,hit),uLitOn); c.a*=mix(1.,mix(.30,1.,hit),uLitOn); vGl=hit*uLitOn; }
  p.y+=uSway*sin(uT*1.3+pB.x*.35+pB.z*.2+aS.w*6.)*.5; vec2 o=position.xy*sz; vec3 l=rot(q,vec3(o,0.)); vec4 w4; vec4 vp=viewMatrix*modelMatrix*vec4(p,1.); vec4 fl=viewMatrix*modelMatrix*vec4(p+l,1.); vec4 bl=vp+vec4(o,0.,0.); w4=mix(fl,bl,uBill); vW=p+l; if(uNear.y>0.) c.a*=smoothstep(uNear.x,uNear.y,length(vp.xyz)); vC=c; vU=(aG.xy+vec2(uv.x,1.-uv.y))/vec2(${COL}.,${ROW}.); vU.y=1.-vU.y; gl_Position=projectionMatrix*w4; if(sz<.001||c.a<.004) gl_Position=vec4(2.,2.,2.,1.); }`;
const FS = GL + `uniform sampler2D uA; uniform float uAlpha,uGlow,uSoft,uFogD; uniform vec3 uFog,uLitC; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vGl;
void main(){ float d=texture2D(uA,vU).r; float w=max(fwidth(d)*.75,.012)+uSoft; float a=smoothstep(.5-w,.5+w,d); vec3 c=mix(vC.rgb,uLitC,vGl); float g=smoothstep(.0,.55,d)*uGlow; float al=max(a,g*.55)*vC.a*uAlpha; if(al<.03) discard; c*=1.+uGlow*a*.55; float f=1.-exp(-length(vW-cameraPosition)*uFogD); c=mix(c,uFog,f); gl_FragColor=vec4(c,al); }`;
export class Glyphs {
  constructor(chars, { a2c = true, glow = 0, additive = false, seed = 5 } = {}) {
    const n = this.n = chars.length, g = this.g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, .5, 0, .5, .5, 0, -.5, -.5, 0, .5, -.5, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2)); g.instanceCount = n;
    const mk = (nm, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); g.setAttribute(nm, a); return this[nm] = a.array; }; mk('aG', 4); mk('pA', 3); mk('pB', 3); mk('qA', 4); mk('qB', 4); mk('cA', 4); mk('cB', 4); mk('aS', 4); const r = rng(seed);
    for (let i = 0; i < n; i++) { const c = CI.get(chars[i]) ?? 0; this.aG.set([c % COL, c / COL | 0, 0, i], i * 4); this.qA[i * 4 + 3] = this.qB[i * 4 + 3] = 1; this.aS.set([1, 1, r(), r()], i * 4); this.cA.set([1, 1, 1, 1], i * 4); this.cB.set([1, 1, 1, 1], i * 4); }
    this.u = { ...U({ uP: 1, uSpread: .8, uFall: 0, uArc: 0, uT: 0, uSwirl: 0, uBill: 0, uScale: 1, uSway: 0, uLitOn: 0, uAlpha: 1, uGlow: glow, uSoft: 0, uFogD: 0, uFog: '#f5ecdc', uLitC: '#c8382a' }), uLit: { value: new THREE.Vector4(-1, 0, 0, 0) }, uNear: { value: new THREE.Vector2(0, 0) }, uA: { value: tex('atlas') } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: additive || !a2c, alphaToCoverage: a2c && !additive, depthWrite: a2c && !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide })); this.m.frustumCulled = false;
  }
  up(...n) { (n.length ? n : ['pA', 'pB', 'qA', 'qB', 'cA', 'cB', 'aS', 'aG']).forEach(x => { this.g.attributes[x].needsUpdate = true; }); return this; }
  // 写入第 i 个字的某一套姿态
  set(w, i, p, s, c, q) { this['p' + w].set(p, i * 3); this.aS[i * 4 + (w === 'A' ? 0 : 1)] = s; if (c) this['c' + w].set(c, i * 4); if (q) this['q' + w].set(q, i * 4); }
}
export const col = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a]; };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(); export const quat = (x = 0, y = 0, z = 0) => { _q.setFromEuler(_e.set(x, y, z, 'YXZ')); return [_q.x, _q.y, _q.z, _q.w]; };
export { D };
