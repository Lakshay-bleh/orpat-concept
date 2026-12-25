/* One clock whose parts become everything else. Local z is the way the dial faces. */
import * as T from 'three'
const PI=Math.PI,TAU=PI*2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t)
const C=h=>new T.Color(h)
export const KINDS={
 kettle:{ex:0,ey:0,rc:1.0,tilt:-PI/2,spin:0},mixer:{ex:0,ey:0,rc:1.08,tilt:-PI/2,spin:0},fan:{ex:0,ey:0,rc:.46,tilt:PI/2,spin:0},
 calc:{ex:.88,ey:1.32,rc:.3,tilt:-.16,spin:TAU},heater:{ex:1.62,ey:.72,rc:.32,tilt:-.07,spin:-TAU}}

/* swept ring: every profile point is [radius, z, how much of the straight sides it follows] */
const Q=24,M=4*(Q+1)
function sweep(n,mat){
  const g=new T.BufferGeometry(),P=new Float32Array(n*M*3),N=new Float32Array(n*M*3),U=new Float32Array(n*M*2),I=[],dir=[]
  for(let j=0;j<M;j++){const q=Math.floor(j/(Q+1)),a=(q+(j%(Q+1))/Q)*PI/2;dir.push([Math.cos(a),Math.sin(a),q==0||q==3?1:-1,q<2?1:-1,a])}
  for(let i=0;i<n-1;i++)for(let j=0;j<M;j++){const k=(j+1)%M;I.push(i*M+j,i*M+k,(i+1)*M+k,i*M+j,(i+1)*M+k,(i+1)*M+j)}
  g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2))
  const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false
  o.build=(pr,ex=0,ey=0,lip=0)=>{for(let i=0;i<n;i++){const a=pr[Math.max(0,i-1)],b=pr[Math.min(n-1,i+1)],p=pr[i];let nr=b[1]-a[1],nz=a[0]-b[0];const l=Math.hypot(nr,nz)||1;nr/=l;nz/=l;const e=p[2]??1
      for(let j=0;j<M;j++){const d=dir[j],k=(i*M+j)*3,r=p[0]+(lip?lip*(p[3]||0)*Math.exp(-((((d[4]+PI)%TAU-PI)/.3)**2)):0);P[k]=d[2]*ex*e+d[0]*r;P[k+1]=d[3]*ey*e+d[1]*r;P[k+2]=p[1];N[k]=d[0]*nr;N[k+1]=d[1]*nr;N[k+2]=nz;U[(i*M+j)*2]=P[k]/2.8+.5;U[(i*M+j)*2+1]=P[k+1]/2.8+.5}}
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.uv.needsUpdate=true}
  return o}

/* a hand: a loft along a path, sampled as [x,y,z,half width,half thickness,twist] */
const NU=22,NV=12,US=[...Array(NU)].map((_,i)=>.5-.5*Math.cos(i/(NU-1)*PI))
function loft(mat){
  const g=new T.BufferGeometry(),P=new Float32Array(NU*NV*3),I=[];for(let i=0;i<NU-1;i++)for(let j=0;j<NV;j++){const k=(j+1)%NV;I.push(i*NV+j,(i+1)*NV+j,(i+1)*NV+k,i*NV+j,(i+1)*NV+k,i*NV+k)}
  g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(P,3));const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false
  o.build=(A,B,t)=>{const S=A.map((a,i)=>a.map((v,n)=>lerp(v,B[i][n],t)));for(let i=0;i<NU;i++){const a=S[Math.max(0,i-1)],b=S[Math.min(NU-1,i+1)],s=S[i];let tx=b[0]-a[0],tz=b[2]-a[2];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l
      for(let j=0;j<NV;j++){const f=j/NV*TAU,c=Math.cos(f),d=Math.sin(f),p=s[6]?1:.45,y=Math.sign(c)*Math.abs(c)**p*s[3],h=Math.sign(d)*Math.abs(d)**p*s[4],yy=y*Math.cos(s[5])-h*Math.sin(s[5]),hh=y*Math.sin(s[5])+h*Math.cos(s[5]),k=(i*NV+j)*3;P[k]=s[0]-tz*hh;P[k+1]=s[1]+yy;P[k+2]=s[2]+tx*hh}}
    g.attributes.position.needsUpdate=true;g.computeVertexNormals()}
  return o}
