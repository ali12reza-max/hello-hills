import {LANDS,landmark,GAB,HIP,DOME} from './countries.js?v=7';
import {ready,photo,swap,facade,wallMat,dressWall,crown,leafMat,setLeaf,treeOf,PEAK,air as skyOf,SKYFRAG} from './photos.js?v=3';
import * as THREE from './lib/three.module.min.js';
import{band}from'./music.js?v=9';
import {songOf} from './songs.js?v=3';
import{world as net}from"./world.js?v=4";
const $=i=>document.getElementById(i),R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,T=Math.PI*2;
let save={best:0,stage:1,from:1,coins:0,skin:0,own:[0],mute:false,name:'',scores:[],rival:null,ids:{},seen:{},been:[]};
try{Object.assign(save,JSON.parse(localStorage.getItem('runflyjump')||'{}'))}catch(e){}
// Every trip around the world starts at stage 1; the arrows in the menu pick a later stage for one round only
save.from=1;
const keep=()=>{try{localStorage.setItem('runflyjump',JSON.stringify(save))}catch(e){}};

// ================= Rules: speeds, stages and the course. Distance s grows forward; z = -s.
const G=30,LANE=2.7,speedOf=n=>Math.min(46,19+(n-1)*2.4),quick=()=>Math.min(1.3,1+(stage-1)*.035);
let state='menu',mode='run',s=0,x=0,y=0,vy=0,lane=1,v=14,stage=1,score=0,got=0,time=0,ts=1,slide=0,ground=true,air=0,buf=0,jumps=0,phase=0,deadT=0,shield=0,magnet=0,flapT=9,near=0,record=false;
let combo=0,comboT=0,heli=0,heliHp=0,heliT=0,aim=0;
let zones=[],pieces=[],obs=[],coins=[],genS=0,genStage=1,genKind=0;

// ================= Scene
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.1,420),world=new THREE.Group();scene.add(world);
scene.fog=new THREE.Fog(0xffffff,45,210);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-16,right:16,top:22,bottom:-14,near:1,far:110});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0xffffff,0);scene.add(fill,fill.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x777777,1);scene.add(hemi);
// sky low, sky high, sun colour, sun strength, ambient, sun direction, window light, name
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{ph:{value:null},rot:{value:0},gain:{value:1.150},haze:{value:new THREE.Color()}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYFRAG});
const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,16),skyMat);scene.add(sky);
const pm=new THREE.PMREMGenerator(renderer);let env;
const windowMats=[];
const WHITE=new THREE.Color('#fff');
function theme(L){const t=L.sky,A=skyOf(L.air,t[5]),u=skyMat.uniforms;u.ph.value=A.map;u.rot.value=A.rot;u.haze.value.copy(A.haze);
 scene.fog.color.copy(A.haze).multiplyScalar(1.150);sun.color.set(t[2]).lerp(WHITE,.35);sun.intensity=t[3];hemi.color.copy(A.high).lerp(WHITE,.4);hemi.groundColor.set(L.ground).multiplyScalar(.45);hemi.intensity=t[4]*1.150;sun.userData.d=t[5];for(const m of windowMats)m.emissiveIntensity=t[6]*.8;visit(L);
 const e=new THREE.Scene(),q=new THREE.Mesh(new THREE.SphereGeometry(50,16,12),skyMat);e.add(q);const old=env;env=pm.fromScene(e,.04);scene.environment=env.texture;scene.environmentIntensity=t[4]*.85;old?.dispose();q.geometry.dispose()}

// ================= Surfaces, painted on small canvases
function tex(w,h,f,rx=1,ry=1,color=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t}
const grain=(g,w,h,n,a)=>{for(let i=0;i<n;i++){const k=R()*255|0;g.fillStyle=`rgba(${k},${k},${k},${a})`;g.fillRect(R()*w,R()*h,1+R()*2.500,1+R()*2.500)}};
const std=(o)=>new THREE.MeshStandardMaterial(o);
const asphalt=std({roughness:.92,map:tex(512,512,(g,w,h)=>{g.fillStyle='#4a4c50';g.fillRect(0,0,w,h);grain(g,w,h,9000,.1);for(let i=0;i<0;i++){g.strokeStyle='#33353a';g.lineWidth=1.500;g.beginPath();let a=R()*w,b=R()*h;g.moveTo(a,b);for(let k=0;k<7;k++)g.lineTo(a+=R()*50-25,b+=R()*40-10);g.stroke()}g.fillStyle='#e9e6dc';for(const u of[.345,.645])g.fillRect(w*u,0,w*.012,h*.5);g.fillStyle='#e0b23c';for(const u of[.045,.94])g.fillRect(w*u,0,w*.014,h)})});
const concrete=std({roughness:.88,map:tex(256,256,(g,w,h)=>{g.fillStyle='#b9b4aa';g.fillRect(0,0,w,h);grain(g,w,h,5000,.09);g.strokeStyle='#97928a';g.lineWidth=2;g.strokeRect(0,0,w,h);for(let i=0;i<8;i++){const x=R()*w,q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(60,55,50,.22)');q.addColorStop(1,'rgba(60,55,50,0)');g.fillStyle=q;g.fillRect(x,0,5+R()*14,h*(.3+R()*.7))}})});
const roofM=std({roughness:.95,map:tex(256,256,(g,w,h)=>{g.fillStyle='#8c8984';g.fillRect(0,0,w,h);grain(g,w,h,7000,.13);g.strokeStyle='#6f6c67';g.lineWidth=3;g.strokeRect(0,0,w,h)})});
const stripes=std({roughness:.55,map:tex(128,128,(g,w,h)=>{g.fillStyle='#f3efe6';g.fillRect(0,0,w,h);g.fillStyle='#e2371f';for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*64,h);g.lineTo(i*64+32,h);g.lineTo(i*64+32+h,0);g.lineTo(i*64+h,0);g.fill()}grain(g,w,h,700,.08)})});
photo(asphalt,'asphalt',{size:5,bump:.05});photo(concrete,'plaster',{bump:.08});photo(roofM,'asphalt',{size:4});
const FAC=[0,1,2,3].map(()=>{const m=wallMat();windowMats.push(m);return m});
const corr=c=>std({color:c,roughness:.5,metalness:.35,map:tex(256,64,(g,w,h)=>{for(let i=0;i<32;i++){g.fillStyle=i&1?'#fff':'#a9a9a9';g.fillRect(i*8,0,8,h)}g.fillStyle='#8f8f8f';g.fillRect(0,0,w,4);g.fillRect(0,h-4,w,4);grain(g,w,h,900,.07)})});
const BOX=[corr('#b8412c'),corr('#2c6a9e'),corr('#d8a02c'),corr('#3f7f5a')];
const metal=std({color:'#9aa3ab',roughness:.35,metalness:.85}),dark=std({color:'#17191d',roughness:.7}),rubber=std({color:'#101113',roughness:.9}),glass=std({color:'#1a2733',roughness:.08,metalness:.6}),white=std({color:'#f1efe9',roughness:.5}),lampM=std({color:'#fff',emissive:'#fff1cf',emissiveIntensity:3}),redL=std({color:'#ff3a1f',emissive:'#ff2a10',emissiveIntensity:2.500}),goldM=std({color:'#ffc22e',roughness:.22,metalness:.95,emissive:'#a85c00',emissiveIntensity:.45}),signM=std({color:'#0f6b45',roughness:.45}),
 CARS=['#c7322b','#e8e8ea','#26364d','#e6a21e','#3b7d6d'].map(c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.3,metalness:.45,clearcoat:1,clearcoatRoughness:.08}));
const shieldM=new THREE.MeshPhysicalMaterial({color:'#6fd0ff',transparent:true,opacity:.28,roughness:.05,emissive:'#2a9bff',emissiveIntensity:.5});
const UB=new THREE.BoxGeometry(1,1,1),CY=new THREE.CylinderGeometry(.5,.5,1,20),COIN=new THREE.LatheGeometry([[0,.035],[.27,.035],[.3,.075],[.4,.075],[.43,.045],[.43,-.045],[.4,-.075],[.3,-.075],[.27,-.035],[0,-.035]].reverse().map(q=>new THREE.Vector2(...q)),28).rotateX(Math.PI/2),SPH=new THREE.SphereGeometry(1,24,16);
function mesh(geo,mat,p,a,b,c,sx=1,sy=1,sz=1,shadow=true){const m=new THREE.Mesh(geo,mat);m.position.set(a,b,c);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;p.add(m);return m}
// A box whose picture keeps its true size however long it is
function slab(w,h,l,top,side,tu,tv,su=8,sv=16){const q=new THREE.BoxGeometry(w,h,l),u=q.attributes.uv;for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;if(f===2||f===3)u.setXY(k,u.getX(k)*w/tu,u.getY(k)*l/tv);else{const W=f<2?l:w;u.setXY(k,u.getX(k)*Math.max(1,Math.round(W/su)),u.getY(k)*Math.max(.05,h/sv))}}
 const m=new THREE.Mesh(q,[side,side,top,side,side,side]);m.receiveShadow=true;m.castShadow=true;m.userData.own=true;return m}
const put=(o,S)=>{o.position.z=-S;world.add(o);return o};

// ---- City on both sides, reused as you pass it
const CITY=[],cityN=28;for(let k=0;k<4;k++){const m=new THREE.InstancedMesh(UB,FAC[k],cityN);m.frustumCulled=false;scene.add(m);CITY.push({m,d:[]})}
const dum=new THREE.Object3D();
// Stone edges, floors and roofs that stick out of every building, all drawn in one go
const TR=9,trimM=photo(std({color:'#c9c2b6',roughness:.9}),'plaster'),trims=new THREE.InstancedMesh(UB,trimM,4*cityN*TR);trims.frustumCulled=false;scene.add(trims);
// Every 190 m one side of the street opens up for a landmark
const LMGAP=190,landS=q=>q*LMGAP+150,inGap=(S,side,half)=>{for(let q=Math.floor((S-150)/LMGAP)-1;q<S/LMGAP+1;q++){const L=landS(q);if((q&1?-1:1)===side&&S+half>L-78&&S-half<L+20)return true}return false};
let here=null,lmShown=[],GL=-46;
const FLAGS=new Image();FLAGS.onload=()=>here&&paintFlag();const paintFlag=()=>{const g=flagT.image.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,384,288);g.drawImage(FLAGS,here.i%14*168+1,(here.i/14|0)*126+1,166,124,0,0,384,288);flagT.needsUpdate=true};
// Roofs for the towns, hills behind them and the ground they stand on
const roofMat=photo(std({roughness:.85,side:THREE.DoubleSide}),'tile',{slope:true,bump:.2}),ROOFS=[GAB(),HIP(),DOME].map(g=>{const m=new THREE.InstancedMesh(g,roofMat,4*cityN);m.frustumCulled=false;for(let i=0;i<4*cityN;i++)m.setColorAt(i,WHITE);scene.add(m);return m});
const HILL={g:photo(std({roughness:1,color:'#71804c'}),'grass',{far:.62,size:24}),t:photo(std({roughness:1,color:'#55783f'}),'grass',{far:.62,size:24}),s:photo(std({roughness:1,color:'#b98f63'}),'rock',{far:.62,size:34}),w:photo(std({roughness:1,color:'#84888c'}),'rock',{far:.62,size:34,snow:'.05'})};
const hills=new THREE.InstancedMesh(PEAK(),HILL.g,30);hills.frustumCulled=false;scene.add(hills);
const groundM=photo(std({roughness:1}),'grass'),land=[-1,1].map(d=>mesh(new THREE.PlaneGeometry(230,700).rotateX(-Math.PI/2),groundM,scene,d*133,-12.800,0,1,1,1,false));
function visit(L){if(here===L)return;here=L;const c=new THREE.Color();
 L.walls.forEach((w,k)=>{FAC[k].color.set(w);dressWall(FAC[k],L.houses[k%L.houses.length]);c.set(w).lerp(new THREE.Color('#fff'),.25);for(let i=0;i<cityN*TR;i++)trims.setColorAt(k*cityN*TR+i,c)});trims.instanceColor.needsUpdate=true;
 street.material.color.set(L.street);for(let i=0;i<45;i++)traf.setColorAt(i*2,c.set(L.cars[i%4]));traf.instanceColor.needsUpdate=true;for(let i=0;i<60;i++)trees.setColorAt(i,c.set(L.tree).multiplyScalar(.85+(i%5)*.08));trees.instanceColor.needsUpdate=true;
 SIGNS.forEach((q,i)=>q(L.words[i%L.words.length],L.turn));if(FLAGS.complete&&FLAGS.width)paintFlag();
 const w=L.town;GL=w?-13:-46;street.position.y=GL;hills.visible=land[0].visible=land[1].visible=!!w;trimM.color.set(w?'#e9e4da':'#fff');groundM.color.set(L.ground);if(w)w.roofs.forEach((q,k)=>{for(let i=0;i<cityN;i++)for(const m of ROOFS)m.setColorAt(k*cityN+i,c.set(q).multiplyScalar(.88+(i%5)*.05))});for(const m of ROOFS)m.instanceColor.needsUpdate=true;hills.material=HILL[L.g];swap(groundM,{g:'grass',t:'grass',s:'sand',w:'snow'}[L.g]);swap(roofMat,L.tiles);grove=treeOf(L.g);trees.geometry=crown(grove);setLeaf(treeM,grove);for(const m of ROOFS)m.visible=!!w;
 for(const g of lmShown)g.visible=false;lmShown=landmark(L);for(const g of lmShown){scene.add(g);g.visible=true}cityReset()}
