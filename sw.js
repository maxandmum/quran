/* Iqra: офлайн-кэш. Свои файлы — «сначала сеть», тексты сур — «сначала кэш».
   Суры, сохранённые пользователем (текст, перевод, аудио), лежат в отдельном кэше iqra-off — его обновления не удаляют;
   аудио и перевод оттуда берёт само приложение, текст суры находит caches.match ниже. */
const V = "iqra-v141", OFF = "iqra-off";
const SHELL = ["./", "index.html", "app.js?v=141", "app.css?v=141", "icon.svg", "icon-192.png", "fonts/iqra-quran.woff2", "fonts/iqra-naskh.woff2", "manifest.webmanifest", "data/core.json", "data/course.json", "data/namaz.json", "data/adhkar.json", "data/zikr.json", "data/glyphs.json", "data/names99.json", "data/aod.json", "data/quiz.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== OFF).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const own = u.origin === location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !fonts) return;
  if (fonts || /\/quran\/\d{3}\.json$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; })));
    return;
  }
  // «сначала сеть», но при слабом интернете (степь, трасса) не ждём дольше 4 секунд — берём сохранённую копию
  const fromCache = () => caches.match(e.request).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : null));
  const net = fetch(e.request, { cache: "no-cache" }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; });
  e.respondWith(new Promise(resolve => {
    let done = false; const fin = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fromCache().then(fin), 4000);
    net.then(r => { clearTimeout(t); fin(r); }).catch(() => { clearTimeout(t); fromCache().then(r => { fin(r); if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
