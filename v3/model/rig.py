# 低模 + 贴图 → 带骨骼的 GLB。骨骼静止时都不转（眼睛除外），动作由 xiaotong-motion.mjs 算
import numpy as np,pickle,json,struct,sys,cv2,io
from PIL import Image
from sculpt import frame,EYE,ER
from sdf import rot,ss,spline
NRM_=int(sys.argv[1]) if len(sys.argv)>1 else 2048; OUT_=sys.argv[2] if len(sys.argv)>2 else 'out/xt_raw.glb'
L=pickle.load(open('out/low.pkl','rb')); c0=np.array([0,2.86,-.02]); GK=lambda y:1+.135*ss(2.74,3.02,y)
def hp(p): p=np.array(p,float); return c0+(p-c0)*GK(p[1])
def hinv(V):
    y=V[:,1].copy()
    for _ in range(30): y=2.86+(V[:,1]-2.86)/GK(y)
    return c0+(V-c0)/GK(y)[:,None]
W,d,f,n=frame(1)
def hd(p): p=np.array(p,float); return W+(p-W)*(1+.42*ss(-.10,.10,(p-W)@d))
q=lambda a,b,c:W+d*a+f*b+n*c
def bp(p): c=np.array([.30,0,-.04]); return c+(np.array(p,float)-c)*np.array([1.14,1.06,1.14])
B=[('root',None,(0,0,0)),('hips','root',(0,1.50,-.02)),('spine','hips',(0,1.80,-.01)),('chest','spine',(0,2.14,0)),('neck','chest',(0,2.58,-.03)),('head','neck',(0,2.92,-.05)),('jaw','head',hp((0,3.08,.16))),('snout','head',hp((0,3.36,.55)))]
for i,p in enumerate(((0,1.60,-.24),(0,1.50,-.50),(0,1.49,-.80),(0,1.64,-1.06),(0,1.92,-1.20))): B.append((f'tail{i+1}','hips' if i==0 else f'tail{i}',p))
mir=lambda p,s:(s*p[0],p[1],p[2])
for s,t in((1,'L'),(-1,'R')):
    B+=[('ear1'+t,'head',mir(hp((.34,3.86,-.10)),s)),('ear2'+t,'ear1'+t,mir(hp((.44,4.24,-.12)),s)),('tuft'+t,'head',mir(hp((.50,3.30,-.05)),s)),('brow'+t,'head',mir(hp((.225,3.88,.40)),s)),('eye'+t,'head',mir(hp(EYE[0]),s)),('pup'+t,'eye'+t,mir(hp(EYE[0]),s)),('lidU'+t,'eye'+t,mir(hp(EYE[0]),s)),('lidD'+t,'eye'+t,mir(hp(EYE[0]),s)),
        ('clav'+t,'chest',mir((.16,2.46,-.02),s)),('arm'+t,'clav'+t,mir((.47,2.50,-.02),s)),('fore'+t,'arm'+t,mir((.905,2.165,-.03),s)),('hand'+t,'fore'+t,mir(W,s)),('fin1'+t,'hand'+t,mir(hd(q(.185,0,.0)),s)),('fin2'+t,'fin1'+t,mir(hd(q(.285,0,.02)),s)),('thumb'+t,'hand'+t,mir(hd(q(.055,.10,.02)),s)),
        ('leg'+t,'hips',mir((.262,1.46,0),s)),('shin'+t,'leg'+t,mir((.285,.93,.035),s)),('foot'+t,'shin'+t,mir(bp((.297,.22,-.03)),s)),('toe'+t,'foot'+t,mir(bp((.312,.065,.27)),s))]
names=[b[0] for b in B]; I={n_:i for i,n_ in enumerate(names)}; POS={b[0]:np.array(b[2],float) for b in B}; NB=len(B)
def Wt(n_,**k):
    w=np.zeros((n_,NB)); 
    for a,v in k.items(): w[:,I[a]]+=v
    return w
def weld(V): k=np.round(V*2e5).astype(np.int64); u,i=np.unique(k,axis=0,return_inverse=True); return i.ravel(),len(u)
def diffuse(V,F,w,it,lam=.5,keep=None):
    import scipy.sparse as sp
    i,m=weld(V); G=i[F]; e=np.concatenate([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]); e=e[e[:,0]!=e[:,1]]; A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(m,m)).tocsr(); A.data[:]=1; D=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A; x=np.zeros((m,w.shape[1])); x[i]=w; kk=None if keep is None else np.zeros(m)
    if kk is not None: kk[i]=keep
    for _ in range(it): y=x+lam*(D@x-x); x=y if kk is None else y*(1-kk[:,None])+x*kk[:,None]
    return x[i]
