// The soundtrack, played live by code: the song of the country you are in, with a band that changes with the part of the game.
import {songOf} from './songs.js?v=2';
import {VOICES} from './voices.js?v=1';
// drums on 16 steps (12 in three-time): K kick, S snare, o low drum, t high drum, h shaker, b bell, g gong
const BEAT={rock:['K...S...K.K.S...','h.h.h.h.h.h.h.h.'],march:['K...S...K...S.SS','..t...t...t...t.'],polka:['K...K...K...K...','..S...S...S...S.'],jig:['K..S..K..S..','h.hh.hh.hh.h'],waltz:['K...S...S...','h...h...h.h.'],latin:['K..K..K.K..K..K.','h.b.hbh.b.h.hbh.'],
 balkan:['K..K..S.K..KS.S.','h.h.h.h.h.h.h.h.'],arab:['o.t...t.o...t.tt','h..h..h.h..h..h.'],dhol:['o..to.t.o.ot.tt.','h.h.h.h.h.h.h.h.'],taiko:['o.......o..o....','..t...t.....t.t.'],gong:['g.......o.......','t.t.t.t.t.t.t.tt'],samba:['K..KK..KK..KK..K','h.thh.thhth.h.th'],
 tango:['K...K...K...K.S.','......h.......h.'],africa:['o..o..o...o.o...','t.h.th.ht.h.th.h'],island:['K.....S.K.K...S.','..h...h...h...h.']};
const VOICE={fife:['triangle',5200,1,.02],bassoon:['sawtooth',1300,0,.02],koto:['triangle',4200,2],accordion:['square',2600,0,.02,9],flute:['sine',0,1,.05],fiddle:['sawtooth',3000,1,.04,5],brass:['sawtooth',2600,0,.02,6],reed:['square',1900,1,.03],bell:['sine',0,3],erhu:['sawtooth',2100,1,.06],synth:['square',2600,0,.01,6],pluck:['sawtooth',2800,2],oud:['sawtooth',2000,2],sitar:['sawtooth',4200,2,.004,4],pan:['triangle',2600,1,.04],kalimba:['sine',0,3],steel:['triangle',5000,3]};
export function band(ac,dest){
 const noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const mix=ac.createGain(),squash=ac.createDynamicsCompressor(),duck=ac.createGain(),echo=ac.createDelay(1),fb=ac.createGain(),wet=ac.createGain();
 mix.gain.value=.8;squash.threshold.value=-16;squash.ratio.value=5;squash.attack.value=.004;squash.release.value=.14;mix.connect(squash).connect(dest);
 duck.connect(mix);echo.connect(fb).connect(echo);echo.connect(wet).connect(mix);fb.gain.value=.34;wet.gain.value=.3;
 const hz=n=>220*2**(n/12);
 function tone(t,f,len,vol,{type='sawtooth',cut=0,to=0,det=0,a=.005,out=duck,send=0,slide=0}={}){const e=ac.createGain();e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(vol,t+a);e.gain.setValueAtTime(vol,Math.max(t+a,t+len*.55));e.gain.exponentialRampToValueAtTime(.0004,t+len);
  let q=e;if(cut){const l=ac.createBiquadFilter();l.type='lowpass';l.Q.value=2;l.frequency.setValueAtTime(cut,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+len);l.connect(e);q=l}
  for(const d of det?[-det,det]:[0]){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len);o.detune.value=d;o.connect(q);o.start(t);o.stop(t+len+.03)}
  e.connect(out);if(send){const s=ac.createGain();s.gain.value=send;e.connect(s).connect(echo)}}
 function hit(t,len,vol,f,type='highpass'){const o=ac.createBufferSource(),l=ac.createBiquadFilter(),e=ac.createGain();o.buffer=noise;l.type=type;l.frequency.value=f;e.gain.setValueAtTime(vol,t);e.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(l).connect(e).connect(mix);o.start(t,Math.random()*.6);o.stop(t+len+.02)}
 const kick=(t,v=1)=>{tone(t,150,.2,.75*v,{type:'sine',slide:42,a:.002,out:mix});duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.45,t);duck.gain.linearRampToValueAtTime(1,t+.19)};
 const snare=t=>{hit(t,.17,.34,1700);tone(t,210,.1,.25,{type:'triangle',slide:130,a:.002,out:mix})};
