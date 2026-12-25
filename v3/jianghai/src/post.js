import { THREE, V3, clamp } from './lib.js';
// 渲染管线：场景 → MSAA 目标 →（可选第二路）→ 转场合成 + 泛光 + 暗角 + 颗粒
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export class Pipe {
  constructor(canvas, { samples = 4, bloom = true } = {}) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__film });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.autoClear = false; this.samples = samples; this.bloomOn = bloom;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mDown = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: .72 } }, vertexShader: VS, fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c=(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px).rgb)*.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,1.02,l),1.); }` });
    this.mBlur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*.196; c+=(texture2D(t,vUv+d*1.41).rgb+texture2D(t,vUv-d*1.41).rgb)*.175; c+=(texture2D(t,vUv+d*3.29).rgb+texture2D(t,vUv-d*3.29).rgb)*.121; c+=(texture2D(t,vUv+d*5.17).rgb+texture2D(t,vUv-d*5.17).rgb)*.065; c+=(texture2D(t,vUv+d*7.06).rgb+texture2D(t,vUv-d*7.06).rgb)*.041; gl_FragColor=vec4(c,1.); }` });
    this.mOut = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tA: { value: null }, tB: { value: null }, tG: { value: null }, uP: { value: 0 }, uMode: { value: 0 }, uAsp: { value: 16 / 9 }, uT: { value: 0 }, uBloom: { value: .5 }, uVig: { value: .32 }, uGrain: { value: .028 }, uFade: { value: 0 }, uFadeCol: { value: V3(.03, .09, .15) }, uC: { value: new THREE.Vector2(.5, .5) }, uSat: { value: 1.06 }, uExp: { value: 1.0 } }, vertexShader: VS, fragmentShader: OUT });
    this.size(16, 9, 1);
  }
  rt(w, h, s = 0, depth = false) { return new THREE.WebGLRenderTarget(w, h, { samples: s, depthBuffer: depth, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, colorSpace: THREE.NoColorSpace }); }
  size(w, h, pr) {
    if (this.w === w && this.h === h && this.pr === pr) return; this.w = w; this.h = h; this.pr = pr; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)); this.r.setSize(W, H, false);
    [this.A, this.B, this.g1, this.g2].forEach(x => x && x.dispose()); this.A = this.rt(W, H, this.samples, true); this.B = this.rt(W, H, this.samples, true); const q = 4; this.g1 = this.rt(Math.ceil(W / q), Math.ceil(H / q)); this.g2 = this.rt(Math.ceil(W / q), Math.ceil(H / q)); this.W = W; this.H = H; this.mOut.uniforms.uAsp.value = W / H;
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  world(w, target) { // w = { scene, cam, sky?, bg? }
    const c = w.cam; c.aspect = this.W / this.H; const f = w.fovFit ? w.fovFit(c.aspect) : null; if (f) c.fov = f; c.updateProjectionMatrix(); if (w.shift && (w.shift[0] || w.shift[1])) { const m = c.projectionMatrix.elements; m[8] -= 2 * w.shift[0]; m[9] -= 2 * w.shift[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); } c.updateMatrixWorld();
    this.r.setRenderTarget(target); this.r.setClearColor(w.bg ?? 0x0b2036, 1); this.r.clear(true, true, true);
    if (w.sky) { const u = w.sky.uniforms; u.uIPV.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); u.uCam.value.copy(c.position); this.pass(w.sky, target); }
    this.r.setRenderTarget(target); this.r.render(w.scene, c);
  }
  // a: 当前世界；b: 下一世界；p: 转场进度；mode: 转场名
  render(a, { b = null, p = 0, mode = 0, t = 0, look = {}, ta, tb, w2 } = {}) { // ta/tb：画 A、B 之前各自摆好姿态，同一个世界也能自己转到自己
    const u = this.mOut.uniforms, L = { ...(a.look || {}), ...look };
    if (b && p >= 1) { a = b; b = null; Object.assign(L, a.look || {}); }
    if (ta) ta(); this.world(a, this.A); if (b) { if (tb) tb(); this.world(b, this.B); }
    const G = b && p > .5 ? this.B : this.A;
    if (this.bloomOn) { this.mDown.uniforms.t.value = G.texture; this.mDown.uniforms.px.value.set(1.0 / this.W, 1.0 / this.H); this.mDown.uniforms.th.value = L.th ?? .86; this.pass(this.mDown, this.g1);
      for (const s of [1, 2.2]) { this.mBlur.uniforms.t.value = this.g1.texture; this.mBlur.uniforms.d.value.set(s / this.g1.width, 0); this.pass(this.mBlur, this.g2); this.mBlur.uniforms.t.value = this.g2.texture; this.mBlur.uniforms.d.value.set(0, s / this.g1.height); this.pass(this.mBlur, this.g1); } }
    u.tA.value = this.A.texture; u.tB.value = b ? this.B.texture : this.A.texture; u.tG.value = this.g1.texture; u.uP.value = b ? clamp(p) : 0; u.uMode.value = b ? mode : -1; u.uT.value = t; u.uBloom.value = this.bloomOn ? (L.bloom ?? .34) : 0; u.uVig.value = L.vig ?? .32; u.uGrain.value = L.grain ?? .026; u.uFade.value = L.fade ?? 0; if (L.fadeCol) u.uFadeCol.value.set(...L.fadeCol); u.uSat.value = L.sat ?? 1.12; u.uExp.value = L.exp ?? 1; if (L.c) u.uC.value.set(...L.c); else u.uC.value.set(.5, .5);
    this.pass(this.mOut, null);
  }
}
export const TR = { fade: 0, dye: 1, weave: 2, line: 3, lift: 4, needle: 5, page: 6 };
const OUT = `
uniform sampler2D tA,tB,tG; uniform float uP,uAsp,uT,uBloom,uVig,uGrain,uFade,uSat,uExp; uniform int uMode; uniform vec3 uFadeCol; uniform vec2 uC; varying vec2 vUv;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08; }
float e(float x){ return x*x*(3.-2.*x); }
void main(){ vec2 uv=vUv; vec3 c; float p=uP;
  if(uMode<0) c=texture2D(tA,uv).rgb;
  else if(uMode==0){ float q=e(p); vec2 a=(uv-.5)*(1.-.07*q)+.5, b=(uv-.5)*(.94+.06*q)+.5; c=mix(texture2D(tA,a).rgb,texture2D(tB,b).rgb,q); }
  else if(uMode==1){ // 染开
    vec2 d=(uv-uC)*vec2(uAsp,1.); float n=fb(uv*vec2(uAsp,1.)*3.2)*.55+fb(uv*vec2(uAsp,1.)*11.)*.16; float r=length(d)*.62+n; float f=e(p)*2.05-.10-r; float m=smoothstep(0.,.05,f); 
    vec3 A=texture2D(tA,uv).rgb,B=texture2D(tB,(uv-.5)*(.95+.05*e(p))+.5).rgb; vec3 ink=vec3(.055,.17,.29); float edge=smoothstep(-.16,0.,f)*(1.-smoothstep(.0,.24,f)); c=mix(A,B,m); c=mix(c,ink*(.75+.6*n),edge*.86); }
  else if(uMode==2){ // 织入：经线纬线交错，把下一幅织出来
    float N=26.; vec2 g=vec2(uv.x*N*uAsp/1.7778,uv.y*N*.5625); vec2 id=floor(g), f=fract(g); float odd=mod(id.x+id.y,2.); float dl=mod(id.y,2.)<.5?uv.x:1.-uv.x; float dv=mod(id.x,2.)<.5?uv.y:1.-uv.y;
    float w1=smoothstep(0.,.02,e(clamp(p*1.7,0.,1.))*1.02-dl), w2=smoothstep(0.,.02,e(clamp(p*1.7-.62,0.,1.))*1.02-dv); float s1=sin(f.y*3.14159), s2=sin(f.x*3.14159); vec3 A=texture2D(tA,uv).rgb,B=texture2D(tB,uv).rgb; 
    float up=odd; float cov=max(w1,w2); float fl=e(clamp((p-.66)/.34,0.,1.)); float th=mix(up>.5?s1:s2,1.,fl); float sh=mix(.42+.62*pow(th,.6),1.,fl); float vis=up>.5?w1:w2; float un=up>.5?w2:w1; vec3 W=B*sh; c=mix(A,W,clamp(max(vis,un),0.,1.)); float lead=smoothstep(.03,.0,abs(e(clamp(p*1.7,0.,1.))*1.02-dl))*(1.-step(1.,p*1.7))*step(.001,p); c=mix(c,vec3(.80,.22,.16),lead*.85*s1); }
  else if(uMode==3){ // 抽线：压成一根红线，再弹开
    float a=e(clamp(p/.46,0.,1.)), b=e(clamp((p-.54)/.46,0.,1.)); float y=uv.y-.5; float wob=sin(uv.x*17.+uT*30.)*.006*sin(uv.x*3.14159); 
    if(p<.5){ float s=max(1.-a,.0016); float yy=(y-wob*a)/s; c=abs(yy)<.5?texture2D(tA,vec2(uv.x,yy+.5)).rgb:vec3(.955,.93,.87); c=mix(c,vec3(.955,.93,.87),0.); } else { float s=max(b,.0016); float yy=(y-wob*(1.-b))/s; c=abs(yy)<.5?texture2D(tB,vec2(uv.x,yy+.5)).rgb:vec3(.955,.93,.87); }
    float k=p<.5?a:1.-b; float ln=smoothstep(.0055,.0025,abs(y-wob)); float st=.72+.28*sin((uv.x*uAsp*95.+y*420.)); c=mix(c,vec3(.80,.20,.15)*st,ln*smoothstep(.55,.95,k)); }
  else if(uMode==4){ // 掀布：旧画面像一块布从下往上掀走
    float q=e(p)*1.5; float wx=.055*sin(uv.x*7.+uT*2.)+.03*sin(uv.x*15.-uT*3.); float ed=q-.12+wx; vec3 B=texture2D(tB,(uv-.5)*(.94+.06*e(p))+.5).rgb; 
    if(uv.y<ed){ float d=ed-uv.y; c=B*(1.-.42*exp(-d*9.)); } else { float d=uv.y-ed; float cu=exp(-d*7.); vec2 a=vec2(uv.x+.02*sin(uv.y*22.+uv.x*9.)*cu*min(1.,p*4.), 1.-(1.-uv.y)*(1.+cu*.35)-q*.10); a.y=uv.y-cu*.10*min(1.,p*5.)-q*.05; c=texture2D(tA,clamp(a,0.,1.)).rgb; float fold=sin(d*34.)*cu; c*=1.+.34*fold*min(1.,p*5.); c=mix(c,vec3(.93,.91,.86)*(.72+.4*sin(d*90.)),smoothstep(.03,.0,d)*step(.001,p)*.9); } }
  else if(uMode==5){ // 穿针：下一幅先出现在针眼里
    float q=(exp(3.2*p)-1.)/(exp(3.2)-1.); vec2 d=(uv-uC)*vec2(uAsp,1.); float s=mix(.0,2.9,q)+.055*smoothstep(0.,.12,p); vec2 el=d/vec2(s*.42,s); float r=length(el); vec3 A=texture2D(tA,(uv-uC)*(1.-.35*q)+uC).rgb; vec3 B=texture2D(tB,(uv-.5)*(.78+.22*e(p))+.5).rgb; c=mix(A,B,smoothstep(1.,.985,r)); float rim=smoothstep(1.34,1.30,r)*smoothstep(1.0,1.015,r); float sh=.62+.5*sin(atan(d.y,d.x)*2.+1.2); c=mix(c,vec3(.86,.85,.82)*sh,rim); c*=1.-.35*smoothstep(1.7,1.34,r)*smoothstep(1.3,1.34,r); }
  else { // 翻页
    float q=e(p); float x=1.-q*1.15; float d=uv.x-x; vec3 A=texture2D(tA,uv).rgb,B=texture2D(tB,uv).rgb; if(d<0.) { c=A*(1.-.30*exp(d*16.)*step(.001,p)); } else { c=B*(1.-.45*exp(-d*10.)); float w=.16*sin(q*3.14159); if(d<w){ float f=d/w; vec3 bk=texture2D(tA,vec2(clamp(x-d,0.,1.),uv.y)).rgb; c=mix(bk,vec3(.90,.86,.78),.72)*(.72+.40*sin(f*3.14159)); } } }
  vec3 g=texture2D(tG,uv).rgb; c+=g*uBloom; c*=uExp;
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=c/(1.+max(0.,0.)*c); c=mix(c,1.-exp(-c*1.35),smoothstep(.78,1.6,l)*.8);
  vec2 v=(uv-.5)*vec2(min(uAsp,1.4),1.); c*=1.-uVig*smoothstep(.32,.98,length(v)); c+=(h2(uv*vec2(1920.,1080.)+fract(uT)*61.)-.5)*uGrain; c=mix(c,uFadeCol,uFade); gl_FragColor=vec4(clamp(c,0.,1.),1.); }`;
