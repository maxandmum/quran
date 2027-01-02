/* Iqra: офлайн-кэш. Страница — «сначала сеть», код с номером версии, данные, картинки и тексты сур — «сначала кэш».
   Суры, сохранённые пользователем (текст, перевод, аудио), лежат в отдельном кэше iqra-off — его обновления не удаляют;
   аудио и перевод оттуда берёт само приложение, текст суры находит caches.match ниже. */
const V = "iqra-v245", OFF = "iqra-off", IMG = "iqra-img";
// картинки и шрифты — «сначала кэш»: показываются сразу, без похода в сеть (раньше каждая новая картинка ждала ответа
// сервера, и рамки на мгновение пропадали). Свежесть: в фоне сверяемся с сервером раз за запуск; кэш IMG переживает
// обновления версии, чтобы после обновления сайта картинки не грузились заново.
const fresh = new Set();
const isPic = p => /\/(img|fonts)\//.test(p) || /\.(webp|png|jpg|svg|woff2?)$/.test(p);
const SHELL = ["./", "index.html", "app.js?v=245", "app.css?v=245", "img/brand/star-light.webp", "img/brand/star-dark.webp", "img/brand/iqra.webp", "iqra-192.png", "fonts/iqra-quran.woff2", "fonts/iqra-naskh.woff2", "manifest.webmanifest", "data/core.json", "data/course.json", "data/namaz.json", "data/adhkar.json", "data/zikr.json", "data/glyphs.json", "data/names99.json", "data/aod.json", "data/quiz.json", "data/places.json", "img/koran/kr-glavnaya-2.webp", "img/koran/kr-namaz.webp", "img/ui/zerno.png"];
// сразу после выкладки сервер может пару минут отдавать прежний app.js по новому адресу ?v=…: сохранишь такой, и он останется
// до следующей версии. Поэтому код сохраняем, только если пометка iqra-build в начале файла совпала с номером в адресе.
const rightCode = async (url, res) => { const v = new URL(url, location.href).searchParams.get("v"); return !v || (await res.clone().text()).slice(0, 200).includes(`iqra-build:${v} `); };
// код ещё прежний — установка срывается, работает старая версия, браузер попробует снова при следующем открытии
self.addEventListener("install", e => { e.waitUntil((async () => {
  const ask = u => new Request(u, { cache: "reload" }), code = SHELL.filter(u => u.includes("?v="));
  const got = await Promise.all(code.map(async u => { const r = await fetch(ask(u)); if (!r.ok || !await rightCode(u, r)) throw Error("stale " + u); return [u, r]; }));
  const c = await caches.open(V);
  await c.addAll(SHELL.filter(u => !code.includes(u)).map(ask)); await Promise.all(got.map(([u, r]) => c.put(u, r)));
  await freshOff().catch(() => {});
  await self.skipWaiting();
})()); });
// скачанные для чтения без сети суры: вместе с новой версией берём и новый текст (правки в Коране не должны застревать в старой копии)
const freshOff = async () => { const c = await caches.open(OFF), q = (await c.keys()).filter(r => /\/(quran|data\/wbw)\/\d{3}\.json$/.test(new URL(r.url).pathname));
  const next = async () => { for (let r; (r = q.shift());) { const res = await fetch(new Request(r.url, { cache: "reload" })).catch(() => null); if (res && res.ok) await c.put(r, res); else if (!res) q.length = 0; } };
  await Promise.all(Array.from({ length: 6 }, next)); };
// при обновлении картинки из старых кэшей переносим в IMG, а не удаляем вместе с ними — иначе после обновления
// сайта каждую картинку пришлось бы снова ждать из сети
const keepPics = async k => { const from = await caches.open(k), to = await caches.open(IMG);
  for (const r of await from.keys()) if (isPic(new URL(r.url).pathname) && !(await to.match(r))) { const res = await from.match(r); if (res) await to.put(r, res); } };
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== OFF && k !== IMG).map(k => keepPics(k).catch(() => {}).then(() => caches.delete(k))))).then(() => self.clients.claim())); });

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const own = u.origin === location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  // фото чтецов с Wikimedia: один раз скачали — дальше показываем из кэша сразу
  if (u.hostname === "upload.wikimedia.org" && isPic(u.pathname)) {
    e.respondWith(caches.match(u.href).then(hit => hit || fetch(u.href, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(IMG).then(c => c.put(u.href, cp)); } return res; }, () => fetch(e.request))));
    return;
  }
  if (!own && !fonts) return;
  if (fonts) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; })));
    return;
  }
  // данные (data/*.json) и код с ?v=… принадлежат своей версии сайта: из кэша без ожидания сети; данные раз за запуск сверяем в фоне
  const code = own && /\.(js|css)$/.test(u.pathname) && u.searchParams.has("v"), data = own && /\/(data\/.*|quran\/\d{3})\.json$/.test(u.pathname);
  if (code || data) {
    e.respondWith(caches.open(V).then(c => c.match(e.request).then(hit => hit || caches.open(OFF).then(o => o.match(e.request))).then(hit => {
      const put = res => { if (res.ok) c.put(e.request, res.clone()); return res; };
      const get = () => !code ? fetch(e.request, { cache: "no-cache" }).then(put) : fetch(e.request).then(async res => {
        if (await rightCode(e.request.url, res)) return put(res);
        const again = await fetch(e.request, { cache: "reload" }).catch(() => null);
        return again && again.ok ? (await rightCode(e.request.url, again) ? put(again) : again) : res;
      });
      if (!hit) return get();
      if (data && !fresh.has(u.pathname)) { fresh.add(u.pathname); e.waitUntil(get().catch(() => {})); }
      return hit;
    })));
    return;
  }
  if (own && isPic(u.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => {
      const key = u.pathname + u.search;
      const net = () => fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(IMG).then(c => c.put(e.request, cp)); } return res; });
      if (hit) { if (!fresh.has(key)) { fresh.add(key); e.waitUntil(net().catch(() => {})); } return hit; }
      fresh.add(key); return net();
    }));
    return;
  }
  // «сначала сеть», но при слабом интернете (степь, трасса) не ждём дольше 2 секунд — берём сохранённую копию
  const fromCache = () => caches.match(e.request).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : null));
  const net = fetch(e.request, { cache: "no-cache" }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return res; });
  e.respondWith(new Promise(resolve => {
    let done = false; const fin = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fromCache().then(fin), 2000);
    net.then(r => { clearTimeout(t); fin(r); }).catch(() => { clearTimeout(t); fromCache().then(r => { fin(r); if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
