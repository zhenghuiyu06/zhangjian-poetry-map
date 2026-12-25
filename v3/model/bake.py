# 高模 → 低模 + 一张贴图：减面、展 UV、把颜色/细节法线/遮蔽烤到 2048 图上
import sys,time,numpy as np,cv2,numba as nb,pickle
from numba import njit,prange
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
import fast_simplification as fs, xatlas
import sculpt as S
from sdf import *
T0=time.time(); log=lambda *a:print(f'{time.time()-T0:6.1f}s',*a,flush=True)
h=float(sys.argv[1]) if len(sys.argv)>1 else .0095; TX=int(sys.argv[2]) if len(sys.argv)>2 else 2048
KEEP={'head':7600,'nose':520,'tongue':240,'jersey':4600,'shorts':1900,'legL':640,'sockL':900,'bootL':1900,'armL':2300,'tail':2000,'browL':170,'browR':170,'ball':1300}
SCALE={'head':1.06,'nose':1.0,'teethU':1.1,'teethL':1.1,'tongue':.7,'jersey':1.16,'shorts':.72,'legL':.6,'sockL':.85,'bootL':1.0,'armL':.92,'tail':.8,'eyeL':1.25,'eyeR':1.25,'pupL':1.8,'pupR':1.8,'browL':1.,'browR':1.,'ball':.80}
P={p['name']:p for p in S.build(h)}; log('高模好了')
LO={p['name']:S.grow(p) for p in S.eyes(h,lo=True)}
for up in(1,0): p=S.grow(S.teeth(bool(up),nu=65,K=3)); LO[p['name']]=p
names=[n for n in P if n not in('legR','sockR','bootR','armR')]
cr2=lambda a,b:a[:,0]*b[:,1]-a[:,1]*b[:,0]
def clean(V,F):
    # 去掉没用到的点和退化三角
    a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); F=F[(a>1e-10)&(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; u,i=np.unique(F,return_inverse=True); return V[u],i.reshape(-1,3).astype(np.int32)
low={}
for n in names:
    if n in LO: q=LO[n]; low[n]=(q['V'].copy(),q['F'].astype(np.int32),q['V0'].copy()); continue
    V,F=P[n]['V'].astype(np.float32),P[n]['F']; v,f=fs.simplify(V,F,target_reduction=1-KEEP[n]/len(F),agg=3); v,f=clean(v.astype(np.float64),f); low[n]=(v,f,None)
log('低模',{n:len(low[n][1]) for n in names},'合计',sum(len(low[n][1]) for n in names)+sum(len(low[n][1]) for n in('legL','sockL','bootL','armL')))
at_=xatlas.Atlas()
for n in names: at_.add_mesh((low[n][0]*SCALE.get(n,1. if not n.startswith('lid') else .8)).astype(np.float32),low[n][1].astype(np.uint32))
co=xatlas.ChartOptions(); co.max_cost=6.; co.normal_deviation_weight=1.2; co.max_iterations=3; po=xatlas.PackOptions(); po.resolution=TX; po.padding=5; po.bilinear=True; po.bruteForce=False
at_.generate(co,po); log('展UV',at_.width,at_.height,'块数',at_.chart_count,'利用率',at_.utilization)
W_=H_=TX; M={}
for i,n in enumerate(names): vm,f,uv=at_.get_mesh(i); M[n]=dict(V=low[n][0][vm],F=f.astype(np.int32),UV=uv.astype(np.float64),src=vm,V0=None if low[n][2] is None else low[n][2][vm])
@njit(cache=True)
def raster(F,uv,W,H,tri,bc,base):
    for t in range(len(F)):
        a,b,c=F[t]; x0,y0=uv[a,0]*W,uv[a,1]*H; x1,y1=uv[b,0]*W,uv[b,1]*H; x2,y2=uv[c,0]*W,uv[c,1]*H; A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(A)<1e-9: continue
        for y in range(max(0,int(min(y0,y1,y2)-1)),min(H-1,int(max(y0,y1,y2)+1))+1):
            for x in range(max(0,int(min(x0,x1,x2)-1)),min(W-1,int(max(x0,x1,x2)+1))+1):
                px,py=x+.5,y+.5; w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/A; w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/A; w0=1-w1-w2; m=min(w0,w1,w2)
                if m>=-1e-6: tri[y,x]=base+t; bc[y,x,0]=w0; bc[y,x,1]=w1; bc[y,x,2]=w2
                elif tri[y,x]<0 and m>-1.2/ max(1e-6,abs(A))**.5: tri[y,x]=base+t; w0=max(0,w0); w1=max(0,w1); w2=max(0,w2); q=w0+w1+w2; bc[y,x,0]=w0/q; bc[y,x,1]=w1/q; bc[y,x,2]=w2/q
def vnorm(V,F,weld=True):
    # 接缝两边的同一点共用法线
    k=np.round(V*2e5).astype(np.int64); u,i=np.unique(k,axis=0,return_inverse=True); i=i.ravel(); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=np.zeros((len(u),3)); e=[V[F[:,(j+1)%3]]-V[F[:,j]] for j in range(3)]
    for j in range(3):
        a=e[j]; b=-e[(j+2)%3]; an=np.arccos(np.clip((a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-12),-1,1)); np.add.at(n,i[F[:,j]],f/(np.linalg.norm(f,axis=1,keepdims=True)+1e-15)*an[:,None])
    n=n[i]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
@njit(parallel=True,cache=True)
def closest(Q,N,idx,ptr,adj,V,F,VN,out,obc):
    for q in prange(len(Q)):
        best=1e9; bt=-1; b0=b1=b2=0.
        for kk in range(idx.shape[1]):
            v=idx[q,kk]
            for a in range(ptr[v],ptr[v+1]):
                t=adj[a]; A=V[F[t,0]]; B=V[F[t,1]]; C=V[F[t,2]]; ab=B-A; ac=C-A; ap=Q[q]-A; n=np.cross(ab,ac); nl=np.sqrt(n@n)+1e-15; pen=0. if (n@N[q])/nl>.15 else 1.
                d1=ab@ap; d2=ac@ap; bp=Q[q]-B; d3=ab@bp; d4=ac@bp; cp=Q[q]-C; d5=ab@cp; d6=ac@cp
                if d1<=0 and d2<=0: w=(1.,0.,0.)
                elif d3>=0 and d4<=d3: w=(0.,1.,0.)
                elif d6>=0 and d5<=d6: w=(0.,0.,1.)
                else:
                    vc=d1*d4-d3*d2; vb=d5*d2-d1*d6; va=d3*d6-d5*d4
                    if vc<=0 and d1>=0 and d3<=0: s=d1/(d1-d3); w=(1-s,s,0.)
                    elif vb<=0 and d2>=0 and d6<=0: s=d2/(d2-d6); w=(1-s,0.,s)
                    elif va<=0 and (d4-d3)>=0 and (d5-d6)>=0: s=(d4-d3)/((d4-d3)+(d5-d6)); w=(0.,1-s,s)
                    else: s=1/(va+vb+vc); w=(1-vb*s-vc*s,vb*s,vc*s)
                r=Q[q]-(A*w[0]+B*w[1]+C*w[2]); d=r@r+pen
                if d<best: best=d; bt=t; b0,b1,b2=w
        out[q]=bt; obc[q,0]=b0; obc[q,1]=b1; obc[q,2]=b2
rng=np.random.default_rng(5); LAT=gaussian_filter(rng.standard_normal((96,96,96)),.55,mode='wrap').astype(f4); LAT/=LAT.std()
@njit(parallel=True,fastmath=True,cache=True)
def fur(P,D,L,c,st,k,out):
    # 沿毛向把噪声拉长：一缕一缕的绒毛
    n=L.shape[0]
    for i in prange(len(P)):
        s=0.; ws=0.
        for q in range(-k,k+1):
            w=1-abs(q)/(k+1.); x=(P[i,0]+D[i,0]*q*st)/c; y=(P[i,1]+D[i,1]*q*st)/c; z=(P[i,2]+D[i,2]*q*st)/c; x0=np.floor(x); y0=np.floor(y); z0=np.floor(z); fx=x-x0; fy=y-y0; fz=z-z0; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); fz=fz*fz*(3-2*fz); a=int(x0)%n; b=int(y0)%n; e=int(z0)%n; a1=(a+1)%n; b1=(b+1)%n; e1=(e+1)%n
            v=(((L[a,b,e]*(1-fx)+L[a1,b,e]*fx)*(1-fy)+(L[a,b1,e]*(1-fx)+L[a1,b1,e]*fx)*fy)*(1-fz)+((L[a,b,e1]*(1-fx)+L[a1,b,e1]*fx)*(1-fy)+(L[a,b1,e1]*(1-fx)+L[a1,b1,e1]*fx)*fy)*fz); s+=v*w; ws+=w
        out[i]=s/ws
def furdir(n,P):
    x,y,z=P.T; o=np.zeros_like(P)
    if n=='head':
        f=ss(.95,.1,z); o[:]=np.stack([x*1.6,(y-3.35)*.7*np.where(y>3.35,.6,1)-.25,-np.ones_like(x)*.55],1); e=ss(3.85,4.05,y)*(np.abs(x)>.12); o=o*(1-e[:,None])+np.stack([np.sign(x)*.16,np.ones_like(x),-.05*np.ones_like(x)],1)*e[:,None]; nk=ss(2.9,2.7,y); o=o*(1-nk[:,None])+np.array([0,-1.,0])*nk[:,None]
    elif n=='armL': o[:]=np.array([.74,-.66,.1])
    elif n=='legL': o[:]=np.array([0,-1.,0])
    elif n=='tail': c=spline([(0,1.60,-.24),(0,1.50,-.50),(0,1.49,-.80),(0,1.64,-1.06),(0,1.90,-1.20),(0,2.5,-1.2)],80); i=cKDTree(c).query(P)[1]; d=np.gradient(c,axis=0); o=d[i]+.55*(P-c[i])/(np.linalg.norm(P-c[i],axis=1,keepdims=True)+1e-9)*np.linalg.norm(d[i],axis=1,keepdims=True)
    else: return None
    return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-9)
