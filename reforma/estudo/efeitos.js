// Os cinco efeitos: um shader so, com as mesmas regras de traco. fx() devolve cor + opacidade.
const FX=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
void ov(inout vec4 c,vec3 k,float m){m=clamp(m,0.,1.);c=vec4(mix(c.rgb,k,m),max(c.a,m));}
float ed(float d){return smoothstep(-.012,.012,d);}
const vec3 INK=vec3(.11,.05,.13);
float flameD(vec2 p,float t,float k){
  float y=(p.y+.8)/1.55; float w=.6*sqrt(clamp(y*5.,0.,1.))*pow(clamp(1.-y,0.,1.),.62);
  float n=fb(vec2(p.x*3.2,p.y*2.1-t*2.6)); float lick=abs(fract(p.x*2.6+n*1.3+t*.35)-.5)*2.;
  return w*k-abs(p.x+(n-.5)*.5*y)-lick*.3*y*k-max(-y,0.)*3.-max(y-.96,0.)*3.-(1.-k)*.12*y;}
vec4 fire(vec2 p,float t){vec4 c=vec4(0);
  float d=flameD(p,t,1.);ov(c,INK,ed(d+.035));ov(c,vec3(.86,.11,.24),ed(d));
  ov(c,vec3(1.,.42,.12),ed(flameD(p,t,.78)-.02));ov(c,vec3(1.,.78,.25),ed(flameD(p+vec2(0,.06),t,.58)-.03));ov(c,vec3(1.,.97,.8),ed(flameD(p+vec2(0,.12),t,.4)-.04));
  for(int i=0;i<7;i++){float f=float(i);float l=fract(t*.55+h1(vec2(f,2.)));vec2 q=p-vec2((h1(vec2(f,5.))-.5)*.9+sin(l*6.+f)*.07,-.45+l*1.35);float r=.045*(1.-l);ov(c,INK,ed(r+.018-abs(q.x)-abs(q.y)*.6));ov(c,vec3(1.,.6,.2),ed(r-abs(q.x)-abs(q.y)*.6));}
  return c;}
vec4 ice(vec2 p,float t){vec4 c=vec4(0);float l=fract(t/2.6);
  float g=clamp(l*7.,0.,1.);g=1.-pow(1.-g,3.);float br=smoothstep(.72,1.,l);
  float gr=length((p-vec2(0,-.66))*vec2(1.,3.4));ov(c,vec3(.72,.93,1.),ed(.92*g-gr-fb(p*9.)*.16)*(1.-br));
  for(int i=0;i<9;i++){float f=float(i);float s=mod(f,2.)<.5?-1.:1.;float rk=floor((f+1.)/2.);
    float a=s*rk*.27+(h1(vec2(f,1.))-.5)*.14;float L=(1.42-rk*.19+h1(vec2(f,3.))*.14)*g;float W=.155-rk*.012;
    vec2 o=vec2(s*rk*.075,-.7);vec2 q=p-o-br*vec2(sin(a),cos(a)*.6-br*.7)*(.5+rk*.2);float ca=cos(a),sa=sin(a);q=vec2(ca*q.x-sa*q.y,sa*q.x+ca*q.y);
    float e=min(W*min(1.,q.y/(L*.55+.001)*.6+.45),(L-q.y)*W/(L*.34+.001));float d=min(e-abs(q.x),q.y+.02)-br*.14;
    ov(c,vec3(.07,.12,.32),ed(d+.022));ov(c,q.x<e*.15?vec3(.62,.93,1.):vec3(.16,.5,.92),ed(d));
    ov(c,vec3(1.),ed(d)*ed(.018-abs(q.x+e*.32))*step(.15*L,q.y));ov(c,vec3(.9,1.,1.),ed(d)*step(L*.8,q.y));}
  for(int i=0;i<10;i++){float f=float(i);float k=fract(t*.3+h1(vec2(f,8.)));vec2 q=p-vec2((h1(vec2(f,6.))-.5)*1.8,-.6+k*1.3);float r=.035*sin(k*3.14);ov(c,vec3(1.),ed(r-abs(q.x)-abs(q.y)));}
  return c;}
