const cacheName='rune-bridge-pixel-11-balance-d'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','Muradin.png','Muradin-steps.png','hero8.webp','hero9.webp','hero10.webp','hero11.webp','classic.webp','pass0.webp','pass4.webp','unit0.webp','unit1.webp','unit2.webp','unit3.webp','unit4.webp','unit5.webp','unit6.webp','unit7.webp','diag0.webp','diag2.webp','diag4.webp','diag6.webp','atlas.js','classic.js','badges.webp','Jua.ttf','rig.js','battlefield.js','motion.js','art.js','game.js','audio.js','sim.js','online.js','manifest.webmanifest','icon.png','small.png','meadow.webp','oak.webp','props.webp','faces.webp','cover.webp'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===self.location.origin&&!u.pathname.startsWith('/api/'))e.respondWith(caches.open(cacheName).then(c=>c.match(e.request,{ignoreSearch:u.pathname==='/'})).then(hit=>hit||fetch(e.request)))
}
