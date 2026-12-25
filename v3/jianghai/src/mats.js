import { THREE, tex, onTex, C3, V3 } from './lib.js';
export const FOG = `uniform vec3 uFog,uSunCol,uAmb,uSun; uniform float uFogD,uT,uNight,uWind; 
vec3 fogIt(vec3 c, vec3 wp){ float d=length(wp-cameraPosition); return mix(c,uFog,1.-exp(-d*uFogD)); }`;
const pick = (env, ...n) => { const o = {}; ['uFog', 'uSunCol', 'uAmb', 'uSun', 'uFogD', 'uT', 'uNight', 'uWind', ...n].forEach(x => o[x] = env[x]); return o; };
// ---------- 布 ----------
const CLOTH_V = `
uniform vec2 uSize; uniform float uAmp,uSeed,uPin,uFold,uLift,uGather; uniform vec4 uCover; 
varying vec2 vUv,vPuv; varying vec3 vN,vW;
${FOG}
vec3 P(vec2 q){ // q: 0..1（左上为原点往下）
  float x=(q.x-.5)*uSize.x, y=-q.y*uSize.y, t=uT*uWind;
  float hang=mix(q.y, sin(q.y*3.14159)*sin(q.x*3.14159)*1.3, uPin);
  float w=sin(x*.42+y*.33-t*1.35+uSeed)*.52+sin(x*.9-y*.52-t*1.9+uSeed*2.1)*.24+sin((x*.25+y*.8)-t*2.4+uSeed*.7)*.2+sin(x*1.7+y*1.3-t*3.1+uSeed*3.)*.06;
  float z=uAmp*w*(.12+.95*hang); y-=.16*uFold*(1.-abs(sin(q.x*uSize.x*1.5708/uGather)))*(1.-q.y);
  z+=uFold*(sin(x*(6.2832/uGather)+sin(y*.21+uSeed)*1.1)+.45*sin(x*(6.2832/uGather)*1.73+y*.16+uSeed*2.))*(.55+.45*q.y)*(1.-uPin*.6);
  float sw=uAmp*.35*sin(t*.55+uSeed+y*.12)*hang*(1.-uPin);
  y+=uAmp*.10*hang*(1.-cos(w*1.6)); 
  // 掀起：底边先动，沿布面卷上去
  if(uLift>0.){ float d=1.-q.y; float L=clamp(uLift*1.75-d*.75,0.,1.); L=L*L*(3.-2.*L); float th=L*2.75; float ax=uSize.y*q.y; float R=ax*.62; float ys=-ax*cos(th)*mix(1.,.55,L), zs=-ax*sin(th)*mix(1.,.8,L); y=mix(y,ys,clamp(uLift*6.,0.,1.)); z=z*(1.-L*.6)+zs-R*.0; z+=sin(q.x*9.+uT*6.)*.35*L; }
  return vec3(x+sw,y,z);
}
void main(){
  vec2 q=vec2(uv.x,1.-uv.y); vec3 p=P(q); float e=.012; vec3 a=P(q+vec2(e,0.))-p, b=P(q+vec2(0.,e))-p;
  vN=normalize(mat3(modelMatrix)*cross(b,a)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vUv=q; vPuv=(vec2(uv.x,uv.y)-.5)*uCover.xy+.5+uCover.zw; gl_Position=projectionMatrix*viewMatrix*w; }`;