// ---- singing: old songs with words are one recording that runs along with the band, every other tune is sung on la, na, hey, oh and ya
 const files={},get=c=>{const v=VOICES[c];if(!v||files[c])return files[c]?.b;files[c]={};fetch('voices/'+c+'.mp3?v=1').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>ac.decodeAudioData(a,ok,no))).then(b=>{/* players add a little silence before an mp3: find the first sound and start from there */const d=b.getChannelData(0),h=b.sampleRate;let i=0;while(i<d.length&&Math.abs(d[i])<.1)i++;const off=i/h-v.first;files[c].off=Math.abs(off)<.12?off:.05;files[c].b=b}).catch(()=>{setTimeout(()=>delete files[c],15000)});};
 const choir=ac.createGain();choir.gain.value=1;choir.connect(mix);{const w=ac.createGain();w.gain.value=.3;choir.connect(w).connect(echo)}
 let cur=null;const quietVoice=t=>{if(!cur)return;try{cur.g.gain.cancelScheduledValues(0);cur.g.gain.setValueAtTime(1,t);cur.g.gain.linearRampToValueAtTime(0,t+.06);cur.o.stop(t+.08)}catch(e){}cur=null};
 function words(c,b,t,from){const v=VOICES[c],f=files[c];quietVoice(t);const o=ac.createBufferSource(),g=ac.createGain();o.buffer=b;let at=v.pad+f.off+from,w=t;/* the first consonants come before the beat */const lead=from?0:Math.min(.14,Math.max(0,t-ac.currentTime-.01));g.gain.setValueAtTime(from?0:1,w-lead);if(from)g.gain.linearRampToValueAtTime(1,w+.05);o.connect(g).connect(choir);o.start(w-lead,at-lead);o.stop(w+v.len-from+.25);cur={o,g,c}}
 const SING={africa:'hey oh ya oh',latin:'la la hey la',samba:'la ya la oh',tango:'la la la oh',arab:'ya la ya oh',balkan:'hey na na ya',india:'na na ya oh',asia:'la na la oh',temple:'oh na oh na',andes:'oh ya oh la',island:'na na hey oh',pop:'oh na na oh',country:'la la hey oh'};
 function vowel(t,n,len,vol,S,k){const b=get('bank'),v=VOICES.bank;if(!b)return;const set=(SING[S.style]||'la la la na').split(' '),y=v.syl.indexOf(set[k%set.length]);let m=n+57;while(m>77)m-=12;while(m<58)m+=12;let q=0;v.pitch.forEach((x,i)=>{if(Math.abs(x-m)<Math.abs(v.pitch[q]-m))q=i});
  const o=ac.createBufferSource(),g=ac.createGain(),rate=2**((m-v.pitch[q])/12),on=v.on/rate,T=Math.max(ac.currentTime,t-on),L=Math.min(Math.max(.16,len),v.slot/rate-on-.1);o.buffer=b;o.playbackRate.value=rate;g.gain.setValueAtTime(vol,T);g.gain.setValueAtTime(vol,t+L*.8);g.gain.linearRampToValueAtTime(0,t+L+.05);o.connect(g).connect(choir);o.start(T,v.pad+files.bank.off+(y*v.pitch.length+q)*v.slot);o.stop(t+L+.07)}
 // the lead of the country: short strings and bells ring out, winds and bows hold and shake a little
 function lead(t,n,len,vol,name){const[type,cut,how,a,det]=VOICE[name]||VOICE.synth;
  if(how>=2){const e=ac.createGain(),L=how===3?Math.max(len,.7):Math.max(.28,len*1.300);e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(vol*1.350,t+.004);e.gain.exponentialRampToValueAtTime(.0004,t+L);let q=e;if(cut){const l=ac.createBiquadFilter();l.type='lowpass';l.Q.value=2;l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(600,t+L);l.connect(e);q=l}
   for(const[m,v,d]of how===3?[[1,1,0],[name==='bell'?2.760:4,.22,0]]:det?[[1,.6,-det],[1,.6,det]]:[[1,1,0]]){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=hz(n)*m;o.detune.value=d;g.gain.value=v;o.connect(g).connect(q);o.start(t);o.stop(t+L+.03)}
   e.connect(duck);const s=ac.createGain();s.gain.value=.4;e.connect(s).connect(echo)}
  else{const e=ac.createGain(),l=ac.createBiquadFilter(),A=Math.min(a||.01,len*.3);e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(vol,t+A);e.gain.setValueAtTime(vol*.9,Math.max(t+A,t+len*.75));e.gain.exponentialRampToValueAtTime(.0004,t+len);l.type='lowpass';l.frequency.value=cut||6000;l.Q.value=1;l.connect(e);
   for(const d of det?[-det,det]:[0]){const o=ac.createOscillator();o.type=type;o.frequency.value=hz(n);o.detune.value=d;if(how===1&&len>.24){const w=ac.createOscillator(),g=ac.createGain();w.frequency.value=5.600;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(14,t+len*.6);w.connect(g).connect(o.detune);w.start(t);w.stop(t+len+.03)}o.connect(l);o.start(t);o.stop(t+len+.03)}
   e.connect(duck);const s=ac.createGain();s.gain.value=.35;e.connect(s).connect(echo)}}
 const drum=(q,t,v)=>{if(q==='K')kick(t,v);else if(q==='S')v<.7?hit(t,.09,.16,2600):snare(t);else if(q==='o'){tone(t,105,.32,.62*v,{type:'sine',slide:58,a:.002,out:mix});duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.6,t);duck.gain.linearRampToValueAtTime(1,t+.15)}else if(q==='t'){tone(t,330,.08,.2*v,{type:'triangle',slide:230,a:.002,out:mix});hit(t,.04,.09*v,3200,'bandpass')}else if(q==='h')hit(t,.035,.07*v,8500);else if(q==='b')tone(t,810,.06,.05*v,{type:'square',a:.002,out:mix});else if(q==='g'){tone(t,98,1.600,.3*v,{type:'sine',a:.004,out:mix});tone(t,233,1.100,.08*v,{type:'sine',a:.004,out:mix})}};
 // part: run, fly, jump, boss or calm; heat 0..1 opens the sound as the combo grows
 function step(i,t,st,part,stage,heat=0,L=null){const S=songOf(L);
  echo.delayTime.setValueAtTime(Math.min(.9,st*3),t);const total=S.bars*S.bar,p=i%total,b=p%S.bar,k=Math.floor(p/S.bar),again=Math.floor(i/total)%2===1,boss=part==='boss',calm=part==='calm',fly=part==='fly',jump=part==='jump',three=S.bar===12;
  // the root sits near A, two octaves under the tune
  const ch=S.chords[k],r=(ch[0]-9+36)%12-(((ch[0]-9+36)%12)>7?12:0),tri=ch.map(n=>r+n-ch[0]);
  if(!calm){const[a,c]=BEAT[S.beat],A=a[b%a.length],C=c[b%c.length];
   if(fly){if(A!=='.'&&b%(three?6:8)===0)drum(A,t,.6);if(C!=='.'&&b%4===0)drum(C,t,.8)}else{if(A!=='.')drum(A,t,1);if(C!=='.')drum(C,t,1);if((k+1)%4===0&&b>=S.bar-3)drum('S',t,1)}
   if(boss){if(b%(three?6:4)===0&&A==='.')kick(t,1);if(b%2===0)hit(t,.03,.08,9000)}
   if(b===0&&k===0&&!fly)hit(t,1.300,.14,5000);
   const cut=650+heat*1300+Math.min(900,stage*90),half=three?6:8;
   if(boss){if(b%2===0)tone(t,hz(r-24),st*1.800,.27,{cut:cut*1.300,to:220})}
   else if(fly){if(b===0)tone(t,hz(r-24),st*(S.bar-2),.24,{type:'triangle'})}
   else if(jump){if(b%4===0||b%half===half-2)tone(t,hz(r-24+(b%8===4?(S.drone?7:12):0)),st*1.600,.3,{type:'square',cut,to:200})}
   else if(b%half===0||b%half===(three?4:6)||b===(three?0:10))tone(t,hz(r-24+(b%half===0&&b?7:0)),st*2.400,.32,{cut,to:200})}
  if(b===0)for(const n of tri)tone(t,hz(n-(boss?12:0)),st*(S.bar-.5),calm?.075:fly?.055:.035,{cut:calm?900:fly?2200:1300+heat*1500,det:9,a:calm||fly?.18:.03});
  if(!calm&&!boss&&!S.drone&&(three?b===4||b===8:b%4===2))for(const n of tri)tone(t,hz(n),st*1.100,.04,{type:'square',cut:2400,to:700});
  if(fly&&b%2===0){const n=tri[[0,1,2,1][(b/2)%4]%tri.length];tone(t,hz(n+12),st*1.500,.045,{type:'triangle',send:.6})}
  // the voice, then the tune
  const code=L?.code||'us',text=VOICES[code]&&code!=='bank',rec=text?get(code):null;if(cur&&(cur.c!==code||!rec))quietVoice(t);if(rec&&(!cur||p===0))words(code,rec,t,p*st);
  if(!rec){let q=0;for(const[m,l,late]of S.at.get(p)||[])vowel(t+late*st,m-9,st*l*.94,calm?.75:.95,S,(b>>1)+k+q++)}const under=rec||files.bank?.b?.45:1;
  for(const[m,l,late]of S.at.get(p)||[]){const n=m-9,len=st*l*.94,at=t+late*st;lead(at,n,len,((calm?.12:fly?.12:.15)+heat*.02)*under,fly&&!'bell kalimba steel koto'.includes(S.lead)?'flute':S.lead);
   if(boss)tone(at,hz(n-12),len,.07,{cut:1600,det:12});else if(again&&!calm&&!fly)tone(at,hz(n-12),len,.045,{cut:1800,det:7})}
 }
 let next=0,i=0,was='',land=null,seen=0,gap=.02;
 return{step,load:async c=>{get(c);get('bank');for(let i=0;i<200&&!(files.bank?.b&&(!VOICES[c]||files[c]?.b));i++)await new Promise(r=>setTimeout(r,50));return!!files.bank?.b},tick(part,stage,heat,L){if(!part){next=0;quietVoice(ac.currentTime);return}get('bank');const now=ac.currentTime;/* a busy phone calls less often: then write further ahead, so that there are no holes */gap=Math.max(Math.min(1,now-seen),gap*.97);seen=now;if(next<now){next=now+.05;quietVoice(now)}if(L!==land||was==='calm'&&part!=='calm'){i=0;land=L;quietVoice(next)}was=part;const S=songOf(L);while(next<now+Math.min(1.500,.16+gap*2)){const st=60/(S.bpm*(VOICES[L?.code||'us']?1:part==='calm'?.8:Math.min(1.280,1+(stage-1)*.03)))/4;step(i++,next,st,part,stage,heat,L);next+=st}}}
}
