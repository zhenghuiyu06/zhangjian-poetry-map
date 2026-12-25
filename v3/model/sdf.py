# 距离场小工具：在体素网格上算形状，软并、软减，再抽成网格
import numpy as np, numba as nb
from numba import njit, prange
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
f4=np.float32
class Grid:
    def __init__(s,lo,hi,h): s.lo=np.array(lo,float); s.h=h; s.n=tuple(int(np.ceil((b-a)/h))+1 for a,b in zip(lo,hi))
    def xyz(s): return [(s.lo[i]+np.arange(s.n[i])*s.h).astype(f4).reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)]
@njit(parallel=True,fastmath=True,cache=True)
def _ell(lo,h,n0,n1,n2,c,r,R):
    o=np.empty((n0,n1,n2),np.float32)
    for i in prange(n0):
        x=lo[0]+i*h-c[0]
        for j in range(n1):
            y=lo[1]+j*h-c[1]
            for k in range(n2):
                z=lo[2]+k*h-c[2]; a=R[0,0]*x+R[1,0]*y+R[2,0]*z; b=R[0,1]*x+R[1,1]*y+R[2,1]*z; d=R[0,2]*x+R[1,2]*y+R[2,2]*z
                a/=r[0]; b/=r[1]; d/=r[2]; k0=np.sqrt(a*a+b*b+d*d); a/=r[0]; b/=r[1]; d/=r[2]; k1=np.sqrt(a*a+b*b+d*d)
                o[i,j,k]=k0*(k0-1.0)/k1 if k1>1e-9 else -min(r[0],min(r[1],r[2]))
    return o
@njit(parallel=True,fastmath=True,cache=True)
def _chain(lo,h,n0,n1,n2,P,r,ax,sc,want):
    # 沿折线变粗细的管子；ax 方向按 sc 压扁。want：同时给出沿线参数
    o=np.empty((n0,n1,n2),np.float32); u=np.empty((n0,n1,n2) if want else (1,1,1),np.float32); m=len(P)-1
    for i in prange(n0):
        for j in range(n1):
            for k in range(n2):
                x=lo[0]+i*h; y=lo[1]+j*h; z=lo[2]+k*h; best=1e9; bu=0.0
                for q in range(m):
                    ex=P[q+1,0]-P[q,0]; ey=P[q+1,1]-P[q,1]; ez=P[q+1,2]-P[q,2]; L=ex*ex+ey*ey+ez*ez+1e-12
                    dx=x-P[q,0]; dy=y-P[q,1]; dz=z-P[q,2]; t=(dx*ex+dy*ey+dz*ez)/L; t=min(1.0,max(0.0,t)); dx-=ex*t; dy-=ey*t; dz-=ez*t
                    if sc!=1.0:
                        w=(dx*ax[0]+dy*ax[1]+dz*ax[2])*(sc-1.0); dx+=w*ax[0]; dy+=w*ax[1]; dz+=w*ax[2]
                    d=np.sqrt(dx*dx+dy*dy+dz*dz)-(r[q]+(r[q+1]-r[q])*t)
                    if d<best: best=d; bu=(q+t)/m
                o[i,j,k]=best
                if want: u[i,j,k]=bu
    return o,u
def rot(rx=0,ry=0,rz=0):
    a,b,c=np.radians([rx,ry,rz]); X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); return Z@Y@X
I3=np.eye(3)
def ell(g,c,r,R=I3): return _ell(g.lo,g.h,*g.n,np.array(c,float),np.array(r,float),np.array(R,float))
def spline(P,n):
    P=np.array(P,float); m=len(P); 
    if m==2: t=np.linspace(0,1,n)[:,None]; return P[0]*(1-t)+P[1]*t
    d=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1)))]; Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); dd=np.r_[d[0]-(d[1]-d[0]),d,d[-1]+(d[-1]-d[-2])]; o=[]
    for t in np.linspace(d[0],d[-1],n):
        i=min(m-2,max(0,np.searchsorted(d,t,'right')-1)); p0,p1,p2,p3=Q[i:i+4]; t0,t1,t2,t3=dd[i:i+4]; a1=(t1-t)/(t1-t0)*p0+(t-t0)/(t1-t0)*p1; a2=(t2-t)/(t2-t1)*p1+(t-t1)/(t2-t1)*p2; a3=(t3-t)/(t3-t2)*p2+(t-t2)/(t3-t2)*p3; b1=(t2-t)/(t2-t0)*a1+(t-t0)/(t2-t0)*a2; b2=(t3-t)/(t3-t1)*a2+(t-t1)/(t3-t1)*a3; o.append((t2-t)/(t2-t1)*b1+(t-t1)/(t2-t1)*b2)
    return np.array(o)
def chain(g,P,r,n=14,ax=(0,0,1),sc=1.0,want=False):
    Q=spline(P,n) if len(P)>2 or n>2 else np.array(P,float); rr=np.interp(np.linspace(0,1,len(Q)),np.linspace(0,1,len(r)),r); ax=np.array(ax,float); ax/=np.linalg.norm(ax)
    o,u=_chain(g.lo,g.h,*g.n,Q,rr,ax,float(sc),want); return (o,u) if want else o
def horn(g,a,b,r,bend=(0,0,0),flat=1.0,ax=(0,0,1),tip=.006,p=.85,n=26):
    a,b=np.array(a,float),np.array(b,float); m=(a+b)/2+np.array(bend,float); Q=spline([a,m,b],n); t=np.linspace(0,1,n); return _chain(g.lo,g.h,*g.n,Q,tip+(r-tip)*(1-t**1.25)**p,np.array(ax,float)/np.linalg.norm(ax),float(flat),False)[0]
@njit(parallel=True,fastmath=True,cache=True)
def smin(a,b,k):
    o=np.empty_like(a); A=a.ravel(); B=b.ravel(); O=o.ravel()
    for i in prange(A.size): h=max(k-abs(A[i]-B[i]),0.0)/k; O[i]=min(A[i],B[i])-h*h*k*.25
    return o
def smax(a,b,k): return -smin(-a,-b,k)
def U(k,*d):
    o=d[0]
    for x in d[1:]: o=smin(o,x,k)
    return o
def box(g,c,b,r=0.,R=I3):
    x,y,z=g.xyz(); x,y,z=x-c[0],y-c[1],z-c[2]; q=[np.abs(R[0,i]*x+R[1,i]*y+R[2,i]*z)-(b[i]-r) for i in range(3)]; return (np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r).astype(f4)
def mesh(g,d,lvl=0.):
    V,F,_,_=marching_cubes(d,lvl,spacing=(g.h,)*3); V=V+g.lo; return V.astype(np.float64),F.astype(np.int32)
def at(g,d,V,order=1): return map_coordinates(d,((V-g.lo)/g.h).T,order=order,mode='nearest')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise3(shape,cell,seed=0):
    r=np.random.default_rng(seed); m=[int(np.ceil(s/cell))+3 for s in shape]; q=r.standard_normal(m).astype(f4); from scipy.ndimage import zoom
    return zoom(q,cell,order=3)[:shape[0],:shape[1],:shape[2]]

def smooth(V,F,it=6,lam=.5,mu=-.53,keep=None):
    # Taubin 平滑，去掉体素的台阶，不缩水
    import scipy.sparse as sp
    n=len(V); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; D=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel())); L=D@A
    for i in range(it):
        for k in (lam,mu): V=V+k*(L@V-V)*(1 if keep is None else keep[:,None])
    return V
