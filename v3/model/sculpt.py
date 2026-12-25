# 小通：照头像原图捏的样子。y 朝上，脸朝 +z，x 正边是它的左手
from sdf import *
import cv2, sys
GREY=(.408,.427,.482); GREYD=(.345,.362,.415); CREAM=(.945,.890,.815); EARIN=(.930,.845,.745); RED=(.865,.105,.120); WHITE=(.965,.960,.945); BLUE=(.105,.290,.690); BLUED=(.085,.235,.590); GOLD=(.985,.735,.095); GOLDD=(.850,.565,.050); SOLE=(.900,.620,.060); INK=(.085,.080,.095); MOUTH=(.46,.11,.12); LIP=(.20,.13,.135); TONGUE=(.86,.38,.40)
col=lambda n,c:np.tile(np.array(c,f4),(n,1))
def mix(C,m,c): m=np.clip(m,0,1)[:,None]; return C*(1-m)+np.array(c,f4)*m
def numeral():
    # “13”的平面距离场（用粗圆的黑体描出来）
    from PIL import Image,ImageDraw,ImageFont
    S=1024; im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',660,index=2); b=d.textbbox((0,0),'13',font=f); d.text(((S-b[0]-b[2])/2,(S-b[1]-b[3])/2),'13',font=f,fill=255); a=np.array(im); r=14; k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2); a=cv2.morphologyEx(cv2.morphologyEx(a,cv2.MORPH_OPEN,k),cv2.MORPH_CLOSE,k); i=cv2.distanceTransform((a<128).astype(np.uint8),cv2.DIST_L2,5)-cv2.distanceTransform((a>=128).astype(np.uint8),cv2.DIST_L2,5); return i.astype(f4),(b[3]-b[1])
SL=1.  # 微笑弧线
def part(name,V,F,paint,V1=None): return dict(name=name,V=V if V1 is None else V1,V0=V,F=F,paint=paint)
flat=lambda c,r:(lambda P,w:(col(len(P),c),np.full(len(P),r,f4)))
def smile(x,z,a=.43,z0=.46,b=.60):
    ph=np.arctan2(x/a,np.maximum((z-z0),-.2)/b); s=np.clip(np.abs(np.sin(ph)),0,1); s=np.where(z<z0,1.0,s); y=3.022+.250*s**2.1; g=.096*(1-np.clip(s/.985,0,1)**4)**.8; return y,g,ph,np.sqrt((x/a)**2+((z-z0)/b)**2)
