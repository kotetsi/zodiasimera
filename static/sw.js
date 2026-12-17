/* Ζώδια Σήμερα: δεν κρατά αντίγραφα, ώστε να μη φαίνεται ποτέ χθεσινή πρόβλεψη. Μόνο μήνυμα όταν δεν υπάρχει σύνδεση. */
var OFFLINE = '<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Δεν έχεις σύνδεση</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#241763;color:#f6f2ff;font:17px/1.5 system-ui,sans-serif;text-align:center}main{padding:24px;max-width:320px}h1{font-size:26px;margin:0 0 8px}p{margin:0 0 24px}button{background:#ffb703;color:#241763;border:0;border-radius:999px;padding:14px 24px;font:700 17px system-ui,sans-serif}</style></head><body><main><h1>Δεν έχεις σύνδεση</h1><p>Έλεγξε το internet σου και δοκίμασε ξανά.</p><button onclick="location.reload()">Δοκίμασε ξανά</button></main><script>addEventListener("online",function(){location.reload()})</scr' + 'ipt></body></html>';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(function () {
    return new Response(OFFLINE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }));
});
