const cacheName='rune-bridge-sky-6-r3'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','badges.webp','Jua.ttf','rig.js','battlefield.js','motion.js','art.js','game.js','audio.js','sim.js','online.js','manifest.webmanifest','icon.png','small.png','grove.webp','keeps.webp','faces.webp','cover.webp'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===self.location.origin&&!u.pathname.startsWith('/api/'))e.respondWith(caches.open(cacheName).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))
}