tri=np.full((H_,W_),-1,np.int32); bc=np.zeros((H_,W_,3),f4); base=0
for n in names: raster(M[n]['F'],M[n]['UV'],W_,H_,tri,bc,base); M[n]['base']=base; base+=len(M[n]['F'])
log('栅格化，覆盖',(tri>=0).mean())
COL=np.zeros((H_,W_,3),f4); NRM=np.zeros((H_,W_,3),f4); NRM[...,2]=1; AO=np.ones((H_,W_),f4); RGH=np.full((H_,W_),.8,f4)
# 遮蔽：用减到中等面数的各部件当遮挡物
from embreex import rtcore_scene as rs_; from embreex.mesh_construction import TriangleMesh
sc=rs_.EmbreeScene()
for n,p in P.items():
    if n=='ball' or n.startswith(('lid','pup')): continue
    F=p['F']; V=p['V'].astype(np.float32); t=min(1-1e-3,1-14000/len(F)) if len(F)>14000 else 0
    if t>0: V,F=fs.simplify(V,F,target_reduction=t)
    TriangleMesh(sc,V[F].astype(np.float32))
bsc=rs_.EmbreeScene(); 
def ao(Q,N,K=40,D=.75):
    o=np.zeros(len(Q),f4); r=np.random.default_rng(1); a=np.where(np.abs(N[:,:1])>.9,np.array([[0,1.,0]]),np.array([[1.,0,0]])); t=np.cross(a,N); t/=np.linalg.norm(t,axis=1,keepdims=True); b=np.cross(N,t); O=(Q+N*.006).astype(np.float32); j=r.random(len(Q))
    for k in range(K):
        u=(k+.5)/K; ph=2*np.pi*((k*.6180339887+j)%1); s=np.sqrt(u); d=(t*(s*np.cos(ph))[:,None]+b*(s*np.sin(ph))[:,None]+N*np.sqrt(1-u)).astype(np.float32); q=sc.run(O,d,query='DISTANCE'); o+=np.clip(1-np.minimum(q,1e3)/D,0,1)**1.0
    return 1-o/K
