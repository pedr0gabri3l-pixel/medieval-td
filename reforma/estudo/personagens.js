// Antes e depois dos personagens. Esquerda: modelo atual com luz comum. Direita: mesmo modelo com o traco novo.
(async()=>{
const cx=document.getElementById('duelo');if(!window.THREE||!cx)return;const T=THREE;
let ren;try{ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{return}
ren.setClearColor(0,0);ren.autoClear=false;
const cam=new T.PerspectiveCamera(26,1,.1,60),SOL=new T.Vector3(-.62,.55,.6).normalize();
const dec=(s,K)=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new K(a.buffer)};
const tx=(u,srgb)=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.anisotropy=8;if(srgb)t.encoding=T.sRGBEncoding;ok(t)},0,no));
const Q={rato:{ouro:1,mag:[1,.24,.47],ex:1.0},malakor:{ouro:0,mag:[1,.24,.47],ex:1.0}};
const feito={};
async function monta(k){if(feito[k])return feito[k];const J=await fetch(k+'.json').then(r=>r.json()),A=new T.Scene(),B=new T.Scene();
 const h=new T.HemisphereLight('#dfe8f2','#6e6257',.75),d=new T.DirectionalLight('#fff6ea',1.5);d.position.set(-2,4,3);A.add(h,d);
 const ga=new T.Group(),gb=new T.Group();A.add(ga);B.add(gb);
 for(const p of J){const f=`${k}-${p.m}`,[c,r,n,z]=await Promise.all([tx(f+'-cor.jpg',1),tx(f+'-rel.jpg'),tx(f+'-novo.jpg'),tx(f+'-brilho.jpg')]);
  const g=new T.BufferGeometry(),P=dec(p.p,Int16Array),V=new Float32Array(P.length);for(let i=0;i<P.length;i++)V[i]=P[i]/14000;
  g.setAttribute('position',new T.BufferAttribute(V,3));g.setAttribute('normal',new T.BufferAttribute(dec(p.n,Int8Array),3,true));g.setAttribute('sua',new T.BufferAttribute(dec(p.s,Int8Array),3,true));g.setAttribute('cas',new T.BufferAttribute(dec(p.o,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(dec(p.u,Uint16Array),2,true));g.setIndex(new T.BufferAttribute(dec(p.i,Uint32Array),1));
  ga.add(new T.Mesh(g,new T.MeshStandardMaterial({map:c,normalMap:r,roughness:.72,metalness:.15,side:2})));
  gb.add(new T.Mesh(g,new T.ShaderMaterial({side:2,extensions:{derivatives:true},uniforms:{M:{value:n},Z:{value:z},R:{value:r},S:{value:SOL},G:{value:new T.Vector3(...Q[k].mag)}},vertexShader:'attribute vec3 sua;varying vec3 n,w,nf;varying vec2 u;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*sua;nf=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D M,R,Z;uniform vec3 S,G;varying vec3 n,w,nf;varying vec2 u;
  void main(){vec3 N=normalize(n),F=normalize(nf),V=normalize(cameraPosition-w);vec3 c=texture2D(M,u).rgb;vec3 r=texture2D(R,u).rgb*2.-1.;
  float d=dot(normalize(N+F*.35),S)+r.y*.10;float a=fwidth(d)*.7+.004;float l=smoothstep(.1-a,.1+a,d);float m=smoothstep(.72-a,.72+a,d);
  float sat=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
  vec3 sh=c*vec3(.50,.43,.72)+vec3(.03,.012,.065);vec3 li=c*vec3(1.13,.98,.82)+vec3(.02,.006,0.);vec3 o=mix(sh,li,l);
  vec3 H=normalize(S+V);float metal=step(.12,sat)*step(c.b*1.25,c.r)*step(.42,c.r)*step(.36,c.g);float e=smoothstep(.90,.915,dot(normalize(N*.6+F*.4),H));o=mix(o,li*1.18+vec3(.10,.07,.03),m*.32);o=mix(o,vec3(1.,.95,.72),e*metal*.9);
  float f=1.-max(dot(N,V),0.);float rim=smoothstep(.66,.70,f)*smoothstep(-.1,.3,dot(N,normalize(vec3(-.8,.5,-.5))));o=mix(o,vec3(1.,.74,.42),rim*.85);
  float rb=smoothstep(.72,.75,f)*smoothstep(.1,.35,dot(N,normalize(vec3(1.,.1,-.4))));o=mix(o,vec3(.45,.42,.85),rb*.7);
  float g=texture2D(Z,u).r;o=mix(o,G,smoothstep(.12,.18,g));o=mix(o,vec3(1.,.9,.86),smoothstep(.62,.70,g));gl_FragColor=vec4(o,1.);}`})));
  gb.add(new T.Mesh(g,new T.ShaderMaterial({side:1,vertexShader:'attribute vec3 cas;void main(){vec4 p=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*cas);p.xyz+=n*distance(p.xyz,cameraPosition)*.00135;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'void main(){gl_FragColor=vec4(.10,.045,.12,1.);}'})));
 }
 const som=(o,b)=>{const m=new T.Mesh(new T.CircleGeometry(.62,40),new T.MeshBasicMaterial({color:b?'#2f2348':'#20160f',transparent:true,opacity:b?.62:.38,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(.1,.002,-.06);m.scale.set(1.15,.72,1);m.renderOrder=-1;o.add(m)};som(A,0);som(B,1);
 const bb=new T.Box3().setFromObject(ga);return feito[k]={A,B,ga,gb,h:bb.max.y,l:Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)}}
let at=null,qual='rato',giro=.35,corte=.5,ver=true,t0=0;
function pinta(){if(!at)return;const w=cx.clientWidth,h=cx.clientHeight;at.ga.rotation.y=at.gb.rotation.y=giro;const r=Math.max(at.h*2.55,at.l*2.5/cam.aspect);cam.position.set(0,at.h*.62,r);cam.lookAt(0,at.h*.5,0);
 ren.setScissorTest(false);ren.clear();ren.setScissorTest(true);const x=Math.round(w*corte);ren.outputEncoding=T.sRGBEncoding;ren.setScissor(0,0,x,h);ren.render(at.A,cam);ren.setScissor(x,0,w-x,h);ren.render(at.B,cam);
 cx.style.setProperty('--x',corte*100+'%')}
const tam=new ResizeObserver(()=>{ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.setSize(cx.clientWidth,cx.clientHeight,false);cam.aspect=cx.clientWidth/cx.clientHeight;cam.updateProjectionMatrix();pinta()});
cx.prepend(ren.domElement);tam.observe(cx);
const fx2=document.getElementById('corte');fx2.oninput=()=>{corte=fx2.value/100;pinta()};
const bs=[...document.querySelectorAll('[data-p]')];const troca=async k=>{qual=k;bs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===k));cx.classList.add('carrega');try{const m=await monta(k);if(qual===k){at=m;pinta()}}catch{cx.querySelector('.rot.e').textContent='Modelo não incluído nesta cópia'}cx.classList.remove('carrega')};bs.forEach(b=>b.onclick=()=>troca(b.dataset.p));
let a=null;const cv=ren.domElement;cv.onpointerdown=e=>{a=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(a===null)return;giro+=(e.clientX-a)*.009;a=e.clientX;pinta()};cv.onpointerup=cv.onpointercancel=()=>a=null;
window.duelo={troca,set:(g,c)=>{giro=g;corte=c;pinta()}};
const olho3=new IntersectionObserver(async e=>{if(e[0].isIntersecting&&!at){olho3.disconnect();await troca(qual);window.duelo.ok=1}},{rootMargin:'900px'});olho3.observe(cx);
})();
