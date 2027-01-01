import * as T from 'three'
import {makeBody,KINDS,KEYS} from './clock.js'

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],root=document.documentElement
const PI=Math.PI,TAU=PI*2,rad=PI/180,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t),mod=(a,n)=>((a%n)+n)%n,col=h=>new T.Color(h)
const localHour=()=>{const d=new Date;return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600}
const say=h=>{const m=Math.floor(mod(h,24)*60+1e-4)%1440,H=Math.floor(m/60);return`${H%12||12}:${String(m%60).padStart(2,'0')}`},sayFull=h=>say(h)+(mod(h,24)<12?' am':' pm')

/* still version: the same clock as a drawing you can set */
let still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]still/.test(location.search)
const paper=h=>{$('#hh').setAttribute('transform',`rotate(${h*30})`);$('#mh').setAttribute('transform',`rotate(${h*360})`);$('#now').textContent=say(h);const p=$('#pad');p.setAttribute('aria-valuenow',Math.floor(mod(h,24)*60));p.setAttribute('aria-valuetext',sayFull(h))}
paper(0);$('#mine').onclick=()=>paper(localHour())

let gl;if(!still)try{gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:false,depth:false,powerPreference:'high-performance'})}catch(e){}
if(gl)$$('section').forEach(q=>q.style.setProperty('--h',q.dataset.h)),root.classList.add('live'),Promise.race([Promise.all([document.fonts.load('90px Shrikhand','12:0'),document.fonts.load('90px Shrikhand','૧૨')]),new Promise(r=>setTimeout(r,2500))]).then(start)

function start(){
const coarse=matchMedia('(pointer: coarse)').matches,small=coarse||innerWidth<700
let dpr=Math.min(devicePixelRatio,coarse?1.6:1.5)
/* Draw into our own multisampled buffer and copy it across: the browser's built-in one drops draws on some NVIDIA + OpenGL setups. */
const buf=new T.WebGLRenderTarget(4,4,{samples:4,colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8'});buf.isXRRenderTarget=true // = tone map and encode as if this were the screen
const cp=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:buf.texture}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 q;void main(){vec2 p=q-.5;gl_FragColor=vec4(texture2D(t,q).rgb*(1.-dot(p,p)*.28)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/140.,1.);}'})),cpS=new T.Scene();cp.frustumCulled=false;cpS.add(cp)
const draw=()=>{gl.setRenderTarget(buf);gl.render(scene,cam);gl.setRenderTarget(null);gl.render(cpS,cam)}
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,90);let w=1,h=1,portrait=false,squat=false
scene.background=col('#0e2b26')
{const s=new T.Scene(),q=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:col(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 s.background=col('#59685f');for(const[x,y]of[[-1.25,0],[1.25,0],[-1.25,2.6],[1.25,2.6]])q('#fff6e6',9,-6+x*.8,4+y,6-x*.6,2.1,2.3);q('#a5321f',.9,0,-9,1,18,18);q('#dff2e6',2.2,8,3,3,3,9);q('#ffe2b8',3,2,9,2,8,3);q('#0e2b26',.6,0,1,12,7,9)
 const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.02).texture;pm.dispose()}

/* light: the sun through one arched window, all day; then the moon through the same one */
const win=document.createElement('canvas');{win.width=win.height=1024;const x=win.getContext('2d'),dim='#6a7274';x.fillStyle=dim;x.fillRect(0,0,1024,1024);x.filter='blur(3px)'
 const a=(X,W,top)=>{x.fillStyle='#fff';x.beginPath();x.moveTo(X,850);x.lineTo(X,top+W/2);x.bezierCurveTo(X,top+W*.12,X+W*.36,top+W*.1,X+W/2,top-W*.08);x.bezierCurveTo(X+W*.64,top+W*.1,X+W,top+W*.12,X+W,top+W/2);x.lineTo(X+W,850);x.fill();x.save();x.clip();x.strokeStyle=dim;x.lineWidth=11;const jy=top+W*.95;for(let j=0;j<9;j++)for(let i=-1;i<8;i++){x.beginPath();x.arc(X+i*W/5+(j%2)*W/10,jy-j*W/9.5,W/10,0,TAU);x.stroke()}x.lineWidth=20;for(const y of[jy+12,jy+(850-jy)*.52]){x.beginPath();x.moveTo(X,y);x.lineTo(X+W,y);x.stroke()}x.beginPath();x.moveTo(X+W/2,jy);x.lineTo(X+W/2,850);x.stroke();x.restore()}
 a(132,220,300);a(384,256,170);a(672,220,300)}
const wt=new T.CanvasTexture(win);wt.colorSpace=T.SRGBColorSpace
const sun=new T.SpotLight('#fff',5,0,.36,.25,0);sun.map=wt;sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;sun.shadow.radius=2.2;sun.shadow.camera.near=6;sun.shadow.camera.far=50;scene.add(sun,sun.target)
const sky=new T.HemisphereLight('#fff','#a5321f',1),glow=new T.PointLight('#ff7426',0,14,1.6);scene.add(sky,glow)
const twig=new T.Group();{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(.34,.4,0,1.25);s.quadraticCurveTo(-.34,.4,0,0);const g=new T.ShapeGeometry(s,6),m=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}),im=new T.InstancedMesh(g,m,26),M=new T.Matrix4(),q=new T.Quaternion();for(let i=0;i<26;i++){const t=i/26;im.setMatrixAt(i,M.compose(new T.Vector3(2.9-t*3.6,2.9-t*t*2.1+Math.sin(i*2)*.12,0),q.setFromEuler(new T.Euler(0,(i%3-1)*.7,(i%2?-1.2:-2.6)+Math.sin(i*5)*.5)),new T.Vector3().setScalar(.62+.25*Math.sin(i*3))))}im.castShadow=true;im.frustumCulled=false;twig.add(im)}scene.add(twig)
const L=[ // hour, az, el, colour, power, sky, ground, sky power, reflections, exposure
 [0,26,34,'#86a8ff',1.5,'#4a63ab','#2a1a2a',.62,.16],[4.5,40,20,'#86a8ff',1.1,'#4c5f9f','#2a1a26',.6,.16],[4.85,-62,8,'#ff8a5e',0,'#7f7fae','#4a2430',.7,.22],[5.6,-54,14,'#ffb9a0',6.4,'#c9bfe0','#8a4640',1.3,.42],[7,-44,23,'#ffd2a2',5.8,'#cfd2cf','#8a4030',1.25,.5],[10,-27,36,'#fff0d2',6.2,'#dff0ea','#8a4030',1.4,.6],[13,-12,46,'#fff8ea',6.6,'#e6f4ee','#8a4030',1.45,.62],[15.5,20,38,'#ffeec4',6.6,'#eef0da','#8a4030',1.4,.6],[17.6,44,20,'#ffb978',6.4,'#ead2c4','#8a3a2a',1.25,.5],[18.6,54,13,'#ff8f5c',5,'#c9a6c0','#6a2c2c',.95,.36],[19.4,62,7,'#ff5a3a',0,'#6a6ea8','#3a2030',.72,.22],[19.6,-34,30,'#86a8ff',0,'#5a70b4','#2a1a2a',.7,.2],[20,-32,31,'#86a8ff',1.2,'#4a63ab','#2a1a2a',.62,.18],[21,-26,34,'#86a8ff',1.3,'#4a63ab','#2a1a2a',.6,.16],[24,26,34,'#86a8ff',1.5,'#4a63ab','#2a1a2a',.62,.16]].map(a=>[a[0],a[1],a[2],col(a[3]),a[4],col(a[5]),col(a[6]),a[7],a[8]])