function placeLand(){const q0=Math.ceil((s-20-150)/LMGAP);for(const q of[q0,q0+1]){const g=lmShown[q&1],d=q&1?-1:1;g.position.set(d*23.500,-4,-landS(q))}}
const SIGNS=[],flagT=tex(384,288,()=>{}),flagM=std({map:flagT,roughness:.7,emissive:'#fff',emissiveMap:flagT,emissiveIntensity:.35});
const tone=new THREE.Color();function cityPut(c,i,S){const side=i<cityN/2?-1:1,far=R()<.4,w=11+R()*9,h=48+R()*(far?95:60),d={s:S,x:side*(far?38+R()*34:18+R()*5+w/2-5),w,h,l:12+R()*10};c.d[i]=d;dum.rotation.set(0,0,0);dum.position.set(d.x,-46+h/2,-d.s);dum.scale.set(d.w,d.h,d.l);dum.updateMatrix();c.m.setMatrixAt(i,dum.matrix);c.m.instanceMatrix.needsUpdate=true;
 {const v=.84+R()*.22;c.m.setColorAt(i,tone.setRGB(v,v*(.97+R()*.05),v*(.93+R()*.08)));c.m.instanceColor.needsUpdate=true}const T0=here&&here.town,K=CITY.indexOf(c),ri=K*cityN+i;if(T0){town(c,i,S,side,K,d,T0);return}
 if(inGap(S,side,d.l/2)){dum.scale.set(0,0,0);dum.updateMatrix();c.m.setMatrixAt(i,dum.matrix);for(let q=0;q<TR;q++)trims.setMatrixAt((CITY.indexOf(c)*cityN+i)*TR+q,dum.matrix);trims.instanceMatrix.needsUpdate=true;return}
 const top=h-46,at=(CITY.indexOf(c)*cityN+i)*TR;let n=0;const box=(x,y,z,a,b,e)=>{dum.position.set(x,y,z);dum.scale.set(a,b,e);dum.updateMatrix();trims.setMatrixAt(at+n++,dum.matrix)};
 box(d.x,top+.3,-S,w+1.200,1.100,d.l+1.200);box(d.x-side*w*.15,top+2.300,-S,w*.4,3.600,d.l*.4);const step=far?30:[13.600,17,10.200,20.400][i&3];for(let q=0;q<5;q++){const y=-9+q*step;y<top-3?box(d.x,y,-S,w+.9,.55,d.l+.9):box(0,-99,0,0,0,0)}
 const ex=d.x-side*w/2;for(const e of[-1,1])far?box(0,-99,0,0,0,0):box(ex,top/2-23,-S+e*(d.l/2-.35),.9,h,.9);trims.instanceMatrix.needsUpdate=true}
// Two neat rows of houses on each side, built the way people build there
function town(c,i,S,side,K,d,t){const back=K>1,z=S-K*2.200+(K&1)*8.600,at=K*cityN+i,w=mix(...t.w,R()),l=t.l*(.94+R()*.06),top=mix(...t.top,R())+(back?2.500:0),h=top-GL,X=side*((back?28:14.500)+R()*1.200+w/2),rh=mix(...t.rh,R());let n=0;
 const put=(m,j,x,y,Z,a,b,e,ry=0)=>{dum.position.set(x,y,Z);dum.rotation.set(0,ry,0);dum.scale.set(a,b,e);dum.updateMatrix();m.setMatrixAt(j,dum.matrix);m.instanceMatrix.needsUpdate=true},trim=(x,y,Z,a,b,e)=>put(trims,at*TR+n++,x,y,Z,a,b,e);
 const gone=inGap(z,side,l/2);put(c.m,i,X,GL+h/2,-z,gone?0:w,gone?0:h,gone?0:l);for(const m of ROOFS)put(m,at,0,-99,0,0,0,0);
 if(!gone){const turned=i%3===0;
  if(t.roof==='gable'){put(ROOFS[0],at,X,top,-z,(turned?l:w)+.9,rh,(turned?w:l)+.7,turned?Math.PI/2:0);trim(X+side*w*.2,top+rh*.75,-z+l*.2,.9,2.400,.9)}
  else if(t.roof==='hip'){put(ROOFS[1],at,X,top+rh/2,-z,w+1.300,rh,l+1);if(i&1)trim(X-side*w*.2,top+rh*.7,-z,1.200,1.800,1.200)}
  else if(t.roof==='eave'){put(ROOFS[1],at,X,top+rh/2,-z,w+3.400,rh,l+2.600);trim(X,top+rh+.15,-z,w*.34,.45,.5)}
  else{trim(X,top+.35,-z,w+.35,.9,l+.35);if(i%4===0)put(ROOFS[2],at,X,top+.8,-z,l*.33,rh,l*.33);else if(i%4===2)trim(X+side*w*.2,top+1.600,-z,w*.45,2.600,l*.45)}
  if(t.roof!=='dome'){trim(X,top-.05,-z,w+.5,.35,l+.3);if(h>12)trim(X,top-3.700,-z,w+.35,.25,l+.2)}
  if(t.top[1]>6)trim(X-side*(w/2+.35),top-3.700,-z,.9,.18,l*.55)}
 while(n<TR)trim(0,-99,0,0,0,0)}
function cityReset(){CITY.forEach((c,k)=>{for(let i=0;i<cityN;i++)cityPut(c,i,s-30+(i%(cityN/2))*17.200+(i<cityN/2?0:8.600)+k*2.200)});DECO.forEach((d,i)=>d.place(s+30+i*d.gap));}
// Bridges high between the buildings, and lit signs on the walls
const DECO=[];{const deco=(gap,o,place)=>{o.visible=true;scene.add(o);const d={o,s:0,gap,place(S){d.s=S;o.position.z=-S;place(o,S)}};DECO.push(d)};
 for(let i=0;i<4;i++){const all=new THREE.Group(),o=new THREE.Group(),pole=new THREE.Group();all.add(o,pole);for(const d of[-1,1])mesh(CY,metal,pole,d*9,3,0,.4,32,.4,false);mesh(CY,metal,pole,0,18.800,0,.22,18,.22,false).rotation.z=Math.PI/2;mesh(UB,[dark,dark,dark,dark,flagM,dark],pole,0,15.400,0,8.400,6.300,.1,false);mesh(UB,trimM,o,0,-1.900,0,44,.6,5,false);mesh(UB,trimM,o,0,1.900,0,44,.5,5,false);mesh(UB,glass,o,0,0,0,44,3.400,4.300,false);for(let q=-20;q<=20;q+=4)mesh(UB,metal,o,q,0,0,.22,3.600,4.600,false);mesh(UB,lampM,o,0,-2.230,0,30,.05,.3,false);mesh(UB,[dark,dark,dark,dark,flagM,dark],o,0,-.3,2.650,7.600,5.700,.12,false);deco(26,all,(q,S)=>{const t=!!here?.town;o.visible=!t;pole.visible=t;q.position.y=t?0:20+R()*9;q.visible=t?i%2===0:!inGap(S,1,-18)&&!inGap(S,-1,-18)})}
 [['#ff6a2a','#2a0f08'],['#35d6ff','#06202c'],['#ffe04a','#2b2204'],['#ff4f9a','#2b0718'],['#7dff8a','#08280f'],['#ffffff','#a3170f']].forEach(([c,b],i)=>{const m=tex(128,512,()=>{}),g=m.image.getContext('2d'),mat=std({color:'#222',emissive:'#fff',emissiveMap:m,emissiveIntensity:1.300,map:m,roughness:.4});
  // letters stand on top of each other; joined scripts (Arabic, Hindi) are turned instead
  SIGNS.push((t,turn)=>{const w=128,h=512;g.setTransform(1,0,0,1,0,0);g.fillStyle=b;g.fillRect(0,0,w,h);g.strokeStyle=c;g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';const f=q=>`800 ${q}px "Arial Narrow",Arial,"Hiragino Sans","Noto Sans CJK JP",sans-serif`;
   if(turn){g.translate(w/2,h/2);g.rotate(Math.PI/2);g.font=f(96);const k=Math.min(1,430/g.measureText(t).width);g.scale(k,k);g.fillText(t,0,4)}else{const a=[...t],q=Math.min(110,(h-50)/a.length);g.font=f(q*.95);a.forEach((l,k)=>g.fillText(l,w/2,h/2+(k-(a.length-1)/2)*q+4))}m.needsUpdate=true});
  const o=new THREE.Group(),d=i&1?1:-1;mesh(UB,dark,o,d*.9,0,0,2.200,.25,.25,false);mesh(UB,[dark,dark,dark,dark,mat,dark],o,0,0,0,2.300,8.600,.5,false);const post=mesh(CY,metal,o,d*1.700,-13,0,.4,30,.4,false);deco(19,o,(q,S)=>{const t=!!here?.town;post.visible=t;q.scale.setScalar(t?.62:1);q.position.x=d*(t?9:11.400+R());q.position.y=t?4.200+R()*1.500:7+R()*9;q.visible=!inGap(S,d,3)})})}