const cap=u=>Math.max(.001,1-(2*u-1)**12)**.5,smp=f=>US.map(u=>{const a=f(u);while(a.length<7)a.push(0);return a})
const bar=(x0,x1,y,z,w,t,round=0)=>smp(u=>[lerp(x0,x1,u),y,z,w*cap(u),t*cap(u),0,round])
const HAND=[ // hour, minute, second as a clock
 smp(u=>[lerp(-.2,.84,u),0,.27,(.05+.075*Math.sin(clamp(u*1.25-.25)*PI)**1.4)*cap(u),.022*cap(u)]),
 smp(u=>[lerp(-.26,1.2,u),0,.33,(.036+.05*Math.sin(clamp(u*1.2-.2)*PI)**1.6)*cap(u),.02*cap(u)]),
 smp(u=>[lerp(-.42,1.24,u),0,.385,(.012+.05*Math.exp(-(((u-.1)/.07)**2)))*cap(u),.01*cap(u)])]
const blade=L=>smp(u=>[lerp(.3,L,u),0,.1,(u<.16?lerp(.07,.27,ease(u/.16)):lerp(.27,.36,u))*Math.max(.02,1-u**22)**.5*cap(Math.min(u+.3,.5)),.028*cap(u),.2])
const arc=(a,b,c,d,u)=>{const v=1-u;return[0,1].map(i=>v*v*v*a[i]+3*v*v*u*b[i]+3*v*u*u*c[i]+u*u*u*d[i])}
export const APP={
 kettle:[bar(.92,1.24,0,.13,.09,.045),smp(u=>{const p=arc([.62,2.16],[1.75,2.42],[1.6,.62],[.86,.52],u);return[p[0],0,p[1],.125*cap(u),.075*cap(u)]}),bar(0,.02,0,2.2,.001,.001)],
 mixer:[0,1,2].map(i=>smp(u=>[lerp(.04,.46,u),0,1.33+(i==1?-1:1)*.22*u*u+i*.03,.07*(1-u*.5)*cap(u),.016*cap(u),.25])),
 fan:[blade(2.75),blade(2.75),blade(2.75)],fanS:[blade(1.95),blade(1.95),blade(1.95)],
 calc:[bar(.68,.94,-.44,.42,.034,.03),bar(.68,.94,-.62,.42,.034,.03),bar(-.98,.98,.5,.215,.012,.012)],
 heater:[bar(-1.5,1.5,.44,.42,.062,.062,1),bar(-1.5,1.5,0,.42,.062,.062,1),bar(-1.5,1.5,-.44,.42,.062,.062,1)]}
const REST={kettle:[PI/2,PI,PI],mixer:[0,TAU/3,TAU*2/3],fan:[0,TAU/3,TAU*2/3],fanS:[0,TAU/3,TAU*2/3],calc:[0,0,0],heater:[0,0,0]}

/* profiles that swell out of the dial */
const NB=44,flat=r=>[...Array(NB)].map((_,i)=>[r*(1-i/(NB-1)),.2,1,0])
const spline=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]||0)),false,'centripetal');return c.getPoints(NB-1).map(p=>[Math.max(0,p.x),p.y,1,Math.max(0,p.z)])}
const BLOOM={kettle:spline([[.9,.2],[.99,.32],[1.0,.7],[.93,1.3],[.8,1.86,.35],[.75,2.08,1],[.74,2.1,.8],[.71,2.11],[.66,2.13],[.55,2.24],[.3,2.32],[.12,2.34],[.1,2.42],[.15,2.5],[.08,2.56],[0,2.57]]),
 mixer:spline([[.98,.2],[1.0,.32],[.93,.62],[.74,.94],[.68,1.02],[.64,1.06],[.6,1.07],[.3,1.07],[0,1.07]]),fan:spline([[.4,.2],[.41,.24],[.37,.33],[.24,.4],[.1,.43],[0,.43]])}
BLOOM.fanS=BLOOM.fan

