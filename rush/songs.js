// A song for every country. The famous ones are old folk songs and classical pieces whose
// copyright has run out; the others are new tunes written by code in the style of the region.
// Notes are in ABC: C is middle C, c an octave up, , and ' move octaves, ^ _ sharpen or flatten, numbers are lengths.
const OLD={
 us:{ch:'C C C C F F C C F F G C',n:'Yankee Doodle',key:0,u:2,bar:16,bpm:118,lead:'fife',beat:'march',abc:'CCDE CEDG,|CCDE C2B,2|CCDE FEDC|B,G,A,B, C2C2|A,2B,A, G,A,B,2|C2C2 z4|G,2A,G, F,E,F,2|G,2G,2 z4|A,2B,A, G,A,B,2|C2A,2 G,2C2|B,2D2 C2C2|C4 z4'},
 no:{ch:'A5 A5 A5 C A5 A5 A5 C E E E E E E E E',n:'In the Hall of the Mountain King',by:'Grieg',key:9,minor:1,u:2,bar:16,bpm:124,lead:'bassoon',beat:'march',abc:'A,B,CD ECE2|^DB,^D2 D^A,D2|A,B,CD ECEA|GECE G4|A,B,CD ECE2|^DB,^D2 D^A,D2|A,B,CD ECEA|GECE G4|E^F^GA B^GB2|c^Gc2 B^GB2|E^F^GA B^GB2|c^Gc2 B4|E^F^GA B^GB2|c^Gc2 B^GB2|E^F^GA B^GB2|c^Gc2 B4'},
 jp:{n:'Sakura Sakura',key:9,drone:1,u:4,bar:16,bpm:104,lead:'koto',beat:'taiko',abc:'AAB2|AAB2|ABcB|AB/A/F2|ECEF|EE/C/B,2|ABcB|AB/A/F2|ECEF|EE/C/B,2|AAB2|AAB2|EFB/A/F|E4'},
 fr:{ch:'C C G C C C G C',n:'Can-Can',by:'Offenbach',key:0,u:2,bar:16,bpm:132,lead:'accordion',beat:'polka',abc:'C4 DFED|G2G2 GAEF|D2D2 DFED|CcBA GFED|C4 DFED|G2G2 GAEF|D2D2 DFED|CGDE C4'},
 gb:{ch:'Am Am G Am E Am G E Am C G Am E C G E Am',n:'Greensleeves',key:9,minor:1,u:2,bar:12,bpm:122,lead:'flute',beat:'jig',abc:'z5A|c2de3/2f/e|d2BG3/2A/B|c2AA3/2^G/A|B2^GE2A|c2de3/2f/e|d2BG3/2A/B|c3/2B/A^G3/2^F/^G|A3A3|g3g3/2f/e|d2BG3/2A/B|c2AA3/2^G/A|B2^GE3|g3g3/2f/e|d2BG3/2A/B|c3/2B/A^G3/2^F/^G|A3A3'},
 ie:{ch:'G G Am D G G D G',n:'The Irish Washerwoman',key:7,u:2,bar:12,bpm:132,lead:'fiddle',beat:'jig',abc:'BGGDGG|BGBdcB|cAAEAA|cAcedc|BGGDGG|BGBdcB|cBcAdc|BGGG3'},
 de:{ch:'C C C G C C C C G G G G C C C C',n:'Ode to Joy',by:'Beethoven',key:0,u:2,bar:16,bpm:126,lead:'brass',beat:'rock',abc:'E2E2F2G2|G2F2E2D2|C2C2D2E2|E3DD4|E2E2F2G2|G2F2E2D2|C2C2D2E2|D3CC4|D2D2E2C2|D2EFE2C2|D2EFE2D2|C2D2G,4|E2E2F2G2|G2F2E2D2|C2C2D2E2|D3CC4'},
 at:{ch:'C C C C C C C G G G G G G G G C',n:'The Blue Danube',by:'Strauss',key:0,u:2,bar:12,bpm:160,lead:'fiddle',beat:'waltz',abc:"z4C2|C2E2G2|G2g2g2|z2e2e2|z4C2|C2E2G2|G2g2g2|z2f2f2|z4B,2|B,2D2A2|A2a2a2|z2f2f2|z4B,2|B,2D2A2|A2a2a2|z2e2e2"},
 ch:{ch:'C C G C C C G C C',n:'William Tell',by:'Rossini',key:0,u:1,bar:16,bpm:134,lead:'brass',beat:'polka',abc:'z4z2GG G2GGG2GG|c2d2e2GG G2GGc2ee|d2B2G2GG G2GGG2GG|c2d2e2ce g4gfed|c2e2c2GG G2GGG2GG|c2d2e2GG G2GGc2ee|d2B2G2GG G2GGG2GG|c2d2e2ce g4gfed|c2e2c4 z8'},
 it:{ch:'C C C C C C G C C C C C G',n:'Spring',by:'Vivaldi',key:0,u:2,bar:16,bpm:116,lead:'fiddle',beat:'rock',abc:'z6C2|E2E2E2DC|G6GF|E2E2E2DC|G6GF|E2FGF2E2|D4z2C2|E2E2E2DC|G6GF|E2E2E2DC|G6GF|E2FGF2E2|D4 C4'},
 es:{ch:'F F C F',n:'Toreador, from Carmen',by:'Bizet',key:5,flat:1,u:2,bar:16,bpm:120,lead:'brass',beat:'march',abc:'c2d3/2c/A2A2|A3/2G/A3/2_B/A4|_B2G3/2c/A4|F2D3/2G/C4'},
 mx:{ch:'F F F F C C C C F',n:'La Cucaracha',key:5,flat:1,u:2,bar:16,bpm:132,lead:'brass',beat:'latin',abc:'z5CCC|F3A2CCC|F3A3z2|F3FEEDD|C5CCC|E3G2CCC|E3G3z2|c3dc_BAG|F5z3'},
 ca:{n:'Alouette',key:0,u:2,bar:16,bpm:120,lead:'accordion',beat:'polka',abc:'C3DE2E2|DCDEC2G,2|C3DE2E2|DCDEC4|c3de2e2|dcdec2G2|c3de2e2|dcdec4'},
 ru:{ch:'Am Am F Am Am Am F Am',n:'Swan Lake',by:'Tchaikovsky',key:9,minor:1,u:2,bar:16,bpm:112,lead:'reed',beat:'rock',abc:'e4ABcd|e3ce3c|e3AcAFc|A4z4|e4ABcd|e3ce3c|e3AcAFc|A8'},
 ua:{n:'Shchedryk (Carol of the Bells)',by:'Leontovych',key:9,minor:1,u:2,bar:12,bpm:150,lead:'bell',beat:'waltz',abc:'c2BcA2|c2BcA2|c2BcA2|c2BcA2|e2dec2|e2dec2|e2dec2|e2dec2|c2BcA2|c2BcA2|c2BcA2|c2BcA2'},
 cz:{ch:'Em Em Em Am Em Am Em B Em',n:'The Moldau',by:'Smetana',key:4,minor:1,sharp:1,u:2,bar:12,bpm:116,lead:'fiddle',beat:'jig',abc:'z5B,|E2^FG2A|B3B3|c3c3|B6|A3A2A|G3G3|^F3^F2^F|E5z'},
 cn:{n:'Jasmine Flower',key:0,drone:1,u:2,bar:16,bpm:112,lead:'erhu',beat:'taiko',abc:'E2EGAccA|G2GAG4|E2EGAccA|G2GAG4|G2G2G2EG|A2A2G4|E2DEG2ED|C2CDC4|EDCED3E|G2AcG4|D2EGDECA,|G,4A,2C2|D3ECDCA,|G,8'},
 kr:{n:'Arirang',key:7,drone:1,u:2,bar:12,bpm:126,lead:'erhu',beat:'waltz',abc:'D3EDE|G3AGA|B2AGED|D3EDE|G3AGA|BAGEDE|G3AG2|G6|d2d2d2|d2B2A2|B2AGED|D3EDE|G3AGA|BAGEDE|G3AG2|G6'}};
