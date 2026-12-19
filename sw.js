// يحفظ التطبيق على الجهاز ليعمل دون إنترنت
const CACHE = "salawat-v31";
const CORE = ["./", "index.html", "app.js", "data.js", "sira.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "fonts/fonts.css", "fonts/LaylaDiwani.ttf", "audio/salli.mp3", "audio/salli2.mp3", "audio/fahad.mp3", "audio/ahmad.mp3", "audio/mohamed.mp3", "audio/faisal.mp3",
  ...["amiri-400","amiri-700","tajawal-400","tajawal-500","tajawal-700","tajawal-800"].flatMap(f => [`fonts/${f}-arabic.woff2`, `fonts/${f}-latin.woff2`])];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("salawat-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// الشبكة أولاً (لتصل التحديثات)، والذاكرة عند انقطاع الإنترنت
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