def smile(x,z,a=.43,z0=.46,b=.60):
    ph=np.arctan2(x/a,np.maximum((z-z0),-.2)/b); s=np.clip(np.abs(np.sin(ph)),0,1); s=np.where(z<z0,1.0,s); return 3.022+.250*s**2.1,np.sqrt((x/a)**2+((z-z0)/b)**2)
def wt_head(V,F):
    P=hinv(V); x,y,z=P.T; r=np.hypot(x,z+.02); H=np.maximum(ss(2.62,2.94,y),ss(.29,.40,r)*ss(2.56,2.64,y)); C=ss(2.68,2.48,y)*(1-H); w=Wt(len(V),head=H,chest=C,neck=1-H-C); hd_=I['head']
    def move(m,bone): 
        a=w[:,hd_]*np.clip(m,0,1); w[:,hd_]-=a; w[:,I[bone]]+=a
    ys,rho=smile(x,z); below=np.where(rho<1.04,ss(.035,-.045,y-ys),ss(.10,-.16,y-ys)); jw=below*ss(.20,.56,z)*(r>.25); move(jw,'jaw'); up=(1-below); move(ss(.45,.98,z)*up,'snout')
    for s,t in((1,'L'),(-1,'R')):
        sd=ss(.05,.16,s*x); e1=ss(3.86,4.14,y)*sd; e2=ss(4.14,4.52,y)*sd; a=w[:,hd_]*e1; w[:,hd_]-=a; w[:,I['ear1'+t]]+=a*(1-e2); w[:,I['ear2'+t]]+=a*e2
        move(ss(.50,.86,s*x)*ss(3.98,3.80,y)*ss(.32,.10,z),'tuft'+t)
    return diffuse(V,F,w,5)
def limb(V,J,B1,wd):
    # J：关节位置；沿角平分面过渡
    pass
def wt_arm(V,F):
    x=V; u=POS['foreL']-POS['armL']; u/=np.linalg.norm(u); v=POS['handL']-POS['foreL']; v/=np.linalg.norm(v); e=u+v; e/=np.linalg.norm(e); fw=ss(-.12,.12,(x-POS['foreL'])@e); hw=ss(-.075,.055,(x-W)@d); f1=ss(-.035,.055,(x-POS['fin1L'])@d); f2=ss(-.035,.055,(x-POS['fin2L'])@d); lat=(x-W)@f; al=(x-W)@d; th=ss(.150,.215,lat-.02*0)*ss(-.02,.06,al)*ss(.62,.50,al); th=np.where(lat>.24,ss(.02,.09,al),th)
    f1=f1*(1-th); f2=f2*(1-th); w=Wt(len(V),armL=1-fw,foreL=fw*(1-hw),handL=fw*hw*(1-f1)*(1-th),fin1L=fw*hw*f1*(1-f2),fin2L=fw*hw*f1*f2,thumbL=fw*hw*(1-f1)*th); return diffuse(V,F,w,4)
def wt_leg(V,F): k=ss(1.08,.80,V[:,1]); h=ss(1.40,1.52,V[:,1])*.5; return diffuse(V,F,Wt(len(V),hips=h*(1-k),legL=(1-h)*(1-k),shinL=k),3)
def wt_sock(V,F): k=ss(.42,.20,V[:,1]); return diffuse(V,F,Wt(len(V),shinL=1-k,footL=k),3)
def wt_boot(V,F): z=V[:,2]; k=ss(POS['toeL'][2]-.12,POS['toeL'][2]+.10,z); a=ss(.30,.44,V[:,1])*ss(.10,-.02,z)*.25; return diffuse(V,F,Wt(len(V),footL=(1-k)*(1-a),toeL=k,shinL=(1-k)*a),3)
def torso(y,cl=0): a=ss(1.56,1.92,y); b=ss(1.90,2.28,y); return (1-a),a*(1-b),a*b
def wt_jersey(V,F):
    x,y,z=V.T; h,s_,c=torso(y); w=Wt(len(V),hips=h,spine=s_,chest=c)
    for s,t in((1,'L'),(-1,'R')):
        A=POS['arm'+t]; u=POS['fore'+t]-A; u/=np.linalg.norm(u); q_=V-A; al=q_@u; pe=np.linalg.norm(q_-np.outer(al,u),axis=1); m=ss(-.17,.13,al)*ss(.40,.30,pe)*(s*x>.18); cl=ss(.16,.42,s*x)*ss(2.22,2.42,y)*.75*(1-m); w*=(1-m-cl)[:,None]; w[:,I['arm'+t]]+=m; w[:,I['clav'+t]]+=cl
    return diffuse(V,F,w,26,.6)