const M={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],hijaz:[0,1,4,5,7,8,10],penta:[0,2,4,7,9],minpenta:[0,3,5,7,10],pelog:[0,1,3,7,8],raga:[0,1,4,5,7,8,11],dorian:[0,2,3,5,7,9,10],mixo:[0,2,4,5,7,9,10]};
// scale, speed, lead instrument, drums, chords (empty: one long note under it), rhythms
const STYLE={
 pop:['minor',122,'synth','rock',[0,5,2,6],['3 3 2 4 4','4 2 2 4 4','2 2 4 2 2 4']],
 country:['mixo',124,'pluck','polka',[0,3,0,4],['2 2 2 2 4 4','4 2 2 2 2 4','3 1 2 2 4 4']],
 nordic:['dorian',120,'fiddle','polka',[0,6,0,4],['2 2 2 2 2 2 4','4 2 2 4 4','2 2 4 2 2 4']],
 europe:['major',126,'accordion','polka',[0,4,3,4],['4 2 2 4 4','2 2 2 2 4 4','6 2 4 4']],
 balkan:['hijaz',132,'reed','balkan',[0,6,0,1],['3 3 2 2 2 4','2 2 2 2 3 3 2','3 3 2 4 4']],
 arab:['hijaz',116,'oud','arab',[],['2 2 1 1 2 4 4','4 2 2 2 2 4','3 1 2 2 4 4','2 1 1 2 2 6 2']],
 india:['raga',118,'sitar','dhol',[],['2 2 2 2 2 2 4','4 2 2 3 1 4','1 1 2 2 2 4 4','6 2 2 2 4']],
 asia:['penta',114,'koto','taiko',[],['4 2 2 4 4','2 2 4 2 2 4','6 2 8','2 2 2 2 8']],
 temple:['pelog',118,'bell','gong',[],['2 2 2 2 2 2 2 2','4 2 2 4 4','2 2 4 2 2 4']],
 latin:['minor',124,'brass','latin',[0,3,4,0],['3 3 4 2 4','2 3 3 2 2 4','3 3 2 2 2 4']],
 andes:['minpenta',116,'pan','polka',[0,2,0,4],['2 1 1 2 2 2 2 4','4 2 2 4 4','2 2 4 2 1 1 4']],
 samba:['major',126,'flute','samba',[0,5,1,4],['2 1 2 1 2 2 2 4','3 3 2 3 3 2','1 2 1 2 2 4 4']],
 tango:['minor',118,'accordion','tango',[0,3,4,0],['3 1 4 2 2 4','6 2 4 4','3 1 2 2 4 4']],
 africa:['penta',122,'kalimba','africa',[0,3,4,0],['3 3 2 3 3 2','2 2 2 3 3 4','3 3 4 2 4','1 1 2 2 2 4 4']],
 island:['major',116,'steel','island',[0,3,4,3],['3 3 2 4 4','2 2 2 2 4 4','3 1 4 3 1 4']]};