/* glyphs: 1-12 in Gujarati for the dial, and what each becomes on the calculator */
const GU=[...'૧૨૩૪૫૬૭૮૯'].concat('૧૦','૧૧','૧૨'),LA=['1','2','3','4','5','6','7','8','9','0','C','+'];export const KEYS=LA
let glyph;const quads=[]
function atlas(){const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1024;c.height=512;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic'
  ;[...GU,...LA].forEach((s,i)=>{const cx=(i%8+.5)*128,cy=(Math.floor(i/8)+.5)*128+(i<12?26:32);x.font=`${i<12?s.length>1?74:92:92}px Shrikhand`;x.fillText(s,cx,cy);const g=new T.PlaneGeometry(1,1),u=g.attributes.uv,X=i%8/8,Y=1-(Math.floor(i/8)+1)/4;for(let k=0;k<4;k++)u.setXY(k,X+u.getX(k)/8,Y+u.getY(k)/4);quads.push(g)})
  glyph=new T.CanvasTexture(c);glyph.anisotropy=8}
function rounded(w,h,r,d,b){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:5})}

/* gears with real tooth counts */
function gear(N,m,th,sp){const s=new T.Shape(),r=N*m/2,ro=r+m*.92,ri=r-m*1.15,p=TAU/N;for(let i=0;i<N;i++){[[ri,-.31],[r,-.225],[ro,-.1],[ro,.1],[r,.225],[ri,.31]].forEach(([R,f],k)=>{const a=(i+f)*p,X=Math.cos(a)*R,Y=Math.sin(a)*R;i||k?s.lineTo(X,Y):s.moveTo(X,Y)})}
  if(sp){const a0=r*.3,a1=ri*.84;for(let i=0;i<sp;i++){const h=new T.Path(),a=i/sp*TAU,b=(i+1)/sp*TAU,g1=.035/a1,g0=.035/a0;h.absarc(0,0,a1,a+g1,b-g1,false);h.absarc(0,0,a0,b-g0,a+g0,true);h.closePath();s.holes.push(h)}}
  return new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0035,bevelSegments:1,curveSegments:14}).translate(0,0,-th/2)}
const F3=PI*.8,FI=-PI*.2,mesh=(a,na,nb,f)=>f+PI+PI/nb-(a-f)*na/nb
export function movement(){
  const G=new T.Group(),met=(c,r=.28)=>new T.MeshStandardMaterial({color:c,metalness:1,roughness:r}),brass=met('#f0bb55'),steel=met('#dfe8ec',.22),cop=met('#ee8a55'),red=new T.MeshStandardMaterial({color:'#b23421',roughness:.3,metalness:.15}),ruby=new T.MeshStandardMaterial({color:'#d5123c',roughness:.1,emissive:'#5a0010'})
  const m1=1/68,m2=1/72,m3=1/48,m4=1/50,D=.5,mk=(geo,mat,x,y,layer)=>{const o=new T.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;o.position.set(x,y,0);o.layer=layer;G.add(o);return o}
  const p3=[Math.cos(F3)*D,Math.sin(F3)*D],pi=[Math.cos(FI)*D,Math.sin(FI)*D]
  const w={s:mk(gear(8,m1,.07),steel,0,0,0),t:mk(gear(60,m1,.045,5),cop,...p3,0),tp:mk(gear(8,m2,.07),steel,...p3,1),c:mk(gear(64,m2,.045,6),brass,0,0,1),cp:mk(gear(12,m3,.07),steel,0,0,2),i:mk(gear(36,m3,.045,4),steel,...pi,2),ip:mk(gear(10,m4,.07),brass,...pi,3),h:mk(gear(40,m4,.05,5),red,0,0,3)}
  const rod=(x,y,r,mat)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,1,16).rotateX(PI/2).translate(0,0,.5),mat);o.position.set(x,y,0);o.castShadow=true;G.add(o);return o},rods=[rod(0,0,.022,steel),rod(...p3,.02,steel),rod(...pi,.02,steel)]
  const jew=[[0,0],p3,pi].map(([x,y])=>{const o=new T.Mesh(new T.TorusGeometry(.055,.02,10,24),ruby);o.position.set(x,y,.0);G.add(o);const b=new T.Mesh(new T.CylinderGeometry(.1,.1,.02,28).rotateX(PI/2),brass);b.position.set(x,y,-.01);G.add(b);return o})
  // back plate with turned circles
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#8a8a8a';x.fillRect(0,0,512,512);for(let j=0;j<17;j++)for(let i=0;i<17;i++){const X=i*32+(j%2)*16,Y=j*31,g=x.createConicGradient(i+j,X,Y);for(let k=0;k<=8;k++)g.addColorStop(k/8,k%2?'#a8a8a8':'#5c5c5c');x.fillStyle=g;x.beginPath();x.arc(X,Y,21,0,TAU);x.fill()}
  const t=new T.CanvasTexture(c);t.anisotropy=4;const pl=new T.Mesh(new T.CircleGeometry(1.3,72),new T.MeshStandardMaterial({color:'#2f6a5c',metalness:.85,roughness:.75,roughnessMap:t,bumpMap:t,bumpScale:.6}));pl.position.z=-.03;pl.receiveShadow=true;G.add(pl)
  for(let i=0;i<5;i++){const a=i/5*TAU+.95,o=new T.Mesh(new T.CylinderGeometry(.05,.05,.05,20).rotateX(PI/2),steel);o.position.set(Math.cos(a)*1.06,Math.sin(a)*1.06,0);o.castShadow=true;G.add(o);const s=new T.Mesh(new T.BoxGeometry(.08,.014,.01),new T.MeshStandardMaterial({color:'#16302a'}));s.position.set(Math.cos(a)*1.06,Math.sin(a)*1.06,.026);s.rotation.z=a*3;G.add(s)}
  G.turn=(sec,open)=>{const s=PI/2-sec/60*TAU,t=mesh(s,8,60,F3),c=mesh(t,8,64,F3+PI),i=mesh(c,12,36,FI),h=mesh(i,10,40,FI+PI);w.s.rotation.z=s;w.t.rotation.z=w.tp.rotation.z=t;w.c.rotation.z=w.cp.rotation.z=c;w.i.rotation.z=w.ip.rotation.z=i;w.h.rotation.z=h
    const st=lerp(.045,.17,open);for(const k in w)w[k].position.z=.035+w[k].layer*st;rods[0].scale.z=.3+st*4;rods[1].scale.z=.08+st*1.2;rods[2].scale.z=.08+st*3.2}
  return G}