let gearLit=0
function light(hr,time){const H=mod(hr,24);let i=0;while(i<L.length-2&&H>=L[i+1][0])i++;const a=L[i],b=L[i+1],t=seg(H,a[0],b[0]),az=lerp(a[1],b[1],t)*rad,el=lerp(a[2],b[2],t)*rad,D=26
 sun.target.position.set(-Math.sin(az)*(portrait?.8:1.9),portrait?.4:.1,.3);sun.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(D).add(sun.target.position)
 sun.color.lerpColors(a[3],b[3],t);sun.intensity=lerp(a[4],b[4],t);sky.color.lerpColors(a[5],b[5],t);sky.groundColor.lerpColors(a[6],b[6],t);sky.intensity=lerp(a[7],b[7],t)*1.05;scene.environmentIntensity=lerp(a[8],b[8],t)+gearLit*1.1;ceil.material.emissiveIntensity=sun.intensity*.075
 paint.emissiveIntensity=dotM.emissiveIntensity=.32*(1-clamp(sun.intensity/3.5));twig.position.lerpVectors(sun.target.position,sun.position,.3);twig.lookAt(sun.position);twig.scale.setScalar(1.05);twig.children[0].rotation.z=Math.sin(time*.7)*.035+Math.sin(time*1.9)*.012}

