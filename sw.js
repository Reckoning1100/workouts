// Offline support.
// The page itself: try the network first so every launch gets the newest version,
// but if the network is missing or slower than WAIT ms, open the saved copy instead
// (the download keeps going in the background and is used next time).
// Icons and other files: use the saved copy and refresh it in the background.
const CACHE='training-v1';
const WAIT=1500;
const FILES=['./','index.html','manifest.json','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||url.searchParams.has('check'))return;
  const page=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('.html');
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true})||(page&&await c.match('./'));
    const net=fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(req,r.clone());return r});
    e.waitUntil(net.catch(()=>{}));
    if(!page)return hit||net;
    if(!hit)return net;
    const late=new Promise(res=>setTimeout(()=>res(hit),WAIT));
    return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),late]);
  }));
});