// The street far below: crossings, trees and moving cars
const streetMap=tex(512,512,(g,w,h)=>{g.fillStyle='#54575c';g.fillRect(0,0,w,h);grain(g,w,h,7000,.08);g.fillStyle='#9b978e';g.fillRect(0,0,w*.2,h);g.fillRect(w*.8,0,w*.2,h);g.fillStyle='#e8e5da';for(const x of[.35,.65])for(let y=0;y<8;y++)g.fillRect(w*x,y*64,5,34);g.fillStyle='#e0b23c';g.fillRect(w*.495,0,4,h);g.fillStyle='#54575c';g.fillRect(0,h*.72,w,h*.28);g.fillStyle='#e8e5da';for(let x=0;x<13;x++)g.fillRect(w*(.21+x*.045),h*.63,w*.024,h*.075)},500/44,700/44);
const street=new THREE.Mesh(new THREE.PlaneGeometry(500,700).rotateX(-Math.PI/2),std({map:streetMap,roughness:.95}));street.position.y=-46;streetMap.offset.x=.5-500/88;photo(street.material,'asphalt',{size:7});scene.add(street);
let grove='round';const treeM=leafMat('round');
const traf=new THREE.InstancedMesh(UB,std({roughness:.35,metalness:.4}),90),trees=new THREE.InstancedMesh(crown('round'),treeM,60),trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.75,1,1,8),photo(std({color:'#7a6250',roughness:1}),'wood'),60);for(const m of[traf,trees,trunks]){m.frustumCulled=false;scene.add(m)}
{const c=new THREE.Color();for(let i=0;i<45;i++){c.set(['#d23b30','#eef0f2','#27405f','#e9a823','#3d8a72','#1c1e22'][i%6]);traf.setColorAt(i*2,c);traf.setColorAt(i*2+1,c.set('#1b2733'))}for(let i=0;i<60;i++)trees.setColorAt(i,c.setHSL(.27+R()*.08,.42,.24+R()*.12))}
const wrap=(a,n)=>((a%n)+n)%n;
function below(){const tn=!!here?.town;if(tn)for(let i=0;i<30;i++){const q=Math.sin(i*91.7)*.5+.5,q2=Math.sin(i*37.3)*.5+.5,z=40-wrap(i*13-s*1,390);dum.position.set((i&1?1:-1)*(105+q*80),GL+(13+q2*24)/2-2,z-s);dum.rotation.set(0,i,0);dum.scale.set(42+q*30,13+q2*24,42+q*30);dum.updateMatrix();hills.setMatrixAt(i,dum.matrix)}hills.instanceMatrix.needsUpdate=true;for(const q of land)q.position.z=-s;dum.rotation.set(0,0,0);for(let i=0;i<45;i++){const ln=i%4,dir=ln<2?1:-1,x=[2.800,8.600,-2.800,-8.600][ln],z=40-wrap(i*7.300*3.100+(dir>0?1:-1)*time*(9+ln*2)-s,330);dum.position.set(x,GL+.9,z-s);dum.scale.set(2,.9,4.400);dum.updateMatrix();traf.setMatrixAt(i*2,dum.matrix);dum.position.y=GL+1.600;dum.scale.set(1.700,.7,2.200);dum.updateMatrix();traf.setMatrixAt(i*2+1,dum.matrix)}
 for(let i=0;i<60;i++){const z=40-wrap(i*11-s,330);const X=(i&1?1:-1)*(tn?11.300:15.500),q=.9+(i*7%5)*.07,palm=grove==='palm',h=palm?8.500*q:grove==='fir'?1:4.200*q;dum.rotation.set(0,i*1.700,0);dum.position.set(X,GL+h/2,z-s);dum.scale.set(.24,h,.24);dum.updateMatrix();trunks.setMatrixAt(i,dum.matrix);dum.position.set(X,GL+(palm?h:grove==='fir'?.3:h-.9),z-s);dum.scale.setScalar(palm?2.700:grove==='fir'?2.200*q:2.900*q);dum.updateMatrix();trees.setMatrixAt(i,dum.matrix)}trunks.instanceMatrix.needsUpdate=true;traf.instanceMatrix.needsUpdate=trees.instanceMatrix.needsUpdate=true}

// ================= The runner: jointed body with simple muscles of code
const SKINS=[['Street',0,'#e4572e','#23283a','#f4f1ea'],['Ice',60,'#38a8e0','#e9eef2','#17202b'],['Night',150,'#1b1d24','#1b1d24','#c6ff3a'],['Gold',400,'#e9b22c','#3a2a12','#fff2c4'],['Robot',900,'#c9d1d8','#8b98a5','#ff3a2f'],
 // the special five have their own 3D parts, see OUTFITS below
 ['Ninja',300,'#15171d','#15171d','#c81e2b'],['Astronaut',600,'#eef1f4','#eef1f4','#ff7a1f'],['King',1000,'#5b2a9d','#f2ead8','#d9a520'],['Dragon',1500,'#2f9e44','#2f9e44','#f0b429'],['Lightning',2500,'#10131f','#10131f','#00b4ff']];
const hero=new THREE.Group(),body=new THREE.Group();hero.add(body);scene.add(hero);
const mTop=std({roughness:.8}),mLeg=std({roughness:.85}),mShoe=std({roughness:.5}),mSkin=std({color:'#c98d66',roughness:.6}),mHair=std({color:'#2a1a12',roughness:.9});
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,14);
const hips=new THREE.Group();hips.position.y=.95;body.add(hips);mesh(cap(.17,.12).rotateZ(Math.PI/2),mLeg,hips,0,0,0);
const chest=new THREE.Group();hips.add(chest);mesh(cap(.215,.3),mTop,chest,0,.34,0,1.120,1,.82);mesh(new THREE.TorusGeometry(.13,.055,10,20).rotateX(1.350),mTop,chest,0,.62,.03);
const head=new THREE.Group();head.position.y=.68;chest.add(head);mesh(cap(.07,.08),mSkin,head,0,0,0);mesh(SPH,mSkin,head,0,.2,0,.145,.178,.16);const hairM=mesh(SPH,mHair,head,0,.245,.018,.157,.16,.168),capM=mesh(SPH,mTop,head,0,.27,0,.163,.12,.172),brim=mesh(CY,mTop,head,0,.275,-.15,.25,.022,.24),mEye=std({color:'#14161c',roughness:.25});const eyes=[-1,1].map(d=>mesh(SPH,mEye,head,d*.055,.2,-.143,.02,.028,.014,false));
function limb(p,X,Y,r,a,b,m1,m2,foot){const j=new THREE.Group();j.position.set(X,Y,0);p.add(j);mesh(cap(r,a),m1,j,0,-a/2-r*.3,0);const k=new THREE.Group();k.position.y=-a-r*.8;j.add(k);mesh(cap(r*.8,b),m2,k,0,-b/2-r*.3,0);if(foot){mesh(cap(.075,.17).rotateX(Math.PI/2),mShoe,k,0,-b-r*.75,-.06,1.050,.85,1);mesh(UB,white,k,0,-b-r*.75-.06,-.06,.15,.035,.33)}else mesh(SPH,mSkin,k,0,-b-r*.9,0,.062,.08,.062);return[j,k]}
const LL=limb(hips,-.115,-.03,.098,.3,.3,mLeg,mLeg,1),LR=limb(hips,.115,-.03,.098,.3,.3,mLeg,mLeg,1),AL=limb(chest,-.29,.52,.07,.21,.2,mTop,mTop),AR=limb(chest,.29,.52,.07,.21,.2,mTop,mTop);
const pack=new THREE.Group();pack.position.set(0,.36,.22);chest.add(pack);mesh(cap(.12,.2),dark,pack,0,0,.02,1.200,1,.7);
const mWing=std({roughness:.6});const wings=[-1,1].map(d=>{const w=new THREE.Group();pack.add(w);const sh=new THREE.Shape();sh.moveTo(0,.12);sh.lineTo(1.500*d,.32);sh.quadraticCurveTo(1.900*d,.1,1.550*d,-.12);sh.lineTo(.2*d,-.3);sh.closePath();const q=new THREE.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});const m=new THREE.Mesh(q,mWing);m.castShadow=true;m.rotation.x=-Math.PI/2;w.add(m);const l=new THREE.Mesh(UB,redL);l.scale.set(.07,.05,.18);l.position.set(1.600*d,.02,-.05);w.add(l);w.userData.d=d;return w});
const jet=mesh(new THREE.ConeGeometry(.09,.6,14).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:'#ffb14a',transparent:true,opacity:.85}),pack,0,-.55,.02,1,1,1,false);
const bub=mesh(SPH,shieldM,hero,0,.95,0,.85,1.150,.85,false);bub.receiveShadow=false;
// ---- Special outfits: extra parts per outfit number, and the loose ones that swing in the wind
const OUTFITS={},SWING=[];{
 const glow=c=>std({color:c,emissive:c,emissiveIntensity:2.200,roughness:.4}),cone=new THREE.ConeGeometry(1,1,14),red=std({color:'#c81e2b',roughness:.7}),gold=std({color:'#ffc93a',roughness:.2,metalness:.9,emissive:'#8a5200',emissiveIntensity:.35});
 let n;const add=(p,geo,mat,a,b,c,x,y,z)=>{const m=mesh(geo,mat,p,a,b,c,x,y,z);(OUTFITS[n]??=[]).push(m);return m},hold=(p,a,b,c)=>{const g=new THREE.Group();g.position.set(a,b,c);p.add(g);OUTFITS[n].push(g);return g};
 const swing=(g,base,amp,sp,ph=0,ax='x')=>SWING.push({g,base,amp,sp,ph,ax});
 // Ninja: mask, headband with two tails, belt and a sword on the back
 n=5;add(head,SPH,mTop,0,.205,.006,.158,.192,.172);add(head,UB,mSkin,0,.205,-.135,.2,.062,.07);for(const d of[-1,1])add(head,SPH,mEye,d*.05,.205,-.172,.02,.024,.012);
 add(head,new THREE.TorusGeometry(.163,.022,8,28).rotateX(Math.PI/2),red,0,.275,.004,1,1.500,1.060);for(const d of[-1,1]){const t=hold(head,d*.03,.275,.17);add(t,UB,red,0,-.02,.17,.05,.012,.34);swing(t,.25,.3,13,d)}
 add(hips,new THREE.TorusGeometry(.225,.035,8,28).rotateX(Math.PI/2),red,0,.09,0,1.080,1.300,.85);{const k=hold(chest,0,.36,.33);k.rotation.z=.75;add(k,UB,dark,0,-.08,0,.05,.8,.035);add(k,UB,gold,0,.34,0,.15,.03,.08);add(k,CY,red,0,.47,0,.045,.24,.045)}
 // Astronaut: helmet with a gold visor, life support pack, chest panel
 n=6;const suit=std({color:'#eef1f4',roughness:.45}),visor=new THREE.MeshPhysicalMaterial({color:'#ffb52e',roughness:.05,metalness:.85,clearcoat:1,emissive:'#7a3a00',emissiveIntensity:.35}),orange=std({color:'#ff7a1f',roughness:.5});
 add(head,SPH,suit,0,.2,0,.262,.262,.262);add(head,SPH,visor,0,.205,-.07,.205,.175,.215);add(head,new THREE.TorusGeometry(.17,.035,10,28).rotateX(Math.PI/2),orange,0,-.02,0);for(const d of[-1,1])add(head,CY,orange,d*.26,.2,0,.12,.05,.12).rotation.z=Math.PI/2;
 add(chest,UB,suit,0,.36,.29,.42,.5,.2);for(const d of[-1,1])add(chest,CY,metal,d*.13,.36,.4,.13,.42,.13);add(chest,UB,metal,0,.36,-.19,.22,.15,.05);['#ff3a2f','#3ddc6b','#38a8ff'].forEach((c,i)=>add(chest,SPH,glow(c),-.06+i*.06,.38,-.222,.018,.018,.01));
 for(const l of[AL,AR,LL,LR])add(l[1],new THREE.TorusGeometry(l===AL||l===AR?.066:.092,.02,8,20).rotateX(Math.PI/2),orange,0,-.1,0);
 // King: crown, fur collar and a long cape
 n=7;add(head,new THREE.CylinderGeometry(.165,.15,.1,24,1,true),gold,0,.36,0).material.side=THREE.DoubleSide;for(let i=0;i<7;i++){const a=i/7*T;add(head,cone,gold,Math.sin(a)*.158,.45,Math.cos(a)*.158,.035,.1,.035);add(head,SPH,i&1?red:glow('#38a8ff'),Math.sin(a)*.16,.36,Math.cos(a)*.16,.02,.02,.02)}
 add(head,SPH,mHair,0,.095,-.075,.112,.085,.095);const fur=std({color:'#fbf7ee',roughness:1});add(chest,new THREE.TorusGeometry(.21,.075,10,24).rotateX(Math.PI/2),fur,0,.57,.02,1.150,1,1);add(chest,SPH,gold,0,.5,-.24,.05,.05,.03);add(hips,new THREE.TorusGeometry(.215,.03,8,28).rotateX(Math.PI/2),gold,0,.09,0,1.080,1.300,.85);
 {let g=hold(chest,0,.58,.3);swing(g,-.42,.08,7);for(let i=0;i<4;i++){const w=.5+i*.09;add(g,UB,red,0,-.13,0,w,.28,.03);if(i===3)add(g,UB,fur,0,-.27,0,w+.02,.06,.05);const q=new THREE.Group();q.position.y=-.26;g.add(q);if(i<3)swing(q,-.08,.15,9,-i*.9);g=q}}
 // Dragon: snout, horns, spikes down the back, belly and a long tail
 n=8;const scale=std({color:'#2f9e44',roughness:.55}),belly=std({color:'#ffd873',roughness:.7}),horn=std({color:'#fff1cf',roughness:.4}),spike=std({color:'#ff8a1f',roughness:.5});
 add(head,SPH,scale,0,.21,.01,.185,.19,.19);add(head,cap(.085,.08).rotateX(Math.PI/2),scale,0,.15,-.2,1.250,.85,1);for(const d of[-1,1]){add(head,SPH,dark,d*.045,.185,-.315,.014,.014,.01);add(head,SPH,white,d*.085,.29,-.12,.058,.062,.05);add(head,SPH,mEye,d*.09,.295,-.165,.024,.036,.012);add(head,cone,horn,d*.1,.42,.05,.036,.19,.036).rotation.set(.45,0,-d*.35);add(head,cone,horn,d*.05,.075,-.27,.012,.035,.012).rotation.x=Math.PI}
 add(chest,SPH,belly,0,.3,-.085,.18,.27,.13);for(let i=0;i<3;i++)add(head,cone,spike,0,.41-i*.09,.1+i*.05,.035,.12,.05).rotation.x=.7+i*.35;for(let i=0;i<3;i++)add(chest,cone,spike,0,.52-i*.16,.33,.045,.15,.065).rotation.x=1.350;
 {let g=hold(hips,0,.02,.15);swing(g,-.35,.1,8);swing(g,0,.25,6,0,'y');for(let i=0;i<6;i++){const q=.115-i*.017;add(g,cap(q,.12).rotateX(Math.PI/2),scale,0,0,.1);add(g,cone,spike,0,q+.03,.1,.03,.09,.05);if(i===5){add(g,cone,spike,0,0,.24,.09,.16,.03).rotation.x=Math.PI/2;break}const k=new THREE.Group();k.position.z=.17;g.add(k);swing(k,.1,.06,8,-i*.7);swing(k,0,.24,6,-i*.7,'y');g=k}}
 // Lightning: dark suit with light running through it
 n=9;const neon=glow('#00a8ff'),bolt=glow('#ffe14a'),shell=std({color:'#171b2b',roughness:.2,metalness:.7});neon.userData.pulse=1;
 add(head,SPH,shell,0,.21,0,.185,.205,.2);add(head,SPH,neon,0,.215,-.062,.165,.045,.15);for(const d of[-1,1])add(head,cone,neon,d*.185,.33,.05,.025,.26,.06).rotation.set(.35,0,-d*.2);
 {const h=new THREE.Shape();[[.05,.2],[-.1,-.02],[-.01,-.02],[-.05,-.2],[.1,.05],[.01,.05]].forEach((q,i)=>i?h.lineTo(...q):h.moveTo(...q));const q=new THREE.ExtrudeGeometry(h,{depth:.03,bevelEnabled:false});add(chest,q,bolt,0,.36,-.225);add(chest,q,bolt,0,.36,.33)}
 for(const l of[AL,AR])for(const h of[0,1])add(l[h],new THREE.TorusGeometry(h?.062:.078,.013,8,20).rotateX(Math.PI/2),neon,0,-.12,0);for(const l of[LL,LR])for(const h of[0,1])add(l[h],new THREE.TorusGeometry(h?.086:.106,.014,8,20).rotateX(Math.PI/2),neon,0,-.16,0);add(hips,new THREE.TorusGeometry(.215,.02,8,28).rotateX(Math.PI/2),neon,0,.09,0,1.080,1,.85);
 OUTFITS.neon=neon}