let shared
function mats(){if(shared)return shared;atlas();const std=(c,r,m=0,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x})
  const c=document.createElement('canvas');c.width=256;c.height=64;let x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,256,64);for(let i=0;i<70;i++){x.strokeStyle=`rgba(60,30,20,${.05+Math.random()*.2})`;x.lineWidth=.5+Math.random()*2;const y=Math.random()*64;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(80,y+6*Math.random(),170,y-8*Math.random(),256,y+3);x.stroke()}
  const tk=document.createElement('canvas');tk.width=tk.height=1024;x=tk.getContext('2d');x.translate(512,512);x.fillStyle='#3a1f14';for(let i=0;i<60;i++){x.save();x.rotate(i*TAU/60);const b=i%5==0;x.beginPath();if(b)x.arc(0,-458,9,0,TAU);else x.rect(-1.8,-466,3.6,16);x.fill();x.restore()}
  const tt=new T.CanvasTexture(tk);tt.anisotropy=8
  return shared={brass:std('#c8973a',.24,1),teak:std('#4a2415',.45),dark:std('#16302a',.5),back:std('#a5301c',.35,0,{side:T.DoubleSide}),cream:std('#fff0d2',.3),steel:std('#d5dadd',.2,1),key:std('#fff0d2',.42),keyR:std('#c03a22',.38),ink:std('#3a1f14',.6,0,{alphaMap:null,map:glyph,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),ticks:std('#ffffff',.6,0,{map:tt,transparent:true,depthWrite:false}),
   glass:std('#eafff6',.06,0,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,envMapIntensity:3}),dome:std('#ffffff',.04,0,{transparent:true,opacity:.07,depthWrite:false,envMapIntensity:3}),lid:std('#16302a',.35)}}