const CLOTH_F = `
uniform sampler2D uMap,uMap2,uWeave,uCal; uniform vec2 uSize; uniform float uWipe,uShd,uInv,uStc; uniform vec2 uOrig; uniform float uVat,uDye,uHem,uMixB,uTrans,uGlow,uAlpha,uWarp,uBright; uniform vec3 uTint;
varying vec2 vUv,vPuv; varying vec3 vN,vW;
${FOG}
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 N=normalize(vN), Vd=normalize(cameraPosition-vW); bool back=!gl_FrontFacing; if(back) N=-N;
  vec2 m=min(vUv,1.-vUv)*uSize; float ed=min(m.x,m.y);
  vec3 c=texture2D(uMap,vPuv).rgb; if(uMixB>.001) c=mix(c,texture2D(uMap2,vPuv).rgb,uMixB);
  if(uWipe>.001){ float d=length((vUv-uOrig)*uSize)/uSize.x; float f=uWipe*1.75-d-(ns(vUv*vec2(6.,4.))*.5+ns(vUv*17.)*.25)*.34; float a=smoothstep(0.,.07,f); c=mix(c,texture2D(uMap2,vPuv).rgb,a); c=mix(c,vec3(.09,.24,.37),smoothstep(-.10,0.,f)*(1.-smoothstep(0.,.10,f))*.75); }
  if(uVat<.999){ float l=dot(c,vec3(.3,.59,.11)); float pat=smoothstep(.42,.72,l); vec3 raw=mix(vec3(.93,.91,.85),vec3(.90,.84,.70),pat*.75); float nz=ns(vUv*vec2(7.,5.))*.10+ns(vUv*31.)*.03; float f=uVat*1.25-(1.-vUv.y)-nz; float a=smoothstep(0.,.05,f); 
    vec3 wet=mix(raw,vec3(.36,.56,.52),.8-pat*.6); vec3 d2=mix(wet,c,smoothstep(.02,.30,f)); c=mix(raw,d2,a); c*=1.-.25*smoothstep(-.03,0.,f)*(1.-smoothstep(0.,.03,f)); }
  // 染：先是靛蓝单色，颜色从下往上洇开
  if(uDye<.999){ float l=dot(c,vec3(.3,.59,.11)); if(uInv>.5) l=clamp((.80-l)*1.9,0.,1.); vec3 mono=mix(vec3(.075,.20,.33),vec3(.95,.93,.87),smoothstep(.04,.96,l)); 
    float nz=ns(vUv*vec2(5.,4.))*.5+ns(vUv*13.)*.28+ns(vUv*37.)*.12; float f=uDye*1.75-(1.-vUv.y)*.62-nz*.55; float a=smoothstep(0.,.16,f); 
    c=mix(mono,c,a); c*=1.-.22*smoothstep(-.10,.0,f)*(1.-smoothstep(.0,.12,f)); }
  c*=uBright;
  // 包边与走线
  float hem=uHem; if(hem>0.){ float he=smoothstep(hem,hem-.03,ed); vec3 paper=vec3(.955,.935,.88); c=mix(c,paper,he*.97);
    float al=(m.x<m.y? vUv.y*uSize.y: vUv.x*uSize.x); float q=fract(al*1.55); float st=smoothstep(.034,.018,abs(ed-hem*.52))*smoothstep(.10,.14,q)*smoothstep(.66,.62,q); c=mix(c,vec3(.72,.20,.15),st*uStc); c*=1.-.12*smoothstep(.05,.0,abs(ed-hem)); }
  float wv=texture2D(uWeave,vUv*uSize*uWarp).r; c*=.87+.24*wv;
  c*=uTint;
  float nl=dot(N,uSun); float dif=clamp(nl*.62+.42,0.,1.); vec3 lit=uAmb*.62+uSunCol*dif*.62; 
  float tr=clamp(-nl,0.,1.); float eye=pow(clamp(dot(-Vd,uSun),0.,1.),3.);
  float key=dot(N,normalize(vec3(-.80,.28,.53))); lit*=mix(1.,.70+.62*smoothstep(-.35,.95,key),uShd); 
  vec3 col=c*lit; col+=c*uSunCol*(tr*.30+tr*eye*.55)*uTrans*mix(.86,.62+.5*smoothstep(-.3,.9,key),uShd); 
  col+=uSunCol*pow(clamp(dot(N,normalize(uSun+Vd)),0.,1.),26.)*.045*(1.-uNight);
  col+=c*uGlow; 
  col=fogIt(col,vW); gl_FragColor=vec4(col,uAlpha); }`;
