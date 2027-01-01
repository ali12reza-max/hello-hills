// "Get the app": puts the game on the Home Screen. Not used inside the App Store app.
const $=i=>document.getElementById(i),native=!!window.Capacitor?.isNativePlatform?.(),installed=matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone===true;
if(!native){
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>new Promise(r=>setTimeout(r,4000))).then(async()=>{
  // keep everything the game has loaded, so that it also opens without internet
  const list=new Set([location.pathname,...performance.getEntriesByType('resource').map(r=>r.name).filter(u=>u.startsWith(location.origin))]);await Promise.all([...list].map(u=>fetch(u).catch(()=>{})))}).catch(()=>{});
 if(!installed){let ask=null;const b=$('getapp'),ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,inside=/musical_ly|Bytedance|TikTok|Instagram|FBAN|FBAV|Snapchat/i.test(ua);b.hidden=false;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});addEventListener('appinstalled',()=>{b.hidden=true;$('appbox').hidden=true});
  b.onclick=async()=>{if(ask){ask.prompt();ask=null;return}const open='Open this page in '+(ios?'Safari':'Chrome')+' first. Look for the ••• button.';const steps=[...(inside?[open]:[]),...(ios?['Tap the Share button, a square with an arrow up','Choose "Add to Home Screen"','Tap "Add"']:['Open the browser menu ⋮','Choose "Install app" or "Add to Home screen"'])];
   $('appsteps').replaceChildren(...steps.map(t=>{const l=document.createElement('li');l.textContent=t;return l}));$('appurl').hidden=!inside;$('appbox').hidden=false};$('appshut').onclick=()=>$('appbox').hidden=true}}
