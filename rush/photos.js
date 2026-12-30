// The realistic look: photo surfaces, real windows, photo skies, leafy trees and rocky mountains.
import * as THREE from './lib/three.module.min.js';
const R=Math.random,IMG={},TEX={};
const NAMES=['plaster','brick','stone','wood','mud','tile','slate','grass','sand','snow','rock','asphalt'],SKIES=['clear','sunset','night','dusk','cloudy','golden','desert','winter','lagoon'];
// where the sun is in each sky photo, from 0 to 1 around the horizon
export const SUN={clear:.601,sunset:.679,night:.604,dusk:.601,cloudy:.582,golden:.570,desert:.600,winter:.604,lagoon:.720};
const load=(n,wrap)=>new Promise(ok=>{const i=new Image(),t=TEX[n]=new THREE.Texture(i);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=wrap;t.anisotropy=6;if(wrap!==THREE.RepeatWrapping){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.anisotropy=1}
 i.onload=()=>{t.needsUpdate=true;ok()};i.onerror=()=>{const c=document.createElement('canvas');c.width=c.height=4;const g=c.getContext('2d');g.fillStyle='#b3b3b3';g.fillRect(0,0,4,4);t.image=c;t.needsUpdate=true;ok()};i.src=new URL(`photos/${n}.jpg?v=2`,import.meta.url).href;IMG[n]=i});
export const ready=Promise.all([...NAMES.map(n=>load(n,THREE.RepeatWrapping)),...SKIES.map(n=>load('sky-'+n,THREE.ClampToEdgeWrapping))]);
export const photoTex=n=>TEX[n];
const SIZE={plaster:4.500,brick:1.900,stone:3.400,wood:2.300,mud:3.600,tile:2.600,slate:2.800,grass:6,sand:9,snow:9,rock:15,asphalt:6};

// Lays a photo over any shape at its true size. Options: slope (roofs: rows follow the slope), snow (white peaks), far (stays visible in the haze), bump
export function photo(m,name,o={}){const u={ph:{value:TEX[name]},phS:{value:1/(o.size||SIZE[name])}};m.userData.photo=u;
 const big=['grass','sand','snow','rock'].includes(name);
 m.onBeforeCompile=q=>{Object.assign(q.uniforms,u);
  q.vertexShader='varying vec3 vWp,vLp,vWn;varying float vH;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {mat4 wm=modelMatrix;
 #ifdef USE_INSTANCING
 wm=modelMatrix*instanceMatrix;
 #endif
 vec4 p=wm*vec4(position,1.);vWp=p.xyz;vLp=p.xyz-wm[3].xyz;vec3 k=vec3(dot(wm[0].xyz,wm[0].xyz),dot(wm[1].xyz,wm[1].xyz),dot(wm[2].xyz,wm[2].xyz));vWn=mat3(wm)*(normal/max(k,vec3(1e-6)));vH=position.y+.5;}`);
  let f=q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 phC;${o.slope?`{vec3 n=normalize(vWn);vec3 t=normalize(vec3(-n.z,0.,n.x)+vec3(1e-4,0.,0.));vec3 b=cross(t,n);phC=texture2D(ph,vec2(dot(vLp,t),-dot(vLp,b))*phS).rgb;}`
 :`{vec3 w=pow(abs(normalize(vWn)),vec3(6.));w/=w.x+w.y+w.z;vec2 a=vWp.zy*phS,b=vWp.xz*phS,c=vWp.xy*phS;phC=texture2D(ph,a).rgb*w.x+texture2D(ph,b).rgb*w.y+texture2D(ph,c).rgb*w.z;${big?'vec3 d=texture2D(ph,b*.19+.3).rgb*w.y+texture2D(ph,a*.23+.1).rgb*w.x+texture2D(ph,c*.23+.6).rgb*w.z;phC=mix(phC,phC*d*2.23,.75);':''}}`}
 float phH=dot(phC,vec3(.333));diffuseColor.rgb*=phC*2.23;${o.snow?'{float k=smoothstep(.0,.16,vH-'+o.snow+'+(phH-.45)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.94,1.),k);}':''}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(phH)*r1+dFdy(phH)*r2);normal=normalize(abs(dt)*normal-gr*${(o.bump??.12).toFixed(3)}*smoothstep(70.,20.,-0.+vViewPosition.z));}`);
  if(o.far)f=f.replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replaceAll('vFogDepth',`(vFogDepth*${o.far})`));
  q.fragmentShader='uniform sampler2D ph;uniform float phS;varying vec3 vWp,vLp,vWn;varying float vH;\n'+f};
 m.customProgramCacheKey=()=>'ph'+big+(o.slope||'')+(o.snow||'')+(o.far||'')+(o.bump??'');return m}