const WINGC={5:'#c81e2b',6:'#ff7a1f',7:'#d9a520',8:'#ff8a1f',9:'#00a8ff'};
function dress(i=save.skin){const k=SKINS[i],robo=i===4,gold=i===3;mTop.color.set(k[2]);mLeg.color.set(k[3]);mShoe.color.set(k[4]);for(const m of[mTop,mLeg]){m.metalness=robo?.85:gold?.6:i===9?.5:0;m.roughness=robo||gold||i===9?.3:i===6?.45:.82}
 mSkin.color.set(robo?'#59636e':i===8?'#2f9e44':i===6?'#eef1f4':i===9?'#10131f':'#c98d66');mWing.color.set(WINGC[i]||k[2]);mWing.emissive.set(i===9?'#00a8ff':'#000');mWing.emissiveIntensity=i===9?.9:0;mWing.metalness=gold||robo?.6:0;
 hairM.visible=i<5||i===7;capM.visible=brim.visible=i<5;for(const e of eyes)e.visible=i<5||i===7;for(const n of[5,6,7,8,9])for(const m of OUTFITS[n])m.visible=n===i}
let fold=0,lean=0;
function pose(dt){
 const w=phase,sn=Math.sin(w),cs=Math.cos(w),set=(l,a,b,k)=>{l[0].rotation.x+=(a-l[0].rotation.x)*k;l[1].rotation.x+=(b-l[1].rotation.x)*k},k=Math.min(1,dt*18);
 fold+=((mode==='fly'&&state!=='over'?1:0)-fold)*Math.min(1,dt*9);wings.forEach(q=>{const fl=flapT<.28?Math.sin(flapT/.28*Math.PI):0;q.scale.setScalar(.02+fold*.68);q.rotation.z=q.userData.d*(.12-fl*.75);q.visible=fold>.03});jet.visible=fold>.4;jet.scale.y=(flapT<.25?1.600:.6)+R()*.3;
 bub.visible=shield>0;lean+=((x-(lane-1)*LANE)*-.16-lean)*Math.min(1,dt*14);body.rotation.z=lean*-1;
 for(const q of SWING)q.g.rotation[q.ax]=q.base+Math.sin(time*q.sp+q.ph)*q.amp;OUTFITS.neon.emissiveIntensity=1.1+Math.sin(time*9)*.45;
 let pitch=0,hy=.95,by=0;
 if(state==='over'){const q=Math.min(1,deadT*2.200);pitch=q*1.650;set(LL,.9,-.7,k);set(LR,-.3,-1.100,k);set(AL,-2.200,.3,k);set(AR,-1.300,.8,k);by=.12-q*.72}
 else if(mode==='fly'){pitch=-1.080-clamp(vy,-9,9)*.045;set(LL,-.12+sn*.05,-.2,k);set(LR,.05-sn*.05,-.35,k);set(AL,.35,.2,k);set(AR,.35,.2,k);by=.1}
 else if(slide>0&&ground){pitch=1.150;hy=.42;set(LL,1.250,-.15,k);set(LR,.7,-1.150,k);set(AL,-.9,.5,k);set(AR,.6,.4,k)}
 else if(!ground){pitch=-.15;set(LL,vy>0?1.250:.7,vy>0?-1.500:-.6,k);set(LR,vy>0?-.35:.1,-.75,k);set(AL,-1.200,.9,k);set(AR,1.500,.9,k)}
 else{pitch=-.2;hy=.95+Math.abs(cs)*.055-.03;const a=(l,q)=>set(l,Math.sin(q)*1.050+.18,-Math.max(.12,Math.cos(q)*.95+.62),1);a(LL,w);a(LR,w+Math.PI);set(AL,-sn*.95,1.350,1);set(AR,sn*.95,1.350,1)}
 hips.position.y+=(hy-hips.position.y)*k;hips.rotation.y=mode==='run'&&ground?sn*.12:0;chest.rotation.y=-hips.rotation.y*2;body.rotation.x+=(pitch-body.rotation.x)*Math.min(1,dt*13);body.position.y=by;head.rotation.x=-body.rotation.x*.6;
 hero.position.set(x,y,-s);
}

// ================= Building the course
function road(a,b){const l=b-a,m=slab(9.6,.9,l,asphalt,concrete,9.6,9.6,6,2);m.position.y=-.45;const o=new THREE.Group();o.add(m);for(const d of[-1,1]){mesh(UB,metal,o,d*4.65,.62,0,.07,.24,l);for(let q=-l/2+1;q<l/2;q+=4)mesh(UB,metal,o,d*4.65,.28,q,.09,.6,.09,false)}for(let q=-l/2+6;q<l/2;q+=24)mesh(CY,concrete,o,0,-24,q,2.200,46,2.200,false);
 for(let q=-l/2+9;q<l/2;q+=27){const d=q%2>0?1:-1;mesh(CY,metal,o,d*5,3,q,.13,6.500,.13);mesh(UB,metal,o,d*4.200,6.200,q,1.700,.09,.1);mesh(UB,lampM,o,d*3.500,6.130,q,.5,.05,.2,false)}
 put(o,(a+b)/2);pieces.push({a,b,y:0,o})}
function roof(a,b,Y,sink,X=0,w=8.400){const l=b-a,m=slab(w,44,l,roofM,FAC[(a|0)%4],5,5,9.600,13.600);m.position.y=-22;const o=new THREE.Group();o.add(m);const tr=sink?stripes:concrete;for(const d of[-1,1])mesh(UB,tr,o,d*(w/2-.12),.12,0,.24,.24,l);for(const d of[-1,1])mesh(UB,sink?stripes:white,o,0,.012,d*(l/2-.18),w-.5,.03,.36,false);
 if(l>9&&w>5){for(const d of[-1,1])mesh(UB,metal,o,d*4.700,-1.500,d*l*.18,1.100,1.200,1.500)}
 o.position.set(X,Y,0);put(o,(a+b)/2);pieces.push({a,b,y:Y,o,sink,t:0,x:X,w})}