def head(h):
    g=Grid((-1.22,2.10,-1.02),(1.22,4.88,1.42),h); x,y,z=g.xyz()
    G=U(.16,ell(g,(0,3.47,-.03),(.625,.555,.555)),ell(g,(0,3.24,-.17),(.47,.44,.42)))
    for s in(1,-1): G=smin(G,ell(g,(s*.37,3.24,-.02),(.33,.33,.39)),.16)
    G=smin(G,chain(g,[(0,3.56,.26),(0,3.47,.66),(0,3.36,1.05)],[.27,.17,.105],ax=(1,0,0),sc=.86),.17)
    G=smin(G,chain(g,[(0,3.1,-.09),(0,2.75,-.05),(0,2.50,.0)],[.28,.245,.25]),.10); G=smin(G,ell(g,(0,2.46,.02),(.31,.34,.295)),.10)
    for s in(1,-1):
        for a,b,r,bd in (((.47,3.66,-.20),(.80,3.93,-.50),.150,(.05,-.05,.0)),((.50,3.47,-.17),(.97,3.63,-.49),.175,(.05,-.07,.0)),((.50,3.27,-.14),(1.00,3.29,-.44),.180,(.04,-.08,.0)),((.44,3.08,-.10),(.86,2.96,-.34),.165,(.03,-.08,.0)),((.33,2.97,-.12),(.60,2.72,-.30),.130,(.02,-.05,0))):
            G=smin(G,horn(g,(s*a[0],a[1],a[2]),(s*b[0],b[1],b[2]),r,(s*bd[0],bd[1],0),1.55,(s*.50,.05,.86)),.05)
    M=U(.13,ell(g,(0,3.195,.585),(.440,.245,.555)),ell(g,(0,2.965,.520),(.385,.225,.545)))
    for s in(1,-1):
        M=smin(M,ell(g,(s*.36,3.17,.27),(.285,.245,.33)),.10)
        for a,b,r,bd in (((.50,3.32,.18),(.845,3.555,-.13),.125,(.05,-.04,.02)),((.52,3.19,.16),(.900,3.310,-.15),.135,(.05,-.05,.02)),((.49,3.05,.16),(.840,3.045,-.12),.130,(.05,-.05,.02)),((.40,2.93,.17),(.660,2.810,-.05),.115,(.04,-.04,.02))):
            M=smin(M,horn(g,(s*a[0],a[1],a[2]),(s*b[0],b[1],b[2]),r,(s*bd[0],bd[1],bd[2]),1.45,(s*.62,.05,.78)),.045)
    # 眼窝
    for s in(1,-1): G=smax(G,-ell(g,(s*.228,3.555,.545),(.186,.238,.115),rot(-14,s*20,0)),.05)
    d=smin(G,M,.035)
    # 嘴：沿微笑弧线切开一道，里面放牙
    ys,gp,ph,rho=smile(x,z); slit=np.sqrt(np.maximum(np.abs(y-ys)-np.maximum(gp-.03,0),0)**2+np.maximum((.60-rho)*.45,0)**2)-np.where(gp>.004,np.minimum(.03,gp),-.02); slit=np.maximum(slit,(-(z-.42))).astype(f4); slit=np.broadcast_to(slit,d.shape).astype(f4); d0=d; d=smax(d,-slit,.022)
    # 耳朵
    ears=[]; cav=[]
    for s in(1,-1):
        n=np.array([s*.10,-.04,.99]); n/=np.linalg.norm(n); P=[(s*.330,3.80,-.10),(s*.385,4.08,-.11),(s*.450,4.36,-.13),(s*.520,4.63,-.17)]
        e=chain(g,P,[.270,.262,.190,.062],n=20,ax=n,sc=2.1); c=chain(g,[(p[0]-s*.004,p[1]+.02,p[2]+.125) for p in P[:3]]+[(s*.487,4.50,-.03)],[.195,.188,.128,.030],n=20,ax=n,sc=1.75); e=smax(e,-c,.03); ears.append(e); cav.append(c); d=smin(d,e,.055)
        for q in ((-.085,3.985,.045,-.115,4.26),(-.02,3.965,.055,-.02,4.33),(.055,3.975,.05,.075,4.24)):
            t=horn(g,(s*(.355+q[0]),q[1]-.04,.0),(s*(.40+q[3]),q[4],-.045),q[2],(0,0,.03),1.4,(0,0,1)); d=smin(d,t,.02); cav[-1]=np.minimum(cav[-1],t-.004)
    V,F=mesh(g,d)
    def paint(P,w):
        n=len(P); C=col(n,GREY); dg,dm=at(g,G,P),at(g,M,P); C=mix(C,.55*ss(4.0,4.75,P[:,1]),GREYD); C=mix(C,ss(w,-w,dm-dg),CREAM)
        for c in cav: C=mix(C,ss(w,-w,at(g,c,P)-.012)*ss(3.86,3.93,P[:,1]),EARIN)
        sl=at(g,slit,P); yy,gg,pp,rr=smile(P[:,0],P[:,2]); inside=ss(w,-w,sl-.013)*(P[:,2]>.40); C=mix(C,inside,LIP); C=mix(C,ss(.93,.84,rr)*inside,MOUTH)
        a=np.array([(1.235,3.188),(1.300,3.232),(1.345,3.290),(1.352,3.350)]); t=np.linspace(0,1,40); a=np.stack([np.interp(t,np.linspace(0,1,4),a[:,k]) for k in(0,1)],1); wd=np.interp(t,[0,.35,1],[.004,.0125,.003]); u=np.arctan2(np.abs(P[:,0])/.43,(P[:,2]-.46)/.60); q=np.full(n,9.); m=np.where((P[:,2]>.44)&(np.abs(P[:,1]-3.27)<.2)&(np.abs(u-1.29)<.4))[0]
        if len(m): D=np.hypot((u[m,None]-a[None,:,0])*.44,P[m,1][:,None]-a[None,:,1])-wd[None]; q[m]=D.min(1)
        C=mix(C,ss(w,-w,q)*(1-inside),LIP)
        return C,np.full(n,.78,f4)
    return part('head',V,F,paint)
def nose(h):
    g=Grid((-.30,3.18,.90),(.30,3.62,1.42),h*.7); d=U(.09,ell(g,(0,3.425,1.155),(.175,.095,.115)),ell(g,(0,3.350,1.150),(.095,.105,.105)),ell(g,(.075,3.42,1.17),(.10,.08,.10)),ell(g,(-.075,3.42,1.17),(.10,.08,.10)))
    V,F=mesh(g,d); return part('nose',V,F,flat(INK,.24))
