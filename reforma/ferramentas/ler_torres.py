# Le custo, dano, alcance e cadencia de cada torre dos dados do jogo.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.chdir('tmp')
import UnityPy,struct,json
e=UnityPy.load('dados/resources.assets','dados/globalgamemanagers.assets','dados/sharedassets0.assets')
L=[]
for o in e.objects:
    if o.type.name!='MonoBehaviour':continue
    r=o.get_raw_data();p=28
    def S():
        global p
        n,=struct.unpack_from('<i',r,p);p+=4
        if n<0 or n>2000 or p+n>len(r):raise ValueError
        s=r[p:p+n].decode();p+=(n+3)//4*4;return s
    def V(f):
        global p
        v=struct.unpack_from('<'+f,r,p);p+=4*len(f);return v if len(v)>1 else v[0]
    try:
        nm=S();i=S()
        if '-' not in i:continue
        el=V('i');lv=V('i');dn=S();V('ffff');V('ii');V('fff');V('ffffff');V('i');V('f');hero=V('i');V('i');trap=V('i');V('fffff');S();p+=36
        cost,sell=V('ii');dmg=V('f');V('i');rng=V('f');fr=V('f')
        if 0<=lv<9 and 0<=cost<1e6:L.append(dict(id=i,n=dn,lv=lv,hero=hero,trap=trap,custo=cost,dano=round(dmg,1),alc=round(rng,2),cad=round(fr,2)))
    except Exception:continue
json.dump(L,open('../../dados/torres.json','w'),ensure_ascii=False);print(len(L))
for t in L:
    if '-hero' not in t['id']:print(t)
