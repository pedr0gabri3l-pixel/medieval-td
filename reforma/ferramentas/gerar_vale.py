# Vale longo. Uso: python3 gerar_vale.py
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
# Gera o relevo do estudo: montanhas com erosao, vale, estrada e patamares para torres. Usa todos os nucleos.
import numpy as np, json
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
N=1024; W=240.0; OUT=512
rng=np.random.default_rng(11)
def noise(freq,seed):
    r=np.random.default_rng(seed); G=2*freq+6; g=r.random((G,G)); t=seed*1.7+.4
    u=(np.arange(N)+.5)/N-.5; U,V=np.meshgrid(u,u)
    x=(U*np.cos(t)-V*np.sin(t))*freq+G/2; y=(U*np.sin(t)+V*np.cos(t))*freq+G/2
    i=y.astype(int); j=x.astype(int); fy=y-i; fx=x-j
    fx=fx**3*(fx*(fx*6-15)+10); fy=fy**3*(fy*(fy*6-15)+10)
    return (g[i,j]*(1-fx)+g[i,j+1]*fx)*(1-fy)+(g[i+1,j]*(1-fx)+g[i+1,j+1]*fx)*fy
def fbm(f,o,s): return sum(noise(f*2**k,s+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def ridged(f,o,s):
    t=0;w=0
    for k in range(o):
        n=1-abs(noise(f*2**k,s+k)*2-1); t=t+n*n*.5**k; w+=.5**k
    return t/w
ax=(np.arange(N)+.5)/N*W-W/2; X,Z=np.meshgrid(ax,ax)
ctl=np.array([[-126,-92],[-104,-90],[-72,-92],[-34,-75.5],[4,-86],[46,-94],[86,-92],[104,-70],[88,-50],[44,-35.5],[6,-48],[-32,-59],[-68,-48],[-98,-46],[-107,-20],[-84,0],[-48,6],[-8,-8],[38,-19],[74,-6],[102,4],[103,32],[72,42],[22,54],[-14,40],[-50,22.5],[-80,36],[-106,48],[-102,78],[-70,90],[-34,82],[20,70],[50,80],[78,84]],float)
def spline(P,n=48):
    P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(P)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=P[i-1:i+3]
        o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[P[-2:-1]])
path=spline(ctl);_l=np.r_[0,np.cumsum(np.hypot(*np.diff(path,axis=0).T))];_t=np.arange(0,_l[-1],1.);path=np.c_[np.interp(_t,_l,path[:,0]),np.interp(_t,_l,path[:,1])]
@njit(parallel=True)
def near(X,Z,P):
    n=X.shape[0];D=np.empty((n,n));I=np.empty((n,n),np.int64)
    for i in prange(n):
        for j in range(n):
            b=1e18;bi=0
            for k in range(len(P)):
                q=(X[i,j]-P[k,0])**2+(Z[i,j]-P[k,1])**2
                if q<b:b=q;bi=k
            D[i,j]=b**.5;I[i,j]=bi
    return D,I
D,I=near(X,Z,path)
prof=np.interp(np.arange(len(path)),np.linspace(0,len(path)-1,8),[15,13.5,11.5,10.5,8,6,4,3.4]); ph=prof[I]
s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
edge=np.maximum(abs(X),abs(Z))
mount=ridged(8,6,3)**1.4*34+fbm(6,5,40)*9
ab=8.5+15*s(.42,.60,fbm(7,3,120))
h=gaussian_filter(ph,14)+ s(0,1,(D-ab)/12)*(mount*.62+s(96,120,edge)*12) + fbm(22,4,70)*2.6*s(2.5,9,D)
@njit(parallel=True)
def erode(h,F,n,drops,seeds):
    for w in prange(len(seeds)):
        np.random.seed(seeds[w])
        for _ in range(drops):
            x=np.random.random()*(n-3)+1;y=np.random.random()*(n-3)+1;dx=0.;dy=0.;v=1.;wa=1.;se=0.
            for life in range(70):
                i=int(y);j=int(x);u=x-j;q=y-i
                a=h[i,j];b=h[i,j+1];c=h[i+1,j];d=h[i+1,j+1]
                gx=(b-a)*(1-q)+(d-c)*q;gy=(c-a)*(1-u)+(d-b)*u;H=a*(1-u)*(1-q)+b*u*(1-q)+c*(1-u)*q+d*u*q
                dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;l=(dx*dx+dy*dy)**.5
                if l<1e-7:break
                dx/=l;dy/=l;x+=dx;y+=dy
                if x<1 or y<1 or x>=n-2 or y>=n-2:break
                i2=int(y);j2=int(x);u2=x-j2;q2=y-i2
                H2=h[i2,j2]*(1-u2)*(1-q2)+h[i2,j2+1]*u2*(1-q2)+h[i2+1,j2]*(1-u2)*q2+h[i2+1,j2+1]*u2*q2
                dh=H2-H;cap=max(-dh,.004)*v*wa*5
                if dh>0 or se>cap:
                    m=min(dh,se) if dh>0 else (se-cap)*.25
                    se-=m;s_=1.
                    F[i,j]+=m*2
                else:
                    m=min((cap-se)*.28,-dh);se+=m;m=-m
                h[i,j]+=m*(1-u)*(1-q);h[i,j+1]+=m*u*(1-q);h[i+1,j]+=m*(1-u)*q;h[i+1,j+1]+=m*u*q
                F[i,j]+=wa*.012
                v=max(.1,v*v-dh*3)**.5;wa*=.975
F=np.zeros_like(h); erode(h,F,N,4600,np.arange(256))
h=gaussian_filter(h,.7)
pl=1-s(0,1,(D-ab+1.5)/5);h=h*(1-pl)+gaussian_filter(h,4.2/(W/N))*pl+pl*(1-s(3,9,D))*0
pads=[]
m=1-s(2.0,6.5,D);h=h*(1-m)+gaussian_filter(ph,6)*m
tree=path[-1];d=np.hypot(X-tree[0],Z-tree[1]);m=1-s(8,15,d);h=h*(1-m)+4.0*m
h-=h.min()-.0
# onde da para construir e quantas ruas cada lugar alcanca
from scipy.ndimage import maximum_filter,minimum_filter
k=int(3.2/(W/N))|1; des=maximum_filter(h,k)-minimum_filter(h,k)
Dt=np.hypot(X-path[-1][0],Z-path[-1][1])
livre=(des<1.6)&(D>3.7)&(Dt>8)&(np.maximum(abs(X),abs(Z))<W/2-3)
@njit(parallel=True)
def ruas(X,Z,P,L,R):
    n=X.shape[0];K=np.zeros((n,n));M=np.zeros((n,n))
    for i in prange(n):
        for j in range(n):
            if not L[i,j]:continue
            u=-99;c=0;m=0
            for q in range(len(P)):
                if (X[i,j]-P[q,0])**2+(Z[i,j]-P[q,1])**2<R*R:
                    m+=1
                    if q-u>12:c+=1
                    u=q
            K[i,j]=c;M[i,j]=m
    return K,M
sun=np.array([-.80,.37,.50]);sun/=np.linalg.norm(sun)
@njit(parallel=True)
def shade(h,n,cell,sx,sy,sz):
    S=np.ones((n,n))
    for i in prange(n):
        for j in range(n):
            y0=h[i,j]+.12;r=1.
            for k in range(1,260):
                t=k*cell*.9;x=j+sx*t/cell;z=i+sz*t/cell
                if x<0 or z<0 or x>=n-1 or z>=n-1:break
                a=int(z);b=int(x);u=x-b;q=z-a
                g=(h[a,b]*(1-u)+h[a,b+1]*u)*(1-q)+(h[a+1,b]*(1-u)+h[a+1,b+1]*u)*q
                r=min(r,.5+(y0+sy*t-g)/t*9)
                if r<=0:break
            S[i,j]=max(r,0)
    return S
S=shade(h,N,W/N,*sun)
AO=np.clip(.5+(h-gaussian_filter(h,14))*.16+(h-gaussian_filter(h,4))*.35,0,1)
F=gaussian_filter(np.log1p(F),.8);F=np.clip((F-np.percentile(F,55))/(np.percentile(F,99.3)-np.percentile(F,55)),0,1)
R=lambda a:zoom(a,OUT/N,order=1)
hs,Fs,Ss,As,Ds=map(R,(h,F,S,AO,D));Lv=zoom(livre.astype(float),OUT/N,order=1)>.5;KU,ME=ruas(zoom(X,OUT/N,order=1),zoom(Z,OUT/N,order=1),path,Lv,12.7); top=float(hs.max())
q=(hs/top*65535).astype(int);u8=lambda a:(np.clip(a,0,1)*255).astype('uint8')
Image.fromarray(np.dstack([q>>8,q&255,u8(Fs)]).astype('uint8')).save('../estudo/relevo.png',optimize=True)
Image.fromarray(np.dstack([u8(Ss),u8(As),u8(1-s(1.5,2.6,Ds))])).save('../estudo/luz.png',optimize=True)
Image.fromarray(np.dstack([u8(Lv*1.),u8(ME/60),np.clip(KU*80,0,255).astype('uint8')])).save('../estudo/forte.png',optimize=True)
gy,gx=np.gradient(h,W/N);sl=np.hypot(gx,gy);ij=lambda x,z:(int(np.clip((z+120)/W*N,0,N-1)),int(np.clip((x+120)/W*N,0,N-1)))
grove=fbm(9,3,90);trees=[];rocks=[];torres=[]
ax2=(np.arange(OUT)+.5)/OUT*W-W/2;nota=(ME+KU*14)*(KU>0)+rng.random((OUT,OUT))*12
for q in np.argsort(-nota,axis=None):
    a,b=divmod(q,OUT);x,z=ax2[b],ax2[a]
    if len(torres)>=26 or KU[a,b]==0:break
    if all((x-t[0])**2+(z-t[2])**2>19**2 for t in torres):torres.append([x,hs[a,b],z])
pads=[[t[0],t[2]] for t in torres]
for _ in range(120000):
    x,z=rng.uniform(-117,117,2);a=ij(x,z)
    if D[a]<4.2 or np.hypot(x-tree[0],z-tree[1])<13 or any(np.hypot(x-p[0],z-p[1])<5.4 for p in pads):continue
    if sl[a]<.75 and grove[a]>.5 and (not livre[a] or rng.random()<.3) and len(trees)<1300:
        sz=rng.uniform(.75,1.45)
        if all((x-t[0])**2+(z-t[2])**2>(1.25*(sz+t[3]))**2 for t in trees):trees.append([x,h[a],z,sz,rng.uniform(0,6.3)])
    elif sl[a]<1.1 and len(rocks)<340 and rng.random()<.02:rocks.append([x,h[a],z,rng.uniform(.35,1.1),rng.uniform(0,6.3)])
rd=lambda L:[[round(float(v),2) for v in r] for r in L]
json.dump(dict(w=W,top=top,sun=[round(float(v),4) for v in sun],path=rd([[p[0],h[ij(*p)],p[1]] for p in path[::2]]),torres=rd(torres),tree=rd([[tree[0],h[ij(*tree)],tree[1]]])[0],trees=rd(trees),rocks=rd(rocks),casas=[]),open('../estudo/cena.json','w'),separators=(',',':'))
print('alt max',top,'pads',len(pads),'arvores',len(trees),'pedras',len(rocks),'estrada: maior degrau',np.abs(np.diff([h[ij(*p)] for p in path])).max())

print('estrada (m)',round(np.hypot(*np.diff(path,axis=0).T).sum()))

print('livre %.0f%%'%(Lv.mean()*100),'duas ruas ou mais %.0f%% do livre'%((KU>1).sum()/Lv.sum()*100))
