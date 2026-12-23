// يحفظ التطبيق على الجهاز ليعمل دون إنترنت
const CACHE = "salawat-v64";
const CORE = ["./", "index.html", "app.js", "data.js", "sira.js", "sunan.js", "sunan-data.js", "sunan-how.js", "manifest.webmanifest", "icons/icon-192.png", "icons/word.png", "icons/icon-512.png", "icons/icon-180.png", "fonts/fonts.css", "fonts/LaylaDiwani.ttf", "audio/salli.mp3", "audio/salli2.mp3", "audio/fahad.mp3", "audio/ahmad.mp3", "audio/mohamed.mp3", "audio/faisal.mp3",
  // النصوص المتزامنة والمؤثرات: تُحفظ مع التطبيق لتعمل المشاهدة دون إنترنت
  "subs/1.json", "subs/2.json", "subs/3.json", "subs/4.json", "subs/5.json", "subs/6.json", "subs/7.json", "subs/8.json", "subs/9.json", "subs/10.json", "subs/11.json", "subs/12.json", "subs/13.json", "subs/14.json", "subs/15.json", "subs/16.json", "subs/17.json", "subs/18.json", "subs/19.json", "subs/20.json", "subs/21.json", "subs/22.json", "subs/23.json", "subs/24.json", "subs/25.json", "subs/26.json", "subs/27.json", "subs/28.json", "subs/29.json", "subs/30.json", "subs/31.json",
  "fx/wind.mp3", "fx/rain.mp3", "fx/sea.mp3", "fx/fire.mp3", "fx/night.mp3", "fx/birds.mp3", "fx/sheep.mp3", "fx/water.mp3", "fx/desert.mp3",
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
