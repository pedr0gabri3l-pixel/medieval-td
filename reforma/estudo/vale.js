// Vale 3D do topo. relevo.png: altura em 16 bits (R,G) e marcas da agua (B). luz.png: sombra do sol, cantos e estrada.
(async()=>{
const cx=document.getElementById('cena');if(!window.THREE)return;
const T=THREE,pix=async u=>{const b=await(await fetch(u)).blob();const i=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height)};
let ren;try{ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch{return}
const cam=new T.PerspectiveCamera(38,1,.5,3000),tU={value:1.9},pU={value:0},fU={value:88},aU={value:new T.Vector4(0,0,0,1)};
const abre=async(k)=>{const s=k?'-'+k:'';const[C,A,B,FO]=await Promise.all([fetch('cena'+s+'.json').then(r=>r.json()),pix('relevo'+s+'.png'),pix('luz'+s+'.png'),pix('forte'+s+'.png')]);const W=C.w;
const N=A.width,hd=new Float32Array(N*N);for(let i=0;i<N*N;i++)hd[i]=(A.data[i*4]*256+A.data[i*4+1])/65535*C.top;
const pos=(i)=>((i+.5)/N-.5)*W,at=(x,z)=>{const i=Math.max(0,Math.min(N-1,Math.round((z/W+.5)*N-.5))),j=Math.max(0,Math.min(N-1,Math.round((x/W+.5)*N-.5)));return i*N+j};
const sun=new T.Vector3(...C.sun),sc=new T.Scene();
const LUZ=`uniform vec3 S;uniform float T,F;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
vec3 neblina(vec3 c,vec3 w){float d=distance(w,cameraPosition);float k=1.-exp(-max(d-F*.8,0.)*.3/F);k=clamp(k+(1.-smoothstep(1.,9.,w.y))*.1*smoothstep(.7,2.5,d/F),0.,.8);vec3 v=normalize(w-cameraPosition);return mix(c,mix(vec3(.64,.42,.5),vec3(1.,.72,.45),pow(max(dot(v,S),0.)*.5+.5,2.)),k);}
`;
const uni={S:{value:sun},T:tU,F:fU};
// chao
{const g=new T.BufferGeometry(),P=new Float32Array(N*N*3),K=new Float32Array(N*N*4),K2=new Float32Array(N*N*2),ix=new Uint32Array((N-1)*(N-1)*6);let k=0;
for(let i=0;i<N;i++)for(let j=0;j<N;j++){const n=i*N+j;P[n*3]=pos(j);P[n*3+1]=hd[n];P[n*3+2]=pos(i);K[n*4]=A.data[n*4+2]/255;K[n*4+1]=B.data[n*4]/255;K[n*4+2]=B.data[n*4+1]/255;K[n*4+3]=B.data[n*4+2]/255;K2[n*2]=FO.data[n*4]/255;K2[n*2+1]=FO.data[n*4+2]/80;if(i<N-1&&j<N-1){ix[k++]=n;ix[k++]=n+N;ix[k++]=n+1;ix[k++]=n+1;ix[k++]=n+N;ix[k++]=n+N+1}}
g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('k',new T.BufferAttribute(K,4));g.setAttribute('k2',new T.BufferAttribute(K2,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
sc.add(new T.Mesh(g,new T.ShaderMaterial({uniforms:{...uni,Q:pU,A:aU},vertexShader:'attribute vec4 k;attribute vec2 k2;varying vec2 J;varying vec4 K;varying vec3 n,w;void main(){K=k;J=k2;n=normal;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:LUZ+`uniform float Q;uniform vec4 A;varying vec2 J;varying vec4 K;varying vec3 n,w;void main(){vec3 N=normalize(n);float a=fb(w.xz*.55),b=fb(w.xz*2.3+9.),st=1.-N.y;
vec3 c=a>.52?vec3(.66,.64,.27):vec3(.56,.58,.25);c=mix(c,vec3(.75,.68,.31),step(.63,b));c=mix(c,vec3(.47,.52,.24),step(.62,fb(w.xz*.16+30.)));
c=mix(c,vec3(.74,.56,.37),smoothstep(.42,.5,K.x+(b-.5)*.3)*(1.-smoothstep(.3,.42,st)));
float ro=smoothstep(.235,.265,st+(b-.5)*.16);vec3 rk=mix(vec3(.47,.42,.5),vec3(.6,.53,.57),step(.5,vn(vec2(w.y*1.5+a*4.,w.x*.25+w.z*.25))));c=mix(c,rk,ro);
float rd=smoothstep(.4,.52,K.w+(b-.5)*.5);c=mix(c,mix(vec3(.82,.6,.39),vec3(.74,.51,.33),step(.56,b)),rd);
float l=smoothstep(.0,.05,dot(N,S)-.16+(a-.5)*.14)*smoothstep(.42,.52,K.y);float m=smoothstep(.0,.05,dot(N,S)-.62+(b-.5)*.2)*l;
float o=smoothstep(.2,.55,K.z+(b-.5)*.1);vec3 sh=c*vec3(.36,.37,.62)*mix(.66,1.,o)+vec3(.02,.01,.05);vec3 li=c*vec3(1.16,.86,.7)*mix(.85,1.,o);c=mix(sh,li,l);c=mix(c,li*1.13+vec3(.05,.025,0.),m);
if(Q>.5){float b0=smoothstep(.45,.55,J.x);float d2=smoothstep(1.4,1.6,J.y);float gr=step(.5,fract((w.x+w.z)*.35));vec3 z=mix(vec3(.56,.95,.62),vec3(1.,.86,.25),d2);c=mix(c*mix(.72,1.,b0),z,b0*mix(.38,.5+.14*gr,d2));}
if(A.z>0.){float d=distance(w.xz,A.xy);vec3 z=A.w>.5?vec3(1.,.95,.7):vec3(1.,.24,.35);if(d<A.z){c=mix(c,z,.13);c=mix(c,vec3(1.,.36,.5),rd*.62*step(.5,A.w));}c=mix(c,z,smoothstep(.34,.2,abs(d-A.z)));}
gl_FragColor=vec4(neblina(c,w),1.);}`})));
// borda de terra
const e=[],q=(a,b)=>{const y=-7;e.push(a[0],a[1],a[2],a[0],y,a[2],b[0],b[1],b[2],b[0],b[1],b[2],a[0],y,a[2],b[0],y,b[2])},v=(i,j)=>[pos(j),hd[i*N+j],pos(i)];
for(let i=0;i<N-1;i++){q(v(i,0),v(i+1,0));q(v(N-1,i),v(N-1,i+1));q(v(i+1,N-1),v(i,N-1));q(v(0,i+1),v(0,i))}
const eg=new T.BufferGeometry();eg.setAttribute('position',new T.Float32BufferAttribute(e,3));sc.add(new T.Mesh(eg,new T.ShaderMaterial({uniforms:uni,side:2,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:LUZ+'varying vec3 w;void main(){float n=fb(vec2(w.x+w.z,w.y)*.5);vec3 c=mix(vec3(.3,.19,.27),vec3(.4,.26,.3),step(.5,fract(w.y*.22+n*1.4)));gl_FragColor=vec4(neblina(c,w),1.);}'})))}
// ceu
sc.add(new T.Mesh(new T.SphereGeometry(700,32,16),new T.ShaderMaterial({uniforms:uni,side:1,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:LUZ+`varying vec3 d;void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(vec3(.98,.68,.44),vec3(.72,.45,.52),smoothstep(-.12,.2,y));c=mix(c,vec3(.36,.27,.5),smoothstep(.16,.6,y));c=mix(vec3(.6,.38,.45),c,smoothstep(-.45,-.05,y));
vec3 s=normalize(vec3(S.x,.13,S.z));float k=dot(v,s);c=mix(c,vec3(1.,.83,.5),pow(max(k,0.),14.)*.7);c=mix(c,vec3(1.,.97,.82),smoothstep(.9966,.9971,k));
vec2 q=v.xz/(abs(y)+.16);float n=fb(q*1.5+vec2(T*.006,0.))+.14*fb(q*6.);float m=smoothstep(.61,.62,n)*smoothstep(.02,.1,y);float li=step(n,.655+.05*k);c=mix(c,mix(vec3(.6,.36,.48),vec3(1.,.76,.55),li),m*.92);gl_FragColor=vec4(c,1.);}`})));
// objetos com traco: cor chapada, sombra dura e contorno
const inst=(g,L,cor,f,o={})=>{const n=L.length,at2=new Float32Array(n),M=new T.Object3D();const mk=(mat)=>{const m=new T.InstancedMesh(g,mat,n);L.forEach((l,i)=>{f(M,l,i);M.updateMatrix();m.setMatrixAt(i,M.matrix)});m.frustumCulled=false;sc.add(m);return m};
L.forEach((l,i)=>{at2[i]=B.data[at(l[0],l[2])*4]/255});g=g.clone();g.setAttribute('sb',new T.InstancedBufferAttribute(at2,1));
const vs=x=>`attribute float sb;varying float s,hy;varying vec3 n,w;uniform float T;void main(){s=sb;hy=position.y;mat4 M=modelMatrix*instanceMatrix;n=normalize(mat3(M)*normal);vec4 p=M*vec4(position,1.);${o.vento?'p.x+=sin(T*1.3+p.x*.4+p.z*.3)*.09*max(position.y-.8,0.);':''}${x}w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
return[mk(new T.ShaderMaterial({uniforms:{...uni,c1:{value:new T.Color(cor[0])},c2:{value:new T.Color(cor[1])},c3:{value:new T.Color(cor[2]||cor[0])}},vertexShader:vs(''),fragmentShader:LUZ+`uniform vec3 c1,c2,c3;varying float s,hy;varying vec3 n,w;void main(){float b=fb(w.xz*2.2+w.y*2.7);vec3 N=normalize(n);float d=dot(N,S)+(b-.5)*${o.folha?'.75':'.12'};float l=smoothstep(.06,.12,d)*mix(${(o.sb??.25).toFixed(2)},1.,step(.35,s));float m=smoothstep(.62,.68,d)*l;vec3 c=mix(c2,c1,l);c=mix(c,c3,m);gl_FragColor=vec4(neblina(c,w),1.);}`})),
mk(new T.ShaderMaterial({uniforms:uni,side:1,vertexShader:vs(`p.xyz+=n*min(.05+distance(p.xyz,cameraPosition)*.0009,.16);`),fragmentShader:LUZ+'varying vec3 w;void main(){gl_FragColor=vec4(neblina(vec3(.13,.07,.15),w),1.);}'}))]};
const junta=gs=>{let P=[],Q=[];gs.forEach(g=>{g=g.index?g.toNonIndexed():g;P.push(...g.attributes.position.array);Q.push(...g.attributes.normal.array)});const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(P,3));r.setAttribute('normal',new T.Float32BufferAttribute(Q,3));return r};
const bola=(x,y,z,r,a=.85)=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);n.setXYZ(i,v.x,v.y,v.z);const k=1+.1*Math.sin(v.x*7+x*5)*Math.sin(v.y*6+y)*Math.sin(v.z*7+z*3)*2;p.setXYZ(i,v.x*k*r+x,v.y*k*r*a+y,v.z*k*r+z)}return g};
const tr=(g,x,y,z)=>g.translate(x,y,z),cil=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s);
const copa=junta([bola(0,2.5,0,1.15),bola(.85,2,.25,.8),bola(-.8,2.1,-.2,.85),bola(.1,1.95,-.85,.75),bola(-.15,1.9,.9,.75),bola(.2,3.2,.1,.72)]);
const tronco=junta([tr(cil(.16,.3,1.8,7),0,.8,0)]);
const poe=(M,l)=>{M.position.set(l[0],l[1]-.1,l[2]);M.rotation.set(0,l[4],0);M.scale.setScalar(l[3]*1.02)};
{const a=k?.35:-.75,q=[C.tree[0]-7+Math.sin(a)*41,C.tree[2]-3+Math.cos(a)*41],p=[C.tree[0]-7,C.tree[2]-3];C.trees=C.trees.filter(t=>{for(let k=-.3;k<1;k+=.04)if(Math.hypot(t[0]-q[0]-(p[0]-q[0])*k,t[2]-q[1]-(p[1]-q[1])*k)<4+k*4)return false;return true})}
C.trees.forEach((t,i)=>t.v=i%7===0);
inst(copa,C.trees.filter(t=>!t.v),['#93903a','#33464f','#d9b04e'],poe,{folha:1,vento:1});inst(copa,C.trees.filter(t=>t.v),['#cc7a38','#563650','#f7ae52'],poe,{folha:1,vento:1});inst(tronco,C.trees,['#8a5a42','#40293a'],poe);
{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.35*Math.abs(Math.sin(x*3.1+y*5.3+z*2.7));p.setXYZ(i,x*k*1.15,y*k*.8,z*k)}g.computeVertexNormals();inst(g,C.rocks,['#a98a8c','#54425c','#d5b3a2'],(M,l)=>{M.position.set(l[0],l[1],l[2]);M.rotation.set(l[4],l[4]*2,0);M.scale.setScalar(l[3])})}
// torres nos patamares
{const f=C.torres,f2=(M,l,i)=>{M.position.set(l[0],l[1],l[2]);M.rotation.set(0,i*1.3,0);M.scale.setScalar(1.12)};
inst(junta([tr(cil(1.05,1.5,3.6,10),0,1.8,0),tr(cil(1.65,1.75,.5,10),0,.2,0)]),f,['#d9bd9a','#6d5468','#ffe3b6'],f2,{sb:.55});
inst(junta([tr(cil(1.55,1.2,.7,10),0,3.9,0),...[0,1,2,3,4].map(i=>tr(cil(.1,.1,1.3,5),Math.cos(i*1.257)*1.2,4.8,Math.sin(i*1.257)*1.2))]),f,['#93603f','#432a3a','#c98d58'],f2,{sb:.55});
inst(tr(new T.ConeGeometry(1.95,2.1,10),0,6.4,0),f,['#c9414c','#5e2547','#f2755b'],f2,{sb:.6})}
const nT=17,vz=Array.from({length:nT},()=>[0,-99,0]),mv=(M)=>{M.position.set(0,-99,0);M.rotation.set(0,0,0);M.scale.setScalar(.001)};
const tt=[...inst(junta([tr(cil(1.05,1.5,3.6,10),0,1.8,0),tr(cil(1.65,1.75,.5,10),0,.2,0)]),vz,['#efe0c4','#7d6a80','#fff3d6'],mv,{sb:1}),...inst(junta([tr(cil(1.55,1.2,.7,10),0,3.9,0),...[0,1,2,3,4].map(i=>tr(cil(.1,.1,1.3,5),Math.cos(i*1.257)*1.2,4.8,Math.sin(i*1.257)*1.2))]),vz,['#93603f','#432a3a','#c98d58'],mv,{sb:1}),...inst(tr(new T.ConeGeometry(1.95,2.1,10),0,6.4,0),vz,['#3f8fd0','#2a3f86','#8fd0f5'],mv,{sb:1})];
const Tm=new T.Object3D(),poeT=(i,x,z,on)=>{Tm.position.set(x,on?hd[at(x,z)]:-99,z);Tm.scale.setScalar(on?1.12:.001);Tm.updateMatrix();tt.forEach(o=>{o.setMatrixAt(i,Tm.matrix);o.instanceMatrix.needsUpdate=true})};
const ray=new T.Raycaster(),mira=(x,y)=>{ray.setFromCamera({x,y},cam);const o=ray.ray.origin,d=ray.ray.direction,h=t=>{const X=o.x+d.x*t,Z=o.z+d.z*t;return Math.abs(X)<W/2&&Math.abs(Z)<W/2?o.y+d.y*t-hd[at(X,Z)]:1};for(let t=0;t<700;t+=.6)if(h(t)<0){let a=t-.6,b=t;for(let i=0;i<8;i++){const m=(a+b)/2;h(m)<0?b=m:a=m}return[o.x+d.x*b,o.z+d.z*b]}return null};
const avalia=(x,z,R,postas)=>{const n=at(x,z)*4;let u=-99,ruas=0,m=0;C.path.forEach((p,i)=>{if(Math.hypot(p[0]-x,p[2]-z)<R){m+=2;if(i-u>6)ruas++;u=i}});let motivo='';if(B.data[n+2]>60||Math.min(...C.path.map(p=>Math.hypot(p[0]-x,p[2]-z)))<3.7)motivo='Aqui é a pista';else if(Math.hypot(C.tree[0]-x,C.tree[2]-z)<8)motivo='Perto demais da árvore da Alvorada';else if(FO.data[n]<128)motivo='Aqui é morro';else if([...C.torres.map(t=>[t[0],t[2]]),...postas].some(t=>Math.hypot(t[0]-x,t[1]-z)<3.4))motivo='Já tem torre aqui';else if(C.casas.some(t=>Math.hypot(t[0]-x,t[2]-z)<3.6))motivo='Tem uma casa aqui';return{ruas,m,motivo,arv:C.trees.some(t=>Math.hypot(t[0]-x,t[2]-z)<1.6+t[3])}};
// arvore da Alvorada
const D=C.tree,um=[[D[0],D[1],D[2],1,0]];{const p1=(M,l)=>{M.position.set(l[0],l[1]-.2,l[2]);M.rotation.set(0,.6,0);M.scale.setScalar(1.25)};const br=(a,h,r)=>{const g=cil(.16,.42,4,7);g.translate(0,2,0);g.rotateZ(r);g.rotateY(a);g.translate(0,h,0);return g};
inst(junta([tr(cil(.75,1.5,6.4,11),0,3,0),br(0,5,.8),br(2.1,4.8,.9),br(4.2,5.1,.75),...[0,1,2,3,4].map(i=>{const g=cil(.15,.5,2.6,6);g.rotateZ(1.15);g.translate(-1.6,.4,0);g.rotateY(i*1.26);return g})]),um,['#a8714e','#4d3044','#dca06a'],p1,{sb:1});
inst(junta([bola(0,9.2,0,3),bola(2.6,8,.7,2.2),bola(-2.6,8.1,.5,2.2),bola(.2,7.8,-2.5,2.1),bola(-.4,7.7,2.6,2.1),bola(.8,11,.2,1.9)]),um,['#ffc750','#c2623f','#fff0a4'],p1,{folha:1,sb:1,vento:1})}
// criaturas andando pela estrada
const cam3=new T.CatmullRomCurve3(C.path.map(p=>new T.Vector3(...p))),nC=22,cr=Array.from({length:nC},(_,i)=>[...cam3.getPointAt(.1+i*.02).toArray()]);
const bichos=inst(junta([tr(new T.ConeGeometry(.62,1.7,8),0,.85,0),bola(0,1.65,0,.42,1)]),cr,['#7c5a86','#38244a','#b98aa6'],(M,l)=>{M.position.set(...l);M.rotation.set(0,0,0);M.scale.setScalar(1)},{sb:1});
const olhos=new T.InstancedMesh(junta([tr(new T.SphereGeometry(.1,6,6),.16,1.7,.38),tr(new T.SphereGeometry(.1,6,6),-.16,1.7,.38)]),new T.MeshBasicMaterial({color:'#ff3d77'}),nC);olhos.frustumCulled=false;sc.add(olhos);
// casas da vila (so na espiral)
if(C.casas.length){const te=new T.BufferGeometry(),a=1.75,b=1.5,h=1.5,F=[[-a,0,b],[a,0,b],[0,h,b]],G=F.map(p=>[p[0],p[1],-b]),q=[F[0],F[1],F[2],G[1],G[0],G[2],F[1],G[1],G[2],F[1],G[2],F[2],G[0],F[0],F[2],G[0],F[2],G[2],F[0],G[0],G[1],F[0],G[1],F[1]];te.setAttribute('position',new T.Float32BufferAttribute(q.flat(),3));te.computeVertexNormals();
const pc=(M,l)=>{M.position.set(l[0],l[1]-.15,l[2]);M.rotation.set(0,l[4],0);M.scale.setScalar(l[3]*1.25)};
inst(junta([tr(new T.BoxGeometry(2.7,2,2.4),0,1,0)]),C.casas,['#e6cba4','#745a6e','#fff0cc'],pc,{sb:.4});
inst(junta([tr(te,0,1.95,0)]),C.casas,['#5f79a0','#333760','#93abc4'],pc,{sb:.5});
inst(junta([tr(new T.BoxGeometry(.6,1.2,.14),0,.6,1.24),tr(new T.BoxGeometry(.5,1.5,.5),.8,3,-.5),tr(new T.BoxGeometry(2.9,.16,.12),0,1.95,1.24)]),C.casas,['#8a5a42','#40293a'],pc)}
// efeitos dentro da cena
const cart=(m,x,y,z,s)=>{const q=new T.Mesh(new T.PlaneGeometry(2.4,2.4),new T.ShaderMaterial({uniforms:{T:tU},transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv*2.4-1.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;uniform float T;varying vec2 u;'+FX+`void main(){vec4 c=fx(u,T+.45,${m});if(c.a<.01)discard;gl_FragColor=c;}`}));q.position.set(x,y,z);q.scale.setScalar(s);sc.add(q);return q};
const pt=u=>cam3.getPointAt(u),e1=pt(k?.905:.945),e2=pt(.982),e3=pt(.945);const fxs=[cart(0,e1.x,e1.y+3.4,e1.z,3.6),cart(2,e2.x,e2.y+1.9,e2.z,2.6),cart(3,e3.x,e3.y+1.5,e3.z,2.3)];
{const p=[...C.torres].sort((a,b)=>Math.hypot(a[0]-C.tree[0]+26,a[2]-C.tree[2]+10)-Math.hypot(b[0]-C.tree[0]+26,b[2]-C.tree[2]+10))[0];p&&fxs.push(cart(1,p[0],p[1]+8.6,p[2],1.5))}
const V=k?[{a:.35,e:.68,r:100,c:[0,D[1]*.55,4]},{a:.3,e:.86,r:258,c:[0,0,2]},{a:.35,e:.24,r:46,c:[D[0]-5,D[1]+5,D[2]-3]}]:[{a:-.35,e:.62,r:88,c:[38,7,66]},{a:-.3,e:.72,r:330,c:[0,0,4]},{a:-.75,e:.2,r:42,c:[D[0]-7,D[1]+5,D[2]-3]}];
const O=new T.Object3D();
const pinta=v=>{fU.value=v.r;const est=cam.aspect<1.1?1.35:1,r=v.r*est,c=new T.Vector3(...v.c);cam.position.set(c.x+Math.sin(v.a)*Math.cos(v.e)*r,c.y+Math.sin(v.e)*r,c.z+Math.cos(v.a)*Math.cos(v.e)*r);
const chao=hd[at(cam.position.x,cam.position.z)];if(Math.abs(cam.position.x)<W/2&&Math.abs(cam.position.z)<W/2)cam.position.y=Math.max(cam.position.y,chao+2.5);cam.lookAt(c);
for(let i=0;i<nC;i++){const u=(.84+i*.006+tU.value*.0016-.84)%.13+.84,p=cam3.getPointAt(u),g=cam3.getTangentAt(u);O.position.copy(p);O.position.y+=Math.abs(Math.sin(tU.value*6+i))*.18;O.rotation.set(0,Math.atan2(g.x,g.z),0);O.updateMatrix();bichos.forEach(b=>b.setMatrixAt(i,O.matrix));olhos.setMatrixAt(i,O.matrix)}
[...bichos,olhos].forEach(b=>b.instanceMatrix.needsUpdate=true);fxs.forEach(f=>f.quaternion.copy(cam.quaternion));ren.render(sc,cam)}
return{V,fxs,pinta,proj:(x,z)=>new T.Vector3(x,hd[at(x,z)],z).project(cam),poeT,mira,avalia,W,solta(){sc.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose()})}}};
// controles
cx.append(ren.domElement);const cv=ren.domElement;
let m=await abre(''),qual='',vi=0,giro=0;cx.style.backgroundImage='none';
let v={...m.V[0],c:[...m.V[0].c]};const alvo=()=>m.V[vi];
const anda=()=>{const k=.07,o=alvo();v.a+=(o.a+giro-v.a)*k;v.e+=(o.e-v.e)*k;v.r+=(o.r-v.r)*k;v.c=v.c.map((x,i)=>x+(o.c[i]-x)*k)},pinta=()=>m.pinta(v),ja=()=>{if(parado)for(let k=0;k<200;k++)anda();pinta()};
const bt=['v0','v1','v2'].map(i=>document.getElementById(i));bt.forEach((b,i)=>b.onclick=()=>{vi=i;giro=0;bt.forEach((o,k)=>o.setAttribute('aria-pressed',k===i));ja()});
const pb=document.getElementById('pads');pb.onclick=()=>{pU.value=1-pU.value;pb.setAttribute('aria-pressed',!!pU.value);pinta()};
const bm=[...document.querySelectorAll('[data-mapa]')],br=[...document.querySelectorAll('[data-relevo]')],gr=document.getElementById('relevos'),av=document.getElementById('aviso');let rel='medio';
const troca=async k=>{qual=k;if(k)rel=k;bm.forEach(b=>b.setAttribute('aria-pressed',(b.dataset.mapa==='espiral')===!!k));br.forEach(b=>b.setAttribute('aria-pressed',b.dataset.relevo===rel));gr.hidden=!k;av.textContent='Montando o mapa';zera();try{const n=await abre(k);if(qual!==k)return n.solta();const era=!!m.k,o=m;m=n;m.k=k;o.solta();if(era!==!!k){giro=0;v={...alvo(),c:[...alvo().c]}}ja();av.textContent=''}catch{av.textContent='Não deu para abrir este mapa. Tente de novo.'}};
bm.forEach(b=>b.onclick=()=>troca(b.dataset.mapa==='espiral'?rel:''));br.forEach(b=>b.onclick=()=>troca(b.dataset.relevo));
// testar uma torre: passe o mouse ou toque no chao
const bT=document.getElementById('testar'),gT=document.getElementById('tipos'),dica=document.getElementById('dica'),bt2=[...document.querySelectorAll('[data-torre]')],ALC={arqueira:12.7,canhao:11.1};let modo=false,tipo='arqueira',postas=[],ult=null;
const some=()=>{aU.value.z=0;m.poeT(16,0,0,false);dica.hidden=true};
const zera=()=>{postas.forEach((_,i)=>m.poeT(i,0,0,false));postas=[];ult=null;some();pinta()};
const mostra=(x,y)=>{const q=m.mira(x/cx.clientWidth*2-1,1-y/cx.clientHeight*2);if(!q){some();pinta();return null}const r=m.avalia(q[0],q[1],ALC[tipo],postas);aU.value.set(q[0],q[1],ALC[tipo],r.motivo?0:1);m.poeT(16,q[0],q[1],!r.motivo);
dica.hidden=false;dica.textContent=r.motivo?r.motivo+'. Não dá para construir.':(r.ruas===0?'Livre, mas nenhuma rua no alcance.':(r.ruas>1?`Lugar forte: pega ${r.ruas} trechos de rua, ${r.m} m no total.`:`Pega 1 trecho de rua, ${r.m} m.`))+(r.arv?' Precisa tirar a árvore.':'');dica.style.left=Math.max(8,Math.min(cx.clientWidth-250,x+18))+'px';dica.style.top=Math.max(8,Math.min(cx.clientHeight-84,y-74))+'px';pinta();return r.motivo?null:q};
bT.onclick=()=>{modo=!modo;bT.setAttribute('aria-pressed',modo);gT.hidden=!modo;cv.style.cursor=modo?'crosshair':'';if(modo){pU.value=1;pb.setAttribute('aria-pressed',true)}else some();pinta()};
bt2.forEach(b=>b.onclick=()=>{tipo=b.dataset.torre;bt2.forEach(o=>o.setAttribute('aria-pressed',o===b));some();pinta()});document.getElementById('limpar').onclick=zera;
let ar=null,ini=null;const loc=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
cv.onpointerdown=e=>{ar=e.clientX;ini=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(ar!==null&&Math.hypot(e.clientX-ini[0],e.clientY-ini[1])>6){giro-=(e.clientX-ar)*.006;ar=e.clientX;if(modo)some();if(parado)ja()}else if(ar===null&&modo&&e.pointerType==='mouse')mostra(...loc(e))};
cv.onpointerup=e=>{const t=ini&&Math.hypot(e.clientX-ini[0],e.clientY-ini[1])<=6;ar=null;if(t&&modo){const q=mostra(...loc(e));if(q){const i=postas.length%16;m.poeT(i,q[0],q[1],true);postas.length<16?postas.push(q):postas[i]=q;m.poeT(16,0,0,false);pinta()}}};
cv.onpointercancel=()=>ar=null;cv.onpointerleave=e=>{if(modo&&e.pointerType==='mouse'){some();pinta()}};
const tam=new ResizeObserver(()=>{const w=cx.clientWidth,h=cx.clientHeight;ren.setPixelRatio(Math.min(devicePixelRatio,1.75));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();pinta()});tam.observe(cx);
let ver=true;const olho2=new IntersectionObserver(e=>ver=e[0].isIntersecting);olho2.observe(cx);
if(!parado){let a=performance.now();const passo=n=>{const d=Math.min(.1,(n-a)/1000);a=n;if(ver){tU.value+=d;anda();pinta()}requestAnimationFrame(passo)};requestAnimationFrame(passo)}
window.vale={troca,mostra,proj:(x,z)=>m.proj(x,z),get m(){return m},ja};window.pronto=1})();