function addObs(kind,S,ln,o,ex){put(o,S);o.position.x=(ln-1)*LANE;obs.push({kind,s:S,home:S,x:(ln-1)*LANE,o,...ex});return o}
const MAKE={
 low(S,l){const o=new THREE.Group();mesh(UB,concrete,o,0,.2,0,2.300,.4,.7);mesh(UB,stripes,o,0,.65,0,2.200,.55,.32);for(const d of[-1,1])mesh(SPH,redL,o,d*.9,1.020,0,.09,.09,.09,false);addObs('low',S,l,o,{len:.5,h:.95})},
 high(S,l){const o=new THREE.Group();for(const d of[-1,1])mesh(UB,metal,o,d*1.200,1.500,0,.12,3,.12);mesh(UB,signM,o,0,2.250,0,2.500,1.500,.14);mesh(UB,white,o,0,2.550,.08,1.500,.13,.02,false);mesh(UB,white,o,-.2,2.200,.08,1.100,.13,.02,false);mesh(UB,stripes,o,0,1.400,0,2.500,.26,.24);addObs('high',S,l,o,{len:.4})},
 truck(S,l){const o=new THREE.Group();mesh(UB,BOX[R()*4|0],o,0,2,0,2.300,2.700,7.500);mesh(UB,dark,o,0,.55,0,1.900,.25,7.800);for(const d of[-1,1])for(const q of[-2.800,-1.700,1.700,2.800])mesh(CY,rubber,o,d*.95,.42,q,.84,.35,.84).rotation.z=Math.PI/2;for(const d of[-1,1])mesh(UB,redL,o,d*.9,.75,3.800,.3,.14,.05,false);mesh(UB,stripes,o,0,.62,3.780,1.400,.16,.05,false);addObs('truck',S,l,o,{len:3.900,h:3.300})},
 car(S,l,sp){const o=new THREE.Group(),m=CARS[R()*5|0],sh=new THREE.Shape();[[-2.100,.35],[-2.150,.8],[-1.250,.95],[-.7,1.420],[.75,1.420],[1.350,.98],[2.050,.85],[2.120,.35]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));const q=carGeo??=new THREE.ExtrudeGeometry(sh,{depth:1.600,bevelEnabled:true,bevelSize:.09,bevelThickness:.12,bevelSegments:3}).translate(0,0,-.8).rotateY(-Math.PI/2);mesh(q,m,o,0,0,0);
  mesh(UB,glass,o,0,1.200,-.02,1.860,.3,1.250);mesh(UB,glass,o,0,1.180,1.060,1.500,.3,.5).rotation.x=.65;for(const d of[-1,1]){for(const k of[-1.300,1.350])mesh(CY,rubber,o,d*.86,.34,k,.68,.28,.68).rotation.z=Math.PI/2;mesh(UB,lampM,o,d*.62,.7,2.150,.36,.13,.08,false)}addObs('car',S,l,o,{len:2.100,h:1.250,sp})},
 bomb(S,l){const o=new THREE.Group();o.userData.mark=mesh(new THREE.RingGeometry(.85,1.200,28).rotateX(-Math.PI/2),markM,o,0,.03,0,1,1,1,false);const b=new THREE.Group();o.add(b);mesh(cap(.3,.7),dark,b,0,.7,0);mesh(CY,redL,b,0,.75,0,.66,.14,.66,false);o.userData.b=b;const f=new THREE.Group();o.add(f);for(let i=0;i<4;i++)mesh(SPH,fireM[i&1],f,(R()-.5)*1.100,.5+i*.5,(R()-.5)*.8,.85-i*.13,.8-i*.1,.8-i*.13,false);o.userData.f=f;f.visible=false;addObs('bomb',S,l,o,{len:.7,h:4});o.visible=false},
 rocket(S,l){const o=new THREE.Group();const g=new THREE.Group();g.position.y=1.100;g.rotation.x=.5;o.add(g);mesh(cap(.17,.6),white,g,0,0,0);mesh(new THREE.ConeGeometry(.18,.35,16),redL,g,0,.62,0);for(const d of[-1,1])mesh(UB,redL,g,d*.22,-.36,0,.24,.24,.05);mesh(SPH,shieldM,o,0,1.100,0,.8,.8,.8,false);addObs('rocket',S,l,o,{len:.8,pick:1})},
 unit(S){const o=new THREE.Group();mesh(UB,metal,o,0,.45,0,4,.9,1);mesh(UB,stripes,o,0,.92,0,4.050,.08,1.050);for(const d of[-1,0,1])mesh(CY,dark,o,d*1.200,.46,.5,.7,.05,.7,false).rotation.x=Math.PI/2;addObs('low',S,1,o,{len:.6,h:.9,wide:1});}
};let carGeo;
const markM=new THREE.MeshBasicMaterial({color:'#ff2a10',transparent:true,opacity:.9}),fireM=['#ff7a1a','#ffd060'].map(c=>new THREE.MeshBasicMaterial({color:c}));
// ---- The helicopter boss, sparks, and the dot that shows where you will meet the next glass wall
const chop=new THREE.Group();scene.add(chop);chop.visible=false;const chM=std({color:'#2b323b',roughness:.4,metalness:.6});
mesh(cap(.95,1.900).rotateX(Math.PI/2),chM,chop,0,0,0);mesh(SPH,glass,chop,0,.15,1.250,.8,.75,.9);mesh(cap(.24,3.200).rotateX(Math.PI/2),chM,chop,0,.35,-3.300);mesh(UB,redL,chop,0,1,-5,.14,1.500,.7);for(const d of[-1,1]){mesh(CY,metal,chop,d*.85,-1.250,0,.12,3,.12).rotation.x=Math.PI/2;mesh(cap(.2,.8).rotateX(Math.PI/2),dark,chop,d*1.500,-.3,.3);mesh(UB,lampM,chop,d*.5,-.55,1.700,.25,.15,.1,false)}
const rotor=new THREE.Group();rotor.position.y=1.250;chop.add(rotor);for(const d of[0,1])mesh(UB,dark,rotor,0,0,0,d?8.500:.28,.06,d?.28:8.500);mesh(CY,metal,chop,0,1,0,.2,.6,.2);
const shot=new THREE.Group();mesh(cap(.16,.7).rotateX(Math.PI/2),white,shot,0,0,0);mesh(SPH,fireM[0],shot,0,0,.6,.25,.25,.5,false);scene.add(shot);shot.visible=false;let shotT=-1;
const BITS=[...Array(48)].map(()=>{const m=new THREE.Mesh(SPH,fireM[0]);m.visible=false;scene.add(m);m.userData={v:new THREE.Vector3(),t:0,r:.1};return m});let bi=0;
function burst(X,Y,Z,n,pow,r,mat){if(quiet)return;for(let i=0;i<n;i++){const m=BITS[bi++%48],u=m.userData;m.material=mat||fireM[i&1];m.position.set(X,Y,Z);u.v.set((R()-.5)*pow,R()*pow*.7,(R()-.5)*pow-v*.7);u.t=.5+R()*.5;u.r=r*(.5+R());m.visible=true}}
const aimM=new THREE.Mesh(new THREE.TorusGeometry(.42,.07,10,28),new THREE.MeshBasicMaterial({color:'#ffffff',depthTest:false,transparent:true,opacity:.9}));aimM.renderOrder=9;scene.add(aimM);
const burstStep=dt=>{for(const m of BITS){const u=m.userData;if(!m.visible)continue;u.t-=dt;if(u.t<=0){m.visible=false;continue}u.v.y-=14*dt;m.position.addScaledVector(u.v,dt);m.scale.setScalar(u.r*Math.min(1,u.t*2.500))}};
function extras(dt){if(!closet)burstStep(dt);
 heliT+=dt;const on=zone&&zone.k==='boss'&&heli===1;if(on||heliT<1.600&&heli===2||heli===3&&heliT<3){chop.visible=true;rotor.rotation.y+=dt*38;const enterT=heli===1?Math.max(0,1-heliT*.8):0,out=heli===3?heliT*heliT*9:0;chop.position.set(Math.sin(time*1.300)*2.400,7+enterT*14+out*.6-(heli===2?heliT*heliT*5:0),-s-21-out*2);chop.rotation.set(-.12,heli===2?heliT*9:Math.sin(time*.9)*.25,Math.cos(time*1.300)*-.16);if(heli===2&&R()<.4)burst(chop.position.x,chop.position.y,chop.position.z,2,7,.5)}else chop.visible=false;
 if(shotT>=0){shotT+=dt*2.200;const k=Math.min(1,shotT);shot.visible=true;shot.position.set(mix(x,chop.position.x,k),mix(y+1,chop.position.y,k)+Math.sin(k*Math.PI)*2,mix(-s,chop.position.z,k));if(k>=1){shotT=-1;shot.visible=false;burst(chop.position.x,chop.position.y,chop.position.z,14,14,.55);sfx.boom();shake=Math.max(shake,.6)}}else shot.visible=false;
 const g=mode==='fly'&&state==='play'?obs.filter(o=>o.kind==='gate'&&o.s>s).sort((a,b)=>a.s-b.s)[0]:null;aimM.visible=!!g&&g.s-s<v*1.700;if(g){aimM.position.set(x,y+.8,-g.s+.4);const c=g.c+(g.off||0),ok=y+.35>c-g.gh/2&&y+1.250<c+g.gh/2&&Math.abs(x-g.gx)<g.gw/2-.3;aimM.material.color.set(ok?'#5dff8a':'#ff4030')}}
function coin(S,X,Y){const o=mesh(COIN,goldM,world,X,Y,-S);o.receiveShadow=false;coins.push({s:S,x:X,y:Y,o})}
function power(S,l,k){const o=new THREE.Group();mesh(SPH,k==='shield'?shieldM:redL,o,0,1.100,0,.5,.5,.5,false);if(k==='magnet')mesh(new THREE.TorusGeometry(.26,.1,10,20,Math.PI),white,o,0,1.050,.35);else mesh(new THREE.OctahedronGeometry(.27),white,o,0,1.100,0);addObs(k,S,l,o,{len:.7,pick:1})}
const glassM=std({color:'#7fc4e8',transparent:true,opacity:.2,roughness:.08,metalness:.3,side:THREE.DoubleSide,depthWrite:false});
function gate(S,c,h,mv,L){const o=new THREE.Group(),X=(L-1)*LANE,w=3.900,bot=c-h/2,top=c+h/2,E=6.200;const pane=(x0,x1,y0,y1)=>{if(x1-x0>.05)mesh(UB,glassM,o,(x0+x1)/2,(y0+y1)/2,0,x1-x0,y1-y0,.25,false)};
 pane(-E,E,-9,bot);pane(-E,E,top,19);pane(-E,X-w/2,bot,top);pane(X+w/2,E,bot,top);
 for(const d of[-1,1]){mesh(UB,stripes,o,X,c+d*(h/2+.15),0,w+.5,.3,.6);mesh(UB,stripes,o,X+d*(w/2+.12),c,0,.26,h+.5,.6);mesh(UB,metal,o,d*E,5,0,.3,28,.5)}
 addObs('gate',S,1,o,{len:.5,c,gh:h,gx:X,gw:w,mv,ph:R()*T})}