export const swap=(m,name)=>{const u=m.userData.photo;u.ph.value=TEX[name];u.phS.value=1/SIZE[name]};

// ---- Houses: photo walls with real windows, four across and four floors up (9.6 by 13.6 metres)
const N=4,W=1024,cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const KIND={ // wall photo, window width and height (of its cell), what surrounds it
 euro:['plaster',.44,.56,'frame shutters sill'],nordic:['wood',.46,.5,'frame sill cross'],sash:['brick',.44,.58,'frame sill lintel sash'],paris:['plaster',.42,.74,'frame rail lintel tall'],arch:['mud',.36,.5,'arch deep'],india:['plaster',.42,.56,'arch frame sill'],
 lattice:['plaster',.6,.5,'lattice beam'],shutter:['wood',.46,.5,'shutters frame sill'],latin:['plaster',.44,.62,'frame shutters rail'],simple:['mud',.42,.46,'frame sill bars'],office:['plaster',.82,.72,'big'],glass:['plaster',.94,.84,'big sheet']};
const FAC={};
export function facade(kind){if(FAC[kind])return FAC[kind];const[wall,ww,wh,what]=KIND[kind],has=q=>what.includes(q);
 const[cm,g]=cv(W,W),[cb,b]=cv(W/2,W/2),[cr,r]=cv(W/2,W/2),[ce,e]=cv(W/2,W/2);for(const q of[b,r,e])q.scale(.5,.5);
 const sz=SIZE[wall],nx=Math.max(1,Math.round(9.600/sz)),ny=Math.max(1,Math.round(13.600/sz));for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)g.drawImage(IMG[wall].naturalWidth?IMG[wall]:TEX[wall].image,i*W/nx,j*W/ny,W/nx+.5,W/ny+.5);
 // height comes from the photo itself, so bricks and planks stand out
 b.filter='none';b.drawImage(cm,0,0);b.fillStyle='rgba(150,150,150,.45)';b.fillRect(0,0,W,W);r.fillStyle='#ffd800';r.fillStyle='rgb(255,225,0)';r.fillRect(0,0,W,W);e.fillStyle='#000';e.fillRect(0,0,W,W);
 // soft dirt running down
 for(let i=0;i<26;i++){const x=R()*W,w=10+R()*60,y=R()*W,h=120+R()*300,q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'rgba(50,40,30,0)');q.addColorStop(.15,`rgba(50,40,30,${.05+R()*.1})`);q.addColorStop(1,'rgba(50,40,30,0)');g.fillStyle=q;g.fillRect(x,y,w,h)}
 const C=W/N,box=(q,c,x,y,w,h)=>{q.fillStyle=c;q.fillRect(x,y,w,h)},part=(c,z,x,y,w,h,mask=0,ro=150)=>{box(g,c,x,y,w,h);box(b,`rgb(${z},${z},${z})`,x,y,w,h);box(r,`rgb(${mask},${ro},0)`,x,y,w,h)};
 const shade=(x,y,w,h,a,down=1)=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(down?0:1,`rgba(0,0,0,${a})`);q.addColorStop(down?1:0,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x,y,w,h)};
 const wood=['#f1eee6','#e9e4d8','#f6f3ec'],sh=['#3f5a4a','#5b4636','#4a5f73','#6d3f33'];const shut=sh[R()*4|0];
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const w=C*ww,h=C*wh,x=i*C+(C-w)/2,y=j*C+C*(has('tall')?.12:has('big')?.12:.2),lit=R()<.45,fr=wood[R()*3|0];
  const path=q=>{q.beginPath();if(has('arch')){q.moveTo(x,y+h);q.lineTo(x,y+h*.34);q.quadraticCurveTo(x,y+h*.06,x+w/2,y);q.quadraticCurveTo(x+w,y+h*.06,x+w,y+h*.34);q.lineTo(x+w,y+h)}else q.rect(x,y,w,h);q.closePath()};
  // surround standing out from the wall
  if(has('frame')){g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=10;g.shadowOffsetX=4;g.shadowOffsetY=7;g.lineWidth=20;g.strokeStyle=has('arch')?'#efe4d0':fr;path(g);g.stroke();g.restore();for(const[q,c]of[[b,'#f4f4f4'],[r,'rgb(0,170,0)']]){q.lineWidth=20;q.strokeStyle=c;path(q);q.stroke()}}
  // glass: dark room, sky mirrored on top, curtains at some
  g.save();path(g);g.clip();const d=g.createLinearGradient(x,y,x+w*.35,y+h);const cool=has('big');d.addColorStop(0,cool?'#8fb0c6':'#7d95a6');d.addColorStop(.42,cool?'#4f7187':'#3c4d59');d.addColorStop(.46,'#26323b');d.addColorStop(1,'#151b20');g.fillStyle=d;g.fillRect(x,y,w,h);
  if(!cool&&R()<.55){const cw=w*(.16+R()*.16);for(const s of[0,1]){const X=s?x+w-cw:x;for(let k=0;k<6;k++)box(g,k&1?'rgba(226,218,200,.75)':'rgba(196,186,166,.75)',X+k*cw/6,y,cw/6+.5,h)}}
  if(cool&&R()<.4)box(g,'rgba(220,220,212,.5)',x,y,w,h*(.2+R()*.4));shade(x,y,w,h*.3,.7);const q=g.createLinearGradient(x,0,x+w*.2,0);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x,y,w,h);g.restore();
  b.save();path(b);b.clip();box(b,'#0c0c0c',x,y,w,h);b.restore();r.save();path(r);r.clip();box(r,'rgb(0,28,150)',x,y,w,h);r.restore();
  if(lit){e.save();path(e);e.clip();const l=e.createRadialGradient(x+w/2,y+h*.35,4,x+w/2,y+h*.5,h*.8);const c=['255,196,120','255,214,160','255,176,96','222,232,255'][R()*4|0];l.addColorStop(0,`rgba(${c},1)`);l.addColorStop(1,`rgba(${c},.42)`);e.fillStyle=l;e.fillRect(x,y,w,h);e.restore()}
  // bars between the panes
  const bar=(X,Y,a,c,col=fr)=>{part(col,205,X,Y,a,c,0,150);box(g,'rgba(0,0,0,.35)',X,Y+c,a,2);box(e,'#000',X,Y,a,c)};
  if(has('lattice')){for(let k=0;k<=6;k++)bar(x+k*w/6-3,y,6,h,'#5a3a26');for(let k=0;k<=4;k++)bar(x,y+k*h/4-3,w,6,'#5a3a26')}
  else if(has('sheet')){bar(x+w/2-3,y,6,h,'#59666f');}
  else if(has('big')){for(let k=0;k<=3;k++)bar(x+k*w/3-4,y,8,h,'#6a747b');bar(x,y+h*.72,w,7,'#6a747b');bar(x,y-4,w,8,'#6a747b');bar(x,y+h-4,w,8,'#6a747b')}
  else if(has('sash')){bar(x+w/2-3,y,6,h);bar(x,y+h/2-5,w,10);bar(x,y+h*.25-2,w,5);bar(x,y+h*.75-2,w,5)}
  else if(has('bars')){bar(x+w/2-3,y,7,h,'#4f6f7a');bar(x,y+h/2-3,w,6,'#4f6f7a')}
  else if(has('deep')){for(let k=1;k<4;k++)bar(x+k*w/4-2,y+h*.2,5,h*.8,'#4a3526');bar(x,y+h*.55,w,5,'#4a3526')}
  else{bar(x+w/2-4,y,8,h);bar(x,y+h*(has('cross')?.36:.3),w,7);if(has('tall'))bar(x,y+h*.62,w,5)}
  if(has('shutters')){const s=w*.42;for(const X of[x-s-9,x+w+9]){g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=7;g.shadowOffsetX=3;g.shadowOffsetY=5;box(g,shut,X,y-4,s,h+8);g.restore();part(shut,225,X,y-4,s,h+8,0,170);for(let k=0;k<17;k++){const Y=y+5+k*(h-6)/17;box(g,'rgba(0,0,0,.32)',X+5,Y,s-10,3);box(g,'rgba(255,255,255,.12)',X+5,Y+3,s-10,2);box(b,'#777',X+5,Y,s-10,3)}}}
  if(has('lintel')){part('#d9d0bf',245,x-20,y-30,w+40,20,0,210);shade(x-20,y-10,w+40,10,.5)}
  if(has('sill')){part('#d6cfc2',250,x-16,y+h+6,w+32,13,0,200);shade(x-16,y+h+19,w+32,22,.5);for(let k=0;k<3;k++){const X=x+R()*w;shade(X,y+h+19,5+R()*9,50+R()*70,.22)}
   if(what==='frame shutters sill'&&R()<.4)for(let k=0;k<46;k++){g.fillStyle=k<26?['#3f6b34','#557f3f','#2f5428'][k%3]:['#d8384a','#f0f0ec','#e8803a','#d64f8a'][(i+j)%4];g.beginPath();g.arc(x+4+R()*(w-8),y+h+2-R()*17+(k<26?4:0),3+R()*3.500,0,7);g.fill()}}
  if(has('rail')){box(g,'rgba(0,0,0,.35)',x-22,y+h+4,w+44,16);part('#cfc8ba',250,x-24,y+h,w+48,9,0,200);const c='#1c1d20';for(let k=0;k<=12;k++)part(c,235,x-20+k*(w+38)/12,y+h*.66,3,h*.34,0,120);part(c,240,x-22,y+h*.65,w+44,5,0,120);part(c,240,x-22,y+h*.93,w+44,4,0,120)}
  if(has('beam')){part('#5a3a26',240,i*C,j*C+C*.86,C,15,0,190);shade(i*C,j*C+C*.86+15,C,20,.45);part('#5a3a26',240,i*C-7,j*C,14,C,0,190)}
  else if(!has('big')&&!has('deep')&&wall==='plaster'&&j%2===0){box(g,'rgba(255,255,255,.3)',i*C,j*C+3,C,11);box(b,'#eee',i*C,j*C+3,C,11);shade(i*C,j*C+14,C,16,.35)}}
 const t=(c,s)=>{const q=new THREE.CanvasTexture(c);q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;if(s)q.colorSpace=THREE.SRGBColorSpace;return q};return FAC[kind]={map:t(cm,1),bumpMap:t(cb),roughnessMap:t(cr),emissiveMap:t(ce,1)}}