/* the room: mint limewash, red oxide, painted by hand */
const noise=(S,f)=>{const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),I=x.createImageData(S,S),g={},r=(i,j,o)=>{const k=i+j*97+o*9973;return g[k]??(g[k]=Math.random())},n=(u,v,p,o)=>{u*=p;v*=p;const i=Math.floor(u),j=Math.floor(v),a=ease(u-i),b=ease(v-j);return lerp(lerp(r(i%p,j%p,o),r((i+1)%p,j%p,o),a),lerp(r(i%p,(j+1)%p,o),r((i+1)%p,(j+1)%p,o),a),b)};for(let j=0;j<S;j++)for(let i=0;i<S;i++){const v=f((p,o,sx=1)=>n(i/S,j/S,p,o))*255,k=(j*S+i)*4;I.data[k]=I.data[k+1]=I.data[k+2]=v;I.data[k+3]=255}x.putImageData(I,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const lime=noise(256,n=>.8+.2*(n(4,1)*.45+n(11,2)*.3+n(37,3)*.25)),bump=noise(256,n=>n(6,4)*.4+n(19,5)*.35+n(61,6)*.25)
lime.repeat.set(4,2);bump.repeat.set(7,3.5)
const ROOM=new T.Group();scene.add(ROOM);const flatM=(c,r,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,...x}),box=(sx,sy,sz,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.receiveShadow=true;ROOM.add(o);return o}
const wallM=flatM('#93cdb4',.95,{map:lime,bumpMap:bump,bumpScale:1.6}),redM=flatM('#a5301c',.42,{map:lime,bumpMap:bump,bumpScale:.5}),TOP=4.5,DADO=-2.2
const wall=new T.Mesh(new T.PlaneGeometry(44,22),wallM);wall.position.set(0,TOP+.2-11,0);wall.receiveShadow=true;ROOM.add(wall)
const dado=box(44,4,.08,redM,0,DADO-2,0),line=box(44,.07,.1,flatM('#fff0d2',.6),0,DADO+.035,0),floor=new T.Mesh(new T.PlaneGeometry(44,30).rotateX(-PI/2),flatM('#8f2a19',.3,{map:lime}));floor.position.set(0,-5.6,15);floor.receiveShadow=true;ROOM.add(floor)
const ceil=new T.Mesh(new T.PlaneGeometry(44,16).rotateX(PI/2),flatM('#e4eee2',.95,{emissive:'#8fb8a4',emissiveIntensity:0}));ceil.position.set(0,TOP,8);ceil.receiveShadow=true;ROOM.add(ceil);const c1=box(44,.18,.34,flatM('#eef4e8',.8),0,TOP-.09,.17),c2=box(44,.1,.16,flatM('#eef4e8',.8),0,TOP-.24,.08);c1.castShadow=c2.castShadow=true
const SH=-1.78,shelf=new T.Group(),slab=new T.Mesh(new T.BoxGeometry(1,.17,2.4).translate(0,-.085,1.2),flatM('#4e5f56',.22,{map:lime}));slab.castShadow=slab.receiveShadow=true;shelf.add(slab);shelf.position.y=SH;scene.add(shelf)

