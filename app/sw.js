const CACHE="offlineboard-v2";
const SHELL=["./","./index.html","./offline.html","./styles/app.css","./js/main.js","./js/board.js","./js/strokes.js","./js/history.js","./js/storage.js","./js/autosave.js","./js/crypto.js","./js/transfer.js","./js/prefs.js","./js/ui.js","./js/guard.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png"];

self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener("message",event=>{if(event.data?.type==="SKIP_WAITING")self.skipWaiting()});
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin)return;
  if(req.destination==="document"){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);const index=await cache.match("./index.html");
      if(index)return index;
      try{return await fetch(req)}catch{return cache.match("./offline.html")}
    })());
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),hit=await cache.match(req);
    if(hit)return hit;
    try{const fresh=await fetch(req);if(fresh.ok)cache.put(req,fresh.clone());return fresh}catch{if(req.destination==="document")return cache.match("./offline.html");return Response.error()}
  })());
});
