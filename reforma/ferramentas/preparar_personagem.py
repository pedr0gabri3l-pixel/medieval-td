# Uso: python3 preparar_personagem.py RatEmperorVisual rato 10   (objeto, nome curto, suavizacao da luz)
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.chdir('tmp')
import pickle,numpy as np,json,base64,cv2,sys,scipy.sparse as sp
nome,sai=sys.argv[1:3];P=pickle.load(open(f'pers/{nome}.pkl','rb'))
b=lambda a:base64.b64encode(a.tobytes()).decode()
allV=np.vstack([p['V'] for p in P]);mn=allV.min(0);mx=allV.max(0);S=(mx-mn).max();c=(mn+mx)/2;c[1]=mn[1]
parts=[]
for p in P:
    V=(p['V']-c)/S*2;V[:,0]*=-1;N=p['N'].copy();N[:,0]*=-1;uv=p['uv'];T=p['T'][:,::-1]
    # solda por posicao para suavizar a luz
    k=np.round(V*4000).astype(np.int64);_,pi=np.unique(k,axis=0,return_inverse=True);pi=pi.ravel();n=pi.max()+1
    e=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);G=np.zeros((n,3))
    for i in range(3):np.add.at(G,pi[T[:,i]],e)
    t=pi[T];r=np.r_[t[:,0],t[:,1],t[:,2]];q=np.r_[t[:,1],t[:,2],t[:,0]]
    A=sp.csr_matrix((np.ones(len(r)*2),(np.r_[r,q],np.r_[q,r])),(n,n));A.data[:]=1
    u=lambda x:x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
    G=u(G);H=G.copy()
    for _ in range(int(sys.argv[3])):G=u(G+A@G*.5)
    # solda por posicao+uv para diminuir
    k2=np.c_[pi,np.round(uv*4096).astype(np.int64)];_,fi,vi=np.unique(k2,axis=0,return_index=True,return_inverse=True);vi=vi.ravel()
    N0=np.zeros((len(fi),3));np.add.at(N0,vi,N);N0=u(N0);T2=vi[T];T2=T2[(T2[:,0]!=T2[:,1])&(T2[:,1]!=T2[:,2])&(T2[:,0]!=T2[:,2])]
    parts.append(dict(p=b(np.round(V[fi]*14000).astype('<i2')),n=b(np.round(N0*127).astype('i1')),s=b(np.round(G[pi[fi]]*127).astype('i1')),o=b(np.round(H[pi[fi]]*127).astype('i1')),u=b(np.round((uv[fi]%1.0001)*65535).astype('<u2')),i=b(T2.astype('<u4')),m=p['mat']))
    print(p['go'],len(V),'->',len(fi),'tri',len(T2))
    f=f"pers/{nome}/{p['mat']}_BaseMap.png";im=cv2.imread(f);im=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f"../../estudo/{sai}-{p['mat']}-cor.jpg",im,[1,86])
    nm=cv2.resize(cv2.imread(f"pers/{nome}/{p['mat']}_BumpMap.png"),(1024,1024),interpolation=cv2.INTER_AREA);cv2.imwrite(f"../../estudo/{sai}-{p['mat']}-rel.jpg",nm,[1,86])
    # pintura nova: manchas chapadas, menos sombra embutida, mais cor
    x=cv2.pyrMeanShiftFiltering(im,5,18);x=cv2.medianBlur(x,3)
    L=cv2.cvtColor(x,cv2.COLOR_BGR2LAB).astype(float);l=L[:,:,0]/255;q=np.floor(l*7+.5)/7;l=l*.35+q*.65;l=np.clip(l**(.92 if sai=="rato" else .9)*1.04+(.02 if sai=="rato" else .03),0,1);L[:,:,0]=l*255
    L[:,:,1:]=128+(L[:,:,1:]-128)*1.6;y=cv2.cvtColor(np.clip(L,0,255).astype('uint8'),cv2.COLOR_LAB2BGR)
    B,Gg,Rr=[im[:,:,i].astype(float) for i in range(3)]
    br=np.clip((Rr-120)/70,0,1)*np.clip((Rr-B-60)/50,0,1)*np.clip((Gg-B-14)/22,0,1)*np.clip((Gg-52)/30,0,1)*(sai=='malakor')
    br=cv2.GaussianBlur(br,(0,0),.8);cv2.imwrite(f"../../estudo/{sai}-{p['mat']}-brilho.jpg",(np.clip(br*1.3,0,1)*255).astype('uint8'),[1,86])
    if sai=='malakor':
        y=y.astype(float)/255;v=y.max(2,keepdims=True);sat=(v-y.min(2,keepdims=True))/(v+1e-3);red=np.clip((sat-.55)/.2,0,1)*(y[:,:,2:3]>y[:,:,1:2]*1.9)
        ferro=np.array([1.12,.74,.86])*v*.80+np.array([.05,.015,.03]);osso=np.array([.66,.80,.90])*v*1.08;k=np.clip((v-.50)/.12,0,1);corpo=ferro*(1-k)+osso*k
        capa=np.array([.34,.08,.80])*np.clip(v*1.25,0,1);y=(np.clip(corpo*(1-red)+capa*red,0,1)*255).astype('uint8')
    cv2.imwrite(f"../../estudo/{sai}-{p['mat']}-novo.jpg",y,[1,88])
json.dump(parts,open(f'../../estudo/{sai}.json','w'))