export function clothMat(env, o = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: CLOTH_V, fragmentShader: CLOTH_F, side: THREE.DoubleSide, transparent: !!o.transparent, uniforms: { ...pick(env),
    uSize: { value: new THREE.Vector2(o.w || 16, o.h || 10) }, uAmp: { value: o.amp ?? 1.25 }, uSeed: { value: o.seed ?? 0 }, uPin: { value: o.pin ?? 0 }, uFold: { value: o.fold ?? .26 }, uGather: { value: o.gather ?? 4.2 }, uLift: { value: 0 }, uCover: { value: new THREE.Vector4(1, 1, 0, 0) },
    uMap: { value: null }, uMap2: { value: null }, uWeave: { value: tex('weave', { repeat: true, aniso: 8 }) }, uDye: { value: o.dye ?? 1 }, uVat: { value: o.vat ?? 1 }, uWipe: { value: 0 }, uShd: { value: o.shade ?? 1 }, uInv: { value: o.inv ?? 0 }, uStc: { value: o.stitch ?? 1 }, uOrig: { value: new THREE.Vector2(.5, .5) }, uHem: { value: o.hem ?? .28 }, uMixB: { value: 0 }, uTrans: { value: o.trans ?? 1 }, uGlow: { value: o.glow ?? 0 }, uAlpha: { value: 1 }, uWarp: { value: o.warp ?? .55 }, uTint: { value: o.tint ? C3(o.tint) : V3(1, 1, 1) }, uBright: { value: o.bright ?? 1 } } });
  if (o.map) setMap(m, o.map, o); return m;
}
// 贴图按“铺满”裁切；repeat 则按实际尺寸平铺
export function setMap(m, name, o = {}, slot = 'uMap') {
  const t = tex(name, { repeat: !!o.repeat, aniso: 8 }); m.uniforms[slot].value = t; const S = m.uniforms.uSize.value;
  if (o.repeat) m.uniforms.uCover.value.set(S.x / o.repeat, S.y / o.repeat, o.ox || 0, o.oy || 0);
  else onTex(t, () => { const a = t.userData.aspect, b = S.x / S.y, z = o.zoom || 1; m.uniforms.uCover.value.set((a > b ? b / a : 1) / z, (a > b ? 1 : a / b) / z, o.ox || 0, o.oy || 0); });
}
// ---------- 海 ----------
export const seaH = (x, z, t) => .62 * Math.sin(x * .11 + z * .07 + t * .62) + .42 * Math.sin(-x * .07 + z * .16 + t * .8) + .22 * Math.sin(x * .24 + z * .19 - t * 1.05);
export function seaMat(env, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...pick(env, 'uSkyLow', 'uSkyMid'), uMap: { value: tex('sea', { repeat: true, aniso: 16 }) }, uWeave: { value: tex('weave', { repeat: true, aniso: 8 }) }, uAmpS: { value: o.amp ?? 1 }, uTintS: { value: C3(o.tint || '#ffffff') }, uOff: { value: new THREE.Vector2() } },
    vertexShader: `${FOG} uniform float uAmpS; uniform vec2 uOff; varying vec3 vW,vN; varying float vH;
    float H(vec2 p){ return (.62*sin(p.x*.11+p.y*.07+uT*.62)+.42*sin(-p.x*.07+p.y*.16+uT*.8)+.22*sin(p.x*.24+p.y*.19-uT*1.05))*uAmpS; }
    void main(){ vec4 w=modelMatrix*vec4(position,1.); float h=H(w.xz); w.y+=h; vH=h; float e=.6; vN=normalize(vec3(h-H(w.xz+vec2(e,0.)),e,h-H(w.xz+vec2(0.,e)))); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform sampler2D uMap,uWeave; uniform vec3 uSkyLow,uSkyMid,uTintS; uniform vec2 uOff; varying vec3 vW,vN; varying float vH;
    void main(){ vec3 N=normalize(vN), Vd=normalize(cameraPosition-vW); float d=length(cameraPosition-vW); vec2 p=vW.xz+uOff;
      vec3 t1=texture2D(uMap,p*.052+vec2(uT*.0035,0.)).rgb; vec3 t2=texture2D(uMap,p*.0137+.31).rgb; vec3 c=mix(t1,t2,smoothstep(14.,90.,d)*.55); 
      vec3 flatc=vec3(.20,.375,.50); c=mix(c,flatc,smoothstep(50.,210.,d)*.8); c*=uTintS; c*=.86+.26*texture2D(uWeave,p*.62).r;
      float nl=clamp(dot(N,uSun)*.6+.5,0.,1.); vec3 col=c*(uAmb*.62+uSunCol*nl*.62); 
      float fr=pow(1.-clamp(dot(N,Vd),0.,1.),4.); col=mix(col,mix(uSkyMid,uSkyLow,.5)*.92,fr*.55);
      vec3 R=reflect(-Vd,normalize(N+vec3((t1.r-.25)*.22,0.,(t1.g-.35)*.22))); float g=pow(clamp(dot(R,uSun),0.,1.),46.); col+=uSunCol*g*.85*(1.-.35*uNight); col+=vH*.022;
      gl_FragColor=vec4(fogIt(col,vW),1.); }` });
}
// ---------- 天 ----------
export function skyMat(env) {
  return new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...pick(env, 'uSkyTop', 'uSkyMid', 'uSkyLow', 'uDisc', 'uDiscR'), uIPV: { value: new THREE.Matrix4() }, uLin: { value: tex('linen', { repeat: true }) }, uCam: { value: V3() } },
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,.99999,1.); }`,
    fragmentShader: `uniform vec3 uSkyTop,uSkyMid,uSkyLow,uDisc,uSun,uSunCol,uCam; uniform float uDiscR,uT,uNight; uniform mat4 uIPV; uniform sampler2D uLin; varying vec2 vP;
    float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec4 a=uIPV*vec4(vP,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); float y=d.y; 
      vec3 c=mix(uSkyLow,uSkyMid,smoothstep(-.02,.20,y)); c=mix(c,uSkyTop,smoothstep(.12,.78,y));
      float an=acos(clamp(dot(d,uSun),-1.,1.)); c+=uSunCol*(exp(-an*8.)*.20+exp(-an*2.6)*.07)*(1.-uNight*.5);
      float r=an/uDiscR; vec3 up=vec3(0.,1.,0.); vec3 sx=normalize(cross(up,uSun)), sy=cross(uSun,sx); float th=atan(dot(d,sy),dot(d,sx));
      // 绣出来的太阳：一圈圈丝线
      float ring=.5+.5*sin(r*44.+sin(th*3.)*.4); float th2=.5+.5*sin(th*150.+r*18.); vec3 dc=mix(uDisc,uDisc*vec3(1.16,1.28,1.2)+.04,ring*.55)*(.93+.12*th2); float disc=smoothstep(1.015,.985,r); c=mix(c,dc,disc);
      c=mix(c,uDisc*.8,smoothstep(.035,.0,abs(r-1.09))*step(.42,fract(th*9.55))*.55);
      if(uNight>.01){ vec2 q=vec2(atan(d.x,-d.z),y)*34.; vec2 i=floor(q); float s=h1(i); vec2 f=fract(q)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.6; float st=step(.90,s)*smoothstep(.055,.0,min(abs(f.x)+abs(f.y)*6.,abs(f.y)+abs(f.x)*6.)*.35); c+=vec3(.95,.93,.85)*st*uNight*smoothstep(.06,.3,y)*(.5+.5*sin(uT*1.5+s*50.)); }
      float l=texture2D(uLin,vec2(atan(d.x,-d.z)*1.6,y*1.7)).r; c*=.955+.09*l; gl_FragColor=vec4(c,1.); }` });
}
// ---------- 线 ----------
export function threadMat(env, col = '#c9382a', o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...pick(env), uCol: { value: C3(col) }, uCol2: { value: C3(o.col2 || col) }, uMixX: { value: -1e4 }, uMixW: { value: 1 }, uTurns: { value: o.turns || 60 }, uA: { value: 0 }, uB: { value: 1 }, uGlowT: { value: o.glow || 0 } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv=uv; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform vec3 uCol,uCol2; uniform float uTurns,uA,uB,uGlowT,uMixX,uMixW; varying vec2 vUv; varying vec3 vN,vW;
    void main(){ if(vUv.x<uA||vUv.x>uB) discard; vec3 N=normalize(vN),Vd=normalize(cameraPosition-vW); float a=vUv.x*uTurns; float s=fract(a+vUv.y*2.); float fw=clamp(fwidth(a)*2.2,0.,1.);
      float gr=smoothstep(.0,.20,s)*smoothstep(1.,.80,s); gr=mix(gr,.72,fw); float fib=.5+.5*sin((a*7.+vUv.y*31.)*6.2832); fib=mix(fib,.5,clamp(fwidth(a)*14.,0.,1.));
      vec3 uC=mix(uCol2,uCol,smoothstep(uMixX+uMixW,uMixX-uMixW,vW.x+sin(vUv.y*6.3+vW.x*3.)*.12)); vec3 c=uC*(.48+.60*gr)*(.93+.14*fib); float nl=clamp(dot(N,uSun)*.55+.5,0.,1.); float rim=pow(1.-clamp(abs(dot(N,Vd)),0.,1.),2.);
      vec3 col=c*(uAmb*.66+uSunCol*nl*.72)+uC*rim*.10+uSunCol*pow(clamp(dot(N,normalize(uSun+Vd)),0.,1.),18.)*.10+uC*uGlowT; gl_FragColor=vec4(fogIt(col,vW),1.); }` });
}
// ---------- 通用：毛毡/木/纸 等实心件 ----------
export function feltMat(env, col = '#f3ecdd', o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...pick(env), uCol: { value: C3(col) }, uWeave: { value: tex('weave', { repeat: true }) }, uW: { value: o.weave ?? .8 }, uGlow: { value: o.glow || 0 }, uGrow: { value: 1 } }, side: o.side ?? THREE.FrontSide,
    vertexShader: `${FOG} varying vec3 vN,vW,vL; uniform float uGrow; void main(){ vec3 p=position; vL=p; mat4 M=modelMatrix;
      #ifdef USE_INSTANCING
      M=modelMatrix*instanceMatrix;
      #endif
      vec4 w=M*vec4(p,1.); vN=normalize(mat3(M)*normal); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform vec3 uCol; uniform sampler2D uWeave; uniform float uW,uGlow; varying vec3 vN,vW,vL; void main(){ vec3 N=normalize(vN),Vd=normalize(cameraPosition-vW); vec3 a=abs(N); vec2 q=a.y>a.x&&a.y>a.z?vL.xz:(a.x>a.z?vL.zy:vL.xy); float w=texture2D(uWeave,q*uW).r;
      float nl=clamp(dot(N,uSun)*.6+.46,0.,1.); vec3 c=uCol*(.88+.22*w); vec3 col=c*(uAmb*.62+uSunCol*nl*.66)+c*uGlow; float rim=pow(1.-clamp(dot(N,Vd),0.,1.),3.); col+=uSunCol*rim*.06; gl_FragColor=vec4(fogIt(col,vW),1.); }` });
}
// ---------- 贴片（云、风筝、白鹭等带透明边的图） ----------
export function cardMat(env, name, o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: o.depth ?? false, side: THREE.DoubleSide, uniforms: { ...pick(env), uMap: { value: tex(name, { aniso: 8 }) }, uAlpha: { value: o.alpha ?? 1 }, uLit: { value: o.lit ?? .6 }, uTint: { value: C3(o.tint || '#ffffff') }, uFogK: { value: o.fog ?? 1 }, uFlap: { value: 0 }, uBend: { value: o.bend || 0 }, uCut: { value: o.cut ?? .004 } },
    vertexShader: `${FOG} varying vec2 vUv; varying vec3 vW,vN; uniform float uFlap,uBend; void main(){ vUv=uv; vec3 p=position; ${o.vert || ''} vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*normal); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform sampler2D uMap; uniform float uAlpha,uLit,uFogK,uCut; uniform vec3 uTint; varying vec2 vUv; varying vec3 vW,vN; void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<uCut) discard; vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float nl=dot(N,uSun); float d=clamp(abs(nl)*.45+.55,0.,1.);
      vec3 c=t.rgb*uTint; vec3 lit=c*(uAmb*.62+uSunCol*d*.62); vec3 col=mix(c,lit,uLit); vec3 f=fogIt(col,vW); gl_FragColor=vec4(mix(col,f,uFogK),t.a*uAlpha); }` });
}
export { pick };

