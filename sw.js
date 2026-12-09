// Registro Fotográfico — cache do app e das bibliotecas
const CACHE = 'registro-fotografico-v1';
const LIBS = [
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
self.addEventListener('install', e=>{
  e.waitUntil(
    caches.open(CACHE).then(c=>Promise.all(LIBS.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  // Bibliotecas (versão fixa): usa o que está guardado; se não tiver, baixa e guarda.
  if(url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/') || url.hostname === 'cdnjs.cloudflare.com'){
    e.respondWith(
      caches.open(CACHE).then(c=>c.match(req).then(hit=> hit || fetch(req).then(res=>{ if(res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; })))
    );
    return;
  }
  // O próprio app: sempre tenta a versão nova; se a rede falhar ou demorar (>4s), usa a guardada.
  if(url.origin === self.location.origin){
    e.respondWith(
      caches.open(CACHE).then(c=>{
        const net = fetch(req).then(res=>{ if(res && res.ok) c.put(req, res.clone()); return res; });
        const timeout = new Promise(r=>setTimeout(()=>r(null), 4000));
        return Promise.race([net, timeout]).then(res=> res || c.match(req).then(hit=> hit || net)).catch(()=>c.match(req));
      })
    );
  }
});