/* the time, painted on the wall */
const da=document.createElement('canvas');{da.width=2048;da.height=1024;const x=da.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.font='500px Shrikhand';for(let i=0;i<10;i++)x.fillText(i,(i%5+.5)*409.6-6,Math.floor(i/5)*512+430);x.globalCompositeOperation='destination-out';for(let i=0;i<1500;i++){x.globalAlpha=.05+Math.random()*.13;const X=Math.random()*2048,Y=Math.random()*1024;x.lineWidth=.6+Math.random()*1.6;x.beginPath();x.moveTo(X,Y);x.lineTo(X+40+Math.random()*120,Y-6-Math.random()*16);x.stroke()}}
const dt_=new T.CanvasTexture(da);dt_.anisotropy=8;dt_.generateMipmaps=true
const paint=flatM('#b5301a',.75,{emissive:'#ff3a1c',map:dt_,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),dotM=flatM('#b5301a',.75,{emissive:'#ff3a1c',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
const DIG=new T.Group();DIG.position.z=.012;scene.add(DIG);const digs=[0,1,2,3].map(()=>{const o=new T.Mesh(new T.PlaneGeometry(.8,1),paint);o.receiveShadow=true;o.v=-1;DIG.add(o);return o}),dots=[-.12,.17].map(y=>{const o=new T.Mesh(new T.CircleGeometry(.075,24),dotM);o.position.y=y;o.receiveShadow=true;DIG.add(o);return o})
const setDig=(o,v)=>{if(o.v==v)return;o.v=v;const u=o.geometry.attributes.uv,X=v%5/5,Y=1-(Math.floor(v/5)+1)/2;[[0,1],[1,1],[0,0],[1,0]].forEach(([a,b],k)=>u.setXY(k,X+a/5,Y+b/2));u.needsUpdate=true}

/* the clock, and later the whole family */
const B=makeBody(true);scene.add(B)
const FAM=[['kettle',-1],['calc',-.4],['heater',.4],['mixer',1],['fan',0]].map(([k,x])=>{const b=makeBody(false);b.k=k;b.x=x;b.visible=false;b.wh=0;b.v=0;scene.add(b);return b})
/* steam */
const pc=document.createElement('canvas');pc.width=pc.height=128;{const x=pc.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
const pt=new T.CanvasTexture(pc),puffs=[...Array(18)].map((_,i)=>{const o=new T.Sprite(new T.SpriteMaterial({map:pt,transparent:true,depthWrite:false,opacity:0}));o.i=i;scene.add(o);return o})
function steam(time,x,y,z,k,sc){puffs.forEach(o=>{const p=(time*.22+o.i/18)%1;o.visible=k>.01;if(!o.visible)return;const s=(.3+p*1.5)*sc;o.position.set(x+(.12+p*.5+Math.sin(p*5+time*.6+o.i)*.16*p)*sc,y+p*2.5*sc,z);o.scale.set(s,s*1.15,1);o.material.opacity=k*.6*Math.sin(p*PI)**.8;o.material.rotation=o.i+p;o.material.color.copy(sun.color).lerp(one,.55)})}
const one=col('#fff')

/* scroll position -> hour of the day */
const HR=[[0,5.55],[.62,5.9],[1,6.35],[1.35,6.9],[1.8,7.2],[2.02,8.9],[2.28,10.12],[2.84,10.22],[3.04,11.4],[3.35,12.9],[3.8,13.2],[4.05,14.4],[4.35,15.4],[4.8,15.75],[5.05,17],[5.35,17.95],[5.8,18.3],[6.05,19.7],[6.35,21.1],[6.8,21.5],[7.04,23],[7.3,24],[7.84,24],[8.5,30],[9,30.1]]
const hourAt=v=>{let i=0;while(i<HR.length-2&&v>=HR[i+1][0])i++;return lerp(HR[i][1],HR[i+1][1],seg(v,HR[i][0],HR[i+1][0]))}
const ORDER=[null,'kettle',null,'mixer','fan','calc','heater',null,null]
/* camera: s, target, az, el, fit w, fit h, shift x, shift y | same for upright phones */
const K=[
 [0,  [0,-.35,0],-9,3,13,7.4,0,0,        [0,-.35,0],-7,3,4.5,9.6,0,.0],
 [.7, [0,-.45,0],7,1,12.8,7.2,0,0,       [0,-.45,0],5,2,4.5,9.6,0,.0],
 [1.32,[0,-.62,.4],17,9,12.6,7.3,0,0,     [0,-.4,.3],12,8,4.7,9.8,0,0],
 [1.8,[0,-.62,.4],27,12,12.8,7.4,0,0,     [0,-.4,.3],20,10,4.8,9.8,0,0],
 [2.02,[0,-.45,.2],8,9,13,7.4,0,0,      [0,-.35,.2],6,8,4.7,9.8,0,0],
 [2.28,[0,0,.4],-30,10,5,3.85,.23,-.015, [0,0,.4],-22,10,3.7,6.6,0,.13],
 [2.84,[0,0,.4],30,14,5,3.85,.23,-.015,  [0,0,.4],22,13,3.7,6.6,0,.13],
 [3.1,[0,-.45,.2],8,9,13,7.4,0,0,      [0,-.35,.2],6,8,4.7,9.8,0,0],
 [3.32,[0,-.62,.4],-12,8,12.8,7.5,0,0,    [0,-.4,.3],-10,8,4.7,9.8,0,0],
 [3.8,[0,-.66,.4],-22,14,12.8,7.6,0,0,    [0,-.4,.3],-18,13,4.8,9.9,0,0],
 [4.32,[0,.42,.8],-9,-13,12.6,9.3,0,0,     [0,1.1,.6],-9,-12,4.9,11,0,0],
 [4.8,[0,.42,.8],9,-16,12.6,9.4,0,0,       [0,1.1,.6],10,-15,4.9,11.2,0,0],
 [5.32,[0,-.4,.4],13,6,12.6,7.4,0,0,      [0,-.4,.3],10,6,4.6,9.8,0,0],
 [5.8,[0,-.4,.4],-10,14,12.6,7.4,0,0,     [0,-.4,.3],-8,12,4.6,9.8,0,0],
 [6.32,[0,-.5,.4],-15,7,13,7.2,0,0,      [0,-.5,.3],-10,7,4.7,9.8,0,0],
 [6.8,[0,-.5,.4],9,4,13,7.2,0,0,         [0,-.5,.3],7,5,4.7,9.8,0,0],
 [7.28,[0,.35,.4],0,2,15.4,9.2,0,0,       [0,.05,.4],0,2,4.9,11.2,0,0],
 [7.86,[0,.35,.4],0,2,15.4,9.2,0,0,       [0,.05,.4],0,2,4.9,11.2,0,0],
 [8.4,[0,-.6,0],-6,3,12.6,7.4,0,0,        [0,-.6,0],-5,3,4.5,9.6,0,.0],
 [9,  [0,-.6,0],4,2,12.6,7.4,0,0,         [0,-.6,0],3,2,4.5,9.6,0,.0]]
const cur={t:new T.Vector3()},mouse={x:0,y:0,sx:0,sy:0}
function aim(v,far=1){let i=0;while(i<K.length-2&&v>=K[i+1][0])i++;const a=K[i],b=K[i+1],t=ease(seg(v,a[0],b[0])),o=portrait?8:1,A=n=>lerp(a[o+n],b[o+n],t),F=Math.tan(cam.fov*rad/2)
 cur.t.set(...[0,1,2].map(n=>lerp(a[o][n],b[o][n],t)));const top=portrait?.02:squat?.03+gearLit*.035:.02,az=(A(1)+mouse.sx*3)*rad,el=(A(2)-mouse.sy*2)*rad,D=Math.max(A(4)/(2*F),A(3)/(2*F*cam.aspect))*(squat?1.04+gearLit*.2:1)*far
 cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(D).add(cur.t);cam.position.y=Math.max(cam.position.y,-5.4);cam.lookAt(cur.t);cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]-=A(5)*2;cam.projectionMatrix.elements[9]+=(top-A(6))*2;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld()}

let s=0,st=0,anchors=[]
const secs=$$('main section'),caps=$$('.cap').map(e=>{const i=secs.indexOf(e.closest('section'));return{e,i,a:+e.dataset.in,b:+e.dataset.out,o:-1}})
const read=()=>{const y=scrollY;let i=0;while(i<anchors.length-2&&y>=anchors[i+1])i++;st=clamp(i+(y-anchors[i])/(anchors[i+1]-anchors[i]),0,secs.length)}
function size(){w=innerWidth;h=$('#gl').clientHeight||innerHeight;const vh=innerHeight;portrait=w/vh<.8;squat=vh<480;cam.aspect=w/h;gl.setPixelRatio(dpr);gl.setSize(w,h,false);buf.setSize(gl.domElement.width,gl.domElement.height)
 anchors=secs.map(q=>q.offsetTop);const e=secs.at(-1);anchors.push(e.offsetTop+Math.max(1,e.offsetHeight-vh));read()}
const go=v=>{const i=Math.min(Math.floor(v),secs.length-1);scrollTo(0,anchors[i]+(anchors[i+1]-anchors[i])*(v-i))}
const show=(q,o)=>{o=clamp(o);if(Math.abs(o-q.o)<.004&&o>0&&o<1||o==q.o)return;q.o=o;q.e.style.opacity=o;q.e.style.visibility=o>.01?'visible':'hidden'}

/* winding it yourself */
const toy={on:false,wind:0,vel:0,drag:false,to:null,run:false,last:0},pad=$('#pad'),hint=$('#hint')
const angAt=e=>{const r=pad.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);toy.drag=true;toy.to=null;toy.run=false;toy.last=angAt(e);toy.vel=0;runB()}
pad.onpointermove=e=>{if(!toy.drag)return;const a=angAt(e);let d=a-toy.last;d-=Math.round(d/TAU)*TAU;toy.last=a;toy.wind+=d/TAU;toy.vel=lerp(toy.vel,d/TAU*60,.35)}
pad.onpointerup=pad.onpointercancel=()=>{toy.drag=false}
pad.onkeydown=e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:60,PageDown:-60}[e.key];if(!d)return;e.preventDefault();toy.run=false;toy.to=Math.round((toy.to??toy.wind)*60+d)/60;runB()}
const runB=()=>{$('#run').textContent=toy.run?'Stop':'Run a day in 24 seconds'}
$('#mine').onclick=()=>{toy.run=false;runB();const d=localHour()-idle/3600-toy.wind;toy.to=toy.wind+d-Math.round(d/24)*24;hint.textContent='This is your time, ticking.'}
$('#run').onclick=()=>{toy.run=!toy.run;toy.to=null;runB()}

