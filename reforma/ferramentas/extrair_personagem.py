# Uso: python3 extrair_personagem.py RatEmperorVisual   (nome do GameObject no jogo)
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('tmp/pers',exist_ok=True); os.chdir('tmp')
import UnityPy,numpy as np,sys,pickle,os
from UnityPy.helpers.MeshHelper import MeshHandler
alvo=sys.argv[1]
e=UnityPy.load('dados/resources.assets','dados/sharedassets0.assets','dados/globalgamemanagers.assets')
def trs(t):
    q=t.m_LocalRotation;x,y,z,w=q.x,q.y,q.z,q.w;p=t.m_LocalPosition;s=t.m_LocalScale
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R*[s.x,s.y,s.z];M[:3,3]=[p.x,p.y,p.z];return M
g0=[o for o in e.objects if o.type.name=='GameObject' and o.peek_name()==alvo][0].read()
W={};R=[];nomes={}
def comps(g):
    for c in g.m_Component:
        c=c.component if hasattr(c,'component') else c[1]
        yield c
def walk(g,P,at):
    t=[c for c in comps(g) if c.type.name in('Transform','RectTransform')][0];tr=t.read();M=P@trs(tr);W[t.path_id]=M;nomes[t.path_id]=g.m_Name;at=at and g.m_IsActive
    for c in comps(g):
        if c.type.name in('SkinnedMeshRenderer','MeshRenderer'):R.append((g,c,M,at))
    for ch in tr.m_Children:walk(ch.read().m_GameObject.read(),M,at)
walk(g0,np.eye(4),True)
out=[]
for g,c,M,at in R:
    r=c.read()
    try:
        if c.type.name=='MeshRenderer':
            mf=[k for k in comps(g) if k.type.name=='MeshFilter'][0].read();m=mf.m_Mesh.read()
        else:m=r.m_Mesh.read()
    except Exception as x:print('pula',g.m_Name,str(x)[:60]);continue
    h=MeshHandler(m);h.process();V=np.array(h.m_Vertices,float)[:,:3];Nn=np.array(h.m_Normals,float)[:,:3];uv=np.array(h.m_UV0,float)[:,:2] if h.m_UV0 else np.zeros((len(V),2))
    if c.type.name=='SkinnedMeshRenderer' and h.m_BoneWeights is not None and len(h.m_BoneWeights):
        w=np.array(h.m_BoneWeights,float);b=np.array(h.m_BoneIndices,int)
        B=[]
        for i,q in enumerate(r.m_Bones):
            bp=m.m_BindPose[i];bp=np.array([[getattr(bp,f'e{a}{d}') for d in range(4)] for a in range(4)]);B.append(W.get(q.m_PathID if hasattr(q,'m_PathID') else q.path_id,np.eye(4))@bp)
        B=np.array(B);S=(w[:,:,None,None]*B[b]).sum(1)
        V2=np.einsum('nij,nj->ni',S,np.c_[V,np.ones(len(V))])[:,:3];N2=np.einsum('nij,nj->ni',S[:,:3,:3],Nn)
    else:
        V2=(np.c_[V,np.ones(len(V))]@M.T)[:,:3];N2=Nn@np.linalg.inv(M[:3,:3])
    N2/=np.linalg.norm(N2,axis=1,keepdims=True)+1e-9
    tris=h.get_triangles()
    for si,T in enumerate(tris):
        mt=r.m_Materials[min(si,len(r.m_Materials)-1)].read();tx={}
        for a,q in mt.m_SavedProperties.m_TexEnvs:
            try:
                if q.m_Texture:tx[a]=q.m_Texture.read()
            except Exception:pass
        col=dict(mt.m_SavedProperties.m_Colors).get('_BaseColor')
        T=np.array(T,int).reshape(-1,3)
        out.append(dict(go=g.m_Name,on=bool(at and r.m_Enabled),V=V2,N=N2,uv=uv,T=T,mat=mt.m_Name,cor=[col.r,col.g,col.b,col.a] if col else None,tex={k:v.m_Name for k,v in tx.items()}))
        print(g.m_Name,'ativo' if at and r.m_Enabled else 'OFF',len(V),len(T),mt.m_Name,out[-1]['cor'],out[-1]['tex'],V2.min(0).round(2),V2.max(0).round(2))
        os.makedirs(f'pers/{alvo}',exist_ok=True)
        for k in('_BaseMap','_BumpMap'):
            if k in tx:
                p=f'pers/{alvo}/{mt.m_Name}{k}.png'
                if not os.path.exists(p):im=tx[k].image;print(im.size);im.convert('RGB').resize((min(2048,im.width),min(2048,im.height))).save(p)
pickle.dump(out,open(f'pers/{alvo}.pkl','wb'))
