/* Keep the static app usable after first successful online load. */
const CACHE='block-puzzle-solver-v12-50-52-xmas';
const ASSETS=['./','./index.html','./solver-engine.js?v=12.50.52','./solver-worker.js?v=12.50.52','./site.webmanifest','./icon-192.png','./icon-512.png','./christmas-wallpaper.webp'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('block-puzzle-solver-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy));}return response;}).catch(()=>caches.match(req).then(hit=>hit||caches.match('./index.html'))));
 }else{
  const url=new URL(req.url);
  if(url.pathname.endsWith('/solver-engine.js')||url.pathname.endsWith('/solver-worker.js')){
   event.respondWith(fetch(req).then(response=>{
     if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(req,copy)));}
     return response;
   }).catch(()=>caches.match(req)));
  }else event.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
 }
});