vec4 boom(vec2 p,float t){vec4 c=vec4(0);float l=fract(t/1.9);float r=length(p),a=atan(p.y,p.x);float e=1.-pow(1.-clamp(l*2.6,0.,1.),3.);
  float n=fb(p*2.6+vec2(0,-t*.5));float lobes=abs(sin(a*4.5+n*2.))*.12;float die=smoothstep(.38,.95,l);
  float R=.16+.62*e+lobes*e+(n-.5)*.2;float hole=fb(p*3.4+11.);float gone=ed(hole-die*.95+.06);
  if(l>.1){ov(c,INK,ed(R+.03-r)*gone);vec3 sm=dot(p,normalize(vec2(-.7,.8)))+(n-.5)*.5>.02?vec3(.68,.46,.52):vec3(.34,.2,.36);ov(c,sm,ed(R-r)*ed(hole-die*.95+.03));
   float hot=1.-smoothstep(.3,.62,l);ov(c,vec3(1.,.24,.4),ed(R*(.55+.42*hot)-r-(1.-hot)*.7)*gone);ov(c,vec3(1.,.55,.16),ed(R*(.4+.38*hot)-r-n*.12-(1.-hot)*.8)*gone);ov(c,vec3(1.,.93,.6),ed(R*(.22+.32*hot)-r-n*.1-(1.-hot)*.8)*gone);}
  float sp=pow(abs(cos(a*5.+1.)),7.)*.6+pow(abs(cos(a*3.5)),16.)*.35;float fl=(1.-smoothstep(.06,.24,l));float st=(.2+sp)*smoothstep(-.02,.07,l)*1.15;
  ov(c,vec3(1.,.2,.5),ed(st+.05-r)*step(.02,fl));ov(c,vec3(1.,1.,.94),ed(st-r)*step(.02,fl));
  float ring=.25+e*.72;float th=.03*(1.-smoothstep(.2,.55,l));ov(c,vec3(1.,.95,.8),ed(th-abs(r-ring))*step(.004,th)*step(.4,vn(vec2(a*3.,2.))));
  for(int i=0;i<9;i++){float f=float(i);float b=f*.698+h1(vec2(f,4.));float k=clamp(l*1.5,0.,1.);vec2 q=p-vec2(cos(b),sin(b))*(.3+.65*(1.-pow(1.-k,2.)))+vec2(0,k*k*.25);float s=.065*(1.-k);q=vec2(cos(f+k*5.)*q.x-sin(f+k*5.)*q.y,sin(f+k*5.)*q.x+cos(f+k*5.)*q.y);float m=s-abs(q.x)-abs(q.y)*.6;ov(c,INK,ed(m+.022)*step(.004,s));ov(c,q.x>0.?vec3(1.,.72,.3):vec3(.78,.2,.3),ed(m)*step(.004,s));}
  return c;}
vec4 hole(vec2 p,float t){vec4 c=vec4(0);vec2 q=vec2(p.x*.97+p.y*.24,(p.y*.97-p.x*.24)*2.7);float r=length(q),a=atan(q.y,q.x);float R=length(p);
  float disk=smoothstep(.36,.4,r)*(1.-smoothstep(.9,.96,r+(vn(vec2(a*4.+t*3.,1.))-.5)*.24));
  float s=fract((a*3.+log(r+.02)*7.+t*5.)/6.2832);float s2=vn(vec2(s*6.,r*9.));
  vec3 dk=s>.72?vec3(1.,.95,.98):s>.45?vec3(1.,.25,.58):s>.2?vec3(.42,.2,.9):vec3(.16,.08,.38);dk=mix(dk,vec3(.24,.75,1.),step(.62,s2)*step(.66,r));
  float glow=ed(.62-R-fb(vec2(a*3.,t*2.))*.22);ov(c,vec3(.26,.1,.46),glow*.9);
  ov(c,INK,ed(disk-.02)*1.);ov(c,dk,ed(disk-.45));
  float front=step(q.y,0.);float core=ed(.35-R);float rim=ed(.385-R);
  if(front<.5||r<.37){ov(c,vec3(1.,.96,1.),rim);ov(c,vec3(.03,.0,.06),core);}
  else if(disk<.45){ov(c,vec3(1.,.96,1.),rim);ov(c,vec3(.03,.0,.06),core);}
  for(int i=0;i<10;i++){float f=float(i);float k=fract(t*.32+h1(vec2(f,9.)));float b=f*.63+k*k*5.;float d=mix(1.15,.3,k*k);vec2 u=p-vec2(cos(b),sin(b)*.62)*d;float z=.055*(1.-k*.7);float ro=t*3.+f;u=vec2(cos(ro)*u.x-sin(ro)*u.y,sin(ro)*u.x+cos(ro)*u.y);float m=z-max(abs(u.x),abs(u.y)*1.4);ov(c,INK,ed(m+.016));ov(c,u.x+u.y>0.?vec3(.78,.62,.62):vec3(.42,.3,.44),ed(m));}
  return c;}