for n in names:
    m=M[n]; F=m['F']; ys,xs=np.where((tri>=m['base'])&(tri<m['base']+len(F))); t=tri[ys,xs]-m['base']; w=bc[ys,xs].astype(np.float64); VN=vnorm(m['V'],F); m['N']=VN
    A,B,C=[m['V'][F[t,k]] for k in range(3)]; Q=A*w[:,:1]+B*w[:,1:2]+C*w[:,2:]; NL=sum(VN[F[t,k]]*w[:,k:k+1] for k in range(3)); NL/=np.linalg.norm(NL,axis=1,keepdims=True)+1e-12
    p=P[n]
    if n in LO: P0=sum(m['V0'][F[t,k]]*w[:,k:k+1] for k in range(3)); NH=NL; QH=Q
    else:
        HV,HF=p['V'],p['F']; HN=vnorm(HV,HF); tree=cKDTree(HV); idx=tree.query(Q,k=5,workers=2)[1]; o=np.argsort(HF.ravel(),kind='stable'); adj=(o//3).astype(np.int64); cnt=np.bincount(HF.ravel(),minlength=len(HV)); ptr=np.r_[0,np.cumsum(cnt)]; ti=np.zeros(len(Q),np.int64); tb=np.zeros((len(Q),3)); closest(Q,NL,idx.astype(np.int64),ptr.astype(np.int64),adj,HV,HF.astype(np.int64),HN,ti,tb)
        P0=sum(p['V0'][HF[ti,k]]*tb[:,k:k+1] for k in range(3)); NH=sum(HN[HF[ti,k]]*tb[:,k:k+1] for k in range(3)); NH/=np.linalg.norm(NH,axis=1,keepdims=True)+1e-12; QH=sum(HV[HF[ti,k]]*tb[:,k:k+1] for k in range(3)); dt=(NH*NL).sum(1,keepdims=True); tg=NH-NL*dt; tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9; NH=np.where(dt<.62,NL*.62+tg*.7846,NH)
    texel=.55*np.sqrt(np.median(np.linalg.norm(np.cross(m['V'][F[:,1]]-m['V'][F[:,0]],m['V'][F[:,2]]-m['V'][F[:,0]]),axis=1)/np.maximum(1e-9,np.abs(cr2((m['UV'][F[:,1]]-m['UV'][F[:,0]])*[W_,H_],(m['UV'][F[:,2]]-m['UV'][F[:,0]])*[W_,H_])))))
    c=np.zeros((len(Q),3)); rr=np.zeros(len(Q)); 
    for a in range(0,len(Q),200000): cc,rrr=p['paint'](P0[a:a+200000],max(.0016,texel)); c[a:a+200000]=cc; rr[a:a+200000]=rrr
    # 绒毛和织物的细纹：扰动法线，顺带一点点深浅
    d=furdir(n,P0); N2=NH
    if d is not None:
        d=d-NH*(d*NH).sum(1,keepdims=True); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; bt=np.cross(NH,d); e=.0045; f=[np.zeros(len(Q),f4) for _ in range(4)]
        for q,(pp) in enumerate((P0+bt*e,P0-bt*e,P0+d*e*2,P0-d*e*2)): fur(pp,d,LAT,.0135,.011,5,f[q])
        cream=(c[:,0]>.75); am=np.where(cream,.13,.17); am=np.where((c[:,0]<.33),0.,am); N2=NH-bt*((f[0]-f[1])*am)[:,None]-d*((f[2]-f[3])*am*.35)[:,None]; N2/=np.linalg.norm(N2,axis=1,keepdims=True); sh=(f[0]+f[1])*.5; big=np.zeros(len(Q),f4); fur(P0,d,LAT,.075,.05,3,big); c=c*(1+np.where(c[:,:1]<.33,0,1)*(np.clip(sh,-2,2)[:,None]*.030+np.clip(big,-2,2)[:,None]*.022))
    elif n in('jersey','shorts','sockL'):
        z=np.array([[0,1.,0]]); bt=np.cross(NH,z); bt/=np.linalg.norm(bt,axis=1,keepdims=True)+1e-6; d=np.cross(bt,NH); e=.004; f=[np.zeros(len(Q),f4) for _ in range(4)]
        for q,(pp) in enumerate((P0+bt*e,P0-bt*e,P0+d*e,P0-d*e)): fur(pp,d,LAT,.0120,.006,1,f[q])
        N2=NH-(bt*(f[0]-f[1])[:,None]+d*(f[2]-f[3])[:,None])*.045; N2/=np.linalg.norm(N2,axis=1,keepdims=True)
    # 法线转到 three 用的切线坐标（按 UV 梯度的方向）
    q0=B-A; q1=C-A; s0=m['UV'][F[t,1]]-m['UV'][F[t,0]]; s1=m['UV'][F[t,2]]-m['UV'][F[t,0]]; q1p=np.cross(q1,NL); q0p=np.cross(NL,q0); fl=np.sign((np.cross(q0,q1)*NL).sum(1)); TT=(q1p*s0[:,:1]+q0p*s1[:,:1])*fl[:,None]; BB=(q1p*s0[:,1:]+q0p*s1[:,1:])*fl[:,None]; sc_=1/np.sqrt(np.maximum((TT*TT).sum(1),(BB*BB).sum(1))+1e-30); TT*=sc_[:,None]; BB*=sc_[:,None]
    a11=(TT*TT).sum(1); a12=(TT*BB).sum(1); a22=(BB*BB).sum(1); b1=(N2*TT).sum(1); b2=(N2*BB).sum(1); det=a11*a22-a12**2; det=np.where(np.abs(det)<1e-6,1e-6,det); mx=(b1*a22-b2*a12)/det; my=(b2*a11-b1*a12)/det; mz=np.maximum((N2*NL).sum(1),.12); L=np.sqrt(mx**2+my**2+mz**2); NRM[ys,xs]=np.stack([mx/L,my/L,mz/L],1)
    COL[ys,xs]=np.clip(c,0,1); RGH[ys,xs]=rr
    if n.startswith(('lid','pup','brow')) : a_=1.
    elif n=='ball': a_=1.
    elif n.startswith('teeth'): u_=np.abs(np.arctan2(P0[:,0]/.39,(P0[:,2]-.46)/.54)); a_=(.60+.40*ss(1.22,.75,u_)).astype(f4)
    else:
        a_=np.zeros(len(Q),f4)
        for a in range(0,len(Q),400000): a_[a:a+400000]=ao(QH[a:a+400000],NH[a:a+400000])
    if n=='head': mo=(c[:,0]>c[:,1]*2.4)&(c[:,0]<.62); a_=np.where(mo,np.maximum(a_,.55),a_)
    AO[ys,xs]=a_; log(n,len(Q),'texel',round(texel/.55,4))
mask=tri>=0
def fill(I): i=distance_transform_edt(~mask,return_distances=False,return_indices=True); return I[i[0],i[1]]
idx=distance_transform_edt(~mask,return_distances=False,return_indices=True); COL,NRM,AO,RGH=[I[idx[0],idx[1]] for I in(COL,NRM,AO,RGH)]
AO=cv2.bilateralFilter(AO.astype(f4),7,.12,3)
cv2.imwrite('out/t_col.png',(np.clip(COL,0,1)*255+.5).astype(np.uint8)[...,::-1]); cv2.imwrite('out/t_nrm.png',((NRM*.5+.5)*255+.5).astype(np.uint8)[...,::-1]); orm=np.zeros((H_,W_,3),np.uint8); orm[...,0]=(np.clip(AO,0,1)*255+.5); orm[...,1]=(RGH*255+.5); cv2.imwrite('out/t_orm.png',cv2.resize(orm,(W_//2,H_//2),interpolation=cv2.INTER_AREA)[...,::-1])
pickle.dump({n:dict(V=m['V'],F=m['F'],UV=m['UV'],N=m['N'],src=m['src']) for n,m in M.items()},open('out/low.pkl','wb')); log('写完')