const KINDS=['run','fly','jump','boss'];
function grow(){
 while(genS<s+230){const n=genStage,V=speedOf(n),k=KINDS[genKind],a=genS;let b;
  if(k==='run'){
   const rt=Math.max(.68,1.080-(n-1)*.05);b=a+V*11;let p=a+V*(a<1?2:1.300),r0=a<1?-90:a,pw=0;
   while(p<b-V*1.500){
    if(R()<.13+Math.min(.12,n*.012)){const g=Math.min(V*.36,V*.22+n*.35);road(r0,p-g/2);r0=p+g/2;for(let i=0;i<5;i++)coin(p-g/2-1+i*(g+2)/4,0,1.200+Math.sin(i/4*Math.PI)*1.300);p+=V*(rt+.2)+g*.6;continue}
    // one lane always has a way through; harder stages ask for a jump or slide there too
    const free=R()*3|0,busy=Math.min(.95,.45+n*.06);let big=false,row=[];
    for(let l=0;l<3;l++){const q=R();if(l===free)row[l]=n>2&&q<Math.min(.7,(n-2)*.12)?(R()<.5?'low':'high'):'';else row[l]=R()<busy?(q<.38?'truck':q<.38+(n>1?.2:0)?'car':q<.8?'low':'high'):''}
    row.forEach((t,l)=>{if(!t)return;if(t==='truck')big=true;MAKE[t](p+(t==='truck'?3.500:0),l,t==='car'?Math.min(.4,.15+n*.03):0)});
    const X=(free-1)*LANE;if(!pw&&R()<.09&&!row[free]&&n>1){pw=1;power(p,free,R()<.5?'shield':'magnet')}else if(R()<.75)for(let i=0;i<5;i++){const u=i-2;coin(p+u*1.700,X,row[free]==='low'?2.300-u*u*.32:row[free]==='high'?.55:.9)}
    p+=V*rt+(big?6:0)}
   road(r0,b)}
  else if(k==='fly'){
   const f=V*.85,sp=f*Math.max(1.100,1.550-n*.06),h=Math.max(3.800,5.200-n*.17);b=a+f*10;let c=5,L=1;
   for(let p=a+f*1.900;p<b-f*1.800;p+=sp){c=clamp(c+(R()-.5)*Math.min(6,3.600+n*.3),2.200,9.500);L=L===1?(R()<.5?0:2):R()<.8?1:L;gate(p,c,h,n>2?Math.min(.9,(n-2)*.15):0,L);for(const q of[-.12,0,.12])coin(p+sp*q,(L-1)*LANE,c)}}
  else if(k==='boss'){b=a+V*10.500;road(a,b);const st=V*Math.max(.66,1.050-n*.04);let L=1,i=0;for(let p=a+V*2;p<b-V*1.200;p+=st,i++){L=L===1?(R()<.5?0:2):1;const gap=n<2&&R()<.6?R()*3|0:-1;for(let l=0;l<3;l++)if(l!==L&&l!==gap)MAKE.bomb(p,l);if(i%2)MAKE.rocket(p,L);else for(let q=-1;q<2;q++)coin(p+q*1.700,(L-1)*LANE,.9)}}
  else{
   b=a+V*10.500;let p=a,Y=0,first=true,L=1,thin=false;
   while(p<b-V*1.700){const l=V*(first?1.500:mix(Math.max(.55,.95-n*.03),1.250,R())),sink=!first&&n>1&&R()<.3;thin=!first&&!thin&&R()<.35+Math.min(.35,n*.05);if(thin)L=R()*3|0;const X=thin?(L-1)*LANE:0;roof(p,p+l,Y,sink,X,thin?3.200:8.400);if(!first&&!sink&&!thin&&n>1&&l>V*.9&&R()<.5)MAKE.unit(p+l*.74),obs[obs.length-1].o.position.y=Y,obs[obs.length-1].y=Y;else for(let i=1;i<4;i++)coin(p+l*i/4,X,Y+.9);
    p+=l;const g=V*Math.min(.46,.3+n*.018);p+=g;Y=clamp(Y+(R()-.5)*3.200,Math.max(-1.200,Y-1.700),Math.min(3.200,Y+1.200));first=false}
   roof(p,b+.2,Math.min(Y,.0)*0,false);}
  zones.push({k,a,b,n});genS=b;genKind=(genKind+1)%4;if(genKind===0)genStage++}
 const cut=s-26,drop=o=>{world.remove(o);o.traverse(q=>{if(q.userData.own)q.geometry.dispose()})};
 pieces=pieces.filter(p=>p.b>cut||(drop(p.o),0));obs=obs.filter(o=>o.s+o.len>cut&&!o.gone||(drop(o.o),0));coins=coins.filter(c=>c.s>cut&&!c.gone||(world.remove(c.o),0));zones=zones.filter(z=>z.b>cut);
}
// The trip: countries not in the passport yet come first, always in the same order
let route=[],leg=0,goTo=null;
save.been=save.been.filter(c=>LANDS.some(L=>L.code===c));
function plan(){const been=new Set(save.been);let left=LANDS.filter(L=>!been.has(L.code));if(!left.length)left=[...LANDS].sort(()=>R()-.5);if(goTo){left=[goTo,...left.filter(L=>L!==goTo)]}route=[...left,...LANDS.filter(L=>!left.includes(L))];leg=0}
function stamp(){const L=route[leg%route.length];if(quiet||state!=='play'||save.been.includes(L.code))return'';save.been.push(L.code);const n=save.been.length;keep();if(n===LANDS.length){got+=2000;return'The whole world! +2,000 coins'}if(n%5===0){got+=50;return n+' countries! +50 coins'}return''}
function begin(n){plan();
 for(const p of pieces)p.b=-1e9;for(const o of obs)o.gone=1;for(const c of coins)c.gone=1;zones=[];s=0;genS=0;genStage=n;genKind=0;stage=n;mode='run';x=0;y=0;vy=0;lane=1;v=speedOf(n)*.8;score=0;got=0;ts=1;slide=0;ground=true;air=0;buf=0;jumps=0;deadT=0;shield=0;magnet=0;near=0;record=false;fold=0;combo=0;comboT=0;heli=0;shotT=-1;for(const m of BITS)m.visible=false;body.rotation.set(0,0,0);grow();cityReset();theme(route[0])}

// ================= Playing
function act(a){ // 'tap','up','down','left','right'
 if(state!=='play')return;
 if(a==='left'||a==='right'){const l=clamp(lane+(a==='left'?-1:1),0,2);if(l!==lane){
   // leaving a lane at the last moment is a close call: more points and a longer combo
   if(mode==='run'){const o=obs.find(o=>!o.pick&&!o.close&&Math.abs(o.x-(lane-1)*LANE)<1&&o.s-o.len-s>0&&o.s-o.len-s<v*.33);if(o){o.close=1;combo=Math.min(combo+1,20);comboT=6;score+=50*combo;sfx.close();buzz('LIGHT');say('Close! ×'+(1+combo),'')}}
   lane=l;sfx.swish()}return}
 if(mode==='fly'){if(a!=='down'){vy=9.200;flapT=0;sfx.flap()}return}
 if(mode==='run'){if(a==='down'){slide=.62;if(!ground)vy=-19;sfx.swish();return}}
 if(a==='tap'||a==='up')buf=.13}
const floorAt=S=>{let q=null;for(const p of pieces)if((!p.w||Math.abs(x-p.x)<p.w/2+.15)&&S>=p.a-.15&&S<=p.b+.15&&(!q||p.y>q.y))q=p;return q};
let why='';function crash(w=''){why=w;
 if(shield>0){shield=0;near=1.200;sfx.boom();shake=.7;if(mode==='fly')vy=6;return}
 state='over';save.from=1;goTo=null;deadT=0;combo=0;burst(x,y+1,-s,18,12,.22);ts=.35;shake=1.300;sfx.boom();buzz('HEAVY');const pts=Math.round(score);last5=null;if(pts>0){last5={n:save.name,s:pts,g:stage};save.scores.push(last5);save.scores.sort((a,b)=>b.s-a.s);save.scores.length=Math.min(save.scores.length,10);if(!save.scores.includes(last5))last5=null}rank='';submit();record=stage>bestStage||score>save.best;save.best=Math.max(save.best,Math.round(score));save.coins+=got;keep()}
let closet=false,shake=0,bestStage=1,last5=null,target=null;
// The score to beat: a friend's challenge first, then the next one up on this phone.
function aimScore(){const c=[];if(save.rival&&save.rival.s>score)c.push(save.rival);else for(const q of[...save.scores,...top.filter(q=>q.n!==save.name)])if(q.s>score)c.push(q);target=c.sort((a,b)=>a.s-b.s)[0]||null}
function enter(z){
 mode=z.k==='boss'?'run':z.k;if(heli===1){heli=3;heliT=0}if(z.k==='boss'){heli=1;heliHp=3;heliT=0}save.seen[z.k]=(save.seen[z.k]||0)+1;
 // every stage is a new country
 const up=z.n!==stage;if(up){leg++;theme(route[leg%route.length]);stage=z.n;if(!quiet&&stage>save.stage)save.stage=stage;keep();sfx.win();flash()}
 const won=stamp(),kn=save.seen[z.k]<4;if(won){sfx.win();for(let i=0;i<3;i++)burst(x,y+1.500,-s-3,12,9,.1,goldM)}
 const tune='♪ '+songOf(route[leg%route.length]).n,tip=save.mute&&z.k==='run'&&!up&&!quiet?'Sound is off. Turn it on at the top':z.k==='boss'?'Grab 3 rockets to shoot it down':kn?{run:'Swipe left, right, up, down',fly:'Tap to flap, swipe left and right',jump:'Tap to jump, swipe left and right'}[z.k]:'',land=route[leg%route.length].name;
 if(z.k==='run')say(land,won||(up?'Level '+stage+' '+tune:tip||tune));else say({fly:'Fly',jump:'Jump',boss:'Boss!'}[z.k],tip);
 if(z.k==='fly'){vy=12;ground=false;flapT=0;sfx.flap()}if(mode!=='run')slide=0}
let zone=null;
function update(dt){
 time+=dt;const z=zones.find(q=>s>=q.a&&s<q.b)||zones[0];if(z!==zone){zone=z;enter(z)}
 const want=speedOf(stage)*(mode==='fly'?.85:1)*(1+(s-z.a)/(z.b-z.a)*.06);v+=(want-v)*Math.min(1,dt*2);s+=v*dt;comboT-=dt;if(comboT<0)combo=0;score+=v*dt*(1+(stage-1)*.25)*(1+combo*.5);phase+=dt*v*.78;flapT+=dt;near-=dt;shield-=dt;magnet-=dt;buf-=dt;slide-=dt;
 const X=(lane-1)*LANE;x+=(X-x)*Math.min(1,dt*Math.max(15,v*.6));
 if(mode==='fly'){vy-=25*dt;y+=vy*dt;if(y>13){y=13;vy=Math.min(vy,0)}if(s>z.b-v*1.300){y+=(3.200-y)*Math.min(1,dt*4.500);vy=Math.max(vy,-1)}if(y<-5)return crash('low')}
 else{
  const p=floorAt(s);vy-=G*quick()**2*dt;const py=y;y+=vy*dt;
  if(p&&vy<=0&&y<=p.y&&py>p.y-.6){y=p.y;vy=0;ground=true;air=0;jumps=0;if(p.sink&&!p.t)p.t=dt}
  else if(p&&y<p.y-.55&&y>p.y-40){ground=false;shield=0;return crash('wall '+(y-p.y).toFixed(1))}
  else{air+=dt;if(air>.02)ground=false}
  if(buf>0&&(ground||air<.09||mode==='jump'&&jumps<2)){vy=(ground||air<.09?11.600:10.200)*quick();jumps=ground||air<.09?1:2;ground=false;air=1;buf=0;slide=0;sfx.jump();buzz('LIGHT')}
  if(y<-7){shield=0;return crash('fell')}}
 for(const p of pieces)if(p.sink&&p.t>0){p.t+=dt;p.y-=dt*(p.t<1.300?1.100:9);p.o.position.set(p.x+(p.t<1.300?Math.sin(time*60)*.03:0),p.y,p.o.position.z);if(ground&&s>=p.a&&s<=p.b&&p.t<1.300)y=p.y}
 const tall=slide>0&&ground?.75:1.700;
 for(const o of obs){
  if(o.sp){o.s=o.home+clamp((o.home-s)*o.sp,0,9);o.o.position.z=-o.s}if(o.mv){o.off=Math.sin(time*1.700+o.ph)*o.mv;o.o.position.y=o.off}if(o.pick)o.o.rotation.y+=dt*3;if(o.kind==='bomb'){const w=(o.s-s)/v,u=o.o.userData;o.o.visible=w<1.250;u.b.position.y=Math.max(0,w-.3)*26;u.mark.scale.setScalar(1+Math.sin(time*22)*.12);if(w<.3&&!u.f.visible){u.f.visible=true;u.b.visible=false;burst(o.x,1,-o.s,5,9,.3);sfx.bomb()}}if(o.kind==='gate'&&o.s<s-.6||o.kind==='bomb'&&o.s<s-1)o.o.visible=false;
  const d=Math.abs(o.s-s);if(d>o.len+.4||o.gone||o.hit)continue;
  if(o.kind==='gate'){const c=o.c+(o.off||0);if(y+.35<c-o.gh/2||y+1.250>c+o.gh/2||Math.abs(x-o.gx)>o.gw/2-.3){if(near<=0){o.hit=1;crash(o.kind);if(state==='over')return}}continue}
  const dx=Math.abs(o.x-x);if(!o.wide&&dx>1.450)continue;
  if(o.pick){if(y<2.300){o.gone=1;sfx.win();if(o.kind==='rocket'){shotT=0;if(--heliHp<=0&&heli===1){heli=2;heliT=-.45;got+=25;score+=1000*stage;combo=Math.min(combo+3,20);comboT=8;say('Boss down!','+25 coins')}else say(3-heliHp+' / 3','');continue}if(o.kind==='shield')shield=12;else magnet=9;say(o.kind==='shield'?'Shield':'Magnet','')}continue}
  const Y=y-(o.y||0),bad=o.kind==='high'?Y+tall>1.300&&Y<2.900:Y<o.h-.12;
  if(bad&&near<=0){o.hit=1;crash(o.kind);if(state==='over')return}}
 for(const c of coins){if(c.gone)continue;const d=c.s-s;if(magnet>0&&d<13&&d>-2){c.x+=(x-c.x)*dt*9;c.y+=(y+1-c.y)*dt*9;c.s+=(s+.3-c.s)*dt*7;c.o.position.set(c.x,c.y,-c.s)}
  if(d<1.100&&d>-1&&Math.abs(c.x-x)<1.250&&Math.abs(c.y-(y+.95))<1.500){c.gone=1;c.o.visible=false;got++;score+=10;sfx.coin()}}
 grow();for(const c of CITY)c.d.forEach((d,i)=>{if(d.s<s-34)cityPut(c,i,d.s+cityN*8.600)});
}