/* the calculator works */
let sum={a:null,b:'',f:true},calcOn=false;const v3=new T.Vector3()
const press=k=>{if(k=='C')sum={a:null,b:'',f:false};else if(k=='+'){if(sum.b)sum.a=(sum.a||0)+ +sum.b,sum.b=''}else if(k=='='){const r=(sum.a||0)+ +(sum.b||0);sum={a:null,b:String(r),f:true}}else{if(sum.f)sum.b='';sum.f=false;if(sum.b.length<7)sum.b+=k}B.say((sum.a!=null?sum.a+'+':'')+sum.b||'0')}
const keyAt=(x,y)=>{let best=null,bd=1e9;[...B.toks,B.eq].forEach((t,i)=>{t.getWorldPosition(v3).project(cam);const d=Math.hypot((v3.x*.5+.5)*w-x,((.5-v3.y*.5)*h-y)*(i==12?.28:1));if(d<bd){bd=d;best=i}});B.toks[0].getWorldPosition(v3).project(cam);const a=v3.x;B.toks[1].getWorldPosition(v3).project(cam);return bd<Math.max(20,Math.abs(v3.x-a)*w*.27)?best:null}
addEventListener('click',e=>{if(!calcOn||e.target.closest('a,button'))return;const i=keyAt(e.clientX,e.clientY);if(i==null)return;press(i==12?'=':KEYS[i]);(i==12?B.eq:B.toks[i]).press=1})
addEventListener('pointermove',e=>{mouse.x=e.clientX/w*2-1;mouse.y=e.clientY/h*2-1;if(e.pointerType=='mouse')root.style.cursor=calcOn&&keyAt(e.clientX,e.clientY)!=null?'pointer':''},{passive:true})

