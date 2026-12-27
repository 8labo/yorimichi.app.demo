const id='yorimichi-payment2-'+self.registration.scope;
const files=['./','./index.html','./seed.js?v=6','./app.js?v=payment2','./style.css','./manifest.webmanifest','./192.png','./512.png','./assets/logo.png','./assets/photos.png','./qrcode.js?v=6','./platform.js?v=6'].map(f=>new URL(f,self.registration.scope).href);
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()));
self.onfetch=e=>{if(e.request.method==='GET'&&files.includes(e.request.url.split('#')[0]))e.respondWith(fetch(e.request).catch(()=>caches.open(id).then(c=>c.match(e.request.url.split('#')[0]))))};
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
