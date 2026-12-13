// Guarda a app em cache para funcionar sem internet; procura sempre a versão mais recente quando há ligação.
const CACHE = 'lab-v79';
const CORE = ['./', 'index.html', 'app.js?v=80', 'guide.js?v=80', 'lib/dentes.json?v=80', 'lib/gengiva.webp?v=80', 'lib/arco1.webp?v=80', 'lib/arco2.webp?v=80', 'app.css?v=80', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'vendor/pptxgen.bundle.js', 'vendor/fonts/PlusJakartaSans_400Regular.ttf', 'vendor/fonts/PlusJakartaSans_700Bold.ttf', 'vendor/fonts/PlusJakartaSans_800ExtraBold.ttf', 'vendor/jspdf.umd.min.js', 'vendor/pdf-lib.min.js', 'vendor/vision_bundle.js', 'vendor/face_landmarker.task',
  'vendor/wasm/vision_wasm_internal.js', 'vendor/wasm/vision_wasm_internal.wasm',
  'vendor/wasm/vision_wasm_nosimd_internal.js', 'vendor/wasm/vision_wasm_nosimd_internal.wasm'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