let idle=0,t0=0,last=0,spin=0,sv=0,heat=0,hourNow=0,slow=0,nf=0,lastSay='',fz=null
const P0=new T.Vector3(0,0,.02),P1=new T.Vector3(),angs=[0,0,0],refs=[0,0,0],O={}
const angOf=(hr,sec,o)=>{o[0]=hr/12*TAU;o[1]=hr*TAU;o[2]=sec/60*TAU;return o}
const secOf=hr=>clamp(hr,10,10.25)*3600+tick()
const tick=()=>{const f=idle%1;return Math.floor(idle)+1-Math.exp(-f*22)*Math.cos(f*60)}
const place=(k,o)=>{const sc=portrait?.8:1;switch(k){case'kettle':return o.set(portrait?-.25:-.2,SH,1.25);case'mixer':return o.set(0,SH,1.25);case'fan':case'fanS':return o.set(0,portrait?2.75:2.5,portrait?2.2:2.9);case'calc':return o.set(0,SH+1.68,.95);case'heater':return o.set(0,SH+1.24,.95)}return o.copy(P0)}

function frame(now){requestAnimationFrame(frame);if(document.hidden)return last=now
 const over=$('footer').getBoundingClientRect().top<=0;const dt=Math.min(.05,(now-last)/1000||.016);if(over)return last=now
 // step down once if this machine cannot keep up
 if(now-last<200&&nf++>15){slow=lerp(slow,now-last,.04);if(slow>21&&dpr>.8&&(nf>120||slow>34&&nf>40)){dpr=Math.max(.8,dpr*(slow>34?.7:.85));nf=42;slow=16;size()}}last=now;if(!fz)idle+=dt
 s+=(st-s)*(1-Math.exp(-dt*(coarse?14:9)));if(Math.abs(st-s)<.0004)s=st;if(fz)s=st
 mouse.sx=lerp(mouse.sx,coarse?0:mouse.x,1-Math.exp(-dt*4));mouse.sy=lerp(mouse.sy,coarse?0:mouse.y,1-Math.exp(-dt*4))
 step(dt);draw();window.__stat&&__stat.n++}