def teeth(up,nu=241,K=7):
    # 沿笑弧排开的尖牙，上下咬合
    U_=np.linspace(-1.20,1.20,nu); N=8; o=[]; row=[]
    for u in U_:
        s=abs(np.sin(u)); yy=3.022+.250*s**2.1; gp=.096*(1-min(1,s/.985)**4)**.8; tr=abs(((u/1.2*N/2+.5)%1)*2-1); tr=tr*tr*(3-2*tr); e=yy+gp*(.92*tr-.46) ; top=yy+(gp+.03) if up else yy-(gp+.03); edge=e+.004 if up else e-.004; row.append((u,top,edge))
    V=[]; F=[]
    for u,top,edge in row:
        for k in range(K):
            v=k/(K-1); y=top+(edge-top)*v; r=.905-.055*(v**2)*.4; V.append((.43*r*np.sin(u),y,.46+.60*r*np.cos(u)))
        for k in range(K):
            v=1-k/(K-1); y=top+(edge-top)*v; r=.80; V.append((.43*r*np.sin(u),y,.46+.60*r*np.cos(u)))
    W=2*K; V=np.array(V); m=len(row)
    for i in range(m-1):
        for k in range(W): a=i*W+k; b=i*W+(k+1)%W; c=a+W; e=b+W; F+=[(a,b,c),(b,e,c)]
    F=np.array(F); 
    if not up: F=F[:,::-1]
    return part('teethU' if up else 'teethL',V,F,flat((.985,.975,.94),.30))
def tongue(h):
    g=Grid((-.32,2.84,.30),(.32,3.14,1.06),h); d=ell(g,(0,2.985,.68),(.240,.068,.28),rot(6,0,0)); x,y,z=g.xyz(); d=(d+.012*np.exp(-(x/.03)**2)*ss(2.98,3.04,y)).astype(f4); V,F=mesh(g,d); return part('tongue',V,F,flat(TONGUE,.4))
def folds(V,N,L):
    # 衣褶：每一道是一条有宽有长的起伏
    o=np.zeros(len(V))
    for c,dr,w,l,a in L:
        c=np.array(c,float); dr=np.array(dr,float); dr/=np.linalg.norm(dr); q=V-c; t=q@dr; p=q-np.outer(t,dr); s=np.linalg.norm(p,axis=1); o+=a*np.exp(-(s/w)**2)*np.exp(-(t/l)**2)
    return o
