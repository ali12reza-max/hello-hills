// The world score list. This key is the public one: the database only lets it read names and scores and call submit_score.
const URL_='https://fgiahistxjndasfjxtyi.supabase.co/rest/v1/',KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnaWFoaXN0eGpuZGFzZmp4dHlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2MjY0MjQsImV4cCI6MjExNDIwMjQyNH0.KPEkopywn732eQMMhDhuN1Fi-lRZnjgWFPXgTWMpM3U';
async function ask(path,opt={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(URL_+path,{...opt,signal:c.signal,headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json',...opt.headers}});if(!r.ok)throw Error('scores '+r.status);return r}finally{clearTimeout(t)}}
const list=(table,fn)=>({
 top:async()=>(await(await ask(table+'?select=name,score,stage&order=score.desc&limit=50')).json()).map(q=>({n:String(q.name),s:+q.score,g:+q.stage})),
 send:(id,n,s,g)=>ask('rpc/'+fn,{method:'POST',body:JSON.stringify({p_player:id,p_name:n,p_score:s,p_stage:g})}),
 // how many players are above this score, plus one
 async place(s){const r=await ask(table+'?select=score&limit=1&score=gt.'+s,{headers:{Prefer:'count=exact'}}),m=/\/(\d+)/.exec(r.headers.get('content-range')||'');return m?+m[1]+1:0}
});
export const world=list('scores','submit_score'),coco=list('coco_scores','submit_coco');