// One material per wall colour; the pictures are changed when the country changes
export function wallMat(){const m=new THREE.MeshStandardMaterial({emissive:0xffffff,emissiveIntensity:.2,roughness:1,metalness:1,bumpScale:3.500});
 m.onBeforeCompile=o=>{o.vertexShader=o.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 #ifdef USE_INSTANCING
 {vec3 z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec2 k=vec2(max(1.,floor((abs(normal.x)>.5?z.z:z.x)/2.9+.3)),max(1.,floor(z.y/3.4+.5)))/4.;vec2 h=floor(fract(vec2(instanceMatrix[3].z*.137,instanceMatrix[3].z*.0713))*4.)/4.;
 vec2 a=uv*k+h;vMapUv=a;vEmissiveMapUv=a;vBumpMapUv=a;vRoughnessMapUv=a;vMetalnessMapUv=a;}
 #endif`);
  // the wall takes the house colour; window frames, glass and shutters keep their own
  o.fragmentShader=o.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float k=texture2D(roughnessMap,vRoughnessMapUv).r;diffuseColor.rgb=mix(sampledDiffuseColor.rgb,min(diffuseColor.rgb*2.1,vec3(.92)),k);}')};
 m.customProgramCacheKey=()=>'wall';return m}
// Phones have little memory: only the latest seven kinds of house stay loaded
const used=[];
export function dressWall(m,kind){const f=facade(kind);const i=used.indexOf(kind);if(i>=0)used.splice(i,1);used.push(kind);while(used.length>7){const k=used.shift();for(const t of Object.values(FAC[k])){t.dispose();t.image.width=t.image.height=0}delete FAC[k]}Object.assign(m,f,{metalnessMap:f.roughnessMap})}

