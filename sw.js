const cacheName='nightstride-v11'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(cache=>
  cache.addAll(['./','index.html','game.js','app.webmanifest','192.png','512.png'])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(k=>k.startsWith('nightstride-') && k!==cacheName).map(k=>caches.delete(k)))))
self.onfetch=e=>{
  if(e.request.method==='GET') e.respondWith(caches.open(cacheName).then(async cache=>
    await cache.match(e.request) || fetch(e.request)))
}