def normals(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n,F[:,i],f) for i in range(3)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def jersey(h):
    g=Grid((-1.14,1.36,-.66),(1.14,2.92,.68),h); x,y,z=g.xyz()
    T=chain(g,[(0,2.44,-.01),(0,2.16,.015),(0,1.84,.01),(0,1.40,-.01)],[.385,.455,.470,.515],n=18,ax=(0,0,1),sc=1.20); T=smin(T,ell(g,(0,2.50,-.015),(.49,.165,.275)),.16); d=T; ends=[]
    cu=np.full(d.shape,9.,f4)
    for s in(1,-1):
        sl=chain(g,[(s*.38,2.52,-.015),(s*.62,2.41,-.02),(s*.89,2.19,-.02)],[.195,.220,.258],n=12); nn=np.array([s*.775,-.632,0]); pe=np.array([s*.85,2.225,-.02]); pl=np.broadcast_to((x-pe[0])*nn[0]+(y-pe[1])*nn[1],d.shape).astype(f4); sl=smax(sl,pl,.022); sl=smax(sl,-chain(g,[(s*.71,2.34,-.02),(s*1.0,2.10,-.02)],[.190,.228],n=2),.02); d=smin(d,sl,.10); cu=np.minimum(cu,np.where(s*x>.55,-pl,9.).astype(f4))
    wav=1.455+.012*np.sin(x*9)+.010*np.cos(z*8+1); d=smax(d,np.broadcast_to(wav-y,d.shape).astype(f4),.022); d=smax(d,-np.maximum(T+.045,y-1.60).astype(f4),.02)
    nk=chain(g,[(0,2.63,-.02),(0,3.15,-.08)],[.262,.42],n=2); vv=np.maximum(-(y-2.335-1.15*np.sqrt(x*x+.0012))/1.52,-(z-.0)); nk=np.minimum(nk,np.broadcast_to(vv,d.shape)).astype(f4); d=smax(d,-nk,.02)
    V,F=mesh(g,d); N=normals(V,F); i,H=numeral(); S=i.shape[0]; sc=.50/H
    def num(V,cy,sgn,k):
        u=sgn*V[:,0]/k/sc+S/2; v=S/2-(V[:,1]-cy)/k/sc; q=map_coordinates(i,[v,u],order=1,mode='nearest')*sc*k; return np.where(sgn*V[:,2]>.08,q,9.)
    fld=lambda V:(np.minimum(num(V,2.035,1,1.0),num(V,2.06,-1,1.12)),at(g,nk,V),at(g,cu,V)); tx,nt,ct=fld(V); w=.6*h
    L=[]
    for s in(1,-1): L+=[((s*.44,2.22,.20),(-s*.6,-.75,.15),.035,.17,-.020),((s*.47,2.13,.16),(-s*.35,-.9,.1),.032,.15,.017),((s*.42,2.34,.22),(-s*.9,-.25,.2),.030,.13,-.014),((s*.43,1.66,.24),(-s*.45,.85,0),.040,.16,-.018),((s*.30,1.58,.34),(-s*.25,.95,0),.036,.14,.014),((s*.47,1.80,.05),(-s*.1,.9,.35),.045,.18,-.016),((s*.44,2.20,-.20),(-s*.6,-.75,-.1),.036,.18,-.020),((s*.40,1.72,-.27),(-s*.5,.8,0),.042,.18,-.018),((s*.66,2.36,.16),(s*.55,-.8,0),.030,.10,-.012),((s*.60,2.50,.10),(s*.85,-.4,0),.028,.12,.010)]
    L+=[((0,1.62,.42),(1,.12,0),.035,.22,-.012),((-.12,1.76,.42),(1,-.25,0),.034,.17,.009),((.05,1.66,-.42),(1,.1,0),.04,.24,-.013)]
    V0=V; V=V+N*(folds(V,N,L)*ss(.02,.09,np.minimum(nt,V[:,1]-1.47)))[:,None]
    parts=lambda V,nt,ct,w:(ss(.062+w,.062-w,nt),ss(.080+w,.080-w,ct),np.exp(-((V[:,1]-1.545)/.014)**2)*(np.abs(V[:,0])<.62)); band,cuff,hem=parts(V0,nt,ct,w)
    V=V+N*(.010*np.maximum(band,cuff)-.007*hem-.006*np.exp(-((nt-.072)/.016)**2)-.006*np.exp(-((ct-.092)/.016)**2)+.0065*ss(.004,-.006,tx))[:,None]
    def paint(P,w):
        tx,nt,ct=fld(P); band,cuff,hem=parts(P,nt,ct,w); C=col(len(P),RED); C=mix(C,.30*hem,(.55,.04,.05)); C=mix(C,ss(w,-w,tx),WHITE); C=mix(C,np.maximum(band,cuff),WHITE); return C,np.full(len(P),.86,f4)
    return part('jersey',V0,F,paint,V)
def shorts(h):
    g=Grid((-.74,.92,-.56),(.74,1.80,.56),h); x,y,z=g.xyz(); d=ell(g,(0,1.49,-.010),(.455,.235,.345)); 
    for s in(1,-1): d=smin(d,chain(g,[(s*.205,1.52,-.005),(s*.255,1.27,.01),(s*.300,.98,.02)],[.262,.274,.290],n=10,ax=(0,0,1),sc=.98),.075)
    leg=np.minimum(*[chain(g,[(s*.262,1.24,.012),(s*.300,.94,.02)],[.232,.250],n=2) for s in(1,-1)]); pl=1.045+.07*(np.abs(x)-.3)+.012*np.sin(z*11); d=smax(d,np.broadcast_to(pl-y,d.shape).astype(f4),.022); d=smax(d,-leg,.02); d=smax(d,np.broadcast_to(y-1.60,d.shape).astype(f4),.03)
    V,F=mesh(g,d); N=normals(V,F); L=[]
    for s in(1,-1): L+=[((s*.10,1.33,.24),(s*.9,.35,0),.034,.14,-.018),((s*.13,1.24,.26),(s*.85,.05,0),.032,.13,.014),((s*.12,1.17,.28),(s*.8,-.3,0),.030,.12,-.013),((s*.42,1.40,.18),(-s*.3,-.9,.2),.045,.16,-.015),((s*.14,1.27,-.26),(s*.9,.2,0),.036,.16,-.018),((s*.44,1.22,-.02),(0,1,.1),.05,.14,.012)]
    f=lambda V:(V[:,1]-(1.045+.07*(np.abs(V[:,0])-.3)),np.exp(-(V[:,0]/.010)**2)*(V[:,1]>1.2)); e,seam=f(V); hem=np.exp(-((e-.075)/.011)**2); V0=V; V=V+N*(folds(V,N,L)*ss(.05,.12,e)-.007*hem-.006*seam+.006*ss(.070,.060,e))[:,None]
    def paint(P,w): e,seam=f(P); hem=np.exp(-((e-.075)/.011)**2); C=col(len(P),BLUE); C=mix(C,ss(.074+w,.074-w,e)*.55,BLUED); C=mix(C,.4*hem+.35*seam,(.05,.14,.40)); return C,np.full(len(P),.84,f4)
    return part('shorts',V0,F,paint,V)
