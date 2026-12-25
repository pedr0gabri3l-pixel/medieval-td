# Baixa so os arquivos de dados da versao publica v0.2.3 (~2 GB em disco), em paralelo. Cria ferramentas/tmp/dados.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('tmp/dados',exist_ok=True); os.chdir('tmp/dados')
import subprocess,struct,zlib,sys,time
from concurrent.futures import ThreadPoolExecutor
U="https://github.com/pedr0gabri3l-pixel/medieval-td/releases/download/v0.2.3/MedievalTD-v0.2.3.zip"
F=[('globalgamemanagers',166894,49809319),('globalgamemanagers.assets',322670,49976281),('globalgamemanagers.assets.resS',1857322,50299026),('level0',8023181,52156428),('level0.resS',68933440,60179665),('resources.assets',85145701,129113166),('resources.assets.resS',394954086,214258933),('sharedassets0.assets',78407189,623270474),('sharedassets0.assets.resS',558800413,701677733)]
def g(a):
    o,e=a;p=f'p{o}'
    for k in range(4):
        subprocess.run(['curl','-sL','--max-time','100','-H',f'Range: bytes={o}-{e}',U,'-o',p])
        try:
            if len(open(p,'rb').read())==e-o+1:return p
        except OSError:pass
    raise SystemExit('falhou '+p)
C=48<<20
with ThreadPoolExecutor(6) as ex:
    J=[(n,c,[ex.submit(g,(a,min(a+C,o+c+300)-1)) for a in range(o,o+c+300,C)]) for n,c,o in F]
    for n,c,js in J:
        z=zlib.decompressobj(-15);out=open(n,'wb');first=True
        for j in js:
            b=open(j.result(),'rb').read()
            if first: a,m=struct.unpack('<HH',b[26:30]);b=b[30+a+m:];first=False
            out.write(z.decompress(b))
        out.close();print(n,'ok',z.eof,flush=True)
import glob
for p in glob.glob('p[0-9]*'): os.remove(p)