const KIND={city:'pop',usa:'country',nordic:'nordic',euro:'europe',brick:'europe',paris:'europe',desert:'arab',india:'india',asia:'asia',temple:'temple',latin:'latin',africa:'africa',island:'island'};
const SPECIAL={samba:'br',tango:'ar uy',andes:'pe bo ec cl',balkan:'gr tr rs bg mk al ba me ro md hu hr am ge az cy il',arab:'eg ae qa bh kw sa',asia:'sg tw hk',latin:'co ve cu do pa cr',country:'au nz',africa:'za ng'};
const HOW={pop:'City beat',country:'Country',nordic:'Northern folk',europe:'European folk',balkan:'Balkan dance',arab:'Arabic style',india:'Indian style',asia:'Asian style',temple:'Temple bells',latin:'Latin',andes:'Andes folk',samba:'Samba',tango:'Tango',africa:'African rhythm',island:'Island'};
function read(o){const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11},notes=[];let t=0;for(const[,acc,l,oct,num,div]of o.abc.matchAll(/([\^_]?)([A-Ga-gz])([,']*)(\d*)((?:\/\d*)?)/g)){const len=(+num||1)/(div?+div.slice(1)||2:1)*o.u;if(l!=='z')notes.push([t,N[l.toUpperCase()]+(l>'Z'?12:0)+(acc==='^'?1:acc==='_'?-1:0)+(oct.match(/'/g)||[]).length*12-(oct.match(/,/g)||[]).length*12,len]);t+=len}
 return{...o,notes,len:t,scale:o.minor?M.minor:M.major}}