def leg(h,s):
    g=Grid((min(s*.06,s*.52),.50,-.26),(max(s*.06,s*.52),1.66,.28),h); d=chain(g,[(s*.255,1.50,.0),(s*.272,1.18,.015),(s*.285,.93,.035),(s*.287,.76,.0),(s*.287,.66,0)],[.215,.216,.182,.142,.120],n=20); d=smin(d,ell(g,(s*.285,.945,.10),(.105,.10,.085)),.09); V,F=mesh(g,d); return part('legL' if s>0 else 'legR',V,F,flat(GREY,.78))
def sock(h,s):
    g=Grid((min(s*.05,s*.53),.14,-.26),(max(s*.05,s*.53),.92,.26),h*.85); x,y,z=g.xyz(); P=[(s*.286,.86,.005),(s*.289,.62,-.028),(s*.292,.42,-.030),(s*.295,.18,-.01)]; d=chain(g,P,[.176,.170,.143,.136],n=20); cf=chain(g,[(s*.286,.835,.005),(s*.288,.72,-.012)],[.196,.192],n=2); cf=smax(cf,np.broadcast_to(np.abs(y-.775)-.075,d.shape).astype(f4),.035); d=smin(d,cf,.018); d=smax(d,np.broadcast_to(y-.862,d.shape).astype(f4),.02); d=smax(d,-chain(g,[(s*.285,.80,.01),(s*.285,1.0,.02)],[.150,.168],n=2),.02); d=smax(d,np.broadcast_to(.17-y,d.shape).astype(f4),.02)
    V,F=mesh(g,d); N=normals(V,F); f=lambda V:(np.arctan2(V[:,2]+.01,V[:,0]-s*.288),ss(.70,.715,V[:,1])*ss(.862,.845,V[:,1])); th,up=f(V); rib=np.cos(30*th)*(.0085*up+.0035*(1-up)*ss(.20,.26,V[:,1])); L=[((s*.29,.34,.12),(1,.15,0),.022,.12,-.008),((s*.29,.29,.11),(1,-.1,0),.02,.12,.007),((s*.29,.33,-.15),(1,.2,0),.022,.12,-.008)]; V0=V; V=V+N*(rib+folds(V,N,L))[:,None]
    def paint(P,w): th,up=f(P); C=col(len(P),WHITE); return mix(C,up*(.5-.5*np.cos(30*th))*.13,(.62,.64,.68)),np.full(len(P),.88,f4)
    return part('sockL' if s>0 else 'sockR',V0,F,paint,V)
def boot(h,s):
    X=s*.30; g=Grid((X-.24,-.03,-.34),(X+.24,.46,.62),h*.8); x,y,z=g.xyz(); o=s*.012
    B=U(.085,ell(g,(X,.165,-.085),(.142,.160,.165)),chain(g,[(X,.205,.0),(X+o,.170,.19),(X+2*o,.130,.36)],[.140,.138,.116],n=10,ax=(0,1,0),sc=1.02),ell(g,(X+2*o,.120,.385),(.146,.098,.155))); B=smin(B,chain(g,[(X,.22,-.05),(X,.36,-.045)],[.150,.158],n=2),.06); B=smax(B,np.broadcast_to(y-(.352-.10*z),B.shape).astype(f4),.025); B=smax(B,-chain(g,[(X,.27,-.04),(X,.50,-.04)],[.128,.145],n=2),.02); B=smax(B,np.broadcast_to(.060-y,B.shape).astype(f4),.02)
    S=chain(g,[(X,.052,-.125),(X+o,.052,.10),(X+2*o,.052,.385)],[.140,.122,.148],n=12,ax=(0,1,0),sc=4.2); st=None
    for a,b in ((-.075,.44),(.075,.44),(-.085,.27),(.085,.27),(-.068,-.13),(.068,-.13)): q=chain(g,[(X+a+o,.045,b),(X+a+o,.000,b)],[.038,.026],n=2); st=q if st is None else np.minimum(st,q)
    # 鞋舌和鞋带
    tg=chain(g,[(X+o*.6,.350,.085),(X+o,.303,.20),(X+o*1.5,.236,.330)],[.070,.074,.056],n=12,ax=(0,.6,.8),sc=1.9); la=None
    for i,(yy,zz) in enumerate(((.374,.122),(.350,.182),(.316,.243),(.274,.303))):
        for t in(1,-1): q=chain(g,[(X-.094*t,yy-.050,zz-.004-.024*t),(X-.045*t,yy-.004,zz-.012*t),(X+.045*t,yy-.004,zz+.012*t),(X+.094*t,yy-.050,zz-.004+.024*t)],[.0165]*3,n=13); la=q if la is None else np.minimum(la,q)
    U0=smin(B,tg,.02); d=np.minimum(np.minimum(U0,S),np.minimum(st,la)); d=smin(d,U0,.012); V,F=mesh(g,d); N=normals(V,F)
    def f(V): i=np.argmin(np.stack([at(g,k,V) for k in(U0,S,st,la)]),0); sd=np.abs(V[:,0]-X); return i,np.exp(-((V[:,2]-(.02+.55*(V[:,1]-.08)))/.008)**2)*(i==0)*(V[:,1]<.30)*(sd>.05),np.exp(-((V[:,2]-(.335-.3*(V[:,1]-.1)))/.008)**2)*(i==0)*(V[:,1]<.21)
    i,c1,c2=f(V); V0=V; V=V-N*(.007*(c1+c2))[:,None]
    def paint(P,w):
        i,c1,c2=f(P); q=[at(g,k,P) for k in(U0,S,st,la)]; C=col(len(P),GOLD); C=mix(C,.45*(c1+c2),GOLDD); C=mix(C,ss(.024+w,.024-w,(.352-.10*P[:,2])-P[:,1])*.45,GOLDD); C=mix(C,ss(w,-w,q[1]-q[0]),GOLDD); C=mix(C,ss(w,-w,q[2]-np.minimum(q[0],q[1])),SOLE); C=mix(C,ss(w,-w,q[3]-q[0]),(1.,.87,.44)); return C,np.full(len(P),.40,f4)
    return part('bootL' if s>0 else 'bootR',V0,F,paint,V)