def wt_shorts(V,F):
    x,y,z=V.T; k=ss(1.47,1.12,y)*(1-.55*np.exp(-(x/.075)**2)); l=ss(-.09,.09,x); return diffuse(V,F,Wt(len(V),hips=1-k,legL=k*l,legR=k*(1-l)),14,.6)
def wt_tail(V,F):
    P=np.array([POS[f'tail{i}'] for i in range(1,6)]+[(0,2.62,-1.16)]); S=spline(P,200); from scipy.spatial import cKDTree
    k=np.array([np.argmin(np.linalg.norm(S-p,axis=1)) for p in P]); u=np.interp(cKDTree(S).query(V)[1],k,np.arange(6)); w=np.zeros((len(V),NB)); 
    for i in range(5): c=i+.5; w[:,I[f'tail{i+1}']]=np.clip(1-np.abs(u-c),0,1)
    w[u<.5]=0; w[u<.5,I['tail1']]=1; w[u>4.5]=0; w[u>4.5,I['tail5']]=1; h=ss(.35,.0,u)*.5; w*=(1-h)[:,None]; w[:,I['hips']]+=h; return diffuse(V,F,w,8)
one=lambda b:(lambda V,F:Wt(len(V),**{b:1.}))
def wt_up(V,F): P=hinv(V); m=ss(.45,.98,P[:,2]); return Wt(len(V),head=1-m,snout=m)
FN={'head':wt_head,'nose':one('snout'),'teethU':wt_up,'teethL':one('jaw'),'tongue':one('jaw'),'jersey':wt_jersey,'shorts':wt_shorts,'legL':wt_leg,'sockL':wt_sock,'bootL':wt_boot,'armL':wt_arm,'tail':wt_tail}
for t in 'LR': FN.update({'eye'+t:one('eye'+t),'pup'+t:one('pup'+t),'lidU'+t:one('lidU'+t),'lidD'+t:one('lidD'+t),'brow'+t:one('brow'+t)})
VV=[];NN=[];UU=[];FF=[];WW=[];base=0; sw=[I[n_[:-1]+{'L':'R','R':'L'}[n_[-1]]] if n_[-1] in 'LR' and n_[:-1]+{'L':'R','R':'L'}[n_[-1]] in I else I[n_] for n_ in names]
for nm,m in L.items():
    if nm=='ball': continue
    V,F,N,uv=m['V'],m['F'],m['N'],m['UV']
    if nm=='legL':   # 裤子里面那截大腿收细，抬腿时不会从裤子里顶出来
        V=V.copy(); k_=1-.30*ss(1.02,1.20,V[:,1]); V[:,0]=.272+(V[:,0]-.272)*k_; V[:,2]=.012+(V[:,2]-.012)*k_
    w=np.clip(FN[nm](V,F),0,None); w/=w.sum(1,keepdims=True)
    for mr in (0,1) if nm in('legL','sockL','bootL','armL') else (0,):
        if mr: V=V*[-1,1,1]; N=N*[-1,1,1]; F=F[:,::-1]; w=w[:,sw]
        VV.append(V); NN.append(N); UU.append(uv); FF.append(F+base); WW.append(w); base+=len(V)
V,N,uv,F,w=map(np.concatenate,(VV,NN,UU,FF,WW)); o=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,o,1); ww[ww<.004]=0; ww/=ww.sum(1,keepdims=True); o[ww==0]=0
print('顶点',len(V),'三角',len(F),'骨头',NB,'每点平均骨头',(ww>0).sum(1).mean())
# —— 写 GLB ——
def quat(R):
    from scipy.spatial.transform import Rotation; return Rotation.from_matrix(R).as_quat()
