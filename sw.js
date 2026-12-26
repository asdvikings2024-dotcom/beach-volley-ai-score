const CACHE='bv-track-shell-v47';
const ASSETS=['./','./index.html','./manifest.webmanifest?v=47','./kore-logo-v47.png','./kore-icon-192-v47.png','./apple-touch-icon-v47.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bv-track-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const req=event.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){event.respondWith(fetch(req).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put('./index.html',copy)));}return response;}).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}
 if(ASSETS.some(path=>new URL(path,self.location.href).pathname===url.pathname)){event.respondWith(caches.open(CACHE).then(async cache=>{const hit=await cache.match(req,{ignoreSearch:true});if(hit)return hit;const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());return response;}));}});