def frame(s): d=np.array([s*.735,-.665,.115]); d/=np.linalg.norm(d); f=np.array([0,0,1.])-d*d[2]; f/=np.linalg.norm(f); n=np.cross(d,f)*s; return np.array([s*1.235,1.895,.045]),d,f,n  # 腕、手指方向、拇指方向、掌心方向
def arm(h,s):
    W,d,f,n=frame(s); g=Grid((min(s*.30,s*1.80),1.30,-.36),(max(s*.30,s*1.80),2.74,.46),h)
    A=chain(g,[(s*.42,2.515,-.02),(s*.67,2.375,-.025),(s*.905,2.165,-.03),(s*1.08,2.02,.005),tuple(W),tuple(W+d*.05)],[.150,.148,.137,.140,.122,.115],n=26); A=smin(A,ell(g,(s*.905,2.155,-.09),(.095,.09,.075)),.07)
    q=lambda a,b,c:W+d*a+f*b+n*c; H=ell(g,q(.135,0,.0),(.158,.146,.108),np.stack([d,f,n],1)); H=smin(H,ell(g,q(.02,0,0),(.09,.128,.115),np.stack([d,f,n],1)),.08)
    for o,l in ((-.092,.90),(.0,1.),(.092,.95)): H=smin(H,chain(g,[q(.20,o,-.005),q(.20+.095*l,o*1.06,.012),q(.20+.165*l,o*1.08,.060),q(.20+.185*l,o*1.08,.110)],[.066,.068,.063,.055],n=10),.028)
    H=smin(H,chain(g,[q(.055,.095,.02),q(.115,.175,.035),q(.195,.200,.065)],[.066,.064,.054],n=8),.035)
    for i in range(9): a=i*2*np.pi/9; e=f*np.cos(a)+n*np.sin(a); H=smin(H,horn(g,W+d*.03+e*.085,W-d*(.13+.03*(i%2))+e*.130,.052,tuple(e*.014),1.3,tuple(e)),.022)
    D=smin(A,H,.014); V,F=mesh(g,D)
    def paint(P,w): return mix(col(len(P),GREY),ss(w,-w,at(g,H,P)-at(g,A,P)),CREAM),np.full(len(P),.78,f4)
    return part('armL' if s>0 else 'armR',V,F,paint)
