/* Lumi Admin: cache de archivos públicos únicamente. No guardar respuestas ni API. */
const CACHE='lumi-admin-shell-v1.0.1';
const SHELL=['/','/index.html','/styles.css','/app.js','/supabase-client.js','/manifest.webmanifest','/assets/lumi-saludo.png','/icons/icon-192.png','/icons/icon-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return; // datos reales nunca se cachean
 if(url.pathname.startsWith('/.netlify/')||url.pathname.startsWith('/api/'))return;
 event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}return res;}).catch(()=>caches.match(req).then(r=>r||caches.match('/index.html'))));
});