// 沈绣：由明暗推出丝线起伏，光一扫就泛丝光
export function silkMat(env, map, map2) {
  return new THREE.ShaderMaterial({ uniforms: { ...pick(env), uMap: { value: tex(map, { aniso: 8 }) }, uMap2: { value: tex(map2, { aniso: 8 }) }, uMix: { value: 0 }, uPx: { value: new THREE.Vector2(1 / 1268, 1 / 3640) }, uL: { value: V3(-.4, .5, .8) }, uSheen: { value: 1 } },
    vertexShader: `${FOG} varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec3 p=position; p.z+=.10*sin(uv.y*9.+uT*.5)*sin(uv.x*3.14159); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform sampler2D uMap,uMap2; uniform float uMix,uSheen; uniform vec2 uPx; uniform vec3 uL; varying vec2 vUv; varying vec3 vW; float L(vec2 u){ return dot((uMix>.5?texture2D(uMap2,u):texture2D(uMap,u)).rgb,vec3(.33)); }
    void main(){ vec3 a=texture2D(uMap,vUv).rgb; if(uMix>.001) a=mix(a,texture2D(uMap2,vUv).rgb,uMix); vec2 e=uPx*1.3; float dx=L(vUv+vec2(e.x,0.))-L(vUv-vec2(e.x,0.)), dy=L(vUv+vec2(0.,e.y))-L(vUv-vec2(0.,e.y)); vec3 N=normalize(vec3(-dx*2.4,-dy*2.4,1.)); vec3 V=normalize(cameraPosition-vW), l=normalize(uL-vW*vec3(1.,1.,0.)+vec3(0.)); vec3 H=normalize(l+V); float d=clamp(dot(N,l),0.,1.); float s=pow(clamp(dot(N,H),0.,1.),22.); vec3 c=a*(.60+.52*d)+vec3(1.,.95,.84)*s*(.10+.55*dot(a,vec3(.33)))*uSheen; float r=length((vW.xy-cameraPosition.xy)/max(1.,cameraPosition.z)); c*=1.-.30*smoothstep(.25,.95,r); gl_FragColor=vec4(c,1.); }` });
}
// 走针的圆环（风筝哨口的声波）
export function ringMat(env, col = '#fff6e4') { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uCol: { value: C3(col) }, uA: { value: 1 }, uN: { value: 60 }, uR: { value: 1 }, uW: { value: .02 } }, vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `uniform vec3 uCol; uniform float uA,uN,uR,uW; varying vec2 vP; void main(){ float r=length(vP); float d=abs(r-.96); float fw=fwidth(r); float ln=smoothstep(uW+fw,uW,d); float a=atan(vP.y,vP.x)/6.28318*uN; float st=smoothstep(.10,.18,fract(a))*smoothstep(.70,.62,fract(a)); gl_FragColor=vec4(uCol,ln*st*uA); }` }); }