// ---- Trees with real leaves: many small cards around the crown
const leafTex=(draw)=>{const[c,g]=cv(512,512);draw(g);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const blade=(g,x,y,a,l,w,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.45,-w,l,0);g.quadraticCurveTo(l*.45,w,0,0);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.200;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
const tone=(d)=>{const v=d*(.75+R()*.4);return`rgb(${v*235|0},${v*245|0},${v*190|0})`};
let leafy,needle,frond;
const DRAW={leafy:()=>leafy??=leafTex(g=>{g.lineWidth=5;g.strokeStyle='#54442f';for(let i=0;i<9;i++){const a=R()*6.300;g.beginPath();g.moveTo(256,256);g.lineTo(256+Math.cos(a)*190,256+Math.sin(a)*190);g.stroke()}for(let i=0;i<620;i++){const a=R()*6.300,q=Math.sqrt(R())*205,k=i/620;blade(g,256+Math.cos(a)*q,256+Math.sin(a)*q,a+R()*2.400-1.200,30+R()*20,8+R()*5,tone(.42+k*.6))}}),
 needle:()=>needle??=leafTex(g=>{const br=(x,y,a,l,w)=>{g.strokeStyle='#5a4632';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();for(let i=0;i<l/2.200;i++){const k=i*2.200/l,X=x+Math.cos(a)*l*k,Y=y+Math.sin(a)*l*k;for(const d of[-1,1]){g.strokeStyle=tone(.45+R()*.5);g.lineWidth=2.600;g.beginPath();g.moveTo(X,Y);const q=a+d*(.75+R()*.3),n=20+R()*10;g.lineTo(X+Math.cos(q)*n,Y+Math.sin(q)*n);g.stroke()}}};for(let i=0;i<9;i++)for(const d of[-1,1])br(256,30+i*47,Math.PI/2+d*(1.050-i*.03),90+i*14>205?205:90+i*14,3);br(256,10,Math.PI/2,470,7)}),
 frond:()=>frond??=leafTex(g=>{g.strokeStyle='#8a8f55';g.lineWidth=9;g.beginPath();g.moveTo(256,512);g.lineTo(256,6);g.stroke();for(let i=0;i<64;i++){const y=500-i*7.700,l=235*Math.sin(Math.min(1,(i+7)/24)*1.570)*(1-Math.max(0,i-38)/36);for(const d of[-1,1])blade(g,256,y,d>0?-.55+R()*.14:Math.PI+.55-R()*.14,l,8,tone(.55+R()*.45))}})};
function cards(list){const P=[],Nn=[],U=[],I=[];const v=new THREE.Vector3();for(const c of list){const o=P.length/3;for(const[a,b]of c.pts?c.pts.map((_,i)=>[i,0]):[[-1,-1],[1,-1],[1,1],[-1,1]]){if(c.pts){v.copy(c.pts[a].p);U.push(...c.pts[a].uv)}else{v.set(a*c.s/2,b*c.s/2*(c.k||1),0).applyEuler(c.r).add(c.p);U.push((a+1)/2,(b+1)/2)}P.push(v.x,v.y,v.z);const n=c.n?c.n:v.clone().sub(c.c);n.normalize();Nn.push(n.x,n.y,n.z)}for(let i=0;i<(c.pts?c.pts.length/2-1:1);i++)I.push(o+i*2,o+i*2+1,o+i*2+2,...(c.pts?[o+i*2+1,o+i*2+3,o+i*2+2]:[o,o+2,o+3]))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),GEO={};
// crown geometries: about one metre in radius, standing on 0
export function crown(kind){if(GEO[kind])return GEO[kind];const L=[];
 if(kind==='round')for(let i=0;i<34;i++){const y=1-2*(i+.5)/34,a=i*2.400,q=Math.sqrt(1-y*y),k=.5+R()*.22;L.push({p:V(Math.cos(a)*q*k,.95+y*k*.85,Math.sin(a)*q*k),s:.95+R()*.3,r:new THREE.Euler(R()*6.300,R()*6.300,R()*6.300),c:V(0,.7,0)})}
 if(kind==='fir')for(let j=0;j<9;j++){const q=1-j/9.500,n=9-(j>>1);for(let i=0;i<n;i++){const a=i/n*6.283+j*.7,s=1.150*q+.16,d=V(Math.cos(a),0,Math.sin(a)),y=.3+j*.36,w=s*.42;const e=(t,h,u,vv)=>({p:V(d.x*t-d.z*u,h,d.z*t+d.x*u),uv:[.5+u/w*.5,vv]});L.push({pts:[e(0,y+.12,-w,1),e(0,y+.12,w,1),e(s*.55,y-.02,-w,.5),e(s*.55,y-.02,w,.5),e(s,y-.3*q-.1,-w,.05),e(s,y-.3*q-.1,w,.05)],n:V(d.x,.9,d.z)})}}
 if(kind==='palm')for(let i=0;i<15;i++){const a=i/15*6.283+R()*.3,up=i%3*.22,d=V(Math.cos(a),0,Math.sin(a)),w=.26,P=[];for(let k=0;k<5;k++){const t=k/4,x=t*1.250,h=up*1.500*Math.sin(t*2.200)+.16*Math.sin(t*3)-t*t*(.75-up*.6);P.push({p:V(d.x*x-d.z*w,h-.07,d.z*x+d.x*w),uv:[0,t]},{p:V(d.x*x+d.z*w,h-.07,d.z*x-d.x*w),uv:[1,t]})}L.push({pts:P,n:V(d.x*.6,1,d.z*.6)})}
 return GEO[kind]=cards(L)}
export function leafMat(kind){const m=new THREE.MeshStandardMaterial({map:DRAW[{round:'leafy',fir:'needle',palm:'frond'}[kind]](),alphaTest:.42,side:THREE.DoubleSide,roughness:.85});setLeaf(m,kind);
 m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  // light shining through the leaves
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.16;')};m.customProgramCacheKey=()=>'leaf';return m}
export const setLeaf=(m,kind)=>{m.map=DRAW[{round:'leafy',fir:'needle',palm:'frond'}[kind]]()};
export const treeOf=g=>g==='w'?'fir':g==='g'?'round':'palm';

// ---- A mountain with ridges and gullies, one high and one in radius, centred on its half height
let peak;export function PEAK(){if(peak)return peak;const A=44,B=16,P=[],I=[];const n=(a,r)=>Math.abs(Math.sin(a*2.500+r*2.200))*.5+Math.abs(Math.sin(a*5.500-r*5+1))*.28+Math.abs(Math.sin(a*11+r*9))*.13;
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const r=j/B,a=i%A/A*6.283185,d=n(Math.round(a*1e4)/1e4>6.28?0:a,r),rr=r*(1+.16*Math.sin(a*3+1)*r+.1*Math.sin(a*7)*r);const seam=Math.min(1,Math.min(i,A-i)/4),dd=d*seam+.45*(1-seam);P.push(Math.cos(a)*rr,Math.pow(1-r,1.350)*(1-.12*(1-r))-dd*.34*Math.sin(Math.min(1,r*1.300)*3.1416)-.5+.04*Math.sin(a*2)*(1-r),Math.sin(a)*rr)}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const o=j*(A+1)+i;I.push(o,o+1,o+A+1,o+1,o+A+2,o+A+1)}
 peak=new THREE.BufferGeometry();peak.setAttribute('position',new THREE.Float32BufferAttribute(P,3));peak.setIndex(I);peak.computeVertexNormals();return peak}

// ---- Sky: the photo turned so that its sun stands where the light comes from; the haze takes its colour from the horizon ahead
export function air(name,d){const rot=SUN[name]-Math.atan2(d[2],d[0])/6.283185,[,g]=cv(64,20),i=TEX['sky-'+name].image;g.drawImage(i,0,0,64,20);const at=(u,y,h,w=5)=>{let q=[0,0,0],n=0;for(let k=-w;k<=w;k++){const D=g.getImageData((((Math.round(u*64)+k)%64)+64)%64,y,1,h).data;for(let j=0;j<h;j++){for(let c=0;c<3;c++)q[c]+=D[j*4+c];n++}}return new THREE.Color().setRGB(...q.map(v=>v/n/255),THREE.SRGBColorSpace)};
 return{map:TEX['sky-'+name],rot,haze:at(rot-.25,15,4),high:at(rot-.25,2,6,20)}}
export const SKYFRAG=`uniform sampler2D ph;uniform float rot,gain;uniform vec3 haze;varying vec3 p;void main(){vec3 q=normalize(p);float u=atan(q.z,q.x)/6.283185+rot,v=asin(clamp(q.y,0.,1.))/1.570796;vec3 k=texture2D(ph,vec2(u,v)).rgb;k=mix(haze,k,smoothstep(-.01,.15,q.y))*gain;gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