nodes=[]; world=[]; 
for i,(nm,par,p) in enumerate(B):
    nd={'name':nm}; M=np.eye(4); p=np.array(p,float)
    if nm[:-1]=='eye': s=1 if nm[-1]=='L' else -1; R=rot(-14,s*20,0); S=np.array(ER)*1.135; M[:3,:3]=R@np.diag(S); M[:3,3]=p; nd['rotation']=[float(a) for a in quat(R)]; nd['scale']=[float(a) for a in S]; nd['translation']=[float(a) for a in p-POS[par]]
    elif par and par[:3]=='eye' : M=world[I[par]].copy()
    else: M[:3,3]=p; nd['translation']=[float(a) for a in (p-POS[par] if par else p)]
    world.append(M); nodes.append(nd)
for i,(nm,par,p) in enumerate(B):
    if par: nodes[I[par]].setdefault('children',[]).append(i)
ibm=np.stack([np.linalg.inv(M).T for M in world]).astype('<f4')
buf=bytearray(); views=[]; acc=[]
def add(a,ct,ty,tgt=None,mm=False,norm=False):
    while len(buf)%4: buf.append(0)
    b=a.tobytes(); views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b),**({'target':tgt} if tgt else {})}); buf.extend(b); x={'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':ty}
    if mm: x['min']=[float(v) for v in a.min(0)]; x['max']=[float(v) for v in a.max(0)]
    if norm: x['normalized']=True
    acc.append(x); return len(acc)-1
def prim(V,N,uv,F,w=None,o=None):
    a={'POSITION':add(V.astype('<f4'),5126,'VEC3',34962,True),'NORMAL':add(N.astype('<f4'),5126,'VEC3',34962),'TEXCOORD_0':add(uv.astype('<f4'),5126,'VEC2',34962)}
    if w is not None: a['JOINTS_0']=add(o.astype('u1'),5121,'VEC4',34962); a['WEIGHTS_0']=add(w.astype('<f4'),5126,'VEC4',34962)
    return {'attributes':a,'indices':add(F.astype('<u4').ravel(),5125,'SCALAR',34963),'material':0}
body=prim(V,N,uv,F,ww,o); b=L['ball']; ball=prim(b['V'],b['N'],b['UV'],b['F']); im=add(ibm.reshape(-1,16),5126,'MAT4')
nodes+=[{'name':'XiaotongBody','mesh':0,'skin':0},{'name':'Football','mesh':1,'translation':[-.30,.36,.80]},{'name':'Xiaotong','children':[0,NB],'extras':{'hand':{k:[round(float(x),4) for x in v] for k,v in dict(d=d,f=f,n=n).items()}}},{'name':'Stage','children':[NB+2,NB+1]}]
imgs=[]
for fn in('t_col','t_nrm','t_orm'):
    while len(buf)%4: buf.append(0)
    im_=Image.open(f'out/{fn}.png').convert('RGB'); sz_={'t_col':2048,'t_nrm':NRM_,'t_orm':NRM_//2}[fn]; im_=im_.resize((sz_,sz_),Image.LANCZOS) if im_.width!=sz_ else im_; bb=io.BytesIO(); im_.save(bb,'WEBP',quality={'t_col':88,'t_nrm':86,'t_orm':80}[fn],method=6); p=bb.getvalue(); print(fn,len(p)//1024,'KB'); views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(p)}); buf.extend(p); imgs.append({'bufferView':len(views)-1,'mimeType':'image/webp','name':fn})
sm={'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}
J={'asset':{'version':'2.0','generator':'xiaotong rig.py'},'scene':0,'scenes':[{'nodes':[NB+3]}],'nodes':nodes,'meshes':[{'name':'Body','primitives':[body]},{'name':'Ball','primitives':[ball]}],'skins':[{'joints':list(range(NB)),'inverseBindMatrices':im,'skeleton':0}],'materials':[{'name':'Xiaotong','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1,'metallicRoughnessTexture':{'index':2}},'normalTexture':{'index':1},'occlusionTexture':{'index':2}}],'textures':[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}} for i in range(3)],'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp'],'images':imgs,'samplers':[sm],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]}
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(OUT_,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf)); print('写好 xt_raw.glb',(len(j)+len(buf))/1e6,'MB')
# 给动作脚本用的静止位置
json.dump({'pos':{k:[round(float(x),4) for x in v] for k,v in POS.items()},'hand':{k:[round(float(x),4) for x in v] for k,v in dict(d=d,f=f,n=n).items()}},open('out/rest.json','w'))