def tail(h):
    g=Grid((-.52,1.18,-1.66),(.52,2.76,-.12),h); d=chain(g,[(0,1.60,-.24),(0,1.50,-.50),(0,1.49,-.80),(0,1.64,-1.06),(0,1.90,-1.20),(0,2.16,-1.21)],[.090,.150,.235,.275,.235,.12],n=26)
    for a,b,r,bd in (((0,2.02,-1.20),(.02,2.68,-1.10),.165,(0,0,-.06)),((.08,1.98,-1.20),(.27,2.50,-1.20),.150,(.05,0,-.05)),((-.08,1.98,-1.20),(-.29,2.46,-1.18),.150,(-.05,0,-.05)),((.02,1.86,-1.22),(.10,2.30,-1.50),.155,(0,-.04,-.07)),((.12,1.70,-1.12),(.36,2.06,-1.30),.150,(.05,-.05,-.04)),((-.12,1.70,-1.12),(-.38,2.02,-1.32),.150,(-.05,-.05,-.04)),((0,1.58,-1.10),(-.04,1.84,-1.56),.160,(0,-.09,-.04)),((.12,1.46,-.92),(.34,1.56,-1.24),.130,(.04,-.06,0)),((-.12,1.46,-.92),(-.33,1.54,-1.26),.130,(-.04,-.06,0))): d=smin(d,horn(g,a,b,r,bd,1.15,(0,.3,.9)),.05)
    V,F=mesh(g,d); return part('tail',V,F,lambda P,w:(mix(col(len(P),GREY),.8*ss(1.75,2.5,P[:,1]),GREYD),np.full(len(P),.80,f4)))
EYE=[(s*.228,3.555,.425) for s in(1,-1)]; ER=(.168,.222,.138)
def sph(nt,np_,t0=0.,t1=np.pi,p0=0.,p1=2*np.pi):
    th,ph=np.meshgrid(np.linspace(t0,t1,nt+1),np.linspace(p0,p1,np_+1),indexing='ij'); S=np.stack([np.sin(th)*np.cos(ph),np.cos(th),np.sin(th)*np.sin(ph)],-1).reshape(-1,3); ii,jj=np.divmod(np.arange(nt*np_),np_); q=ii*(np_+1)+jj; return S,np.concatenate([np.stack([q,q+1,q+np_+1],1),np.stack([q+1,q+np_+2,q+np_+1],1)])
def eyes(h,lo=False):
    o=[]
    for i,s in enumerate((1,-1)):
        R=rot(-14,s*20,0); c=np.array(EYE[i]); E=np.array(ER); W=lambda S,c=c,R=R,E=E:(S*E)@R.T+c; inv=lambda P,c=c,R=R,E=E:((P-c)@R)/E; T='L' if s>0 else 'R'
        def pe(P,w,inv=inv):
            S=inv(P); r=np.sqrt(S[:,0]**2+S[:,1]**2); q=w/.16; C=col(len(P),(1.,.79,.06)); C=mix(C,ss(.50,1.0,r)*.55,(.96,.60,.02)); C=mix(C,np.maximum(ss(.915-q,.915+q,r),S[:,2]<0),INK); return C,np.full(len(P),.18,f4)
        S,F=sph(*((14,24) if lo else (48,64))); o.append(part('eye'+T,W(S),F,pe))
        nr,na=(4,20) if lo else (8,40); rr,aa=np.meshgrid(np.linspace(0,1,nr+1),np.linspace(0,2*np.pi,na+1),indexing='ij'); px=.41*rr*np.cos(aa)-s*.10; py=.60*rr*np.sin(aa)-.02; S=np.stack([px,py,np.sqrt(np.maximum(0,1-px**2-py**2))],-1).reshape(-1,3)*1.02; ii,jj=np.divmod(np.arange(nr*na),na); q=ii*(na+1)+jj; F2=np.concatenate([np.stack([q,q+na+1,q+1],1),np.stack([q+1,q+na+1,q+na+2],1)])
        def pp(P,w,inv=inv,s=s): S=inv(P); r=np.sqrt(((S[:,0]+s*.10-.13)/1.)**2+((S[:,1]-.22)*.72)**2); r2=np.sqrt((S[:,0]+s*.10+.12)**2+((S[:,1]+.30)*.8)**2); q=w/.16; C=col(len(P),INK); C=mix(C,ss(.135+q,.135-q,r),(1,1,1)); return mix(C,ss(.06+q,.06-q,r2)*.55,(1,1,1)),np.full(len(P),.10,f4)
        o.append(part('pup'+T,W(S),F2,pp))
        # 眼皮：两片半球壳，睁着时藏进头里
        for up in(1,0):
            S,F=sph(*((9,20) if lo else (20,40)),0,np.pi/2); S=S*1.055
            if not up: S=S*np.array([1,-1,1]); F=F[:,::-1]
            a=np.radians(-62 if up else 58); Q=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); S1=S@Q.T
            def pl(P,w,inv=inv,Q=Q,up=up): L=inv(P)@Q; q=w/.16; return mix(col(len(P),tuple(np.array(GREY)*.93)),ss(.085+q,.085-q,np.abs(L[:,1])),(.15,.155,.19)),np.full(len(P),.70,f4)
            o.append(part(('lidU' if up else 'lidD')+T,W(S1),F,pl))
    return o