// ================= Camera and drawing
const cp=new THREE.Vector3(0,5,9),cl=new THREE.Vector3(0,1,-9);let cs=0,side=0,W=0,H=0,dpr=1;
function size(){W=innerWidth||360;H=innerHeight||640;renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()}
function draw(dt){
 const wide=W>H,fl=mode==='fly',yy=fl?y*.92:mode==='jump'?y*.8:y*.55;side+=((fl?1:0)-side)*Math.min(1,dt*4);cs+=(yy-cs)*Math.min(1,dt*9);
 const m=[x*.6,cs+mix(4.300,3,side),mix(7.600,6.800,side),x*.62,cs+mix(1.500,.7,side),-9];
 if(closet){const t=time*.55+2.600;m[0]=Math.sin(t)*3.500;m[1]=1.750;m[2]=Math.cos(t)*3.500;m[3]=0;m[4]=wide?.75:.45;m[5]=0;if(wide){m[0]+=0}}
 else if(state==='menu'){const t=time*.22;m[0]=Math.sin(t)*2.600;m[1]=cs+2.500;m[2]=-5.200;m[3]=0;m[4]=cs+1.500;m[5]=3}
 shake=Math.max(0,shake-dt*2.400);const k=shake*shake*.3;
 cp.set(m[0]+Math.sin(time*70)*k,m[1]+Math.cos(time*61)*k,m[2]);cl.set(m[3],m[4],m[5]);camera.position.set(cp.x,cp.y,cp.z-s);camera.lookAt(cl.x,cl.y,cl.z-s);if(state==='play'||state==='shot')camera.rotateZ(((lane-1)*LANE-x)*-.022);
 const f=(wide?56:70)+clamp((v-14)*.55,0,13);if(Math.abs(camera.fov-f)>.05){camera.fov+=(f-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}
 fill.intensity=closet?2.400:state==='menu'?1.200:0;fill.position.set(cp.x,cp.y+2,cp.z-s);fill.target.position.set(0,1,-s);const d=sun.userData.d;sun.position.set(d[0]*1.500,cs+d[1]*1.500,d[2]*1.500-s-6);sun.target.position.set(0,cs,-s-6);sky.position.copy(camera.position);street.position.z=-s;streetMap.offset.y=wrap(s/44,1);below();placeLand();for(const d of DECO)if(d.s<s-14)d.place(d.s+d.gap*(d.gap===26?4:6));
 for(const c of coins)c.o.rotation.y=time*4+c.s*.3;extras(dt);hero.visible=!(near>0&&near<5&&Math.sin(time*45)>.4&&state==='play');pose(dt);renderer.render(scene,camera)}

// ================= Sound
let ac,out,noise,song;
// iPhones mute web games in silent mode unless the page says that it plays media; older ones need a silent sound file running
let hush=null;
function loud(){try{if(navigator.audioSession){if(navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent)))return;if(!hush){const n=8000,b=new Uint8Array(44+n),d=new DataView(b.buffer),w=(o,t)=>{for(let i=0;i<4;i++)b[o+i]=t.charCodeAt(i)};w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);b.fill(128,44);hush=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));hush.loop=true;hush.setAttribute('playsinline','')}if(!save.mute&&hush.paused)hush.play().catch(()=>{})}catch(e){}}
const LOUD=.8;
let acT=-1,acAt=0;
function wake(){loud();if(ac){const n=performance.now();if(ac.state==='closed'||acT===ac.currentTime&&n-acAt>1500){try{ac.close().catch(()=>{})}catch(e){}ac=null;song=null;acT=-1}else if(acT!==ac.currentTime){acT=ac.currentTime;acAt=n}}if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=save.mute?0:LOUD;{const l=ac.createDynamicsCompressor();l.threshold.value=-6;l.ratio.value=16;l.attack.value=.002;l.release.value=.1;out.connect(l).connect(ac.destination)}if(ac.state!=='running')ac.resume().catch(()=>{});song=band(ac,out);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}catch(e){ac=null}}
function note(f,vol,len,type='sine',at=0,to){if(!ac||state==='menu'&&!closet||quiet)return;const o=ac.createOscillator(),e=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);e.gain.setValueAtTime(vol,t);e.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(e).connect(out);o.start(t);o.stop(t+len+.02)}
function hiss(vol,len,f,type='highpass'){if(!ac||state==='menu'&&!closet||quiet)return;const o=ac.createBufferSource(),q=ac.createBiquadFilter(),e=ac.createGain(),t=ac.currentTime;o.buffer=noise;q.type=type;q.frequency.value=f;e.gain.setValueAtTime(vol,t);e.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(q).connect(e).connect(out);o.start(t,R()*.5);o.stop(t+len)}
let quiet=false,cn=0,lastCoin=0;
const buzz=style=>{try{window.Capacitor?.Plugins?.Haptics?.impact({style})?.catch?.(()=>{})}catch(e){}};
const sfx={coin(){cn=time-lastCoin<.5?Math.min(cn+1,9):0;lastCoin=time;note(880*2**([0,2,4,5,7,9,11,12,14,16][cn]/12),.13,.16,'triangle')},jump(){note(240,.18,.16,'triangle',0,520)},flap(){hiss(.28,.16,700,'bandpass');note(180,.14,.12,'triangle',0,330)},swish(){hiss(.14,.1,2200)},boom(){hiss(.7,.5,500,'lowpass');note(120,.6,.45,'sine',0,30)},close(){note(660,.14,.18,'triangle',0,1320)},bomb(){hiss(.35,.25,420,'lowpass')},win(){[0,4,7,12].forEach((n,i)=>note(440*2**(n/12),.14,.3,'triangle',i*.07))}};
function music(){song?.tick(save.mute||quiet||document.hidden||state==='pause'?'':state==='play'?zone?.k||'run':'calm',stage,Math.min(1,combo/6),here)}

// ================= Screens and controls
function flash(){const e=$('flash');e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
let sayT=0;function say(a,b){if(quiet)return;const e=$('say');e.textContent=a;if(b){const m=document.createElement('small');m.textContent=b;e.append(m)}e.classList.add('on');sayT=b?1.900:1.050}
function hud(){const m=state!=='play'&&!(state==='over'&&deadT<.9);$('menu').hidden=!m||closet;$('tools').style.display=$('passb').style.display=closet?'none':'';if(!m)$('passb').style.display='none';$('hud').style.visibility=m?'hidden':'';$('pause').style.display=state==='play'?'':'none';$('on').style.display=save.mute?'none':'';$('off').style.display=save.mute?'':'none';if(!m)return;
 const over=state==='over',p=state==='pause';$('play').textContent=p?'Continue':over?'Again':'Play';document.querySelector('#menu h1').style.display=over||p?'none':'';$('menu').style.background=over||p?'#0a0c12a6':'';
 const cell=(l,q,n)=>`<div class="${n?'new':''}">${l}<b>${q.toLocaleString()}</b></div>`;$('res').innerHTML=over?cell('Level',stage,stage>bestStage)+cell(record?'New best!':'Score',Math.round(score),record)+cell('Coins',save.coins):save.best?cell('Best level',save.stage)+cell('Best score',save.best)+cell('Coins',save.coins):'';
 $('pick').style.display=p||save.stage<2?'none':'';$('from').textContent='Level '+save.from;$('pass').textContent=`Passport ${save.been.length} / ${LANDS.length}`;$('pass').style.display=p?'none':'';$('less').disabled=save.from<=1;$('more').disabled=save.from>=save.stage;
 $('row').style.display=p?'none':'';const k=SKINS[save.skin],can=SKINS.some((q,i)=>!save.own.includes(i)&&q[1]<=save.coins);$('dot').style.background=k[2];$('skint').textContent=can?'New outfit!':'Outfits';$('skin').className=can?'can':'';$('name').style.display=$('scores').style.display=p?'none':'';$('dare').textContent=over?save.name?rank:'Write a nickname to join the world list':save.rival?`${save.rival.n} scored ${save.rival.s.toLocaleString()}. Beat it!`:'';$('share').hidden=!save.best}
// Keeps the worst words out of nicknames, also when written with numbers. The owner can delete any others.
const RUDE=/fuck|shit|cunt|nigg|fagg|bitch|whore|slut|rape|nazi|hitler|porn|penis|vagina|dick|pussy|fitte|hore|kuk|faen|jævl/i;
const clean=t=>{const n=String(t||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,12);return RUDE.test(n.toLowerCase().replace(/[ _.-]/g,'').replace(/[013457]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[c]))?'':n};
try{const q=new URLSearchParams(location.search),n=clean(q.get('n')),p=Math.floor(+q.get('s'));if(p>0&&p<1e9){save.rival={n:n||'Friend',s:p};keep()}if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}
let top=[],tab='world',passT=-9,rank='';
const newId=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const loadTop=()=>net.top().then(t=>{for(const q of t)q.n=clean(q.n)||'Player';top=t;return t});
loadTop().catch(()=>{});
// Each nickname on this phone has its own place in the world. Without a nickname nothing is sent.
let sending=false;async function submit(){const n=save.name;if(!n||sending)return;const me=save.ids[n]||={id:newId(),best:0,sent:0,g:1};if(last5&&last5.n===n&&last5.s>me.best){me.best=last5.s;me.g=last5.g}keep();if(me.best<=me.sent)return;sending=true;const b=me.best;
 try{await net.send(me.id,n,b,me.g);me.sent=b;keep();const p=await net.place(b);rank=p?`#${p.toLocaleString()} in the world!`:'';await loadTop()}catch(e){rank='No connection. Your score is saved for later.'}
 sending=false;if(state==='over'&&deadT>=.9)hud();if(!$('board').hidden)rows()}
function rows(){const L=$('list'),w=tab==='world';L.textContent='';$('tw').setAttribute('aria-pressed',w);$('tp').setAttribute('aria-pressed',!w);
 const list=w?top.map(q=>({...q,me:!!save.name&&q.n===save.name&&q.s===save.ids[save.name]?.sent})):save.scores.map(q=>({...q,me:q===last5}));if(!w&&save.rival)list.push({...save.rival,f:1});list.sort((a,b)=>b.s-a.s);
 if(!list.length)L.textContent=w?'Nobody is here yet. Be number 1!':'No scores yet. Play one round!';list.forEach((q,i)=>{const d=document.createElement('div');d.className=q.me?'me':q.f?'fr':'';for(const t of[i+1,(q.n||'Player')+(q.f?' (challenge)':''),q.s.toLocaleString()]){const e=document.createElement('span');e.textContent=t;d.append(e)}L.append(d)});
 $('note').textContent=w&&!save.name?'Write a nickname in the menu to join the world list.':''}
async function board(){$('board').hidden=false;rows();if(tab!=='world')return;if(!top.length)$('list').textContent='Loading…';try{await loadTop();if(tab==='world')rows()}catch(e){if(tab==='world'&&!top.length)$('list').textContent='No connection. Try again later.'}}
$('tw').onclick=()=>{tab='world';board()};$('tp').onclick=()=>{tab='phone';rows()};$('scores').onclick=board;
function passport(){const b=new Set(save.been);$('passn').textContent=b.size===LANDS.length?'You have seen the whole world!':`${b.size} of ${LANDS.length} countries. Tap one to start there.`;$('stamps').replaceChildren(...LANDS.map(L=>{const q=document.createElement('button'),f=document.createElement('i'),n=document.createElement('span');q.className=b.has(L.code)?'got':'';if(L===goTo)q.className+=' go';q.setAttribute('aria-label',L.name+(b.has(L.code)?', visited':''));f.style.backgroundPosition=`${L.i%14/13*100}% ${(L.i/14|0)/13*100}%`;n.textContent=L.name;q.append(f,n);q.onclick=()=>{goTo=L;$('passport').hidden=true;zone=null;begin(1);hud()};return q}));$('passport').hidden=false}
$('pass').onclick=passport;$('pshut').onclick=()=>{$('passport').hidden=true};$('shut').onclick=()=>{$('board').hidden=true};submit();
$('name').value=save.name;$('name').oninput=()=>{save.name=clean($('name').value);if(last5)last5.n=save.name;keep()};$('name').onchange=()=>submit();$('name').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')e.target.blur()};
function play(){if(state==='over'&&deadT<.9)return;wake();if(state==='pause'){state='play';hud();return}bestStage=save.stage;$('name').blur();$('board').hidden=true;last5=null;state='play';zone=null;begin(save.from);aimScore();hud()}
function pause(){if(state!=='play')return;state='pause';keep();hud()}
$('play').onclick=play;$('pause').onclick=pause;$('less').onclick=()=>{save.from=Math.max(1,save.from-1);keep();hud()};$('more').onclick=()=>{save.from=Math.min(save.stage,save.from+1);keep();hud()};
let look=0;
function showOutfit(){const k=SKINS[look],own=save.own.includes(look),left=k[1]-save.coins,b=$('buy');dress(look);$('oname').textContent=k[0];$('onum').textContent=`${look+1} / ${SKINS.length}`;$('ocoins').textContent='● '+save.coins.toLocaleString();
 b.textContent=own?look===save.skin?'Wearing it':'Wear':left>0?`● ${k[1].toLocaleString()}`:`Get it for ● ${k[1].toLocaleString()}`;b.className=own&&look===save.skin?'on':left>0&&!own?'far':'';b.disabled=!own&&left>0;$('need').textContent=!own&&left>0?`${left.toLocaleString()} more coins`:''}
function openCloset(){wake();state='menu';quiet=false;zone=null;begin(1);mode='run';closet=true;look=save.skin;$('closet').hidden=false;showOutfit();hud()}
function shutCloset(){closet=false;$('closet').hidden=true;dress();zone=null;begin(1);hud()}
$('skin').onclick=openCloset;$('oshut').onclick=shutCloset;const turn=d=>{look=(look+d+SKINS.length)%SKINS.length;sfx.swish();showOutfit()};$('oless').onclick=()=>turn(-1);$('omore').onclick=()=>turn(1);
$('buy').onclick=()=>{const k=SKINS[look];if(!save.own.includes(look)){if(save.coins<k[1])return;save.coins-=k[1];save.own.push(look);v=0;for(let i=0;i<3;i++)burst(0,1.500,-s,14,9,.09,goldM);sfx.win();buzz('HEAVY')}else sfx.coin();save.skin=look;keep();showOutfit()};
$('snd').onclick=e=>{save.mute=!save.mute;wake();if(out)out.gain.value=save.mute?0:LOUD;if(save.mute)hush?.pause();keep();hud();e.currentTarget.blur()};
$('share').onclick=async()=>{const o=state==='over',text=`🏃🪽 I reached level ${o?stage:save.stage} in Run Fly Jump with ${(o?Math.round(score):save.best).toLocaleString()} points! Can you beat me?`,url='https://ali12reza-max.github.io/hello-hills/rush/?'+new URLSearchParams({n:save.name||'Friend',s:o?Math.round(score):save.best}),done=t=>{$('share').textContent=t;setTimeout(()=>$('share').textContent='Share',1600)};
 try{const P=window.Capacitor?.isNativePlatform?.()&&window.Capacitor.Plugins?.Share;if(P){await P.share({text,url});return}if(navigator.share){await navigator.share({text,url});return}}catch(e){if(e?.name==='AbortError'||/cancel/i.test(e?.message||''))return}
 try{await navigator.clipboard.writeText(text+'\n'+url);done('Copied!')}catch(e){done('Could not copy')}};
// A swipe acts as soon as the finger has moved far enough; a touch that stays put is a tap. In the air modes every touch counts at once.
let t0=null;const cv=$('c');
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play')return;wake();if(mode==='fly')act('tap');t0={fly:mode==='fly',id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(q){}});
cv.addEventListener('pointermove',e=>{if(!t0||t0.id!==e.pointerId)return;const a=e.clientX-t0.x,b=e.clientY-t0.y;if(Math.hypot(a,b)<22)return;if(Math.abs(a)>Math.abs(b))act(a<0?'left':'right');else if(!t0.fly)act(b<0?'up':'down');t0=null});
cv.addEventListener('pointerup',e=>{if(t0&&t0.id===e.pointerId){if(!t0.fly)act('tap');t0=null}});cv.addEventListener('pointercancel',()=>t0=null);cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
const KEY={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'tap',ArrowDown:'down',KeyS:'down'};
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')return state==='play'?pause():state==='pause'?play():0;if(closet){if(e.code==='ArrowLeft')turn(-1);else if(e.code==='ArrowRight')turn(1);else if(e.code==='Escape')shutCloset();return}if(state!=='play'){if((e.code==='Space'||e.code==='Enter')&&!e.target.closest?.('button,input')&&$('board').hidden){e.preventDefault();play()}return}if(KEY[e.code]){e.preventDefault();act(KEY[e.code])}});
addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();hush?.pause()}});for(const e of['touchend','click','keydown'])addEventListener(e,()=>{if(ac&&!document.hidden)wake()},{capture:true,passive:true});addEventListener('resize',size);