function invent(code,style){const[sc,bpm,lead,beat,prog,rh]=STYLE[style],scale=M[sc];let h=code.charCodeAt(0)*131+code.charCodeAt(1)*7919;const R=()=>(h=(h*1103515245+12345)&0x7fffffff)/0x7fffffff;for(let i=0;i<4;i++)R();
 const at=q=>{const o=Math.floor(q/scale.length);return scale[q-o*scale.length]+o*12},pick=a=>a[Math.floor(R()*a.length)],bars={},notes=[],form='abacdbae';let p=scale.length>5?4:3;
 [...form].forEach((f,k)=>{const root=prog.length?prog[k%prog.length]%scale.length:0,strong=scale.length>5?[root,root+2,root+4]:[0,scale.length>4&&sc==='penta'?2:3,3];
  bars[f]??=pick(rh).split(' ').map(l=>[+l,R()]);let t=0;bars[f].forEach(([l,q],i)=>{const last=f==='e'&&i===bars[f].length-1;if(last)p=p>scale.length/2?scale.length:0;else if(t%8===0){const c=strong.flatMap(x=>[x,x+scale.length]).filter(x=>x<scale.length+4).sort((a,b)=>Math.abs(a-p-(q*4-2))-Math.abs(b-p-(q*4-2)));p=c[0]}else p+=q<.42?1:q<.84?-1:q<.92?2:-2;p=Math.max(-1,Math.min(scale.length+3,p));notes.push([k*16+t,at(p),l]);t+=l})});
 return{n:HOW[style],style,key:[0,2,-2,3,5,-3][Math.floor(R()*6)],own:1,u:1,bar:16,bpm:bpm+Math.floor(R()*7)*2-6,lead,beat,drone:!prog.length,notes,len:128,scale}}
const done={};
export function songOf(L){const c=L?.code||'us';if(done[c])return done[c];let s;if(OLD[c])s=read(OLD[c]);else{let st=KIND[L.kind]||'pop';for(const k in SPECIAL)if(SPECIAL[k].split(' ').includes(c))st=k;s=invent(c,st);s.notes=s.notes.map(([t,n,l])=>[t,n+s.key,l]);s.key=(s.key+12)%12}
 // sit the melody around the same height in every song
 const mean=s.notes.reduce((a,n)=>a+n[1]*n[2],0)/s.notes.reduce((a,n)=>a+n[2],0),up=Math.round((13-mean)/12)*12;s.bars=Math.ceil(s.len/s.bar);s.at=new Map();for(const[t,n,l]of s.notes){const k=Math.floor(t);if(!s.at.has(k))s.at.set(k,[]);s.at.get(k).push([n+up,l,t-k])}
 // the chord under each bar: the one that shares most with the melody
 const root=x=>({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[x[0]];s.chords=s.ch?s.ch.split(' ').map(x=>{const q=root(x);return x.endsWith('5')?[q,q+7]:[q,q+(x.endsWith('m')?3:4),q+7]}):[];if(!s.ch)for(let b=0;b<s.bars;b++){if(s.drone){s.chords.push([s.key,s.key+7]);continue}const w=Array(12).fill(0);for(const[t,n,l]of s.notes)if(t>=b*s.bar&&t<b*s.bar+s.bar)w[(n%12+12)%12]+=l+(t%s.bar===0?3:0);
  let best=null,top=-1;s.scale.forEach((d,i)=>{const L=s.scale.length,tr=[0,2,4].map(q=>(s.key+s.scale[(i+q)%L]+(i+q>=L?12:0)));if((tr[2]-tr[0])!==7)return;const v=tr.reduce((a,n)=>a+w[n%12],0)+(i===0?1.500:i===3||i===4?.8:0)+w[tr[0]%12]*.2;if(v>top){top=v;best=tr}});s.chords.push(best||[s.key,s.key+7])}
 return done[c]=s}