export function makeBody(main){
  const m=mats(),G=new T.Group(),faceM=m.cream.clone(),hm=[m.teak.clone(),m.teak.clone(),new T.MeshStandardMaterial({color:'#b8301b',roughness:.4})]
  const rim=sweep(9,m.brass),face=sweep(7,faceM),back=sweep(3,m.back),bloom=sweep(NB,m.cream);G.add(rim,face,back,bloom)
  const ticks=new T.Mesh(new T.CircleGeometry(1.5,64),m.ticks);ticks.position.z=.204;ticks.receiveShadow=true;G.add(ticks)
  const dome=new T.Mesh(new T.SphereGeometry(3.2,48,12,0,TAU,0,.44).rotateX(PI/2).translate(0,0,-2.72),m.dome);G.add(dome)
  const hands=[0,1,2].map(i=>{const h=loft(hm[i]);G.add(h);return h})
  const pin=new T.Mesh(new T.SphereGeometry(.075,20,14),m.brass);pin.position.z=.4;pin.castShadow=true;G.add(pin)
  const capG=rounded(.36,.33,.08,.1,.02),toks=GU.map((_,i)=>{const g=new T.Group(),cp=new T.Mesh(capG,i>9?m.keyR:m.key),q=new T.Mesh(quads[i],m.ink);cp.castShadow=true;q.receiveShadow=true;g.add(cp,q);G.add(g);g.cp=cp;g.q=q;g.press=0;return g})
  const eq=new T.Mesh(rounded(.36,1.76,.08,.1,.02),m.keyR);eq.castShadow=true;G.add(eq)
  /* mixer jar */
  const jar=new T.Group();G.add(jar);const gl=sweep(8,m.glass);gl.castShadow=false;gl.build([[.5,1.1],[.54,1.16],[.62,1.5],[.72,2.1],[.8,2.72],[.82,2.76],[.79,2.78],[.76,2.72]]);jar.add(gl)
  const lid=sweep(9,m.lid);lid.build([[.85,2.7],[.87,2.74],[.86,2.86],[.78,2.92],[.4,2.95],[.36,2.98],[.35,3.14],[.3,3.18],[0,3.18]]);jar.add(lid)
  const jh=loft(m.lid),jp=smp(u=>{const p=arc([.74,2.55],[1.45,2.75],[1.35,1.35],[.62,1.45],u);return[p[0],0,p[1],.1*cap(u),.06*cap(u)]});jh.build(jp,jp,0);jar.add(jh);const col=new T.Mesh(new T.CylinderGeometry(.58,.62,.12,40).rotateX(PI/2).translate(0,0,1.1),m.brass);col.castShadow=true;jar.add(col)
  const juiceM=new T.MeshStandardMaterial({color:'#ffffff',roughness:.35,vertexColors:true}),juice=sweep(16,juiceM);{const n=juice.geometry.attributes.position.count,c=new Float32Array(n*3),k=C();for(let i=0;i<n;i++){const j=i%M/M*TAU,r=Math.floor(i/M);const v=Math.sin(j*3+r*.75)*.5+Math.sin(j*7-r*1.1)*.3;k.set('#5f9427').offsetHSL(v*.025,0,v*.075);c.set([k.r,k.g,k.b],i*3)}juice.geometry.setAttribute('color',new T.BufferAttribute(c,3))}jar.add(juice)
  const knob=new T.Mesh(new T.CylinderGeometry(.17,.2,.12,28),m.brass);knob.position.set(0,-.88,.75);knob.rotation.x=-.53;knob.castShadow=true;jar.add(knob)
  /* heater front and feet */
  const grille=new T.Group();G.add(grille);{const bar=new T.CylinderGeometry(.013,.013,1.98,8),im=new T.InstancedMesh(bar,m.steel,25),M4=new T.Matrix4();for(let i=0;i<25;i++)im.setMatrixAt(i,M4.makeTranslation(-1.74+i*.145,0,.6));im.castShadow=true;grille.add(im);for(const y of[-.66,.66]){const h=new T.Mesh(new T.CylinderGeometry(.016,.016,3.6,8).rotateZ(PI/2),m.steel);h.position.set(0,y,.6);grille.add(h)}for(const x of[-1.25,1.25]){const f=new T.Mesh(rounded(.5,.16,.05,.9,.02),m.dark);f.position.set(x,-1.13,-.25);f.castShadow=true;grille.add(f)}}
  /* calculator display */
  const lc=document.createElement('canvas');lc.width=512;lc.height=128;const lx=lc.getContext('2d'),lt=new T.CanvasTexture(lc);lt.colorSpace=T.SRGBColorSpace;const lcd=new T.Mesh(new T.PlaneGeometry(1.86,.62),new T.MeshStandardMaterial({map:lt,roughness:.25,emissive:'#ffffff',emissiveMap:lt,emissiveIntensity:.25}));lcd.position.set(0,1.02,.215);G.add(lcd)
  G.say=t=>{lx.fillStyle='#a9c2a0';lx.fillRect(0,0,512,128);lx.fillStyle='#1c2f22';lx.textAlign='right';lx.textBaseline='middle';let f=88;do{lx.font=`${f}px Shrikhand`;f-=4}while(lx.measureText(t).width>470&&f>20);lx.fillText(t,488,70);lt.needsUpdate=true};G.say('24×60=1440')
  /* fan rod */
  const rod=new T.Group();G.add(rod);const r1=new T.Mesh(new T.CylinderGeometry(.045,.045,1.4,16).rotateX(PI/2).translate(0,0,-.7),m.brass),r2=new T.Mesh(new T.CylinderGeometry(.24,.13,.2,32).rotateX(PI/2).translate(0,0,-.98),m.cream);r1.castShadow=r2.castShadow=true;rod.add(r1,r2)
  const mv=main?movement():null;if(mv)G.add(mv)
  const cream=C('#fff0d2'),chrome=C('#8d7d72'),teak=C('#4a2415'),red=C('#b8301b'),steelC=C('#c8ced2'),hot=C('#ff5210'),dark=C('#2b1a14'),yes=C('#fff0d2')
  let last=''
  G.toks=toks;G.hands=hands;G.eq=eq;G.mv=mv
  /* k: what it is becoming, w: how far, ang: clock angles, o: {hole,open,whirl,glow,sec} */
  G.pose=(k,w,ang,ref,o)=>{const S=KINDS[k=='fanS'?'fan':k]||KINDS.calc,on=w>.0005,e=ease(w),L=k=='kettle'||k=='mixer'||k[0]=='f',hole=o.hole||0,turn=k=='calc'||k=='heater',sh=on?ease(turn?seg(w,.44,.6):seg(w,.24,.55)):0,ha=on?ease(turn?seg(w,.46,.62):seg(w,.34,.92)):0,key=k+w.toFixed(4)+hole.toFixed(4)
    if(key!=last){last=key;const ex=lerp(0,S.ex,e),ey=lerp(0,S.ey,e),rc=lerp(1.5,S.rc,e),dz=k=='kettle'||k=='mixer'?lerp(1,.62,e):1
      rim.build([[rc-.06,0],[rc-.01,.02],[rc,.08],[rc,.24],[rc-.02,.31],[rc-.06,.34],[rc-.1,.33],[rc-.135,.28],[rc-.14,.19]].map(p=>[p[0],p[1]*dz]),ex,ey)
      back.build([[rc-.05,0],[rc-.4,.0],[0,.0,0]],ex,ey)
      const rf=rc-.13;face.visible=!(L&&on);face.build([...Array(7)].map((_,i)=>{if(i==6)return[(rf+.0)*hole*.97,hole>.01?.1:.2,hole];const f=lerp(1,hole,i/5);return[rf*f,.2,f]}),ex,ey)
      bloom.visible=L&&on;if(bloom.visible){const a=flat(1.37),b=BLOOM[k];bloom.build(a.map((p,i)=>[lerp(p[0],b[i][0],e),lerp(p[1],b[i][1],ease(seg(w,.27,1))),1,b[i][3]]),0,0,k=='kettle'?.34*e:0)}
      hands.forEach((h,i)=>h.build(HAND[i],on?APP[k][i]:HAND[i],sh))
      const tw=1-(turn?seg(w,.44,.54):seg(w,.05,.24));ticks.visible=dome.visible=tw>0;ticks.scale.setScalar(on?.001+tw*Math.min(1,(rc+Math.min(ex,ey)-.13)/1.37):1);dome.scale.set(1,1,.6+.4*tw);dome.visible=tw==1&&hole<.01;m.ticks.opacity=1
      jar.visible=k=='mixer'&&w>.35;jar.scale.set(1,1,Math.max(.01,ease(seg(w,.35,.95))))
      rod.visible=k[0]=='f'&&w>.3;rod.scale.z=Math.max(.01,seg(w,.3,.9))*(o.rod||1)
      grille.visible=k=='heater'&&w>.5;grille.scale.setScalar(Math.max(.01,ease(seg(w,.5,1))));lcd.visible=k=='calc'&&w>.45;lcd.scale.set(1,Math.max(.01,ease(seg(w,.45,.9))),1);eq.visible=k=='calc'&&w>.4;eq.position.set(.81,-.53,.2);eq.scale.set(1,ease(seg(w,.4,.95))+.001,1)
      pin.visible=!(k=='heater'||k=='calc')||w<.3;pin.position.z=L&&on?lerp(.4,k=='kettle'?2.57:k=='mixer'?1.42:.44,e):.4;pin.scale.setScalar(k[0]=='f'?lerp(1,1.6,e):1)
      faceM.color.lerpColors(cream,k=='heater'?chrome:cream,e);faceM.metalness=k=='heater'?e*.96:0;faceM.roughness=k=='heater'?lerp(.3,.46,e):.3
      hm[2].color.lerpColors(red,k[0]=='f'?teak:k=='mixer'?steelC:red,sh);for(const i of[0,1]){hm[i].color.lerpColors(teak,k=='mixer'?steelC:k=='heater'?dark:k=='calc'?yes:teak,sh)}for(const x of hm){x.metalness=k=='mixer'?sh:0;x.roughness=lerp(.42,k=='mixer'?.2:.42,sh)}if(k=='heater')hm[2].color.lerpColors(red,dark,sh)
    }
    faceM.emissive.copy(hot);faceM.emissiveIntensity=(k=='heater'?o.glow||0:0)*.05
    G.sh=sh;hands.forEach((h,i)=>{const r=PI/2-ang[i];let a=r;if(on){const r0=REST[k][i]+(k[0]=='f'||k=='mixer'?o.whirl||0:0),c=PI/2-ref[i];a=lerp(r,r0+TAU*Math.round((c-REST[k][i])/TAU),ha)}h.rotation.z=a;h.position.z=(o.open||0)*(.42+i*.09);h.visible=!(k=='kettle'&&i==2&&w>.6);const g=(o.glow||0)*(k=='heater'?1:0);hm[i].emissive.copy(hot);hm[i].emissiveIntensity=g*1.35})
    if(on||!o.open)pin.position.z=pin.position.z;if(!on)pin.position.z=.4+(o.open||0)*.62
    toks.forEach((t,i)=>{const a=PI/2-(i+1)*TAU/12;let x=Math.cos(a)*1.115,y=Math.sin(a)*1.115,z=.207,s=.4,ry=0,cs=0,lat=0
      if(on){const u=ease(k=='calc'?seg(w,.44+i*.012,.8+i*.015):seg(w,.12+i*.01,.75+i*.02));if(k=='calc'){const r=i<9?Math.floor(i/3):3,c=i<9?i%3:[1,0,2][i-9];x=lerp(x,-.81+c*.54,u);y=lerp(y,i<9?-.76+r*.46:-1.22,u);z=lerp(z,.2,u)+Math.sin(u*PI)*.9-t.press*.05;s=lerp(.4,.27,u);ry=u*TAU;cs=ease(seg(u,.5,.9));lat=u>.5}
        else if(k=='mixer'){const f=(o.whirl||0)*.9+i*TAU/12,R=.36+.17*Math.sin(i*2.4);x=lerp(x,Math.cos(f)*R,u);y=lerp(y,Math.sin(f)*R,u);z=lerp(z,1.95+.45*Math.sin(i*1.9+(o.whirl||0)*.21),u)+Math.sin(u*PI)*1.6;s=lerp(.4,.27,u)}
        else s*=1-(k=='heater'?seg(w,.44,.56):seg(w,.02+i*.004,.18+i*.005))}
      t.visible=s>.01;t.position.set(x,y,z);t.rotation.set(k=='mixer'&&on?w*PI/2:0,k=='mixer'&&on?w*(i+(o.whirl||0)*.3):ry,0);if(k=='mixer'&&on)t.rotation.set(w*PI/2,(i+(o.whirl||0)*.3)*w,0,'ZYX');t.cp.visible=cs>.01;t.cp.scale.set(cs||1,cs||1,Math.max(.01,cs));t.q.scale.setScalar(s);t.q.position.z=cs*.124;t.q.geometry=quads[lat?i+12:i]})
    if(jar.visible){const b=o.boil||0,rows=16;if(juice._b!==b){juice._b=b;const lv=1.5+.35*b;juice.build([...Array(rows)].map((_,i)=>{if(i<4){const z=lerp(1.12,lv,i/3);return[lerp(.49,.73,(z-1.1)/1.65),z]}const r=1-(i-4)/(rows-5);return[lerp(.49,.73,(lv-1.1)/1.65)*r,lv-b*.42*(1-r)**1.4+.0]}))}juice.rotation.z=(o.whirl||0)*.5;knob.rotation.y=b*2}
    eq.position.z=.2-(eq.press||0)*.05
    if(mv){mv.visible=hole>.01||o.warm;if(mv.visible){mv.turn(o.sec,o.open||0);mv.position.z=.05}back.visible=!(hole>.01)}
  }
  return G}