def brows(h):
    o=[]
    for s in(1,-1): g=Grid((min(s*.02,s*.48),3.70,.20),(max(s*.02,s*.48),4.02,.62),h*.6); d=chain(g,[(s*.095,3.842,.462),(s*.215,3.903,.408),(s*.365,3.846,.302)],[.016,.030,.013],n=20); V,F=mesh(g,d); o.append(part('browL' if s>0 else 'browR',V,F,flat((.16,.165,.20),.8)))
    return o
def ball(h,c=(.0,.0,.0),r=.36):
    phi=(1+5**.5)/2; I=[]
    for a in(-1,1):
        for b in(-phi,phi): I+=[(0,a,b),(a,b,0),(b,0,a)]
    I=np.array(I)/np.sqrt(1+phi**2); g=Grid((-r*1.06,)*3,(r*1.06,)*3,h*.9); V,F=mesh(g,ell(g,(0,0,0),(r,r,r))); D=V/np.linalg.norm(V,axis=1,keepdims=True); dd=D@I.T; o=np.argsort(-dd,1); d1=dd[np.arange(len(D)),o[:,0]]
    # 面的划分：五边形由到最近顶点的“平面”界定
    from itertools import combinations
    Fc=[(i,j,k) for i,j,k in combinations(range(12),3) if min(I[i]@I[j],I[j]@I[k],I[i]@I[k])>.4]; Hc=np.array([I[list(t)].sum(0) for t in Fc]); Hc/=np.linalg.norm(Hc,axis=1,keepdims=True); hp=.7946545*3**.5/1.0; 
    # 截角二十面体：五边形面距 0.9394，六边形面距 0.9149（外接球半径 1）
    def f(D): A=np.concatenate([(D@I.T)/.9394,(D@Hc.T)/.9149],1); q=np.partition(A,-2,1); return q[:,-1]-q[:,-2],np.argmax(A,1)<12
    gap,black=f(D); seam=np.exp(-(gap/.032)**2); V1=V*(1+.010*(1-seam)-.014*seam)[:,None]
    def paint(P,w): D=P/np.linalg.norm(P,axis=1,keepdims=True); gap,black=f(D); C=col(len(P),(.955,.950,.935)); C[black]=(.085,.085,.10); return mix(C,ss(.018+w,.018-w,gap),(.28,.28,.30)),np.full(len(P),.38,f4)
    return part('ball',V,F,paint,V1)
HEADS=('head','nose','teeth','tongue','eye','pup','brow','lid')
def grow(p,sm=True):
    n=p['name']
    if not n.startswith(('teeth','eye','pup','lid')) and sm: k_={'head':34,'tail':30,'ball':0,'brow':4,'nose':8}.get(n,26 if n.startswith(('arm','leg')) else 7); same=p['V0'] is p['V']; p['V']=smooth(p['V'],p['F'],k_) if k_ else p['V']; p['V0']=p['V'].copy() if same else (smooth(p['V0'],p['F'],k_) if k_ else p['V0'])
    V=p['V']
    if n.startswith(HEADS): k=1+.135*ss(2.74,3.02,V[:,1]); c=np.array([0,2.86,-.02]); p['V']=c+(V-c)*k[:,None]
    if n.startswith('arm'):
        s=1 if n[-1]=='L' else -1; W,d,f,nn=frame(s); t=(V-W)@d; k=1+.42*ss(-.10,.10,t); p['V']=W+(V-W)*k[:,None]
    if n.startswith('boot'):
        s=1 if n[-1]=='L' else -1; c=np.array([s*.30,.0,-.04]); p['V']=c+(V-c)*np.array([1.14,1.06,1.14])
    return p
TT={}
def build(h=.014):
    P=[head(h),nose(h),teeth(True,**TT),teeth(False,**TT),tongue(h),jersey(h),shorts(h)]+[f(h,s) for f in(leg,sock,boot,arm) for s in(1,-1)]+[tail(h)]+eyes(h)+brows(h)+[ball(h)]; return [grow(p) for p in P]
if __name__=='__main__':
    import time; t=time.time(); h=float(sys.argv[1]) if len(sys.argv)>1 else .016; P=build(h); o={}
    for p in P: C,R=p['paint'](p['V0'],.55*h); o.update({p['name']+'|V':p['V'],p['name']+'|F':p['F'],p['name']+'|C':C,p['name']+'|R':R})
    np.savez('out/hi.npz',**o); print([(p['name'],len(p['V'])) for p in P],round(time.time()-t,1),'秒')
