// Lets the installed game open without internet. The newest version always wins when there is internet.
addEventListener('install',()=>skipWaiting());addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin||q.headers.has('range'))return;
 e.respondWith((async()=>{const box=await caches.open('coco-man');try{const r=await fetch(q);if(r.ok){const copy=r.clone();e.waitUntil(box.delete(q,{ignoreSearch:true}).then(()=>box.put(q,copy)).catch(()=>{}))}return r}catch(err){const old=await box.match(q,{ignoreSearch:true});if(old)return old;throw err}})())});