// 一组线段（桥索、鲸骨、地图针脚）：每段可单独延时长出，自动保证最小像素宽
export function lineSet(env, segs, { col = '#f7f1e4', r = .03, min = 1.5, vert = '', lit = 1, glow = 0 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const n = segs.length, A = new Float32Array(n * 3), B = new Float32Array(n * 3), D = new Float32Array(n * 3);
  segs.forEach((s, i) => { A.set(s.slice(0, 3), i * 3); B.set(s.slice(3, 6), i * 3); D[i * 3] = s[6] || 0; D[i * 3 + 1] = s[7] || .5; D[i * 3 + 2] = s[8] ?? 1; }); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 3)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...pick(env), uCol: { value: C3(col) }, uG: { value: 1e3 }, uPix: { value: .0006 }, uR: { value: r }, uMin: { value: min }, uGlow: { value: glow }, uX: { value: 0 } },
    vertexShader: `${FOG} attribute vec3 aA,aB,aD; uniform float uG,uPix,uR,uMin,uX; varying vec3 vW; varying float vS; vec3 bend(vec3 p){ ${vert} return p; }
    void main(){ float q=clamp((uG-aD.x)/aD.y,0.,1.); q=1.-pow(1.-q,3.); vec3 A=(modelMatrix*vec4(bend(aA),1.)).xyz,B=(modelMatrix*vec4(bend(aB),1.)).xyz; vec3 p=mix(A,mix(A,B,q),position.x); vW=p; vec4 v=viewMatrix*vec4(p,1.); vec3 d=(viewMatrix*vec4(B-A,0.)).xyz; vec3 s=normalize(cross(d,v.xyz)); float w=max(uR*aD.z,-v.z*uPix*uMin*.5); v.xyz+=s*position.y*w*step(.0005,q); vS=position.y; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `${FOG} uniform vec3 uCol; uniform float uGlow; varying vec3 vW; varying float vS; void main(){ vec3 c=uCol*(.80+.28*sqrt(max(0.,1.-vS*vS))); vec3 col=c*(uAmb*.66+uSunCol*.52)+c*uGlow; gl_FragColor=vec4(fogIt(col,vW),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.u = m.uniforms; o.fit = (cam, px) => { m.uniforms.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / px; }; return o;
}
// 书页：绕书脊翻动，页面带弧度，正反两面各一张图
export function pageMat(env, front, back, { w = 12, h = 7.8 } = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...pick(env), uF: { value: tex(front, { aniso: 8 }) }, uB: { value: tex(back, { aniso: 8 }) }, uP: { value: 0 }, uWd: { value: w }, uZ: { value: 0 }, uPlainB: { value: 0 }, uShade: { value: 0 } },
    vertexShader: `${FOG} uniform float uP,uWd,uZ; varying vec2 vUv; varying vec3 vW,vN; varying float vA; void main(){ vUv=uv; float s=(1.-uv.x)*uWd; float q=1.-uv.x; float th=uP*3.14159; float an=th+sin(q*3.14159)*sin(th)*.34*(uP<.5?1.:-.8)-q*sin(th)*.22; vec3 p=vec3(-s*cos(an),position.y,s*sin(an)+uZ+.02); vA=an; vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*vec3(sin(an),0.,cos(an))); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${FOG} uniform sampler2D uF,uB; uniform float uPlainB,uShade; varying vec2 vUv; varying vec3 vW,vN; varying float vA; void main(){ vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vN); bool fr=dot(N,V)>0.; if(!fr) N=-N; vec3 c=fr?texture2D(uF,vUv).rgb:mix(texture2D(uB,vec2(1.-vUv.x,vUv.y)).rgb,vec3(.80,.74,.66),uPlainB); float nl=clamp(dot(N,uSun)*.62+.48,0.,1.); vec3 col=c*(uAmb*.60+uSunCol*nl*.70); col*=1.-.42*exp(-(1.-vUv.x)*20.); col*=1.-uShade*.5; gl_FragColor=vec4(fogIt(col,vW),1.); }` });
}
