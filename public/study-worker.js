const cacheName='knobly-notebook-v1';
const notebook='/study-offline.html';
const assets=[notebook,'/study-offline.js'];
self.addEventListener('install',event=>event.waitUntil(
    caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith('knobly-notebook-')&&key!==cacheName) await caches.delete(key);
    await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
    const request=event.request, url=new URL(request.url);
    if(request.method!=='GET'||url.origin!==self.location.origin) return;
    if(assets.includes(url.pathname)||request.mode==='navigate'){
        event.respondWith(fetch(request).catch(async()=>{
            const cache=await caches.open(cacheName);
            return await cache.match(assets.includes(url.pathname)?url.pathname:notebook)||Response.error();
        }));
    }
});
