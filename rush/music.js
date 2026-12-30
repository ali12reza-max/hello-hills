// The soundtrack, played live by code: one song whose band changes with the part of the game.
// Notes are semitones from A. Each bar is 16 steps; a melody note is [step, pitch, length].
const A_ROOT=[0,-4,3,-2,0,-4,3,-2],B_ROOT=[-4,-2,0,3,-4,-2,0,0],BOSS_ROOT=[0,0,1,0,0,0,-2,-1],MINOR=new Set([0]);
const HOOK=[[[0,7,3],[3,7,3],[6,5,2],[8,3,4],[12,0,4]],[[0,3,3],[3,3,3],[6,5,2],[8,0,8]],[[0,7,3],[3,7,3],[6,10,2],[8,7,4],[12,3,4]],[[0,5,3],[3,5,3],[6,3,2],[8,2,4],[12,-2,4]],
 [[0,7,3],[3,7,3],[6,5,2],[8,3,4],[12,7,4]],[[0,8,6],[6,7,2],[8,3,8]],[[0,12,3],[3,10,3],[6,7,2],[8,10,4],[12,7,4]],[[0,5,6],[6,7,2],[8,2,4],[12,5,4]]];
const CHORUS=[[[0,8,8],[8,7,4],[12,3,4]],[[0,10,8],[8,5,8]],[[0,12,6],[6,10,2],[8,7,8]],[[0,3,4],[4,7,4],[8,10,8]],[[0,8,8],[8,12,8]],[[0,10,6],[6,8,2],[8,5,8]],[[0,7,4],[4,3,4],[8,0,8]],[[0,0,2],[2,3,2],[4,7,2],[6,12,2],[8,12,8]]];
const RIFF=[[0,0,2],[3,0,2],[6,1,2],[8,0,2],[11,-2,2],[14,1,2]];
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
 // part: run, fly, jump, boss or calm; heat 0..1 opens the sound as the combo grows
 function step(i,t,st,part,stage,heat=0){
  echo.delayTime.setValueAtTime(st*3,t);const b=i%16,bar=(i>>4)%16,sec=bar>>3,k=bar&7,key=[0,2,-2,3,-3,5][(stage-1)%6],boss=part==='boss',calm=part==='calm',fly=part==='fly',jump=part==='jump';
  const root=(boss?BOSS_ROOT:sec?B_ROOT:A_ROOT)[k],r=root+key,third=boss?7:MINOR.has(root)?3:4,chord=[0,third,7,12];
  if(!calm){
   if(boss?b%4===0||b===14:fly?b===0||b===10:jump?b%4===0||b===7:b%4===0)kick(t,fly?.8:1);
   if(b===4||b===12)fly?hit(t,.09,.16,2600):snare(t);
   if(boss&&k===7&&b>=8&&b%2===0)snare(t);if((k===3||k===7)&&b>13&&!fly)snare(t);
   if(b%4===2)hit(t,.09,.13,7500);else if(!fly||b%2===0)hit(t,.03,(boss||stage>3?.075:.05),9000);
   if(b===0&&k===0)hit(t,1.300,.16,5000);
   // bass
   const cut=600+heat*1300+Math.min(900,stage*90);
   if(boss){if(b%4!==0||b===0)tone(t,hz(r-24),st*.9,.3,{cut:cut*1.300,to:220})}
   else if(fly){if(b===0||b===8)tone(t,hz(r-24),st*7,.26,{type:'triangle'})}
   else if(jump){if([0,3,6,10,13].includes(b))tone(t,hz(r-24+(b===6||b===13?12:0)),st*1.600,.32,{type:'square',cut:cut,to:200})}
   else if(b%4!==0)tone(t,hz(r-24+(b%8===6?12:0)),st*.95,.32,{cut,to:200})}
  // chords
  if(b===0)for(const n of chord.slice(0,3))tone(t,hz(r+n-(boss?12:0)),st*15.500,calm?.1:fly?.06:.042,{cut:calm?900:fly?2200:1300+heat*1500,det:9,a:calm||fly?.18:.03});
  if(jump&&(b===2||b===5||b===10||b===13))for(const n of chord.slice(0,3))tone(t,hz(r+n),st*.8,.06,{type:'square',cut:2600,to:700});
  // sparkle
  if(fly||calm&&b%2===0||stage>1&&part==='run'&&sec===1){const n=chord[[0,2,1,3,2,1,3,2][(b+(k&1))%8]];tone(t,hz(r+n+12),st*1.500,fly?.06:.035,{type:'triangle',send:.6})}
  // tune
  if(boss){for(const[q,n,l]of RIFF)if(q===b)tone(t,hz(key+n+(k>3?12:0)),st*l,.11,{type:'sawtooth',cut:2400,to:700,det:12,send:.3});if(b===0&&k%4===3)tone(t,hz(key+12),st*14,.05,{type:'square',slide:hz(key+24),cut:3000})}
  else for(const[q,n,l]of(sec?CHORUS:HOOK)[k])if(q===b){tone(t,hz(key+n+12),st*l*.95,calm?.12:.105,{type:fly||calm?'triangle':'square',cut:fly||calm?3800:2300+heat*2500,to:900,det:5,send:.45});if(sec&&!calm&&!fly)tone(t,hz(key+n),st*l*.95,.05,{cut:1800,det:8})}
 }
 let next=0,i=0,was='';
 return{step,tick(part,stage,heat){if(!part){next=0;return}const now=ac.currentTime;if(next<now)next=now+.05;if(was==='calm'&&part!=='calm')i=0;was=part;while(next<now+.16){const st=60/((part==='calm'?96:126)+(part==='calm'?0:Math.min(34,(stage-1)*4)))/4;step(i++,next,st,part,stage,heat);next+=st}}}
}
