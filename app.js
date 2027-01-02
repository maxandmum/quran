/* iqra-build:245 · Iqra — онлайн-курс чтения Корана. Клиентская часть без зависимостей. */
(() => {
"use strict";
// Safari до 15.4 и Chrome до 93 не знают Object.hasOwn: без замены там не открывались «Ошибки» и перенос прогресса
if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* ═════════════ хранилище ═════════════ */
const KEY = "qoqu.v1";
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const blank = () => ({ lang: null, theme: null, xp: 0, days: {}, lessons: {}, ex: {}, tests: {},
  badges: {}, mistakes: {}, hifz: {}, hifzAwarded: {}, hifzBonus: {}, reciter: "Husary_Muallim_128kbps", goal: 30, tr: { n: 0, ok: 0 }, view: { color: true, tr: true, tl: true, hifzTr: true },
  last: null, listen: { r: "mishary-alafasy/r1", s: 1 }, tsb: { k: 0, day: "", d: {}, t: {}, vib: true }, nzg: "m", at: 0 });
let S = blank();
let SAVED = null; // SAVED — что лежит в памяти браузера по сведениям этой вкладки
try { const raw = SAVED = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
S.hifzAwarded = S.hifzAwarded || {};
S.hifzBonus = S.hifzBonus || {};
for (const [n, marks] of Object.entries(S.hifz || {})) for (const [a, marked] of Object.entries(marks)) if (marked) S.hifzAwarded[`${n}:${a}`] = true;
S.view = Object.assign({ color: true, tr: true, tl: true, hifzTr: true }, S.view);
const save = () => { S.at = Date.now(); try { const raw = JSON.stringify(S); localStorage.setItem(KEY, raw); SAVED = raw; } catch (e) {} };
/* Сайт открыт в двух вкладках (или во вкладке и с главного экрана): у каждой своя копия прогресса, и раньше та, что записывала
   последней, стирала сделанное в другой. Теперь вкладка забирает чужую запись себе. Меняем на месте, не подменяя объекты:
   открытая страница держит ссылки на S.hifz[n], S.tsb и другие разделы. */
const isMap = x => !!x && typeof x === "object" && !Array.isArray(x);
function takeIn(cur, next) {
  const keep = cur === S || cur === S.hifz;
  for (const k of Object.keys(cur)) if (!(k in next)) { if (keep && isMap(cur[k])) takeIn(cur[k], {}); else delete cur[k]; }
  for (const [k, x] of Object.entries(next)) if (isMap(cur[k]) && isMap(x)) takeIn(cur[k], x); else cur[k] = x;
}
function takeSaved(own = false) { // own — язык и тему оставить как в этой вкладке; возвращает null или что изменилось
  let raw = null, next; try { raw = localStorage.getItem(KEY); if (!raw || raw === SAVED) return null; next = Object.assign(blank(), JSON.parse(raw)); } catch (e) { return null; }
  SAVED = raw; const { lang, theme, langManual } = S; if (own) Object.assign(next, { lang, theme, langManual });
  takeIn(S, next); return { lang: S.lang !== lang, theme: S.theme !== theme };
}

/* ═════════════ язык и тема ═════════════ */
// язык: ссылка «?lang=tr» — всегда; иначе при первом заходе — языки телефона, затем страна по часовому поясу
(() => {
  const LANGS = ["ru", "kk", "tr"];
  let q = null; try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  if (q && LANGS.includes(q.toLowerCase())) {
    S.lang = q.toLowerCase(); S.langManual = true;
    try { const u = new URL(location.href); u.searchParams.delete("lang"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    return;
  }
  if (S.lang) return;
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).map(x => String(x).toLowerCase().slice(0, 2));
  let l = list.find(x => LANGS.includes(x));
  if (!l) {
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    l = /^(Europe\/Istanbul|Asia\/Istanbul)$/.test(tz) ? "tr" : "ru"; // Турция — турецкий; Казахстан и остальные — русский
  }
  S.lang = l; S.langManual = false;
})();
// транскрипция для турецкой версии: из кириллической (русской) — латиницей по правилам турецкого письма
const CYR_TR = { а: "a", б: "b", в: "v", г: "ğ", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", қ: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "h", һ: "h", ғ: "ğ", ә: "e", ө: "ö", ү: "ü", ұ: "u", і: "i", ң: "n", ц: "ts", ч: "ç", ш: "ş", щ: "şç", ъ: "'", ы: "ı", ь: "", э: "e", ю: "yu", я: "ya", h: "h", "ʿ": "'" };
function cyrTr(str) {
  let out = "";
  for (const ch of String(str).replace(/дж/g, "c").replace(/Дж/g, "C").replace(/й/g, "y").replace(/Й/g, "Y").normalize("NFD")) {
    if (ch === "\u0304") { const last = out.slice(-1), m = { a: "â", i: "î", u: "û", A: "Â", I: "Î", U: "Û" }[last]; if (m) out = out.slice(0, -1) + m; continue; }
    if (/[\u0300-\u036f]/.test(ch)) continue;
    const low = ch.toLowerCase(), t = CYR_TR[low];
    out += t == null ? ch : (ch !== low ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  }
  // арабское «в» в кириллической записи — «у»: hууа → huva, вуджӯh → vucûh, ʿудуа̄н → 'udvân; удвоенное — vv: куууатан → kuvvatan, лаууа̄ма → lavvâma
  return out.replace(/uuu(?=[aeiâîuû])/g, "uvv").replace(/([aeıiâî])uuu/g, "$1vvu").replace(/uu(?![aeiâî])/g, "vu")
    .replace(/u(?=[aeiâî])/g, "v").replace(/([aeıiâî])u(?=v)/g, "$1v");
}
const TRL = o => S.lang === "tr" && o && typeof o === "object" && (o.tr || o.ru) ? (o.tr || cyrTr(o.ru)) : L(o).replace(/\u0443{3,}/g, "\u0443\u0443"); // «куууатан» пишем с двумя «у»
// чистая транскрипция для чтения (Коран, зикры, дуа): без точек под/над буквами и макронов — таджвид остаётся только в арабском тексте
const TLC = o => { let x = TRL(o); if (!x) return ""; if (S.lang !== "tr") x = x.replace(/h/g, "х").replace(/H/g, "Х");
  return x.normalize("NFD").replace(S.lang === "tr" ? /[\u0307\u0323\u0331]/g : /[\u0304\u0307\u0323\u0331]/g, "").replace(/[ʿʾ]/g, "").normalize("NFC"); };
const capFirst = x => x ? x.replace(/^(\P{L}*)(\p{L})/u, (m, a, b) => a + b.toLocaleUpperCase()) : x;
// окончание у числа по-казахски зависит от того, как число читается: 20-дан, 25-тен, 10-нан; 0 — «-нан», 1 — «-нің», 2 — «-і»
const KK_NUM = { 0: "ден дің і", 1: "ден дің і", 2: "ден нің сі", 3: "тен тің і", 4: "тен тің і", 5: "тен тің і", 6: "дан ның сы", 7: "ден нің сі", 8: "ден дің і", 9: "дан дың ы", 10: "нан ның ы", 20: "дан ның сы", 30: "дан дың ы", 40: "тан тың ы", 50: "ден дің і", 60: "тан тың ы", 70: "тен тің і", 80: "нен нің і", 90: "нан ның ы", 100: "ден дің і" };
const kkN = (n, i) => `${n}-${KK_NUM[n % 10 || n % 100 || (n ? 100 : 0)].split(" ")[i]}`;
const LX = (r, k, t) => S.lang === "ru" ? r : S.lang === "tr" ? t : k;
const L = o => o == null ? "" : (typeof o === "string" ? o : (o[S.lang] ?? (S.lang === "tr" ? o.ru : undefined) ?? o.kk ?? ""));
const applyArz = () => document.documentElement.style.setProperty("--arz", String(S.arz || 1));
const applyTheme = () => {
  applyArz();
  if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#e8efe9";
};
applyTheme();
// стекло: на слабых телефонах размытие тормозит прокрутку — там плотный фон
// iPhone и iPad в части версий iOS всегда сообщают «2 ядра», поэтому по ядрам их не судим
try { if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 && !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent))) document.documentElement.classList.add("no-glass"); } catch (e) {}
// светлая тема по умолчанию; «system» — как в настройках устройства
const isDark = () => S.theme === "dark" || (S.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
// цвета таджвида: на тёмном фоне — светлее и насыщеннее
const RC_DARK = { izhar: "#f2c14e", qalqala: "#ff9447", madd2: "#b5d35b", madd46: "#ff6f61", madd6: "#ff4d8d", ghunna: "#e07be0",
  ikhfa: "#3fcf8e", ikhfa_sh: "#8ee3c0", idgham: "#5aa2ff", idgham_ng: "#a9c8ff", idgham_m: "#3fd0e0", iqlab: "#a78bfa" };
const RC = k => (isDark() && RC_DARK[k]) || (CORE && CORE.rules[k] ? CORE.rules[k].c : "inherit");

const UI = {
  brand: ["Iqra", "Iqra", "Iqra"], today: ["Басты", "Главная", "Ana sayfa"], learn: ["Оқу", "Учёба", "Ders"], menu: ["Мәзір", "Меню", "Menü"], surasT: ["Сүрелер", "Суры", "Sureler"],
  salam: ["Ассаламу ағалейкум", "Ассаляму алейкум", "Esselâmu aleyküm"],
  brandSub: ["Құранды нөлден оқу", "Коран с нуля", "Sıfırdan Kur'an"],
  home: ["Басты", "Главная", "Ana sayfa"], course: ["Курс", "Курс", "Kurs"], ref: ["Анықтама", "Справочник", "Rehber"],
  suras: ["Құран", "Коран", "Kur'an"], practice: ["Жаттығу", "Практика", "Pratik"], me: ["Профиль", "Профиль", "Profil"],
  listen: ["Тыңдау", "Слушать", "Dinle"], readers: ["Қарилар", "Чтецы", "Kurralar"], namaz: ["Намаз", "Намаз", "Namaz"],
  heroTitle: ["Құранды оқуды нөлден үйреніңіз", "Научитесь читать Коран с нуля", "Kur'an okumayı sıfırdan öğrenin"],
  heroLead: ["Араб әріптерінен бастап тәжуидпен оқуға дейін — 110 қысқа сабақ, жаттығулар және қарилардың дауысы.",
    "От арабских букв до чтения с таджвидом — 110 коротких уроков, упражнения и голоса чтецов.", "Arap harflerinden tecvidli okumaya — 110 kısa ders, alıştırmalar ve kurraların sesleri."],
  heroWord: ["«Оқы!» — Құранның алғашқы түскен сөзі", "«Читай!» — первое ниспосланное слово Корана", "«Oku!» — Kur'an'ın inen ilk kelimesi"],
  start: ["Бірінші сабақты бастау", "Начать первый урок", "İlk derse başla"], cont: ["Жалғастыру", "Продолжить", "Devam et"],
  seeCourse: ["Курс картасы", "Карта курса", "Kurs haritası"], nextLesson: ["Келесі сабақ", "Следующий урок", "Sonraki ders"],
  streak: ["күн қатарынан", "дней подряд", "gün üst üste"], todayXp: ["бүгінгі ұпай", "очков сегодня", "bugünkü puan"],
  lessonsDone: ["сабақ өтілді", "уроков пройдено", "ders bitti"], of: ["/", "/", "/"],
  modules: ["Төрт модуль", "Четыре модуля", "Dört modül"], how: ["Қалай оқимыз", "Как заниматься", "Nasıl çalışmalı"],
  how1t: ["Күнде 20 минут", "20 минут в день", "Günde 20 dakika"], how1: ["Бір сабақ — бір отырыс. Күнделікті аздан оқу тиімдірек.", "Один урок — одно занятие. Понемногу каждый день — эффективнее.", "Bir ders — bir çalışma. Her gün biraz daha etkilidir."],
  how2t: ["Дауыстап оқыңыз", "Читайте вслух", "Sesli okuyun"], how2: ["Әр сөзді басып, қаридан тыңдаңыз да, қайталаңыз.", "Нажимайте на слова, слушайте чтеца и повторяйте.", "Kelimelere dokunun, kurrayı dinleyin ve tekrar edin."],
  how3t: ["Жаттығуды өткізбеңіз", "Не пропускайте практику", "Pratiği atlamayın"], how3: ["Білімді жаттығулар мен тренажёрлар бекітеді.", "Знание закрепляют упражнения и тренажёры.", "Bilgiyi alıştırmalar pekiştirir."],
  lesson: ["Сабақ", "Урок", "Ders"], module: ["Бөлім", "Часть", "Bölüm"], goal: ["Мақсат", "Цель", "Hedef"],
  soon: ["дайындалуда", "в разработке", "hazırlanıyor"], doneL: ["өтілді", "пройден", "bitti"],
  finish: ["Сабақты аяқтау", "Завершить урок", "Dersi bitir"],
  finishHint: ["Жаттығуларды орындадыңыз ба? Сабақты белгілеп, жолды жалғастырыңыз.", "Упражнения сделаны? Отметьте урок и двигайтесь дальше.", "Alıştırmalar tamam mı? Dersi işaretleyin ve devam edin."], finished: ["Сабақ аяқталды", "Урок завершён", "Ders bitti"],
  prev: ["Алдыңғы", "Назад", "Geri"], next: ["Келесі", "Далее", "İleri"],
  check: ["Өзін-өзі тексеру", "Проверьте себя", "Kendinizi deneyin"],
  right: ["Дұрыс!", "Верно!", "Doğru!"], wrongTry: ["Қате. Тағы көріңіз.", "Неверно. Попробуйте ещё.", "Yanlış. Tekrar deneyin."],
  found: ["Табылды", "Найдено", "Bulundu"], allFound: ["Барлығы табылды!", "Всё найдено!", "Hepsi bulundu!"],
  clear: ["Тазалау", "Очистить", "Temizle"], traceHint: ["Сұр үлгінің үстінен жүріңіз", "Обведите серый образец", "Gri örneğin üzerinden geçin"],
  traceGood: ["Жақсы! Үлгі жабылды.", "Хорошо! Образец обведён.", "Güzel! Örnek çizildi."], traceMore: ["Үлгіні толығырақ жабыңыз", "Обведите образец полнее", "Örneği daha tam çizin"],
  checkTrace: ["Тексеру", "Проверить", "Kontrol et"],
  reset: ["Қайта бастау", "Сбросить", "Sıfırla"], undo: ["Болдырмау", "Отменить", "Geri al"],
  play: ["Тыңдау", "Слушать", "Dinle"], pause: ["Тоқтату", "Пауза", "Duraklat"],
  reciter: ["Қари", "Чтец", "Kurra"], repeat: ["Қайталау", "Повтор", "Tekrar"], speed: ["Жылдамдық", "Скорость", "Hız"],
  colors: ["Тәжуид түстері", "Цвета таджвида", "Tecvid renkleri"], translit: ["Оқылуы", "Транскрипция", "Okunuş"],
  hifz: ["Жаттау", "Учить наизусть", "Ezberle"], read: ["Оқу", "Читать", "Oku"],
  memorized: ["Жаттадым", "Выучил(а)", "Ezberledim"], ayat: ["аят", "аятов", "ayet"],
  hz0: ["Толық мәтін", "Полный текст", "Tam metin"], hz1: ["Жартысын жасыру", "Скрыть половину", "Yarısını gizle"],
  hz2: ["Бірінші әріптер", "Первые буквы", "İlk harfler"], hz3: ["Толық жасыру", "Скрыть всё", "Hepsini gizle"],
  hzHint: ["Жасырылған сөзді басып, тексеріңіз. Аятты есте сақтағанда «Жаттадым» белгісін қойыңыз.",
    "Нажмите на скрытое слово, чтобы проверить себя. Отметьте «Выучил(а)», когда помните аят.", "Kendinizi denemek için gizli kelimeye dokunun. Ayeti hatırladığınızda «Ezberledim»i işaretleyin."],
  audioErr: ["Аудио жүктелмеді. Интернетті тексеріңіз.", "Аудио не загрузилось. Проверьте интернет.", "Ses yüklenemedi. İnterneti kontrol edin."],
   bmAdd: ["Бетбелгі", "Закладка", "Yer imi"], bmOn: ["Бетбелгіге қосылды", "Аят добавлен в закладки", "Ayet yer imlerine eklendi"], bmOff: ["Бетбелгіден алынды", "Закладка убрана", "Yer imi kaldırıldı"], tapWordWbw: ["Сөзді басыңыз — аудармасын көресіз", "Нажмите на слово — увидите перевод", "Kelimeye dokunun — anlamını görün"], 
  trainers: ["Тақырып таңдау", "Выбрать тему", "Konu seç"], startTr: ["Бастау", "Начать", "Başla"], again: ["Тағы бір рет", "Ещё раз", "Tekrar"],
  question: ["Сұрақ", "Вопрос", "Soru"], result: ["Нәтиже", "Результат", "Sonuç"], correct: ["дұрыс", "верно", "doğru"],
  backTr: ["Тақырыптарға", "К темам", "Konulara dön"], plusXp: ["ұпай", "очков", "puan"],
  testTitle: ["Бақылау жұмысы", "Контрольная работа", "Sınav"], testStart: ["Бақылауды бастау", "Начать контрольную", "Sınava başla"],
  testPass: ["Өтті! Келесі модульге дайынсыз.", "Сдано! Вы готовы к следующему модулю.", "Geçtiniz! Sonraki modüle hazırsınız."],
  testFail: ["Әлі ерте. Қате кеткен тақырыптарды қайталап, қайта тапсырыңыз.", "Пока рано. Повторите темы с ошибками и попробуйте снова.", "Henüz erken. Hatalı konuları tekrar edip yeniden deneyin."],
  best: ["Ең жақсы нәтиже", "Лучший результат", "En iyi sonuç"],
  level: ["Деңгей", "Уровень", "Seviye"], xp: ["ұпай", "очков", "puan"], badges: ["Марапаттар", "Награды", "Ödüller"],
  dailyGoal: ["Күнделікті мақсат", "Цель на день", "Günlük hedef"], week: ["Осы апта", "Эта неделя", "Bu hafta"],
  settings: ["Баптаулар", "Настройки", "Ayarlar"], theme: ["Тақырып", "Тема", "Tema"], light: ["Күндізгі", "Дневная", "Açık"],
  dark: ["Түнгі", "Ночная", "Koyu"], system: ["Жүйелік", "Системная", "Sistem"], language: ["Тіл", "Язык", "Dil"],
  resetAll: ["Барлық прогресті өшіру", "Удалить весь прогресс", "Tüm ilerlemeyi sil"],
  resetAsk: ["Прогресс, ұпайлар мен марапаттар өшеді. Тіл мен қала қалады. Сенімдісіз бе?", "Прогресс, очки и награды будут удалены. Язык и город останутся. Вы уверены?", "İlerleme, puanlar ve ödüller silinecek. Dil ve şehir kalacak. Emin misiniz?"],
  yesReset: ["Иә, өшіру", "Да, удалить", "Evet, sil"], cancel: ["Болдырмау", "Отмена", "İptal"], resetDone: ["Прогресс өшірілді", "Прогресс удалён", "İlerleme silindi"],
  savedHere: ["Прогресс осы құрылғыдағы браузерде сақталады.", "Прогресс хранится в браузере на этом устройстве.", "İlerleme bu cihazdaki tarayıcıda saklanır."],
  badgeGot: ["Жаңа марапат", "Новая награда", "Yeni ödül"],
  alphabet: ["Әліпби", "Алфавит", "Alfabe"], tajweed: ["Тәжуид ережелері", "Правила таджвида", "Tecvid kuralları"], makhraj: ["Махраж картасы", "Карта махраджей", "Mahreç haritası"],
  forms4: { ru: ["отдельно", "в начале", "в середине", "в конце"], kk: ["жеке", "басында", "ортасында", "соңында"], tr: ["ayrı", "başta", "ortada", "sonda"] },
  sound: ["Дыбысы", "Звук", "Ses"], name: ["Аты", "Название", "Adı"], mk: ["Махраж", "Махрадж", "Mahreç"], sifat: ["Сипаттары", "Сифаты", "Sıfatlar"],
  joins: ["Қосылуы", "Соединение", "Bitişme"], joinsY: ["екі жағынан", "с обеих сторон", "iki taraftan"], joinsN: ["солға қосылмайды", "не соединяется слева", "soldan bitişmez"],
  openLesson: ["Сабақты ашу", "Открыть урок", "Dersi aç"], examples: ["Мысалдар", "Примеры", "Örnekler"],
  notFound: ["Бет табылмады", "Страница не найдена", "Sayfa bulunamadı"], toHome: ["Басты бетке", "На главную", "Ana sayfaya"],
  sortHint: ["Әріп қай топқа жатады?", "К какой группе относится буква?", "Harf hangi gruba ait?"],
  orderHint: ["Әріптерді басып, сөзді құрыңыз", "Собирайте слово, нажимая на буквы", "Harflere dokunarak kelimeyi kurun"],
  listenFirst: ["Алдымен тыңдаңыз", "Сначала послушайте", "Önce dinleyin"],
  wordsLearned: ["Бүкіл курс 110 сабақтан тұрады.", "Весь курс — 110 уроков.", "Tüm kurs — 110 ders."],
  dayNames: { ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], kk: ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"], tr: ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"] },
  goals: ["Жеңіл", "Лёгкая", "Hafif"], goalm: ["Қалыпты", "Обычная", "Normal"], goalh: ["Қарқынды", "Интенсивная", "Yoğun"],
  ayahN: ["аят", "аят", "ayet"], playAll: ["Барлығын тыңдау", "Слушать всё", "Hepsini dinle"],
  stopAt: ["Тоқтағанда", "При остановке", "Durunca"],
  welcomeBack: ["Қош келдіңіз!", "С возвращением!", "Tekrar hoş geldiniz!"],
  tl: ["Аударма", "Перевод", "Meal"], tlBy: ["Мағына аудармасы: Халифа Алтай", "Перевод смыслов: Эльмир Кулиев", "Meal: Diyanet İşleri Başkanlığı"],
  tlErr: ["Аударма жүктелмеді. Интернетті тексеріңіз.", "Перевод не загрузился. Проверьте интернет.", "Meal yüklenemedi. İnterneti kontrol edin."],
  search: ["Іздеу", "Поиск", "Ara"],
  all: ["Барлығы", "Все", "Hepsi"], juz30: ["30-жүз", "Джуз 30", "30. cüz"], started: ["Басталғандар", "Начатые", "Başlananlar"],
  mecca: ["Мекке", "Мекка", "Mekke"], medina: ["Медине", "Медина", "Medine"], nothing: ["Ештеңе табылмады", "Ничего не найдено", "Bulunamadı"],
  contRead: ["Оқуды жалғастыру", "Продолжить чтение", "Okumaya devam"], quranLead: ["114 сүре: тәжуид түстері, оқылуы, мағына аудармасы және әр аяттың аудиосы.", "114 сур: цвета таджвида, транскрипция, перевод смыслов и аудио каждого аята.", "114 sure: tecvid renkleri, okunuş, meal ve her ayetin sesi."],
  reciters: ["Қарилар", "Чтецы", "Kurralar"], teach: ["үйретуші", "обучающее", "öğretici"], mujawwad: ["мужәууад", "муджаввад", "mücevved"],
  ref2: ["Анықтама: әліпби, тәжуид, махраж", "Справочник: алфавит, таджвид, махрадж", "Rehber: alfabe, tecvid, mahreç"],
  sayName: ["Атын тыңдау", "Название", "Adı"], syll: ["Буындар", "Слоги", "Heceler"],
  ttsNote: ["Әріп аты мен буындарды құрылғының араб дауысы оқиды. Сөз мысалдарын — қари оқиды.", "Название буквы и слоги читает арабский голос устройства. Примеры слов — голос чтеца.", "Harf adını ve heceleri cihazın Arapça sesi okur. Örnek kelimeler — kurranın sesi."],
  noTts: ["Құрылғыда араб дауысы табылмады — қари оқыған мысал қосылады.", "На устройстве нет арабского голоса — включаю пример в исполнении чтеца.", "Cihazda Arapça ses yok — kurranın okuduğu örneği açıyorum."],
  install: ["Телефонға орнату", "Установить на телефон", "Telefona yükle"],
  footer: ["Құран мәтіні — османдық жазу, Хафс риуаяты (Tanzil). Мағына аудармасы — Халифа Алтай. Аудио: EveryAyah, Quran.com, mp3quran.net, «Хисну-л-муслим» (hisnmuslim.com).",
    "Текст Корана — усманский рисм, риваят Хафс (Tanzil). Перевод смыслов — Эльмир Кулиев. Аудио: EveryAyah, Quran.com, mp3quran.net, «Хиснуль-муслим» (hisnmuslim.com).", "Kur'an metni — Osmanî resm, Hafs rivayeti (Tanzil). Meal — Diyanet İşleri Başkanlığı. Ses: EveryAyah, Quran.com, mp3quran.net, «Hısnü'l-Müslim» (hisnmuslim.com)."],
  footer2: ["Бұл курс оқуды үйретеді; мағынасын білу үшін сенімді тәпсірді оқыңыз. Мүмкіндігінше оқуыңызды ұстазға тексертіңіз.",
    "Курс учит чтению; для понимания смысла читайте надёжный тафсир. По возможности проверяйте чтение у преподавателя.", "Kurs okumayı öğretir; anlam için güvenilir bir tefsir okuyun. Mümkünse okumanızı bir hocaya kontrol ettirin."],
};
const T = k => { const v = UI[k]; return v ? (S.lang === "tr" ? (v[2] ?? v[1]) : v[S.lang === "ru" ? 1 : 0]) : k; };
const ayatN = n => { if (S.lang === "tr") return n + " ayet"; if (S.lang !== "ru") return n + " аят"; const m10 = n % 10, m100 = n % 100; return n + (m10 === 1 && m100 !== 11 ? " аят" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? " аята" : " аятов"); };

/* ═════════════ утилиты ═════════════ */
const $ = (s, r = document) => r.querySelector(s);
// огромный монитор: страница увеличена через zoom у body (--z в app.css), на остальных экранах 1.
// Координаты мыши, прокрутка и размер окна приходят в точках экрана, а left/top/width внутри страницы — в точках страницы
const uiZ = () => +getComputedStyle(document.documentElement).getPropertyValue("--z") || 1;
const rectOf = el => {
  const r = el.getBoundingClientRect(); if (uiZ() === 1) return r;
  const b = document.body, k = b.getBoundingClientRect().width / b.offsetWidth || 1; // старый Safari уже отдаёт точки страницы: k = 1
  return { left: r.left / k, top: r.top / k, right: r.right / k, bottom: r.bottom / k, width: r.width / k, height: r.height / k };
};
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};
// el.append(...) без «null»/«undefined» на экране: нативный append печатает их как текст, пустые части пропускаем
const appendAll = (el, ...kids) => { el.append(...kids.flat().filter(c => c != null && c !== false)); return el; };
const AR_RUN = /[\u0600-\u06FF\u0750-\u077F\u08F0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF](?:[\u0600-\u06FF\u0750-\u077F\u08F0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s\-+=]*[\u0600-\u06FF\u0750-\u077F\u08F0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF])?/g;
const md = s => {
  s = esc(L(s));
  const keep = [];
  s = s.replace(/⟦(.+?)⟧/g, (_, x) => { keep.push(x); return "\u0001" + (keep.length - 1) + "\u0002"; });
  s = s.replace(AR_RUN, m => { keep.push(m); return "\u0001" + (keep.length - 1) + "\u0002"; });
  s = s.replace(/\u0001(\d+)\u0002/g, (_, i) => '<span class="ar">' + keep[+i] + "</span>");
  s = s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  return s.split(/\n\n+/).map(par => {
    const lines = par.split("\n");
    if (lines.every(x => x.startsWith("- "))) return "<ul>" + lines.map(x => "<li>" + x.slice(2) + "</li>").join("") + "</ul>";
    return "<p>" + lines.join("<br>") + "</p>";
  }).join("");
};
const mdInline = s => md(s).replace(/<\/?p>/g, "");
const mdEl = (s, cls = "md") => h("div", { class: cls, html: md(s) });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const AR_DIG = "٠١٢٣٤٥٦٧٨٩";
const arNum = n => String(n).split("").map(d => AR_DIG[d]).join("");

/* ═════════════ иконки ═════════════ */
const I = {
  // нижнее и боковое меню: контур; у открытого раздела .fs заливается, .ko становится «вырезом» (см. app.css)
  navHome: '<path class="fs" d="M4 10.4 12 3.9l8 6.5v9.1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path class="ko" d="M10 20.5v-4c0-1.2.8-2.2 2-3.1 1.2.9 2 1.9 2 3.1v4"/>',
  navLearn: '<path class="fs" d="M3 6.5c3-1.2 6-1.2 9 .8 3-2 6-2 9-.8V19c-3-1.2-6-1.2-9 .8-3-2-6-2-9-.8z"/><path class="ko" d="M12 7.6v11.8"/>',
  navQuran: '<path class="fs" d="M4.5 11c2.5-1.8 5-1.8 7.5 0 2.5-1.8 5-1.8 7.5 0V5.5c-2.5-1.8-5-1.8-7.5 0-2.5-1.8-5-1.8-7.5 0z"/><path class="ko" d="M12 5.9v4.7"/><path d="M6 21l12-7.6M18 21 6 13.4"/>',
  navNamaz: '<rect class="fs" x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4V2.2M12 4V2.2M15 4V2.2M9 21.8V20M12 21.8V20M15 21.8V20"/><path class="ko" d="M9.3 16.8v-4.9c0-1.6 1.1-2.8 2.7-4.1 1.6 1.3 2.7 2.5 2.7 4.1v4.9"/>',
  navFlame: '<path class="fs" d="M12 22c4 0 7-3 7-7 0-3-2-5.5-3.5-7-.5 2-1.5 3-3 3 .5-3-1-6-3.5-8 0 3-1.5 5-3 6.5C4.5 11 5 13 5 15c0 4 3 7 7 7z"/><path class="ko" d="M12 19.2c1.6 0 2.8-1.2 2.8-2.8 0-1.3-.8-2.3-1.6-3.1-.2.9-.8 1.4-1.6 1.4.2-1.2-.4-2.3-1.3-3.1-.1 1.4-1.1 2.3-1.6 3.2-.3.5-.4 1-.4 1.6 0 1.6 1.2 2.8 2.7 2.8z"/>',
  navUser: '<circle class="fs" cx="12" cy="8" r="3.8"/><path class="fs" d="M4.5 20.6a7.5 7.5 0 0 1 15 0z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17M14.7 12.8a3.5 3.5 0 1 0 2.5 5.5 3.5 3.5 0 0 1-2.5-5.5"/>',
  home: '<path d="M3.5 10.5 12 3.5l8.5 7M5.5 9v11h4.5v-6h4v6h4.5V9"/>',
  path: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.5 6.5c5 0 7 2 7 5M15.5 13.5c0 3-2 4.5-7 4.5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 1h13v-3"/><path d="M9 8h6M9 11h4"/>',
  quran: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  learn: '<path d="M3 6.5c3-1.2 6-1.2 9 .8 3-2 6-2 9-.8V19c-3-1.2-6-1.2-9 .8-3-2-6-2-9-.8z"/><path d="M12 7.3v12.5"/>',
  stand: '<path d="M5 21l14-8.5M19 21L5 12.5"/><path d="M4.5 11c2.5-1.8 5-1.8 7.5 0 2.5-1.8 5-1.8 7.5 0V5.5c-2.5-1.8-5-1.8-7.5 0-2.5-1.8-5-1.8-7.5 0z"/>',
  mat: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4V2M12 4V2M15 4V2M9 22v-2M12 22v-2M15 22v-2"/><path d="M12 8.5l3 3.5-3 3.5-3-3.5z"/>',
  beads: '<circle cx="12" cy="4.2" r="1.3"/><circle cx="16.5" cy="5.8" r="1.3"/><circle cx="18.2" cy="10" r="1.3"/><circle cx="16.5" cy="14.2" r="1.3"/><circle cx="7.5" cy="14.2" r="1.3"/><circle cx="5.8" cy="10" r="1.3"/><circle cx="7.5" cy="5.8" r="1.3"/><path d="M12 15.5v5M10.3 21.5h3.4"/>',
  flip: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5"/>', vib: '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4 8v8M20 8v8"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>', belloff: '<path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2H8"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M4 4l16 16"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>', dots: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>', shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9.5 12l1.8 1.8L15 10"/>', chevd: '<path d="M6 9l6 6 6-6"/>', chev: '<path d="M9 6l6 6-6 6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>', chevl: '<path d="M15 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', bookmark: '<path d="M6 3.5h12v17l-6-4.2-6 4.2z"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5.5-3.5-7-.5 2-1.5 3-3 3 .5-3-1-6-3.5-8 0 3-1.5 5-3 6.5C4.5 11 5 13 5 15c0 4 3 7 7 7z"/>',
  star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', rule: '<path d="M4 6h16M4 12h10M4 18h7"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', bridge: '<path d="M3 17h18M5 17V9a7 7 0 0 1 14 0v8M9 17v-5M15 17v-5"/>',
  repeat: '<path d="M4 12a7 7 0 0 1 12-5l3 3M20 12a7 7 0 0 1-12 5l-3-3"/><path d="M19 4v6h-6M5 20v-6h6"/>',
  picture: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l4.8-4.2 3.4 3 3.2-3.4L20.5 17"/>',
  pencil: '<path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/><path d="M14.5 6.3l3.2 3.2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  prevT: '<path d="M6 5v14"/><path d="M19 5.5v13L9 12z" fill="currentColor" stroke="none"/>',
  nextT: '<path d="M18 5v14"/><path d="M5 5.5v13L15 12z" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  headph: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4.5" height="7" rx="1.5"/><rect x="16" y="14" width="4.5" height="7" rx="1.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
  out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4.25 4.25 0 0 1-.5 8.5z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/>',
  insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".7" fill="currentColor"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.9v.3M12 16.6v.2"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7.5v7M9 11.5l3 3 3-3"/>',
  quiz: '<rect x="4" y="3.5" width="13" height="17" rx="2.5"/><path d="M8.3 9a2.2 2.2 0 1 1 3.2 2c-.7.3-1 .8-1 1.6M10.5 15.8v.2M20 7v12.5a1.5 1.5 0 0 1-1.5 1.5H8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  drop: '<path d="M12 3.2c3.7 4.4 6.2 7.7 6.2 10.8a6.2 6.2 0 0 1-12.4 0c0-3.1 2.5-6.4 6.2-10.8z"/><path d="M9 14.4a3 3 0 0 0 2.7 2.9"/>',
  printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
};
// картинки из img/ui (ChatGPT, обработанные): если файл не загрузился, показывается прежняя иконка (см. .pic-fail в app.css)
const pic = (n, fb, cls = "") => `<img class="pic ${cls}" src="img/ui/${n}.webp" alt="" decoding="sync" draggable="false">` + (fb ? icon(fb, "pic-fb") : "");
document.addEventListener("error", e => { const t = e.target; if (t && t.classList && t.classList.contains("pic")) t.parentElement?.classList.add("pic-fail"); }, true);
const icon = (n, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
// восьмиконечная розетка (как знак конца аята / руб-уль-хизб)
const ROS = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><rect x="18" y="18" width="64" height="64" rx="6"/><rect x="18" y="18" width="64" height="64" rx="6" transform="rotate(45 50 50)"/></g><circle cx="50" cy="50" r="27" fill="none" stroke="var(--surface)" stroke-width="2.5" opacity=".55"/></svg>';
const rosette = (label, cls = "") => `<span class="ros ${cls}">${ROS}<span class="rn">${label}</span></span>`;
const ayahMark = n => `<span class="an"><svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4"><rect x="20" y="20" width="60" height="60" rx="6"/><rect x="20" y="20" width="60" height="60" rx="6" transform="rotate(45 50 50)"/></g></svg>${arNum(n)}</span>`;

/* ═════════════ данные ═════════════ */
let CORE = null, COURSE = null;
const LESSONS = {};
const fetchJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }).catch(e => { e.net = true; throw e; });
async function loadModule(m) {
  // без сети ошибку не запоминаем: иначе уроки модуля оставались «несуществующими» и после того, как интернет вернулся
  if (!LESSONS[m]) LESSONS[m] = fetchJSON(`data/lessons-m${m}.json`).catch(e => { delete LESSONS[m]; throw e; });
  return LESSONS[m];
}
const letterBy = ar => CORE.letters.find(x => x.ar === ar);
const suraBy = n => CORE.suras.find(s => s.n === +n);
// подпись аята везде одна, в две строки: «Сура Ар-Рахман», под ней «55:13»
const ayahRef = (s, a) => { const nm = h("span", { class: "nb" }, L(suraBy(s).name));
  return h("span", { class: "ayref" }, h("span", {}, LX(["Сура ", nm], [nm, " сүресі"], [nm, " suresi"])), " ", h("span", { class: "num" }, `${s}:${a}`)); };
// тексты сур подгружаются по одной: quran/001.json …
const SURA_P = {}, SURA_D = {};
const loadSura = n => SURA_P[n] || (SURA_P[n] = fetchJSON(`quran/${String(n).padStart(3, "0")}.json`)
  .then(d => (SURA_D[n] = d)).catch(e => { delete SURA_P[n]; throw e; }));
// перевод смыслов: Кулиев (ru) и Халифа Алтай (kk) — api.alquran.cloud, запасной источник — jsDelivr
const TL = {};
/* ───── суры без интернета: текст, перевод и аудио чтеца — в отдельный кэш (его не трогают обновления сайта) ───── */
const OFF_CACHE = "iqra-off";
const offURLs = (n, rec = S.reciter, lang = S.lang) => { const s = suraBy(n), u = [new URL(`quran/${pad3(n)}.json`, location.href).href, new URL(`data/wbw/${pad3(n)}.json`, location.href).href,
  `https://api.alquran.cloud/v1/surah/${n}/${({ ru: "ru.kuliev", kk: "kk.khalifahaltai", tr: "tr.diyanet" })[lang]}`];
  for (let a = 1; a <= s.c; a++) u.push(ayahURL(n, a, rec)); return u; };
const isOff = n => !!(S.off && S.off[n] && S.off[n].complete && S.off[n].rec === S.reciter && S.off[n].lang === S.lang);
async function offSave(n, onP) {
  if (!("caches" in window)) throw new Error("nocache");
  const rec = S.reciter, lang = S.lang;
  const c = await caches.open(OFF_CACHE), urls = offURLs(n, rec, lang); let k = 0, bad = 0;
  const one = async u => {
    try {
      let response = await c.match(u);
      const download = !response || !response.ok || response.type === "opaque";
      if (download) {
        response = await fetch(u, { mode: "cors" });
      }
      if (!response.ok || response.type === "opaque") throw new Error("unreadable");
      if (u.endsWith(".mp3")) {
        if (!/^(audio\/|application\/octet-stream)/i.test(response.headers.get("content-type") || "")) throw new Error("not audio");
        if (!(await response.clone().blob()).size) throw new Error("empty audio");
      } else await response.clone().json();
      if (download) await c.put(u, response);
    } catch (e) { bad++; }
    onP(++k / urls.length);
  };
  const q = [...urls]; await Promise.all([0, 1, 2, 3, 4].map(async () => { while (q.length) await one(q.shift()); }));
  if (bad > 0) throw new Error("net");
  S.off = S.off || {}; const old = S.off[n]; S.off[n] = { rec, lang, complete: true }; save();
  // скачали с другим чтецом или на другом языке: прежние записи больше не нужны, иначе они занимали бы место навсегда
  if (old) { const now = new Set(urls); for (const u of offURLs(n, old.rec, old.lang)) if (!now.has(u)) await c.delete(u); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
// для сохранённой суры заранее готовим локальные ссылки на аудио — плеер берёт их без сети и без задержки (важно для iPhone)
let OFF_MAP = {}, OFF_PREP_SEQ = 0;
async function offPrep(n) {
  const seq = ++OFF_PREP_SEQ;
  for (const u of Object.values(OFF_MAP)) URL.revokeObjectURL(u); OFF_MAP = {};
  if (!isOff(n) || !("caches" in window)) return;
  const prepared = {};
  try {
    const c = await caches.open(OFF_CACHE);
    for (const u of offURLs(n, S.off[n].rec).slice(2)) {
      const r = await c.match(u);
      if (r && r.ok && r.type !== "opaque") prepared[u] = URL.createObjectURL(await r.blob());
    }
  } catch (e) {}
  if (seq === OFF_PREP_SEQ) OFF_MAP = prepared;
  else for (const u of Object.values(prepared)) URL.revokeObjectURL(u);
}
async function offDrop(n) { const c = await caches.open(OFF_CACHE), o = S.off[n]; for (const u of offURLs(n, o.rec, o.lang)) await c.delete(u); delete S.off[n]; save(); }
function offBtn(n, onChanged = () => {}) {
  const b = h("button", { class: "tog off-b" });
  const draw = () => { b.innerHTML = icon(isOff(n) ? "check" : "download") + esc(isOff(n) ? LX("Сохранена офлайн", "Офлайн сақталған", "Çevrimdışı kayıtlı") : LX("Скачать для офлайна", "Офлайнға жүктеу", "Çevrimdışı için indir")); b.setAttribute("aria-pressed", String(isOff(n))); onChanged(); };
  b.onclick = async () => {
    if (isOff(n)) { if (await ask({ title: LX("Удалить из офлайна?", "Офлайннан өшіру керек пе?", "Çevrimdışından silinsin mi?"), text: LX("Текст и аудио этой суры будут снова загружаться из интернета.", "Бұл сүренің мәтіні мен аудиосы қайтадан интернеттен жүктеледі.", "Bu surenin metni ve sesi yeniden internetten yüklenecek."), yes: LX("Удалить", "Өшіру", "Sil"), no: LX("Оставить", "Қалдыру", "Kalsın"), icon: "download" })) { await offDrop(n); draw(); } return; }
    b.disabled = true;
    try { await offSave(n, p => { b.innerHTML = icon("download") + `<span class="num">${Math.round(p * 100)}%</span>`; }); toast(LX("Сура доступна без интернета", "Сүре интернетсіз қолжетімді", "Sure internetsiz kullanılabilir")); if (b.isConnected) offPrep(n); }
    catch (e) { toast(LX("Не удалось скачать — проверьте интернет", "Жүктеу мүмкін болмады — интернетті тексеріңіз", "İndirilemedi — interneti kontrol edin")); }
    b.disabled = false; draw(); };
  draw(); return b;
}
function loadTl(n) {
  const ru = S.lang === "ru", k = (LX("ru", "kk", "tr")) + n;
  const api = `https://api.alquran.cloud/v1/surah/${n}/${LX("ru.kuliev", "kk.khalifahaltai", "tr.diyanet")}`;
  const get = () => isOff(n) && "caches" in window ? caches.open(OFF_CACHE).then(c => c.match(api)).then(r => r && r.type !== "opaque" ? r : fetch(api)).catch(() => fetch(api)) : fetch(api);
  if (!TL[k]) TL[k] = get()
    .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => j.data.ayahs.map(a => a.text))
    .catch(() => fetchJSON(`https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${LX("rus-elmirkuliev", "kaz-khalifahaltai", "tur-diyanetisleri")}/${n}.json`).then(j => j.chapter.map(a => a.text)))
    .then(a => a.map(t => String(t).replace(/\r/g, "").trim()))
    .catch(e => { delete TL[k]; throw e; });
  return TL[k];
}
const moduleOf = n => COURSE.modules.find(m => n >= m.from && n <= m.to);

/* ═════════════ аудио ═════════════ */
// чтецы для чтения по аятам (EveryAyah): все 11 чтецов раздела «Чтецы» + 2 обучающих записи
const RECITERS = [
  ["Husary_Muallim_128kbps", ["Хусари — үйретуші, баяу", "Хусари — обучающее, медленно", "Husarî — öğretici, yavaş"], "learn"],
  ["Minshawy_Teacher_128kbps", ["Миншауи — балалармен қайталау", "Миншави — с повтором за детьми", "Minşâvî — çocuklarla tekrar"], "learn"],
  ["Alafasy_128kbps", ["Мишари әл-Афаси", "Мишари аль-Афаси", "Mişârî el-Afâsî"]],
  ["Husary_128kbps", ["Махмұд Халил әл-Хусари", "Махмуд Халиль аль-Хусари", "Mahmûd Halîl el-Husarî"]],
  ["Minshawy_Murattal_128kbps", ["Мұхаммед Сыддық әл-Миншауи", "Мухаммад Сиддик аль-Миншави", "Muhammed Sıddık el-Minşâvî"]],
  ["Abdul_Basit_Murattal_192kbps", ["Абдулбасит Абдуссамад", "Абдул-Басит Абдус-Самад", "Abdülbâsıt Abdüssamed"]],
  ["Ghamadi_40kbps", ["Сағд әл-Ғамиди", "Саад аль-Гамиди", "Sa'd el-Gâmidî"]],
  ["MaherAlMuaiqly128kbps", ["Махир әл-Мұғайқли", "Махер аль-Муайкли", "Mâhir el-Muaykılî"]],
  ["Saood_ash-Shuraym_128kbps", ["Сағуд әш-Шурайм", "Сауд аш-Шурайм", "Suûd eş-Şureym"]],
  ["Yasser_Ad-Dussary_128kbps", ["Ясир әд-Дәусари", "Ясир ад-Даусари", "Yâsir ed-Devserî"]],
  ["Nasser_Alqatami_128kbps", ["Насир әл-Қатами", "Насер аль-Катами", "Nâsır el-Katâmî"]],
  ["Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net", ["Ахмад әл-Ажми", "Ахмад аль-Аджми", "Ahmed el-Acemî"]],
  ["Abdurrahmaan_As-Sudais_192kbps", ["Абдуррахман әс-Судайс", "Абдуррахман ас-Судайс", "Abdurrahman es-Südeys"]],
];
const pad3 = n => String(n).padStart(3, "0");
const ayahURL = (s, a, rec = S.reciter) => `https://everyayah.com/data/${rec}/${pad3(s)}${pad3(a)}.mp3`;
/* Записи слов quran.com пронумерованы не подряд: отдельный номер занимают знак ۞ в начале аята и каждый знак паузы (ۖ ۚ ۗ …).
   Поэтому к месту слова прибавляем знаки, которые стоят до него. Сверено с API quran.com; проверка — тест «звук слова». */
const WORD_RUB = new Set("2:26,44,60,75,92,106,124,142,158,177,189,203,219,233,243,253,263,272,283;3:15,33,52,75,93,113,133,153,171,186;4:12,24,36,58,74,88,100,114,135,148,163;5:12,27,41,51,67,82,97,109;6:13,36,59,74,95,111,127,141,151;7:31,47,65,88,117,142,156,171,189;8:22,41,61;9:19,34,46,60,75,93,111,122;10:11,26,53,71,90;11:6,24,41,61,84,108;12:7,30,53,77,101;13:5,19,35;14:10,28;15:49;16:30,51,75,90,111;17:23,50,70,99;18:17,32,51,75,99;19:22,59;20:55,83,111;21:29,51,83;22:19,38,60;23:36,75;24:21,35,53;25:21,53;26:52,111,181;27:27,56,82;28:12,29,51,76;29:26,46;30:31,54;31:22;32:11;33:18,31,51,60;34:10,24,46;35:15,41;36:28,60;37:22,83,145;38:21,52;39:8,32,53;40:21,41,66;41:9,25,47;42:13,27,51;43:24,57;44:17;45:12;46:21;47:10,33;48:18;49:14;50:27;51:31;52:24;53:26;54:9;56:75;57:16;58:14;59:11;60:7;63:4;70:19;73:20;76:19;100:9".split(";").flatMap(x => { const [s, a] = x.split(":"); return a.split(",").map(n => s + ":" + n); }));
const WORD_JOIN = { "2:181": 4, "8:6": 5, "13:37": 9, "37:130": 4 };  // у quran.com «بعد ما» и «إل ياسين» — одно слово
const WORD_SPLIT = { "15:7": 1, "27:20": 4, "36:22": 1 };              // а «لوما», «مالي», «ومالي» — два
const WORD_LOC = { "98:5:14": 15, "98:5:15": 16, "98:5:16": 17, "98:6:13": 14, "98:6:14": 15, "98:6:15": 16, "98:6:16": 17, "98:8:13": 14, "98:8:15": 16, "98:8:16": 17, "98:8:17": 18, "98:8:18": 20, "98:8:19": 21, "98:8:20": 22, "98:8:21": 23, "100:9:1": 2, "100:9:4": 5, "100:9:7": 8, "104:4:2": 3, "104:4:4": 5, "110:3:5": 6, "110:3:7": 8 }; // слова уроков: место → номер записи
// аяты, где паузы в тексте Tanzil (по нему quran.com нумерует записи) стоят иначе, чем в мединском издании: аят.пропущенные номера
const WORD_GAPS = new Map("2:25.13.20.27.31.36;2:81.11;2:112;2:120.10.17.26;2:133;2:138.3.9;2:145.11.16.22.32;2:147.4;2:159.16;2:160.9;2:162.3;2:174.13;2:184.3.15.22.29.34;2:195.10.12;2:219.1.6.17.23;2:222.4.12.17.25;2:262.15;2:280.8.13;2:282.11.16.25.38.56.61.78.85.95.105.118.122.128.134.137.140;3:49.11.25.33.41;3:76;3:78;3:95.4;3:107;3:114;3:177;4:60;4:102.28.41.57.60;4:140.23.27;5:3.29.32.42.54.62;5:4.5.10.20.29.32;5:9.7;5:13.8.13.19.29.33;5:24.10;5:53.10.13;5:103.12.20;5:106.28.45;6:3.7;6:5.6;6:51.9;6:54.9.15;6:56.11.16;6:74.1.10;6:151.1.9.14.17.23.27.36.45;7:34.4.11;7:35.10;7:54.25.30;7:70.11;7:141.9.14;7:155.7.18.25.37.43;7:157.31.42;7:163.21.24;7:164.8.15;7:167.13.18;7:172.15.18.20;8:17.6.14.20;8:31.13;8:42.11.17.34;8:50.7;8:52.4.8.15;8:53.15;8:54.4.8.17;9:2.11;9:3.15.17.23.31;9:12.13;9:25.7.10;9:53.9;9:79.15;9:101.6.10.16.19;10:13.8.15;10:15.6.18.28.35;10:22.7.31;10:49.12.16.23;10:54.11.17.21;10:81.9.13;11:31.23.29;11:37.10;11:64;12:40.16.21.27;12:64.12.16;13:25.18;14:9.11.15.20;14:22.13.25.30.37.44;15:13.4;15:60.4;16:14;16:24.7;16:25.6.13;16:28.6.14;16:32.5;16:38.5.11;16:51.1.8.13;16:55.4.6;16:57.5;16:61.16.23;16:62.11;16:64.11;16:76.20.27;16:78.14;16:80.18;16:94.17;16:96.4.9;16:101.6.15;16:125.8.13.22;17:69.16;17:82.9;17:83.8;18:91;19:38.6;20:12.6;22:30.11.19;22:32;22:44.3.10;22:60.1.14;23:27.13.27.33;23:62.6.11;24:6.15;24:8.9;24:37.14;25:7.10;25:44.8.13;26:59;27:36;28:29.1;28:35.11;28:80;29:10.25;29:33.16;29:53.3;31:29;33:32.7;34:22.8;34:33.18.30;35:5.7.12;35:13.16.22;36:19.4.7;37:42.2;38:30.4.7;38:44.8.12.15;38:59.5.9;38:76.5;39:8.1.28.33;39:20.15.18;39:33.6;39:75.10;40:7;40:12.8.13;40:56.10.19.22;41:21.6;41:28.6.11;41:40.9.21.25;42:11.4.13.16.20;44:37.9.11;46:33.17;47:2.14;47:4.21.32;47:20.7.15.28;47:25.12;48:9;57:8.6;57:12.19;57:13;57:27.32.38;57:29.12.20;58:8.34.38;58:18.10.15;60:1.21.34.44;60:10.9.13.21.30.34.43.54.58.61;60:12.31.36;65:6.11.21.27.31;65:12;68:39.9;69:7;71:28;73:20.1.17.22.29.35.41.50.56.61.70.83.86;74:31.7.23.30.42.51.58;84:15;89:21".split(";").map(x => { const [k, ...n] = x.split("."); return [k, new Set(n.map(Number))]; }));
function wordNo(s, a, n, words) {
  const k = s + ":" + a, gaps = WORD_GAPS.get(k);
  if (gaps) { let no = 0; for (let i = 0; i < n; i++) do no++; while (gaps.has(no)); return no; }
  let no = n + (WORD_RUB.has(k) ? 1 : 0);
  for (let i = 0; i < n - 1; i++) if (/[\u06D6-\u06DC\u06E9]$/.test(words[i])) no++;
  if (n >= WORD_JOIN[k]) no--;
  if (n > WORD_SPLIT[k]) no++;
  return no;
}
const wordURL = (loc, words) => {
  if (loc === "36:52:7") loc = "36:48:3"; // отдельной записи этого «هذا» у quran.com нет, берём такое же слово
  const [s, a, w] = loc.split(":"), no = words && loc !== "36:48:3" ? wordNo(s, a, +w, words) : WORD_LOC[loc] || w;
  return `https://audio.qurancdn.com/wbw/${pad3(s)}_${pad3(a)}_${pad3(no)}.mp3`;
};
/* конец номеров слов */
const Audio1 = new Audio();
Audio1.preload = "auto";
let audioDone = null, audioEl = null;
function stopAudio() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  Audio1.pause(); Audio1.onended = null; Audio1.onerror = null;
  if (audioEl) audioEl.classList.remove("playing"); audioEl = null;
  const f = audioDone; audioDone = null; if (f) f(false);
}
function playURL(url, el, rate = null) {
  return new Promise(res => {
    stopAudio();
    if (LP && !LP.a.paused) LP.a.pause();
    audioDone = res; audioEl = el || null;
    if (el) el.classList.add("playing");
    Audio1.src = OFF_MAP[url] || url; Audio1.playbackRate = rate ?? Number(el?.closest(".lesson-view, .reader-view")?.dataset.audioRate || 1);
    Audio1.onended = () => { if (el) el.classList.remove("playing"); audioEl = null; audioDone = null; res(true); };
    Audio1.onerror = () => { if (el) el.classList.remove("playing"); audioEl = null; audioDone = null; toast(T("audioErr")); res(false); };
    Audio1.play().catch(() => { if (audioDone === res) { audioDone = null; if (el) el.classList.remove("playing"); res(false); } });
  });
}

/* ───── озвучка букв: арабский голос устройства (Web Speech) ───── */
const AR_NAMES = { "ا": "أَلِف", "ب": "بَاء", "ت": "تَاء", "ث": "ثَاء", "ج": "جِيم", "ح": "حَاء", "خ": "خَاء", "د": "دَال", "ذ": "ذَال", "ر": "رَاء",
  "ز": "زَاي", "س": "سِين", "ش": "شِين", "ص": "صَاد", "ض": "ضَاد", "ط": "طَاء", "ظ": "ظَاء", "ع": "عَيْن", "غ": "غَيْن", "ف": "فَاء",
  "ق": "قَاف", "ك": "كَاف", "ل": "لَام", "م": "مِيم", "ن": "نُون", "ه": "هَاء", "و": "وَاو", "ي": "يَاء", "ء": "هَمْزَة" };
let arVoice;
const findVoice = () => { if (!("speechSynthesis" in window)) return null; const v = speechSynthesis.getVoices(); return v.find(x => /^ar(-|_|$)/i.test(x.lang) && /SA|Maged|Majed|Tarik/i.test(x.lang + x.name)) || v.find(x => /^ar/i.test(x.lang)) || null; };
if ("speechSynthesis" in window) { arVoice = findVoice(); speechSynthesis.onvoiceschanged = () => { arVoice = findVoice(); }; }
function speakAr(text, el, fallbackLoc) {
  stopAudio(); if (LP && !LP.a.paused) LP.a.pause();
  if (!arVoice) arVoice = findVoice();
  if (!arVoice) { if (fallbackLoc) { toast(T("noTts")); playURL(wordURL(fallbackLoc), el); } else toast(T("noTts")); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.voice = arVoice; u.lang = arVoice.lang; u.rate = 0.75;
  if (el) { el.classList.add("playing"); u.onend = u.onerror = () => el.classList.remove("playing"); }
  speechSynthesis.speak(u);
}

/* ───── прослушивание сур целиком (mp3quran.net), не прерывается при переходах ───── */
const MP3Q = "https://cdn.mp3quran.net/audio/";
// чтецы: фото только со свободной лицензией (Wikimedia Commons), автор и лицензия показываются на странице чтеца
const WM = "https://upload.wikimedia.org/wikipedia/commons/thumb/";
const READERS = [
  { id: "afasy", f: [50, 30, 1], n: ["Мишари Рашид әл-Афаси", "Мишари Рашид аль-Афаси", "Mişârî Râşid el-Afâsî"], c: ["Кувейт", "Кувейт", "Kuveyt"], v: [["mishary-alafasy/r1", "m"]],
    img: [WM + "2/24/%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg/250px-%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg", "quranic.ru", "Copyrighted free use", "https://commons.wikimedia.org/wiki/File:%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg"],
    b: ["Кувейттегі Үлкен мешіттің имамы. Қазіргі ең танымал қарилардың бірі: таза, әуенді әрі асықпай оқиды.", "Имам Большой мечети Кувейта. Один из самых известных современных чтецов: чистое, мелодичное и неторопливое чтение.", "Kuveyt Büyük Camii imamı. Günümüzün en tanınmış kurralarından: berrak, ahenkli ve acelesiz okuyuş."] },
  { id: "minshawi", f: [50, 30, 1.2], n: ["Мұхаммед Сыддық әл-Миншауи", "Мухаммад Сиддик аль-Миншави", "Muhammed Sıddık el-Minşâvî"], c: ["Мысыр, 1920–1969", "Египет, 1920–1969", "Mısır, 1920–1969"], v: [["muhammad-minshawi/r3", "t"], ["muhammad-minshawi/r1", "m"], ["muhammad-minshawi/r2", "j"]],
    img: [WM + "e/ee/Elminshwey.jpg/250px-Elminshwey.jpg", "", "Public domain", "https://commons.wikimedia.org/wiki/File:Elminshwey.jpg"],
    b: ["Оның «үйретуші мусхафы» балалармен бірге жазылған: қари оқиды, балалар қайталайды. Жаңа бастағандарға ең қолайлы қари.", "Его «обучающий мусхаф» записан вместе с детьми: чтец читает, дети повторяют. Лучший выбор для начинающих.", "«Öğretici mushafı» çocuklarla birlikte kaydedildi: kurra okur, çocuklar tekrar eder. Yeni başlayanlar için en iyi seçim."] },
  { id: "husary", f: [50, 28, 1.15], n: ["Махмұд Халил әл-Хусари", "Махмуд Халиль аль-Хусари", "Mahmûd Halîl el-Husarî"], c: ["Мысыр, 1917–1980", "Египет, 1917–1980", "Mısır, 1917–1980"], v: [["mahmoud-husary/r1", "m"], ["mahmoud-husary/r2", "j"]],
    img: [WM + "7/70/Hussary.jpg/250px-Hussary.jpg", "Zubairkhan1", "Public domain", "https://commons.wikimedia.org/wiki/File:Hussary.jpg"],
    b: ["Мысыр қарилерінің басшысы болған. Құранды толық «мураттал» оқуымен алғаш жазғандардың бірі. Оқуы өте анық — тәжуидтің үлгісі.", "Был главой чтецов Египта, одним из первых записал весь Коран чтением муратталь. Очень чёткое чтение — образец таджвида.", "Mısır kurralarının başkanıydı, Kur'an'ın tamamını murattal olarak ilk kaydedenlerden. Okuyuşu çok net — tecvidin örneği."] },
  { id: "basit", f: [52, 44, 1.6], n: ["Абдулбасит Абдуссамад", "Абдул-Басит Абдус-Самад", "Abdülbâsıt Abdüssamed"], c: ["Мысыр, 1927–1988", "Египет, 1927–1988", "Mısır, 1927–1988"], v: [["abdulbasit-abdulsamad/r3", "m"], ["abdulbasit-abdulsamad/r1", "j"]],
    img: [WM + "2/2c/Abdel_Basit_Abdel_Samad_1955.png/250px-Abdel_Basit_Abdel_Samad_1955.png", "", "Public domain", "https://commons.wikimedia.org/wiki/File:Abdel_Basit_Abdel_Samad_1955.png"],
    b: ["Құранның «алтын дауысы»: әуенді мужәууад оқуы мен өте ұзақ тынысымен әйгілі.", "«Золотой голос» Корана: знаменит мелодичным чтением муджаввад и необычайно долгим дыханием.", "Kur'an'ın «altın sesi»: makamlı mücevved okuyuşu ve olağanüstü uzun nefesiyle tanınır."] },
  { id: "ghamdi", f: [50, 36, 1], n: ["Сағд әл-Ғамиди", "Саад аль-Гамиди", "Sa'd el-Gâmidî"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["saad-ghamdi/r1", "m"]],
    img: [WM + "4/43/Saad_al_Ghamdi.jpg/250px-Saad_al_Ghamdi.jpg", "الشيخ هيثم الدخين", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Saad_al_Ghamdi.jpg"],
    b: ["Сабырлы, анық оқу. Сүрелерді жаттау үшін жиі ұсынылады.", "Спокойное, ясное чтение. Его часто советуют для заучивания сур.", "Sakin, net okuyuş. Sure ezberlemek için sıkça tavsiye edilir."] },
  { id: "maher", f: [50, 30, 1.1], n: ["Махир әл-Мұғайқли", "Махер аль-Муайкли", "Mâhir el-Muaykılî"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["maher-muaiqly/r1", "m"]],
    img: [WM + "c/c4/Professor_Maher_Al-Mu%27aiqly.jpg/250px-Professor_Maher_Al-Mu%27aiqly.jpg", "Real avdulmouhd", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Professor_Maher_Al-Mu%27aiqly.jpg"],
    b: ["Меккедегі Харам мешітінің имамы. Жұмсақ, таза оқу.", "Имам Запретной мечети в Мекке. Мягкое, чистое чтение.", "Mekke'deki Mescid-i Haram'ın imamı. Yumuşak ve berrak okuyuş."] },
  { id: "shuraim", f: [44, 19, 2.3], n: ["Сағуд әш-Шурайм", "Сауд аш-Шурайм", "Suûd eş-Şureym"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["saud-shuraim/r1", "m"]],
    img: ["https://upload.wikimedia.org/wikipedia/commons/8/8f/Saud_Shuraim.png", "Sazwanmisuari", "CC0", "https://commons.wikimedia.org/wiki/File:Saud_Shuraim.png"],
    b: ["Ұзақ жылдар Меккедегі Харам мешітінің имамы болды. Күшті әрі жинақы, бірден танылатын оқу.", "Долгие годы был имамом Запретной мечети в Мекке. Сильное, собранное, узнаваемое чтение.", "Uzun yıllar Mescid-i Haram'ın imamıydı. Güçlü, derli toplu, hemen tanınan okuyuş."] },
  { id: "dosari", f: [43, 32, 1.5], n: ["Ясир әд-Дәусари", "Ясир ад-Даусари", "Yâsir ed-Devserî"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["yasser-dosari/r1", "m"]],
    img: [WM + "8/8b/Yasser_Al-Dosari_%28cropped%29.jpg/250px-Yasser_Al-Dosari_%28cropped%29.jpg", "MAL MALDIVE", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Yasser_Al-Dosari_(cropped).jpg"],
    b: ["Меккедегі Харам мешітінің имамы. Жүрекке жететін, әсерлі оқу.", "Имам Запретной мечети в Мекке. Проникновенное, трогающее сердце чтение.", "Mescid-i Haram'ın imamı. Kalbe dokunan, etkileyici okuyuş."] },
  { id: "qatami", f: [50, 28, 1.3], n: ["Насир әл-Қатами", "Насер аль-Катами", "Nâsır el-Katâmî"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["nasser-qatami/r1", "m"]],
    img: [WM + "a/aa/%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A.jpg/250px-%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A.jpg", "Ayman dhū alghiná", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%D8%B5%D9%88%D8%B1%D8%A9_%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9_%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A.jpg"],
    b: ["Әсерлі, жүрекке жақын оқуымен танымал.", "Известен проникновенным, трогающим сердце чтением.", "Kalbe dokunan, içten okuyuşuyla tanınır."] },
  { id: "ajmi", f: [52, 36, 1.1], n: ["Ахмад әл-Ажми", "Ахмад аль-Аджми", "Ahmed el-Acemî"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["ahmad-ajmi/r1", "m"]],
    img: [WM + "e/e5/Ahmad_bin_Ali_Al-Ajmi.png/250px-Ahmad_bin_Ali_Al-Ajmi.png", "أحمد زين", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Ahmad_bin_Ali_Al-Ajmi.png"],
    b: ["Күшті әрі әуенді оқу, бүкіл әлемде танымал.", "Сильное и мелодичное чтение, популярное во всём мире.", "Güçlü ve ahenkli okuyuş, tüm dünyada sevilir."] },
  { id: "sudais", f: [50, 40, 1.5], n: ["Абдуррахман әс-Судайс", "Абдуррахман ас-Судайс", "Abdurrahman es-Südeys"], c: ["Сауд Арабиясы", "Саудовская Аравия", "Suudi Arabistan"], v: [["abdulrahman-sudais/r1", "m"]],
    img: [WM + "1/18/Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg/250px-Abdul-Rahman_Al-Sudais_%28Cropped%2C_2011%29.jpg", "Prime Minister's Office (India)", "GODL-India", "https://commons.wikimedia.org/wiki/File:Abdul-Rahman_Al-Sudais_(Cropped,_2011).jpg"],
    b: ["1984 жылдан бері Меккедегі Харам мешітінің имамы әрі хатибі. Жылдам, әуезді, бірден танылатын оқу.", "С 1984 года имам и хатиб Запретной мечети в Мекке. Быстрое, звонкое, сразу узнаваемое чтение.", "1984'ten beri Mescid-i Haram'ın imamı ve hatibi. Hızlı, gür, hemen tanınan okuyuş."] },
];
const STYLE = { m: ["Мураттал — бірқалыпты", "Муратталь — размеренное", "Murattal — ölçülü"], t: ["Үйретуші — балалармен", "Обучающее — с повторением", "Öğretici — tekrarlı"], j: ["Мужәууад — әуенді", "Муджаввад — мелодичное", "Mücevved — makamlı"] };
const readerOf = rid => READERS.find(r => r.v.some(v => v[0] === rid)) || READERS[0];
const LRECITERS = READERS.flatMap(r => r.v.map(([id, st]) => [id, ...[0, 1, 2].map(i => (r.n[i] || r.n[1]) + (r.v.length > 1 ? " — " + (STYLE[st][i] || STYLE[st][1]).split(" — ")[0].toLowerCase() : ""))]));
const recName = id => { const r = LRECITERS.find(x => x[0] === id) || LRECITERS[0]; return S.lang === "kk" ? r[1] : (S.lang === "tr" && r[3]) || r[2]; };
const initials = n => String(n).replace(/(^|\s)(әл|аль|аш|әш|ад|әд|ас|el|eş|ed|es)-/gi, "$1").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
// Each real portrait is framed within the same 4:5 canvas. Scaling is
// anchored explicitly so a head cannot be shifted out of the frame.
const PORTRAIT_FRAME = {
  afasy: [50, 0, 1, 50, 0], minshawi: [52, 0, 1.15, 52, 15],
  husary: [50, 30, 1, 50, 0], basit: [50, 0, 1.1, 50, 0],
  ghamdi: [50, 0, 1, 50, 0], maher: [50, 0, 1.15, 50, 10],
  shuraim: [50, 0, 2, 50, 0], dosari: [44, 0, 1.15, 45, 10],
  qatami: [50, 0, 1.3, 50, 10], ajmi: [52, 0, 1, 50, 0],
  sudais: [50, 0, 1.55, 50, 4]
};
const faceStyle = r => {
  const [x, y, z, ox, oy] = PORTRAIT_FRAME[r.id] || [50, 0, 1, 50, 0];
  return `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${ox}% ${oy}%`;
};
// фото чтеца не загрузилось — показываем инициалы (обработчик вместо inline onerror, который запрещён политикой безопасности CSP)
document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG" && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains("rava")) { t.parentNode.classList.add('mono');t.parentNode.textContent=t.parentNode.dataset.i } }, true);
const readerAva = (r, cls = "") => r.img ? `<span class="rava ${cls}" data-reader="${esc(r.id)}" data-i="${esc(initials(S.lang === "tr" ? r.n[2] : r.n[1]))}"><img src="${r.img[0]}" alt="" decoding="sync" referrerpolicy="no-referrer" style="${faceStyle(r)}"></span>` : `<span class="rava mono ${cls}">${esc(initials(S.lang === "tr" ? r.n[2] : r.n[1]))}</span>`;
const fmtT = t => { if (!isFinite(t)) return "0:00"; t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
let LP = null; // { a: Audio, bar: Element }
function listenPlay(s, rec) {
  if (rec) S.listen.r = rec;
  S.listen.s = s; save();
  stopAudio();
  if (!LP) { const a = new Audio(); a.preload = "auto"; LP = { a }; a.onended = () => { if (S.listen.s < 114) listenPlay(S.listen.s + 1); else lpRender(); };
    a.ontimeupdate = lpTick; a.onplay = a.onpause = () => { lpRender(); if (typeof onListenChange === "function") onListenChange(); };
    a.onerror = () => { toast(T("audioErr")); lpRender(); }; }
  LP.a.src = MP3Q + S.listen.r + "/" + String(s).padStart(3, "0") + ".mp3";
  LP.a.playbackRate = S.listen.rate || 1;
  LP.a.play().catch(() => {});
  if ("mediaSession" in navigator) {
    const su = suraBy(s);
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${s}. ${L(su.name)} — ${su.ar}`, artist: recName(S.listen.r), album: "Iqra",
      artwork: [{ src: new URL("iqra-512.png", location.href).href, sizes: "512x512", type: "image/png" }] });
    navigator.mediaSession.setActionHandler("previoustrack", () => S.listen.s > 1 && listenPlay(S.listen.s - 1));
    navigator.mediaSession.setActionHandler("nexttrack", () => S.listen.s < 114 && listenPlay(S.listen.s + 1));
    navigator.mediaSession.setActionHandler("play", () => LP.a.play());
    navigator.mediaSession.setActionHandler("pause", () => LP.a.pause());
  }
  lpRender();
}
let onListenChange = null;
function lpTick() {
  const bar = $("#lp"); if (!bar || !LP) return;
  const a = LP.a, r = $("input[type=range]", bar);
  if (r && !r.matches(":active")) r.value = a.duration ? (a.currentTime / a.duration * 1000).toFixed(0) : 0;
  const t = $(".lp-t", bar); if (t) t.textContent = fmtT(a.currentTime) + " / " + fmtT(a.duration);
}
function lpRender() {
  let bar = $("#lp");
  if (!LP || !LP.a.src) { if (bar) bar.remove(); document.body.classList.remove("has-lp"); return; }
  if (!bar) { bar = h("div", { id: "lp", class: "lp", role: "region", "aria-label": T("listen") }); document.body.append(bar); }
  document.body.classList.add("has-lp");
  const s = suraBy(S.listen.s), a = LP.a;
  bar.innerHTML = "";
  const pp = h("button", { class: "lp-pp", title: a.paused ? T("play") : T("pause"), html: icon(a.paused ? "play" : "pause") });
  pp.onclick = () => a.paused ? a.play() : a.pause();
  const prev = h("button", { class: "lp-b", title: T("prev"), html: icon("prevT"), disabled: S.listen.s <= 1 }); prev.onclick = () => listenPlay(S.listen.s - 1);
  const next = h("button", { class: "lp-b", title: T("next"), html: icon("nextT"), disabled: S.listen.s >= 114 }); next.onclick = () => listenPlay(S.listen.s + 1);
  const range = h("input", { type: "range", min: 0, max: 1000, value: 0, "aria-label": T("listen") });
  range.oninput = () => { if (a.duration) a.currentTime = range.value / 1000 * a.duration; };
  const close = h("button", { class: "lp-b", title: T("cancel"), html: icon("close") });
  close.onclick = () => { a.pause(); a.removeAttribute("src"); a.load(); lpRender(); };
  bar.append(h("div", { class: "lp-in" },
    h("a", { class: "lp-info", href: "#/listen" }, h("b", {}, `${s.n}. ${L(s.name)}`), h("small", {}, recName(S.listen.r))),
    h("div", { class: "lp-ctl" }, prev, pp, next, close),
    h("div", { class: "lp-seek" }, range, h("span", { class: "lp-t num" }, "0:00 / 0:00"))));
  lpTick();
}

/* ═════════════ игровая часть ═════════════ */
const levelOf = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const levelBounds = lv => [40 * (lv - 1) ** 2, 40 * lv ** 2];
function streak() {
  let n = 0; const d = new Date();
  if (!(S.days[today()] > 0)) d.setDate(d.getDate() - 1);
  for (;;) {
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (S.days[k] > 0) { n++; d.setDate(d.getDate() - 1); } else break;
  }
  return n;
}
function addXP(n, at) {
  if (!n) return;
  S.xp += n; S.days[today()] = (S.days[today()] || 0) + n; save();
  // «+очки» всплывают в правом верхнем углу того, что нажали (не над соседним вариантом и не поверх подписи); координаты окна — прокрутка не сбивает
  if (at && at.getBoundingClientRect) {
    const r = rectOf(at);
    if (r.width || r.height) {
      const f = h("div", { class: "xpfly", style: `left:${Math.round(r.right - 10)}px;top:${Math.round(r.top + 4)}px` }, "+" + n);
      document.body.append(f); setTimeout(() => f.remove(), 950);
    }
  }
  checkBadges(); renderTopStats();
}
// варианты ответа — ровной сеткой: 2 и 4 по два в ряд, 3 в один ряд (не влезают подписи — столбиком), 6 по три
const optRO = typeof ResizeObserver === "function" ? new ResizeObserver(es => es.forEach(e => fitRow(e.target))) : null;
function fitRow(box) {
  if (!box.isConnected) return;
  const over = () => [...box.children].some(b => b.scrollWidth > b.clientWidth + 1);
  box.classList.remove("stack", "tight");
  if (box.dataset.n === "3") box.classList.toggle("stack", over());
  box.classList.toggle("tight", over()); // длинное слово не помещается в кнопку — буквы чуть мельче, а не срезаны
}
function fitOpts(box) {
  const n = box.children.length;
  box.classList.add("ogrid"); box.dataset.n = n;
  if (optRO) { optRO.observe(box); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRow(box)); }
  return box;
}
const BADGES = [ // от простого к сложному — в таком порядке и показываем
  ["first", "١", ["Алғашқы қадам", "Первый шаг", "İlk adım"], ["Бірінші сабақты аяқтадыңыз", "Завершили первый урок", "İlk dersi bitirdiniz"], () => doneCount() >= 1],
  ["s3", "٣", ["Үш күн", "Три дня", "Üç gün"], ["3 күн қатарынан", "3 дня подряд", "3 gün üst üste"], () => streak() >= 3],
  ["s7", "٧", ["Бір апта", "Неделя", "Bir hafta"], ["7 күн қатарынан", "7 дней подряд", "7 gün üst üste"], () => streak() >= 7],
  ["m1", "ا", ["Әліпби", "Алфавит", "Alfabe"], ["1-модульді аяқтадыңыз", "Завершили модуль 1", "1. modülü bitirdiniz"], () => modDone(1)],
  ["fatiha", "ح", ["Фатиха", "Фатиха", "Fâtiha"], ["Фатиханы жаттадыңыз", "Выучили Фатиху", "Fâtiha'yı ezberlediniz"], () => suraMemorized(1)],
  ["t100", "١٠٠", ["Жаттықтырушы", "Тренировка", "Antrenman"], ["Тренажёрда 100 дұрыс жауап", "100 верных ответов в тренажёрах", "Alıştırmalarda 100 doğru cevap"], () => S.tr.ok >= 100],
  ["perfect", "✓", ["Мінсіз", "Без ошибок", "Hatasız"], ["Бақылауды 100% тапсырдыңыз", "Сдали контрольную на 100%", "Sınavı %100 geçtiniz"], () => Object.values(S.tests).some(x => x >= 100)],
  ["m2", "بَ", ["Оқырман", "Чтец", "Okuyucu"], ["2-модульді аяқтадыңыз", "Завершили модуль 2", "2. modülü bitirdiniz"], () => modDone(2)],
  ["s30", "٣٠", ["Бір ай", "Месяц", "Bir ay"], ["30 күн қатарынан", "30 дней подряд", "30 gün üst üste"], () => streak() >= 30],
  ["m3", "ج", ["Тәжуид", "Таджвид", "Tecvid"], ["3-модульді аяқтадыңыз", "Завершили модуль 3", "3. modülü bitirdiniz"], () => modDone(3)],
  ["hifz5", "٥", ["Бес сүре", "Пять сур", "Beş sure"], ["5 сүре жаттадыңыз", "Выучили 5 сур", "5 sure ezberlediniz"], () => CORE && CORE.suras.filter(s => suraMemorized(s.n)).length >= 5],
  ["m4", "ق", ["Қари жолы", "Путь чтеца", "Kurra yolu"], ["Бүкіл курсты аяқтадыңыз", "Завершили весь курс", "Tüm kursu bitirdiniz"], () => modDone(4)],
];
function doneCount() { return Object.values(S.lessons).filter(x => x && x.done).length; }
function modDone(m) { if (!COURSE) return false; const M = COURSE.modules[m - 1]; for (let n = M.from; n <= M.to; n++) if (!(S.lessons[n] && S.lessons[n].done)) return false; return true; }
function suraMemorized(n) { const s = CORE && suraBy(n); if (!s) return false; const st = S.hifz[n] || {}; let k = 0; for (let a = 1; a <= s.c; a++) if (st[a]) k++; return k >= s.c; }
function checkBadges() {
  if (!CORE || !COURSE) return;
  for (const [id, glyph, name] of BADGES) {
    if (S.badges[id]) continue;
    const b = BADGES.find(x => x[0] === id);
    if (b[4]()) { S.badges[id] = today(); save(); toast(T("badgeGot") + ": " + L({ kk: name[0], ru: name[1], tr: name[2] }), glyph); }
  }
}

/* ═════════════ тосты ═════════════ */
const toasts = h("div", { class: "toasts", role: "status", "aria-live": "polite" });
function toast(msg, glyph) {
  // то же самое сообщение уже на экране — продлеваем его, а не складываем стопкой
  const stay = t => { clearTimeout(t._off); t._off = setTimeout(() => toastGo(t), Math.max(3600, String(msg).length * 60)); };
  const same = [...toasts.children].find(x => !x.dataset.go && x.lastElementChild.textContent === String(msg));
  if (same) { stay(same); same.animate?.({ scale: [1, 1.03, 1] }, { duration: 220 }); return; }
  const t = h("div", { class: "toast" });
  if (glyph) t.insertAdjacentHTML("beforeend", rosette(glyph));
  t.append(h("span", {}, msg));
  toasts.append(t); stay(t);
}
// сообщение уходит наверх, за край экрана; те, что были под ним, плавно поднимаются на его место
function toastGo(t) {
  if (!t.isConnected || t.dataset.go) return;
  t.dataset.go = "1";
  if (!t.animate) { t.remove(); return; }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { t.animate({ opacity: [1, 0] }, { duration: 160, fill: "forwards" }).finished.catch(() => {}).then(() => t.remove()); return; }
  const rest = [...toasts.children].filter(x => x !== t && !x.dataset.go), was = rest.map(x => x.getBoundingClientRect().top), r = t.getBoundingClientRect();
  t.style.cssText = `position:fixed;z-index:60;margin:0;animation:none;pointer-events:none;top:${r.top}px;left:${r.left}px;width:${r.width}px`;
  document.body.append(t);
  const up = -(r.bottom + 24);
  t.animate([{ transform: "translateY(0)", opacity: 1, easing: "cubic-bezier(.3,0,.6,.4)" }, { opacity: 1, offset: .55 }, { transform: `translateY(${up}px)`, opacity: 0 }], { duration: 420, fill: "forwards" }).finished.catch(() => {}).then(() => t.remove());
  rest.forEach((x, i) => { const d = was[i] - x.getBoundingClientRect().top; if (Math.abs(d) > .5) x.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,.8,.3,1)" }); });
}

/* ═════════════ оболочка ═════════════ */
const NAV = [["#/", "today", "navHome"], ["#/course", "learn", "navLearn"], ["#/suras", "suras", "navQuran"], ["#/namaz", "namaz", "navNamaz"], ["#/me", "me", "navUser"]];
// знак Iqra: восьмиконечная звезда, внутри алиф с фатхой
// знак и надпись — картинки: звезда своя для дневной и тёмной темы (--mk в app.css), надпись одна
const BRAND = { light: "img/brand/star-light.webp", dark: "img/brand/star-dark.webp", word: "img/brand/iqra.webp" };
const MARK = '<span class="mark" aria-hidden="true"></span>';
const brandEl = () => h("a", { class: "brand", href: "#/", "aria-label": "Iqra — " + T("brandSub"), html: MARK + '<span class="wm" aria-hidden="true"></span>' });
/* Project information, FAQ and source credits. RU / KK / TR. */
const FT = values => LX(...values);
const FAQ_ITEMS = [
  { q: ["Можно начать без знания арабского?", "Араб тілін білмей бастауға бола ма?", "Arapça bilmeden başlayabilir miyim?"],
    a: ["Да. Начните с первого модуля: направление письма, буквы и их формы. Если вы уже немного читаете, входной тест поможет выбрать подходящий модуль.", "Иә. Бірінші модульден бастаңыз: жазу бағыты, әріптер және олардың түрлері. Аздап оқи алсаңыз, кіріс тесті лайықты модульді таңдауға көмектеседі.", "Evet. Yazı yönü, harfler ve harf şekilleriyle başlayan ilk modülden başlayın. Biraz okuyabiliyorsanız seviye testi uygun modülü seçmenize yardımcı olur."], link: ["#/course", ["Открыть курс", "Курсты ашу", "Kursu aç"]] },
  { q: ["Нужна ли регистрация?", "Тіркелу керек пе?", "Kayıt olmam gerekiyor mu?"],
    a: ["Нет. Регистрации и входа на сайте нет: всё открыто сразу, прогресс сохраняется в браузере на этом устройстве. Перенести его на другое устройство можно файлом: Профиль → «Сохранение прогресса». Имя для сертификата можно написать в «Профиле», это по желанию.", "Жоқ. Сайтта тіркелу де, кіру де жоқ: бәрі бірден ашық, прогресс осы құрылғының браузерінде сақталады. Оны басқа құрылғыға файлмен көшіруге болады: Профиль → «Прогресті сақтау». Сертификатқа арналған атты «Профильде» жазуға болады, бұл қалауыңызша.", "Hayır. Sitede kayıt ve giriş yok: her şey hemen açık, ilerleme bu cihazın tarayıcısında saklanır. İlerlemeyi başka bir cihaza dosyayla taşıyabilirsiniz: Profil → «İlerlemeyi yedekle». Sertifika için adınızı «Profil»de yazabilirsiniz, bu isteğe bağlıdır."] },
  { q: ["Где хранится мой прогресс?", "Прогресім қайда сақталады?", "İlerlemem nerede saklanıyor?"],
    a: ["В браузере на вашем устройстве; если очистить данные браузера, прогресс пропадёт, поэтому иногда сохраняйте копию файлом (Профиль → «Сохранение прогресса»). Если раньше у вас был аккаунт, старая копия пока есть и в облаке: как её удалить, написано в политике конфиденциальности.", "Құрылғыңыздың браузерінде; браузер деректерін тазаласаңыз, прогресс жоғалады, сондықтан анда-санда көшірмесін файлмен сақтаңыз (Профиль → «Прогресті сақтау»). Бұрын аккаунтыңыз болса, ескі көшірме әзірге бұлтта да бар: оны қалай жоюға болатыны құпиялылық саясатында жазылған.", "Cihazınızın tarayıcısında; tarayıcı verilerini temizlerseniz ilerleme silinir, bu yüzden ara sıra dosya olarak yedekleyin (Profil → «İlerlemeyi yedekle»). Daha önce hesabınız olduysa eski bir kopya şimdilik bulutta da duruyor: nasıl silineceği gizlilik politikasında yazıyor."], link: ["#/me", ["Мой профиль", "Менің профилім", "Profilim"]] },
  { q: ["Что работает без интернета?", "Интернетсіз не жұмыс істейді?", "İnternetsiz neler kullanılabilir?"],
    a: ["Откройте суру и нажмите «Скачать для офлайна». Дождитесь завершения: сохранятся текст, перевод и аудио выбранного чтеца. После смены языка или чтеца нужна новая копия. Пословное аудио требует интернета.", "Сүрені ашып, «Офлайнға жүктеу» батырмасын басыңыз. Аяқталуын күтіңіз: мәтін, аударма және таңдалған қаридың аудиосы сақталады. Тілді не қариды ауыстырсаңыз, жаңа көшірме керек. Жеке сөздердің аудиосына интернет қажет.", "Bir sure açıp «Çevrimdışı için indir» düğmesine dokunun ve tamamlanmasını bekleyin. Metin, meal ve seçilen kurranın sesi kaydedilir. Dil veya kurra değişirse yeni bir kopya indirin. Kelime sesleri internet gerektirir."], link: ["#/suras", ["Выбрать суру", "Сүрені таңдау", "Sure seç"]] },
  { q: ["Сколько времени заниматься?", "Қанша уақыт оқу керек?", "Ne kadar çalışmalıyım?"],
    a: ["Начните с 20 минут в день: прочитайте объяснение, послушайте примеры и выполните задания. Повторяйте вслух и возвращайтесь к трудным местам. Темп можно подстроить под себя.", "Күніне 20 минуттан бастаңыз: түсіндірмені оқып, мысалдарды тыңдап, тапсырмаларды орындаңыз. Дауыстап қайталап, қиын жерлерге қайта оралыңыз. Қарқынды өзіңізге бейімдеуге болады.", "Günde 20 dakikayla başlayın: açıklamayı okuyun, örnekleri dinleyin ve alıştırmaları yapın. Sesli tekrar edin, zorlandığınız yerlere dönün. Temponuzu kendinize göre ayarlayın."] },
  { q: ["Какого чтеца выбрать для начала?", "Бастау үшін қай қариды таңдау керек?", "Başlangıç için hangi kurrayı seçmeliyim?"],
    a: ["В плеере аятов есть обучающие записи Хусари и Миншави с повторением за детьми. Послушайте оба варианта и выберите удобный темп. Для заучивания можно включить повтор аятов и изменить скорость.", "Аяттар ойнатқышында Хусаридің үйретуші жазбасы және Миншауидің балалармен қайталау жазбасы бар. Екеуін тыңдап, қолайлы қарқынды таңдаңыз. Жаттау үшін аяттарды қайталауды қосып, жылдамдықты өзгертуге болады.", "Ayet oynatıcısında Husarî'nin öğretici kaydı ve Minşâvî'nin çocuklarla tekrarlı kaydı vardır. İkisini de dinleyip uygun tempoyu seçin. Ezber için ayet tekrarını açabilir ve hızı değiştirebilirsiniz."], link: ["#/listen", ["Все чтецы", "Барлық қарилар", "Tüm kurralar"]] },
  { q: ["Заменяет ли курс преподавателя?", "Курс ұстазды алмастыра ма?", "Kurs bir hocanın yerini tutar mı?"],
    a: ["Курс помогает изучать буквы, чтение и правила таджвида. Тесты проверяют ответы, но не произношение. Махраджи и правильность чтения по возможности проверяйте с преподавателем. Для понимания смысла обращайтесь к надёжному тафсиру.", "Курс әріптерді, оқуды және тәжуид ережелерін үйренуге көмектеседі. Тесттер жауаптарды тексереді, бірақ айтылымды бағаламайды. Махраж бен оқудың дұрыстығын мүмкіндігінше ұстазға тексертіңіз. Мағынаны түсіну үшін сенімді тәпсірге жүгініңіз.", "Kurs harfleri, okumayı ve tecvid kurallarını öğrenmeye yardımcı olur. Testler cevapları kontrol eder; telaffuzu değerlendirmez. Mahreçleri ve okuyuşunuzu mümkünse bir hocaya kontrol ettirin. Anlam için güvenilir bir tefsire başvurun."] },
  { q: ["Как сообщить о неточности?", "Қате туралы қалай хабарлауға болады?", "Bir hatayı nasıl bildirebilirim?"],
    a: ["Напишите на почту iqra.quran.help@gmail.com. Укажите номер урока или суры и аята, что вы ожидали увидеть и что произошло. Если можете, приложите снимок экрана.", "iqra.quran.help@gmail.com поштасына жазыңыз. Сабақтың немесе сүре мен аяттың нөмірін, не күткеніңізді және не болғанын жазыңыз. Мүмкін болса, экран суретін тіркеңіз.", "iqra.quran.help@gmail.com adresine e-posta gönderin. Ders numarasını veya sure ve ayeti, beklediğiniz sonucu ve ne olduğunu yazın. Mümkünse ekran görüntüsü ekleyin."], link: ["mailto", ["Написать на почту", "Поштаға жазу", "E-posta gönder"]] }
];
const HELP_MAIL = "iqra.quran.help@gmail.com";
const helpMailto = () => `mailto:${HELP_MAIL}?subject=${encodeURIComponent("Iqra: " + LX("сообщение", "хабарлама", "mesaj"))}`;
function infoLink(href, text, cls = "") {
  return h("a", { href, class: cls || null, ...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {}) }, text);
}
function faqList(items = FAQ_ITEMS) {
  return h("div", { class: "info-faq-list" }, items.map(item => h("details", { class: "info-faq-item" },
    h("summary", {}, FT(item.q), h("span", { class: "faq-plus", "aria-hidden": "true" }, "+")),
    h("div", { class: "info-faq-answer" }, h("p", {}, FT(item.a)), item.link ? infoLink(item.link[0] === "mailto" ? helpMailto() : item.link[0], FT(item.link[1])) : null))));
}
function siteFooter() {
  const faq = h("section", { class: "footer-faq", "aria-label": FT(["Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"]) },
    h("div", { class: "footer-faq-intro" }, h("span", { class: "info-kicker" }, "FAQ"),
      h("h2", {}, FT(["Вопросы перед первым уроком", "Алғашқы сабақ алдындағы сұрақтар", "İlk dersten önce sorular"])),
      h("p", {}, FT(["Как начать, где сохраняется прогресс и как заниматься самостоятельно.", "Қалай бастау, прогресс қайда сақталады және өз бетімен қалай оқу керек.", "Nasıl başlayacağınız, ilerlemenin nerede saklandığı ve kendi başınıza nasıl çalışacağınız."])),
      infoLink("#/faq", FT(["Все вопросы и ответы", "Барлық сұрақтар мен жауаптар", "Tüm sorular ve cevaplar"]) + " →")),
    faqList([FAQ_ITEMS[0], FAQ_ITEMS[2], FAQ_ITEMS[6]]));
  return h("footer", { class: "site" }, faq, footPhone(), footWide());
}
/* Низ сайта на телефоне: шесть ссылок и ожерелье. Нить с бусинами висит от края до края экрана, в центре знак Iqra.
   Разделы «Уроки», «Повторить», «Читать» и «Слушать» на телефоне открываются из меню снизу, GitHub — на «Об Iqra». */
const neckEl = () => h("div", { class: "neck", "aria-hidden": "true", html: `<svg class="rope" focusable="false"><path/><path/><g class="bd">${"<circle/>".repeat(10)}</g><circle class="rg"/></svg><b>${MARK}</b>` });
const footLink = ([href, text], cls) => infoLink(href === "mailto" ? helpMailto() : href, FT(text), cls);
const footCopy = () => h("small", {}, `© ${new Date().getFullYear()} Iqra`);
const FOOT_LINKS = [["#/about", ["Об Iqra", "Iqra туралы", "Iqra hakkında"]], ["#/faq", ["Частые вопросы", "Жиі сұрақтар", "Sık sorulanlar"]], ["#/sources", ["Источники", "Дереккөздер", "Kaynaklar"]],
  ["mailto", ["Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"]], ["#/sources/photos", ["Фото и лицензии", "Фото және лицензиялар", "Fotoğraflar ve lisanslar"]], ["#/privacy", ["Конфиденциальность", "Құпиялылық", "Gizlilik"]]];
function footPhone() {
  // кто встаёт по бокам знака: длинные слова (ol-…), а на узком экране короткие (os-…)
  const long = LX(["mailto", "#/privacy"], ["mailto", "#/sources/photos"], ["#/faq", "#/sources/photos"]), short = LX(["#/faq", "#/sources"], ["#/about", "#/faq"], ["#/about", "#/faq"]);
  const cls = href => [["ol-l", "ol-r"][long.indexOf(href)], ["os-l", "os-r"][short.indexOf(href)]].filter(Boolean).join(" ");
  return h("div", { class: "foot-m" },
    neckEl(),
    h("nav", { "aria-label": FT(["О проекте", "Жоба туралы", "Proje"]) }, FOOT_LINKS.map(l => footLink(l, cls(l[0])))),
    footCopy());
}
/* Низ сайта на компьютере и планшете лёжа: то же ожерелье, все разделы строками. «Обучение» стоит по бокам знака, по два слова */
const FOOT_WIDE = [[["Обучение", "Оқу", "Öğrenme"], [["#/course", ["Уроки", "Сабақтар", "Dersler"]], ["#/practice", ["Повторить", "Қайталау", "Tekrar et"]], ["#/suras", ["Читать Коран", "Құран оқу", "Kur'an oku"]], ["#/listen", ["Слушать Коран", "Құран тыңдау", "Kur’an dinle"]]]],
  [["О проекте", "Жоба туралы", "Proje"], [["#/about", ["Об Iqra", "Iqra туралы", "Iqra hakkında"]], ["#/sources", ["Источники материалов", "Материал дереккөздері", "İçerik kaynakları"]], ["#/sources/photos", ["Фото и лицензии", "Фото және лицензиялар", "Fotoğraflar ve lisanslar"]], ["#/privacy", ["Конфиденциальность", "Құпиялылық", "Gizlilik"]]]],
  [["Помощь", "Көмек", "Yardım"], [["#/faq", ["Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"]], ["mailto", ["Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"]], ["https://github.com/maxandmum/quran", ["GitHub проекта ↗", "Жобаның GitHub парағы ↗", "Projenin GitHub sayfası ↗"]]]]];
function footWide() {
  return h("div", { class: "foot-w" }, neckEl(), h("div", { class: "fw-g" }, FOOT_WIDE.map(([title, list], i) => {
    const a = list.map(l => footLink(l));
    return h("nav", { class: i ? null : "fw-a", "aria-label": FT(title) }, i ? a : [h("span", {}, a.slice(0, 2)), h("span", {}, a.slice(2))]);
  })), footCopy());
}
/* Ожерелье идёт за прокруткой: вниз — нить провисает и знак опускается, вверх — поднимается обратно.
   Положение задаёт прокрутка, пружина даёт вес. На короткой странице опускается само. */
let NECK = null;
function neckInit(foot) { // низ для телефона и низ для компьютера: на экране всегда один, второй спрятан и ничего не считает
  const all = [".foot-m", ".foot-w"].map(s => neckOne(foot, foot.querySelector(s)));
  return { all, reset: () => all.forEach(x => x.reset()), destroy: () => all.forEach(x => x.destroy()) };
}
function neckOne(foot, q) {
  const wide = q.classList.contains("foot-w"), B = wide ? 1.25 : 1, el = q.querySelector(".neck"), nav = q.querySelector("nav"), mk = el.querySelector("b"), rope = el.querySelector(".rope");
  const [pl, pr] = rope.querySelectorAll("path"), rg = rope.querySelector(".rg"), bd = [...rope.querySelectorAll(".bd circle")];
  const BASE = wide ? 0 : 39, stop = new AbortController(), on = { passive: true, signal: stop.signal }; // BASE — место для знака ниже нити
  // экран с адресной строкой и без неё: её прятание не сдвигает ожерелье
  const large = h("div", { class: "neck-lvh", "aria-hidden": "true" }), calm = matchMedia("(prefers-reduced-motion:reduce)");
  document.body.append(large);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, f = n => n.toFixed(2);
  let from = 0, dist = 1, max = 0, auto = false, seen = false, t = 0, pos = 0, vel = 0, ang = 0, av = 0, bel = 0, bv = 0, y0 = null, v = 0, raf = 0, last = 0, W = 390, S = 32, e0 = -6, key = "";
  // слова по бокам знака: берём раскладку, которая ниже всех и ничего не задевает (на узком экране и крупном тексте своя)
  const layKey = () => [q.offsetWidth, nav.firstElementChild.offsetWidth, nav.lastElementChild.scrollWidth].join();
  function lay() {
    if (layKey() === key) return;
    let best = "", low = 1e9;
    for (const c of ["oz-l", "oz-s", ""]) {
      q.classList.remove("oz-l", "oz-s"); if (c) q.classList.add(c);
      const fits = [...nav.children].every(a => a.scrollWidth <= a.clientWidth + 1 && a.offsetWidth <= q.offsetWidth && (!c || a.offsetHeight <= 41));
      if (fits && q.offsetHeight < low - 1) { low = q.offsetHeight; best = c; }
    }
    q.classList.remove("oz-l", "oz-s"); if (best) q.classList.add(best);
    key = layKey();
  }
  function measure() {
    if (!q.offsetWidth) { seen = false; return; } // другая ширина экрана, урок по шагам: этого низа на экране нет
    if (wide) return measureWide();
    lay();
    const r = foot.getBoundingClientRect(), p = q.getBoundingClientRect(); // телефон на боку: нить начинается от меню слева
    el.style.width = r.width + "px"; el.style.marginLeft = r.left - p.left + "px"; W = r.width; S = el.offsetHeight - BASE; e0 = r.left > 1 ? 0 : -6;
    const top = el.getBoundingClientRect().top + scrollY, H = large.offsetHeight;
    max = Math.max(0, document.documentElement.scrollHeight - H);
    // нить появляется, когда вышла из-за меню (или плеера над ним), а к концу страницы знак уже на месте
    const b = $$(".tabbar, .lp").map(x => x.getBoundingClientRect()).filter(x => x.height && x.width > innerWidth / 2 && x.top > innerHeight / 2).map(x => innerHeight - x.top);
    from = Math.max(0, top - H + (b.length ? Math.max(...b) + 10 : 18));
    dist = Math.min(150, max - 10 - from); auto = dist < 60; // листать почти нечего: опустится само
    wake();
  }
  // компьютер: нить от бокового меню до правого края окна; на огромных экранах страница увеличена (--z), k — во сколько раз
  function measureWide() {
    const r = rectOf(q), k = document.body.getBoundingClientRect().width / document.body.offsetWidth || 1, side = $(".side"), x0 = side && side.offsetWidth ? rectOf(side).right + 1 : 0;
    W = document.documentElement.clientWidth / k - x0; e0 = 0; S = el.offsetHeight;
    el.style.width = W + "px"; el.style.marginLeft = x0 - r.left + "px";
    q.style.setProperty("--cx", x0 + W / 2 - (r.left + r.width / 2) + "px"); // слова встают под середину нити, а не столбца
    const top = el.getBoundingClientRect().top + scrollY;
    max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const lp = $(".lp"), over = lp && lp.offsetHeight ? innerHeight - lp.getBoundingClientRect().top : 0; // плеер закрывает низ окна
    from = Math.max(0, top - innerHeight + over + 16 * k); dist = Math.min(170 * k, max - 6 - from); auto = dist < 60;
    wake();
  }
  function draw() {
    const s = Math.max(0, pos), k = clamp(s / .45, 0, 1), top = 3, cx = W / 2 + ang * .8, ny = top + s * S + bel * .25 * s;
    const mid = (top + ny) / 2 + .3 * S * s + bel * s, R = 2.6 * B * k, lx = cx - R, rx = cx + R, r = W + (wide ? 1 : 6); // mid — провис половины нити под своим весом
    pl.setAttribute("d", `M${e0} ${top}Q${f((e0 + lx) / 2)} ${f(mid)} ${f(lx)} ${f(ny)}`);
    pr.setAttribute("d", `M${f(rx)} ${f(ny)}Q${f((rx + r) / 2)} ${f(mid)} ${r} ${top}`);
    rope.style.opacity = (.35 + .55 * k).toFixed(3);
    rg.setAttribute("cx", f(cx)); rg.setAttribute("cy", f(ny)); rg.setAttribute("r", f(R));
    bd.forEach((c, i) => { // бусины сидят на самой нити, к краям мельче
      const n = i >> 1, left = i % 2 === 0, d = [11, 21, 30, 38, 45][n] * B, u = d / (left ? lx - e0 : r - rx), a = 1 - u;
      c.setAttribute("cx", f(left ? lx - d : rx + d)); c.setAttribute("cy", f(a * a * ny + 2 * a * u * mid + u * u * top)); c.setAttribute("r", f([2.5, 2.1, 1.8, 1.5, 1.2][n] * B * k));
    });
    mk.style.transform = `translate(${f(cx)}px,${f(ny + 1)}px) rotate(${(ang * 1.5).toFixed(3)}deg) scale(${(.3 + .7 * k).toFixed(3)})`;
    mk.style.opacity = clamp(s / .12, 0, 1).toFixed(3);
  }
  function step(dt, y) {
    y = clamp(y, 0, max); // отскок Safari за край не считается движением
    if (y0 === null) y0 = y;
    const vy = (y - y0) / dt, dv = vy - v, q1 = Math.min(1, dt * 14); y0 = y; v += dv * q1;
    const goal = auto ? (seen ? 1 : 0) : clamp((y - from) / dist, 0, 1), want = goal * (1.2 - .2 * goal);
    t = auto ? t + clamp(want - t, -dt / .9, dt / .9) : want;
    const n = Math.max(1, Math.round(dt / .004)), hh = dt / n, push = clamp(dv * q1 / n, -60, 60);
    for (let i = 0; i < n; i++) {
      vel += (130 * (t - pos) - 22.8 * vel) * hh; pos += vel * hh;
      const w = 6.283 / (.95 + .4 * pos);
      av += (-w * w * ang - .3 * w * av) * hh + push * .019 * pos; ang = clamp(ang + av * hh, -3.2, 3.2);
      bv += (-95 * bel - 5 * bv) * hh + push * .06 * pos; bel = clamp(bel + bv * hh, -4.5 * B, 4.5 * B);
    }
    draw();
    return Math.abs(t - pos) > .0006 || Math.abs(vel) > .004 || Math.abs(ang) > .02 || Math.abs(av) > .08 || Math.abs(v) > 4 || Math.abs(bel) > .05 || Math.abs(bv) > .3 || (auto && seen && t < 1);
  }
  const loop = now => {
    const dt = clamp((now - last) / 1000, .001, .05); last = now;
    raf = step(dt, scrollY) && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  function wake() {
    if (calm.matches) { pos = t = 1; vel = ang = av = bel = bv = 0; draw(); return; } // «Уменьшение движения»: просто висит
    if (!raf && (seen || pos > .001)) { last = performance.now() - 16; raf = requestAnimationFrame(loop); }
  }
  addEventListener("scroll", wake, on); document.addEventListener("visibilitychange", wake, on); calm.addEventListener?.("change", wake, on);
  const reset = () => { pos = t = vel = ang = av = bel = bv = v = 0; y0 = null; draw(); wake(); }; // открыли другой экран: движение с начала
  const ro = new ResizeObserver(measure), io = new IntersectionObserver(e => {
    seen = e[e.length - 1].isIntersecting;
    wake();
  }, { rootMargin: wide ? "0px" : "0px 0px -60px" }); // на телефоне снизу меню
  ro.observe(document.body); ro.observe(foot); io.observe(el); document.fonts?.ready.then(measure); measure(); draw();
  return { reset, destroy() { stop.abort(); ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); large.remove(); }, get state() { return { from, dist, max, auto, seen, pos, t, ang, bel, raf, W, S }; } };
}
function infoHead(v, title, lead) {
  const wrap = h("article", { class: "info-page read" });
  wrap.append(h("header", { class: "info-head" }, h("span", { class: "info-kicker" }, "IQRA"), h("h1", {}, FT(title)), h("p", {}, FT(lead))));
  v.append(wrap); return wrap;
}
function pageFAQ(v) {
  const wrap = infoHead(v, ["Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"], ["Всё, что полезно знать перед началом занятий.", "Оқуды бастамас бұрын білуге пайдалы ақпарат.", "Çalışmaya başlamadan önce bilmeniz gerekenler."]);
  wrap.append(faqList(), h("div", { class: "info-callout" }, h("h2", {}, FT(["Не нашли ответ?", "Жауап табылмады ма?", "Cevabınızı bulamadınız mı?"])),
    h("p", {}, FT(["Напишите нам: iqra.quran.help@gmail.com — ответим на почту.", "Бізге жазыңыз: iqra.quran.help@gmail.com — поштаңызға жауап береміз.", "Bize yazın: iqra.quran.help@gmail.com — e-postanıza yanıt veririz."])),
    infoLink(helpMailto(), FT(["Написать на почту", "Поштаға жазу", "E-posta gönder"]), "btn ghost")));
}
// политика конфиденциальности (нужна и для App Store / Google Play)
const PRIVACY_DATE = ["2 января 2027 г.", "2027 жылғы 2 қаңтар", "2 Ocak 2027"];
function pagePrivacy(v) {
  const wrap = infoHead(v, ["Политика конфиденциальности", "Құпиялылық саясаты", "Gizlilik politikası"], ["Коротко: мы собираем минимум и ничего не продаём.", "Қысқасы: біз ең азын жинаймыз және ештеңе сатпаймыз.", "Kısaca: en az veriyi topluyoruz ve hiçbir şey satmıyoruz."]);
  const sec = (title, items) => h("section", { class: "info-section" }, h("h2", {}, FT(title)), h("ul", { class: "info-list" }, items.map(x => h("li", {}, FT(x)))));
  wrap.append(h("p", { class: "muted small" }, FT(["Действует с ", "Күшіне енген күні: ", "Yürürlük tarihi: "]) + FT(PRIVACY_DATE)),
    sec(["Кто отвечает за данные", "Деректерге кім жауап береді", "Verilerden kim sorumlu"], [
      ["Проект Iqra — сайт quraniqra.com и приложение Iqra. Связь: iqra.quran.help@gmail.com.", "Iqra жобасы — quraniqra.com сайты және Iqra қосымшасы. Байланыс: iqra.quran.help@gmail.com.", "Iqra projesi — quraniqra.com sitesi ve Iqra uygulaması. İletişim: iqra.quran.help@gmail.com."]]),
    sec(["Ваши данные", "Деректеріңіз", "Verileriniz"], [
      ["Регистрации и входа на сайте нет. Прогресс, настройки, закладки, счётчики зикра и имя для сертификата хранятся только в памяти браузера на вашем устройстве и никуда не отправляются.", "Сайтта тіркелу де, кіру де жоқ. Прогресс, баптаулар, бетбелгілер, зікір санағыштары және сертификаттағы аты-жөніңіз тек құрылғыңыздағы браузер жадында сақталады және ешқайда жіберілмейді.", "Sitede kayıt ve giriş yoktur. İlerleme, ayarlar, yer imleri, zikir sayaçları ve sertifikadaki adınız yalnızca cihazınızdaki tarayıcı belleğinde saklanır ve hiçbir yere gönderilmez."],
      ["Раньше сайт жил по другому адресу. Если нажать «Перенести прогресс», браузер сам перенесёт прогресс со старого адреса на новый на том же устройстве: в зашифрованном виде, на сервер он не уходит.", "Бұрын сайттың мекенжайы басқа болған. «Прогресті көшіру» батырмасын бассаңыз, браузер прогресті сол құрылғының өзінде ескі мекенжайдан жаңасына шифрланған күйде көшіреді, ол серверге жіберілмейді.", "Site daha önce başka bir adresteydi. «İlerlemeyi taşı» düğmesine basarsanız tarayıcınız ilerlemenizi aynı cihazda eski adresten yenisine şifreli olarak taşır; ilerleme sunucuya gönderilmez."],
      ["Мы не используем рекламу, рекламные или следящие куки.", "Біз жарнаманы, жарнамалық не бақылайтын cookie файлдарын қолданбаймыз.", "Reklam, reklam ya da izleme çerezleri kullanmıyoruz."]]),
    sec(["Счёт посещений", "Келушілерді санау", "Ziyaret sayımı"], [
      ["Чтобы знать, сколько людей заходит на сайт и какие разделы им нужны, мы пользуемся счётчиком GoatCounter (серверы в Финляндии и Германии). Он не ставит куки и ничего не сохраняет в вашем браузере. В приложении Iqra счётчика нет.", "Сайтқа қанша адам кіретінін және қай бөлімдер керек екенін білу үшін GoatCounter санағышын қолданамыз (серверлері Финляндия мен Германияда). Ол cookie қоймайды және браузеріңізде ештеңе сақтамайды. Iqra қосымшасында санағыш жоқ.", "Siteye kaç kişinin girdiğini ve hangi bölümlere ihtiyaç duyulduğunu bilmek için GoatCounter sayacını kullanıyoruz (sunucuları Finlandiya ve Almanya'da). Çerez koymaz ve tarayıcınızda hiçbir şey saklamaz. Iqra uygulamasında sayaç yoktur."],
      ["Счётчик получает название раздела, сайт, с которого вы пришли, ширину экрана, язык и вид браузера и устройства. Страну он определяет по IP-адресу. Имя, город, номер урока, суру и прогресс мы ему не передаём.", "Санағыш бөлімнің атауын, қай сайттан келгеніңізді, экранның енін, браузердің тілі мен түрін және құрылғы түрін алады. Елді IP мекенжайы бойынша анықтайды. Атыңызды, қалаңызды, сабақ нөмірін, сүрені және прогресті оған бермейміз.", "Sayaç; bölümün adını, hangi siteden geldiğinizi, ekran genişliğini, tarayıcının dilini ve türünü, cihaz türünü alır. Ülkeyi IP adresinden belirler. Adınızı, şehrinizi, ders numarasını, sureyi ve ilerlemenizi ona iletmiyoruz."],
      ["По описанию GoatCounter, IP-адрес в базу не записывается: он до 8 часов держится в памяти сервера, чтобы не посчитать одного человека дважды. Мы видим только общие числа и не можем узнать по ним отдельного человека.", "GoatCounter сипаттамасы бойынша IP мекенжайы базаға жазылмайды: бір адамды екі рет санамау үшін ол сервер жадында 8 сағатқа дейін тұрады. Біз тек жалпы сандарды көреміз және олар арқылы жеке адамды тани алмаймыз.", "GoatCounter'ın açıklamasına göre IP adresi veritabanına yazılmaz: aynı kişiyi iki kez saymamak için sunucu belleğinde en fazla 8 saat tutulur. Biz yalnızca toplam sayıları görürüz ve bunlardan tek bir kişiyi tanıyamayız."]]),
    sec(["Старые аккаунты", "Ескі аккаунттар", "Eski hesaplar"], [
      ["С 26 декабря 2026 г. входа и аккаунтов на сайте больше нет. Уроки, которые вы прошли на этом устройстве, остались на нём.", "2026 жылғы 26 желтоқсаннан бастап сайтта кіру де, аккаунттар да жоқ. Осы құрылғыда өткен сабақтарыңыз сонда қалды.", "26 Aralık 2026'dan itibaren sitede giriş ve hesap yoktur. Bu cihazda tamamladığınız dersler cihazınızda kaldı."],
      ["У тех, кто раньше создал аккаунт, в облаке Google Firebase (дата-центры в Европе) пока хранятся адрес почты, имя, если оно было указано, и старая копия прогресса. Сайт к ним больше не обращается и ничего нового туда не записывает. Эти данные будут удалены: дату мы сообщим на этой странице.", "Бұрын аккаунт ашқандардың пошта мекенжайы, көрсетілген болса аты және прогрестің ескі көшірмесі әзірге Google Firebase бұлтында (Еуропадағы дата-орталықтар) сақтаулы. Сайт оларға енді жүгінбейді және жаңа ештеңе жазбайды. Бұл деректер жойылады: күнін осы бетте хабарлаймыз.", "Daha önce hesap açanların e-posta adresi, belirtilmişse adı ve ilerlemesinin eski kopyası şimdilik Google Firebase bulutunda (Avrupa'daki veri merkezleri) duruyor. Site artık bunlara erişmiyor ve oraya yeni bir şey yazmıyor. Bu veriler silinecek: tarihini bu sayfada duyuracağız."],
      ["Не хотите ждать? Напишите на iqra.quran.help@gmail.com с той почты, на которую был создан аккаунт, и мы удалим его вместе с копией прогресса или пришлём вам эту копию.", "Күткіңіз келмей ме? Аккаунт ашылған поштадан iqra.quran.help@gmail.com мекенжайына жазыңыз: аккаунтты прогресс көшірмесімен бірге жоямыз немесе сол көшірмені сізге жібереміз.", "Beklemek istemiyor musunuz? Hesabı açtığınız e-postadan iqra.quran.help@gmail.com adresine yazın: hesabınızı ilerleme kopyasıyla birlikte sileriz veya bu kopyayı size göndeririz."],
      ["Другие пользователи не могут читать или менять эти данные: доступ закрыт правилами базы.", "Басқа пайдаланушылар бұл деректерді оқи да, өзгерте де алмайды: қолжетімділік база ережелерімен жабылған.", "Diğer kullanıcılar bu verileri okuyamaz veya değiştiremez: erişim veritabanı kurallarıyla kapalıdır."]]),
    sec(["Местоположение", "Орналасқан жер", "Konum"], [
      ["Геолокацию сайт запрашивает только по вашему нажатию: чтобы найти город для времени намаза и показать направление киблы. Кибла и время по солнцу считаются прямо на устройстве.", "Сайт геолокацияны тек сіз басқанда сұрайды: намаз уақыты үшін қаланы табу және құбыла бағытын көрсету үшін. Құбыла мен күн бойынша уақыт құрылғының өзінде есептеледі.", "Site konumu yalnızca siz istediğinizde ister: namaz vakti için şehri bulmak ve kıble yönünü göstermek için. Kıble ve güneşe göre vakitler doğrudan cihazda hesaplanır."],
      ["Чтобы получить официальное расписание или название места, координаты отправляются сервису расписания (ДУМК — muftyat.kz; в Турции — открытое зеркало расписания Diyanet) или сервису названий мест (BigDataCloud). Мы координаты не храним; последнее место хранится только на вашем устройстве до 6 часов.", "Ресми кестені не жер атауын алу үшін координаттар кесте қызметіне (ҚМДБ — muftyat.kz; Түркияда — Diyanet кестесінің ашық айнасы) не жер атауы қызметіне (BigDataCloud) жіберіледі. Біз координаттарды сақтамаймыз; соңғы орын тек құрылғыңызда 6 сағатқа дейін сақталады.", "Resmî takvimi veya yer adını almak için koordinatlar takvim hizmetine (DUMK — muftyat.kz; Türkiye'de Diyanet takviminin açık yansısı) veya yer adı hizmetine (BigDataCloud) gönderilir. Koordinatları saklamıyoruz; son konum yalnızca cihazınızda en fazla 6 saat tutulur."]]),
    sec(["Сторонние сервисы", "Сыртқы қызметтер", "Üçüncü taraf hizmetler"], [
      ["Аудио чтецов загружается с mp3quran.net, everyayah.com и quran.com, тексты и переводы — с alquran.cloud (запасной адрес — jsDelivr), фото чтецов — с Wikimedia Commons, поиск города идёт через Open-Meteo. Шрифты хранятся на самом сайте. Эти сервисы видят обычные технические данные запроса (например, IP-адрес) по своим правилам.", "Қарилердің аудиосы mp3quran.net, everyayah.com және quran.com сайттарынан, мәтіндер мен аудармалар alquran.cloud сайтынан (қосалқы мекенжай — jsDelivr), қарилердің суреттері Wikimedia Commons-тан жүктеледі, қаланы іздеу Open-Meteo арқылы жүреді. Қаріптер сайттың өзінде сақталады. Бұл қызметтер сұраудың әдеттегі техникалық деректерін (мысалы, IP мекенжайын) өз ережелері бойынша көреді.", "Kâri sesleri mp3quran.net, everyayah.com ve quran.com'dan, metinler ve mealler alquran.cloud'dan (yedek adres: jsDelivr), kâri fotoğrafları Wikimedia Commons'tan yüklenir; şehir araması Open-Meteo ile yapılır. Yazı tipleri sitenin kendisinde barındırılır. Bu hizmetler isteğin olağan teknik verilerini (örneğin IP adresi) kendi kurallarına göre görür."]]),
    sec(["Ваши права", "Құқықтарыңыз", "Haklarınız"], [
      ["Данные на устройстве удаляются вместе с данными браузера или здесь: Профиль → «Удаление прогресса». Язык, вид и выбранный город при этом остаются, их стирает только очистка данных браузера.", "Құрылғыдағы деректер браузер деректерімен бірге немесе мына жерде жойылады: Профиль → «Прогресті өшіру». Бұл кезде тіл, көрініс және таңдалған қала қалады, оларды тек браузер деректерін тазалау өшіреді.", "Cihazdaki veriler tarayıcı verileriyle birlikte veya şuradan silinir: Profil → «İlerlemeyi sil». Bu durumda dil, görünüm ve seçilen şehir kalır; onları yalnızca tarayıcı verilerini temizlemek siler."],
      ["Сроки хранения: старая копия прогресса в облаке — до удаления аккаунта; данные на устройстве — пока вы их не удалите; последнее место для времени намаза — до 6 часов.", "Сақтау мерзімі: бұлттағы прогрестің ескі көшірмесі — аккаунт жойылғанша; құрылғыдағы деректер — өзіңіз өшіргенше; намаз уақытына арналған соңғы орын — 6 сағатқа дейін.", "Saklama süreleri: buluttaki eski ilerleme kopyası — hesap silinene kadar; cihazdaki veriler — siz silene kadar; namaz vakti için son konum — en fazla 6 saat."],
      ["Вы можете получить копию своих данных (Профиль → «Сохранение прогресса» → скачать файл), исправить или стереть имя (Профиль → карандаш рядом с именем), а также написать нам, например чтобы отозвать согласие, данное при входе в старый аккаунт, или обратиться в уполномоченный орган по защите персональных данных вашей страны.", "Деректеріңіздің көшірмесін алуға (Профиль → «Прогресті сақтау» → файлды жүктеу), атыңызды түзетуге не өшіруге (Профиль → аттың жанындағы қарындаш), сондай-ақ бізге жазуға, мысалы ескі аккаунтқа кіргенде берген келісімді қайтарып алу үшін, немесе еліңіздегі дербес деректерді қорғау жөніндегі уәкілетті органға жүгінуге болады.", "Verilerinizin bir kopyasını alabilir (Profil → «İlerlemeyi yedekle» → dosyayı indir), adınızı düzeltebilir veya silebilir (Profil → adın yanındaki kalem), örneğin eski hesaba girerken verdiğiniz onayı geri çekmek için bize yazabilir veya ülkenizdeki kişisel verileri koruma kurumuna başvurabilirsiniz."]]),
    sec(["Дети", "Балалар", "Çocuklar"], [
      ["Учиться можно в любом возрасте: сайт не просит ни почты, ни других данных о ребёнке.", "Кез келген жаста оқуға болады: сайт баланың поштасын да, басқа деректерін де сұрамайды.", "Her yaşta öğrenilebilir: site çocuğun e-postasını veya başka verilerini istemez."]]),
    sec(["Связь", "Байланыс", "İletişim"], [
      ["Вопросы о данных можно задать по почте iqra.quran.help@gmail.com. Об изменениях политики мы сообщим на этой странице.", "Деректер туралы сұрақтарды iqra.quran.help@gmail.com поштасына жіберіңіз. Саясат өзгерсе, осы бетте хабарлаймыз.", "Verilerle ilgili sorularınızı iqra.quran.help@gmail.com adresine gönderin. Politika değişirse bu sayfada duyururuz."]]));
}
function pageAbout(v) {
  const wrap = infoHead(v, ["Об Iqra", "Iqra туралы", "Iqra hakkında"], ["Чтение Корана начинается с первой буквы.", "Құран оқу алғашқы әріптен басталады.", "Kur'an okumak ilk harfle başlar."]);
  wrap.append(h("p", { class: "info-lead" }, FT(["Iqra — учебный сайт для самостоятельного изучения арабского письма, правил чтения и таджвида. Здесь можно проходить уроки, слушать чтецов и закреплять материал практикой.", "Iqra — араб жазуын, оқу ережелерін және тәжуидті өз бетімен үйренуге арналған оқу сайты. Мұнда сабақ өтіп, қариларды тыңдап, материалды жаттығумен бекітуге болады.", "Iqra; Arap yazısını, okuma kurallarını ve tecvidi kendi başınıza öğrenmeniz için hazırlanmış bir eğitim sitesidir. Dersleri takip edebilir, kurraları dinleyebilir ve alıştırmalarla pekiştirebilirsiniz."])),
    h("div", { class: "info-facts" }, [["110", ["уроков в четырёх модулях", "төрт модульдегі сабақ", "dört modülde ders"]], ["114", ["сур с аудио и переводом", "аудио және аудармасы бар сүре", "ses ve meal içeren sure"]], ["9", ["видов тренажёров", "жаттығу түрі", "alıştırma türü"]]].map(([n, label]) => h("div", {}, h("b", { class: "num" }, n), h("span", {}, FT(label))))),
    h("section", { class: "info-section" }, h("h2", {}, FT(["Как устроено обучение", "Оқу қалай ұйымдастырылған", "Nasıl öğrenilir"])),
      h("ol", { class: "info-steps" }, [["Изучите объяснение", "Түсіндірмені оқыңыз", "Açıklamayı okuyun"], ["Послушайте и повторите вслух", "Тыңдап, дауыстап қайталаңыз", "Dinleyin ve sesli tekrar edin"], ["Выполните задания", "Тапсырмаларды орындаңыз", "Alıştırmaları yapın"], ["Вернитесь к повторению", "Қайталауға оралыңыз", "Tekrara dönün"]].map(t => h("li", {}, FT(t))))),
    h("section", { class: "info-section" }, h("h2", {}, FT(["Языки и сохранение прогресса", "Тілдер және прогресті сақтау", "Diller ve ilerleme"])),
      h("p", {}, FT(["Уроки и все разделы доступны на русском, казахском и турецком. Язык меняется в шапке сайта в любой момент. Прогресс хранится в браузере на вашем устройстве.", "Сабақтар мен барлық бөлімдер орыс, қазақ және түрік тілдерінде қолжетімді. Тілді сайттың жоғарғы жағынан кез келген уақытта ауыстыруға болады. Прогресс құрылғыңыздың браузерінде сақталады.", "Dersler ve bütün bölümler Rusça, Kazakça ve Türkçe kullanılabilir. Dili sayfanın üst kısmından istediğiniz zaman değiştirebilirsiniz. İlerleme cihazınızın tarayıcısında saklanır."]))),
    h("aside", { class: "info-callout" }, h("h2", {}, FT(["Учитесь и проверяйте чтение", "Оқып, оқуыңызды тексертіңіз", "Öğrenin ve okuyuşunuzu kontrol ettirin"])), h("p", {}, T("footer2"))),
    h("div", { class: "row" }, infoLink("#/course", FT(["Перейти к курсу", "Курсқа өту", "Kursa git"]), "btn"), infoLink("#/sources", FT(["Наши источники", "Біздің дереккөздер", "Kaynaklarımız"]), "btn ghost"),
      infoLink("https://github.com/maxandmum/quran", FT(["GitHub проекта ↗", "Жобаның GitHub парағы ↗", "Projenin GitHub sayfası ↗"]), "btn ghost")));
}
function pageSources(v, section) {
  const wrap = infoHead(v, ["Источники и благодарности", "Дереккөздер мен алғыс", "Kaynaklar ve teşekkürler"], ["Откуда берутся тексты, переводы, аудио и фотографии на сайте.", "Сайттағы мәтін, аударма, аудио және фотолардың дереккөздері.", "Sitedeki metinlerin, meallerin, seslerin ve fotoğrafların kaynakları."]);
  const sourceCard = (title, text, links) => h("section", { class: "info-source-card" }, h("h2", {}, FT(title)), h("p", {}, FT(text)), h("div", { class: "info-source-links" }, links.map(([url, label]) => infoLink(url, label + " ↗"))));
  wrap.append(h("div", { class: "info-source-grid" },
    sourceCard(["Текст Корана", "Құран мәтіні", "Kur'an metni"], ["Усманское письмо, риваят Хафс. Текст — Tanzil; файлы данных — Quran API. Цвета таджвида помогают заметить правила при чтении.", "Османдық жазу, Хафс риуаяты. Мәтін — Tanzil; деректер файлдары — Quran API. Тәжуид түстері оқуда ережелерді байқауға көмектеседі.", "Osmanî yazı, Hafs rivayeti. Metin Tanzil'den, veri dosyaları Quran API'den alınmıştır. Tecvid renkleri okurken kuralları fark etmeye yardımcı olur."], [["https://tanzil.net", "Tanzil"], ["https://github.com/fawazahmed0/quran-api", "Quran API"]]),
    sourceCard(["Переводы смыслов", "Мағына аудармалары", "Mealler"], ["Русский — Эльмир Кулиев. Қазақша — Халифа Алтай. Türkçe — Diyanet İşleri Başkanlığı. Перевод помогает понять смысл и не заменяет арабский текст.", "Орысша — Эльмир Кулиев. Қазақша — Халифа Алтай. Түрікше — Diyanet İşleri Başkanlığı. Аударма мағынаны түсінуге көмектеседі және араб мәтінін алмастырмайды.", "Rusça: Elmir Kuliyev. Kazakça: Halife Altay. Türkçe: Diyanet İşleri Başkanlığı. Meal anlamayı kolaylaştırır; Arapça metnin yerini tutmaz."], [["https://alquran.cloud", "AlQuran Cloud"]]),
    sourceCard(["Голоса чтецов", "Қарилардың дауыстары", "Kurraların sesleri"], ["Аудио аятов — EveryAyah. Пословное аудио — Quran.com. Полные записи сур — mp3quran.net. «Амин» в намазе — Fenakhay, Lingua Libre (CC BY-SA 4.0).", "Аяттардың аудиосы — EveryAyah. Жеке сөздердің аудиосы — Quran.com. Сүрелердің толық жазбалары — mp3quran.net. Намаздағы «Әмин» — Fenakhay, Lingua Libre (CC BY-SA 4.0).", "Ayet sesleri EveryAyah, kelime sesleri Quran.com, tam sure kayıtları mp3quran.net kaynaklıdır. Namazdaki «Âmin» kaydı: Fenakhay, Lingua Libre (CC BY-SA 4.0)."], [["https://everyayah.com", "EveryAyah"], ["https://quran.com", "Quran.com"], ["https://mp3quran.net", "mp3quran.net"], ["https://commons.wikimedia.org/wiki/File:LL-Q13955_(ara)-Fenakhay-%D8%A2%D9%85%D9%8A%D9%86.wav", "Lingua Libre"]]),
    sourceCard(["Дуа и азкары", "Дұға және зікірлер", "Dualar ve zikirler"], ["Используются материалы «Хиснуль-муслим». Источники хадисов указаны рядом с соответствующими текстами.", "«Хисну-л-муслим» материалдары пайдаланылады. Хадис дереккөздері тиісті мәтіндердің жанында көрсетілген.", "Hısnü'l-Müslim içeriklerinden yararlanılmıştır. Hadis kaynakları ilgili metinlerin yanında belirtilmiştir."], [["https://www.hisnmuslim.com", "Hisn al-Muslim"]]),
    sourceCard(["Города и время намаза", "Қалалар мен намаз уақыты", "Şehirler ve namaz vakitleri"], ["Казахстан: города и расписание ДУМК. Турция: расписание Diyanet, координаты районов Стамбула — GeoNames (CC BY 4.0), остальных районов — © участники OpenStreetMap (ODbL). Россия: список городов HFLabs, лицензия CC BY-SA 4.0; время намаза рассчитывается по солнцу. Остальной мир: поиск Open-Meteo по базе GeoNames.", "Қазақстан: ҚМДБ қалалары мен кестесі. Түркия: Diyanet кестесі, Стамбул аудандарының координаттары — GeoNames (CC BY 4.0), қалған аудандар — © OpenStreetMap қатысушылары (ODbL). Ресей: HFLabs қалалар тізімі, CC BY-SA 4.0 лицензиясы; намаз уақыты күн бойынша есептеледі. Басқа елдер: GeoNames базасы бойынша Open-Meteo іздеуі.", "Kazakistan: DUMK'un şehirleri ve vakitleri. Türkiye: Diyanet vakitleri; İstanbul ilçelerinin koordinatları GeoNames (CC BY 4.0), diğer ilçeler © OpenStreetMap katkıda bulunanlar (ODbL). Rusya: HFLabs şehir listesi, CC BY-SA 4.0 lisansı; vakitler güneşe göre hesaplanır. Diğer ülkeler: GeoNames verileriyle Open-Meteo araması."], [["https://www.muftyat.kz", "muftyat.kz"], ["https://github.com/hflabs/city", "HFLabs"], ["https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0"], ["https://www.geonames.org", "GeoNames"], ["https://www.openstreetmap.org/copyright", "OpenStreetMap"], ["https://open-meteo.com", "Open-Meteo"]])));
  const photos = h("section", { class: "info-section", id: "photo-credits" }, h("h2", {}, FT(["Фото чтецов и лицензии", "Қарилардың фотолары және лицензиялар", "Kurra fotoğrafları ve lisanslar"])),
    h("p", { class: "muted" }, FT(["Реальные фотографии из Wikimedia Commons. На сайте применены кадрирование и единое чёрно-белое оформление; исходники и условия использования доступны по ссылкам ниже.", "Wikimedia Commons мұрағатынан алынған нақты фотосуреттер. Сайтта кадрлау және бірыңғай ақ-қара өңдеу қолданылған; түпнұсқалар мен пайдалану шарттары төмендегі сілтемелерде.", "Wikimedia Commons'taki gerçek fotoğraflar kullanılmıştır. Sitede kadrajlama ve ortak siyah-beyaz görünüm uygulanır. Orijinaller ve kullanım koşulları aşağıdaki bağlantılardadır."])),
    h("div", { class: "photo-credits-list" }, READERS.filter(r => r.img).map(r => h("article", { class: "photo-credit" },
      h("div", { html: readerAva(r, "sm") }), h("div", {}, h("h3", {}, L({ ru: r.n[1], kk: r.n[0], tr: r.n[2] })),
        h("p", {}, r.img[1] || FT(["Автор не установлен", "Авторы белгісіз", "Fotoğrafçı bilinmiyor"])),
        infoLink(r.img[3], r.img[2] + " · Wikimedia Commons ↗"))))));
  wrap.append(photos, h("aside", { class: "info-callout" }, h("p", {}, T("footer2"))));
  if (section === "photos") routeDelay(() => photos.scrollIntoView({ block: "start" }), 0);
}

/* ═════════════ скелет загрузки ═════════════
   Заготовки экранов нарисованы в index.html и видны раньше, чем приедет этот файл. Здесь они переезжают в #view и ждут
   настоящего экрана; их же копия встаёт на место старого экрана, если переход затянулся. */
let SKEL = null;
const SK = window.IQ_SK || null;
function skelView() {
  if (!SKEL || !SK) return null;
  const el = SKEL.querySelector(`.sk-${{ home: "h", sura: "s", koran: "k", names: "n" }[SK.route(location.hash)] || "p"}`)?.cloneNode(true);
  if (el) el.setAttribute("aria-hidden", "true");
  return el || null;
}
// строка-заготовка внутри готовой карточки, пока едет её текст
const skLine = (w = "100%") => h("span", { class: "sk-line", "aria-hidden": "true", style: `width:${w}` });
const skRows = (n = 8) => h("div", { class: "sk-rows", "aria-hidden": "true" }, Array.from({ length: n }, () => h("span", { class: "sk-line" })));
const skErr = () => h("small", { class: "sk-err", dir: "ltr", lang: S.lang }, LX("Текст не загрузился. Проверьте интернет.", "Мәтін жүктелмеді. Интернетті тексеріңіз.", "Metin yüklenemedi. İnterneti kontrol edin."));
// данные не приехали: что случилось и кнопка «Повторить»
// экран, где показывать нечего (нет такой страницы, нет интернета): стеклянная карточка с картинкой, под ней куда идти дальше
const lostCard = (title, text, btns, attrs = {}) => h("section", { class: "lost", ...attrs }, h("div", { class: "lost-im", "aria-hidden": "true" }), h("div", { class: "lost-t" }, h("h2", {}, title), h("p", {}, text), h("div", { class: "lost-b" }, btns)));
const loadFail = (text, again = () => route()) => lostCard(LX("Не загрузилось", "Жүктелмеді", "Yüklenemedi"), text, [
  h("button", { class: "btn", type: "button", onclick: again }, LX("Повторить", "Қайталау", "Tekrar dene")), h("a", { class: "btn ghost", href: "#/" }, T("toHome"))], { role: "alert" });
// высоту карточки урока запоминаем: она зависит от названия урока, и в следующий раз заготовка будет точно такой же
const skRemember = () => { const e = $("#view .home-hero"); if (e) try { localStorage.setItem("iqra.sk", JSON.stringify([innerWidth, S.lang, e.offsetHeight])); document.documentElement.style.setProperty("--hh", e.offsetHeight + "px"); } catch (x) {} };

function shell() {
  SKEL = SKEL || $("#sk"); NECK?.destroy();
  [...document.body.childNodes].forEach(n => { if (n.nodeName !== "LINK" && n.id !== "mvw") n.remove(); }); // app.css подключён в теле страницы, после скелета: его не трогаем; экран переноса тоже
  const langSeg = h("div", { class: "lang", role: "group", "aria-label": T("language") },
    ["kk", "ru", "tr"].map(l => h("button", { "aria-pressed": String(S.lang === l), onclick: () => setLang(l) }, { kk: "ҚАЗ", ru: "РУС", tr: "TÜR" }[l])));
  const side = h("aside", { class: "side" }, brandEl(),
    h("nav", { class: "snav", "aria-label": T("menu") }, NAV.map(([href, k, ic]) => h("a", { href, "data-k": k, html: icon(ic) + `<span>${esc(T(k))}</span>` })),
      h("button", { type: "button", class: "snav-more", "data-new": "menu", onclick: () => openMore(), html: icon("menu") + `<span>${esc(LX("Ещё", "Тағы", "Daha fazla"))}</span>` })),
    h("a", { class: "side-streak", href: "#/me", id: "sidestreak" }),
    h("div", { class: "side-f" }, langSeg, h("button", { class: "iconbtn", "data-theme-btn": "", title: T("theme"), "aria-label": T("theme"), html: icon(isDark() ? "sun" : "moon"), onclick: toggleTheme })));
  const top = h("header", { class: "top glass-ui" }, brandEl(), h("a", { class: "top-back iconbtn", href: "#/", "aria-label": T("prev"), html: icon("back") }), h("b", { class: "top-title" }),
    h("a", { class: "chip", href: "#/me", id: "topstats", "aria-label": T("streak") }),
    h("button", { class: "top-more", type: "button", "data-new": "menu", "aria-label": LX("Ещё", "Тағы", "Daha fazla"), onclick: () => openMore(), html: icon("menu") }));
  const tabbar = h("nav", { class: "tabbar glass-ui", "aria-label": T("menu") }, NAV.map(([href, k, ic]) => h("a", { href, "data-k": k, "aria-label": T(k), html: icon(ic) + `<span>${esc(T(k))}</span>` })),
    h("button", { class: "tab-more", type: "button", "data-new": "menu", "aria-label": LX("Ещё", "Тағы", "Daha fazla"), onclick: () => openMore(), html: icon("menu") }));
  const main = h("main", { id: "view", tabindex: "-1" });
  const foot = siteFooter();
  document.body.append(h("div", { class: "side-gl", "aria-hidden": "true" }, h("div", { class: "sg-l" }, h("i"))), side, top, main, foot, tabbar, toasts);
  NECK = neckInit(foot);
  document.documentElement.lang = LX("ru", "kk", "tr");
  document.title = LX("Iqra — учимся читать Коран с нуля", "Iqra — Құранды нөлден оқып үйрену", "Iqra — Kur'an okumayı sıfırdan öğreniyoruz");
  renderTopStats(); lpRender(); syncNewBadges(); tbPill.init(tabbar); sbPill.init(side.querySelector(".snav"));
}
// шапка на телефоне и планшете: на внутренних страницах вместо логотипа — кнопка «назад» и название страницы
// На экранах без своей шапки (сура, правило, буква, тренажёр, викторина, справка…) раньше слева был только логотип,
// он ведёт на главную; теперь стрелка есть и там, логотип стоит рядом.
const TOP_PARENT = { sura: p => p[2] === "hifz" ? "#/suras/hifz" : "#/suras", ref: p => p[1] ? "#/ref" : null, practice: p => p[1] ? "#/practice" : null, mistakes: () => "#/practice",
  quiz: p => p[1] ? null : "#/", about: () => "#/", faq: () => "#/", privacy: () => "#/", consent: () => "#/", sources: () => "#/" };
function syncTopBack(view) {
  const top = $(".top"); if (!top) return;
  const bh = view.querySelector(".bhead"), back = bh && bh.querySelector(".back"), t = bh && bh.querySelector("h1");
  const parts = routeHash().replace(/^#\/?/, "").split("#")[0].split("?")[0].split("/"), up = back ? null : TOP_PARENT[parts[0]]?.(parts);
  top.classList.toggle("has-back", !!back); top.classList.toggle("has-arrow", !!up);
  const tb = top.querySelector(".top-back");
  if (!back && !up) { tb.removeAttribute("href"); tb.onclick = null; return; }
  if (back) { tb.href = back.getAttribute("href") || "#/"; tb.onclick = e => { e.preventDefault(); back.click(); }; }
  else { const from = routeOrigin(); tb.href = from || up; tb.onclick = e => goBack(e, from); }
  top.querySelector(".top-title").textContent = t ? t.textContent : "";
}
// шаг назад: ровно один, даже если нажали дважды (второе нажатие раньше уводило ещё на экран дальше, чаще всего на главную)
let BACK_FROM = null, BACK_AT = 0;
function goBack(e, from) {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button > 0) return;
  if (BACK_FROM || Date.now() - BACK_AT < 400) { e.preventDefault(); return; }
  BACK_AT = Date.now();
  if (!from) return; // открыли по прямой ссылке: обычный переход в родительский раздел
  e.preventDefault();
  const here = BACK_FROM = routeHash(); history.back();
  // прошлой записи нет (вкладку восстановили после перезапуска): открываем тот же экран по адресу
  setTimeout(() => { if (BACK_FROM !== here) return; BACK_FROM = null; if (routeHash() === here) location.replace(from); }, 700);
}
const streakLabel = n => S.lang === "ru" ? `${plRu(n, "день", "дня", "дней")} подряд` : T("streak");
function renderTopStats() {
  const n = streak();
  const el = $("#topstats");
  if (el) { el.innerHTML = icon("navFlame") + `<span class="num">${n}</span>`; el.classList.toggle("on", n > 0); }
  const sd = $("#sidestreak");
  if (sd) { sd.innerHTML = `<span class="ss-ic">${icon("navFlame")}</span><span><b class="num">${n}</b><small>${esc(streakLabel(n))}</small></span>`; sd.classList.toggle("on", n > 0); }
}
// перерисовать сайт на месте: та же страница, та же прокрутка
async function rerender() { const y = window.scrollY; shell(); routeScroll(y); await route(); window.scrollTo(0, y); }
function setLang(l) { if (S.lang === l) return Promise.resolve(); S.lang = l; S.langManual = true; save(); document.documentElement.lang = l; return rerender(); }
// тема меняется без перерисовки страницы — только цвета и значок переключателя
function setTheme(th) {
  S.theme = th; save(); applyTheme();
  $$(".side-f .iconbtn[data-theme-btn]").forEach(b => b.innerHTML = icon(isDark() ? "sun" : "moon"));
  $$("[data-theme-opt]").forEach(b => b.setAttribute("aria-pressed", String((S.theme || "light") === b.dataset.themeOpt)));
  dkPics();
}
// картинки омовения и намаза: в тёмной теме та же картинка без мятного фона, из папки dark (webp с прозрачностью);
// png остаётся запасным для старых браузеров
const picWebp = f => (isDark() ? f.replace(/[^/]+$/, "dark/$&") : f) + ".webp";
const dkPic = (f, a) => h("picture", { "data-pic": f }, h("source", { type: "image/webp", srcset: picWebp(f) }), h("img", { src: f + ".png", decoding: "sync", ...a }));
const dkPics = () => $$("picture[data-pic]").forEach(p => { const s = p.querySelector("source"), u = picWebp(p.dataset.pic); if (s.getAttribute("srcset") !== u) s.setAttribute("srcset", u); });
function toggleTheme() { setTheme(isDark() ? "light" : "dark"); }
function markNav(k) { $$("[data-k]").forEach(a => { if (a.dataset.k === k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); tbPill.sync(true); sbPill.sync(true); }
/* Левое меню на компьютере: одна стеклянная плашка на все разделы, она переезжает к открытому.
   Движение — пружина, заранее разложенная на кадры: её ведёт видеокарта, поэтому сборка страницы не дёргает плашку. */
const sbPill = (() => {
  const MQ = matchMedia("(min-width:1024px), (min-width:900px) and (min-height:501px)");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // w — скорость пружины, z — затухание (1 — без отскока), k — насколько капля вытягивается на ходу
  const f = { w: 12.5, z: .7, k: .00035, max: .42, sx: .05 }, wd = f.w * Math.sqrt(1 - f.z * f.z);
  let nav, pill, cur = null, run = null;
  const at = ({ x0, v0, to }, t) => { // положение и скорость пружины через t секунд
    const d = x0 - to, q = f.z * f.w, c = (v0 + q * d) / wd, e = Math.exp(-q * t), C = Math.cos(wd * t), N = Math.sin(wd * t);
    return { x: to + e * (d * C + c * N), v: e * ((c * wd - q * d) * C - (d * wd + q * c) * N) };
  };
  const tf = (x, v) => { const s = Math.min(f.max, Math.abs(v) * f.k); return `translate3d(0,${x.toFixed(2)}px,0) scale(${(1 - s * f.sx / f.max).toFixed(4)},${(1 + s).toFixed(4)})`; };
  const target = () => document.body.classList.contains("mw-on") ? nav.querySelector(".snav-more") : nav.querySelector('a[data-k][aria-current="page"]');
  function move(a, animate) {
    if (!nav || !MQ.matches) return;
    nav.classList.add("has-pill"); nav.classList.toggle("sw-y", nav.parentElement.scrollHeight <= nav.parentElement.clientHeight + 2);
    if (!a) { if (cur) { pill.style.opacity = "0"; cur = null; } return; }
    const to = a.offsetTop, hgt = a.offsetHeight;
    if (cur === a && run?.to === to) return;
    const was = cur; cur = a; pill.style.height = hgt + "px";
    let x0 = to, v0 = 0;
    if (was && run) { const p = run.an && run.an.playState === "running" ? at(run, (run.an.currentTime || 0) / 1000) : { x: run.to, v: run.v1 || 0 }; x0 = p.x; v0 = p.v; }
    run?.an?.cancel();
    const r = run = { x0, v0, to, an: null };
    pill.style.transform = tf(to, 0); pill.style.opacity = "1";
    if (!animate || !was || Math.abs(x0 - to) < .5) { if (animate && !was) pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" }); return; }
    if (RM.matches) { pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" }); return; }
    const kf = []; let t = 0;
    for (; t < 1.4; t += 1 / 60) { const p = at(r, t); kf.push({ transform: tf(p.x, p.v) }); if (t > .1 && Math.abs(p.x - to) < .25 && Math.abs(p.v) < 6) break; }
    kf.push({ transform: tf(to, 0) });
    r.an = pill.animate(kf, { duration: (kf.length - 1) * 1000 / 60, easing: "linear" });
    const an = r.an; nav.classList.add("run"); an.onfinish = an.oncancel = () => { if (run?.an === an || !run?.an) nav.classList.remove("run"); };
  }
  const light = a => { nav.classList.toggle("sw-live", !!a); [...nav.children].forEach(c => c.classList.toggle("sw-on", c === a)); };
  const sync = animate => { if (!nav || d?.f || !MQ.matches) return; light(); move(target(), animate); };
  /* палец (планшет лёжа): плашку можно вести вдоль разделов не отрывая. Мышью — как раньше, нажатием */
  let d = null, mute = 0;
  const quit = (e, cancel) => {
    const { f, list } = d; if (!f) { d = null; return; }
    if (!cancel) f.move(e.clientX, e.clientY); const r = f.stop(), now = target(), a = cancel ? now : list[r.i]; d = null; mute = performance.now();
    if (!a) { light(); cur = {}; move(null); return; }
    run = { to: r.g.y, v1: r.v.y, an: null }; cur = {}; move(a, true); light(a === now ? null : a);
    if (a === now) return;
    requestAnimationFrame(() => setTimeout(() => { if (a.hash) location.hash = a.hash; else a.click(); }));
    setTimeout(() => { if (nav.classList.contains("sw-live") && !d?.f) sync(true); }, 1500);
  };
  function finger() {
    nav.addEventListener("pointerdown", e => { mute = 0; /* новое касание — это новый выбор, его не глотаем */ if (d || e.pointerType === "mouse" || !nav.classList.contains("sw-y") || !MQ.matches) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, f: null, lit: -1 }; });
    nav.addEventListener("pointermove", e => {
      if (!d || e.pointerId !== d.id) return;
      if (!d.f) {
        const dx = Math.abs(e.clientX - d.x), dy = Math.abs(e.clientY - d.y); if (Math.max(dx, dy) < 6) return; if (dx >= dy) { d = null; return; }
        d.list = [...nav.children].filter(c => c.tagName !== "I" && c.offsetWidth); const y = cur && run ? (run.an?.playState === "running" ? at(run, (run.an.currentTime || 0) / 1000).x : run.to) : null; run?.an?.cancel(); pill.style.opacity = "1";
        d.f = GLIDE.follow(nav, d.list, y === null ? null : { x: 0, y, w: pill.offsetWidth, h: pill.offsetHeight }, e.clientX, e.clientY, true, (g, i) => { pill.style.height = g.h + "px"; pill.style.transform = tf(g.y, 0); if (d && d.lit !== i) { d.lit = i; light(d.list[i]); } });
        try { nav.setPointerCapture(e.pointerId); } catch {}
      }
      d.f.move(e.clientX, e.clientY);
    });
    nav.addEventListener("pointerup", e => { if (e.pointerId === d?.id) quit(e, false); });
    nav.addEventListener("pointercancel", e => { if (e.pointerId === d?.id) quit(e, true); });
    nav.addEventListener("click", e => { if (e.detail > 0 && performance.now() - mute < 350) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  document.addEventListener("pointerdown", e => { if (d && e.pointerId !== d.id) quit(null, true); }, true);
  const halt = () => { if (d) quit(null, true); };
  addEventListener("blur", halt); document.addEventListener("visibilitychange", halt);
  /* преломление на краю стекла: карта смещений под размер панели, сама панель преломляет копию фона (.sg-l) */
  function lensMap(w, hh, r, bez) {
    const c = document.createElement("canvas"); c.width = w; c.height = hh; const x = c.getContext("2d"), im = x.createImageData(w, hh), d = im.data;
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
      const px = i + .5 - w / 2, py = j + .5 - hh / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (hh / 2 - r);
      let nx = 0, ny = 0, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; } else if (qx > qy) { dist = r - qx; nx = 1; } else { dist = r - qy; ny = 1; }
      const t = Math.max(0, Math.min(1, dist / bez)), m = (1 - t) ** 2, o = (j * w + i) * 4;
      d[o] = 128 - Math.sign(px) * nx * m * 127; d[o + 1] = 128 - Math.sign(py) * ny * m * 127; d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    // защита от слежки в некоторых браузерах подменяет точки холста: тогда обходимся без преломления
    const q = (i, j) => x.getImageData(i, j, 1, 1).data; if (Math.abs(q(w >> 1, hh >> 1)[0] - 128) > 3 || q(1, hh >> 1)[0] < 230) return null;
    return c.toDataURL();
  }
  let lensKey = "", lensSvg = "", lensMapUrl = "", lensT = 0;
  function lens() {
    const g = $(".side-gl"), root = document.documentElement; if (!g || !MQ.matches) return;
    const w = g.offsetWidth, hh = g.offsetHeight, z = uiZ();
    // фон сайта считается от окна; копия внутри панели берёт те же размеры
    g.style.setProperty("--sg-w", root.clientWidth / z + "px"); g.style.setProperty("--sg-h", innerHeight / z + "px");
    if (lensKey !== w + "x" + hh) {
      lensKey = w + "x" + hh; const map = lensMapUrl = lensMap(w, hh, 26, 40); if (!map) { lensSvg = ""; g.classList.remove("on"); return; }
      // размеры только в процентах: точки Safari отсчитывает от угла страницы, а не панели
      lensSvg = `<svg width="0" height="0"><filter id="sg-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="${map}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="24" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    } else if (!lensSvg || $("#sg-svg")) return;
    $("#sg-svg")?.remove(); g.classList.remove("on");
    document.body.append(h("div", { id: "sg-svg", "aria-hidden": "true", style: "position:absolute;width:0;height:0;overflow:hidden", html: lensSvg }));
    // Safari рисует фильтр один раз и не ждёт карту внутри него: включаем преломление, когда карта уже точно загружена
    const on = () => g.classList.add("on");
    if (navigator.userAgentData) on(); else { clearTimeout(lensT); const im = new Image(), later = () => { lensT = setTimeout(on, 150); }; im.src = lensMapUrl; im.decode().then(later, later); }
  }
  function init(el) {
    nav = el; cur = null; run = null; d = null; pill = h("i", { class: "sb-pill", "aria-hidden": "true" }); nav.prepend(pill); lens(); finger();
    // плашка трогается сразу по нажатию, а страница начинает собираться следующим кадром
    nav.addEventListener("click", e => {
      const a = e.target.closest("a[data-k]");
      if (!a || !MQ.matches || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.hash === routeHash()) return;
      e.preventDefault(); move(a, true);
      requestAnimationFrame(() => setTimeout(() => { location.hash = a.hash; }));
    });
  }
  const place = () => { if (!nav) return; if (d) quit(null, true); if (!MQ.matches) { if (cur) light(); nav.classList.remove("has-pill"); cur = null; run?.an?.cancel(); run = null; return; } lens(); if (!cur || cur.offsetTop !== run?.to) { cur = null; run?.an?.cancel(); run = null; sync(false); } };
  MQ.addEventListener("change", place); addEventListener("resize", place);
  return { init, sync, on: () => !!nav && MQ.matches };
})();
/* Капля под выбранным пунктом: одно движение на нижнее меню и на все переключатели.
   spring — пружина к выбранному пункту, заранее разложенная на кадры.
   follow — палец ведёт каплю не отрываясь: её место считается заново на каждый кадр и всегда ровно под пальцем. Догоняющих
   переходов нет, поэтому копиться нечему; дальше середины крайних пунктов капле идти некуда. */
const GLIDE = (() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)"), W = 12.5, Z = .74, wd = W * Math.sqrt(1 - Z * Z), K = ["x", "y", "w", "h"];
  const at = (a, b, t, v = 0) => { const d = a - b, q = Z * W; return b + Math.exp(-q * t) * (d * Math.cos(wd * t) + (v + q * d) / wd * Math.sin(wd * t)); };
  const LOW = matchMedia("(orientation:landscape) and (max-height:500px) and (max-width:1023px)"); // телефон лёжа: меню стоит столбиком слева
  const geo = a => LOW.matches && a.parentElement?.matches(".tabbar,.snav") ? { x: a.offsetLeft + (a.offsetWidth - 48) / 2, y: a.offsetTop + (a.offsetHeight - 36) / 2, w: 48, h: 36 } // меню телефона лёжа: капля под значком
    : exact(a) || { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight };
  // offset* округляет до целых точек, и зазор у одного края выходил на полточки шире, чем у другого: берём дробные размеры
  const exact = a => { const n = a.offsetParent; if (!n || n !== a.parentElement) return null; const z = uiZ(), p = n.getBoundingClientRect(), q = a.getBoundingClientRect();
    if (Math.abs(p.width / z - n.offsetWidth) > .51 || Math.abs(q.width / z - a.offsetWidth) > .51) return null; // окно ещё раскрывается: размеры временные
    return { x: (q.left - p.left) / z - n.clientLeft + n.scrollLeft, y: (q.top - p.top) / z - n.clientTop + n.scrollTop, w: q.width / z, h: q.height / z }; };
  const near = (a, b) => a && b && K.every(k => Math.abs(a[k] - b[k]) < .3);
  const mid = (v, a, b) => Math.min(b, Math.max(a, v));
  const frame = (r, t) => { const g = {}; for (const k of K) g[k] = at(r.from[k], r.to[k], t, r.v[k] || 0);
    g.x = mid(g.x, r.lim.x, r.lim.r - g.w); g.y = mid(g.y, r.lim.y, r.lim.b - g.h); return g; };
  const limits = list => { const g = list.map(geo); return { x: Math.min(...g.map(q => q.x)), y: Math.min(...g.map(q => q.y)), r: Math.max(...g.map(q => q.x + q.w)), b: Math.max(...g.map(q => q.y + q.h)) }; };
  // где капля стоит в эту минуту: на ходу, если пружина ещё идёт, иначе на месте
  const where = r => r && (r.an?.playState === "running" ? frame(r, r.an.currentTime / 1000) : r.to);
  function spring(el, from, to, lim, v, css) {
    const r = { from, to, lim, v: v || {}, an: null };
    if (RM.matches) { r.an = null; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" }); return r; }
    const kf = []; let p = from;
    for (let t = 0; t < .95; t += 1 / 60) { const g = frame(r, t); kf.push(css(g, Math.min(.22, Math.abs(g.x - p.x) * .0132), Math.min(.22, Math.abs(g.y - p.y) * .0132), lim)); p = g; }
    kf.push(css(to, 0, 0, lim)); r.an = el.animate(kf, { duration: 950, easing: "linear" });
    return r;
  }
  function follow(box, list, from, X, Y, up, paint) { // up — пункты стоят столбиком
    const g = list.map(geo), [k, s] = up ? ["y", "h"] : ["x", "w"], c = g.map(q => q[k] + q[s] / 2), n = c.length - 1, t0 = performance.now(), trail = [];
    const local = (x, y) => { const r = box.getBoundingClientRect(), z = r.width / box.offsetWidth || 1;
      return mid(up ? (y - r.top) / z - box.clientTop + box.scrollTop : (x - r.left) / z - box.clientLeft + box.scrollLeft, c[0], c[n]); };
    let f = local(X, Y), raf = 0, out; const f0 = f, off = from && !RM.matches ? from[k] + from[s] / 2 - f : 0;
    const put = () => {
      const t = performance.now() - t0, q = t / 36, p = mid(f + off * (1 + q) * Math.exp(-q), c[0], c[n]); // первые мгновения капля плавно подходит под палец
      let i = 0; while (i < n - 1 && c[i + 1] <= p) i++;
      const m = n ? (p - c[i]) / (c[i + 1] - c[i]) : 0, G = {}; for (const w of K) G[w] = n ? g[i][w] + (g[i + 1][w] - g[i][w]) * m : g[0][w];
      trail.push([t, p]); while (trail.length > 2 && t - trail[0][0] > 70) trail.shift();
      out = { g: G, i: m < .5 ? i : i + 1 }; paint(G, out.i, 1 - Math.exp(-t / 60));
    };
    const loop = () => { raf = requestAnimationFrame(loop); put(); }; loop();
    return { move(x, y) { f = local(x, y); }, stop() {
      cancelAnimationFrame(raf); put(); const a = trail[0], b = trail[trail.length - 1], dt = b[0] - a[0];
      let i = 0; c.forEach((q, j) => { if (Math.abs(q - f) < Math.abs(c[i] - f)) i = j; });
      return { g: out.g, i, v: { [k]: dt > 8 ? mid((b[1] - a[1]) / dt * 1000, -1400, 1400) : 0 } };
    } };
  }
  return { RM, LOW, geo, near, limits, where, spring, follow };
})();
/* Переключатели («Уроки / Повторить», тема, язык, вкладки «Корана»…): одна стеклянная капля на все пункты.
   Она сама появляется в каждом таком блоке и переезжает к выбранному пункту той же пружиной, что и левое меню.
   Каплю можно вести пальцем не отрывая: пункт под ней светится, выбор делается один раз, когда палец отпустили. */
const glDrop = (() => {
  const SEL = ".subtabs,.kn-tabs,.seg,.lang,.n99-seg,.gseg,.zk-tabs,.duas-nav,.tabs,.hifz-guide,.reading-hide-levels,.tabbar,.snav", NAV = ".tabbar,.snav", ON = ["page", "true"], ATTR = ["aria-current", "aria-pressed", "aria-selected"];
  const st = new WeakMap(), kinds = new Map(); // где капля стоит сейчас; последний блок каждого вида — новая страница или новое окно продолжают его движение
  const LOW = GLIDE.LOW;
  const items = n => [...n.children].filter(c => c.tagName !== "I" && (!n.matches(NAV) || c.offsetWidth));
  const isOn = c => ATTR.some(k => ON.includes(c.getAttribute(k)));
  const kind = n => [...n.classList].filter(c => !/^(gl|sw|has|tb)-/.test(c)).join(".") + items(n).map(c => c.getAttribute("href") || "").join();
  const px = v => v.toFixed(2) + "px", tf = (x, y) => `translate(${px(x)},${px(y)})`;
  // на ходу капля чуть вытягивается, но за край дорожки не выходит
  const css = (g, vx, vy, lim) => { const w = g.w * (1 + vx - vy * .18), hh = g.h * (1 + vy - vx * .18);
    return { transform: tf(Math.min(lim.r - w, Math.max(lim.x, g.x - (w - g.w) / 2)), Math.min(lim.b - hh, Math.max(lim.y, g.y - (hh - g.h) / 2))), width: px(w), height: px(hh) }; };
  // вести можно там, где пункты стоят в один ряд и видны все сразу; если ряд сам прокручивается вбок, палец его прокручивает
  const oneRow = (n, list) => list.length > 1 && n.scrollWidth <= n.clientWidth + 2 && list.every((c, i) => !i || (Math.abs(c.offsetTop - list[0].offsetTop) < 6 && c.offsetLeft > list[i - 1].offsetLeft));
  const light = (n, a) => { items(n).forEach(c => c.classList.toggle("sw-on", c === a)); n.classList.toggle("sw-live", !!a); };
  function sync(n, go) { // go — палец отпустили: {i, g, v} пункт, место и скорость капли
    if (!n.isConnected || n.closest("main.v-next,main.v-old")) return;
    const nav = n.matches(NAV);
    if (nav && !LOW.matches) { if (n.classList.contains("gl-nav")) { st.get(n)?.p.remove(); st.delete(n); n.classList.remove("gl-sw", "gl-nav", "sw-y"); light(n); if (sbPill.on()) sbPill.sync(false); } return; }
    if (nav) n.classList.add("gl-nav");
    const list = items(n), i = go ? go.i : list.findIndex(isOn), a = list[i];
    let s = st.get(n), p = s?.p;
    if (s?.live) return;
    if (!go && n.classList.contains("sw-live")) light(n);
    if (!a) { if (p) p.style.opacity = "0"; if (s) s.i = -1; return; }
    if (!a.offsetWidth) { RO.observe(n); return; } // блок пока скрыт (меню ПК на телефоне): капля появится, когда его покажут
    if (nav) n.classList.toggle("sw-y", n.scrollHeight <= n.clientHeight + 2); else n.classList.toggle("sw-x", oneRow(n, list));
    if (!p || p.parentNode !== n) {
      p = h("i", { class: "gl-drop", "aria-hidden": "true" }); n.prepend(p); n.classList.add("gl-sw");
      const k = kind(n), was = kinds.get(k); kinds.set(k, n);
      s = { ...(was && was !== n && !was.isConnected && st.get(was) || { i: -1 }), p, live: false }; st.set(n, s); RO.observe(n);
    }
    const g = GLIDE.geo(a), o = s.run?.to, same = s.i === i && GLIDE.near(o, g), going = s.run?.an?.playState === "running";
    if (!go && same && p.style.width) return;
    const move = go || (o && s.i >= 0 && s.n === list.length && (s.i !== i || going)), from = go ? go.g : GLIDE.where(s.run);
    const v = go ? go.v : null; s.run?.an?.cancel(); s.i = i; s.n = list.length; s.run = { to: g };
    p.style.cssText = `width:${g.w}px;height:${g.h}px;transform:${tf(g.x, g.y)};border-radius:${nav ? "18px" : getComputedStyle(a).borderTopLeftRadius}`;
    if (move) s.run = GLIDE.spring(p, from, g, GLIDE.limits(list), v, css);
  }
  const scan = root => { if (root.matches?.(SEL)) sync(root); root.querySelectorAll?.(SEL).forEach(n => sync(n)); };
  const RO = new ResizeObserver(es => es.forEach(e => { if (e.target.isConnected) sync(e.target); else RO.unobserve(e.target); }));
  new MutationObserver(ms => {
    const hit = new Set();
    for (const m of ms) if (m.type === "attributes") { const n = m.target.parentElement; if (n?.matches(SEL)) hit.add(n); }
      else for (const e of m.addedNodes) if (e.nodeType === 1 && !e.classList.contains("gl-drop")) { if (e.parentElement?.matches(SEL)) hit.add(e.parentElement); if (e.matches(SEL)) hit.add(e); if (e.firstElementChild) e.querySelectorAll(SEL).forEach(x => hit.add(x)); }
    hit.forEach(n => sync(n));
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ATTR });

  // окно раскрылось: размеры теперь настоящие, капля встаёт точно
  for (const k of ["transitionend", "animationend"]) document.addEventListener(k, e => { if (e.target.querySelector?.(".gl-sw")) scan(e.target); });

  /* палец */
  let d = null, mute = 0, own = false;
  const start = e => {
    const { n } = d, s = st.get(n), list = items(n), off = list.find(c => !isOn(c));
    const from = GLIDE.where(s.run); s.run?.an?.cancel(); s.live = true; const p = s.p, rad = parseFloat(p.style.borderRadius) || 0;
    n.style.setProperty("--sw-off", getComputedStyle(off || list[0]).color);
    d.list = list; const up = n.matches(NAV), room = up ? 3 : Math.max(0, Math.min(1.5, list[0].offsetLeft - 1, list[0].offsetTop - 1)); d.f = GLIDE.follow(n, list, s.i < 0 ? null : from, e.clientX, e.clientY, up, (g, i, grow) => {
      // под пальцем капля чуть приподнята, но дорожку не перерастает
      const k = room * grow; p.style.width = px(g.w + 2 * k); p.style.height = px(g.h + 2 * k); p.style.transform = tf(g.x - k, g.y - k); p.style.borderRadius = rad + k + "px"; p.style.opacity = "1"; // дуги остаются параллельны краю дорожки
      if (d?.lit !== i) { d.lit = i; light(n, list[i]); }
    });
    try { e.target.setPointerCapture(e.pointerId); } catch {}
  };
  const end = (e, cancel) => {
    const { n, f, list } = d; if (!f) { d = null; return; }
    if (!cancel) f.move(e.clientX, e.clientY); const r = f.stop(), s = st.get(n); d = null; s.live = false; mute = performance.now();
    if (!n.isConnected) return;
    const cur = list.findIndex(isOn), to = cancel ? cur : r.i;
    if (to < 0) { light(n); s.p.style.opacity = "0"; s.i = -1; return; }
    light(n, to === cur ? null : list[to]); sync(n, { ...r, i: to });
    if (to === cur) return;
    // страница соберётся следующим кадром: капля успевает тронуться
    requestAnimationFrame(() => setTimeout(() => { if (!list[to].isConnected) return; own = true; try { list[to].click(); } finally { own = false; } }));
    setTimeout(() => { if (n.isConnected && n.classList.contains("sw-live") && !s.live) sync(n); }, 1500); // выбор не состоялся: капля возвращается
  };
  const stop = () => { if (d) end(null, true); };
  document.addEventListener("pointerdown", e => { mute = 0;
    if (d) { if (e.pointerId !== d.id) stop(); return; } // второй палец: ведение отменяется
    const n = e.button > 0 || !e.isPrimary ? null : e.target.closest?.(".gl-sw.sw-x,.gl-sw.sw-y"); if (n && st.get(n)) d = { n, id: e.pointerId, x: e.clientX, y: e.clientY, f: null, lit: -1 };
  }, true);
  document.addEventListener("pointermove", e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.f) { const dx = Math.abs(e.clientX - d.x), dy = Math.abs(e.clientY - d.y); if (Math.max(dx, dy) < 6) return; if ((d.n.matches(NAV) ? dx >= dy : dy >= dx) || !d.n.isConnected) { d = null; return; } start(e); }
    d.f.move(e.clientX, e.clientY);
  }, true);
  document.addEventListener("pointerup", e => { if (d && e.pointerId === d.id) end(e, false); }, true);
  document.addEventListener("pointercancel", e => { if (d && e.pointerId === d.id) end(e, true); }, true);
  addEventListener("blur", stop); document.addEventListener("visibilitychange", stop);
  LOW.addEventListener("change", () => { stop(); document.querySelectorAll(NAV).forEach(n => sync(n)); });
  document.addEventListener("dragstart", e => { if (e.target.closest?.(".sw-x,.sw-y")) e.preventDefault(); });
  // выбор уже сделан отпусканием: нажатие, которое браузер присылает следом, второй раз его не делает
  document.addEventListener("click", e => { if (!own && e.detail > 0 && performance.now() - mute < 350 && e.target.closest?.(".gl-sw")) { e.preventDefault(); e.stopPropagation(); } }, true);
  return { scan };
})();
/* Стеклянная «капля» под активной вкладкой нижнего меню: переезжает между вкладками, растёт при нажатии, ведётся пальцем */
const tbPill = (() => {
  const MQ = matchMedia("(max-width:899px) and (min-height:501px)");
  let bar, pill, run = null, drag = null, held = null; // held — вкладка, на которой отпустили палец, пока её страница открывается
  const tabs = () => bar ? [...bar.querySelectorAll("a[data-k]")] : [];
  const open = () => bar.querySelector('a[data-k][aria-current="page"]');
  // только сдвиг и растяжение: их ведёт видеокарта, сборка страницы каплю не дёргает
  const css = (g, vx, vy, lim) => { const s = Math.min(1 + vx * .7, (lim.r - lim.x) / g.w), e = g.w * (s - 1) / 2; return { translate: `${Math.min(lim.r - g.w - e, Math.max(lim.x + e, g.x)).toFixed(2)}px 0`, transform: `scaleX(${s.toFixed(4)})` }; };
  // сдвиг отдельно от увеличения (scale в app.css): внутри transform увеличение умножало бы и сдвиг, и капля улетала за край меню
  const put = g => { pill.style.translate = `${g.x.toFixed(2)}px 0`; pill.style.width = g.w.toFixed(2) + "px"; };
  // зелёной горит одна вкладка: та, над которой капля
  const light = a => { bar.classList.toggle("sw-live", !!a); tabs().forEach(t => t.classList.toggle("sw-on", t === a)); };
  const settle = (from, a, v) => { const to = GLIDE.geo(a); run?.an?.cancel(); put(to); run = { to }; if (from && (Math.abs(from.x - to.x) > .5 || v)) run = GLIDE.spring(pill, from, to, GLIDE.limits(tabs()), v, css); };
  const drop = () => { run?.an?.cancel(); run = null; held = null; light(); };
  function sync(animate) {
    if (!bar || drag) return;
    const on = MQ.matches; bar.classList.toggle("has-pill", on);
    if (!on) { drop(); return; }
    const a = open(); held = null; light();
    if (!a) { pill.style.opacity = "0"; run?.an?.cancel(); run = null; return; }
    pill.style.opacity = "1"; const to = GLIDE.geo(a);
    if (run && GLIDE.near(run.to, to)) return; // уже стоит там или едет туда
    settle(animate ? GLIDE.where(run) : null, a);
  }
  function end(e, cancel) {
    const d = drag; if (!d) return; if (!cancel) d.f.move(e.clientX, e.clientY);
    const r = d.f.stop(), now = open(), a = cancel ? now : d.list[r.i]; drag = null; bar.classList.remove("tb-press");
    if (!a) { sync(false); return; }
    settle(r.g, a, r.v);
    if (cancel) { light(); return; }
    bar.dataset.tbNav = "1"; held = a === now ? null : a; light(held);
    const to = a.getAttribute("href").replace(/^#?/, "#");
    if (routeHash() === to) window.scrollTo({ top: 0, behavior: "smooth" });
    else if (to === "#/suras" && KN_PAGER?.alive()) KN_PAGER.go("read");
    else requestAnimationFrame(() => setTimeout(() => { location.hash = to; })); // капля трогается сразу, страница собирается следующим кадром
    if (held) setTimeout(() => { if (held === a) sync(true); }, 1500);
  }
  function init(nav) {
    bar = nav; run = drag = held = null; pill = h("i", { class: "tb-pill", "aria-hidden": "true" }); bar.prepend(pill);
    tabs().forEach(a => a.setAttribute("draggable", "false"));
    bar.addEventListener("dragstart", e => e.preventDefault());
    bar.addEventListener("pointerdown", e => {
      if (!MQ.matches || drag || e.button > 0 || !e.target.closest("a[data-k]")) return;
      const list = tabs(), from = open() || held ? GLIDE.where(run) : null; run?.an?.cancel(); held = null;
      pill.style.setProperty("--sx", 1 + 8 / GLIDE.geo(list[0]).w); // под пальцем капля больше на 4 точки с каждой стороны: у края меню зазор одинаковый сверху, снизу и сбоку
      bar.classList.add("tb-press"); pill.style.opacity = "1";
      drag = { id: e.pointerId, list, lit: -1 };
      drag.f = GLIDE.follow(bar, list, from, e.clientX, e.clientY, false, (g, i) => {
        put(g);
        if (drag && drag.lit !== i) { drag.lit = i; light(list[i]); }
      });
      try { bar.setPointerCapture(e.pointerId); } catch {}
    });
    bar.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) drag.f.move(e.clientX, e.clientY); });
    bar.addEventListener("pointerup", e => { if (e.pointerId === drag?.id) end(e, false); });
    bar.addEventListener("pointercancel", e => { if (e.pointerId === drag?.id) end(e, true); });
    /* клик пальцем уже обработан выше; клавиатура (detail 0) работает как обычно */
    bar.addEventListener("click", e => { if (bar.dataset.tbNav && e.detail > 0 && e.target.closest("a[data-k]")) { e.preventDefault(); } delete bar.dataset.tbNav; }, true);
    requestAnimationFrame(() => sync(false));
  }
  // звонок, шторка, второй палец: капля возвращается к открытой странице
  const stop = () => { if (drag) end(null, true); };
  document.addEventListener("pointerdown", e => { if (drag && e.pointerId !== drag.id) stop(); }, true);
  addEventListener("blur", stop); document.addEventListener("visibilitychange", stop);
  const again = () => { if (!bar) return; stop(); run?.an?.cancel(); run = null; sync(false); };
  MQ.addEventListener("change", again); addEventListener("resize", again);
  return { init, sync };
})();
const subTabs = (items, cur) => h("nav", { class: "subtabs" }, items.map(([href, label, k]) => h("a", { href, "aria-current": k === cur ? "page" : null }, label)));
const learnTabs = cur => subTabs([["#/course", LX("Уроки", "Сабақтар", "Dersler"), "course"], ["#/practice", LX("Повторить", "Қайталау", "Tekrar"), "practice"], ["#/ref", LX("Буквы и правила", "Әріптер мен ережелер", "Harfler ve kurallar"), "ref"]], cur);
const pageHead = (title, sub, extra) => h("header", { class: "phead" }, h("h1", {}, title), sub ? h("p", { class: "muted" }, sub) : null, extra || null);
const backHead = (href, title, sub, extra, exitSection) => {
  const origin = routeOrigin();
  const from = exitSection && origin?.startsWith("#/" + exitSection) ? null : origin;
  const back = h("a", { class: "iconbtn back", href: from || href, "aria-label": T("prev"), html: icon("back"), onclick: e => goBack(e, from) });
  return h("header", { class: "bhead" }, back, h("div", { class: "bh-t" }, h("h1", {}, title), sub ? h("p", { class: "muted small" }, sub) : null), extra || null);
};
const fmtN = n => Number(n || 0).toLocaleString(LX("ru-RU", "kk-KZ", "tr-TR"));

/* ───── всплывающее напоминание о правиле таджвида ───── */
let RTIP = null;
async function ruleTip(k, at) {
  if (RTIP) { const same = RTIP.k === k; tipGo(RTIP.el); RTIP = null; if (same) return; }
  const c = CORE.rules[k]; let r = null; try { r = (await loadTJ()).rules[k]; } catch (e) {}
  if (!at.isConnected) return;
  const el = h("div", { class: "rtip", role: "dialog", style: `--rc:${RC(k)}` },
    h("div", { class: "rtip-h" }, h("i"), h("b", {}, L(c.name)), h("button", { class: "rtip-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("x"), onclick: () => close() })),
    h("p", {}, L(c.short)), r && r.simple ? mdEl(r.simple, "md rtip-d") : null,
    r && r.letters ? h("div", { class: "rtip-l", lang: "ar" }, r.letters.split(" ").map(x => h("span", {}, x))) : null,
    h("a", { href: `#/ref/rule/${k}` }, LX("Правило подробно →", "Ереже толығырақ →", "Kural ayrıntılı →")));
  document.body.append(el);
  const z = uiZ(), b = rectOf(at), W = document.documentElement.clientWidth / z, w = Math.min(320, W - 24);
  el.style.width = w + "px"; el.style.left = Math.max(12, Math.min(W - w - 12, b.left + b.width / 2 - w / 2)) + "px";
  const below = b.bottom + 8 + el.offsetHeight < innerHeight / z - 90;
  el.style.top = (below ? b.bottom + 8 : Math.max(8, b.top - 8 - el.offsetHeight)) + window.scrollY / z + "px";
  requestAnimationFrame(() => el.classList.add("in"));
  const close = () => { tipGo(el); if (RTIP && RTIP.el === el) RTIP = null; document.removeEventListener("pointerdown", out, true); document.removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") close(); };
  const out = e => { if (!el.contains(e.target) && e.target !== at) close(); };
  setTimeout(() => document.addEventListener("pointerdown", out, true), 0); document.addEventListener("keydown", esc);
  RTIP = { k, el };
}
/* ═════════════ счётчик посещений (GoatCounter) ═════════════
   Только на quraniqra.com: в приложении и на копиях молчит. Чужого кода и куки нет, сайт сам шлёт один короткий запрос.
   Уходит название раздела из списка HIT_NAMES, сайт, с которого пришли, и ширина экрана. Остального адреса (номер урока, буква,
   сура, зикр, месяц) счётчик не видит: берём только известные имена разделов. Не отправилось — страница этого не заметит. */
const COUNTER = "quraniqra", HIT_GAP = 18e5; // имя в адресе ….goatcounter.com; пусто — счётчик выключен. Повтор того же раздела раньше чем через полчаса не шлём
const HIT_NAMES = { "": "Главная", course: "Уроки: список", lesson: "Урок", exam: "Экзамен", placement: "Входной тест", certificate: "Сертификат", practice: "Практика", review: "Повторение", mistakes: "Работа над ошибками",
  ref: "Буквы и правила", suras: "Коран: читать", "suras/hifz": "Коран: учить наизусть", sura: "Сура", listen: "Коран: слушать", bookmarks: "Коран: мои аяты",
  namaz: "Намаз", "namaz/how": "Намаз: как совершать", "namaz/wudu": "Намаз: омовение", "namaz/prayers": "Намаз: пять намазов", "namaz/read": "Намаз: что читать", "namaz/after": "Намаз: после намаза", "namaz/witr": "Намаз: витр", "namaz/times": "Намаз: время", "namaz/duas": "Намаз: дуа", "namaz/ramadan": "Намаз: Рамадан",
  zikr: "Зикр", calendar: "Календарь", names: "99 имён", quiz: "Викторина", me: "Профиль", about: "Об Iqra", faq: "Частые вопросы", sources: "Источники", privacy: "Конфиденциальность" };
const HIT_SAME = { reader: "listen", consent: "privacy" };
const HIT = { key: null, sent: null, at: 0, from: true };
const hitKey = (p0 = "", p1 = "") => { const a = HIT_SAME[p0] || p0, has = k => Object.hasOwn(HIT_NAMES, k); return has(a + "/" + p1) ? a + "/" + p1 : has(a) ? a : null; };
// откуда пришли: только имя чужого сайта, без страницы и запроса
const hitFrom = () => { try { const u = new URL(document.referrer); return /^https?:$/.test(u.protocol) && u.hostname !== location.hostname ? u.origin : ""; } catch (e) { return ""; } };
function countHit(key = HIT.key) {
  try {
    HIT.key = key;
    if (!COUNTER || key == null || location.hostname !== "quraniqra.com" || navigator.webdriver || document.visibilityState === "hidden") return;
    if (HIT.sent === key && Date.now() - HIT.at < HIT_GAP) return;
    const q = new URLSearchParams({ p: "/" + key, t: HIT_NAMES[key], s: String(screen.width || ""), rnd: Math.random().toString(36).slice(2, 7) }), r = HIT.from ? hitFrom() : "";
    if (r) q.set("r", r);
    HIT.sent = key; HIT.at = Date.now(); HIT.from = false;
    fetch(`https://${COUNTER}.goatcounter.com/count?${q}`, { mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", keepalive: true }).catch(() => {});
  } catch (e) {}
}
// сайт остался открытым, и к нему вернулись через полчаса и позже: это новое посещение
document.addEventListener("visibilitychange", () => { if (HIT.key != null) countHit(); });

/* ═════════════ маршрутизация ═════════════ */
let ROUTE_HASH = null;
const routeHash = () => location.hash || "#/";
// MORE_FROM — страница, с которой ушли по ссылке из меню «Ещё»: «назад» вернёт на неё и снова откроет меню.
// SCROLLS — где была прокрутка у каждой записи истории: «назад» возвращает на то же место страницы.
let MORE_FROM = null, ROUTE_ENTRY = null, NAV_ID = 0;
const SCROLLS = {};
function rememberRouteOrigin() {
  const hash = routeHash(), state = history.state || {};
  if (ROUTE_ENTRY) SCROLLS[ROUTE_ENTRY.id] = window.scrollY;
  const leaving = ROUTE_ENTRY;
  const back = state.iqraNav?.hash === hash;
  if (!back) history.replaceState({ ...state, iqraNav: { hash, from: ROUTE_HASH, more: !!(MORE_FROM && MORE_FROM === ROUTE_HASH), id: Date.now().toString(36) + "-" + (++NAV_ID) } }, "");
  MORE_FROM = null;
  ROUTE_HASH = hash;
  ROUTE_ENTRY = history.state.iqraNav;
  // вернулись на прошлую запись: если ушли с неё через меню «Ещё», открываем меню снова; прокрутку возвращаем
  return { back, from: ROUTE_ENTRY.from, reopenMore: back && !!leaving?.more && leaving.from === hash && leaving.id !== ROUTE_ENTRY.id, y: back ? SCROLLS[ROUTE_ENTRY.id] : null };
}
function routeOrigin() {
  const entry = history.state?.iqraNav;
  return entry?.hash === routeHash() && /^#\//.test(entry.from || "") && entry.from !== entry.hash ? entry.from : null;
}
function replaceRouteHash(hash) {
  const from = routeOrigin(), cur = history.state?.iqraNav || {};
  history.replaceState({ ...(history.state || {}), iqraNav: { hash, from, more: !!cur.more, id: cur.id } }, "", hash);
  ROUTE_HASH = hash;
}
/* ───── картинки без опоздания ─────
   Картинки сайта загружаются и расшифровываются заранее (warmPics); готовые адреса лежат в PICOK. Экран, у которого всё
   готово, показывается в том же кадре, без ожидания. Если чего-то видимого ещё нет, ждём недолго (cap), пока на месте
   остаётся прошлый экран. Расшифрованные картинки держим в PICMEM, чтобы браузер не выбросил их из памяти. */
const PICMEM = new Map(), PICOK = new Set();
const picURL = u => new URL(u, location.href).href;
function picDecode(url) {
  const u = picURL(url); let p = PICMEM.get(u);
  if (!p) { const im = new Image(); if (!u.startsWith(location.origin)) im.referrerPolicy = "no-referrer"; im.src = u; p = im.decode().then(() => { PICOK.add(u); }, () => { PICMEM.delete(u); }); p.im = im; PICMEM.set(u, p); }
  return p;
}
// картинки из стилей (фон, рамка, маска): список «селектор → адреса» собираем один раз
let CSSPICS = null;
function cssPics() {
  if (CSSPICS) return CSSPICS;
  const out = [];
  const walk = (rules, base) => { for (const r of rules) {
    if (!r.selectorText) { if (r.cssRules) walk(r.cssRules, base); continue; }
    const t = r.cssText; if (!t.includes("url(")) continue;
    const urls = [...t.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1]).filter(u => !u.startsWith("data:") && /\.(webp|png|jpe?g|svg)/.test(u)).map(u => new URL(u, base).href);
    if (urls.length) out.push([r.selectorText.replace(/::?(before|after)\b/g, "") || "*", urls]);
  } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules, sh.href || location.href); } catch (e) {} }
  return (CSSPICS = out);
}
const imgURL = im => im.currentSrc || im.closest("picture")?.querySelector("source[type='image/webp']")?.srcset || im.src;
// чего ещё не хватает экрану: [адрес, элемент]
function picsMissing(root) {
  const out = [];
  root.querySelectorAll("img").forEach(im => { if (im.complete && im.naturalWidth) return; const u = imgURL(im); if (u && !u.startsWith("data:") && !u.startsWith("blob:") && !PICOK.has(picURL(u))) out.push([u, im]); });
  root.querySelectorAll("image").forEach(im => { const u = im.href && im.href.baseVal; if (u && !u.startsWith("data:") && !PICOK.has(picURL(u))) out.push([u, im]); });
  for (const [sel, urls] of cssPics()) if (urls.some(u => !PICOK.has(u))) { let el = null; try { el = root.matches(sel) ? root : root.querySelector(sel); } catch (e) {} if (el) urls.forEach(u => { if (!PICOK.has(u)) out.push([u, el]); }); }
  return out;
}
// null — всё готово, показывать можно сразу; иначе обещание: видимые картинки готовы или вышло время
function picsReady(root, cap = 350) {
  if (!root || !root.querySelectorAll) return null;
  const miss = picsMissing(root); if (!miss.length) return null;
  const H = innerHeight, W = innerWidth, near = [];
  for (const [u, el] of miss) { const r = el.getBoundingClientRect(), p = picDecode(u); if (r.width && r.top < H && r.bottom > 0 && r.left < W && r.right > 0) near.push(p); }
  return near.length ? Promise.race([Promise.all(near), new Promise(r => setTimeout(r, cap))]) : null;
}
// заменить содержимое target на nodes, когда их картинки готовы: если готовы уже сейчас — сразу; иначе собираем во
// временном невидимом двойнике target (те же классы и место в разметке — значит, те же стили), ждём, потом переносим
async function swapIn(target, ...nodes) {
  const kids = nodes.flat().filter(c => c != null && c !== false);
  // экран ещё собирается (не на странице) — его картинки дождётся сам переход между экранами
  if (!target.isConnected || target.closest("main.v-next")) { target.replaceChildren(...kids); return; }
  const hold = target.cloneNode(false); hold.removeAttribute("id"); hold.classList.add("pic-hold"); hold.setAttribute("aria-hidden", "true");
  hold.style.width = rectOf(target).width + "px";
  hold.append(...kids); target.after(hold);
  const wait = picsReady(hold, 500); if (wait) await wait;
  target.replaceChildren(...hold.childNodes); hold.remove();
}
let ROUTE_SEQ = 0;
const ROUTE_CLEANUPS = [];
const onRouteLeave = cleanup => ROUTE_CLEANUPS.push(cleanup);
const routeDelay = (fn, ms) => {
  const seq = ROUTE_SEQ;
  const timer = setTimeout(() => { if (seq === ROUTE_SEQ) fn(); }, ms);
  onRouteLeave(() => clearTimeout(timer));
  return timer;
};
// куда прокрутить новый экран, когда он покажется (по умолчанию — наверх)
let ROUTE_Y = null;
const routeScroll = y => { ROUTE_Y = y; };
function skelWait(view) {
  const sk = skelView(); if (!sk) return;
  const wait = h("main", { class: "v-old sk-wait", "aria-busy": "true" }, sk);
  document.body.dataset.page = routeHash().replace(/^#\/?/, "").split(/[/?#]/)[0] || "home";
  document.querySelectorAll("main.v-old").forEach(el => el.remove());
  view.before(wait); document.documentElement.classList.remove("route-wait");
  syncTopBack(wait); window.scrollTo(0, 0); SK.start();
}
async function route() {
  BACK_FROM = null;
  const nav = rememberRouteOrigin();
  if (KN_PAGER && KN_PAGER.route(nav)) return; // вкладки «Корана» переключаются на месте, без новой сборки
  const seq = ++ROUTE_SEQ;
  ROUTE_CLEANUPS.splice(0).forEach(cleanup => cleanup());
  document.querySelectorAll(".wbw-tip").forEach(el => el.remove());
  if (ASK_DISMISS) ASK_DISMISS();
  if (RTIP) { RTIP.el.remove(); RTIP = null; }
  stopAudio(); onListenChange = null;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const previous = $("#view"), view = previous.cloneNode(false), box = rectOf(previous);
  // новый экран собирается невидимым поверх того же места; старый виден и не сдвигается, пока новый не готов
  view.removeAttribute("style"); view.removeAttribute("aria-busy"); view.classList.remove("v-next", "v-old", ...[...view.classList].filter(c => c.startsWith("kn-"))); // kn-… — оформление раздела «Коран», на другой экран не переходит
  previous.removeAttribute("id"); previous.classList.add("v-old");
  view.classList.add("v-next"); view.inert = true;
  view.style.left = box.left + "px"; view.style.width = box.width + "px";
  previous.after(view);
  // данные едут по сети: тонкая бегущая полоска под шапкой, чтобы было видно, что нажатие принято
  const root = document.documentElement, slow = setTimeout(() => { if (seq === ROUTE_SEQ) root.classList.add("route-wait"); }, 150);
  onRouteLeave(() => clearTimeout(slow));
  // ждём дольше 0,4 с — вместо старого экрана встаёт скелет нового; быстрые переходы его не видят
  // (пока открыт вопрос «Точно хотите перейти?», ждём ответа: за ним остаётся старый экран)
  const late = () => { if (seq !== ROUTE_SEQ) return; if (ASK_DISMISS) slower = setTimeout(late, 400); else skelWait(view); };
  let slower = setTimeout(late, 400);
  onRouteLeave(() => clearTimeout(slower));
  let p0 = "", hit = null;
  try {
  const parts = (location.hash.replace(/^#\/?/, "").split("#")[0].split("?")[0] || "").split("/").map(decodeURIComponent); // «#/course#m1» → course
  const [, p1, p2] = parts; p0 = parts[0]; hit = hitKey(p0, p1);
  view.innerHTML = "";
    if (!p0) { markNav("today"); await pageHome(view); }
    else if (p0 === "course") { markNav("learn"); pageCourse(view); }
    else if (p0 === "lesson") { markNav("learn"); await pageLesson(view, +p1, p2); }
    else if (p0 === "ref") { markNav("learn"); await pageRef(view, p1, p2); }
    else if (p0 === "suras") { markNav("suras"); pageKoran(view, p1); }
    else if (p0 === "sura") { markNav("suras"); await pageSura(view, +p1, p2 === "hifz", /^\d+$/.test(p2 || "") ? +p2 : 0); }
    else if (p0 === "listen") { markNav("suras"); pageKoran(view, "listen"); }
    else if (p0 === "reader") { markNav("suras"); READERS.some(r => r.id === p1) ? pageKoran(view, "listen", p1) : notFound(view); }
    else if (p0 === "namaz") { markNav("namaz"); await pageNamaz(view, p1); namazWarm(); }
    else if (p0 === "tasbih") { location.replace("#/zikr"); return; }
    else if (p0 === "zikr") { markNav("namaz"); await pageZikr(view, p1, p2); }
    else if (p0 === "bookmarks") { markNav("suras"); pageKoran(view, "mine"); }
    else if (p0 === "certificate") { markNav("learn"); pageCourseCert(view); }
    else if (p0 === "exam") { markNav("learn"); pageExam(view, +p1); }
    else if (p0 === "mistakes") { markNav("learn"); await pageMistakes(view, p1, p2); }
    else if (p0 === "review") { markNav("learn"); await pageReview(view); }
    else if (p0 === "placement") { markNav("learn"); pagePlacement(view); }
    else if (p0 === "practice") { markNav("learn"); p1 ? pageTrainer(view, p1) : pagePractice(view); }
    else if (p0 === "about") { markNav(""); pageAbout(view); }
    else if (p0 === "privacy") { markNav(""); pagePrivacy(view); }
    else if (p0 === "consent") { markNav(""); pagePrivacy(view); } // страницы согласия больше нет, старая ссылка ведёт сюда
    else if (p0 === "faq") { markNav(""); pageFAQ(view); }
    else if (p0 === "sources") { markNav(""); pageSources(view, p1); }
    else if (p0 === "perenos") { markNav("me"); await pageMove(view, p1 || "net"); }
    else if (p0 === "me") { markNav("me"); pageMe(view); }
    else if (p0 === "calendar") { markNav(""); await pageCalendar(view, p1, p2); }
    else if (p0 === "names") { markNav(""); await pageNames(view); }
    else if (p0 === "quiz") { markNav(""); await pageQuiz(view, p1); }
    else notFound(view);
  } catch (e) {
    console.error(e);
    if (e && e.net) { view.replaceChildren(loadFail(LX("Не удалось загрузить. Проверьте интернет.", "Жүктеу мүмкін болмады. Интернетті тексеріңіз.", "Yüklenemedi. İnterneti kontrol edin."))); }
    else notFound(view);
  }
  if (seq === ROUTE_SEQ) clearTimeout(slower); // данные приехали, осталось мгновение на картинки
  const wait = seq === ROUTE_SEQ ? picsReady(view) : null; if (wait) await wait;
  if (seq !== ROUTE_SEQ) return; // пока ждали, открыли другой экран: он сам уберёт этот
  // показ одним движением, в одном кадре: старый экран, прокрутка, шапка
  clearTimeout(slow); root.classList?.remove("route-wait");
  if (SK) SK.done();
  document.body.dataset.page = p0 || "home";
  document.querySelectorAll("main.v-old").forEach(el => el.remove());
  view.classList.remove("v-next"); view.removeAttribute("style"); view.inert = false; glDrop.scan(view);
  syncTopBack(view);
  window.scrollTo(0, nav.y > 0 ? nav.y : ROUTE_Y || 0); ROUTE_Y = null; NECK?.reset();
  view.focus({ preventScroll: true });
  if (document.documentElement.classList.contains("mv-veil")) requestAnimationFrame(() => setTimeout(() => moveVeil(false), 60));
  if (p0 !== "perenos") moveStrip();
  if (!p0 && SK) skRemember();
  if (nav.reopenMore) openMore(true);
  countHit(hit);
  setTimeout(() => { if (seq === ROUTE_SEQ) maybeInstallStrip(); }, 1200);
}
function notFound(v) {
  v.append(lostCard(LX("Такой страницы нет", "Мұндай бет жоқ", "Böyle bir sayfa yok"), LX("Возможно, ссылка устарела. Вот куда можно пойти дальше.", "Сілтеме ескірген болуы мүмкін. Әрі қарай мына жерге өтуге болады.", "Bağlantı eskimiş olabilir. Buradan devam edebilirsiniz."),
    [h("a", { class: "btn", href: "#/" }, T("toHome")), h("a", { class: "btn ghost", href: "#/course" }, LX("К урокам", "Сабақтарға", "Derslere"))]));
}

/* ═════════════ главная ═════════════ */
// аят дня: 100 аятов — известные и менее известные, короткие и сильные.
// У каждого свой порядок (личное зерно), в течение дня аят один; повтор — только после всех ста.
const AYAH_DAY = [[1, 2], [1, 5], [2, 152], [2, 153], [2, 155], [2, 156], [2, 186], [2, 201], [2, 216], [2, 245], [3, 8], [3, 31], [3, 92], [3, 102],
  [3, 134], [3, 139], [3, 173], [3, 185], [3, 190], [3, 200], [4, 28], [6, 162], [7, 23], [7, 55], [7, 56], [7, 199], [8, 46], [9, 51],
  [9, 129], [10, 62], [11, 115], [12, 87], [13, 28], [14, 7], [14, 41], [15, 9], [15, 49], [16, 18], [16, 97], [16, 128], [17, 24], [17, 80],
  [17, 82], [18, 10], [18, 46], [20, 14], [20, 25], [20, 26], [20, 46], [20, 114], [21, 35], [21, 83], [21, 87], [21, 107], [23, 118], [25, 63],
  [25, 74], [28, 24], [29, 2], [29, 69], [30, 21], [31, 17], [33, 41], [33, 56], [39, 53], [40, 60], [41, 34], [47, 7], [49, 10], [49, 13],
  [50, 16], [51, 56], [53, 39], [55, 13], [55, 26], [55, 27], [55, 60], [59, 18], [64, 11], [65, 3], [67, 2], [87, 14], [89, 27], [89, 28],
  [93, 3], [93, 5], [93, 7], [94, 5], [94, 6], [94, 8], [96, 1], [99, 7], [99, 8], [103, 2], [108, 1], [110, 3], [112, 1], [112, 4],
  [113, 1], [114, 1]];
const AOD_DAY = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
function ayahDayRef(day = AOD_DAY()) {
  if (!S.aodSeed) { S.aodSeed = 1 + Math.floor(Math.random() * 2147483646); save(); }
  const N = AYAH_DAY.length, round = Math.floor(day / N);
  let x = (Math.imul(S.aodSeed, 2654435761) ^ Math.imul(round + 1, 2246822519)) >>> 0 || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const idx = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return AYAH_DAY[idx[day % N]];
}
function nextLessonN() {
  for (const l of COURSE.lessons) if (l.n >= (S.placeFrom || 1) && l.ready && !(S.lessons[l.n] && S.lessons[l.n].done)) return l.n;
  return 1;
}
const firstAr = o => { const m = String(L(o)).match(AR_RUN); return m ? m[0] : ""; };
const heroGlyph = les => { const g = firstAr(les.title); return g && g.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, "").length <= 3 ? g : "ا"; };
let AOD = null;
const loadAOD = () => AOD || (AOD = fetchJSON("data/aod.json").catch(e => { AOD = null; throw e; }));
// компьютер: аят дня сам подбирает размер букв под высоту левой колонки, чтобы длинный аят не растягивал плитки и «Мой путь»
const AOD_WIDE = "(min-width:900px) and (min-height:501px)";
const aodRO = typeof ResizeObserver === "function" ? new ResizeObserver(es => es.forEach(e => fitAod(e.target))) : null;
function fitAod(box, force) {
  const grid = box.closest && box.closest(".home-grid"), l = grid && grid.querySelector(".hg-l"), r = grid && grid.querySelector(".hg-r");
  if (!l || !r || !box.isConnected || !box.offsetWidth) return;
  const size = () => box.offsetWidth + "x" + box.offsetHeight;
  if (!force && box.fitted === size()) return;
  ["--af", "--al", "--at"].forEach(k => box.style.removeProperty(k));
  if (matchMedia(AOD_WIDE).matches) {
    const arz = S.arz || 1, max = Math.round(parseFloat(getComputedStyle(box.querySelector(".aod-ar")).fontSize) / arz);
    const min = Math.max(23 * Math.min(1, 1.15 / arz), 21 / arz); // при крупном арабском шрифте мельчаем чуть сильнее, но не меньше 21px на экране
    const over = () => r.offsetHeight > l.offsetHeight;
    grid.style.alignItems = "start";
    for (let f = max - 1; over() && f >= min; f--) {
      box.style.setProperty("--af", f + "px");
      box.style.setProperty("--al", f < 30 ? "2.2" : "2.4");
      box.style.setProperty("--at", Math.max(15, Math.min(17, Math.round(f * .35 + 4.6))) + "px");
    }
    grid.style.alignItems = "";
  }
  box.fitted = size();
}
function ayahOfDay() {
  const ru = S.lang === "ru";
  const [as, aa] = ayahDayRef();
  const box = h("section", { class: "aod", "aria-label": LX("Аят дня", "Күн аяты", "Günün ayeti") });
  const play = h("button", { class: "aod-play", type: "button", "aria-label": T("play"), html: icon("play") });
  play.onclick = () => playURL(ayahURL(as, aa), box);
  box.append(h("div", { class: "aod-h", html: `${icon("star")}<b>${esc(LX("Аят дня", "Күн аяты", "Günün ayeti"))}</b>` }, play));
  const arEl = h("div", { class: "aod-ar", lang: "ar" }, skLine("78%")), tlEl = h("p", { class: "aod-tl" }, skLine("64%"));
  box.append(arEl, tlEl, h("a", { class: "aod-src", href: `#/sura/${as}/${aa}` }, ayahRef(as, aa)));
  // текст 100 аятов дня лежит в маленьком файле data/aod.json — не качаем ради одного аята всю суру (до 400 КБ)
  const showAr = t => { const w = t.trim().split(" "), last = w.pop(); // номер аята держится за последнее слово и не остаётся один на строке
    arEl.innerHTML = `${esc(w.join(" "))} <span class="aod-end">${esc(last)} ${ayahMark(aa)}</span>`; fitAod(box, true); };
  loadAOD().then(m => { const t = m[as + ":" + aa]; if (!t) throw 0; showAr(t); })
    .catch(() => loadSura(as).then(d => showAr(d.ayat[aa - 1].sp.map(x => x[0]).join(""))))
    .catch(() => { arEl.replaceChildren(skErr()); });
  loadTl(as).then(t => { tlEl.textContent = t[aa - 1] || ""; }).catch(() => { tlEl.textContent = ""; }).then(() => fitAod(box, true));
  if (aodRO) aodRO.observe(box);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitAod(box, true));
  return box;
}
function nextPrayerTile() {
  const ru = S.lang === "ru";
  const a = h("a", { class: "tile", href: "#/namaz/times", html: `<span class="t-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><b>${esc(LX("Время намазов", "Намаз уақыты", "Namaz vakitleri"))}</b><small>${esc(S.city ? cityT(S.city) : (LX("Выберите город", "Қаланы таңдаңыз", "Şehir seçin")))}</small>` });
  if (S.city) nextPrayer(S.city).then(n => { a.querySelector("b").innerHTML = `${esc(ptName(n.k))} <span class="num">${esc(n.at)}</span>`; a.querySelector("small").textContent = fmtLeft(n.left); }).catch(() => {});
  return a;
}
function homeLearningState() {
  const total = COURSE.lessons.length;
  const completed = COURSE.lessons.filter(l => S.lessons[l.n]?.done).length;
  const allDone = completed === total;
  const n = allDone ? COURSE.lessons[total - 1].n : nextLessonN();
  const module = moduleOf(n);
  const moduleTotal = module.to - module.from + 1;
  const moduleDone = COURSE.lessons.filter(l => l.n >= module.from && l.n <= module.to && S.lessons[l.n]?.done).length;
  const completedToday = COURSE.lessons.filter(l => S.lessons[l.n]?.done && S.lessons[l.n].at === today()).length;
  const points = Math.max(0, Number(S.days[today()]) || 0);
  const goal = Number(S.goal) > 0 ? Number(S.goal) : 30;
  return { total, completed, allDone, n, module, moduleTotal, moduleDone, completedToday, points, goal,
    percent: Math.round(completed / total * 100), dailyPercent: Math.min(100, Math.round(points / goal * 100)),
    started: completed > 0 || (S.placeFrom || 1) > 1 || Object.keys(S.ex || {}).length > 0 };
}
/* Shared, labelled groups: one action per card, details for secondary controls. */
function menuCard(href, ic, title, text, label) {
  return h("a", { class: "menu-card", href }, h("span", { class: "menu-card-icon" + (CI[ic] ? " ci" : ""), "aria-hidden": "true", html: cic(ic) }),
    h("span", { class: "menu-card-copy" }, h("b", {}, title), text ? h("small", {}, text) : null,
      label ? h("span", { class: "menu-card-label" }, label) : null), h("span", { class: "menu-card-arrow", "aria-hidden": "true", html: icon("chev") }));
}
function menuGroup(title, text, ...children) {
  return h("section", { class: "menu-group" }, h("header", { class: "menu-group-head" }, h("h2", {}, title), text ? h("p", { class: "muted small" }, text) : null), ...children);
}
function menuFold(ic, title, text, body, open = false) {
  return h("details", { class: "menu-fold", open: open ? "" : null },
    h("summary", {}, h("span", { class: "menu-fold-icon" + (MN_PIC[ic] ? " ci mf-pic" : CI[ic] ? " ci" : ""), "aria-hidden": "true", html: MN_PIC[ic] ? mic(ic) : CI[ic] ? cic(ic) : icon(ic) }), h("span", {}, h("b", {}, title), text ? h("small", {}, text) : null), h("span", { class: "menu-fold-arrow", "aria-hidden": "true", html: icon("chev") })),
    h("div", { class: "menu-fold-body" }, body));
}
// буквы-рисунки из шрифта: рамка урока не зависит от того, как браузер ставит арабский текст
let GLYPHS = null, GLYPH_D = null;
const loadGlyphs = () => GLYPHS || (GLYPHS = fetchJSON("data/glyphs.json").then(g => (GLYPH_D = g)).catch(e => { GLYPHS = null; throw e; }));
// один размер шрифта для всех букв; широкие и длинные ужимаются, совсем мелкие (ء ه د) чуть крупнее
function glyphSVG(g, fill = .68, boost = 1.2) {
  const [x0, y0, x1, y1, d] = g, side = Math.max(Math.max(x1 - x0, y1 - y0) / fill, 1130 / fill / boost);
  const cx = (x0 + x1) / 2, cy = -(y0 + y1) / 2;
  return `<svg viewBox="${Math.round(cx - side / 2)} ${Math.round(cy - side / 2)} ${Math.round(side)} ${Math.round(side)}" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="${d}"/></svg>`;
}
const glyphInline = g => { const [x0, y0, x1, y1, d] = g, p = 40; return `<svg class="glyph-inline" viewBox="${x0 - p} ${-y1 - p} ${x1 - x0 + 2 * p} ${y1 - y0 + 2 * p}" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="${d}"/></svg>`; };
// заполнить элемент буквой: сразу текстом, затем — рисунком, когда контуры загружены
function paintGlyph(el, ch, inline) {
  const put = G => { const g = G && G[ch]; if (g) { el.innerHTML = inline ? glyphInline(g) : glyphSVG(g); el.classList.add("is-svg"); } };
  if (GLYPH_D) return put(GLYPH_D);
  el.textContent = ch; loadGlyphs().then(put).catch(() => {});
}
// заголовок урока: арабская буква после слова — рисунком в размер строки
function lessonTitleEl(tag, text) {
  const el = h(tag, {}), m = String(text).match(new RegExp(AR_RUN.source, "u"));
  if (!m || m[0].replace(/[ً-ٰٟۖ-ۭ\s]/g, "").length !== 1) { el.textContent = text; return el; }
  const at = m.index, ar = h("span", { class: "title-glyph", lang: "ar", role: "img", "aria-label": m[0] });
  el.append(text.slice(0, at), ar, text.slice(at + m[0].length));
  paintGlyph(ar, m[0].trim(), true);
  return el;
}
// плитка Рамадана: рядом со следующим намазом, той же высоты
function ramadanInfo() {
  const R = ramadanDays(); if (!R.length) return "";
  const t = new Date(); t.setHours(12, 0, 0, 0);
  const i = R.findIndex(([d]) => ymd(d) === ymd(t));
  if (i >= 0) return LX(`день ${i + 1}`, `${i + 1}-күн`, `${i + 1}. gün`);
  const n = Math.round((R[0][0] - t) / 864e5);
  return LX(`через ${n} ${plRu(n, "день", "дня", "дней")}`, `${n} күннен кейін`, `${n} gün sonra`);
}
function ramadanTile() {
  const sub = ramadanInfo();
  return h("a", { class: "ram-tile", href: "#/namaz/ramadan", "aria-label": LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi") + (sub ? " · " + sub : "") },
    h("span", { class: "ram-ic has-pic", "aria-hidden": "true", html: pic("ic-ramadan", "moon") }), h("b", {}, LX("Рамадан", "Рамазан", "Ramazan")), sub ? h("small", {}, sub) : null);
}
const prayerRow = () => h("div", { class: "np-row" }, nextPrayerCard("np-narrow"), ramadanTile());
// что пора повторить: кнопка «Повторить» в карточке урока на компьютере; на телефоне и планшете это есть в «Профиле» и «Практике»
function reviewInfo() {
  const due = rvDue().length, miss = mistakeEntries(S).length;
  return miss ? { href: "#/mistakes", n: miss } : due ? { href: "#/review", n: due } : null;
}
function homeQuick() {
  const ls = S.last && suraBy(S.last.s);
  const zt = S.tsb && S.tsb.day === today() ? Object.values(S.tsb.d || {}).reduce((a, b) => a + (+b || 0), 0) : 0;
  const due = rvDue().length + mistakeEntries(S).length;
  const HQ_PIC = { stand: "ic-koran", mat: "ic-namaz", beads: "ic-zikr", target: "ic-praktika" };
  const tile = (href, ic, t, sub, cls = "") => h("a", { class: "hq " + cls, href }, h("span", { class: "hq-ic has-pic", "aria-hidden": "true", html: pic(HQ_PIC[ic], ic) }), h("span", { class: "hq-t" }, h("b", {}, t), h("small", {}, sub)));
  const nz = tile("#/namaz", "mat", T("namaz"), LX("Как совершать", "Қалай оқылады", "Nasıl kılınır"), "hq-namaz");
  if (S.city) { const np = () => nextPrayer(S.city).then(n => { nz.querySelector("small").textContent = `${ptName(n.k)} ${n.at}`; }).catch(() => {}); np(); pwLive(() => nz.isConnected, np); }
  return h("nav", { class: "home-quick", "aria-label": T("menu") },
    tile("#/suras", "stand", LX("Коран", "Құран", "Kur'an"), ls ? ayahRef(ls.n, S.last.a) : LX("114 сур", "114 сүре", "114 sure"), ls ? "hq-ref" : ""),
    nz,
    tile("#/zikr", "beads", LX("Зикр", "Зікір", "Zikir"), zt ? LX(`Сегодня ${fmtN(zt)}`, `Бүгін ${fmtN(zt)}`, `Bugün ${fmtN(zt)}`) : LX("52 зикра", "52 зікір", "52 zikir")),
    tile("#/practice", "target", LX("Практика", "Жаттығу", "Alıştırma"), due ? LX(`Повторить: ${due}`, `Қайталау: ${due}`, `Tekrar: ${due}`) : LX("9 тренажёров", "9 жаттығу", "9 alıştırma")));
}
function homePath(d) {
  const mods = COURSE.modules.map(m => {
    const tot = m.to - m.from + 1, done = COURSE.lessons.filter(l => l.n >= m.from && l.n <= m.to && S.lessons[l.n]?.done).length;
    return h("a", { class: "hp-m" + (d.module?.id === m.id ? " current" : ""), href: `#/course#m${m.id}` }, h("b", {}, L(m.title)),
      h("span", { class: "hp-bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.round(done / tot * 100)}%` })), h("small", { class: "num" }, `${done}/${tot}`));
  });
  return h("section", { class: "home-path", "aria-label": LX("Мой путь", "Менің жолым", "Yolculuğum") },
    h("div", { class: "hp-head" }, h("h2", {}, LX("Мой путь", "Менің жолым", "Yolculuğum")), h("a", { href: "#/course" }, LX("Карта курса", "Курс картасы", "Kurs haritası"))),
    h("progress", { class: "study-meter", max: d.total, value: d.completed, "aria-label": LX("Пройдено уроков", "Аяқталған сабақтар", "Tamamlanan dersler") }),
    h("p", { class: "hp-sum" }, h("span", {}, LX(`${d.completed} из ${d.total} уроков`, `${d.total} сабақтан ${d.completed}`, `${d.total} dersten ${d.completed}`)),
      h("a", { href: "#/me", class: "hp-today", html: icon("flame") + `<span>${esc(LX("Сегодня", "Бүгін", "Bugün"))}</span><b class="num">${d.points} / ${d.goal}</b>` })),
    h("div", { class: "hp-mods" }, mods));
}
const HOME_PIC = "img/koran/kr-glavnaya-2.webp"; // лёгкий фон карточки урока
// две кнопки в карточке урока всегда в один ряд: не помещаются — по шагам уже отступы, затем без значков, затем мельче буквы
const heroRO = typeof ResizeObserver === "function" ? new ResizeObserver(es => es.forEach(e => fitHeroRow(e.target))) : null;
function fitHeroRow(row) {
  if (!row.isConnected || !row.clientWidth) return;
  const over = () => row.scrollWidth > row.clientWidth + 1;
  row.style.removeProperty("--hf"); delete row.dataset.fit;
  for (let i = 1; i <= 3 && over(); i++) row.dataset.fit = i;
  // при крупном тексте в настройках телефона 13px на экране больше 13: останавливаемся по тому, что видно
  for (let f = 12.5; f >= 5 && over() && parseFloat(getComputedStyle(row.firstChild).fontSize) > 10.5; f -= .5) row.style.setProperty("--hf", f + "px");
}
function fitHero(row) {
  if (heroRO) { heroRO.observe(row); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitHeroRow(row)); }
  return row;
}
async function pageHome(v) {
  const d = homeLearningState(), lesson = COURSE.lessons[d.n - 1], rev = reviewInfo();
  v.append(h("header", { class: "home-head" }, h("span", { class: "atelier-kicker" }, "IQRA · " + LX("учиться каждый день", "күн сайын үйрену", "her gün öğren")),
    h("h1", {}, LX("Ассаляму алейкум", "Ассаламу ғалейкум", "Esselâmü aleyküm"))));
  moveSay();
  const glyph = h("span", { class: "lesson-glyph", lang: "ar", "aria-hidden": "true" });
  paintGlyph(glyph, heroGlyph(lesson));
  // курс пройден: вторая кнопка ведёт в Коран, на место, где остановились; карточки для повторения ждут в «Практике»
  const second = d.allDone ? { href: S.last && suraBy(S.last.s) ? `#/sura/${S.last.s}/${S.last.a}` : "#/suras", ic: "quran", t: LX("Читать Коран", "Құран оқу", "Kur'an oku") }
    : rev && { href: rev.href, ic: "check", t: LX(`Повторить · ${rev.n}`, `Қайталау · ${rev.n}`, `Tekrar · ${rev.n}`) };
  const start = h("a", { class: "hh-start", href: d.allDone ? "#/practice" : `#/lesson/${d.n}`, html: icon("play") + esc(d.allDone ? LX("Повторить", "Қайталау", "Tekrar et") : d.started ? LX("Продолжить", "Жалғастыру", "Devam et") : LX("Начать учиться", "Үйренуді бастау", "Öğrenmeye başla")) });
  const hero = h("section", { class: "home-hero art" + (d.allDone ? " has-rev done" : rev ? " has-rev" + (start.textContent.length + String(rev.n).length > 12 ? " tight" : "") : ""), html: `<span class="hh-bg" aria-hidden="true"><img src="${HOME_PIC}" alt="" width="1536" height="1024" decoding="sync"></span>` },
    h("div", { class: "hh-copy" },
      h("span", { class: "hh-eyebrow" }, d.allDone ? LX("Курс пройден", "Курс аяқталды", "Kurs tamamlandı") : (d.started ? LX("Продолжить", "Жалғастыру", "Devam") : LX("Первый шаг", "Алғашқы қадам", "İlk adım")) + " · " + LX(`урок ${d.n} из ${d.total}`, `${d.n}/${d.total} сабақ`, `ders ${d.n} / ${d.total}`)),
      d.allDone ? h("h2", {}, LX("Сохраним навык чтения", "Оқу дағдысын сақтайық", "Okuma becerini koru")) : lessonTitleEl("h2", L(lesson.title)),
      h("p", {}, d.allDone ? LX("Повторяйте знакомые буквы, слова и правила.", "Таныс әріптерді, сөздер мен ережелерді қайталаңыз.", "Bildiğiniz harfleri, kelimeleri ve kuralları tekrarlayın.") : LX("Посмотрите объяснение, послушайте и повторите сами.", "Түсіндірмені қараңыз, тыңдаңыз және өзіңіз қайталаңыз.", "Açıklamaya bakın, dinleyin ve kendiniz tekrarlayın.")),
      h("span", { class: "hero-bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.max(2, d.percent)}%` })),
      fitHero(h("div", { class: "hero-actions" }, start, second ? h("a", { class: "hero-rev", href: second.href, html: icon(second.ic) + esc(second.t) }) : null))),
    glyph);
  // слева — учёба, справа — «сегодня»; на телефоне колонки раскрываются в один поток
  v.append(h("div", { class: "home-grid" },
    h("div", { class: "hg-l" }, h("div", { class: "hg-hero" }, hero), h("div", { class: "hg-quick" }, homeQuick()), h("div", { class: "hg-path" }, homePath(d))),
    h("div", { class: "hg-r" }, h("div", { class: "hg-np" }, prayerRow()), h("div", { class: "hg-ayah" }, ayahOfDay()))));
}

/* ═════════════ карта курса ═════════════ */
// уроки теперь есть на всех трёх языках — предупреждение о языке больше не нужно
function lessonLanguageNotice() { return null; }
function pageCourse(v) {
  const languageNote = lessonLanguageNotice(); if (languageNote) v.append(languageNote);
  v.append(h("div", { class: "read" }, pageHead(LX("Учиться читать", "Оқуды үйрену", "Okumayı öğren"), LX("Проходите уроки по порядку, один за другим.", "Сабақтарды ретімен, бірінен соң бірін өтіңіз.", "Dersleri sırayla, birbiri ardına ilerleyin."), learnTabs("course"))));
  const cur = nextLessonN();
  const next = COURSE.lessons[cur - 1];
  v.append(menuCard(`#/lesson/${cur}`, "play", LX("Начать урок", "Сабақты бастау", "Derse başla"), L(next.title), LX(`Урок ${cur}`, `${cur}-сабақ`, `Ders ${cur}`)));
  // «Я уже умею читать» — сразу под кнопкой урока: новичок с опытом видит тест на уровень первым
  const placement = h("a", { class: "rv-card pl-card", href: "#/placement", html: `<span class="rv-ic ci">${cic("bulb")}</span><span><b>${esc(LX("Уже немного читаете?", "Аздап оқи аласыз ба?", "Biraz okuyabiliyor musunuz?"))}</b><small>${esc(LX("Входной тест примерно за 6 минут подскажет, с какого модуля начать", "Шамамен 6 минуттық кіріс тест қай модульден бастауды айтады", "Yaklaşık 6 dakikalık test hangi modülden başlayacağınızı söyler"))}</small></span>${icon("chev")}` });
  v.append(menuFold("bulb", LX("Я уже умею читать", "Мен оқи аламын", "Zaten okuyabiliyorum"), LX("Определить, с какого урока начать", "Қай сабақтан бастау керегін білу", "Hangi dersten başlayacağınızı bulun"), placement));
  for (const M of COURSE.modules) {
    // модуль — раскрывающаяся карточка; открыт только тот, где следующий урок (или куда ведёт ссылка)
    const target0 = location.hash.split("#")[2];
    let dn = 0; for (let i = M.from; i <= M.to; i++) if (isDone(i)) dn++;
    const tot = M.to - M.from + 1, open = target0 ? target0 === "m" + M.id : (cur >= M.from && cur <= M.to);
    const sec = h("details", { class: "path-mod read", id: "m" + M.id, open: open ? "" : null });
    sec.append(h("summary", { html: `<span class="mar" lang="ar">${M.ar}</span><span class="pm-t"><b>${esc(T("module"))} ${M.id}. ${esc(L(M.title))}</b><small>${esc(L(M.result))}</small>` +
      `<span class="pm-bar"><i style="width:${Math.round(dn / tot * 100)}%"></i></span></span><span class="pm-n num">${dn}/${tot}</span>${icon("chev")}` }));
    const ul = h("ol", { class: "path" });
    for (let n = M.from; n <= M.to; n++) {
      const les = COURSE.lessons[n - 1];
      const done = S.lessons[n] && S.lessons[n].done;
      const locked = !done && n > cur;
      const cls = done ? "done" : (n === cur ? "cur" : "");
      const sub = done ? T("doneL") : (!les.ready ? T("soon") : (n === cur ? T("nextLesson") : ""));
      const far = n < cur - 2 || n > cur + 4; // в длинном модуле показываем только уроки рядом с текущим
      ul.append(h("li", { class: [locked ? "locked" : "", far ? "far" : ""].join(" ").trim() || null }, h("a", { href: les.ready ? `#/lesson/${n}` : null, "aria-disabled": les.ready ? null : "true",
        html: `${rosette(n, cls)}<div class="lt"><b>${mdInline(les.title)}</b>${sub || S.stars?.[n] ? `<span>${esc(sub)}${S.stars?.[n] ? `<i class="lstars" aria-label="${S.stars[n]} / 3">${[0, 1, 2].map(k => icon("star", k < S.stars[n] ? "on" : "")).join("")}</i>` : ""}</span>` : ""}</div>${locked ? `<span class="lk" title="${esc(LX("Сначала завершите предыдущие уроки", "Алдымен алдыңғы сабақтарды аяқтаңыз", "Önce önceki dersleri bitirin"))}">${icon("lock")}</span>` : ""}` })));
    }
    sec.append(ul);
    if (ul.querySelector("li.far")) sec.append(h("button", { class: "pm-more", onclick: e => { sec.classList.add("all"); e.currentTarget.remove(); } },
      LX(`Все уроки модуля (${tot})`, `Модульдің барлық сабақтары (${tot})`, `Modülün tüm dersleri (${tot})`)));
    sec.append(examRow(M));
    v.append(sec);
  }
  v.append(h("div", { class: "read" }, courseCertRow()));
  const target = location.hash.split("#")[2];
  routeDelay(() => { const el = target ? document.getElementById(target) : null; if (el) el.scrollIntoView({ block: target ? "start" : "center" }); }, 30);
}

/* ═════════════ окно подтверждения ═════════════ */
let ASK_DISMISS = null; // закрыть открытый диалог без ответа (при переходе на другую страницу)
function ask({ title, text, yes, no, icon: ic = "alert" }) {
  return new Promise(res => {
    const prev = document.activeElement;
    const close = v => { wrap.remove(); document.removeEventListener("keydown", onKey); ASK_DISMISS = null; if (v !== null && prev && prev.focus) prev.focus(); res(v); };
    if (ASK_DISMISS) ASK_DISMISS(); ASK_DISMISS = () => close(null);
    const onKey = e => { if (e.key === "Escape") close(false); };
    const yb = h("button", { class: "btn ghost" }, yes), nb = h("button", { class: "btn" }, no);
    yb.onclick = () => close(true); nb.onclick = () => close(false);
    const box = h("div", { class: "modal", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "mdl-t" },
      h("span", { class: "modal-ic", html: icon(ic) }), h("h2", { id: "mdl-t" }, title), mdEl(text), h("div", { class: "modal-btns" }, nb, yb));
    const wrap = h("div", { class: "modal-bg" }, box);
    wrap.onclick = e => { if (e.target === wrap) close(false); };
    document.body.append(wrap); document.addEventListener("keydown", onKey); nb.focus();
  });
}

/* ═════════════ порядок уроков ═════════════ */
const SKIP_KEY = "iqra.skipOK";
const skipOK = () => { try { return sessionStorage.getItem(SKIP_KEY) === "1"; } catch (e) { return false; } };
const isDone = n => !!(S.lessons[n] && S.lessons[n].done);
const undoneBefore = n => { const u = []; for (let i = n >= (S.placeFrom || 1) ? (S.placeFrom || 1) : 1; i < n; i++) if (!isDone(i)) u.push(i); return u; };
const plRu = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
function listLessons(u) {
  const contiguous = u.every((x, i) => i === 0 || x === u[i - 1] + 1);
  if (contiguous && u.length >= 3) return `${u[0]}–${u[u.length - 1]}`;
  return u.length <= 4 ? u.join(", ") : `${u.slice(0, 3).join(", ")}…`;
}
async function allowLesson(n) {
  const u = undoneBefore(n);
  if (!u.length || skipOK()) return true;
  const ru = S.lang === "ru", one = u.length === 1, cnt = u.length;
  const title = LX(one ? "Предыдущий урок не завершён" : "Предыдущие уроки не завершены", one ? "Алдыңғы сабақ аяқталмаған" : "Алдыңғы сабақтар аяқталмаған", one ? "Önceki ders bitmedi" : "Önceki dersler bitmedi");
  const what = LX(one ? `Вы ещё не закончили **урок ${u[0]}**.` : `Вы ещё не закончили **уроки ${listLessons(u)}** — всего ${cnt} ${plRu(cnt, "урок", "урока", "уроков")}.`,
    one ? `Сіз әлі **${u[0]}-сабақты** аяқтамадыңыз.` : `Сіз әлі **${listLessons(u)} сабақтарды** аяқтамадыңыз — барлығы ${cnt} сабақ.`,
    one ? `**${u[0]}. dersi** henüz bitirmediniz.` : `**${listLessons(u)}. dersleri** henüz bitirmediniz — toplam ${cnt} ders.`);
  const why = LX(`Уроки идут по порядку: каждый опирается на предыдущие. Точно хотите перейти к уроку ${n}?\n\nЭто предупреждение больше не появится до конца сеанса.`,
    `Сабақтар ретімен жүреді: әрқайсысы алдыңғыларына сүйенеді. ${n}-сабаққа өтуге сенімдісіз бе?\n\nБұл ескерту осы сеанстың соңына дейін қайта шықпайды.`,
    `Dersler sırayla ilerler: her biri öncekilere dayanır. ${n}. derse geçmek istediğinize emin misiniz?\n\nBu uyarı oturum sonuna kadar bir daha çıkmaz.`);
  const ok = await ask({ title, text: what + "\n\n" + why, icon: "lock",
    yes: LX(`Да, открыть урок ${n}`, `Иә, ${n}-сабақты ашу`, `Evet, ${n}. dersi aç`),
    no: LX(`Вернуться к уроку ${u[0]}`, `${u[0]}-сабаққа оралу`, `${u[0]}. derse dön`) });
  if (ok) { try { sessionStorage.setItem(SKIP_KEY, "1"); } catch (e) {} }
  return ok;
}

/* ═════════════ урок ═════════════ */
function lessonStagePlan(blocks, hasAudio) {
  const entries = blocks.map((block, index) => ({ block, index }));
  const firstTask = blocks.findIndex(b => ["ex", "trace", "test", "check"].includes(b.type));
  let start = firstTask < 0 ? blocks.length : firstTask;
  if (start > 0 && blocks[start - 1].type === "h") start--;
  const testAt = blocks.findIndex(b => b.type === "test");
  let checkAt = testAt;
  if (checkAt < 0) for (let i = blocks.length - 1; i >= start; i--) if (blocks[i].type === "check") { checkAt = i; break; }
  if (checkAt < 0) checkAt = blocks.length;
  if (testAt >= 0) while (checkAt > start && ["h", "p", "sep"].includes(blocks[checkAt - 1].type)) checkAt--;
  // Keep original indices and order: saved exercise keys must never change.
  const steps = [{ id: "theory", entries: entries.slice(0, start) }];
  if (hasAudio) steps.push({ id: "listen", entries: [] });
  if (checkAt > start) steps.push({ id: "practice", entries: entries.slice(start, checkAt) });
  steps.push({ id: "check", entries: entries.slice(checkAt) });
  return steps;
}
function lessonAudioSamples(les) {
  const samples = [], seen = new Set();
  const add = (url, ar, label, ref) => { if (url && !seen.has(url)) { seen.add(url); samples.push({ url, ar, label, ref }); } };
  const word = w => { if (w?.loc) add(wordURL(w.loc), w.w, L(w.tr) || w.loc); };
  const ayah = (s, a) => {
    const ay = SURA_D[s]?.ayat[a - 1];
    if (ay) add(ayahURL(s, a), ay.sp.map(x => x[0]).join(""), `${s}:${a}`, [s, a]);
  };
  for (const b of les.blocks) {
    if (b.type === "letter" || b.type === "words") (letterBy(b.ar)?.words || []).slice(0, 2).forEach(word);
    if (b.type === "wordlist") b.items.slice(0, 2).forEach(word);
    if (b.type === "ayah") ayah(b.s, b.a);
    if (b.type === "sura") ayah(b.n, 1);
    if (b.type === "ar" && b.loc) {
      const parts = b.loc.split(":").map(Number);
      add(parts.length === 3 ? wordURL(b.loc) : ayahURL(...parts), b.text, LX("Пример из урока", "Сабақтағы мысал", "Dersten örnek"));
    }
    if (b.type === "rex") for (const it of b.items.slice(0, 2)) {
      const [s, a] = it.src.split(":").map(Number);
      add(ayahURL(s, a), it.sp.map(x => x[0]).join(""), it.src, [s, a]);
    }
  }
  return samples.slice(0, 4);
}
function lessonListening(samples, lessonWrap) {
  let selected = 0, request = 0, playing = false;
  const panel = h("div", { class: "lesson-listening" });
  const text = h("p", { class: "lesson-audio-ar ar", lang: "ar" }, samples[0].ar);
  const cap = x => x.ref ? ayahRef(...x.ref) : x.label, label = h("p", { class: "muted small" }, cap(samples[0]));
  const status = h("p", { class: "lesson-audio-status", role: "status", "aria-live": "polite" }, LX("Послушайте пример, затем повторите вслух.", "Мысалды тыңдап, дауыстап қайталаңыз.", "Örneği dinleyin, ardından sesli tekrar edin."));
  const play = h("button", { class: "btn", type: "button" });
  const repeat = h("button", { class: "btn ghost", type: "button", html: icon("repeat") + esc(LX("Повторить запись", "Жазбаны қайталау", "Kaydı tekrarla")) });
  const setButton = () => { play.innerHTML = icon(playing ? "x" : "play") + esc(playing ? LX("Остановить", "Тоқтату", "Durdur") : LX("Послушать", "Тыңдау", "Dinle")); };
  const start = async () => {
    const token = ++request; playing = true; setButton();
    status.textContent = LX("Слушайте произношение.", "Айтылымды тыңдаңыз.", "Telaffuzu dinleyin.");
    const ok = await playURL(samples[selected].url, panel, Number(lessonWrap.dataset.audioRate || 1));
    if (token !== request || !panel.isConnected) return;
    playing = false; setButton();
    status.textContent = ok ? LX("Теперь повторите вслух. При необходимости включите запись ещё раз.", "Енді дауыстап қайталаңыз. Қажет болса, жазбаны қайта қосыңыз.", "Şimdi sesli tekrar edin. Gerekirse kaydı yeniden dinleyin.") : LX("Запись остановлена или недоступна. Попробуйте включить её снова.", "Жазба тоқтатылды немесе қолжетімсіз. Қайта қосып көріңіз.", "Kayıt durduruldu veya kullanılamıyor. Yeniden deneyin.");
  };
  play.onclick = () => { if (playing) { request++; playing = false; stopAudio(); setButton(); status.textContent = LX("Остановлено. Можно послушать заново.", "Тоқтатылды. Қайта тыңдауға болады.", "Durduruldu. Yeniden dinleyebilirsiniz."); } else start(); };
  repeat.onclick = start;
  const rate = h("select", { "aria-label": T("speed") }, [0.75, 1, 1.25].map(n => h("option", { value: n, selected: n === 1 ? "" : null }, `${n}×`)));
  rate.onchange = () => { lessonWrap.dataset.audioRate = rate.value; if (audioEl === panel) Audio1.playbackRate = Number(rate.value); };
  const choices = h("div", { class: "lesson-audio-choices", role: "group", "aria-label": LX("Аудиопримеры", "Аудиомысалдар", "Ses örnekleri") });
  samples.forEach((sample, i) => {
    const choice = h("button", { type: "button", "aria-pressed": String(i === 0) }, `${LX("Пример", "Мысал", "Örnek")} ${i + 1}`);
    choice.onclick = () => {
      request++; playing = false; if (audioEl === panel) stopAudio(); setButton(); selected = i;
      for (const [j, button] of [...choices.children].entries()) button.setAttribute("aria-pressed", String(i === j));
      text.textContent = sample.ar; label.replaceChildren(cap(sample));
      status.textContent = LX("Послушайте пример, затем повторите вслух.", "Мысалды тыңдап, дауыстап қайталаңыз.", "Örneği dinleyin, ardından sesli tekrar edin.");
    };
    choices.append(choice);
  });
  setButton();
  panel.append(choices, text, label, h("div", { class: "lesson-audio-controls" }, play, repeat, h("label", {}, T("speed"), rate)), status);
  onRouteLeave(() => { request++; });
  return panel;
}
function focusLessonContent(el, progress = el.closest(".lesson-view")?.querySelector(".lesson-progress")) {
  if (!progress) return;
  el.focus({ preventScroll: true });
  routeDelay(() => {
    if (!el.isConnected || el.closest(".lesson-stage")?.hidden) return;
    const inset = Number.parseFloat(getComputedStyle(progress).top) || 0;
    window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - (inset + progress.offsetHeight + 18) * uiZ()), behavior: "instant" });
  }, 0);
}
async function pageLesson(v, n, initialStep) {
  const meta = COURSE.lessons[n - 1];
  if (!meta || !meta.ready) return notFound(v);
  const okL = await allowLesson(n);
  if (okL === null) return;
  if (!okL) { location.replace(`#/lesson/${undoneBefore(n)[0]}`); return; }
  const M = moduleOf(n), list = await loadModule(M.id);
  if (!v.isConnected) return;
  const les = list.find(x => x.n === n);
  if (!les) return notFound(v);
  const need = new Set();
  les.blocks.forEach(b => { if (b.type === "ayah") need.add(b.s); if (b.type === "sura") need.add(b.n); });
  await Promise.all([...need].map(loadSura));
  for (const b of les.blocks) if (b.type === "test" && !b.bank) b.bank = await testBank(n, M).catch(() => []);
  if (!v.isConnected) return;
  // урок по шагам: теория, после каждого шага практика; урок одной страницей — по ссылке с шагом (#/lesson/N/theory)
  if (!initialStep) return pageLessonFlow(v, n, les, M);
  exCounter = 0;
  const wrap = h("article", { class: "read lesson-view", "data-audio-rate": "1" });
  const required = les.blocks.flatMap((b, i) => {
    const prefix = { ex: "e", trace: "t", test: "test" }[b.type];
    return prefix ? [prefix + n + "." + i] : [];
  });
  const total = required.length, samples = lessonAudioSamples(les), steps = lessonStagePlan(les.blocks, samples.length > 0);
  const labels = { theory: LX("Объяснение", "Түсіндіру", "Açıklama"), listen: LX("Слушаем", "Тыңдау", "Dinleme"), practice: LX("Задания", "Тапсырмалар", "Alıştırma"), check: LX("Проверка", "Тексеру", "Kontrol") };
  const hints = {
    theory: LX("Прочитайте объяснение и рассмотрите примеры.", "Түсіндірмені оқып, мысалдарды қараңыз.", "Açıklamayı okuyun ve örnekleri inceleyin."),
    listen: LX("Слушайте, повторяйте вслух и сравнивайте произношение.", "Тыңдап, дауыстап қайталаңыз және айтылымды салыстырыңыз.", "Dinleyin, sesli tekrar edin ve telaffuzunuzu karşılaştırın."),
    practice: LX("Выполните задания. К объяснению можно вернуться в любой момент.", "Тапсырмаларды орындаңыз. Түсіндірмеге кез келген уақытта оралуға болады.", "Alıştırmaları yapın. İstediğiniz zaman açıklamaya dönebilirsiniz."),
    check: LX("Проверьте себя и завершите урок после всех заданий.", "Өзіңізді тексеріп, барлық тапсырмадан кейін сабақты аяқтаңыз.", "Kendinizi kontrol edin; tüm görevlerden sonra dersi tamamlayın.")
  };
  let active = Math.max(0, steps.findIndex(s => s.id === (initialStep || S.lessonSteps?.[n])));
  let refreshCompletion = () => {};
  const languageNote = lessonLanguageNotice(); if (languageNote) wrap.append(languageNote);
  wrap.append(h("header", { class: "lhead" }, h("div", { class: "crumbs", html: `<a href="#/course#m${M.id}">${esc(T("module"))} ${M.id} · ${esc(L(M.title))}</a><span>·</span><span>${esc(T("lesson"))} ${n} / ${COURSE.lessons.length}</span>` }),
    h("h1", { lang: S.lang, html: mdInline(les.title) }),
    h("p", { class: "goal" }, T("goal") + ": ", h("span", { lang: S.lang, html: mdInline(les.goal) }))));
  const position = h("span", { class: "lesson-position" }), taskCount = h("span", { class: "lesson-task-count num" });
  const progBar = h("progress", { class: "study-meter", max: total || 1, value: 0, "aria-label": LX("Выполненные задания", "Орындалған тапсырмалар", "Tamamlanan görevler") });
  const stepNav = h("nav", { class: "lesson-step-nav", "aria-label": LX("Шаги урока", "Сабақ қадамдары", "Ders adımları") });
  const progressWrap = h("div", { class: "lesson-progress" }, h("div", { class: "lesson-progress-line" }, position, taskCount), progBar, stepNav);
  wrap.append(progressWrap);
  const ctx = { n, solved: new Set(required.filter(key => S.ex[key])), total, onSolve(key, el, xp = 5) {
    if (!required.includes(key)) return;
    if (!ctx.solved.has(key)) { ctx.solved.add(key); if (!S.ex[key]) { S.ex[key] = 1; addXP(xp, el); } save(); }
    refreshCompletion();
  } };
  const buttons = [], panels = [], heads = [];
  const showStep = (i, focus = true) => {
    active = i;
    for (let j = 0; j < steps.length; j++) { panels[j].hidden = j !== i; buttons[j].setAttribute("aria-current", j === i ? "step" : "false"); }
    position.textContent = LX(`Шаг ${i + 1} из ${steps.length} · ${labels[steps[i].id]}`, `${steps.length} қадамның ${kkN(i + 1, 2)} · ${labels[steps[i].id]}`, `${steps.length} adımdan ${i + 1}. adım · ${labels[steps[i].id]}`);
    if (focus) {
      stopAudio(); S.lessonSteps = S.lessonSteps || {}; S.lessonSteps[n] = steps[i].id; save();
      focusLessonContent(heads[i], progressWrap);
    }
  };
  steps.forEach((step, i) => {
    const id = `lesson-${n}-${step.id}`;
    const button = h("button", { type: "button", "aria-controls": id, onclick: () => showStep(i) }, h("span", { class: "lesson-step-number" }, i + 1), h("span", {}, labels[step.id]));
    button.onkeydown = e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const next = (i + (e.key === "ArrowRight" ? 1 : -1) + steps.length) % steps.length; showStep(next); buttons[next].focus(); } };
    buttons.push(button); stepNav.append(button);
    const heading = h("h2", { class: "lesson-stage-title", tabindex: "-1" }, labels[step.id]); heads.push(heading);
    const panel = h("section", { class: "lesson-stage", id, "aria-label": labels[step.id] }, heading, h("p", { class: "lesson-stage-hint" }, hints[step.id]));
    if (step.id === "listen") panel.append(lessonListening(samples, wrap));
    const blocks = h("div", { class: "blocks", lang: S.lang });
    for (const { block, index } of step.entries) { const el = renderBlock(block, `${n}.${index}`, ctx); if (el) blocks.append(el); }
    panel.append(blocks);
    panels.push(panel); wrap.append(panel);
  });
  const isComplete = () => !!S.lessons[n]?.done;
  const fin = h("button", { class: "btn lesson-finish", type: "button" });
  const completionText = h("p", { class: "muted small", role: "status", "aria-live": "polite" });
  const result = h("section", { class: "lesson-result", hidden: "", tabindex: "-1", "aria-label": LX("Итог урока", "Сабақ қорытындысы", "Ders sonucu") });
  const showResult = (awarded = false, focus = true) => {
    result.hidden = false; result.innerHTML = "";
    const next = COURSE.lessons[n];
    result.append(h("span", { class: "lesson-result-icon has-pic big", html: pic("urok-zavershen", "check") }), h("h2", {}, LX("Урок завершён", "Сабақ аяқталды", "Ders tamamlandı")),
      h("p", { class: "lesson-result-goal", lang: S.lang, html: mdInline(les.goal) }),
      h("p", { class: "muted small" }, awarded ? LX("Прогресс сохранён · +20 очков за урок", "Прогресс сақталды · сабақ үшін +20 ұпай", "İlerleme kaydedildi · ders için +20 puan") : LX("Результат сохранён. Материал можно повторять.", "Нәтиже сақталды. Материалды қайталауға болады.", "Sonuç kaydedildi. Konuyu tekrar edebilirsiniz.")),
      h("div", { class: "lesson-result-actions" }, next?.ready ? h("a", { class: "btn", href: `#/lesson/${n + 1}`, html: esc(LX("Следующий урок", "Келесі сабақ", "Sonraki ders")) + icon("arrow") }) : h("a", { class: "btn", href: "#/practice" }, LX("Перейти к практике", "Жаттығуға өту", "Alıştırmalara git")),
        h("a", { class: "btn ghost", href: "#/course" }, T("seeCourse"))));
    if (focus) { focusLessonContent(result, progressWrap); }
  };
  fin.onclick = () => {
    if (!isComplete() && required.some(key => !ctx.solved.has(key))) return;
    const awarded = !isComplete();
    if (awarded) { S.lessons[n] = { done: true, at: today() }; save(); addXP(20, fin); }
    checkBadges(); refreshCompletion(); showResult(awarded);
  };
  refreshCompletion = () => {
    const solved = required.filter(key => ctx.solved.has(key)).length;
    progBar.value = solved; taskCount.textContent = LX(`Задания: ${solved} / ${total}`, `Тапсырмалар: ${solved} / ${total}`, `Görevler: ${solved} / ${total}`);
    fin.disabled = !isComplete() && solved < total;
    fin.innerHTML = (isComplete() ? icon("check") : "") + esc(isComplete() ? LX("Показать итог", "Қорытындыны көрсету", "Sonucu göster") : T("finish"));
    completionText.textContent = isComplete() ? LX("Урок уже пройден. Можно вернуться к любому шагу.", "Сабақ аяқталған. Кез келген қадамға оралуға болады.", "Bu ders tamamlandı. Her adıma dönebilirsiniz.") : solved < total ? LX(`Заданий выполнено: ${solved} из ${total}. Выполните оставшиеся задания.`, `Орындалған тапсырма: ${solved} / ${total}. Қалған тапсырмаларды орындаңыз.`, `Tamamlanan görev: ${solved} / ${total}. Kalan görevleri tamamlayın.`) : LX("Все задания выполнены. Можно завершить урок.", "Барлық тапсырма орындалды. Сабақты аяқтауға болады.", "Tüm görevler tamamlandı. Dersi bitirebilirsiniz.");
  };
  panels[panels.length - 1].append(h("div", { class: "done-bar lesson-done-bar" }, completionText, fin), result);
  panels.forEach((panel, i) => panel.append(h("div", { class: "lesson-stage-actions" },
    i ? h("button", { class: "btn ghost", type: "button", onclick: () => showStep(i - 1), html: icon("back") + esc(T("prev")) }) : h("span"),
    i < steps.length - 1 ? h("button", { class: "btn", type: "button", onclick: () => showStep(i + 1), html: esc(LX("Далее: ", "Келесі: ", "Sonraki: ") + labels[steps[i + 1].id]) + icon("arrow") }) : h("a", { class: "btn ghost", href: "#/course" }, T("seeCourse")))));
  v.append(wrap); refreshCompletion(); showStep(active, false);
  if (isComplete()) showResult(false, false);
}


/* ═════════════ блоки ═════════════ */
function renderBlock(b, key, ctx) {
  switch (b.type) {
    case "p": return mdEl(b.t);
    case "h": return h("h3", { html: mdInline(b.t) });
    case "sep": return h("div", { class: "sep" });
    case "box": {
      const ic = { rule: "rule", tip: "bulb", warn: "alert", kz: "bridge" }[b.kind] || "rule";
      return h("div", { class: "box " + b.kind }, h("h4", { html: icon(ic) + "<span>" + md(b.title).replace(/<\/?p>/g, "") + "</span>" }), mdEl(b.body));
    }
    case "direction": return h("div", { class: "dir", html: `<div class="dir-plate"><div class="ar">بِسْمِ ٱللَّهِ</div><svg viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path d="M276 14H30" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/><circle cx="282" cy="14" r="5" fill="currentColor"/><path d="M40 5L24 14l16 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="cap">${esc(LX("Читаем и пишем справа налево", "Оңнан солға оқимыз және жазамыз", "Sağdan sola okur ve yazarız"))}</div>` });
    case "forms": return formsEl(letterBy(b.ar));
    case "letter": { const Lt = letterBy(b.ar); return h("div", { class: "stack", style: "gap:10px" }, letterCard(Lt), sayBtns(Lt)); }
    case "makhraj": return makhrajEl(b.keys);
    case "words": return wordsEl(letterBy(b.ar).words);
    case "wordlist": return wordsEl(b.items);
    case "grid": {
      const g = h("div", { class: "argrid", style: `grid-template-columns:repeat(${Math.min(b.cols, 6)},1fr)` });
      b.items.forEach(x => g.append(h("div", { class: "sz-" + b.size }, x)));
      return g;
    }
    case "ar": {
      const el = h("div", { class: "arblock" });
      const a = h("div", { class: "ar sz-" + (b.size || "lg") }, b.text);
      el.append(a);
      if (b.tr) el.append(h("div", { class: "tr" }, L(b.tr)));
      if (b.loc) { const btn = h("button", { class: "btn ghost", style: "margin-top:8px;min-height:38px", html: icon("sound") + esc(T("play")) }); btn.onclick = () => playURL(b.loc.split(":").length === 3 ? wordURL(b.loc) : ayahURL(...b.loc.split(":").map(Number)), el); el.append(btn); }
      if (b.note) el.append(h("div", { class: "tr" }, L(b.note)));
      return el;
    }
    case "ayah": return ayahBlock(b.s, b.a, b.color);
    case "sura": return suraEmbed(b.n);
    case "legend": return legendEl(b.keys);
    case "table": return tableEl(b);
    case "trace": return traceEl(b.ar, key, ctx);
    case "ex": return exEl(b, key, ctx);
    case "check": return checksEl(b.items, key);
    case "test": return testEl(b, key, ctx);
    case "modules": return h("div", { class: "mods" }, COURSE.modules.map(M => h("div", { class: "mod", html: `<div><h3>${M.id}. ${esc(L(M.title))}</h3></div><span class="mar">${M.ar}</span><p>${esc(L(M.desc))}</p><div class="meta"><span>${esc(T("lesson"))} ${M.from}–${M.to}</span></div>` })));
    case "rulecard": return ruleCards(b.keys);
    case "hifzlinks": return h("div", { class: "slist" }, b.suras.map(n => suraItem(suraBy(n), `#/sura/${n}/hifz`)));
    case "rex": {
      const g = h("div", { class: "rex" });
      for (const it of b.items) {
        const [s, a] = it.src.split(":").map(Number);
        const row = h("div", { class: "rex-i" });
        const pb = h("button", { class: "pa", html: icon("play"), title: T("play") });
        pb.onclick = () => playURL(ayahURL(s, a), row);
        row.append(h("div", { class: "ar rex-a", html: spansHTML(it.sp) }), h("span", { class: "pill" }, `${L(suraBy(s).name)} ${it.src}`), pb);
        g.append(row);
      }
      return g;
    }
    default: return null;
  }
}
function formsEl(Lt) {
  const names = Lt.ar === "ء" ? HAMZA_N.map(x => L({ kk: x[0], ru: x[1], tr: x[2] })) : L(UI.forms4);
  return h("div", { class: "forms" }, Lt.forms.map((f, i) => h("div", {}, h("div", { class: "f" }, f), h("div", { class: "c" }, names[i]))));
}
const nameParts = s => { const m = String(s).match(/^(.*?)\s*\((.+)\)$/); return m ? [m[1], m[2]] : [String(s), ""]; };
function sayBtns(Lt, big) {
  const ex = Lt.words && Lt.words[0] && Lt.words[0].loc;
  const row = h("div", { class: "say" + (big ? " big" : "") });
  const nb = h("button", { class: "saybtn", type: "button", html: icon("sound") + `<span>${esc(T("sayName"))}</span><span class="ar">${AR_NAMES[Lt.ar] || Lt.ar}</span>` });
  nb.onclick = () => speakAr(AR_NAMES[Lt.ar] || Lt.ar, nb, ex);
  row.append(nb);
  if (!"اوي".includes(Lt.ar) && Lt.ar !== "ء") ["َ", "ِ", "ُ"].forEach(v => {
    const b = h("button", { class: "saybtn syl", type: "button", html: `<span class="ar">${Lt.ar + v}</span>` });
    b.onclick = () => speakAr(Lt.ar + v, b, ex); row.append(b);
  });
  return row;
}
function letterCard(Lt) {
  const mk = CORE.makhraj[Lt.mk];
  const [nm, note] = nameParts(L(Lt.name));
  return h("div", { class: "lcard", html: `<div class="g">${Lt.ar}</div><dl>
    <dt>${esc(T("name"))}</dt><dd>${esc(nm)}${note ? `<small class="note">${esc(note)}</small>` : ""}</dd>
    <dt>${esc(T("sound"))}</dt><dd><span class="snd">${esc(L(Lt.sound))}</span></dd>
    <dt>${esc(T("mk"))}</dt><dd>${esc(L(mk.name))}</dd>
    <dt>${esc(T("sifat"))}</dt><dd style="font-weight:500">${Lt.sifat.map(s => esc(L(s))).join(", ")}</dd>
    <dt>${esc(T("joins"))}</dt><dd>${esc(Lt.ar === "ء" ? LX("ни с одной стороны (на подставке — как сама подставка)", "ешқай жағынан (тіректе — тіректің өзі сияқты)", "hiçbir taraftan (taşıyıcı üzerinde — taşıyıcı gibi)") : Lt.joins ? T("joinsY") : T("joinsN"))}</dd></dl>` });
}
function wordsEl(items) {
  const g = h("div", { class: "words" });
  for (const w of items) {
    const b = h("button", { class: "word", type: "button", title: T("play"), html: `<span class="w">${w.w}</span><span class="t">${esc(L(w.tr))}</span>${w.m ? `<span class="m">${esc(L(w.m))}</span>` : ""}<span class="s">${w.loc.split(":").slice(0, 2).join(":")}</span>` });
    b.onclick = () => playURL(wordURL(w.loc), b);
    g.append(b);
  }
  return g;
}
function tableEl(b) {
  // одиночный надстрочный знак (ۚ ۖ ۗ…) не на что поставить — подкладываем соединительную черту, как в мусхафе
  const cell = c => typeof c === "string" ? esc(c) : c.ar ? (/^\p{Mn}+$/u.test(c.ar) ? `<span class="ar ar-sign" lang="ar">\u00a0${esc(c.ar)}</span>` : `<span class="ar">${esc(c.ar)}</span>`) : md(c).replace(/^<p>|<\/p>$/g, "");
  return h("div", { class: "tbl", html: `<table><thead><tr>${b.head.map(x => `<th>${esc(L(x))}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>` });
}
function checksEl(items, key) {
  const box = h("div", { class: "checks" }, h("h4", {}, T("check")));
  items.forEach((it, i) => {
    const k = "c" + key + "." + i;
    const cb = h("input", { type: "checkbox", id: k });
    cb.checked = !!S.ex[k];
    cb.onchange = () => { if (cb.checked) S.ex[k] = 1; else delete S.ex[k]; save(); };
    box.append(h("label", { for: k }, cb, h("span", {}, L(it))));
  });
  return box;
}
function legendEl(keys) {
  keys = keys || Object.keys(CORE.rules);
  return h("div", { class: "legend", html: keys.map(k => `<span><i style="background:${RC(k)}"></i>${esc(L(CORE.rules[k].name))}</span>`).join("") });
}
function ruleCards(keys) {
  const wrap = h("div", { class: "rules" });
  for (const k of keys || Object.keys(CORE.rules)) {
    const r = CORE.rules[k];
    const ex = CORE.quiz.filter(q => q.r === k).slice(0, 2);
    wrap.append(h("a", { class: "rcard", href: `#/ref/rule/${k}`, html: `<h4><i style="background:${RC(k)}"></i>${esc(L(r.name))}</h4><p>${esc(L(r.short))}</p>${ex.map(e => `<div class="ex-ar">${spansHTML(e.sp)}</div>`).join("")}<span class="more">${esc(LX("Подробнее", "Толығырақ", "Daha fazla"))} →</span>` }));
  }
  return wrap;
}

/* ───── махрадж ───── */
// Анатомическая схема махраджей: срединный (сагиттальный) разрез головы, лицо слева.
// Зона губ, зубов и кончика языка показана во вставке с увеличением.
let MK_UID = 0;
function makhrajSVG(lang, hl) {
  // Рисунок — картинка img/ui/mk-golova.webp (1254×1254, лицом влево), вставка губ и зубов — img/ui/mk-guby.webp.
  // Точки и подписи кладём поверх в координатах этих картинок (пиксели исходника).
  hl = new Set(hl || []);
  const u = "mk" + (++MK_UID), id = s => `${u}${s}`;
  const A = L({
    ru: { nose: "носовая полость", conch: "носовые раковины", hard: "твёрдое нёбо", soft: "мягкое нёбо", uvula: "язычок", tongue: "язык",
        alv: "альвеолы", teeth: "резцы", lips: "губы", phar: "глотка", epi: "надгортанник", lar: "гортань", folds: "голосовые связки",
        trach: "трахея", eso: "пищевод", zoom: "увеличено" },
    kk: { nose: "мұрын қуысы", conch: "мұрын қалқандары", hard: "қатты таңдай", soft: "жұмсақ таңдай", uvula: "тілшік", tongue: "тіл",
        alv: "қызыл иек", teeth: "күрек тістер", lips: "ерін", phar: "жұтқыншақ", epi: "көмей қақпағы", lar: "көмей", folds: "дауыс желбезектері",
        trach: "кеңірдек", eso: "өңеш", zoom: "үлкейтілген" },
    tr: { nose: "burun boşluğu", conch: "burun kemikçikleri", hard: "sert damak", soft: "yumuşak damak", uvula: "küçük dil", tongue: "dil",
        alv: "diş eti", teeth: "kesici dişler", lips: "dudaklar", phar: "yutak", epi: "gırtlak kapağı", lar: "gırtlak", folds: "ses telleri",
        trach: "soluk borusu", eso: "yemek borusu", zoom: "büyütülmüş" } });
  const K = 620 / 1254, OY = 6;                       // главная картинка: 620×620 в начале координат
  const M = (x, y) => [x * K, y * K + OY];
  const IX = 532, IY = 214, IS = 254, KI = IS / 1254; // вставка
  const Z = (x, y) => [IX + x * KI, IY + y * KI];
  const ZR = [78, 655, 228];                          // какая часть главной картинки показана во вставке (x, y, сторона)
  const P = { jawf: [360, 750], halq_far: [525, 1005], halq_mid: [630, 885], halq_near: [638, 780], aqsa_lisan_q: [562, 693],
    aqsa_lisan_k: [480, 670], wasat: [368, 665], hafa: [285, 670], lam: [210, 672], khayshum: [525, 572] };
  const PZ = { shafa_b: [150, 622], shafa_f: [268, 660], lith: [425, 585], safir: [462, 735], nitaa: [522, 382], nun: [602, 326], ra: [684, 284] };
  const NUM = { jawf: 1, halq_far: 2, halq_mid: 3, halq_near: 4, aqsa_lisan_q: 5, aqsa_lisan_k: 6, wasat: 7, hafa: 8, lam: 9, nun: 10,
    ra: 11, nitaa: 12, safir: 13, lith: 14, shafa_f: 15, shafa_b: 16, khayshum: 17 };
  const any = hl.size > 0;
  const circle = ([x, y], k, r) => {
    const on = hl.has(k), cls = "mk-pt" + (on ? " on" : "") + (any && !on ? " dim" : "");
    return `<g class="${cls}"><circle cx="${x}" cy="${y}" r="${r}" class="mk-c"/><text x="${x}" y="${y + r * 0.36}" text-anchor="middle" class="mk-n" style="font-size:${r * 1.1}px">${NUM[k]}</text></g>`;
  };
  // подписи справа, линия идёт от места на рисунке
  const LBX = 522, ann = [];
  const note = (pt, y, s) => { const [x1, y1] = M(...pt); ann.push(`<path d="M${x1},${y1} L${LBX - 6},${y - 4}" class="mk-lead"/><circle cx="${x1}" cy="${y1}" r="1.8" class="mk-tip"/><text x="${LBX}" y="${y}" class="mk-a">${s}</text>`); };
  note([150, 600], 36, A.nose); note([345, 480], 60, A.conch); note([375, 642], 84, A.hard); note([570, 660], 108, A.soft);
  note([612, 742], 132, A.uvula); note([420, 800], 156, A.tongue);
  note([630, 960], 492, A.phar); note([578, 900], 516, A.epi); note([525, 1065], 540, A.lar); note([510, 1000], 564, A.folds);
  note([525, 1140], 588, A.trach); note([612, 1140], 612, A.eso);
  let pts = "";
  for (const [k, p] of Object.entries(P)) pts += circle(M(...p), k, 10.5);
  let mini = "";
  for (const [k, p] of Object.entries(PZ)) {
    const on = hl.has(k), [x, y] = M(ZR[0] + p[0] * ZR[2] / 1254, ZR[1] + p[1] * ZR[2] / 1254);
    mini += `<circle cx="${x}" cy="${y}" r="${on ? 3 : 2}" class="mk-mini${on ? " on" : ""}"/>`;
    pts += circle(Z(...p), k, 10);
  }
  const [zx, zy] = M(ZR[0], ZR[1]), zs = ZR[2] * K;
  const lab = (x, y, s) => { const [a, b] = Z(x, y); return `<text x="${a}" y="${b}" class="mk-z">${s}</text>`; };
  const inset = `<g class="mk-inset">
    <clipPath id="${id("clip")}"><rect x="${IX}" y="${IY}" width="${IS}" height="${IS}" rx="16"/></clipPath>
    <rect x="${zx}" y="${zy}" width="${zs}" height="${zs}" rx="6" class="mk-zoomrect"/>
    <path d="M${zx + zs},${zy + zs * .35} L${IX - 4},${IY + 40}" class="mk-lead"/>
    <g clip-path="url(#${id("clip")})"><rect x="${IX}" y="${IY}" width="${IS}" height="${IS}" class="mk-zbg"/>
      <image href="img/ui/mk-guby.webp" x="${IX}" y="${IY}" width="${IS}" height="${IS}"/></g>
    <rect x="${IX}" y="${IY}" width="${IS}" height="${IS}" rx="16" class="mk-zoomframe"/>
    ${lab(40, 370, A.lips)}${lab(330, 60, A.teeth)}${lab(690, 120, A.alv)}
    <text x="${IX + 8}" y="${IY + IS - 9}" class="mk-z">${A.zoom}</text></g>`;
  return `<svg viewBox="0 0 800 624" role="img" class="mk-svg mk-pic"><image href="img/ui/mk-golova.webp" x="0" y="${OY}" width="620" height="620"/>${mini}${inset}<g>${ann.join("")}</g>${pts}</svg>`;
}
const MK_ORDER = ["jawf", "halq_far", "halq_mid", "halq_near", "aqsa_lisan_q", "aqsa_lisan_k", "wasat", "hafa", "lam", "nun", "ra", "nitaa", "safir", "lith", "shafa_f", "shafa_b", "khayshum"];
const MK_LETTERS = { jawf: "ا و ي", halq_far: "ء ه", halq_mid: "ع ح", halq_near: "غ خ", aqsa_lisan_q: "ق", aqsa_lisan_k: "ك", wasat: "ج ش ي",
  hafa: "ض", lam: "ل", nun: "ن", ra: "ر", nitaa: "ط د ت", safir: "ص س ز", lith: "ظ ذ ث", shafa_f: "ف", shafa_b: "ب م و", khayshum: "ن م" };
function makhrajEl(keys = []) {
  const hl = new Set(keys);
  const leg = MK_ORDER.map((k, i) => `<div class="${hl.has(k) ? "on" : ""}"><i>${i + 1}</i><span>${esc(L(CORE.makhraj[k].name))}</span><span class="ar">${MK_LETTERS[k]}</span></div>`);
  const show = keys.length ? leg.filter((_, i) => hl.has(MK_ORDER[i])) : leg;
  const el = h("div", { class: "mk", html: makhrajSVG(S.lang, keys) + `<div class="mk-leg">${show.join("")}</div>` });
  $("svg", el).setAttribute("aria-label", T("makhraj"));
  const zb = h("button", { class: "mk-zoom", type: "button", html: icon("search") + esc(LX("Увеличить схему", "Сызбаны үлкейту", "Şemayı büyüt")) });
  const openZoom = () => {
    const bg = h("div", { class: "mk-full", role: "dialog", "aria-modal": "true", "aria-label": T("makhraj") });
    const close = h("button", { class: "iconbtn mk-x", title: T("cancel"), html: icon("close") });
    const sc = h("div", { class: "mk-scroll", html: makhrajSVG(S.lang, keys) });
    const done = () => { bg.remove(); document.removeEventListener("keydown", esc_); zb.focus(); };
    const esc_ = e => { if (e.key === "Escape") done(); };
    close.onclick = done; document.addEventListener("keydown", esc_);
    bg.append(close, sc, h("p", { class: "mk-hint" }, LX("Двигайте схему пальцем, приближайте двумя пальцами", "Сызбаны саусақпен жылжытыңыз, екі саусақпен жақындатыңыз", "Şemayı parmağınızla kaydırın, iki parmakla yakınlaştırın")));
    document.body.append(bg); focusSheet(bg);
    sc.scrollLeft = 0;
  };
  zb.onclick = openZoom;
  $("svg", el).addEventListener("click", openZoom);
  el.prepend(zb);
  if (keys.length === 1) el.append(h("p", { class: "muted small", style: "margin-top:6px;text-align:center" }, L(CORE.makhraj[keys[0]].desc)));
  return el;
}

/* ───── письмо пальцем ───── */
function traceEl(ch, key, ctx) {
  const wrap = h("div", { class: "trace" });
  const cv = h("canvas", { width: 840, height: 600, "aria-label": T("traceHint") });
  const fb = h("p", { class: "fb", style: "text-align:center" }, T("traceHint"));
  const g = cv.getContext("2d");
  let guide = null;
  const drawGuide = () => {
    g.clearRect(0, 0, cv.width, cv.height);
    g.save(); g.font = `300px "Iqra Quran", "Amiri Quran", serif`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.direction = "rtl";
    g.fillStyle = isDark() ? "rgba(230,236,239,.22)" : "rgba(20,32,27,.16)";
    const m = g.measureText(ch); const asc = m.actualBoundingBoxAscent || 150, desc = m.actualBoundingBoxDescent || 40;
    g.fillText(ch, cv.width / 2, cv.height / 2 + (asc - desc) / 2); g.restore();
    const img = g.getImageData(0, 0, cv.width, cv.height).data;
    guide = []; for (let y = 0; y < cv.height; y += 6) for (let x = 0; x < cv.width; x += 6) if (img[(y * cv.width + x) * 4 + 3] > 20) guide.push([x, y]);
  };
  const ready = document.fonts && document.fonts.load ? document.fonts.load('300px "Iqra Quran"', ch) : Promise.resolve();
  ready.then(drawGuide, drawGuide);
  let down = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener("pointerdown", e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener("pointermove", e => { if (!down) return; const p = pos(e); g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--primary"); g.lineWidth = 26; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; });
  const up = () => { down = false; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  const checkBtn = h("button", { class: "btn" }, T("checkTrace"));
  checkBtn.onclick = () => {
    if (!guide || !guide.length) return;
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    const pr = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    let hit = 0;
    for (const [x, y] of guide) { const i = (y * cv.width + x) * 4; if (d[i + 3] > 200) hit++; }
    const cov = hit / guide.length;
    if (cov > 0.55) { fb.className = "fb ok"; fb.textContent = T("traceGood"); ctx && ctx.onSolve && ctx.onSolve("t" + key, checkBtn, 3); }
    else { fb.className = "fb bad"; fb.textContent = T("traceMore") + ` (${Math.round(cov * 100)}%)`; }
  };
  wrap.append(cv, h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: () => { drawGuide(); fb.className = "fb"; fb.textContent = T("traceHint"); } }, T("clear")), checkBtn), fb);
  return wrap;
}

/* Mistakes contain stable course references only; authored content stays in course data. */
function recordMistake(state, id, correct, day) {
  const records = state.mistakes || (state.mistakes = {}), old = records[id];
  if (correct) {
    if (!old || old.clean >= 2) return false;
    old.clean++; return true;
  }
  records[id] = { misses: (old?.misses || 0) + 1, clean: 0, first: old?.first || day, last: day };
  return true;
}
function mistakeEntries(state, solid = false) {
  return Object.entries(state.mistakes || {}).filter(([, r]) => solid ? r.clean >= 2 : r.clean < 2)
    .sort((a, b) => a[1].clean - b[1].clean || b[1].last.localeCompare(a[1].last) || a[0].localeCompare(b[0]));
}
function mistakesCard() {
  const weak = mistakeEntries(S).length, solid = mistakeEntries(S, true).length;
  return h("section", { class: "card mistake-card" },
    h("div", { class: "mistake-card-icon", html: icon("target"), "aria-hidden": "true" }),
    h("div", { class: "mistake-card-copy" }, h("h2", {}, LX("Работа над ошибками", "Қателермен жұмыс", "Hata çalışması")),
      h("p", { class: "muted small" }, weak ? LX(`Что повторить: ${weak} · закреплено: ${solid}`, `Қайталау керек: ${weak} · бекітілді: ${solid}`, `Tekrar edilecek: ${weak} · pekiştirilen: ${solid}`) : LX("Здесь появятся задания, в которых вы ошиблись. Повторяйте их в своём темпе.", "Мұнда қате орындалған тапсырмалар пайда болады. Өз қарқыныңызбен қайталаңыз.", "Yanlış yaptığınız alıştırmalar burada görünecek. Kendi temponuzda tekrar edin."))),
    h("div", { class: "mistake-card-actions" }, weak ? h("a", { class: "btn", href: "#/mistakes/train" }, LX("Короткая тренировка", "Қысқа жаттығу", "Kısa alıştırma")) : null,
      h("a", { class: "btn ghost", href: "#/mistakes" }, LX("Все задания", "Барлық тапсырмалар", "Tüm alıştırmalar"))));
}
async function resolveMistake(id) {
  if (id.startsWith("t:")) {
    const tr = TRAINERS.find(t => t.id === id.slice(2));
    if (!tr) return null;
    const sec = ["tajweed", "madd"].includes(tr.id) ? "tajweed" : "alphabet";
    return { id, title: L({ kk: tr.t[0], ru: tr.t[1], tr: tr.t[2] }),
      source: LX("Тема тренажёра · новый вопрос при повторении", "Жаттығу тақырыбы · қайталауда жаңа сұрақ", "Alıştırma konusu · tekrarda yeni soru"),
      href: "#/mistakes/explain/" + encodeURIComponent(id), reference: "#/ref/" + sec, make: () => tr.make() };
  }
  const m = /^(l|q):(\d+):(\d+)(?::(\d+))?$/.exec(id);
  if (!m) return null;
  const n = +m[2], meta = COURSE.lessons[n - 1], mod = moduleOf(n);
  if (!meta || !mod) return null;
  const lesson = (await loadModule(mod.id)).find(l => l.n === n), block = lesson?.blocks[+m[3]];
  const question = m[1] === "q" ? (block?.type === "test" ? block.items[+m[4]] : null) : block?.type === "ex" ? block : null;
  if (!question || !["mcq", "tap", "sort", "order"].includes(question.kind)) return null;
  return { id, title: L(meta.title), source: LX(`Урок ${n} · задание ${+m[3] + 1}${m[4] === undefined ? "" : ` · вопрос ${+m[4] + 1}`}`, `Сабақ ${n} · тапсырма ${+m[3] + 1}`, `Ders ${n} · alıştırma ${+m[3] + 1}`),
    question, href: `#/lesson/${n}/theory`, make: () => question };
}
async function pageMistakes(v, mode, only) {
  const title = LX("Работа над ошибками", "Қателермен жұмыс", "Hata çalışması");
  v.append(pageHead(title, LX("Два самостоятельных правильных ответа закрепляют задание. Новая ошибка возвращает его на повторение.", "Екі дербес дұрыс жауап тапсырманы бекітеді. Жаңа қате оны қайталауға қайтарады.", "İki bağımsız doğru yanıt alıştırmayı pekiştirir. Yeni hata onu tekrara geri getirir."), learnTabs("practice")));
  if (mode === "train") return mistakeSession(v, only);
  if (mode === "explain") {
    const item = only && await resolveMistake(only);
    if (!v.isConnected) return;
    if (!item) return notFound(v);
    const q = item.make(), theory = q.hint || esc(LX("Собирайте слово справа налево. Прослушайте запись, сравните каждую букву с алфавитом и повторите без подсказки.", "Сөзді оңнан солға құрастырыңыз. Жазбаны тыңдап, әр әріпті әліпбимен салыстырыңыз және көмексіз қайталаңыз.", "Kelimeyi sağdan sola kurun. Kaydı dinleyin, her harfi alfabeyle karşılaştırın ve ipucusuz tekrar edin."));
    v.append(h("section", { class: "card read stack" }, h("h2", {}, item.title),
      h("p", { class: "muted small" }, LX("Разбор темы на примерах. В тренировке будет новый вопрос.", "Тақырыпты мысалдармен талдау. Жаттығуда жаңа сұрақ болады.", "Konunun örneklerle açıklaması. Alıştırmada yeni soru olacak.")),
      h("div", { class: "mistake-theory", html: theory }),
      h("div", { class: "mistake-item-actions" }, h("a", { class: "btn ghost", href: item.reference || item.href }, LX("Справочник", "Анықтамалық", "Başvuru")),
        h("a", { class: "btn", href: "#/mistakes/train/" + encodeURIComponent(item.id) }, LX("Повторить задание", "Тапсырманы қайталау", "Alıştırmayı tekrar et"))))); return;
  }
  const solid = mode === "solid", weak = mistakeEntries(S), strong = mistakeEntries(S, true), entries = solid ? strong : weak;
  v.append(h("nav", { class: "tabs mistake-tabs", "aria-label": title },
    [[false, LX("Что повторить", "Қайталау керек", "Tekrar edilecek"), weak.length], [true, LX("Закреплено", "Бекітілді", "Pekiştirilen"), strong.length]].map(([done, label, count]) =>
      h("a", { class: "tog", href: done ? "#/mistakes/solid" : "#/mistakes", "aria-current": done === solid ? "page" : "false" }, `${label} · ${count}`))));
  if (!entries.length) {
    v.append(h("section", { class: "card stack mistake-empty" + (solid ? "" : " empty-pic") }, solid ? null : h("span", { class: "has-pic big", "aria-hidden": "true", html: pic("pusto-oshibki") }), h("h2", {}, solid ? LX("Пока нет закреплённых заданий", "Бекітілген тапсырмалар әзірге жоқ", "Henüz pekiştirilen alıştırma yok") : LX("Список для повторения пуст", "Қайталау тізімі бос", "Tekrar listesi boş")),
      h("p", { class: "muted" }, solid ? LX("Ответьте на задание из списка ошибок верно дважды, и оно появится здесь.", "Қателер тізіміндегі тапсырмаға екі рет дұрыс жауап берсеңіз, ол осында шығады.", "Hata listesindeki bir alıştırmayı iki kez doğru yanıtlayınca burada görünür.")
        : LX("Здесь появятся задания, в которых вы ошиблись. Ответьте на каждое верно дважды, и оно уйдёт в «Закреплено».", "Мұнда қателескен тапсырмаларыңыз шығады. Әрқайсысына екі рет дұрыс жауап берсеңіз, ол «Бекітілді» бөліміне өтеді.", "Yanlış yaptığınız alıştırmalar burada görünür. Her birini iki kez doğru yanıtlayınca «Pekiştirilen» bölümüne geçer.")),
      h("a", { class: "btn", href: "#/practice" }, T("trainers")))); return;
  }
  if (!solid) v.append(h("div", { class: "mistake-start" }, h("a", { class: "btn", href: "#/mistakes/train" }, LX(`Повторить: ${Math.min(5, entries.length)} ${plRu(Math.min(5, entries.length), "задание", "задания", "заданий")}`, `${Math.min(5, entries.length)} тапсырмаға дейін қайталау`, `En fazla ${Math.min(5, entries.length)} alıştırmayı tekrar et`)),
    h("p", { class: "muted small" }, LX("Без новых очков и изменения результатов уроков.", "Жаңа ұпайсыз, сабақ нәтижелері өзгермейді.", "Yeni puan verilmez, ders sonuçları değişmez."))));
  const list = h("div", { class: "mistake-list" }); v.append(list);
  const resolved = await Promise.all(entries.map(async ([id, r]) => [await resolveMistake(id), r]));
  if (!v.isConnected) return;
  let unavailable = 0;
  for (const [item, r] of resolved) {
    if (!item) { unavailable++; continue; }
    list.append(h("article", { class: "card mistake-item" }, h("div", { class: "mistake-item-top" },
      h("span", { class: "pill" }, solid ? LX("Закреплено", "Бекітілді", "Pekiştirildi") : LX(`Верно без подсказки: ${r.clean} / 2`, `Көмексіз дұрыс: ${r.clean} / 2`, `İpucusuz doğru: ${r.clean} / 2`)),
      h("span", { class: "muted small" }, LX(`Попыток с ошибкой: ${r.misses}`, `Қате әрекеттер: ${r.misses}`, `Hatalı deneme: ${r.misses}`))),
      h("h2", {}, item.title), h("p", { class: "muted small" }, item.source), item.question ? mdEl(item.question.q) : null,
      h("div", { class: "mistake-item-actions" }, h("a", { class: "btn ghost", href: item.href }, LX("Открыть объяснение", "Түсіндірмені ашу", "Açıklamayı aç")),
        h("a", { class: "btn", href: "#/mistakes/train/" + encodeURIComponent(item.id) }, LX("Повторить задание", "Тапсырманы қайталау", "Alıştırmayı tekrar et")))));
  }
  if (unavailable) list.append(h("p", { class: "muted" }, LX(`Недоступных заданий: ${unavailable}. Сохранённая ссылка больше не соответствует курсу.`, `Қолжетімсіз тапсырмалар: ${unavailable}. Сілтеме курсқа сәйкес емес.`, `Kullanılamayan alıştırma: ${unavailable}. Kaydedilen bağlantı artık dersle eşleşmiyor.`)));
}
async function mistakeSession(v, only) {
  const ids = only ? (Object.hasOwn(S.mistakes || {}, only) ? [only] : []) : mistakeEntries(S).slice(0, 5).map(([id]) => id);
  const items = (await Promise.all(ids.map(resolveMistake))).filter(Boolean);
  if (!v.isConnected) return;
  const box = h("section", { class: "read mistake-session", tabindex: "-1" }); v.append(box);
  let i = 0, correct = 0;
  const step = () => {
    if (!v.isConnected) return;
    stopAudio(); box.innerHTML = "";
    if (i >= items.length) {
      box.append(h("div", { class: "card stack result" }, h("h2", {}, items.length ? LX("Тренировка завершена", "Жаттығу аяқталды", "Alıştırma tamamlandı") : LX("Нет доступных заданий", "Қолжетімді тапсырма жоқ", "Kullanılabilir alıştırma yok")),
        items.length ? h("p", { class: "big" }, `${correct} / ${items.length}`) : null,
        h("p", { class: "muted" }, LX("Самостоятельные верные ответы учтены. К оставшимся заданиям можно вернуться позже.", "Дербес дұрыс жауаптар есептелді. Қалған тапсырмаларға кейін оралуға болады.", "Bağımsız doğru yanıtlar kaydedildi. Kalan alıştırmalara sonra dönebilirsiniz.")),
        h("a", { class: "btn", href: "#/mistakes" }, LX("Мои задания", "Менің тапсырмаларым", "Alıştırmalarım")), h("a", { class: "btn ghost", href: "#/" }, T("home")))); return;
    }
    const item = items[i], q = item.make(); let answered = false;
    box.append(h("div", { class: "tprog" }, h("span", {}, LX(`Задание ${i + 1} из ${items.length}`, `${items.length} тапсырманың ${kkN(i + 1, 2)}`, `${items.length} alıştırmadan ${i + 1}.`)), h("a", { href: "#/mistakes" }, LX("Завершить", "Аяқтау", "Bitir"))),
      h("progress", { class: "study-meter", max: items.length, value: i, "aria-label": titleForMistakeProgress() }),
      h("p", { class: "muted small" }, item.source));
    const status = h("p", { class: "small mistake-answer-status", role: "status", "aria-live": "polite" });
    const next = h("button", { class: "btn", type: "button", hidden: "", onclick: () => { if (!answered) return; i++; step(); box.focus({ preventScroll: true }); box.scrollIntoView({ block: "start" }); } }, i + 1 === items.length ? LX("Результат", "Нәтиже", "Sonuç") : LX("Следующее задание", "Келесі тапсырма", "Sonraki alıştırma"));
    const el = exEl(q, "mistake", null, { noTag: true, single: true, mistakeRef: item.id, onDone: good => {
      if (answered) return; answered = true; if (good) correct++; next.hidden = false;
      if (!good && q.hint) status.before(h("div", { class: "hint-box in", html: q.hint }));
      const r = S.mistakes[item.id];
      status.textContent = r.clean >= 2 ? LX("Закреплено: 2 / 2", "Бекітілді: 2 / 2", "Pekiştirildi: 2 / 2") : LX(`Верно без подсказки: ${r.clean} / 2. Продолжим в следующей тренировке.`, `Көмексіз дұрыс: ${r.clean} / 2. Келесі жаттығуда жалғастырамыз.`, `İpucusuz doğru: ${r.clean} / 2. Sonraki çalışmada devam edelim.`);
    } });
    if (q.promptHTML) el.querySelector(".q").after(h("div", { class: promptCls(q.promptHTML), html: q.promptHTML }));
    if (q.listen) { const b = h("button", { class: "btn ghost", type: "button", onclick: () => playURL(wordURL(q.listen), b), html: icon("sound") + esc(T("play")) }); el.querySelector(".q").after(b); }
    box.append(el, status, h("div", { class: "mistake-item-actions" }, h("a", { class: "btn ghost", href: item.href }, LX("Открыть объяснение", "Түсіндірмені ашу", "Açıklamayı aç")), next));
  };
  step();
}
function titleForMistakeProgress() { return LX("Прогресс тренировки", "Жаттығу прогресі", "Alıştırma ilerlemesi"); }

/* ───── упражнения ───── */
let exCounter = 0;
// кнопка подсказки — внутри рамки с буквой, справа сверху (если рамка есть)
function hintIntoPrompt(el) {
  const hb = el.querySelector(".q .hint-b"), pr = el.querySelector(".prompt");
  if (hb && pr) { pr.classList.add("has-hint"); pr.append(hb); }
}
function exEl(b, key, ctx, opts = {}) {
  const restored = !!(ctx && S.ex["e" + key]);
  const el = h("div", { class: "ex" + (restored ? " solved" : "") });
  const head = h("div", { class: "q" });
  if (!opts.noTag) head.append(h("span", { class: "tag" }, ++exCounter));
  head.append(mdEl(b.q));
  el.append(head);
  const fb = h("div", { class: "fb" + (restored ? " ok" : ""), role: "status", "aria-live": "polite" }, restored ? LX("Уже выполнено. Можно повторить.", "Орындалды. Қайталауға болады.", "Tamamlandı. Tekrar edebilirsiniz.") : "");
  const mistakeRef = opts.mistakeRef || (ctx?.n && /^\d+\.\d+$/.test(key) ? "l:" + key.replace(".", ":") : null);
  let hadMistake = false, settled = false, hinted = false, hitAt = null;
  el.mistakeHint = () => { hinted = true; };
  const pin = x => { hitAt = x; el.hitAt = x; }; // откуда взлетят «+очки»
  const wrong = () => { if (!settled && !hadMistake) { hadMistake = true; if (mistakeRef) { recordMistake(S, mistakeRef, false, today()); save(); } } };
  const done = (xp = 5) => { if (settled) return; settled = true;
    if (mistakeRef && !hadMistake && !hinted && recordMistake(S, mistakeRef, true, today())) save();
    el.classList.add("solved"); if (ctx && ctx.onSolve) ctx.onSolve("e" + key, hitAt && hitAt.isConnected ? hitAt : el, xp); if (opts.onDone) opts.onDone(true); };
  const fail = () => { if (settled) return; settled = true; if (opts.onDone) opts.onDone(false); };
  if (b.kind === "mcq") {
    if (b.prompt) el.append(h("div", { class: promptCls(b.prompt) }, b.prompt));
    const box = h("div", { class: "opts" });
    let tries = 0, over = false;
    b.options.forEach((o, i) => {
      const btn = h("button", { class: "opt" + (o.ar ? " ar-o" : ""), type: "button" });
      if (o.ar) btn.textContent = o.ar; else btn.innerHTML = md(o.t).replace(/^<p>|<\/p>$/g, "");
      btn.onclick = () => {
        if (over) return;
        if (i === b.answer) {
          over = true; pin(btn); btn.classList.add("right"); fb.className = "fb ok"; fb.innerHTML = esc(T("right")) + (b.explain ? " " + md(b.explain).replace(/<\/?p>/g, "") : "");
          done(tries ? 2 : 5);
        } else {
          wrong(); tries++; btn.classList.add("wrong"); fb.className = "fb bad"; fb.textContent = opts.single ? LX("Неверно. Правильный ответ выделен.", "Қате. Дұрыс жауап белгіленді.", "Yanlış. Doğru cevap işaretlendi.") : T("wrongTry");
          if (!opts.single) {
            if (b.explain) fb.append(h("div", { class: "fb-explain", html: md(b.explain) }));
            else {
              const answer = b.options[b.answer];
              fb.append(h("details", { class: "fb-explain" }, h("summary", {}, LX("Показать подсказку", "Көмекті көрсету", "İpucu göster")),
                h("p", {}, LX("Верный вариант: ", "Дұрыс нұсқа: ", "Doğru seçenek: "), h("span", { class: answer.ar ? "ar" : "", html: answer.ar ? esc(answer.ar) : mdInline(answer.t) })),
                h("p", {}, LX("Сравните его со своим ответом. К правилу можно вернуться на шаге «Объяснение».", "Оны өз жауабыңызбен салыстырыңыз. Ережеге «Түсіндіру» қадамында оралуға болады.", "Kendi yanıtınızla karşılaştırın. Kurala Açıklama adımında dönebilirsiniz."))));
            }
          }
          if (opts.single) {
            over = true; box.children[b.answer].classList.add("right");
            const correct = b.options[b.answer];
            fb.append(h("p", {}, LX("Верный ответ: ", "Дұрыс жауап: ", "Doğru yanıt: "), h("span", { class: correct.ar ? "ar" : "", html: correct.ar ? esc(correct.ar) : mdInline(correct.t) })));
            if (b.explain) fb.append(h("div", { class: "fb-explain", html: md(b.explain) }));
            fail();
          }
        }
      };
      box.append(btn);
    });
    el.append(fitOpts(box), fb);
  } else if (b.kind === "tap") {
    const tg = b.targets || [b.target];
    const need = b.grid.filter(x => tg.includes(x)).length;
    let got = 0;
    const g = h("div", { class: "tapgrid", style: `--tc:${Math.min(b.cols || 8, 8)}` });
    const cnt = h("div", { class: "counter" }, `${T("found")}: 0 / ${need}`);
    b.grid.forEach(x => {
      const bt = h("button", { type: "button" }, x);
      bt.onclick = () => {
        if (settled || bt.classList.contains("hit")) return;
        if (tg.includes(x)) { pin(bt); bt.classList.add("hit"); got++; cnt.textContent = `${T("found")}: ${got} / ${need}`; if (got === need) { fb.className = "fb ok"; fb.textContent = T("allFound"); done(); } }
        else { wrong(); bt.classList.add("miss"); setTimeout(() => bt.classList.remove("miss"), 500); if (opts.single) { fb.className = "fb bad"; fb.textContent = T("wrongTry"); fail(); } }
      };
      g.append(bt);
    });
    el.append(g, cnt, fb);
  } else if (b.kind === "sort") {
    const items = shuffle(b.items);
    let i = 0, errors = 0;
    const cur = h("div", { class: "cur" });
    const cats = h("div", { class: "cats" });
    const doneRow = h("div", { class: "done" });
    const show = () => { cur.textContent = i < items.length ? items[i].ar : ""; };
    b.cats.forEach((c, ci) => {
      const bt = h("button", { class: "opt", type: "button" }, L(c));
      bt.onclick = () => {
        if (settled || i >= items.length) return;
        if (items[i].cat === ci) {
          const sp = h("span", { title: L(c) }, items[i].ar); doneRow.append(sp); pin(sp); i++; fb.className = "fb"; fb.textContent = "";
          show();
          if (i >= items.length) { fb.className = "fb ok"; fb.textContent = T("right"); cats.hidden = true; done(errors ? 3 : 5); }
        } else { wrong(); errors++; bt.classList.add("wrong"); setTimeout(() => bt.classList.remove("wrong"), 400); fb.className = "fb bad"; fb.textContent = T("wrongTry"); if (opts.single) { cats.hidden = true; fail(); } }
      };
      cats.append(bt);
    });
    show();
    el.append(h("div", { class: "sortq" }, cur, fitOpts(cats), doneRow), fb);
  } else if (b.kind === "order") {
    const box = h("div", { class: "ordr" });
    const slots = h("div", { class: "slots" });
    const pieces = h("div", { class: "pieces" });
    let built = [];
    if (b.tr || b.loc) {
      const r = h("div", { class: "row", style: "justify-content:center;margin-top:10px" });
      if (b.tr) r.append(h("span", { class: "pill primary" }, L(b.tr)));
      if (b.loc) { const pb = h("button", { class: "iconbtn", html: icon("sound"), title: T("play") }); pb.onclick = () => playURL(wordURL(b.loc), pb); r.append(pb); }
      box.append(r);
    }
    const order = shuffle(b.pieces.map((p, i) => [p, i]));
    const btns = []; let auto = 0; // сброс после ошибки: нажали «Сбросить» раньше — второй раз набранное не стираем
    const reset = () => { clearTimeout(auto); if (settled) return; built = []; slots.textContent = ""; btns.forEach(x => x.disabled = false); };
    order.forEach(([p, i]) => {
      const bt = h("button", { type: "button" }, p);
      bt.onclick = () => {
        if (settled) return; bt.disabled = true; built.push(i); slots.append(h("span", {}, p));
        if (built.length === b.pieces.length) {
          const ok = built.every((v, k) => b.pieces[v] === b.pieces[k]);
          if (ok) { slots.textContent = b.answer; pin(slots); fb.className = "fb ok"; fb.textContent = T("right"); pieces.hidden = resetRow.hidden = true; done(); }
          else { wrong(); fb.className = "fb bad"; fb.textContent = T("wrongTry"); if (!opts.single) auto = routeDelay(reset, 700); if (opts.single) { fail(); resetB.disabled = true; } }
        }
      };
      btns.push(bt); pieces.append(bt);
    });
    const resetB = h("button", { class: "btn ghost", type: "button", style: "min-height:38px", onclick: reset }, T("reset")), resetRow = h("div", { class: "row ordr-r" }, resetB);
    box.append(slots, pieces, resetRow);
    el.append(h("p", { class: "muted small", style: "margin-top:6px" }, T("orderHint")), box, fb);
  }
  return el;
}

/* ───── контрольная ───── */
// контрольная: вопросы и варианты перемешиваются при каждой попытке, вопросы добираются из заданий модуля (b.bank),
// на вопрос TEST_SEC секунд, порог не ниже 80% (итоговый экзамен — 85%), после неудачи сначала разбор ошибок, потом новая попытка
function testEl(b, key, ctx) {
  const box = h("div", { class: "test strict", tabindex: "-1" });
  const final = /^110\./.test(key);
  const passPct = Math.max(b.pass || 0, final ? 85 : 80);
  const size = Math.max(b.items.length, Math.min(final ? 30 : 20, b.items.length + (b.bank || []).length));
  const timers = { t: null }; const stop = () => { if (timers.t != null && typeof clearInterval === "function") clearInterval(timers.t); timers.t = null; };
  if (typeof onRouteLeave === "function") onRouteLeave(stop);
  // вариант ответа в новом порядке; номер верного пересчитывается
  const mixOpts = it => { if (it.kind !== "mcq" || !Array.isArray(it.options)) return it; const order = shuffle(it.options.map((_, k) => k)); return Object.assign({}, it, { options: order.map(k => it.options[k]), answer: order.indexOf(it.answer) }); };
  const answerText = it => it.kind === "mcq" && it.options ? (it.options[it.answer]?.ar || L(it.options[it.answer]?.t)) : "";
  const intro = () => {
    box.innerHTML = ""; const best = S.tests[key];
    box.append(h("h3", {}, T("testTitle")),
      h("p", { class: "muted", style: "margin:6px 0 10px" }, `${size} ${LX("вопросов", "сұрақ", "soru")} · ${LX("сдать", "өту", "geçme")}: ${passPct}%${best != null ? ` · ${T("best")}: ${best}%` : ""}`),
      h("ul", { class: "test-rules" },
        h("li", {}, LX("Вопросы и варианты каждый раз в новом порядке", "Сұрақтар мен нұсқалар әр жолы жаңа ретпен", "Sorular ve seçenekler her seferinde yeni sırada")),
        h("li", {}, LX(`На вопрос ${TEST_SEC} секунд, ответ — с первой попытки`, `Сұраққа ${TEST_SEC} секунд, жауап — бірінші реттен`, `Soru başına ${TEST_SEC} saniye, cevap ilk denemede`)),
        h("li", {}, LX("Без подсказок; после неудачи — разбор ошибок, затем новая попытка", "Кеңессіз; сәтсіз болса — қатені талдау, сосын жаңа әрекет", "İpucu yok; başarısız olursa önce hata analizi, sonra yeni deneme"))),
      h("button", { class: "btn", onclick: run }, T("testStart")));
  };
  const run = () => {
    const base = b.items.map((it, k) => ({ it, ref: ctx?.n ? "q:" + key.replace(".", ":") + ":" + k : null }));
    const extra = shuffle(b.bank || []).slice(0, Math.max(0, size - base.length)).map(x => ({ it: x.it, ref: x.ref }));
    const qs = shuffle(base.concat(extra)).map(q => ({ it: mixOpts(q.it), ref: q.ref }));
    let i = 0, score = 0; const wrong = [];
    const step = () => {
      stop(); box.innerHTML = "";
      if (i >= qs.length) return finish(score, qs.length, wrong);
      const q = qs[i];
      const clock = h("span", { class: "num t-clock" }, secS(TEST_SEC));
      box.append(h("div", { class: "tprog" }, h("span", {}, `${T("question")} ${i + 1} / ${qs.length}`), clock, h("span", { class: "num" }, `${score} ✓`)),
        h("div", { class: "bar" }, h("i", { style: `width:${i / qs.length * 100}%` })));
      let answered = false;
      const next = h("button", { class: "btn test-next", type: "button", hidden: "", onclick: () => { if (!answered) return; i++; step(); focusLessonContent(box); } },
        i + 1 === qs.length ? LX("Показать результат", "Нәтижені көрсету", "Sonucu göster") : LX("Следующий вопрос", "Келесі сұрақ", "Sonraki soru"));
      const settle = (ok, timeout) => { if (answered) return; answered = true; stop(); if (ok) score++; else wrong.push({ it: q.it, timeout }); next.hidden = false; };
      const el = exEl(q.it, key + "q" + i, null, { noTag: true, single: true, mistakeRef: q.ref, onDone: ok => settle(ok, false) });
      box.append(el, next);
      if (typeof setInterval === "function") {
        let left = TEST_SEC;
        timers.t = setInterval(() => {
          left--; clock.textContent = secS(left); clock.classList.toggle("low", left <= 10);
          if (left > 0 || answered) return;
          if (q.ref && typeof recordMistake === "function") { recordMistake(S, q.ref, false, today()); save(); }
          el.classList.add("timeout"); settle(false, true);
          el.append(h("p", { class: "fb bad" }, LX("Время вышло.", "Уақыт бітті.", "Süre doldu.") + (answerText(q.it) ? " " + LX("Верный ответ: ", "Дұрыс жауап: ", "Doğru cevap: ") + answerText(q.it) : "")));
        }, 1000);
      }
    };
    step(); focusLessonContent(box);
  };
  const finish = (score, total, wrong) => {
    const pct = Math.round(score / total * 100), pass = pct >= passPct;
    S.tests[key] = Math.max(S.tests[key] || 0, pct); save();
    if (pass && ctx) ctx.onSolve("test" + key, box, 30);
    checkBadges();
    const again = h("button", { class: "btn ghost", onclick: run }, T("again"));
    const rows = wrong.map(w => {
      const reveal = h("i", {}, LX("показать верный ответ", "дұрыс жауапты көрсету", "doğru cevabı göster"));
      const row = h("button", { type: "button", class: "t-miss" }, h("span", { class: "t-q", html: mdInline(w.it.q) + (w.it.prompt ? ` <span class="ar">${esc(w.it.prompt)}</span>` : "") }),
        h("span", { class: "t-a" }, w.timeout ? LX("время вышло · ", "уақыт бітті · ", "süre doldu · ") : "", reveal));
      row.onclick = () => { if (row.opened) return; row.opened = true; row.classList.add("open"); const a = answerText(w.it); reveal.textContent = a ? LX("верно: ", "дұрысы: ", "doğrusu: ") + a : LX("повторите эту тему в уроке", "бұл тақырыпты сабақта қайталаңыз", "bu konuyu derste tekrar edin");
        if (!pass && rows.every(r => r.opened)) { again.disabled = false; again.textContent = T("again"); } };
      return row;
    });
    if (!pass && rows.length) { again.disabled = true; again.textContent = LX("Сначала откройте все ошибки", "Алдымен барлық қатені ашыңыз", "Önce tüm hataları açın"); }
    box.innerHTML = "";
    box.append(h("div", { class: "result" }, h("div", { class: "big", style: `color:${pass ? "var(--ok)" : "var(--bad)"}` }, pct + "%"),
      h("p", { class: "muted small" }, LX(`Верно ${score} из ${total} · нужно ${passPct}%`, `${kkN(total, 0)} ${score} дұрыс · ${passPct}% керек`, `${total} sorudan ${score} doğru · %${passPct} gerekli`)),
      h("p", {}, pass ? T("testPass") : T("testFail")),
      rows.length ? h("div", { class: "t-misses" }, h("b", {}, LX("Разбор ошибок", "Қателерді талдау", "Hata analizi")), rows) : null,
      again));
  };
  intro();
  return box;
}
const secS = n => n + LX(" с", " с", " sn");
const TEST_SEC = 60; // секунд на вопрос в контрольных и экзаменах
// вопросы контрольной добираются из заданий с выбором ответа в уроках модуля (до урока контрольной)
async function testBank(n, M) {
  const mods = n === 110 ? [1, 2, 3, 4] : [M.id];
  const lists = await Promise.all(mods.map(loadModule));
  return lists.flat().filter(l => l.n < n).flatMap(l => l.blocks.map((b, k) => [b, k, l.n]))
    .filter(([b]) => b.type === "ex" && b.kind === "mcq" && Array.isArray(b.options) && b.options.length >= 3)
    .map(([b, k, ln]) => ({ it: b, ref: `l:${ln}:${k}` }));
}

/* ═════════════ аяты ═════════════ */
// iOS после поворота экрана иногда не перерисовывает страницу (остаётся раскладка горизонтального экрана),
// пока не коснёшься экрана. Принудительно перерисовываем: пересчёт раскладки + микропрокрутка.
(() => { if (typeof window === "undefined" || !window.addEventListener) return;
  let lastW = window.innerWidth, t1 = 0, t2 = 0;
  const repaint = () => {
    const de = document.documentElement, b = document.body; if (!b) return;
    de.classList.add("rotating"); setTimeout(() => de.classList.remove("rotating"), 1200);
    b.style.display = "none"; void b.offsetHeight; b.style.display = "";
    const y = window.scrollY; window.scrollTo(0, y + 1); window.scrollTo(0, y);
    window.dispatchEvent(new Event("scroll"));
  };
  const onChange = () => { clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(repaint, 60); t2 = setTimeout(repaint, 450); };
  window.addEventListener("orientationchange", onChange);
  if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", onChange);
  window.addEventListener("resize", () => { if (Math.abs(window.innerWidth - lastW) > 80) { lastW = window.innerWidth; onChange(); } });
})();
const BASMALA = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
const spansHTML = sp => sp.map(([t, r]) => r ? `<span class="tj" style="color:${RC(r)}">${esc(t)}</span>` : esc(t)).join("");
const spansTarget = sp => sp.map(([t, r]) => r ? `<span class="tgt">${esc(t)}</span>` : esc(t)).join("");
// плитка с арабским в упражнении: букве и короткому слогу — квадрат, длинному слову и двум словам — широкая плитка с буквами помельче
const promptCls = t => { const s = String(t).replace(/<[^>]*>/g, ""), n = s.replace(/[^\u0621-\u064A\u0671 ]/g, "").trim().length + (/\u0636[\u064B-\u0652\u06E1]*$/.test(s) ? 1 : 0); return "prompt" + (n > 14 ? " wide w3" : n > 8 ? " wide w2" : n > 3 ? " wide" : ""); };
function ayahWordsHTML(sp) {
  // разбить спаны на слова, сохраняя раскраску
  const words = [[]];
  for (const [t, r] of sp) {
    const parts = t.split(" ");
    parts.forEach((p, k) => { if (k > 0) words.push([]); if (p) words[words.length - 1].push([p, r]); });
  }
  return words.filter(w => w.length);
}
// перевод слов по тапу — только турецкий (проверенный набор QUL): data/wbw/NNN.json, аят → [слова]; ru/kk убраны до проверки
const WBWC = {};
// подсказки у слов и правил уходят так же плавно, как появляются
function tipGo(el) {
  if (!el || el.dataset.go) return; el.dataset.go = "1";
  if (!el.isConnected || !el.animate) { el.remove(); return; }
  el.style.pointerEvents = "none";
  const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.animate(quiet ? { opacity: [1, 0] } : { opacity: [1, 0], transform: ["none", "translateY(-6px) scale(.98)"] }, { duration: 170, easing: "ease-in", fill: "forwards" }).finished.catch(() => {}).then(() => el.remove());
}
const loadWbw = n => WBWC[n] || (WBWC[n] = fetchJSON(`data/wbw/${pad3(n)}.json`).catch(e => { delete WBWC[n]; throw e; }));
async function showGloss(sp, s, a, i, arText, words) {
  // тап по слову в режиме чтения: подсказка с переводом (если есть) и кнопкой «прослушать»; звук сам не включается
  document.querySelectorAll(".wbw-tip").forEach(tipGo);
  let d = null; try { d = await loadWbw(s); } catch (e) {}
  if (!sp.isConnected) return;
  document.querySelectorAll(".wbw-tip").forEach(tipGo);
  const g = d && d[a - 1] && d[a - 1][i];
  const gl = S.lang === "tr" ? (Array.isArray(g) ? g[2] : g) : null;
  const play = h("button", { class: "wbw-play", type: "button", html: icon("play") + `<span>${esc(LX("Прослушать", "Тыңдау", "Dinle"))}</span>` });
  play.onclick = e => { e.stopPropagation(); playURL(wordURL(`${s}:${a}:${i + 1}`, words), sp); };
  const tip = h("div", { class: "wbw-tip", role: "status" }, h("span", { class: "ar", lang: "ar" }, arText), gl ? h("b", {}, gl) : "", play);
  document.body.append(tip);
  const z = uiZ(), r = rectOf(sp), w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(innerWidth / z - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  tip.style.top = (r.bottom + window.scrollY / z + 6) + "px";
  const off = e => { if (!tip.contains(e.target) && e.target !== sp && !sp.contains(e.target)) { tipGo(tip); document.removeEventListener("pointerdown", off, true); } };
  routeDelay(() => document.addEventListener("pointerdown", off, true), 0);
  onRouteLeave(() => { tip.remove(); document.removeEventListener("pointerdown", off, true); });
}
/* «Скрыть»: плитка отклеивается от слова, как наклейка, и ложится обратно при повторном нажатии.
   Двигается только слой поверх слова, внутри границ плитки: сам текст и соседние слова не меняются. */
const peelNow = new WeakMap();
function peelFrames(w, h) {
  const a = Math.min(.95, Math.atan2(h, w) * .75), dx = -Math.cos(a), dy = -Math.sin(a), N = 20, L = w + h;
  const max = w * -dx + h * -dy, box = [[0, 0], [w, 0], [w, h], [0, h]];
  const poly = p => `polygon(${p.map(q => q[0].toFixed(1) + "px " + q[1].toFixed(1) + "px").join(",")})`;
  // часть плитки по одну сторону сгиба: всегда 8 точек, чтобы кадры переходили друг в друга
  const part = (s, side) => {
    const out = [];
    box.forEach((p, i) => {
      const q = box[(i + 1) % 4], sp = s(p) * side, sq = s(q) * side, k = sp / (sp - sq), x = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      out.push(sp >= 0 ? p : sq >= 0 ? x : null, sq >= 0 ? q : sp >= 0 ? x : null);
    });
    let last = out.filter(Boolean).pop() || (side > 0 ? box[0] : box[2]);
    return out.map(p => last = p || last);
  };
  const rest = [], shade = [], back = [], fold = [];
  for (let i = 0; i <= N; i++) {
    const t = max * i / N, s = p => (p[0] - w) * dx + (p[1] - h) * dy - t;
    const flap = part(s, -1).map(p => { const k = -2 * s(p); return [p[0] + k * dx, p[1] + k * dy]; });
    const at = (u, v) => [w + t * dx - dy * u + dx * v, h + t * dy + dx * u + dy * v];
    rest.push({ clipPath: poly(part(s, 1)) }); back.push({ clipPath: poly(flap) });
    shade.push({ clipPath: poly(flap.map(p => [p[0] + dx * 5, p[1] + dy * 5])) });
    fold.push({ clipPath: poly([at(-L, 0), at(L, 0), at(L, 1.6), at(-L, 1.6)]) });
  }
  return { rest, shade, back, fold };
}
function peelWord(sp, open) {
  const now = peelNow.get(sp);
  if (now) { if (now.open !== open) { now.open = open; now.anims.forEach(a => a.reverse()); } return; } // нажали на ходу — разворачиваем с того же места
  if (sp.classList.contains("peek") === open) return;
  const r = sp.getBoundingClientRect(), z = sp.offsetWidth ? r.width / sp.offsetWidth : 1, w = r.width / z, h2 = r.height / z;
  if (!sp.animate || !w) { sp.classList.toggle("peek", open); return; }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, ms = reduce ? 140 : open ? 420 : 320;
  const frames = reduce ? { rest: [{ opacity: 1 }, { opacity: 0 }] } : peelFrames(w, h2);
  const layer = h("i", { class: "peel", "aria-hidden": "true", style: `width:${w}px;height:${h2}px` });
  const st = { open, anims: Object.entries(frames).map(([k, f]) => {
    const e = h("i", { class: "peel-" + k }); layer.append(e);
    return e.animate(f, { duration: ms, easing: reduce ? "linear" : "cubic-bezier(.4,.3,.25,1)", fill: "both" });
  }) };
  peelNow.set(sp, st); sp.append(layer); sp.classList.add("peek");
  if (!open) st.anims.forEach(a => a.reverse());
  st.anims[0].onfinish = () => { if (!st.open) sp.classList.remove("peek"); layer.remove(); peelNow.delete(sp); };
}
function ayahLine(sura, ay, mode = 0, peek, listen = false) {
  // listen: в уроках нажатие на слово сразу включает запись чтеца (на любом языке)
  const at = h("div", { class: "at", lang: "ar" });
  const ws = ayahWordsHTML(ay.sp), plainW = ws.map(w => w.map(x => x[0]).join(""));
  ws.forEach((w, i) => {
    const html = w.map(([t, r]) => r ? `<span class="tj" style="color:${RC(r)}">${esc(t)}</span>` : esc(t)).join("");
    if (mode === 0 && !listen && S.lang !== "tr") { at.append(h("span", { class: "wd wd-static", html }), " "); return; }
    const sp = h("span", { class: "wd", role: "button", tabindex: "0", html,
      "aria-label": mode ? LX(`Показать и прослушать слово ${i + 1}`, `${i + 1}-сөзді көрсету және тыңдау`, `${i + 1}. kelimeyi göster ve dinle`) : (listen ? T("play") : LX("Слово", "Сөз", "Kelime")) + ": " + w.map(x => x[0]).join("") });
    sp.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sp.click(); } };
    const hide = mode === 3 || (mode === 1 && i % 2 === 1);
    if (hide) sp.classList.add("hidew");
    if (mode === 2) { const plain = w.map(x => x[0]).join(""); const first = plain.match(/^[\u0621-\u064A\u0671][\u064B-\u0670\u06D6-\u06ED\u08F0-\u08F2]*/u); sp.innerHTML = `<span>${esc(first ? first[0] : plain[0])}</span><span class="rest">${esc(plain.slice(first ? first[0].length : 1))}</span>`; sp.classList.add("firstl"); }
    sp.onclick = () => {
      if (sp.classList.contains("hidew")) {
        const open = !(peelNow.get(sp)?.open ?? sp.classList.contains("peek"));
        peelWord(sp, open);
        if (!open) { if (audioEl === sp) stopAudio(); return; } // повторное нажатие закрывает слово
      }
      if (sp.classList.contains("firstl")) { sp.classList.remove("firstl"); sp.innerHTML = html; }
      if (mode !== 0 || listen) playURL(wordURL(`${sura.n}:${ay.n}:${i + 1}`, plainW), sp);
      if (mode === 0 && S.lang === "tr") showGloss(sp, sura.n, ay.n, i, plainW[i], plainW);
    };
    at.append(sp, " ");
  });
  at.insertAdjacentHTML("beforeend", ayahMark(ay.n));
  return at;
}

/* ═════════════ суры ═════════════ */
function suraItem(s, href) {
  const st = S.hifz[s.n] || {}; const m = Object.keys(st).length;
  return h("a", { class: "sitem", href: href || `#/sura/${s.n}`, html: `${rosette(s.n, suraMemorized(s.n) ? "done" : "")}<div class="si-t"><b>${esc(L(s.name))}</b><small>${esc(ayatN(s.c))} · ${esc(T(s.p === "m" ? "mecca" : "medina"))}${m ? ` · ${m} ✓` : ""}${isOff(s.n) ? ` · <span class="si-off">${icon("download")}${esc(LX("офлайн", "офлайн", "çevrimdışı"))}</span>` : ""}</small></div><span class="ar" lang="ar">${s.ar}</span>` });
}
const norm = x => String(x).toLowerCase().replace(/ё/g, "е").replace(/[ıâîûçğöşü]/g, c => ({ ı: "i", â: "a", î: "i", û: "u", ç: "c", ğ: "g", ö: "o", ş: "s", ü: "u" }[c])).replace(/[әғқңөұүһі]/g, c => ({ ә: "а", ғ: "г", қ: "к", ң: "н", ө: "о", ұ: "у", ү: "у", һ: "х", і: "и" }[c])).replace(/^(аль|ал|ан|ар|ас|аш|ат|ад|аз|әл)[-\s]/, "").replace(/[^a-zа-я0-9ء-ي]/g, "");
// одно имя пишут по-разному: Ихлас и Ихляс, Фаляк и Фалак, Мульк и Мулк — при поиске это одно и то же
const fold = x => norm(x).replace(/[яюы]/g, c => ({ я: "а", ю: "у", ы: "и" }[c])).replace(/[ьъ]/g, "").replace(/(.)\1+/g, "$1");
function suraFilter(listEl, q, mode, hrefOf, row) {
  const nq = fold(q);
  const items = CORE.suras.filter(s => {
    if (mode === "j30" && !(s.n === 1 || s.n >= 78)) return false;
    if (mode === "off" && !isOff(s.n)) return false;
    if (mode === "st" && !(S.hifz[s.n] && Object.keys(S.hifz[s.n]).length) && !(S.last && S.last.s === s.n)) return false;
    if (!nq) return true;
    return String(s.n) === q.trim() || fold(s.name.kk).includes(nq) || fold(s.name.ru).includes(nq) || fold(s.name.tr || "").includes(nq) || s.ar.includes(q.trim());
  });
  listEl.innerHTML = "";
  if (!items.length) listEl.append(h("p", { class: "muted" }, T("nothing")));
  listEl.append(...items.map(s => row ? row(s) : suraItem(s, hrefOf ? hrefOf(s) : null)));
}
function suraSearch(onChange) {
  let mode = "all";
  const inp = h("input", { type: "search", class: "search", placeholder: T("search"), "aria-label": T("search"), enterkeyhint: "search" });
  const tabs = [["all", T("all")], ["j30", T("juz30")], ["st", T("started")]];
  if (S.off && Object.keys(S.off).length) tabs.push(["off", LX("Офлайн", "Офлайн", "Çevrimdışı")]);
  const seg = h("div", { class: "seg" }, tabs.map(([k, t]) => {
    const b = h("button", { "aria-pressed": String(k === mode) }, t);
    b.onclick = () => { mode = k; $$("button", seg).forEach(x => x.setAttribute("aria-pressed", String(x === b))); onChange(inp.value, mode); };
    return b;
  }));
  inp.oninput = () => onChange(inp.value, mode);
  const box = h("label", { class: "sbox sbox-end" }, inp); box.insertAdjacentHTML("beforeend", icon("search"));
  return h("div", { class: "sfind" }, box, seg);
}
function ayahBlock(s, a, color = true) {
  const sura = suraBy(s), ay = SURA_D[s].ayat[a - 1];
  const el = h("div", { class: "ay" + (color ? "" : " nocolor") });
  el.append(ayahLine(sura, ay, 0, undefined, true));
  const pb = h("button", { class: "pa", html: icon("play"), title: T("play") });
  pb.onclick = () => playURL(ayahURL(s, a), el);
  el.append(h("div", { class: "meta" }, h("span", { class: "tr" }, capFirst(TRL(ay.tr))), h("span", { class: "row" }, h("span", { class: "pill" }, `${L(sura.name)} ${s}:${a}`), pb)));
  return el;
}
function suraEmbed(n) {
  const s = suraBy(n), d = SURA_D[n];
  const wrap = h("div", { class: "stack" });
  wrap.append(h("div", { class: "row" }, h("a", { class: "btn", href: `#/sura/${n}`, html: icon("play") + esc(T("playAll")) }), h("a", { class: "btn ghost", href: `#/sura/${n}/hifz` }, T("hifz"))));
  const list = h("div", { class: "ayahs" });
  d.ayat.forEach(a => list.append(ayahBlock(n, a.n)));
  wrap.append(legendEl([...new Set(d.ayat.flatMap(a => a.r))]), list);
  return wrap;
}
function readingAudioPreferences(value, hifz) {
  return { rate: [0.75, 1, 1.25].includes(value?.rate) ? value.rate : 1,
    repeats: [1, 3, 5, 10].includes(value?.repeats) ? value.repeats : hifz ? 3 : 1,
    mode: value?.mode === "range" ? "range" : "ayah" };
}
function readingPlaybackQueue(from, to, total, repeats, mode = "ayah") {
  if (![from, to, total, repeats].every(Number.isInteger) || from < 1 || to < from || to > total || ![1, 3, 5, 10].includes(repeats) || !["ayah", "range"].includes(mode)) return null;
  const queue = [];
  if (mode === "range") for (let repeat = 1; repeat <= repeats; repeat++) for (let ayah = from; ayah <= to; ayah++) queue.push({ ayah, repeat });
  else for (let ayah = from; ayah <= to; ayah++) for (let repeat = 1; repeat <= repeats; repeat++) queue.push({ ayah, repeat });
  return queue;
}
function readingPlaybackController({ play, onItem, onFinish }) {
  let token = 0;
  return {
    cancel() { token++; },
    async start(queue) {
      const current = ++token;
      for (const item of queue) {
        if (current !== token) return;
        onItem(item);
        let ok; try { ok = await play(item.ayah); } catch { ok = false; }
        if (current !== token) return;
        if (!ok) { onFinish(false); return; }
      }
      if (current === token) onFinish(true);
    }
  };
}

async function pageSura(v, n, hifz, goto) {
  const s = suraBy(n);
  if (!s) return notFound(v);
  loadWbw(n).catch(() => {});
  if (!v.isConnected) return;
  await offPrep(n);
  if (!v.isConnected) return;
  let d;
  try { d = await loadSura(n); } catch (e) { v.append(loadFail(LX("Не удалось загрузить суру. Проверьте интернет.", "Сүре жүктелмеді. Интернетті тексеріңіз.", "Sure yüklenemedi. İnterneti kontrol edin."))); return; }
  if (!v.isConnected) return;
  const wrap = h("div", { class: "read reader-view" });
  wrap.append(h("div", { class: "crumbs", html: `<a href="${hifz ? "#/suras/hifz" : "#/suras"}">${esc(T("suras"))}</a><span>·</span><span>${s.n}</span>` }),
    h("div", { class: "shead" },
      h("div", {}, h("h1", {}, L(s.name)), h("p", { class: "muted" }, `${LX(`Сура ${s.n}`, `${s.n}-сүре`, `${s.n}. sure`)} · ${ayatN(s.c)} · ${T(s.p === "m" ? "mecca" : "medina")}`, isOff(n) ? h("span", { class: "off-pill", html: icon("download") + esc(LX("офлайн", "офлайн", "çevrimdışı")) }) : null)),
      h("div", { class: "ar sname", lang: "ar" }, s.ar)));

  const savedPlace = S.last ? { ...S.last } : null;
  const transcriptKey = hifz ? "hifzTr" : "tr";
  const prefsKey = hifz ? "hifz" : "read", prefs = readingAudioPreferences(S.readingAudio?.[prefsKey], hifz);
  const firstUnmarked = d.ayat.find(a => !S.hifz[n]?.[a.n])?.n || 1;
  let idx = goto >= 1 && goto <= s.c ? goto - 1 : hifz ? firstUnmarked - 1 : savedPlace?.s === n ? savedPlace.a - 1 : 0;
  idx = Math.max(0, Math.min(s.c - 1, idx));
  let playing = false, following = false, rate = prefs.rate, rep = prefs.repeats, repeatMode = prefs.mode, hzLevel = 0, guideStep = 0, audioReady = true, selectionVersion = 0;
  wrap.dataset.audioRate = String(rate);
  const saveAudioPrefs = () => { S.readingAudio = S.readingAudio || {}; S.readingAudio[prefsKey] = { rate, repeats: rep, mode: repeatMode }; save(); };
  const panel = h("section", { class: "reading-panel", "aria-label": LX("Настройки чтения и аудио", "Оқу және аудио баптаулары", "Okuma ve ses ayarları") });
  const textFold = h("details", { class: "reading-fold reading-text" }, h("summary", {}, h("span", {}, hifz ? LX("Текст и подсказки", "Мәтін және көмек", "Metin ve ipuçları") : LX("Текст и перевод", "Мәтін және аударма", "Metin ve meal")), h("span", { class: "reading-fold-caption" }, hifz ? LX("Размер букв и скрытие слов", "Әріп өлшемі және сөздерді жасыру", "Harf boyutu ve kelime gizleme") : LX("Размер, перевод, таджвид", "Өлшем, аударма, тәжуид", "Boyut, meal, tecvid")), h("i", { html: icon("chev") })));
  const toggle = title => h("button", { class: "reading-toggle", type: "button" }, h("span", {}, title), h("span", { class: "reading-toggle-state" }));
  const colorT = toggle(T("colors")), trT = toggle(T("translit")), tlT = toggle(T("tl"));
  const refreshTextControls = () => {
    for (const [button, key] of [[colorT, "color"], [trT, transcriptKey], [tlT, "tl"]]) {
      button.setAttribute("aria-pressed", String(S.view[key]));
      button.lastChild.textContent = S.view[key] ? LX("Вкл", "Қосулы", "Açık") : LX("Выкл", "Өшірулі", "Kapalı");
    }
  };
  const textBody = h("div", { class: "reading-fold-body" }, arzRow(false), h("div", { class: "reading-toggles" }, colorT, trT, hifz ? null : tlT));
  const levelButtons = [];
  const setLevel = level => {
    stopAll(); hzLevel = level; relevel(); list.classList.toggle("hide-transcript", hifz && level > 0);
    levelButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === level)));
  };
  if (hifz) {
    const levels = h("div", { class: "reading-hide-levels", role: "group", "aria-label": LX("Подсказки при заучивании", "Жаттаудағы көмек", "Ezber ipuçları") });
    ["hz0", "hz1", "hz2", "hz3"].forEach((key, i) => { const button = h("button", { class: "tog", type: "button", "aria-pressed": String(i === 0), onclick: () => { setLevel(i); setGuide(i ? 2 : 3); } }, T(key)); levelButtons.push(button); levels.append(button); });
    textBody.append(h("p", { class: "muted small" }, LX("Как скрывать текст", "Мәтінді жасыру тәсілі", "Metin gizleme şekli")), levels);
  }
  textFold.append(textBody); panel.append(textFold);

  const audioCaption = h("span", { class: "reading-fold-caption" });
  const audioFold = h("details", { class: "reading-fold reading-audio" }, h("summary", {}, h("span", {}, LX("Голос и повтор", "Дауыс және қайталау", "Ses ve tekrar")), audioCaption, h("i", { html: icon("chev") })));
  const recOpt = ([id, names]) => h("option", { value: id, selected: id === S.reciter ? "" : null }, L({ kk: names[0], ru: names[1], tr: names[2] }));
  const recSel = h("select", { "aria-label": T("reciter") }, h("optgroup", { label: LX("Для обучения", "Үйрену үшін", "Öğrenmek için") }, RECITERS.filter(r => r[2] === "learn").map(recOpt)), h("optgroup", { label: LX("Чтецы", "Қарилар", "Kurralar") }, RECITERS.filter(r => !r[2]).map(recOpt)));
  const rangeFrom = h("input", { type: "number", min: "1", max: s.c, step: "1", value: idx + 1, inputmode: "numeric", "aria-label": LX("Начальный аят", "Бастапқы аят", "Başlangıç ayeti") });
  const rangeTo = h("input", { type: "number", min: "1", max: s.c, step: "1", value: s.c, inputmode: "numeric", "aria-label": LX("Последний аят диапазона", "Аралықтың соңғы аяты", "Aralığın son ayeti") });
  const rangeError = h("p", { class: "reading-range-error small", role: "alert" });
  const repSel = h("select", { "aria-label": T("repeat") }, [1, 3, 5, 10].map(k => h("option", { value: k, selected: k === rep ? "" : null }, `×${k}`)));
  const rateSel = h("select", { "aria-label": T("speed") }, [0.75, 1, 1.25].map(k => h("option", { value: k, selected: k === rate ? "" : null }, `${k}×`)));
  const repeatModeSel = h("select", { "aria-label": LX("Порядок повтора", "Қайталау реті", "Tekrar sırası") }, h("option", { value: "ayah", selected: repeatMode === "ayah" ? "" : null }, LX("Каждый аят", "Әр аят", "Her ayet")), h("option", { value: "range", selected: repeatMode === "range" ? "" : null }, LX("Диапазон целиком", "Толық аралық", "Tüm aralık")));
  const field = (title, control) => h("label", { class: "reading-field" }, h("span", {}, title), control);
  const offSlot = h("div", { class: "reading-offline" });
  const refreshOffline = () => {
    wrap.querySelectorAll(".off-pill").forEach(el => el.remove());
    if (isOff(n)) wrap.querySelector(".shead p").append(h("span", { class: "off-pill", html: icon("download") + esc(LX("офлайн", "офлайн", "çevrimdışı")) }));
  };
  offSlot.append(offBtn(n, refreshOffline));
  audioFold.append(h("div", { class: "reading-fold-body" }, field(T("reciter"), recSel),
    h("div", { class: "reading-range" }, field(LX("С аята", "Бастапқы аят", "İlk ayet"), rangeFrom), field(LX("По аят", "Соңғы аят", "Son ayet"), rangeTo)), rangeError,
    h("div", { class: "reading-audio-options" }, field(T("repeat"), repSel), field(T("speed"), rateSel)), field(LX("Повторять", "Қайталау", "Tekrarlanacak"), repeatModeSel), offSlot));
  panel.append(audioFold);
  const ruleKeys = [...new Set(d.ayat.flatMap(a => a.r))].filter(k => CORE.rules[k]);
  if (ruleKeys.length) panel.append(h("details", { class: "reading-fold reading-colors" }, h("summary", {}, h("span", {}, LX("Что означают цвета?", "Түстер нені білдіреді?", "Renkler ne anlama geliyor?")), h("i", { html: icon("chev") })),
    h("div", { class: "reading-fold-body reading-legend" }, h("p", { class: "muted small" }, LX("Правила этой суры. Нажмите на название для объяснения.", "Осы сүренің ережелері. Түсіндірме үшін атауын басыңыз.", "Bu suredeki kurallar. Açıklama için adına dokunun.")),
      ruleKeys.map(k => h("button", { class: "reading-rule", type: "button", style: `--rc:${RC(k)}`, onclick: e => ruleTip(k, e.currentTarget) }, h("i"), h("span", {}, h("b", {}, L(CORE.rules[k].name)), h("small", {}, L(CORE.rules[k].short))), h("span", { html: icon("chev") }))))));
  const settings = h("section", { class: "reading-settings", id: "reading-settings", hidden: "", "aria-label": T("settings") }, panel);
  const playBtn = h("button", { class: "btn reading-play", type: "button" });
  const audioStatus = h("p", { class: "reading-audio-status", role: "status", "aria-live": "polite" });
  const openAudioSettings = () => { settings.hidden = false; adjust.setAttribute("aria-expanded", "true"); audioFold.open = true; };
  const adjust = h("button", { class: "reading-adjust", type: "button", "aria-controls": "reading-settings", "aria-expanded": "false", onclick: () => {
    settings.hidden = !settings.hidden; adjust.setAttribute("aria-expanded", String(!settings.hidden));
  }, "aria-label": T("settings"), title: T("settings"), html: icon("gear") });
  const playBar = h("section", { class: "reading-playbar", "aria-label": LX("Прослушивание аятов", "Аяттарды тыңдау", "Ayetleri dinleme") }, h("div", { class: "reading-play-row" }, playBtn, adjust), audioStatus);
  const guideButtons = [], guideNote = h("p", { class: "hifz-guide-note" });
  const setGuide = i => {
    guideStep = i; guideButtons.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
    guideNote.textContent = [LX("Послушайте чтеца и обратите внимание на произношение.", "Қариды тыңдап, айтылымға назар аударыңыз.", "Kurrayı dinleyin ve telaffuza dikkat edin."), LX("Повторите аяты вслух, глядя на текст.", "Мәтінге қарап, аяттарды дауыстап қайталаңыз.", "Metne bakarak ayetleri sesli tekrar edin."), LX("Прочитайте по памяти. Нажмите на скрытое слово для подсказки.", "Жатқа оқыңыз. Көмек үшін жасырылған сөзді басыңыз.", "Ezberden okuyun. İpucu için gizli kelimeye dokunun."), LX("Сравните чтение с текстом. Отмечайте «Выучено», когда уверены.", "Оқуыңызды мәтінмен салыстырыңыз. Сенімді болғанда «Жаттадым» деп белгілеңіз.", "Okuyuşunuzu metinle karşılaştırın. Emin olduğunuzda Ezberledim olarak işaretleyin.")][i];
  };
  if (hifz) {
    const guide = h("nav", { class: "hifz-guide", "aria-label": LX("Шаги заучивания", "Жаттау қадамдары", "Ezber adımları") });
    [LX("Слушать", "Тыңдау", "Dinle"), LX("Повторить", "Қайталау", "Tekrar et"), LX("Скрыть", "Жасыру", "Gizle"), LX("Проверить", "Тексеру", "Kontrol et")].forEach((title, i) => {
      const button = h("button", { type: "button", "aria-pressed": String(i === 0), onclick: () => { setLevel(i === 2 ? 3 : 0); setGuide(i); if (i === 0) startPlayback(false); } }, h("span", {}, i + 1), title);
      guideButtons.push(button); guide.append(button);
    });
    playBar.append(guide, guideNote); setGuide(0);
  }
  wrap.append(playBar, settings);
  if (!hifz && savedPlace?.s === n && savedPlace.a > 1 && suraBy(savedPlace.s)) {
    wrap.insertBefore(h("div", { class: "reading-resume" }, h("div", {}, h("b", {}, T("contRead")), h("small", {}, ayahRef(savedPlace.s, savedPlace.a))),
      h("button", { class: "btn", type: "button", onclick: () => { stopAll(); rangeFrom.value = savedPlace.a; if (+rangeTo.value < savedPlace.a) rangeTo.value = s.c; syncPlayer(); jumpTo(savedPlace.a); } }, LX("К аяту", "Аятқа", "Ayete git"))), settings);
  }
  if (!hifz && S.lang === "tr") settings.append(h("p", { class: "muted small reader-word-hint" }, T("tapWordWbw")));
  const syncPlayer = () => {
    const queue = readingPlaybackQueue(+rangeFrom.value, +rangeTo.value, s.c, rep, repeatMode);
    const valid = !!queue;
    rangeError.textContent = valid ? "" : LX(`Укажите аяты от 1 до ${s.c}; начало должно быть не больше конца.`, `1–${s.c} аяттарын көрсетіңіз; бастапқы аят соңғысынан үлкен болмауы керек.`, `1–${s.c} arasında ayet seçin; başlangıç bitişten büyük olamaz.`);
    rangeFrom.setAttribute("aria-invalid", String(!valid)); rangeTo.setAttribute("aria-invalid", String(!valid));
    playBtn.disabled = !audioReady || (!valid && !playing);
    playButtons.forEach(button => button.disabled = !audioReady);
    playBtn.innerHTML = icon(playing ? "x" : "play") + esc(playing ? LX("Остановить", "Тоқтату", "Durdur") : LX("Слушать", "Тыңдау", "Dinle"));
    // панель остаётся на своём месте и во время чтения вслух: раньше она уезжала вниз, и текст прыгал на её высоту
    playBar.classList.toggle("is-following", playing && following);
    const reader = RECITERS.find(r => r[0] === S.reciter);
    audioCaption.textContent = `${reader ? L({ kk: reader[1][0], ru: reader[1][1], tr: reader[1][2] }) : ""} · ${rate}×`;
    if (!playing) audioStatus.textContent = valid ? LX(`Аяты ${rangeFrom.value}–${rangeTo.value} · ${repeatMode === "range" ? "диапазон" : "каждый аят"} ×${rep}`, `${rangeFrom.value}–${rangeTo.value} аяттар · ${repeatMode === "range" ? "аралық" : "әр аят"} ×${rep}`, `Ayetler ${rangeFrom.value}–${rangeTo.value} · ${repeatMode === "range" ? "aralık" : "her ayet"} ×${rep}`) : LX("Проверьте диапазон аятов.", "Аяттар аралығын тексеріңіз.", "Ayet aralığını kontrol edin.");
  };
  const changeRange = () => { stopAll(); syncPlayer(); };
  rangeFrom.oninput = rangeTo.oninput = changeRange;
  repSel.onchange = () => { stopAll(); rep = +repSel.value; saveAudioPrefs(); syncPlayer(); };
  repeatModeSel.onchange = () => { stopAll(); repeatMode = repeatModeSel.value; saveAudioPrefs(); syncPlayer(); };
  rateSel.onchange = () => { rate = +rateSel.value; wrap.dataset.audioRate = String(rate); if (playing) Audio1.playbackRate = rate; saveAudioPrefs(); syncPlayer(); };
  recSel.onchange = async () => {
    stopAll(); audioReady = false; S.reciter = recSel.value; save(); const version = ++selectionVersion; syncPlayer();
    await offPrep(n); if (!v.isConnected || version !== selectionVersion) return;
    audioReady = true; offSlot.replaceChildren(offBtn(n, refreshOffline)); refreshOffline(); syncPlayer();
  };
  refreshTextControls();

  if (n !== 1 && n !== 9) wrap.append(h("div", { class: "bism", lang: "ar" }, "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"));
  const list = h("div", { class: "ayahs" + (S.view.color ? "" : " nocolor") + (S.view[transcriptKey] ? "" : " notr") + (S.view.tl && !hifz ? "" : " notl") });
  const cards = [], playButtons = [];
  let tlData = null;
  const fillTl = () => { if (!tlData) return; cards.forEach((c, i) => { const el = $(".tl", c); if (el) el.textContent = tlData[i] || ""; }); };
  // «Аль-Бакара» — 286 аятов: собрать все сразу — заметная заминка на телефоне. Первые собираются до показа, остальные — порциями
  // по несколько миллисекунд; если аят понадобился раньше (переход, воспроизведение), need достраивает до него сразу
  let watchCard = null, buildRun = 0;
  const slices = async (more, ms = 10) => {
    const run = ++buildRun; let go = true;
    while (go) {
      const t = performance.now(); while ((go = more()) && performance.now() - t < ms);
      if (go) { await new Promise(r => { const q = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(q); setTimeout(r); }); }); if (run !== buildRun || !v.isConnected) return; }
    }
  };
  const need = count => { while (cards.length < Math.min(count, s.c)) addCard(cards.length); };
  const addCard = i => {
      const a = d.ayat[i], card = h("div", { class: "ay", id: "a" + a.n, "data-n": a.n, tabindex: "-1" });
      card.append(ayahLine(s, a, hifz ? hzLevel : 0));
      const pb = h("button", { class: "pa", type: "button", html: icon("play"), "aria-label": LX(`Слушать аят ${a.n}`, `${a.n}-аятты тыңдау`, `${a.n}. ayeti dinle`) });
      pb.onclick = () => { if (playing && idx === i) stopAll(); else startPlayback(true, i); };
      playButtons.push(pb);
      const right = h("span", { class: "row" });
      if (hifz) {
        const st = S.hifz[n] || (S.hifz[n] = {});
        const mb = h("button", { class: "mem", "aria-pressed": String(!!st[a.n]), html: icon("check") + esc(T("memorized")) });
        mb.onclick = () => {
          if (suraMemorized(n)) S.hifzBonus[n] = true; // migrate legacy full-sura awards
          const on = !st[a.n], awardKey = `${n}:${a.n}`;
          if (on) {
            st[a.n] = today();
            if (!S.hifzAwarded[awardKey]) { S.hifzAwarded[awardKey] = true; addXP(10, mb); }
          } else {
            delete st[a.n];
            if (S.rv) delete S.rv[`a:${n}:${a.n}`];
          }
          mb.setAttribute("aria-pressed", String(on)); save();
          if (on && suraMemorized(n) && !S.hifzBonus[n]) {
            S.hifzBonus[n] = true; addXP(50, mb); toast(LX("Сура выучена: ", "Сүре жатталды: ", "Sure ezberlendi: ") + L(s.name), "✓");
          }
          checkBadges();
        };
        right.append(mb);
      } else {
        const key = `${n}:${a.n}`, bm = S.bm || (S.bm = {});
        const bb = h("button", { class: "iconbtn bmk", type: "button", "aria-pressed": String(!!bm[key]), "aria-label": T("bmAdd"), html: icon("bookmark") });
        bb.onclick = () => { if (bm[key]) delete bm[key]; else bm[key] = Date.now(); bb.setAttribute("aria-pressed", String(!!bm[key])); save(); toast(bm[key] ? T("bmOn") : T("bmOff")); };
        right.append(bb);
      }
      right.append(pb);
      const meta = h("div", { class: "meta" }, h("span", { class: "tr" }, capFirst(TLC(a.tr))), right);
      // правила таджвида в аяте — отдельные метки; по нажатию — напоминание о правиле
      if (!hifz && a.r.length) card.append(h("div", { class: "rl" }, [...new Set(a.r)].map(r => h("button", { type: "button", class: "rl-b", style: `--rc:${RC(r)}`, onclick: e => ruleTip(r, e.currentTarget) }, L(CORE.rules[r].name)))));
      card.append(meta);
      card.prepend(h("span", { class: "ay-no num", "aria-label": `${LX("Аят", "Аят", "Ayet")} ${a.n}` }, a.n));
      if (!hifz) card.append(h("p", { class: "tl" }, tlData ? tlData[i] || "" : ""));
      cards.push(card); list.append(card); if (watchCard) watchCard(card);
  };
  const buildRest = () => slices(() => { need(cards.length + 1); return cards.length < s.c; });
  // другой уровень скрытия слов: меняются только строки аятов, сначала те, что на экране
  const relevel = () => {
    const at = Math.max(0, cards.findIndex(c => c.getBoundingClientRect().bottom > 0)), old = cards.length;
    const order = Array.from({ length: old }, (_, k) => k).sort((x, y) => (x < at) - (y < at) || (x < at ? y - x : x - y)); let k = 0;
    const one = () => { const i = order[k++]; if (i == null) return; $(".at", cards[i]).replaceWith(ayahLine(s, d.ayat[i], hzLevel)); };
    for (let n = 0; n < 14; n++) one();
    slices(() => { if (k < old) one(); else need(cards.length + 1); return k < old || cards.length < s.c; });
  };
  need(14);
  const tlNote = h("p", { class: "muted small tlby" }, T("tlBy"));
  const getTl = () => { if (hifz || tlData) return; loadTl(n).then(t => { tlData = t; fillTl(); }).catch(() => { tlNote.textContent = T("tlErr"); }); };
  if (S.view.tl) getTl();
  colorT.onclick = () => { S.view.color = !S.view.color; save(); colorT.setAttribute("aria-pressed", String(S.view.color)); list.classList.toggle("nocolor", !S.view.color); refreshTextControls(); };
  trT.onclick = () => { S.view[transcriptKey] = !S.view[transcriptKey]; save(); list.classList.toggle("notr", !S.view[transcriptKey]); refreshTextControls(); };
  tlT.onclick = () => { S.view.tl = !S.view.tl; save(); tlT.setAttribute("aria-pressed", String(S.view.tl)); list.classList.toggle("notl", !S.view.tl); if (S.view.tl) getTl(); refreshTextControls(); };

  // место чтения запоминается
  // место чтения запоминается, только когда аят действительно читают: он ~3 с стоит в середине экрана
  // (раньше достаточно было открыть суру — и «Продолжить» перескакивал на неё) или когда аят прозвучал
  const mark = a => { if (!S.last || S.last.s !== n || S.last.a !== a) { S.last = { s: n, a, t: Date.now() }; save(); } };
  if ("IntersectionObserver" in window) {
    let dwellT = 0, cand = 0;
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { cand = +e.target.dataset.n; clearTimeout(dwellT); dwellT = setTimeout(() => { if (cand) mark(cand); }, 3000); } }, { rootMargin: "-45% 0px -50% 0px" });
    cards.forEach(c => io.observe(c)); watchCard = c => io.observe(c);
    onRouteLeave(() => { clearTimeout(dwellT); io.disconnect(); });
  }

  const underBar = () => ((Number.parseFloat(getComputedStyle(playBar).top) || 0) + playBar.offsetHeight + 18) * uiZ(); // где начинается место для аятов под закреплённой панелью
  const jumpTo = ayah => {
    need(ayah + 8);
    const card = cards[ayah - 1]; if (!card) return;
    idx = ayah - 1; mark(ayah); card.classList.add("flash");
    routeDelay(() => {
      if (!card.isConnected) return;
      card.focus({ preventScroll: true });
      window.scrollTo({ top: Math.max(0, window.scrollY + card.getBoundingClientRect().top - underBar()), behavior: "instant" });
    }, 0);
  };
  let lastPlayed = 0, lit = -1;
  // меняем только прежний и новый аят: переписывать кнопки всех 286 аятов «Аль-Бакары» — около секунды пересчёта страницы в Safari
  const light = i => {
    if (lit === i) return;
    for (const [k, on] of [[lit, false], [i, true]]) {
      if (!cards[k]) continue;
      cards[k].classList.toggle("cur", on); playButtons[k].innerHTML = icon(on ? "x" : "play");
      playButtons[k].setAttribute("aria-label", on ? LX("Остановить аят", "Аятты тоқтату", "Ayeti durdur") : LX(`Слушать аят ${k + 1}`, `${k + 1}-аятты тыңдау`, `${k + 1}. ayeti dinle`));
    }
    lit = i;
  };
  // чтение подряд: страница идёт за аятом, только если он не виден целиком между панелью и нижним меню
  const follow = card => {
    const r = card.getBoundingClientRect(), top = underBar();
    const floor = Math.min(innerHeight, ...$$(".tabbar, .lp").map(el => el.getBoundingClientRect()).filter(b => b.height && b.top > innerHeight / 2).map(b => b.top));
    if (r.top >= top - 18 && r.bottom <= floor) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + r.top - top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  const stopAll = (text = "") => {
    controller.cancel(); playing = false; stopAudio(); light(-1);
    syncPlayer(); if (text) audioStatus.textContent = text;
  };
  const controller = readingPlaybackController({
    play: ayah => playURL(ayahURL(n, ayah), null, rate),
    onItem: ({ ayah, repeat }) => {
      idx = ayah - 1; need(ayah + 1); mark(ayah); light(idx);
      audioStatus.textContent = LX(`Аят ${ayah} из ${s.c} · ${repeatMode === "range" ? "круг" : "повтор"} ${repeat} / ${rep}`, `${s.c} аяттың ${kkN(ayah, 2)} · қайталау ${repeat} / ${rep}`, `${s.c} ayetten ${ayah}. ayet · tekrar ${repeat} / ${rep}`);
      if (following && lastPlayed !== ayah) follow(cards[idx]); // ▶ у аята нажимают, когда он уже на экране: его не двигаем
      lastPlayed = ayah;
    },
    onFinish: ok => {
      stopAll(ok ? LX("Прослушивание завершено.", "Тыңдау аяқталды.", "Dinleme tamamlandı.") : LX("Прослушивание прервано. Можно включить запись снова.", "Тыңдау үзілді. Жазбаны қайта қосуға болады.", "Dinleme kesildi. Kaydı yeniden başlatabilirsiniz."));
      if (ok && hifz && guideStep === 0) setGuide(1);
    }
  });
  let pickFrom = 0;
  const startPlayback = (single, index = idx) => {
    if (!audioReady) return;
    // «Слушать» продолжает с аята, который выбрали кнопкой ▶ у аята (а не всегда с начала диапазона)
    const from = !single && pickFrom && pickFrom >= +rangeFrom.value && pickFrom <= +rangeTo.value ? pickFrom : +rangeFrom.value;
    const queue = single ? readingPlaybackQueue(index + 1, index + 1, s.c, rep) : readingPlaybackQueue(from, +rangeTo.value, s.c, rep, repeatMode);
    if (single) pickFrom = index + 1; else pickFrom = 0;
    if (!queue) { openAudioSettings(); syncPlayer(); return; }
    stopAll(); playing = true; following = !single; lastPlayed = 0; syncPlayer(); controller.start(queue);
  };
  playBtn.onclick = () => playing ? stopAll(LX("Остановлено.", "Тоқтатылды.", "Durduruldu.")) : startPlayback(false);
  onRouteLeave(() => { selectionVersion++; stopAll(); });
  syncPlayer();

  wrap.append(list);
  if (!hifz) wrap.append(tlNote);
  const pv = suraBy(n - 1), nx = suraBy(n + 1);
  wrap.append(h("div", { class: "lnav" },
    pv ? h("a", { class: "btn ghost", href: `#/sura/${pv.n}${hifz ? "/hifz" : ""}`, html: icon("back") + esc(L(pv.name)) }) : h("span"),
    nx ? h("a", { class: "btn ghost", href: `#/sura/${nx.n}${hifz ? "/hifz" : ""}`, html: esc(L(nx.name)) + icon("arrow") }) : h("span")));
  const sl = h("div", { class: "slist" });
  const sHref = hifz ? x => `#/sura/${x.n}/hifz` : null;
  const markCur = () => { const a = sl.querySelector(`a[href="#/sura/${n}${hifz ? "/hifz" : ""}"]`); if (a) a.classList.add("now"); };
  const side = h("aside", { class: "sura-side", "aria-label": T("surasT") }, suraSearch((q, m) => { suraFilter(sl, q, m, sHref); markCur(); }), sl);
  suraFilter(sl, "", "all", sHref); markCur();
  v.append(h("div", { class: "sura-layout" }, side, wrap));
  routeDelay(() => { const a = sl.querySelector(".now"); if (a && sl.offsetParent) sl.scrollTop = a.offsetTop - sl.offsetTop - 140; }, 40);
  // «Назад» возвращает на прежнюю высоту, ссылка на аят — к нему: тогда нужные аяты готовим до показа, тоже порциями, чтобы прежний экран не замирал
  const till = goto ? Math.min(s.c, goto + 8) : ROUTE_ENTRY && SCROLLS[ROUTE_ENTRY.id] > 0 ? s.c : 0;
  if (cards.length < till) await slices(() => { need(cards.length + 1); return cards.length < till; });
  if (!v.isConnected) return;
  if (cards.length < s.c) buildRest();
  if (goto && goto <= s.c) routeDelay(() => jumpTo(goto), 60);
}

/* ═════════════ «Коран» ═════════════
   Вкладки «Читать / Слушать / Учить / Мои аяты», наверху каждой своя картинка; сура открывает окно с тремя действиями. */
// отметки и ссылки прежних скрытых проб («?koran=…», «?glavnaya=…»): убираем, ссылки ведут на обычные экраны
try {
  ["koran-proba", "koran-variant", "koran-stroka", "koran-vid", "koran-oform", "glavnaya-proba"].forEach(k => localStorage.removeItem("iqra." + k));
  const u = new URL(location.href), koran = u.searchParams.has("koran");
  if (koran || u.searchParams.has("glavnaya")) { u.searchParams.delete("koran"); u.searchParams.delete("glavnaya"); history.replaceState(history.state, "", u.pathname + u.search + (u.hash || (koran ? "#/suras" : "#/"))); }
} catch (e) {}
const knName = r => L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] });
const knW = t => String(t).split(" ").map(w => `<span class="kn-nw">${esc(w)}</span>`).join(" "); // «аль-Афаси» не рвётся на дефисе
const knLoaded = () => LP && LP.a.src, knLive = () => knLoaded() && !LP.a.paused;
const knMarks = n => Object.values(S.hifz[n] || {}).filter(Boolean).length;
const knRing = '<svg class="kn-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48"/></svg>';
const knT = { read: () => LX("Читать", "Оқу", "Oku"), listen: () => LX("Слушать", "Тыңдау", "Dinle"), learn: () => LX("Учить наизусть", "Жаттау", "Ezberle"), mine: () => LX("Мои аяты", "Аяттарым", "Ayetlerim") };
// картинки 1536×1024 наверху вкладок; «-m» — вырезки из них для строк в окне суры
const KN_PIC = { read: "kr-okno", listen: "kr-rezba", learn: "kr-lauh-vecher", mine: "kr-granat" };
const knSk = k => `<span class="kn-sk"><img src="img/koran/${KN_PIC[k]}-m.webp" alt="" width="168" height="168" decoding="sync"></span>`;
function knState() { // всё, что сайт уже знает о человеке
  const ls = S.last && suraBy(S.last.s), going = CORE.suras.filter(s => knMarks(s.n) && !suraMemorized(s.n)).sort((a, b) => knMarks(b.n) / b.c - knMarks(a.n) / a.c);
  const short = CORE.suras.filter(s => s.n === 1 || (s.n >= 93 && s.c <= 11)), cur = (S.last && going.find(s => s.n === S.last.s)) || going[0], learn = cur || short.find(s => !suraMemorized(s.n)) || short[0];
  const st = S.hifz[learn.n] || {}; let next = 1; while (st[next] && next < learn.c) next++;
  return { read: ls || suraBy(1), ayah: ls ? S.last.a : 0, short, cur, learn, next, due: rvDue().filter(id => id.startsWith("a:")).length, heard: !!knLoaded() || S.listen.s !== 1 || S.listen.r !== "mishary-alafasy/r1", track: suraBy(S.listen.s), reader: readerOf(S.listen.r) };
}
const knCount = s => { const m = knMarks(s.n); return suraMemorized(s.n) ? LX("выучена", "жатталды", "ezberlendi") : m ? LX(`${m} из ${s.c}`, `${m} / ${s.c}`, `${m} / ${s.c}`) : ayatN(s.c); };
const knAt = X => X.ayah ? LX(`${X.ayah}-й аят из ${X.read.c}`, `${X.ayah}-аят / ${X.read.c}`, `${X.read.c} ayetten ${X.ayah}. ayet`) : ayatN(X.read.c);
const knReadHref = X => `#/sura/${X.read.n}${X.ayah ? "/" + X.ayah : ""}`;
const knGoRead = X => X.ayah ? LX("Читать дальше", "Әрі қарай оқу", "Okumaya devam et") : LX("Открыть суру", "Сүрені ашу", "Sureyi aç");
const knBar = X => X.ayah ? `<i class="kn-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(X.ayah / X.read.c * 100))}%"></i></i>` : "";
const knDots = s => { const st = S.hifz[s.n] || {}; return `<span class="kn-dots" aria-hidden="true">${Array.from({ length: s.c }, (_, i) => `<i class="${st[i + 1] ? "on" : ""}"></i>`).join("")}</span>`; };

/* ── окна: «Назад» телефона закрывает окно, а не уводит из раздела ── */
const KN_ON = new Set(); // кто перерисовывается, когда звук включили или остановили
const knWatch = f => { KN_ON.add(f); f(); };
let knShut = null;
function knSheet(title, body, onClose) {
  const again = !!knShut, close = openSheet(title, body), box = [...document.querySelectorAll(".auth-sheet")].pop();
  if (!again) history.pushState({ ...(history.state || {}), knSheet: 1 }, "");
  knShut = close;
  new MutationObserver((_, o) => { if (!box.classList.contains("out")) return; o.disconnect(); onClose?.(); if (knShut !== close) return; knShut = null; if (history.state?.knSheet) history.back(); }).observe(box, { attributes: true, attributeFilter: ["class"] });
}
addEventListener("popstate", () => { if (knShut && !history.state?.knSheet) knShut(); });
// переход из окна заменяет его запись в истории: «Назад» с суры ведёт сразу в раздел.
// Метку окна (knSheet) снимаем до перехода: Safari при location.replace оставляет прежнее history.state, окно принимало
// новую страницу за свою запись и тут же делало шаг назад — ссылка будто не нажималась (Chrome метку стирает сам)
document.addEventListener("click", e => { const a = knShut && !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.target.closest?.(".auth-sheet a[href^='#/']"); if (!a) return; e.preventDefault(); const to = a.getAttribute("href"); history.replaceState(null, ""); location.replace(to); });

/* ── чтецы: на узком экране карусель, крупнее тот, кто в середине; на широком ряд, оживающий под мышкой ── */
function knVoices(only, start) { // only — сура, для которой выбирают голос; иначе продолжаем ту, что слушали; start — чтец из адреса «#/reader/…»
  const want = !knLoaded() && READERS.find(x => x.id === start);
  if (want && want !== readerOf(S.listen.r)) { S.listen.r = want.v[0][0]; save(); }
  let rid = S.listen.r, r = readerOf(rid), raf = 0, idle = 0;
  const k0 = READERS.indexOf(r), half = READERS.length >> 1, list = READERS.map((_, i) => READERS[(k0 - half + i + READERS.length) % READERS.length]); // выбранный — в середине, соседи с двух сторон
  const rail = h("div", { class: "kn-rail", role: "group", "aria-label": T("readers") }), who = h("div", { class: "kn-who" }), el = h("section", { class: "kn-voices" }, rail, who);
  const n = () => only || S.listen.s, playing = () => knLive() && S.listen.r === rid && S.listen.s === n();
  const toggle = () => { if (playing()) LP.a.pause(); else if (knLoaded() && S.listen.r === rid && S.listen.s === n() && LP.a.currentTime > 0 && !LP.a.ended) LP.a.play().catch(() => {}); else listenPlay(n(), rid); };
  const items = list.map(x => h("button", { type: "button", class: "kn-v", html: `<span class="kn-face"><i class="kn-wave"></i><i class="kn-wave"></i>${readerAva(x, "circle")}${knRing}</span><small>${esc(knName(x).split(" ").pop())}</small>`, "aria-label": knName(x), onclick: () => { if (x !== r) { pick(x); center(x, true); } } }));
  rail.append(...items);
  const wide = () => rail.scrollWidth <= rail.clientWidth + 2, at = x => items[list.indexOf(x)], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mid = b => b.offsetLeft + b.offsetWidth / 2, view = () => rail.scrollLeft + rail.clientWidth / 2;
  const center = (x, smooth) => { if (!wide()) rail.scrollTo({ left: mid(at(x)) - rail.clientWidth / 2, behavior: smooth && !calm ? "smooth" : "instant" }); };
  // пока что-то звучит, выбор не записываем: иначе плеер подпишет чужой голос
  const keep = () => { if (!knLoaded() && S.listen.r !== rid) { S.listen.r = rid; save(); KN_ON.forEach(f => f !== draw && f()); } };
  const pick = x => { if (x === r) return; r = x; rid = x.v[0][0]; keep(); draw(true); };
  const styles = () => r.v.length > 1 ? h("div", { class: "kn-styles" }, r.v.map(([id, st]) => h("button", { type: "button", "aria-pressed": String(id === rid), onclick: () => { rid = id; keep(); draw(); } }, L({ kk: STYLE[st][0], ru: STYLE[st][1], tr: STYLE[st][2] }).split(" — ")[0]))) : null;
  const draw = anim => {
    const live = playing(), X = knState(); rail.classList.toggle("live", !!live);
    items.forEach(b => { const on = b === at(r); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    who.replaceChildren(h("div", { class: anim === true ? "kn-in" : "" }, h("h2", { html: knW(knName(r)) }), h("p", {}, L({ kk: r.b[0], ru: r.b[1], tr: r.b[2] })), styles() || ""),
      h("button", { class: "kn-big", type: "button", onclick: toggle, html: `<span>${icon(live ? "pause" : "play")}</span><span><small>${esc(live ? LX("Сейчас звучит", "Қазір ойнап тұр", "Şimdi çalıyor") : X.heard && !only ? LX("Продолжить", "Жалғастыру", "Devam et") : knT.listen())}</small><b>${esc(L(suraBy(n()).name))}</b></span>` }));
  };
  // --k: 1 у того, кто в середине, 0 у дальних; размер и яркость считаются из него в стилях
  const paint = () => { raf = 0; if (wide()) { items.forEach(b => b.style.removeProperty("--k")); return; } const c = view();
    items.forEach(b => b.style.setProperty("--k", Math.max(0, 1 - Math.abs(mid(b) - c) / (b.offsetWidth * 2)).toFixed(3))); };
  rail.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(paint); clearTimeout(idle); if (wide()) return;
    idle = setTimeout(() => { if (!rail.isConnected) return; const c = view(); pick(list[items.reduce((a, b, i) => Math.abs(mid(b) - c) < Math.abs(mid(items[a]) - c) ? i : a, 0)]); }, 110); }, { passive: true });
  const fit = () => { if (!rail.isConnected) return; center(r); paint(); };
  addEventListener("resize", fit); onRouteLeave(() => { removeEventListener("resize", fit); clearTimeout(idle); });
  knWatch(() => { if (knLive() && S.listen.r !== rid && el.isConnected) { rid = S.listen.r; if (readerOf(rid) !== r) { r = readerOf(rid); center(r, true); } } draw(); });
  [0, 60, 400, 800].forEach(ms => routeDelay(fit, ms)); // окно и новый экран становятся видны не сразу
  return { el, rid: () => rid };
}
/* ── суры: поиск, фильтры и строки ── */
function knList(row, cls = "") {
  const g = h("div", { class: "slist kn-list " + cls }), fill = (q, m) => suraFilter(g, q, m, null, row);
  const find = suraSearch(fill); find.classList.add("kn-find"); fill("", "all"); return [find, g];
}
const knLine = (s, sub, end, props) => h(props.href ? "a" : "button", { class: "kn-line", type: props.href ? null : "button", ...props, html: `<i>${s.n}</i><span><b>${esc(L(s.name))}</b><small>${esc(sub)}</small></span>${end}` });
const knAr = s => `<span class="ar${s.ar.length > 7 ? " long" : s.ar.length > 4 ? " mid" : ""}" lang="ar">${s.ar}</span>`;
const knRowLearn = s => knLine(s, knCount(s), knMarks(s.n) && !suraMemorized(s.n) && s.c <= 40 ? knDots(s) : knAr(s), { href: `#/sura/${s.n}/hifz` });
const knRowPlay = V => s => { const b = knLine(s, ayatN(s.c), `<span class="kn-pl"></span>`, { onclick: () => { if (knLive() && S.listen.s === s.n && S.listen.r === V.rid()) LP.a.pause(); else listenPlay(s.n, V.rid()); } });
  b.dataset.n = s.n; knMark(b); return b; };
const knMark = b => { const on = knLive() && +b.dataset.n === S.listen.s, p = b.querySelector(".kn-pl"); b.classList.toggle("now", !!on); p.innerHTML = icon(on ? "pause" : "play"); };
const knPlayList = V => { const l = knList(knRowPlay(V), "kn-tracks"); knWatch(() => $$(".kn-line", l[1]).forEach(knMark)); return l; };
/* ── план на сегодня и короткие суры ── */
function knPlan(rowOf) {
  const X = knState(), s = X.learn, steps = [], row = rowOf || (x => knLine(x, knCount(x), knMarks(x.n) && !suraMemorized(x.n) ? knDots(x) : "", { href: `#/sura/${x.n}/hifz` }));
  if (X.due) steps.push(["#/review", LX("Повторить", "Қайталау", "Tekrar et"), ayatN(X.due), LX("из того, что вы уже выучили", "жаттағандарыңыздан", "ezberlediklerinizden")]);
  steps.push([`#/sura/${s.n}/hifz`, X.cur ? LX("Выучить", "Жаттау", "Ezberle") : LX("Начать", "Бастау", "Başla"), X.cur ? LX(`${X.next}-й аят`, `${X.next}-аят`, `${X.next}. ayet`) : L(s.name), X.cur ? LX(`сура ${L(s.name)}, готово ${knMarks(s.n)} из ${s.c}`, `${L(s.name)} сүресі, дайыны ${knMarks(s.n)} / ${s.c}`, `${L(s.name)} suresi, ${knMarks(s.n)} / ${s.c} hazır`) : ayatN(s.c)]);
  const today = h("ol", { class: "kn-today" }, steps.map(([href, a, b, c]) => h("li", {}, h("a", { href, html: `<span><b>${esc(a)} <em>${esc(b)}</em></b><small>${esc(c)}</small></span>${icon("arrow")}` }))));
  const rank = x => suraMemorized(x.n) ? 2 : knMarks(x.n) ? 0 : 1, g = h("div", { class: "kn-short" }, [...X.short].sort((a, b) => rank(a) - rank(b)).map(row));
  const more = h("button", { class: "kn-more", type: "button", onclick: () => { g.classList.add("all"); more.remove(); } }, LX("Все короткие суры", "Барлық қысқа сүрелер", "Tüm kısa sureler"));
  const all = h("div", { hidden: true }), other = h("button", { class: "kn-more", type: "button", "aria-expanded": "false", onclick: () => { if (!all.childNodes.length) all.append(...knList(knRowLearn)); all.hidden = !all.hidden; other.setAttribute("aria-expanded", String(!all.hidden)); } }, LX("Учить другую суру", "Басқа сүрені жаттау", "Başka bir sure ezberle"));
  return { today, rest: [h("h2", { class: "kn-h" }, LX("Короткие суры", "Қысқа сүрелер", "Kısa sureler")), g, h("div", { class: "kn-mores" }, more, other), all] };
}
const knToday = () => h("h2", { class: "kn-h" }, LX("Сегодня", "Бүгін", "Bugün"));
/* ── окно суры: читать, слушать, учить ── */
function knSura(s) {
  const X = knState(), here = S.last && S.last.s === s.n, m = knMarks(s.n);
  const act = (k, t, sub, href, fn) => h(href ? "a" : "button", { class: "kn-act", href: href || null, type: href ? null : "button", onclick: fn || null, html: `${knSk(k)}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span>${icon("chev")}` });
  knSheet(L(s.name), h("div", { class: "kn-sheet" }, h("p", { class: "ar", lang: "ar" }, s.ar), h("p", { class: "muted" }, `${ayatN(s.c)} · ${T(s.p === "m" ? "mecca" : "medina")}`),
    act("read", knT.read(), here ? LX(`с ${S.last.a}-го аята`, `${S.last.a}-аяттан`, `${S.last.a}. ayetten`) : LX("с переводом и цветами таджвида", "аудармасымен, тәжуид түстерімен", "meal ve tecvid renkleriyle"), `#/sura/${s.n}${here ? "/" + S.last.a : ""}`),
    act("listen", knT.listen(), LX("выбрать чтеца", "қариды таңдау", "kurrayı seç"), null, () => knHear(s)),
    act("learn", knT.learn(), suraMemorized(s.n) ? knCount(s) : m ? LX(`выучено ${m} из ${s.c}`, `жатталғаны ${m} / ${s.c}`, `${m} / ${s.c} ezberlendi`) : LX("по одному аяту", "бір аяттан", "ayet ayet"), `#/sura/${s.n}/hifz`)));
}
function knHear(s) { // чтецы в окне для этой суры
  knSheet(knT.listen(), h("div", { class: "kn-box kn-big-sheet kn-one" }, knVoices(s.n).el));
}

/* ── страница: вкладки, под каждой своё ── */
const KN_TABS = [["read", "#/suras"], ["listen", "#/listen"], ["learn", "#/suras/hifz"], ["mine", "#/bookmarks"]];
const KN_HREF = Object.fromEntries(KN_TABS), knKey = hash => (KN_TABS.find(([, h]) => h === hash) || [])[0];
const knTabs = cur => { const nav = h("nav", { class: "kn-tabs", "aria-label": LX("Разделы Корана", "Құран бөлімдері", "Kur’an bölümleri") });
  nav.append(...KN_TABS.map(([k, href]) => h("a", { href, "data-t": k, draggable: "false", "aria-current": k === cur ? "page" : null, html: k === "learn" ? `<span class="kn-l">${esc(knT.learn())}</span><span class="kn-s">${esc(LX("Учить", "Жаттау", "Ezberle"))}</span>` : esc(knT[k]()), onclick: e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button || !KN_PAGER?.alive()) return; e.preventDefault(); KN_PAGER.go(k);
  } }))); return nav; };
const knHead2 = cur => h("header", { class: "phead kn-head2" }, h("h1", {}, T("suras")), knTabs(cur));
const knTop = (k, ...x) => { const b = h("section", { class: `kn-top kn-top-${k}`, html: `<span class="kn-art" aria-hidden="true">${k === "listen" ? "" : `<img src="img/koran/${KN_PIC[k]}.webp" alt="" width="1536" height="1024" decoding="sync">`}</span>` }); b.append(...x); return b; };
const knLong = s => Math.max(...L(s.name).split(/[\s-]/).map(w => w.length)) > 8 ? " kn-lw" : ""; // длинное слово в имени: шрифт меньше
function pageKoran(v, page, reader) {
  READERS.forEach(r => r.img && picDecode(r.img[0])); // фото чтецов готовим заранее, чтобы «Слушать» открывалось сразу
  KN_ON.clear(); onListenChange = () => KN_ON.forEach(f => f());
  if (page === "hifz") page = "learn"; if (page && !KN_HREF[page]) return notFound(v);
  const cur = page || "read";
  v.classList.add("kn-page"); knPager(v, knHead2(cur), cur, (pane, k) => knFill(pane, k, reader));
}
function knFill(v, cur, reader) { // содержимое одной вкладки
  if (cur === "mine") return pageBookmarks(v);
  const X = knState(), box = h("div", { class: "kn-box" });
  v.append(box);
  if (cur === "read") {
    const top = knTop(cur, h("a", { class: "kn-resume" + knLong(X.read), href: knReadHref(X), html: `<div><small>${esc(X.ayah ? LX("Вы остановились", "Тоқтаған жеріңіз", "Kaldığınız yer") : LX("Начните отсюда", "Осыдан бастаңыз", "Buradan başlayın"))}</small><b>${esc(L(X.read.name))}</b><span class="kn-m">${esc(knAt(X))}</span><span class="kn-go">${esc(knGoRead(X))}${icon("arrow")}</span></div>${knBar(X)}` }));
    $(".kn-art", top).insertAdjacentHTML("beforeend", `<span class="kn-sky">${knAr(X.read)}</span>`);
    box.append(top, ...knList(s => knLine(s, ayatN(s.c), knAr(s), { "aria-haspopup": "dialog", onclick: () => knSura(s) }), "kn-3col"));
  } else if (cur === "listen") { const V = knVoices(0, reader); box.append(knTop(cur, V.el), ...knPlayList(V)); box.lastChild.classList.add("kn-3col"); }
  else { const P = knPlan(); box.append(knTop(cur, knToday(), P.today), ...P.rest); }
}
/* ── листание вкладок «Корана» ──
   Все четыре вкладки живут на одном экране рядом: соседние собираются заранее, пока человек смотрит на текущую, поэтому
   нажатие и свайп показывают готовое, картинки не пропадают. Палец ведёт вкладку за собой; вертикальная прокрутка,
   карусель чтецов и жест «назад» от края экрана остаются как были. */
let KN_PAGER = null;
function knPager(v, head, cur, fill) {
  const track = h("div", { class: "kn-track" }), panes = {}, order = KN_TABS.map(x => x[0]), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const pane = k => { if (!panes[k]) { const p = panes[k] = h("section", { class: "kn-pane off", "data-k": k }); p.inert = true; track.append(p); fill(p, k); } return panes[k]; };
  const near = (k, d) => order[order.indexOf(k) + d];
  v.append(head, track);
  { const p = pane(cur); p.classList.remove("off"); p.classList.add("on"); p.inert = false; }
  let anim = null, popping = false; // anim — вкладка доезжает; popping — ждём, пока браузер вернётся на шаг назад
  const mark = k => { $$("a", head).forEach(a => a.dataset.t === k ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); countHit(hitKey(...KN_HREF[k].slice(2).split("/"))); }; // вкладка сменилась без route(): для счётчика это новый раздел
  // выше этой прокрутки шапка со вкладками ещё видна; если пролистали дальше, новая вкладка начинается сразу под ней
  const tabsY = () => { const bar = $(".top"), inset = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().bottom : 0; return Math.max(0, Math.round(head.querySelector(".kn-tabs").getBoundingClientRect().top + scrollY - Math.max(0, inset))); };
  const step = () => track.clientWidth + 32; // с полями по бокам
  const place = (k, dir, y) => { const p = pane(k); p.style.transform = `translate3d(${dir * step()}px,${Math.max(0, scrollY - y)}px,0)`; p.classList.remove("off"); p.classList.add("near"); return p; };
  const away = p => { p.classList.remove("on", "near"); p.classList.add("off"); p.style.transform = ""; p.inert = true; };
  const slide = x => { track.style.transform = x ? `translate3d(${x.toFixed(1)}px,0,0)` : ""; };
  // вкладка k на своём месте: в одном кадре меняем содержимое и прокрутку, глаз скачка не видит
  const settle = (k, y) => {
    anim = null; track.style.transition = ""; slide(0); track.classList.remove("moving");
    order.forEach(o => { if (o !== k && panes[o]) away(panes[o]); });
    const p = pane(k); p.classList.remove("off", "near"); p.classList.add("on"); p.style.transform = ""; p.inert = false;
    if (y != null && Math.abs(scrollY - y) > 1) scrollTo(0, y);
    prepare();
  };
  const finish = () => { if (anim) { clearTimeout(anim.t); const a = anim; settle(a.k, a.y); } };
  const travel = (k, x, ms, y) => { // доводим дорожку до места x и закрепляем вкладку k
    if (calm.matches || document.hidden) return settle(k, y);
    track.classList.add("moving"); void track.offsetWidth;
    track.style.transition = `transform ${ms}ms cubic-bezier(.22,.8,.3,1)`; slide(x || .01);
    anim = { k, y, t: setTimeout(finish, ms + 20) };
  };
  const show = (k, y) => { // показать вкладку: на телефоне и планшете с движением, на компьютере сразу
    finish(); if (k === cur) { if (y != null) scrollTo(0, y); return; }
    const dir = order.indexOf(k) > order.indexOf(cur) ? 1 : -1, top = tabsY(), to = y != null ? y : Math.min(scrollY, top);
    cur = k; mark(k);
    if (y != null || innerWidth >= 900) return settle(k, to);
    place(k, dir, to); travel(k, -dir * step(), 260, to);
  };
  // история: «Читать» — основа раздела; остальные вкладки — один шаг над ней, поэтому «назад» с любой вкладки
  // возвращает в «Читать», а не выбрасывает из раздела
  const record = () => {
    const href = KN_HREF[cur], here = routeHash(), st = history.state || {};
    if (popping || here === href) return;
    if (ROUTE_ENTRY) SCROLLS[ROUTE_ENTRY.id] = scrollY;
    if (cur === "read" && st.knOver) { popping = true; history.back();
      setTimeout(() => { if (!popping) return; popping = false; if (api.alive() && knKey(routeHash()) !== cur) replaceRouteHash(KN_HREF[cur]); }, 700); return; }
    if (here === KN_HREF.read) { history.pushState({ iqraNav: { hash: href, from: here, more: false, id: Date.now().toString(36) + "-" + (++NAV_ID) }, knOver: 1 }, "", href); ROUTE_HASH = href; }
    else replaceRouteHash(href);
    ROUTE_ENTRY = history.state.iqraNav;
  };
  const go = k => { show(k); record(); };
  const api = KN_PAGER = { go, alive: () => v.isConnected && v.id === "view" && KN_PAGER === api, get cur() { return cur; }, near: d => near(cur, d),
    // переход по адресу (кнопка «назад», ссылка из плеера): true — справились без новой сборки экрана
    route(nav) {
      const k = knKey(routeHash()); if (!k || !api.alive()) return false;
      if (popping) { popping = false; if (cur !== k) record(); return true; }
      if (k === cur) return false;
      if (!nav.back && nav.from === KN_HREF.read) history.replaceState({ ...history.state, knOver: 1 }, "");
      show(k, nav.back ? nav.y || 0 : null); return true;
    } };
  // соседей собираем по одному, в свободное время
  let queue = 0;
  function prepare() { if (queue) return; const k = [near(cur, 1), near(cur, -1), ...order].find(o => o && !panes[o]); if (!k) return;
    const run = () => { queue = 0; if (!api.alive()) return; if (!drag && !anim) pane(k); prepare(); };
    queue = 1; routeDelay(() => window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : run(), 90); }

  /* жест */
  let s = null, drag = false, raf = 0;
  const EDGE = 26; // у самого края экрана — системный жест «назад»
  const paint = () => { raf = 0; if (!s) return; const d = s.dx < 0 ? 1 : -1, k = near(cur, d);
    if (k && s.k !== k) { if (s.k) away(panes[s.k]); s.k = k; place(k, d, s.y); }
    slide(k ? Math.max(-step(), Math.min(step(), s.dx)) : s.dx * .22); };
  v.addEventListener("touchstart", e => {
    if (s && drag) return; s = null; drag = false;
    if (e.touches.length !== 1 || document.documentElement.classList.contains("sheet-open")) return;
    const t = e.touches[0], el = e.target;
    if (t.clientX < EDGE || t.clientX > innerWidth - EDGE || el.closest(".sw-x") || (el.closest(".kn-rail") && el.closest(".kn-rail").scrollWidth > el.closest(".kn-rail").clientWidth + 2) || el.closest("input[type=range]") || (el.matches("input,textarea") && el === document.activeElement)) return;
    s = { x: t.clientX, y0: t.clientY, dx: 0, lx: t.clientX, lt: e.timeStamp, v: 0, k: null, y: 0 };
  }, { passive: true });
  v.addEventListener("touchmove", e => {
    if (!s) return; const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y0;
    if (!drag) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx) * .85 || e.touches.length > 1) { s = null; return; } // вертикаль — обычная прокрутка страницы
      if (!e.cancelable) { s = null; return; }
      finish(); drag = true; s.x = t.clientX; s.lx = t.clientX; s.y = Math.min(scrollY, tabsY()); track.style.transition = ""; track.classList.add("moving");
    }
    if (e.cancelable) e.preventDefault();
    s.dx = t.clientX - s.x; const dt = e.timeStamp - s.lt; if (dt > 0) s.v = .7 * ((t.clientX - s.lx) / dt) + .3 * s.v; s.lx = t.clientX; s.lt = e.timeStamp;
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: false });
  const end = e => {
    if (!s) return; const g = s; if (!drag) { s = null; return; }
    if (raf) { cancelAnimationFrame(raf); paint(); }
    s = null; drag = false;
    const W = step(), idle = e.timeStamp - g.lt > 90, sp = idle ? 0 : g.v, dir = g.dx < 0 ? 1 : -1, k = g.k;
    const yes = e.type === "touchend" && k && k === near(cur, dir) && (Math.abs(g.dx) > W * .32 || (Math.abs(sp) > .3 && Math.sign(sp) === -dir && Math.abs(g.dx) > 16)) && !(Math.abs(sp) > .3 && Math.sign(sp) === dir);
    const left = yes ? W - Math.abs(g.dx) : Math.abs(g.dx), ms = Math.round(Math.max(140, Math.min(300, left / Math.max(Math.abs(sp), 1.1))));
    if (yes) { cur = k; mark(k); travel(k, -dir * W, ms, g.y); record(); } else travel(cur, 0, ms, null);
  };
  v.addEventListener("touchend", end); v.addEventListener("touchcancel", end);
  onRouteLeave(() => { if (anim) clearTimeout(anim.t); if (KN_PAGER === api) KN_PAGER = null; });
  prepare();
}
/* ═════════════ намаз ═════════════ */
let NZ = null;
const loadNZ = () => NZ || (NZ = fetchJSON("data/namaz.json").catch(e => { NZ = null; throw e; }));
const hisnURL = id => `https://www.hisnmuslim.com/audio/ar/${id}.mp3`;
// таъаввуз читает тот же чтец, что и басмалу. Своя запись на EveryAyah есть у этих; у обучающей записи Хусари её нет,
// берём его же обычную. У остальных чтецов таъаввуза там нет: звучит Хусари, чтец сайта по умолчанию
const TAAWWUZ = new Set(["Husary_128kbps", "Alafasy_128kbps", "Ghamadi_40kbps", "Saood_ash-Shuraym_128kbps"]);
const taawwuzURL = (rec = S.reciter) => `https://everyayah.com/data/${TAAWWUZ.has(rec) ? rec : "Husary_128kbps"}/audhubillah.mp3`;
// запись к тексту: аят и таъаввуз (EveryAyah), дуа («Хиснуль-муслим») или отдельный файл по прямой ссылке (амин)
const txtURL = t => t.id === "taawwuz" ? taawwuzURL() : t.au ? ayahURL(t.au.s, t.au.a) : t.hm ? hisnURL(t.hm) : t.url || null;
// длинная дуа: внизу рамки текст плавно гаснет, под рамкой кнопка «Показать полностью» — видно, что это ещё не всё
function duaMore(body) {
  const btn = h("button", { class: "dua-more", type: "button", hidden: true, "aria-expanded": "false" }), full = () => body.classList.contains("open");
  const label = () => { btn.innerHTML = `<span>${esc(full() ? LX("Свернуть", "Жинау", "Daralt") : LX("Показать полностью", "Толық көрсету", "Tamamını göster"))}</span>` + icon("chevd"); btn.setAttribute("aria-expanded", String(full())); };
  const upd = () => { if (full() || !body.clientHeight) return; const more = body.scrollHeight - body.clientHeight; btn.hidden = more < 12; body.classList.toggle("rest-below", more - body.scrollTop > 12); };
  btn.onclick = () => {
    const from = body.offsetHeight; body.classList.toggle("open"); body.classList.remove("rest-below"); body.scrollTop = 0; label(); upd();
    const to = body.offsetHeight; if (!full()) { const r = body.getBoundingClientRect(); if (r.top < 90) body.closest(".dua").scrollIntoView({ block: "start", behavior: "smooth" }); }
    if (body.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) body.animate([{ maxHeight: from + "px", height: from + "px", overflow: "hidden" }, { maxHeight: to + "px", height: to + "px", overflow: "hidden" }], { duration: 320, easing: "cubic-bezier(.3,.7,.3,1)" });
  };
  label(); body.addEventListener("scroll", upd, { passive: true });
  if (window.ResizeObserver) { const ro = new ResizeObserver(upd); [...body.children].forEach(e => ro.observe(e)); ro.observe(body); } else routeDelay(upd, 400);
  return btn;
}
function duaCard(t, opts = {}) {
  const ru = S.lang === "ru";
  const card = h("div", { class: "dua" });
  const head = h("div", { class: "dua-h" }, h("b", {}, L(t.t)));
  if (t.x) head.append(h("span", { class: "pill gold" }, t.x));
  card.append(head);
  if (t.quran) {
    const su = suraBy(t.quran.s), ay = SURA_D[t.quran.s] && SURA_D[t.quran.s].ayat[t.quran.a - 1];
    if (ay) { const at = ayahLine(su, ay); at.classList.add("dua-ar"); card.append(at, h("p", { class: "dua-tr" }, t.tl ? TLC(t.tl) : capFirst(TLC(ay.tr)))); }
    const m = h("p", { class: "dua-m" }, skLine("70%")); card.append(m);
    loadTl(t.quran.s).then(a => { m.textContent = a[t.quran.a - 1]; }).catch(() => { m.textContent = T("tlErr"); });
  } else {
    card.append(h("p", { class: "dua-ar", lang: "ar" }, t.ar), h("p", { class: "dua-tr" }, TLC(t.tl || t.tr)), h("p", { class: "dua-m" }, L(t.m)));
  }
  // длинные дуа (кунут, Аятуль-Курси…) — в аккуратной рамке фиксированной высоты, текст листается внутри
  const arLen = t.quran ? ((SURA_D[t.quran.s] && SURA_D[t.quran.s].ayat[t.quran.a - 1] || { sp: [] }).sp.map(x => x[0]).join("").length) : String(t.ar || "").length;
  if (arLen > 170 && card.querySelectorAll) {
    const body = h("div", { class: "dua-body" }); [...card.querySelectorAll(":scope > .dua-ar, :scope > .dua-tr, :scope > .dua-m")].forEach(e => body.append(e));
    card.insertBefore(body, card.children[1] || null); card.classList.add("dua-long"); body.after(duaMore(body));
  }
  if (t.note) card.append(h("p", { class: "dua-note", html: icon("bulb") + esc(L(t.note)) }));
  if (t.src) card.append(h("p", { class: "dua-src" }, L(t.src)));
  // живой голос: аяты — чтец (EveryAyah), дуа и зикры — запись из «Хиснуль-муслим»; синтезатор речи не используем
  const src = txtURL(t);
  const foot = h("div", { class: "dua-f" });
  if (src) {
    const pb = h("button", { class: "saybtn", type: "button", html: icon("sound") + `<span>${esc(LX("Слушать", "Тыңдау", "Dinle"))}</span>` });
    pb.onclick = () => playURL(src, pb);
    foot.append(pb);
  }
  if (opts.count) foot.append(azkCounter(t, card));
  if (foot.children.length) card.append(foot);
  return card;
}
// позы намаза (ханафитский мазхаб): m_ — мужчины, f_ — женщины; лица не рисуем
const POSE_NAMES = { qiyam: ["Қиям", "Стояние", "Kıyam"], ruku: ["Рукуғ", "Поклон", "Rükû"], sujud: ["Сәжде", "Суджуд", "Secde"], julus: ["Отырыс", "Сидение", "Ka'de"] };
const POSE_OF = ["qiyam", "qiyam", "qiyam", "qiyam", "qiyam", "qiyam", "ruku", "qiyam", "sujud", "qiyam", "julus", "julus"];
// позы намаза: картинки из img/namaz (webp + png), m-/f- по переключателю «Мужчины / Женщины» (S.nzg)
const POSE_TILE = { qiyam: "kiyam", ruku: "ruku", sujud: "sudzhud", julus: "dzhalsa" };
// картинка к каждому из 12 шагов; у шагов 9 и 12 по две (суджуд и сидение, салям направо и налево)
const STEP_IMG = [["kauma"], ["takbir"], ["kiyam"], ["kiyam"], ["kiyam"], ["kiyam"], ["ruku"], ["kauma"],
  [["sudzhud", ["Суджуд", "Сәжде", "Secde"]], ["dzhalsa", ["Сидение между суджудами", "Екі сәжде арасындағы отырыс", "İki secde arası oturuş"]]], ["kiyam"], ["tashahhud"],
  [["salyam-vpravo", ["Направо", "Оңға", "Sağa"]], ["salyam-vlevo", ["Налево", "Солға", "Sola"]]]];
// подпись для экранных дикторов: [ru, kk, tr]
const POSE_ALT = {
  takbir: ["поднимает руки для открывающего такбира", "ашу тәкбірі үшін қолын көтереді", "iftitah tekbiri için ellerini kaldırıyor"],
  kiyam: ["стоит в намазе, руки сложены", "намазда қолын байлап тұр", "namazda ellerini bağlamış ayakta duruyor"],
  ruku: ["в поясном поклоне (руку)", "рукуғта, белден иіліп тұр", "rükûda"],
  kauma: ["стоит прямо, руки опущены", "қолын түсіріп, тік тұр", "elleri yanda dik duruyor"],
  sudzhud: ["в земном поклоне (суджуд)", "сәждеде", "secdede"],
  dzhalsa: ["сидит между двумя суджудами", "екі сәжденің арасында отыр", "iki secde arasında oturuyor"],
  tashahhud: ["сидит и поднимает указательный палец в ташаххуде", "ташаһһудта отырып, сұқ саусағын көтереді", "teşehhütte oturup şehadet parmağını kaldırıyor"],
  "salyam-vpravo": ["поворачивает голову направо для саляма", "сәлем беру үшін басын оңға бұрады", "selam için başını sağa çeviriyor"],
  "salyam-vlevo": ["поворачивает голову налево для саляма", "сәлем беру үшін басын солға бұрады", "selam için başını sola çeviriyor"] };
const posePic = (name, mini) => {
  const g = S.nzg === "f" ? "f" : "m", f = `img/namaz/${g}-${name}${mini ? "-mini" : ""}`;
  return dkPic(f, { alt: mini ? "" : (g === "f" ? LX("Женщина", "Әйел", "Kadın") : LX("Мужчина", "Ер адам", "Erkek")) + " " + LX(...POSE_ALT[name]), width: mini ? "360" : "960", height: mini ? "313" : "660" });
};
function stepPics(i) {
  const L = STEP_IMG[i] || ["kiyam"];
  if (typeof L[0] === "string") return h("div", { class: "nz-pic" }, posePic(L[0]));
  return h("div", { class: "nz-pics2" }, L.map(([n, cap]) => h("figure", {}, h("div", { class: "nz-pic" }, posePic(n)), h("figcaption", {}, LX(...cap)))));
}
// раздел «Намаз»: при входе заранее готовим картинки поз и омовения для выбранного пола (≈0,5 МБ),
// чтобы шаги и переключатели показывали их сразу
function namazWarm() {
  const g = S.nzg === "f" ? "f" : "m", u = [];
  Object.values(POSE_TILE).forEach(n => u.push(picWebp(`img/namaz/${g}-${n}-mini`)));
  STEP_IMG.flat(2).filter(x => typeof x === "string" && /^[a-z-]+$/.test(x)).forEach(n => u.push(picWebp(`img/namaz/${g}-${n}`)));
  Object.values(g === "f" ? WD_IMG_F : WD_IMG).forEach(L => (L || []).forEach(x => u.push(picWebp(`img/wudu/${x[0]}`))));
  const list = [...new Set(u)].map(x => new URL(x, location.href).href);
  const next = k => { if (k < list.length) picDecode(list[k]).then(() => next(k + 1)); };
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => next(0));
}
function genderSeg(onChange, cls = "") {
  const ru = S.lang === "ru";
  const seg = h("div", { class: "gseg " + cls, role: "group", "aria-label": LX("Для кого", "Кім үшін", "Kimin için") });
  [["m", LX("Мужчины", "Ер адамдар", "Erkekler")], ["f", LX("Женщины", "Әйелдер", "Kadınlar")]].forEach(([g, t]) => {
    const b = h("button", { type: "button", "aria-pressed": String((S.nzg === "f" ? "f" : "m") === g) }, t);
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); S.nzg = g; save(); $$("button", seg).forEach(x => x.setAttribute("aria-pressed", String(x === b))); onChange(); };
    seg.append(b);
  });
  return seg;
}
const shelf = (title, note, href) => h("div", { class: "shelf" }, h("h2", {}, title), note ? h(href ? "a" : "span", { href: href || null }, note) : null);
const prayerName = p => L(p.n).replace(/\s*\(.*\)\s*$/, "");
async function pageNamaz(v, sub) {
  const d = await loadNZ();
  const ru = S.lang === "ru";
  if (sub === "how") return nzHow(v, d);
  if (sub === "wudu") return nzWudu(v);
  if (sub === "prayers") return nzPrayers(v, d);
  if (sub === "read") return nzRead(v, d);
  if (sub === "after") { await loadSura(2); return nzAfter(v, d); }
  if (sub === "witr") return nzWitr(v, d);
  if (sub === "times") return nzTimes(v);
  if (sub === "azkar") { location.replace("#/zikr/morning"); return; }
  if (sub === "duas") return nzDuas(v);
  if (sub === "ramadan") return nzRamadan(v);
  if (sub) return notFound(v);
  v.append(namazHeading(T("namaz")));
  const main = h("div", { class: "nz-main" }), aside = h("aside", { class: "nz-aside" });
  v.append(h("div", { class: "nz-grid" }, main, aside));
  nzAside(aside, d);
  const poses = h("span", { class: "nz-poses" });
  const drawP = () => { swapIn(poses, ["qiyam", "ruku", "sujud", "julus"].map(k => h("span", { class: "nz-pose" }, h("span", { class: "pz" }, posePic(POSE_TILE[k], true)), h("small", {}, L({ kk: POSE_NAMES[k][0], ru: POSE_NAMES[k][1], tr: POSE_NAMES[k][2] }))))); };
  drawP();
  main.append(h("div", { class: "nz-hero" },
    h("a", { class: "nz-hero-h", href: "#/namaz/how", html: `<span><b>${esc(LX("Как совершать намаз?", "Намаз қалай оқылады?", "Namaz nasıl kılınır?"))}</b><small>${d.steps.length} ${esc(LX("шагов: что читать и когда", "қадам: не және қашан оқылады", "adım: ne ve ne zaman okunur"))}</small></span><span class="go">${icon("chev")}</span>` }),
    genderSeg(drawP), h("a", { class: "nz-poses-a", href: "#/namaz/how", "aria-label": LX("Пошаговая инструкция", "Қадамдық нұсқаулық", "Adım adım anlatım") }, poses)));

  const fardOf = p => (p.r.find(([k]) => k === "f") || [0, 0])[1];
  main.append(shelf(LX("Пять намазов", "Бес уақыт намаз", "Beş vakit namaz"), LX("ракааты фарда", "парыз рәкағаттары", "farz rekâtları")),
    h("div", { class: "nz-five" }, d.prayers.map(p => h("a", { href: "#/namaz/prayers", html: `<b class="num">${fardOf(p)}</b><small>${esc(prayerName(p))}</small>` }))));

  const firstW = s => String(s).split(/\s+/)[0];
  main.append(shelf(LX("Что читать в намазе?", "Намазда не оқылады?", "Namazda ne okunur?"), LX("все тексты →", "барлық мәтін →", "tüm metinler →"), "#/namaz/read"),
    h("div", { class: "nz-rlist" }, [[L(d.texts.sana.t), firstW(d.texts.sana.ar)], [LX("Аль-Фатиха", "Әл-Фатиха", "Fâtiha"), "ٱلْحَمْدُ"], [L(d.texts.tashahhud.t), firstW(d.texts.tashahhud.ar)]].map(([t, ar], i) =>
      h("a", { href: "#/namaz/read", html: `<i>${i + 1}</i><b>${esc(t)}</b><span class="ar" lang="ar">${esc(ar)}</span>` }))));

  // после намаза, зикр и дуа: на телефоне — разделами внизу, на планшете и компьютере — плитками под временем намаза
  const nzLinks = [
    ["#/namaz/after", "quran", LX("Аят аль-Курси", "Аятул-Күрси", "Âyetü'l-Kürsî"), LX("истигфар и дуа", "истиғфар мен дұға", "istiğfar ve dua")],
    ["#/namaz/witr", "moon", LX("Витр", "Үтір", "Vitir"), LX("и дуа «Кунут»", "және «Құнут» дұғасы", "ve Kunut duası")],
    ["#/zikr", "beads", LX("Зикр", "Зікір", "Zikir"), tsbTotal() ? fmtN(tsbTotal()) : LX("тасбих и азкары", "тәсбих пен зікірлер", "tesbih ve ezkâr")],
    ["#/namaz/duas", "learn", LX("Дуа на каждый день", "Күнделікті дұғалар", "Her gün için dualar"), LX("Сон, дом, еда, мечеть", "Ұйқы, үй, тамақ, мешіт", "Uyku, ev, yemek, cami")]];
  const glass = ([href, ic, t, sub]) => h("a", { class: "glass", href, html: `<span class="t-ic solid ci">${NZ_PIC[ic] ? pic(NZ_PIC[ic], ic) : cic(ic)}</span><span><b>${esc(t)}</b><small class="num">${esc(sub)}</small></span>` });
  // как на компьютере: квадратные плитки — иконка и короткое название (на телефоне — сеткой 2×2 под заголовком)
  const linksNav = h("nav", { class: "nz-links", "aria-label": LX("После намаза, зикр и дуа", "Намаздан кейін, зікір мен дұға", "Namazdan sonra, zikir ve dua") },
    nzLinks.map(([href, ic, t, sub]) => h("a", { class: "nz-link", href }, h("span", { class: "nz-link-ic ci has-pic", "aria-hidden": "true", html: NZ_PIC[ic] ? pic(NZ_PIC[ic], ic) : cic(ic) }), h("span", { class: "nz-link-t" }, h("b", {}, t)))));
  if (aside.classList.contains("nz-aside-phone")) {
    // «Что читать в намазе» и «После намаза» — парой: вертикально друг под другом, горизонтально рядом
    linksNav.classList.add("nz-links-phone");
    const rl = main.lastElementChild, rs = rl && rl.previousElementSibling;
    main.append(h("div", { class: "nz-pair" }, h("div", { class: "nz-pair-a" }, rs, rl), h("div", { class: "nz-pair-b" }, shelf(LX("После намаза", "Намаздан кейін", "Namazdan sonra")), linksNav)));
  }
  else aside.append(linksNav);

}
// компас киблы — только там, где есть датчик направления (телефон, планшет)
const hasCompass = () => !!(globalThis.matchMedia && matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in globalThis);
const isPhoneLayout = () => !!(globalThis.matchMedia && matchMedia("(max-width: 599px), (max-height: 500px)").matches);
const QB_SIDES = [["Север", "Солтүстік", "Kuzey"], ["Северо-восток", "Солтүстік-шығыс", "Kuzeydoğu"], ["Восток", "Шығыс", "Doğu"], ["Юго-восток", "Оңтүстік-шығыс", "Güneydoğu"], ["Юг", "Оңтүстік", "Güney"], ["Юго-запад", "Оңтүстік-батыс", "Güneybatı"], ["Запад", "Батыс", "Batı"], ["Северо-запад", "Солтүстік-батыс", "Kuzeybatı"]];
function qiblaMini() {
  const c = S.city, g = gpsRecent(), ok = !!g || (c && hasCityCoords(c)), q = g ? qiblaDeg(g.lat, g.lng) : ok ? qiblaDeg(+c.lat, +c.lng) : 0, side = QB_SIDES[Math.round(q / 45) % 8];
  return h("a", { class: "qb-mini", href: "#/namaz/times" }, h("span", { class: "qb-mini-ic has-pic", "aria-hidden": "true", html: pic("ic-kibla", "compass") }),
    h("span", {}, h("b", {}, LX("Кибла", "Құбыла", "Kıble") + (ok ? ` · ${Math.round(q)}°` : "")),
      h("small", {}, ok ? LX(`${side[0]}. Откройте компас`, `${side[1]}. Компасты ашыңыз`, `${side[2]}. Pusulayı açın`) : LX("Выберите город", "Қаланы таңдаңыз", "Şehir seçin"))));
}
// время на сегодня с ракаатами фарда; ближайший намаз выделен
function nzToday(d) {
  const box = h("section", { class: "nz-today" });
  const head = h("div", { class: "nzt-h" }, h("b", {}, LX("Сегодня", "Бүгін", "Bugün") + (S.city ? " · " + cityT(S.city) : "")), h("a", { href: "#/namaz/times" }, S.city ? LX("Подробнее", "Толығырақ", "Ayrıntılar") : LX("Выбрать город", "Қаланы таңдау", "Şehir seç")));
  box.append(head);
  const keys = ["fajr", "dhuhr", "asr", "maghrib", "isha"], fard = d.prayers.map(p => (p.r.find(([k]) => k === "f") || [0, 0])[1]);
  const rows = h("div", { class: "nzt-rows" }, keys.map((k, i) => h("a", { class: "nzt-r", href: "#/namaz/prayers", "data-k": k },
    h("b", {}, ptName(k)), h("span", { class: "num nzt-t" }, "—"), h("small", {}, LX(`${fard[i]} ${plRu(fard[i], "ракаат", "ракаата", "ракаатов")} фарда`, `${fard[i]} рәкағат парыз`, `${fard[i]} rekât farz`)))));
  box.append(rows);
  if (S.city) {
    const paint = () => timesFor(S.city, cityNow(S.city)).then(t => { rows.querySelectorAll(".nzt-r").forEach(r => { r.querySelector(".nzt-t").textContent = t[r.dataset.k] || "—"; }); return nextPrayer(S.city); })
      .then(n => rows.querySelectorAll(".nzt-r").forEach(r => r.classList.toggle("on", !!(n && n.today && n.k === r.dataset.k)))).catch(() => {});
    paint(); pwLive(() => box.isConnected, paint); // следующий намаз подсвечивается по часам, пока экран открыт
  }
  return box;
}
function nzAside(aside, d) {
  if (isPhoneLayout()) { aside.append(prayerRow()); aside.classList.add("nz-aside-phone"); return; }
  if (hasCompass()) aside.append(nzToday(d), h("div", { class: "qb-row" }, qiblaMini(), ramadanTile()));
  else aside.append(prayerRow(), nzToday(d));
}
function nzHow(v, d) {
  const ru = S.lang === "ru";
  const figs = [];
  v.append(backHead("#/namaz", LX("Как совершать намаз?", "Намаз қалай оқылады?", "Namaz nasıl kılınır?"), LX("Намаз из 2 ракаатов — по порядку", "2 рәкағатты намаз — ретімен", "2 rekâtlı namaz — sırasıyla"), wuduBtn()),
    wuduHint(),
    genderSeg(() => figs.forEach(([el, i]) => swapIn(el, stepPics(i))), "light"));
  const ol = h("ol", { class: "nz-steps car" });
  d.steps.forEach((st, i) => {
    const k = POSE_OF[i] || "qiyam";
    const fig = h("div", { class: "nz-st-pic" }, stepPics(i)); figs.push([fig, i]);
    const li = h("li", {}, h("div", { class: "nz-st-h" }, h("div", {}, h("small", { class: "muted" }, `${LX("Шаг", "Қадам", "Adım")} ${i + 1} · ${L({ kk: POSE_NAMES[k][0], ru: POSE_NAMES[k][1], tr: POSE_NAMES[k][2] })}`), h("h3", {}, L(st.t)))), fig, mdEl(st.d));
    st.items.forEach(key => li.append(duaCard(d.texts[key])));
    if (st.sura) li.append(h("a", { class: "btn ghost", href: `#/sura/${st.sura}`, html: icon("stand") + esc(LX("Открыть «Аль-Фатиху» с аудио", "«Фатиханы» аудиомен ашу", "Fâtiha'yı sesli aç")) }));
    if (st.suras) li.append(h("div", { class: "nz-suras" }, st.suras.map(n => { const s = suraBy(n); return h("a", { class: "pill primary", href: `#/sura/${n}` }, `${n}. ${L(s.name)}`); })));
    ol.append(li);
  });
  const c = carousel([...ol.children], ol, "nzStep", LX("Шаг", "Қадам", "Adım"));
  v.append(c.nav, h("div", { class: "slide-clip" }, ol), c.foot);
}
/* ═════════════ омовение (вуду), ханафитский мазхаб — шаги сверены с источниками 19.12 ═════════════ */
// кнопка-капля справа в шапке «Как совершать намаз?»: на телефоне только иконка, на планшете и ПК — с подписью
const wuduBtn = () => h("a", { class: "wd-btn", href: "#/namaz/wudu", title: LX("Омовение", "Дәрет", "Abdest"), "aria-label": LX("Омовение перед намазом", "Намаз алдындағы дәрет", "Namazdan önce abdest") },
  h("span", { class: "wd-btn-ic", "aria-hidden": "true", html: icon("drop") }), h("b", {}, LX("Омовение", "Дәрет", "Abdest")));
// тонкая строка в начале страницы
const wuduHint = () => h("a", { class: "wd-hint", href: "#/namaz/wudu" },
  h("span", { class: "wd-hint-ic ci", "aria-hidden": "true", html: cic("drop") }),
  h("span", {}, LX("Перед намазом нужно омовение", "Намаз алдында дәрет алу керек", "Namazdan önce abdest gerekir")),
  h("small", {}, h("span", {}, LX("Как совершать", "Қалай алынады", "Nasıl alınır")), " →"));
// k: f — фард (обязательно), s — сунна, m — желательно; x — сколько раз; m/w — пояснение для мужчин/женщин
// все тексты — сразу на трёх языках { ru, kk, tr }, читать через L(): язык можно сменить без перезагрузки
// картинки шагов: иллюстрации из img/wudu (webp + png для старых браузеров), ленивая загрузка
const WD_RL = { ar: { ru: "Правая рука", kk: "Оң қол", tr: "Sağ kol" }, al: { ru: "Левая рука", kk: "Сол қол", tr: "Sol kol" }, fr: { ru: "Правая нога", kk: "Оң аяқ", tr: "Sağ ayak" }, fl: { ru: "Левая нога", kk: "Сол аяқ", tr: "Sol ayak" } };
const WD_IMG = {
  niyyah: [["01", { ru: "Мужчина у раковины держит правую ладонь у сердца", kk: "Ер адам қолжуғыштың жанында оң алақанын жүрегіне қойып тұр", tr: "Lavabonun yanındaki erkek sağ elini kalbinin üzerinde tutuyor" }]],
  hands: [["02", { ru: "Мужчина моет кисти рук под струёй воды, растирая пальцы", kk: "Ер адам ағын су астында қолын жуып, саусақтарын ысқылап тұр", tr: "Erkek akan suyun altında ellerini yıkıyor, parmaklarını ovuyor" }]],
  mouth: [["03", { ru: "Мужчина подносит правой ладонью воду ко рту, левая рука на раковине", kk: "Ер адам оң алақанымен аузына су апарып тұр, сол қолы қолжуғышта", tr: "Erkek sağ avucuyla ağzına su götürüyor, sol eli lavaboda" }]],
  nose: [["04", { ru: "Мужчина подносит правой ладонью воду к носу", kk: "Ер адам оң алақанымен мұрнына су апарып тұр", tr: "Erkek sağ avucuyla burnuna su götürüyor" }]],
  face: [["05", { ru: "Мужчина умывает лицо обеими ладонями", kk: "Ер адам екі алақанымен бетін жуып тұр", tr: "Erkek iki avucuyla yüzünü yıkıyor" }]],
  arms: [["06-pravaya", { ru: "Правая рука под струёй, левая ладонь моет её до локтя", kk: "Оң қол ағын су астында, сол алақан оны шынтаққа дейін жуып тұр", tr: "Sağ kol suyun altında, sol el onu dirseğe kadar yıkıyor" }, WD_RL.ar], ["06-levaya", { ru: "Левая рука под струёй, правая ладонь моет её до локтя", kk: "Сол қол ағын су астында, оң алақан оны шынтаққа дейін жуып тұр", tr: "Sol kol suyun altında, sağ el onu dirseğe kadar yıkıyor" }, WD_RL.al]],
  head: [["07", { ru: "Мужчина без тюбетейки проводит мокрыми ладонями по голове", kk: "Тақиясын шешкен ер адам дымқыл алақанымен басын сипап тұр", tr: "Takkesiz erkek ıslak elleriyle başını meshediyor" }]],
  ears: [["08", { ru: "Мужчина протирает уши указательными пальцами", kk: "Ер адам сұқ саусақтарымен құлағына мәсіх тартып тұр", tr: "Erkek işaret parmaklarıyla kulaklarını meshediyor" }]],
  neck: [["09", { ru: "Мужчина, вид со спины, протирает шею сзади тыльной стороной пальцев", kk: "Арқасынан көрінген ер адам саусақтарының сыртымен желкесіне мәсіх тартып тұр", tr: "Arkadan görünen erkek parmaklarının dışıyla ensesini meshediyor" }]],
  feet: [["10-pravaya", { ru: "Мужчина сидит на скамье и левой рукой моет правую стопу под краном", kk: "Ер адам орындықта отырып, шүмек астында оң аяғын сол қолымен жуып тұр", tr: "Taburede oturan erkek sağ ayağını musluğun altında sol eliyle yıkıyor" }, WD_RL.fr], ["10-levaya", { ru: "Мужчина сидит на скамье и левой рукой моет левую стопу под краном", kk: "Ер адам орындықта отырып, шүмек астында сол аяғын сол қолымен жуып тұр", tr: "Taburede oturan erkek sol ayağını musluğun altında sol eliyle yıkıyor" }, WD_RL.fl]],
  dua: [["11", { ru: "Мужчина стоит с поднятыми ладонями и читает дуа", kk: "Ер адам алақан жайып, дұға оқып тұр", tr: "Erkek ayakta ellerini açmış, dua ediyor" }]],
};
const WD_IMG_F = {
  niyyah: [["zh-01", { ru: "Женщина в платке у раковины держит правую ладонь у сердца", kk: "Орамалды әйел қолжуғыштың жанында оң алақанын жүрегіне қойып тұр", tr: "Lavabonun yanındaki başörtülü kadın sağ elini kalbinin üzerinde tutuyor" }]],
  hands: [["zh-02", { ru: "Женщина моет кисти рук под струёй воды", kk: "Әйел ағын су астында қолын жуып тұр", tr: "Kadın akan suyun altında ellerini yıkıyor" }]],
  mouth: [["zh-03", { ru: "Женщина подносит правой ладонью воду ко рту", kk: "Әйел оң алақанымен аузына су апарып тұр", tr: "Kadın sağ avucuyla ağzına su götürüyor" }]],
  nose: [["zh-04", { ru: "Женщина подносит правой ладонью воду к носу", kk: "Әйел оң алақанымен мұрнына су апарып тұр", tr: "Kadın sağ avucuyla burnuna su götürüyor" }]],
  face: [["zh-05", { ru: "Женщина в платке умывает лицо обеими ладонями", kk: "Орамалды әйел екі алақанымен бетін жуып тұр", tr: "Başörtülü kadın iki avucuyla yüzünü yıkıyor" }]],
  arms: [["zh-06-pravaya", { ru: "Рука под струёй, другая ладонь моет её до локтя, рукав поднят", kk: "Жеңі түрілген қол ағын су астында, екінші алақан оны шынтаққа дейін жуып тұр", tr: "Yeni sıvanmış kol suyun altında, diğer el onu dirseğe kadar yıkıyor" }, WD_RL.ar], ["zh-06-levaya", { ru: "Вторая рука под струёй, ладонь моет её до локтя, рукав поднят", kk: "Жеңі түрілген екінші қол ағын су астында, алақан оны шынтаққа дейін жуып тұр", tr: "Yeni sıvanmış ikinci kol suyun altında, diğer el onu dirseğe kadar yıkıyor" }, WD_RL.al]],
  head: [["zh-07", { ru: "Женщина в платке проводит мокрыми ладонями по голове", kk: "Орамалды әйел дымқыл алақанымен басын сипап тұр", tr: "Başörtülü kadın ıslak elleriyle başını meshediyor" }, { ru: "На картинке ладони поверх платка, чтобы было видно движение. Протирают сами волосы: платок снимите или сдвиньте.", kk: "Қимыл көрінуі үшін суретте алақан орамалдың үстінде тұр. Мәсіх шаштың өзіне тартылады: орамалды шешіңіз немесе ысырыңыз.", tr: "Hareket görünsün diye resimde eller başörtüsünün üzerinde. Mesh saçın kendisine yapılır: başörtüsünü çıkarın ya da kaydırın." }]],
  ears: [["zh-08", { ru: "Женщина протирает уши, пальцы под платком", kk: "Әйел саусақтарын орамалдың астынан кіргізіп, құлағына мәсіх тартып тұр", tr: "Kadın parmakları başörtüsünün altında kulaklarını meshediyor" }]],
  neck: [["zh-09", { ru: "Женщина протирает шею сзади, руки под платком", kk: "Әйел қолын орамалдың астынан кіргізіп, желкесіне мәсіх тартып тұр", tr: "Kadın elleri başörtüsünün altında ensesini meshediyor" }]],
  feet: [["zh-10-pravaya", { ru: "Женщина сидит на скамье и левой рукой моет правую стопу под краном", kk: "Әйел орындықта отырып, шүмек астында оң аяғын сол қолымен жуып тұр", tr: "Taburede oturan kadın sağ ayağını musluğun altında sol eliyle yıkıyor" }, WD_RL.fr], ["zh-10-levaya", { ru: "Женщина сидит на скамье и левой рукой моет левую стопу под краном", kk: "Әйел орындықта отырып, шүмек астында сол аяғын сол қолымен жуып тұр", tr: "Taburede oturan kadın sol ayağını musluğun altında sol eliyle yıkıyor" }, WD_RL.fl]],
  dua: [["zh-11", { ru: "Женщина в платке стоит с поднятыми ладонями и читает дуа", kk: "Орамалды әйел алақан жайып, дұға оқып тұр", tr: "Başörtülü kadın ayakta ellerini açmış, dua ediyor" }]],
};
const wdPic = ([f, alt]) => dkPic(`img/wudu/${f}`, { alt: L(alt), width: "960", height: "660" });
function wdPics(k, g) {
  const P = (g === "f" ? WD_IMG_F : WD_IMG)[k];
  if (!P) return h("div", { class: "wd-pic-box wd-pic-ph", role: "img", "aria-label": LX("Картинка к этому шагу скоро появится", "Бұл қадамның суреті жақында шығады", "Bu adımın resmi yakında eklenecek"), html: icon("drop") + `<span>${esc(LX("Картинка скоро появится", "Сурет жақында шығады", "Resim yakında eklenecek"))}</span>` });
  if (P.length === 1) return P[0][2] ? h("figure", { class: "wd-pic1" }, h("div", { class: "wd-pic-box" }, wdPic(P[0])), h("figcaption", {}, L(P[0][2]))) : h("div", { class: "wd-pic-box" }, wdPic(P[0]));
  return h("div", { class: "wd-pics2" }, P.map(x => h("figure", {}, h("div", { class: "wd-pic-box" }, wdPic(x)), h("figcaption", {}, L(x[2])))));
}
const WUDU = [
  { p: "niyyah", k: "s", t: { ru: "Намерение и «Бисмиллях»", kk: "Ниет және «Бисмилләһ»", tr: "Niyet ve «Bismillâh»" }, d: { ru: "Намерьтесь в сердце совершить омовение ради Аллаха и скажите «Бисмилляхи». Вслух намерение произносить не нужно.", kk: "Аллаһ разылығы үшін дәрет алуды жүрекпен ниет етіп, «Бисмилләһ» деңіз. Ниетті дауыстап айту қажет емес.", tr: "Allah rızası için abdest almaya kalben niyet edin ve «Bismillâh» deyin. Niyeti sesli söylemek gerekmez." }, ar: "بِسْمِ ٱللَّٰهِ", tl: { ru: "Бисмилляхи", kk: "Бисмилләһ", tr: "Bismillâh" } },
  { p: "hands", k: "s", x: 3, t: { ru: "Кисти рук", kk: "Қолдың басы", tr: "Eller" }, d: { ru: "Вымойте кисти до запястий, сначала правую. Промойте между пальцами.", kk: "Қолыңызды білезікке дейін жуыңыз, алдымен оң қолды. Саусақтардың арасын салалап жуыңыз.", tr: "Ellerinizi bileklere kadar yıkayın, önce sağ eli. Parmak aralarını da ovarak yıkayın." }, m: { ru: "Свободное кольцо подвигайте. Тесное кольцо или часы сдвиньте обязательно, иначе вода не дойдёт до кожи.", kk: "Кең сақинаны қозғаңыз. Тар сақинаны не сағатты міндетті түрде жылжытыңыз, әйтпесе су теріге жетпейді.", tr: "Geniş yüzüğü oynatın. Dar yüzüğü veya saati mutlaka kaydırın, yoksa su deriye ulaşmaz." }, w: { ru: "Свободные кольца и браслеты подвигайте. Тесные сдвиньте обязательно, иначе вода не дойдёт до кожи.", kk: "Кең сақина мен білезікті қозғаңыз. Тарын міндетті түрде жылжытыңыз, әйтпесе су теріге жетпейді.", tr: "Geniş yüzük ve bilezikleri oynatın. Dar olanları mutlaka kaydırın, yoksa su deriye ulaşmaz." } },
  { p: "mouth", k: "s", x: 3, t: { ru: "Рот", kk: "Ауыз", tr: "Ağız" }, d: { ru: "Каждый раз набирайте новую воду правой рукой и полощите весь рот. Желательно почистить зубы мисваком или пальцем.", kk: "Әр жолы оң қолмен жаңа су алып, ауызды толық шайыңыз. Тісті мисуакпен немесе саусақпен тазалаған абзал.", tr: "Her defasında sağ elle yeni su alıp ağzın tamamını çalkalayın. Dişleri misvakla ya da parmakla temizlemek güzeldir." }, n: { ru: "Если вы не поститесь, полощите тщательно, до горла. В пост — осторожно, чтобы вода не попала внутрь.", kk: "Ораза болмасаңыз, тамаққа дейін жеткізіп, жақсылап шайыңыз. Ораза кезінде су жұтылып кетпеуі үшін абайлаңыз.", tr: "Oruçlu değilseniz boğaza kadar iyice çalkalayın. Oruçluyken su kaçmaması için dikkatli olun." } },
  { p: "nose", k: "s", x: 3, t: { ru: "Нос", kk: "Мұрын", tr: "Burun" }, d: { ru: "Каждый раз новой водой: втяните воду в нос правой рукой и высморкайте её левой.", kk: "Әр жолы жаңа сумен: оң қолмен мұрынға су тартып, сол қолмен сіңбіріңіз.", tr: "Her defasında yeni suyla: sağ elle burna su çekin, sol elle sümkürün." }, n: { ru: "Если вы не поститесь, втягивайте воду глубже. В пост — неглубоко.", kk: "Ораза болмасаңыз, суды тереңірек тартыңыз. Ораза кезінде терең тартпаңыз.", tr: "Oruçlu değilseniz suyu daha derine çekin. Oruçluyken derine çekmeyin." } },
  { p: "face", k: "f", x: 3, t: { ru: "Лицо", kk: "Бет", tr: "Yüz" }, d: { ru: "Вымойте всё лицо: от линии роста волос до низа подбородка и от уха до уха. Один раз полностью — фард, три раза — сунна.", kk: "Бетті толық жуыңыз: шаш шыққан жерден иектің астына дейін және екі құлақтың арасын. Бір рет толық жуу — парыз, үш рет жуу — сүннет.", tr: "Yüzün tamamını yıkayın: saç bitiminden çene altına, bir kulaktan öbür kulağa kadar. Bir kez tam yıkamak farz, üç kez yıkamak sünnettir." }, m: { ru: "Кожу под редкой бородой и видимую часть густой бороды промыть обязательно. Провести мокрыми пальцами между волосками бороды — сунна.", kk: "Сирек сақалдың астындағы теріні және қалың сақалдың көрініп тұрған бөлігін жуу міндетті. Дымқыл саусақпен сақалды салалау — сүннет.", tr: "Seyrek sakalın altındaki deriyi ve sık sakalın görünen kısmını yıkamak gerekir. Islak parmaklarla sakalı aralamak sünnettir." }, w: { ru: "Уберите волосы с лица. Водостойкую косметику, которая не пропускает воду, смойте заранее.", kk: "Беттегі шашты жинап қойыңыз. Су өткізбейтін косметиканы алдын ала кетіріңіз.", tr: "Saçları yüzünüzden çekin. Su geçirmeyen makyajı önceden temizleyin." } },
  { p: "arms", k: "f", x: 3, t: { ru: "Руки до локтей", kk: "Қолды шынтаққа дейін", tr: "Dirseklere kadar kollar" }, d: { ru: "Вымойте правую руку от кончиков пальцев до локтя включительно, затем левую. Один раз полностью — фард, три раза — сунна. Промойте между пальцами.", kk: "Оң қолды саусақ ұшынан шынтақпен қоса жуыңыз, содан кейін сол қолды. Бір рет толық жуу — парыз, үш рет жуу — сүннет. Саусақтардың арасын жуыңыз.", tr: "Sağ kolu parmak uçlarından dirsek dahil yıkayın, sonra sol kolu. Bir kez tam yıkamak farz, üç kez yıkamak sünnettir. Parmak aralarını da yıkayın." }, m: { ru: "Тесное кольцо или часы сдвиньте обязательно: под ними кожа тоже должна намокнуть.", kk: "Тар сақинаны не сағатты міндетті түрде жылжытыңыз: оның астындағы теріге де су тиюі керек.", tr: "Dar yüzüğü veya saati mutlaka kaydırın: altındaki deri de ıslanmalıdır." }, w: { ru: "Лак для ногтей не пропускает воду, и с ним омовение не засчитывается. Снимите его заранее, тесные кольца сдвиньте.", kk: "Тырнақ лагі су өткізбейді, онымен дәрет жарамайды. Лакты алдын ала кетіріңіз, тар сақиналарды жылжытыңыз.", tr: "Oje su geçirmez, ojeyle abdest geçerli olmaz. Ojeyi önceden çıkarın, dar yüzükleri kaydırın." } },
  { p: "head", k: "f", x: 1, t: { ru: "Голова (масх)", kk: "Бас (мәсіх)", tr: "Baş (mesh)" }, d: { ru: "Проведите мокрыми руками по голове один раз. Обязательно протереть хотя бы четверть головы, по сунне — всю голову, ото лба к затылку.", kk: "Дымқыл қолмен басты бір рет сипаңыз. Бастың кемінде төрттен біріне мәсіх тарту — міндетті, ал сүннет бойынша маңдайдан желкеге дейін бүкіл басқа тартылады.", tr: "Islak ellerle başı bir kez meshedin. Başın en az dörtte birini meshetmek farzdır; sünnet olan, alından enseye doğru başın tamamını meshetmektir." }, m: { ru: "Протирают волосы, а не головной убор: тюбетейку или шапку снимите.", kk: "Мәсіх бас киімге емес, шашқа тартылады: тақияны не бөрікті шешіңіз.", tr: "Mesh başlığa değil, saça yapılır: takkeyi veya şapkayı çıkarın." }, w: { ru: "Протирают сами волосы на голове, а не платок: снимите или сдвиньте его. Если протереть только косы ниже головы, это не засчитывается.", kk: "Мәсіх орамалға емес, бастағы шаштың өзіне тартылады: орамалды шешіңіз немесе ысырыңыз. Бастан төмен түскен бұрымға ғана тартылған мәсіх есептелмейді.", tr: "Mesh başörtüsüne değil, baştaki saçın kendisine yapılır: örtüyü çıkarın ya da kaydırın. Yalnızca baştan aşağı sarkan örgüleri meshetmek yeterli olmaz." } },
  { p: "ears", k: "s", x: 1, t: { ru: "Уши", kk: "Құлақ", tr: "Kulaklar" }, d: { ru: "Той же влагой, без новой воды, протрите уши: указательными пальцами внутри, большими пальцами снаружи.", kk: "Жаңа су алмай, сол дымқылмен құлаққа мәсіх тартыңыз: ішін сұқ саусақпен, сыртын бас бармақпен.", tr: "Yeni su almadan aynı ıslaklıkla kulakları meshedin: içini işaret parmaklarıyla, dışını başparmaklarla." } },
  { p: "neck", k: "m", x: 1, t: { ru: "Шея", kk: "Мойын", tr: "Boyun" }, d: { ru: "Тыльной стороной пальцев протрите шею сзади. Горло не протирают: так в сунне не делали.", kk: "Саусақтардың сыртымен мойынның артына мәсіх тартыңыз. Тамаққа мәсіх тартылмайды: сүннетте ондай болмаған.", tr: "Parmakların dışıyla enseyi meshedin. Boğaz meshedilmez: sünnette böyle bir uygulama yoktur." } },
  { p: "feet", k: "f", x: 3, t: { ru: "Ноги до щиколоток", kk: "Аяқты тобыққа дейін", tr: "Topuklara kadar ayaklar" }, d: { ru: "Вымойте правую ногу до щиколотки включительно, затем левую. Один раз полностью — фард, три раза — сунна. Ногу мойте левой рукой. Мизинцем левой руки промойте между пальцами ног: начните с мизинца правой ноги, закончите мизинцем левой.", kk: "Оң аяқты тобықпен қоса жуыңыз, содан кейін сол аяқты. Бір рет толық жуу — парыз, үш рет жуу — сүннет. Аяқты сол қолмен жуыңыз. Башайлардың арасын сол қолдың шынашағымен жуыңыз: оң аяқтың кішкентай башайынан бастап, сол аяқтың кішкентай башайымен аяқтаңыз.", tr: "Sağ ayağı topuklarla (aşık kemikleriyle) birlikte yıkayın, sonra sol ayağı. Bir kez tam yıkamak farz, üç kez yıkamak sünnettir. Ayakları sol elle yıkayın. Parmak aralarını sol elin serçe parmağıyla yıkayın: sağ ayağın serçe parmağından başlayıp sol ayağın serçe parmağında bitirin." }, n: { ru: "Обычные носки и колготки снимите. Протирать вместо мытья можно кожаные носки-махси и плотные носки, если они отвечают условиям (уточните у имама).", kk: "Кәдімгі шұлық пен колготкиді шешіңіз. Жуудың орнына былғары мәсіге және шарттарына сай келетін қалың шұлыққа мәсіх тартуға болады (имамнан нақтылаңыз).", tr: "Normal çorabı ve külotlu çorabı çıkarın. Yıkamak yerine deri mestlere ve şartlarına uygun kalın çoraplara mesh yapılabilir (imama danışın)." } },
  { p: "dua", k: "s", t: { ru: "Дуа после омовения", kk: "Дәреттен кейінгі дұға", tr: "Abdestten sonraki dua" }, d: { ru: "Произнесите свидетельство веры. Можно добавить мольбу из хадиса ат-Тирмизи.", kk: "Шаһадат айтыңыз. Тирмизи хадисіндегі тілекті қосуға болады.", tr: "Kelime-i şehadet getirin. Tirmizî hadisindeki duayı da ekleyebilirsiniz." }, ar: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، ٱللَّٰهُمَّ ٱجْعَلْنِي مِنَ ٱلتَّوَّابِينَ وَٱجْعَلْنِي مِنَ ٱلْمُتَطَهِّرِينَ", tl: { ru: "Ашхаду ан ля иляха илляЛлаху вахдаху ля шарика лях, ва ашхаду анна Мухаммадан ‘абдуху ва расулюх. Аллахумма-дж‘альни мина-т-таууабина ва-дж‘альни мина-ль-мутатаххирин", kk: "Әшһәду әллә иләһә илләллаһу уахдаһу лә шәрикә ләһ, уә әшһәду әннә Мухаммадан ғабдуһу уә расулуһ. Аллаһуммәжғәлни минәт-тәууәбинә уәжғәлни минәл-мутәтаһһирин", tr: "Eşhedü en lâ ilâhe illallâhü vahdehû lâ şerîke leh, ve eşhedü enne Muhammeden abdühû ve resûlüh. Allâhümmec'alnî mine't-tevvâbîne vec'alnî mine'l-mütetahhirîn" }, src: { ru: "Муслим (234), ат-Тирмизи (55)", kk: "Муслим (234), Тирмизи (55)", tr: "Müslim (234), Tirmizî (55)" } },
];
const WUDU_BREAKS = [
  { ru: "Всё, что выходит из двух путей: моча, кал, газы", kk: "Екі жолдан шыққан кез келген нәрсе: несеп, нәжіс, жел", tr: "Önden ve arkadan çıkan her şey: idrar, dışkı, gaz" },
  { ru: "Кровь или гной, вытекшие за пределы раны", kk: "Жарадан сыртқа ағып шыққан қан немесе ірің", tr: "Yaranın dışına akan kan veya irin" },
  { ru: "Рвота полным ртом", kk: "Ауыз толтырып құсу", tr: "Ağız dolusu kusmak" },
  { ru: "Сон лёжа, на боку или облокотившись", kk: "Жатып, қырынан жатып немесе сүйеніп ұйықтау", tr: "Sırtüstü veya yan yatarak ya da bir yere dayanarak uyumak" },
  { ru: "Потеря сознания, обморок, опьянение", kk: "Естен айырылу, талып қалу, мас болу", tr: "Bilinç kaybı, bayılma, sarhoşluk" },
  { ru: "Громкий смех во время намаза с поклонами (у взрослого)", kk: "Рукуғ пен сәждесі бар намазда дауыстап күлу (ересек адам)", tr: "Rükûlu ve secdeli namazda sesli gülmek (yetişkinler için)" },
];
const WUDU_BREAKS_W = { ru: "Начало месячных (хайд) или послеродовых выделений (нифас). В эти дни намаз не совершают, а после них нужно полное омовение — гусль.", kk: "Етеккірдің (хайыз) немесе босанғаннан кейінгі қанның (нифас) келуі. Бұл күндері намаз оқылмайды, ал аяқталғаннан кейін бүкіл денені жуу — ғұсыл алу керек.", tr: "Âdet (hayız) veya lohusalık (nifas) kanamasının başlaması. Bu günlerde namaz kılınmaz, bitince boy abdesti (gusül) almak gerekir." };
function nzWudu(v) {
  const box = h("div", { class: "wd-page" });
  const kind = { f: LX("Фард", "Парыз", "Farz"), s: LX("Сунна", "Сүннет", "Sünnet"), m: LX("Желательно", "Мұстахап", "Müstehap") };
  // переключатель «Мужчины / Женщины» общий с главным экраном намаза (S.nzg): картинки и пояснения по выбору
  const draw = () => {
    const g = S.nzg === "f" ? "f" : "m";
    const out = [];
    out.push(h("div", { class: "wd-legend" }, h("span", {}, h("span", { class: "pill gold" }, kind.f), h("small", {}, LX("без этого омовение не засчитывается", "онсыз дәрет жарамайды", "bu olmadan abdest geçerli olmaz"))), h("span", {}, h("span", { class: "pill" }, kind.s), h("small", {}, LX("так делал Пророк ﷺ", "Пайғамбар ﷺ осылай жасаған", "Peygamber ﷺ böyle yapardı"))), h("span", {}, h("span", { class: "wd-x num" }, "×3"), h("small", {}, LX("по сунне; обязательное — промыть один раз полностью", "сүннет бойынша; парызы — бір рет толық жуу", "sünnete göre; farz olan bir kez tam yıkamaktır")))));
    const ol = h("ol", { class: "wd-steps" });
    WUDU.forEach((st, i) => {
      const li = h("li", { class: st.k === "f" ? "wd-fard" : "" },
        h("div", { class: "wd-st-h" }, h("i", { class: "num" }, String(i + 1)), h("h3", {}, L(st.t)),
          h("span", { class: "wd-tags" }, st.x ? h("span", { class: "wd-x num" }, "×" + st.x) : null, h("span", { class: "pill" + (st.k === "f" ? " gold" : "") }, kind[st.k]))),
        wdPics(st.p, g),
        h("p", { class: "wd-d" }, L(st.d)),
        st.ar ? h("p", { class: "wd-ar", lang: "ar", dir: "rtl" }, st.ar) : null,
        st.tl ? h("p", { class: "wd-tl" }, L(st.tl) + (st.src ? " · " + L(st.src) : "")) : null,
        st.n ? h("p", { class: "wd-note", html: icon("bulb") + `<span>${esc(L(st.n))}</span>` }) : null,
        st[g === "f" ? "w" : "m"] ? h("p", { class: "wd-note " + (g === "f" ? "w" : "m"), html: icon("user") + `<span><b>${g === "f" ? LX("Для женщин", "Әйелдерге", "Kadınlar için") : LX("Для мужчин", "Ерлерге", "Erkekler için")}:</b> ${esc(L(st[g === "f" ? "w" : "m"]))}</span>` }) : null);
      ol.append(li);
    });
    out.push(ol,
      h("p", { class: "wd-order muted small", html: icon("bulb") + esc(LX("Порядок, как здесь, — сунна. Каждую часть мойте сразу после предыдущей, пока та не высохла.", "Осы ретпен жуу — сүннет. Әр мүшені алдыңғысы кеуіп үлгермей, бірінен соң бірін жуыңыз.", "Buradaki sırayı izlemek sünnettir. Her uzvu, bir önceki kurumadan hemen ardından yıkayın.")) }),
      h("div", { class: "wd-more" },
        h("section", { class: "wd-card" }, h("h2", {}, LX("Что нарушает омовение", "Дәретті не бұзады", "Abdesti neler bozar")),
          h("ul", { class: "wd-list" }, WUDU_BREAKS.map(t => h("li", {}, L(t))), g === "f" ? h("li", { class: "wd-w" }, L(WUDU_BREAKS_W)) : null),
          h("p", { class: "muted small" }, LX("Прикосновение к человеку другого пола омовение не нарушает (ханафитский мазхаб).", "Басқа жынысты адамға қол тигізу дәретті бұзбайды (Ханафи мәзһабы).", "Karşı cinsten birine dokunmak abdesti bozmaz (Hanefî mezhebi)."))),
        h("section", { class: "wd-card" }, h("h2", {}, LX("Источники", "Дереккөздер", "Kaynaklar")),
          h("ul", { class: "wd-list wd-src" }, [
            LX("Коран, сура «Аль-Маида», 5:6 — четыре обязательных действия", "Құран, «Мәида» сүресі, 5:6 — төрт парыз", "Kur'an, Mâide suresi, 5:6 — dört farz"),
            LX("Омовение Усмана — аль-Бухари (159), Муслим (226)", "Османның дәрет алуы — Бұхари (159), Муслим (226)", "Hz. Osman'ın abdest alışı — Buhârî (159), Müslim (226)"),
            LX("Дуа после омовения — Муслим (234)", "Дәреттен кейінгі дұға — Муслим (234)", "Abdestten sonraki dua — Müslim (234)"),
            LX("Мольба «Аллахумма-дж‘альни…» — ат-Тирмизи (55); оценку хадиса учёные дают разную", "«Аллаһуммәжғәлни…» дұғасы — Тирмизи (55); ғалымдар бұл хадиске әртүрлі баға берген", "«Allâhümmec'alnî…» duası — Tirmizî (55); âlimlerin bu hadisle ilgili değerlendirmeleri farklıdır"),
            LX("Мизинец левой руки между пальцами ног — «Радд аль-Мухтар» (1/238)", "Башайлардың арасын сол қолдың шынашағымен жуу — «Рәддул-мухтар» (1/238)", "Ayak parmak aralarını sol elin serçe parmağıyla yıkamak — Reddü'l-Muhtâr (1/238)"),
            LX("Ханафитский фикх: «Мухтасар аль-Кудури», «Нур аль-Идах», «Мараки аль-Фалях», «аль-Фатава аль-Хиндийя»", "Ханафи фиқһы: «Мұхтасар әл-Қудури», «Нур әл-Идах», «Мәрақи әл-Фәлах», «әл-Фәтәуа әл-Һиндия»", "Hanefî fıkhı: Muhtasaru'l-Kudûrî, Nûru'l-Îzâh, Merâkı'l-Felâh, el-Fetâva'l-Hindiyye"),
          ].map(t => h("li", {}, t))))));
    swapIn(box, out);
  };
  v.append(backHead(routeOrigin() || "#/namaz/how", LX("Омовение", "Дәрет", "Abdest"), LX("Малое омовение (тахарат) — по порядку", "Кіші дәрет — ретімен", "Abdest — sırasıyla")),
    genderSeg(draw, "light"), box);
  draw();
}
/* карусель «по одному»: стрелки, точки, свайп, кнопки внизу; позиция помнится в рамках вкладки */
function carousel(lis, box, key, word, mark) {
  const N = lis.length;
  let at = 0; try { at = Math.min(+(sessionStorage.getItem(key) || 0), N - 1); } catch (e) {}
  const lbl = h("b", { class: "num" });
  const prev = h("button", { class: "tn-b", "aria-label": LX("Назад", "Артқа", "Geri"), html: icon("chev") });
  const next = h("button", { class: "tn-b", "aria-label": LX("Дальше", "Келесі", "İleri"), html: icon("chev") });
  const dots = h("div", { class: "st-dots" }, lis.map((_, i) => h("button", { "aria-label": `${word} ${i + 1}`, onclick: () => go(i) })));
  const nav = h("div", { class: "st-nav" }, prev, h("div", { class: "st-mid" }, lbl, dots), next);
  const fb = h("button", { class: "btn ghost", onclick: () => go(at - 1, 1) }, LX("← Назад", "← Артқа", "← Geri"));
  const fn = h("button", { class: "btn", onclick: () => go(at + 1, 1) }, LX("Дальше →", "Келесі →", "İleri →"));
  const foot = h("div", { class: "st-foot" }, fb, fn);
  const paint = () => [...dots.children].forEach((b, k) => b.className = [k === at ? "on" : k < at ? "past" : "", mark && mark(k) ? "ok" : ""].join(" ").trim());
  const go = (i, scroll) => { const was = at; at = Math.max(0, Math.min(N - 1, i)); try { sessionStorage.setItem(key, at); } catch (e) {}
    lis.forEach((li, k) => { li.hidden = k !== at; li.classList.remove("in-l", "in-r"); });
    if (scroll && was !== at) { void lis[at].offsetWidth; lis[at].classList.add(at > was ? "in-r" : "in-l"); }
    paint();
    lbl.textContent = `${at + 1} / ${N}`; prev.disabled = fb.disabled = at === 0; next.disabled = fn.disabled = at === N - 1;
    if (scroll && nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: "start" }); };
  prev.onclick = () => go(at - 1, 1); next.onclick = () => go(at + 1, 1);
  let x0 = null, y0 = 0;
  box.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1), 1); });
  go(at);
  return { nav, foot, go, paint, get at() { return at; } };
}
/* «Пять намазов»: пять строк на одном экране, у каждого намаза окошко с небом его времени; объяснения — в окне снизу */
const NP_SET = "pn-"; // окошки img/namaz/pn-*.webp; из тех же картинок сделано небо «Времени намазов» (nebo-*.webp)
const NP_PIC = ["fadzhr", "zuhr", "asr", "magrib", "isha"].map(n => NP_SET + n);
const npWord = k => LX(...{ s: ["сунна", "сүннет", "sünnet"], f: ["фард", "парыз", "farz"], w: ["витр", "үтір", "vitir"] }[k]);
// строки и итоги считаются из data/namaz.json: r — части намаза по порядку [вид, ракааты];
// m — желательные ракааты до фарда (гайр муаккада): показываем отдельной строкой, в итоги они не входят
function npRows(d) {
  const rows = d.prayers.map(p => { const [name, sub] = nrName(L(p.n)); return { name, sub, r: p.r, m: p.m || 0, all: p.r.reduce((s, [, n]) => s + n, 0) }; });
  const sum = { f: 0, s: 0, w: 0 }; rows.forEach(x => x.r.forEach(([k, n]) => sum[k] += n));
  return { rows, sum, all: sum.f + sum.s + sum.w };
}
function npExplain() {
  const T3 = [["f", LX("Фард — обязательная часть. Пропускать нельзя; пропущенный фард восполняют (каза).", "Парыз — міндетті бөлім. Қалдыруға болмайды; қалған парызды қаза етеді.", "Farz — zorunlu kısım. Terk edilmez; kaçırılan farz kaza edilir.")],
    ["s", LX("Сунна — то, что постоянно совершал Пророк ﷺ. За неё большая награда.", "Сүннет — Пайғамбар ﷺ үнемі орындаған намаз. Сауабы мол.", "Sünnet — Peygamber ﷺ'in devamlı kıldığı namaz. Sevabı büyüktür.")],
    ["w", LX("Витр — ваджиб: 3 ракаата после ночного намаза, с дуа «Кунут».", "Үтір — уәжіп: құптаннан кейін 3 рәкағат, «Құнут» дұғасымен.", "Vitir — vâcip: yatsıdan sonra 3 rekât, Kunut duası ile.")],
    ["m", LX("Сунна гайр муаккада — за совершение есть награда, а за оставление нет наказания. Это по 4 ракаата до фарда в аср и в иша.", "Бекітілмеген сүннет — оқығанға сауап бар, оқымағанға жаза жоқ. Ол екінті мен құптанда парыздан бұрынғы 4 рәкағат (ғайри муаккада).", "Gayr-i müekked sünnet — kılana sevap vardır, terk edene ceza yoktur. Farzdan önce, ikindide ve yatsıda 4'er rekâttır.")]];
  knSheet(LX("Фард, сунна и витр", "Парыз, сүннет және үтір", "Farz, sünnet ve vitir"), h("div", { class: "np-exp" },
    ...T3.map(([k, t]) => { const [a, b] = t.split(" — "); return h("section", {}, h("h3", { class: "np-" + k }, a), h("p", {}, capFirst(b))); }),
    h("p", { class: "np-ord" }, LX("Читаются по порядку слева направо: сначала сунна, затем фард, затем сунна после него.", "Солдан оңға қарай ретімен оқылады: алдымен сүннет, сосын парыз, одан кейін соңғы сүннет.", "Soldan sağa sırayla kılınır: önce sünnet, sonra farz, ardından son sünnet.")),
    h("a", { class: "np-more", href: "#/namaz/witr", html: `<span>${esc(LX("Как читать витр и «Кунут»?", "Үтір мен «Құнутты» қалай оқу керек?", "Vitir ve Kunut nasıl kılınır?"))}</span>${icon("chev")}` })));
}
function nzPrayers(v, d) {
  const { rows, sum, all } = npRows(d), part = (k, n) => `<span class="np-${k}"><b class="num">${n}</b> ${esc(npWord(k))}</span>`;
  const rak = n => LX(plRu(n, "ракаат", "ракаата", "ракаатов"), "рәкағат", "rekât");
  v.append(backHead("#/namaz", LX("Пять намазов", "Бес уақыт намаз", "Beş vakit namaz")), h("div", { class: "np-page" },
    h("header", { class: "np-hd", html: `<b>${esc(LX(`${all} ${rak(all)} в день`, `Күніне ${all} рәкағат`, `Günde ${all} rekât`))}</b><span>${["f", "s", "w"].map(k => part(k, sum[k])).join("")}</span>` }),
    h("ol", { class: "np-list", html: rows.map((x, i) => `<li><span class="np-win" aria-hidden="true"><img src="img/namaz/${NP_PIC[i]}.webp" alt="" width="256" height="320" decoding="sync"></span>` +
      `<div><h2>${esc(x.name)}${x.sub ? ` <small>${esc(x.sub)}</small>` : ""}</h2><p>${x.r.map(([k, n]) => part(k, n)).join("")}</p>${x.m ? `<small class="np-m">${esc(LX(`до фарда желательны ещё ${x.m}`, `парыздан бұрын қосымша ${x.m} рәкағат`, `farzdan önce ${x.m} daha (gayr-i müekked)`))}</small>` : ""}</div><em class="num" role="img" aria-label="${x.all} ${esc(rak(x.all))}">${x.all}</em></li>`).join("") }),
    h("button", { class: "np-more", type: "button", "aria-haspopup": "dialog", onclick: npExplain, html: `<span>${esc(LX("Что такое фард, сунна и витр?", "Парыз, сүннет, үтір деген не?", "Farz, sünnet ve vitir nedir?"))}</span>${icon("chev")}` })));
}
const NR_PIC = "kr-namaz"; // картинка в шапке списка
/* «Что читать в намазе?»: короткий список, текст открывается окном снизу, там же «предыдущий / следующий» */
const nrWords = t => String(t).trim().split(/\s+/);
// «Руку (поясной поклон)» → название и пояснение отдельно
const nrName = x => { const m = /^(.*?)\s*\((.*)\)\s*$/.exec(x); return m ? [m[1], m[2]] : [x, ""]; };
function nrSteps(d, fat, ikh) {
  return d.steps.filter(st => st.items.length || st.sura || st.suras).map((st, i) => {
    const items = st.items.map(k => d.texts[k]), many = items.length > 2, ar = nrWords(st.sura ? fat.arl[1] : st.suras ? ikh.arl[0] : items[0].ar);
    const [name, sub] = nrName(L(st.t));
    // справа — первые слова текста; короткий текст (до четырёх слов) виден целиком
    // сура на выбор: в строке для примера «Аль-Ихлас», её первый аят
    const eg = st.suras && L(suraBy(112).name);
    return { st, n: i + 1, name, sub: eg ? LX(`например, «${eg}»`, `мысалы, «${eg}»`, `örneğin ${eg}`) : many ? items.map(t => nrName(L(t.t))[0]).join(" · ") : sub, items,
      ar: (many ? ar.slice(0, 1) : !st.sura && ar.length <= 4 ? ar : ar.slice(0, 2)).join(" ").replace(/[،,]$/, "") };
  });
}
// круглая кнопка звука: одна запись или несколько подряд; повторное нажатие останавливает
function nrPlay(urls, onItem) {
  const b = h("button", { class: "nr-pl", type: "button" });
  let run = 0;
  const draw = on => { b.classList.toggle("on", on); b.innerHTML = icon(on ? "pause" : "play"); b.setAttribute("aria-label", on ? LX("Остановить", "Тоқтату", "Durdur") : LX("Слушать", "Тыңдау", "Dinle")); };
  b.onclick = async () => {
    if (b.classList.contains("on")) { run++; stopAudio(); draw(false); onItem?.(-1); return; }
    const my = ++run; stopAudio(); draw(true);
    for (let i = 0; i < urls.length; i++) { onItem?.(i); if (!await playURL(urls[i], b) || my !== run) break; }
    if (my === run) { draw(false); onItem?.(-1); }
  };
  draw(false); return b;
}
function nrText(t, title) {
  const [nm, who] = nrName(L(t.t)), src = txtURL(t);
  return h("section", { class: "nr-t" }, title ? h("h3", {}, nm, who ? h("small", {}, who) : null) : null,
    h("p", { class: "nr-ar", lang: "ar" }, t.ar), h("p", { class: "nr-tr" }, TLC(t.tl || t.tr)), h("p", { class: "nr-m" }, L(t.m)),
    src || t.x ? h("div", { class: "nr-f" }, src ? nrPlay([src]) : null, t.x ? h("span", { class: "nr-x" }, t.x) : null) : null);
}
// «Аль-Фатиха» целиком: семь аятов звучат подряд, звучащий подсвечен
function nrFatiha(fat) {
  const ay = fat.arl.map((t, i) => h("span", {}, t + " ", h("i", {}, String(i + 1).replace(/\d/g, x => "٠١٢٣٤٥٦٧٨٩"[x]) + " ")));
  return h("section", { class: "nr-t" }, h("p", { class: "nr-ar", lang: "ar" }, ay), h("p", { class: "nr-tr" }, L(fat.tl)), h("p", { class: "nr-m" }, L(fat.m)),
    h("div", { class: "nr-f" }, nrPlay(fat.arl.map((_, i) => ayahURL(1, i + 1)), k => ay.forEach((e, i) => e.classList.toggle("on", i === k))),
      h("a", { class: "nr-a", href: "#/sura/1" }, LX("Открыть суру", "Сүрені ашу", "Sureyi aç"))));
}
// короткие суры на выбор: каждая ведёт на свою страницу с текстом и звуком
const nrSuras = list => h("nav", { class: "nr-suras", "aria-label": LX("Короткие суры", "Қысқа сүрелер", "Kısa sureler") },
  list.map(n => { const s = suraBy(n); return h("a", { href: `#/sura/${n}` }, h("b", {}, L(s.name)), h("small", {}, ayatN(s.c))); }));
function nrOpen(steps, k, fat) {
  const box = h("div", { class: "nr-sheet" });
  const near = (i, next) => { const y = steps[i]; if (!y) return null;
    return h("button", { type: "button", class: next ? "r" : "l", "aria-label": (next ? LX("Дальше", "Келесі", "Sonraki") : LX("Назад", "Алдыңғы", "Önceki")) + ": " + y.name, html: (next ? "" : icon("back")) + `<span>${esc(y.name)}</span>` + (next ? icon("arrow") : ""), onclick: () => show(i) }); };
  const fill = i => { const x = steps[i];
    box.replaceChildren(mdEl(L(x.st.d), "md nr-d"), ...(x.st.sura ? [nrFatiha(fat)] : []), ...(x.st.suras ? [nrSuras(x.st.suras)] : []), ...x.items.map(t => nrText(t, x.items.length > 1 || !!x.st.sura)),
      h("nav", { class: "nr-near", "aria-label": LX("Соседние тексты", "Көрші мәтіндер", "Komşu metinler") }, ...[near(i - 1, false), near(i + 1, true)].filter(Boolean))); };
  const show = i => {
    stopAudio(); fill(i);
    const card = box.closest(".as-card"), t = card.querySelector(".as-title");
    t.textContent = steps[i].name; card.parentElement.setAttribute("aria-label", steps[i].name);
    card.scrollTop = 0; card.focus({ preventScroll: true });
  };
  fill(k); knSheet(steps[k].name, box, stopAudio);
}
async function nzRead(v, d) {
  const { fatiha: fat, ikhlas } = (await loadZD()).by, steps = nrSteps(d, fat, ikhlas);
  const top = h("section", { class: "kn-top kn-top-read nr-top", html: `<span class="kn-art" aria-hidden="true"><img src="img/koran/${NR_PIC}.webp" alt="" width="1536" height="1024" decoding="sync"></span>` });
  top.append(h("div", {}, h("b", {}, LX("От такбира до саляма", "Тәкбірден сәлемге дейін", "Tekbirden selama")), h("p", {}, LX("Все тексты по порядку", "Барлық мәтін ретімен", "Tüm metinler sırasıyla"))));
  const list = h("div", { class: "nr-list" }, steps.map((x, k) => h("button", { class: "kn-line", type: "button", "aria-haspopup": "dialog", onclick: () => nrOpen(steps, k, fat) },
    h("i", {}, x.n), h("span", {}, h("b", {}, x.name), x.sub ? h("small", {}, x.sub) : null), h("span", { class: "ar", lang: "ar" }, x.ar))));
  v.append(backHead("#/namaz", LX("Что читать в намазе?", "Намазда не оқылады?", "Namazda ne okunur?")), h("div", { class: "nr-page" }, top, list));
}
function nzAfter(v, d) {
  const ru = S.lang === "ru";
  v.append(backHead("#/namaz", LX("После намаза", "Намаздан кейін", "Namazdan sonra"), LX("Истигфар, дуа и Аят аль-Курси", "Истиғфар, дұға және Аятул-Күрси", "İstiğfar, dua ve Âyetü'l-Kürsî")));
  const wrap = h("div", { class: "stack" });
  d.after.filter(k => !["subhan", "hamd", "akbar", "tahlil"].includes(k)).forEach(k => wrap.append(duaCard(d.texts[k])));
  wrap.append(h("a", { class: "glass", href: "#/zikr/c/subhan", html: `<span class="t-ic solid ci has-pic">${pic("ic-zikr", "beads")}</span><span><b>${esc(LX("Зикр после намаза: 33 · 33 · 33", "Намаздан кейінгі зікір: 33 · 33 · 33", "Namaz sonrası zikir: 33 · 33 · 33"))}</b><small>${esc(LX("Открыть счётчик", "Санағышты ашу", "Sayacı aç"))}</small></span>` }));
  v.append(wrap);
}
function nzWitr(v, d) {
  const ru = S.lang === "ru";
  v.append(backHead("#/namaz", LX("Витр", "Үтір намазы", "Vitir"), LX("3 ракаата после ночного намаза", "Құптан намазынан кейін 3 рәкағат", "Yatsıdan sonra 3 rekât")),
    h("div", { class: "stack" }, h("div", { class: "box tip" }, mdEl(d.witr)), duaCard(d.texts.qunut)));
}

/* ═════════════ зикр: все зикры, избранное, утренние и вечерние азкары ═════════════
   Список и порядок — как в Sajda; тексты, транскрипция, перевод и хадисы — data/zikr.json.
   Счёт у каждого зикра свой: сегодня и за всё время; у утренних и вечерних азкаров — отдельный счёт («m:», «e:»). */
let ZD = null;
const loadZD = () => ZD || (ZD = fetchJSON("data/zikr.json").then(d => { d.by = Object.fromEntries(d.items.map(x => [x.id, x])); return d; }).catch(e => { ZD = null; throw e; }));
const TS_AFTER = ["subhan", "hamd", "akbar"];
const zkKey = (ctx, id) => ctx === "morning" ? "m:" + id : ctx === "evening" ? "e:" + id : id;
const zkGoal = (d, ctx, x) => (ctx === "morning" || ctx === "evening") && d.azn[x.id] ? d.azn[x.id] : x.n;
const zkList = (d, ctx) => ctx === "morning" ? d.morning.map(k => d.by[k]) : ctx === "evening" ? d.evening.map(k => d.by[k]) : ctx === "fav" ? d.items.filter(x => isFav(x.id)) : d.items;
function tsState() {
  const t = S.tsb = Object.assign({ day: "", d: {}, t: {}, vib: true }, S.tsb);
  delete t.i; delete t.c; delete t.total; delete t.k; // старый формат
  if (!t.d || typeof t.d !== "object") t.d = {}; if (!t.t || typeof t.t !== "object") t.t = {};
  if (t.t.salli && !t.t.salawat) { t.t.salawat = t.t.salli; delete t.t.salli; } // салават переименован
  if (t.day !== today()) { t.day = today(); t.d = {}; }
  return t;
}
const tsbTotal = () => { const t = S.tsb && S.tsb.t; return t && typeof t === "object" ? Object.values(t).reduce((a, b) => a + (+b || 0), 0) : 0; };
const zkFav = () => (S.zkFav = Array.isArray(S.zkFav) ? S.zkFav : []);
const isFav = id => zkFav().includes(id);
const togFav = id => { const f = zkFav(), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.push(id); save(); return i < 0; };
function favBtn(id, small) {
  const b = h("button", { class: "fav-b" + (small ? " sm" : ""), type: "button" });
  const draw = () => { const on = isFav(id); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? LX("Убрать из избранного", "Таңдаулыдан алып тастау", "Favorilerden çıkar") : LX("В избранное", "Таңдаулыға", "Favorilere ekle")); b.innerHTML = icon("star"); };
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); const on = togFav(id); draw(); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); toast(on ? LX("Добавлено в избранное", "Таңдаулыға қосылды", "Favorilere eklendi") : LX("Убрано из избранного", "Таңдаулыдан алынды", "Favorilerden çıkarıldı")); };
  draw(); return b;
}
// вибрация: Android — Vibration API; iPhone (iOS 18+) — тактильный отклик переключателя
let HAPT = null;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const canHaptic = () => typeof navigator.vibrate === "function" || isIOS();
function haptic(times = 1) {
  if (typeof navigator.vibrate === "function") { navigator.vibrate(times > 1 ? [200, 100, 200] : 220); return; }
  if (!isIOS()) return;
  if (!HAPT || !HAPT.isConnected) {
    HAPT = h("label", { "aria-hidden": "true", style: "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0" });
    const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; HAPT.append(i); document.body.append(HAPT);
  }
  HAPT.click();
  for (let j = 1; j < times; j++) setTimeout(() => HAPT.click(), j * 160);
}

// тихий «динь» на 33 — на iPhone вместо вибрации (сайту вибрация там недоступна); звучит, если телефон не в беззвучном режиме
let DING = null;
function ding(twice = false) {
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    const ac = DING || (DING = new AC()); if (ac.state === "suspended") ac.resume();
    const bell = (t0, f) => [[f, .16], [f * 2.01, .05], [f * 3.02, .02]].forEach(([fr, vol]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = fr;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + .9);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .95); });
    const t = ac.currentTime + .01; bell(t, 880); if (twice) bell(t + .18, 1175);
  } catch (e) {}
}

const ZK_TABS = [["", ["Барлық зікір", "Все зикры", "Tüm zikirler"]], ["fav", ["Таңдаулы", "Избранное", "Favoriler"]], ["morning", ["Таңғы зікірлер", "Утренние азкары", "Sabah ezkârı"]], ["evening", ["Кешкі зікірлер", "Вечерние азкары", "Akşam ezkârı"]]];
function zikrExitHref() {
  const from = routeOrigin(), saved = history.state?.iqraZikrExit;
  const outside = hash => typeof hash === "string" && /^#\//.test(hash) && !/^#\/zikr(?:[/?]|$)/.test(hash);
  const exit = outside(from) ? from : outside(saved) ? saved : "#/namaz";
  history.replaceState({ ...(history.state || {}), iqraZikrExit: exit }, "");
  return exit;
}
function hadithQuote(text) { return String(text || "").replace(/[«»„“”]/g, ""); }
// начало зикра для строки списка: целые слова, не больше 13 букв; оборванный текст кончается многоточием.
// Обрывать на «нет», «нет божества, кроме» или предлоге нельзя: берём ещё слово, если помещается, иначе отступаем до целой мысли
const zkStart = ar => { const w = ar.replace(/[،؛.:]/g, "").split(/\s+/).filter(Boolean), bare = x => x.replace(/[^\u0621-\u064A\u0671]/g, "").replace(/[آأإٱ]/g, "ا");
  const len = n => bare(w.slice(0, n).join("")).length, open = n => /^(لا|اله|الا|ما|في|على|كما|من)$/.test(bare(w[n - 1]));
  let k = 1; while (k < w.length && len(k + 1) <= 13) k++;
  if (k < w.length) { let e = k; while (e < w.length && open(e)) e++; if (!open(e) && len(e) <= 15) k = e; else while (k > 1 && open(k)) k--; }
  return w.slice(0, k).join(" ") + (k < w.length ? " …" : ""); };
let ZK_SCROLL = 0, ZK_RESTORE = false;
async function pageZikr(v, sub, id) {
  if (sub === "c") return zkCounter(v, id);
  const tab = ZK_TABS.some(([k]) => k === (sub || "")) ? (sub || "") : "";
  const d = await loadZD(), st = tsState(); save();
  v.append(backHead(zikrExitHref(), LX("Зикр", "Зікір", "Zikir"), LX("Поминание Аллаха — каждый день", "Аллаһты күн сайын еске алу", "Her gün Allah'ı anmak"), null, "zikr"));
  const nav = h("nav", { class: "zk-tabs", role: "tablist" }, ZK_TABS.map(([k, t]) => h("a", { href: "#/zikr" + (k ? "/" + k : ""), role: "tab", "aria-selected": String(k === tab), class: k === tab ? "on" : "", onclick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button > 0) return; e.preventDefault(); replaceRouteHash("#/zikr" + (k ? "/" + k : "")); route(); } }, L({ kk: t[0], ru: t[1], tr: t[2] }))));
  v.append(nav);
  const list = zkList(d, tab);
  if (tab === "morning" || tab === "evening") {
    const done = list.filter(x => (st.d[zkKey(tab, x.id)] || 0) >= zkGoal(d, tab, x)).length;
    v.append(h("p", { class: "muted small zk-when" }, tab === "evening" ? LX("После асра и до заката; можно и после магриба", "Екінтіден кейін күн батқанға дейін; ақшамнан кейін де болады", "İkindiden sonra güneş batana kadar; akşamdan sonra da olur") : LX("После утреннего намаза и до восхода; можно до полудня", "Таң намазынан кейін күн шыққанға дейін; түске дейін де болады", "Sabah namazından sonra güneş doğana kadar; öğleye kadar da olur")),
      h("div", { class: "azk-pr" }, h("div", { class: "bar" }, h("i", { style: `width:${Math.round(done / list.length * 100)}%` })), h("small", { class: "muted" }, LX(`Сегодня прочитано ${done} из ${list.length}`, `Бүгін ${kkN(list.length, 1)} ${kkN(done, 2)} оқылды`, `Bugün okunan: ${done} / ${list.length}`))));
  }
  const box = h("div", { class: "zk-list" + (list.length ? "" : " none") });
  list.forEach(x => {
    const key = zkKey(tab, x.id), n = st.d[key] || 0, g = zkGoal(d, tab, x), ok = n >= g;
    const a = h("a", { class: "zk-item" + (ok ? " done" : ""), href: `#/zikr/c/${x.id}${tab ? "?" + tab : ""}`, "aria-label": `${L(x.t)}: ${n} / ${g}`, onclick: () => { ZK_SCROLL = globalThis.scrollY || 0; } },
      h("span", { class: "zk-r num", "aria-hidden": "true", html: `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/>${n ? `<circle class="on" cx="22" cy="22" r="19" pathLength="100" style="stroke-dasharray:${Math.min(100, Math.round(n / g * 100))} 100"/>` : ""}</svg>${ok ? icon("check") : n || g}` }),
      h("span", { class: "zk-c" }, h("b", {}, L(x.t)), h("small", {}, L(x.m))),
      h("span", { class: "zk-a", lang: "ar", dir: "rtl" }, zkStart(x.ar)));
    box.append(a);
  });
  if (!list.length) box.append(h("div", { class: "zk-empty", html: `<span class="has-pic big">${pic("pusto-zikr", "star")}</span><b>${esc(LX("Здесь пока пусто", "Әзірге бос", "Henüz boş"))}</b><p>${esc(LX("Откройте зикр и нажмите звёздочку, он появится здесь.", "Зікірді ашып, жұлдызшаны басыңыз: ол осында шығады.", "Bir zikri açıp yıldızına dokunun, burada görünecek."))}</p>` }));
  v.append(box);
  if (ZK_RESTORE) { ZK_RESTORE = false; routeScroll(ZK_SCROLL); }
}

async function zkCounter(v, id) {
  const d = await loadZD();
  if (!v.isConnected) return;
  const ctx = (location.hash.split("?")[1] || "");
  const st = tsState(); save();
  let list = zkList(d, ctx); if (!list.length || !list.some(x => x.id === id)) list = d.items;
  let k = Math.max(0, list.findIndex(x => x.id === id));
  const vibBtn = h("button", { class: "pill vib", type: "button" });
  const drawVib = () => { if (vibBtn) { vibBtn.setAttribute("aria-pressed", String(st.vib !== false)); vibBtn.setAttribute("aria-label", st.vib !== false ? LX("Сигнал на 33 включён: звук и вибрация", "33-те белгі қосулы: дыбыс пен діріл", "33'te uyarı açık: ses ve titreşim") : LX("Сигнал на 33 выключен", "33-те белгі өшірулі", "33'te uyarı kapalı")); vibBtn.title = vibBtn.getAttribute("aria-label"); vibBtn.innerHTML = icon(st.vib !== false ? "bell" : "belloff"); } };
  if (vibBtn) vibBtn.onclick = () => { st.vib = st.vib === false; save(); drawVib(); if (st.vib) { haptic(); ding(); } };
  drawVib();
  const fav = h("span", { class: "zk-favslot" });
  const ctxName = (ZK_TABS.find(([x]) => x === ctx) || ZK_TABS[0])[1];
  const listHref = "#/zikr" + (ctx ? "/" + ctx : "");
  // на компьютере зикр открывается окном поверх списка; на телефоне и планшете — отдельным экраном
  const modal = !!(globalThis.matchMedia && matchMedia("(min-width: 1100px) and (min-height: 600px)").matches);
  if (modal) {
    await pageZikr(v, ctx, null);
    if (!v.isConnected) return;
    routeScroll(ZK_SCROLL);
    v.querySelector(`.zk-item[href^="#/zikr/c/${id}"]`)?.classList.add("on");
    const close = () => { ZK_RESTORE = true; replaceRouteHash(listHref); route(); };
    const x = h("button", { class: "zk-modal-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close"), onclick: close });
    const box = h("div", { class: "zk-modal", role: "dialog", "aria-modal": "true", "aria-label": L({ kk: ctxName[0], ru: ctxName[1], tr: ctxName[2] }) },
      h("div", { class: "zk-modal-h" }, h("span", { class: "row", style: "gap:8px;flex-wrap:nowrap" }, fav, vibBtn), x));
    const bg = h("div", { class: "zk-modal-bg" }, box);
    bg.addEventListener("click", e => { if (e.target === bg) close(); });
    const onEsc = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onEsc); onRouteLeave(() => document.removeEventListener("keydown", onEsc));
    document.body.classList.add("zk-modal-open"); onRouteLeave(() => document.body.classList.remove("zk-modal-open"));
    v.append(bg); v = box;
  } else v.append(backHead(listHref, L({ kk: ctxName[0], ru: ctxName[1], tr: ctxName[2] }), null, h("span", { class: "row", style: "gap:8px;flex-wrap:nowrap" }, fav, vibBtn)));

  const prev = h("button", { class: "tn-b", type: "button", "aria-label": LX("Предыдущий зикр", "Алдыңғы зікір", "Önceki zikir"), html: icon("chevl") });
  const next = h("button", { class: "tn-b", type: "button", "aria-label": LX("Следующий зикр", "Келесі зікір", "Sonraki zikir"), html: icon("chev") });
  const ttl = h("div", { class: "tn-t", "aria-live": "polite" });
  const bar = h("div", { class: "zk-bar", "aria-hidden": "true" }, h("i"));
  const front = h("span", { class: "ts-face ts-front" }), back = h("span", { class: "ts-face ts-back" });
  // карточка — не <button>: внутри неё длинный зикр должен прокручиваться (на iPhone кнопка не листается)
  const card = h("div", { class: "ts-card", role: "button", tabindex: "0" }, h("span", { class: "ts-inner" }, front, back));
  card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); card.onclick(); } });
  const goalEl = h("div", { class: "ts-goal", role: "status", "aria-live": "polite" });
  const btn = h("button", { class: "ts-count", type: "button" });
  v.append(h("div", { class: "ts-wrap" }, h("div", { class: "ts-nav" }, prev, ttl, next), bar, h("div", { class: "slide-clip" }, h("div", { class: "ts-stage" }, card, goalEl)), btn));

  // стороны карточки рисуются только при смене зикра — переворот идёт плавно
  // один размер карточки для всех зикров; три стандарта шрифта: короткий, средний, длинный.
  // Длинный арабский текст — по фразам (аятам) с новой строки; всё, что не помещается, листается внутри карточки.
  // «золотой стандарт»: одна высота карточки на всех зикрах и на обеих сторонах — всё место между заголовком и счётчиком.
  // Пустоту внутри заполняет шрифт: короткий зикр крупнее, длинный мельче и, если не влез, листается.
  const fitFace = face => {
    const sc = face.querySelector && face.querySelector(".ts-scroll"), t = sc && sc.querySelector(".ts-ar, .ts-q");
    if (!t || !sc.clientHeight) return;
    const sz = face.classList.contains("sz-s") ? "s" : face.classList.contains("sz-m") ? "m" : "l";
    const [mn, mx] = t.classList.contains("ts-q") ? [15, 23] : { s: [30, 50], m: [24, 40], l: [21, 30] }[sz];
    const fits = () => sc.scrollHeight <= sc.clientHeight + 1;
    t.style.fontSize = mx + "px"; if (fits()) return;
    let lo = mn, hi = mx; for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; t.style.fontSize = mid + "px"; if (fits()) lo = mid; else hi = mid; }
    t.style.fontSize = Math.floor(lo) + "px";
  };
  const fitCard = () => {
    if (!card.isConnected || !card.getBoundingClientRect) return;
    if (!modal) {
      const z = uiZ(), r = rectOf(card), cnt = rectOf(btn), tb = document.querySelector(".tabbar");
      const tr = tb && tb.getBoundingClientRect(), bottomBar = tr && tr.width > tr.height && tr.bottom >= innerHeight - 2 ? tr.height : 0;
      btn.style.height = ""; const ch = rectOf(btn).height;
      const gap = Math.max(0, cnt.top - r.bottom); let avail = innerHeight / z - bottomBar - (r.top + scrollY / z) - gap - ch - 24;
      // на низких экранах сначала уменьшается кнопка счётчика (не меньше 100px), чтобы всё помещалось без прокрутки
      if (avail < 300) { const nh = Math.max(100, ch - (300 - avail)); btn.style.height = nh + "px"; avail += ch - nh; }
      card.style.setProperty("--zk-h", Math.round(Math.max(240, Math.min(640, avail))) + "px");
    }
    fitFace(front); if (card.classList.contains("flipped")) fitFace(back);
  };
  const faces = () => {
    const x = list[k], len = x.ar.length, sz = len <= 45 ? "s" : len <= 130 ? "m" : "l";
    const lines = x.arl || (sz === "l" ? x.ar.replace(/([،؛.])\s*/g, "$1\u0001").split("\u0001").map(t => t.trim()).filter(Boolean) : null);
    // суры — как в мусхафе: басмала сверху и знак с номером в конце каждого аята, текст идёт сплошь
    const ar = x.sura && x.arl ? (x.sura[0] !== 1 && !x.sura[2] ? `<span class="ts-basm">${esc(BASMALA)}</span>` : "") +
        (x.sura[2] ? esc(x.arl.join(" ")) + "\u00A0" + ayahMark(x.sura[1]) : x.arl.map((t, i) => esc(t) + "\u00A0" + ayahMark(x.sura[1] + i)).join(" "))
      : (lines && lines.length > 1 ? lines : [x.ar]).map(t => `<span class="ts-ln">${esc(t)}</span>`).join("");
    front.className = `ts-face ts-front sz-${sz}`;
    front.innerHTML = `<span class="ts-scroll"><span class="ts-ar${x.sura ? " qr" : ""}" lang="ar">${ar}</span><span class="ts-tl">${esc(L(x.tl))}</span><span class="ts-m">${esc(L(x.m))}</span></span>` +
      (x.h ? `<span class="ts-hint">${icon("flip")}${esc(LX("Нажмите — хадис и источник", "Басыңыз — хадис пен дереккөз", "Dokunun — hadis ve kaynak"))}</span>` : "");
    back.innerHTML = x.h ? `<span class="ts-scroll"><span class="ts-hadith-label">${esc(LX("Хадис", "Хадис", "Hadis"))}</span><span class="ts-d">${esc(L(x.h.by))}</span><span class="ts-q">«${esc(hadithQuote(L(x.h.q)))}»</span><span class="ts-src">${esc(L(x.h.s))}</span></span>` +
      `<span class="ts-hint">${icon("flip")}${esc(LX("Нажмите, чтобы вернуться", "Қайту үшін басыңыз", "Geri dönmek için dokunun"))}</span>` : "";
    if (front.querySelector) { const sc = front.querySelector(".ts-scroll"); if (sc) sc.scrollTop = 0; fitFace(front); }
    fav.innerHTML = ""; fav.append(favBtn(x.id));
  };
  const draw = () => {
    const x = list[k], key = zkKey(ctx, x.id), n = st.d[key] || 0, g = zkGoal(d, ctx, x);
    ttl.innerHTML = `<b>${esc(L(x.t))}</b><small class="num">${k + 1} / ${list.length}</small>`;
    bar.firstChild.style.width = `${(k + 1) / list.length * 100}%`;
    btn.innerHTML = `<svg class="ts-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" class="ts-ring-bg"/><circle cx="50" cy="50" r="45" pathLength="100" class="ts-ring-fg" style="stroke-dashoffset:${100 - Math.min(100, Math.round(n / g * 100))};opacity:${n ? 1 : 0}"/></svg><span class="ts-now"><b class="num">${n}</b><span class="ts-goal-n num">/ ${g}</span></span><small class="ts-total num">${fmtN(st.t[key] || 0)}</small><span class="ts-chk" aria-hidden="true">${icon("check")}</span>`;
    btn.classList.toggle("done", n >= g);
    btn.setAttribute("aria-label", `${LX("Посчитать", "Санау", "Say")}: ${n} / ${g} · ${LX("за всё время", "барлығы", "toplam")} ${fmtN(st.t[key] || 0)}`);
    card.setAttribute("aria-label", LX("Нажмите, чтобы перевернуть карточку. Листайте влево и вправо, чтобы сменить зикр.", "Карточканы аудару үшін басыңыз. Зікірді ауыстыру үшін солға-оңға сырғытыңыз.", "Kartı çevirmek için dokunun. Zikri değiştirmek için sağa sola kaydırın."));
  };
  const go = dir => {
    stopAudio();
    k = (k + dir + list.length) % list.length;
    replaceRouteHash(`#/zikr/c/${list[k].id}${ctx ? "?" + ctx : ""}`);
    // переход к другому зикру сбрасывает переворот мгновенно, без обратного поворота поверх въезда новой карточки
    flipTok++; const inner = card.firstChild; if (inner && inner.getAnimations) inner.getAnimations().forEach(a => a.cancel());
    card.classList.remove("flipped", "flipping", "in-l", "in-r"); void card.offsetWidth;
    card.classList.add(dir > 0 ? "in-r" : "in-l"); flipLock = 0;
    faces(); draw();
  };
  prev.onclick = () => go(-1); next.onclick = () => go(1);
  // после свайпа стрелки не должны оставаться «нажатыми» (на iPhone фокус/hover залипает на кнопке)
  const unstick = () => { const a = document.activeElement; if (a && a.blur && (a === prev || a === next)) a.blur(); };
  // свайп по карточке — смена зикра, нажатие — плавный переворот
  // один жест — ровно один переход: начало жеста сбрасывается после обработки, повторный конец жеста не засчитывается,
  // а пока карточка въезжает, новый свайп ждёт (на iPhone иначе иногда перескакивало через один зикр)
  let sx = null, sy = 0, swiped = false, lockUntil = 0, flipLock = 0, flipTok = 0;
  const swStart = (x, y) => { sx = x; sy = y; swiped = false; };
  const swEnd = (x, y) => {
    if (sx == null) return;
    const dx = x - sx, dy = y - sy; sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; const now = Date.now(); if (now < lockUntil || now < flipLock) return; lockUntil = now + 380; unstick(); go(dx < 0 ? 1 : -1); }
  };
  card.addEventListener("touchstart", e => { if (e.touches.length === 1) swStart(e.touches[0].clientX, e.touches[0].clientY); else sx = null; }, { passive: true });
  card.addEventListener("touchend", e => { const t = e.changedTouches[0]; if (t) swEnd(t.clientX, t.clientY); }, { passive: true });
  card.addEventListener("touchcancel", () => { sx = null; }, { passive: true });
  card.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") swStart(e.clientX, e.clientY); });
  card.addEventListener("pointerup", e => { if (e.pointerType === "mouse") swEnd(e.clientX, e.clientY); });
  // пока карточка переворачивается, новые нажатия не принимаются — иначе частые тапы рвут анимацию
  // переворот в две половины: карточка поворачивается до ребра, в этот момент меняется сторона, и доворачивается обратно.
  // Видна всегда только одна сторона — нет просвечивания, мерцания и лишних оборотов на iPhone; пока идёт поворот, тапы не принимаются
  card.onclick = () => {
    if (swiped) { swiped = false; return; } if (!list[k].h) return;
    const now = Date.now(); if (now < flipLock) return; flipLock = now + 660;
    const on = !card.classList.contains("flipped"), inner = card.firstChild, tok = ++flipTok;
    if (!inner || !inner.animate) { card.classList.toggle("flipped", on); if (on) fitFace(back); return; }
    const P = "perspective(1100px) ";
    const a1 = inner.animate([{ transform: P + "rotateY(0deg)" }, { transform: P + "rotateY(90deg) scale(.97)" }], { duration: 280, easing: "cubic-bezier(.45,0,.9,.6)" });
    a1.onfinish = () => { if (tok !== flipTok) return; card.classList.toggle("flipped", on); if (on) fitFace(back);
      inner.animate([{ transform: P + "rotateY(-90deg) scale(.97)" }, { transform: P + "rotateY(0deg)" }], { duration: 340, easing: "cubic-bezier(.1,.4,.25,1)" }); };
  };
  const onKey = e => { if (!v.isConnected) return document.removeEventListener("keydown", onKey); if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1); };
  document.addEventListener("keydown", onKey);
  onRouteLeave(() => document.removeEventListener("keydown", onKey));

  let goalT = 0;
  const showGoal = (t1, t2) => {
    goalEl.innerHTML = `<span class="g-ic">${icon("check")}</span><b>${esc(t1)}</b><p>${esc(t2)}</p>`;
    goalEl.classList.add("show"); clearTimeout(goalT);
    goalT = routeDelay(() => goalEl.classList.remove("show"), 3500);
  };
  goalEl.onclick = () => goalEl.classList.remove("show");

  let hitT = 0;
  btn.onclick = () => {
    const x = list[k], key = zkKey(ctx, x.id), g = zkGoal(d, ctx, x);
    const n = st.d[key] = (st.d[key] || 0) + 1; st.t[key] = (st.t[key] || 0) + 1;
    const after = !ctx && TS_AFTER.every(y => (st.d[y] || 0) >= 33) && st.goal !== today();
    if (after) st.goal = today();
    // отметка на 33, 66, 99… и на норме: кнопка вспыхивает золотом, число сменяется галочкой, тихий «динь» (+ вибрация на Android)
    const mark = n % 33 === 0 || n === g;
    if (mark && st.vib !== false) { haptic(after ? 2 : 1); ding(n === g || after); }
    save(); draw();
    // галочка держится 2 секунды, даже если продолжаете тапать (счёт при этом идёт)
    btn.classList.remove("tap", "hit-pop"); void btn.offsetWidth; btn.classList.add("tap");
    if (mark) { btn.classList.add("hit", "hit-pop"); clearTimeout(hitT); hitT = routeDelay(() => btn.classList.remove("hit"), 2000); }
    if (after) showGoal(LX("Тасбих после намаза завершён", "Намаздан кейінгі тәсбих аяқталды", "Namaz sonrası tesbih tamam"), LX("По 33 раза «Субханаллах», «Альхамдулиллях» и «Аллаху акбар». Да примет Аллах!", "«Субханаллаһ», «Әлхамдулиллаһ» және «Аллаһу әкбар» — 33 реттен. Аллаһ қабыл етсін!", "33'er kez «Sübhânallah», «Elhamdülillah» ve «Allâhü ekber». Allah kabul etsin!"));
    else if (n === g) {
      const nxt = list[k + 1];
      // утренние/вечерние и тасбих после намаза — сами переходят к следующему
      if (nxt && (ctx === "morning" || ctx === "evening" || (TS_AFTER.includes(x.id) && TS_AFTER.includes(nxt.id)))) routeDelay(() => { if (document.body.dataset.page === "zikr" && list[k] === x) go(1); }, 500);
      else if ((ctx === "morning" || ctx === "evening") && !nxt) showGoal(ctx === "morning" ? LX("Утренние азкары прочитаны", "Таңғы зікірлер оқылды", "Sabah ezkârı tamam") : LX("Вечерние азкары прочитаны", "Кешкі зікірлер оқылды", "Akşam ezkârı tamam"), LX("Да примет Аллах!", "Аллаһ қабыл етсін!", "Allah kabul etsin!"));
    }
  };
  faces(); draw();
  if (globalThis.requestAnimationFrame) {
    requestAnimationFrame(fitCard); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(fitCard));
    let fitT = 0; const onResize = () => { clearTimeout(fitT); fitT = setTimeout(fitCard, 120); };
    addEventListener("resize", onResize); onRouteLeave(() => removeEventListener("resize", onResize));
  }
}

/* ───── утренние/вечерние азкары и дуа на каждый день («Хиснуль-муслим») ───── */
let AZ = null;
const loadAZ = () => AZ || (AZ = fetchJSON("data/adhkar.json").catch(e => { AZ = null; throw e; }));
function azkState() { const a = S.azk = Object.assign({ day: "", c: {} }, S.azk); if (a.day !== today()) { a.day = today(); a.c = {}; } return a; }
function azkSub() {
  const t = S.tsb && S.tsb.day === today() ? S.tsb.d : {};
  const m = Object.keys(t).filter(k => k.startsWith("m:")).length, e = Object.keys(t).filter(k => k.startsWith("e:")).length;
  return m || e ? LX(`Сегодня: утро ${m}, вечер ${e}`, `Бүгін: таң ${m}, кеш ${e}`, `Bugün: sabah ${m}, akşam ${e}`) : LX("52 зикра, утренние и вечерние азкары", "52 зікір, таңғы және кешкі зікірлер", "52 zikir, sabah ve akşam ezkârı");
}
function azkCounter(t, card) {
  const st = azkState(), need = t.n || 1;
  const b = h("button", { class: "azk-c", type: "button" });
  const draw = () => { const v = st.c[t.id], done = v === "done", n = done ? need : (v || 0);
    card.classList.toggle("done", done);
    b.innerHTML = done ? icon("check") + `<span>${esc(LX("Прочитано", "Оқылды", "Okundu"))}</span>` : need > 1 ? `<span class="num">${n} / ${need}</span>` : `<span>${esc(LX("Отметить", "Белгілеу", "İşaretle"))}</span>`;
    b.setAttribute("aria-label", done ? (LX("Прочитано, нажмите, чтобы сбросить", "Оқылды", "Okundu, sıfırlamak için dokunun")) : (LX("Посчитать повтор", "Қайталауды санау", "Tekrarı say"))); };
  b.onclick = () => { const v = st.c[t.id];
    if (v === "done") delete st.c[t.id];
    else { const n = (v || 0) + 1; st.c[t.id] = n >= need ? "done" : n; if (S.tsb && S.tsb.vib !== false) haptic(1); }
    save(); draw(); const pr = $(".azk-pr"); if (pr && pr.dataset.set) pr.replaceWith(azkProgress(pr.dataset.set, +pr.dataset.tot)); };
  draw(); return b;
}
function azkProgress(set, tot) {
  const c = azkState().c, n = Object.entries(c).filter(([k, x]) => x === "done" && (set === "evening") === k.startsWith("ev_")).length;
  const el = h("div", { class: "azk-pr" }, h("div", { class: "bar" }, h("i", { style: `width:${Math.round(n / tot * 100)}%` })), h("small", { class: "muted" }, LX(`Сегодня прочитано ${n} из ${tot}`, `Бүгін ${kkN(tot, 1)} ${kkN(n, 2)} оқылды`, `Bugün okunan: ${n} / ${tot}`)));
  el.dataset.set = set; el.dataset.tot = tot; return el;
}
async function nzDuas(v) {
  const ru = S.lang === "ru";
  const d = await loadAZ();
  let gi = Math.min(Math.max(0, S.duaG || 0), d.daily.length - 1);
  v.append(backHead("#/namaz", LX("Дуа на каждый день", "Күнделікті дұғалар", "Her gün için dualar"), LX("Выберите раздел или листайте", "Бөлімді таңдаңыз не сырғытыңыз", "Bölüm seçin ya da kaydırın")));
  const nav = h("nav", { class: "duas-nav", role: "tablist" });
  const pane = h("div", { class: "duas-pane", role: "tabpanel" });
  const dots = h("div", { class: "ts-dots duas-dots", "aria-hidden": "true" });
  const tabs = d.daily.map((g, i) => { const b = h("button", { type: "button", role: "tab" }, L(g.g)); b.onclick = () => go(i - gi); nav.append(b); return b; });
  const draw = dir => {
    stopAudio();
    // вкладку прокручиваем только внутри ленты — страница не сдвигается и не «масштабируется»
    tabs.forEach((b, i) => { b.setAttribute("aria-selected", String(i === gi)); if (i === gi) nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: dir ? "smooth" : "auto" }); });
    dots.innerHTML = d.daily.map((_, i) => `<i class="${i === gi ? "cur" : ""}"></i>`).join("");
    pane.innerHTML = ""; pane.classList.remove("in-l", "in-r"); void pane.offsetWidth; if (dir) pane.classList.add(dir > 0 ? "in-r" : "in-l");
    const g = d.daily[gi];
    pane.append(h("h2", { class: "duas-h" }, L(g.g), h("small", {}, ` · ${gi + 1} / ${d.daily.length}`)));
    const w = h("div", { class: "stack" }); g.items.forEach(t => w.append(duaCard(t))); pane.append(w);
  };
  const go = dir => { const ni = Math.min(d.daily.length - 1, Math.max(0, gi + dir)); if (ni === gi) return; gi = ni; S.duaG = gi; save(); draw(dir); window.scrollTo({ top: 0, behavior: "smooth" }); };
  // свайп: влево — следующий раздел, вправо — предыдущий
  let sx = 0, sy = 0, st = 0;
  pane.addEventListener("touchstart", e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  pane.addEventListener("touchend", e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 800) go(dx < 0 ? 1 : -1); }, { passive: true });
  v.append(nav, dots, h("div", { class: "slide-clip" }, pane));
  draw(0);
}

/* ═════════════ время намазов и кибла ═════════════
   Казахстан — официальное расписание ДУМК (api.muftyat.kz); остальные места — расчёт на устройстве:
   фаджр 18°, иша 17° (Всемирная исламская лига), аср — по ханафитскому мазхабу (тень = 2 длины).
   Турция — официальное расписание Diyanet, а дни без него — по правилам Diyanet (dyCalc). */
const PT_API = "https://api.muftyat.kz";
const PT_KEYS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const PT_NAMES = { fajr: ["Таң", "Фаджр", "Sabah"], sunrise: ["Күн шығуы", "Восход", "Güneş"], dhuhr: ["Бесін", "Зухр", "Öğle"], asr: ["Екінті", "Аср", "İkindi"], maghrib: ["Ақшам", "Магриб", "Akşam"], isha: ["Құптан", "Иша", "Yatsı"] };
const ptName = k => L({ kk: PT_NAMES[k][0], ru: PT_NAMES[k][1], tr: PT_NAMES[k][2] });
const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
// расчёт по солнцу (алгоритм PrayTimes, упрощённый): возвращает часы в локальном времени устройства
function calcTimes(date, lat, lng, tzh, fA = 18, iA = 17) { // углы: MWL 18°/17°; ДУМК (Казахстан) ≈ 15°/15°
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const tz = tzh != null ? tzh : -date.getTimezoneOffset() / 60;
  const y = date.getFullYear(), m = date.getMonth() + 1, dd = date.getDate();
  const A = Math.floor((14 - m) / 12), Y = y + 4800 - A, M = m + 12 * A - 3;
  const jd = dd + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045 - 0.5 - lng / 360;
  const sun = t => { const D = jd + t - 2451545; const g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360;
    const Lm = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360, e = 23.439 - 0.00000036 * D;
    const RA = (Math.atan2(Math.cos(e * rad) * Math.sin(Lm * rad), Math.cos(Lm * rad)) * deg / 15 + 24) % 24;
    return { dec: Math.asin(Math.sin(e * rad) * Math.sin(Lm * rad)) * deg, eqt: q / 15 - RA }; };
  const fix = h => ((h % 24) + 24) % 24;
  const noon = t => fix(12 - sun(t).eqt);
  const hourAngle = (angle, t, ccw) => { const s = sun(t), n = noon(t);
    const v = Math.acos((-Math.sin(angle * rad) - Math.sin(s.dec * rad) * Math.sin(lat * rad)) / (Math.cos(s.dec * rad) * Math.cos(lat * rad))) * deg / 15;
    return n + (ccw ? -v : v); };
  const asrT = (f, t) => { const s = sun(t); const ang = -Math.atan(1 / (f + Math.tan(Math.abs(lat - s.dec) * rad))) * deg; return hourAngle(ang, t); };
  const sr = hourAngle(0.833, 6 / 24, true), ss = hourAngle(0.833, 18 / 24);
  let fj = hourAngle(fA, 5 / 24, true), is = hourAngle(iA, 18 / 24);
  // высокие широты (Москва, Казань, север России): летом сумерки не кончаются — берём долю ночи по углу
  const night = 24 - (ss - sr);
  if (!isFinite(fj) || sr - fj > night * fA / 60) fj = sr - night * fA / 60;
  if (!isFinite(is) || is - ss > night * iA / 60) is = ss + night * iA / 60;
  const adj = h => h + tz - lng / 15;
  const r = { fajr: adj(fj), sunrise: adj(sr), dhuhr: adj(noon(12 / 24)) + 2 / 60, asr: adj(asrT(2, 13 / 24)), maghrib: adj(ss) + 3 / 60, isha: adj(is) };
  const out = {};
  for (const k of PT_KEYS) { const v = r[k]; if (!isFinite(v)) { out[k] = "—"; continue; } const mm = Math.round(fix(v) * 60); out[k] = String(Math.floor(mm / 60) % 24).padStart(2, "0") + ":" + String(mm % 60).padStart(2, "0"); }
  return out;
}
// смещение часового пояса города (IANA) в часах на дату
const tzOff = (tzName, d = new Date()) => { try { const p = new Intl.DateTimeFormat("en-US", { timeZone: tzName, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(d).reduce((o, x) => (o[x.type] = +x.value, o), {});
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes())) / 3.6e6; } catch (e) { return -d.getTimezoneOffset() / 60; } };
const cityOff = (city, d) => city.src === "dumk" ? +(city.tz || 5) : city.src === "dy" ? +(city.tz || 3) : city.tzName ? tzOff(city.tzName, d) : -d.getTimezoneOffset() / 60;
async function dumkYear(city, year) {
  const key = `iqra.pt.${city.id}.${year}`;
  const c = lsGet(key); if (c && c.length) return c;
  const j = await fetchJSON(`${PT_API}/prayer-times/${year}/${city.lat}/${city.lng}`);
  const rows = (j.result || []).map(x => [x.Date, x.fajr, x.sunrise, x.dhuhr, x.asr, x.maghrib, x.isha]);
  lsSet(key, rows); return rows;
}
// время на дату: {fajr..isha} строками «чч:мм» (в часовом поясе города)
// Турция: официальное расписание Diyanet (через открытое зеркало ezanvakti.emushaf.net), около 30 дней вперёд
const DY_API = "https://ezanvakti.emushaf.net";
const DY_GET = new Map(); // последний запрос по городу: таблица на месяц не должна спрашивать сервер отдельно за каждый прошедший день
async function dyRows(city, need) {
  const key = `iqra.dy.${city.id}`, old = lsGet(key) || [];
  if (old.some(r => r[0] === need)) return old;
  let g = DY_GET.get(city.id);
  if (!g || Date.now() > g.till) {
    g = { till: Infinity }; DY_GET.set(city.id, g);
    g.p = fetchJSON(`${DY_API}/vakitler/${city.id}`).then(j => {
      const got = (j || []).map(x => [String(x.MiladiTarihKisaIso8601 || x.MiladiTarihKisa).split(".").reverse().join("-"), x.Imsak, x.Gunes, x.Ogle, x.Ikindi, x.Aksam, x.Yatsi]);
      // прошедшие дни сервер больше не отдаёт: сохраняем их у себя (около трёх месяцев), чтобы таблица месяца оставалась официальной
      const from = ymd(addDays(new Date(), -95)), have = new Set(got.map(r => r[0]));
      const all = [...(lsGet(key) || []).filter(r => r[0] >= from && !have.has(r[0])), ...got].sort((a, b) => a[0] < b[0] ? -1 : 1);
      if (got.length) lsSet(key, all);
      g.till = Date.now() + 6e5; return all;
    });
    g.p.catch(() => { g.till = Date.now() + 15e3; });
  }
  try { return await g.p; } catch (e) { if (old.length) return old; throw e; }
}
/* Дни, которых в расписании Diyanet нет, считаем по его же правилам: имсак 18°, иша 17°, аср — когда тень равна высоте
   предмета, запас (темкин): восход −7 мин, зухр +5, аср +4, магриб +7; положение солнца берётся на 0 ч UTC.
   Сверено 23.12.2026 с namazvakitleri.diyanet.gov.tr (Стамбул, Эсенюрт, Анкара, Синоп, Ван, Хатай, Анталья и др.): не больше минуты. */
const DY_TEMKIN = [0, -7, 5, 4, 7, 0];
function dySun(date, lat, lng, tz) { // минуты от полуночи, без округления
  const rad = Math.PI / 180, D = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * D) * rad, q = 280.459 + 0.98564736 * D, l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * D) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), eqt = ((q - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / rad) % 360 + 540) % 360 - 180, f = lat * rad;
  const noon = 720 + tz * 60 - 4 * (lng + eqt), at = a => 4 / rad * Math.acos((Math.sin(a) - Math.sin(dec) * Math.sin(f)) / (Math.cos(dec) * Math.cos(f)));
  return [noon - at(-18 * rad), noon - at(-0.833 * rad), noon, noon + at(Math.atan(1 / (1 + Math.tan(Math.abs(f - dec))))), noon + at(-0.833 * rad), noon + at(-17 * rad)].map((x, i) => x + DY_TEMKIN[i]);
}
// точка, для которой Diyanet считает район: находим её по уже полученным официальным дням. Координаты телефона или поиска
// бывают в десятках километров от неё, а иногда их нет совсем, и тогда на стыке дней время снова прыгало бы
let DY_SPOT = null;
function dySpot(city, rows) {
  const R = (rows || []).filter(r => r.slice(1, 7).every(x => tMin(x) != null)).slice(-20), id = city.id + "|" + R.length + "|" + (R.length ? R[R.length - 1][0] : "");
  if (R.length < 5) return hasCityCoords(city) ? { lat: +city.lat, lng: +city.lng } : null;
  if (DY_SPOT && DY_SPOT.id === id) return DY_SPOT;
  const tz = cityOff(city, new Date()), days = R.map(r => [new Date(r[0] + "T12:00"), r.slice(1, 7).map(tMin)]);
  const lng = 35 - days.reduce((a, [d, t]) => a + t[2] - dySun(d, 39, 35, tz)[2], 0) / days.length / 4;
  let best = null;
  for (let lat = 35; lat <= 43; lat += 0.05) { let q = 0; for (const [d, t] of days) dySun(d, lat, lng, tz).forEach((x, i) => { q += (x - t[i]) ** 2; }); if (!best || q < best.q) best = { q, lat }; }
  return DY_SPOT = { id, lat: best.lat, lng };
}
function dyCalc(city, date, rows) {
  const p = dySpot(city, rows); if (!p) throw new Error("missing city coordinates");
  const t = dySun(date, p.lat, p.lng, cityOff(city, date));
  return Object.fromEntries(PT_KEYS.map((k, i) => { const m = (Math.round(t[i]) + 1440) % 1440; return [k, String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")]; }));
}
const hasCityCoords = city => city.lat != null && city.lng != null && String(city.lat).trim() !== "" && String(city.lng).trim() !== "" && Number.isFinite(+city.lat) && Number.isFinite(+city.lng) && Math.abs(+city.lat) <= 90 && Math.abs(+city.lng) <= 180;
async function timesFor(city, date) {
  if (city.src === "dy") {
    let rows = null; try { rows = await dyRows(city, ymd(date)); } catch (e) {}
    const r = rows && rows.find(x => x[0] === ymd(date)); if (r) { const o = {}; PT_KEYS.forEach((k, i) => o[k] = r[i + 1]); return { ...o, source: "dy" }; }
    return { source: "calc", ...dyCalc(city, date, rows) };
  }
  if (city.src === "dumk") {
    let rows = null; try { rows = await dumkYear(city, date.getFullYear()); } catch (e) {}
    const r = rows && rows.find(x => x[0] === ymd(date));
    if (r) { const o = {}; PT_KEYS.forEach((k, i) => o[k] = r[i + 1]); return { ...o, source: "dumk" }; }
    if (!hasCityCoords(city)) throw new Error("missing city coordinates");
    return { source: "calc", ...calcTimes(date, +city.lat, +city.lng, cityOff(city, date), 15, 15) }; // как у ДУМК, если на эту дату расписания ещё нет
  }
  if (!hasCityCoords(city)) throw new Error("missing city coordinates");
  return { source: "calc", ...calcTimes(date, +city.lat, +city.lng, cityOff(city, date)) };
}
const tMin = s => { const m = /^(\d+):(\d+)/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; };
// сейчас по часовому поясу города (у ДУМК — UTC+5), чтобы сравнивать с его расписанием
const cityNow = city => { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + cityOff(city, d) * 60) * 6e4); };
const dyCalcNote = () => LX("Время рассчитано по правилам Diyanet (Турция), с официальным расписанием возможна разница в минуту.", "Уақыт Diyanet (Түркия) ережесімен есептелген, ресми кестеден бір минут айырмасы болуы мүмкін.", "Vakitler Diyanet yöntemiyle hesaplandı, resmî takvimle bir dakika fark olabilir.");
async function nextPrayer(city, get = timesFor) {
  const now = cityNow(city), nm = now.getHours() * 60 + now.getMinutes();
  const t = await get(city, now), late = isLateIsha(t);
  // летом на севере иша бывает после полуночи: он ещё относится к прошедшему дню
  if (late && nm < 240) { const at = (await get(city, addDays(now, -1))).isha, m = tMin(at); if (m != null && m < 240 && m > nm) return { k: "isha", at, left: m - nm, today: true }; }
  for (const k of PT_KEYS) { if (k === "sunrise") continue; let m = tMin(t[k]); if (m != null && k === "isha" && late) m += 1440; if (m != null && m > nm) return { k, at: t[k], left: m - nm, today: true }; }
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  const t2 = await get(city, tm); const m = tMin(t2.fajr);
  return { k: "fajr", at: t2.fajr, left: m == null ? null : m + 1440 - nm, today: false };
}
const fmtLeft = m => { if (m == null) return ""; const h = Math.floor(m / 60), mm = m % 60; if (h && !mm) return LX(`через ${h} ч`, `${h} сағ қалды`, `${h} sa sonra`); return S.lang === "ru" ? (h ? `через ${h} ч ${mm} мин` : `через ${mm} мин`) : S.lang === "tr" ? (h ? `${h} sa ${mm} dk sonra` : `${mm} dk sonra`) : (h ? `${h} сағ ${mm} мин қалды` : `${mm} мин қалды`); };
const QIBLA = [21.4225, 39.8262];
const qiblaDeg = (lat, lng) => { const r = Math.PI / 180, [qa, qn] = QIBLA, dl = (qn - lng) * r;
  return (Math.atan2(Math.sin(dl), Math.cos(lat * r) * Math.tan(qa * r) - Math.sin(lat * r) * Math.cos(dl)) / r + 360) % 360; };
const inKZ = (lat, lng) => lat > 40.4 && lat < 55.6 && lng > 46.4 && lng < 87.4;
async function cityByCoords(lat, lng) {
  if (inKZ(lat, lng)) {
    try { const j = await fetchJSON(`${PT_API}/cities/?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`); const c = j.results && j.results[0];
      if (c) return { id: c.id, title: c.title, lat: c.lat, lng: c.lng, tz: c.timezone, src: "dumk" }; } catch (e) {}
  }
  let tzName = null; try { tzName = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  const nm = { ru: "Моё местоположение", kk: "Менің орным", tr: "Konumum" };
  return { id: "geo", title: L(nm), nm, lat: lat.toFixed(4), lng: lng.toFixed(4), src: "calc", tzName };
}
// для киблы — спутниковый GPS (работает без интернета; первая точка на открытом месте может занять до минуты)
const locateGps = () => new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error("geo")); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { enableHighAccuracy: true, timeout: 60000, maximumAge: 120000 }); });
const locate = () => new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error("geo")); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { timeout: 15000, maximumAge: 6e5 }); });
// карточка «следующий намаз» для «Сегодня» и «Намаза»
function nextPrayerCard(cls = "") {
  const ru = S.lang === "ru";
  const a = h("a", { class: "np-card " + cls, href: "#/namaz/times" }), narrow = cls.includes("np-narrow");
  if (!S.city) { a.innerHTML = `<span class="np-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><span class="np-t"><b>${esc(LX("Время намазов", "Намаз уақыттары", "Namaz vakitleri"))}</b><small>${esc(narrow ? LX("Выберите город", "Қаланы таңдаңыз", "Şehir seçin") : LX("Выберите город — покажем расписание и киблу", "Қаланы таңдаңыз — кесте мен құбыла бағыты", "Şehir seçin — vakitleri ve kıbleyi gösterelim"))}</small></span>${icon("chev")}`; return a; }
  a.innerHTML = `<span class="np-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><span class="np-t"><small>${esc(cityT(S.city))}</small><b>…</b></span>${icon("chev")}`;
  const paint = () => nextPrayer(S.city).then(n => { const t = a.querySelector(".np-t"), s = `<small>${esc(LX("Следующий намаз", "Келесі намаз", "Sonraki namaz"))}${narrow ? "" : " · " + esc(cityT(S.city))}</small><b>${esc(ptName(n.k))} <span class="num">${esc(n.at)}</span></b><small class="np-left">${esc(fmtLeft(n.left))}</small>`; if (a.npS !== s) t.innerHTML = a.npS = s; })
    .catch(() => { a.npS = null; a.querySelector(".np-t b").textContent = LX("Нет связи с расписанием", "Кестеге қосылу мүмкін болмады", "Vakitlere bağlanılamadı"); });
  paint(); pwLive(() => a.isConnected, paint); // «через N мин» идёт вместе с часами, а не застывает на минуте, когда открыли экран
  return a;
}
// окно выбора места: Казахстан — справочник ДУМК, Россия, Турция и весь мир — поиск Open-Meteo, время считается на устройстве
const PT_CC = [["kz", ["Қазақстан", "Казахстан", "Kazakistan"]], ["ru", ["Ресей", "Россия", "Rusya"]], ["tr", ["Түркия", "Турция", "Türkiye"]], ["all", ["Бүкіл әлем", "Весь мир", "Tüm dünya"]]];
/* Стамбул: все 39 ilçe — [kk, ru, tr, широта, долгота, номер расписания]. Своё расписание у Diyanet есть у 18 районов, остальные
   21 (Кадыкёй, Фатих, Бешикташ…) живут по общему «İSTANBUL» (9541): сверено 28.12.2026 с /ilceler/539 и с временем Кадыкёя. */
const IST_ID = 9541;
const IST_ILCE = [
  ["Адалар", "Адалар", "Adalar", 40.8678, 29.1331], ["Арнауыткөй", "Арнавуткёй", "Arnavutköy", 41.1836, 28.7402, 9535], ["Аташехир", "Аташехир", "Ataşehir", 40.9833, 29.1167],
  ["Авжылар", "Авджылар", "Avcılar", 40.9793, 28.7214, 17865], ["Бағжылар", "Багджылар", "Bağcılar", 41.0390, 28.8567], ["Бахчелиевлер", "Бахчелиэвлер", "Bahçelievler", 41.0023, 28.8598],
  ["Бакыркөй", "Бакыркёй", "Bakırköy", 40.9819, 28.8772], ["Башакшехир", "Башакшехир", "Başakşehir", 41.1060, 28.7910, 17866], ["Байрампаша", "Байрампаша", "Bayrampaşa", 41.0455, 28.9001],
  ["Бешикташ", "Бешикташ", "Beşiktaş", 41.0430, 29.0094], ["Бейкоз", "Бейкоз", "Beykoz", 41.1342, 29.0922], ["Бейликдүзү", "Бейликдюзю", "Beylikdüzü", 40.9820, 28.6399, 9536],
  ["Бейоғлу", "Бейоглу", "Beyoğlu", 41.0370, 28.9775], ["Бүйүкчекмедже", "Бююкчекмедже", "Büyükçekmece", 41.0207, 28.5850, 9537], ["Чаталжа", "Чаталджа", "Çatalca", 41.1407, 28.4597, 9538],
  ["Чекмекөй", "Чекмекёй", "Çekmeköy", 41.0412, 29.1784, 9539], ["Есенлер", "Эсенлер", "Esenler", 41.0435, 28.8762], ["Есенюрт", "Эсенюрт", "Esenyurt", 41.0270, 28.6773, 9540],
  ["Эйүпсұлтан", "Эюпсултан", "Eyüpsultan", 41.0480, 28.9340], ["Фатих", "Фатих", "Fatih", 41.0225, 28.9408], ["Газиосманпаша", "Газиосманпаша", "Gaziosmanpaşa", 41.0636, 28.9120],
  ["Гүнгөрен", "Гюнгёрен", "Güngören", 41.0190, 28.8770], ["Қадыкөй", "Кадыкёй", "Kadıköy", 40.9903, 29.0275], ["Кағытхане", "Кягытхане", "Kağıthane", 41.0818, 28.9736],
  ["Картал", "Картал", "Kartal", 40.8906, 29.1878, 9542], ["Күчүкчекмедже", "Кючюкчекмедже", "Küçükçekmece", 40.9910, 28.7712, 9543], ["Малтепе", "Малтепе", "Maltepe", 40.9357, 29.1551, 9544],
  ["Пендик", "Пендик", "Pendik", 40.8775, 29.2725, 9545], ["Санжактепе", "Санджактепе", "Sancaktepe", 41.0024, 29.2319, 9546], ["Сарыер", "Сарыер", "Sarıyer", 41.1669, 29.0572],
  ["Силиври", "Силиври", "Silivri", 41.0739, 28.2464, 9548], ["Сұлтанбейли", "Султанбейли", "Sultanbeyli", 40.9607, 29.2707, 9549], ["Сұлтанғази", "Султангази", "Sultangazi", 41.1065, 28.8685, 9550],
  ["Шиле", "Шиле", "Şile", 41.1789, 29.6109, 9547], ["Шишли", "Шишли", "Şişli", 41.0605, 28.9872], ["Тузла", "Тузла", "Tuzla", 40.8163, 29.3004, 9551],
  ["Үмрание", "Умрание", "Ümraniye", 41.0164, 29.1248], ["Үскүдар", "Ускюдар", "Üsküdar", 41.0227, 29.0137], ["Зейтинбурну", "Зейтинбурну", "Zeytinburnu", 40.9944, 28.9042],
];
const istCity = x => ({ id: String(x[5] || IST_ID), title: x[2], nm: { kk: x[0], ru: x[1], tr: x[2] }, sub: "İstanbul", snm: { kk: "Стамбул", ru: "Стамбул", tr: "İstanbul" }, lat: x[3].toFixed(4), lng: x[4].toFixed(4), tz: 3, src: "dy" });
const istBy = name => { const k = placeKey(name); return k ? IST_ILCE.find(x => placeKey(x[2]) === k) : null; };
// название места на языке сайта; у мест, выбранных до v196, есть только title
const cityT = c => (c && c.nm ? L(c.nm) : c && c.src === "dy" && istBy(c.title) ? L(istCity(istBy(c.title)).nm) : c ? c.title : ""), cityS = c => (c && c.snm ? L(c.snm) : c && c.sub || "");
/* Ключ поиска: одно и то же для кириллицы, казахских букв, турецкой и английской латиницы. «Кадыкёй», «Қадыкөй», «Kadıköy»
   и «kadikoy» дают «kadikoi»; «Шымкент», «Чимкент» и «Çimkent» — «simkent». */
const PLACE_CYR = { а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "o", ж: "z", з: "z", и: "i", й: "i", і: "i", к: "k", қ: "k", л: "l", м: "m", н: "n", ң: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u", ү: "u", ф: "f", х: "h", һ: "h", ц: "s", ч: "s", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "u", я: "a" };
const placeKey = x => String(x).toLocaleLowerCase("tr").replace(/дж/g, "ж").replace(/нг/g, "н").replace(/[а-яёәғқңөұүһі]/g, c => PLACE_CYR[c] ?? c)
  .replace(/[çş]/g, "sh").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ng/g, "n").replace(/kh/g, "h").replace(/zh|dz|j|c(?!h)/g, "z").replace(/sch|sh|ch|ts|z(?=s)/g, "s").replace(/q/g, "k").replace(/w/g, "v")
  .replace(/y/g, "i").replace(/i(?=[aeou])/g, "").replace(/[^a-z0-9]/g, "").replace(/(.)\1+/g, "$1");
/* Места для выбора города лежат в data/places.json: Казахстан — все 90 городов справочника ДУМК с номером и точными координатами
   (расписание отдаётся только по ним), Россия — все 1100 городов, Турция — 81 провинция Diyanet. Файл грузится при первом
   открытии окна, поиск по нему идёт на устройстве: ответ сразу, на любом языке сайта и с опечатками. */
let PLACES = null;
const placesLoad = () => PLACES ||= fetchJSON("data/places.json").then(d => {
  const row = (k, x, kk, ru, tr, al) => ({ k, x, kk, ru, tr, al });
  const reg = i => ({ ru: d.reg[i][0], kk: d.reg[i][1], tr: d.reg[i][2] }), one = r => r.reg.ru === r.ru ? Object.assign(r, { reg: null }) : r; // Москва и Петербург сами себе регион
  // районы Турции: [провинция, название по-турецки, по-русски, по-казахски, широта, долгота, номер расписания Diyanet];
  // строка с названием самой провинции — её центр. У района без своего расписания стоит номер центра или соседа
  const tr = d.tr.map(x => row("tr", x, x[1], x[2], x[3], x[4])), prov = new Map(tr.map(r => [r.x[0], r]));
  const il = (d.ilce || []).map(x => Object.assign(row("il", x, x[3], x[2], x[1]), { prov: prov.get(x[0]) }));
  return { tr, il, dist: il.filter(r => r.tr !== r.prov.tr), kz: d.kz.map(x => row("kz", x, x[1], x[2], x[3], x[6])),
    ru: d.ru.map(x => one(Object.assign(row("ru", x, x[5] || x[0], x[0], x[6] || cityLat(x[0]), x[7]), { reg: reg(x[4]) }))) };
}).catch(e => { PLACES = null; throw e; });
const ilceCity = r => { const p = r.prov, main = r.tr === p.tr; return { id: String(r.x[6]), title: r.tr, nm: { kk: r.kk, ru: r.ru, tr: r.tr }, ...(main ? { sub: "" } : { sub: p.tr, snm: { kk: p.kk, ru: p.ru, tr: p.tr } }), lat: r.x[4].toFixed(4), lng: r.x[5].toFixed(4), tz: 3, src: "dy" }; };
// русское название города турецкими буквами: «Ярославль» — Yaroslavl, «Елец» — Yelets, «Щёлково» — Şçyolkovo
const CITY_LAT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ç", ш: "ş", щ: "şç", ъ: "", ы: "ı", ь: "", э: "e", ю: "yu", я: "ya" };
const cityLat = s => String(s).replace(/(^|[\s\-аеёиоуыэюяьъ])е/gi, (m, a) => a + (m.slice(-1) === "Е" ? "Ye" : "ye")).replace(/(ый|ий)(?=$|[\s-])/g, m => m[0] === "ы" ? "ıy" : "iy")
  .replace(/[а-яё]/gi, c => { const l = c.toLowerCase(), t = CITY_LAT[l]; return c === l ? t : t.charAt(0).toLocaleUpperCase("tr") + t.slice(1); });
const placeNames = r => [r.kk, r.ru, r.tr, ...(r.al ? r.al.split(",") : [])].flatMap(n => /ё/i.test(n) ? [n, n.replace(/ё/g, "е").replace(/Ё/g, "Е")] : [n]); // «Щелково» и «Щёлково»
const placeKeys = r => r.keys ||= [...new Set(placeNames(r).map(placeKey))].concat([...new Set(placeNames(r).flatMap(n => n.split(/[\s-]+/).slice(1)).map(placeKey))].filter(k => k.length > 2).map(k => " " + k));
// сколько букв надо исправить, чтобы из набранного получилось название (считаем не дальше max); перестановка соседних — одна ошибка
function editDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      if (c[j] < low) low = c[j];
    }
    if (low > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
// совпадение целиком → начало названия → начало второго слова → середина; если такого нет — с одной-двумя опечатками
function placeFind(list, q) {
  const k = placeKey(q); if (!k) return [];
  const got = [];
  list.forEach((r, i) => { let s = 9;
    for (const x of placeKeys(r)) { const w = x[0] === " ", y = w ? x.slice(1) : x; const v = !w && y === k ? 0 : !w && y.startsWith(k) ? 1 : w && y.startsWith(k) ? 2 : k.length > 2 && y.includes(k) ? 3 : 9; if (v < s) s = v; }
    if (s < 9) got.push([s, i, r]); });
  if (!got.length && k.length > 3) { const max = k.length > 6 ? 2 : 1;
    list.forEach((r, i) => { let s = 9; for (const x of placeKeys(r)) { if (x[0] === " ") continue; s = Math.min(s, editDist(k, x, max), x.length > k.length ? editDist(k, x.slice(0, k.length), 1) + .5 : 9); } if (s <= max) got.push([s, i, r]); }); }
  return got.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
const placeCity = r => { const nm = { kk: r.kk, ru: r.ru, tr: r.tr }, x = r.x;
  return r.k === "il" ? ilceCity(r) : r.k === "kz" ? { id: x[0], title: r.kk, nm, lat: x[4], lng: x[5], tz: "5", src: "dumk" }
    : { id: "ru" + placeKey(r.ru) + x[4], title: r.ru, nm, ...(r.reg ? { sub: r.reg.ru, snm: r.reg } : { sub: "" }), lat: x[1].toFixed(4), lng: x[2].toFixed(4), tzName: "Etc/GMT-" + x[3], cc: "RU", src: "calc" }; };
const kmBetween = (a, b, c, d) => { const r = Math.PI / 180; return 6371 * Math.acos(Math.min(1, Math.sin(a * r) * Math.sin(c * r) + Math.cos(a * r) * Math.cos(c * r) * Math.cos((b - d) * r))); };
// провинция Турции по названию на любом языке: мировой справочник на русском сайте отвечает «Стамбул», а не «İstanbul»
const provBy = (P, n) => { const k = placeKey(n || ""); return k ? P.tr.find(r => placeKeys(r).includes(k)) : null; };
// место в Турции без номера Diyanet (выбрано из мирового справочника): ближайший район с официальным расписанием
async function placeTR(c) {
  const P = await placesLoad().catch(() => null); if (!P || !hasCityCoords(c)) return c;
  const pv = provBy(P, c.sub) || provBy(P, c.title), far = (a, b) => kmBetween(+c.lat, +c.lng, a, b);
  const ist = !pv || pv.x[0] === 539 ? [...IST_ILCE].sort((a, b) => far(a[3], a[4]) - far(b[3], b[4]))[0] : null;
  if (pv && pv.x[0] === 539) return provBy(P, c.title) === pv ? { ...istCity([pv.kk, pv.ru, pv.tr, 41.0138, 28.9497]), sub: "", snm: null } : istCity(ist);
  const d = P.il.filter(r => !pv || r.prov === pv).sort((a, b) => far(a.x[4], a.x[5]) - far(b.x[4], b.x[5]))[0];
  return ist && (!d || far(ist[3], ist[4]) < far(d.x[4], d.x[5])) ? istCity(ist) : d ? ilceCity(d) : c;
}
// город, выбранный раньше или найденный по координатам, приходит с одним именем (ДУМК — казахским, Diyanet — турецким): добавляем остальные
async function placeNamed(c) {
  if (c && c.src === "calc" && c.cc === "TR") return placeTR(c);
  if (!c || c.nm || c.src !== "dumk" && !(c.src === "dy" && !istBy(c.title))) return c;
  const P = await placesLoad().catch(() => ({ kz: [], tr: [], il: [] }));
  if (c.src === "dy" && c.sub) { const d = P.il.find(x => placeKey(x.tr) === placeKey(c.title) && placeKey(x.prov.tr) === placeKey(c.sub)); return d ? { ...c, nm: ilceCity(d).nm, snm: ilceCity(d).snm } : c; }
  const r = c.src === "dy" ? P.tr.find(x => placeKey(x.tr) === placeKey(c.title)) : P.kz.find(x => String(x.x[0]) === String(c.id) || x.kk === c.title);
  return r ? { ...c, nm: { kk: r.kk, ru: r.ru, tr: r.tr } } : c;
}
// ближайший город России к точке, если он ближе любого города Казахстана: у границы (Омск, Новосибирск, Астрахань) прямоугольник inKZ ошибается
async function placeNearRu(lat, lng) {
  const P = await placesLoad(), best = (l, a, b) => l.reduce((m, r) => { const d = kmBetween(lat, lng, +r.x[a], +r.x[b]); return d < m[0] ? [d, r] : m; }, [1e9, null]);
  const ru = best(P.ru, 1, 2), kz = best(P.kz, 4, 5); return ru[0] < kz[0] && ru[0] < 40 ? ru[1] : null;
}
let CITY_SHEET_CLOSE = null;
function cityPicker(onPick) {
  // повторные нажатия «Выбрать город» не открывают второе окно поверх первого
  if (CITY_SHEET_CLOSE) return;
  let cc = S.ptc || (S.lang === "tr" ? "tr" : "kz"), turn = 0, tmr = 0;
  const inp = h("input", { type: "search", autocomplete: "off", "aria-label": LX("Поиск места", "Орынды іздеу", "Yer ara") });
  const res = h("div", { class: "pt-res" });
  const seg = h("div", { class: "seg pt-cc", role: "group" });
  const setPh = () => { inp.placeholder = cc === "kz" ? (LX("Город или село Казахстана", "Қазақстандағы қала не ауыл", "Kazakistan'da şehir ya da köy")) : cc === "ru" ? (LX("Город России, например Казань", "Ресей қаласы, мысалы Қазан", "Rusya'da şehir, örneğin Kazan")) : cc === "tr" ? (LX("Город или район Турции, например Аланья", "Түркия қаласы не ауданы, мысалы Аланья", "İl ya da ilçe, örneğin Alanya")) : (LX("Любой город мира", "Әлемнің кез келген қаласы", "Dünyanın herhangi bir şehri")); };
  PT_CC.forEach(([k, nm]) => { const b = h("button", { type: "button", "aria-pressed": String(k === cc) }, L({ kk: nm[0], ru: nm[1], tr: nm[2] }));
    b.onclick = () => { cc = k; S.ptc = k; save(); seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); setPh(); run(); inp.focus(); }; seg.append(b); });
  setPh();
  const choose = c => { S.city = c; save(); close(); onPick(); };
  const note = t => h("p", { class: "muted small" }, t);
  const NONE = () => LX("Ничего не найдено. Попробуйте другое написание.", "Ештеңе табылмады. Басқаша жазып көріңіз.", "Bulunamadı. Başka bir yazımla deneyin.");
  const OFFLINE = () => LX("Нет связи с сервером. Проверьте интернет.", "Серверге қосылу мүмкін болмады. Интернетті тексеріңіз.", "Sunucuya bağlanılamadı. İnterneti kontrol edin.");
  const btn = (name, small, onclick) => h("button", { type: "button", onclick, html: `<b>${esc(name)}</b>${small ? `<small>${esc(small)}</small>` : ""}` });
  // длинный список собирается порциями: первые строки сразу, остальные — когда до них докрутили
  let rest = [];
  const more = () => { if (!rest.length) return; const box = (res.scrollHeight > res.clientHeight + 2 ? res : sheet).getBoundingClientRect();
    if (res.lastElementChild && res.lastElementChild.getBoundingClientRect().top > box.bottom + 500) return;
    res.append(...rest.splice(0, 60).map(f => f())); requestAnimationFrame(more); };
  const show = rows => { rest = rows; res.replaceChildren(...rest.splice(0, 60).map(f => f())); res.scrollTop = 0; };
  // с первой буквой окно один раз плавно вырастает под результаты и дальше держит высоту, сколько бы строк ни нашлось
  const grow = () => { if (sheet.classList.contains("open")) return; const h0 = sheet.offsetHeight; sheet.classList.add("open"); const h1 = sheet.offsetHeight;
    if (sheet.animate && h1 > h0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) sheet.animate({ height: [h0 + "px", h1 + "px"] }, { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" }); };
  const country = k => { const c = PT_CC.find(x => x[0] === k)[1]; return L({ kk: c[0], ru: c[1], tr: c[2] }); };
  const placeBtn = r => btn(L(r), r.k === "il" ? [S.lang === "tr" ? "" : r.tr, L(r.prov), cc === "all" && country("tr")].filter(Boolean).join(" · ") : r.k === "ru" ? [r.reg && L(r.reg), cc === "all" && country("ru")].filter(Boolean).join(", ") : r.k === "tr" ? LX("Провинция — выберите район", "Провинция — ауданды таңдаңыз", "İl — ilçe seçin") : cc === "all" ? country("kz") : "",
    () => r.k === "tr" ? openProv(r) : choose(placeCity(r)));
  const istBtn = x => { const c = istCity(x); return btn(cityT(c), (S.lang === "tr" ? "" : x[2] + " · ") + cityS(c), () => choose(c)); };
  const om = (q, k) => fetchJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=${LX("ru", "kk", "tr")}${k ? "&countryCode=" + k : ""}`).then(j => j.results || []);
  // место из мирового справочника: Казахстан и Турция всё равно получают своё официальное расписание
  const omBtn = (c, world) => btn(c.name, [c.admin2, c.admin1, world ? c.country : null].filter((x, i, a) => x && x !== c.name && a.indexOf(x) === i).join(", "), async () => {
    const lat = +c.latitude, lng = +c.longitude, own = { id: "om" + c.id, title: c.name, sub: c.admin1 || "", lat: lat.toFixed(4), lng: lng.toFixed(4), tzName: c.timezone, cc: c.country_code, src: "calc" };
    if (c.country_code === "TR") { const P = await placesLoad().catch(() => null), pr = P && (provBy(P, c.admin1) || provBy(P, c.name)); if (pr) return openProv(pr, c.name); return choose(await placeTR(own)); }
    if (c.country_code !== "KZ") return choose(own);
    const d = await cityByCoords(lat, lng); choose(d.src === "dumk" ? { ...d, title: c.name, sub: d.title === c.name ? "" : d.title } : own); });
  const run = () => { clearTimeout(tmr); const my = ++turn, q = inp.value.trim(), k = cc;
    // пока ничего не набрано, списка нет: города лежат в базе и находятся поиском
    if (!q) { rest = []; res.replaceChildren(); placesLoad().catch(() => {}); return; }
    grow();
    placesLoad().then(P => { if (my !== turn) return;
      const list = k === "all" ? [...P.kz, ...P.tr, ...P.ru, ...P.dist] : k === "tr" ? [...P.tr, ...P.dist] : P[k], hit = placeFind(list, q), pk = placeKey(q);
      const ist = k !== "tr" && k !== "all" || pk.length < 2 ? [] : IST_ILCE.filter(x => x.slice(0, 3).some(n => placeKey(n).startsWith(pk)));
      show([...ist.map(x => () => istBtn(x)), ...hit.map(r => () => placeBtn(r))]);
      if (q.length < 2) return;
      if (!hit.length && !ist.length) res.append(note("…"));
      tmr = setTimeout(() => far(q, k, hit, ist.length + hit.length, my), 300);
    }, () => { if (my === turn) { if (q.length > 1) far(q, k, [], 0, my); else res.replaceChildren(note(OFFLINE())); } }); };
  // сёла и мир — из сети, строками ниже того, что нашлось на устройстве
  async function far(q, k, hit, n, my) {
    const near = c => hit.some(r => r.k !== "tr" && placeKeys(r).includes(placeKey(c.name)) && kmBetween(+c.latitude, +c.longitude, +r.x[r.k === "ru" ? 1 : 4], +r.x[r.k === "ru" ? 2 : 5]) < 15) || c.country_code === "TR" && (hit.some(r => r.k === "tr" && placeKeys(r).includes(placeKey(c.name))) || IST_ILCE.some(x => x.slice(0, 3).some(nm => placeKey(nm) === placeKey(c.name)) && kmBetween(+c.latitude, +c.longitude, x[3], x[4]) < 30));
    let add = [], bad = false;
    try {
      if (k === "kz") { const ids = new Set((await placesLoad()).kz.map(r => +r.x[0])), j = await fetchJSON(`${PT_API}/cities/?search=${encodeURIComponent(q)}`);
        add = (j.results || []).filter(c => !ids.has(+c.id) && !hit.some(r => r.kk === c.title)).slice(0, 10).map(c => btn(c.title, [c.district, c.region].filter(Boolean).join(", "), () => choose({ id: c.id, title: c.title, lat: c.lat, lng: c.lng, tz: c.timezone, src: "dumk" }))); }
    } catch (e) { bad = true; }
    if (!add.length && (k !== "kz" || !n)) try { add = (await om(q, k === "all" ? "" : k.toUpperCase())).filter(c => !near(c)).map(c => omBtn(c, k === "all")); bad = false; } catch (e) { bad = true; }
    if (!add.length && !n && !bad && k !== "all") try { add = (await om(q, "")).map(c => omBtn(c, true)); } catch (e) {}
    if (my !== turn) return;
    if (!n) res.replaceChildren(...(add.length ? add : [note(bad ? OFFLINE() : NONE())]));
    else if (add.length) rest.length ? rest.push(...add.map(b => () => b)) : res.append(...add);
  }
  inp.oninput = run;
  // Турция: 81 провинция (Diyanet), затем район; координаты для киблы — из Open-Meteo
  const trNorm = x => String(x).toLocaleLowerCase("tr").replace(/[ıi̇]/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  async function openProv(r, want) {
    const my = ++turn, pn = r.tr, back = () => h("button", { type: "button", class: "pt-back", html: icon("back") + `<b>${esc(L(r))}</b>`, "aria-label": LX("Назад к результатам", "Нәтижелерге қайту", "Sonuçlara dön"), onclick: run });
    clearTimeout(tmr);
    if (r.x[0] === 539) { // «весь город» и 39 районов по алфавиту языка сайта
      const mine = want && istBy(want), all = { ...istCity([r.kk, r.ru, r.tr, 41.0138, 28.9497]), sub: "", snm: null };
      return show([back, () => btn(cityT(all), LX("Весь город", "Бүкіл қала", "Şehrin geneli"), () => choose(all)),
        ...[...IST_ILCE].sort((a, b) => (b === mine) - (a === mine) || cityT(istCity(a)).localeCompare(cityT(istCity(b)), S.lang)).map(x => () => istBtn(x))]);
    }
    // центр провинции, затем её районы по алфавиту языка сайта; выбранный в поиске — первым
    const P = await placesLoad().catch(() => null); if (my !== turn) return;
    const ds = P ? P.il.filter(x => x.prov.x[0] === r.x[0]) : [], w = want ? placeKey(want) : "", main = x => x.tr === pn;
    if (!ds.length) return show([back, () => note(OFFLINE())]);
    show([back, ...ds.sort((a, b) => (placeKey(b.tr) === w) - (placeKey(a.tr) === w) || main(b) - main(a) || L(a).localeCompare(L(b), S.lang)).map(x => () => btn(L(x), main(x) ? LX("Центр провинции", "Провинция орталығы", "İl merkezi") : [S.lang === "tr" ? "" : x.tr, L(r)].filter(Boolean).join(" · "), () => choose(ilceCity(x))))]);
  }
  // автоопределение вне Казахстана: название места по координатам; в Турции — сразу район Diyanet с официальным расписанием
  const namedByCoords = async (lat, lng) => {
    const nearRu = await placeNearRu(lat, lng).catch(() => null);
    if (nearRu) return { ...placeCity(nearRu), lat: (+lat).toFixed(4), lng: (+lng).toFixed(4) };
    if (inKZ(lat, lng)) return null;
    let rg; try { rg = await fetchJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${S.lang === "tr" ? "tr" : S.lang === "kk" ? "kk" : "ru"}`); } catch (e) { return null; }
    if (!rg) return null;
    if (rg.countryCode === "TR") {
      try {
        const rt = await fetchJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=tr`);
        const P = await placesLoad(), pName = trNorm(String(rt.principalSubdivision || "").replace(/\s+(ili|province)$/i, ""));
        const pv = P.tr.find(r => trNorm(r.tr) === pName) || P.tr.find(r => pName && (pName.includes(trNorm(r.tr)) || trNorm(r.tr).includes(pName)));
        const names = [rt.locality, rt.city, ...((rt.localityInfo && rt.localityInfo.administrative) || []).map(x => x.name)].filter(Boolean), here = { lat: (+lat).toFixed(4), lng: (+lng).toFixed(4) };
        if (pv && pv.x[0] === 539) {
          const ist = IST_ILCE.find(x => names.some(n => placeKey(n) === placeKey(x[2]) || (x[2] === "Eyüpsultan" && placeKey(n) === "eup")));
          return { ...(ist ? istCity(ist) : { ...istCity([pv.kk, pv.ru, pv.tr, 41.0138, 28.9497]), sub: "", snm: null }), ...here };
        }
        // район по названию, а если названия нет в списке — ближайший в этой провинции
        const ds = pv ? P.il.filter(r => r.prov === pv) : [], far = r => kmBetween(lat, lng, r.x[4], r.x[5]);
        const d = ds.filter(r => r.tr !== pv.tr).find(r => names.some(n => trNorm(n) === trNorm(r.tr))) || ds.sort((a, b) => far(a) - far(b))[0];
        if (d) return { ...ilceCity(d), ...here };
      } catch (e) {}
    }
    const place = rg.city || rg.locality; if (!place) return null;
    let tzName = null; try { tzName = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    return { id: "geo", title: place, sub: rg.countryName || "", lat: (+lat).toFixed(4), lng: (+lng).toFixed(4), src: "calc", tzName };
  };
  const geoB = h("button", { class: "btn ghost", type: "button", html: icon("pin") + esc(LX("Определить автоматически", "Автоматты анықтау", "Otomatik belirle")) });
  geoB.onclick = async () => { geoB.disabled = true; try { const c = await locate().catch(() => locateGps()); lsSet("iqra.gps", { lat: +c.latitude, lng: +c.longitude, at: Date.now() }); const city = (await namedByCoords(c.latitude, c.longitude)) || await placeNamed(await cityByCoords(c.latitude, c.longitude)); choose(city);
      toast(LX(`Определено автоматически: ${cityT(city)}`, `Автоматты анықталды: ${cityT(city)}`, `Otomatik belirlendi: ${cityT(city)}`)); }
    catch (e) { toast(LX("Не удалось определить местоположение", "Орынды анықтау мүмкін болмады", "Konum belirlenemedi")); geoB.disabled = false; } };
  const x = h("button", { class: "iconbtn sh-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close") });
  const sheet = h("div", { class: "sheet pt-sheet", role: "dialog", "aria-modal": "true", "aria-label": LX("Выбор места", "Орынды таңдау", "Yer seçimi") },
    h("div", { class: "sh-h" }, h("h2", {}, LX("Где вы находитесь?", "Қай жердесіз?", "Neredesiniz?")), x), seg,
    h("label", { class: "sbox", html: icon("search") }, inp), geoB, res);
  sheet.addEventListener("scroll", more, { capture: true, passive: true });
  const bg = h("div", { class: "modal-bg sheet-bg" }, sheet);
  const onKey = e => { if (e.key === "Escape") close(); };
  function close() { bg.remove(); document.removeEventListener("keydown", onKey); CITY_SHEET_CLOSE = null; }
  CITY_SHEET_CLOSE = close;
  x.onclick = () => close(); bg.onclick = e => { if (e.target === bg) close(); };
  sheetSwipe(bg, sheet, close, () => matchMedia("(max-width:820px)").matches);
  document.addEventListener("keydown", onKey);
  document.body.append(bg); onRouteLeave(close); run(); routeDelay(() => inp.focus(), 50);
}
// дата по хиджре: число и год — из календаря Умм аль-Кура, названия месяцев — свои для каждого языка
const HIJRI_M = { ru: ["Мухаррама", "Сафара", "Раби аль-авваля", "Раби ас-сани", "Джумада аль-уля", "Джумада ас-сания", "Раджаба", "Шаабана", "Рамадана", "Шавваля", "Зуль-када", "Зуль-хиджа"],
  kk: ["Мұхаррам", "Сафар", "Рабиғул-әууәл", "Рабиғус-сәни", "Жұмадәл-үлә", "Жұмадәс-сәния", "Ражаб", "Шағбан", "Рамазан", "Шәууәл", "Зүлқағда", "Зүлхижжа"],
  tr: ["Muharrem", "Safer", "Rebîülevvel", "Rebîülâhir", "Cemâziyelevvel", "Cemâziyelâhir", "Recep", "Şâban", "Ramazan", "Şevval", "Zilkade", "Zilhicce"] };
function hijriStr(d) {
  try {
    const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
    if (!/islamic/.test(f.resolvedOptions().calendar)) return "";
    const p = f.formatToParts(d).reduce((o, x) => (o[x.type] = x.value, o), {});
    const m = HIJRI_M[S.lang] || HIJRI_M.ru, y = String(p.year).replace(/\D/g, "");
    return `${+p.day} ${m[+p.month - 1]} ${y} ${LX("г. х.", "ж. һ.", "")}`.trim();
  } catch (e) { return ""; }
}
/* ───── Рамадан: имсакия для выбранного города ───── */
// Intl.DateTimeFormat создаётся долго (календарь просит дату хиджры 800 раз подряд): держим готовый.
// Смещение часового пояса — в ключе: после переезда или перевода часов берётся новый
const DTF = new Map();
const dtf = (loc, opt, d) => { const k = loc + JSON.stringify(opt) + d.getTimezoneOffset(); let f = DTF.get(k); if (!f) DTF.set(k, f = new Intl.DateTimeFormat(loc, opt)); return f; };
const hijriParts = d => { try { const f = dtf("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }, d);
  if (!/islamic/.test(f.resolvedOptions().calendar)) return null; const p = f.formatToParts(d).reduce((o, x) => (o[x.type] = x.value, o), {}); return { d: +p.day, m: +p.month, y: +String(p.year).replace(/\D/g, "") }; } catch (e) { return null; } };
function ramadanDays() { // дни ближайшего (или текущего) Рамадана
  const d = new Date(); d.setHours(12, 0, 0, 0);
  const p0 = hijriParts(d); if (!p0) return [];
  if (p0.m === 9) d.setDate(d.getDate() - (p0.d - 1));
  else for (let i = 0; i < 400; i++) { d.setDate(d.getDate() + 1); const p = hijriParts(d); if (p && p.m === 9) break; }
  const out = []; for (let i = 0; i < 31; i++) { const x = new Date(d); x.setDate(d.getDate() + i); const p = hijriParts(x); if (!p || p.m !== 9) break; out.push([x, p]); }
  return out;
}
function ramadanShortcut() {
  return h("a", { class: "home-ramadan", href: "#/namaz/ramadan", "aria-label": LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi"), title: LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi") }, h("span", { "aria-hidden": "true", html: icon("calendar") }), h("small", {}, LX("Рамадан", "Рамазан", "Ramazan")));
}
function namazHeading(title, sub) {
  return h("header", { class: "phead namaz-heading" }, h("div", { class: "home-heading" }, h("h1", {}, title)), sub ? h("p", { class: "muted" }, sub) : null);
}
async function nzRamadan(v) {
  v.append(backHead("#/namaz", LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi"), LX("Время намазов, сухур и ифтар по дням", "Намаз уақыттары, сәресі мен ауызашар", "Gün gün namaz vakitleri, sahur ve iftar")));
  const c = S.city;
  const chooseCity = () => cityPicker(() => { if (v.isConnected) { v.replaceChildren(); nzRamadan(v); } });
  if (!c) { v.append(h("section", { class: "card stack ram-empty empty-pic" }, h("span", { class: "has-pic wide", "aria-hidden": "true", html: pic("ramadan-zastavka") }), h("h2", {}, LX("Рамадан в вашем городе", "Қалаңыздағы Рамазан", "Şehrinizde Ramazan")), h("button", { class: "btn", type: "button", onclick: chooseCity, html: icon("pin") + esc(LX("Выбрать город", "Қаланы таңдау", "Şehir seç")) }))); return; }
  const R = ramadanDays();
  if (!R.length) { v.append(h("p", { class: "muted" }, LX("Ваш браузер не знает исламский календарь.", "Браузеріңіз ислам күнтізбесін білмейді.", "Tarayıcınız Hicri takvimi desteklemiyor."))); return; }
  const loading = skRows(10); v.append(loading);
  // официальное расписание, если оно уже опубликовано на эти даты; иначе — расчёт
  let rows = null, calc = false;
  try { if (c.src === "dumk") rows = await dumkYear(c, R[0][0].getFullYear()); else if (c.src === "dy") rows = await dyRows(c, ymd(R[0][0])); } catch (e) {}
  if (!v.isConnected) return;
  const T0 = R.map(([d]) => { const r = rows && rows.find(x => x[0] === ymd(d)); if (r) { const o = {}; PT_KEYS.forEach((k, i) => o[k] = r[i + 1]); return o; }
    calc = true; if (c.src === "dy") try { return dyCalc(c, d, rows); } catch (e) {}
    if (!hasCityCoords(c)) return Object.fromEntries(PT_KEYS.map(k => [k, "—"])); return c.src === "dumk" ? calcTimes(d, +c.lat, +c.lng, cityOff(c, d), 15, 15) : calcTimes(d, +c.lat, +c.lng, cityOff(c, d)); });
  loading.remove();
  const td = ymd(new Date());
  // все времена намаза по дням; сухур (имсак) и ифтар (магриб) выделены
  const cols = [["fajr", LX("Сухур", "Сәресі", "İmsak"), "suh"], ["sunrise", LX("Восход", "Күн шығу", "Güneş")], ["dhuhr", LX("Зухр", "Бесін", "Öğle")], ["asr", LX("Аср", "Екінті", "İkindi")], ["maghrib", LX("Ифтар", "Ауызашар", "İftar"), "ift"], ["isha", LX("Иша", "Құптан", "Yatsı")]];
  const body = R.map(([d, p], i) => { const t = T0[i], q = p.d === 27;
    return `<tr class="${ymd(d) === td ? "now" : ""}${q ? " qadr" : ""}"><td class="rd"><b class="num">${p.d}</b><small>${esc(dayMon(d))}<br>${esc(wdShort(d))}</small></td>${cols.map(([k, , cl]) => `<td class="num${cl ? " " + cl : ""}">${esc(t[k] || "")}</td>`).join("")}</tr>`; }).join("");
  const year = R[0][1].y;
  v.append(h("div", { class: "ram-box" }, h("div", { class: "ram-h" }, h("span", { class: "ar", lang: "ar" }, "رَمَضَان"), h("div", {}, h("b", {}, `${LX("Рамадан", "Рамазан", "Ramazan")} ${year}`), h("small", { class: "muted" }, cityT(c))), h("button", { class: "pill ram-city", type: "button", onclick: chooseCity, html: icon("pin") + `<span class="rc-full">${esc(LX("Сменить город", "Қаланы ауыстыру", "Şehri değiştir"))}</span><span class="rc-short">${esc(LX("Город", "Қала", "Şehir"))}</span>` })),
    h("div", { class: "rk-wrap ram-wrap", html: `<table class="ram"><thead><tr><th>${esc(LX("День", "Күн", "Gün"))}</th>${cols.map(([, n, cl]) => `<th class="${cl || ""}">${esc(n)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>` })),
    h("p", { class: "ram-note" }, h("span", { "aria-hidden": "true", html: icon("bulb") }), h("span", {},
      (calc ? LX("Время предварительное — обновится, когда выйдет официальное расписание. ", "Уақыт алдын ала — ресми кесте шыққанда жаңарады. ", "Vakitler ön bilgidir — resmî takvim çıkınca güncellenir. ") : "") +
      LX("Сухур — до утреннего намаза, ифтар — в магриб. 27-я ночь — возможно, Ночь предопределения.", "Сәресі — таң намазына дейін, ауызашар — ақшамда. 27-түн — Қадір түні болуы мүмкін.", "Sahur imsaka kadar, iftar akşam vaktinde. 27. gece — Kadir gecesi olabilir."))));
  setTimeout(() => { const n = $(".ram tr.now"); if (n) n.scrollIntoView({ block: "center" }); }, 50);
}
/* ───── «Время намазов»: живое небо ─────
   Небо карточки, следующий намаз и «через N мин» идут по часам выбранного города и меняются сами, пока экран открыт. */
const PW_SKIES = ["fadzhr", "zuhr", "asr", "magrib", "isha"], pwPic = k => `img/namaz/nebo-${k}.webp`;
const isLateIsha = t => { const i = tMin(t.isha), m = tMin(t.maghrib); return i != null && m != null && i < m; }; // летом на севере иша наступает после полуночи
// чей сейчас час: до фаджра ночь, до восхода рассвет, до асра день, до магриба вечер, до иша закат; prevIsha — вчерашний иша, если он после полуночи
function pwSky(t, nm, prevIsha) {
  const late = isLateIsha(t), at = k => { const m = tMin(t[k]); return m == null ? null : k === "isha" && late ? m + 1440 : m; };
  if (prevIsha != null && nm < prevIsha) return "magrib";
  let sky = "isha";
  for (const [k, s] of [["fajr", "fadzhr"], ["sunrise", "zuhr"], ["dhuhr", "zuhr"], ["asr", "asr"], ["maghrib", "magrib"], ["isha", "isha"]]) { const m = at(k); if (m != null && m <= nm) sky = s; }
  return sky;
}
// всё, что показывает карточка в эту минуту; get — расписание на дату (внутри экрана помним уже загруженные дни)
async function pwState(c, get = timesFor) {
  const now = cityNow(c), nm = now.getHours() * 60 + now.getMinutes(), t = await get(c, now);
  const prev = isLateIsha(t) && nm < 240 ? tMin((await get(c, addDays(now, -1))).isha) : null;
  return { now, t, sky: pwSky(t, nm, prev), n: await nextPrayer(c, get).catch(() => null) };
}
// город не выбран: время примерно, по часовому поясу телефона — только чтобы небо было похоже на то, что за окном
function pwGuess() { const d = new Date(), z = -d.getTimezoneOffset() / 60; return pwSky(calcTimes(d, 45, z * 15, z), d.getHours() * 60 + d.getMinutes(), null); }
const pwWarm = async () => { const k = S.city ? (await pwState(S.city)).sky : pwGuess(); return picDecode(pwPic(k)); };
// без картинки (нет интернета) остаётся ровный градиент тех же цветов
const pwLayer = k => h("span", { class: "pw-sky", "data-sky": k }, h("img", { src: pwPic(k), alt: "", width: "1720", height: "801", decoding: "sync", onerror: e => e.target.remove() }));
// новое небо проявляется поверх прежнего, когда картинка уже готова; slow — плавно, иначе сразу
async function pwSetSky(card, k, slow) {
  if (card.dataset.want === k) return;
  card.dataset.want = k; await picDecode(pwPic(k));
  if (card.dataset.want !== k) return;
  const bg = card.querySelector(".pw-bg"), old = [...bg.children], el = pwLayer(k);
  if (slow && !matchMedia("(prefers-reduced-motion: reduce)").matches) { card.classList.add("pw-slow"); el.classList.add("in"); }
  bg.append(el); card.dataset.sky = k;
  setTimeout(() => { old.forEach(x => x.remove()); el.classList.remove("in"); card.classList.remove("pw-slow"); }, slow ? 2100 : 0);
}
function pwCard(c, st, pick) {
  const card = h("section", { class: "pw", "data-sky": st.sky, "data-want": st.sky },
    h("div", { class: "pw-top" }, h("span", { class: "pw-bg", "aria-hidden": "true" }, pwLayer(st.sky)),
      h("div", { class: "pw-h" }, h("div", {}, h("b", {}, cityT(c) + (cityS(c) ? ", " + cityS(c) : "")), h("small", { class: "pw-d" }), h("small", { class: "pw-hj" })),
        h("button", { class: "pill", type: "button", onclick: pick }, LX("Сменить", "Ауыстыру", "Değiştir"))),
      h("div", { class: "pw-now" }, h("small", {}, LX("Следующий намаз", "Келесі намаз", "Sonraki namaz")), h("b"), h("em", { class: "num" }))),
    h("ol", { class: "pw-list" }, PT_KEYS.map(k => h("li", { class: k === "sunrise" ? "sun" : "", "data-k": k }, h("span", {}, ptName(k)), h("b", { class: "num" })))));
  pwPaint(card, st); return card;
}
function pwPaint(card, { now, t, n }) {
  const put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const ds = dateLong(now, { weekday: "long", day: "numeric", month: "long" }); put(card.querySelector(".pw-d"), S.lang === "ru" ? capFirst(ds) : ds); put(card.querySelector(".pw-hj"), hijriStr(now));
  const box = card.querySelector(".pw-now"), left = n && n.left != null; box.hidden = !left;
  if (left) { const s = `${esc(ptName(n.k))} <span class="num">${esc(n.at)}</span>`, b = box.querySelector("b"); if (b.innerHTML !== s) b.innerHTML = s; put(box.querySelector("em"), (n.today ? "" : LX("завтра, ", "ертең, ", "yarın, ")) + fmtLeft(n.left)); }
  card.querySelectorAll(".pw-list li").forEach(li => { const k = li.dataset.k; put(li.querySelector("b"), t[k]); li.classList.toggle("next", !!(left && n.today && n.k === k)); });
}
// раз в минуту, ровно на смене минуты, и сразу, как только экран снова виден (телефон разблокировали, вкладку открыли)
function pwLive(alive, tick) {
  let tm = 0;
  const plan = () => { clearTimeout(tm); tm = setTimeout(() => run(true), 60000 - Date.now() % 60000 + 40); };
  const run = slow => { if (!alive()) return stop(); if (document.visibilityState !== "hidden") tick(slow).catch(() => {}); plan(); };
  const wake = () => { if (document.visibilityState !== "hidden") run(false); };
  function stop() { clearTimeout(tm); document.removeEventListener("visibilitychange", wake); removeEventListener("pageshow", wake); removeEventListener("focus", wake); }
  document.addEventListener("visibilitychange", wake); addEventListener("pageshow", wake); addEventListener("focus", wake);
  onRouteLeave(stop); plan(); return stop;
}
// следующее небо готовим заранее, остальные — потом, в свободное время (чтобы карточка жила и без интернета)
function pwAhead(sky) {
  const i = PW_SKIES.indexOf(sky), c = navigator.connection || {}, rest = [1, 2, 3, 4].map(k => pwPic(PW_SKIES[(i + k) % 5]));
  picDecode(pwPic(sky)).then(() => picDecode(rest[0])).then(() => { if (!c.saveData) setTimeout(() => rest.slice(1).reduce((p, u) => p.then(() => picDecode(u)), Promise.resolve()), 4000); });
}
async function nzTimes(v) {
  const ru = S.lang === "ru";
  v.append(backHead("#/namaz", LX("Время намазов", "Намаз уақыттары", "Namaz vakitleri"), hasCompass() ? LX("И направление киблы", "Және құбыла бағыты", "Ve kıble yönü") : null, ramadanShortcut()));
  const box = h("div", { class: "pt-wrap pw-wrap" });
  v.append(box);
  const pc = innerWidth >= 900; v.querySelector(".bhead .home-ramadan")?.remove();
  const ram = () => h("a", { class: "btn ghost", href: "#/namaz/ramadan", html: icon("moon") + esc(LX("Рамадан", "Рамазан", "Ramazan")) });
  let stop = null, turn = 0;
  const pick = () => cityPicker(draw), alive = card => () => card.isConnected;
  const draw = async () => {
    const my = ++turn, days = new Map(), get = (c, d) => { const k = ymd(d); if (!days.has(k)) days.set(k, timesFor(c, d)); return days.get(k); };
    const clear = () => { stop?.(); stop = null; box.querySelector(".qb")?.stopCompass(); box.classList.remove("pt-pc"); box.replaceChildren(); };
    if (!S.city) {
      clear();
      const sky = pwGuess();
      const card = h("section", { class: "pw pw-none", "data-sky": sky, "data-want": sky }, h("div", { class: "pw-top" }, h("span", { class: "pw-bg", "aria-hidden": "true" }, pwLayer(sky)), h("h2", {}, LX("Ваш город", "Қалаңыз", "Şehriniz")),
        h("button", { class: "btn", type: "button", onclick: pick, html: icon("pin") + esc(LX("Выбрать город", "Қаланы таңдау", "Şehir seç")) })));
      box.append(card, h("div", { class: "pw-act" }, ram())); pwAhead(sky);
      stop = pwLive(alive(card), async slow => pwSetSky(card, pwGuess(), slow));
      if (hasCompass()) box.append(qiblaCard(null, null)); // кибла работает и без города и без интернета — по GPS
      return;
    }
    const c = S.city;
    let st; try { st = await pwState(c, get); if (my !== turn) return; clear(); } catch (e) { if (my !== turn) return; clear(); box.append(h("div", { class: "box warn" }, hasCityCoords(c) ? LX("Не удалось загрузить расписание. Проверьте интернет.", "Кестені жүктеу мүмкін болмады.", "Vakitler yüklenemedi. İnterneti kontrol edin.") : LX("Расписание недоступно, координаты города не найдены. Выберите город заново.", "Кесте қолжетімсіз, қала координаттары табылмады. Қаланы қайта таңдаңыз.", "Vakitler alınamadı, şehrin koordinatları bulunamadı. Şehri yeniden seçin.")), h("button", { class: "btn ghost", onclick: () => cityPicker(draw) }, LX("Сменить город", "Қаланы ауыстыру", "Şehri değiştir"))); if (hasCompass()) box.append(qiblaCard(hasCityCoords(c) ? +c.lat : null, hasCityCoords(c) ? +c.lng : null)); return; }
    const { now, t } = st, day = ymd(now);
    const foreignTz = c.src === "calc" && c.tzName && Math.abs(cityOff(c, new Date()) + new Date().getTimezoneOffset() / 60) > 0.01;
    const card = pwCard(c, st, pick), src = h("p", { class: "muted small pw-src" }, (t.source === "dumk" ? (LX("Официальное расписание ДУМК (muftyat.kz).", "ҚМДБ ресми кестесі (muftyat.kz).", "DUMK'un resmî vakitleri (muftyat.kz)."))
        : t.source === "dy" ? (LX("Официальное расписание Diyanet (Турция). Фаджр — время имсака.", "Diyanet ресми кестесі (Түркия). Таң — имсак уақыты.", "Diyanet'in resmî vakitleri. Sabah — imsak vakti."))
        : c.src === "dy" ? dyCalcNote()
        : (LX(`Расчёт по солнцу: фаджр ${c.src === "dumk" ? 15 : 18}°, иша ${c.src === "dumk" ? 15 : 17}°, аср по ханафитскому мазхабу. Уточняйте у местной мечети.`, `Күн бойынша есеп: таң ${c.src === "dumk" ? 15 : 18}°, құптан ${c.src === "dumk" ? 15 : 17}°, екінті ханафи бойынша. Жергілікті мешіттен нақтылаңыз.`, `Güneşe göre hesap: sabah ${c.src === "dumk" ? 15 : 18}°, yatsı ${c.src === "dumk" ? 15 : 17}°, ikindi Hanefi'ye göre. Yerel camiye danışın.`)))
        + (foreignTz ? (LX(" Время указано местное для этого города.", " Уақыт осы қаланың жергілікті уақытымен.", " Saatler bu şehrin yerel saatidir.")) : ""));
    let warn = null;
    if (t.source === "calc" && c.src !== "calc" && navigator.onLine === false) warn = h("p", { class: "box tip" }, LX("Нет интернета — время рассчитано по солнцу прямо на телефоне. Когда появится связь, сайт снова покажет официальное расписание.", "Интернет жоқ — уақыт телефонның өзінде күн бойынша есептелді. Байланыс болғанда сайт қайтадан ресми кестені көрсетеді.", "İnternet yok — vakitler telefonda güneşe göre hesaplandı. Bağlantı gelince site yeniden resmî takvimi gösterecek."));
    else if (t.source === "calc" && c.src !== "calc") warn = h("p", { class: "box warn" }, LX("Официальное расписание недоступно. Показано расчётное время — уточните его у местной мечети.", "Ресми кесте қолжетімсіз. Есептелген уақыт көрсетілді — жергілікті мешіттен нақтылаңыз.", "Resmî vakitler alınamadı. Hesaplanan saatler gösteriliyor; yerel camiden teyit edin."));
    pwAhead(st.sky);
    stop = pwLive(alive(card), async slow => {
      const x = await pwState(c, get); if (my !== turn || !card.isConnected) return;
      if (pc && ymd(x.now) !== day) return draw(); // на компьютере рядом неделя вперёд: в полночь собираем заново
      pwPaint(card, x); if (x.sky !== card.dataset.want) { pwSetSky(card, x.sky, slow); pwAhead(x.sky); }
    });
    if (warn) { const back = () => { if (card.isConnected) draw(); }; addEventListener("online", back, { once: true }); onRouteLeave(() => removeEventListener("online", back)); }
    if (pc) { // компьютер: справа — неделя вперёд и Рамадан
      const wk = h("tbody");
      const week = h("section", { class: "pt-week" }, h("div", { class: "pt-wh" }, h("b", {}, LX("Следующие 7 дней", "Келесі 7 күн", "Sonraki 7 gün")),
        h("a", { class: "linkbtn", href: `#/calendar/table/${ymKey(now)}`, html: icon("calendar") + esc(LX("Таблица на месяц", "Айлық кесте", "Aylık tablo")) })),
        h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, LX("День", "Күн", "Gün")), h("th", {}, LX("Хиджра", "Һижри", "Hicrî")), PT_KEYS.filter(k => k !== "sunrise").map(k => h("th", {}, ptName(k))))), wk));
      for (let k = 1; k <= 7; k++) { const d = new Date(now); d.setDate(d.getDate() + k); const p = hijriParts(d);
        const tr = h("tr", { class: d.getDay() === 5 ? "fr" : "" }, h("td", {}, h("b", { class: "num" }, String(d.getDate())), " " + capFirst(wdShort(d))), h("td", { class: "pt-wh-h" }, p ? `${p.d} ${hMonthGen(p.m)}` : ""), PT_KEYS.filter(x => x !== "sunrise").map(() => h("td", { class: "num" }, "…")));
        wk.append(tr);
        timesFor(c, d).then(tt => { [...tr.children].slice(2).forEach((td, i) => td.textContent = tt[PT_KEYS.filter(x => x !== "sunrise")[i]] || "—"); }).catch(() => {}); }
      const R = ramadanDays(), ramBox = h("section", { class: "pt-ram" });
      const inRam = R.findIndex(([d]) => ymd(d) === ymd(now));
      if (R.length && inRam >= 0) ramBox.append(h("b", {}, LX(`Рамадан · ${inRam + 1}-й день`, `Рамазан · ${inRam + 1}-күн`, `Ramazan · ${inRam + 1}. gün`)), h("div", { class: "pt-ram-t" }, h("span", {}, h("small", {}, LX("Сухур до", "Сәресі", "İmsak")), h("b", { class: "num" }, t.fajr)), h("span", {}, h("small", {}, LX("Ифтар", "Ауызашар", "İftar")), h("b", { class: "num" }, t.maghrib))));
      else if (R.length) { const n = daysUntil(R[0][0]); ramBox.append(h("b", {}, LX(`Рамадан через ${n} ${plRu(n, "день", "дня", "дней")}`, `Рамазанға ${n} күн қалды`, `Ramazan'a ${n} gün`)), h("small", {}, LX(`с ${dateLong(R[0][0])} · сухур и ифтар по дням`, `Басталуы: ${dateLong(R[0][0])} · сәресі мен ауызашар`, `${dateLong(R[0][0])} itibarıyla · sahur ve iftar`))); }
      if (R.length) ramBox.append(h("a", { class: "btn ghost", href: "#/namaz/ramadan" }, LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi")));
      box.classList.add("pt-pc"); box.append(h("div", { class: "pt-l" }, card, warn, src), h("div", { class: "pt-r" }, week, R.length ? ramBox : null));
      return;
    }
    const act = h("div", { class: "pw-act" }, h("a", { class: "btn ghost", href: `#/calendar/table/${ymKey(now)}`, html: icon("calendar") + esc(LX("Таблица на месяц", "Айлық кесте", "Aylık tablo")) }), ram());
    box.append(...[card, warn, act, src, hasCompass() ? qiblaCard(hasCityCoords(c) ? +c.lat : null, hasCityCoords(c) ? +c.lng : null) : null].filter(Boolean));
  };
  // ждём недолго: расчётное время готово сразу, официальное — из памяти телефона; тогда карточка есть уже в первом кадре
  await Promise.race([draw(), new Promise(r => setTimeout(r, 600))]);
}
/* ───── напоминания без сервера: файл календаря (.ics) — телефон сам напомнит в нужное время ───── */
const icsEsc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const icsUTC = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsLocal = (y, m, d, hh, mm) => `${y}${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}T${String(hh).padStart(2, "0")}${String(mm).padStart(2, "0")}00`;
function icsDownload(fname, events) {
  const L2 = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Iqra//Quran//RU", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  const stamp = icsUTC(new Date());
  for (const e of events) {
    L2.push("BEGIN:VEVENT", `UID:${e.uid}@iqra`, `DTSTAMP:${stamp}`, e.utc ? `DTSTART:${icsUTC(e.start)}` : `DTSTART:${e.local}`, `DURATION:PT${e.dur || 10}M`,
      `SUMMARY:${icsEsc(e.title)}`, `DESCRIPTION:${icsEsc(e.desc || "")}`, "URL:https://quraniqra.com/");
    if (e.rrule) L2.push(`RRULE:${e.rrule}`);
    L2.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(e.title)}`, `TRIGGER:-PT${e.before || 0}M`, "END:VALARM", "END:VEVENT");
  }
  L2.push("END:VCALENDAR");
  const blob = new Blob([L2.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const a = h("a", { href: URL.createObjectURL(blob), download: fname }); document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function lessonICS(hhmm) {
  const ru = S.lang === "ru", [hh, mm] = hhmm.split(":").map(Number), d = new Date(); d.setDate(d.getDate() + (d.getHours() * 60 + d.getMinutes() >= hh * 60 + mm ? 1 : 0));
  icsDownload("iqra-urok.ics", [{ uid: "daily-lesson", local: icsLocal(d.getFullYear(), d.getMonth() + 1, d.getDate(), hh, mm), rrule: "FREQ=DAILY",
    title: LX("Iqra: урок чтения Корана", "Iqra: Құран оқу сабағы", "Iqra: Kur'an okuma dersi"), desc: LX("10 минут в день — и серия не прервётся.", "Күніне 10 минут — сериясы үзілмейді.", "Günde 10 dakika — seri bozulmasın."), dur: 15 }]);
}
function remindCard() {
  const ru = S.lang === "ru";
  const how = h("p", { class: "muted small" }, LX("Скачается файл календаря. На iPhone нажмите «Добавить все», на Android откройте файл в Google Календаре. Напоминания сработают, даже если сайт закрыт.", "Күнтізбе файлы жүктеледі. iPhone-да «Барлығын қосу» басыңыз, Android-та файлды Google Күнтізбесінде ашыңыз. Сайт жабық болса да еске салады.", "Bir takvim dosyası inecek. iPhone'da «Tümünü ekle»ye dokunun, Android'de dosyayı Google Takvim'de açın. Site kapalı olsa da hatırlatır."));
  const t = h("input", { type: "time", value: S.remT || "20:00", "aria-label": LX("Время напоминания", "Еске салу уақыты", "Hatırlatma saati") });
  t.onchange = () => { S.remT = t.value; save(); };
  const b = h("button", { class: "btn", type: "button", html: icon("bell") + esc(LX("Добавить в календарь", "Күнтізбеге қосу", "Takvime ekle")) });
  b.onclick = () => lessonICS(t.value || "20:00");
  return h("section", { class: "card stack rem" }, h("h2", {}, LX("Напоминание об уроке", "Сабақ туралы еске салу", "Ders hatırlatması")),
    h("div", { class: "setrow" }, h("span", {}, LX("Каждый день в", "Күн сайын сағат", "Her gün saat")), t), b, how);
}

// Absolute north only: relative gyroscope angles cannot locate Mecca.
const compassAngle = value => ((value % 360) + 360) % 360;
const compassDelta = (from, to) => ((to - from + 540) % 360) - 180;
function compassHeading(event, screenAngle = 0) {
  const finite = value => typeof value === "number" && Number.isFinite(value);
  if (finite(event.webkitCompassHeading)) {
    if (finite(event.webkitCompassAccuracy) && event.webkitCompassAccuracy < 0) return null;
    return compassAngle(event.webkitCompassHeading + screenAngle);
  }
  if (!(event.absolute === true || event.type === "deviceorientationabsolute") || !finite(event.alpha)) return null;
  // Project the screen's top edge onto the horizontal plane (Z-X-Y rotation).
  const r = Math.PI / 180, a = event.alpha * r, b = (finite(event.beta) ? event.beta : 0) * r, g = (finite(event.gamma) ? event.gamma : 0) * r, t = screenAngle * r;
  const x = (Math.cos(a) * Math.cos(g) - Math.sin(a) * Math.sin(b) * Math.sin(g)) * Math.sin(t) - Math.cos(b) * Math.sin(a) * Math.cos(t);
  const y = (Math.sin(a) * Math.cos(g) + Math.cos(a) * Math.sin(b) * Math.sin(g)) * Math.sin(t) + Math.cos(a) * Math.cos(b) * Math.cos(t);
  return Math.hypot(x, y) < 0.1 ? null : compassAngle(Math.atan2(x, y) / r);
}
function compassTracker({ onHeading, onState, target = window, orientation = window.screen?.orientation, Device = window.DeviceOrientationEvent, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let active = false, disposed = false, timer = null, last = null, unwrapped = null;
  const screenAngle = () => Number(orientation?.angle ?? target.orientation) || 0;
  let sawAbs = false;
  const report = event => {
    if (!active) return;
    if (event.type === "deviceorientationabsolute") sawAbs = true; else if (sawAbs) return;
    const heading = compassHeading(event, screenAngle());
    if (heading === null) {
      if (event.webkitCompassAccuracy < 0) onState("calibrate");
      return;
    }
    last = event;
    unwrapped = unwrapped === null ? heading : unwrapped + compassDelta(compassAngle(unwrapped), heading);
    onHeading(unwrapped, event);
    onState(event.webkitCompassAccuracy > 20 ? "calibrate" : "active");
    clearTimer(timer);
    timer = setTimer(() => { if (active) onState("stale"); }, 5000);
  };
  const rotate = () => { if (last) report(last); };
  const stop = () => {
    active = false; last = null; unwrapped = null; clearTimer(timer);
    target.removeEventListener("deviceorientationabsolute", report);
    target.removeEventListener("deviceorientation", report);
    target.removeEventListener("orientationchange", rotate);
    orientation?.removeEventListener("change", rotate);
  };
  return {
    needsPermission: typeof Device?.requestPermission === "function",
    async start() {
      if (disposed) return;
      stop();
      if (!Device) { onState("unsupported"); return; }
      onState("waiting");
      try {
        if (typeof Device.requestPermission === "function" && await Device.requestPermission(true) !== "granted") { if (!disposed) onState("denied"); return; }
        if (disposed) return;
        active = true;
        target.addEventListener("deviceorientationabsolute", report);
        target.addEventListener("deviceorientation", report);
        target.addEventListener("orientationchange", rotate);
        orientation?.addEventListener("change", rotate);
        timer = setTimer(() => { if (active) { stop(); onState("unavailable"); } }, 7000);
      } catch (error) { stop(); if (!disposed) onState("denied"); }
    },
    dispose() { disposed = true; stop(); }
  };
}
// кибла считается от того места, где телефон сейчас (GPS), а не от выбранного для расписания города
const gpsRecent = () => { const g = lsGet("iqra.gps"); return g && Date.now() - g.at < 6 * 3600e3 ? g : null; };
function qiblaCard(lat, lng) {
  const g0 = gpsRecent(); if (g0) { lat = g0.lat; lng = g0.lng; }
  let known = lat != null && lng != null, q = known ? qiblaDeg(lat, lng) : 0, precise = !!g0 || S.city?.id === "geo";
  let latestHeading = null, disposed = false, compassState = "idle";
  // стрелка догоняет датчик плавно, 60 кадров/с: без рывков от частых событий и шума магнитометра
  let targetRot = 0, shownRot = null, raf = 0;
  const tick = () => {
    raf = 0; if (disposed || shownRot === null) return;
    const d = targetRot - shownRot;
    shownRot = Math.abs(d) < 0.05 ? targetRot : shownRot + d * 0.22;
    rot.style.transform = `rotate(${shownRot.toFixed(2)}deg)`;
    if (shownRot !== targetRot) raf = requestAnimationFrame(tick);
  };
  const dial = h("div", { class: "qb-dial", html:
    `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="2"/>` +
    [0, 90, 180, 270].map((a, i) => `<text x="${100 + 78 * Math.sin(a * Math.PI / 180)}" y="${104 - 78 * Math.cos(a * Math.PI / 180)}" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor" opacity="${i ? .45 : .9}">${LX(["С", "В", "Ю", "З"], ["С", "Ш", "О", "Б"], ["K", "D", "G", "B"])[i]}</text>`).join("") +
    Array.from({ length: 72 }, (_, i) => { const a = i * 5 * Math.PI / 180, r1 = i % 6 ? 88 : 84; return `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + 92 * Math.sin(a)}" y2="${100 - 92 * Math.cos(a)}" stroke="currentColor" stroke-opacity=".25"/>`; }).join("") +
    `<g class="qb-needle" transform="rotate(${q.toFixed(1)} 100 100)"><path d="M100 26 L109 100 L100 92 L91 100 Z" fill="var(--primary)"/><rect x="92" y="14" width="16" height="16" rx="3" fill="var(--ink)"/><image href="img/ui/kibla-kaaba.webp" x="88" y="10" width="24" height="24"/></g><circle cx="100" cy="100" r="5" fill="var(--primary)"/></svg>` });
  const rot = h("div", { class: "qb-rot" }, h("img", { class: "qb-ring", src: "img/ui/kibla-kolco.webp", alt: "", draggable: "false", "aria-hidden": "true" }), dial);
  const bearing = h("p", { class: "muted small qb-bearing" });
  const updateBearing = () => {
    dial.classList.toggle("qb-unknown", !known);
    if (!known) { bearing.textContent = LX("Определяем ваше место по GPS… Интернет не нужен — на открытом месте это занимает до минуты.", "GPS арқылы орныңызды анықтаудамыз… Интернет қажет емес — ашық жерде бір минутқа дейін.", "GPS ile konumunuz belirleniyor… İnternet gerekmez; açık alanda bir dakikayı bulabilir."); return; }
    bearing.innerHTML = `<b class="num">${Math.round(q)}°</b> ${esc(LX("от севера", "солтүстіктен", "kuzeyden"))}`;
    dial.querySelector(".qb-needle").setAttribute("transform", `rotate(${q.toFixed(1)} 100 100)`);
  };
  const st = h("p", { class: "muted small qb-status", role: "status", "aria-live": "polite" });
  const b = h("button", { class: "btn", type: "button", html: icon("compass") + esc(LX("Включить компас", "Компасты қосу", "Pusulayı aç")) });
  const showState = state => {
    compassState = state;
    const messages = {
      idle: ["", "", ""],
      waiting: ["", "", ""],
      active: ["Повернитесь, чтобы стрелка смотрела вверх", "Тіл жоғары қарайтындай бұрылыңыз", "Ok yukarıyı gösterene kadar dönün"],
      calibrate: ["Низкая точность компаса. Отойдите от металла и проведите телефоном восьмёрку.", "Компас дәлдігі төмен. Металдан алыстап, телефонмен сегіздік сызыңыз.", "Pusula doğruluğu düşük. Metalden uzaklaşıp telefonla sekiz çizin."],
      stale: ["Датчик перестал передавать направление. Поверните телефон или включите компас снова.", "Датчик бағытты жібермей тұр. Телефонды бұрыңыз не компасты қайта қосыңыз.", "Sensörden yön gelmiyor. Telefonu çevirin veya pusulayı yeniden açın."],
      denied: ["Доступ к компасу не разрешён. Разрешите движение и ориентацию в настройках браузера и попробуйте снова.", "Компасқа рұқсат жоқ. Браузерде қозғалыс пен бағдарға рұқсат беріп, қайталаңыз.", "Pusula izni verilmedi. Tarayıcıda hareket ve yön iznini açıp tekrar deneyin."],
      unsupported: ["Браузер не поддерживает компас. Показано направление от севера; используйте обычный компас.", "Браузер компасты қолдамайды. Солтүстіктен бағыт көрсетілді; кәдімгі компас қолданыңыз.", "Tarayıcı pusulayı desteklemiyor. Kuzeye göre yön gösteriliyor; normal bir pusula kullanın."],
      unavailable: ["Телефон не передаёт абсолютное направление. Проверьте разрешение на датчики или откройте сайт в Safari/Chrome на телефоне.", "Телефон нақты бағытты жібермейді. Датчик рұқсатын тексеріңіз не телефондағы Safari/Chrome-да ашыңыз.", "Telefondan mutlak yön alınamıyor. Sensör iznini kontrol edin veya telefonda Safari/Chrome ile açın."]
    };
    st.textContent = L({ ru: messages[state][0], kk: messages[state][1], tr: messages[state][2] });
    b.hidden = state === "active" || state === "calibrate" || state === "waiting";
    b.disabled = state === "unsupported";
    if (state !== "active") rot.classList.remove("ok");
  };
  const tracker = compassTracker({ onHeading: (heading, event) => {
    if (!rot.isConnected) { tracker.dispose(); return; }
    latestHeading = compassAngle(heading);
    targetRot = -heading; if (shownRot === null) shownRot = targetRot;
    if (!raf) raf = requestAnimationFrame(tick);
    const flat = (event.beta == null || Math.abs(event.beta) < 40) && (event.gamma == null || Math.abs(event.gamma) < 40);
    rot.classList.toggle("ok", known && flat && !(event.webkitCompassAccuracy > 20) && Math.abs(compassDelta(latestHeading, q)) < 5);
  }, onState: state => { if (!disposed && state !== compassState) showState(state); } });
  const useGps = c => { if (disposed) return; lsSet("iqra.gps", { lat: +c.latitude, lng: +c.longitude, at: Date.now() });
    q = qiblaDeg(+c.latitude, +c.longitude); precise = true; known = true; updateBearing(); };
  const askGps = () => locateGps().then(useGps).catch(() => { if (!known && !disposed) bearing.textContent = LX("Не удалось получить GPS. Разрешите геолокацию и выйдите на открытое место.", "GPS алынбады. Геолокацияға рұқсат беріп, ашық жерге шығыңыз.", "GPS alınamadı. Konum iznini verin ve açık alana çıkın."); });
  b.onclick = () => { tracker.start(); askGps(); };
  try { if (!known) askGps(); else navigator.permissions?.query({ name: "geolocation" }).then(p => { if (p.state === "granted") askGps(); }).catch(() => {}); } catch (e) {}
  const card = h("section", { class: "card qb" }, h("h2", {}, LX("Кибла", "Құбыла", "Kıble")), rot, bearing, st, b);
  card.stopCompass = () => { disposed = true; tracker.dispose(); if (raf) cancelAnimationFrame(raf); };
  onRouteLeave(card.stopCompass);
  updateBearing(); showState("idle");
  if (!tracker.needsPermission) routeDelay(() => { if (!disposed && card.isConnected) tracker.start(); }, 0);
  return card;
}

/* ═════════════ справочник ═════════════ */
let TJ = null;
const loadTJ = () => TJ || (TJ = fetchJSON("data/tajweed.json").catch(e => { TJ = null; throw e; }));
function rexEl(items) {
  const g = h("div", { class: "rex" });
  for (const it of items) {
    const [s, a] = it.src.split(":").map(Number);
    const row = h("div", { class: "rex-i" });
    const pb = h("button", { class: "pa", html: icon("play"), title: T("play") });
    pb.onclick = () => playURL(ayahURL(s, a), row);
    row.append(h("div", { class: "ar rex-a", html: spansHTML(it.sp) }), h("span", { class: "pill" }, `${L(suraBy(s).name)} ${it.src}`), pb);
    g.append(row);
  }
  return g;
}
async function pageTajweed(v) {
  const d = await loadTJ();
  const ru = S.lang === "ru";
  v.append(h("div", { class: "read stack tj-intro" },
    h("div", { class: "box rule" }, h("h4", { html: icon("bulb") + `<span>${LX("Что такое таджвид?", "Тәжуид деген не?", "Tecvid nedir?")}</span>` }), mdEl(d.intro.what)),
    h("div", { class: "box kz" }, h("h4", { html: icon("repeat") + `<span>${LX("Как считать харакаты (счёты)", "Харакатты қалай санаймыз", "Hareke nasıl sayılır")}</span>` }), mdEl(d.intro.count)),
    h("p", { class: "muted small" }, L(d.intro.colors))));
  for (const G of d.groups) {
    const sec = h("section", { class: "section read" }, h("h2", {}, L(G.t)), h("p", { class: "muted", style: "margin:6px 0 12px" }, L(G.d)));
    const list = h("div", { class: "tj-list" });
    G.rules.forEach(k => {
      const r = d.rules[k], c = CORE.rules[k];
      list.append(h("a", { class: "tj-card", href: `#/ref/rule/${k}`, style: `--rc:${RC(k)}`, html:
        `<span class="tj-sw"></span><div class="tj-tx"><b>${esc(L(c.name))}</b><small>${esc(L(r.remember))}</small></div><span class="ar tj-arname">${r.ar}</span><span class="go">${icon("arrow")}</span>` }));
    });
    sec.append(list); v.append(sec);
  }
}
async function pageRule(v, k) {
  const d = await loadTJ();
  const r = d.rules[k], c = CORE.rules[k];
  if (!r) return notFound(v);
  const ru = S.lang === "ru";
  const keys = Object.keys(d.rules), i = keys.indexOf(k);
  const wrap = h("article", { class: "read stack rule-page", style: `--rc:${RC(k)}` });
  wrap.append(h("div", { class: "crumbs", html: `<a href="#/ref/tajweed">${esc(T("tajweed"))}</a><span>·</span><span>${esc(L(c.name))}</span>` }),
    h("header", { class: "rule-h" }, h("span", { class: "rule-sw" }), h("div", {}, h("h1", {}, L(r.tr)), h("p", { class: "ar rule-ar", lang: "ar" }, r.ar))),
    h("div", { class: "box rule" }, h("h4", { html: icon("bulb") + `<span>${LX("Простыми словами", "Қарапайым тілмен", "Basitçe")}</span>` }), mdEl(r.simple)),
    h("div", { class: "rule-when" }, h("h3", {}, LX("Когда?", "Қашан?", "Ne zaman?")), mdEl(r.when),
      h("div", { class: "rule-letters", lang: "ar", style: `--n:${(k => k === 6 ? 6 : Math.min(k, 5))(r.letters.split(" ").length)}` }, r.letters.split(" ").map(x => h("span", {}, x)))),
    h("div", {}, h("h3", { style: "margin-bottom:8px" }, LX("Как читать — шаг за шагом", "Қалай оқимыз — қадам бойынша", "Nasıl okunur — adım adım")),
      h("ol", { class: "rule-steps" }, r.how.map(x => h("li", {}, h("div", { html: mdInline(x) }))))),
    h("div", { class: "box kz" }, h("h4", { html: icon("bridge") + `<span>${LX("Представьте…", "Елестетіп көріңіз…", "Düşünün…")}</span>` }), mdEl(r.image)));
  if (r.note) wrap.append(h("div", { class: "box tip" }, h("h4", { html: icon("rule") + `<span>${LX("Важно", "Маңызды", "Önemli")}</span>` }), mdEl(r.note)));
  if (r.examples && r.examples.length) wrap.append(h("h3", {}, LX("Послушайте примеры из Корана", "Құраннан мысалдарды тыңдаңыз", "Kur'an'dan örnekler dinleyin")),
    h("p", { class: "muted small" }, LX("Цветом выделено место, где действует правило. Нажмите ▶ и повторите за чтецом.", "Ереже орны түспен белгіленген. ▶ басып, қаридан кейін қайталаңыз.", "Kuralın geçtiği yer renkle işaretli. ▶'ye dokunun ve kurradan sonra tekrar edin.")), rexEl(r.examples));
  wrap.append(h("div", { class: "box warn" }, h("h4", { html: icon("alert") + `<span>${LX("Частая ошибка", "Жиі кездесетін қате", "Sık yapılan hata")}</span>` }), mdEl(r.mistake)),
    h("div", { class: "remember" }, h("span", {}, LX("Запомните", "Есте сақтаңыз", "Unutmayın")), h("b", { html: mdInline(r.remember) })));
  const pv = keys[i - 1], nx = keys[i + 1];
  wrap.append(h("div", { class: "lnav" },
    pv ? h("a", { class: "btn ghost", href: `#/ref/rule/${pv}`, html: icon("back") + esc(L(CORE.rules[pv].name)) }) : h("span"),
    nx ? h("a", { class: "btn ghost", href: `#/ref/rule/${nx}`, html: esc(L(CORE.rules[nx].name)) + icon("arrow") }) : h("span")));
  v.append(wrap);
}
async function pageRef(v, sec, arg) {
  if (sec === "letter" && arg) return pageLetter(v, arg);
  if (sec === "rule" && arg) return pageRule(v, arg);
  sec = sec || "alphabet";
  const tabs = h("div", { class: "tabs" }, [["alphabet", LX("Буквы", "Әріптер", "Harfler")], ["tajweed", LX("Правила чтения", "Оқу ережелері", "Okuma kuralları")], ["makhraj", LX("Как произносить", "Қалай айту", "Nasıl söylenir")]].map(([k, label]) =>
    h("a", { class: "tog", href: `#/ref/${k}`, "aria-pressed": String(sec === k), style: "display:inline-flex;align-items:center;text-decoration:none" }, label)));
  v.append(pageHead(LX("Буквы и правила", "Әріптер мен ережелер", "Harfler ve kurallar"), LX("Выберите, что хотите посмотреть.", "Не көргіңіз келетінін таңдаңыз.", "Neye bakmak istediğinizi seçin."), learnTabs("ref")), tabs);
  if (sec === "alphabet") {
    const g = h("div", { class: "agrid" });
    CORE.letters.forEach(x => { const [nm] = nameParts(L(x.name)); g.append(h("a", { class: "alt", href: `#/ref/letter/${encodeURIComponent(x.ar)}`, html: `<span class="g" lang="ar">${x.ar}</span><span class="n">${esc(nm)}</span><span class="s">${esc(L(x.sound))}</span>` })); });
    v.append(h("p", { class: "muted small", style: "margin-bottom:12px" }, LX("Нажмите на букву, чтобы послушать её и посмотреть, как она пишется и произносится.", "Әріпті басыңыз: тыңдап, қалай жазылып, айтылатынын көріңіз.", "Harfe dokunun: dinleyin, nasıl yazılıp söylendiğine bakın.")), g);
  } else if (sec === "tajweed") {
    await pageTajweed(v);
  } else if (sec === "makhraj") {
    v.append(makhrajEl([]));
  }
}
function pageLetter(v, ar) {
  const Lt = letterBy(ar);
  if (!Lt) return notFound(v);
  const lesson = Object.entries({ 3: "ب", 4: "م", 5: "وف", 7: "ت", 8: "د", 9: "ط", 11: "ث", 12: "ذ", 13: "ظ", 15: "س", 16: "ز", 17: "ص", 19: "ج", 20: "ش", 21: "ي", 23: "قك", 24: "ض", 25: "لن", 26: "ر", 28: "ءه", 29: "عح", 30: "غخا" }).find(([, s]) => s.includes(ar));
  const wrap = h("div", { class: "read stack" });
  wrap.append(h("div", { class: "crumbs", html: `<a href="#/ref/alphabet">${esc(T("alphabet"))}</a><span>·</span><span>${esc(nameParts(L(Lt.name))[0])}</span>` }),
    letterCard(Lt), sayBtns(Lt, true), h("p", { class: "muted small" }, T("ttsNote")), formsEl(Lt), makhrajEl([Lt.mk]),
    h("div", { class: "box kz" }, h("h4", { html: icon("bridge") + esc(LX("Сравнение", "Салыстыру", "Karşılaştırma")) }), mdEl(Lt.cmp)),
    h("div", { class: "box warn" }, h("h4", { html: icon("alert") + esc(LX("Частая ошибка", "Жиі қате", "Sık yapılan hata")) }), mdEl({ kk: Lt.err.kk + "\n\n" + Lt.fix.kk, ru: Lt.err.ru + "\n\n" + Lt.fix.ru, tr: (Lt.err.tr || Lt.err.ru) + "\n\n" + (Lt.fix.tr || Lt.fix.ru) })),
    h("h3", {}, T("examples")), wordsEl(Lt.words), traceEl(Lt.forms[0], "ref" + ar, null));
  if (lesson) wrap.append(h("a", { class: "btn ghost", href: `#/lesson/${lesson[0]}`, html: esc(T("openLesson")) + icon("arrow") }));
  const i = CORE.letters.indexOf(Lt);
  wrap.append(h("div", { class: "lnav" },
    CORE.letters[i - 1] ? h("a", { class: "btn ghost", href: `#/ref/letter/${encodeURIComponent(CORE.letters[i - 1].ar)}`, html: icon("back") + `<span class="ar" style="font-size:22px">${CORE.letters[i - 1].ar}</span>` }) : h("span"),
    CORE.letters[i + 1] ? h("a", { class: "btn ghost", href: `#/ref/letter/${encodeURIComponent(CORE.letters[i + 1].ar)}`, html: `<span class="ar" style="font-size:22px">${CORE.letters[i + 1].ar}</span>` + icon("arrow") }) : h("span")));
  v.append(wrap);
}

/* ═════════════ тренажёры ═════════════ */
const HARAKAT = [["َ", "а"], ["ِ", "и"], ["ُ", "у"], ["ْ", ""]];
const consonants = () => CORE.letters.filter(x => !"اءوي".includes(x.ar));
// подсказка к вопросу — кусочек теории из уроков (на экзамене их ограниченное число)
const FORM_N = [["бөлек", "отдельно", "ayrı"], ["басында", "в начале", "başta"], ["ортасында", "в середине", "ortada"], ["соңында", "в конце", "sonda"]];
const HAMZA_N = [["жеке", "отдельно", "ayrı"], ["әлиф үстінде", "на алифе", "elif üstünde"], ["уау үстінде", "на ваве", "vav üstünde"], ["йә үстінде", "на йа", "ye üstünde"]];
const hintForms = x => { const N = x.ar === "ء" ? HAMZA_N : FORM_N; return `<div class="hint-forms">${x.forms.map((f, i) => `<span><b class="ar" lang="ar">${esc(f)}</b><small>${esc(L({ kk: N[i][0], ru: N[i][1], tr: N[i][2] }))}</small></span>`).join("")}</div>`; };
const hintLetter = x => `<p><b class="ar" lang="ar">${x.ar}</b> — «${esc(TRL(x.name))}», ${esc(LX("звук", "дыбысы", "ses"))} [${esc(TRL(x.sound))}]</p>`;
const padLetters = (x, have) => { const o = [...new Set(have)].filter(y => y !== x).slice(0, 3); for (const y of shuffle(CORE.letters)) { if (o.length >= 3) break; if (y !== x && !o.includes(y)) o.push(y); } return o; };
const TRAINERS = [
  { id: "letters", ic: "ب", t: ["Әріпті тану", "Узнавание букв", "Harf tanıma"], d: ["Әріптің формасы — атын табыңыз", "Форма буквы — найдите название", "Harfin şekli — adını bulun"],
    make() { const x = pick(CORE.letters); const o = shuffle([x, ...padLetters(x, [])]);
      return { kind: "mcq", q: { kk: "Бұл қай әріп?", ru: "Что это за буква?", tr: "Bu hangi harf?" }, prompt: pick(x.forms), options: o.map(y => ({ t: TRL(y.name) })), answer: o.indexOf(x),
        hint: `<p>${esc(LX("Одна буква в слове пишется по-разному. Формы этих букв:", "Бір әріп сөзде әртүрлі жазылады. Мына әріптердің формалары:", "Bir harf kelimede farklı yazılır. Bu harflerin şekilleri:"))}</p>` + o.map(y => `<div class="hint-row"><b>${esc(TRL(y.name))}</b>${hintForms(y)}</div>`).join("") }; } },
  { id: "lookalike", ic: "ث", t: ["Ұқсас әріптер", "Похожие буквы", "Benzer harfler"], d: ["Нүктесі мен пішіні ұқсас әріптерді ажыратыңыз", "Различайте буквы с похожими точками и формой", "Noktası ve şekli benzer harfleri ayırt edin"],
    make() { const x = pick(CORE.letters.filter(y => y.look)); const o = shuffle([x, ...padLetters(x, x.look.split("").map(letterBy).filter(Boolean))]);
      return { kind: "mcq", q: { kk: `«${x.name.kk}» қайсысы?`, ru: `Где «${x.name.ru}»?`, tr: `«${cyrTr(x.name.ru)}» hangisi?` }, options: o.map(y => ({ ar: y.ar })), answer: o.indexOf(x),
        hint: `<p>${esc(LX("Похожие буквы различаются точками: их числом и местом — сверху или снизу.", "Ұқсас әріптер нүктелерімен ажыратылады: саны мен орны — үстінде не астында.", "Benzer harfler noktalarıyla ayrılır: sayısı ve yeri — üstte ya da altta."))}</p>` + o.map(hintLetter).join("") }; } },
  { id: "forms", ic: "ـبـ", t: ["Әріп формалары", "Формы букв", "Harf şekilleri"], d: ["Сөз басы, ортасы, соңы — дұрыс форманы табыңыз", "Начало, середина, конец — найдите нужную форму", "Baş, orta, son — doğru şekli bulun"],
    make() { const x = pick(CORE.letters.filter(y => y.joins)); const pi = 1 + Math.floor(Math.random() * 3);
      let o = [...new Set(x.forms)]; for (const y of shuffle(CORE.letters.filter(z => z.joins && z !== x))) { if (o.length >= 4) break; const f = y.forms[pi]; if (!o.includes(f)) o.push(f); } o = shuffle(o.slice(0, 4));
      return { kind: "mcq", q: { kk: `⟦${x.ar}⟧ — сөз ${FORM_N[pi][0]}ғы формасы?`, ru: `⟦${x.ar}⟧ — форма ${FORM_N[pi][1]} слова?`, tr: `⟦${x.ar}⟧ — kelime ${["", "başındaki", "ortasındaki", "sonundaki"][pi]} şekli?` }, options: o.map(y => ({ ar: y })), answer: o.indexOf(x.forms[pi]),
        hint: `<p>${esc(LX("Буква соединяется с соседями, поэтому у неё до четырёх форм:", "Әріп көршілерімен жалғанады, сондықтан оның төрт формасы бар:", "Harf komşularına bağlanır, bu yüzden dört şekli vardır:"))}</p>` + hintForms(x) }; } },
  { id: "harakat", ic: "بَ", t: ["Буын оқу", "Чтение слогов", "Hece okuma"], d: ["Харакатты буынды оқып, дұрыс оқылуын табыңыз", "Прочитайте слог с огласовкой и выберите чтение", "Harekeli heceyi okuyup doğru okunuşu seçin"],
    make() { const x = pick(consonants()); const snd = TRL(x.sound).split(" ")[0]; const hk = pick(HARAKAT.slice(0, 3)); const V = LX(["а", "и", "у"], ["а", "и", "у"], ["a", "i", "u"]);
      const opts = shuffle(V.map(v => snd + v).concat([snd]));
      return { kind: "mcq", q: { kk: "Қалай оқылады?", ru: "Как читается?", tr: "Nasıl okunur?" }, prompt: x.ar + hk[0], options: opts.map(o => ({ t: o })), answer: opts.indexOf(snd + V[HARAKAT.indexOf(hk)]),
        hint: `<div class="hint-hk">${[["َ", LX("фатха", "фатха", "üstün"), V[0]], ["ِ", LX("кясра", "кәсра", "esre"), V[1]], ["ُ", LX("дамма", "дамма", "ötre"), V[2]], ["ْ", LX("сукун", "сукун", "cezm"), "—"]].map(([m, n, v]) => `<span><b class="ar" lang="ar">ـ${m}</b><small>${esc(n)}</small><i>${esc(v)}</i></span>`).join("")}</div><p class="muted small">${esc(LX("Фатха — чёрточка над буквой, кясра — под буквой, дамма — маленькая «вав» сверху.", "Фатха — әріптің үстіндегі сызықша, кәсра — астындағы, дамма — үстіндегі кішкентай «уау».", "Üstün harfin üstünde çizgi, esre altında, ötre üstte küçük bir «vav»."))}</p>` }; } },
  { id: "listen", ic: "♪", t: ["Тыңдап табу", "На слух", "Dinleyerek bulma"], d: ["Қаридың дауысын тыңдап, сөзді табыңыз", "Послушайте чтеца и найдите слово", "Kurrayı dinleyip kelimeyi bulun"],
    make() { const pool = CORE.words.filter(w => w.base.length >= 3 && w.base.length <= 6); const x = pick(pool); const w = shuffle(pool.filter(y => y !== x && y.w !== x.w && Math.abs(y.base.length - x.base.length) <= 1)).slice(0, 3); const o = shuffle([x, ...w]);
      return { kind: "mcq", listen: x.loc, q: { kk: "Естіген сөзіңізді табыңыз", ru: "Найдите услышанное слово", tr: "Duyduğunuz kelimeyi bulun" }, options: o.map(y => ({ ar: y.w })), answer: o.indexOf(x),
        hint: `<p>${esc(LX("Слушайте первую и последнюю букву слова. Так звучит каждый вариант:", "Сөздің бірінші және соңғы әрпіне құлақ салыңыз. Әр нұсқа былай оқылады:", "Kelimenin ilk ve son harfine kulak verin. Her seçenek şöyle okunur:"))}</p>` + o.map(y => `<p><b class="ar" lang="ar">${esc(y.w)}</b> — ${esc(TRL(y.tr))}</p>`).join("") }; } },
  { id: "read", ic: "كَتَبَ", exam: true, t: ["Сөз оқу", "Чтение слов", "Kelime okuma"], d: ["Сөзді оқып, дұрыс оқылуын таңдаңыз", "Прочитайте слово и выберите чтение", "Kelimeyi okuyun ve doğru okunuşu seçin"],
    make() { const pool = CORE.words.filter(w => w.base.length >= 2 && w.base.length <= 5 && w.tr && w.tr.ru); const x = pick(pool); const w = shuffle(pool.filter(y => y.tr.ru !== x.tr.ru && Math.abs(y.base.length - x.base.length) <= 1)).slice(0, 3); const o = shuffle([x, ...w]);
      return { kind: "mcq", q: { kk: "Бұл сөз қалай оқылады?", ru: "Как читается это слово?", tr: "Bu kelime nasıl okunur?" }, prompt: x.w, options: o.map(y => ({ t: TRL(y.tr) })), answer: o.indexOf(x),
        hint: `<p>${esc(LX("Читайте по слогам, справа налево. Буквы этого слова:", "Буынға бөліп, оңнан солға оқыңыз. Осы сөздің әріптері:", "Hece hece, sağdan sola okuyun. Bu kelimenin harfleri:"))}</p>` + [...x.base].map(letterBy).filter(Boolean).map(hintLetter).join("") }; } },
  { id: "build", ic: "قل", t: ["Сөз құрастыру", "Сборка слова", "Kelime kurma"], d: ["Тыңдап, әріптерден сөз құрыңыз", "Послушайте и соберите слово из букв", "Dinleyin ve harflerden kelimeyi kurun"],
    make() { const pool = CORE.words.filter(w => w.base.length >= 2 && w.base.length <= 4 && !/[ٱآ]/.test(w.base)); const x = pick(pool);
      return { kind: "order", q: { kk: "Сөзді құрастырыңыз", ru: "Соберите слово", tr: "Kelimeyi kurun" }, pieces: [...x.base], answer: x.w, loc: x.loc, tr: x.tr }; } },
  { id: "tajweed", ic: "ن", t: ["Тәжуид ережесі", "Правило таджвида", "Tecvid kuralı"], d: ["Түспен белгіленген жердің ережесін анықтаңыз", "Определите правило в выделенном месте", "İşaretli yerdeki kuralı bulun"],
    make() { const q = pick(CORE.quiz); const w = shuffle(Object.keys(CORE.rules).filter(k => k !== q.r)).slice(0, 3); const o = shuffle([q.r, ...w]);
      return { kind: "mcq", q: { kk: `Қандай ереже? (${q.src})`, ru: `Какое правило? (${q.src})`, tr: `Hangi kural? (${q.src})` }, promptHTML: spansTarget(q.sp), options: o.map(k => ({ t: CORE.rules[k].name })), answer: o.indexOf(q.r),
        hint: `<p>${esc(LX("Посмотрите, какая буква стоит в выделенном месте и что идёт сразу после неё.", "Белгіленген жердегі әріпке және одан кейінгі әріпке қараңыз.", "İşaretli yerdeki harfe ve hemen ardından geleni bakın."))}</p>` + o.map(k => `<p><b>${esc(L(CORE.rules[k].name))}</b> — ${esc(L(CORE.rules[k].short))}</p>`).join("") }; } },
  { id: "madd", ic: "آ", t: ["Созым ұзақтығы", "Длина мадда", "Med uzunluğu"], d: ["Белгіленген созымды неше харакат созу керек?", "На сколько счётов тянуть выделенный мадд?", "İşaretli med kaç hareke uzatılır?"],
    make() { const q = pick(CORE.quiz.filter(x => x.r.startsWith("madd"))); const o = [{ kk: "1 харакат", ru: "1 счёт", tr: "1 hareke" }, { kk: "2 харакат", ru: "2 счёта", tr: "2 hareke" }, { kk: "4–5 харакат", ru: "4–5 счётов", tr: "4–5 hareke" }, { kk: "6 харакат", ru: "6 счётов", tr: "6 hareke" }];
      return { kind: "mcq", q: { kk: `Неше харакат? (${q.src})`, ru: `Сколько счётов? (${q.src})`, tr: `Kaç hareke? (${q.src})` }, promptHTML: spansTarget(q.sp), options: o.map(t => ({ t })), answer: { madd2: 1, madd46: 2, madd6: 3 }[q.r],
        hint: `<p><b>${esc(LX("Естественный мадд", "Табиғи мадд", "Tabiî med"))}</b> — ${esc(LX("2 счёта: буква долготы, после неё нет хамзы и сукуна.", "2 харакат: созылу әрпінен кейін һәмза да, сукун да жоқ.", "2 hareke: med harfinden sonra hemze ya da cezm yok."))}</p><p><b>${esc(LX("Мадд с хамзой", "Һәмзалы мадд", "Hemzeli med"))}</b> — ${esc(LX("4–5 счётов: после буквы долготы хамза (в том же слове или в следующем).", "4–5 харакат: созылу әрпінен кейін һәмза (сол сөзде не келесі сөзде).", "4–5 hareke: med harfinden sonra hemze (aynı ya da sonraki kelimede)."))}</p><p><b>${esc(LX("Мадд лязим", "Ләзим мадд", "Med-i lâzım"))}</b> — ${esc(LX("6 счётов: после буквы долготы постоянный сукун или шадда.", "6 харакат: созылу әрпінен кейін тұрақты сукун не шадда.", "6 hareke: med harfinden sonra sabit cezm ya da şedde."))}</p>` }; } },
];
function practiceGroups() {
  return [
    { title: LX("Буквы", "Әріптер", "Harfler"), text: LX("Узнать букву и найти её форму", "Әріпті тану және пішінін табу", "Harfi tanı ve şeklini bul"), icon: "learn", ids: ["letters", "lookalike", "forms"] },
    { title: LX("Слоги и слова", "Буындар мен сөздер", "Heceler ve kelimeler"), text: LX("Читать, слушать и собирать слова", "Сөздерді оқу, тыңдау және құрастыру", "Kelimeleri oku, dinle ve kur"), icon: "sound", ids: ["harakat", "listen", "read", "build"] },
    { title: LX("Правила чтения", "Оқу ережелері", "Okuma kuralları"), text: LX("Таджвид и долгие звуки", "Тәжуид пен созылыңқы дыбыстар", "Tecvid ve uzun sesler"), icon: "rule", ids: ["tajweed", "madd"] }
  ];
}
function exerciseArtwork(id) {
  if (id === "lookalike") {
    const bowl = '<path d="M5 30 C2 43 15 46 24 44 C37 42 45 39 45 26"/>';
    const dots = ['<circle cx="24" cy="56" r="3"/>', '<circle cx="20" cy="19" r="3"/><circle cx="29" cy="19" r="3"/>', '<circle cx="20" cy="19" r="3"/><circle cx="29" cy="19" r="3"/><circle cx="24.5" cy="11" r="3"/>'];
    return h("span", { class: "art-lookalike", html: '<svg viewBox="0 0 180 78" aria-hidden="true" focusable="false">' + dots.map((d, i) => `<g transform="translate(${125 - i * 57},5)"><g class="letter-bowl">${bowl}</g><g class="letter-dots">${d}</g></g>`).join("") + '</svg>' });
  }
  if (id === "forms") return h("span", { class: "art-forms" },
    h("span", { class: "forms-joined", lang: "ar", dir: "rtl" }, "بـبـب"),
    h("span", { class: "forms-sequence", dir: "rtl" }, ["بـ", "ـبـ", "ـب"].map(form => h("span", { lang: "ar" }, form))));
  if (id === "build") return h("span", { class: "art-build" },
    h("span", { class: "build-pieces", dir: "rtl" }, ["ك", "ت", "ب"].map(letter => h("span", { lang: "ar" }, letter))),
    h("span", { class: "build-word", lang: "ar", dir: "rtl" }, "كَتَبَ"));
  if (id === "listen") return h("span", { html: icon("sound") });
  return h("span", { lang: "ar" }, { letters: "ب", harakat: "بَ بِ بُ", read: "كَتَبَ", tajweed: "نْ", madd: "آ" }[id] || "");
}

function pagePractice(v) {
  v.append(pageHead(LX("Практика", "Жаттығу", "Alıştırma"), LX("Выберите, что потренировать: буквы, слова или правила.", "Нені жаттықтыратыныңызды таңдаңыз: әріптер, сөздер не ережелер.", "Çalışmak istediğinizi seçin: harfler, kelimeler veya kurallar."), learnTabs("practice")));
  const due = rvDue().length, mistakes = mistakeEntries(S).length;
  if (due || mistakes) v.append(h("div", { class: "practice-recall" },
    due ? h("a", { href: "#/review" }, h("span", { html: icon("repeat"), "aria-hidden": "true" }), h("b", {}, LX("Вспомнить пройденное", "Үйренгенді еске түсіру", "Öğrendiklerini hatırla")), h("strong", { class: "num" }, due), h("span", { html: icon("chev"), "aria-hidden": "true" })) : null,
    mistakes ? h("a", { href: "#/mistakes/train" }, h("span", { html: icon("target"), "aria-hidden": "true" }), h("b", {}, LX("Попробовать ещё раз", "Тағы бір рет орындау", "Bir daha dene")), h("strong", { class: "num" }, mistakes), h("span", { html: icon("chev"), "aria-hidden": "true" })) : null));
  practiceGroups().forEach((group, i) => {
    const shelf = h("section", { class: "practice-shelf shelf-" + i },
      h("header", { class: "practice-shelf-head" }, h("span", { class: "shelf-number ar", lang: "ar", "aria-hidden": "true" }, arNum(i + 1)), h("div", {}, h("h2", {}, group.title), h("p", {}, group.text))));
    shelf.append(h("div", { class: "exercise-gallery count-" + group.ids.length }, group.ids.map(id => {
      const tr = TRAINERS.find(t => t.id === id);
      return h("a", { class: "exercise-tile tile-" + id, href: `#/practice/${id}` },
        h("div", { class: "exercise-sample", "aria-hidden": "true" }, exerciseArtwork(id)),
        h("div", { class: "exercise-copy" }, h("h3", {}, L({ kk: tr.t[0], ru: tr.t[1], tr: tr.t[2] })), h("p", {}, L({ kk: tr.d[0], ru: tr.d[1], tr: tr.d[2] }))),
        h("span", { class: "exercise-open", "aria-hidden": "true", html: icon("arrow") }));
    })));
    v.append(shelf);
  });
  v.append(h("div", { class: "practice-end" }, h("p", {}, LX("Одна тренировка — 10 заданий. Выберите то, что интересно сейчас.", "Бір жаттығу — 10 тапсырма. Қазір қызық болғанын таңдаңыз.", "Bir çalışma 10 alıştırmadır. Şu an ilginizi çekeni seçin.")),
    h("div", {}, h("a", { href: "#/mistakes" }, LX("Мои ошибки и повторение", "Қателерім мен қайталау", "Hatalarım ve tekrar")), h("a", { href: "#/suras/hifz" }, LX("Учить суру наизусть", "Сүрені жаттау", "Sure ezberle")))));
}

/* ═════════════ повторение: интервалы 1 → 3 → 7 → 16 → 35 → 75 дней ═════════════ */
const RV_INT = [1, 3, 7, 16, 35, 75], RV_MAX = 12;
const LESSON_RULE = { 70: "qalqala", 73: "izhar", 74: "idgham", 75: "idgham_ng", 76: "iqlab", 77: "ikhfa", 80: "ikhfa_sh", 81: "idgham_m", 83: "ghunna", 85: "madd2", 86: "madd46", 90: "madd6" };
const dayPlus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function rvPool() { // всё, что уже пройдено: буквы, правила, выученные аяты
  const ids = [];
  for (let n = 1; n <= 30; n++) if (isDone(n)) for (const ch of COURSE.lessons[n - 1].title.ru) if (letterBy(ch)) ids.push("l:" + ch);
  for (const [n, k] of Object.entries(LESSON_RULE)) if (isDone(+n) && CORE.rules[k]) ids.push("r:" + k);
  for (const [s, st] of Object.entries(S.hifz || {})) for (const a of Object.keys(st)) if (st[a]) ids.push(`a:${s}:${a}`);
  return [...new Set(ids)];
}
function rvDue() { const rv = S.rv || {}, t = today(); return rvPool().filter(id => !rv[id] || rv[id].due <= t); }
function rvCard() { // плитка «Повторить сегодня»
  const pool = rvPool(), due = rvDue(), n = Math.min(due.length, RV_MAX);
  if (!pool.length) return h("div", { class: "rv-card empty", html: `<span class="rv-ic ci">${cic("repeat")}</span><span><b>${esc(LX("Повторение", "Қайталау", "Tekrar"))}</b><small>${esc(LX("Пройдите первые уроки — здесь появятся буквы и правила для повторения", "Алғашқы сабақтардан өтіңіз — мұнда қайталайтын әріптер мен ережелер шығады", "İlk dersleri bitirin — tekrar edilecek harfler ve kurallar burada görünecek"))}</small></span>` });
  return h("a", { class: "rv-card" + (n ? "" : " ok"), href: n ? "#/review" : null, html: `<span class="rv-ic">${icon(n ? "clock" : "check")}</span><span><b>${esc(n ? LX("Повторить сегодня", "Бүгін қайталау", "Bugün tekrar et") : LX("На сегодня всё повторено", "Бүгінге бәрі қайталанды", "Bugünlük tekrar tamam"))}</b>` +
    `<small>${esc(n ? LX(`${n} ${plRu(n, "карточка", "карточки", "карточек")} · ${n > 6 ? "3–5 минут" : "1–2 минуты"}`, `${n} карточка · ${n > 6 ? "3–5" : "1–2"} минут`, `${n} kart · ${n > 6 ? "3–5" : "1–2"} dakika`) : LX(`В памяти: ${pool.length}. Следующие — завтра`, `Есте: ${pool.length}. Келесісі — ертең`, `Hafızada: ${pool.length}. Sonrakiler yarın`))}</small></span>${n ? `<b class="rv-n num">${n}</b>` : ""}` });
}
async function pageReview(v) {
  v.append(backHead("#/practice", LX("Повторение", "Қайталау", "Tekrar"), LX("Вспомните — затем проверьте себя", "Есіңізге түсіріңіз — сосын тексеріңіз", "Hatırlayın — sonra kendinizi kontrol edin")));
  const rv = S.rv = S.rv || {};
  const queue = shuffle(rvDue()).slice(0, RV_MAX);
  if (!queue.length) { v.append(rvCard()); return; }
  const total = queue.length; let done = 0, okN = 0;
  const bar = h("div", { class: "bar" }, h("i")), box = h("div", { class: "rv-box" });
  v.append(h("div", { class: "rv-top" }, bar, h("small", { class: "muted num" })), box);
  const show = async () => {
    bar.firstChild.style.width = `${Math.round(done / total * 100)}%`; bar.nextSibling.textContent = `${Math.min(done + 1, total)} / ${total}`;
    box.innerHTML = "";
    if (!queue.length) {
      const nx = Object.values(rv).map(x => x.due).filter(d => d > today()).sort()[0];
      box.append(h("div", { class: "panel result" }, h("div", { class: "big" }, `${okN} / ${total}`),
        h("p", { class: "muted" }, LX("Отлично! То, что вспомнили, вернётся позже — с каждым разом всё реже.", "Керемет! Есте қалғандары кейін қайта шығады — әр жолы сирегірек.", "Harika! Hatırladıklarınız daha sonra tekrar gelecek — her seferinde daha seyrek.")),
        nx ? h("p", { class: "small muted" }, LX(`Следующее повторение: ${nx.split("-").reverse().join(".")}`, `Келесі қайталау: ${nx.split("-").reverse().join(".")}`, `Sonraki tekrar: ${nx.split("-").reverse().join(".")}`)) : null,
        h("a", { class: "btn", href: "#/practice" }, LX("Готово", "Дайын", "Tamam"))));
      addXP(okN, null); return;
    }
    const id = queue[0], [kind, a, b] = id.split(":");
    const front = h("div", { class: "rv-front" }), back = h("div", { class: "rv-back", hidden: true });
    if (kind === "l") {
      const Lt = letterBy(a);
      front.append(h("small", { class: "rv-k" }, LX("Буква", "Әріп", "Harf")), h("div", { class: "rv-big ar", lang: "ar" }, pick(Lt.forms)), h("p", {}, LX("Как называется и как звучит?", "Атауы қандай және қалай дыбысталады?", "Adı ne ve nasıl okunur?")));
      const sb = h("button", { class: "listen-btn", html: icon("sound"), title: T("play") }); sb.onclick = () => speakAr(AR_NAMES[a] || a, sb);
      back.append(h("div", { class: "rv-ans" }, h("b", {}, `${L(Lt.name)} · «${L(Lt.sound)}»`), sb), h("a", { class: "small", href: `#/ref/letter/${a}` }, LX("Открыть букву →", "Әріпті ашу →", "Harfi aç →")));
    } else if (kind === "r") {
      const r = CORE.rules[a], ex = pick(CORE.quiz.filter(q => q.r === a));
      front.append(h("small", { class: "rv-k" }, LX("Правило таджвида", "Тәжуид ережесі", "Tecvid kuralı")), h("h3", {}, L(r.name)), h("p", {}, LX("Когда оно применяется и как читать?", "Қашан қолданылады және қалай оқылады?", "Ne zaman uygulanır ve nasıl okunur?")));
      appendAll(back, h("div", { class: "rv-ans" }, h("b", {}, L(r.short))), ex ? h("div", { class: "ex-ar ar", lang: "ar", html: spansHTML(ex.sp) }) : null, h("a", { class: "small", href: `#/ref/rule/${a}` }, LX("Правило подробно →", "Ереже толығырақ →", "Kural ayrıntılı →")));
    } else {
      const s = +a, n = +b; let sd; try { sd = await loadSura(s); } catch (e) { if (v.isConnected) box.append(loadFail(LX("Не удалось загрузить аят. Проверьте интернет.", "Аят жүктелмеді. Интернетті тексеріңіз.", "Ayet yüklenemedi. İnterneti kontrol edin."), show)); return; }
      const ay = sd.ayat[n - 1], words = ay.sp.map(x => x[0]).join("").split(" ");
      front.append(h("small", { class: "rv-k" }, ayahRef(s, n)),
        h("div", { class: "rv-ay ar", lang: "ar" }, words.slice(0, words.length > 3 ? 2 : 1).join(" ") + " …"), h("p", {}, LX("Прочитайте аят по памяти", "Аятты жатқа оқыңыз", "Ayeti ezberden okuyun")));
      const sb = h("button", { class: "listen-btn", html: icon("sound"), title: T("play") }); sb.onclick = () => playURL(ayahURL(s, n), sb);
      back.append(h("div", { class: "rv-ay ar full", lang: "ar", html: esc(words.join(" ")) + " " + ayahMark(n) }), h("div", { class: "rv-ans" }, sb));
    }
    const reveal = h("button", { class: "btn", onclick: () => { back.hidden = false; reveal.remove(); acts.hidden = false; } }, LX("Показать ответ", "Жауапты көрсету", "Cevabı göster"));
    const grade = good => { const it = rv[id] || { i: -1 };
      if (good) { it.i = Math.min(it.i + 1, RV_INT.length - 1); it.due = dayPlus(RV_INT[it.i]); okN++; queue.shift(); done++; }
      else { it.i = -1; it.due = dayPlus(1); queue.push(queue.shift()); } // не вспомнил — ещё раз в конце сессии
      rv[id] = it; save(); show(); };
    const acts = h("div", { class: "rv-acts", hidden: true },
      h("button", { class: "btn ghost", onclick: () => grade(false) }, LX("Не вспомнил", "Есімде жоқ", "Hatırlamadım")),
      h("button", { class: "btn", onclick: () => grade(true) }, LX("Помню", "Есімде", "Hatırladım")));
    box.append(h("div", { class: "rv-c" }, front, back), reveal, acts);
  };
  show();
}

/* ═════════════ входной тест: объективная оценка уровня ═════════════
   Как в профессиональных тестах: много заданий на каждый навык, 4 варианта + «Не знаю», ответ не подсвечивается,
   подсказок нет, за угадывание — поправка (верные − неверные ÷ 3). Навык освоен, если чистый результат ≥ 75 %. */
const PLACE = [
  { m: 1, k: "letters", n: ["Әріптер", "Буквы", "Harfler"], items: [["letters", 4], ["lookalike", 2], ["forms", 2]] },
  { m: 2, k: "reading", n: ["Оқу ережелері", "Правила чтения", "Okuma kuralları"], items: [["harakat", 3], ["read", 4]] },
  { m: 3, k: "tajweed", n: ["Тәжуид", "Таджвид", "Tecvid"], items: [["tajweed", 4], ["madd", 2]] },
  { m: 4, k: "quran", n: ["Құранды тыңдау және оқу", "Слух и чтение Корана", "Kur'an'ı dinleme ve okuma"], items: [["listen", 3], ["read", 3]] },
];
const PLACE_OK = 0.75, PLACE_STOP = 0.5;
const PLACE_LV = [
  [["Нөлдік деңгей", "Нулевой уровень", "Sıfır seviye"], ["Араб әріптері әлі таныс емес. Курсты басынан — әліпбиден бастаңыз.", "Арабские буквы пока незнакомы. Начинайте курс с самого начала — с алфавита.", "Arap harfleri henüz tanıdık değil. Kursa en baştan — alfabeden başlayın."]],
  [["Бастапқы деңгей", "Начальный уровень", "Başlangıç seviyesi"], ["Кейбір әріптерді танисыз, бірақ берік емес. Әліпбиден бастаңыз — алғашқы сабақтар тез өтеді.", "Часть букв вы узнаёте, но пока неуверенно. Начните с алфавита — первые уроки пройдут быстро.", "Bazı harfleri tanıyorsunuz ama henüz emin değilsiniz. Alfabeden başlayın — ilk dersler hızlı geçer."]],
  [["Әріптерді білесіз", "Буквы знаете", "Harfleri biliyorsunuz"], ["Әліпби меңгерілген. Енді харакат, сукун, шадда мен танвинмен буынға бөліп оқуды үйрену керек.", "Алфавит освоен. Дальше — чтение по слогам: огласовки, сукун, шадда и танвин.", "Alfabe tamam. Sırada heceleyerek okuma var: harekeler, cezm, şedde ve tenvin."]],
  [["Буынмен оқисыз", "Читаете по слогам", "Heceleyerek okuyorsunuz"], ["Сөздерді дұрыс оқисыз. Келесі қадам — тәжуид: нун мен мим ережелері, ғунна, мадд.", "Слова читаете правильно. Следующий шаг — таджвид: правила нуна и мима, гунна, мадды.", "Kelimeleri doğru okuyorsunuz. Sonraki adım tecvid: nun ve mim kuralları, gunne, medler."]],
  [["Тәжуидпен оқисыз", "Читаете с таджвидом", "Tecvidle okuyorsunuz"], ["Тәжуид ережелерін білесіз. Сүрелерді тыңдап, оқып, жаттау кезеңіне өтуге болады.", "Правила таджвида знаете. Можно переходить к чтению, слушанию и заучиванию сур.", "Tecvid kurallarını biliyorsunuz. Sure okuma, dinleme ve ezberleme aşamasına geçebilirsiniz."]],
  [["Сенімді оқу", "Уверенное чтение", "Akıcı okuma"], ["Барлық бөлім бойынша жоғары нәтиже. Курстың соңғы модулін бекіту үшін өтіңіз немесе бірден сүрелерге көшіңіз.", "Высокий результат во всех разделах. Пройдите последний модуль для закрепления или сразу переходите к сурам.", "Tüm bölümlerde yüksek sonuç. Pekiştirmek için son modülü geçin ya da doğrudan surelere geçin."]],
];
function pagePlacement(v) {
  v.append(backHead("#/course", LX("Входной тест", "Кіріс тест", "Seviye testi"), LX("Объективная оценка вашего уровня", "Деңгейіңізді объективті бағалау", "Seviyenizin objektif değerlendirmesi")));
  const box = h("div", { class: "session" }); v.append(box);
  const LL = a => L({ kk: a[0], ru: a[1], tr: a[2] });
  const intro = () => { box.innerHTML = "";
    const prev = S.place;
    box.append(h("div", { class: "panel pl-intro" }, h("div", { class: "zst has-pic", "aria-hidden": "true", html: pic("vhodnoy-test-zastavka") }),
      h("p", {}, (N => LX(`До ${N} заданий по четырём разделам курса: буквы, правила чтения, таджвид, слух и чтение Корана. Около 6 минут.`, `Курстың төрт бөлімі бойынша ${N} тапсырмаға дейін: әріптер, оқу ережелері, тәжуид, Құранды тыңдау мен оқу. Шамамен 6 минут.`, `Kursun dört bölümünden en fazla ${N} görev: harfler, okuma kuralları, tecvid, Kur'an'ı dinleme ve okuma. Yaklaşık 6 dakika.`))(PLACE.reduce((a, b) => a + b.items.reduce((x, y) => x + y[1], 0), 0))),
      h("ul", { class: "pl-rules" }, [LX("В каждом задании 4 варианта и кнопка «Не знаю» — лучше честно её нажать, чем угадывать: за неверные ответы баллы снижаются.", "Әр тапсырмада 4 нұсқа және «Білмеймін» батырмасы бар — болжағаннан гөрі соны басқан дұрыс: қате жауапқа ұпай азаяды.", "Her görevde 4 seçenek ve «Bilmiyorum» düğmesi var — tahmin etmektense onu seçin: yanlış cevaplar puan düşürür."),
        LX("Правильность ответа не показывается до конца теста, подсказок нет.", "Жауаптың дұрыстығы тест соңына дейін көрсетілмейді, кеңес жоқ.", "Cevabın doğruluğu test bitene kadar gösterilmez, ipucu yoktur."),
        LX("Если базовый раздел пока не освоен, тест остановится раньше — дальше проверять нет смысла.", "Негізгі бөлім әлі меңгерілмесе, тест ертерек тоқтайды.", "Temel bölüm henüz oturmamışsa test erken biter.")].map(t => h("li", {}, t))),
      prev ? h("p", { class: "muted small" }, LX(`Прошлый результат: ${LL(PLACE_LV[prev.lv][0])} (${prev.at.split("-").reverse().join(".")})`, `Алдыңғы нәтиже: ${LL(PLACE_LV[prev.lv][0])} (${prev.at.split("-").reverse().join(".")})`, `Önceki sonuç: ${LL(PLACE_LV[prev.lv][0])} (${prev.at.split("-").reverse().join(".")})`)) : null,
      h("div", { class: "row" }, h("button", { class: "btn", onclick: run }, LX("Начать тест", "Тестті бастау", "Teste başla")), h("a", { class: "btn ghost", href: "#/lesson/1" }, LX("Начну с нуля", "Басынан бастаймын", "Sıfırdan başlayacağım"))))); };
  const run = () => {
    const res = PLACE.map(() => ({ r: 0, w: 0, s: 0, n: 0, t: [] }));
    const total = PLACE.reduce((a, b) => a + b.items.reduce((x, y) => x + y[1], 0), 0);
    let bi = 0, queue = [], done = 0;
    const fill = () => { queue = shuffle(PLACE[bi].items.flatMap(([id, n]) => Array(n).fill(id))); };
    const score = R => R.n ? Math.max(0, (R.r - R.w / 3) / R.n) : 0;
    fill();
    const step = () => {
      if (!queue.length) { const sc = score(res[bi]); bi++; if (bi === PLACE.length || sc < PLACE_STOP) return finish(res); fill(); }
      box.innerHTML = "";
      const id = queue.shift(), q = TRAINERS.find(t => t.id === id).make(), B = PLACE[bi], t0 = Date.now();
      box.append(h("div", { class: "pl-top" }, h("span", {}, LL(B.n)), h("span", { class: "num" }, `${done + 1} / ${total}`)),
        h("div", { class: "bar", style: "margin-bottom:12px" }, h("i", { style: `width:${done / total * 100}%` })));
      const card = h("div", { class: "ex pl-q" }, h("div", { class: "q" }, mdEl(q.q)));
      if (q.prompt) card.append(h("div", { class: "prompt" }, q.prompt));
      if (q.promptHTML) card.append(h("div", { class: "prompt", style: "font-size:40px", html: q.promptHTML }));
      if (q.listen) { const lb = h("button", { class: "listen-btn", html: icon("sound"), title: T("play") }); lb.onclick = () => playURL(wordURL(q.listen), lb); card.append(lb); routeDelay(() => playURL(wordURL(q.listen), lb), 250); }
      let answered = false;
      const answer = i => {
        if (answered || !v.isConnected) return;
        answered = true;
        card.querySelectorAll("button").forEach(button => button.disabled = true);
        const R = res[bi]; R.n++; done++;
        if (i === -1) R.s++; else if (i === q.answer) { R.r++; R.t.push(Date.now() - t0); } else R.w++;
        [...opts.children].forEach((b, j) => b.classList.toggle("picked", j === i)); opts.classList.add("locked");
        routeDelay(step, 260); };
      const opts = fitOpts(h("div", { class: "opts" }, q.options.map((o, i) => { const b = h("button", { class: "opt" + (o.ar ? " ar-o" : ""), type: "button" }); if (o.ar) b.textContent = o.ar; else b.innerHTML = md(o.t).replace(/^<p>|<\/p>$/g, ""); b.onclick = () => answer(i); return b; })));
      card.append(opts, h("button", { class: "btn ghost pl-idk", type: "button", onclick: () => answer(-1) }, LX("Не знаю", "Білмеймін", "Bilmiyorum")));
      box.append(card);
    };
    step();
  };
  const finish = res => {
    stopAudio();
    const sc = res.map(R => R.n ? Math.max(0, (R.r - R.w / 3) / R.n) : null);
    // уровень: первый неосвоенный раздел; буквы делятся на «нулевой» и «начальный»
    let lv = 5; for (let i = 0; i < PLACE.length; i++) if (sc[i] == null || sc[i] < PLACE_OK) { lv = i === 0 ? (sc[0] < 0.3 ? 0 : 1) : i + 1; break; }
    const startM = Math.min(4, Math.max(1, lv <= 1 ? 1 : lv));
    const items = res.reduce((a, R) => a + R.n, 0), guess = res.reduce((a, R) => a + R.w, 0), idk = res.reduce((a, R) => a + R.s, 0);
    const rt = res.flatMap(R => R.t).sort((a, b) => a - b), med = rt.length ? rt[Math.floor(rt.length / 2)] / 1000 : null;
    S.place = { lv, at: today(), sc: sc.map(x => x == null ? null : Math.round(x * 100)) }; save();
    box.innerHTML = "";
    const M = COURSE.modules[startM - 1], LL = a => L({ kk: a[0], ru: a[1], tr: a[2] });
    box.append(h("div", { class: "panel pl-res2" },
      h("small", { class: "muted" }, LX("Ваш уровень", "Деңгейіңіз", "Seviyeniz")),
      h("div", { class: "pl-lv" }, h("span", { class: "pl-lvn num" }, `${lv}/5`), h("b", {}, LL(PLACE_LV[lv][0]))),
      h("p", {}, LL(PLACE_LV[lv][1])),
      h("div", { class: "pl-sk" }, PLACE.map((B, i) => { const v = sc[i];
        return h("div", { class: "pl-skr" + (v == null ? " na" : v >= PLACE_OK ? " ok" : "") }, h("span", {}, LL(B.n)),
          h("span", { class: "pl-bar" }, h("i", { style: `width:${v == null ? 0 : Math.round(v * 100)}%` })),
          h("b", { class: "num" }, v == null ? "—" : Math.round(v * 100) + "%")); })),
      h("p", { class: "muted small pl-note" }, LX(`Заданий: ${items}. Чистый результат — с поправкой на угадывание (неверных: ${guess}, «не знаю»: ${idk}). Раздел засчитан при 75 % и выше; «—» — не проверялся.`, `Тапсырма: ${items}. Таза нәтиже — болжауға түзетумен (қате: ${guess}, «білмеймін»: ${idk}). Бөлім 75 % және жоғары болғанда есептеледі; «—» — тексерілмеді.`, `Görev: ${items}. Net sonuç tahmin düzeltmesiyle (yanlış: ${guess}, «bilmiyorum»: ${idk}). Bölüm %75 ve üzerinde geçer; «—» test edilmedi.`) +
        (med ? " " + LX(`Среднее время верного ответа: ${med.toFixed(1)} с.`, `Дұрыс жауаптың орташа уақыты: ${med.toFixed(1)} с.`, `Doğru cevabın ortalama süresi: ${med.toFixed(1)} sn.`) : "")),
      h("p", { class: "box tip small" }, LX("Тест проверяет узнавание и знание правил. Произношение (махраджи) онлайн-тест оценить не может — его стоит показать преподавателю.", "Тест тану мен ережені білуді тексереді. Айтылымды (махраж) онлайн-тест бағалай алмайды — оны ұстазға көрсеткен жөн.", "Test tanıma ve kural bilgisini ölçer. Telaffuzu (mahreçleri) çevrimiçi test değerlendiremez — bunu bir hocaya göstermek gerekir.")),
      h("div", { class: "pl-mod" }, h("span", { class: "ar", lang: "ar" }, M.ar), h("b", {}, `${LX("Рекомендуем начать с модуля", "Ұсынылатын модуль", "Önerilen modül")} ${M.id}. ${L(M.title)}`)),
      h("div", { class: "row", style: "justify-content:center" },
        h("button", { class: "btn", onclick: () => { S.placeFrom = M.from; save(); location.hash = `#/lesson/${nextLessonN()}`; } }, LX(`Начать модуль ${M.id}`, `${M.id}-модульді бастау`, `${M.id}. modüle başla`)),
        startM > 1 ? h("a", { class: "btn ghost", href: "#/lesson/1" }, LX("Всё же с начала", "Бәрібір басынан", "Yine de baştan")) : null,
        h("button", { class: "btn ghost", onclick: run }, LX("Пройти заново", "Қайта өту", "Yeniden çöz")))));
  };
  intro();
}

function bindHintToggle(button, box, onFirstOpen) {
  let used = false;
  button.setAttribute("aria-expanded", "false");
  button.onclick = () => {
    const open = box.hidden;
    if (open && !used) { used = true; onFirstOpen(); }
    box.hidden = !open; button.setAttribute("aria-expanded", String(open));
    if (open) box.classList.add("in"); else box.classList.remove("in");
  };
}
// плашка-изразец: ставим саму букву (её «чернила» с огласовками) точно в центр плашки, а не строку текста
function inkCenter(plate) {
  if (!plate) return;
  let ink = plate.querySelector(":scope > .ink");
  if (!ink) {
    ink = h("span", { class: "ink" });
    [...plate.childNodes].filter(n => !(n.nodeType === 1 && n.classList.contains("hint-b"))).forEach(n => ink.append(n));
    plate.prepend(ink);
  }
  const text = ink.textContent.trim(); if (!text) return;
  const fit = () => {
    if (!ink.isConnected) return;
    const cs = getComputedStyle(ink), c = inkCenter.c || (inkCenter.c = document.createElement("canvas").getContext("2d"));
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.direction = "rtl"; c.textAlign = "start";
    const m = c.measureText(text);
    if (!m.actualBoundingBoxAscent && !m.actualBoundingBoxDescent) return;
    const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, room = plate.clientWidth - 104;
    if (iw > room && !ink.style.fontSize) { ink.style.fontSize = (parseFloat(cs.fontSize) * room / iw).toFixed(1) + "px"; return fit(); }
    ink.style.transform = "";
    let mk = ink.querySelector(":scope > i.bl"); if (!mk) { mk = h("i", { class: "bl", "aria-hidden": "true" }); ink.append(mk); }
    const p = rectOf(plate), base = rectOf(mk).top;
    const dy = (p.top + p.height / 2) - (base + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2);
    const dx = -m.width / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
    ink.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
  };
  const go = () => requestAnimationFrame(fit);
  if (document.fonts && document.fonts.load) document.fonts.load(`${getComputedStyle(plate).fontSize} "Iqra Naskh"`, text).then(go, go); else go();
}
function pageTrainer(v, id) {
  const tr = TRAINERS.find(t => t.id === id);
  if (!tr) return notFound(v);
  const grp = practiceGroups().findIndex(g => g.ids.includes(id));
  const wrap = h("div", { class: "session tg-" + grp });
  wrap.append(h("div", { class: "crumbs", html: `<a href="#/practice">${esc(T("trainers"))}</a><span>·</span><span>${esc(L({ kk: tr.t[0], ru: tr.t[1], tr: tr.t[2] }))}</span>` }),
    h("h1", { style: "margin-bottom:14px" }, L({ kk: tr.t[0], ru: tr.t[1], tr: tr.t[2] })));
  const box = h("div");
  wrap.append(box);
  const N = 10;
  const run = () => {
    let i = 0, ok = 0;
    const step = () => {
      box.innerHTML = "";
      if (i >= N) {
        box.append(h("div", { class: "panel result" }, h("div", { class: "big" }, `${ok} / ${N}`), h("p", { class: "muted" }, `+${ok * 2} ${T("plusXp")}`),
          h("div", { class: "row", style: "justify-content:center" }, h("button", { class: "btn", onclick: run }, T("again")), h("a", { class: "btn ghost", href: "#/practice" }, T("backTr")))));
        checkBadges(); return;
      }
      const q = tr.make();
      box.append(h("div", { class: "tprog", style: "display:flex;justify-content:space-between;font-size:13.5px;color:var(--muted);margin-bottom:6px" }, h("span", {}, `${T("question")} ${i + 1} / ${N}`), h("span", { class: "num" }, `${ok} ✓`)),
        h("div", { class: "bar", style: "margin-bottom:12px" }, h("i", { style: `width:${i / N * 100}%` })));
      const el = exEl(q, "tr", null, { noTag: true, single: true, mistakeRef: "t:" + tr.id, onDone: good => {
        buzz(good); S.tr.n++; if (good) { S.tr.ok++; ok++; addXP(2, el.hitAt || el); } save(); i++; routeDelay(step, good ? 450 : 1400);
      } });
      el.classList.add("trainer-question");
      if (q.hint) {
        const hintId = `trainer-hint-${tr.id}-${i}`;
        const hbox = h("div", { class: "hint-box", id: hintId, hidden: true, html: q.hint });
        const hb = h("button", { class: "hint-b", type: "button", title: LX("Подсказка", "Кеңес", "İpucu"), "aria-controls": hintId, html: icon("bulb") + `<span>${esc(LX("Подсказка", "Кеңес", "İpucu"))}</span>` });
        bindHintToggle(hb, hbox, () => el.mistakeHint()); el.querySelector(".q").append(hb); el.querySelector(".q").after(hbox);
      }
      if (q.promptHTML) el.querySelector(".q").after(h("div", { class: "prompt", style: "font-size:44px", html: q.promptHTML }));
      hintIntoPrompt(el);
      if (q.listen) { const lb = h("button", { class: "listen-btn", html: icon("sound"), title: T("play") }); lb.onclick = () => playURL(wordURL(q.listen), lb); el.querySelector(".q").after(lb); routeDelay(() => playURL(wordURL(q.listen), lb), 250); }
      box.append(el);
      if (grp === 0 || grp === 1) inkCenter(el.querySelector(".prompt"));
    };
    step();
  };
  run();
  v.append(wrap);
}


/* ═════════════ закладки на аятах ═════════════ */
function pageBookmarks(v) {
  const ru = S.lang === "ru";
  const n = Object.keys(S.bm || {}).length, saved = n => LX(`Сохранено: ${n}`, `Сақталған: ${n}`, `Kayıtlı: ${n}`);
  v.append(h("div", { class: "kn-box" }, knTop("mine", h("div", { class: "kn-mine" }, h("b", {}, n ? saved(n) : knT.mine()),
    h("p", {}, LX("Здесь ваши сохранённые аяты. Нажмите значок закладки рядом с аятом, чтобы сохранить его.", "Сақталған аяттарыңыз осында. Аятты сақтау үшін жанындағы бетбелгіні басыңыз.", "Kaydettiğiniz ayetler burada. Kaydetmek için ayetin yanındaki yer imine dokunun."))))));
  const keys = Object.entries(S.bm || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  if (!keys.length) { v.append(h("div", { class: "card stack empty-pic bm-empty" }, h("p", {}, LX("Пока пусто. Откройте суру и нажмите на значок закладки у аята.", "Әзірге бос. Сүрені ашып, аяттағы бетбелгі белгісін басыңыз.", "Henüz boş. Bir sure açın ve ayetin yanındaki yer imi simgesine dokunun.")), h("a", { class: "btn", href: "#/suras" }, T("surasT")))); return; }
  const list = h("div", { class: "stack bm-list" }); v.append(list);
  for (const k of keys) {
    const [sn, an] = k.split(":").map(Number);
    const row = h("div", { class: "bm-row" });
    const a = h("a", { class: "bm-a", href: `#/sura/${sn}/${an}` }, h("small", {}, ayahRef(sn, an)), h("p", { class: "ar", lang: "ar" }, skLine("72%")), h("p", { class: "bm-tl muted" }, skLine("54%")));
    const del = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Убрать закладку", "Бетбелгіні алу", "Yer imini kaldır"), html: icon("close") });
    del.onclick = () => { delete S.bm[k]; save(); row.remove(); const left = Object.keys(S.bm).length; if (!left) return route(); $(".kn-mine b", v).textContent = saved(left); };
    row.append(a, del); list.append(row);
    const put = d => { const ay = d.ayat[an - 1]; a.querySelector(".ar").textContent = ay.sp.map(x => x[0]).join(""); };
    SURA_D[sn] ? put(SURA_D[sn]) : loadSura(sn).then(put).catch(() => { a.querySelector(".ar").replaceChildren(skErr()); });
    loadTl(sn).then(t => { const x = t[an - 1] || ""; a.querySelector(".bm-tl").textContent = x.length > 160 ? x.slice(0, 160) + "…" : x; }).catch(() => { a.querySelector(".bm-tl").textContent = ""; });
  }
}

/* ═════════════ экзамен после модуля: 20 вопросов, зачёт от 18, 3 подсказки, сертификат ═════════════ */
const EXAM_MIX = { 1: { letters: 7, lookalike: 5, forms: 5, listen: 3 }, 2: { harakat: 8, read: 4, listen: 5, letters: 3 },
  3: { tajweed: 10, madd: 6, harakat: 4 }, 4: { listen: 8, tajweed: 6, madd: 3, read: 3 } };
const EXAM_N = 20, EXAM_PASS = 18, EXAM_HINTS = 3;
// отклик на ответ: короткая вибрация — верно, двойная — ошибка
function buzz(good) {
  if (S.tsb && S.tsb.vib === false) return;
  if (typeof navigator.vibrate === "function") { navigator.vibrate(good ? 35 : [70, 60, 70]); return; }
  haptic(good ? 1 : 2);
}
const modDoneN = M => { let d = 0; for (let i = M.from; i <= M.to; i++) if (isDone(i)) d++; return d; };
function examRow(M) {
  const ru = S.lang === "ru", e = (S.exams || {})[M.id], tot = M.to - M.from + 1, d = modDoneN(M);
  const sub = e && e.passed ? (LX(`Сдан: ${e.best} из ${EXAM_N}`, `Тапсырылды: ${kkN(EXAM_N, 0)} ${e.best}`, `Geçti: ${e.best} / ${EXAM_N}`))
    : e ? (LX(`Лучший результат: ${e.best} из ${EXAM_N}`, `Ең жақсы нәтиже: ${kkN(EXAM_N, 0)} ${e.best}`, `En iyi sonuç: ${e.best} / ${EXAM_N}`))
    : d < tot ? (LX(`Лучше после всех уроков модуля (${d}\u00a0из\u00a0${tot})`, `Модульдің барлық сабағынан кейін (${kkN(tot, 0)} ${d})`, `Modülün tüm derslerinden sonra daha iyi (${d} / ${tot})`)) : (LX("Все уроки пройдены — можно сдавать", "Барлық сабақ өтілді — тапсыруға болады", "Tüm dersler bitti — sınava girebilirsiniz"));
  return h("a", { class: "exam-row" + (e && e.passed ? " passed" : ""), href: `#/exam/${M.id}`, html: `<span class="ex-ic ci">${cic(e && e.passed ? "medal" : "star")}</span><span class="ex-t"><b>${esc(LX("Проверить знания", "Білімді тексеру", "Bilgiyi kontrol et"))}</b><small>${esc(sub)}</small></span>${icon("chev")}` });
}
function pageExam(v, m) {
  const ru = S.lang === "ru";
  const M = COURSE.modules.find(x => x.id === m);
  if (!M) return notFound(v);
  S.exams = S.exams || {};
  const box = h("div", { class: "read exam" });
  v.append(backHead(`#/course#m${M.id}`, LX(`Экзамен: модуль ${M.id}`, `Емтихан: ${M.id}-модуль`, `Sınav: ${M.id}. modül`), L(M.title)), box);
  const intro = () => {
    box.innerHTML = "";
    const e = S.exams[m], tot = M.to - M.from + 1, d = modDoneN(M);
    box.append(h("section", { class: "card stack" },
      h("div", { class: "zst has-pic", "aria-hidden": "true", html: pic("ekzamen-zastavka") }),
      h("p", {}, LX(`${EXAM_N} вопросов по материалу модуля, в каждом 4 варианта. Чтобы сдать, нужно ответить верно хотя бы на ${EXAM_PASS}. На каждый вопрос ${TEST_SEC} секунд. После сдачи вы получите сертификат.`, `Модуль бойынша ${EXAM_N} сұрақ, әрқайсысында 4 нұсқа. Тапсыру үшін кемінде ${EXAM_PASS} сұраққа дұрыс жауап беру керек. Тапсырған соң сертификат аласыз. Әр сұраққа ${TEST_SEC} секунд.`, `Modül konularından ${EXAM_N} soru, her birinde 4 seçenek. Geçmek için en az ${EXAM_PASS} doğru cevap gerekir. Geçince sertifika alırsınız. Soru başına ${TEST_SEC} saniye.`)),
      h("p", { class: "muted small ex-hint", html: icon("bulb") + " " + esc(LX(`На экзамен даётся ${EXAM_HINTS} подсказки — короткая теория из уроков.`, `Емтиханға ${EXAM_HINTS} кеңес беріледі — сабақтардан қысқа теория.`, `Sınavda ${EXAM_HINTS} ipucu hakkınız var — derslerden kısa teori.`)) }),
      d < tot ? h("div", { class: "box warn" }, LX(`Пройдено уроков модуля: ${d} из ${tot}. Сдавать можно и сейчас, но лучше сначала закончить уроки.`, `Модуль сабақтары: ${kkN(tot, 0)} ${d} өтілді. Қазір де тапсыруға болады, бірақ алдымен сабақтарды аяқтаған жөн.`, `Modül dersleri: ${d} / ${tot}. Şimdi de girebilirsiniz ama önce dersleri bitirmek daha iyi.`)) : null,
      e ? h("p", { class: "muted small" }, (LX("Лучший результат: ", "Ең жақсы нәтиже: ", "En iyi sonuç: ")) + `${e.best} / ${EXAM_N}` + (e.passed ? (LX(" — сдан", " — тапсырылды", " — geçti")) : "")) : null,
      h("div", { class: "row" }, h("button", { class: "btn", onclick: run, html: icon("play") + esc(LX("Начать экзамен", "Емтиханды бастау", "Sınava başla")) }),
        e && e.passed ? h("button", { class: "btn ghost", onclick: () => cert(e) }, LX("Мой сертификат", "Сертификатым", "Sertifikam")) : null)));
  };
  const run = () => {
    const mix = EXAM_MIX[m] || EXAM_MIX[1];
    const qs = shuffle(Object.entries(mix).flatMap(([id, k]) => Array.from({ length: k }, () => TRAINERS.find(t => t.id === id))).filter(Boolean)).slice(0, EXAM_N);
    let i = 0, ok = 0, hints = EXAM_HINTS; const miss = {};
    const step = () => {
      box.innerHTML = "";
      if (i >= qs.length) return finish(ok, miss);
      const tr = qs[i], q = tr.make();
      box.append(h("div", { class: "tprog", style: "display:flex;justify-content:space-between;font-size:13.5px;color:var(--muted);margin-bottom:6px" }, h("span", {}, `${T("question")} ${i + 1} / ${qs.length}`), h("span", { class: "num" }, `✓ ${ok} · ${secS(TEST_SEC)}`)),
        h("div", { class: "bar", style: "margin-bottom:12px" }, h("i", { style: `width:${i / qs.length * 100}%` })));
      // на вопрос 60 секунд: время вышло — ответ не засчитан
      let settled = false, left = TEST_SEC; const clock = box.querySelector(".tprog .num");
      const done = good => { if (settled) return; settled = true; clearInterval(tick); buzz(good); if (good) ok++; else miss[tr.id] = (miss[tr.id] || 0) + 1; i++; hb.disabled = true; routeDelay(step, good ? 550 : 1600); };
      const tick = setInterval(() => { left--; clock.textContent = `✓ ${ok} · ${secS(left)}`; clock.classList.toggle("low", left <= 10);
        if (left <= 0 && !settled) { el.classList.add("timeout"); el.append(h("p", { class: "fb bad" }, LX("Время вышло — ответ не засчитан.", "Уақыт бітті — жауап есептелмеді.", "Süre doldu — cevap sayılmadı."))); recordMistake(S, "t:" + tr.id, false, today()); save(); done(false); } }, 1000);
      onRouteLeave(() => clearInterval(tick));
      const el = exEl(q, "tr", null, { noTag: true, single: true, mistakeRef: "t:" + tr.id, onDone: good => done(good) });
      // подсказка: теория из уроков, раскрывается под вопросом
      const hbox = h("div", { class: "hint-box", hidden: true, html: q.hint || "" });
      const hb = h("button", { class: "hint-b", type: "button", disabled: !q.hint || !hints ? "" : null,
        html: icon("bulb") + `<span>${esc(LX("Подсказка", "Кеңес", "İpucu"))}</span><small class="num">${hints}</small>` });
      hb.onclick = () => { if (!hints || !hbox.hidden) return; el.mistakeHint(); hints--; hbox.hidden = false; hb.disabled = true; hb.querySelector("small").textContent = hints; requestAnimationFrame(() => hbox.classList.add("in")); };
      el.querySelector(".q").append(hb);
      el.querySelector(".q").after(hbox);
      if (q.promptHTML) el.querySelector(".q").after(h("div", { class: "prompt", style: "font-size:44px", html: q.promptHTML }));
      hintIntoPrompt(el);
      if (q.listen) { const lb = h("button", { class: "listen-btn", html: icon("sound"), title: T("play") }); lb.onclick = () => playURL(wordURL(q.listen), lb); el.querySelector(".q").after(lb); routeDelay(() => playURL(wordURL(q.listen), lb), 250); }
      box.append(el);
    };
    step();
  };
  const finish = (ok, miss = {}) => {
    const prev = S.exams[m] || { best: 0 };
    const passed = ok >= EXAM_PASS;
    const e = S.exams[m] = { best: Math.max(prev.best || 0, ok), passed: prev.passed || passed, at: passed && !prev.passed ? today() : (prev.at || (passed ? today() : null)), score: passed ? Math.max(prev.score || 0, ok) : prev.score };
    if (passed && !prev.passed) addXP(20);
    save();
    box.innerHTML = "";
    box.append(h("div", { class: "panel result" }, h("div", { class: "big" }, `${ok} / ${EXAM_N}`),
      h("p", { class: "ex-verdict " + (passed ? "ok" : "bad") }, passed ? (LX("Экзамен сдан! Машаллах.", "Емтихан тапсырылды! Машаллаһ.", "Sınavı geçtiniz! Maşallah.")) : (LX(`Экзамен не сдан: нужно не меньше ${EXAM_PASS} из ${EXAM_N}.`, `Емтихан тапсырылмады: ${kkN(EXAM_N, 0)} кемінде ${EXAM_PASS} керек.`, `Sınav geçilmedi: en az ${EXAM_PASS} / ${EXAM_N} gerekli.`))),
      Object.keys(miss).length ? h("div", { class: "ex-miss" }, h("small", { class: "muted" }, LX("Что повторить:", "Нені қайталау керек:", "Neyi tekrar etmeli:")),
        ...Object.entries(miss).sort((a, b) => b[1] - a[1]).map(([id, n]) => { const t = TRAINERS.find(x => x.id === id); return h("a", { href: `#/practice/${id}`, html: `<b>${esc(L({ kk: t.t[0], ru: t.t[1], tr: t.t[2] }))}</b><span class="num">−${n}</span>${icon("chev")}` }); })) : null,
      h("div", { class: "row", style: "justify-content:center" },
        passed ? h("button", { class: "btn", onclick: () => cert(e) }, LX("Получить сертификат", "Сертификат алу", "Sertifikayı al")) : h("button", { class: "btn", onclick: run }, T("again")),
        h("a", { class: "btn ghost", href: `#/course#m${M.id}` }, LX("К курсу", "Курсқа", "Kursa dön")))));
  };
  const cert = e => showCert(box, certData(M, [e]), `#/course#m${M.id}`);
  intro();
}

/* ═════════════ сертификат: за модуль и за весь курс, картинкой и на печать ═════════════ */
// все четыре экзамена сданы — сертификат за весь курс; уроки отдельно не требуем: кто начал с середины по входному тесту, тоже его получит
const courseExams = () => COURSE.modules.map(M => (S.exams || {})[M.id]).filter(e => e && e.passed);
// номер: год сдачи и шесть цифр. Считается из модуля, дня сдачи и очков за дни до неё: они уже не меняются и переходят вместе с файлом
// прогресса, поэтому номер всегда один и тот же, а у разных людей разный
function certNumber(id, at) {
  let n = 2166136261;
  for (const ch of [id, at, ...Object.entries(S.days || {}).filter(([d]) => d < at).sort().map(x => x.join(":"))].join("|")) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  n = Math.imul(n ^ n >>> 16, 0x85ebca6b); n = Math.imul(n ^ n >>> 13, 0xc2b2ae35); n = (n ^ n >>> 16) >>> 0;
  return `${at.slice(0, 4)}-${100000 + n % 900000}`;
}
function certData(M, list) {
  // день сдачи не записан (бывало при прежнем переносе из облака): ставим сегодняшний один раз, чтобы дата и номер больше не менялись
  if (list.some(x => !x.at)) { for (const x of list) x.at = x.at || today(); save(); }
  const all = !M, N = EXAM_N * list.length, score = list.reduce((n, x) => n + (x.score || x.best || 0), 0), at = list.map(x => x.at).sort().pop();
  return { all, no: certNumber(all ? "course" : M.id, at),
    kicker: all ? LX("об окончании курса", "курсты аяқтағаны туралы", "kursu tamamlama belgesi") : LX(`об окончании модуля ${M.id}`, `${M.id}-модульді аяқтағаны туралы`, `${M.id}. modülü tamamlama belgesi`),
    text: all ? LX("успешно сдал(а) все четыре экзамена курса", "курстың барлық төрт емтиханын сәтті тапсырды", "kursun dört sınavının tamamını başarıyla geçmiştir") : LX("успешно сдал(а) итоговый экзамен по модулю", "модуль бойынша қорытынды емтиханды сәтті тапсырды", "aşağıdaki modülün bitirme sınavını başarıyla geçmiştir"),
    mod: all ? LX("«Чтение Корана с нуля»", "«Құранды нөлден оқу»", "«Sıfırdan Kur'an okuma»") : `«${L(M.title)}»`,
    mods: all ? COURSE.modules.map(x => L(x.title)).join(" · ") : "",
    v1: `${score} / ${N} · ${Math.round(score / N * 100)}%`,
    date: at.split("-").reverse().join(".") };
}
const cleanName = x => String(x || "").replace(/\s+/g, " ").trim().slice(0, 60);
const certName = () => cleanName(S.certName) || LX("Имя Фамилия", "Аты-жөні", "Ad Soyad");
// лист с рамкой, печатью и общими словами — готовая картинка на каждом языке (1024×1536, срезан бледный край по 8 точек).
// Всё, что у людей разное, стоит поверх него текстом. Места в координатах листа одни и те же для страницы, печати и картинки
const CERT_BOX = [8, 9, 1009, 1518], CERT_COL = [219, 511, 800], CERT_SERIF = '"Spectral","PT Serif",Georgia,serif', CERT_UI = '"Commissioner","Noto Sans",system-ui,sans-serif';
const certSheet = () => `img/ui/sertifikat-${LX("ru", "kk", "tr")}.webp`;
let CERT_PEN = null;
const certWidth = (t, font, size, sp) => { CERT_PEN = CERT_PEN || document.createElement("canvas").getContext("2d"); CERT_PEN.font = font[0] + " " + size + "px " + font[1]; return CERT_PEN.measureText(t).width + sp * size * Math.max(0, [...t].length - 1); };
function certLayout(d) {
  const out = [], up = t => t.toLocaleUpperCase(S.lang === "tr" ? "tr" : "ru"), name = certName();
  // строка по центру x; длинная уменьшается до ширины max
  const put = (t, x, y, font, size, color, max, sp = 0) => { const w = certWidth(t, font, size, sp); if (w > max) size = Math.floor(size * max / w * 10) / 10; out.push({ t, x, y, font, size, color, sp: sp * size }); };
  const IT = ["italic 500", CERT_SERIF], ROM = ["400", CERT_SERIF], MED = ["700", CERT_SERIF], NUM = ["700", CERT_UI], INK = "#14332a", GREEN = "#04442f";
  put(up(d.kicker), 512, 604, MED, 27, "#8a5a2b", 780, .14);
  // имя: длинное встаёт в две строки, а не мелким шрифтом
  const ws = name.split(" ");
  if (certWidth(name, IT, 82, 0) > 760 * 1.6 && ws.length > 1) {
    const len = i => Math.max(certWidth(ws.slice(0, i).join(" "), IT, 50, 0), certWidth(ws.slice(i).join(" "), IT, 50, 0));
    let k = 1; for (let i = 2; i < ws.length; i++) if (len(i) < len(k)) k = i;
    put(ws.slice(0, k).join(" "), 512, 741, IT, 50, GREEN, 760); put(ws.slice(k).join(" "), 512, 798, IT, 50, GREEN, 760);
  } else put(name, 512, 791, IT, 82, GREEN, 760);
  put(d.text, 512, d.mods ? 884 : 898, ROM, 34, INK, 800); put(d.mod, 512, d.mods ? 948 : 966, MED, 50, GREEN, 800);
  if (d.mods) put(d.mods, 512, 998, ROM, 28, "#4d5e56", 800);
  [d.v1, d.no, d.date].forEach((t, i) => put(t, CERT_COL[i], 1137, NUM, 31, INK, 236));
  return out;
}
const CERT_MARK = [[512, 193, 132, 132, BRAND.light], [511, 1332, 128, 128, BRAND.dark], [512, 304, 172, 86, BRAND.word]]; // знак в арке и в печати, надпись: центр, размер, картинка
function certSVG(d) {
  const mark = ([x, y, w, hh, src]) => `<image x="${x - w / 2}" y="${y - hh / 2}" width="${w}" height="${hh}" href="${src}"/>`;
  return `<svg viewBox="${CERT_BOX.join(" ")}" aria-hidden="true" text-anchor="middle">${CERT_MARK.map(mark).join("")}
    ${certLayout(d).map(l => `<text x="${l.x + l.sp / 2}" y="${l.y}" style='font:${l.font[0]} ${l.size}px ${l.font[1]};letter-spacing:${l.sp}px' fill="${l.color}">${esc(l.t)}</text>`).join("")}</svg>`;
}
function certCard(d) {
  const ink = h("div", { class: "c-ink" }), card = h("section", { class: "cert", role: "img" }, h("img", { class: "c-sheet", src: certSheet(), width: CERT_BOX[2], height: CERT_BOX[3], alt: "", draggable: "false" }), ink);
  const paint = () => { ink.innerHTML = certSVG(d); card.setAttribute("aria-label", [LX("Сертификат", "Сертификат", "Sertifika"), d.kicker, certName(), d.text, d.mod, d.v1, d.no, d.date].join(". ")); };
  paint(); certFonts(d).then(paint); // ширина строк зависит от шрифта: приехал — раскладываем ещё раз
  return { card, paint };
}
function showCert(box, d, back) {
  box.innerHTML = ""; box.classList.add("cert-view");
  const { card, paint } = certCard(d);
  certImgs().catch(() => {}); // греем заранее: iPhone открывает «Поделиться» только сразу после нажатия
  const nm = h("input", { type: "text", value: S.certName || "", placeholder: LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad"), "aria-label": LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad"), autocomplete: "name", maxlength: "60" });
  nm.oninput = () => { S.certName = nm.value; save(); paint(); };
  const pic = h("button", { class: "btn", type: "button", html: icon("picture") + esc(LX("Сохранить картинкой", "Сурет етіп сақтау", "Resim olarak kaydet")) });
  pic.onclick = async () => { pic.disabled = true; try { await saveCertPicture(d); } catch (e) { console.warn("cert", e); toast(LX("Не удалось сделать картинку. Попробуйте ещё раз.", "Сурет жасалмады. Қайталап көріңіз.", "Resim oluşturulamadı. Tekrar deneyin.")); } pic.disabled = false; };
  appendAll(box, h("label", { class: "c-input" }, h("span", { class: "muted small" }, LX("Имя и фамилия на сертификате", "Сертификаттағы аты-жөні", "Sertifikadaki ad ve soyad")), nm, h("small", { class: "muted small" }, LX("Хранится только на этом устройстве и никуда не отправляется.", "Тек осы құрылғыда сақталады және ешқайда жіберілмейді.", "Yalnızca bu cihazda saklanır ve hiçbir yere gönderilmez."))), card,
    h("div", { class: "c-acts" }, pic, h("button", { class: "btn ghost", type: "button", onclick: () => window.print(), html: icon("download") + esc(LX("Печать или PDF", "Басып шығару не PDF", "Yazdır ya da PDF")) }),
      h("a", { class: "btn ghost", href: back }, LX("К курсу", "Курсқа", "Kursa dön"))),
    h("style", {}, "@page{margin:0!important}")); // без полей браузер не печатает на листе адрес страницы
}
// картинка 1080×1920 рисуется прямо на устройстве; на телефоне открывается «Поделиться» (там «Сохранить изображение» и сторис), на компьютере файл скачивается
async function saveCertPicture(d) {
  const cv = await drawCert(d), blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("blob")), "image/png"));
  const file = new File([blob], `iqra-${d.no}.png`, { type: "image/png" });
  if (isTouchDevice() && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const url = URL.createObjectURL(blob), a = h("a", { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("img " + src)); i.src = src; });
const certFonts = d => Promise.all([["700 27px Spectral", d.kicker + d.mod], ["400 34px Spectral", d.text + d.mods], ["italic 500 82px Spectral", certName()], ["700 31px Commissioner", "0123456789-/%·."]]
  .map(([f, t]) => document.fonts.load(f, t + t.toUpperCase()).catch(() => {})));
const CERT_IMG = {};
function certImgs() {
  const k = certSheet();
  return CERT_IMG[k] = CERT_IMG[k] || Promise.all([loadImg(k), ...CERT_MARK.map(m => loadImg(m[4])),
    loadImg(/url\("(data:[^]*?)"\)/.exec(getComputedStyle(document.documentElement).getPropertyValue("--rz"))[1])]).catch(e => { delete CERT_IMG[k]; throw e; });
}
async function drawCert(d) {
  const [[sheet, m1, m2, m3, rz]] = await Promise.all([certImgs(), certFonts(d)]);
  const W = 1080, H = 1920, [bx, by, bw, bh] = CERT_BOX, w = 920, k = w / bw, hh = Math.round(bh * k), X = (W - w) / 2, Y = Math.round((H - hh) / 2), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  const g = c.createLinearGradient(0, 0, W * .5, H); g.addColorStop(0, "#0d3a2e"); g.addColorStop(.55, "#092820"); g.addColorStop(1, "#06190f"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = .9; for (let y = -60; y < H; y += 270) for (let x = -135; x < W; x += 270) c.drawImage(rz, x, y, 270, 270); c.globalAlpha = 1;
  const r = c.createRadialGradient(W, 0, 0, W, 0, 1000); r.addColorStop(0, "rgba(240,196,120,.30)"); r.addColorStop(1, "rgba(240,196,120,0)"); c.fillStyle = r; c.fillRect(0, 0, W, H);
  c.save(); c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 60; c.shadowOffsetY = 24; c.fillStyle = "#04442f"; c.fillRect(X, Y, w, hh); c.restore();
  c.imageSmoothingQuality = "high"; c.drawImage(sheet, X, Y, w, hh);
  c.translate(X - bx * k, Y - by * k); c.scale(k, k);
  [m1, m2, m3].forEach((im, i) => { const [x, y, w, hh] = CERT_MARK[i]; c.drawImage(im, x - w / 2, y - hh / 2, w, hh); });
  // буквы вразрядку ставим по одной: letter-spacing у canvas умеют не все браузеры
  const line = (t, x, y, font, color, sp = 0) => { c.font = font; c.fillStyle = color; if (!sp) { c.textAlign = "center"; c.fillText(t, x, y); return; }
    c.textAlign = "left"; const cs = [...t], ws = cs.map(q => c.measureText(q).width); let q = x - (ws.reduce((a, b) => a + b, 0) + sp * (cs.length - 1)) / 2; cs.forEach((ch, i) => { c.fillText(ch, q, y); q += ws[i] + sp; }); };
  for (const l of certLayout(d)) line(l.t, l.x, l.y, `${l.font[0]} ${l.size}px ${l.font[1]}`, l.color, l.sp);
  return cv;
}
function pageCourseCert(v) {
  const got = courseExams().length, all = COURSE.modules.length, box = h("div", { class: "read exam" });
  v.append(backHead("#/course", LX("Сертификат за курс", "Курс сертификаты", "Kurs sertifikası"), LX("Все четыре модуля", "Барлық төрт модуль", "Dört modülün tamamı")), box);
  if (got >= all) return showCert(box, certData(null, courseExams()), "#/course");
  box.classList.add("cert-list");
  box.append(h("section", { class: "card stack" }, h("p", {}, LX(`Сдайте экзамены всех четырёх модулей. Сейчас сдано: ${got} из ${all}.`, `Барлық төрт модульдің емтиханын тапсырыңыз. Қазір: ${kkN(all, 0)} ${got}.`, `Dört modülün sınavlarını geçin. Şu an: ${got} / ${all}.`))), ...COURSE.modules.map(M => { const r = examRow(M); r.querySelector("b").textContent = `${T("module")} ${M.id}. ${L(M.title)}`; return r; }));
}
// строка в конце курса: общий сертификат; пока экзамены не сданы — сколько осталось
function courseCertRow() {
  const got = courseExams().length, all = COURSE.modules.length, ok = got >= all;
  return h("a", { class: "exam-row cert-row" + (ok ? " passed" : ""), href: "#/certificate", html: `<span class="ex-ic ci">${cic("medal")}</span><span class="ex-t"><b>${esc(LX("Сертификат за весь курс", "Бүкіл курс сертификаты", "Tüm kurs sertifikası"))}</b><small>${esc(ok ? LX("Готов: можно сохранить", "Дайын: сақтауға болады", "Hazır: kaydedebilirsiniz") : LX(`Сдано экзаменов: ${got} из ${all}`, `Тапсырылған емтихан: ${kkN(all, 0)} ${got}`, `Geçilen sınav: ${got} / ${all}`))}</small><i class="cr-bar"><i style="width:${got / all * 100}%"></i></i></span>${icon("chev")}` });
}

const BACKUP_FORMAT = "iqra-progress", BACKUP_VERSION = 1, BACKUP_MAX_BYTES = 2 * 1024 * 1024;
const BACKUP_PREVIOUS_KEY = "iqra.progress-before-restore.v1";
function backupError(code = "invalid") { throw Object.assign(new Error(code), { code }); }
function backupAssert(ok) { if (!ok) backupError(); }
function backupInt(value, min = 0, max = 1e9) { backupAssert(Number.isSafeInteger(value) && value >= min && value <= max); return value; }
function backupBool(value) { backupAssert(typeof value === "boolean"); return value; }
function backupFlag(value) { backupAssert([true, false, 0, 1].includes(value)); return value; }
function backupDate(value) {
  backupAssert(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value));
  const parsed = new Date(value + "T00:00:00Z");
  backupAssert(Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value); return value;
}
function backupDay(value) { return value === "" ? "" : backupDate(value); }
function backupEnum(value, choices) { backupAssert(choices.includes(value)); return value; }
function backupRecord(value, fields, required = []) {
  backupAssert(value !== null && typeof value === "object" && !Array.isArray(value));
  backupAssert(Object.keys(value).every(k => Object.hasOwn(fields, k)) && required.every(k => Object.hasOwn(value, k) && value[k] !== undefined));
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, fields[k](v)]));
}
function backupMap(value, keyOK, item, limit = 12000) {
  backupAssert(value !== null && typeof value === "object" && !Array.isArray(value));
  const entries = Object.entries(value); backupAssert(entries.length <= limit);
  return Object.fromEntries(entries.map(([k, v]) => { backupAssert(keyOK(k)); return [k, item(v)]; }));
}
function backupProgressDefaults() {
  return { xp: 0, days: {}, lessons: {}, ex: {}, tests: {}, badges: {}, mistakes: {}, hifz: {}, hifzAwarded: {}, hifzBonus: {},
    tr: { n: 0, ok: 0 }, last: null, bm: {}, rv: {}, exams: {}, lessonSteps: {}, place: null, placeFrom: 1, goal: 30,
    tsb: { k: 0, day: "", d: {}, t: {}, vib: true }, zkFav: [], azk: { day: "", c: {} }, duaG: 0 };
}
function backupText(value, max) { backupAssert(typeof value === "string" && value.length <= max && !/[<>\u0000-\u001F]/.test(value)); return value; }
function backupCity(value) {
  const text = v => backupText(v, 120), names = v => backupRecord(v, { ru: text, kk: text, tr: text });
  const near = max => v => { backupAssert((typeof v === "number" || typeof v === "string") && v !== "" && Math.abs(+v) <= max); return v; };
  const id = v => { backupAssert(Number.isSafeInteger(v) || typeof v === "string" && v.length > 0); return typeof v === "string" ? backupText(v, 80) : v; };
  return backupRecord(value, { id, title: text, sub: text, nm: names, snm: names, lat: near(90), lng: near(180), tz: near(15), tzName: v => { backupAssert(/^[A-Za-z0-9_+/-]{1,60}$/.test(v)); return v; },
    cc: v => { backupAssert(/^[A-Z]{2}$/.test(v)); return v; }, src: v => backupEnum(v, ["dumk", "dy", "calc"]) }, ["id", "title", "src"]);
}
function validateBackupProgress(progress) {
  const lessonKey = k => /^[1-9]\d{0,2}$/.test(k) && +k <= COURSE.lessons.length;
  const suraKey = k => /^[1-9]\d{0,2}$/.test(k) && CORE.suras.some(s => s.n === +k);
  const verseKey = k => { const m = /^([1-9]\d{0,2}):([1-9]\d{0,2})$/.exec(k); return !!m && !!CORE.suras.find(s => s.n === +m[1] && +m[2] <= s.c); };
  const taskKey = (k, prefix) => { const m = (prefix ? /^(?:e|t|test|c)([1-9]\d{0,2})\.\d{1,3}(?:\.\d{1,3})?$/ : /^([1-9]\d{0,2})\.\d{1,3}$/).exec(k); return !!m && +m[1] <= COURSE.lessons.length; };
  const smallKey = k => /^[a-zA-Z0-9:_-]{1,64}$/.test(k) && !["__proto__", "constructor", "prototype"].includes(k);
  const count = v => backupInt(v);
  const counts = v => backupMap(v, smallKey, count, 2000);
  const fields = {
    xp: count,
    mistakes: v => backupMap(v, k => {
      if (/^t:(letters|lookalike|forms|harakat|listen|read|build|tajweed|madd)$/.test(k)) return true;
      const m = /^(l|q):([1-9]\d{0,2}):(0|[1-9]\d{0,2})(?::(0|[1-9]\d{0,2}))?$/.exec(k);
      return !!m && +m[2] <= COURSE.lessons.length && (m[1] === "q") === (m[4] !== undefined);
    }, x => {
      const r = backupRecord(x, { misses: n => backupInt(n, 1), clean: n => backupInt(n, 0, 2), first: backupDate, last: backupDate }, ["misses", "clean", "first", "last"]);
      backupAssert(r.first <= r.last); return r;
    }, 12000),
    days: v => backupMap(v, k => { try { backupDate(k); return true; } catch { return false; } }, count, 20000),
    lessons: v => backupMap(v, lessonKey, x => backupRecord(x, { done: backupBool, at: backupDate }, ["done"]), COURSE.lessons.length),
    ex: v => backupMap(v, k => taskKey(k, true), backupFlag),
    tests: v => backupMap(v, k => taskKey(k, false), x => backupInt(x, 0, 100)),
    badges: v => backupMap(v, k => BADGES.some(b => b[0] === k), backupDate, BADGES.length),
    hifzAwarded: v => backupMap(v, verseKey, backupFlag),
    hifzBonus: v => backupMap(v, suraKey, backupFlag, 114),
    tr: v => { const x = backupRecord(v, { n: count, ok: count }, ["n", "ok"]); backupAssert(x.ok <= x.n); return x; },
    last: v => {
      if (v === null) return null;
      // t — время последнего чтения: читалка его пишет, в копию не берём, чтобы файл открывался и в прежних версиях
      const { t, ...x } = backupRecord(v, { s: n => backupInt(n, 1, 114), a: n => backupInt(n, 1, 286), t: n => backupInt(n, 0, 1e15) }, ["s", "a"]);
      backupAssert(verseKey(`${x.s}:${x.a}`)); return x;
    },
    bm: v => backupMap(v, verseKey, x => backupInt(x, 1, 1e15)),
    rv: v => backupMap(v, k => k.startsWith("a:") ? verseKey(k.slice(2)) : k.startsWith("r:") ? Object.hasOwn(CORE.rules, k.slice(2)) : k.startsWith("l:") && CORE.letters.some(l => l.ar === k.slice(2)),
      x => backupRecord(x, { i: n => backupInt(n, -1, 5), due: backupDate }, ["i", "due"])),
    exams: v => backupMap(v, k => /^[1-4]$/.test(k), x => backupRecord(x, { best: n => backupInt(n, 0, 20), passed: backupBool, at: d => d === null ? null : backupDate(d), score: n => backupInt(n, 0, 20) }, ["best", "passed"]), 4),
    lessonSteps: v => backupMap(v, lessonKey, x => backupEnum(x, ["theory", "listen", "practice", "check"]), COURSE.lessons.length),
    place: v => v === null ? null : backupRecord(v, { lv: n => backupInt(n, 0, 5), at: backupDate, sc: a => { backupAssert(Array.isArray(a) && a.length <= 5); return a.map(n => n === null ? null : backupInt(n, 0, 100)); } }, ["lv", "at", "sc"]),
    placeFrom: v => { backupAssert(COURSE.modules.some(m => m.from === v)); return v; },
    goal: v => backupEnum(v, [15, 30, 60]),
    // k — из старого формата: счётчик его больше не хранит, но прежние версии без него файл не откроют
    tsb: v => ({ k: 0, ...backupRecord(v, { k: n => backupInt(n, 0, 2000), day: backupDay, d: counts, t: counts, vib: backupBool, goal: backupDay }, ["day", "d", "t", "vib"]) }),
    zkFav: v => { backupAssert(Array.isArray(v) && v.length <= 2000 && v.every(smallKey)); return [...new Set(v)]; },
    azk: v => backupRecord(v, { day: backupDay, c: x => backupMap(x, smallKey, n => n === "done" ? n : count(n), 2000) }, ["day", "c"]),
    duaG: v => backupInt(v, 0, 2000),
    // добавлено в v205: в старых файлах этих полей нет, тогда остаётся то, что на устройстве
    stars: v => backupMap(v, lessonKey, n => backupInt(n, 1, 3), COURSE.lessons.length),
    qz: v => backupRecord(v, { d: x => backupMap(x, k => { try { backupDate(k); return true; } catch { return false; } }, n => backupInt(n, 0, 100), 20000), b: counts, s: counts }),
    certName: v => backupText(v, 60), city: backupCity
  };
  fields.hifz = v => {
    const outer = backupMap(v, suraKey, x => x, 114);
    return Object.fromEntries(Object.entries(outer).map(([s, marks]) => [s, backupMap(marks, a => /^[1-9]\d{0,2}$/.test(a) && verseKey(`${s}:${a}`), value => typeof value === "string" ? backupDate(value) : backupFlag(value), 286)]));
  };
  return Object.assign(backupProgressDefaults(), backupRecord(progress, fields, ["xp", "lessons"]));
}
function makeProgressBackup(state) {
  const progress = Object.fromEntries(Object.keys(backupProgressDefaults()).filter(k => state[k] !== undefined).map(k => [k, state[k]]));
  progress.stars = state.stars || {}; progress.qz = state.qz || {};
  // имя и город — если указаны; незнакомая запись города не должна мешать сохранить сам прогресс
  if (state.certName) try { progress.certName = backupText(String(state.certName).slice(0, 60), 60); } catch {}
  if (state.city) try { progress.city = backupCity(state.city); } catch {}
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), progress: validateBackupProgress(progress) };
}
function parseProgressBackup(text) {
  if (typeof text !== "string" || new TextEncoder().encode(text).length > BACKUP_MAX_BYTES) backupError("size");
  let data;
  try { data = JSON.parse(text); } catch { backupError(); }
  const pending = [[data, 0]]; let nodes = 0;
  while (pending.length) {
    const [value, depth] = pending.pop(); backupAssert(depth <= 8 && ++nodes <= 50000);
    if (value && typeof value === "object") for (const [k, child] of Object.entries(value)) {
      backupAssert(!["__proto__", "constructor", "prototype"].includes(k)); pending.push([child, depth + 1]);
    }
  }
  backupAssert(data && typeof data === "object" && !Array.isArray(data));
  if (data.format !== BACKUP_FORMAT) backupError("format");
  if (data.version !== BACKUP_VERSION) backupError("version");
  backupAssert(Object.keys(data).every(k => ["format", "version", "exportedAt", "progress"].includes(k)));
  backupAssert(typeof data.exportedAt === "string" && data.exportedAt.length <= 40 && Number.isFinite(Date.parse(data.exportedAt)));
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: data.exportedAt, progress: validateBackupProgress(data.progress) };
}
function restoreProgressBackup(storage, current, progress) {
  const validated = validateBackupProgress(progress);
  const previous = JSON.stringify(makeProgressBackup(current));
  const next = Object.assign({}, current, validated, { at: Date.now() });
  // Persist both before changing live state. Failed writes never replace the current in-memory progress.
  storage.setItem(BACKUP_PREVIOUS_KEY, previous);
  storage.setItem(KEY, JSON.stringify(next));
  return next;
}
/* Перенос прогресса со старого адреса (maxandmum.github.io). Память браузера у каждого адреса своя, поэтому идём на страницу
   старого адреса и обратно. Она шифрует прогресс одноразовым ключом отсюда: в адресной строке его не прочитать. */
const MOVE_FROM = "https://maxandmum.github.io/perenos/", MOVE_KEY = "iqra.move";
const b64u = b => { let s = ""; new Uint8Array(b).forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const moveSay = () => { try { const say = sessionStorage.getItem("iqra.say"); if (say) { sessionStorage.removeItem("iqra.say"); setTimeout(() => toast(say), 1100); } } catch (e) {} };
const moveVeil = on => { const r = document.documentElement; if (on) r.style.setProperty("--mvt", -(Date.now() % 900) + "ms"); r.classList.toggle("mv-veil", on); if (!on) try { sessionStorage.removeItem("iqra.veil"); } catch (e) {} };
addEventListener("pageshow", e => { if (e.persisted) moveVeil(false); }); // вернулись кнопкой «назад» посреди переноса
// нажатие видно и при коротком касании: кнопка успевает мягко сжаться и отпружинить
function pressy(b) {
  let t = 0; const up = () => { const d = Math.max(0, 150 - (performance.now() - t)); setTimeout(() => b.classList.remove("press"), d); };
  b.addEventListener("pointerdown", () => { t = performance.now(); b.classList.add("press"); }); for (const k of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(k, up);
  return b;
}
const moveGo = () => moveStart().catch(() => { moveVeil(false); toast(LX("Перенести не получилось. Попробуйте ещё раз.", "Көшіру мүмкін болмады. Қайталап көріңіз.", "Taşınamadı. Yeniden deneyin.")); });
// плашка снизу: всплывает при входе тем, у кого здесь пусто, и стоит, пока её не закроют; крестик убирает её навсегда,
// кнопка остаётся в «Сохранении прогресса». На экранах уроков, чтения и за плеером она прячется сама (app.css)
function moveStrip() {
  if ($(".mv-strip") || S.moved || S.mvNo || !(S.mvAsk || !S.xp && !Object.keys(S.lessons).length) || !window.crypto?.subtle) return;
  S.mvAsk = true; save();
  const no = LX("Закрыть, я здесь впервые", "Жабу, мен мұнда алғаш рет", "Kapat, burada yeniyim"), ask = LX("Уже занимались?", "Бұрын оқыдыңыз ба?", "Daha önce çalıştınız mı?");
  const box = h("section", { class: "mv-strip", "aria-label": ask }, h("div", { class: "mv-in" },
    h("span", { class: "mv-ic", html: icon("repeat") }), h("b", {}, ask),
    pressy(h("button", { class: "mv-go", type: "button", onclick: moveGo }, LX("Перенести прогресс", "Прогресті көшіру", "İlerlemeyi taşı"))),
    pressy(h("button", { class: "mv-x", type: "button", "aria-label": no, title: no, html: icon("close"), onclick: () => { S.mvNo = true; delete S.mvAsk; save(); document.body.classList.remove("has-mv"); setTimeout(() => box.remove(), 560); } }))));
  document.body.append(box); box.offsetWidth; // начальное место нужно до показа, иначе плашка появится без движения
  setTimeout(() => document.body.classList.add("has-mv"), 500);
}
async function moveStart() {
  const calm = new Promise(r => setTimeout(r, 900)); setTimeout(() => moveVeil(true), 130);
  const k = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
  sessionStorage.setItem("iqra.back", location.hash.startsWith("#/me") ? "#/me" : "#/"); sessionStorage.setItem(MOVE_KEY, JSON.stringify(await crypto.subtle.exportKey("jwk", k.privateKey)));
  const pub = b64u(await crypto.subtle.exportKey("raw", k.publicKey)); await calm; // экран переноса успевает лечь спокойно
  location.href = MOVE_FROM + "#" + [pub, matchMedia("(prefers-color-scheme:dark)").matches && S.theme === "system" || S.theme === "dark" ? "d" : "l", S.lang].join(".");
}
async function moveOpen(pack) {
  const jwk = JSON.parse(sessionStorage.getItem(MOVE_KEY) || "null"); sessionStorage.removeItem(MOVE_KEY); if (!jwk) backupError();
  const [gz, pub, iv, box] = pack.split("."), A = { name: "ECDH", namedCurve: "P-256" };
  const key = await crypto.subtle.deriveKey({ name: "ECDH", public: await crypto.subtle.importKey("raw", unb64u(pub), A, false, []) }, await crypto.subtle.importKey("jwk", jwk, A, false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  let body = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) }, key, unb64u(box));
  if (gz === "1") body = await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const old = JSON.parse(new TextDecoder().decode(body)); return { old, progress: makeProgressBackup(old).progress };
}
// сделанное на новом адресе остаётся: из старого добавляем то, чего здесь нет, а где есть и там и там — берём больше
function moveMerge(cur, old) {
  const out = { ...cur };
  for (const [k, x] of Object.entries(old)) {
    const c = cur[k];
    if (k === "xp") out.xp = (c || 0) + x;
    else if (k === "days") { out.days = { ...c }; for (const [d, n] of Object.entries(x)) out.days[d] = Math.max(n, c?.[d] || 0); }
    else if (k === "lessons") { out.lessons = { ...x }; for (const [n, l] of Object.entries(c || {})) if (l.done || !x[n]?.done) out.lessons[n] = l; }
    else if (k === "hifz" || k === "qz") { out[k] = { ...x }; for (const [n, m] of Object.entries(c || {})) out[k][n] = { ...x[n], ...m }; }
    else if (k === "exams") { out.exams = { ...x }; for (const [n, e] of Object.entries(c || {})) if (!x[n] || e.passed && !x[n].passed || e.passed === x[n].passed && e.best > x[n].best) out.exams[n] = e; }
    else if (k === "tr") out.tr = { n: (c?.n || 0) + x.n, ok: (c?.ok || 0) + x.ok };
    else if (Array.isArray(x)) out[k] = [...new Set([...(c || []), ...x])];
    else if (isMap(x) && !["last", "tsb", "azk", "place", "city"].includes(k)) out[k] = { ...x, ...c };
    else if (c == null || c === "" || c === 0 || k === "tsb" && !Object.keys(c.t || {}).length || ["goal", "placeFrom"].includes(k) && !cur.moved && c === blank()[k]) out[k] = x;
  }
  return out;
}
async function pageMove(v, pack) {
  const home = sessionStorage.getItem("iqra.back") !== "#/me"; history.replaceState(history.state, "", home ? "#/" : "#/me"); // зашифрованную посылку из адреса убираем сразу
  let msg = LX("На старом адресе в этом браузере прогресса нет.", "Бұл браузерде ескі мекенжайда прогресс жоқ.", "Bu tarayıcıda eski adreste ilerleme yok.");
  if (pack === "net") { S.mvNo = true; delete S.mvAsk; save(); } // искать больше нечего: плашку убираем
  else try {
    if (S.moved) throw 0;
    const { old, progress } = await moveOpen(pack), fresh = !S.xp && !Object.keys(S.lessons).length;
    localStorage.setItem(BACKUP_PREVIOUS_KEY, JSON.stringify(makeProgressBackup(S)));
    const next = moveMerge(S, progress); if (fresh) for (const k of ["lang", "langManual", "theme", "view", "reciter", "listen", "nzg"]) if (old[k] != null) next[k] = old[k];
    Object.assign(S, next, { moved: today() }); delete S.mvAsk; save();
    msg = LX("Прогресс перенесён.", "Прогресс көшірілді.", "İlerleme taşındı.");
    try { sessionStorage.setItem("iqra.say", msg); sessionStorage.setItem("iqra.veil", "1"); } catch (e) {}
    setTimeout(() => location.reload(), 350); return new Promise(() => {}); // язык, тема и все разделы собираются заново уже с прежним прогрессом
  } catch (e) { msg = S.moved ? LX("Прогресс уже перенесён.", "Прогресс көшірілген.", "İlerleme zaten taşındı.") : LX("Перенести не получилось. Попробуйте ещё раз.", "Көшіру мүмкін болмады. Қайталап көріңіз.", "Taşınamadı. Yeniden deneyin."); }
  toast(msg); return home ? (markNav("home"), pageHome(v)) : pageMe(v);
}
function backupSummary(progress) {
  return { lessons: COURSE.lessons.filter(l => progress.lessons[l.n]?.done).length,
    bookmarks: Object.keys(progress.bm || {}).length, exams: Object.values(progress.exams || {}).filter(e => e.passed).length, mistakes: Object.keys(progress.mistakes || {}).length, xp: progress.xp };
}


function profileLearningSummary() {
  const d = homeLearningState(), due = rvDue().length, bookmarks = Object.keys(S.bm || {}).length;
  return h("section", { class: "card profile-learning" },
    h("div", { class: "card-h" }, h("h2", {}, LX("Мои уроки", "Сабақтарым", "Derslerim")), h("span", { class: "small muted num" }, `${d.completed} / ${d.total}`)),
    h("progress", { class: "study-meter", max: d.total, value: d.completed, "aria-label": LX("Пройдено уроков", "Аяқталған сабақтар", "Tamamlanan dersler") }),
    h("p", { class: "profile-module" }, d.allDone ? LX("Курс завершён", "Курс аяқталды", "Kurs tamamlandı") : `${T("module")} ${d.module.id} · ${L(d.module.title)}`),
    h("p", { class: "profile-next" }, d.allDone ? LX("Продолжайте закреплять чтение практикой.", "Оқуды жаттығумен бекітуді жалғастырыңыз.", "Okumayı alıştırmalarla pekiştirmeye devam edin.") : `${T("lesson")} ${d.n} · ${L(COURSE.lessons[d.n - 1].title)}`),
    h("div", { class: "profile-summary-links" },
      h("a", { href: due ? "#/review" : "#/practice", html: icon("repeat") + esc(LX(`Повторение: ${due} ${plRu(due, "карточка", "карточки", "карточек")}`, `Қайталау: ${due} карточка`, `Tekrar: ${due} kart`)) }),
      h("a", { href: "#/mistakes" }, LX(`Работа над ошибками: ${mistakeEntries(S).length}`, `Қателермен жұмыс: ${mistakeEntries(S).length}`, `Hata çalışması: ${mistakeEntries(S).length}`)),
      h("a", { href: "#/bookmarks", html: icon("bookmark") + esc(LX(`Мои аяты: ${bookmarks}`, `Аяттарым: ${bookmarks}`, `Ayetlerim: ${bookmarks}`)) })),
    h("a", { class: "btn", href: d.allDone ? "#/practice" : `#/lesson/${d.n}` }, d.allDone ? LX("Открыть практику", "Жаттығуларды ашу", "Alıştırmaları aç") : T("cont")));
}
function progressBackupCard() {
  const card = h("section", { class: "card progress-backup" }, h("h2", {}, LX("Сохранение прогресса", "Прогресті сақтау", "İlerlemeyi yedekle")),
    h("p", { class: "muted small" }, LX("Скачайте копию и перенесите обучение на другой телефон или компьютер.", "Көшірмені жүктеп алып, оқуыңызды басқа телефонға не компьютерге көшіріңіз.", "Bir kopya indirip başka telefon veya bilgisayarda öğrenmeye devam edin.")));
  if (!S.moved && window.crypto?.subtle) card.append(h("button", { class: "btn ghost backup-move", type: "button", onclick: moveGo }, LX("Перенести со старого адреса", "Ескі мекенжайдан көшіру", "Eski adresten taşı")));
  const status = h("p", { class: "backup-status small", role: "status", "aria-live": "polite" });
  const preview = h("div", { class: "backup-preview", hidden: "", tabindex: "-1", role: "region", "aria-label": LX("Просмотр резервной копии", "Сақтық көшірмені қарау", "Yedek önizlemesi") });
  let pending = null, request = 0;
  const message = (text, error = false) => { status.textContent = text; status.className = "backup-status small" + (error ? " error" : ""); };
  const errorMessage = e => message(e?.code === "size" ? LX("Файл слишком большой. Допустимый размер — до 2 МБ.", "Файл тым үлкен. Рұқсат етілген көлем — 2 МБ дейін.", "Dosya çok büyük. En fazla 2 MB olabilir.") : e?.code === "version" ? LX("Эта версия файла пока не поддерживается. Обновите сайт и попробуйте снова.", "Файлдың бұл нұсқасы қолдау таппайды. Сайтты жаңартып, қайта көріңіз.", "Bu dosya sürümü henüz desteklenmiyor. Siteyi yenileyip tekrar deneyin.") : LX("Не удалось прочитать копию Iqra. Выберите файл, сохранённый через «Сохранить прогресс».", "Iqra көшірмесін оқу мүмкін болмады. «Прогресті сақтау» арқылы сақталған файлды таңдаңыз.", "Iqra yedeği okunamadı. İlerlemeyi yedekle ile kaydedilmiş bir dosya seçin."), true);
  const clearPreview = () => { pending = null; preview.hidden = true; preview.innerHTML = ""; };
  const exportFile = () => {
    try {
      const blob = new Blob([JSON.stringify(makeProgressBackup(S), null, 2)], { type: "application/json" });
      if (blob.size > BACKUP_MAX_BYTES) backupError("size");
      const url = URL.createObjectURL(blob), link = h("a", { href: url, download: `iqra-progress-${today()}.json` });
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      message(LX("Файл подготовлен. Сохраните его в надёжном месте и проверьте загрузки браузера.", "Файл дайын. Оны сенімді жерге сақтап, браузер жүктеулерін тексеріңіз.", "Dosya hazırlandı. Güvenli bir yere kaydedin ve tarayıcı indirmelerini kontrol edin."));
    } catch (e) { errorMessage(e); }
  };
  const summaryList = (title, state) => {
    const data = backupSummary(state);
    return h("section", {}, h("h4", {}, title), h("dl", { class: "backup-summary" },
      [[LX("Уроков", "Сабақ", "Ders"), data.lessons], [LX("Экзаменов сдано", "Тапсырылған емтихан", "Geçilen sınav"), data.exams], [LX("Закладок", "Бетбелгі", "Yer imi"), data.bookmarks], [LX("Работа над ошибками", "Қателермен жұмыс", "Hata çalışması"), data.mistakes], [LX("Очков", "Ұпай", "Puan"), data.xp]].map(([label, value]) => h("div", {}, h("dt", {}, label), h("dd", { class: "num" }, value)))));
  };
  const prepare = (text, filename) => {
    const parsed = parseProgressBackup(text);
    pending = parsed; preview.innerHTML = ""; preview.hidden = false;
    const date = new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { dateStyle: "medium", timeStyle: "short" }).format(new Date(parsed.exportedAt));
    preview.append(h("h3", {}, LX("Проверьте копию перед восстановлением", "Қалпына келтірмес бұрын көшірмені тексеріңіз", "Geri yüklemeden önce yedeği kontrol edin")),
      h("p", { class: "backup-filename small" }, filename), h("p", { class: "muted small" }, LX("Копия создана: ", "Көшірме жасалған: ", "Yedek oluşturuldu: ") + date),
      h("div", { class: "backup-compare" }, summaryList(LX("На этом устройстве", "Осы құрылғыда", "Bu cihazda"), S), summaryList(LX("В выбранной копии", "Таңдалған көшірмеде", "Seçilen yedekte"), parsed.progress)),
      h("p", { class: "backup-replace-note" }, LX("Прогресс на этом устройстве будет заменён данными из копии. Перед заменой сохраним предыдущий прогресс в этом браузере.", "Осы құрылғыдағы прогресс көшірмедегі деректермен ауыстырылады. Ауыстыру алдында алдыңғы прогресті осы браузерде сақтаймыз.", "Bu cihazdaki ilerleme yedekteki verilerle değiştirilecek. Önce mevcut ilerleme bu tarayıcıda saklanacak.")),
      h("div", { class: "backup-actions" }, h("button", { class: "btn backup-restore-confirm", type: "button", onclick: () => {
        if (!pending) return;
        let restored;
        try { restored = restoreProgressBackup(localStorage, S, pending.progress); }
        catch { message(LX("Браузер не смог сохранить данные. Прогресс не заменён. Сохраните текущую копию и повторите попытку.", "Браузер деректерді сақтай алмады. Прогресс ауыстырылмады. Ағымдағы көшірмені сақтап, қайта көріңіз.", "Tarayıcı verileri kaydedemedi. İlerleme değiştirilmedi. Mevcut yedeği kaydedip tekrar deneyin."), true); return; }
        S = restored; pending = null;
        shell(); route(); toast(LX("Прогресс восстановлен", "Прогресс қалпына келтірілді", "İlerleme geri yüklendi"));
      } }, LX("Заменить прогресс", "Прогресті ауыстыру", "İlerlemeyi değiştir")),
      h("button", { class: "btn ghost", type: "button", onclick: () => { clearPreview(); message(LX("Восстановление отменено.", "Қалпына келтіру тоқтатылды.", "Geri yükleme iptal edildi.")); } }, T("cancel"))));
    message(LX("Файл проверен. Прогресс ещё не изменён.", "Файл тексерілді. Прогресс әлі өзгерген жоқ.", "Dosya kontrol edildi. İlerleme henüz değiştirilmedi."));
    preview.focus({ preventScroll: true });
    routeDelay(() => { if (preview.isConnected && !preview.hidden) preview.scrollIntoView({ block: "start", behavior: "instant" }); }, 0);
  };
  const input = h("input", { type: "file", accept: ".json,application/json", hidden: "", "aria-label": LX("Файл прогресса Iqra", "Iqra прогресс файлы", "Iqra ilerleme dosyası") });
  const select = h("button", { class: "btn ghost backup-select", type: "button", onclick: () => input.click(), html: icon("upload") + esc(LX("Восстановить из файла", "Файлдан қалпына келтіру", "Dosyadan geri yükle")) });
  input.onchange = async () => {
    const file = input.files?.[0]; if (!file) return;
    const token = ++request; clearPreview(); select.disabled = true;
    message(LX("Проверяем файл…", "Файл тексерілуде…", "Dosya kontrol ediliyor…"));
    try { if (file.size > BACKUP_MAX_BYTES) backupError("size"); const text = await file.text(); if (token === request && card.isConnected) prepare(text, file.name); }
    catch (e) { if (token === request && card.isConnected) errorMessage(e); }
    finally { if (token === request) { select.disabled = false; input.value = ""; } }
  };
  card.append(h("div", { class: "backup-actions" }, h("button", { class: "btn backup-export", type: "button", onclick: exportFile, html: icon("download") + esc(LX("Сохранить прогресс", "Прогресті сақтау", "İlerlemeyi yedekle")) }), select), input,
    h("p", { class: "muted small backup-includes" }, LX("В копии: уроки, задания, результаты, повторение и ошибки, закладки, заучивание и счётчики зикра, звёзды уроков, викторина, имя и город. Аудио для офлайн-режима скачайте на новом устройстве.", "Көшірмеде: сабақтар, тапсырмалар, нәтижелер, қайталау және қателер, бетбелгілер, жаттау және зікір санауыштары, сабақ жұлдыздары, викторина, атыңыз бен қала. Офлайн аудионы жаңа құрылғыда қайта жүктеңіз.", "Yedek; dersler, görevler, sonuçlar, tekrarlar ve hatalar, yer imleri, ezber ve zikir sayaçları, ders yıldızları, bilgi yarışması, adınız ve şehriniz. Çevrimdışı sesleri yeni cihazda yeniden indirin.")), status, preview);
  try { if (localStorage.getItem(BACKUP_PREVIOUS_KEY)) card.append(h("button", { class: "backup-undo", type: "button", onclick: () => {
    try { clearPreview(); prepare(localStorage.getItem(BACKUP_PREVIOUS_KEY), LX("Копия перед последним восстановлением", "Соңғы қалпына келтіру алдындағы көшірме", "Son geri yüklemeden önceki yedek")); }
    catch (e) { errorMessage(e); }
  } }, LX("Вернуть предыдущий прогресс", "Алдыңғы прогресті қайтару", "Önceki ilerlemeye dön"))); } catch {}
  onRouteLeave(() => { request++; });
  return card;
}


/* ═════════════ профиль ═════════════ */
const BADGE_IC = { first: "learn", m1: "ab", m2: "stand", m3: "rule", m4: "star", s3: "flame", s7: "flame", s30: "flame", t100: "target", perfect: "check", fatiha: "stand", hifz5: "star" };
const BADGE_PIC = { first: "nagrada-pervyy-shag", s3: "nagrada-tri-dnya", s7: "nagrada-nedelya", m1: "nagrada-alfavit", fatiha: "nagrada-fatiha", t100: "nagrada-trenirovka", perfect: "nagrada-bez-oshibok", m2: "nagrada-chtec", s30: "nagrada-mesyac", m3: "nagrada-tadzhvid", hifz5: "nagrada-pyat-sur", m4: "nagrada-put-chteca" };
// награда картинкой; не полученная — та же картинка, серая, с замком
const badgePic = (id, got) => pic(BADGE_PIC[id], null, got ? "" : "pic-off") + (got ? badgeIcon(id).replace("<svg ", '<svg class="pic-fb" ').replace('<span class="ar"', '<span class="ar pic-fb"') : icon("lock", "pic-lock"));
// цветные иконки, нарисованы кодом в стиле картинок из img/ui (палитра сайта, одинаково в обеих темах)
const CI = {
  calendar: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="6.5" width="24" height="21.5" rx="4" fill="#F4F1E8" stroke="#0F5A47" stroke-width="1.6"/><path d="M4 10.5a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v3H4z" fill="#0F5A47"/><rect x="9" y="3.5" width="2.8" height="6.5" rx="1.4" fill="#C4914E"/><rect x="20.2" y="3.5" width="2.8" height="6.5" rx="1.4" fill="#C4914E"/><rect x="8" y="16.5" width="3.4" height="3" rx=".9" fill="#7FD1AE"/><rect x="8" y="21.5" width="3.4" height="3" rx=".9" fill="#7FD1AE"/><rect x="14.3" y="16.5" width="3.4" height="3" rx=".9" fill="#7FD1AE"/><rect x="14.3" y="21.5" width="3.4" height="3" rx=".9" fill="#7FD1AE"/><rect x="20.6" y="16.5" width="3.4" height="3" rx=".9" fill="#7FD1AE"/><rect x="20.6" y="21.5" width="3.4" height="3" rx=".9" fill="#E2B877" stroke="#C4914E" stroke-width=".7"/></svg>',
  star: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16.0,2.5 19.7,7.0 25.5,6.5 25.0,12.3 29.5,16.0 25.0,19.7 25.5,25.5 19.7,25.0 16.0,29.5 12.3,25.0 6.5,25.5 7.0,19.7 2.5,16.0 7.0,12.3 6.5,6.5 12.3,7.0" fill="#E2B877" stroke="#C4914E" stroke-width="1" stroke-linejoin="round"/><circle cx="16" cy="16" r="6" fill="#0F5A47"/><polygon points="16.0,12.4 16.8,14.0 18.5,13.5 18.0,15.2 19.6,16.0 18.0,16.8 18.5,18.5 16.8,18.0 16.0,19.6 15.2,18.0 13.5,18.5 14.0,16.8 12.4,16.0 14.0,15.2 13.5,13.5 15.2,14.0" fill="#F4F1E8" stroke="#F4F1E8" stroke-width="0.2" stroke-linejoin="round"/></svg>',
  quiz: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="7" width="16" height="21" rx="3" fill="#7FD1AE" transform="rotate(-10 13 17.5)"/><rect x="10" y="4.5" width="17" height="22" rx="3.2" fill="#F4F1E8" stroke="#0F5A47" stroke-width="1.6"/><path d="M15.8 12.1a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.5 1.1-1.5 2.1v.6" fill="none" stroke="#0F5A47" stroke-width="2.2" stroke-linecap="round"/><circle cx="18.5" cy="20.7" r="1.3" fill="#0F5A47"/><circle cx="25.5" cy="7" r="3.4" fill="#E2B877" stroke="#C4914E" stroke-width=".8"/></svg>',
  moon: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20.5 4.5a12 12 0 1 0 7 19.5A10 10 0 0 1 20.5 4.5z" fill="#E2B877" stroke="#C4914E" stroke-width="1.1" stroke-linejoin="round"/><polygon points="23.5,6.0 24.1,7.5 25.6,6.9 25.0,8.4 26.5,9.0 25.0,9.6 25.6,11.1 24.1,10.5 23.5,12.0 22.9,10.5 21.4,11.1 22.0,9.6 20.5,9.0 22.0,8.4 21.4,6.9 22.9,7.5" fill="#F4F1E8" stroke="#C4914E" stroke-width="0.6" stroke-linejoin="round"/><circle cx="26.5" cy="15.5" r="1.1" fill="#7FD1AE"/></svg>',
  sun: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6.8" fill="#E2B877" stroke="#C4914E" stroke-width="1.1"/><path d="M26.0 16.0L29.2 16.0" stroke="#0F5A47" stroke-width="2.2" stroke-linecap="round"/><path d="M23.1 23.1L25.3 25.3" stroke="#C4914E" stroke-width="2.2" stroke-linecap="round"/><path d="M16.0 26.0L16.0 29.2" stroke="#0F5A47" stroke-width="2.2" stroke-linecap="round"/><path d="M8.9 23.1L6.7 25.3" stroke="#C4914E" stroke-width="2.2" stroke-linecap="round"/><path d="M6.0 16.0L2.8 16.0" stroke="#0F5A47" stroke-width="2.2" stroke-linecap="round"/><path d="M8.9 8.9L6.7 6.7" stroke="#C4914E" stroke-width="2.2" stroke-linecap="round"/><path d="M16.0 6.0L16.0 2.8" stroke="#0F5A47" stroke-width="2.2" stroke-linecap="round"/><path d="M23.1 8.9L25.3 6.7" stroke="#C4914E" stroke-width="2.2" stroke-linecap="round"/></svg>',
  share: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 15v9a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-9" fill="#F4F1E8" stroke="#0F5A47" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 19V4.5M10.5 10 16 4.5 21.5 10" fill="none" stroke="#C4914E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  help: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6.5 5h19a3.5 3.5 0 0 1 3.5 3.5v12a3.5 3.5 0 0 1-3.5 3.5H14l-6 4.5V24H6.5A3.5 3.5 0 0 1 3 20.5v-12A3.5 3.5 0 0 1 6.5 5z" fill="#0F5A47"/><path d="M13.3 11.4a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.5 1.1-1.5 2.1v.6" fill="none" stroke="#E2B877" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="20" r="1.3" fill="#E2B877"/></svg>',
  mail: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3.5" y="7" width="25" height="18" rx="3" fill="#F4F1E8" stroke="#0F5A47" stroke-width="1.6"/><path d="M4.5 8.5 16 17.5l11.5-9" fill="none" stroke="#0F5A47" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="18" r="3.4" fill="#C4914E" stroke="#E2B877" stroke-width="1"/></svg>',
  phone: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="8" y="3" width="16" height="26" rx="4" fill="#0F5A47"/><rect x="10.3" y="6.5" width="11.4" height="17.5" rx="1.6" fill="#F4F1E8"/><path d="M16 9.5v8M12.8 14.8 16 18l3.2-3.2" fill="none" stroke="#C4914E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="26.4" r="1.1" fill="#7FD1AE"/></svg>',
  play: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#0F5A47"/><circle cx="16" cy="16" r="13" fill="none" stroke="#E2B877" stroke-width="1.2" stroke-dasharray="2 2.4"/><path d="M13 10.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4l-8.6-5.4a.8.8 0 0 0-1.2.7z" fill="#F4F1E8"/></svg>',
  bulb: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.5a9 9 0 0 0-5.3 16.3c.8.6 1.3 1.5 1.3 2.5v.7h8v-.7c0-1 .5-1.9 1.3-2.5A9 9 0 0 0 16 3.5z" fill="#E2B877" stroke="#C4914E" stroke-width="1.1"/><path d="M13.5 13.5 16 16l2.5-2.5M16 16v6" fill="none" stroke="#8A5A2B" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="12" y="23.5" width="8" height="2.6" rx="1.2" fill="#0F5A47"/><rect x="13.2" y="26.6" width="5.6" height="2.4" rx="1.2" fill="#3E7B5A"/><path d="M4 10.5 2.2 9.5M28 10.5l1.8-1M5.5 4.8 4 3.4M26.5 4.8 28 3.4" stroke="#7FD1AE" stroke-width="1.6" stroke-linecap="round"/></svg>',
  medal: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 3h5l2.6 9h-5zM22 3h-5l-2.6 9h5z" fill="#7FD1AE" stroke="#0F5A47" stroke-width=".9" stroke-linejoin="round"/><polygon points="16.0,10.5 18.8,13.7 23.1,13.4 22.8,17.7 26.0,20.5 22.8,23.3 23.1,27.6 18.8,27.3 16.0,30.5 13.2,27.3 8.9,27.6 9.2,23.3 6.0,20.5 9.2,17.7 8.9,13.4 13.2,13.7" fill="#E2B877" stroke="#C4914E" stroke-width="1" stroke-linejoin="round"/><circle cx="16" cy="20.5" r="5.2" fill="#0F5A47"/><polygon points="16.0,17.3 16.7,18.7 18.3,18.2 17.8,19.8 19.2,20.5 17.8,21.2 18.3,22.8 16.7,22.3 16.0,23.7 15.3,22.3 13.7,22.8 14.2,21.2 12.8,20.5 14.2,19.8 13.7,18.2 15.3,18.7" fill="#F4F1E8" stroke="#F4F1E8" stroke-width="0.2" stroke-linejoin="round"/></svg>',
  drop: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.5c4.6 6 8.5 10.6 8.5 15.5a8.5 8.5 0 0 1-17 0C7.5 14.1 11.4 9.5 16 3.5z" fill="#7FD1AE" stroke="#0F5A47" stroke-width="1.6" stroke-linejoin="round"/><path d="M11.8 19.3a4.4 4.4 0 0 0 3.7 4.3" fill="none" stroke="#F4F1E8" stroke-width="2" stroke-linecap="round"/></svg>',
};
const NZ_PIC = { quran: "ic-koran", beads: "ic-zikr", learn: "ic-moi-ayaty" };
const cic = n => CI[n] || PF_IC[n] || icon(n);
const PF_IC = {
  repeat: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="8" width="17" height="21" rx="3.2" fill="#7FD1AE" transform="rotate(-9 12.5 18.5)"/><rect x="9" y="4.5" width="17" height="21" rx="3.2" fill="#F4F1E8" stroke="#0F5A47" stroke-width="1.8"/><path d="M17.5 9.6l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#E2B877" stroke="#C4914E" stroke-width=".6" stroke-linejoin="round"/><path d="M12.5 19.6h10M12.5 22.3h7" stroke="#0F5A47" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/><circle cx="24.2" cy="24.4" r="6.4" fill="#0F5A47" stroke="#F4F1E8" stroke-width="1.4"/><path d="M27 24.4a2.8 2.8 0 1 1-.9-2.1" fill="none" stroke="#E2B877" stroke-width="1.6" stroke-linecap="round"/><path d="M26.6 20.2v2.4h-2.4" fill="none" stroke="#E2B877" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  target: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="15" cy="17" r="12.5" fill="#0F5A47"/><circle cx="15" cy="17" r="9" fill="#F4F1E8"/><circle cx="15" cy="17" r="5.6" fill="#3E7B5A"/><circle cx="15" cy="17" r="2.3" fill="#F4F1E8"/><path d="M15 17 27 5" stroke="#C4914E" stroke-width="2.2" stroke-linecap="round"/><path d="M24.2 4.2 27 5l.8 2.8M22.5 5.9l2.4.4.4 2.4" fill="none" stroke="#E2B877" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="5" r="2" fill="#C4914E"/><path d="M16 6c-4.8 0-7.8 3.7-7.8 8.4v5L5.6 23h20.8l-2.6-3.6v-5C23.8 9.7 20.8 6 16 6z" fill="#E2B877"/><path d="M16 6c3.1.6 5 3.8 5 8.4v5l2.6 3.6h2.8l-2.6-3.6v-5C23.8 9.7 20.8 6 16 6z" fill="#C4914E" opacity=".55"/><rect x="5" y="22" width="22" height="3" rx="1.5" fill="#C4914E"/><circle cx="16" cy="27.3" r="2.6" fill="#0F5A47"/><path d="M26.2 6.8a8 8 0 0 1 2.4 5M5.8 6.8a8 8 0 0 0-2.4 5" fill="none" stroke="#3E7B5A" stroke-width="1.6" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="15" cy="17" r="12" fill="#0F5A47"/><ellipse cx="15" cy="17" rx="5" ry="12" fill="none" stroke="#7FD1AE" stroke-width="1.5"/><path d="M3.4 13.5h23.2M3.4 20.5h23.2M15 5v24" fill="none" stroke="#7FD1AE" stroke-width="1.5"/><circle cx="15" cy="17" r="12" fill="none" stroke="#3E7B5A" stroke-width="1.2"/><path d="M27.6 2.8a4.6 4.6 0 1 0 1.8 7.6 3.7 3.7 0 1 1-1.8-7.6z" fill="#E2B877" stroke="#C4914E" stroke-width=".7"/></svg>',
};
const badgeIcon = id => BADGE_IC[id] === "ab" ? '<span class="ar" lang="ar">أ ب</span>' : icon(BADGE_IC[id] || "star");
function arzRow(showDemo = true) {
  const ru = S.lang === "ru";
  const out = h("span", { class: "num arz-v" }, Math.round((S.arz || 1) * 100) + "%");
  const r = h("input", { type: "range", min: "0.8", max: "1.6", step: "0.1", value: String(S.arz || 1), "aria-label": LX("Размер арабского текста", "Араб мәтінінің өлшемі", "Arapça metin boyutu") });
  r.oninput = () => { S.arz = +r.value; applyArz(); out.textContent = Math.round(S.arz * 100) + "%"; };
  r.onchange = () => save();
  return h("div", { class: "arz" }, h("div", { class: "setrow" }, h("span", {}, LX("Размер арабского текста", "Араб мәтінінің өлшемі", "Arapça metin boyutu")), out), r,
    showDemo ? h("p", { class: "ar arz-demo", lang: "ar" }, "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ") : null);
}
function profileInitial(name, locale = S.lang) {
  const first = String(name || "").trim().normalize("NFC").match(/[\p{L}\p{N}]/u);
  return first ? first[0].toLocaleUpperCase(locale) : "?";
}
function nameInitials(nm) { return cleanName(nm).split(" ").filter(Boolean).slice(0, 2).map(w => profileInitial(w)).join("") || "?"; }
// вход убран 26.12.2026. Кто входил раньше: имя из прежнего аккаунта, если браузер его помнит, переходит в профиль, запись о входе
// в этом браузере стираем. Прогресс на устройстве не трогаем, облако тоже
async function takeOldName() {
  const HINT = "iqra.authHint", hint = lsGet(HINT); let name = "";
  try {
    const dbs = indexedDB.databases ? await indexedDB.databases() : hint ? [{ name: "firebaseLocalStorageDb" }] : [];
    if (dbs.some(x => x.name === "firebaseLocalStorageDb")) name = await new Promise(ok => {
      const rq = indexedDB.open("firebaseLocalStorageDb");
      rq.onerror = rq.onblocked = () => ok(""); rq.onupgradeneeded = () => rq.transaction.abort(); // базы нет: не создаём
      rq.onsuccess = () => {
        const db = rq.result; db.onversionchange = () => db.close();
        if (!db.objectStoreNames.contains("firebaseLocalStorage")) { db.close(); return ok(""); }
        const tx = db.transaction("firebaseLocalStorage", "readwrite"), st = tx.objectStore("firebaseLocalStorage"), all = st.getAll(); let nm = "";
        all.onsuccess = () => { for (const r of all.result) if (r && r.value && r.value.uid && /^firebase:authUser:AIzaSyBCERUxvW1fwvL/.test(r.fbase_key)) { nm = r.value.displayName || nm; st.delete(r.fbase_key); } };
        tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); ok(nm); };
      };
    });
  } catch (e) {}
  if (!name && hint && /\S\s+\S/.test(hint.n || "")) name = hint.n; // без пробела там могло быть начало адреса почты
  if (cleanName(name) && !cleanName(S.certName)) { S.certName = cleanName(name); save(); if (/^#\/me/.test(location.hash) && !$(".pf-nf")) route(); }
  if (hint) { try { localStorage.removeItem(HINT); } catch (e) {} }
}
// имя в профиле: по желанию, только на этом устройстве; само встаёт в сертификат
function profileName(top, info) {
  const show = focus => {
    const nm = cleanName(S.certName), ask = LX("Как вас зовут?", "Атыңыз кім?", "Adınız nedir?");
    const pen = h("button", { class: "pf-pen", type: "button", "aria-label": nm ? LX("Изменить имя", "Атты өзгерту", "Adı değiştir") : LX("Написать имя", "Атты жазу", "Adınızı yazın"), html: icon("pencil"), onclick: edit });
    top.className = "pf-top";
    top.replaceChildren(h("span", { class: "pf-ava", "aria-hidden": "true", html: nm ? esc(nameInitials(nm)) : icon("user") }),
      h("div", { class: "pf-id" }, h("h1", { class: nm ? (nm.length > 12 ? "long" : null) : "ask", onclick: nm ? null : edit }, nm || ask), ...info()), pen);
    if (focus) pen.focus({ preventScroll: true });
  };
  const edit = () => {
    const inp = h("input", { type: "text", value: S.certName || "", maxlength: "60", autocomplete: "name", autocapitalize: "words", enterkeyhint: "done", placeholder: LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad"), "aria-label": LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad") });
    const form = h("form", { class: "pf-nf" }, h("b", {}, LX("Как вас зовут?", "Атыңыз кім?", "Adınız nedir?")), inp,
      h("small", {}, LX("Для сертификата, по желанию. Имя остаётся на этом устройстве и никуда не отправляется.", "Сертификат үшін, қалауыңызша. Атыңыз осы құрылғыда қалады, ешқайда жіберілмейді.", "Sertifika için, isteğe bağlı. Adınız bu cihazda kalır, hiçbir yere gönderilmez.")),
      h("div", { class: "row" }, h("button", { class: "btn", type: "submit" }, LX("Готово", "Дайын", "Tamam")), h("button", { class: "btn ghost", type: "button", onclick: () => show(true) }, T("cancel"))));
    form.onsubmit = e => { e.preventDefault(); S.certName = cleanName(inp.value); save(); show(true); };
    inp.onkeydown = e => { if (e.key === "Escape") show(true); };
    top.className = "pf-top edit"; top.replaceChildren(form); inp.focus({ preventScroll: true });
  };
  show();
}
function pageMe(v) {
  moveSay();
  const lv = levelOf(S.xp), [lo, hi] = levelBounds(lv);
  const pct = ((S.xp - lo) / (hi - lo) * 100).toFixed(0);
  const wrap = h("div", { class: "read pf" });
  // карточка: имя для сертификата (по желанию, только на устройстве), уровень; под чертой — три цифры
  const top = h("div", { class: "pf-top" });
  const memN = CORE.suras.filter(s => suraMemorized(s.n)).length, dc = doneCount(), got = BADGES.filter(b => S.badges[b[0]]).length;
  const num = (href, n, label) => h(href ? "a" : "div", href ? { href } : {}, h("b", { class: "num" }, String(n)), h("small", {}, label));
  const card = h("section", { class: "pf-card" }, top,
    h("div", { class: "pf-nums" },
      num("#/course", dc, LX(`${plRu(dc, "урок", "урока", "уроков")} из ${COURSE.lessons.length}`, `сабақ / ${COURSE.lessons.length}`, `ders / ${COURSE.lessons.length}`)),
      num("#/suras/hifz", memN, LX(plRu(memN, "сура наизусть", "суры наизусть", "сур наизусть"), "сүре жатқа", "sure ezber")),
      num(null, got, LX(plRu(got, "награда", "награды", "наград"), "марапат", "ödül"))));
  profileName(top, () => [h("p", {}, `${T("level")} ${lv} · ${S.xp} ${T("xp")}`), h("div", { class: "pf-bar" }, h("i", { style: `width:${pct}%` }))]);
  // сегодня: кольцо цели дня и неделя
  const todayX = S.days[today()] || 0, left = Math.max(0, S.goal - todayX);
  const R = 40, C = 2 * Math.PI * R, fr = Math.min(1, todayX / S.goal);
  const ring = h("div", { class: "pf-ring", role: "img", "aria-label": `${todayX} / ${S.goal}`, html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="tr"/><circle cx="50" cy="50" r="${R}" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - fr)).toFixed(1)}" transform="rotate(-90 50 50)"/></svg><b class="num">${todayX}</b><small>${esc(LX("из", "/", "/"))} ${S.goal}</small>` });
  const days = L(UI.dayNames);
  const wk = h("div", { class: "pf-week" });
  const d0 = new Date(); d0.setDate(d0.getDate() - (d0.getDay() + 6) % 7);
  for (let i = 0; i < 7; i++) {
    const d = new Date(d0); d.setDate(d0.getDate() + i);
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const on = (S.days[k] || 0) > 0;
    wk.append(h("div", { class: (on ? "on" : "") + (k === today() ? " now" : "") }, h("i", { html: on ? icon("check") : "" }), days[i]));
  }
  const todayCard = h("section", { class: "pf-today" }, ring, h("div", { class: "pf-td" }, h("h2", {}, LX("Сегодня", "Бүгін", "Bugün")),
    h("p", {}, left ? LX(`Ещё ${left} ${plRu(left, "очко", "очка", "очков")} до цели`, `Мақсатқа дейін ${left} ұпай`, `Hedefe ${left} puan kaldı`) : LX("Цель дня выполнена", "Күндік мақсат орындалды", "Günlük hedef tamam")), wk));
  // награды: ряд значков от простого к сложному, «Все» — окно со всеми и условиями
  const awRow = h("div", { class: "pf-aw" }, BADGES.map(([id, , n3]) => h("div", { class: "b" + (S.badges[id] ? " on" : "") }, h("i", { class: "has-pic", html: badgePic(id, S.badges[id]) }), L({ kk: n3[0], ru: n3[1], tr: n3[2] }))));
  const allAw = () => openSheet(LX("Награды", "Марапаттар", "Ödüller"), h("div", { class: "awards all" }, BADGES.map(([id, , n3, desc]) =>
    h("div", { class: "award" + (S.badges[id] ? " on" : ""), html: `<span class="aw-ic has-pic">${badgePic(id, S.badges[id])}</span><b>${esc(L({ kk: n3[0], ru: n3[1], tr: n3[2] }))}</b><small>${esc(L({ kk: desc[0], ru: desc[1], tr: desc[2] }))}</small>` }))));
  const awCard = h("section", { class: "pf-awc" }, h("div", { class: "pf-h" }, h("h2", {}, LX("Награды", "Марапаттар", "Ödüller")),
    h("button", { class: "linkbtn", type: "button", onclick: allAw }, `${got} ${LX("из", "/", "/")} ${BADGES.length} · ${LX("Все", "Барлығы", "Tümü")}`)), awRow);
  // повторить: три плитки-иконки с числом
  const due = rvDue().length, mis = mistakeEntries(S).length, bm = Object.keys(S.bm || {}).length;
  const PQ_PIC = { alert: "ic-oshibki", bookmark: "ic-moi-ayaty" };
  const tile = (href, ic, label, n) => h("a", { class: "pf-q", href }, h("span", { class: "pf-qi has-pic" + (PQ_PIC[ic] ? "" : " c"), html: PQ_PIC[ic] ? pic(PQ_PIC[ic], ic) : PF_IC[ic] }, h("em", { class: n ? "on" : "" }, String(n))), label);
  const rep = h("div", { class: "pf-sec" }, h("h3", { class: "pf-st" }, LX("Повторить", "Қайталау", "Tekrar")), h("div", { class: "pf-qs" },
    tile(due ? "#/review" : "#/practice", "repeat", LX("Повторение", "Қайталау", "Tekrar"), due),
    tile("#/mistakes", "alert", LX("Ошибки", "Қателер", "Hatalar"), mis),
    tile("#/bookmarks", "bookmark", LX("Мои аяты", "Аяттарым", "Ayetlerim"), bm)));
  // настройки: строки открывают окно с самой настройкой
  const goalName = { 15: T("goals"), 30: T("goalm"), 60: T("goalh") }[S.goal] || "";
  const PF_PIC = { target: "target", pfsave: "pfsave", pfdel: "pfdel" }; // строки профиля с картинкой из меню «Ещё»
  const row = (ic, label, val, fn) => h("button", { class: "pf-row", type: "button", onclick: fn }, h("span", { class: "ic" + (PF_PIC[ic] ? " c pf-mic" : PF_IC[ic] ? " c" : ""), html: PF_PIC[ic] ? mic(PF_PIC[ic]) : PF_IC[ic] || icon(ic) }), h("span", { class: "t" }, h("b", {}, label), h("small", {}, val)), h("span", { class: "ch", html: icon("chev") }));
  const goalSheet = (instant = false) => openSheet(T("dailyGoal"), h("div", { class: "stack" }, h("p", { class: "muted small" }, LX("Сколько очков в день вы хотите набирать. Очки дают уроки, тренажёры и повторение.", "Күніне қанша ұпай жинағыңыз келеді. Ұпайды сабақтар, жаттықтырғыштар және қайталау береді.", "Günde kaç puan toplamak istiyorsunuz. Puanlar dersler, alıştırmalar ve tekrarlardan gelir.")),
    h("div", { class: "seg goal-seg" }, [[15, "goals"], [30, "goalm"], [60, "goalh"]].map(([g, k]) => h("button", { type: "button", "aria-pressed": String(S.goal === g), onclick: async () => { if (S.goal === g) return; S.goal = g; save(); await rerender(); goalSheet(true); } }, h("b", {}, T(k)), h("small", {}, LX(`${g} ${plRu(g, "очко", "очка", "очков")}`, `${g} ұпай`, `${g} puan`)))))), instant);
  // перенос прогресса файлом: это единственный способ продолжить на другом устройстве
  const saveSheet = () => { const c = progressBackupCard(); c.classList.add("bare"); c.querySelector("h2")?.remove(); c.querySelector("p").prepend(T("savedHere") + " "); openSheet(LX("Сохранение прогресса", "Прогресті сақтау", "İlerlemeyi yedekle"), c); };
  // удаление: окно само и есть подтверждение, без второго нажатия ничего не стирается; язык, вид, напоминание и город остаются
  const delSheet = () => { const shut = openSheet(LX("Удаление прогресса", "Прогресті өшіру", "İlerlemeyi sil"), h("div", { class: "stack" }, h("p", { class: "pf-del-ask" }, T("resetAsk")),
    h("div", { class: "pf-del-b" }, h("button", { class: "btn ghost", type: "button", onclick: () => shut() }, T("cancel")),
      h("button", { class: "btn danger", type: "button", onclick: () => { const keep = { mvNo: S.mvNo || S.moved ? true : undefined, lang: S.lang, langManual: S.langManual, theme: S.theme, arz: S.arz, remT: S.remT, seen: S.seen, city: S.city, ptc: S.ptc, nzg: S.nzg, off: S.off, reciter: S.reciter, installed: S.installed, instOffer: S.instOffer }; S = Object.assign(blank(), keep); save(); toast(T("resetDone")); shell(); route(); } }, T("yesReset"))))); };
  const sets = h("div", { class: "pf-sec pf-set" }, h("h3", { class: "pf-st" }, LX("Цель и прогресс", "Мақсат пен прогресс", "Hedef ve ilerleme")), h("div", { class: "pf-list" },
    row("target", T("dailyGoal"), `${goalName} · ${S.goal}`, goalSheet),
    row("pfsave", LX("Сохранение прогресса", "Прогресті сақтау", "İlerlemeyi yedekle"), h("span", { class: "pf-w" }, LX("Файл для переноса", "Басқа құрылғыға файл", "Başka cihaz için dosya")), saveSheet),
    row("pfdel", LX("Удаление прогресса", "Прогресті өшіру", "İlerlemeyi sil"), h("span", { class: "pf-w" }, LX("С подтверждением", "Растау қажет", "Onay gerekir")), delSheet)));
  wrap.append(h("div", { class: "pf-grid" }, h("div", { class: "pf-col" }, card, todayCard), h("div", { class: "pf-col" }, awCard, rep), sets));
  v.append(wrap);
}
// свайп вниз закрывает нижнее окно (вход, праздник, настройки, меню «Ещё», выбор места).
// Пока палец тянет окно: анимации окна выключены, высота окна заморожена (адресная строка и dvh её не меняют),
// размытие под окном снято (иначе на телефоне окно дрожит при перерисовке), сдвиг применяется раз в кадр,
// браузер ничего не прокручивает. Окно не уходит ниже своей высоты. Отпустили — плавно уходит вниз из того места,
// где оно есть, или мягко возвращается. Жест не начинается, если содержимое окна уже прокручено вниз.
function sheetSwipe(back, card, close, ok = () => true) {
  let y0 = null, x0 = 0, drag = false, d = 0, h0 = 0, a0 = 0, rgb = "0,0,0", lastY = 0, lastT = 0, v = 0, timer = 0, raf = 0;
  const scrolled = t => { for (let el = t; el; el = el.parentElement) { if (el.scrollTop > 0) return true; if (el === card) return false; } return false; };
  const paint = () => { raf = 0; card.style.translate = `0 ${d.toFixed(1)}px`; if (a0) back.style.backgroundColor = `rgba(${rgb},${(a0 * (1 - Math.min(1, Math.max(0, d) / (h0 || 1)))).toFixed(3)})`; };
  const reset = () => { card.style.transition = card.style.translate = card.style.maxHeight = back.style.transition = back.style.backgroundColor = ""; card.classList.remove("dragging"); };
  // касания по затемнённому фону не двигают страницу и адресную строку браузера
  back.addEventListener("touchmove", e => { if (e.target === back && e.cancelable) e.preventDefault(); }, { passive: false });
  card.addEventListener("touchstart", e => {
    y0 = null; drag = false;
    if (e.touches.length !== 1 || !ok() || scrolled(e.target)) return;
    y0 = lastY = e.touches[0].clientY; x0 = e.touches[0].clientX; lastT = e.timeStamp; v = 0;
  }, { passive: true });
  card.addEventListener("touchmove", e => {
    if (y0 == null) return;
    const t = e.touches[0], dy = t.clientY - y0, dx = t.clientX - x0;
    if (!drag) {
      if (dy < -6 || Math.abs(dx) > Math.abs(dy) + 4) { y0 = null; return; } // вверх или вбок — обычная прокрутка
      if (dy > 0 && e.cancelable) e.preventDefault(); // палец пошёл вниз от верха окна: браузер не начинает свою прокрутку
      if (dy < 8) return;
      clearTimeout(timer); drag = true; y0 = t.clientY; h0 = card.offsetHeight;
      const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(back).backgroundColor), c = m ? m[1].split(",") : [];
      a0 = c.length > 3 ? +c[3] : c.length ? 1 : 0; rgb = c.slice(0, 3).join(",") || "0,0,0";
      card.style.maxHeight = h0 + "px"; card.style.transition = "none"; back.style.transition = "none"; card.classList.add("dragging");
    }
    if (e.cancelable) e.preventDefault();
    const raw = t.clientY - y0; d = raw >= 0 ? Math.min(raw, h0) : Math.max(raw / 6, -24); // вверх окно почти не тянется
    if (!raf) raf = requestAnimationFrame(paint);
    const dt = e.timeStamp - lastT; if (dt > 0) v = 0.7 * ((t.clientY - lastY) / dt) + 0.3 * v; lastY = t.clientY; lastT = e.timeStamp;
  }, { passive: false });
  const end = () => {
    if (y0 == null) return; y0 = null; if (!drag) return; drag = false;
    if (raf) { cancelAnimationFrame(raf); paint(); }
    void card.offsetHeight; // зафиксировать текущее место, чтобы уход или возврат начались ровно из него
    if (d > Math.min(130, h0 * 0.3) || (v > 0.5 && d > 24)) {
      const left = Math.max(0, h0 + 40 - d), ms = Math.round(Math.max(160, Math.min(320, left / Math.max(v, 1.2))));
      card.style.transition = `translate ${ms}ms cubic-bezier(.25,.8,.35,1)`; back.style.transition = `background-color ${ms}ms`;
      d = h0 + 40; paint();
      timer = setTimeout(() => close(true), ms + 20);
    } else {
      card.style.transition = "translate .32s cubic-bezier(.2,.9,.25,1)"; back.style.transition = "background-color .32s";
      d = 0; card.style.translate = "0 0"; back.style.backgroundColor = "";
      timer = setTimeout(reset, 340);
    }
    d = 0;
  };
  card.addEventListener("touchend", end); card.addEventListener("touchcancel", end);
}
// фокус при открытии — на само окно, а не на крестик: iPhone рисовал рамку фокуса на крестике, и он казался нажатым.
// С клавиатуры первый Tab ведёт на крестик, и рамка там видна как раньше
const focusSheet = card => { if (!card.isConnected || (card.contains(document.activeElement) && document.activeElement !== card)) return; card.tabIndex = -1; card.focus({ preventScroll: true }); };
// нижнее окно (на компьютере — по центру): заголовок, крестик, содержимое
function openSheet(title, body, instant = false) {
  // прежнее окно убираем, когда новое готово к показу: иначе при замене окна мелькнёт страница
  const oldSheet = document.querySelector(".auth-sheet");
  const back = h("div", { class: "auth-sheet", role: "dialog", "aria-modal": "true", "aria-label": title });
  const x = h("button", { class: "as-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close") });
  const card = h("div", { class: "as-card" }, h("div", { class: "as-grip", "aria-hidden": "true" }), h("div", { class: "as-top" }, h("h2", { class: "as-title" }, title), x), body);
  back.append(card);
  const prevFocus = document.activeElement;
  const onKey = e => { if (e.key === "Escape") close(); };
  let closed = false;
  function close(now) { if (closed) return; closed = true; document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("sheet-open"); if (!back.isConnected) return; if (now === true) back.remove(); else { back.classList.add("out"); setTimeout(() => back.remove(), 280); } try { prevFocus?.isConnected && prevFocus.focus({ preventScroll: true }); } catch (e) {} }
  x.onclick = close;
  back.addEventListener("pointerdown", e => { if (e.target === back) close(); });
  document.addEventListener("keydown", onKey);
  onRouteLeave(close);
  sheetSwipe(back, card, close);
  if (instant) back.classList.add("in", "now");
  // окно появляется, когда его картинки (иконки меню, картинки праздников) готовы — без пустых мест
  back.style.visibility = "hidden";
  document.body.append(back);
  document.documentElement.classList.add("sheet-open");
  const show = () => {
    if (oldSheet && oldSheet !== back) oldSheet.remove();
    if (closed) return;
    back.style.visibility = "";
    if (instant) setTimeout(() => back.classList.remove("now"), 60); else { void back.offsetWidth; requestAnimationFrame(() => back.classList.add("in")); }
    setTimeout(() => focusSheet(card), 50);
  };
  const wait = picsReady(card, 300); if (wait) wait.then(show); else show();
  return close;
}

/* ═════════════ запуск ═════════════ */
/* ═════════════ v117: меню «Ещё», календарь, таблица намазов, 99 имён, установка ═════════════ */
// плашка «НОВОЕ»: висит, пока человек не откроет раздел
const isNew = k => !(S.seen && S.seen[k]);
function markSeen(k) { S.seen = S.seen || {}; if (S.seen[k]) return; S.seen[k] = today(); save(); syncNewBadges(); }
const newTag = () => h("span", { class: "new-tag" }, LX("НОВОЕ", "ЖАҢА", "YENİ"));
function syncNewBadges() {
  $$("[data-new]").forEach(el => { el.querySelector(":scope > .new-tag")?.remove(); if (isNew(el.dataset.new)) el.append(newTag()); });
}

/* ───── установка на телефон ───── */
let BIP = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); BIP = e; });
addEventListener("appinstalled", () => { BIP = null; S.installed = today(); save(); $(".inst-strip")?.remove(); });
const isStandalone = () => !!((globalThis.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true);
const isTouchDevice = () => !!(globalThis.matchMedia && matchMedia("(pointer: coarse)").matches);
const canOfferInstall = () => isTouchDevice() && !isStandalone() && !S.installed;
async function installApp() {
  if (BIP) { const p = BIP; BIP = null; try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === "accepted") { S.installed = today(); save(); } } catch (e) {} return; }
  const steps = isIOS()
    ? [LX("Откройте сайт в Safari.", "Сайтты Safari-де ашыңыз.", "Siteyi Safari'de açın."),
      LX("Нажмите «Поделиться» внизу экрана (квадрат со стрелкой).", "Экранның төменгі жағындағы «Бөлісу» батырмасын басыңыз (бағыттамасы бар шаршы).", "Alttaki «Paylaş» düğmesine dokunun (oklu kare)."),
      LX("Выберите «На экран „Домой“».", "«Басты экранға» тармағын таңдаңыз.", "«Ana Ekrana Ekle»yi seçin."),
      LX("Нажмите «Добавить» — иконка Iqra появится рядом с приложениями.", "«Қосу» батырмасын басыңыз — Iqra белгішесі қолданбалардың қасында пайда болады.", "«Ekle»ye dokunun — Iqra simgesi uygulamaların yanında görünür.")]
    : [LX("Откройте меню браузера ⋮ (вверху справа).", "Браузер мәзірін ⋮ ашыңыз (жоғарғы оң жақта).", "Tarayıcı menüsünü ⋮ açın (sağ üstte)."),
      LX("Выберите «Установить приложение» или «Добавить на главный экран».", "«Қолданбаны орнату» немесе «Басты экранға қосу» тармағын таңдаңыз.", "«Uygulamayı yükle» veya «Ana ekrana ekle»yi seçin."),
      LX("Подтвердите — иконка Iqra появится на главном экране.", "Растаңыз — Iqra белгішесі басты экранда пайда болады.", "Onaylayın — Iqra simgesi ana ekranda görünür.")];
  openSheet(LX("Установить Iqra", "Iqra орнату", "Iqra'yı yükle"), h("div", { class: "stack" },
    h("p", { class: "muted small" }, LX("Iqra будет открываться с главного экрана, как приложение, — без адресной строки и быстрее.", "Iqra басты экраннан қолданба сияқты ашылады — мекенжай жолынсыз әрі жылдамырақ.", "Iqra ana ekrandan bir uygulama gibi açılır — adres çubuğu olmadan ve daha hızlı.")),
    h("ol", { class: "inst-steps" }, steps.map((t, i) => h("li", {}, h("span", { class: "num" }, String(i + 1)), h("span", {}, t))))));
}
// полоска один раз после первого пройденного урока — только на телефоне и планшете
function maybeInstallStrip() {
  if (S.instOffer || !canOfferInstall() || $(".inst-strip, .mv-strip")) return;
  if (!Object.values(S.lessons || {}).some(x => x && x.done)) return;
  S.instOffer = today(); save();
  const strip = h("div", { class: "inst-strip glass-ui", role: "dialog", "aria-label": LX("Установить Iqra", "Iqra орнату", "Iqra'yı yükle") });
  const close = () => { strip.classList.add("out"); setTimeout(() => strip.remove(), 260); };
  strip.append(h("span", { class: "is-ic", html: icon("phone") }),
    h("span", { class: "is-t" }, h("b", {}, LX("Установить Iqra?", "Iqra орнату керек пе?", "Iqra yüklensin mi?")), h("small", {}, LX("Будет открываться с главного экрана", "Басты экраннан ашылады", "Ana ekrandan açılır"))),
    h("button", { class: "is-yes", type: "button", onclick: () => { close(); installApp(); } }, LX("Да", "Иә", "Evet")),
    h("button", { class: "is-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close"), onclick: close }));
  document.body.append(strip);
  requestAnimationFrame(() => strip.classList.add("in"));
  setTimeout(() => { if (strip.isConnected) close(); }, 9000);
}

/* ───── поделиться ───── */
const SITE_URL = "https://quraniqra.com/";
async function shareIqra() {
  const text = LX("Iqra — учимся читать Коран с нуля", "Iqra — Құранды нөлден оқып үйрену", "Iqra — Kur'an okumayı sıfırdan öğreniyoruz");
  if (navigator.share) { try { await navigator.share({ title: "Iqra", text, url: SITE_URL }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(SITE_URL); toast(LX("Ссылка скопирована", "Сілтеме көшірілді", "Bağlantı kopyalandı")); } catch (e) { toast(SITE_URL); }
}
const INSTAGRAM = "https://www.instagram.com/iqra.quran.official/";

/* ───── 99 имён ───── */
let N99 = null;
const loadNames = () => N99 || (N99 = fetchJSON("data/names99.json").then(j => j.n).catch(e => { N99 = null; throw e; }));
const nameIdxOfDay = () => ((AOD_DAY() % 99) + 99) % 99;
const nameTl = n => LX(n[1], n[2], n[3]), nameMean = n => LX(n[4], n[5], n[6]);
// длинные имена (№ 84 и 85) пишутся мельче, чтобы помещались в карточку и в ячейку списка
const arLen = s => s.length > 20 ? " ar-l" : s.length > 15 ? " ar-m" : "";
let N99_MODE = null, N99_I = null;
async function pageNames(v) {
  markSeen("names");
  const info = h("button", { class: "iconbtn n99-info", type: "button", "aria-label": LX("Об этом списке", "Бұл тізім туралы", "Bu liste hakkında"), html: icon("help"),
    onclick: () => openSheet(LX("Об этом списке", "Бұл тізім туралы", "Bu liste hakkında"), h("p", {}, LX("Список — самый распространённый, по хадису ат-Тирмизи (3507); сам перечень многие учёные считают слабым по цепочке, хотя имена взяты из Корана и Сунны. Значения переданы кратко — для глубокого понимания обращайтесь к толкованиям учёных.", "Тізім — ең кең тараған, ат-Тирмизи хадисі бойынша (3507); ғалымдардың көбі бұл тізімнің тізбегін әлсіз санайды, бірақ есімдер Құран мен Сүннеттен алынған. Мағыналары қысқаша — терең түсіну үшін ғалымдардың түсіндірмелеріне жүгініңіз.", "Liste en yaygın olan Tirmizî rivayetidir (3507); âlimlerin çoğu bu sayımın senedini zayıf sayar, ancak isimler Kur'an ve Sünnet'te geçer. Anlamlar kısaca verilmiştir; ayrıntı için âlimlerin şerhlerine başvurun."))) });
  v.append(backHead("#/", LX("99 имён Аллаха", "Алланың 99 есімі", "Esmâ-ül Hüsnâ"), LX("Аль-асма аль-хусна — прекраснейшие имена", "Әл-Асмаул-хусна — ең көркем есімдер", "Allah'ın en güzel isimleri"), info));
  let list; try { list = await loadNames(); } catch (e) { v.append(loadFail(LX("Не удалось загрузить. Проверьте интернет.", "Жүктеу мүмкін болмады. Интернетті тексеріңіз.", "Yüklenemedi. İnterneti kontrol edin."))); return; }
  if (!v.isConnected) return;
  const di = nameIdxOfDay();
  if (N99_I == null) N99_I = di;
  const seg = h("div", { class: "n99-seg", role: "tablist" });
  const body = h("div", { class: "n99-body" });
  const setMode = m => { N99_MODE = m; seg.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.m === m))); draw(); };
  [["deck", LX("Карточки", "Карточкалар", "Kartlar")], ["all", LX("Все имена", "Барлық есімдер", "Tüm isimler")]].forEach(([m, t]) => seg.append(h("button", { type: "button", role: "tab", "data-m": m, onclick: () => setMode(m) }, t)));
  v.append(seg, body);
  const draw = () => {
    if (N99_MODE === "all") {
      const d = list[di];
      swapIn(body, 
        h("section", { class: "n99-day" }, h("span", { class: "n99-k" }, LX("Имя дня", "Күннің есімі", "Günün ismi") + ` · ${di + 1} / 99`), h("div", { class: "n99-ar" + arLen(d[0]), lang: "ar" }, d[0]), h("b", {}, nameTl(d)), h("p", {}, nameMean(d))),
        h("ol", { class: "n99-grid" }, list.map((n, i) => h("li", {}, h("button", { type: "button", class: "n99-c" + (i === di ? " today" : ""), onclick: () => { N99_I = i; setMode("deck"); scrollTo(0, 0); } },
          h("i", { class: "num" }, String(i + 1)), h("span", { class: "n99-a" + arLen(n[0]), lang: "ar" }, n[0]), h("b", {}, nameTl(n)), h("small", {}, nameMean(n)))))));
      return;
    }
    // колода — настоящая стопка: нажатие — плавный переворот, как у карточек зикров; свайп или стрелки — листать.
    // Влево (свайп; стрелка и клавиша «вправо») — дальше: верхняя карточка уходит влево, а следующая, уже видная в стопке, достаётся из-под неё.
    // Вправо — назад: предыдущая возвращается слева, куда уходила, и ложится сверху. В покое и при перевороте стопка спрятана.
    const stage = h("div", { class: "deck" });
    let flip = false;
    const faceKids = (i, fl) => { const n = list[i]; return [h("span", { class: "dk-n" }, `${i + 1} ${LX("из", "/", "/")} 99` + (i === di ? " · " + LX("имя дня", "күннің есімі", "günün ismi") : "")),
      fl ? h("p", { class: "dk-m" }, nameMean(n)) : h("span", { class: "dk-a" + arLen(n[0]), lang: "ar" }, n[0]),
      h("b", {}, nameTl(n)),
      h("span", { class: "dk-h", html: icon("flip") + esc(fl ? LX("Нажмите — вернуть имя", "Басыңыз — есімге оралу", "Dokunun — isme dön") : LX("Нажмите — значение", "Басыңыз — мағынасы", "Dokunun — anlamı")) })]; };
    const face = h("span", { class: "dk-face" });
    const card = h("button", { type: "button", class: "dk", "aria-live": "polite" }, face);
    const uFace = h("span", { class: "dk-face" });
    const u1 = h("div", { class: "dk-under", "aria-hidden": "true" }, uFace), u2 = h("div", { class: "dk-under u2", "aria-hidden": "true" }, h("span", { class: "dk-face" }));
    const oFace = h("span", { class: "dk-face" }), over = h("div", { class: "dk-over", "aria-hidden": "true" }, oFace);
    const counter = h("em", { class: "num" });
    const todayBtn = h("button", { type: "button", class: "linkbtn dk-today", onclick: () => { if (N99_I !== di) go(di - N99_I); } }, LX("К имени дня", "Күннің есіміне", "Günün ismine"));
    const fill = () => {
      card.classList.toggle("flip", flip);
      face.replaceChildren(...faceKids(N99_I, flip));
      counter.textContent = `${N99_I + 1} / 99`; todayBtn.hidden = N99_I === di;
    };
    // переворот в две половины, как у зикров: карточка поворачивается до ребра, меняется сторона, и доворачивается обратно;
    // пока идёт поворот, новые нажатия не принимаются
    let flipLock = 0, flipTok = 0;
    const stopFlip = () => { flipTok++; flipLock = 0; if (face.getAnimations) face.getAnimations().forEach(a => a.cancel()); };
    const doFlip = () => {
      const now = Date.now(); if (now < flipLock) return; flipLock = now + 660;
      const tok = ++flipTok;
      if (!face.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { flip = !flip; fill(); return; }
      const P = "perspective(1100px) ";
      const a1 = face.animate([{ transform: P + "rotateY(0deg)" }, { transform: P + "rotateY(90deg) scale(.97)" }], { duration: 280, easing: "cubic-bezier(.45,0,.9,.6)" });
      a1.onfinish = () => { if (tok !== flipTok) return; flip = !flip; fill();
        face.animate([{ transform: P + "rotateY(-90deg) scale(.97)" }, { transform: P + "rotateY(0deg)" }], { duration: 340, easing: "cubic-bezier(.1,.4,.25,1)" }); };
    };
    // стопка: p от 0 (спрятана) до 1 (следующая карточка поднялась полностью)
    const reduce = () => !card.animate || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => stage.clientWidth || 360;
    const FAR = () => W() * -1.3; // место слева, куда уходит карточка и откуда она возвращается
    const pose = x => `translateX(${x.toFixed(1)}px) rotate(${(x / 40).toFixed(2)}deg)`;
    let underI = -1;
    const setUnder = i => { if (underI === i) return; underI = i; uFace.replaceChildren(...faceKids(i, false)); };
    const stack = (p, ms = 0) => {
      const tr = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.25,1),opacity ${Math.min(ms, 160)}ms` : "none";
      u1.style.transition = u2.style.transition = tr;
      const o = Math.min(1, p * 5);
      u1.style.opacity = o; u1.style.transform = `translateY(${(14 * (1 - p)).toFixed(1)}px) scale(${(0.93 + 0.07 * p).toFixed(3)})`;
      u2.style.opacity = (o * 0.55).toFixed(3); u2.style.transform = `translateY(${(26 - 12 * p).toFixed(1)}px) scale(${(0.86 + 0.07 * p).toFixed(3)})`;
    };
    const hideStack = () => stack(0);
    // возвращающаяся карточка: x — сколько ей осталось до места; она проявляется, пока не дошла до нынешней, и накрывает её уже непрозрачной
    let overI = -1, backX = 0;
    const seen = x => Math.max(0, Math.min(1, (x - FAR()) / (W() * 0.28)));
    const setOver = i => { if (overI === i) return; overI = i; oFace.replaceChildren(...faceKids(i, false)); };
    const setBack = x => { backX = x; over.style.transform = pose(x); over.style.opacity = seen(x).toFixed(3); };
    const hideOver = () => { over.style.transition = "none"; over.style.opacity = 0; };
    let anim = null, outD = 0, outT = 0;
    const swap = d => { card.style.pointerEvents = ""; stopFlip(); N99_I = (N99_I + d + 99) % 99; flip = false; fill(); };
    // закончить идущее листание сразу (быстрые нажатия стрелок, новый жест)
    const settle = () => { clearTimeout(outT); if (anim) { const a = anim; anim = null; a.onfinish = null; a.cancel(); } if (outD) { const d = outD; outD = 0; swap(d); } hideStack(); hideOver(); };
    // d > 0: верхняя карточка уходит влево из места x, следующая (уже под ней) поднимается и становится верхней;
    // d < 0: предыдущая приезжает слева из места x и ложится поверх нынешней
    const deal = (d, x) => {
      if (anim || outD) settle(); // стопку, которую палец уже показал, не прячем — из неё и достаётся следующая
      card.style.transition = ""; card.style.transform = "";
      if (reduce()) { swap(d); hideStack(); hideOver(); return; }
      const i = (N99_I + d + 99) % 99, back = d < 0, ms = back ? 270 : 210; outD = d;
      if (back) {
        setOver(i); over.style.transition = "none"; over.style.opacity = 1; over.style.transform = "";
        anim = over.animate([{ transform: pose(x), opacity: seen(x) }, { opacity: 1, offset: 0.22 }, { transform: pose(0), opacity: 1 }], { duration: ms, easing: "cubic-bezier(.1,.4,.6,1)" }); // тот же путь, что и при уходе, в обратную сторону
        face.animate([{ boxShadow: getComputedStyle(face).boxShadow }, { boxShadow: "none" }], { duration: ms, fill: "forwards" }); // тень накрываемой карточки гаснет, чтобы тени не складывались; снимет её stopFlip в swap
      } else {
        setUnder(i);
        card.style.pointerEvents = "none"; // улетая, карточка проходит над стрелкой и не должна перехватить следующее нажатие
        anim = card.animate([{ transform: pose(x), opacity: 1 }, { opacity: 1, offset: 0.78 }, { transform: pose(FAR()), opacity: 0 }], { duration: ms, easing: "cubic-bezier(.4,0,.9,.6)" });
        requestAnimationFrame(() => { if (outD === d) stack(1, ms); });
      }
      const done = () => { if (!outD) return; const a = anim; anim = null; outD = 0; if (a) { a.onfinish = null; a.cancel(); } swap(d); hideStack(); hideOver(); };
      anim.onfinish = done; outT = setTimeout(done, ms + 80);
    };
    const go = d => {
      // нажали в обратную сторону, пока карточка ещё в пути: она разворачивается с того места, где сейчас, а не прыгает
      const el = outD > 0 ? card : over, turn = outD && !reduce() && Math.sign(outD) !== Math.sign(d) && Math.abs(d) === 1 && Math.abs(outD) === 1;
      const low = turn && d < 0 ? getComputedStyle(u1).transform : "";
      const x = turn ? new DOMMatrix(getComputedStyle(el).transform).m41 : d > 0 ? 0 : FAR();
      settle(); if (reduce()) { swap(d); return; }
      if (turn && d > 0) stack(1); // нижняя карточка уже лежала на месте целиком
      if (low) card.animate([{ transform: low, transformOrigin: "50% 100%" }, { transform: "none", transformOrigin: "50% 100%" }], { duration: 150, easing: "ease-out" }); // и та, что поднималась из стопки, дойдёт до места плавно
      deal(d, x);
    };
    card.onclick = () => { if (moved) return; doFlip(); };
    let x0 = null, y0 = 0, dx = 0, moved = false, lastX = 0, lastT = 0, v = 0, raf = 0, snapT = 0, z = 1;
    const paint = () => {
      raf = 0;
      if (dx <= 0) { hideOver(); card.style.transform = pose(dx); setUnder((N99_I + 1) % 99); stack(Math.min(1, -dx / (W() * 0.6))); }
      else { card.style.transform = ""; stack(0); setOver((N99_I + 98) % 99); over.style.transition = "none"; setBack(Math.min(0, FAR() + dx * 1.6)); }
    };
    // слушает вся колода, а не верхняя карточка: при быстрых свайпах палец ложится, пока карточка ещё улетает
    stage.addEventListener("pointerdown", e => {
      if (e.button > 0 || !e.isPrimary) return;
      settle(); clearTimeout(snapT); card.style.transition = "none"; card.style.transform = "";
      z = uiZ(); x0 = lastX = e.clientX / z; y0 = e.clientY / z; lastT = e.timeStamp; dx = 0; v = 0; moved = false;
      // мышь: резкий рывок уводит указатель с колоды за одно событие — без захвата отпускание потерялось бы
      if (e.pointerType === "mouse") try { card.setPointerCapture(e.pointerId); } catch (er) {}
    });
    stage.addEventListener("pointermove", e => {
      if (x0 == null || !e.isPrimary) return;
      const ex = e.clientX / z, ddx = ex - x0, ddy = e.clientY / z - y0;
      if (!moved) {
        if (Math.abs(ddy) > 10 && Math.abs(ddy) > Math.abs(ddx)) { x0 = null; return; } // палец пошёл вверх-вниз — это прокрутка страницы
        if (Math.abs(ddx) <= 8) return;
        moved = true; stopFlip(); try { card.setPointerCapture(e.pointerId); } catch (er) {}
      }
      dx = ddx; if (!raf) raf = requestAnimationFrame(paint);
      const dt = e.timeStamp - lastT; if (dt > 0) v = 0.7 * ((ex - lastX) / dt) + 0.3 * v; lastX = ex; lastT = e.timeStamp;
    });
    const end = commit => () => {
      if (x0 == null) return; x0 = null; if (raf) { cancelAnimationFrame(raf); raf = 0; paint(); }
      if (moved) {
        if (commit && (Math.abs(dx) > W() * 0.25 || (Math.abs(v) > 0.45 && Math.abs(dx) > 24 && Math.sign(v) === Math.sign(dx)))) deal(dx < 0 ? 1 : -1, dx < 0 ? dx : backX);
        else if (dx > 0) { over.style.transition = "transform .26s cubic-bezier(.2,.8,.25,1),opacity .26s"; setBack(FAR()); card.style.transition = ""; }
        else { card.style.transition = "transform .26s cubic-bezier(.2,.8,.25,1)"; card.style.transform = ""; stack(0, 260); snapT = setTimeout(() => { card.style.transition = ""; }, 280); }
      } else card.style.transition = "";
      dx = 0; setTimeout(() => { moved = false; }, 0);
    };
    // отпустили — решаем; браузер забрал жест (прокрутка) — карточка просто возвращается, без случайного листания
    stage.addEventListener("pointerup", end(true)); stage.addEventListener("pointercancel", end(false));
    const onKey = e => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", onKey); onRouteLeave(() => document.removeEventListener("keydown", onKey));
    stage.append(u2, u1, card, over); fill(); hideStack(); hideOver();
    swapIn(body, h("div", { class: "dk-wrap" }, stage, h("div", { class: "dk-ctl" },
      h("button", { type: "button", class: "dk-b", "aria-label": LX("Предыдущее имя", "Алдыңғы есім", "Önceki isim"), html: icon("chevl"), onclick: () => go(-1) }), counter,
      h("button", { type: "button", class: "dk-b", "aria-label": LX("Следующее имя", "Келесі есім", "Sonraki isim"), html: icon("chev"), onclick: () => go(1) })),
      todayBtn));
  };
  setMode(N99_MODE || "deck");
}


/* ───── исламский календарь ───── */
const HIJRI_NOM = { ru: ["Мухаррам", "Сафар", "Раби аль-авваль", "Раби ас-сани", "Джумада аль-уля", "Джумада ас-сания", "Раджаб", "Шаабан", "Рамадан", "Шавваль", "Зуль-када", "Зуль-хиджа"] };
const hMonthNom = m => (HIJRI_NOM[S.lang] || HIJRI_M[S.lang] || HIJRI_M.ru)[m - 1];
const hMonthGen = m => (HIJRI_M[S.lang] || HIJRI_M.ru)[m - 1];
// события: месяц и день по хиджре; night — «в ночь на» этот день
const HOLI = [
  { id: "miraj", m: 7, d: 27, night: 1, t: ["Ночь Мирадж", "Миғраж түні", "Miraç Kandili"], ar: "لَيْلَةُ الْإِسْرَاءِ وَالْمِعْرَاجِ",
    x: ["Ночь, когда Пророк ﷺ был перенесён из Мекки в Иерусалим и вознесён на небеса. В эту ночь были предписаны пять ежедневных намазов.", "Пайғамбарымыз ﷺ Меккеден Құдысқа апарылып, көкке көтерілген түн. Осы түні бес уақыт намаз парыз етілді.", "Peygamberimizin ﷺ Mekke'den Kudüs'e götürülüp göğe yükseltildiği gece. Bu gece beş vakit namaz farz kılındı."],
    ay: [17, 1], n: ["О предписании пяти намазов — хадис у аль-Бухари (349) и Муслима (162). Точная дата в хадисах не названа; 27 Раджаба — распространённое мнение.", "Бес уақыт намаздың парыз етілуі туралы — әл-Бұхари (349) мен Мүслим (162) хадисі. Нақты күні хадистерде айтылмаған; 27 ражаб — кең тараған пікір.", "Beş vakit namazın farz kılınması: Buhârî (349), Müslim (162). Kesin tarihi hadislerde geçmez; 27 Recep yaygın görüştür."] },
  { id: "baraat", m: 8, d: 15, night: 1, t: ["Ночь Бараат", "Бараат түні", "Berat Kandili"], ar: "لَيْلَةُ النِّصْفِ مِنْ شَعْبَانَ",
    x: ["Ночь середины месяца Шаабан. Мусульмане проводят её в молитве и просят у Аллаха прощения.", "Шағбан айының ортасындағы түн. Мұсылмандар оны құлшылықпен өткізіп, Алладан кешірім сұрайды.", "Şaban ayının ortasındaki gece. Müslümanlar bu geceyi ibadetle geçirir ve Allah'tan bağışlanma diler."],
    ay: null, n: ["Хадис о том, что в эту ночь Аллах прощает многих, приводит Ибн Маджа (1390); учёные расходятся в оценке его достоверности.", "Бұл түні Алланың көп адамды кешіретіні туралы хадисті Ибн Мәже (1390) келтірген; ғалымдар оның сенімділігін әртүрлі бағалайды.", "Bu gece Allah'ın pek çok kulunu bağışladığına dair hadisi İbn Mâce (1390) rivayet eder; âlimler hadisin sıhhatini farklı değerlendirir."] },
  { id: "ramadan", m: 9, d: 1, t: ["Начало Рамадана", "Рамазан айының басталуы", "Ramazan'ın başlangıcı"], ar: "رَمَضَانُ",
    x: ["Месяц обязательного поста и месяц, в который был ниспослан Коран.", "Парыз ораза айы әрі Құран түсірілген ай.", "Farz olan oruç ayı ve Kur'an'ın indirildiği ay."],
    ay: [2, 185], n: ["Первый сухур — в ночь перед этим днём.", "Алғашқы сәресі — осы күннің алдындағы түні.", "İlk sahur bu günden önceki gece yapılır."] },
  { id: "qadr", m: 9, d: 27, night: 1, t: ["Ночь Кадр", "Қадір түні", "Kadir Gecesi"], ar: "لَيْلَةُ الْقَدْرِ",
    x: ["Ночь, когда начал ниспосылаться Коран. Она лучше тысячи месяцев.", "Құран түсе бастаған түн. Ол мың айдан қайырлы.", "Kur'an'ın indirilmeye başlandığı gece; bin aydan hayırlıdır."],
    ay: [97, 3], n: ["«Ищите её в нечётные ночи последних десяти ночей Рамадана» — аль-Бухари (2017). Точная ночь неизвестна; 27-я — распространённое мнение.", "«Оны Рамазанның соңғы он түнінің тақ түндерінен іздеңдер» — әл-Бұхари (2017). Нақты түні белгісіз; 27-түн — кең тараған пікір.", "«Onu Ramazan'ın son on gecesinin tek gecelerinde arayın» — Buhârî (2017). Kesin gecesi bilinmez; 27. gece yaygın görüştür."] },
  { id: "fitr", m: 10, d: 1, t: ["Ид аль-Фитр", "Ораза айт", "Ramazan Bayramı"], ar: "عِيدُ الْفِطْرِ",
    x: ["Праздник разговения после Рамадана. Утром совершают праздничный намаз.", "Рамазаннан кейінгі ауызашар мейрамы. Таңертең айт намазы оқылады.", "Ramazan'ın ardından gelen bayram. Sabah bayram namazı kılınır."],
    ay: null, n: ["Закят аль-фитр выплачивают до праздничного намаза — аль-Бухари (1503).", "Пітір садақасы айт намазына дейін беріледі — әл-Бұхари (1503).", "Fitre bayram namazından önce verilir — Buhârî (1503)."] },
  { id: "arafa", m: 12, d: 9, t: ["День Арафа", "Арафа күні", "Arefe Günü"], ar: "يَوْمُ عَرَفَةَ",
    x: ["Главный день хаджа: паломники стоят на равнине Арафат.", "Қажылықтың басты күні: қажылар Арафат жазығында тұрады.", "Haccın en önemli günü: hacılar Arafat'ta vakfeye durur."],
    ay: null, n: ["Пост в этот день искупает грехи прошлого и будущего года — Муслим (1162).", "Бұл күнгі ораза өткен және келер жылдың күнәларын кешіруге себеп — Мүслим (1162).", "Bu günün orucu geçmiş ve gelecek yılın günahlarına kefarettir — Müslim (1162)."] },
  { id: "adha", m: 12, d: 10, t: ["Ид аль-Адха", "Құрбан айт", "Kurban Bayramı"], ar: "عِيدُ الْأَضْحَى",
    x: ["Праздник жертвоприношения. Совершают праздничный намаз и приносят жертву.", "Құрбан шалу мейрамы. Айт намазы оқылып, құрбандық шалынады.", "Kurban bayramı. Bayram namazı kılınır ve kurban kesilir."],
    ay: [108, 2], n: ["«Первое, с чего мы начинаем этот день, — намаз, а затем жертвоприношение» — аль-Бухари (951).", "«Бұл күнді алдымен намаздан, содан соң құрбандықтан бастаймыз» — әл-Бұхари (951).", "«Bu günde ilk işimiz namaz kılmak, sonra kurban kesmektir» — Buhârî (951)."] },
  { id: "newyear", m: 1, d: 1, t: ["Новый год по хиджре", "Һижри жаңа жыл", "Hicrî Yılbaşı"], ar: "رَأْسُ السَّنَةِ الْهِجْرِيَّةِ",
    x: ["Начало месяца Мухаррам — первого месяца исламского календаря и одного из четырёх запретных месяцев.", "Мұхаррам айының басы — ислам күнтізбесінің алғашқы айы әрі төрт қасиетті айдың бірі.", "Muharrem ayının başlangıcı: Hicrî takvimin ilk ayı ve dört haram aydan biri."],
    ay: [9, 36], n: ["«Лучший пост после Рамадана — в месяц Аллаха Мухаррам» — Муслим (1163).", "«Рамазаннан кейінгі ең абзал ораза — Алланың айы Мұхаррамдағы ораза» — Мүслим (1163).", "«Ramazan'dan sonra en faziletli oruç, Allah'ın ayı Muharrem'de tutulandır» — Müslim (1163)."] },
  { id: "ashura", m: 1, d: 10, t: ["День Ашура", "Ашура күні", "Aşure Günü"], ar: "يَوْمُ عَاشُورَاءَ",
    x: ["Десятый день Мухаррама. В этот день Аллах спас пророка Мусу и его народ.", "Мұхаррамның оныншы күні. Осы күні Алла Мұса пайғамбар мен оның қауымын құтқарды.", "Muharrem'in onuncu günü. Allah bu günde Hz. Musa'yı ve kavmini kurtardı."],
    ay: null, n: ["О спасении Мусы — аль-Бухари (2004). Пост в этот день искупает грехи прошлого года — Муслим (1162); желательно поститься и 9-го — Муслим (1134).", "Мұсаның құтқарылуы туралы — әл-Бұхари (2004). Бұл күнгі ораза өткен жылдың күнәларын кешіруге себеп — Мүслим (1162); 9-күні де ораза ұстаған жөн — Мүслим (1134).", "Hz. Musa'nın kurtuluşu: Buhârî (2004). Bu günün orucu geçen yılın günahlarına kefarettir — Müslim (1162); 9. günü de oruç tutmak müstehaptır — Müslim (1134)."] },
  { id: "rajab", m: 7, d: 1, month: 1, t: ["Начало месяца Раджаб", "Ражаб айының басы", "Recep ayının başlangıcı"], ar: "رَجَبٌ",
    x: ["Раджаб — один из четырёх запретных (священных) месяцев.", "Ражаб — төрт қасиетті (тыйым салынған) айдың бірі.", "Recep, dört haram (kutsal) aydan biridir."],
    ay: [9, 36], n: null }
];
// официальные даты (если отличаются от расчёта Умм аль-Кура — их и берём): ДУМК (Казахстан), Diyanet (Турция)
const HOLI_OFFICIAL = {
  dumk: { 1448: { ramadan: "2027-02-08", qadr: "2027-03-06", fitr: "2027-03-09", arafa: "2027-05-15", adha: "2027-05-16" } },
  dy: { 1448: { miraj: "2027-01-05", baraat: "2027-01-23", ramadan: "2027-02-08", qadr: "2027-03-06", fitr: "2027-03-09", arafa: "2027-05-15", adha: "2027-05-16" }, 1449: { newyear: "2027-06-06", ashura: "2027-06-15" } }
};
const calSrc = () => { const c = S.city; if (c && c.src === "dumk") return "dumk"; if (c && c.src === "dy") return "dy"; if (c && c.cc) return c.cc === "KZ" ? "dumk" : c.cc === "TR" ? "dy" : "uq"; return c ? "uq" : S.lang === "kk" ? "dumk" : S.lang === "tr" ? "dy" : "uq"; };
const calSrcName = s => s === "dumk" ? LX("ДУМК (Казахстан)", "ҚМДБ (Қазақстан)", "DUMK (Kazakistan)") : s === "dy" ? LX("Diyanet (Турция)", "Diyanet (Түркия)", "Diyanet (Türkiye)") : LX("календарь Умм аль-Кура", "Умм әл-Құра күнтізбесі", "Ümmü'l-Kurâ takvimi");
const dayNoon = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const parseYmd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
let HOLI_CACHE = null;
function holiList() { // события на ~13 месяцев назад и вперёд
  const src = calSrc(), key = src + today();
  if (HOLI_CACHE && HOLI_CACHE.key === key) return HOLI_CACHE.list;
  const out = [], start = addDays(dayNoon(new Date()), -400);
  for (let i = 0; i < 800; i++) {
    const d = addDays(start, i), p = hijriParts(d); if (!p) break;
    for (const e of HOLI) if (e.m === p.m && e.d === p.d) {
      const off = HOLI_OFFICIAL[src]?.[p.y]?.[e.id];
      out.push({ e, date: off ? parseYmd(off) : d, hy: p.y, official: !!off });
    }
  }
  out.sort((a, b) => a.date - b.date);
  HOLI_CACHE = { key, list: out };
  return out;
}
const holiOn = d => holiList().filter(x => ymd(x.date) === ymd(d));
const nextHoli = (from = new Date()) => { const t = ymd(from); return holiList().find(x => !x.e.month && ymd(x.date) >= t); };
const daysUntil = d => Math.round((dayNoon(d) - dayNoon(new Date())) / 864e5);
const fmtDays = n => n === 0 ? LX("сегодня", "бүгін", "bugün") : n === 1 ? LX("завтра", "ертең", "yarın") : LX(`через ${n} ${plRu(n, "день", "дня", "дней")}`, `${n} күннен кейін`, `${n} gün sonra`);
// даты: казахские названия — свои (не во всех браузерах есть данные для kk)
const KK_MON = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
const KK_WD = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"], KK_WDS = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"];
const dateLong = (d, opt = { day: "numeric", month: "long" }) => {
  if (S.lang === "kk") return `${d.getDate()} ${KK_MON[d.getMonth()]}` + (opt.weekday ? `, ${KK_WD[d.getDay()]}` : "");
  return dtf(LX("ru-RU", "kk-KZ", "tr-TR"), opt, d).format(d);
};
const monthYear = d => S.lang === "kk" ? `${KK_MON[d.getMonth()]} ${d.getFullYear()}` : new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { month: "long", year: "numeric" }).format(d).replace(/\s*г\.?$/, "");
// «8 февр.», «8 ақп.», «8 Şub»
const dayMon = d => S.lang === "kk" ? `${d.getDate()} ${KK_MON[d.getMonth()].slice(0, 3)}.` : new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { day: "numeric", month: "short" }).format(d);
const wdShort = d => S.lang === "kk" ? KK_WDS[d.getDay()] : dtf(S.lang, { weekday: "short" }, d).format(d).replace(".", "");
const holiWhen = x => x.e.night ? LX(`в ночь на ${dateLong(x.date)}`, `${dateLong(x.date)} түні`, `${dateLong(addDays(x.date, -1))} akşamı`) : dateLong(x.date, { weekday: "long", day: "numeric", month: "long" });
// желательный пост: пн, чт и «белые дни» 13–15; кроме Рамадана, праздников и дней ташрика
function sunnaFast(d) {
  const p = hijriParts(d); if (!p) return null;
  if (p.m === 9 || (p.m === 10 && p.d === 1) || (p.m === 12 && p.d >= 10 && p.d <= 13)) return null;
  if (p.d >= 13 && p.d <= 15) return "white";
  const w = d.getDay(); return w === 1 || w === 4 ? "week" : null;
}
const calSrcShort = s => s === "dumk" ? LX("ДУМК", "ҚМДБ", "DUMK") : s === "dy" ? "Diyanet" : LX("Умм аль-Кура", "Умм әл-Құра", "Ümmü'l-Kurâ");
async function openHoliday(x) {
  const e = x.e, i = { ru: 0, kk: 1, tr: 2 }[S.lang];
  const body = h("div", { class: "holi" + (HOLI_PIC.has(e.id) ? " with-art" : "") },
    HOLI_PIC.has(e.id) ? h("div", { class: "holi-art has-pic", "aria-hidden": "true", html: holiImg(e.id) }) : null,
    h("div", { class: "holi-when" }, h("span", {}, `${e.d} ${hMonthGen(e.m)} ${x.hy}${LX(" г. х.", " ж. һ.", "")} · ${holiWhen(x)}`),
      h("span", { class: "holi-chip", title: LX("Источник даты; может сдвинуться на день по наблюдению луны", "Күннің дереккөзі; ай көрінуіне қарай бір күнге жылжуы мүмкін", "Tarihin kaynağı; hilale göre bir gün kayabilir") }, calSrcShort(calSrc()))),
    h("div", { class: "holi-ar", lang: "ar" }, e.ar), h("p", {}, e.x[i]));
  if (e.ay) {
    const q = h("blockquote", {}, skLine("92%"), skLine("60%")), ref = h("div", { class: "holi-ref" }, `${LX("Коран", "Құран", "Kur'an")}, ${e.ay[0]}:${e.ay[1]} · ${LX("пер. Э. Кулиева", "ауд. Халифа Алтай", "Diyanet meali")}`);
    body.append(h("div", { class: "holi-q" }, h("div", { class: "holi-ql" }, LX("Аят", "Аят", "Ayet")), q, ref));
    loadTl(e.ay[0]).then(a => { q.textContent = "«" + String(a[e.ay[1] - 1] || "").trim() + "»"; }).catch(() => { q.textContent = LX("Перевод не загрузился — откройте аят.", "Аударма жүктелмеді — аятты ашыңыз.", "Meal yüklenemedi — ayeti açın."); });
  }
  if (e.n) body.append(h("details", { class: "holi-more" }, h("summary", {}, h("span", { class: "hm-i", "aria-hidden": "true" }, "i"), h("span", {}, LX("Пояснение и источники", "Түсіндірме және дереккөздер", "Açıklama ve kaynaklar")), h("span", { class: "hm-c", html: icon("chevd") })), h("p", {}, e.n[i])));
  const btns = h("div", { class: "holi-b" });
  if (e.ay) btns.append(h("a", { class: "btn", href: `#/sura/${e.ay[0]}/${e.ay[1]}`, html: icon("book") + esc(LX("Читать аят", "Аятты оқу", "Ayeti oku")) }));
  if (!e.month && daysUntil(x.date) >= 0) btns.append(h("button", { class: "btn ghost", type: "button", html: icon("bell") + esc(LX("Напомнить", "Еске салу", "Hatırlat")), onclick: () => holiICS(x) }));
  if (btns.children.length) body.append(btns);
  openSheet(e.t[i], body);
}
function holiICS(x) {
  const e = x.e, i = { ru: 0, kk: 1, tr: 2 }[S.lang], d = e.night ? addDays(x.date, -1) : x.date;
  icsDownload(`iqra-${e.id}.ics`, [{ uid: `${e.id}-${x.hy}`, local: icsLocal(d.getFullYear(), d.getMonth() + 1, d.getDate(), e.night ? 17 : 8, 0), title: e.t[i], desc: e.x[i], dur: 30, before: 0 }]);
}
function calWeekStrip() {
  const t = dayNoon(new Date()), mon = addDays(t, -((t.getDay() + 6) % 7));
  return h("div", { class: "wk7" }, Array.from({ length: 7 }, (_, k) => { const d = addDays(mon, k), ev = holiOn(d).length;
    return h("span", { class: (ymd(d) === ymd(t) ? "on" : "") + (ev ? " ev" : "") }, h("i", {}, wdShort(d)), String(d.getDate())); }));
}
let CAL_MONTH = null, CAL_SEL = null;
const ymKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
// значки дней календаря: особый день — восьмиконечная звезда, пост по пн/чт — полумесяц, «белые дни» — полная луна
// картинки праздников (img/cal/<id>.webp) — добавляются, когда готовы; пока нет — на плашке арабское название
// переносит уже показанные <img> (с тем же src) из старой разметки в новую, чтобы при перерисовке не было мигания
function keepImgs(oldRoot, fresh) {
  const pool = new Map();
  oldRoot.querySelectorAll("img").forEach(im => { const k = im.getAttribute("src"); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(im); });
  if (!pool.size) return;
  fresh.forEach(n => n.querySelectorAll("img").forEach(im => { const list = pool.get(im.getAttribute("src")); const old = list && list.shift(); if (old && old.complete && old.naturalWidth) im.replaceWith(old); }));
}
const HOLI_PIC = new Set(["miraj", "baraat", "ramadan", "qadr", "fitr", "arafa", "adha", "newyear", "ashura"]);
const holiImg = id => `<img class="pic" src="img/cal/${id}.webp" alt="" decoding="sync" draggable="false">`;
const HIJRI_AR = ["مُحَرَّم", "صَفَر", "رَبِيع الأَوَّل", "رَبِيع الآخِر", "جُمَادَى الأُولَى", "جُمَادَى الآخِرَة", "رَجَب", "شَعْبَان", "رَمَضَان", "شَوَّال", "ذُو القَعْدَة", "ذُو الحِجَّة"];
const CAL_IC = {
  ev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 .8l1.7 3.1 3.4-1-1 3.4L15.2 8l-3.1 1.7 1 3.4-3.4-1L8 15.2l-1.7-3.1-3.4 1 1-3.4L.8 8l3.1-1.7-1-3.4 3.4 1z"/></svg>',
  week: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M10.6 1.6A6.6 6.6 0 1 0 14.6 11 5.3 5.3 0 0 1 10.6 1.6z"/></svg>',
  white: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="currentColor"/><circle cx="6" cy="6.4" r="1.3" fill="#000" opacity=".12"/><circle cx="10" cy="9.6" r=".9" fill="#000" opacity=".1"/></svg>'
};
// нажатие на день желательного поста: короткое окно с объяснением (подсказка в одну строку не помещалась)
function fastSheet(kind, d) {
  const white = kind === "white";
  openSheet(white ? LX("Пост 13–15 числа", "13–15 күнгі ораза", "13–15 orucu") : LX("Пост в понедельник и четверг", "Дүйсенбі мен бейсенбі оразасы", "Pazartesi ve perşembe orucu"),
    h("div", { class: "stack fast-sh" },
      h("div", { class: "fast-sh-h" }, h("span", { class: "fast-sh-ic" + (white ? " cm-white" : ""), html: CAL_IC[kind] }), h("span", {}, h("b", {}, capFirst(dateLong(d, { weekday: "long", day: "numeric", month: "long" }))), h("small", {}, LX("Желательный (сунна) пост", "Сүннет ораза", "Sünnet oruç")))),
      h("p", {}, white ? LX("Сунна — поститься 13, 14 и 15 числа каждого месяца по хиджре. Их называют «белыми днями» (аййам аль-бид): в эти ночи луна полная и светлая.", "Һижра айының 13, 14 және 15 күндері ораза ұстау — сүннет. Оларды «ақ күндер» (аййамул-бид) деп атайды: бұл түндері ай толық әрі жарық.", "Her hicrî ayın 13, 14 ve 15. günlerinde oruç tutmak sünnettir. Bunlara «beyaz günler» (eyyâm-ı bîd) denir: bu gecelerde ay dolunaydır.")
        : LX("Пророк ﷺ постился по понедельникам и четвергам и говорил, что в эти дни дела людей представляются Аллаху.", "Пайғамбарымыз ﷺ дүйсенбі мен бейсенбі күндері ораза ұстап, бұл күндері адамдардың амалдары Аллаға ұсынылатынын айтқан.", "Peygamberimiz ﷺ pazartesi ve perşembe oruç tutar, bu günlerde amellerin Allah'a sunulduğunu söylerdi.")),
      h("p", { class: "muted small" }, white ? LX("Ат-Тирмизи (761).", "Әт-Тирмизи (761).", "Tirmizî (761).") : LX("Ат-Тирмизи (747).", "Әт-Тирмизи (747).", "Tirmizî (747)."))));
}
async function pageCalendar(v, sub, arg) {
  markSeen("cal");
  if (sub === "table") return pageMonthTable(v, arg);
  v.classList.add("v-cal");
  const now = dayNoon(new Date());
  if (!CAL_MONTH) CAL_MONTH = new Date(now.getFullYear(), now.getMonth(), 1, 12);
  if (!CAL_SEL) CAL_SEL = now;
  v.append(backHead("#/", LX("Календарь", "Күнтізбе", "Takvim"), S.city ? cityT(S.city) : LX("Исламский календарь", "Ислам күнтізбесі", "Hicrî takvim")));
  const box = h("div", { class: "cal" }); v.append(box);
  const wdNames = Array.from({ length: 7 }, (_, k) => wdShort(new Date(2024, 0, 1 + k)));
  const I = () => ({ ru: 0, kk: 1, tr: 2 }[S.lang]);
  // «все» только дописывает строки под первыми пятью: сам календарь и эти пять не меняются ни на пиксель.
  // Высоту закрытого вида меряем и держим (--ch, --lh), пока список раскрыт
  const fit = () => {
    if (!box.classList.contains("all")) return;
    v.style.minHeight = v.offsetHeight + "px"; box.classList.remove("all");
    const ht = sel => { const el = box.querySelector(sel); return el ? getComputedStyle(el).height : "0px"; }, ch = ht(".cal-main"), lh = ht(".up-list");
    box.style.setProperty("--ch", ch); box.style.setProperty("--lh", lh);
    box.classList.add("all"); v.style.minHeight = "";
  };
  if (window.ResizeObserver) { let w = 0; const ro = new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; fit(); } }); ro.observe(box); onRouteLeave(() => ro.disconnect()); }
  const draw = () => {
    const y = CAL_MONTH.getFullYear(), m = CAL_MONTH.getMonth(), first = new Date(y, m, 1, 12), days = new Date(y, m + 1, 0).getDate();
    const p1 = hijriParts(first), p2 = hijriParts(new Date(y, m, days, 12));
    const hs = p1 && p2 ? (p1.m === p2.m ? `${hMonthNom(p1.m)} ${p1.y}` : `${hMonthNom(p1.m)} – ${hMonthNom(p2.m)} ${p2.y}`) : "";
    const ha = p1 && p2 ? (p1.m === p2.m ? HIJRI_AR[p1.m - 1] : `${HIJRI_AR[p1.m - 1]} · ${HIJRI_AR[p2.m - 1]}`) : "";
    const prev = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Предыдущий месяц", "Алдыңғы ай", "Önceki ay"), html: icon("chevl"), onclick: () => { CAL_MONTH = new Date(y, m - 1, 1, 12); draw(); } });
    const next = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Следующий месяц", "Келесі ай", "Sonraki ay"), html: icon("chev"), onclick: () => { CAL_MONTH = new Date(y, m + 1, 1, 12); draw(); } });
    const tbl = h("a", { class: "iconbtn cal-tbl-ic", href: `#/calendar/table/${ymKey(first)}`, "aria-label": LX("Таблица намазов на месяц", "Айлық намаз кестесі", "Aylık namaz vakitleri"), title: LX("Таблица намазов на месяц", "Айлық намаз кестесі", "Aylık namaz vakitleri"), html: icon("calendar") });
    const grid = h("div", { class: "cal-grid", role: "group", "aria-label": dateLong(first, { month: "long", year: "numeric" }) }, wdNames.map(n => h("span", { class: "cal-wd" }, n)));
    const lead = (first.getDay() + 6) % 7; for (let k = 0; k < lead; k++) grid.append(h("span", { class: "cal-pad" }));
    for (let dd = 1; dd <= days; dd++) {
      const d = new Date(y, m, dd, 12), p = hijriParts(d), ev = holiOn(d), fast = sunnaFast(d);
      const b = h("button", { type: "button", class: "cal-d" + (ymd(d) === ymd(now) ? " today" : "") + (ymd(d) === ymd(CAL_SEL) ? " sel" : "") + (d.getDay() === 5 ? " fri" : ""), "aria-label": dateLong(d, { weekday: "long", day: "numeric", month: "long" }), "aria-pressed": String(ymd(d) === ymd(CAL_SEL)) },
        h("b", { class: "num" }, String(dd)), h("small", { class: "num" + (p && p.d === 1 ? " h1" : ""), title: p && p.d === 1 ? hMonthNom(p.m) : null }, p ? String(p.d) : ""),
        ev.length || fast ? h("span", { class: "cm-row" }, ev.length ? h("i", { class: "cm cm-ev", html: CAL_IC.ev }) : null, fast ? h("i", { class: "cm cm-fs cm-" + fast, html: CAL_IC[fast] }) : null) : null);
      if (ev.length) b.classList.add("has-ev"); if (fast) b.classList.add("has-fs");
      // нажатие на день: событие — открывается его окно; день поста — короткая подсказка; блока «выбранный день» больше нет
      b.onclick = () => { CAL_SEL = d; draw(); if (ev.length) openHoliday(ev[0]); else if (fast) fastSheet(fast, d); };
      grid.append(b);
    }
    // ближайшие события: первое — большая плашка, остальные — строки с датой-«листком»; «все» раскрывает список на год
    const upAll = holiList().filter(x => !x.e.month && daysUntil(x.date) >= 0);
    const up = upAll.slice(0, 5), rest = upAll.slice(5);
    const art = x => HOLI_PIC.has(x.e.id) ? h("span", { class: "up-hero-r" }, h("span", { class: "up-art has-pic", html: holiImg(x.e.id) }), h("span", { class: "up-hero-ar2", lang: "ar", dir: "rtl" }, x.e.ar)) : null;
    const monShort = d => S.lang === "kk" ? KK_MON[d.getMonth()].slice(0, 3) : new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { month: "short" }).format(d).replace(".", "");
    const leaf = x => h("span", { class: "up-leaf" }, h("b", { class: "num" }, String(x.date.getDate())), h("small", {}, monShort(x.date)));
    const heroCard = x => h("button", { class: "up-hero" + (HOLI_PIC.has(x.e.id) ? " with-art" : ""), type: "button", onclick: () => openHoliday(x) },
      h("span", { class: "up-hero-t" }, h("span", { class: "up-k" }, LX("Ближайшее событие", "Жақын күн", "Yaklaşan gün")), h("b", {}, x.e.t[I()]), h("small", {}, holiWhen(x)),
        h("em", { class: "up-pill" }, fmtDays(daysUntil(x.date)))),
      art(x) || h("span", { class: "up-hero-ar", lang: "ar", dir: "rtl" }, x.e.ar));
    const rowCard = x => h("button", { class: "up-r", type: "button", onclick: () => openHoliday(x) },
      leaf(x), h("span", { class: "up-r-t" }, h("b", {}, x.e.t[I()]), h("small", {}, holiWhen(x)), h("span", { class: "up-r-ar", lang: "ar", dir: "rtl" }, x.e.ar)),
      h("em", {}, fmtDays(daysUntil(x.date))));
    const allBtn = rest.length ? h("button", { class: "linkbtn", type: "button", onclick: () => { box.classList.toggle("all"); fit(); allLbl(); } }) : null;
    const allLbl = () => { const on = box.classList.contains("all"); allBtn.setAttribute("aria-expanded", String(on)); allBtn.textContent = on ? LX("свернуть", "жию", "kapat") : LX(`все ${upAll.length} →`, `барлығы ${upAll.length} →`, `tümü ${upAll.length} →`); };
    if (allBtn) allLbl();
    const upcoming = h("section", { class: "cal-up" },
      h("div", { class: "cal-up-h" }, h("h2", {}, LX("Ближайшие события", "Жақын күндер", "Yaklaşan günler")),
        allBtn),
      up[0] ? heroCard(up[0]) : null,
      up.length > 1 ? h("div", { class: "up-list" }, up.slice(1).map(rowCard)) : null,
      rest.length ? h("div", { class: "up-list rest" }, rest.map(rowCard)) : null);
    const fresh = [h("div", { class: "cal-main" },
      h("div", { class: "cal-mh" }, h("span", { class: "cal-luna has-pic", "aria-hidden": "true", html: holiImg("luna") }), h("div", { class: "cal-mt" }, h("b", {}, capFirst(monthYear(first))), h("small", {}, hs), ha ? h("span", { class: "cal-ar", lang: "ar", dir: "rtl" }, ha) : null), h("div", { class: "cal-nav" }, tbl, prev, next)),
      grid, h("div", { class: "cal-leg" },
        h("span", {}, h("i", { class: "cm cm-ev", html: CAL_IC.ev }), LX("особый день", "ерекше күн", "özel gün")),
        h("span", {}, h("i", { class: "cm cm-fs cm-week", html: CAL_IC.week }), LX("пост: пн и чт", "ораза: дс пен бс", "oruç: pzt ve prş")),
        h("span", {}, h("i", { class: "cm cm-fs cm-white", html: CAL_IC.white }), LX("пост 13–15 по хиджре", "ораза: һижра бойынша 13–15", "oruç: hicrî 13–15")))),
      h("div", { class: "cal-side" }, upcoming)];
    // перерисовка (свернуть/развернуть, смена дня или месяца) берёт уже загруженные картинки из старой разметки,
    // иначе новые <img> декодируются заново и картинка праздника на мгновение пропадает
    keepImgs(box, fresh);
    box.replaceChildren(...fresh); fit();
  };
  draw();
}

/* ───── таблица намазов на месяц: по ширине экрана, крупный просмотр, сохранение картинкой ───── */
async function monthRows(y, m) {
  const days = new Date(y, m + 1, 0).getDate(), rows = [];
  for (let d = 1; d <= days; d++) { const dt = new Date(y, m, d, 12); let t; try { t = await timesFor(S.city, dt); } catch (e) { t = Object.fromEntries(PT_KEYS.map(k => [k, "—"])); } rows.push([dt, t]); }
  return rows;
}
// откуда время в таблице: какие дни официальные, а какие рассчитаны и по каким правилам
function tableSrc(rows) {
  const src = S.city.src, on = rows.map(([, t]) => t.source === "dy" || t.source === "dumk"), R = [];
  on.forEach((x, i) => { if (!x) return; if (i && on[i - 1]) R[R.length - 1][1] = i + 1; else R.push([i + 1, i + 1]); });
  const some = R.map(([a, b]) => a === b ? a : `${a}–${b}`).join(", "), all = on.every(Boolean);
  if (src === "dy") return all ? LX("Официальное расписание Diyanet (Турция).", "Diyanet ресми кестесі (Түркия).", "Diyanet'in resmî vakitleri.")
    : some ? LX(`Официальное расписание Diyanet (Турция): дни ${some}. Остальные дни рассчитаны по правилам Diyanet, возможна разница в минуту.`, `Diyanet ресми кестесі (Түркия): ${some} күндері. Қалған күндер Diyanet ережесімен есептелген, бір минут айырмасы болуы мүмкін.`, `Diyanet'in resmî vakitleri: ayın ${some} günleri. Diğer günler Diyanet yöntemiyle hesaplandı, bir dakika fark olabilir.`)
    : dyCalcNote();
  if (src === "dumk") return all ? LX("Официальное расписание ДУМК (muftyat.kz).", "ҚМДБ ресми кестесі (muftyat.kz).", "DUMK'un resmî vakitleri (muftyat.kz).")
    : (some ? LX(`Официальное расписание ДУМК (muftyat.kz): дни ${some}. Остальные дни: `, `ҚМДБ ресми кестесі (muftyat.kz): ${some} күндері. Қалған күндер: `, `DUMK'un resmî vakitleri (muftyat.kz): ayın ${some} günleri. Diğer günler: `) : "")
      + LX("расчёт по солнцу, фаджр 15°, иша 15°, аср ханафитский. Уточняйте у местной мечети.", "күн бойынша есеп, таң 15°, құптан 15°, екінті ханафи бойынша. Жергілікті мешіттен нақтылаңыз.", "güneşe göre hesap, sabah 15°, yatsı 15°, ikindi Hanefî. Yerel camiden teyit edin.").replace(/^./, c => some ? c : c.toLocaleUpperCase(S.lang));
  return LX("Расчёт по солнцу: фаджр 18°, иша 17°, аср — ханафитский. Уточняйте у местной мечети.", "Күн бойынша есеп: таң 18°, құптан 17°, екінті — ханафи. Жергілікті мешіттен нақтылаңыз.", "Güneşe göre hesap: sabah 18°, yatsı 17°, ikindi Hanefî. Yerel camiden teyit edin.");
}
const isWhiteDay = p => !!p && p.d >= 13 && p.d <= 15 && p.m !== 9 && !(p.m === 12 && p.d === 13); // пост 13–15 по хиджре, кроме Рамадана и дня ташрика (13 Зуль-хиджа), как в календаре
function tableMeta(y, m, rows) {
  const city = cityT(S.city) + (cityS(S.city) ? ", " + cityS(S.city) : "");
  const title = capFirst(monthYear(new Date(y, m, 1))), H = rows.map(([dt]) => hijriParts(dt));
  const p1 = H[0], p2 = H[H.length - 1];
  const hs = p1 && p2 ? (p1.m === p2.m ? `${hMonthNom(p1.m)} ${p1.y}` : `${hMonthNom(p1.m)} – ${hMonthNom(p2.m)} ${p2.y}`) : "";
  // пример в пояснении — день, который действительно есть в этой таблице
  const w = [13, 14, 15].map(d => H.find(p => p && p.d === d && isWhiteDay(p))).find(Boolean);
  return { city, title, hs, srcNote: tableSrc(rows), y, m, rows, white: w ? `${w.d} ${hMonthGen(w.m)}` : "", whiteT: w && w.m === 12 ? TXT_WHITE(14) : TXT_WHITE() };
}
const TXT_WHITE = (d = 13) => LX(`пост ${d}–15 по хиджре`, `ораза: һижра бойынша ${d}–15`, `oruç: hicrî ${d}–15`), TXT_MSTART = () => LX("начало месяца", "ай басы", "ay başı"), TXT_TODAY = () => LX("сегодня", "бүгін", "bugün"), TXT_FRI = () => LX("пятница (джума)", "жұма", "cuma"), TXT_SLOGAN = () => LX("Коран с первой буквы", "Құран алғашқы әріптен", "İlk harften Kur'an"), TXT_MADE = () => LX("Сделано в Iqra", "Iqra-да жасалған", "Iqra ile hazırlandı");
async function pageMonthTable(v, arg) {
  const now = new Date(), mm = /^(\d{4})-(\d{2})$/.exec(arg || "");
  const y = mm ? +mm[1] : now.getFullYear(), m = mm ? +mm[2] - 1 : now.getMonth();
  v.classList.add("v-mt");
  v.append(backHead(routeOrigin() || "#/namaz/times", LX("Таблица намазов", "Намаз кестесі", "Namaz vakitleri tablosu"), S.city ? cityT(S.city) : null));
  if (!S.city) { v.append(h("section", { class: "card stack" }, h("p", {}, LX("Выберите город, чтобы составить таблицу.", "Кесте құру үшін қаланы таңдаңыз.", "Tablo için şehir seçin.")), h("button", { class: "btn", type: "button", onclick: () => cityPicker(() => { v.replaceChildren(); pageMonthTable(v, arg); }), html: icon("pin") + esc(LX("Выбрать город", "Қаланы таңдау", "Şehir seç")) }))); return; }
  const loading = skRows(10); v.append(loading);
  tableFonts(); // шрифты для картинки готовим заранее, чтобы «Сохранить» сработало сразу
  const rows = await monthRows(y, m);
  if (!v.isConnected) return; loading.remove();
  const meta = tableMeta(y, m, rows), td = ymd(new Date());
  const sheet = h("div", { class: "mt-sheet" },
    h("div", { class: "mt-top" }, h("div", { class: "mt-brand", html: `<img class="mark" src="${BRAND.light}" alt=""><span><img class="wm" src="${BRAND.word}" alt="Iqra"><small>` + esc(TXT_SLOGAN()) + "</small></span>" }),
      h("div", { class: "mt-title" }, h("b", {}, meta.city + " · ", h("span", {}, meta.title)), h("small", {}, meta.hs))),
    h("table", { class: "mt" }, h("thead", {}, h("tr", {}, h("th", {}, LX("Дата", "Күн", "Tarih")), h("th", {}, LX("Хиджра", "Һижри", "Hicrî")), PT_KEYS.map(k => h("th", {}, ptName(k))))),
      h("tbody", {}, rows.map(([dt, t]) => { const p = hijriParts(dt), white = isWhiteDay(p), fr = dt.getDay() === 5;
        return h("tr", { class: (ymd(dt) === td ? "now " : "") + (fr ? "fr" : "") }, h("td", { class: "mt-d" }, h("b", { class: "num" }, String(dt.getDate()).padStart(2, "0")), " ", capFirst(wdShort(dt))),
          h("td", { class: "mt-h" + (white ? " white" : "") }, p ? `${p.d} ${hMonthGen(p.m)}` : "", p && p.d === 1 ? h("em", {}, TXT_MSTART()) : null),
          PT_KEYS.map(k => h("td", { class: "num" }, t[k] || "—"))); }))),
    h("div", { class: "mt-leg" }, h("span", {}, h("u", { class: "now" }), TXT_TODAY()), h("span", {}, h("u", { class: "fr" }), TXT_FRI()), meta.white ? h("span", {}, h("b", {}, meta.white), " ", meta.whiteT) : null),
    h("div", { class: "mt-foot" }, h("span", {}, meta.srcNote), h("span", {}, h("b", {}, "quraniqra.com"), h("br"), TXT_MADE())));
  const saveB = h("button", { class: "btn", type: "button", html: icon("download") + esc(LX("Сохранить", "Сақтау", "Kaydet")), onclick: () => saveTableImage(meta) });
  const pm = new Date(y, m - 1, 1), nm = new Date(y, m + 1, 1);
  const nav = h("div", { class: "mt-nav" },
    h("a", { class: "iconbtn", href: `#/calendar/table/${ymKey(pm)}`, "aria-label": LX("Предыдущий месяц", "Алдыңғы ай", "Önceki ay"), html: icon("chevl") }),
    h("b", { class: "mt-mon" }, meta.title),
    h("a", { class: "iconbtn", href: `#/calendar/table/${ymKey(nm)}`, "aria-label": LX("Следующий месяц", "Келесі ай", "Sonraki ay"), html: icon("chev") }));
  const wrap = h("div", { class: "mt-wrap", role: "button", tabindex: "0", "aria-label": LX("Открыть таблицу крупно", "Кестені үлкейтіп ашу", "Tabloyu büyük aç") }, sheet);
  const hint = h("p", { class: "mt-hint" }, LX("Нажмите на таблицу, чтобы рассмотреть её крупно", "Кестені үлкейтіп көру үшін басыңыз", "Büyütmek için tabloya dokunun"));
  v.append(h("div", { class: "mt-actions" }, saveB, nav), wrap, hint);
  // таблица всегда целиком по ширине: на узком экране уменьшаем, на широком — как есть
  const SHEET_W = 900;
  const fit = () => { if (!wrap.isConnected) return; const W = wrap.clientWidth; const k = Math.min(1, W / SHEET_W);
    sheet.style.width = k < 1 ? SHEET_W + "px" : "100%"; sheet.style.transform = k < 1 ? `scale(${k})` : ""; wrap.style.height = k < 1 ? Math.ceil(sheet.offsetHeight * k) + "px" : "";
    const small = k < 0.98; wrap.classList.toggle("zoomable", small); hint.hidden = !small;
    if (small) { wrap.setAttribute("role", "button"); wrap.tabIndex = 0; } else { wrap.removeAttribute("role"); wrap.removeAttribute("tabindex"); } }; // и так во всю ширину — нажимать незачем
  fit(); addEventListener("resize", fit); onRouteLeave(() => removeEventListener("resize", fit));
  requestAnimationFrame(fit); setTimeout(fit, 300);
  let opening = false; // картинка рисуется с полсекунды: второе нажатие не должно открыть ещё одно окно поверх
  const open = async () => { if (opening || !wrap.classList.contains("zoomable")) return; opening = true; try { await openTableZoom(meta, () => wrap.isConnected); } finally { opening = false; } };
  wrap.onclick = open; wrap.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
}
// крупный просмотр: картинка таблицы, увеличение двумя пальцами, двойное касание, перетаскивание
async function openTableZoom(meta, alive) {
  const c = await drawTableCanvas(meta); if (!alive()) return; // пока рисовали, ушли на другой экран
  const img = h("img", { src: c.toDataURL("image/png"), alt: LX("Таблица намазов", "Намаз кестесі", "Namaz vakitleri tablosu"), draggable: "false" });
  const stage = h("div", { class: "zv-stage" }, img);
  const x = h("button", { class: "zv-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close") });
  const save = h("button", { class: "zv-save", type: "button", html: icon("download") + esc(LX("Сохранить", "Сақтау", "Kaydet")), onclick: () => saveTableImage(meta) });
  const ov = h("div", { class: "zv", role: "dialog", "aria-modal": "true" }, h("div", { class: "zv-top" }, x, h("span", {}, LX("Увеличивайте пальцами", "Саусақпен үлкейтіңіз", "Parmaklarınızla büyütün")), save), stage);
  document.body.append(ov); document.documentElement.classList.add("sheet-open");
  const close = () => { ov.remove(); document.documentElement.classList.remove("sheet-open"); document.removeEventListener("keydown", onKey); };
  const onKey = e => { if (e.key === "Escape") close(); };
  x.onclick = close; document.addEventListener("keydown", onKey); onRouteLeave(close);
  // начальный масштаб — по ширине экрана; дальше 1…4×
  let base = 1, s = 1, tx = 0, ty = 0;
  const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${base * s})`; };
  const clamp = () => { const W = stage.clientWidth, H = stage.clientHeight, w = img.naturalWidth * base * s, hh = img.naturalHeight * base * s;
    tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx)); ty = hh <= H ? Math.max(0, (H - hh) / 2) : Math.min(0, Math.max(H - hh, ty)); };
  const init = () => { base = stage.clientWidth / img.naturalWidth; s = 1; tx = 0; ty = 0; clamp(); apply(); };
  if (img.complete) init(); else img.onload = init;
  // телефон повернули: таблица снова ложится по ширине экрана
  const ro = new ResizeObserver(() => { if (!ov.isConnected) { ro.disconnect(); return; } if (img.naturalWidth) init(); }); ro.observe(stage);
  const pts = new Map(); let last = null, lastTap = 0;
  stage.addEventListener("pointerdown", e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX / uiZ(), y: e.clientY / uiZ() }); last = null;
    if (pts.size === 1) { const t = Date.now(); if (t - lastTap < 300) { const r = rectOf(stage), px = e.clientX / uiZ() - r.left, py = e.clientY / uiZ() - r.top, ns = s > 1.2 ? 1 : 2.5;
      tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; clamp(); img.style.transition = "transform .2s"; apply(); setTimeout(() => img.style.transition = "", 220); } lastTap = t; } });
  stage.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX / uiZ(), y: e.clientY / uiZ() });
    const p = [...pts.values()], r = rectOf(stage);
    if (p.length >= 2) { const cx = (p[0].x + p[1].x) / 2 - r.left, cy = (p[0].y + p[1].y) / 2 - r.top, d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (last && last.d) { const ns = Math.min(4, Math.max(1, s * d / last.d)); tx = cx - (cx - tx) * ns / s + (cx - last.cx); ty = cy - (cy - ty) * ns / s + (cy - last.cy); s = ns; }
      last = { d, cx, cy }; }
    else { const q = p[0]; if (last && last.x != null) { tx += q.x - last.x; ty += q.y - last.y; } last = { x: q.x, y: q.y }; }
    clamp(); apply(); });
  const up = e => { pts.delete(e.pointerId); last = null; };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", e => { e.preventDefault(); const r = rectOf(stage), px = e.clientX / uiZ() - r.left, py = e.clientY / uiZ() - r.top; const ns = Math.min(4, Math.max(1, s * (e.deltaY < 0 ? 1.15 : 0.87)));
    tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; clamp(); apply(); }, { passive: false });
}
// картинка таблицы (A4, 1240×1754): то же, что на экране, — все столбцы, значок, «начало месяца» и пояснения цветов
const TABLE_FONT = "Commissioner, 'Noto Sans', sans-serif";
// document.fonts.ready не ждёт шрифты, которых ещё нет на странице, поэтому нужные начертания просим сами (но не дольше 3 секунд)
const tableFonts = (text = "") => { try { return Promise.race([Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 20px Commissioner`, "Iqra Хиджра Һижри Şğıİ 0123:– " + text))).catch(() => {}), new Promise(r => setTimeout(r, 3000))]); } catch (e) { return Promise.resolve(); } };
async function drawTableCanvas(meta) {
  const { city, title, hs, rows, srcNote } = meta;
  const W = 1240, H = 1754, L0 = 90, R0 = W - 90, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), up = t => String(t).toLocaleUpperCase(S.lang), hij = rows.map(([dt]) => hijriParts(dt));
  await tableFonts([city, title, hs, srcNote, ...hij.map(p => p ? hMonthGen(p.m) : "")].join(" "));
  const font = (w, px) => { g.font = `${w} ${px}px ${TABLE_FONT}`; };
  // надпись, которая не выходит за отведённую ширину: сначала уменьшаем шрифт, в крайнем случае ставим многоточие
  const fit = (t, x, y, max, w, px, min = px * .7) => { font(w, px); while (px > min && g.measureText(t).width > max) font(w, px -= .5); if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); t = t.trimEnd() + "…"; } g.fillText(t, x, y); return g.measureText(t).width; };
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic";
  // значок и название
  const [star, word] = await Promise.all([BRAND.light, BRAND.word].map(s => loadImg(s).catch(() => null))), iw = 92; g.imageSmoothingQuality = "high";
  if (star) g.drawImage(star, L0 - 2, 78, 74, 74); if (word) g.drawImage(word, L0 + 82, 77, iw, iw / 2); g.textAlign = "left";
  g.fillStyle = "#6b7c74"; font(500, 16); g.fillText(TXT_SLOGAN(), L0 + 84, 144);
  // город и месяц: в одну строку, а длинное название — в две
  const room = R0 - (L0 + 84 + Math.max(iw + 20, g.measureText(TXT_SLOGAN()).width)) - 40; font(700, 32);
  const two = g.measureText(city + " · " + title).width > room; g.textAlign = "right"; g.fillStyle = "#0f5a47";
  if (two) { g.fillText(title, R0, 126); g.fillStyle = "#14201b"; fit(city, R0, 86, room, 700, 32, 20); }
  else { g.fillText(title, R0, 112); const tw = g.measureText(title).width; g.fillStyle = "#14201b"; g.fillText(city + " · ", R0 - tw, 112); }
  g.fillStyle = "#6b7c74"; fit(hs, R0, two ? 154 : 142, room, 500, 17);
  // столбцы: дата и хиджра — по самому длинному тексту, остальное поровну на шесть намазов до правого края
  font(700, 11); const badge = up(TXT_MSTART()), bw = g.measureText(badge).width + 16;
  font(700, 16); const hw = Math.max(...hij.map(p => p ? g.measureText(`${p.d} ${hMonthGen(p.m)}`).width + (p.d === 1 ? bw + 10 : 0) : 0), 90);
  const xh = L0 + 122, xt = Math.min(xh + hw + 24, L0 + 440), cw = (R0 - 8 - xt) / 6, cx = i => xt + cw * (i + .5);
  const top = 182, rh = Math.min(44, Math.floor((H - top - 172) / (rows.length + 1)));
  g.fillStyle = "#e4f3ec"; roundRect(g, L0, top, R0 - L0, rh, 12); g.fill(); g.fillStyle = "#0f5a47";
  const hy = top + rh / 2 + 5; g.textAlign = "left"; fit(up(LX("Дата", "Күн", "Tarih")), L0 + 18, hy, 100, 700, 14); fit(up(LX("Хиджра", "Һижри", "Hicrî")), xh, hy, xt - xh - 8, 700, 14);
  g.textAlign = "center"; PT_KEYS.forEach((k, i) => fit(up(ptName(k)), cx(i), hy, cw - 10, 700, 14));
  const td = ymd(new Date());
  rows.forEach(([dt, t], r) => {
    const yy = top + rh * (r + 1), p = hij[r], now = ymd(dt) === td, fr = dt.getDay() === 5, white = isWhiteDay(p);
    const bg = now ? "#0f5a47" : fr ? "#fbf1e1" : r % 2 ? "#f5f9f7" : null;
    if (bg) { g.fillStyle = bg; roundRect(g, L0, yy, R0 - L0, rh, 9); g.fill(); }
    const mid = yy + rh / 2 + 7;
    g.textAlign = "left"; g.fillStyle = now ? "#fff" : fr ? "#9a6a2c" : "#14201b"; fit(String(dt.getDate()).padStart(2, "0") + " " + capFirst(wdShort(dt)), L0 + 18, mid, xh - L0 - 26, 700, 20);
    if (p) { const st = p.d === 1; g.fillStyle = now ? "#cfe9de" : white ? "#9a6a2c" : "#6b7c74"; const w = fit(`${p.d} ${hMonthGen(p.m)}`, xh, mid - 1, xt - xh - 8 - (st ? bw + 10 : 0), white ? 700 : 500, 16);
      if (st) { g.fillStyle = now ? "#fff" : "#0f5a47"; roundRect(g, xh + w + 10, yy + rh / 2 - 10, bw, 20, 10); g.fill(); g.fillStyle = now ? "#0f5a47" : "#fff"; font(700, 11); g.fillText(badge, xh + w + 18, yy + rh / 2 + 4); } }
    g.textAlign = "center"; g.fillStyle = now ? "#fff" : "#14201b"; font(now ? 700 : 500, 21);
    PT_KEYS.forEach((k, i) => g.fillText(t[k] || "—", cx(i), mid));
  });
  // пояснения к цветам
  const ly = top + rh * (rows.length + 1) + 34; let x = L0; g.textAlign = "left";
  const key = (color, line, t) => { g.fillStyle = color; roundRect(g, x, ly - 13, 20, 15, 4); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1; g.stroke(); } g.fillStyle = "#4d5e56"; font(500, 15); g.fillText(t, x + 28, ly); x += 28 + g.measureText(t).width + 28; };
  key("#0f5a47", "", TXT_TODAY()); key("#fbf1e1", "#e8cfa6", TXT_FRI());
  if (meta.white) { g.fillStyle = "#9a6a2c"; font(700, 15); g.fillText(meta.white, x, ly); x += g.measureText(meta.white + " ").width; g.fillStyle = "#4d5e56"; font(500, 15); g.fillText(meta.whiteT, x, ly); }
  const fy = ly + 34; g.fillStyle = "#6b7c74"; font(500, 14); wrapText(g, srcNote, L0, fy, 720, 20);
  g.textAlign = "right"; g.fillStyle = "#0f5a47"; font(700, 15); g.fillText("quraniqra.com", R0, fy);
  g.fillStyle = "#6b7c74"; font(500, 14); g.fillText(TXT_MADE(), R0, fy + 22);
  return c;
}
let TABLE_BUSY = false;
async function saveTableImage(meta) { if (TABLE_BUSY) return; TABLE_BUSY = true; try { await saveTable(meta); } finally { TABLE_BUSY = false; } }
async function saveTable(meta) {
  const c = await drawTableCanvas(meta);
  const name = `iqra-namaz-${meta.y}-${String(meta.m + 1).padStart(2, "0")}.png`;
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  if (!blob) return;
  const file = new File([blob], name, { type: "image/png" });
  if (isTouchDevice() && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Iqra" }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  const a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  toast(LX("Таблица сохранена", "Кесте сақталды", "Tablo kaydedildi"));
}
function roundRect(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrapText(g, t, x, y, w, lh) { let line = ""; for (const word of String(t).split(" ")) { const s = line ? line + " " + word : word; if (g.measureText(s).width > w && line) { g.fillText(line, x, y); y += lh; line = word; } else line = s; } if (line) g.fillText(line, x, y); }

/* ───── меню «Ещё» ───── */
let MORE_CLOSE = null;
// значки меню «Ещё» и строк профиля — картинки (img/ui/mn-*.webp); если картинка не загрузилась, остаётся прежний значок кодом
const MN_PIC = { target: "pf-cel", pfsave: "pf-sohranenie", pfdel: "pf-udalenie", calendar: "mn-kalendar", star: "mn-99-imen", quiz: "mn-viktorina", sun: "mn-tema-svetlaya", moon: "mn-tema-temnaya", globe: "mn-yazyk", bell: "mn-napominaniya", phone: "mn-telefon", share: "mn-podelitsya", help: "mn-voprosy", mail: "mn-oshibka" };
const MN_FB = { pfsave: "download", pfdel: "alert" }; // запасные значки кодом
const mic = k => MN_PIC[k] ? `<span class="mic has-pic" aria-hidden="true">${pic(MN_PIC[k])}<span class="pic-fb">${cic(MN_FB[k] || k)}</span></span>` : cic(MN_FB[k] || k);
// арабское имя на маленькой карточке: уменьшаем шрифт, пока имя не влезет в ширину карточки
function fitAr(el, max = 17) { requestAnimationFrame(() => { let f = max; el.style.fontSize = f + "px"; while (f > 9 && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = (f -= 1) + "px"; }); }
// «Ещё» бывает трёх видов: от 900 px — большое окно посередине; телефон стоя и планшет — столбик («tall»);
// низкий экран (телефон лёжа, невысокое окно, небольшая раскладушка) — в две колонки во всю ширину («low»), чтобы разделы были видны сразу
const MORE_WIDE = matchMedia("(min-width:900px)"), MORE_LOW = matchMedia("(orientation:landscape) and (max-height:500px),(min-width:600px) and (max-width:899px) and (max-height:952px)");
const moreKind = () => MORE_LOW.matches ? "low" : MORE_WIDE.matches ? "big" : "tall";
async function openMore(instant = false) {
  if (MORE_CLOSE) { if (instant === true) return; MORE_CLOSE(); return; }
  markSeen("menu");
  const kind = moreKind(), big = kind === "big", low = kind === "low";
  const bg = h("div", { class: "more-bg" + (big ? " mw-bg" : low ? " ml-bg" : "") }), card = h("div", { class: "more " + (big ? "mw" : low ? "ml glass-ui" : "glass-ui"), role: "dialog", "aria-modal": "true", "aria-label": LX("Ещё", "Тағы", "Daha fazla") });
  const prevFocus = document.activeElement;
  const close = now => { if (!bg.isConnected) return; MORE_CLOSE = null; document.removeEventListener("keydown", onKey); [MORE_WIDE, MORE_LOW].forEach(m => m.removeEventListener("change", onSize)); removeEventListener("resize", onSize); document.body.classList.remove("mw-on"); sbPill.sync(true); if (now === true) bg.remove(); else { bg.classList.remove("in"); bg.classList.add("out"); setTimeout(() => bg.remove(), 280); } try { prevFocus?.isConnected && prevFocus.focus({ preventScroll: true }); } catch (e) {} };
  const onKey = e => {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab" || kind === "tall") return; // в большом окне Tab ходит по кругу внутри окна
    const f = [...card.querySelectorAll("a[href],button")], a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!card.contains(a) || (e.shiftKey ? a === first || a === card : a === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  };
  // окно браузера стало уже или шире, телефон или планшет повернули: то же меню, но в подходящем виде
  const onSize = () => { if (moreKind() !== kind && MORE_CLOSE === close) { close(true); openMore(true); } };
  MORE_CLOSE = close; document.addEventListener("keydown", onKey); onRouteLeave(close);
  [MORE_WIDE, MORE_LOW].forEach(m => m.addEventListener("change", onSize)); addEventListener("resize", onSize);
  bg.addEventListener("pointerdown", e => { if (e.target === bg) close(); });
  // страница под большим окном не прокручивается
  if (big || low) ["wheel", "touchmove"].forEach(t => bg.addEventListener(t, e => { const b = e.target.closest?.(".mw-b,.ml-b"); if (!e.ctrlKey && !(b && b.scrollHeight > b.clientHeight + 1) && e.cancelable) e.preventDefault(); }, { passive: false }));
  sheetSwipe(bg, card, close, () => matchMedia("(max-width:599px)").matches);
  const go = href => h("a", { href, onclick: () => close() });
  // календарь
  const nx = nextHoli(), i = { ru: 0, kk: 1, tr: 2 }[S.lang];
  const calCard = h("a", { class: "mc mc-cal", href: "#/calendar", "data-new": "cal", onclick: () => close() },
    h("span", { class: "mc-k" }, h("span", { class: "mc-ic ci mc-pic", html: mic("calendar") }), h("b", {}, LX("Календарь", "Күнтізбе", "Takvim")), h("i", { class: "mc-go", html: icon("chev") })),
    calWeekStrip(), nx ? h("span", { class: "mc-ev" }, h("span", {}, `${nx.e.t[i]} · ${dateLong(nx.date)}`), h("span", {}, fmtDays(daysUntil(nx.date)))) : null);
  // 99 имён: имя дня
  const nameCard = h("a", { class: "mc mc-name", href: "#/names", "data-new": "names", onclick: () => close() },
    h("span", { class: "mc-k" }, h("span", { class: "mc-ic ci mc-pic", html: mic("star") }), h("b", {}, LX("99 имён", "99 есім", "99 İsim")), h("i", { class: "mc-go", html: icon("chev") })),
    h("span", { class: "mc-n99", "aria-hidden": "true" }, h("i", { class: "mc-n99-back" }), h("span", { class: "mc-n99-card" }, h("span", { class: "mc-ar", lang: "ar" }, ""))),
    h("span", { class: "mc-pill mc-n99-pill" }, LX("99 имён", "99 есім", "99 isim")), h("small", {}, LX("Имя дня", "Күннің есімі", "Günün ismi")));
  // карточка имени дня: тот же номер, что и в разделе «99 имён»; меняется в полночь по времени устройства
  loadNames().then(list => { const i = nameIdxOfDay(), n = list[i]; nameCard.querySelector(".mc-ar").textContent = n[0]; nameCard.querySelector(".mc-n99-pill").textContent = nameTl(n); fitAr(nameCard.querySelector(".mc-ar")); nameCard.querySelector(".mc-name>small").textContent = LX("Имя дня", "Күннің есімі", "Günün ismi") + ` · ${i + 1} / 99`; }).catch(() => {});
  const qd = S.qz?.d?.[today()];
  const quizCard = h("a", { class: "mc mc-quiz", href: "#/quiz", "data-new": "quiz", onclick: () => close() },
    h("span", { class: "mc-k" }, h("span", { class: "mc-ic ci mc-pic", html: mic("quiz") }), h("b", {}, LX("Викторина", "Викторина", "Bilgi yarışması")), h("i", { class: "mc-go", html: icon("chev") })),
    h("span", { class: "mc-soon mc-qz-pic", html: `<img src="img/quiz/menu.webp" alt="" decoding="sync" draggable="false">` }), h("span", { class: "mc-pill" + (qd != null ? " done" : "") }, qd != null ? `${qd} / 10` : LX("Вопросы дня", "Күн сұрақтары", "Günün soruları")),
    h("small", {}, qd != null ? LX("Завтра — новые вопросы", "Ертең — жаңа сұрақтар", "Yarın yeni sorular") : LX("Вопросы о религии", "Дін туралы сұрақтар", "Din üzerine sorular")));
  // переключатели
  const TH = { light: LX("Светлая", "Ашық", "Açık"), dark: LX("Тёмная", "Қараңғы", "Koyu"), system: LX("Системная", "Жүйелік", "Sistem") };
  const tTheme = h("button", { type: "button", class: "mt-tog", html: mic(isDark() ? "moon" : "sun") + `<b>${esc(LX("Оформление", "Көрініс", "Görünüm"))}</b><small>${esc(TH[S.theme || "light"])}</small>` });
  // оформление: тема и размер арабского текста в одном окне
  tTheme.onclick = () => { close(); openSheet(LX("Оформление", "Көрініс", "Görünüm"), h("div", { class: "stack look" },
    h("div", { class: "look-t" }, h("span", {}, T("theme")), h("div", { class: "seg" }, Object.entries(TH).map(([th, t]) => h("button", { type: "button", "data-theme-opt": th, "aria-pressed": String((S.theme || "light") === th), onclick: () => setTheme(th) }, t)))),
    arzRow())); };
  const tLang = h("button", { type: "button", class: "mt-tog", html: mic("globe") + `<b>${esc(LX("Язык", "Тіл", "Dil"))}</b><small>${esc({ kk: "Қазақша", ru: "Русский", tr: "Türkçe" }[S.lang])}</small>` });
  // окно языка остаётся открытым: язык меняется, страница под окном перерисовывается, окно открывается заново уже на новом языке
  const langSheet = (instant = false) => openSheet(LX("Язык", "Тіл", "Dil"), h("div", { class: "seg seg-col" }, [["kk", "Қазақша"], ["ru", "Русский"], ["tr", "Türkçe"]].map(([l, t]) => h("button", { type: "button", "aria-pressed": String(S.lang === l), onclick: async () => { if (S.lang === l) return; await setLang(l); langSheet(true); } }, t))), instant);
  tLang.onclick = () => { close(); langSheet(); };
  const tRem = h("button", { type: "button", class: "mt-tog", html: mic("bell") + `<b>${esc(LX("Напоминания", "Еске салу", "Hatırlatma"))}</b><small>${esc(S.remT ? LX("Вкл.", "Қосулы", "Açık") + " · " + S.remT : LX("Выкл.", "Өшірулі", "Kapalı"))}</small>` });
  tRem.onclick = () => { close(); const rc = remindCard(); rc.classList.add("bare"); rc.querySelector("h2")?.remove(); openSheet(LX("Напоминание об уроке", "Сабақ туралы еске салу", "Ders hatırlatması"), rc); };
  const x = h("button", { class: "more-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close"), onclick: close });
  const row = (ic, t, fn, href) => href ? h("a", { href, onclick: () => close(), html: mic(ic) + `<span>${esc(t)}</span>` }) : h("button", { type: "button", onclick: fn, html: mic(ic) + `<span>${esc(t)}</span>` });
  if (big) {
    document.body.classList.add("mw-on"); sbPill.sync(true);
    const top = (ic, t) => h("span", { class: "mw-k", html: mic(ic) + `<b>${esc(t)}</b><i>${icon("chev")}</i>` });
    const cal = h("a", { class: "mw-c mw-cal", href: "#/calendar", "data-new": "cal", onclick: () => close() }, top("calendar", LX("Календарь", "Күнтізбе", "Takvim")), calWeekStrip(),
      nx ? h("span", { class: "mw-ev" }, h("span", {}, h("b", {}, nx.e.t[i]), h("small", {}, holiWhen(nx)), h("em", {}, fmtDays(daysUntil(nx.date)))), HOLI_PIC.has(nx.e.id) ? h("span", { html: holiImg(nx.e.id) }) : null) : null);
    const ar = h("span", { class: "mw-ar", lang: "ar" }), nm = h("b", {}, LX("99 имён", "99 есім", "99 isim")), nd = h("small", {}, LX("Имя дня", "Күннің есімі", "Günün ismi"));
    const names = h("a", { class: "mw-c mw-t", href: "#/names", "data-new": "names", onclick: () => close() }, top("star", LX("99 имён", "99 есім", "99 İsim")), h("span", { class: "mw-pic", "aria-hidden": "true" }, h("span", { class: "mw-n" }, h("i"), h("span", {}, ar))), nm, nd);
    loadNames().then(list => { const k = nameIdxOfDay(), n = list[k]; ar.textContent = n[0]; nm.textContent = nameTl(n); nd.textContent += ` · ${k + 1} / 99`; const two = n[0].includes(" "); ar.classList.toggle("two", two); fitAr(ar, two ? 26 : 31); }).catch(() => {});
    const quiz = h("a", { class: "mw-c mw-t", href: "#/quiz", "data-new": "quiz", onclick: () => close() }, top("quiz", LX("Викторина", "Викторина", "Bilgi yarışması")), h("span", { class: "mw-pic", html: `<img src="img/quiz/header.webp" alt="" decoding="sync" draggable="false">` }),
      h("b", {}, qd != null ? `${qd} / 10` : LX("Вопросы дня", "Күн сұрақтары", "Günün soruları")), h("small", {}, qd != null ? LX("Завтра — новые вопросы", "Ертең — жаңа сұрақтар", "Yarın yeni sorular") : LX("10 вопросов о религии", "Дін туралы 10 сұрақ", "Din üzerine 10 soru")));
    const line = (pic, t, sub, at) => h(at.href ? "a" : "button", { class: "mw-r", ...(at.href ? {} : { type: "button" }), ...at, html: pic + `<span><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>` + icon("chev") });
    const part = (t, cls, ...rows) => [h("h3", {}, t), h("div", { class: "mw-list " + cls }, ...rows.filter(Boolean))];
    // языка здесь нет: его переключатель всегда виден внизу левого меню
    card.append(h("div", { class: "more-h" }, h("h2", {}, LX("Ещё", "Тағы", "Daha fazla")), x), h("div", { class: "mw-b" },
      h("div", { class: "mw-l" }, cal, h("div", { class: "mw-2" }, names, quiz)),
      h("div", { class: "mw-s" },
        ...part(LX("Настройки", "Баптаулар", "Ayarlar"), "a",
          line(mic(isDark() ? "moon" : "sun"), LX("Оформление", "Көрініс", "Görünüm"), TH[S.theme || "light"] + LX(", размер арабского", ", араб мәтінінің өлшемі", ", Arapça boyutu"), { onclick: tTheme.onclick }),
          line(mic("bell"), LX("Напоминания", "Еске салу", "Hatırlatma"), S.remT ? LX("Вкл.", "Қосулы", "Açık") + " · " + S.remT : LX("Выкл.", "Өшірулі", "Kapalı"), { onclick: tRem.onclick }),
          canOfferInstall() ? line(mic("phone"), LX("Установить Iqra", "Iqra орнату", "Iqra'yı yükle"), LX("На главный экран", "Басты экранға", "Ana ekrana"), { onclick: () => { close(); installApp(); } }) : null),
        ...part(LX("Помощь и связь", "Көмек және байланыс", "Yardım ve iletişim"), "b",
          line(mic("share"), LX("Поделиться Iqra", "Iqra-мен бөлісу", "Iqra'yı paylaş"), "", { onclick: () => { shareIqra(); } }),
          line(mic("help"), LX("Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"), "", { href: "#/faq", onclick: () => close() }),
          line(mic("mail"), LX("Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"), "", { href: helpMailto(), onclick: () => close() }),
          line(`<span class="mw-ig">${icon("insta")}</span>`, "Instagram", "iqra.quran.official", { href: INSTAGRAM, target: "_blank", rel: "noopener noreferrer" })))));
  } else if (low) card.append(h("div", { class: "more-h" }, h("h2", {}, LX("Ещё", "Тағы", "Daha fazla")), x), h("div", { class: "ml-b" },
    h("div", { class: "ml-c" }, calCard, h("div", { class: "ml-2" }, nameCard, quizCard)),
    h("div", { class: "ml-c" }, h("div", { class: "more-tog" }, tTheme, tLang, tRem), h("nav", { class: "more-list" },
      canOfferInstall() ? row("phone", LX("Установить на телефон", "Телефонға орнату", "Telefona yükle"), () => { close(); installApp(); }) : null,
      row("share", LX("Поделиться Iqra", "Iqra-мен бөлісу", "Iqra'yı paylaş"), () => { shareIqra(); }), row("help", LX("Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"), null, "#/faq"), row("mail", LX("Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"), null, helpMailto()),
      h("a", { href: INSTAGRAM, target: "_blank", rel: "noopener noreferrer", html: `<span class="mw-ig">${icon("insta")}</span><span>Instagram</span>` })))));
  else card.append(...[h("div", { class: "more-h" }, h("h2", {}, LX("Ещё", "Тағы", "Daha fazla")), x),
    h("div", { class: "more-bento" }, calCard, nameCard, quizCard),
    h("div", { class: "more-tog" }, tTheme, tLang, tRem),
    canOfferInstall() ? h("button", { class: "more-inst", type: "button", onclick: () => { close(); installApp(); } }, h("span", { class: "mi-ic ci", html: mic("phone") }), h("span", {}, h("b", {}, LX("Установить на телефон", "Телефонға орнату", "Telefona yükle")), h("small", {}, LX("Iqra на главном экране, как приложение", "Iqra басты экранда, қолданба сияқты", "Iqra ana ekranda, uygulama gibi")))) : null,
    h("nav", { class: "more-list" }, row("share", LX("Поделиться Iqra", "Iqra-мен бөлісу", "Iqra'yı paylaş"), () => { shareIqra(); }), row("help", LX("Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"), null, "#/faq"), row("mail", LX("Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"), null, helpMailto())),
    h("div", { class: "more-soc" }, h("a", { class: "more-ig", href: INSTAGRAM, target: "_blank", rel: "noopener noreferrer", "aria-label": "Instagram — iqra.quran.official", html: icon("insta") }))].filter(Boolean));
  // уход по ссылке меню запоминаем: стрелка «назад» (и жест «назад») вернёт сюда с открытым меню
  card.addEventListener("click", e => { const a = e.target.closest("a[href^='#/']"); if (a && a.getAttribute("href") !== routeHash()) MORE_FROM = routeHash(); }, true);
  bg.append(card); document.body.append(bg);
  syncNewBadges();
  if (instant === true) { bg.classList.add("in", "now"); setTimeout(() => bg.classList.remove("now"), 60); }
  else requestAnimationFrame(() => bg.classList.add("in"));
  setTimeout(() => focusSheet(card), 60);
}

// прогрев: после первой страницы, в свободное время, картинки разделов нижней панели, рамок, иконок меню, праздников и
// обложек викторины загружаются и расшифровываются заранее (picDecode хранит их в PICMEM) — тогда экран рисуется сразу
// целиком. Главная страница их не ждёт. При «экономии трафика» и медленной сети — без последнего набора (≈0,6 МБ).
const WARM_0 = () => [...["glavnaya-2", "namaz", "okno", "barhany", "lauh-vecher", "granat", "okno-m", "barhany-m", "lauh-vecher-m"].map(n => "koran/kr-" + n), ...["koran", "namaz", "zikr", "praktika", "vremya-namazov", "ramadan", "moi-ayaty", "oshibki"].map(n => "ui/ic-" + n),
  ...Object.values(POSE_TILE).map(n => `namaz/${S.nzg === "f" ? "f" : "m"}-${n}-mini`), ...NP_PIC.map(n => "namaz/" + n), ...["cel", "sohranenie", "udalenie"].map(n => "ui/pf-" + n), ...["pervyy-shag", "tri-dnya", "nedelya", "alfavit", "fatiha", "trenirovka", "bez-oshibok", "chtec", "mesyac", "tadzhvid", "pyat-sur", "put-chteca"].map(n => "ui/nagrada-" + n)]; // разделы нижней панели
const WARM_1 = ["ui/kibla-kolco", "ui/kibla-kaaba", "ui/ramadan-zastavka", "ui/vhodnoy-test-zastavka", "ui/ekzamen-zastavka", "ui/pusto-zikr", "ui/pusto-oshibki", "ui/pusto-moi-ayaty", "ui/n99-karta", ...Object.values(MN_PIC).map(n => "ui/" + n), "cal/luna", "quiz/menu", "quiz/header", "quiz/day-bg", "quiz/day-emblem"];
const WARM_2 = () => [...[...HOLI_PIC].map(id => "cal/" + id), ...QZ_THEMES.map(t => "quiz/cover-" + t.id)];
function warmPics() {
  const c = navigator.connection || {}, lite = c.saveData || /2g/.test(c.effectiveType || "");
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 800));
  // по три сразу: быстро, но сеть остаётся свободной для того, что человек открывает сейчас
  const load = list => { const q = list.map(n => `img/${n}.webp`), next = () => q.length ? picDecode(q.shift()).then(next) : null; return Promise.all([next(), next(), next()]); };
  // данные разделов: чтобы первое открытие «Намаза», «Зикра», «99 имён», правил и своих сур не ждало сеть
  const data = () => { [loadNZ, loadZD, loadNames, loadAOD, loadTJ].forEach(f => f().catch(() => {}));
    [...new Set([S.last?.s, ...Object.keys(S.bm || {}).map(k => +k.split(":")[0])])].filter(Boolean).slice(0, 8).forEach(n => loadSura(n).catch(() => {})); };
  idle(() => { const was = S.city; placeNamed(was).then(c => { if (c && c !== was && S.city === was) { S.city = c; save(); if (was.src !== c.src && /^#\/(namaz\/|calendar|$)/.test(location.hash || "#/")) route(); } }); cssPics(); data(); pwWarm().catch(() => {}); load(WARM_0()).then(() => { READERS.forEach(r => r.img && picDecode(r.img[0])); return load([...new Set(WARM_1)]); }).then(() => { if (!lite) idle(() => load(WARM_2())); }); });
}
/* Страница осталась открытой: пока её не было видно, мог наступить новый день или прогресс изменился в другой вкладке.
   Возвращаются к ней — показываем сегодняшнее; урок, экзамен, чтение и открытое окно не трогаем. */
let DAY = today(), HIDDEN = 0, CHANGED = false, REDRAW = false;
const DAY_PAGES = /^#\/(?:$|me$|course|practice$|quiz$|calendar|names$|zikr|namaz(?:$|\/ramadan))|^#?$/, DATA_PAGES = /^#\/(?:$|me$|course|practice$|quiz$|zikr(?!\/c))|^#?$/;
const midTask = () => !!(document.documentElement.classList.contains("sheet-open") || ASK_DISMISS || MORE_CLOSE || CITY_SHEET_CLOSE || !Audio1.paused || document.body.classList.contains("flow-on") || document.activeElement?.matches?.("input,textarea,select"));
function wakeUp() {
  if (document.visibilityState === "hidden" || !CORE || !COURSE) return;
  const busy = midTask(), got = takeSaved(busy), day = today() !== DAY, hash = routeHash(), away = HIDDEN ? Date.now() - HIDDEN : 0; HIDDEN = 0;
  if (got || day) renderTopStats();
  if (got) { CHANGED = true; if (got.theme) applyTheme(); }
  if (busy) return;
  if (REDRAW || got && (got.lang || got.theme)) { DAY = today(); CHANGED = REDRAW = false; applyTheme(); return rerender(); }
  // счётчик зикра в полночь не обнуляем под рукой: новый день он покажет, если телефон отложили хотя бы на полчаса
  const go = day && DAY_PAGES.test(hash) && !(/^#\/zikr\/c/.test(hash) && away < 18e5) || CHANGED && DATA_PAGES.test(hash);
  if (!go && /^#\/zikr\/c/.test(hash)) return;
  DAY = today(); CHANGED = false; if (go) route();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") HIDDEN = Date.now(); else wakeUp(); });
addEventListener("pageshow", e => { if (e.persisted) wakeUp(); });
addEventListener("storage", e => { // другая вкладка записала прогресс: забираем сразу, а экран обновим, когда к нему вернутся
  if (e.key !== KEY || !CORE || !COURSE) return;
  const got = takeSaved(document.visibilityState !== "hidden" || midTask()); if (!got) return;
  CHANGED = true; if (got.lang || got.theme) REDRAW = true; renderTopStats();
});
(function midnight() { const d = new Date(); d.setHours(24, 0, 2, 0); setTimeout(() => { wakeUp(); midnight(); }, Math.min(d - Date.now(), 36e5)); })();
async function boot() {
  // защита от «кликджекинга»: сайт не работает внутри чужой рамки (iframe) — GitHub Pages не умеет запрещать это заголовком
  if (window.top !== window.self) { try { window.top.location.replace(window.self.location.href); } catch (e) { document.body.textContent = ""; } return; }
  loadGlyphs().catch(() => {});
  if (/^(#\/?)?$/.test(location.hash)) picDecode(HOME_PIC); // первый экран: картинка грузится вместе с данными
  if (/^#\/namaz\/times/.test(location.hash)) pwWarm().catch(() => {});
  if (SK && SK.bad) return; // оформление не загрузилось: на экране уже сообщение и кнопка «Обновить»
  shell();
  const sk = skelView();
  if (sk) { // заготовки уже видны: не проигрываем их появление заново и продолжаем перелив с того же места
    const ms = performance.now() - SK.t0; sk.style.setProperty("--sd", 150 - ms + "ms"); sk.style.setProperty("--sp", 300 - ms % 2000 + "ms");
    if (document.documentElement.dataset.sk === "sura") document.body.dataset.page = "sura"; // у суры своя ширина
    $("#view").append(sk); $("#view").setAttribute("aria-busy", "true");
  } else $("#view").append(h("div", { class: "loading" }, "…"));
  try {
    [CORE, COURSE] = await Promise.all([fetchJSON("data/core.json"), fetchJSON("data/course.json")]);
  } catch (e) {
    if (SK) SK.done(); $("#view").innerHTML = ""; $("#view").removeAttribute("aria-busy");
    $("#view").append(loadFail(LX("Не удалось загрузить данные. Обновите страницу.", "Деректер жүктелмеді. Бетті жаңартыңыз.", "Veriler yüklenemedi. Sayfayı yenileyin."), () => location.reload()));
    return;
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // прокрутку возвращаем сами (SCROLLS), браузер не дёргает страницу до показа экрана
  window.addEventListener("hashchange", route);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (S.theme === "system") setTheme("system"); });
  // подвал показываем после первой страницы: иначе он мелькает наверху и «прыгает» вниз при загрузке
  Promise.resolve(route()).finally(() => { document.body.classList.add("booted"); warmPics(); });
  checkBadges();
  takeOldName();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
/* ═════════════ пошаговый урок: теория по шагам, после каждого шага — практика ═════════════ */
// короткие тоны ответа (WebAudio, без файлов) и лёгкая вибрация
let FX_CTX = null;
function fxTone(kind) {
  try {
    FX_CTX = FX_CTX || new (window.AudioContext || window.webkitAudioContext)();
    const t = FX_CTX.currentTime, notes = kind === "ok" ? [660, 880] : kind === "win" ? [523, 659, 784, 1046] : kind === "tick" ? [990] : [233, 196];
    notes.forEach((f, i) => {
      const o = FX_CTX.createOscillator(), g = FX_CTX.createGain(), at = t + i * (kind === "win" ? .11 : .09);
      o.type = kind === "bad" ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(kind === "tick" ? .05 : .11, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .24);
      o.connect(g).connect(FX_CTX.destination); o.start(at); o.stop(at + .26);
    });
  } catch (e) {}
  try { if (navigator.vibrate && kind !== "tick") navigator.vibrate(kind === "bad" ? [25, 40, 25] : 12); } catch (e) {}
}
const VOWEL_TL = { "َ": ["а", "а", "a"], "ِ": ["и", "і", "i"], "ُ": ["у", "ұ", "u"], "ً": ["ан", "ан", "an"], "ٍ": ["ин", "ін", "in"], "ٌ": ["ун", "ұн", "un"] };
// чтение только простого слога «буква + огласовка» — для остального транскрипцию не придумываем
function cvTl(syl) {
  const ch = [...String(syl).trim()];
  if (ch.length !== 2 || !VOWEL_TL[ch[1]]) return null;
  const Lt = letterBy(ch[0]); if (!Lt || "اء".includes(ch[0])) return null;
  const s = L(Lt.sound); if (!s || s.length > 3) return null;
  return s + LX(...VOWEL_TL[ch[1]]);
}
const plainAr = s => String(s).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, "");
// высота нижней панели «Дальше» (с ответом она выше) — запас под содержимым шага, см. --fh в app.css
function flowRoom(foot) {
  if (typeof ResizeObserver !== "function") return;
  const ro = new ResizeObserver(() => foot.parentElement?.style.setProperty("--fh", foot.offsetHeight + "px"));
  ro.observe(foot); onRouteLeave(() => ro.disconnect());
}
// изразец с буквой: тёмная пластина с узором и золотой рамкой, одна буква рисуется контуром
function flowPlate(ch, cls = "") {
  const g = h("span", { class: "fp-g", lang: "ar", role: "img", "aria-label": ch });
  if ([...plainAr(ch)].length === 1) paintGlyph(g, plainAr(ch) === ch ? ch : ch); else { g.textContent = ch; g.classList.add("txt"); }
  return h("div", { class: "flow-plate " + cls }, g);
}
const isHeavy = b => ["table", "ayah", "sura", "rex", "makhraj", "modules", "hifzlinks"].includes(b.type);
async function pageLessonFlow(v, n, les, M) {
  const required = les.blocks.flatMap((b, i) => { const p = { ex: "e", trace: "t", test: "test" }[b.type]; return p ? [p + n + "." + i] : []; });
  const st = { miss: 0, asked: 0, combo: 0, best: 0, xp0: S.xp, replay: [], games: [] };
  const ctx = { n, solved: new Set(required.filter(k => S.ex[k])), total: required.length, onSolve(key, el, xp = 5) {
    if (!required.includes(key)) return;
    if (!ctx.solved.has(key)) { ctx.solved.add(key); if (!S.ex[key]) { S.ex[key] = 1; addXP(xp, el); } save(); }
  } };
  // буквы, которые человек уже прошёл (для игр модуля 1); дальше — весь алфавит
  let known = CORE.letters.map(x => x.ar);
  if (M.id === 1) { const m1 = await loadModule(1); known = [...new Set(m1.filter(x => x.n <= n).flatMap(x => x.blocks.filter(b => b.type === "letter").map(b => b.ar)))]; }
  if (!v.isConnected) return;
  document.body.classList.add("flow-on"); onRouteLeave(() => document.body.classList.remove("flow-on"));

  /* ── каркас: сверху выход, полоса и серия; снизу — ответ и кнопка ── */
  const bar = h("i"), combo = h("span", { class: "flow-combo", "aria-live": "polite", title: LX("Ответы подряд без ошибок", "Қатесіз қатарынан жауаптар", "Üst üste doğru cevaplar"), html: icon("flame") + "<b class=num>0</b>" });
  const top = h("header", { class: "flow-top" },
    h("a", { class: "iconbtn flow-x", href: "#/course", title: LX("Выйти из урока", "Сабақтан шығу", "Dersten çık"), html: icon("close") }),
    h("span", { class: "flow-bar", "aria-hidden": "true" }, bar), combo);
  const stage = h("div", { class: "flow-stage" });
  const msg = h("div", { class: "flow-msg", role: "status", "aria-live": "polite" });
  const go = h("button", { class: "btn flow-go", type: "button" });
  const skip = h("button", { class: "flow-skip", type: "button", hidden: "" }, LX("Пропустить", "Өткізу", "Atla"));
  const foot = h("footer", { class: "flow-foot" }, msg, h("div", { class: "flow-acts" }, skip, go)); flowRoom(foot);
  const wrap = h("article", { class: "flow", lang: S.lang, "data-audio-rate": "1" }, top, stage, foot);
  v.append(wrap);

  /* ── ответы: серия, ошибки, нижняя плашка ── */
  const setCombo = () => { combo.querySelector("b").textContent = st.combo; combo.classList.toggle("hot", st.combo >= 3); };
  const praise = () => st.combo >= 3 ? LX(`${st.combo} подряд без ошибок!`, `Қатесіз ${st.combo} рет қатарынан!`, `Üst üste ${st.combo} doğru!`) : pick([LX("Верно!", "Дұрыс!", "Doğru!"), LX("Отлично!", "Керемет!", "Harika!"), LX("Так держать!", "Жарайсыз!", "Aynen böyle!")]);
  const feel = (ok, text, sound = true) => {
    foot.className = "flow-foot " + (ok ? "ok" : "bad");
    msg.innerHTML = `<span class="fm-ic">${icon(ok ? "check" : "close")}</span><span>${text}</span>`;
    if (ok) { combo.classList.remove("pop"); void combo.offsetWidth; combo.classList.add("pop"); }
    if (sound) fxTone(ok ? "ok" : "bad");
  };
  const calm = (ms = 1300) => setTimeout(() => { if (foot.classList.contains("bad")) { foot.className = "flow-foot"; msg.innerHTML = ""; } }, ms);
  const hit = () => { st.asked++; st.combo++; st.best = Math.max(st.best, st.combo); setCombo(); };
  const missed = replayCard => { st.asked++; st.miss++; st.combo = 0; setCombo(); if (replayCard) st.replay.push(replayCard); };

  /* ── карточки ── */
  const cards = [];
  let idx = 0, unlockCur = () => {};
  const add = c => cards.push(c);
  // c: { make(el) → элемент, gate: ждать действия, goLabel, skippable, cls }
  const render = () => {
    const c = cards[idx]; go.onclick = next; // у итога своя кнопка: «Карта курса»
    bar.style.width = `${Math.round(idx / cards.length * 100)}%`;
    foot.className = "flow-foot"; msg.innerHTML = ""; skip.hidden = !c.skippable;
    go.disabled = !!c.gate; go.innerHTML = esc(c.goLabel || LX("Дальше", "Келесі", "Devam")) + icon("arrow");
    let opened = !c.gate;
    unlockCur = label => { if (opened && !label) return; opened = true; c.gate = false; go.disabled = false; if (label) go.innerHTML = esc(label) + icon("arrow"); };
    stage.innerHTML = "";
    const el = h("section", { class: "flow-card " + (c.cls || ""), tabindex: "-1" });
    el.append(c.make(el));
    stage.append(el); stopAudio();
    window.scrollTo({ top: 0, behavior: "instant" }); el.focus({ preventScroll: true });
  };
  // owed — вернулись с итога к пропущенным заданиям: после каждого сразу следующее пропущенное, затем снова итог
  let owed = false;
  const unsolved = () => cards.findIndex((c, k) => c.need && !ctx.solved.has(c.need) && k !== idx);
  const next = () => { if (go.disabled) return;
    if (owed) { const k = unsolved(); owed = k >= 0; idx = k >= 0 ? k : cards.length - 1; render(); }
    else if (idx < cards.length - 1) { idx++; render(); } };
  skip.onclick = () => { if (owed) { owed = false; idx = cards.length - 1; render(); return; } go.disabled = false; next(); };
  const onKey = e => { if (e.key === "Enter" && !e.target.closest("button,a,input,select")) next(); };
  document.addEventListener("keydown", onKey); onRouteLeave(() => document.removeEventListener("keydown", onKey));

  const head = (kicker, title) => h("div", { class: "flow-head" }, kicker ? h("span", { class: "flow-kick" }, kicker) : null, title ? h("h2", { html: title }) : null);
  // вопрос с одним ответом: ошибка → правильный вариант подсвечен, вопрос вернётся в конце
  const quiz = ({ kicker, q, prompt, options, answer, ar = true, again = true }) => ({ gate: true, cls: "fc-quiz", make() {
    const box = h("div", { class: "opts flow-opts" + (ar ? "" : " txt") });
    let over = false;
    options.forEach((o, i) => {
      const b = h("button", { type: "button", class: "opt" + (ar ? " ar-o" : "") }, o);
      b.onclick = () => {
        if (over) return; over = true;
        if (i === answer) { b.classList.add("right"); hit(); feel(true, praise()); }
        else { b.classList.add("wrong"); box.children[answer].classList.add("right"); missed(again ? mixQuiz({ kicker: LX("Ещё раз", "Тағы бір рет", "Bir daha"), q, prompt, options, answer, ar, again: false }) : null);
          feel(false, LX("Правильный ответ: ", "Дұрыс жауап: ", "Doğru cevap: ") + `<b class="${ar ? "ar" : ""}">${esc(options[answer])}</b>`); }
        unlockCur();
      };
      box.append(b);
    });
    return h("div", {}, head(kicker || LX("Практика", "Тәжірибе", "Pratik"), q), prompt ? flowPlate(prompt, "sm") : null, fitOpts(box));
  } });
  const mixQuiz = o => { const order = shuffle(o.options.map((_, i) => i)); return quiz({ ...o, options: order.map(i => o.options[i]), answer: order.indexOf(o.answer) }); };
  // задание курса (с теми же ключами прогресса), ошибки ловим по классам
  const exCard = (b, i) => ({ need: "e" + n + "." + i, gate: !S.ex["e" + n + "." + i], cls: "fc-ex", make() {
    let first = true;
    const node = exEl(b, `${n}.${i}`, ctx, { noTag: true, onDone: ok => { if (ok) { if (first) hit(); first = false; feel(true, b.explain ? praise() + " " + mdInline(b.explain) : praise()); unlockCur(); } } });
    const seen = new WeakSet();
    new MutationObserver(ms => {
      for (const m of ms) {
        const t = m.target; if (!t.classList) continue;
        const bad = t.classList.contains("wrong") || t.classList.contains("miss") || (t.classList.contains("fb") && t.classList.contains("bad"));
        if (bad && !seen.has(t)) { seen.add(t); if (first) { first = false; missed(b.kind === "mcq" ? exReplay(b) : null); }
          feel(false, LX("Почти. Попробуйте ещё раз.", "Сәл қалды. Тағы байқап көріңіз.", "Az kaldı. Tekrar deneyin.")); calm(); }
      }
    }).observe(node, { subtree: true, attributes: true, attributeFilter: ["class"] });
    return h("div", {}, head(LX("Практика", "Тәжірибе", "Pratik"), mdInline(b.q)), node);
  } });
  const exReplay = b => ({ gate: true, cls: "fc-ex", make() {
    const node = exEl(b, "rp" + n, null, { noTag: true, single: true, onDone: ok => { if (ok) { hit(); feel(true, praise()); } else { missed(); feel(false, LX("Посмотрите верный ответ, и идём дальше.", "Дұрыс жауапты қарап, әрі қарай жүрейік.", "Doğru cevaba bakın ve devam edelim.")); } unlockCur(); } });
    return h("div", {}, head(LX("Ещё раз", "Тағы бір рет", "Bir daha"), mdInline(b.q)), node);
  } });

  /* ── игры ── */
  // «Найди пару»: арабское слева, чтение или значение справа
  const matchGame = (pairs, title) => ({ gate: true, cls: "fc-game fc-match", make() {
    const P = shuffle(pairs).slice(0, 5); let sel = null, done = 0, errs = 0; const t0 = Date.now();
    const colA = h("div", { class: "mg-col ar-c" }), colB = h("div", { class: "mg-col" });
    const tile = (txt, k, side) => { const b = h("button", { type: "button", class: "mg-t" + (side ? "" : " ar"), lang: side ? S.lang : "ar" }, txt); b.dataset.k = k; b.dataset.s = side;
      b.onclick = () => {
        if (b.classList.contains("ok")) return;
        if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); return; }
        if (sel.dataset.k === b.dataset.k) { [sel, b].forEach(x => { x.classList.remove("sel"); x.classList.add("ok"); }); sel = null; fxTone("tick");
          if (++done === P.length) { const sec = Math.round((Date.now() - t0) / 1000); if (!errs) hit(); else missed(); st.games.push([LX("Найди пару", "Жұбын тап", "Eşini bul"), LX(`${sec} с`, `${sec} с`, `${sec} sn`)]);
            feel(true, errs ? LX(`Все пары за ${sec} с. Ошибок: ${errs}.`, `Барлық жұп ${sec} с ішінде. Қате: ${errs}.`, `Tüm çiftler ${sec} sn'de. Hata: ${errs}.`) : LX(`Все пары за ${sec} с без ошибок!`, `Барлық жұп ${sec} с ішінде, қатесіз!`, `Tüm çiftler ${sec} sn'de, hatasız!`), false); fxTone("win"); unlockCur(); } }
        else { errs++; const a = sel; [a, b].forEach(x => x.classList.add("no")); setTimeout(() => [a, b].forEach(x => x.classList.remove("no", "sel")), 450); sel = null; fxTone("bad"); }
      }; return b; };
    shuffle(P.map((_, k) => k)).forEach(k => colA.append(tile(P[k].a, k, 0)));
    shuffle(P.map((_, k) => k)).forEach(k => colB.append(tile(P[k].b, k, 1)));
    return h("div", {}, head(LX("Игра · найди пару", "Ойын · жұбын тап", "Oyun · eşini bul"), title), h("div", { class: "mg" }, colA, colB),
      h("p", { class: "flow-note" }, LX("Нажмите арабское, затем его пару.", "Арабшасын, сосын жұбын басыңыз.", "Önce Arapçasına, sonra eşine dokunun.")));
  } });
  // «На скорость»: 20 секунд найти нужное среди шести
  const speedGame = (pool, label, asks) => ({ gate: true, cls: "fc-game fc-speed", make() {
    let score = 0, left = 20, timer = null, cur = null, started = false;
    const best = (S.speed || {})[n] || 0;
    const clock = h("b", { class: "num" }, "20"), scoreEl = h("b", { class: "num" }, "0");
    const ask = h("div", { class: "sp-ask" }), grid = h("div", { class: "sp-grid wait" });
    const deal = () => {
      cur = pick(asks || pool);
      ask.innerHTML = `${esc(LX("Найдите", "Табыңыз", "Bulun"))} <b>${esc(label(cur))}</b>`;
      const opts = shuffle([cur, ...shuffle(pool.filter(x => x !== cur)).slice(0, pool.length >= 6 ? 5 : 3)]); // 6 — три в ряд, иначе 4 — два в ряд
      grid.innerHTML = ""; grid.dataset.n = opts.length; opts.forEach(o => { const b = h("button", { type: "button", lang: "ar" }, o);
        b.onclick = () => { if (!started || left <= 0) return; if (o === cur) { score++; scoreEl.textContent = score; fxTone("tick"); b.classList.add("ok"); setTimeout(() => { if (left > 0) deal(); }, 140); } else { left = Math.max(0, left - 2); clock.textContent = left; b.classList.add("no"); fxTone("bad"); setTimeout(() => b.classList.remove("no"), 300); if (left <= 0) finish(); } };
        grid.append(b); });
    };
    const finish = () => {
      if (timer === -1) return; clearInterval(timer); timer = -1; grid.classList.add("over");
      S.speed = S.speed || {}; const rec = score > best; if (rec) { S.speed[n] = score; save(); }
      st.games.push([LX("На скорость", "Жылдамдыққа", "Hız"), String(score)]);
      if (score >= 6) hit();
      feel(true, rec && best ? LX(`Новый рекорд: ${score}! Было ${best}.`, `Жаңа рекорд: ${score}! Бұрын ${best}.`, `Yeni rekor: ${score}! Önceki ${best}.`) : LX(`Время! Найдено: ${score}.`, `Уақыт бітті! Табылды: ${score}.`, `Süre bitti! Bulunan: ${score}.`), false); fxTone("win"); unlockCur();
    };
    const startB = h("button", { class: "btn sp-start", type: "button", html: icon("play") + esc(LX("Старт", "Бастау", "Başla")) });
    startB.onclick = () => { started = true; startB.remove(); grid.classList.remove("wait"); deal(); timer = setInterval(() => { left--; clock.textContent = Math.max(0, left); if (left <= 0) finish(); }, 1000); onRouteLeave(() => clearInterval(timer)); };
    deal();
    return h("div", {}, head(LX("Игра · на скорость", "Ойын · жылдамдыққа", "Oyun · hız"), LX("20 секунд: найдите как можно больше. Ошибка отнимает 2 секунды.", "20 секунд: мүмкіндігінше көп табыңыз. Қате 2 секундты алады.", "20 saniye: olabildiğince çok bulun. Hata 2 saniye götürür.")),
      h("div", { class: "sp-bar" }, h("span", { class: "sp-c", html: icon("clock") }, clock), ask, h("span", { class: "sp-c", html: icon("star") }, scoreEl)),
      grid, startB, best ? h("p", { class: "flow-note" }, LX(`Ваш рекорд: ${best}`, `Рекордыңыз: ${best}`, `Rekorunuz: ${best}`)) : null);
  } });
  // «Найди правило в аяте»: нажать на все места с правилом
  const huntGame = (lines, key) => ({ gate: true, cls: "fc-game fc-hunt", make() {
    const R = CORE.rules[key]; let need = 0, got = 0, errs = 0;
    const box = h("div", { class: "hunt" });
    for (const ln of lines) {
      const row = h("div", { class: "hunt-l", lang: "ar" });
      ln.sp.forEach(([t, r]) => {
        const s = h("span", { class: "hs" }, t);
        if (r === key) need++;
        s.onclick = () => {
          if (s.classList.contains("ok")) return;
          if (r === key) { s.classList.add("ok"); s.style.color = RC(key); fxTone("tick"); if (++got === need) { if (!errs) hit(); else missed(); st.games.push([LX("Найди правило", "Ережені тап", "Kuralı bul"), `${got}/${need}`]);
            feel(true, need === 1 ? LX("Нашли!", "Таптыңыз!", "Buldunuz!") : LX(`Все ${need} найдены!`, `${need} орынның бәрі табылды!`, `${need} yerin hepsi bulundu!`), false); fxTone("win"); unlockCur(); } }
          else { errs++; s.classList.add("no"); setTimeout(() => s.classList.remove("no"), 400); fxTone("bad"); }
        };
        row.append(s);
      });
      box.append(h("div", { class: "hunt-r" }, row, ln.src ? h("span", { class: "pill" }, ln.src) : null));
    }
    return h("div", {}, head(LX("Игра · найди правило", "Ойын · ережені тап", "Oyun · kuralı bul"), LX(`Где здесь «${esc(L(R.name))}»?`, `Мұнда «${esc(L(R.name))}» қайда?`, `Burada «${esc(L(R.name))}» nerede?`)),
      h("p", { class: "flow-sub" }, h("i", { class: "rule-dot", style: `background:${RC(key)}` }), L(R.short)), box,
      h("p", { class: "flow-note" }, LX(`Мест с правилом: ${need}. Нажимайте прямо на текст.`, `Ереже бар орын: ${need}. Мәтіннің өзін басыңыз.`, `Kuralın geçtiği yer: ${need}. Doğrudan metne dokunun.`)));
  } });
  // «Собери аят»: слова по порядку, справа налево
  const ayWords = ay => { const out = []; ay.sp.map(x => x[0]).join("").split(/\s+/).filter(Boolean).forEach(w => { if (/^[\u06D6-\u06ED\u0610-\u061A]+$/.test(w) && out.length) out[out.length - 1] += " " + w; else out.push(w); }); return out; };
  const buildGame = (s, a) => ({ gate: true, cls: "fc-game fc-build", make() {
    const ay = SURA_D[s].ayat[a - 1], words = ayWords(ay);
    let k = 0, errs = 0;
    const slots = h("div", { class: "bd-slots", lang: "ar" }), pool = h("div", { class: "bd-pool" });
    shuffle(words.map((w, i) => [w, i])).forEach(([w, i]) => { const b = h("button", { type: "button", lang: "ar" }, w);
      b.onclick = () => {
        if (b.disabled) return;
        if (words[i] === words[k]) { b.disabled = true; slots.append(h("span", {}, words[k])); k++; fxTone("tick");
          if (k === words.length) { pool.hidden = true; if (!errs) hit(); else missed(); st.games.push([LX("Собери аят", "Аятты құрастыр", "Ayeti kur"), `${s}:${a}`]);
            feel(true, LX("Аят собран! Послушайте, как он звучит.", "Аят құрастырылды! Қалай естілетінін тыңдаңыз.", "Ayet tamam! Nasıl okunduğunu dinleyin."), false); fxTone("win"); unlockCur(); } }
        else { errs++; b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 400); fxTone("bad"); }
      }; pool.append(b); });
    const pb = h("button", { class: "btn ghost", type: "button", html: icon("sound") + esc(LX("Послушать аят", "Аятты тыңдау", "Ayeti dinle")) });
    pb.onclick = () => playURL(ayahURL(s, a), pb);
    return h("div", {}, head(LX("Игра · собери аят", "Ойын · аятты құрастыр", "Oyun · ayeti kur"), LX("Нажимайте слова по порядку", "Сөздерді ретімен басыңыз", "Kelimelere sırayla dokunun")),
      h("p", { class: "flow-sub fs-ref" }, ayahRef(s, a)),
      h("p", { class: "flow-sub tl" }, capFirst(TRL(ay.tr))), slots, pool, h("div", { class: "row", style: "justify-content:center;margin-top:14px" }, pb));
  } });

  /* ── первый экран урока ── */
  const hasLetter = les.blocks.some(b => b.type === "letter");
  const tasks = les.blocks.filter(b => ["ex", "test", "trace"].includes(b.type)).length;
  if (!hasLetter) add({ cls: "fc-open", make: () => h("div", { class: "flow-open" }, flowPlate(heroGlyph(les), "md"),
    h("span", { class: "flow-kick" }, `${LX("Урок", "Сабақ", "Ders")} ${n} · ${L(M.title)}`), h("h1", { html: mdInline(les.title) }),
    h("p", {}, h("b", {}, LX("Цель: ", "Мақсат: ", "Hedef: ")), h("span", { html: mdInline(les.goal) })),
    h("div", { class: "flow-plan" }, h("span", { html: icon("book") + esc(LX("Теория по шагам", "Теория қадаммен", "Adım adım teori")) }), h("span", { html: icon("target") + esc(LX("После каждого шага — практика", "Әр қадамнан кейін — тәжірибе", "Her adımdan sonra pratik")) }),
      tasks ? h("span", { html: icon("check") + esc(LX(`${tasks} ${plRu(tasks, "задание", "задания", "заданий")} курса`, `Курстың ${tasks} тапсырмасы`, `Kursun ${tasks} görevi`)) }) : null),
    h("a", { class: "flow-classic", href: `#/lesson/${n}/theory` }, LX("Открыть урок одной страницей", "Сабақты бір бетте ашу", "Dersi tek sayfada aç"))) });

  /* ── урок → экраны: по разделам между разделителями ── */
  const topicRules = new Set(les.blocks.flatMap(b => b.type === "legend" ? b.keys : b.type === "rex" ? b.items.flatMap(it => it.sp.map(x => x[1]).filter(Boolean)) : []));
  const sections = [[]];
  les.blocks.forEach((b, i) => { if (b.type === "sep") sections.push([]); else sections[sections.length - 1].push([b, i]); });
  const gamesWanted = [];
  for (const sec of sections) {
    const lb = sec.find(([b]) => b.type === "letter"), Lt = lb && letterBy(lb[0].ar);
    const pool = [...new Set(sec.flatMap(([b]) => b.kind === "tap" ? b.grid : b.kind === "mcq" ? b.options.map(o => o.ar).filter(Boolean) : []))].filter(x => Lt && x !== Lt.ar && [...x].length === 1);
    const exs = sec.filter(([b]) => b.type === "ex");
    const steps = [];
    let scr = null, title = "", tipShown = false;
    const open = t => { scr = { title: t, blocks: [] }; steps.push({ kind: "read", scr }); };
    const step = c => { scr = null; steps.push({ kind: "card", c }); };
    const addRead = (b, i, cands) => {
      if (!scr || scr.blocks.length >= 3 || (isHeavy(b) && scr.blocks.some(([x]) => isHeavy(x)))) open(title);
      scr.blocks.push([b, i]); (scr.cands = scr.cands || []).push(...cands);
    };
    for (const [b, i] of sec) {
      if (b.type === "ex" || b.type === "check") continue;
      if (b.type === "h") { title = L(b.t); open(title); continue; }
      if (b.type === "letter") {
        step({ cls: "fc-intro", make: () => {
          const say = h("button", { class: "saybtn big", type: "button", html: icon("sound") + `<span>${esc(LX("Послушать название", "Атын тыңдау", "Adını dinle"))}</span><span class="ar">${AR_NAMES[Lt.ar] || Lt.ar}</span>` });
          say.onclick = () => speakAr(AR_NAMES[Lt.ar] || Lt.ar, say, Lt.words?.[0]?.loc);
          return h("div", {}, head(LX("Новая буква", "Жаңа әріп", "Yeni harf"), LX(`Знакомьтесь: «${esc(L(Lt.name))}»`, `Танысыңыз: «${esc(L(Lt.name))}»`, `Tanışın: «${esc(L(Lt.name))}»`)),
            flowPlate(Lt.ar, "xl"), h("div", { class: "flow-facts" }, h("span", {}, LX("Звук", "Дыбыс", "Ses")), h("b", {}, L(Lt.sound)), h("small", { html: mdInline(Lt.cmp) })), say);
        } });
        if (pool.length >= 3) { const opts = shuffle([Lt.ar, ...shuffle(pool).slice(0, 3)]);
          step(quiz({ kicker: LX("Практика: узнайте букву", "Тәжірибе: әріпті табыңыз", "Pratik: harfi bulun"), q: LX(`Где буква «${esc(L(Lt.name))}»?`, `«${esc(L(Lt.name))}» әрпі қайсы?`, `«${esc(L(Lt.name))}» harfi hangisi?`), options: opts, answer: opts.indexOf(Lt.ar) })); }
        // полная карточка буквы: название, звук, махрадж, сифаты, соединение — теория не урезана
        step({ cls: "fc-read", make: () => h("div", {}, head(LX("Теория", "Теория", "Teori"), LX(`Всё о букве «${esc(L(Lt.name))}»`, `«${esc(L(Lt.name))}» әрпі туралы бәрі`, `«${esc(L(Lt.name))}» harfi hakkında her şey`)), letterCard(Lt),
          h("p", { class: "flow-note" }, LX("Сифаты — свойства звука. Подробно их разберём в модуле «Таджвид».", "Сифаттар — дыбыстың қасиеттері. Толығырақ «Тәжуид» модулінде.", "Sıfatlar sesin özellikleridir. Ayrıntısı «Tecvid» modülünde."))) });
        if (Lt.joins !== undefined && Lt.ar !== "ء") step(quiz({ q: LX(`Соединяется ли «${esc(L(Lt.name))}» со следующей буквой слева?`, `«${esc(L(Lt.name))}» келесі әріппен сол жақтан қосыла ма?`, `«${esc(L(Lt.name))}» soldaki harfle birleşir mi?`), options: [LX("Да, с обеих сторон", "Иә, екі жағынан", "Evet, iki taraftan"), LX("Нет, только справа", "Жоқ, тек оң жақтан", "Hayır, sadece sağdan")], answer: Lt.joins ? 0 : 1, ar: false }));
      } else if (b.type === "makhraj") {
        const t = title;
        step({ cls: "fc-mk", make: () => h("div", {}, head(LX("Теория: где рождается звук", "Теория: дыбыс қайдан шығады", "Teori: ses nereden çıkar"), b.keys.length === 1 ? esc(L(CORE.makhraj[b.keys[0]].name)) : esc(t || LX("Места образования звуков", "Дыбыстардың шығу орындары", "Seslerin çıkış yerleri"))), makhrajEl(b.keys),
          b.keys.length === 1 ? h("p", { class: "flow-try" }, LX("Попробуйте сами: ", "Өзіңіз байқап көріңіз: ", "Kendiniz deneyin: "), h("b", {}, L(CORE.makhraj[b.keys[0]].desc)), " ", LX("Скажите звук вслух.", "Дыбысты дауыстап айтыңыз.", "Sesi yüksek sesle söyleyin.")) : null) });
        const ks = b.keys.filter(k => MK_LETTERS[k]);
        if (ks.length >= 2) { const four = shuffle(ks).slice(0, 4), k = Math.floor(Math.random() * four.length);
          // три длинных названия не встают в один ряд — четвёртым берём другой махрадж (заведомо неверный)
          if (four.length === 3) four.push(pick(Object.keys(MK_LETTERS).filter(x => !four.includes(x))));
          step(mixQuiz({ q: LX("Где образуются эти буквы?", "Бұл әріптер қайдан шығады?", "Bu harfler nereden çıkar?"), prompt: MK_LETTERS[four[k]], options: four.map(x => L(CORE.makhraj[x].name)), answer: k, ar: false })); }
      } else if (b.type === "forms") {
        const F = letterBy(b.ar), names = F.ar === "ء" ? HAMZA_N.map(x => L({ kk: x[0], ru: x[1], tr: x[2] })) : L(UI.forms4);
        step({ gate: true, cls: "fc-forms", make: () => {
          let opened = 0;
          const grid = h("div", { class: "flow-forms" }, F.forms.map((f, k) => {
            const t = h("button", { type: "button", class: "ff" }, h("span", { class: "ff-a", lang: "ar" }, f), h("span", { class: "ff-n" }, "?"));
            t.onclick = () => { if (t.classList.contains("open")) return; t.classList.add("open"); t.lastChild.textContent = names[k]; fxTone("tick"); if (++opened === F.forms.length) { feel(true, LX("Все формы открыты. Звук везде один.", "Барлық форма ашылды. Дыбыс бәрінде бірдей.", "Bütün şekiller açıldı. Ses hep aynı."), false); unlockCur(); } };
            return t;
          }));
          return h("div", {}, head(LX("Теория: формы буквы", "Теория: әріп формалары", "Teori: harfin şekilleri"), LX("Нажмите на каждую: где она стоит в слове?", "Әрқайсысын басыңыз: сөзде қай жерде тұрады?", "Her birine dokunun: kelimenin neresinde durur?")), grid);
        } });
        if (!hasLetter && F.forms.length === 4) gamesWanted.unshift({ t: "match", pairs: F.forms.map((f, k) => ({ a: f, b: names[k] })), title: LX("Форма и место в слове", "Форма және сөздегі орны", "Şekil ve kelimedeki yeri") });
        if (F.forms.length === 4 && F.ar !== "ء") { const ord = Math.floor(Math.random() * 4);
          step(mixQuiz({ q: LX(`Какая форма стоит ${["отдельно", "в начале слова", "в середине слова", "в конце слова"][ord]}?`, `Қай форма ${["жеке", "сөз басында", "сөз ортасында", "сөз соңында"][ord]} тұрады?`, `Hangi şekil ${["tek başına", "kelime başında", "kelime ortasında", "kelime sonunda"][ord]}?`), options: F.forms, answer: ord })); }
      } else if (b.type === "grid") {
        const label = title, items = b.items.slice(0, 18);
        step({ gate: items.length <= 12, cls: "fc-syl", make: () => {
          let heard = 0;
          const row = h("div", { class: "flow-syl" + (items.length > 6 ? " many" : "") + (items.some(x => [...plainAr(x)].length > 3) ? " long" : "") }, items.map(x => { const tl = cvTl(x); const t = h("button", { type: "button", class: "fs" }, h("span", { lang: "ar" }, x), tl ? h("small", {}, tl) : null);
            t.onclick = () => { speakAr(x, t, Lt?.words?.[0]?.loc); if (!t.classList.contains("heard")) { t.classList.add("heard"); if (++heard === items.length) { feel(true, LX("Все прослушаны. Теперь прочитайте их вслух по 3 раза.", "Бәрі тыңдалды. Енді әрқайсысын дауыстап 3 рет оқыңыз.", "Hepsi dinlendi. Şimdi her birini 3 kez sesli okuyun."), false); unlockCur(); } } };
            return t; }));
          return h("div", {}, head(LX("Практика: слушаем и читаем вслух", "Тәжірибе: тыңдап, дауыстап оқимыз", "Pratik: dinle ve sesli oku"), mdInline(label || LX("Нажмите на каждый пример и повторите за ним", "Әр мысалды басып, артынан қайталаңыз", "Her örneğe dokunun ve tekrar edin"))), row,
            Lt ? h("p", { class: "flow-note" }, LX("Значок над буквой — «а», под буквой — «и», завиток сверху — «у».", "Әріп үстіндегі белгі — «а», астындағы — «і», үстіндегі ирек — «ұ».", "Harfin üstündeki işaret «a», altındaki «i», üstteki kıvrım «u».")) : h("p", { class: "flow-note" }, LX("Нажмите на каждый пример: он прозвучит. Повторите вслух.", "Әр мысалды басыңыз: ол дыбысталады. Дауыстап қайталаңыз.", "Her örneğe dokunun: okunacak. Sesli tekrar edin.")));
        } });
        const cv = [...new Set(items.filter(cvTl))];
        if (cv.length >= 3) { const opts = shuffle(cv).slice(0, 4), k = Math.floor(Math.random() * opts.length);
          step(quiz({ kicker: LX("Практика: на глаз", "Тәжірибе: көзбен", "Pratik: gözle"), q: LX(`Какой слог читается «${cvTl(opts[k])}»?`, `Қай буын «${cvTl(opts[k])}» деп оқылады?`, `Hangi hece «${cvTl(opts[k])}» okunur?`), options: opts, answer: k }));
          const sp = gamesWanted.find(g => g.t === "speed"); if (sp) cv.forEach(x => { if (!sp.pool.includes(x)) sp.pool.push(x); }); else gamesWanted.push({ t: "speed", pool: cv, label: x => cvTl(x) });
          const mp = cv.map(x => ({ a: x, b: cvTl(x) })); if (new Set(mp.map(p => p.b)).size === mp.length && mp.length >= 4) gamesWanted.push({ t: "match", pairs: mp, title: LX("Слог и его чтение", "Буын және оның оқылуы", "Hece ve okunuşu") }); }
      } else if (b.type === "words" || b.type === "wordlist") {
        const W = b.type === "words" ? letterBy(b.ar).words : b.items, label = title;
        step({ cls: "fc-words", make: () => h("div", {}, head(LX("Теория: слова из Корана", "Теория: Құран сөздері", "Teori: Kur'an kelimeleri"), mdInline(label || LX("Нажмите на слово и послушайте", "Сөзді басып, тыңдаңыз", "Kelimeye dokunun ve dinleyin"))), wordsEl(W)) });
        const wm = W.filter(w => w.m), wt = W.filter(w => w.tr);
        // четыре слова — ровно два ряда; не хватает своих — добираем слово другой буквы с другим значением
        const four = (list, f) => { const same = (x, y) => plainAr(x.w) === plainAr(y.w) || L(f(x)) === L(f(y)), a = [];
          for (const w of shuffle(list)) if (a.length < 4 && !a.some(y => same(y, w))) a.push(w);
          const k = Math.floor(Math.random() * a.length);
          if (a.length === 3) { const extra = shuffle(known.flatMap(x => letterBy(x)?.words || []).concat(CORE.words || [])).find(w => w.w && f(w) && !a.some(y => same(y, w))); if (extra) a.push(extra); }
          return [a, k]; };
        const [wsM, kM] = four(wm, w => w.m), [wsT, kT] = four(wt, w => w.tr);
        if (wsM.length >= 3) { const ws = wsM, k = kM;
          step(mixQuiz({ q: LX(`Какое слово значит «${esc(L(ws[k].m))}»?`, `Қай сөздің мағынасы «${esc(L(ws[k].m))}»?`, `Hangi kelime «${esc(L(ws[k].m))}» demek?`), options: ws.map(w => w.w), answer: k })); }
        else if (wsT.length >= 3) { const ws = wsT, k = kT;
          step(mixQuiz({ q: LX(`Какое слово читается «${esc(L(ws[k].tr))}»?`, `Қай сөз «${esc(L(ws[k].tr))}» деп оқылады?`, `Hangi kelime «${esc(L(ws[k].tr))}» okunur?`), options: ws.map(w => w.w), answer: k })); }
        if (wt.length >= 3) gamesWanted.unshift({ t: "match", pairs: wt.map(w => ({ a: w.w, b: L(w.tr) })), title: LX("Слово и его чтение", "Сөз және оның оқылуы", "Kelime ve okunuşu") });
      } else if (b.type === "box" && b.kind === "kz" && Lt) { continue; // сравнение уже на карточке знакомства
      } else if (b.type === "box" && b.kind === "warn" && Lt) {
        if (tipShown) continue; tipShown = true;
        step({ cls: "fc-tip", make: () => h("div", {}, head(LX("Теория: секрет произношения", "Теория: айтылым құпиясы", "Teori: telaffuz sırrı"), LX("Так ошибаются многие", "Көп адам осылай қателеседі", "Çoğu kişi böyle yanılır")),
          h("div", { class: "box warn" }, h("h4", { html: icon("alert") + "<span>" + esc(LX("Частая ошибка", "Жиі қате", "Sık hata")) + "</span>" }), h("p", {}, L(Lt.err))),
          h("div", { class: "box tip" }, h("h4", { html: icon("bulb") + "<span>" + esc(LX("Как правильно", "Қалай дұрыс", "Doğrusu")) + "</span>" }), h("p", {}, L(Lt.fix)))) });
      } else if (b.type === "trace") {
        step({ need: "t" + n + "." + i, gate: !S.ex["t" + n + "." + i], skippable: true, cls: "fc-trace", make: () => {
          const node = traceEl(b.ar, `${n}.${i}`, { onSolve: (k, el, xp) => { ctx.onSolve(k, el, xp); hit(); feel(true, LX("Красиво написано!", "Әдемі жаздыңыз!", "Güzel yazdınız!")); unlockCur(); } });
          return h("div", {}, head(LX("Практика: письмо пальцем", "Тәжірибе: саусақпен жазу", "Pratik: parmakla yazma"), LX("Обведите букву справа налево, затем нажмите «Проверить»", "Әріпті оңнан солға айналдырып, «Тексеру» басыңыз", "Harfi sağdan sola çizin, sonra «Kontrol»e basın") + ` <span class="ar">${esc(b.ar)}</span>`), node);
        } });
      } else if (b.type === "test") {
        step({ need: "test" + n + "." + i, gate: !S.ex["test" + n + "." + i], cls: "fc-test", make: () => {
          const node = testEl(b, `${n}.${i}`, { n, onSolve: (k, el, xp) => { ctx.onSolve(k, el, xp); feel(true, LX("Контрольная сдана!", "Бақылау тапсырылды!", "Sınav geçildi!"), false); fxTone("win"); unlockCur(); } });
          const fin = n === 110, pass = Math.max(b.pass || 0, fin ? 85 : 80), cnt = Math.max(b.items.length, Math.min(fin ? 30 : 20, b.items.length + (b.bank || []).length));
          return h("div", {}, head(fin ? LX("Итоговый экзамен", "Қорытынды емтихан", "Final sınavı") : LX("Контрольная", "Бақылау", "Sınav"), LX(`${cnt} вопросов, чтобы сдать — ${pass}%`, `${cnt} сұрақ, өту шегі ${pass}%`, `${cnt} soru, geçme notu %${pass}`)), node);
        } });
      } else {
        // практика к этому шагу теории: найти правило, собрать аят, найти пару из таблицы
        const cands = [];
        if (b.type === "rex") b.items.forEach(it => { [...new Set(it.sp.map(x => x[1]).filter(Boolean))].filter(k => topicRules.has(k)).forEach(k => cands.push({ t: "hunt", key: k, line: { sp: it.sp, src: it.src } })); });
        if (b.type === "ayah" && b.color !== false) { const ay = SURA_D[b.s]?.ayat[b.a - 1]; if (ay) [...new Set(ay.sp.map(x => x[1]).filter(Boolean))].filter(k => topicRules.has(k)).forEach(k => cands.push({ t: "hunt", key: k, line: { sp: ay.sp, src: `${L(suraBy(b.s).name)} ${b.s}:${b.a}` } })); }
        if (b.type === "sura" || b.type === "ayah") { const sn = b.type === "sura" ? b.n : b.s, d = SURA_D[sn]; if (d) (b.type === "sura" ? d.ayat : [d.ayat[b.a - 1]]).forEach(ay => { const w = ayWords(ay).length; if (w >= 3 && w <= 7) cands.push({ t: "build", s: sn, a: ay.n }); }); }
        if (b.type === "table") { let ca = -1, ct = -1; const pairs = b.rows.map(r => { const ai = r.findIndex(c => c && c.ar && [...plainAr(c.ar)].length <= 10), ti = r.findIndex(c => c && !c.ar && typeof c === "object" && L(c).length > 0 && L(c).length <= 22); if (ai < 0 || ti < 0) return null; ca = ai; ct = ti; return { a: r[ai].ar, b: L(r[ti]).replace(/\*\*/g, "") }; }).filter(Boolean);
          if (pairs.length >= 4 && new Set(pairs.map(p => p.b)).size === pairs.length && new Set(pairs.map(p => p.a)).size === pairs.length) cands.push({ t: "match", pairs, title: esc(capFirst(L(b.head[ct]) + " — " + L(b.head[ca]).toLocaleLowerCase())) }); }
        if (b.type === "p" && Lt && sec[sec.findIndex(x => x[1] === i) + 1]?.[0].type === "grid") continue; // «прочитайте 3 раза» — это и есть карточка слогов
        addRead(b, i, cands);
      }
    }
    // шаги теории без своей практики склеиваем со следующими (не больше 4 блоков на экран)
    for (let k = 0; k < steps.length - 1; k++) {
      const a = steps[k], b2 = steps[k + 1];
      if (a.kind === "read" && b2.kind === "read" && a.scr.blocks.length && !(a.scr.cands || []).length && a.scr.blocks.length + b2.scr.blocks.length <= 4) {
        const sub = b2.scr.title && b2.scr.title !== a.scr.title ? [[{ type: "h", t: b2.scr.title }, -1]] : [];
        b2.scr.blocks.unshift(...a.scr.blocks, ...sub); b2.scr.title = a.scr.title || b2.scr.title; a.scr.blocks = [];
      }
    }
    // шаги теории → экраны; после каждого — практика: задание курса (по порядку, последнее после последнего шага) или игра по этому шагу
    const readSteps = steps.filter(s => s.kind === "read" && s.scr.blocks.length);
    const startAt = Math.max(0, readSteps.length - exs.length);
    let ei = 0, ri = 0;
    const gameOf = g => g.t === "hunt" ? huntGame([g.line], g.key) : g.t === "build" ? buildGame(g.s, g.a) : matchGame(g.pairs, g.title);
    for (const s of steps) {
      if (s.kind === "card") { add(s.c); continue; }
      const sc = s.scr; if (!sc.blocks.length) continue;
      const withEx = ri++ >= startAt && ei < exs.length;
      const own = !withEx && (sc.cands || []).find(g => !g.used);
      const rule = !withEx && !own && sc.blocks.length > 1 && sc.blocks.find(([b]) => b.type === "box" && b.kind === "rule" && L(b.body).length < 420);
      const shown = rule ? sc.blocks.filter(x => x !== rule) : sc.blocks;
      add({ cls: "fc-read", make: () => h("div", {}, head(LX("Теория", "Теория", "Teori"), mdInline(sc.title || L(les.title))),
        h("div", { class: "blocks", lang: S.lang }, shown.map(([b, i]) => renderBlock(b, `${n}.${i}`, ctx)))) });
      if (withEx) add(exCard(...exs[ei++]));
      else if (own) { own.used = true; (sc.cands || []).filter(g => g.t === own.t).forEach(g => { g.used = true; }); add(gameOf(own)); }
      else if (rule) add({ cls: "fc-key", make: () => h("div", { class: "flow-key" }, h("span", { class: "flow-big-ic", html: icon("bulb") }), h("span", { class: "flow-kick" }, LX("Запомните главное", "Негізгісін есте сақтаңыз", "Ana fikri hatırlayın")),
        h("h2", { html: mdInline(rule[0].title) }), mdEl(rule[0].body)) });
      gamesWanted.push(...(sc.cands || []).filter(g => !g.used));
    }
    if (ei < exs.length) {
      const rest = exs.length - ei;
      add({ cls: "fc-break", make: () => h("div", { class: "flow-break" }, flowPlate(Lt ? Lt.ar : heroGlyph(les), "sm"),
        h("h2", {}, LX("Теперь закрепим", "Енді бекітейік", "Şimdi pekiştirelim")), h("p", {}, LX(`${rest} ${plRu(rest, "задание", "задания", "заданий")}. Ошибки не страшны: они вернутся в конце, чтобы вы их исправили.`, `${rest} тапсырма. Қате қорқынышты емес: соңында қайта шығады.`, `${rest} görev. Hatalar sorun değil: sonda tekrar gelecek.`))) });
      for (; ei < exs.length; ei++) add(exCard(...exs[ei]));
    }
  }

  /* ── игры урока: до двух, по тому, что есть в уроке ── */
  const games = [];
  const letterGames = (asks, lookalike) => {
    const tiles = [...new Set([...known, ...lookalike])];
    if (tiles.length >= 6) games.push(speedGame(tiles, x => L(letterBy(x).name), asks));
    if (known.length >= 4) games.push(matchGame(shuffle(known.filter(x => !asks.includes(x))).slice(0, Math.max(0, 5 - asks.length)).concat(asks.slice(0, 5)).map(x => ({ a: x, b: L(letterBy(x).name) })), LX("Буква и её название", "Әріп және оның аты", "Harf ve adı")));
  };
  const lookalikes = [...new Set(les.blocks.flatMap(b => b.kind === "tap" ? b.grid : b.kind === "mcq" ? b.options.map(o => o.ar).filter(Boolean) : []))].filter(x => [...x].length === 1 && letterBy(x));
  if (hasLetter) {
    letterGames(les.blocks.filter(b => b.type === "letter").map(b => b.ar), lookalikes);
    if (games.length < 2) { const W = les.blocks.filter(b => b.type === "letter").flatMap(b => letterBy(b.ar).words || []).filter(w => w.tr); if (W.length >= 3) games.push(matchGame(W.map(w => ({ a: w.w, b: L(w.tr) })), LX("Слово и его чтение", "Сөз және оның оқылуы", "Kelime ve okunuşu"))); }
  } else if (M.id === 1 && known.length >= 4) {
    letterGames(known, lookalikes);
  } else {
    const used = new Set();
    const take = (t, make) => { if (games.length >= 2 || used.has(t)) return; const g = make(); if (g) { games.push(g); used.add(t); } };
    const hunts = gamesWanted.filter(g => g.t === "hunt");
    take("hunt", () => { if (!hunts.length) return null; const keys = les.blocks.filter(b => b.type === "legend").flatMap(b => b.keys); const key = keys.find(k => hunts.some(g => g.key === k)) || hunts[0].key;
      const lines = []; for (const g of hunts) if (g.key === key && lines.length < 3 && !lines.includes(g.line)) lines.push(g.line); return huntGame(lines, key); });
    take("build", () => { const bs = gamesWanted.filter(g => g.t === "build"); if (!bs.length) return null; const g = pick(bs); return buildGame(g.s, g.a); });
    take("match", () => { const m = gamesWanted.find(g => g.t === "match"); return m ? matchGame(m.pairs, m.title) : null; });
    take("speed", () => { const sp = gamesWanted.find(g => g.t === "speed"); return sp && sp.pool.length >= 4 ? speedGame(sp.pool, sp.label) : null; });
    if (M.id >= 2) take("match", () => { const ws = shuffle(CORE.words.filter(w => w.tr && [...plainAr(w.w)].length <= 6)).slice(0, 5); return ws.length >= 4 ? matchGame(ws.map(w => ({ a: w.w, b: L(w.tr) })), LX("Слова из Корана и их чтение", "Құран сөздері және оқылуы", "Kur'an kelimeleri ve okunuşu")) : null; });
  }
  // послушать и повторить: живые записи из урока
  const samples = lessonAudioSamples(les);
  if (samples.length && !hasLetter) add({ cls: "fc-listen", make: () => h("div", {}, head(LX("Практика на слух", "Құлақпен тәжірибе", "Kulakla pratik"), LX("Послушайте чтеца и повторите вслух", "Қариды тыңдап, дауыстап қайталаңыз", "Kariyi dinleyin ve sesli tekrar edin")), lessonListening(samples, wrap)) });
  if (games.length) {
    add({ cls: "fc-break", make: () => h("div", { class: "flow-break" }, h("span", { class: "flow-big-ic", html: icon("star") }), h("h2", {}, LX("Игра урока", "Сабақ ойыны", "Ders oyunu")),
      h("p", {}, LX("Закрепим то же самое в игре. Результат попадёт в итог урока.", "Сол білімді ойынмен бекітейік. Нәтиже сабақ қорытындысына түседі.", "Aynı bilgiyi oyunla pekiştirelim. Sonuç ders özetine girer."))) });
    games.forEach(add);
  }

  /* ── повтор ошибок и итог ── */
  add({ cls: "fc-replay-gate", make: () => {
    if (st.replay.length) {
      const extra = st.replay.splice(0); cards.splice(idx + 1, 0, ...extra);
      return h("div", { class: "flow-break" }, h("span", { class: "flow-big-ic", html: icon("repeat") }), h("h2", {}, LX("Исправим ошибки", "Қателерді түзетейік", "Hataları düzeltelim")),
        h("p", {}, LX(`${extra.length} ${plRu(extra.length, "вопрос", "вопроса", "вопросов")}, где вы ошиблись. Второй раз всегда легче.`, `Қате кеткен ${extra.length} сұрақ. Екінші рет әрқашан оңай.`, `Hata yaptığınız ${extra.length} soru. İkinci sefer hep daha kolay.`)));
    }
    return h("div", { class: "flow-break" }, h("span", { class: "flow-big-ic ok", html: icon("check") }), h("h2", {}, LX("Без ошибок!", "Қатесіз!", "Hatasız!")), h("p", {}, LX("Повторять нечего. Смотрим итог.", "Қайталайтын ештеңе жоқ. Қорытындыны көрейік.", "Tekrar edilecek bir şey yok. Sonuca bakalım.")));
  } });
  const checks = les.blocks.find(b => b.type === "check");
  add({ cls: "fc-final", goLabel: LX("Карта курса", "Курс картасы", "Kurs haritası"), make: () => {
    const missing = required.filter(k => !ctx.solved.has(k));
    const fresh = !missing.length && !isDone(n);
    if (fresh) { S.lessons[n] = { done: true, at: today() }; addXP(20); checkBadges(); }
    const acc = st.asked ? Math.round((st.asked - st.miss) / st.asked * 100) : 100;
    const stars = missing.length ? 0 : acc >= 95 ? 3 : acc >= 75 ? 2 : 1;
    if (stars) { S.stars = S.stars || {}; S.stars[n] = Math.max(S.stars[n] || 0, stars); save(); }
    fxTone(missing.length ? "ok" : "win");
    go.onclick = () => { location.hash = "#/course"; };
    const nextL = COURSE.lessons[n];
    const firstMissing = () => { const k = unsolved(); if (k < 0) return; owed = true; idx = k; render(); };
    return h("div", { class: "flow-final" },
      h("div", { class: "flow-stars", "aria-label": LX(`${stars} из 3 звёзд`, `3 жұлдыздың ${stars}`, `3 yıldızdan ${stars}`) }, [0, 1, 2].map(k => h("span", { class: k < stars ? "on" : "", style: `animation-delay:${.15 + k * .18}s`, html: icon("star") }))),
      h("h2", {}, missing.length ? LX("Почти готово", "Аз қалды", "Neredeyse bitti") : LX("Урок пройден!", "Сабақ өтілді!", "Ders tamamlandı!")),
      h("div", { class: "flow-stats" },
        h("div", {}, h("b", { class: "num" }, "+" + (S.xp - st.xp0)), h("span", {}, LX("очков", "ұпай", "puan"))),
        h("div", {}, h("b", { class: "num" }, acc + "%"), h("span", {}, LX("точность", "дәлдік", "doğruluk"))),
        h("div", {}, h("b", { class: "num" }, st.best), h("span", {}, LX("лучшая серия", "ең ұзақ серия", "en uzun seri")))),
      st.games.length ? h("div", { class: "flow-gres" }, st.games.map(([t, r]) => h("span", {}, h("small", {}, t), h("b", {}, r)))) : null,
      missing.length ? h("p", { class: "flow-note" }, LX(`Чтобы закрыть урок, осталось: ${missing.length} ${plRu(missing.length, "задание", "задания", "заданий")}. `, `Сабақты жабу үшін тағы ${missing.length} тапсырма қалды. `, `Dersi bitirmek için ${missing.length} görev kaldı. `),
        h("button", { class: "linkbtn", type: "button", onclick: firstMissing }, LX("Вернуться к нему", "Соған оралу", "Ona dön"))) : null,
      checks ? h("ul", { class: "flow-can" }, h("li", { class: "fc-t" }, LX("Теперь вы умеете", "Енді сіз білесіз", "Artık biliyorsunuz")), checks.items.map(it => h("li", { html: icon("check") + `<span>${mdInline(it)}</span>` }))) : null,
      nextL?.ready && !missing.length ? h("a", { class: "btn flow-next", href: `#/lesson/${n + 1}`, html: esc(LX(`Урок ${n + 1}: `, `${n + 1}-сабақ: `, `Ders ${n + 1}: `)) + mdInline(nextL.title) + icon("arrow") }) : null,
      h("a", { class: "flow-classic", href: `#/lesson/${n}/theory` }, LX("Открыть урок одной страницей", "Сабақты бір бетте ашу", "Dersi tek sayfada aç")));
  } });
  setCombo(); render();
}

/* ═════════════ викторина: вопросы по разделам сайта (Коран, 99 имён, намаз, зикры, праздники) ═════════════ */
// Все вопросы собираются из данных, которые уже есть на сайте, — новых сведений викторина не придумывает.
// Общие вопросы об исламе — в data/quiz.json, у каждого пояснение и источник (аят, хадис, ханафитский фикх).
// Часть вопросов собирается из данных сайта (суры, 99 имён, намаз, зикры, календарь).
// «Викторина дня» одинакова у всех в этот день (зерно — дата); темы — свои вопросы каждый раз.
const QZ_N = 10;
const qzRng = seed => { let a = 7; for (const c of String(seed)) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const qzShuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const qzPick = (a, r) => a[Math.floor(r() * a.length)];
// правильный вариант + до трёх других, все с разным текстом
const qzOpts = (r, right, pool, key = x => x) => {
  const out = [right], seen = new Set([key(right)]);
  for (const x of qzShuffle(pool, r)) { if (out.length >= 4) break; const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return qzShuffle(out, r);
};
const qzStore = () => { S.qz = S.qz || {}; S.qz.d = S.qz.d || {}; S.qz.b = S.qz.b || {}; return S.qz; };
const qzDay = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
function qzStreak() {
  const d = qzStore().d, x = new Date();
  if (d[qzDay(x)] == null) x.setDate(x.getDate() - 1);
  let n = 0; while (d[qzDay(x)] != null) { n++; x.setDate(x.getDate() - 1); }
  return n;
}
const qzLi = () => ({ ru: 0, kk: 1, tr: 2 }[S.lang] || 0);
const qzShort = s => String(s).replace(/\s*\(.*?\)\s*/g, "").trim();
const QZ_KNOWN = n => n === 1 || n >= 78 || [2, 18, 36, 55, 56, 67].includes(n);
const QZ_FIRST = 4; let QZ_ALL = false; // сколько тем видно сразу; раскрыт ли список (запоминается, пока открыт сайт)
const QZ_THEMES = [
  { id: "iman", ar: "إِيمَان", t: () => LX("Основы веры", "Сенім негіздері", "İman esasları"), d: () => LX("Столпы ислама и имана", "Исламның және иманның шарттары", "İslam'ın ve imanın şartları") },
  { id: "prophets", ar: "الأَنْبِيَاء", t: () => LX("Пророки", "Пайғамбарлар", "Peygamberler"), d: () => LX("От Адама до Мухаммада ﷺ", "Адамнан Мұхаммедке ﷺ дейін", "Âdem'den Hz. Muhammed'e ﷺ") },
  { id: "quran", ar: "قُرْآن", t: () => LX("Коран", "Құран", "Kur'an"), d: () => LX("Суры, аяты и откровение", "Сүрелер, аяттар және уахи", "Sureler, âyetler ve vahiy") },
  { id: "salah", ar: "صَلَاة", t: () => LX("Намаз и омовение", "Намаз және дәрет", "Namaz ve abdest"), d: () => LX("Ракааты, кибла, вуду", "Рәкағаттар, құбыла, дәрет", "Rekâtlar, kıble, abdest") },
  { id: "pillars", ar: "صِيَام", t: () => LX("Пост, закят и хадж", "Ораза, зекет және қажылық", "Oruç, zekât ve hac"), d: () => LX("Рамадан, милостыня, паломничество", "Рамазан, садақа, қажылық", "Ramazan, sadaka, hac") },
  { id: "sira", ar: "سِيرَة", t: () => LX("Жизнь Пророка ﷺ", "Пайғамбар ﷺ өмірі", "Peygamber'in ﷺ hayatı"), d: () => LX("Мекка, хиджра, Медина", "Мекке, һижрет, Мәдина", "Mekke, hicret, Medine") },
  { id: "adab", ar: "أَدَب", t: () => LX("Нравы, халяль и харам", "Әдеп, халал мен харам", "Ahlak, helal ve haram"), d: () => LX("Что дозволено и что запрещено", "Не рұқсат, не тыйым", "Neler helal, neler haram") },
  { id: "family", ar: "أُسْرَة", t: () => LX("Родители, семья, соседи", "Ата-ана, отбасы, көршілер", "Anne baba, aile, komşular"), d: () => LX("Права близких людей", "Жақындардың ақысы", "Yakınlarımızın hakları") },
  { id: "dua", ar: "دُعَاء", t: () => LX("Дуа и азкары", "Дұға мен зікірлер", "Dua ve zikirler"), d: () => LX("Что говорить и когда", "Не айту керек және қашан", "Ne zaman ne denir") },
  { id: "akhira", ar: "آخِرَة", t: () => LX("Смерть и ахират", "Өлім және ақырет", "Ölüm ve âhiret"), d: () => LX("Джаназа, могила, Судный день", "Жаназа, қабір, Қиямет", "Cenaze, kabir, kıyamet") },
  { id: "names", ar: "الأَسْمَاء", t: () => LX("99 имён Аллаха", "Аллаһтың 99 есімі", "Allah'ın 99 ismi"), d: () => LX("Имя и его значение", "Есім және мағынасы", "İsim ve anlamı") },
  { id: "holi", ar: "عِيد", t: () => LX("Праздники и календарь", "Мерекелер мен күнтізбе", "Bayramlar ve takvim"), d: () => LX("Святые дни и ночи", "Қасиетті күндер мен түндер", "Mübarek gün ve geceler") }
];
const qzTheme = id => QZ_THEMES.find(t => t.id === id);
// арабское слово по центру плашки: выравниваем по самим буквам (с огласовками), а не по строке шрифта
async function qzCenterAr(els) {
  try { await document.fonts.load('46px "Iqra Naskh"'); } catch (e) {}
  const c = document.createElement("canvas").getContext("2d");
  els.forEach(el => {
    if (!el.isConnected) return;
    const fs = parseFloat(getComputedStyle(el).fontSize); c.font = `${fs}px "Iqra Naskh"`;
    const m = c.measureText(el.textContent);
    if (!m.fontBoundingBoxAscent || !m.actualBoundingBoxAscent) return;
    const dy = ((m.fontBoundingBoxDescent - m.fontBoundingBoxAscent) - (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent)) / 2;
    el.style.transform = `translateY(${(dy / fs).toFixed(3)}em)`;
  });
}
const qzStars = n => `<span class="qz-stars" aria-label="${n} / 3">${[0, 1, 2].map(k => icon("star", k < n ? "on" : "")).join("")}</span>`;
// источники: код → подпись (и ссылка, где она есть на сайте)
const QZ_SRC = {
  q: ["Коран", "Құран", "Kur'an"], b: ["аль-Бухари", "Бұхари", "Buhârî"], m: ["Муслим", "Муслим", "Müslim"], d: ["Абу Дауд", "Әбу Дәуіт", "Ebû Dâvûd"], t: ["ат-Тирмизи", "Тирмизи", "Tirmizî"],
  k: ["аль-Кудури, «Мухтасар» (ханафитский фикх)", "Құдури, «Мұхтасар» (ханафи фиқһы)", "Kudûrî, Muhtasar (Hanefî fıkhı)"], s: ["Ибн Хишам, «Сира»", "Ибн Һишам, «Сира»", "İbn Hişâm, es-Sîre"], h: ["ат-Табари, «История»", "Табари, «Тарих»", "Taberî, Târih"]
};
const QZ_PAGES = { "#/namaz": ["раздел «Намаз»", "«Намаз» бөлімі", "Namaz bölümü"], "#/zikr": ["раздел «Зикр»", "«Зікір» бөлімі", "Zikir bölümü"], "#/names": ["раздел «99 имён»", "«99 есім» бөлімі", "99 İsim bölümü"], "#/calendar": ["календарь Iqra", "Iqra күнтізбесі", "Iqra takvimi"] };
function qzSrcEl(src) {
  const li = qzLi(), out = h("span", { class: "qz-src" });
  (src || []).forEach(([k, v], i) => {
    if (i) out.append("; ");
    if (k === "q") { const [s, a] = String(v).split(":"); out.append(h("a", { href: `#/sura/${s}/${a}` }, `${QZ_SRC.q[li]}, ${v}`)); }
    else if (k === "p") out.append(h("a", { href: v }, QZ_PAGES[v] ? QZ_PAGES[v][li] : v));
    else out.append(QZ_SRC[k][li] + (v !== "" && v != null ? ", " + v : ""));
  });
  return out;
}
// генераторы: (r, D) → { th, q, prompt?, promptAr, options, ar, answer }
const QZ_MAKE = {
  quran: [
    (r, D) => { const pool = CORE.suras.filter(s => QZ_KNOWN(s.n)), s = qzPick(pool, r), o = qzOpts(r, s, pool, x => L(x.name));
      return { q: LX("Как называется эта сура?", "Бұл сүренің аты қалай?", "Bu surenin adı nedir?"), prompt: s.ar, promptAr: true, options: o.map(x => L(x.name)), answer: o.indexOf(s), src: [["q", `${s.n}:1`]] }; },
    (r, D) => { const pool = CORE.suras.filter(s => QZ_KNOWN(s.n)), s = qzPick(pool, r), o = qzOpts(r, s, pool, x => x.n);
      return { q: LX(`Какая по счёту сура «${L(s.name)}»?`, `«${L(s.name)}» сүресі нешінші?`, `«${L(s.name)}» suresi kaçıncı suredir?`), options: o.map(x => String(x.n)), answer: o.indexOf(s), src: [["q", `${s.n}:1`]] }; },
    (r, D) => { const pool = CORE.suras.filter(s => QZ_KNOWN(s.n)), s = qzPick(pool, r), o = qzOpts(r, s, CORE.suras.filter(x => QZ_KNOWN(x.n) && Math.abs(x.c - s.c) <= Math.max(6, s.c * .6)), x => x.c);
      if (o.length < 3) return null;
      return { q: LX(`Сколько аятов в суре «${L(s.name)}»?`, `«${L(s.name)}» сүресінде неше аят бар?`, `«${L(s.name)}» suresinde kaç âyet var?`), options: o.map(x => String(x.c)), answer: o.indexOf(s), src: [["q", `${s.n}:1`]] }; },
    (r, D) => { const s = qzPick(CORE.suras.filter(x => QZ_KNOWN(x.n)), r);
      return { q: LX(`Где была ниспослана сура «${L(s.name)}»?`, `«${L(s.name)}» сүресі қайда түсті?`, `«${L(s.name)}» suresi nerede indi?`), options: [LX("В Мекке", "Меккеде", "Mekke'de"), LX("В Медине", "Мәдинада", "Medine'de")], answer: s.p === "m" ? 0 : 1, src: [["q", `${s.n}:1`]] }; },
    (r, D) => { const pool = CORE.suras.filter(s => QZ_KNOWN(s.n)), s = qzPick(pool, r), o = qzOpts(r, s, pool, x => L(x.name));
      return { q: LX(`Какая сура стоит в Коране под номером ${s.n}?`, `Құранда ${s.n}-сүре қайсы?`, `Kur'an'da ${s.n}. sure hangisidir?`), options: o.map(x => L(x.name)), answer: o.indexOf(s), src: [["q", `${s.n}:1`]] }; }
  ],
  names: [
    (r, D) => { const li = qzLi(), x = qzPick(D.names.slice(1), r), o = qzOpts(r, x, D.names.slice(1), y => y[4 + li]);
      return { q: LX(`Что означает имя «${x[1]}»?`, `«${x[2]}» есімі нені білдіреді?`, `«${x[3]}» isminin anlamı nedir?`), prompt: x[0], promptAr: true, options: o.map(y => y[4 + li]), answer: o.indexOf(x), src: [["t", 3507], ["p", "#/names"]] }; },
    (r, D) => { const li = qzLi(), x = qzPick(D.names.slice(1), r), o = qzOpts(r, x, D.names.slice(1), y => y[0]);
      return { q: LX(`Какое имя означает «${x[4]}»?`, `Қай есім «${x[5]}» дегенді білдіреді?`, `Hangi isim «${x[6]}» anlamına gelir?`), options: o.map(y => y[0]), ar: true, answer: o.indexOf(x), src: [["t", 3507], ["p", "#/names"]] }; }
  ],
  salah: [
    (r, D) => { const p = qzPick(D.nz.prayers, r), f = (p.r.find(x => x[0] === "f") || [])[1];
      return { q: LX(`Сколько ракаатов фарда в намазе «${qzShort(L(p.n))}»?`, `«${qzShort(L(p.n))}» намазында неше рәкағат парыз?`, `«${qzShort(L(p.n))}» namazının farzı kaç rekâttır?`), options: ["2", "3", "4"], answer: ["2", "3", "4"].indexOf(String(f)), src: [["p", "#/namaz"]] }; },
    (r, D) => { const p = qzPick(D.nz.prayers, r), o = qzOpts(r, p, D.nz.prayers, x => L(x.n));
      return { q: LX("Какой это намаз?", "Бұл қай намаз?", "Bu hangi namaz?"), prompt: p.ar, promptAr: true, options: o.map(x => qzShort(L(x.n))), answer: o.indexOf(p), src: [["p", "#/namaz"]] }; },
    (r, D) => { const st = D.nz.steps, i = Math.floor(r() * (st.length - 1)), right = st[i + 1], o = qzOpts(r, right, st.filter((_, k) => k !== i), x => L(x.t));
      return { q: LX(`Что идёт в намазе после шага «${qzShort(L(st[i].t))}»?`, `Намазда «${qzShort(L(st[i].t))}» қадамынан кейін не келеді?`, `Namazda «${qzShort(L(st[i].t))}» adımından sonra ne gelir?`), options: o.map(x => L(x.t)), answer: o.indexOf(right), src: [["p", "#/namaz"]] }; },
    (r, D) => { const uniq = D.nz.prayers.filter(p => { const f = (p.r.find(x => x[0] === "f") || [])[1]; return D.nz.prayers.filter(q => (q.r.find(x => x[0] === "f") || [])[1] === f).length === 1; });
      if (!uniq.length) return null; const p = qzPick(uniq, r), f = (p.r.find(x => x[0] === "f") || [])[1], o = qzOpts(r, p, D.nz.prayers, x => L(x.n));
      return { q: LX(`В каком намазе ${f} ${plRu(f, "ракаат", "ракаата", "ракаатов")} фарда?`, `Қай намазда ${f} рәкағат парыз?`, `Hangi namazın farzı ${f} rekâttır?`), options: o.map(x => qzShort(L(x.n))), answer: o.indexOf(p), src: [["p", "#/namaz"]] }; }
  ],
  dua: [
    (r, D) => { const pool = D.zk.filter(z => L(z.m).length <= 80), z = qzPick(pool, r), o = qzOpts(r, z, pool, x => L(x.m));
      return { q: LX(`Что означают слова «${L(z.tl)}»?`, `«${L(z.tl)}» сөздері нені білдіреді?`, `«${L(z.tl)}» sözlerinin anlamı nedir?`), prompt: z.ar, promptAr: true, options: o.map(x => L(x.m)), answer: o.indexOf(z), src: [["p", "#/zikr"]] }; },
    (r, D) => { const pool = D.zk.filter(z => L(z.tl).length <= 34), z = qzPick(pool, r), o = qzOpts(r, z, pool, x => L(x.tl));
      return { q: LX("Как читаются эти слова?", "Бұл сөздер қалай оқылады?", "Bu sözler nasıl okunur?"), prompt: z.ar, promptAr: true, options: o.map(x => L(x.tl)), answer: o.indexOf(z), src: [["p", "#/zikr"]] }; }
  ],
  holi: [
    (r, D) => { const li = qzLi(), pool = HOLI.filter(e => e.id !== "rajab"), e = qzPick(pool, r), o = qzOpts(r, e, pool, x => x.t[li]);
      return { q: LX("О каком дне или ночи идёт речь?", "Қай күн не түн туралы айтылып тұр?", "Hangi gün ya da geceden söz ediliyor?"), prompt: (s => { const i = s.indexOf(". "); return i > 0 ? s.slice(0, i + 1) : s; })(String(e.x[li])), options: o.map(x => x.t[li]), answer: o.indexOf(e), src: [["p", "#/calendar"]] }; },
    (r, D) => { const li = qzLi(), pool = HOLI.filter(e => e.ar && e.id !== "rajab"), e = qzPick(pool, r), o = qzOpts(r, e, pool, x => x.t[li]);
      return { q: LX("Как это называется по-русски?", "Бұл қазақша қалай аталады?", "Bunun Türkçe adı nedir?"), prompt: e.ar, promptAr: true, options: o.map(x => x.t[li]), answer: o.indexOf(e), src: [["p", "#/calendar"]] }; }
  ]
};
const qzT = x => typeof x === "string" ? x : L(x);
// вопрос из банка: перемешиваем варианты, правильный — первый в данных
function qzFromBank(x, r) {
  const order = qzShuffle(x.o.map((_, i) => i), r);
  return { th: x.th, q: qzT(x.q), options: order.map(i => qzT(x.o[i])), answer: order.indexOf(0), why: qzT(x.why), src: x.src, hf: !!x.hf, bank: true };
}
let QZB = null;
const loadQZ = () => QZB || (QZB = fetchJSON("data/quiz.json").catch(e => { QZB = null; throw e; }));
async function qzData() {
  const [names, nz, zd, bank] = await Promise.all([loadNames(), loadNZ(), loadZD(), loadQZ()]);
  // для вопросов о зикрах — короткие формулы, у которых название и есть сами слова
  const zk = zd.items.filter(z => z.ar && z.tl && z.m && L(z.t) === L(z.tl) && L(z.m).length <= 120);
  return { names, nz, zk, bank: bank.q };
}
// slots — темы по порядку; bankShare — доля вопросов из банка там, где есть и банк, и генераторы
function qzBuild(slots, r, D, bankShare = .7) {
  const out = [], seen = new Set(), used = new Set();
  for (const th of slots) {
    const pool = D.bank.filter(x => x.th === th && !used.has(x));
    const gens = QZ_MAKE[th] || [];
    for (let k = 0; k < 30; k++) {
      let q;
      if (pool.length && (!gens.length || r() < bankShare)) { const x = qzPick(pool.filter(y => !used.has(y)), r); if (!x) continue; used.add(x); q = qzFromBank(x, r); }
      else if (gens.length) { q = qzPick(gens, r)(r, D); if (q) q.th = th; }
      if (!q || q.answer < 0 || q.options.length < 2) continue;
      const key = q.q + "|" + (q.prompt || "");
      if (seen.has(key)) continue;
      seen.add(key); out.push({ th, ...q }); break;
    }
  }
  return out;
}
const QZ_DAY_MIX = r => ["iman", "prophets", "quran", "salah", "pillars", "sira", "adab", "family", "akhira", qzPick(["dua", "names", "holi"], r)];
const qzThemeSize = (th, D) => QZ_MAKE[th] ? QZ_N : Math.min(QZ_N, D.bank.filter(x => x.th === th).length);

const QZ_AWARD = ["award-start", "award-bronze", "award-silver", "award-gold"];
const qzImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// карточка «Поделиться»: фон из ChatGPT (img/quiz/share-bg.webp), счёт, клетки ответов и медаль, всё рисуется на холсте
async function qzShareCard(ok, n, log, stars) {
  const W = 1080, H = 1620, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), ff = getComputedStyle(document.body).fontFamily;
  const [bg, md] = await Promise.all([qzImg("img/quiz/share-bg.webp"), qzImg(`img/quiz/${QZ_AWARD[stars]}.webp`)]);
  x.drawImage(bg, 0, 0, W, H);
  x.textAlign = "center";
  x.fillStyle = "#F4F1E8"; x.font = `700 60px ${ff}`; x.fillText(LX("Викторина дня", "Күннің викторинасы", "Günün yarışması"), W / 2, 450);
  x.fillStyle = "rgba(244,241,232,.75)"; x.font = `500 38px ${ff}`; x.fillText(dateLong(new Date()), W / 2, 510);
  const mh = 380, mw = md.width / md.height * mh; x.drawImage(md, (W - mw) / 2, 560, mw, mh);
  x.fillStyle = "#fff"; x.font = `800 150px ${ff}`; x.fillText(`${ok} / ${n}`, W / 2, 1100);
  const sz = 62, gap = 14, row = log.length * sz + (log.length - 1) * gap; let px = (W - row) / 2;
  log.forEach(l => { x.fillStyle = l.good ? "#3FB37F" : "#D9604C"; x.beginPath(); x.roundRect ? x.roundRect(px, 1160, sz, sz, 14) : x.rect(px, 1160, sz, sz); x.fill(); px += sz + gap; });
  x.fillStyle = "rgba(244,241,232,.8)"; x.font = `600 36px ${ff}`; x.fillText(LX("А сколько ответите вы?", "Ал сіз қаншасына жауап бересіз?", "Peki siz kaçını bilirsiniz?"), W / 2, 1320);
  x.fillStyle = "#E2B877"; x.font = `700 36px ${ff}`; x.fillText("Iqra · " + location.host + location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""), W / 2, 1385);
  return new Promise(r => c.toBlob(r, "image/png"));
}

async function pageQuiz(v, mode) {
  markSeen("quiz");
  if (mode) return qzPlay(v, mode);
  const st = qzStore(), dayScore = st.d[qzDay()], streak = qzStreak();
  // верх: заголовок, короткое описание в две строки и картинка; низ карточек на картинке вровень с последней строкой текста
  v.append(h("div", { class: "qz-top" }, h("img", { class: "qz-top-art", src: "img/quiz/header.webp", alt: "", decoding: "sync", draggable: "false", "aria-hidden": "true" }), pageHead(LX("Викторина", "Викторина", "Bilgi yarışması"), LX("Главное для мусульманина: вера, Коран, намаз, пост.", "Мұсылманға ең маңыздысы: иман, Құран, намаз, ораза.", "Müslüman için temel konular: iman, Kur'an, namaz, oruç."))));
  // неделя: отмеченные дни
  const wk = h("div", { class: "qz-week", "aria-label": LX("Последние 7 дней", "Соңғы 7 күн", "Son 7 gün") });
  const dn = LX(["вс", "пн", "вт", "ср", "чт", "пт", "сб"], ["жс", "дс", "сс", "ср", "бс", "жм", "сб"], ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"]);
  for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const sc = st.d[qzDay(d)];
    wk.append(h("span", { class: "qz-wd" + (sc != null ? " on" : "") + (k === 0 ? " today" : "") }, h("small", {}, dn[d.getDay()]), h("b", { class: "num" }, sc != null ? String(sc) : "·"))); }
  v.append(h("section", { class: "qz-hero" },
    h("div", { class: "qz-hero-t" },
      h("span", { class: "flow-kick" }, LX("Викторина дня", "Күннің викторинасы", "Günün yarışması") + " · " + dateLong(new Date())),
      h("h2", {}, dayScore != null ? LX(`Сегодня: ${dayScore} из ${QZ_N}`, `Бүгін: ${kkN(QZ_N, 0)} ${dayScore}`, `Bugün: ${QZ_N} soruda ${dayScore}`) : LX("10 вопросов на сегодня", "Бүгінгі 10 сұрақ", "Bugünün 10 sorusu")),
      h("p", {}, dayScore != null ? LX("Завтра будут новые вопросы. Сегодняшние можно пройти ещё раз — без очков.", "Ертең жаңа сұрақтар болады. Бүгінгісін қайта өтуге болады — ұпайсыз.", "Yarın yeni sorular gelecek. Bugünküleri puansız tekrar çözebilirsiniz.") : LX("По одному вопросу из каждой темы. Вопросы одинаковые у всех сегодня — сравните результат с друзьями.", "Әр тақырыптан бір сұрақтан. Бүгін сұрақтар бәріне бірдей — нәтижені достарыңызбен салыстырыңыз.", "Her konudan bir soru. Sorular bugün herkes için aynı; sonucunuzu arkadaşlarınızla karşılaştırın.")),
      h("div", { class: "qz-hero-acts" },
        h("a", { class: "btn" + (dayScore != null ? " ghost" : ""), href: "#/quiz/day", html: esc(dayScore != null ? LX("Пройти ещё раз", "Қайта өту", "Tekrar çöz") : LX("Начать", "Бастау", "Başla")) + icon("arrow") }),
        streak ? h("span", { class: "qz-streak", html: `<img src="img/quiz/streak.webp" alt="" decoding="sync" draggable="false">` + `<b class="num">${streak}</b> ${esc(LX(plRu(streak, "день", "дня", "дней") + " подряд", "күн қатарынан", "gün üst üste"))}` }) : null)),
    h("div", { class: "qz-emblem", "aria-hidden": "true", html: `<img src="img/quiz/day-emblem.webp" alt="" decoding="sync" draggable="false"><b class="num">${new Date().getDate()}</b>` }),
    wk));
  // темы: сразу видны первые 4, остальные открывает «Показать все». Плитки не перерисовываются —
  // переключается только класс, поэтому обложки не мигают
  const themes = h("div", { class: "qz-themes" + (QZ_ALL ? " all" : "") });
  const more = QZ_THEMES.length > QZ_FIRST ? h("button", { class: "linkbtn", type: "button", "aria-expanded": String(QZ_ALL) }) : null;
  const moreLbl = () => { more.textContent = QZ_ALL ? LX("Свернуть", "Жию", "Daralt") : LX("Показать все", "Барлығын көрсету", "Tümünü göster"); more.setAttribute("aria-expanded", String(QZ_ALL)); };
  if (more) { moreLbl(); more.onclick = () => { QZ_ALL = !QZ_ALL; themes.classList.toggle("all", QZ_ALL); moreLbl(); }; }
  v.append(h("div", { class: "qz-sub-h" }, h("h2", { class: "qz-sub" }, LX("Темы", "Тақырыптар", "Konular")), more));
  v.append(themes);
  themes.append(...QZ_THEMES.map((t, i) => {
    const b = st.b[t.id], stars = (st.s || {})[t.id] || 0;
    return h("a", { class: "qz-tile qz-" + t.id + (i >= QZ_FIRST ? " qz-more" : ""), href: "#/quiz/" + t.id },
      h("span", { class: "qz-cover pic", "aria-hidden": "true", style: `--cv:url("img/quiz/cover-${t.id}.webp")` },
        h("span", { class: "qz-word", lang: "ar" }, t.ar),
        b != null ? h("span", { html: qzStars(stars) }) : null),
      h("span", { class: "qz-copy" }, h("b", {}, t.t()), h("small", {}, t.d())),
      h("span", { class: "qz-best" + (b != null ? " on" : "") }, b != null ? LX(`Лучший результат: ${b}`, `Үздік нәтиже: ${b}`, `En iyi sonuç: ${b}`) : LX("Ещё не пройдено", "Әлі өтілмеген", "Henüz çözülmedi")));
  }));
  // обложки скрытых тем грузим заранее, чтобы при «Показать все» они появились сразу
  if (!QZ_ALL) setTimeout(() => QZ_THEMES.slice(QZ_FIRST).forEach(t => { picDecode(`img/quiz/cover-${t.id}.webp`); }), 600);
  qzCenterAr([...v.querySelectorAll(".qz-word")]);
}

async function qzPlay(v, mode) {
  const daily = mode === "day";
  if (!daily && !qzTheme(mode)) return notFound(v);
  let D; try { D = await qzData(); } catch (e) {
    v.append(h("section", { class: "qz-off" }, h("img", { src: "img/quiz/offline.webp", alt: "", decoding: "sync", draggable: "false" }),
      h("h2", {}, LX("Нет связи", "Байланыс жоқ", "Bağlantı yok")), h("p", {}, LX("Вопросы не загрузились. Проверьте интернет и попробуйте ещё раз.", "Сұрақтар жүктелмеді. Интернетті тексеріп, қайта көріңіз.", "Sorular yüklenemedi. İnternetinizi kontrol edip tekrar deneyin.")),
      h("button", { class: "btn", type: "button", onclick: () => { v.innerHTML = ""; qzPlay(v, mode); } }, LX("Попробовать снова", "Қайта көру", "Tekrar dene")))); return; }
  if (!v.isConnected) return;
  const r = daily ? qzRng("iqra-quiz-" + qzDay()) : qzRng(Date.now() + Math.random());
  const qs = daily ? qzBuild(QZ_DAY_MIX(r), r, D) : qzBuild(Array(qzThemeSize(mode, D)).fill(mode), r, D);
  const counted = daily ? qzStore().d[qzDay()] == null : true;
  document.body.classList.add("flow-on", "qz-on"); onRouteLeave(() => document.body.classList.remove("flow-on", "qz-on"));

  const st = { i: 0, ok: 0, combo: 0, best: 0, log: [] };
  const bar = h("i"), combo = h("span", { class: "flow-combo", "aria-live": "polite", html: icon("flame") + "<b class=num>0</b>" });
  const top = h("header", { class: "flow-top" }, h("a", { class: "iconbtn flow-x", href: "#/quiz", title: LX("Выйти", "Шығу", "Çık"), html: icon("close") }), h("span", { class: "flow-bar", "aria-hidden": "true" }, bar), combo);
  const stage = h("div", { class: "flow-stage" }), msg = h("div", { class: "flow-msg", role: "status", "aria-live": "polite" });
  const go = h("button", { class: "btn flow-go", type: "button" }), foot = h("footer", { class: "flow-foot" }, msg, h("div", { class: "flow-acts" }, go)); flowRoom(foot);
  v.append(h("article", { class: "flow qz", lang: S.lang }, top, stage, foot));
  const setCombo = () => { combo.querySelector("b").textContent = st.combo; combo.classList.toggle("hot", st.combo >= 3); };
  const hanafi = () => h("span", { class: "qz-hf" }, LX("По ханафитскому мазхабу", "Ханафи мәзһабы бойынша", "Hanefî mezhebine göre"));

  const ask = () => {
    const q = qs[st.i], th = qzTheme(q.th);
    bar.style.width = `${Math.round(st.i / qs.length * 100)}%`;
    foot.className = "flow-foot"; msg.innerHTML = ""; go.disabled = true; go.innerHTML = esc(LX("Дальше", "Келесі", "Devam")) + icon("arrow");
    const long = !q.ar && q.options.some(o => o.length > 22);
    const box = h("div", { class: "opts flow-opts" + (q.ar ? "" : " txt") + (long ? " long" : q.options.length === 3 ? " three" : "") });
    const why = h("div", { class: "qz-why", hidden: "" });
    let over = false;
    q.options.forEach((o, i) => {
      const b = h("button", { type: "button", class: "opt" + (q.ar ? " ar-o" : ""), lang: q.ar ? "ar" : null }, o);
      b.onclick = () => {
        if (over) return; over = true;
        const good = i === q.answer;
        [...box.children].forEach((c, k) => { c.disabled = true; if (k === q.answer) c.classList.add("right"); });
        if (good) { st.ok++; st.combo++; st.best = Math.max(st.best, st.combo); b.classList.add("right"); combo.classList.remove("pop"); void combo.offsetWidth; combo.classList.add("pop"); }
        else { st.combo = 0; b.classList.add("wrong"); }
        setCombo(); fxTone(good ? "ok" : "bad");
        st.log.push({ q, pick: i, good });
        if (q.why || q.src) { appendAll(why, q.why ? h("p", {}, q.why) : null, q.src ? h("small", {}, LX("Источник: ", "Дереккөз: ", "Kaynak: "), qzSrcEl(q.src)) : null); why.hidden = false; }
        foot.className = "flow-foot " + (good ? "ok" : "bad");
        msg.innerHTML = `<span class="fm-ic">${icon(good ? "check" : "close")}</span><span>${good ? esc(st.combo >= 3 ? LX(`${st.combo} подряд!`, `Қатарынан ${st.combo}!`, `Üst üste ${st.combo}!`) : pick([LX("Верно!", "Дұрыс!", "Doğru!"), LX("Отлично!", "Керемет!", "Harika!"), LX("Точно!", "Дәл!", "Tam isabet!")])) : LX("Правильный ответ: ", "Дұрыс жауап: ", "Doğru cevap: ") + `<b class="${q.ar ? "ar" : ""}">${esc(q.options[q.answer])}</b>`}</span>`;
        go.disabled = false; if (st.i === qs.length - 1) go.innerHTML = esc(LX("Результат", "Нәтиже", "Sonuç")) + icon("arrow");
        go.focus({ preventScroll: true });
        // пояснение целиком над нижней панелью: если не помещается, страница сама подвигается к нему
        if (!why.hidden) setTimeout(() => { const d = why.getBoundingClientRect().bottom + 14 - foot.getBoundingClientRect().top; if (d > 0) window.scrollBy({ top: d, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }, 280);
      };
      box.append(b);
    });
    stage.innerHTML = "";
    const card = h("section", { class: "flow-card qz-card", tabindex: "-1" },
      h("div", { class: "flow-head" }, h("span", { class: "flow-kick" }, `${st.i + 1} / ${qs.length} · ${th.t()}`), h("h2", {}, q.q), q.hf ? hanafi() : null),
      q.prompt ? h("div", { class: "qz-prompt" + (q.promptAr ? " ar" : " txt"), lang: q.promptAr ? "ar" : null }, q.prompt) : null, box, why);
    stage.append(card); window.scrollTo({ top: 0, behavior: "instant" }); card.focus({ preventScroll: true });
  };
  go.onclick = () => { if (go.disabled) return; st.i++; st.i < qs.length ? ask() : finish(); };
  const onKey = e => { if (e.key === "Enter" && !go.disabled && !e.target.closest("button,a")) go.click(); else if (/^[1-4]$/.test(e.key)) stage.querySelectorAll(".opt")[+e.key - 1]?.click(); };
  document.addEventListener("keydown", onKey); onRouteLeave(() => document.removeEventListener("keydown", onKey));

  const finish = () => {
    bar.style.width = "100%"; foot.remove();
    const n = qs.length, ok = st.ok, stars = ok === n ? 3 : ok >= n * .8 ? 2 : ok >= n * .5 ? 1 : 0;
    const s = qzStore();
    if (daily && counted) { s.d[qzDay()] = ok; addXP(ok * 2, null); }
    if (!daily) { s.b[mode] = Math.max(s.b[mode] || 0, ok); s.s = s.s || {}; s.s[mode] = Math.max(s.s[mode] || 0, stars); addXP(ok, null); }
    save(); fxTone(stars ? "win" : "ok");
    const marks = st.log.map(x => x.good ? "🟩" : "🟥").join("");
    const share = async () => {
      const url = location.origin + location.pathname + "#/quiz";
      const text = `Iqra · ${LX("Викторина дня", "Күннің викторинасы", "Günün yarışması")} ${qzDay().split("-").reverse().slice(0, 2).join(".")}\n${ok}/${n} ${marks}\n${url}`;
      if (isTouchDevice() && navigator.share) {
        try {
          const blob = await qzShareCard(ok, n, st.log, stars), file = blob && new File([blob], `iqra-quiz-${qzDay()}.png`, { type: "image/png" });
          if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
        } catch (e) { if (e && e.name === "AbortError") return; }
        try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
      }
      try { await navigator.clipboard.writeText(text); toast(LX("Результат скопирован", "Нәтиже көшірілді", "Sonuç kopyalandı")); } catch (e) {}
    };
    const title = stars === 3 ? LX("Без единой ошибки!", "Бірде-бір қатесіз!", "Hiç hata yok!") : stars === 2 ? LX("Отличный результат!", "Керемет нәтиже!", "Harika sonuç!") : stars === 1 ? LX("Хорошо! Есть что повторить", "Жақсы! Қайталайтын бар", "İyi! Tekrar edilecekler var") : LX("Начало положено", "Бастама жасалды", "Bir başlangıç");
    stage.innerHTML = "";
    stage.append(h("section", { class: "flow-card flow-final qz-final", tabindex: "-1" },
      h("div", { class: "qz-award", role: "img", "aria-label": LX(`${stars} из 3 звёзд`, `3 жұлдыздың ${stars}`, `3 yıldızdan ${stars}`) }, h("img", { src: `img/quiz/${QZ_AWARD[stars]}.webp`, alt: "", decoding: "async", draggable: "false" })),
      h("h2", {}, title),
      h("div", { class: "qz-marks", "aria-label": `${ok} / ${n}` }, st.log.map(x => h("i", { class: x.good ? "ok" : "bad" }))),
      h("div", { class: "flow-stats" },
        h("div", {}, h("b", { class: "num" }, `${ok}/${n}`), h("span", {}, LX("верных ответов", "дұрыс жауап", "doğru cevap"))),
        h("div", {}, h("b", { class: "num" }, String(st.best)), h("span", {}, LX("лучшая серия", "ең ұзақ серия", "en uzun seri"))),
        daily ? h("div", {}, h("b", { class: "num" }, String(qzStreak())), h("span", {}, streakLabel(qzStreak())))
          : h("div", {}, h("b", { class: "num" }, `${qzStore().b[mode]}/${n}`), h("span", {}, LX("ваш рекорд", "рекордыңыз", "rekorunuz")))),
      daily && !counted ? h("p", { class: "flow-note" }, LX("Повторное прохождение — в счёт идёт первая попытка.", "Қайта өту — есепке бірінші әрекет алынады.", "Tekrar çözüm: ilk deneme sayılır.")) : null,
      daily ? h("button", { class: "btn qz-share", type: "button", onclick: share, html: cic("share") + esc(LX("Поделиться результатом", "Нәтижемен бөлісу", "Sonucu paylaş")) }) : null,
      h("h3", { class: "qz-rv-h" }, LX("Разбор", "Талдау", "Değerlendirme")),
      h("ol", { class: "qz-rv" }, st.log.map(x => h("li", { class: x.good ? "ok" : "bad" },
        h("span", { class: "qz-rv-ic", html: icon(x.good ? "check" : "close") }),
        h("div", {}, h("p", {}, x.q.q), x.q.prompt ? h("span", { class: "qz-rv-pr" + (x.q.promptAr ? " ar" : ""), lang: x.q.promptAr ? "ar" : null }, x.q.prompt) : null,
          h("b", { class: x.q.ar ? "ar" : "", lang: x.q.ar ? "ar" : null }, x.q.options[x.q.answer]),
          !x.good ? h("small", {}, LX("Ваш ответ: ", "Сіздің жауабыңыз: ", "Cevabınız: "), h("s", { class: x.q.ar ? "ar" : "" }, x.q.options[x.pick])) : null,
          x.q.why ? h("p", { class: "qz-rv-why" }, x.q.why) : null,
          x.q.src ? h("small", { class: "qz-rv-src" }, LX("Источник: ", "Дереккөз: ", "Kaynak: "), qzSrcEl(x.q.src)) : null)))),
      h("div", { class: "qz-end-acts" },
        h("a", { class: "btn", href: "#/quiz", html: esc(LX("К викторинам", "Викториналарға", "Yarışmalara")) + icon("arrow") }),
        !daily ? h("button", { class: "btn ghost", type: "button", onclick: () => { v.innerHTML = ""; qzPlay(v, mode); } }, LX("Сыграть ещё", "Тағы ойнау", "Tekrar oyna")) : null)));
    window.scrollTo({ top: 0, behavior: "instant" });
    checkBadges();
  };
  setCombo(); ask();
}

})();
