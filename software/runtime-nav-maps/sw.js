const CACHE='rtnav-multi-cache-v1.2.0';
const ASSETS=['./','./index.html','./nav.css','./core.js','./nav.js','./map.js','./alki-bathy.jpg','./redondo-bathy.jpg','./les-davis-bathy.jpg','./jsQR.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rtnav-multi-cache-')&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()])));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{const c=await caches.open(CACHE);if(e.request.mode==='navigate'){const cached=await c.match('./index.html');if(cached)return cached;}return await c.match(e.request)||fetch(e.request);})());});