// A careful robot runner: plays behind the menu and checks that every course can be finished.
let botS=-9;function bot(){
 if(mode==='fly'){const g=obs.filter(o=>o.kind==='gate'&&o.s+o.len+.5>s).sort((a,b)=>a.s-b.s)[0],c=g?g.c+(g.off||0):4;if(g){const l=Math.round(g.gx/LANE)+1;if(l!==lane)act(l<lane?'left':'right')}if(y<c-(g?g.gh/2-.6:1.150)&&vy<1)act('tap');return}
 if(mode==='jump'){const p=floorAt(s),q=pieces.filter(q=>q.a>s).sort((a,b)=>a.a-b.a)[0],near2=p&&q&&p.b-s<v*.3;if(q&&(near2||!p)){const l=!q.w||q.w>5?lane:Math.round(q.x/LANE)+1;if(l!==lane&&(!ground||!p||p.w>5))act(l<lane?'left':'right')}const u=obs.find(o=>o.wide&&o.s>s&&o.s-s<v*.24+.6);if(ground&&p&&(p.b-s<v*.07+.3||u))act('tap');else if(!ground&&vy<-6&&q&&!p&&q.a-s>v*.06&&jumps<2)act('tap');return}
 const p=floorAt(s);if(p&&ground&&p.b-s<v*.07+.4&&s<zone.b-3)act('up');
 const on=(l,o)=>Math.abs(o.x-(l-1)*LANE)<1,reach=v*.95,cost=[0,1,2].map(l=>{let c=Math.abs(l-lane)*.3;for(const o of obs){if(o.pick||!on(l,o))continue;const d=o.s-o.len-s,rel=o.sp?1.300:1;if(o.s+o.len+.6<s||d>reach*rel)continue;c+=o.kind==='truck'||o.kind==='car'||o.kind==='bomb'?50:4}return c});
 const safe=l=>!obs.some(o=>!o.pick&&on(l,o)&&o.s+o.len+.7>s&&o.s-o.len-s<v*.2);
 const bl=cost.indexOf(Math.min(...cost));if(bl!==lane){const st=lane+Math.sign(bl-lane);if(safe(st)&&cost[lane]>=1)act(bl<lane?'left':'right')}
 for(const o of obs){if(o.pick||!on(lane,o))continue;const d=o.s-o.len-s;if(d<0||d>v*.2+.5)continue;if((o.kind==='low'||o.kind==='car')&&ground)act('up');if(o.kind==='high'&&slide<.1)act('down')}}

let last=0,acc=0,slowF=0,begun=false;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000,dt=Math.min(.05,raw||0);last=t;
 // keep it smooth on weaker phones: first fewer pixels, then no shadows
 if(state==='play'){slowF+=(raw>.024?1:-1.500);if(slowF<0)slowF=0;if(slowF>70){slowF=0;if(dpr>1){dpr=Math.max(1,dpr-.35);size()}else if(trims.visible){trims.visible=traf.visible=trunks.visible=trees.visible=false}else if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;sun.castShadow=false}}}
 try{if(closet){time+=dt;phase+=dt*9;flapT=9;burstStep(dt)}
  else if(state==='play'||state==='menu'){acc=Math.min(acc+dt,.1);while(acc>1/120){acc-=1/120;if(state==='menu'){quiet=true;const c=got;state='play';bot();update(1/120);got=c;if(state==='over'){state='menu';zone=null;begin(1)}else state='menu';quiet=false}else update(1/120);if(state==='over')break}}
  else if(state==='over'){deadT+=dt;time+=dt;if(y>0||mode!=='run'){vy-=G*dt*.6;y=Math.max(mode==='run'?0:-14,y+vy*dt*.6)}if(deadT>=.9&&deadT-dt<.9)hud()}
  if(sayT>0&&(sayT-=dt)<=0)$('say').classList.remove('on');music();draw(dt);
  if(state==='play'){if(target&&score>target.s){if(target===save.rival){say('You beat '+target.n+'!','');sfx.win();save.rival=null;keep()}else if(time-passT>5){passT=time;say('New place!',target.n?'You passed '+target.n:'')}aimScore()}$('beat').textContent=target?`Beat ${target.n||'Player'} ${target.s.toLocaleString()}`:'';$('score').textContent=Math.round(score).toLocaleString();$('stage').textContent='Level '+stage+' · '+here.name;$('coins').textContent='● '+got+(combo?'   ×'+(1+combo*.5):'');const i=KINDS.indexOf(zone.k);$('track').firstChild.style.width=((i+clamp((s-zone.a)/(zone.b-zone.a),0,1))/4*100)+'%'}
 }catch(e){console.error(e)}}
ready.then(()=>{FLAGS.src='flags.webp?v=2';dpr=Math.min(devicePixelRatio||1,2);size();dress();begin(1);hud();requestAnimationFrame(frame)});
// Small handle for checking the game by script.
window.rfj={save,info:()=>({state,mode,stage,s:Math.round(s),y:+y.toFixed(1),score:Math.round(score),got,heli,heliHp,combo,calls:renderer.info.render.calls,tris:renderer.info.render.triangles}),
 run(n,maxStages=1){quiet=true;const keepSave=JSON.stringify(save);state='play';zone=null;begin(n);let t=0;while(state==='play'&&stage<n+maxStages&&t<400){bot();update(1/120);t+=1/120}const r={n,ok:state==='play',t:Math.round(t),mode,why,at:stage,s:Math.round(s),frac:+((s-zone.a)/(zone.b-zone.a)).toFixed(2)};Object.assign(save,JSON.parse(keepSave));quiet=false;state='menu';zone=null;begin(1);hud();return r},
 all(a,b){let slow=0;for(const L of LANDS.slice(a,b)){const t=performance.now();theme(L);slow=Math.max(slow,performance.now()-t)}state='shot';draw(1);return[a,here.name,Math.round(slow)]},
 trip(t){state='play';zone=null;begin(1);for(let i=0;i<t*120&&state==='play';i++){bot();update(1/120)}return[save.been.length,here.name,state,got]},
 look(n,k,t,code){if(code)goTo=LANDS.find(L=>L.code===code);state='play';zone=null;quiet=true;save.seen={};begin(n);for(let q=0;q<9;q++){let i=0;while(state==='play'&&!(zone&&zone.k===k&&s>zone.a+v*t)&&i++<9000){bot();update(1/120)}if(state==='play')break;state='play';zone=null;begin(n)}quiet=false;hud();state='shot';draw(1);draw(1);draw(1);return[mode,state]}};