function step(dt){
 const b=Math.min(8,Math.floor(s)),l=s-b,k=ORDER[b]&&(ORDER[b]=='fan'&&portrait?'fanS':ORDER[b]),W=k?ease(seg(l,.04,.33))*(1-ease(seg(l,.8,.985))):0
 /* wound time */
 const T1=s>7.2&&s<7.9;toy.on=T1;if(T1){if(toy.run)toy.wind+=dt,toy.vel=0;else if(toy.to!=null){toy.wind=lerp(toy.wind,toy.to,1-Math.exp(-dt*4));if(Math.abs(toy.to-toy.wind)<1e-5)toy.to=null}else if(!toy.drag){toy.wind+=toy.vel*dt;toy.vel*=Math.exp(-dt*3.2)}}
 else{toy.run&&(toy.run=false,runB());toy.vel=0;toy.to=null;if(Math.abs(toy.wind)>12)toy.wind-=Math.round(toy.wind/24)*24;toy.wind*=Math.exp(-dt*5)}
 const base=hourAt(s),hr=base+idle/3600+toy.wind;hourNow=hr
 gearLit=ease(seg(s,2.1,2.4))*(1-seg(s,2.8,3));light(hr,idle);aim(s)
 /* hands */
 angOf(hr,secOf(base)+0,angs);const edge=hourAt(b+(l<.55?.18:.9));angOf(edge,secOf(edge),refs)
 const full=W>.995;sv=lerp(sv,full&&k&&(k[0]=='f'||k=='mixer')?(k=='mixer'?17:11):0,1-Math.exp(-dt*(full?1.1:7)));if(W<.001)spin=0;spin+=sv*dt;if(full&&spin>TAU*60)spin-=TAU*60
 heat=lerp(heat,full&&k=='heater'?1:0,1-Math.exp(-dt*(full?1.4:9)))
 const op=ease(seg(s,2.1,2.32))*(1-ease(seg(s,2.82,2.98)));O.hole=.76*ease(seg(op,0,.7));O.open=ease(seg(op,.45,1));O.whirl=spin;O.glow=heat;O.sec=secOf(base);O.boil=clamp(sv/17);O.warm=warming;O.rod=k&&k[0]=='f'?(TOP-(portrait?2.75:2.5))/1.08:1
 const f7=ease(seg(s,6.92,7.22))*(1-ease(seg(s,7.88,8.12)))
 if(k)place(k,P1);const S=k?KINDS[k=='fanS'?'fan':k]:null,sc=k?(portrait&&k!='fanS'&&k!='mixer'?lerp(1,.9,W):1):1
 B.position.copy(P0);B.rotation.set(0,0,0);if(k){B.position.lerp(P1,W);B.position.z+=Math.sin(W*PI)*(S.spin?2.1:1.3);B.rotation.set(S.tilt*W,0,0);if(S.spin)B.rotation.y=S.spin*ease(seg(W,.18,.88))}else if(portrait&&f7){B.position.y=.76*f7;B.position.z=.02}
 B.scale.setScalar(portrait?sc*lerp(1,.79,f7):sc);B.pose(k||'calc',k?W:0,angs,refs,O)
 for(const q of[...B.toks,B.eq])if(q.press)q.press*=Math.exp(-dt*9)
 calcOn=k=='calc'&&W>.95
 /* shelf and family */
 const onS=k&&k[0]!='f'?ease(seg(W,.0,.55)):0,narrow=portrait?4.3:5.2,wide=portrait?4.7:13.4
 shelf.visible=onS>.002||f7>.002;shelf.scale.set(f7>0?lerp(narrow*Math.max(onS,.3),wide,f7):narrow,1,Math.max(.01,f7>0?Math.max(f7*(portrait?.62:.8),onS):onS))
 let gx=0,gy=0,gz=1.6,gi=heat*24,st_=k=='kettle'?seg(W,.96,1):0;if(k=='heater')gy=SH+1.2
 const H=mod(hr,24),near=(a,b)=>ease(seg(H,a-.6,a))*(1-ease(seg(H,b,b+.6)))
 FAM.forEach((m,i)=>{const t=ease(seg(f7,i*.09,.62+i*.09));m.visible=t>.001;if(!m.visible)return;const sz=m.k=='fan'?(portrait?.68:.86):(portrait?m.k=='calc'?.34:m.k=='mixer'?.36:.4:.62),kd=KINDS[m.k]
  m.scale.setScalar(sz*lerp(.3,1,t));const x=m.x*(portrait?1.72:5.35)*(Math.abs(m.x)<1?portrait?1:1.36:1)
  if(m.k=='fan')m.position.set(0,TOP-1.16*sz+(1-t)*3,portrait?1.4:1.9);else m.position.set(x,SH+(m.k=='calc'?1.68:m.k=='heater'?1.24:0)*sz+(1-t)*4,portrait?.75:1.0)
  m.rotation.set(kd.tilt,0,0);const on=m.k=='kettle'?near(6.2,8):m.k=='fan'?near(11,17):m.k=='mixer'?near(12.4,14):m.k=='heater'?Math.max(near(19.6,24.6),near(-.6,4.6)):1
  m.v=lerp(m.v,m.k=='fan'||m.k=='mixer'?on*(m.k=='fan'?11:17):0,1-Math.exp(-dt*2.2));m.wh+=m.v*dt;m.on=on;const o=m.o||(m.o={});o.whirl=m.wh;o.glow=on;o.boil=clamp(m.v/17);m.pose(m.k,1,ZERO,ZERO,o)
  if(m.k=='heater'&&f7>.3){gx=m.position.x;gy=m.position.y;gz=1.5;gi=Math.max(gi,on*10*f7)}if(m.k=='kettle'&&f7>.6){st_=on*f7}})
 glow.position.set(gx,gy+.3,gz+1.5);glow.intensity=gi*(1+.04*Math.sin(idle*9)*Math.sin(idle*5.3))
 if(f7>.6){const m=FAM[0];steam(idle,m.position.x+.55*m.scale.x,SH+2.1*m.scale.x,m.position.z,st_,.5)}else steam(idle,P1.x+.95,SH+2.2,1.25,st_,1)
 /* painted digits */
 const txt=say(hr);if(txt!=lastSay){lastSay=txt;const[a,c]=txt.split(':'),d=[a[1]?+a[0]:-1,+(a[1]??a[0]),+c[0],+c[1]];digs.forEach((o,i)=>{o.off=d[i]<0;if(d[i]>=0)setDig(o,d[i])});if(T1)paper(hr)}
 const wF=k&&k[0]=='f'?W:0,wH=k=='heater'?W:0,wS=k&&k[0]!='f'?W:0
 const hide=ease(seg(s,2.0,2.1))*(1-ease(seg(s,3.0,3.1)));paint.opacity=dotM.opacity=1-hide;DIG.visible=hide<.99
 let H_,gap,y,cd;if(portrait){H_=digs[0].off?1.9:1.62;gap=.2;y=lerp(2.5+.12*f7,.2,wF);cd=1}else{H_=lerp(lerp(3.3,2.35,f7),2.6,wF);gap=lerp(lerp(lerp(1.72,1.5,wS),2.12,wH),.32,wF);y=lerp(lerp(.05,.98,f7),-.85,wF);cd=seg(wF,.6,1)}
 if(portrait&&f7)H_*=lerp(1,.92,f7)
 const adv=.63*H_,cx=digs[0].off?-adv/2*(portrait?1:wF):0;digs.forEach((o,i)=>{o.visible=!o.off;o.scale.setScalar(H_);o.position.set((i<2?-1:1)*(gap+adv*(i==1||i==2?.5:1.5))+cx,y,0)})
 dots.forEach((o,i)=>{o.visible=cd>.01;o.scale.setScalar(H_*cd);o.position.set((i?.03*H_:0)+cx,y+(i?.17:-.13)*H_,0)})
 /* step back whenever a number would leave the frame */
 if(hide<1){DIG.updateMatrixWorld(true);let far=1;for(let n=0;n<3;n++){let q=0;for(const o of digs)if(o.visible)for(const a of EDGE){v3.set(a[0],a[1],0).applyMatrix4(o.matrixWorld).project(cam);q=Math.max(q,Math.abs(v3.x)/.965,v3.y/.94)}if(q<=1.0005&&n==0)break;far=Math.max(1,far*q);aim(s,lerp(far,1,hide))}}
 /* page text and the winding pad */
 for(const q of caps){const l=s-q.i;show(q,seg(l,q.a,q.a+.06)*(1-seg(l,q.b-.05,q.b)))}
 if(T1){v3.set(0,B.position.y,.3).project(cam);const cx=(v3.x*.5+.5)*w,cy=(.5-v3.y*.5)*h;v3.set(1.55*B.scale.x,B.position.y,.3).project(cam);const r=(v3.x*.5+.5)*w-cx;pad.style.cssText=`visibility:visible;width:${(r*2).toFixed(1)}px;height:${(r*2).toFixed(1)}px;transform:translate(${(cx-r).toFixed(1)}px,${(cy-r).toFixed(1)}px)`}else if(pad.style.visibility)pad.style.cssText=''
}
const ZERO=[0,0,0],EDGE=[[-.32,-.35],[.32,-.35],[-.32,.36],[.32,.36]];let warming=true
size();s=st
let lw=innerWidth;addEventListener('resize',()=>{if(coarse&&innerWidth==lw)return;lw=innerWidth;const v=st;size();if(!coarse)go(v)})
addEventListener('scroll',read,{passive:true})
const hash={'#dawn':0,'#inside':2.5,'#wind':7.55};$$('.top a').forEach(a=>a.onclick=e=>{e.preventDefault();go(hash[a.hash])});if(hash[location.hash])go(hash[location.hash])
gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.remove('live');$$('.cap,#pad').forEach(q=>q.removeAttribute('style'));caps.forEach(q=>q.e={style:{}});$('#mine').onclick=()=>paper(localHour())})
/* what the checks look at */
const bx=(o,dig)=>{const r=[1e9,1e9,-1e9,-1e9],add=()=>{v3.project(cam);const x=(v3.x*.5+.5)*w,y=(.5-v3.y*.5)*h;r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],y);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],y)};if(dig)for(const[a,b]of[[-.31,-.35],[.31,-.35],[-.31,.34],[.31,.34]])add(v3.set(a,b,0).applyMatrix4(o.matrixWorld));else o.traverseVisible(q=>{if(!q.isMesh||q.isInstancedMesh||q.parent.parent?.parent==o&&q.scale.x<.05)return;const P=q.geometry.attributes.position,n=Math.max(1,Math.floor(P.count/400));for(let i=0;i<P.count;i+=n)add(v3.fromBufferAttribute(P,i).applyMatrix4(q.matrixWorld))});return r}
if(/[?&]dev/.test(location.search))window.__d={beats:()=>[.3,1.55,2.4,2.7,3.55,4.55,5.55,6.55,7.55,8.8],set(v,t){go(v);read();fz=1;s=st;spin=0;for(let i=0;i<150;i++){idle+=.02;step(.02)}},free(){fz=null},wind(v){toy.wind=v;for(let i=0;i<120;i++){idle+=.02;step(.02)}},get hour(){return mod(hourNow,24)},info:()=>({...gl.info.render,dpr}),digits:()=>DIG.visible&&paint.opacity>.03?digs.filter(o=>o.visible).map(o=>bx(o,1)):[],face(){const q=B.toks[2],n=new T.Vector3(0,0,1).transformDirection(B.matrixWorld),f=n.dot(v3.copy(cam.position).sub(B.position).normalize()),[H,M]=say(hourNow).split(':').map(Number),dial=q.visible&&q.scale.x*q.q.scale.x>.15&&Math.abs(Math.hypot(q.position.x,q.position.y)-1.115)<.12,d=(a,b)=>Math.abs(mod(a-b+180,360)-180),g=i=>90-B.hands[i].rotation.z/rad;return{shown:say(hourNow),read:f>.25&&(dial||B.sh<.35),hour:+d(g(0),H*30+M/2).toFixed(1),min:+d(g(1),M*6).toFixed(1)}},body:()=>bx(B),fam:()=>FAM.filter(m=>m.visible).map(m=>[m.k,...bx(m)])}
window.__stat={n:0};window.__go=go
/* warm every shader and part before the first frame so nothing hitches mid-scroll */
for(const b of[B,...FAM])b.visible=true;step(.016);const vis=[];scene.traverse(o=>{vis.push([o,o.visible]);o.visible=true})
gl.setRenderTarget(buf);gl.compileAsync(scene,cam).catch(()=>{}).then(()=>{draw();vis.forEach(([o,v])=>o.visible=v);warming=false;step(.016);root.classList.add('go');requestAnimationFrame(frame)})
}