vec4 shot(vec2 p,float t){vec4 c=vec4(0);p.y+=sin(t*9.)*.012;float x=p.x-.42;
  for(int i=0;i<9;i++){float f=float(i);float yy=(h1(vec2(f,3.))-.5)*1.25;float k=fract(t*1.7+h1(vec2(f,7.)));float cx=1.3-k*2.8;float ln=.2+.2*h1(vec2(f,2.));ov(c,vec3(1.,.96,.86),ed(.011-abs(p.y-yy))*ed(ln-abs(p.x-cx))*.75);}
  float n=fb(vec2(p.x*3.+t*7.,p.y*4.));float w=.27*pow(clamp((x+1.45)/1.45,0.,1.),1.25);float zg=abs(fract(p.x*2.2+t*3.2)-.5)*.24;float tail=x<0.?w*.93-abs(p.y+(n-.5)*.16)-zg*(1.-smoothstep(-.5,-.05,x))*(.4-x*.4):-1.;
  float head=.25-length(vec2(x*(x>0.?.62:1.),p.y));float d=max(tail,head);
  ov(c,INK,ed(d+.032));ov(c,vec3(.1,.35,.95),ed(d));ov(c,vec3(.25,.8,1.),ed(d-.07));ov(c,vec3(.95,1.,1.),ed(d-.135));
  float a=atan(p.y,x);float r=length(vec2(x,p.y));float st=.1+.3*pow(abs(cos(a*2.+t*2.)),18.);ov(c,vec3(1.),ed(st-r));
  float b=p.y-sin(p.x*13.+floor(t*12.)*2.)*.16;ov(c,vec3(1.,.3,.62),ed(.014-abs(b))*step(x,-.1)*step(-1.1,x));
  return c;}
vec4 fx(vec2 p,float t,int m){t=floor(t*12.)/12.;return m==0?hole(p,t):m==1?fire(p,t):m==2?boom(p,t):m==3?ice(p,t):shot(p,t);}
`;
const parado=matchMedia('(prefers-reduced-motion: reduce)').matches;
{
const L=[['Buraco negro','O disco gira e puxa pedaços do cenário. O centro é preto de verdade, com um aro branco para ler de longe.',6.3],['Fogo','Línguas com ponta e quatro tons, do vermelho ao quase branco.',2.4],['Explosão','Clarão, bola de fogo e fumaça que se desfaz em buracos.',.62],['Gelo','Cristais brotam do chão com um lado claro e um escuro, e quebram no fim.',1.2],['Projéteis','Cabeça brilhante e cauda em zigue-zague. A cor muda com o elemento da torre.',1.3]];
const box=document.getElementById('fx');box.innerHTML=L.map(l=>`<figure><canvas role="img" aria-label="${l[0]} em estilo anime"></canvas><figcaption><h3>${l[0]}</h3>${l[1]}</figcaption></figure>`).join('');
const vistos=new Set();const olho=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?vistos.add(e.target):vistos.delete(e.target)));
const cs=[...box.querySelectorAll('canvas')];
cs.forEach((c,m)=>{const g=c.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});if(!g)return;
 const S=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o};
 const P=g.createProgram();g.attachShader(P,S(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
 g.attachShader(P,S(g.FRAGMENT_SHADER,'precision highp float;uniform vec2 R;uniform float T;'+FX+`void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y*1.08;float n=fb(p*1.4+3.);vec3 b=p.y<-.62+n*.12?(n>.5?vec3(.42,.44,.27):vec3(.33,.36,.27)):mix(vec3(.93,.62,.42),vec3(.55,.36,.47),smoothstep(-.6,1.1,p.y+floor(n*4.)*.12));vec4 c=fx(p,T,${m});gl_FragColor=vec4(mix(b,c.rgb,c.a),1.);}`));
 g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0);
 const uR=g.getUniformLocation(P,'R'),uT=g.getUniformLocation(P,'T');
 c.pinta=t=>{const k=Math.min(devicePixelRatio,1.5),w=c.clientWidth*k|0,h=c.clientHeight*k|0;if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.uniform2f(uR,w,h);g.uniform1f(uT,t);g.drawArrays(g.TRIANGLES,0,3)};
 c.pinta(L[m][2]);if(!parado)olho.observe(c)});
let ult=-1;const passo=n=>{const q=Math.floor(n/83);if(q!==ult){ult=q;vistos.forEach(c=>c.pinta(n/1000+1))}requestAnimationFrame(passo)};
if(parado)new ResizeObserver(()=>cs.forEach((c,m)=>c.pinta&&c.pinta(L[m][2]))).observe(box);else requestAnimationFrame(passo);
document.getElementById('pal').innerHTML=[['#f8b46a','Sol baixo'],['#b06a72','Céu e névoa'],['#8d8a45','Grama ao sol'],['#46505a','Grama na sombra'],['#6b5468','Pedra'],['#c98a55','Terra da estrada'],['#1c0d21','Contorno'],['#ff3d77','Só em magia'],['#3fcbff','Só em magia'],['#fff6e0','Só em magia']].map(([c,n])=>`<div style="background:${c};color:${['#46505a','#6b5468','#1c0d21'].includes(c)?'#fbeedd':'#1c0d21'}">${n}</div>`).join('');
}
