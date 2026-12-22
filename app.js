/* Iqra — онлайн-курс чтения Корана. Клиентская часть без зависимостей. */
(() => {
"use strict";

/* ═════════════ хранилище ═════════════ */
const KEY = "qoqu.v1";
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const blank = () => ({ lang: null, theme: null, xp: 0, days: {}, lessons: {}, ex: {}, tests: {},
  badges: {}, mistakes: {}, hifz: {}, hifzAwarded: {}, hifzBonus: {}, reciter: "Husary_Muallim_128kbps", goal: 30, tr: { n: 0, ok: 0 }, view: { color: true, tr: true, tl: true, hifzTr: true },
  last: null, listen: { r: "mishary-alafasy/r1", s: 1 }, tsb: { k: 0, day: "", d: {}, t: {}, vib: true }, nzg: "m", at: 0 });
let S = blank();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
S.hifzAwarded = S.hifzAwarded || {};
S.hifzBonus = S.hifzBonus || {};
for (const [n, marks] of Object.entries(S.hifz || {})) for (const [a, marked] of Object.entries(marks)) if (marked) S.hifzAwarded[`${n}:${a}`] = true;
S.view = Object.assign({ color: true, tr: true, tl: true, hifzTr: true }, S.view);
let onSave = null;
const save = () => { S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (onSave) onSave(); };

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
  return out.replace(/(^|[\s'-]|[aeıiouâîû])u(?=[aeiâî])/g, "$1v");
}
const TRL = o => S.lang === "tr" && o && typeof o === "object" && (o.tr || o.ru) ? (o.tr || cyrTr(o.ru)) : L(o);
// чистая транскрипция для чтения (Коран, зикры, дуа): без точек под/над буквами и макронов — таджвид остаётся только в арабском тексте
const TLC = o => { let x = TRL(o); if (!x) return ""; if (S.lang !== "tr") x = x.replace(/h/g, "х").replace(/H/g, "Х");
  return x.normalize("NFD").replace(S.lang === "tr" ? /[\u0307\u0323\u0331]/g : /[\u0304\u0307\u0323\u0331]/g, "").replace(/[ʿʾ]/g, "").normalize("NFC"); };
const capFirst = x => x ? x.replace(/^(\P{L}*)(\p{L})/u, (m, a, b) => a + b.toLocaleUpperCase()) : x;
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
try { if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) document.documentElement.classList.add("no-glass"); } catch (e) {}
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
  resetAsk: ["Прогресс, ұпайлар мен марапаттар өшеді. Сенімдісіз бе?", "Прогресс, очки и награды будут удалены. Вы уверены?", "İlerleme, puanlar ve ödüller silinecek. Emin misiniz?"],
  yesReset: ["Иә, өшіру", "Да, удалить", "Evet, sil"], cancel: ["Болдырмау", "Отмена", "İptal"], resetDone: ["Прогресс өшірілді", "Прогресс удалён", "İlerleme silindi"],
  savedHere: ["Прогресс осы құрылғыдағы браузерде сақталады.", "Прогресс хранится в браузере на этом устройстве.", "İlerleme bu cihazdaki tarayıcıda saklanır."],
  badgeGot: ["Жаңа марапат", "Новая награда", "Yeni ödül"],
  alphabet: ["Әліпби", "Алфавит", "Alfabe"], tajweed: ["Тәжуид ережелері", "Правила таджвида", "Tecvid kuralları"], makhraj: ["Махраж картасы", "Карта махраджей", "Mahreç haritası"],
  forms4: ["жеке", "басында", "ортасында", "соңында"], formsTr: ["ayrı", "başta", "ortada", "sonda"], forms4ru: ["отдельно", "в начале", "в середине", "в конце"],
  sound: ["Дыбысы", "Звук", "Ses"], name: ["Аты", "Название", "Adı"], mk: ["Махраж", "Махрадж", "Mahreç"], sifat: ["Сипаттары", "Сифаты", "Sıfatlar"],
  joins: ["Қосылуы", "Соединение", "Bitişme"], joinsY: ["екі жағынан", "с обеих сторон", "iki taraftan"], joinsN: ["солға қосылмайды", "не соединяется слева", "soldan bitişmez"],
  openLesson: ["Сабақты ашу", "Открыть урок", "Dersi aç"], examples: ["Мысалдар", "Примеры", "Örnekler"],
  notFound: ["Бет табылмады", "Страница не найдена", "Sayfa bulunamadı"], toHome: ["Басты бетке", "На главную", "Ana sayfaya"],
  sortHint: ["Әріп қай топқа жатады?", "К какой группе относится буква?", "Harf hangi gruba ait?"],
  orderHint: ["Әріптерді басып, сөзді құрыңыз", "Собирайте слово, нажимая на буквы", "Harflere dokunarak kelimeyi kurun"],
  listenFirst: ["Алдымен тыңдаңыз", "Сначала послушайте", "Önce dinleyin"],
  wordsLearned: ["Бүкіл курс 110 сабақтан тұрады.", "Весь курс — 110 уроков.", "Tüm kurs — 110 ders."],
  dayTr: ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"], dayNames: [["Дс","Сс","Ср","Бс","Жм","Сб","Жс"],["Пн","Вт","Ср","Чт","Пт","Сб","Вс"]],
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
  listenLead: ["Қариді таңдаңыз — оның бетінде 114 сүренің бәрі бар. Басқа беттерге өтсеңіз де, дыбыс тоқтамайды.", "Выберите чтеца — на его странице все 114 сур. Звук не прерывается при переходах по сайту.", "Bir kurra seçin — sayfasında 114 surenin hepsi var. Sitede gezinirken ses kesilmez."],
  reciters: ["Қарилар", "Чтецы", "Kurralar"], teach: ["үйретуші", "обучающее", "öğretici"], mujawwad: ["мужәууад", "муджаввад", "mücevved"],
  ref2: ["Анықтама: әліпби, тәжуид, махраж", "Справочник: алфавит, таджвид, махрадж", "Rehber: alfabe, tecvid, mahreç"],
  sayName: ["Атын тыңдау", "Название", "Adı"], syll: ["Буындар", "Слоги", "Heceler"],
  ttsNote: ["Әріп аты мен буындарды құрылғының араб дауысы оқиды. Сөз мысалдарын — қари оқиды.", "Название буквы и слоги читает арабский голос устройства. Примеры слов — голос чтеца.", "Harf adını ve heceleri cihazın Arapça sesi okur. Örnek kelimeler — kurranın sesi."],
  noTts: ["Құрылғыда араб дауысы табылмады — қари оқыған мысал қосылады.", "На устройстве нет арабского голоса — включаю пример в исполнении чтеца.", "Cihazda Arapça ses yok — kurranın okuduğu örneği açıyorum."],
  acc: ["Аккаунт", "Аккаунт", "Hesap"], signIn: ["Кіру", "Войти", "Giriş"], signUp: ["Тіркелу", "Регистрация", "Kayıt"],
  google: ["Google арқылы кіру", "Войти через Google", "Google ile giriş"], email: ["Электрондық пошта", "Электронная почта", "E-posta"], password: ["Құпиясөз (кемінде 6 таңба)", "Пароль (не меньше 6 символов)", "Şifre (en az 6 karakter)"],
  forgot: ["Құпиясөзді ұмыттым", "Забыли пароль?", "Şifrenizi mi unuttunuz?"], signOut: ["Шығу", "Выйти", "Çıkış"], orDiv: ["немесе", "или", "veya"],
  haveAcc: ["Аккаунтым бар — кіру", "Уже есть аккаунт — войти", "Hesabım var — giriş"], noAcc: ["Аккаунт жоқ — тіркелу", "Нет аккаунта — регистрация", "Hesabım yok — kayıt"],
  synced: ["Прогресс бұлтта сақталады: телефонда да, компьютерде де бірдей.", "Прогресс хранится в облаке: одинаково на телефоне и компьютере.", "İlerleme bulutta: telefonda ve bilgisayarda aynı."],
  accWhy: ["Аккаунт ашсаңыз, прогресс жоғалмайды және барлық құрылғыда бірдей болады.", "С аккаунтом прогресс не потеряется и будет одинаковым на всех устройствах.", "Hesapla ilerleme kaybolmaz ve tüm cihazlarda aynı olur."],
  accSoon: ["Аккаунттар жақында қосылады. Әзірге прогресс осы құрылғыда сақталады.", "Аккаунты скоро появятся. Пока прогресс хранится на этом устройстве.", "Hesaplar yakında. Şimdilik ilerleme bu cihazda saklanıyor."],
  resetSent: ["Құпиясөзді қалпына келтіру сілтемесі поштаңызға жіберілді.", "Ссылка для сброса пароля отправлена на почту.", "Şifre sıfırlama bağlantısı e-postanıza gönderildi."],
  needEmail: ["Алдымен поштаңызды жазыңыз.", "Сначала введите почту.", "Önce e-postanızı girin."], hello: ["Сәлем", "Здравствуйте", "Merhaba"],
  authErr: ["Кіру сәтсіз аяқталды", "Не удалось войти", "Giriş yapılamadı"], syncOk: ["Прогресс синхрондалды", "Прогресс синхронизирован", "İlerleme eşitlendi"],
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
const GOOGLE_G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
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
const fetchJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
async function loadModule(m) {
  if (!LESSONS[m]) LESSONS[m] = fetchJSON(`data/lessons-m${m}.json`).catch(() => []);
  return LESSONS[m];
}
const letterBy = ar => CORE.letters.find(x => x.ar === ar);
const suraBy = n => CORE.suras.find(s => s.n === +n);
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
  S.off = S.off || {}; S.off[n] = { rec, lang, complete: true }; save();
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
const wordURL = loc => { const [s, a, w] = loc.split(":"); return `https://audio.qurancdn.com/wbw/${pad3(s)}_${pad3(a)}_${pad3(w)}.mp3`; };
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
const readerAva = (r, cls = "") => r.img ? `<span class="rava ${cls}" data-reader="${esc(r.id)}" data-i="${esc(initials(S.lang === "tr" ? r.n[2] : r.n[1]))}"><img src="${r.img[0]}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="${faceStyle(r)}"></span>` : `<span class="rava mono ${cls}">${esc(initials(S.lang === "tr" ? r.n[2] : r.n[1]))}</span>`;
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
      artwork: [{ src: new URL("icon.svg", location.href).href, sizes: "any", type: "image/svg+xml" }] });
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
    h("a", { class: "lp-info", href: `#/reader/${readerOf(S.listen.r).id}` }, h("b", {}, `${s.n}. ${L(s.name)}`), h("small", {}, recName(S.listen.r))),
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
    const r = at.getBoundingClientRect();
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
  if (!box.isConnected || box.dataset.n !== "3") return;
  box.classList.remove("stack");
  box.classList.toggle("stack", [...box.children].some(b => b.scrollWidth > b.clientWidth + 1));
}
function fitOpts(box) {
  const n = box.children.length;
  box.classList.add("ogrid"); box.dataset.n = n;
  if (n === 3 && optRO) { optRO.observe(box); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRow(box)); }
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
  const t = h("div", { class: "toast" });
  if (glyph) t.insertAdjacentHTML("beforeend", rosette(glyph));
  t.append(h("span", {}, msg));
  toasts.append(t); setTimeout(() => t.remove(), 3600);
}

/* ═════════════ оболочка ═════════════ */
const NAV = [["#/", "today", "navHome"], ["#/course", "learn", "navLearn"], ["#/suras", "suras", "navQuran"], ["#/namaz", "namaz", "navNamaz"], ["#/me", "me", "navUser"]];
// знак Iqra: восьмиконечная звезда, внутри алиф с фатхой
const MARK = `<svg class="mark" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="var(--primary)" stroke-width="6" stroke-linejoin="round"><rect x="20" y="20" width="80" height="80" rx="6"/><rect x="20" y="20" width="80" height="80" rx="6" transform="rotate(45 60 60)"/></g><rect x="56" y="47" width="8" height="30" rx="4" fill="var(--primary)"/><rect x="51.5" y="37.5" width="17" height="5" rx="2.5" fill="var(--brass)" transform="rotate(-18 60 40)"/></svg>`;
const brandEl = () => h("a", { class: "brand", href: "#/", "aria-label": "Iqra — " + T("brandSub"), html: MARK + '<span class="wm">iqra<i>.</i></span>' });
/* Project information, FAQ and source credits. RU / KK / TR. */
const FT = values => LX(...values);
const FAQ_ITEMS = [
  { q: ["Можно начать без знания арабского?", "Араб тілін білмей бастауға бола ма?", "Arapça bilmeden başlayabilir miyim?"],
    a: ["Да. Начните с первого модуля: направление письма, буквы и их формы. Если вы уже немного читаете, входной тест поможет выбрать подходящий модуль.", "Иә. Бірінші модульден бастаңыз: жазу бағыты, әріптер және олардың түрлері. Аздап оқи алсаңыз, кіріс тесті лайықты модульді таңдауға көмектеседі.", "Evet. Yazı yönü, harfler ve harf şekilleriyle başlayan ilk modülden başlayın. Biraz okuyabiliyorsanız seviye testi uygun modülü seçmenize yardımcı olur."], link: ["#/course", ["Открыть курс", "Курсты ашу", "Kursu aç"]] },
  { q: ["Нужна ли регистрация?", "Тіркелу керек пе?", "Kayıt olmam gerekiyor mu?"],
    a: ["Нет. Регистрация новых аккаунтов закрыта: всё работает без входа, прогресс сохраняется в браузере на этом устройстве. Перенести его на другое устройство можно файлом: Профиль → «Язык и вид» → «Сохранение прогресса». Кто зарегистрировался раньше, может по-прежнему входить в свой аккаунт.", "Жоқ. Жаңа аккаунттарды тіркеу жабық: кірусіз бәрі жұмыс істейді, прогресс осы құрылғының браузерінде сақталады. Оны басқа құрылғыға файлмен көшіруге болады: Профиль → «Тіл және көрініс» → «Прогресті сақтау». Бұрын тіркелгендер өз аккаунтына кіре береді.", "Hayır. Yeni hesap kaydı kapalı: giriş yapmadan her şey çalışır, ilerleme bu cihazın tarayıcısında saklanır. İlerlemeyi başka bir cihaza dosyayla taşıyabilirsiniz: Profil → «Dil ve görünüm» → «İlerlemeyi yedekle». Daha önce kayıt olanlar hesaplarına girmeye devam edebilir."] },
  { q: ["Где хранится мой прогресс?", "Прогресім қайда сақталады?", "İlerlemem nerede saklanıyor?"],
    a: ["В браузере на вашем устройстве; если очистить данные браузера, прогресс пропадёт, поэтому иногда сохраняйте копию файлом (Профиль → «Язык и вид» → «Сохранение прогресса»). У тех, кто зарегистрировался раньше, копия хранится ещё и в облаке.", "Құрылғыңыздың браузерінде; браузер деректерін тазаласаңыз, прогресс жоғалады, сондықтан анда-санда көшірмесін файлмен сақтаңыз (Профиль → «Тіл және көрініс» → «Прогресті сақтау»). Бұрын тіркелгендердің көшірмесі бұлтта да сақталады.", "Cihazınızın tarayıcısında; tarayıcı verilerini temizlerseniz ilerleme silinir, bu yüzden ara sıra dosya olarak yedekleyin (Profil → «Dil ve görünüm» → «İlerlemeyi yedekle»). Daha önce kayıt olanların bir kopyası bulutta da saklanır."], link: ["#/me", ["Мой профиль", "Менің профилім", "Profilim"]] },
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
  const links = (title, entries) => h("nav", { class: "footer-col", "aria-label": FT(title) }, h("h2", {}, FT(title)), entries.map(([href, text]) => infoLink(href === "mailto" ? helpMailto() : href, FT(text))));
  const faq = h("section", { class: "footer-faq", "aria-label": FT(["Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"]) },
    h("div", { class: "footer-faq-intro" }, h("span", { class: "info-kicker" }, "FAQ"),
      h("h2", {}, FT(["Вопросы перед первым уроком", "Алғашқы сабақ алдындағы сұрақтар", "İlk dersten önce sorular"])),
      h("p", {}, FT(["Как начать, где сохраняется прогресс и как заниматься самостоятельно.", "Қалай бастау, прогресс қайда сақталады және өз бетімен қалай оқу керек.", "Nasıl başlayacağınız, ilerlemenin nerede saklandığı ve kendi başınıza nasıl çalışacağınız."])),
      infoLink("#/faq", FT(["Все вопросы и ответы", "Барлық сұрақтар мен жауаптар", "Tüm sorular ve cevaplar"]) + " →")),
    faqList([FAQ_ITEMS[0], FAQ_ITEMS[2], FAQ_ITEMS[6]]));
  return h("footer", { class: "site" }, faq,
    h("div", { class: "footer-grid" },
      h("div", { class: "footer-brand" }, brandEl(), h("p", {}, FT(["От первой арабской буквы до чтения Корана с таджвидом. Учитесь в своём темпе, слушайте и повторяйте.", "Алғашқы араб әрпінен Құранды тәжуидпен оқуға дейін. Өз қарқыныңызбен оқып, тыңдап, қайталаңыз.", "İlk Arap harfinden tecvidli Kur'an okumaya. Kendi temponuzda öğrenin, dinleyin ve tekrar edin."]))),
      links(["Обучение", "Оқу", "Öğrenme"], [["#/course", ["Уроки", "Сабақтар", "Dersler"]], ["#/practice", ["Повторить", "Қайталау", "Tekrar et"]], ["#/suras", ["Читать Коран", "Құран оқу", "Kur'an oku"]], ["#/listen", ["Слушать Коран", "Құран тыңдау", "Kur’an dinle"]]]),
      links(["О проекте", "Жоба туралы", "Proje"], [["#/about", ["Об Iqra", "Iqra туралы", "Iqra hakkında"]], ["#/sources", ["Источники материалов", "Материал дереккөздері", "İçerik kaynakları"]], ["#/sources/photos", ["Фото и лицензии", "Фото және лицензиялар", "Fotoğraflar ve lisanslar"]], ["#/privacy", ["Конфиденциальность", "Құпиялылық", "Gizlilik"]]]),
      links(["Помощь", "Көмек", "Yardım"], [["#/faq", ["Частые вопросы", "Жиі қойылатын сұрақтар", "Sık sorulan sorular"]], ["mailto", ["Сообщить об ошибке", "Қате туралы хабарлау", "Hata bildir"]], ["https://github.com/maxandmum/quran", ["GitHub проекта ↗", "Жобаның GitHub парағы ↗", "Projenin GitHub sayfası ↗"]]])),
    h("div", { class: "footer-bottom" }, h("small", {}, `© ${new Date().getFullYear()} Iqra`),
      h("p", {}, FT(["Курс помогает учиться читать. Произношение проверяйте с преподавателем.", "Курс оқуды үйренуге көмектеседі. Айтылымды ұстазға тексертіңіз.", "Kurs okumayı öğrenmeye yardımcı olur. Telaffuzunuzu bir hocaya kontrol ettirin."])),
      infoLink("#/sources", FT(["Источники и благодарности", "Дереккөздер мен алғыс", "Kaynaklar ve teşekkürler"]))));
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
// политика конфиденциальности (обязательна при аккаунтах; нужна и для App Store / Google Play)
const PRIVACY_DATE = ["19 декабря 2026 г.", "2026 жылғы 19 желтоқсан", "19 Aralık 2026"];
function pagePrivacy(v) {
  const wrap = infoHead(v, ["Политика конфиденциальности", "Құпиялылық саясаты", "Gizlilik politikası"], ["Коротко: мы собираем минимум и ничего не продаём.", "Қысқасы: біз ең азын жинаймыз және ештеңе сатпаймыз.", "Kısaca: en az veriyi topluyoruz ve hiçbir şey satmıyoruz."]);
  const sec = (title, items) => h("section", { class: "info-section" }, h("h2", {}, FT(title)), h("ul", { class: "info-list" }, items.map(x => h("li", {}, FT(x)))));
  wrap.append(h("p", { class: "muted small" }, FT(["Действует с ", "Күшіне енген күні: ", "Yürürlük tarihi: "]) + FT(PRIVACY_DATE)),
    sec(["Кто отвечает за данные", "Деректерге кім жауап береді", "Verilerden kim sorumlu"], [
      ["Проект Iqra — сайт maxandmum.github.io/quran и приложение Iqra. Связь: iqra.quran.help@gmail.com.", "Iqra жобасы — maxandmum.github.io/quran сайты және Iqra қосымшасы. Байланыс: iqra.quran.help@gmail.com.", "Iqra projesi — maxandmum.github.io/quran sitesi ve Iqra uygulaması. İletişim: iqra.quran.help@gmail.com."]]),
    sec(["Без аккаунта", "Аккаунтсыз", "Hesap olmadan"], [
      ["Сайтом можно пользоваться без регистрации. Прогресс, настройки, закладки, счётчики зикра и имя для сертификата хранятся только в памяти браузера на вашем устройстве и никуда не отправляются.", "Сайтты тіркелусіз қолдануға болады. Прогресс, баптаулар, бетбелгілер, зікір санағыштары және сертификаттағы аты-жөніңіз тек құрылғыңыздағы браузер жадында сақталады және ешқайда жіберілмейді.", "Siteyi kayıt olmadan kullanabilirsiniz. İlerleme, ayarlar, yer imleri, zikir sayaçları ve sertifikadaki adınız yalnızca cihazınızdaki tarayıcı belleğinde saklanır ve hiçbir yere gönderilmez."],
      ["Мы не используем рекламу, рекламные или следящие куки и сервисы аналитики.", "Біз жарнаманы, жарнамалық не бақылайтын cookie файлдарын және аналитика қызметтерін қолданбаймыз.", "Reklam, reklam ya da izleme çerezleri ve analiz hizmetleri kullanmıyoruz."],
      ["Чтобы защитить вход и облако от ботов, сайт подключает Google reCAPTCHA (через Firebase App Check). Google при этом получает технические данные браузера и может сохранять свои служебные cookie — по правилам Google.", "Кіру мен бұлтты боттардан қорғау үшін сайт Google reCAPTCHA қызметін (Firebase App Check арқылы) қосады. Бұл кезде Google браузердің техникалық деректерін алады және өзінің қызметтік cookie файлдарын сақтауы мүмкін — Google ережелері бойынша.", "Girişi ve bulutu botlardan korumak için site Google reCAPTCHA'yı (Firebase App Check üzerinden) kullanır. Bu sırada Google tarayıcının teknik verilerini alır ve kendi kurallarına göre teknik çerezler saklayabilir."]]),
    sec(["С аккаунтом", "Аккаунтпен", "Hesapla"], [
      ["С 19 декабря 2026 г. регистрация новых аккаунтов закрыта. Новым пользователям аккаунт не нужен: все данные остаются только на их устройстве, нам ничего не передаётся.", "2026 жылғы 19 желтоқсаннан бастап жаңа аккаунттарды тіркеу жабық. Жаңа пайдаланушыларға аккаунт керек емес: барлық деректер тек олардың құрылғысында қалады, бізге ештеңе берілмейді.", "19 Aralık 2026'dan itibaren yeni hesap kaydı kapalıdır. Yeni kullanıcıların hesaba ihtiyacı yoktur: tüm veriler yalnızca kendi cihazlarında kalır, bize hiçbir şey iletilmez."],
      ["Ранее созданные аккаунты продолжают работать: в них можно войти и удалить их. Вход возможен только с вашего отдельного согласия на обработку персональных данных — его текст на странице «Согласие на обработку персональных данных» (ссылка в окне входа).", "Бұрын ашылған аккаунттар жұмыс істей береді: оларға кіруге және оларды жоюға болады. Кіру тек дербес деректерді өңдеуге берілген жеке келісіміңізбен мүмкін — оның мәтіні «Дербес деректерді өңдеуге келісім» бетінде (сілтеме кіру терезесінде).", "Daha önce oluşturulan hesaplar çalışmaya devam eder: bunlara giriş yapılabilir ve silinebilir. Giriş yalnızca kişisel verilerin işlenmesine ayrıca verdiğiniz onayla mümkündür — metni «Kişisel verilerin işlenmesine onay» sayfasındadır (bağlantı giriş penceresinde)."],
      ["При входе в ранее созданный аккаунт мы получаем ваш адрес почты и имя (при входе через Google — имя из профиля Google). Пароль хранит Google Firebase, мы его не видим.", "Бұрын ашылған аккаунтқа кіргенде біз пошта мекенжайыңыз бен атыңызды аламыз (Google арқылы кірсеңіз — Google профиліндегі есім). Құпиясөзді Google Firebase сақтайды, біз оны көрмейміз.", "Daha önce oluşturulmuş hesaba giriş yaptığınızda e-posta adresinizi ve adınızı alırız (Google ile girişte Google profilinizdeki ad). Şifrenizi Google Firebase saklar, biz göremeyiz."],
      ["Раньше копия прогресса хранилась в облачной базе Google Firebase (дата-центры в Европе). С 19 декабря 2026 г. новые данные туда не записываются: при входе прогресс из облака переносится на ваше устройство и дальше хранится только там. Старые копии в облаке будут удалены — дату мы сообщим на этой странице.", "Бұрын прогресс көшірмесі Google Firebase бұлттық базасында (Еуропадағы дата-орталықтар) сақталатын. 2026 жылғы 19 желтоқсаннан бастап оған жаңа деректер жазылмайды: кіргенде бұлттағы прогресс құрылғыңызға көшіріледі де, әрі қарай тек сонда сақталады. Бұлттағы ескі көшірмелер жойылады — күнін осы бетте хабарлаймыз.", "İlerlemenin bir kopyası daha önce Google Firebase bulut veritabanında (Avrupa'daki veri merkezleri) saklanıyordu. 19 Aralık 2026'dan itibaren oraya yeni veri yazılmıyor: giriş yaptığınızda buluttaki ilerleme cihazınıza aktarılır ve bundan sonra yalnızca orada saklanır. Buluttaki eski kopyalar silinecek — tarihini bu sayfada duyuracağız."],
      ["Доступ к этим данным есть только у вас: правила базы не дают другим пользователям их читать или менять.", "Бұл деректерге тек сіз қол жеткізе аласыз: база ережелері басқа пайдаланушыларға оларды оқуға не өзгертуге жол бермейді.", "Bu verilere yalnızca siz erişebilirsiniz: veritabanı kuralları diğer kullanıcıların okumasına veya değiştirmesine izin vermez."]]),
    sec(["Местоположение", "Орналасқан жер", "Konum"], [
      ["Геолокацию сайт запрашивает только по вашему нажатию: чтобы найти город для времени намаза и показать направление киблы. Кибла и время по солнцу считаются прямо на устройстве.", "Сайт геолокацияны тек сіз басқанда сұрайды: намаз уақыты үшін қаланы табу және құбыла бағытын көрсету үшін. Құбыла мен күн бойынша уақыт құрылғының өзінде есептеледі.", "Site konumu yalnızca siz istediğinizde ister: namaz vakti için şehri bulmak ve kıble yönünü göstermek için. Kıble ve güneşe göre vakitler doğrudan cihazda hesaplanır."],
      ["Чтобы получить официальное расписание или название места, координаты отправляются сервису расписания (ДУМК — muftyat.kz; в Турции — открытое зеркало расписания Diyanet) или сервису названий мест (BigDataCloud). Мы координаты не храним; последнее место хранится только на вашем устройстве до 6 часов.", "Ресми кестені не жер атауын алу үшін координаттар кесте қызметіне (ҚМДБ — muftyat.kz; Түркияда — Diyanet кестесінің ашық айнасы) не жер атауы қызметіне (BigDataCloud) жіберіледі. Біз координаттарды сақтамаймыз; соңғы орын тек құрылғыңызда 6 сағатқа дейін сақталады.", "Resmî takvimi veya yer adını almak için koordinatlar takvim hizmetine (DUMK — muftyat.kz; Türkiye'de Diyanet takviminin açık yansısı) veya yer adı hizmetine (BigDataCloud) gönderilir. Koordinatları saklamıyoruz; son konum yalnızca cihazınızda en fazla 6 saat tutulur."]]),
    sec(["Сторонние сервисы", "Сыртқы қызметтер", "Üçüncü taraf hizmetler"], [
      ["Аудио чтецов загружается с mp3quran.net, everyayah.com и quran.com, тексты и переводы — с alquran.cloud (запасной адрес — jsDelivr), фото чтецов — с Wikimedia Commons, поиск города идёт через Open-Meteo, вход — через Google Firebase. Шрифты хранятся на самом сайте. Эти сервисы видят обычные технические данные запроса (например, IP-адрес) по своим правилам.", "Қарилердің аудиосы mp3quran.net, everyayah.com және quran.com сайттарынан, мәтіндер мен аудармалар alquran.cloud сайтынан (қосалқы мекенжай — jsDelivr), қарилердің суреттері Wikimedia Commons-тан жүктеледі, қаланы іздеу Open-Meteo арқылы, кіру Google Firebase арқылы жүреді. Қаріптер сайттың өзінде сақталады. Бұл қызметтер сұраудың әдеттегі техникалық деректерін (мысалы, IP мекенжайын) өз ережелері бойынша көреді.", "Kâri sesleri mp3quran.net, everyayah.com ve quran.com'dan, metinler ve mealler alquran.cloud'dan (yedek adres: jsDelivr), kâri fotoğrafları Wikimedia Commons'tan yüklenir; şehir araması Open-Meteo ile, giriş Google Firebase ile yapılır. Yazı tipleri sitenin kendisinde barındırılır. Bu hizmetler isteğin olağan teknik verilerini (örneğin IP adresi) kendi kurallarına göre görür."]]),
    sec(["Ваши права", "Құқықтарыңыз", "Haklarınız"], [
      ["Удалить аккаунт и все данные в облаке можно в любой момент: Профиль → «Удалить аккаунт». Удаление сразу и окончательно.", "Аккаунт пен бұлттағы барлық деректі кез келген уақытта жоюға болады: Профиль → «Аккаунтты жою». Жою бірден және біржола орындалады.", "Hesabınızı ve buluttaki tüm verilerinizi istediğiniz zaman silebilirsiniz: Profil → «Hesabı sil». Silme hemen ve kalıcı olarak yapılır."],
      ["Данные на устройстве удаляются вместе с данными браузера или кнопкой «Удалить весь прогресс».", "Құрылғыдағы деректер браузер деректерімен бірге немесе «Барлық прогресті жою» батырмасымен жойылады.", "Cihazdaki veriler tarayıcı verileriyle birlikte veya «Tüm ilerlemeyi sil» düğmesiyle silinir."],
      ["Сроки хранения: копия прогресса в облаке — пока существует аккаунт; данные на устройстве — пока вы их не удалите; последнее место для времени намаза — до 6 часов.", "Сақтау мерзімі: бұлттағы прогресс көшірмесі — аккаунт бар кезде; құрылғыдағы деректер — өзіңіз өшіргенше; намаз уақытына арналған соңғы орын — 6 сағатқа дейін.", "Saklama süreleri: buluttaki ilerleme kopyası — hesap var olduğu sürece; cihazdaki veriler — siz silene kadar; namaz vakti için son konum — en fazla 6 saat."],
      ["Вы можете получить копию своих данных (Профиль → «Язык и вид» → «Сохранение прогресса» → скачать файл), исправить имя (Профиль → «⋯» → «Изменить имя»), отозвать согласие, удалив аккаунт, а также обратиться к нам по почте или в уполномоченный орган по защите персональных данных вашей страны.", "Деректеріңіздің көшірмесін алуға (Профиль → «Тіл және көрініс» → «Прогресті сақтау» → файлды жүктеу), атыңызды түзетуге (Профиль → «⋯» → «Атты өзгерту»), аккаунтты жою арқылы келісімді кері қайтаруға, сондай-ақ бізге поштамен немесе еліңіздегі дербес деректерді қорғау жөніндегі уәкілетті органға жүгінуге болады.", "Verilerinizin bir kopyasını alabilir (Profil → «Dil ve görünüm» → «İlerlemeyi yedekle» → dosyayı indir), adınızı düzeltebilir (Profil → «⋯» → «Adı değiştir»), hesabı silerek onayınızı geri çekebilir, bize e-postayla veya ülkenizdeki kişisel verileri koruma kurumuna başvurabilirsiniz."]]),
    sec(["Дети", "Балалар", "Çocuklar"], [
      ["Учиться можно в любом возрасте без аккаунта. Аккаунт детям до 13 лет создают родители.", "Аккаунтсыз кез келген жаста оқуға болады. 13 жасқа толмаған балаларға аккаунтты ата-анасы ашады.", "Hesap olmadan her yaşta öğrenilebilir. 13 yaşından küçük çocuklar için hesabı ebeveynleri açar."]]),
    sec(["Связь", "Байланыс", "İletişim"], [
      ["Вопросы о данных можно задать по почте iqra.quran.help@gmail.com. Об изменениях политики мы сообщим на этой странице.", "Деректер туралы сұрақтарды iqra.quran.help@gmail.com поштасына жіберіңіз. Саясат өзгерсе, осы бетте хабарлаймыз.", "Verilerle ilgili sorularınızı iqra.quran.help@gmail.com adresine gönderin. Politika değişirse bu sayfada duyururuz."]]));
}
const CONSENT_VER = 1, CONSENT_DATE = ["19 декабря 2026 г.", "2026 жылғы 19 желтоқсан", "19 Aralık 2026"];
/* Согласие на обработку персональных данных — отдельный документ (152-ФЗ, ст. 9, с 01.09.2025) */
function pageConsent(v, inSheet = false) {
  const wrap = infoHead(v, ["Согласие на обработку персональных данных", "Дербес деректерді өңдеуге келісім", "Kişisel verilerin işlenmesine onay"],
    ["Отдельный документ. Его дают отметкой в окне входа — только для входа в ранее созданный аккаунт. Регистрация новых аккаунтов закрыта с 19 декабря 2026 г.", "Жеке құжат. Ол кіру терезесінде белгі қою арқылы беріледі — тек бұрын ашылған аккаунтқа кіру үшін. Жаңа аккаунттарды тіркеу 2026 жылғы 19 желтоқсаннан бастап жабық.", "Ayrı bir belgedir. Giriş penceresindeki işaretle verilir — yalnızca daha önce oluşturulmuş bir hesaba giriş için. Yeni hesap kaydı 19 Aralık 2026'dan itibaren kapalıdır."]);
  const sec = (title, items) => h("section", { class: "info-section" }, h("h2", {}, FT(title)), h("ul", { class: "info-list" }, items.map(x => h("li", {}, FT(x)))));
  appendAll(wrap, h("p", { class: "muted small" }, FT(["Действует с ", "Күшіне енген күні: ", "Yürürlük tarihi: "]) + FT(CONSENT_DATE)),
    h("p", {}, FT(["Отмечая «Я даю согласие на обработку персональных данных», я свободно, своей волей и в своём интересе даю согласие на обработку моих персональных данных на условиях ниже.", "«Дербес деректерімді өңдеуге келісім беремін» деген белгіні қоя отырып, мен өз еркіммен және өз мүддем үшін дербес деректерімді төмендегі шарттармен өңдеуге келісім беремін.", "«Kişisel verilerimin işlenmesine onay veriyorum» kutusunu işaretleyerek kişisel verilerimin aşağıdaki koşullarla işlenmesine özgür irademle ve kendi yararıma onay veririm."])),
    sec(["Кто обрабатывает данные", "Деректерді кім өңдейді", "Verileri kim işler"], [
      ["Проект Iqra — сайт maxandmum.github.io/quran и приложение Iqra (далее — оператор). Связь: iqra.quran.help@gmail.com.", "Iqra жобасы — maxandmum.github.io/quran сайты және Iqra қосымшасы (бұдан әрі — оператор). Байланыс: iqra.quran.help@gmail.com.", "Iqra projesi — maxandmum.github.io/quran sitesi ve Iqra uygulaması (bundan sonra «veri sorumlusu»). İletişim: iqra.quran.help@gmail.com."]]),
    sec(["Какие данные", "Қандай деректер", "Hangi veriler"], [
      ["Адрес электронной почты и технический идентификатор аккаунта.", "Электрондық пошта мекенжайы және аккаунттың техникалық идентификаторы.", "E-posta adresi ve hesabın teknik kimliği."],
      ["Имя — если вы его указали или оно есть в вашем профиле Google.", "Аты — егер сіз оны көрсетсеңіз не ол Google профиліңізде болса.", "Ad — belirttiyseniz veya Google profilinizde varsa."],
      ["Учебный прогресс и настройки: уроки, повторения, закладки, отметки заучивания, счётчики зикра, время последнего сохранения.", "Оқу прогресі мен баптаулар: сабақтар, қайталау, бетбелгілер, жаттау белгілері, зікір санағыштары, соңғы сақтау уақыты.", "Öğrenme ilerlemesi ve ayarlar: dersler, tekrarlar, yer imleri, ezber işaretleri, zikir sayaçları, son kaydetme zamanı."]]),
    sec(["Зачем", "Не үшін", "Amaç"], [
      ["Входить в ранее созданный аккаунт и восстанавливать доступ по почте.", "Бұрын ашылған аккаунтқа кіру және пошта арқылы қолжетімділікті қалпына келтіру.", "Daha önce oluşturulmuş hesaba giriş yapmak ve e-posta ile erişimi geri kazanmak."],
      ["Перенести сохранённый в облаке прогресс на ваше устройство. Новые данные в облако не записываются.", "Бұлтта сақталған прогресті құрылғыңызға көшіру. Бұлтқа жаңа деректер жазылмайды.", "Bulutta kayıtlı ilerlemenizi cihazınıza aktarmak. Buluta yeni veri yazılmaz."],
      ["Для рекламы и рассылок данные не используются и не продаются.", "Деректер жарнама мен таратылымдар үшін қолданылмайды және сатылмайды.", "Veriler reklam ve toplu e-posta için kullanılmaz ve satılmaz."]]),
    sec(["Что с ними делается", "Олармен не істеледі", "Verilerle ne yapılır"], [
      ["Хранение, чтение для переноса на устройство и удаление — автоматически, без решений, которые влияют на ваши права.", "Сақтау, құрылғыға көшіру үшін оқу және жою — автоматты түрде, құқықтарыңызға әсер ететін шешімдерсіз.", "Saklama, cihaza aktarmak için okuma ve silme — otomatik olarak, haklarınızı etkileyen kararlar alınmadan."]]),
    sec(["Где хранятся", "Қайда сақталады", "Nerede saklanır"], [
      ["Старая копия — в облачном сервисе Google Firebase (Google), дата-центры в Европе, до её удаления; после переноса прогресс хранится только на вашем устройстве. Давая согласие, вы соглашаетесь и на передачу данных этому сервису, в том числе за пределы страны, где вы живёте.", "Ескі көшірме жойылғанша Google Firebase бұлттық қызметінде (Google), дата-орталықтар Еуропада; көшірілгеннен кейін прогресс тек құрылғыңызда сақталады. Келісім бере отырып, сіз деректердің осы қызметке, соның ішінде тұратын еліңізден тыс жерге берілуіне де келісесіз.", "Eski kopya silinene kadar Google Firebase bulut hizmetinde (Google), veri merkezleri Avrupa'dadır; aktarımdan sonra ilerleme yalnızca cihazınızda saklanır. Onay vererek verilerin bu hizmete, yaşadığınız ülkenin dışına da aktarılmasını kabul etmiş olursunuz."]]),
    sec(["Срок и отзыв согласия", "Мерзімі және келісімді қайтарып алу", "Süre ve onayın geri alınması"], [
      ["Согласие действует, пока существует аккаунт. Старые аккаунты и копии в облаке будут удалены — дату мы сообщим в политике конфиденциальности.", "Келісім аккаунт бар болғанша күшінде болады. Ескі аккаунттар мен бұлттағы көшірмелер жойылады — күнін құпиялылық саясатында хабарлаймыз.", "Onay, hesap var olduğu sürece geçerlidir. Eski hesaplar ve buluttaki kopyalar silinecek — tarihini gizlilik politikasında duyuracağız."],
      ["Отозвать его можно в любой момент: Профиль → «Удалить аккаунт» (данные в облаке удаляются сразу) или письмом на iqra.quran.help@gmail.com.", "Оны кез келген уақытта қайтарып алуға болады: Профиль → «Аккаунтты жою» (бұлттағы деректер бірден жойылады) немесе iqra.quran.help@gmail.com поштасына хат жазу арқылы.", "İstediğiniz zaman geri alabilirsiniz: Profil → «Hesabı sil» (buluttaki veriler hemen silinir) veya iqra.quran.help@gmail.com adresine e-posta göndererek."],
      ["Без аккаунта сайтом можно пользоваться полностью — согласие для этого не нужно.", "Аккаунтсыз сайтты толық қолдануға болады — бұл үшін келісім қажет емес.", "Site hesap olmadan da tamamen kullanılabilir — bunun için onay gerekmez."]]),
    inSheet ? null : h("div", { class: "row" }, infoLink("#/privacy", FT(["Политика конфиденциальности", "Құпиялылық саясаты", "Gizlilik politikası"]), "btn ghost")));
}
function pageAbout(v) {
  const wrap = infoHead(v, ["Об Iqra", "Iqra туралы", "Iqra hakkında"], ["Чтение Корана начинается с первой буквы.", "Құран оқу алғашқы әріптен басталады.", "Kur'an okumak ilk harfle başlar."]);
  wrap.append(h("p", { class: "info-lead" }, FT(["Iqra — учебный сайт для самостоятельного изучения арабского письма, правил чтения и таджвида. Здесь можно проходить уроки, слушать чтецов и закреплять материал практикой.", "Iqra — араб жазуын, оқу ережелерін және тәжуидті өз бетімен үйренуге арналған оқу сайты. Мұнда сабақ өтіп, қариларды тыңдап, материалды жаттығумен бекітуге болады.", "Iqra; Arap yazısını, okuma kurallarını ve tecvidi kendi başınıza öğrenmeniz için hazırlanmış bir eğitim sitesidir. Dersleri takip edebilir, kurraları dinleyebilir ve alıştırmalarla pekiştirebilirsiniz."])),
    h("div", { class: "info-facts" }, [["110", ["уроков в четырёх модулях", "төрт модульдегі сабақ", "dört modülde ders"]], ["114", ["сур с аудио и переводом", "аудио және аудармасы бар сүре", "ses ve meal içeren sure"]], ["9", ["видов тренажёров", "жаттығу түрі", "alıştırma türü"]]].map(([n, label]) => h("div", {}, h("b", { class: "num" }, n), h("span", {}, FT(label))))),
    h("section", { class: "info-section" }, h("h2", {}, FT(["Как устроено обучение", "Оқу қалай ұйымдастырылған", "Nasıl öğrenilir"])),
      h("ol", { class: "info-steps" }, [["Изучите объяснение", "Түсіндірмені оқыңыз", "Açıklamayı okuyun"], ["Послушайте и повторите вслух", "Тыңдап, дауыстап қайталаңыз", "Dinleyin ve sesli tekrar edin"], ["Выполните задания", "Тапсырмаларды орындаңыз", "Alıştırmaları yapın"], ["Вернитесь к повторению", "Қайталауға оралыңыз", "Tekrara dönün"]].map(t => h("li", {}, FT(t))))),
    h("section", { class: "info-section" }, h("h2", {}, FT(["Языки и сохранение прогресса", "Тілдер және прогресті сақтау", "Diller ve ilerleme"])),
      h("p", {}, FT(["Уроки доступны на русском и казахском. Турецкий интерфейс и переведённые разделы доступны, полный перевод уроков ещё готовится. Прогресс хранится в браузере на вашем устройстве.", "Сабақтар орыс және қазақ тілдерінде қолжетімді. Түрікше интерфейс пен аударылған бөлімдер бар, сабақтардың толық аудармасы әлі дайындалуда. Прогресс құрылғыңыздың браузерінде сақталады.", "Dersler Rusça ve Kazakça sunulmaktadır. Türkçe arayüz ve çevrilmiş bölümler kullanılabilir; derslerin tam Türkçe çevirisi henüz hazır değildir. İlerleme cihazınızın tarayıcısında saklanır."]))),
    h("aside", { class: "info-callout" }, h("h2", {}, FT(["Учитесь и проверяйте чтение", "Оқып, оқуыңызды тексертіңіз", "Öğrenin ve okuyuşunuzu kontrol ettirin"])), h("p", {}, T("footer2"))),
    h("div", { class: "row" }, infoLink("#/course", FT(["Перейти к курсу", "Курсқа өту", "Kursa git"]), "btn"), infoLink("#/sources", FT(["Наши источники", "Біздің дереккөздер", "Kaynaklarımız"]), "btn ghost")));
}
function pageSources(v, section) {
  const wrap = infoHead(v, ["Источники и благодарности", "Дереккөздер мен алғыс", "Kaynaklar ve teşekkürler"], ["Откуда берутся тексты, переводы, аудио и фотографии на сайте.", "Сайттағы мәтін, аударма, аудио және фотолардың дереккөздері.", "Sitedeki metinlerin, meallerin, seslerin ve fotoğrafların kaynakları."]);
  const sourceCard = (title, text, links) => h("section", { class: "info-source-card" }, h("h2", {}, FT(title)), h("p", {}, FT(text)), h("div", { class: "info-source-links" }, links.map(([url, label]) => infoLink(url, label + " ↗"))));
  wrap.append(h("div", { class: "info-source-grid" },
    sourceCard(["Текст Корана", "Құран мәтіні", "Kur'an metni"], ["Усманское письмо, риваят Хафс. Текст — Tanzil; файлы данных — Quran API. Цвета таджвида помогают заметить правила при чтении.", "Османдық жазу, Хафс риуаяты. Мәтін — Tanzil; деректер файлдары — Quran API. Тәжуид түстері оқуда ережелерді байқауға көмектеседі.", "Osmanî yazı, Hafs rivayeti. Metin Tanzil'den, veri dosyaları Quran API'den alınmıştır. Tecvid renkleri okurken kuralları fark etmeye yardımcı olur."], [["https://tanzil.net", "Tanzil"], ["https://github.com/fawazahmed0/quran-api", "Quran API"]]),
    sourceCard(["Переводы смыслов", "Мағына аудармалары", "Mealler"], ["Русский — Эльмир Кулиев. Қазақша — Халифа Алтай. Türkçe — Diyanet İşleri Başkanlığı. Перевод помогает понять смысл и не заменяет арабский текст.", "Орысша — Эльмир Кулиев. Қазақша — Халифа Алтай. Түрікше — Diyanet İşleri Başkanlığı. Аударма мағынаны түсінуге көмектеседі және араб мәтінін алмастырмайды.", "Rusça: Elmir Kuliyev. Kazakça: Halife Altay. Türkçe: Diyanet İşleri Başkanlığı. Meal anlamayı kolaylaştırır; Arapça metnin yerini tutmaz."], [["https://alquran.cloud", "AlQuran Cloud"]]),
    sourceCard(["Голоса чтецов", "Қарилардың дауыстары", "Kurraların sesleri"], ["Аудио аятов — EveryAyah. Пословное аудио — Quran.com. Полные записи сур — mp3quran.net.", "Аяттардың аудиосы — EveryAyah. Жеке сөздердің аудиосы — Quran.com. Сүрелердің толық жазбалары — mp3quran.net.", "Ayet sesleri EveryAyah, kelime sesleri Quran.com, tam sure kayıtları mp3quran.net kaynaklıdır."], [["https://everyayah.com", "EveryAyah"], ["https://quran.com", "Quran.com"], ["https://mp3quran.net", "mp3quran.net"]]),
    sourceCard(["Дуа и азкары", "Дұға және зікірлер", "Dualar ve zikirler"], ["Используются материалы «Хиснуль-муслим». Источники хадисов указаны рядом с соответствующими текстами.", "«Хисну-л-муслим» материалдары пайдаланылады. Хадис дереккөздері тиісті мәтіндердің жанында көрсетілген.", "Hısnü'l-Müslim içeriklerinden yararlanılmıştır. Hadis kaynakları ilgili metinlerin yanında belirtilmiştir."], [["https://www.hisnmuslim.com", "Hisn al-Muslim"]])));
  const photos = h("section", { class: "info-section", id: "photo-credits" }, h("h2", {}, FT(["Фото чтецов и лицензии", "Қарилардың фотолары және лицензиялар", "Kurra fotoğrafları ve lisanslar"])),
    h("p", { class: "muted" }, FT(["Реальные фотографии из Wikimedia Commons. На сайте применены кадрирование и единое чёрно-белое оформление; исходники и условия использования доступны по ссылкам ниже.", "Wikimedia Commons мұрағатынан алынған нақты фотосуреттер. Сайтта кадрлау және бірыңғай ақ-қара өңдеу қолданылған; түпнұсқалар мен пайдалану шарттары төмендегі сілтемелерде.", "Wikimedia Commons'taki gerçek fotoğraflar kullanılmıştır. Sitede kadrajlama ve ortak siyah-beyaz görünüm uygulanır. Orijinaller ve kullanım koşulları aşağıdaki bağlantılardadır."])),
    h("div", { class: "photo-credits-list" }, READERS.filter(r => r.img).map(r => h("article", { class: "photo-credit" },
      h("div", { html: readerAva(r, "sm") }), h("div", {}, h("h3", {}, L({ ru: r.n[1], kk: r.n[0], tr: r.n[2] })),
        h("p", {}, r.img[1] || FT(["Автор не установлен", "Авторы белгісіз", "Fotoğrafçı bilinmiyor"])),
        infoLink(r.img[3], r.img[2] + " · Wikimedia Commons ↗"))))));
  wrap.append(photos, h("aside", { class: "info-callout" }, h("p", {}, T("footer2"))));
  if (section === "photos") routeDelay(() => photos.scrollIntoView({ block: "start" }), 0);
}

function shell() {
  document.body.innerHTML = "";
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
  document.body.append(side, top, main, foot, tabbar, toasts);
  document.documentElement.lang = LX("ru", "kk", "tr");
  document.title = LX("Iqra — учимся читать Коран с нуля", "Iqra — Құранды нөлден оқып үйрену", "Iqra — Kur'an okumayı sıfırdan öğreniyoruz");
  renderTopStats(); renderAvatar(); lpRender(); syncNewBadges(); tbPill.init(tabbar);
}
// шапка на телефоне и планшете: на внутренних страницах вместо логотипа — кнопка «назад» и название страницы
function syncTopBack(view) {
  const top = $(".top"); if (!top) return;
  const bh = view.querySelector(".bhead"), back = bh && bh.querySelector(".back"), t = bh && bh.querySelector("h1");
  top.classList.toggle("has-back", !!back);
  if (!back) return;
  const tb = top.querySelector(".top-back");
  tb.href = back.getAttribute("href") || "#/";
  tb.onclick = e => { e.preventDefault(); back.click(); };
  top.querySelector(".top-title").textContent = t ? t.textContent : "";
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
async function rerender() { const y = window.scrollY; shell(); await route(); window.scrollTo(0, y); }
function setLang(l) { if (S.lang === l) return Promise.resolve(); S.lang = l; S.langManual = true; save(); document.documentElement.lang = l; return rerender(); }
// тема меняется без перерисовки страницы — только цвета и значок переключателя
function setTheme(th) {
  S.theme = th; save(); applyTheme();
  $$(".side-f .iconbtn[data-theme-btn]").forEach(b => b.innerHTML = icon(isDark() ? "sun" : "moon"));
  $$("[data-theme-opt]").forEach(b => b.setAttribute("aria-pressed", String((S.theme || "light") === b.dataset.themeOpt)));
}
function toggleTheme() { setTheme(isDark() ? "light" : "dark"); }
function markNav(k) { $$("[data-k]").forEach(a => { if (a.dataset.k === k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); tbPill.sync(true); }
/* Стеклянная «капля» под активной вкладкой: перетекает между вкладками, растёт при нажатии, ведётся пальцем */
const tbPill = (() => {
  const MQ = matchMedia("(max-width:899px) and (min-height:501px)");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  let bar, pill, cur = null, drag = null, anim = null;
  const tabs = () => bar ? [...bar.querySelectorAll("a[data-k]")] : [];
  const geo = a => ({ x: a.offsetLeft, w: a.offsetWidth });
  const place = (x, w) => { pill.style.transform = `translateX(${x}px)`; pill.style.width = w + "px"; };
  function sync(animate) {
    if (!bar || drag) return;
    const on = MQ.matches; bar.classList.toggle("has-pill", on);
    if (!on) return;
    const a = bar.querySelector('a[data-k][aria-current="page"]');
    if (!a) { pill.style.opacity = "0"; cur = null; return; }
    const to = geo(a); pill.style.opacity = "1";
    if (anim) { anim.cancel(); anim = null; }
    if (animate && cur && cur.x !== to.x && !RM.matches) {
      const L = Math.min(cur.x, to.x), R = Math.max(cur.x + cur.w, to.x + to.w);
      anim = pill.animate([
        { transform: `translateX(${cur.x}px)`, width: cur.w + "px" },
        { transform: `translateX(${L}px)`, width: (R - L) + "px", offset: .45 },
        { transform: `translateX(${to.x}px)`, width: to.w + "px" }
      ], { duration: 420, easing: "cubic-bezier(.3,.7,.2,1.08)" });
      anim.onfinish = () => { anim = null; };
    }
    place(to.x, to.w); cur = to;
  }
  function nearest(clientX) {
    const r = bar.getBoundingClientRect(), x = clientX - r.left;
    let best = null, bd = 1e9;
    for (const a of tabs()) { const g = geo(a), d = Math.abs(g.x + g.w / 2 - x); if (d < bd) { bd = d; best = a; } }
    return best;
  }
  function follow(clientX) {
    const r = bar.getBoundingClientRect(), t = tabs(), w = cur ? cur.w : t[0].offsetWidth;
    const min = t[0].offsetLeft, max = t[t.length - 1].offsetLeft;
    const x = Math.max(min - 8, Math.min(max + 8, clientX - r.left - w / 2));
    place(x, w); cur = { x, w };
    const n = nearest(clientX); t.forEach(a => a.classList.toggle("tb-hover", a === n));
  }
  function init(nav) {
    bar = nav; pill = h("i", { class: "tb-pill", "aria-hidden": "true" }); bar.prepend(pill);
    tabs().forEach(a => a.setAttribute("draggable", "false"));
    bar.addEventListener("dragstart", e => e.preventDefault());
    bar.addEventListener("pointerdown", e => {
      if (!MQ.matches || e.button > 0 || !e.target.closest("a[data-k]")) return;
      if (anim) { anim.cancel(); anim = null; }
      drag = { x0: e.clientX, moved: false, id: e.pointerId };
      pill.style.transition = "transform .3s cubic-bezier(.3,.7,.2,1.1), width .3s";
      bar.classList.add("tb-press"); follow(e.clientX);
      try { bar.setPointerCapture(e.pointerId); } catch {}
    });
    bar.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.abs(e.clientX - drag.x0) > 6) { drag.moved = true; pill.style.transition = "transform .12s ease-out, width .12s"; }
      follow(e.clientX);
    });
    const end = (e, cancel) => {
      if (!drag || e.pointerId !== drag.id) return;
      const target = cancel ? null : nearest(e.clientX);
      drag = null; bar.classList.remove("tb-press"); tabs().forEach(a => a.classList.remove("tb-hover"));
      if (target) {
        const g = geo(target); pill.style.transition = "transform .32s cubic-bezier(.3,.7,.2,1.12), width .32s"; place(g.x, g.w); cur = g;
        setTimeout(() => { pill.style.transition = ""; }, 340);
        bar.dataset.tbNav = "1";
        if (target.getAttribute("aria-current") === "page") { window.scrollTo({ top: 0, behavior: "smooth" }); }
        else location.hash = target.getAttribute("href").replace(/^#?/, "#");
      } else sync(false);
    };
    bar.addEventListener("pointerup", e => end(e, false));
    bar.addEventListener("pointercancel", e => end(e, true));
    /* клик пальцем уже обработан выше; клавиатура (detail 0) работает как обычно */
    bar.addEventListener("click", e => { if (bar.dataset.tbNav && e.detail > 0 && e.target.closest("a[data-k]")) { e.preventDefault(); } delete bar.dataset.tbNav; }, true);
    MQ.addEventListener("change", () => { cur = null; sync(false); });
    addEventListener("resize", () => { cur = null; sync(false); });
    requestAnimationFrame(() => sync(false));
  }
  return { init, sync };
})();
const subTabs = (items, cur) => h("nav", { class: "subtabs" }, items.map(([href, label, k]) => h("a", { href, "aria-current": k === cur ? "page" : null }, label)));
const learnTabs = cur => subTabs([["#/course", LX("Уроки", "Сабақтар", "Dersler"), "course"], ["#/practice", LX("Повторить", "Қайталау", "Tekrar"), "practice"], ["#/ref", LX("Буквы и правила", "Әріптер мен ережелер", "Harfler ve kurallar"), "ref"]], cur);
const quranTabs = cur => {
  const nav = subTabs([["#/suras", LX("Читать", "Оқу", "Oku"), "suras"], ["#/listen", LX("Слушать", "Тыңдау", "Dinle"), "listen"], ["#/suras/hifz", LX("Учить наизусть", "Жаттау", "Ezberle"), "hifz"], ["#/bookmarks", LX("Мои аяты", "Аяттарым", "Ayetlerim"), "bm"]], cur);
  nav.classList.add("quran-tabs");
  nav.setAttribute("aria-label", LX("Разделы Корана", "Құран бөлімдері", "Kur’an bölümleri"));
  return nav;
};
const pageHead = (title, sub, extra) => h("header", { class: "phead" }, h("h1", {}, title), sub ? h("p", { class: "muted" }, sub) : null, extra || null);
const backHead = (href, title, sub, extra, exitSection) => {
  const origin = routeOrigin();
  const from = exitSection && origin?.startsWith("#/" + exitSection) ? null : origin;
  const back = h("a", { class: "iconbtn back", href: from || href, "aria-label": T("prev"), html: icon("back"), onclick: e => {
    if (from && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && (!e.button || e.button === 0)) { e.preventDefault(); history.back(); }
  } });
  return h("header", { class: "bhead" }, back, h("div", { class: "bh-t" }, h("h1", {}, title), sub ? h("p", { class: "muted small" }, sub) : null), extra || null);
};
const fmtN = n => Number(n || 0).toLocaleString(LX("ru-RU", "kk-KZ", "tr-TR"));

/* ───── всплывающее напоминание о правиле таджвида ───── */
let RTIP = null;
async function ruleTip(k, at) {
  if (RTIP) { const same = RTIP.k === k; RTIP.el.remove(); RTIP = null; if (same) return; }
  const c = CORE.rules[k]; let r = null; try { r = (await loadTJ()).rules[k]; } catch (e) {}
  if (!at.isConnected) return;
  const el = h("div", { class: "rtip", role: "dialog", style: `--rc:${RC(k)}` },
    h("div", { class: "rtip-h" }, h("i"), h("b", {}, L(c.name)), h("button", { class: "rtip-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("x"), onclick: () => close() })),
    h("p", {}, L(c.short)), r && r.simple ? mdEl(r.simple, "md rtip-d") : null,
    r && r.letters ? h("div", { class: "rtip-l", lang: "ar" }, r.letters.split(" ").map(x => h("span", {}, x))) : null,
    h("a", { href: `#/ref/rule/${k}` }, LX("Правило подробно →", "Ереже толығырақ →", "Kural ayrıntılı →")));
  document.body.append(el);
  const b = at.getBoundingClientRect(), W = document.documentElement.clientWidth, w = Math.min(320, W - 24);
  el.style.width = w + "px"; el.style.left = Math.max(12, Math.min(W - w - 12, b.left + b.width / 2 - w / 2)) + "px";
  const below = b.bottom + 8 + el.offsetHeight < innerHeight - 90;
  el.style.top = (below ? b.bottom + 8 : Math.max(8, b.top - 8 - el.offsetHeight)) + window.scrollY + "px";
  requestAnimationFrame(() => el.classList.add("in"));
  const close = () => { el.remove(); RTIP = null; document.removeEventListener("pointerdown", out, true); };
  const out = e => { if (!el.contains(e.target) && e.target !== at) close(); };
  setTimeout(() => document.addEventListener("pointerdown", out, true), 0);
  RTIP = { k, el };
}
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
  return { back, reopenMore: back && !!leaving?.more && leaving.from === hash && leaving.id !== ROUTE_ENTRY.id, y: back ? SCROLLS[ROUTE_ENTRY.id] : null };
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
   Экран (и любая перерисовка внутри экрана) показывается только тогда, когда его картинки уже загружены и расшифрованы:
   <img>, картинки в SVG, фоны и рамки из CSS (background-image, border-image, mask) у элементов и их ::before/::after.
   Пока новый экран готовится невидимым, на месте остаётся старый — пустого шага нет. Расшифрованные картинки держим
   в PICMEM, чтобы браузер не выбросил их из памяти. Ждём не дольше cap: при очень медленной сети экран всё же откроется. */
const PICMEM = new Map();
const picDecode = u => { let im = PICMEM.get(u); if (!im) { im = new Image(); im.src = u; PICMEM.set(u, im); } return im.decode().catch(() => {}); };
function cssPicURLs(root, limit = 2500) {
  const out = new Set(), els = [root, ...root.querySelectorAll("*")].slice(0, limit);
  for (const el of els) for (const ps of [null, "::before", "::after"]) {
    const cs = getComputedStyle(el, ps);
    if (ps && (cs.content === "none" || cs.content === "normal")) continue;
    for (const v of [cs.backgroundImage, cs.borderImageSource, cs.maskImage || cs.webkitMaskImage, cs.listStyleImage])
      if (v && v !== "none") for (const m of v.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!m[1].startsWith("data:")) out.add(m[1]);
  }
  return out;
}
function picsReady(root, cap = 1200) {
  if (!root || !root.querySelectorAll) return Promise.resolve();
  const jobs = [];
  root.querySelectorAll("img").forEach(im => { if (im.loading === "lazy" && im.src.startsWith(location.origin)) im.loading = "eager"; jobs.push(im.decode().catch(() => {})); });
  root.querySelectorAll("image").forEach(im => { const u = im.href && im.href.baseVal; if (u) jobs.push(picDecode(new URL(u, location.href).href)); });
  for (const u of cssPicURLs(root)) jobs.push(picDecode(u));
  if (!jobs.length) return Promise.resolve();
  return Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, cap))]);
}
// заменить содержимое target на nodes, когда их картинки готовы: собираем во временном невидимом двойнике target
// (те же классы и место в разметке — значит, те же стили), ждём картинки, потом переносим одним движением
async function swapIn(target, ...nodes) {
  const kids = nodes.flat().filter(c => c != null && c !== false);
  // экран ещё собирается (не на странице) — его картинки дождётся сам переход между экранами
  if (!target.isConnected || target.closest("main.v-next")) { target.replaceChildren(...kids); return; }
  const hold = target.cloneNode(false); hold.removeAttribute("id"); hold.classList.add("pic-hold"); hold.setAttribute("aria-hidden", "true");
  hold.style.width = target.getBoundingClientRect().width + "px";
  hold.append(...kids); target.after(hold);
  await picsReady(hold, 900);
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
async function route() {
  const nav = rememberRouteOrigin();
  const seq = ++ROUTE_SEQ;
  ROUTE_CLEANUPS.splice(0).forEach(cleanup => cleanup());
  document.querySelectorAll(".wbw-tip").forEach(el => el.remove());
  if (ASK_DISMISS) ASK_DISMISS();
  if (RTIP) { RTIP.el.remove(); RTIP = null; }
  stopAudio(); onListenChange = null;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const previous = $("#view"), view = previous.cloneNode(false), box = previous.getBoundingClientRect();
  // новый экран собирается невидимым поверх того же места; старый виден, пока у нового не готовы картинки
  view.removeAttribute("style"); view.classList.remove("v-next", "v-old", ...[...view.classList].filter(c => c.startsWith("kn-"))); // kn-… — оформление пробы «Корана», на другой экран не переходит
  previous.removeAttribute("id"); previous.classList.add("v-old");
  view.classList.add("v-next"); view.inert = true;
  view.style.left = box.left + "px"; view.style.width = box.width + "px";
  previous.after(view);
  try {
  const parts = (location.hash.replace(/^#\/?/, "").split("#")[0].split("?")[0] || "").split("/").map(decodeURIComponent); // «#/course#m1» → course
  const [p0, p1, p2] = parts;
  view.innerHTML = "";
  document.body.dataset.page = p0 || "home";
  window.scrollTo(0, 0);
    if (!p0) { markNav("today"); await pageHome(view); }
    else if (p0 === "course") { markNav("learn"); pageCourse(view); }
    else if (p0 === "lesson") { markNav("learn"); await pageLesson(view, +p1, p2); }
    else if (p0 === "ref") { markNav("learn"); await pageRef(view, p1, p2); }
    else if (p0 === "suras") { markNav("suras"); KN ? pageKoran(view, p1) : pageSuras(view, p1); }
    else if (p0 === "sura") { markNav("suras"); await pageSura(view, +p1, p2 === "hifz", /^\d+$/.test(p2 || "") ? +p2 : 0); }
    else if (p0 === "listen") { markNav("suras"); KN ? pageKoran(view, "listen") : pageReaders(view); }
    else if (p0 === "reader") { markNav("suras"); pageReader(view, p1); }
    else if (p0 === "namaz") { markNav("namaz"); await pageNamaz(view, p1); namazWarm(); }
    else if (p0 === "tasbih") { location.replace("#/zikr"); return; }
    else if (p0 === "zikr") { markNav("namaz"); await pageZikr(view, p1, p2); }
    else if (p0 === "bookmarks") { markNav("suras"); await pageBookmarks(view); if (KN) knBack(view); }
    else if (p0 === "exam") { markNav("learn"); pageExam(view, +p1); }
    else if (p0 === "mistakes") { markNav("learn"); await pageMistakes(view, p1, p2); }
    else if (p0 === "review") { markNav("learn"); await pageReview(view); }
    else if (p0 === "placement") { markNav("learn"); pagePlacement(view); }
    else if (p0 === "practice") { markNav("learn"); p1 ? pageTrainer(view, p1) : pagePractice(view); }
    else if (p0 === "about") { markNav(""); pageAbout(view); }
    else if (p0 === "privacy") { markNav(""); pagePrivacy(view); }
    else if (p0 === "consent") { markNav(""); pageConsent(view); }
    else if (p0 === "faq") { markNav(""); pageFAQ(view); }
    else if (p0 === "sources") { markNav(""); pageSources(view, p1); }
    else if (p0 === "me") { markNav("me"); pageMe(view); }
    else if (p0 === "calendar") { markNav(""); await pageCalendar(view, p1, p2); }
    else if (p0 === "names") { markNav(""); await pageNames(view); }
    else if (p0 === "quiz") { markNav(""); await pageQuiz(view, p1); }
    else notFound(view);
  } catch (e) { console.error(e); notFound(view); }
  if (seq === ROUTE_SEQ) await picsReady(view);
  if (seq !== ROUTE_SEQ) return; // пока ждали, открыли другой экран: он сам уберёт этот
  document.querySelectorAll("main.v-old").forEach(el => el.remove());
  view.classList.remove("v-next"); view.removeAttribute("style"); view.inert = false;
  view.classList.remove("vin"); void view.offsetWidth; view.classList.add("vin");
  if (nav.y > 0) requestAnimationFrame(() => { if (seq === ROUTE_SEQ) window.scrollTo(0, nav.y); });
  if (seq === ROUTE_SEQ && nav.reopenMore) openMore(true);
  if (seq === ROUTE_SEQ) { view.focus({ preventScroll: true }); syncTopBack(view); setTimeout(() => { if (seq === ROUTE_SEQ) maybeInstallStrip(); }, 1200); }
}
function notFound(v) { v.append(h("div", { class: "loading" }, h("div", { class: "stack", style: "justify-items:center" }, h("h2", {}, T("notFound")), h("a", { class: "btn", href: "#/" }, T("toHome"))))); }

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
function ayahOfDay() {
  const ru = S.lang === "ru";
  const [as, aa] = ayahDayRef();
  const su = suraBy(as);
  const box = h("section", { class: "aod", "aria-label": LX("Аят дня", "Күн аяты", "Günün ayeti") });
  const play = h("button", { class: "aod-play", type: "button", "aria-label": T("play"), html: icon("play") });
  play.onclick = () => playURL(ayahURL(as, aa), box);
  box.append(h("div", { class: "aod-h", html: `${icon("star")}<b>${esc(LX("Аят дня", "Күн аяты", "Günün ayeti"))}</b>` }, play));
  const arEl = h("div", { class: "aod-ar", lang: "ar" }, "…"), tlEl = h("p", { class: "aod-tl" });
  box.append(arEl, tlEl, h("a", { class: "aod-src", href: `#/sura/${as}/${aa}` }, `${LX("Сура", "Сүре", "Sure")} ${L(su.name)} · ${LX("аят", "аят", "ayet")} ${aa}`));
  // текст 100 аятов дня лежит в маленьком файле data/aod.json — не качаем ради одного аята всю суру (до 400 КБ)
  const showAr = t => { arEl.innerHTML = esc(t) + " " + ayahMark(aa); };
  loadAOD().then(m => { const t = m[as + ":" + aa]; if (!t) throw 0; showAr(t); })
    .catch(() => loadSura(as).then(d => showAr(d.ayat[aa - 1].sp.map(x => x[0]).join(""))))
    .catch(() => { arEl.textContent = ""; });
  loadTl(as).then(t => { tlEl.textContent = t[aa - 1] || ""; }).catch(() => {});
  return box;
}
function nextPrayerTile() {
  const ru = S.lang === "ru";
  const a = h("a", { class: "tile", href: "#/namaz/times", html: `<span class="t-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><b>${esc(LX("Время намазов", "Намаз уақыты", "Namaz vakitleri"))}</b><small>${esc(S.city ? S.city.title : (LX("Выберите город", "Қаланы таңдаңыз", "Şehir seçin")))}</small>` });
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
// «Повторить сегодня»: карточки повторения и ошибки
function reviewInfo() {
  const due = rvDue().length, miss = mistakeEntries(S).length;
  if (miss) return { href: "#/mistakes", n: miss, text: LX(`${miss} ${plRu(miss, "задание", "задания", "заданий")} с ошибками`, `Қатемен ${miss} тапсырма`, `${miss} hatalı alıştırma`) };
  if (due) return { href: "#/review", n: due, text: LX(`${due} ${plRu(due, "карточка", "карточки", "карточек")} · ${Math.max(1, Math.round(due / 2))} мин`, `${due} карточка · ${Math.max(1, Math.round(due / 2))} мин`, `${due} kart · ${Math.max(1, Math.round(due / 2))} dk`) };
  return null;
}
function reviewCard(r) {
  return h("a", { class: "home-review", href: r.href }, h("span", { class: "hr-ic", "aria-hidden": "true", html: icon("check") }),
    h("span", { class: "hr-t" }, h("b", {}, LX("Повторить сегодня", "Бүгін қайталау", "Bugün tekrar et")), h("small", {}, r.text)), h("span", { class: "hr-go", "aria-hidden": "true", html: icon("chev") }));
}
function homeQuick() {
  const ls = S.last && suraBy(S.last.s);
  const zt = S.tsb && S.tsb.day === today() ? Object.values(S.tsb.d || {}).reduce((a, b) => a + (+b || 0), 0) : 0;
  const due = rvDue().length + mistakeEntries(S).length;
  const HQ_PIC = { stand: "ic-koran", mat: "ic-namaz", beads: "ic-zikr", target: "ic-praktika" };
  const tile = (href, ic, t, sub, cls = "") => h("a", { class: "hq " + cls, href }, h("span", { class: "hq-ic has-pic", "aria-hidden": "true", html: pic(HQ_PIC[ic], ic) }), h("span", { class: "hq-t" }, h("b", {}, t), h("small", {}, sub)));
  const nz = tile("#/namaz", "mat", T("namaz"), LX("Как совершать", "Қалай оқылады", "Nasıl kılınır"), "hq-namaz");
  if (S.city) nextPrayer(S.city).then(n => { nz.querySelector("small").textContent = `${ptName(n.k)} ${n.at}`; }).catch(() => {});
  return h("nav", { class: "home-quick", "aria-label": T("menu") },
    tile("#/suras", "stand", LX("Коран", "Құран", "Kur'an"), ls ? `${L(ls.name)}, ${S.last.a}` : LX("114 сур", "114 сүре", "114 sure")),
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
async function pageHome(v) {
  const d = homeLearningState(), lesson = COURSE.lessons[d.n - 1], rev = reviewInfo();
  v.append(h("header", { class: "home-head" }, h("span", { class: "atelier-kicker" }, "IQRA · " + LX("учиться каждый день", "күн сайын үйрену", "her gün öğren")),
    h("h1", {}, LX("Ассаляму алейкум", "Ассаламу ғалейкум", "Esselâmü aleyküm"))));
  const glyph = h("span", { class: "lesson-glyph", lang: "ar", "aria-hidden": "true" });
  paintGlyph(glyph, heroGlyph(lesson));
  const start = h("a", { class: "hh-start", href: d.allDone ? "#/practice" : `#/lesson/${d.n}`, html: icon("play") + esc(d.allDone ? LX("Повторить", "Қайталау", "Tekrar et") : d.started ? LX("Продолжить", "Жалғастыру", "Devam et") : LX("Начать учиться", "Үйренуді бастау", "Öğrenmeye başla")) });
  const hero = h("section", { class: "home-hero" },
    h("div", { class: "hh-copy" },
      h("span", { class: "hh-eyebrow" }, d.allDone ? LX("Курс пройден", "Курс аяқталды", "Kurs tamamlandı") : (d.started ? LX("Продолжить", "Жалғастыру", "Devam") : LX("Первый шаг", "Алғашқы қадам", "İlk adım")) + " · " + LX(`урок ${d.n} из ${d.total}`, `${d.n}/${d.total} сабақ`, `ders ${d.n} / ${d.total}`)),
      d.allDone ? h("h2", {}, LX("Сохраним навык чтения", "Оқу дағдысын сақтайық", "Okuma becerini koru")) : lessonTitleEl("h2", L(lesson.title)),
      h("p", {}, d.allDone ? LX("Повторяйте знакомые буквы, слова и правила.", "Таныс әріптерді, сөздер мен ережелерді қайталаңыз.", "Bildiğiniz harfleri, kelimeleri ve kuralları tekrarlayın.") : LX("Посмотрите объяснение, послушайте и повторите сами.", "Түсіндірмені қараңыз, тыңдаңыз және өзіңіз қайталаңыз.", "Açıklamaya bakın, dinleyin ve kendiniz tekrarlayın.")),
      h("span", { class: "hero-bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.max(2, d.percent)}%` })),
      h("div", { class: "hero-actions" }, start, rev ? h("a", { class: "hero-rev", href: rev.href, html: icon("check") + esc(LX(`Повторить · ${rev.n}`, `Қайталау · ${rev.n}`, `Tekrar · ${rev.n}`)) }) : null)),
    glyph);
  // слева — учёба, справа — «сегодня»; на телефоне колонки раскрываются в один поток
  v.append(h("div", { class: "home-grid" + (rev ? "" : " no-review") },
    h("div", { class: "hg-l" }, h("div", { class: "hg-hero" }, hero), rev ? h("div", { class: "hg-rev" }, reviewCard(rev)) : null, h("div", { class: "hg-quick" }, homeQuick()), h("div", { class: "hg-path" }, homePath(d))),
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
  const add = (url, ar, label) => { if (url && !seen.has(url)) { seen.add(url); samples.push({ url, ar, label }); } };
  const word = w => { if (w?.loc) add(wordURL(w.loc), w.w, L(w.tr) || w.loc); };
  const ayah = (s, a) => {
    const ay = SURA_D[s]?.ayat[a - 1];
    if (ay) add(ayahURL(s, a), ay.sp.map(x => x[0]).join(""), `${L(suraBy(s).name)} · ${T("ayahN")} ${a}`);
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
      add(ayahURL(s, a), it.sp.map(x => x[0]).join(""), `${L(suraBy(s).name)} ${it.src}`);
    }
  }
  return samples.slice(0, 4);
}
function lessonListening(samples, lessonWrap) {
  let selected = 0, request = 0, playing = false;
  const panel = h("div", { class: "lesson-listening" });
  const text = h("p", { class: "lesson-audio-ar ar", lang: "ar" }, samples[0].ar);
  const label = h("p", { class: "muted small" }, samples[0].label);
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
      text.textContent = sample.ar; label.textContent = sample.label;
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
    window.scrollTo({ top: Math.max(0, window.scrollY + el.getBoundingClientRect().top - inset - progress.offsetHeight - 18), behavior: "instant" });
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
    position.textContent = LX(`Шаг ${i + 1} из ${steps.length} · ${labels[steps[i].id]}`, `${steps.length} қадамның ${i + 1}-і · ${labels[steps[i].id]}`, `${steps.length} adımdan ${i + 1}. adım · ${labels[steps[i].id]}`);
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
  const names = Lt.ar === "ء" ? HAMZA_N.map(x => L({ kk: x[0], ru: x[1], tr: x[2] })) : S.lang === "ru" ? UI.forms4ru : S.lang === "tr" ? UI.formsTr : UI.forms4;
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
  const A = lang === "tr"
    ? { nose: "burun boşluğu", conch: "burun kemikçikleri", hard: "sert damak", soft: "yumuşak damak", uvula: "küçük dil", tongue: "dil",
        alv: "diş eti", teeth: "kesici dişler", lips: "dudaklar", phar: "yutak", epi: "gırtlak kapağı", lar: "gırtlak", folds: "ses telleri",
        trach: "soluk borusu", eso: "yemek borusu", zoom: "büyütülmüş" }
    : lang === "ru"
    ? { nose: "носовая полость", conch: "носовые раковины", hard: "твёрдое нёбо", soft: "мягкое нёбо", uvula: "язычок", tongue: "язык",
        alv: "альвеолы", teeth: "резцы", lips: "губы", phar: "глотка", epi: "надгортанник", lar: "гортань", folds: "голосовые связки",
        trach: "трахея", eso: "пищевод", zoom: "увеличено" }
    : { nose: "мұрын қуысы", conch: "мұрын қалқандары", hard: "қатты таңдай", soft: "жұмсақ таңдай", uvula: "тілшік", tongue: "тіл",
        alv: "қызыл иек", teeth: "күрек тістер", lips: "ерін", phar: "жұтқыншақ", epi: "көмей қақпағы", lar: "көмей", folds: "дауыс желбезектері",
        trach: "кеңірдек", eso: "өңеш", zoom: "үлкейтілген" };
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
    document.body.append(bg); close.focus();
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
      h("p", { class: "muted" }, LX("Ошибки из уроков, проверок и тренажёров сохраняются автоматически с этого обновления. Старые ответы восстановить нельзя.", "Осы жаңартудан бастап сабақтардағы, тексерулердегі және жаттығулардағы қателер автоматты сақталады. Бұрынғы жауаптар қалпына келмейді.", "Bu güncellemeden itibaren ders, test ve alıştırma hataları otomatik kaydedilir. Eski yanıtlar geri getirilemez.")),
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
    box.append(h("div", { class: "tprog" }, h("span", {}, LX(`Задание ${i + 1} из ${items.length}`, `${items.length} тапсырманың ${i + 1}-і`, `${items.length} alıştırmadan ${i + 1}.`)), h("a", { href: "#/mistakes" }, LX("Завершить", "Аяқтау", "Bitir"))),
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
    if (q.promptHTML) el.querySelector(".q").after(h("div", { class: "prompt", html: q.promptHTML }));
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
    if (b.prompt) el.append(h("div", { class: "prompt" }, b.prompt));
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
    const g = h("div", { class: "tapgrid", style: `grid-template-columns:repeat(${Math.min(b.cols || 8, 8)},1fr)` });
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
    const btns = [];
    const reset = () => { built = []; slots.textContent = ""; btns.forEach(x => x.disabled = false); };
    order.forEach(([p, i]) => {
      const bt = h("button", { type: "button" }, p);
      bt.onclick = () => {
        if (settled) return; bt.disabled = true; built.push(i); slots.append(h("span", {}, p));
        if (built.length === b.pieces.length) {
          const ok = built.every((v, k) => b.pieces[v] === b.pieces[k]);
          if (ok) { slots.textContent = b.answer; pin(slots); fb.className = "fb ok"; fb.textContent = T("right"); pieces.hidden = true; done(); }
          else { wrong(); fb.className = "fb bad"; fb.textContent = T("wrongTry"); if (!opts.single) routeDelay(reset, 700); if (opts.single) fail(); }
        }
      };
      btns.push(bt); pieces.append(bt);
    });
    box.append(slots, pieces, h("div", { class: "row", style: "justify-content:center;margin-top:8px" }, h("button", { class: "btn ghost", style: "min-height:38px", onclick: reset }, T("reset"))));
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
      const clock = h("span", { class: "num t-clock" }, TEST_SEC + " с");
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
          left--; clock.textContent = left + " с"; clock.classList.toggle("low", left <= 10);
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
      h("p", { class: "muted small" }, LX(`Верно ${score} из ${total} · нужно ${passPct}%`, `${total}-нан ${score} дұрыс · ${passPct}% керек`, `${total} sorudan ${score} doğru · %${passPct} gerekli`)),
      h("p", {}, pass ? T("testPass") : T("testFail")),
      rows.length ? h("div", { class: "t-misses" }, h("b", {}, LX("Разбор ошибок", "Қателерді талдау", "Hata analizi")), rows) : null,
      again));
  };
  intro();
  return box;
}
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
const loadWbw = n => WBWC[n] || (WBWC[n] = fetchJSON(`data/wbw/${pad3(n)}.json`).catch(e => { delete WBWC[n]; throw e; }));
async function showGloss(sp, s, a, i, arText) {
  // тап по слову в режиме чтения: подсказка с переводом (если есть) и кнопкой «прослушать»; звук сам не включается
  document.querySelectorAll(".wbw-tip").forEach(x => x.remove());
  let d = null; try { d = await loadWbw(s); } catch (e) {}
  if (!sp.isConnected) return;
  document.querySelectorAll(".wbw-tip").forEach(x => x.remove());
  const g = d && d[a - 1] && d[a - 1][i];
  const gl = S.lang === "tr" ? (Array.isArray(g) ? g[2] : g) : null;
  const play = h("button", { class: "wbw-play", type: "button", html: icon("play") + `<span>${esc(LX("Прослушать", "Тыңдау", "Dinle"))}</span>` });
  play.onclick = e => { e.stopPropagation(); playURL(wordURL(`${s}:${a}:${i + 1}`), sp); };
  const tip = h("div", { class: "wbw-tip", role: "status" }, h("span", { class: "ar", lang: "ar" }, arText), gl ? h("b", {}, gl) : "", play);
  document.body.append(tip);
  const r = sp.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  tip.style.top = (r.bottom + window.scrollY + 6) + "px";
  const off = e => { if (!tip.contains(e.target) && e.target !== sp && !sp.contains(e.target)) { tip.remove(); document.removeEventListener("pointerdown", off, true); } };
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
  const ws = ayahWordsHTML(ay.sp);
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
      if (mode !== 0 || listen) playURL(wordURL(`${sura.n}:${ay.n}:${i + 1}`), sp);
      if (mode === 0 && S.lang === "tr") showGloss(sp, sura.n, ay.n, i, w.map(x => x[0]).join(""));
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
const norm = x => String(x).toLowerCase().replace(/ё/g, "е").replace(/[әғқңөұүһі]/g, c => ({ ә: "а", ғ: "г", қ: "к", ң: "н", ө: "о", ұ: "у", ү: "у", һ: "х", і: "и" }[c])).replace(/^(аль|ал|ан|ар|ас|аш|ат|ад|аз|әл)[-\s]/, "").replace(/[^a-zа-я0-9ء-ي]/g, "");
function suraFilter(listEl, q, mode, hrefOf) {
  const nq = norm(q);
  const items = CORE.suras.filter(s => {
    if (mode === "j30" && !(s.n === 1 || s.n >= 78)) return false;
    if (mode === "off" && !isOff(s.n)) return false;
    if (mode === "st" && !(S.hifz[s.n] && Object.keys(S.hifz[s.n]).length) && !(S.last && S.last.s === s.n)) return false;
    if (!nq) return true;
    return String(s.n) === q.trim() || norm(s.name.kk).includes(nq) || norm(s.name.ru).includes(nq) || norm(String(s.name.tr || "").normalize("NFD").replace(/[\u0300-\u036f']/g, "")).includes(norm(q.trim().normalize("NFD").replace(/[\u0300-\u036f']/g, ""))) || s.ar.includes(q.trim());
  });
  listEl.innerHTML = "";
  if (!items.length) listEl.append(h("p", { class: "muted" }, T("nothing")));
  items.forEach(s => listEl.append(suraItem(s, hrefOf ? hrefOf(s) : null)));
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
function pageSuras(v, mode) {
  if (mode === "hifz") return pageHifz(v);
  if (mode) return notFound(v);
  v.append(pageHead(T("suras"), LX("Выберите суру.", "Сүрені таңдаңыз.", "Bir sure seçin. Kelimenin anlamını görmek için üzerine dokunun."), quranTabs("suras")));
  const ls = S.last && suraBy(S.last.s);
  if (ls) v.append(h("a", { class: "next", style: "margin-bottom:16px", href: `#/sura/${ls.n}/${S.last.a}`, html: `${rosette(ls.n)}<div><small>${esc(T("contRead"))}</small><b>${esc(L(ls.name))} · ${S.last.a} ${esc(T("ayahN"))}</b></div><span class="go">${icon("arrow")}</span>` }));
  const g = h("div", { class: "slist" });
  v.append(suraSearch((q, m) => suraFilter(g, q, m)), g);
  suraFilter(g, "", "all");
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
  const loading = h("div", { class: "loading" }, "…"); v.append(loading);
  let d;
  try { d = await loadSura(n); } catch (e) { loading.textContent = T("audioErr"); return; }
  if (!v.isConnected) return;
  loading.remove();
  const wrap = h("div", { class: "read reader-view" });
  wrap.append(h("div", { class: "crumbs", html: `<a href="${hifz ? "#/suras/hifz" : "#/suras"}">${esc(T("suras"))}</a><span>·</span><span>${s.n}</span>` }),
    h("div", { class: "shead" },
      h("div", {}, h("h1", {}, L(s.name)), h("p", { class: "muted" }, `${ayatN(s.c)} · ${T(s.p === "m" ? "mecca" : "medina")}`, isOff(n) ? h("span", { class: "off-pill", html: icon("download") + esc(LX("офлайн", "офлайн", "çevrimdışı")) }) : null)),
      h("div", { class: "ar sname", lang: "ar" }, s.ar)));

  const savedPlace = S.last ? { ...S.last } : null;
  const transcriptKey = hifz ? "hifzTr" : "tr";
  const prefsKey = hifz ? "hifz" : "read", prefs = readingAudioPreferences(S.readingAudio?.[prefsKey], hifz);
  const firstUnmarked = d.ayat.find(a => !S.hifz[n]?.[a.n])?.n || 1;
  let idx = goto >= 1 && goto <= s.c ? goto - 1 : hifz ? firstUnmarked - 1 : savedPlace?.s === n ? savedPlace.a - 1 : 0;
  idx = Math.max(0, Math.min(s.c - 1, idx));
  let playing = false, rate = prefs.rate, rep = prefs.repeats, repeatMode = prefs.mode, hzLevel = 0, guideStep = 0, audioReady = true, selectionVersion = 0;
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
    stopAll(); hzLevel = level; draw(); list.classList.toggle("hide-transcript", hifz && level > 0);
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
  const placePlayBar = () => {
    if (!playBar.classList.contains("is-playing") || innerWidth < 900) { playBar.style.left = playBar.style.width = ""; return; }
    const r = wrap.getBoundingClientRect(), w = Math.min(560, r.width - 32);
    playBar.style.width = w + "px"; playBar.style.left = (r.left + r.width / 2 - w / 2) + "px";
  };
  addEventListener("resize", placePlayBar); onRouteLeave(() => removeEventListener("resize", placePlayBar));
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
    const target = suraBy(savedPlace.s);
    const caption = `${L(target.name)} · ${T("ayahN")} ${savedPlace.a}`;
    wrap.insertBefore(h("div", { class: "reading-resume" }, h("div", {}, h("b", {}, T("contRead")), h("small", {}, caption)),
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
    // во время чтения вслух панель парит внизу (стекло); на компьютере — по центру колонки с аятами
    playBar.classList.toggle("is-playing", playing); placePlayBar();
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
  const draw = () => {
    list.innerHTML = ""; cards.length = 0; playButtons.length = 0;
    d.ayat.forEach((a, i) => {
      const card = h("div", { class: "ay", id: "a" + a.n, "data-n": a.n, tabindex: "-1" });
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
      cards.push(card); list.append(card);
    });
  };
  draw();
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
    cards.forEach(c => io.observe(c));
    onRouteLeave(() => { clearTimeout(dwellT); io.disconnect(); });
  }

  const jumpTo = ayah => {
    const card = cards[ayah - 1]; if (!card) return;
    idx = ayah - 1; mark(ayah); card.classList.add("flash");
    routeDelay(() => {
      if (!card.isConnected) return;
      card.focus({ preventScroll: true });
      const inset = Number.parseFloat(getComputedStyle(playBar).top) || 0;
      window.scrollTo({ top: Math.max(0, window.scrollY + card.getBoundingClientRect().top - inset - playBar.offsetHeight - 18), behavior: "instant" });
    }, 0);
  };
  let lastPlayed = 0;
  const stopAll = (text = "") => {
    controller.cancel(); playing = false; stopAudio(); cards.forEach(card => card.classList.remove("cur"));
    playButtons.forEach((button, i) => { button.innerHTML = icon("play"); button.setAttribute("aria-label", LX(`Слушать аят ${i + 1}`, `${i + 1}-аятты тыңдау`, `${i + 1}. ayeti dinle`)); });
    syncPlayer(); if (text) audioStatus.textContent = text;
  };
  const controller = readingPlaybackController({
    play: ayah => playURL(ayahURL(n, ayah), null, rate),
    onItem: ({ ayah, repeat }) => {
      idx = ayah - 1; mark(ayah); cards.forEach(card => card.classList.remove("cur")); cards[idx].classList.add("cur");
      playButtons.forEach((button, i) => { button.innerHTML = icon(i === idx ? "x" : "play"); button.setAttribute("aria-label", i === idx ? LX("Остановить аят", "Аятты тоқтату", "Ayeti durdur") : LX(`Слушать аят ${i + 1}`, `${i + 1}-аятты тыңдау`, `${i + 1}. ayeti dinle`)); });
      audioStatus.textContent = LX(`Аят ${ayah} из ${s.c} · ${repeatMode === "range" ? "круг" : "повтор"} ${repeat} / ${rep}`, `${s.c} аяттың ${ayah}-і · қайталау ${repeat} / ${rep}`, `${s.c} ayetten ${ayah}. ayet · tekrar ${repeat} / ${rep}`);
      if (lastPlayed !== ayah) cards[idx].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
    stopAll(); playing = true; lastPlayed = 0; syncPlayer(); controller.start(queue);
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
  if (goto && cards[goto - 1]) routeDelay(() => jumpTo(goto), 60);
}

/* ═════════════ «Коран», скрытая проба ═════════════
   Новый раздел видит только тот, кто открыл ссылку «?koran=new»; «?koran=old» или «Вернуть прежний» возвращают прежний.
   Расположение выбрано: страница с вкладками, сура открывает окно с тремя действиями. Сверху временный переключатель оформлений:
   1 — тихое (тонкие линии, свет за именем суры), 2 — картинки (у каждой вкладки своя и свой оттенок), 3 — страница мусхафа (рамка, медальоны).
   Отметки лежат отдельно от прогресса и в облако не уходят. Прежние экраны не изменены: выбор делает route(). */
const KN_KEY = "iqra.koran-proba", KN_VAR = "iqra.koran-oform";
const knClear = () => { try { [KN_KEY, KN_VAR, "iqra.koran-vid", "iqra.koran-variant", "iqra.koran-stroka"].forEach(k => localStorage.removeItem(k)); } catch (e) {} };
let KN = (() => {
  let on = false, q = null; try { on = localStorage.getItem(KN_KEY) === "1"; } catch (e) {}
  try { q = new URLSearchParams(location.search).get("koran"); } catch (e) {}
  if (q !== "new" && q !== "old") return on;
  on = q === "new"; if (on) { try { localStorage.setItem(KN_KEY, "1"); } catch (e) {} } else knClear();
  try { const u = new URL(location.href); u.searchParams.delete("koran"); history.replaceState(history.state, "", u.pathname + u.search + (u.hash || "#/suras")); } catch (e) {}
  return on;
})();
const knGet = (k, ok, def) => { let x = null; try { x = localStorage.getItem(k); } catch (e) {} return ok.includes(x) ? x : def; };
const knSet = (k, x) => { try { localStorage.setItem(k, x); } catch (e) {} };
const knVar = () => knGet(KN_VAR, ["1", "2", "3"], "1");
const knLook = tab => `kn-v${knVar()} kn-t-${tab}`; // классы оформления и вкладки: на странице и на окне
const knName = r => L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] });
const knW = t => String(t).split(" ").map(w => `<span class="kn-nw">${esc(w)}</span>`).join(" "); // «аль-Афаси» не рвётся на дефисе
const knLoaded = () => LP && LP.a.src, knLive = () => knLoaded() && !LP.a.paused;
const knMarks = n => Object.values(S.hifz[n] || {}).filter(Boolean).length;
const knRing = () => `<svg class="kn-ring" viewBox="0 0 100 100" aria-hidden="true">${knVar() === "3" ? `<path d="${KN_ROZ}" pathLength="302"/>` : '<circle cx="50" cy="50" r="48"/>'}</svg>`;
const knT = { read: () => LX("Читать", "Оқу", "Oku"), listen: () => LX("Слушать", "Тыңдау", "Dinle"), learn: () => LX("Учить наизусть", "Жаттау", "Ezberle"), mine: () => LX("Мои аяты", "Аяттарым", "Ayetlerim") };
// значки вкладок для оформлений 1 и 3
const KN_IC = {
  read: '<path d="M12 6.500C9.500 4.700 6.500 4.300 3 5v13.500c3.500-.7 6.500-.3 9 1.500 2.500-1.800 5.500-2.200 9-1.500V5c-3.500-.7-6.500-.3-9 1.500zM12 6.500V20"/>',
  listen: '<path d="M4 15v-2.500a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4" height="6.500" rx="2"/><rect x="17" y="14" width="4" height="6.500" rx="2"/>',
  learn: '<path d="M10 3h4v3h-4zM6 6h12v10.500c0 2.500-3 3-6 4.700-3-1.700-6-2.200-6-4.700zM9 10h6M9 13.500h6"/>',
  mine: '<path d="M7 3.500h10a1 1 0 0 1 1 1V21l-6-4.500L6 21V4.500a1 1 0 0 1 1-1z"/>' };
const knLineIc = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KN_IC[k]}</svg>`;
// сцены оформления 2: эскизы до готовых картинок; у каждой копии свои id градиентов, иначе скрытая копия погасит видимую
const KN_SCENE = {
  read: ['0 0 700 600', '<defs><linearGradient id="kbA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2c3c"/><stop offset="0.55" stop-color="#1c5a63"/><stop offset="0.82" stop-color="#c98f52"/><stop offset="1" stop-color="#f0c889"/></linearGradient><linearGradient id="kbB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f4a3b"/><stop offset="1" stop-color="#0a2e25"/></linearGradient><linearGradient id="kbC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b877"/><stop offset="1" stop-color="#8a5a2b"/></linearGradient><radialGradient id="kbD" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe6b0" stop-opacity="0.55"/><stop offset="1" stop-color="#ffe6b0" stop-opacity="0"/></radialGradient><linearGradient id="kbE" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3cf94" stop-opacity="0.34"/><stop offset="1" stop-color="#f3cf94" stop-opacity="0"/></linearGradient><clipPath id="kbF"><path d="M453 470V236C453 172.1 512.7 94.4 556 63.5C599.3 94.4 659 172.1 659 236V470z"/></clipPath><linearGradient id="kbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e4d9bf"/></linearGradient></defs><rect width="800" height="600" fill="url(#kbB)"/><g fill="none" stroke="#7fd1ae" stroke-width="1.200" opacity=".10"><path d="M47 40L42 45L42 52L35 52L30 57L25 52L18 52L18 45L13 40L18 35L18 28L25 28L30 23L35 28L42 28L42 35z"/><path d="M47 108L42 113L42 120L35 120L30 125L25 120L18 120L18 113L13 108L18 103L18 96L25 96L30 91L35 96L42 96L42 103z"/><path d="M47 176L42 181L42 188L35 188L30 193L25 188L18 188L18 181L13 176L18 171L18 164L25 164L30 159L35 164L42 164L42 171z"/><path d="M47 244L42 249L42 256L35 256L30 261L25 256L18 256L18 249L13 244L18 239L18 232L25 232L30 227L35 232L42 232L42 239z"/><path d="M47 312L42 317L42 324L35 324L30 329L25 324L18 324L18 317L13 312L18 307L18 300L25 300L30 295L35 300L42 300L42 307z"/><path d="M47 380L42 385L42 392L35 392L30 397L25 392L18 392L18 385L13 380L18 375L18 368L25 368L30 363L35 368L42 368L42 375z"/><path d="M47 448L42 453L42 460L35 460L30 465L25 460L18 460L18 453L13 448L18 443L18 436L25 436L30 431L35 436L42 436L42 443z"/><path d="M115 40L110 45L110 52L103 52L98 57L93 52L86 52L86 45L81 40L86 35L86 28L93 28L98 23L103 28L110 28L110 35z"/><path d="M115 108L110 113L110 120L103 120L98 125L93 120L86 120L86 113L81 108L86 103L86 96L93 96L98 91L103 96L110 96L110 103z"/><path d="M115 176L110 181L110 188L103 188L98 193L93 188L86 188L86 181L81 176L86 171L86 164L93 164L98 159L103 164L110 164L110 171z"/><path d="M115 244L110 249L110 256L103 256L98 261L93 256L86 256L86 249L81 244L86 239L86 232L93 232L98 227L103 232L110 232L110 239z"/><path d="M115 312L110 317L110 324L103 324L98 329L93 324L86 324L86 317L81 312L86 307L86 300L93 300L98 295L103 300L110 300L110 307z"/><path d="M115 380L110 385L110 392L103 392L98 397L93 392L86 392L86 385L81 380L86 375L86 368L93 368L98 363L103 368L110 368L110 375z"/><path d="M115 448L110 453L110 460L103 460L98 465L93 460L86 460L86 453L81 448L86 443L86 436L93 436L98 431L103 436L110 436L110 443z"/><path d="M183 40L178 45L178 52L171 52L166 57L161 52L154 52L154 45L149 40L154 35L154 28L161 28L166 23L171 28L178 28L178 35z"/><path d="M183 108L178 113L178 120L171 120L166 125L161 120L154 120L154 113L149 108L154 103L154 96L161 96L166 91L171 96L178 96L178 103z"/><path d="M183 176L178 181L178 188L171 188L166 193L161 188L154 188L154 181L149 176L154 171L154 164L161 164L166 159L171 164L178 164L178 171z"/><path d="M183 244L178 249L178 256L171 256L166 261L161 256L154 256L154 249L149 244L154 239L154 232L161 232L166 227L171 232L178 232L178 239z"/><path d="M183 312L178 317L178 324L171 324L166 329L161 324L154 324L154 317L149 312L154 307L154 300L161 300L166 295L171 300L178 300L178 307z"/><path d="M183 380L178 385L178 392L171 392L166 397L161 392L154 392L154 385L149 380L154 375L154 368L161 368L166 363L171 368L178 368L178 375z"/><path d="M183 448L178 453L178 460L171 460L166 465L161 460L154 460L154 453L149 448L154 443L154 436L161 436L166 431L171 436L178 436L178 443z"/><path d="M251 40L246 45L246 52L239 52L234 57L229 52L222 52L222 45L217 40L222 35L222 28L229 28L234 23L239 28L246 28L246 35z"/><path d="M251 108L246 113L246 120L239 120L234 125L229 120L222 120L222 113L217 108L222 103L222 96L229 96L234 91L239 96L246 96L246 103z"/><path d="M251 176L246 181L246 188L239 188L234 193L229 188L222 188L222 181L217 176L222 171L222 164L229 164L234 159L239 164L246 164L246 171z"/><path d="M251 244L246 249L246 256L239 256L234 261L229 256L222 256L222 249L217 244L222 239L222 232L229 232L234 227L239 232L246 232L246 239z"/><path d="M251 312L246 317L246 324L239 324L234 329L229 324L222 324L222 317L217 312L222 307L222 300L229 300L234 295L239 300L246 300L246 307z"/><path d="M251 380L246 385L246 392L239 392L234 397L229 392L222 392L222 385L217 380L222 375L222 368L229 368L234 363L239 368L246 368L246 375z"/><path d="M251 448L246 453L246 460L239 460L234 465L229 460L222 460L222 453L217 448L222 443L222 436L229 436L234 431L239 436L246 436L246 443z"/><path d="M319 40L314 45L314 52L307 52L302 57L297 52L290 52L290 45L285 40L290 35L290 28L297 28L302 23L307 28L314 28L314 35z"/><path d="M319 108L314 113L314 120L307 120L302 125L297 120L290 120L290 113L285 108L290 103L290 96L297 96L302 91L307 96L314 96L314 103z"/><path d="M319 176L314 181L314 188L307 188L302 193L297 188L290 188L290 181L285 176L290 171L290 164L297 164L302 159L307 164L314 164L314 171z"/><path d="M319 244L314 249L314 256L307 256L302 261L297 256L290 256L290 249L285 244L290 239L290 232L297 232L302 227L307 232L314 232L314 239z"/><path d="M319 312L314 317L314 324L307 324L302 329L297 324L290 324L290 317L285 312L290 307L290 300L297 300L302 295L307 300L314 300L314 307z"/><path d="M319 380L314 385L314 392L307 392L302 397L297 392L290 392L290 385L285 380L290 375L290 368L297 368L302 363L307 368L314 368L314 375z"/><path d="M319 448L314 453L314 460L307 460L302 465L297 460L290 460L290 453L285 448L290 443L290 436L297 436L302 431L307 436L314 436L314 443z"/><path d="M387 40L382 45L382 52L375 52L370 57L365 52L358 52L358 45L353 40L358 35L358 28L365 28L370 23L375 28L382 28L382 35z"/><path d="M387 108L382 113L382 120L375 120L370 125L365 120L358 120L358 113L353 108L358 103L358 96L365 96L370 91L375 96L382 96L382 103z"/><path d="M387 176L382 181L382 188L375 188L370 193L365 188L358 188L358 181L353 176L358 171L358 164L365 164L370 159L375 164L382 164L382 171z"/><path d="M387 244L382 249L382 256L375 256L370 261L365 256L358 256L358 249L353 244L358 239L358 232L365 232L370 227L375 232L382 232L382 239z"/><path d="M387 312L382 317L382 324L375 324L370 329L365 324L358 324L358 317L353 312L358 307L358 300L365 300L370 295L375 300L382 300L382 307z"/><path d="M387 380L382 385L382 392L375 392L370 397L365 392L358 392L358 385L353 380L358 375L358 368L365 368L370 363L375 368L382 368L382 375z"/><path d="M387 448L382 453L382 460L375 460L370 465L365 460L358 460L358 453L353 448L358 443L358 436L365 436L370 431L375 436L382 436L382 443z"/><path d="M455 40L450 45L450 52L443 52L438 57L433 52L426 52L426 45L421 40L426 35L426 28L433 28L438 23L443 28L450 28L450 35z"/><path d="M455 108L450 113L450 120L443 120L438 125L433 120L426 120L426 113L421 108L426 103L426 96L433 96L438 91L443 96L450 96L450 103z"/><path d="M455 176L450 181L450 188L443 188L438 193L433 188L426 188L426 181L421 176L426 171L426 164L433 164L438 159L443 164L450 164L450 171z"/><path d="M455 244L450 249L450 256L443 256L438 261L433 256L426 256L426 249L421 244L426 239L426 232L433 232L438 227L443 232L450 232L450 239z"/><path d="M455 312L450 317L450 324L443 324L438 329L433 324L426 324L426 317L421 312L426 307L426 300L433 300L438 295L443 300L450 300L450 307z"/><path d="M455 380L450 385L450 392L443 392L438 397L433 392L426 392L426 385L421 380L426 375L426 368L433 368L438 363L443 368L450 368L450 375z"/><path d="M455 448L450 453L450 460L443 460L438 465L433 460L426 460L426 453L421 448L426 443L426 436L433 436L438 431L443 436L450 436L450 443z"/><path d="M72 74L69.7 76.3L69.7 79.7L66.3 79.7L64 82L61.7 79.7L58.3 79.7L58.3 76.3L56 74L58.3 71.7L58.3 68.3L61.7 68.3L64 66L66.3 68.3L69.7 68.3L69.7 71.7z"/><path d="M72 142L69.7 144.3L69.7 147.7L66.3 147.7L64 150L61.7 147.7L58.3 147.7L58.3 144.3L56 142L58.3 139.7L58.3 136.3L61.7 136.3L64 134L66.3 136.3L69.7 136.3L69.7 139.7z"/><path d="M72 210L69.7 212.3L69.7 215.7L66.3 215.7L64 218L61.7 215.7L58.3 215.7L58.3 212.3L56 210L58.3 207.7L58.3 204.3L61.7 204.3L64 202L66.3 204.3L69.7 204.3L69.7 207.7z"/><path d="M72 278L69.7 280.3L69.7 283.7L66.3 283.7L64 286L61.7 283.7L58.3 283.7L58.3 280.3L56 278L58.3 275.7L58.3 272.3L61.7 272.3L64 270L66.3 272.3L69.7 272.3L69.7 275.7z"/><path d="M72 346L69.7 348.3L69.7 351.7L66.3 351.7L64 354L61.7 351.7L58.3 351.7L58.3 348.3L56 346L58.3 343.7L58.3 340.3L61.7 340.3L64 338L66.3 340.3L69.7 340.3L69.7 343.7z"/><path d="M72 414L69.7 416.3L69.7 419.7L66.3 419.7L64 422L61.7 419.7L58.3 419.7L58.3 416.3L56 414L58.3 411.7L58.3 408.3L61.7 408.3L64 406L66.3 408.3L69.7 408.3L69.7 411.7z"/><path d="M140 74L137.7 76.3L137.7 79.7L134.3 79.7L132 82L129.7 79.7L126.3 79.7L126.3 76.3L124 74L126.3 71.7L126.3 68.3L129.7 68.3L132 66L134.3 68.3L137.7 68.3L137.7 71.7z"/><path d="M140 142L137.7 144.3L137.7 147.7L134.3 147.7L132 150L129.7 147.7L126.3 147.7L126.3 144.3L124 142L126.3 139.7L126.3 136.3L129.7 136.3L132 134L134.3 136.3L137.7 136.3L137.7 139.7z"/><path d="M140 210L137.7 212.3L137.7 215.7L134.3 215.7L132 218L129.7 215.7L126.3 215.7L126.3 212.3L124 210L126.3 207.7L126.3 204.3L129.7 204.3L132 202L134.3 204.3L137.7 204.3L137.7 207.7z"/><path d="M140 278L137.7 280.3L137.7 283.7L134.3 283.7L132 286L129.7 283.7L126.3 283.7L126.3 280.3L124 278L126.3 275.7L126.3 272.3L129.7 272.3L132 270L134.3 272.3L137.7 272.3L137.7 275.7z"/><path d="M140 346L137.7 348.3L137.7 351.7L134.3 351.7L132 354L129.7 351.7L126.3 351.7L126.3 348.3L124 346L126.3 343.7L126.3 340.3L129.7 340.3L132 338L134.3 340.3L137.7 340.3L137.7 343.7z"/><path d="M140 414L137.7 416.3L137.7 419.7L134.3 419.7L132 422L129.7 419.7L126.3 419.7L126.3 416.3L124 414L126.3 411.7L126.3 408.3L129.7 408.3L132 406L134.3 408.3L137.7 408.3L137.7 411.7z"/><path d="M208 74L205.7 76.3L205.7 79.7L202.3 79.7L200 82L197.7 79.7L194.3 79.7L194.3 76.3L192 74L194.3 71.7L194.3 68.3L197.7 68.3L200 66L202.3 68.3L205.7 68.3L205.7 71.7z"/><path d="M208 142L205.7 144.3L205.7 147.7L202.3 147.7L200 150L197.7 147.7L194.3 147.7L194.3 144.3L192 142L194.3 139.7L194.3 136.3L197.7 136.3L200 134L202.3 136.3L205.7 136.3L205.7 139.7z"/><path d="M208 210L205.7 212.3L205.7 215.7L202.3 215.7L200 218L197.7 215.7L194.3 215.7L194.3 212.3L192 210L194.3 207.7L194.3 204.3L197.7 204.3L200 202L202.3 204.3L205.7 204.3L205.7 207.7z"/><path d="M208 278L205.7 280.3L205.7 283.7L202.3 283.7L200 286L197.7 283.7L194.3 283.7L194.3 280.3L192 278L194.3 275.7L194.3 272.3L197.7 272.3L200 270L202.3 272.3L205.7 272.3L205.7 275.7z"/><path d="M208 346L205.7 348.3L205.7 351.7L202.3 351.7L200 354L197.7 351.7L194.3 351.7L194.3 348.3L192 346L194.3 343.7L194.3 340.3L197.7 340.3L200 338L202.3 340.3L205.7 340.3L205.7 343.7z"/><path d="M208 414L205.7 416.3L205.7 419.7L202.3 419.7L200 422L197.7 419.7L194.3 419.7L194.3 416.3L192 414L194.3 411.7L194.3 408.3L197.7 408.3L200 406L202.3 408.3L205.7 408.3L205.7 411.7z"/><path d="M276 74L273.7 76.3L273.7 79.7L270.3 79.7L268 82L265.7 79.7L262.3 79.7L262.3 76.3L260 74L262.3 71.7L262.3 68.3L265.7 68.3L268 66L270.3 68.3L273.7 68.3L273.7 71.7z"/><path d="M276 142L273.7 144.3L273.7 147.7L270.3 147.7L268 150L265.7 147.7L262.3 147.7L262.3 144.3L260 142L262.3 139.7L262.3 136.3L265.7 136.3L268 134L270.3 136.3L273.7 136.3L273.7 139.7z"/><path d="M276 210L273.7 212.3L273.7 215.7L270.3 215.7L268 218L265.7 215.7L262.3 215.7L262.3 212.3L260 210L262.3 207.7L262.3 204.3L265.7 204.3L268 202L270.3 204.3L273.7 204.3L273.7 207.7z"/><path d="M276 278L273.7 280.3L273.7 283.7L270.3 283.7L268 286L265.7 283.7L262.3 283.7L262.3 280.3L260 278L262.3 275.7L262.3 272.3L265.7 272.3L268 270L270.3 272.3L273.7 272.3L273.7 275.7z"/><path d="M276 346L273.7 348.3L273.7 351.7L270.3 351.7L268 354L265.7 351.7L262.3 351.7L262.3 348.3L260 346L262.3 343.7L262.3 340.3L265.7 340.3L268 338L270.3 340.3L273.7 340.3L273.7 343.7z"/><path d="M276 414L273.7 416.3L273.7 419.7L270.3 419.7L268 422L265.7 419.7L262.3 419.7L262.3 416.3L260 414L262.3 411.7L262.3 408.3L265.7 408.3L268 406L270.3 408.3L273.7 408.3L273.7 411.7z"/><path d="M344 74L341.7 76.3L341.7 79.7L338.3 79.7L336 82L333.7 79.7L330.3 79.7L330.3 76.3L328 74L330.3 71.7L330.3 68.3L333.7 68.3L336 66L338.3 68.3L341.7 68.3L341.7 71.7z"/><path d="M344 142L341.7 144.3L341.7 147.7L338.3 147.7L336 150L333.7 147.7L330.3 147.7L330.3 144.3L328 142L330.3 139.7L330.3 136.3L333.7 136.3L336 134L338.3 136.3L341.7 136.3L341.7 139.7z"/><path d="M344 210L341.7 212.3L341.7 215.7L338.3 215.7L336 218L333.7 215.7L330.3 215.7L330.3 212.3L328 210L330.3 207.7L330.3 204.3L333.7 204.3L336 202L338.3 204.3L341.7 204.3L341.7 207.7z"/><path d="M344 278L341.7 280.3L341.7 283.7L338.3 283.7L336 286L333.7 283.7L330.3 283.7L330.3 280.3L328 278L330.3 275.7L330.3 272.3L333.7 272.3L336 270L338.3 272.3L341.7 272.3L341.7 275.7z"/><path d="M344 346L341.7 348.3L341.7 351.7L338.3 351.7L336 354L333.7 351.7L330.3 351.7L330.3 348.3L328 346L330.3 343.7L330.3 340.3L333.7 340.3L336 338L338.3 340.3L341.7 340.3L341.7 343.7z"/><path d="M344 414L341.7 416.3L341.7 419.7L338.3 419.7L336 422L333.7 419.7L330.3 419.7L330.3 416.3L328 414L330.3 411.7L330.3 408.3L333.7 408.3L336 406L338.3 408.3L341.7 408.3L341.7 411.7z"/><path d="M412 74L409.7 76.3L409.7 79.7L406.3 79.7L404 82L401.7 79.7L398.3 79.7L398.3 76.3L396 74L398.3 71.7L398.3 68.3L401.7 68.3L404 66L406.3 68.3L409.7 68.3L409.7 71.7z"/><path d="M412 142L409.7 144.3L409.7 147.7L406.3 147.7L404 150L401.7 147.7L398.3 147.7L398.3 144.3L396 142L398.3 139.7L398.3 136.3L401.7 136.3L404 134L406.3 136.3L409.7 136.3L409.7 139.7z"/><path d="M412 210L409.7 212.3L409.7 215.7L406.3 215.7L404 218L401.7 215.7L398.3 215.7L398.3 212.3L396 210L398.3 207.7L398.3 204.3L401.7 204.3L404 202L406.3 204.3L409.7 204.3L409.7 207.7z"/><path d="M412 278L409.7 280.3L409.7 283.7L406.3 283.7L404 286L401.7 283.7L398.3 283.7L398.3 280.3L396 278L398.3 275.7L398.3 272.3L401.7 272.3L404 270L406.3 272.3L409.7 272.3L409.7 275.7z"/><path d="M412 346L409.7 348.3L409.7 351.7L406.3 351.7L404 354L401.7 351.7L398.3 351.7L398.3 348.3L396 346L398.3 343.7L398.3 340.3L401.7 340.3L404 338L406.3 340.3L409.7 340.3L409.7 343.7z"/><path d="M412 414L409.7 416.3L409.7 419.7L406.3 419.7L404 422L401.7 419.7L398.3 419.7L398.3 416.3L396 414L398.3 411.7L398.3 408.3L401.7 408.3L404 406L406.3 408.3L409.7 408.3L409.7 411.7z"/></g><path d="M431 470V236C431 158.5 503.5 71.3 556 33.9C608.5 71.3 681 158.5 681 236V470z" fill="#07231c"/><path d="M440 470V236C440 164.1 507.3 80.8 556 46C604.7 80.8 672 164.1 672 236V470z" fill="url(#kbC)"/><path d="M446 470V236C446 167.8 509.8 87.1 556 54.1C602.2 87.1 666 167.8 666 236V470z" fill="#0a2e25"/><g clip-path="url(#kbF)"><rect x="430" y="40" width="260" height="440" fill="url(#kbA)"/><g fill="#fff"><circle cx="506.4" cy="129.6" r="1.4" opacity="0.4"/><circle cx="474.5" cy="186.3" r="2" opacity="0.8"/><circle cx="605.9" cy="152.2" r="1.5" opacity="0.5"/><circle cx="494.5" cy="130.2" r="1.2" opacity="0.9"/><circle cx="617.8" cy="263.3" r="1.9" opacity="0.5"/><circle cx="520.3" cy="229.1" r="1.8" opacity="0.8"/><circle cx="627.4" cy="126.5" r="1.6" opacity="0.7"/><circle cx="557.1" cy="143.8" r="1.5" opacity="0.4"/><circle cx="637.7" cy="274.4" r="1.6" opacity="0.5"/><circle cx="632.9" cy="218.7" r="2" opacity="0.8"/><circle cx="557.6" cy="188.6" r="1.6" opacity="0.6"/><circle cx="492.3" cy="168" r="1.9" opacity="0.4"/><circle cx="470.7" cy="229" r="1.2" opacity="0.6"/><circle cx="550.6" cy="175.1" r="2.1" opacity="0.5"/><circle cx="539.6" cy="148.5" r="1.7" opacity="0.5"/><circle cx="528.9" cy="251.9" r="1.3" opacity="0.7"/><circle cx="632" cy="129.2" r="1" opacity="0.5"/><circle cx="605.9" cy="226.9" r="1.2" opacity="0.5"/><circle cx="495.4" cy="197.2" r="1" opacity="0.7"/><circle cx="630.4" cy="291.4" r="1.8" opacity="0.9"/><circle cx="465.4" cy="164.9" r="2.1" opacity="0.8"/><circle cx="539.2" cy="289.2" r="1.6" opacity="0.8"/><circle cx="517.2" cy="146.4" r="1.4" opacity="0.4"/><circle cx="533.7" cy="292.7" r="1.3" opacity="0.4"/><circle cx="470.4" cy="142.2" r="1.8" opacity="0.5"/><circle cx="516.6" cy="128.4" r="2.1" opacity="0.6"/></g><ellipse cx="556" cy="452" rx="190" ry="120" fill="url(#kbD)"/><path fill="#123c3f" d="M430 470v-52h22v-22c0-14 12-20 14-30 2 10 14 16 14 30v22h30v-14c0-26 34-34 38-58 4 24 38 32 38 58v14h28v-92l6-16 6 16v92h40v52z" opacity=".92"/><path fill="#0c2d31" d="M430 480v-34c40-16 80-6 120-2s90-10 140 2v34z"/></g><path d="M424 470h264v16H424z" fill="url(#kbC)"/><path d="M424 486h264v8H424z" fill="#5d3b1b"/><path d="M452 494 60 600h640V494z" fill="url(#kbE)"/><ellipse cx="556" cy="574" rx="120" ry="12" fill="#041711" opacity=".55"/><path fill="#8a5a2b" d="m492 574 74-60 12 11-66 54zM620 574l-74-60-12 11 66 54z"/><path fill="#c4914e" d="M470 508l86 27 86-27v13l-86 28-86-28z"/><path fill="#0f5a47" d="M462 462c36-13 70-10 94 8 24-18 58-21 94-8v44c-36-11-70-7-94 12-24-19-58-23-94-12z"/><path fill="url(#kbG)" d="M472 458c32-10 62-6 84 11v40c-22-17-52-21-84-11zM640 458c-32-10-62-6-84 11v40c22-17 52-21 84-11z"/><path fill="none" stroke="#c4914e" stroke-width="1.800" d="M482 464c24-6 46-3 64 9v26c-18-11-40-14-64-8zM630 464c-24-6-46-3-64 9v26c18-11 40-14 64-8z"/><path fill="#e2b877" d="M596 459h12v52l-6-6-6 6z"/>'],
  listen: ['0 0 1000 600', '<defs><linearGradient id="kcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1a33"/><stop offset="0.55" stop-color="#14365c"/><stop offset="1" stop-color="#1d4c74"/></linearGradient><linearGradient id="kcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24577f"/><stop offset="1" stop-color="#0e2947"/></linearGradient><linearGradient id="kcC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#183f66"/><stop offset="1" stop-color="#0a1f3a"/></linearGradient><linearGradient id="kcD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#103053"/><stop offset="1" stop-color="#081a31"/></linearGradient></defs><rect width="1000" height="600" fill="url(#kcA)"/><g class="kn-stars" fill="#fff"><circle cx="452.4" cy="139.9" r="2.2" opacity="0.6"/><circle cx="507.8" cy="146.8" r="1.1" opacity="0.6"/><circle cx="629.9" cy="198.2" r="0.9" opacity="0.5"/><circle cx="90.7" cy="202.4" r="1.8" opacity="0.3"/><circle cx="982.2" cy="241.2" r="1.8" opacity="0.7"/><circle cx="157.5" cy="3.8" r="1.6" opacity="0.3"/><circle cx="190.2" cy="60.5" r="0.8" opacity="0.6"/><circle cx="440.5" cy="210.6" r="1.6" opacity="0.7"/><circle cx="499.8" cy="165.6" r="1.5" opacity="0.4"/><circle cx="997.7" cy="248.9" r="2.1" opacity="0.7"/><circle cx="315.3" cy="57.4" r="1.2" opacity="0.3"/><circle cx="766.3" cy="100.1" r="2.1" opacity="0.5"/><circle cx="958" cy="211.8" r="0.8" opacity="0.4"/><circle cx="910.3" cy="117.5" r="2.3" opacity="0.5"/><circle cx="73" cy="157.4" r="2" opacity="0.4"/><circle cx="87.1" cy="83.1" r="2.2" opacity="0.8"/><circle cx="118" cy="61.6" r="1" opacity="0.3"/><circle cx="797" cy="44.4" r="1.6" opacity="0.6"/><circle cx="190.7" cy="183" r="1" opacity="0.7"/><circle cx="116.5" cy="105.2" r="1.1" opacity="0.4"/><circle cx="970.9" cy="200.9" r="1.3" opacity="0.9"/><circle cx="210.7" cy="98.6" r="2.1" opacity="0.7"/><circle cx="100.3" cy="247.3" r="1.1" opacity="0.4"/><circle cx="772.7" cy="82.2" r="1.2" opacity="0.3"/><circle cx="90.1" cy="145.7" r="1.2" opacity="0.7"/><circle cx="371.7" cy="113.3" r="2.2" opacity="0.6"/><circle cx="574.6" cy="216.6" r="1.1" opacity="0.4"/><circle cx="908.4" cy="204.5" r="1.2" opacity="0.4"/><circle cx="739.4" cy="235.1" r="1.1" opacity="0.9"/><circle cx="882.2" cy="150.9" r="1.4" opacity="0.3"/><circle cx="38.7" cy="240.7" r="1.2" opacity="0.7"/><circle cx="257" cy="205.9" r="1.7" opacity="0.5"/><circle cx="175.4" cy="180.1" r="0.9" opacity="0.4"/><circle cx="559.4" cy="213.1" r="1.7" opacity="0.4"/><circle cx="917.4" cy="51" r="0.8" opacity="0.4"/><circle cx="445.7" cy="15.1" r="1.1" opacity="0.5"/><circle cx="572.2" cy="32.9" r="1.3" opacity="0.9"/><circle cx="980.5" cy="164.2" r="1.8" opacity="0.7"/><circle cx="140.3" cy="8.8" r="0.8" opacity="0.9"/><circle cx="701" cy="240.7" r="0.8" opacity="0.7"/><circle cx="482.2" cy="182.6" r="1.3" opacity="0.9"/><circle cx="75.3" cy="136.5" r="1.9" opacity="0.9"/><circle cx="737.1" cy="175.9" r="2" opacity="0.9"/><circle cx="351.8" cy="171.3" r="2.2" opacity="0.9"/><circle cx="417.2" cy="197.6" r="2.1" opacity="0.7"/><circle cx="625" cy="95.6" r="1.7" opacity="0.7"/><circle cx="80.2" cy="159.9" r="2.3" opacity="0.9"/><circle cx="728.2" cy="97.1" r="1.9" opacity="0.7"/><circle cx="440.5" cy="209.6" r="0.9" opacity="0.8"/><circle cx="29.8" cy="150.3" r="1.5" opacity="0.4"/><circle cx="698.3" cy="124.3" r="1.7" opacity="0.9"/><circle cx="255.8" cy="2.8" r="1.3" opacity="0.7"/><circle cx="202.6" cy="42.4" r="2.2" opacity="0.7"/><circle cx="441.9" cy="222.9" r="1.3" opacity="0.7"/><circle cx="198.5" cy="107.7" r="2" opacity="0.9"/><circle cx="880.3" cy="96.1" r="1.7" opacity="0.5"/><circle cx="136.2" cy="124.1" r="2.1" opacity="0.8"/><circle cx="711.2" cy="237.5" r="1.2" opacity="0.4"/><circle cx="450.6" cy="68.8" r="1.1" opacity="0.5"/><circle cx="625.7" cy="123.5" r="1.3" opacity="0.8"/><circle cx="982" cy="113.1" r="0.9" opacity="0.3"/><circle cx="872.8" cy="10.4" r="1.9" opacity="0.6"/><circle cx="309" cy="197.9" r="0.8" opacity="0.3"/><circle cx="454.8" cy="6.2" r="2" opacity="0.4"/><circle cx="140.9" cy="11.7" r="1.7" opacity="0.6"/><circle cx="630" cy="163.8" r="2" opacity="0.9"/><circle cx="684.5" cy="49.8" r="1.5" opacity="0.4"/><circle cx="10.8" cy="118" r="1.9" opacity="0.4"/><circle cx="272.4" cy="86.4" r="1.8" opacity="0.6"/><circle cx="614.4" cy="189.1" r="1.4" opacity="0.8"/><circle cx="906.2" cy="21.8" r="2.2" opacity="0.8"/><circle cx="129.9" cy="113.4" r="1.7" opacity="0.9"/><circle cx="376.8" cy="142.2" r="2.1" opacity="0.8"/><circle cx="944.3" cy="115.9" r="1.8" opacity="0.4"/><circle cx="721.9" cy="204.6" r="1.8" opacity="0.8"/><circle cx="213.3" cy="225" r="2.3" opacity="0.9"/><circle cx="537" cy="197.7" r="1.3" opacity="0.9"/><circle cx="855.8" cy="87.1" r="0.9" opacity="0.6"/><circle cx="550.3" cy="192.1" r="1.5" opacity="0.3"/><circle cx="809.1" cy="16" r="2" opacity="0.4"/><circle cx="335" cy="197" r="1" opacity="0.4"/><circle cx="516.5" cy="180.9" r="2.1" opacity="0.7"/><circle cx="945.7" cy="123.1" r="2.2" opacity="0.3"/><circle cx="221.4" cy="131.7" r="1.2" opacity="0.8"/><circle cx="638.9" cy="130.7" r="2.1" opacity="0.6"/><circle cx="311.7" cy="95.3" r="2.1" opacity="0.9"/><circle cx="208.2" cy="212.7" r="2.3" opacity="0.6"/><circle cx="573" cy="50.2" r="1.6" opacity="0.6"/><circle cx="605.2" cy="6.9" r="2.3" opacity="0.6"/><circle cx="400.6" cy="200.3" r="1.6" opacity="0.6"/></g><path d="M-20 396.9L0 391.4L20 386L40 381L60 376.8L80 373.9L100 372.5L120 373L140 375.3L160 379.5L180 385.4L200 392.6L220 400.8L240 409.3L260 417.6L280 425.1L300 431.3L320 435.6L340 437.7L360 437.4L380 434.7L400 429.6L420 422.4L440 413.8L460 404.1L480 394.1L500 384.4L520 375.8L540 368.7L560 363.7L580 361.1L600 361L620 363.4L640 368.2L660 374.8L680 382.8L700 391.7L720 400.8L740 409.5L760 417.2L780 423.5L800 427.9L820 430.3L840 430.6L860 429L880 425.6L900 420.8L920 415.1L940 408.8L960 402.5L980 396.6L1000 391.4L1020 387.3L1040 384.5V600H-20z" fill="url(#kcB)"/><g fill="none" stroke="#9fd0ff" stroke-width="1.500"><path d="M-20 405.9L0 400.4L20 395L40 390L60 385.8L80 382.9L100 381.5L120 382L140 384.3L160 388.5L180 394.4L200 401.6L220 409.8L240 418.3L260 426.6L280 434.1L300 440.3L320 444.6L340 446.7L360 446.4L380 443.7L400 438.6L420 431.4L440 422.8L460 413.1L480 403.1L500 393.4L520 384.8L540 377.7L560 372.7L580 370.1L600 370L620 372.4L640 377.2L660 383.8L680 391.8L700 400.7L720 409.8L740 418.5L760 426.2L780 432.5L800 436.9L820 439.3L840 439.6L860 438L880 434.6L900 429.8L920 424.1L940 417.8L960 411.5L980 405.6L1000 400.4L1020 396.3L1040 393.5" opacity="0.4"/><path d="M-20 418.3L0 413.4L20 408.6L40 404.2L60 400.7L80 398.3L100 397.4L120 398.1L140 400.6L160 404.6L180 410.1L200 416.8L220 424.2L240 431.8L260 439.2L280 445.8L300 451L320 454.5L340 456L360 455.3L380 452.4L400 447.4L420 440.7L440 432.7L460 423.9L480 414.9L500 406.3L520 398.8L540 392.8L560 388.7L580 386.7L600 387.1L620 389.7L640 394.3L660 400.6L680 408.1L700 416.2L720 424.4L740 432.1L760 438.8L780 444.2L800 447.8L820 449.7L840 449.6L860 447.8L880 444.4L900 439.9L920 434.6L940 428.8L960 423.1L980 417.9L1000 413.4L1020 409.9L1040 407.5" opacity="0.4"/><path d="M-20 430.9L0 426.6L20 422.4L40 418.6L60 415.7L80 413.9L100 413.3L120 414.3L140 416.7L160 420.5L180 425.6L200 431.7L220 438.3L240 445L260 451.5L280 457.1L300 461.4L320 464.2L340 465.2L360 464.2L380 461.2L400 456.5L420 450.3L440 443L460 435.1L480 427.1L500 419.7L520 413.2L540 408.1L560 404.8L580 403.5L600 404.2L620 406.9L640 411.3L660 417.2L680 424L700 431.3L720 438.5L740 445.3L760 451.1L780 455.6L800 458.6L820 459.9L840 459.5L860 457.6L880 454.4L900 450.1L920 445.3L940 440.1L960 435.1L980 430.4L1000 426.6L1020 423.6L1040 421.7" opacity="0.3"/><path d="M-20 443.7L0 440L20 436.4L40 433.2L60 430.9L80 429.5L100 429.2L120 430.3L140 432.6L160 436.2L180 440.8L200 446.2L220 452L240 457.9L260 463.4L280 468.1L300 471.6L320 473.8L340 474.3L360 473.1L380 470.2L400 465.8L420 460.1L440 453.6L460 446.7L480 439.8L500 433.4L520 427.9L540 423.8L560 421.2L580 420.4L600 421.4L620 424L640 428.2L660 433.5L680 439.6L700 446L720 452.3L740 458.1L760 463L780 466.7L800 469.1L820 469.9L840 469.3L860 467.4L880 464.4L900 460.5L920 456.1L940 451.6L960 447.2L980 443.2L1000 440L1020 437.5L1040 436" opacity="0.2"/><path d="M-20 456.7L0 453.5L20 450.6L40 448L60 446.1L80 445.1L100 445.1L120 446.2L140 448.5L160 451.7L180 455.8L200 460.4L220 465.4L240 470.4L260 475L280 478.8L300 481.7L320 483.2L340 483.4L360 482.1L380 479.3L400 475.3L420 470.3L440 464.7L460 458.7L480 452.8L500 447.4L520 443L540 439.7L560 437.7L580 437.4L600 438.5L620 441L640 444.8L660 449.5L680 454.8L700 460.4L720 465.8L740 470.6L760 474.7L780 477.6L800 479.4L820 479.9L840 479.2L860 477.3L880 474.5L900 471.1L920 467.3L940 463.3L960 459.6L980 456.3L1000 453.5L1020 451.6L1040 450.4" opacity="0.2"/><path d="M-20 469.9L0 467.3L20 464.9L40 462.9L60 461.5L80 460.8L100 461L120 462.1L140 464.1L160 466.9L180 470.4L200 474.4L220 478.5L240 482.6L260 486.3L280 489.3L300 491.5L320 492.6L340 492.5L360 491.1L380 488.7L400 485.2L420 480.9L440 476.1L460 471.1L480 466.2L500 461.9L520 458.3L540 455.8L560 454.4L580 454.4L600 455.5L620 457.9L640 461.2L660 465.3L680 469.8L700 474.4L720 478.8L740 482.8L760 486L780 488.3L800 489.6L820 489.8L840 489L860 487.3L880 484.8L900 481.9L920 478.6L940 475.3L960 472.2L980 469.5L1000 467.3L1020 465.8L1040 465" opacity="0.1"/></g><path d="M-20 396.9L0 391.4L20 386L40 381L60 376.8L80 373.9L100 372.5L120 373L140 375.3L160 379.5L180 385.4L200 392.6L220 400.8L240 409.3L260 417.6L280 425.1L300 431.3L320 435.6L340 437.7L360 437.4L380 434.7L400 429.6L420 422.4L440 413.8L460 404.1L480 394.1L500 384.4L520 375.8L540 368.7L560 363.7L580 361.1L600 361L620 363.4L640 368.2L660 374.8L680 382.8L700 391.7L720 400.8L740 409.5L760 417.2L780 423.5L800 427.9L820 430.3L840 430.6L860 429L880 425.6L900 420.8L920 415.1L940 408.8L960 402.5L980 396.6L1000 391.4L1020 387.3L1040 384.5" fill="none" stroke="#e9c98f" stroke-width="2.200" opacity="0.6"/><path d="M-20 436.7L0 438.9L20 442.7L40 447.9L60 454L80 460.5L100 466.7L120 471.8L140 475.2L160 476.4L180 475.2L200 471.4L220 465.5L240 457.8L260 449.2L280 440.4L300 432.5L320 426.3L340 422.5L360 421.5L380 423.6L400 428.7L420 436.1L440 445.3L460 455.2L480 464.9L500 473.3L520 479.6L540 483.2L560 483.6L580 480.9L600 475.3L620 467.6L640 458.5L660 449L680 440L700 432.5L720 427.2L740 424.5L760 424.7L780 427.5L800 432.6L820 439.3L840 446.8L860 454.4L880 461.2L900 466.7L920 470.3L940 471.8L960 471.3L980 468.9L1000 465.1L1020 460.4L1040 455.3V600H-20z" fill="url(#kcC)"/><g fill="none" stroke="#9fd0ff" stroke-width="1.500"><path d="M-20 445.7L0 447.9L20 451.7L40 456.9L60 463L80 469.5L100 475.7L120 480.8L140 484.2L160 485.4L180 484.2L200 480.4L220 474.5L240 466.8L260 458.2L280 449.4L300 441.5L320 435.3L340 431.5L360 430.5L380 432.6L400 437.7L420 445.1L440 454.3L460 464.2L480 473.9L500 482.3L520 488.6L540 492.2L560 492.6L580 489.9L600 484.3L620 476.6L640 467.5L660 458L680 449L700 441.5L720 436.2L740 433.5L760 433.7L780 436.5L800 441.6L820 448.3L840 455.8L860 463.4L880 470.2L900 475.7L920 479.3L940 480.8L960 480.3L980 477.9L1000 474.1L1020 469.4L1040 464.3" opacity="0.4"/><path d="M-20 460.6L0 462.7L20 466.3L40 471.2L60 476.7L80 482.5L100 487.9L120 492.3L140 495.1L160 495.8L180 494.4L200 490.7L220 485.1L240 478L260 470.2L280 462.4L300 455.5L320 450.2L340 447.2L360 446.7L380 449.1L400 454L420 461L440 469.4L460 478.3L480 486.9L500 494.2L520 499.6L540 502.3L560 502.2L580 499.4L600 494L620 486.8L640 478.5L660 469.9L680 462L700 455.5L720 451.1L740 449L760 449.6L780 452.5L800 457.3L820 463.5L840 470.4L860 477.2L880 483.2L900 487.9L920 490.9L940 492L960 491.3L980 488.9L1000 485.3L1020 480.9L1040 476.3" opacity="0.3"/><path d="M-20 475.4L0 477.5L20 480.9L40 485.2L60 490.2L80 495.3L100 500L120 503.7L140 505.9L160 506.2L180 504.6L200 501.1L220 495.9L240 489.5L260 482.5L280 475.7L300 469.7L320 465.3L340 463L360 463L380 465.4L400 470.1L420 476.5L440 484.1L460 492.1L480 499.6L500 505.9L520 510.3L540 512.3L560 511.9L580 509L600 503.9L620 497.3L640 489.8L660 482.2L680 475.3L700 469.7L720 466.1L740 464.7L760 465.5L780 468.4L800 472.9L820 478.6L840 484.8L860 490.8L880 496L900 500L920 502.4L940 503.1L960 502.2L980 499.9L1000 496.5L1020 492.5L1040 488.4" opacity="0.3"/><path d="M-20 490.1L0 492.1L20 495.2L40 499.1L60 503.5L80 507.9L100 511.9L120 514.9L140 516.6L160 516.6L180 515L200 511.6L220 506.9L240 501.2L260 495.1L280 489.2L300 484.2L320 480.6L340 478.9L360 479.2L380 481.7L400 486L420 491.9L440 498.6L460 505.5L480 512L500 517.3L520 520.8L540 522.3L560 521.5L580 518.7L600 514L620 508L640 501.4L660 494.7L680 488.8L700 484.2L720 481.3L740 480.4L760 481.4L780 484.2L800 488.4L820 493.5L840 498.9L860 504.1L880 508.6L900 511.9L920 513.8L940 514.2L960 513.2L980 510.9L1000 507.9L1020 504.3L1040 500.7" opacity="0.2"/><path d="M-20 504.8L0 506.7L20 509.4L40 512.8L60 516.6L80 520.3L100 523.6L120 526L140 527.2L160 527.1L180 525.4L200 522.4L220 518.2L240 513.2L260 508L280 503.1L300 498.9L320 496.1L340 494.9L360 495.4L380 497.8L400 501.8L420 506.9L440 512.7L460 518.7L480 524.1L500 528.4L520 531.2L540 532.1L560 531.2L580 528.5L600 524.2L620 519L640 513.2L660 507.6L680 502.7L700 498.9L720 496.7L740 496.1L760 497.3L780 499.9L800 503.6L820 508.1L840 512.8L860 517.2L880 520.9L900 523.6L920 525L940 525.2L960 524.1L980 522.1L1000 519.3L1020 516.2L1040 513.1" opacity="0.2"/><path d="M-20 519.4L0 521.1L20 523.5L40 526.4L60 529.5L80 532.5L100 535.2L120 537L140 537.9L160 537.5L180 536L200 533.3L220 529.7L240 525.5L260 521.2L280 517.1L300 513.9L320 511.7L340 510.9L360 511.6L380 513.8L400 517.3L420 521.7L440 526.6L460 531.5L480 535.9L500 539.3L520 541.4L540 541.9L560 540.9L580 538.4L600 534.7L620 530.2L640 525.4L660 520.8L680 516.8L700 513.9L720 512.2L740 512L760 513.1L780 515.5L800 518.7L820 522.5L840 526.5L860 530.1L880 533.1L900 535.2L920 536.2L940 536.1L960 535.1L980 533.3L1000 530.9L1020 528.3L1040 525.7" opacity="0.1"/></g><path d="M-20 436.7L0 438.9L20 442.7L40 447.9L60 454L80 460.5L100 466.7L120 471.8L140 475.2L160 476.4L180 475.2L200 471.4L220 465.5L240 457.8L260 449.2L280 440.4L300 432.5L320 426.3L340 422.5L360 421.5L380 423.6L400 428.7L420 436.1L440 445.3L460 455.2L480 464.9L500 473.3L520 479.6L540 483.2L560 483.6L580 480.9L600 475.3L620 467.6L640 458.5L660 449L680 440L700 432.5L720 427.2L740 424.5L760 424.7L780 427.5L800 432.6L820 439.3L840 446.8L860 454.4L880 461.2L900 466.7L920 470.3L940 471.8L960 471.3L980 468.9L1000 465.1L1020 460.4L1040 455.3" fill="none" stroke="#e9c98f" stroke-width="2.200" opacity="0.6"/><path d="M-20 515L0 517.5L20 519.4L40 520.6L60 520.8L80 520L100 518.2L120 515.3L140 511.7L160 507.3L180 502.6L200 497.8L220 493.3L240 489.5L260 486.5L280 484.7L300 484.2L320 485.2L340 487.5L360 491.2L380 495.9L400 501.4L420 507.3L440 513.1L460 518.6L480 523.3L500 526.9L520 529.2L540 529.9L560 529.1L580 526.8L600 523.3L620 518.6L640 513.3L660 507.6L680 502L700 496.9L720 492.4L740 489.1L760 486.9L780 486.1L800 486.6L820 488.3L840 491L860 494.5L880 498.5L900 502.7L920 506.8L940 510.6L960 513.7L980 516L1000 517.5L1020 518.1L1040 517.8V600H-20z" fill="url(#kcD)"/><g fill="none" stroke="#9fd0ff" stroke-width="1.500"><path d="M-20 524L0 526.5L20 528.4L40 529.6L60 529.8L80 529L100 527.2L120 524.3L140 520.7L160 516.3L180 511.6L200 506.8L220 502.3L240 498.5L260 495.5L280 493.7L300 493.2L320 494.2L340 496.5L360 500.2L380 504.9L400 510.4L420 516.3L440 522.1L460 527.6L480 532.3L500 535.9L520 538.2L540 538.9L560 538.1L580 535.8L600 532.3L620 527.6L640 522.3L660 516.6L680 511L700 505.9L720 501.4L740 498.1L760 495.9L780 495.1L800 495.6L820 497.3L840 500L860 503.5L880 507.5L900 511.7L920 515.8L940 519.6L960 522.7L980 525L1000 526.5L1020 527.1L1040 526.8" opacity="0.4"/><path d="M-20 536.5L0 538.6L20 540.2L40 541.1L60 541.1L80 540.2L100 538.4L120 535.8L140 532.3L160 528.4L180 524.1L200 519.9L220 515.9L240 512.6L260 510.1L280 508.7L300 508.5L320 509.6L340 512L360 515.5L380 519.9L400 524.9L420 530.2L440 535.4L460 540.3L480 544.3L500 547.3L520 549.1L540 549.5L560 548.5L580 546.2L600 542.8L620 538.5L640 533.6L660 528.5L680 523.4L700 518.9L720 515.1L740 512.2L760 510.5L780 510L800 510.6L820 512.4L840 515L860 518.3L880 522L900 525.8L920 529.5L940 532.8L960 535.5L980 537.4L1000 538.6L1020 539L1040 538.7" opacity="0.3"/><path d="M-20 548.9L0 550.7L20 552L40 552.6L60 552.5L80 551.5L100 549.8L120 547.3L140 544.2L160 540.6L180 536.8L200 533.1L220 529.7L240 526.9L260 524.8L280 523.8L300 523.9L320 525.1L340 527.4L360 530.6L380 534.6L400 539.2L420 543.9L440 548.5L460 552.7L480 556.1L500 558.6L520 559.9L540 560.1L560 558.9L580 556.7L600 553.5L620 549.5L640 545.1L660 540.5L680 536.1L700 532.1L720 528.9L740 526.5L760 525.2L780 524.9L800 525.7L820 527.4L840 529.9L860 532.9L880 536.3L900 539.7L920 542.9L940 545.8L960 548.1L980 549.7L1000 550.7L1020 550.9L1040 550.4" opacity="0.2"/><path d="M-20 561.2L0 562.6L20 563.7L40 564.1L60 563.8L80 562.9L100 561.2L120 559L140 556.2L160 553L180 549.7L200 546.5L220 543.6L240 541.3L260 539.7L280 538.9L300 539.2L320 540.4L340 542.6L360 545.6L380 549.2L400 553.2L420 557.3L440 561.3L460 564.9L480 567.7L500 569.7L520 570.7L540 570.6L560 569.4L580 567.3L600 564.3L620 560.7L640 556.8L660 552.8L680 549L700 545.6L720 542.9L740 541L760 540L780 539.9L800 540.8L820 542.4L840 544.7L860 547.5L880 550.5L900 553.4L920 556.2L940 558.7L960 560.6L980 561.9L1000 562.6L1020 562.7L1040 562.2" opacity="0.2"/><path d="M-20 573.4L0 574.5L20 575.3L40 575.6L60 575.3L80 574.3L100 572.8L120 570.8L140 568.3L160 565.6L180 562.8L200 560.1L220 557.7L240 555.8L260 554.6L280 554.1L300 554.5L320 555.7L340 557.7L360 560.4L380 563.6L400 567L420 570.6L440 573.9L460 576.8L480 579.2L500 580.7L520 581.4L540 581.1L560 579.9L580 577.9L600 575.3L620 572.1L640 568.7L660 565.3L680 562L700 559.2L720 557L740 555.6L760 554.9L780 555L800 555.9L820 557.4L840 559.5L860 561.9L880 564.5L900 567L920 569.4L940 571.4L960 573L980 574L1000 574.5L1020 574.5L1040 574" opacity="0.1"/><path d="M-20 585.5L0 586.4L20 586.9L40 587.1L60 586.7L80 585.8L100 584.5L120 582.7L140 580.7L160 578.4L180 576.1L200 573.9L220 571.9L240 570.5L260 569.6L280 569.3L300 569.8L320 570.9L340 572.7L360 575L380 577.7L400 580.6L420 583.5L440 586.3L460 588.6L480 590.4L500 591.6L520 592L540 591.6L560 590.5L580 588.7L600 586.4L620 583.7L640 580.8L660 578L680 575.4L700 573.1L720 571.4L740 570.2L760 569.8L780 570L800 570.9L820 572.3L840 574.1L860 576.1L880 578.3L900 580.4L920 582.4L940 584L960 585.2L980 586L1000 586.4L1020 586.3L1040 585.8" opacity="0.1"/></g><path d="M-20 515L0 517.5L20 519.4L40 520.6L60 520.8L80 520L100 518.2L120 515.3L140 511.7L160 507.3L180 502.6L200 497.8L220 493.3L240 489.5L260 486.5L280 484.7L300 484.2L320 485.2L340 487.5L360 491.2L380 495.9L400 501.4L420 507.3L440 513.1L460 518.6L480 523.3L500 526.9L520 529.2L540 529.9L560 529.1L580 526.8L600 523.3L620 518.6L640 513.3L660 507.6L680 502L700 496.9L720 492.4L740 489.1L760 486.9L780 486.1L800 486.6L820 488.3L840 491L860 494.5L880 498.5L900 502.7L920 506.8L940 510.6L960 513.7L980 516L1000 517.5L1020 518.1L1040 517.8" fill="none" stroke="#e9c98f" stroke-width="2.200" opacity="0.6"/>'],
  learn: ['0 0 700 600', '<defs><linearGradient id="kdA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3f1c"/><stop offset="0.6" stop-color="#4a2a13"/><stop offset="1" stop-color="#351c0d"/></linearGradient><radialGradient id="kdB" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd590" stop-opacity="0.75"/><stop offset="0.45" stop-color="#f2ae5c" stop-opacity="0.28"/><stop offset="1" stop-color="#f2ae5c" stop-opacity="0"/></radialGradient><linearGradient id="kdC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a15a"/><stop offset="1" stop-color="#9a6330"/></linearGradient><linearGradient id="kdD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf5e4"/><stop offset="1" stop-color="#e6d8b8"/></linearGradient><linearGradient id="kdE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8267"/><stop offset="1" stop-color="#0f4a3a"/></linearGradient></defs><rect width="700" height="600" fill="url(#kdA)"/><g fill="none" stroke="#ffd9a0" stroke-width="1.300" opacity=".10"><path d="M-40 600V170C-40 132.8 -5.2 78 20 60C45.2 78 80 132.8 80 170V600z"/><path d="M-30 600V170C-30 139 -1 88.5 20 73.5C41 88.5 70 139 70 170V600z"/><path d="M100 600V170C100 132.8 134.8 78 160 60C185.2 78 220 132.8 220 170V600z"/><path d="M110 600V170C110 139 139 88.5 160 73.5C181 88.5 210 139 210 170V600z"/><path d="M240 600V170C240 132.8 274.8 78 300 60C325.2 78 360 132.8 360 170V600z"/><path d="M250 600V170C250 139 279 88.5 300 73.5C321 88.5 350 139 350 170V600z"/><path d="M380 600V170C380 132.8 414.8 78 440 60C465.2 78 500 132.8 500 170V600z"/><path d="M390 600V170C390 139 419 88.5 440 73.5C461 88.5 490 139 490 170V600z"/><path d="M520 600V170C520 132.8 554.8 78 580 60C605.2 78 640 132.8 640 170V600z"/><path d="M530 600V170C530 139 559 88.5 580 73.5C601 88.5 630 139 630 170V600z"/><path d="M660 600V170C660 132.8 694.8 78 720 60C745.2 78 780 132.8 780 170V600z"/><path d="M670 600V170C670 139 699 88.5 720 73.5C741 88.5 770 139 770 170V600z"/></g><circle cx="560" cy="150" r="250" fill="url(#kdB)"/><path d="M0 330c200-24 500-24 700 0v270H0z" fill="#241207" opacity=".34"/><ellipse cx="560" cy="330" rx="125" ry="13" fill="#1a0c04" opacity=".5"/><g transform="rotate(-7 552 190)"><path fill="#7a4b20" d="M530 38h44v20h10v14h-64V58h10z"/><path fill="url(#kdC)" d="M488 66h128a14 14 0 0 1 14 14v196c0 34-40 40-78 58-38-18-78-24-78-58V80a14 14 0 0 1 14-14z"/><path fill="url(#kdD)" d="M494 84h116v186c0 22-30 28-58 41-28-13-58-19-58-41z"/><path fill="none" stroke="#c4914e" stroke-width="2.200" d="M502 92h100v176c0 16-25 21-50 33-25-12-50-17-50-33z"/><g stroke-width="6.500" stroke-linecap="round"><path d="M590 112H514" stroke="#1f6b54"/><path d="M590 136H514" stroke="#1f6b54"/><path d="M590 160H514" stroke="#1f6b54"/><path d="M590 184H514" stroke="#1f6b54"/><path d="M590 208H540" stroke="#c4914e"/><path d="M590 232H514" stroke="#d9cba9"/><path d="M590 256H524" stroke="#d9cba9"/></g></g><path fill="#123f33" d="M624 296h50l5 34a8 8 0 0 1-8 9h-44a8 8 0 0 1-8-9z"/><path fill="url(#kdE)" d="M620 290h58v11h-58z"/><path fill="#e2b877" d="M626 312h47l1.500 8h-50z"/><path stroke="#e2b877" stroke-width="7" stroke-linecap="round" d="M648 292 672 186"/><path stroke="#2f8267" stroke-width="7" stroke-linecap="round" d="M665 217 672 186"/><circle cx="469" cy="161.5" r="1.6" fill="#ffe2ae" opacity="0.6"/><circle cx="581.5" cy="37" r="1" fill="#ffe2ae" opacity="0.7"/><circle cx="475.2" cy="80.9" r="2.6" fill="#ffe2ae" opacity="0.5"/><circle cx="642.6" cy="143.9" r="2" fill="#ffe2ae" opacity="0.3"/><circle cx="584.1" cy="245.7" r="1.8" fill="#ffe2ae" opacity="0.7"/><circle cx="594.7" cy="36.6" r="2.2" fill="#ffe2ae" opacity="0.6"/><circle cx="487.4" cy="28.1" r="2.4" fill="#ffe2ae" opacity="0.5"/><circle cx="608.5" cy="248.5" r="2.1" fill="#ffe2ae" opacity="0.8"/><circle cx="514.5" cy="228.2" r="1.7" fill="#ffe2ae" opacity="0.8"/><circle cx="654.9" cy="45.3" r="1.2" fill="#ffe2ae" opacity="0.4"/><circle cx="680" cy="133.4" r="2" fill="#ffe2ae" opacity="0.4"/><circle cx="547.1" cy="120.3" r="1.6" fill="#ffe2ae" opacity="0.6"/><circle cx="569.4" cy="255.1" r="2.1" fill="#ffe2ae" opacity="0.8"/><circle cx="648.4" cy="277.7" r="2.1" fill="#ffe2ae" opacity="0.3"/><circle cx="649.6" cy="270.8" r="2.4" fill="#ffe2ae" opacity="0.6"/><circle cx="607" cy="74.9" r="2.3" fill="#ffe2ae" opacity="0.6"/><circle cx="482.6" cy="36.5" r="2.4" fill="#ffe2ae" opacity="0.8"/><circle cx="425.7" cy="228.2" r="1.7" fill="#ffe2ae" opacity="0.3"/><circle cx="485.2" cy="219.9" r="2.4" fill="#ffe2ae" opacity="0.3"/><circle cx="578.2" cy="31.7" r="2.1" fill="#ffe2ae" opacity="0.4"/><circle cx="655.5" cy="275" r="1.8" fill="#ffe2ae" opacity="0.8"/><circle cx="489.8" cy="40" r="2" fill="#ffe2ae" opacity="0.3"/>'],
  mine: ['0 0 700 600', '<defs><linearGradient id="keA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a2b50"/><stop offset="1" stop-color="#2f1530"/></linearGradient><radialGradient id="keB" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffb7a0" stop-opacity="0.42"/><stop offset="1" stop-color="#ffb7a0" stop-opacity="0"/></radialGradient><radialGradient id="keC" cx="0.36" cy="0.32" r="0.75"><stop offset="0" stop-color="#f29a72" stop-opacity="1"/><stop offset="0.6" stop-color="#c4513f" stop-opacity="1"/><stop offset="1" stop-color="#7c2537" stop-opacity="1"/></radialGradient><linearGradient id="keD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fb48f"/><stop offset="1" stop-color="#2f6b56"/></linearGradient><linearGradient id="keE" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2b877"/><stop offset="1" stop-color="#9a6a35"/></linearGradient></defs><rect width="700" height="600" fill="url(#keA)"/><circle cx="540" cy="150" r="230" fill="url(#keB)"/><path fill="none" stroke="#a06a4a" stroke-width="9" stroke-linecap="round" d="M720 36C640 30 590 60 540 66S420 60 372 96"/><path fill="none" stroke="#a06a4a" stroke-width="5.500" stroke-linecap="round" d="M604 50c-10 34-6 58-22 84M500 66c-8 26-2 44-14 62M662 34c10 40 4 66 10 88M430 72c-6 10-18 20-30 24"/><g transform="translate(376 94) rotate(150) scale(0.9)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(396 82) rotate(205) scale(0.8)"><path fill="url(#keE)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(410 86) rotate(110) scale(0.9)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(446 68) rotate(250) scale(0.95)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(470 64) rotate(128) scale(0.8)"><path fill="url(#keE)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(516 66) rotate(262) scale(0.9)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(536 68) rotate(60) scale(0.9)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(566 60) rotate(285) scale(1)"><path fill="url(#keE)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(596 54) rotate(235) scale(0.8)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(622 46) rotate(40) scale(1)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(640 40) rotate(300) scale(0.9)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(666 36) rotate(140) scale(1)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(690 34) rotate(60) scale(0.9)"><path fill="url(#keE)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(590 100) rotate(20) scale(0.8)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(596 92) rotate(168) scale(0.8)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(494 96) rotate(170) scale(0.7)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(492 98) rotate(12) scale(0.8)"><path fill="url(#keE)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(670 86) rotate(10) scale(0.7)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(668 80) rotate(175) scale(0.8)"><path fill="url(#keD)" d="M0 0C14-15 38-16 54 0 38 14 14 13 0 0z"/><path d="M4 0h44" stroke="#fff" stroke-opacity=".28" stroke-width="1.600"/></g><g transform="translate(580 170)"><circle r="62.9" fill="url(#keB)"/><circle r="37" fill="url(#keC)"/><path fill="#8c2f3a" d="M-11.1 32.56l-4.4399999999999995 15.54 8.879999999999999 -6.66 6.66 8.879999999999999 6.66 -8.879999999999999 8.879999999999999 6.66 -4.4399999999999995 -15.54z"/><path fill="none" stroke="#ffd9c0" stroke-width="3.7" stroke-linecap="round" opacity=".7" d="M-20.720000000000002 -7.4a22.2 22.2 0 0 1 13.32 -14.06"/></g><g transform="translate(484 158)"><circle r="47.6" fill="url(#keB)"/><circle r="28" fill="url(#keC)"/><path fill="#8c2f3a" d="M-8.4 24.64l-3.36 11.76 6.72 -5.04 5.04 6.72 5.04 -6.72 6.72 5.04 -3.36 -11.76z"/><path fill="none" stroke="#ffd9c0" stroke-width="2.8000000000000003" stroke-linecap="round" opacity=".7" d="M-15.680000000000001 -5.6000000000000005a16.8 16.8 0 0 1 10.08 -10.64"/></g><g transform="translate(672 152)"><circle r="51.0" fill="url(#keB)"/><circle r="30" fill="url(#keC)"/><path fill="#8c2f3a" d="M-9.0 26.4l-3.5999999999999996 12.6 7.199999999999999 -5.3999999999999995 5.3999999999999995 7.199999999999999 5.3999999999999995 -7.199999999999999 7.199999999999999 5.3999999999999995 -3.5999999999999996 -12.6z"/><path fill="none" stroke="#ffd9c0" stroke-width="3.0" stroke-linecap="round" opacity=".7" d="M-16.8 -6.0a18.0 18.0 0 0 1 10.799999999999999 -11.4"/></g><circle cx="411.6" cy="292.8" r="1.2" fill="#ffd9c0" opacity="0.6"/><circle cx="360.7" cy="157" r="2.6" fill="#ffd9c0" opacity="0.3"/><circle cx="561.1" cy="197.2" r="1.7" fill="#ffd9c0" opacity="0.5"/><circle cx="399.2" cy="267.8" r="1.1" fill="#ffd9c0" opacity="0.3"/><circle cx="337.2" cy="160.7" r="1.7" fill="#ffd9c0" opacity="0.7"/><circle cx="466.5" cy="131.6" r="1.4" fill="#ffd9c0" opacity="0.7"/><circle cx="352.7" cy="227.8" r="1.6" fill="#ffd9c0" opacity="0.6"/><circle cx="451.8" cy="241.3" r="1.8" fill="#ffd9c0" opacity="0.6"/><circle cx="654.5" cy="220.5" r="1.2" fill="#ffd9c0" opacity="0.2"/><circle cx="670.6" cy="202.8" r="1.3" fill="#ffd9c0" opacity="0.7"/><circle cx="538.4" cy="248.5" r="2.4" fill="#ffd9c0" opacity="0.4"/><circle cx="458.4" cy="276.8" r="1.2" fill="#ffd9c0" opacity="0.6"/><circle cx="365.1" cy="241.1" r="2.1" fill="#ffd9c0" opacity="0.7"/><circle cx="633.7" cy="205.7" r="1.3" fill="#ffd9c0" opacity="0.3"/><circle cx="520.3" cy="206.9" r="1.1" fill="#ffd9c0" opacity="0.7"/><circle cx="512.7" cy="243.2" r="1.4" fill="#ffd9c0" opacity="0.3"/><circle cx="334.3" cy="175.2" r="1.4" fill="#ffd9c0" opacity="0.4"/><circle cx="465.7" cy="268.5" r="2.4" fill="#ffd9c0" opacity="0.3"/><circle cx="472.7" cy="141.6" r="2.1" fill="#ffd9c0" opacity="0.7"/><circle cx="402.7" cy="255.6" r="1.5" fill="#ffd9c0" opacity="0.2"/><circle cx="605.1" cy="174.9" r="1.3" fill="#ffd9c0" opacity="0.4"/><circle cx="413.4" cy="187.9" r="1.7" fill="#ffd9c0" opacity="0.4"/><circle cx="541.9" cy="164.9" r="1.2" fill="#ffd9c0" opacity="0.2"/><circle cx="368.3" cy="209" r="1.6" fill="#ffd9c0" opacity="0.6"/><circle cx="511.8" cy="244.6" r="2.6" fill="#ffd9c0" opacity="0.2"/><circle cx="336.1" cy="136.7" r="1.6" fill="#ffd9c0" opacity="0.5"/>']
};
const KN_CART = '<svg viewBox="0 0 352 112" class="kn-cart" aria-hidden="true"><rect class="f" x="1.500" y="1.500" width="349" height="109" rx="3"/><g class="l"><rect x="1.500" y="1.500" width="349" height="109" rx="3" stroke-width="2"/><rect x="6.500" y="6.500" width="339" height="99" rx="1.500"/><path d="M6.5 23.5c9 0 17 -8 17 -17M6.5 16.5c5 0 10 -5 10 -10"/><circle class="g" cx="10.5" cy="10.5" r="1.500"/><path d="M6.5 88.5c9 0 17 8 17 17M6.5 95.5c5 0 10 5 10 10"/><circle class="g" cx="10.5" cy="101.5" r="1.500"/><path d="M345.5 23.5c-9 0 -17 -8 -17 -17M345.5 16.5c-5 0 -10 -5 -10 -10"/><circle class="g" cx="341.5" cy="10.5" r="1.500"/><path d="M345.5 88.5c-9 0 -17 8 -17 17M345.5 95.5c-5 0 -10 5 -10 10"/><circle class="g" cx="341.5" cy="101.5" r="1.500"/><path class="p" d="M85 16H267A11 11 0 0 0 278 27V41A15 15 0 0 1 278 71V85A11 11 0 0 0 267 96H85A11 11 0 0 0 74 85V71A15 15 0 0 1 74 41V27A11 11 0 0 0 85 16z"/><path d="M89 20H263A11 11 0 0 0 274 31V42.4A13.6 13.6 0 0 1 274 69.6V81A11 11 0 0 0 263 92H89A11 11 0 0 0 78 81V69.6A13.6 13.6 0 0 1 78 42.4V31A11 11 0 0 0 89 20z" stroke-width=".8"/><g class="kn-med" style="transform-origin:39px 56.0px"><path class="f" d="M66 56A7.5 7.5 0 0 1 62.4 69.5A7.5 7.5 0 0 1 52.5 79.4A7.5 7.5 0 0 1 39 83A7.5 7.5 0 0 1 25.5 79.4A7.5 7.5 0 0 1 15.6 69.5A7.5 7.5 0 0 1 12 56A7.5 7.5 0 0 1 15.6 42.5A7.5 7.5 0 0 1 25.5 32.6A7.5 7.5 0 0 1 39 29A7.5 7.5 0 0 1 52.5 32.6A7.5 7.5 0 0 1 62.4 42.5A7.5 7.5 0 0 1 66 56z"/><path d="M66 56A7.5 7.5 0 0 1 62.4 69.5A7.5 7.5 0 0 1 52.5 79.4A7.5 7.5 0 0 1 39 83A7.5 7.5 0 0 1 25.5 79.4A7.5 7.5 0 0 1 15.6 69.5A7.5 7.5 0 0 1 12 56A7.5 7.5 0 0 1 15.6 42.5A7.5 7.5 0 0 1 25.5 32.6A7.5 7.5 0 0 1 39 29A7.5 7.5 0 0 1 52.5 32.6A7.5 7.5 0 0 1 62.4 42.5A7.5 7.5 0 0 1 66 56z"/><circle cx="39" cy="56.0" r="22.500"/><path d="M59 56L53.1 61.9L53.1 70.1L44.9 70.1L39 76L33.1 70.1L24.9 70.1L24.9 61.9L19 56L24.9 50.1L24.9 41.9L33.1 41.9L39 36L44.9 41.9L53.1 41.9L53.1 50.1z"/><path d="M51.5 61.2L46.3 63.3L44.2 68.5L39 66.3L33.8 68.5L31.7 63.3L26.5 61.2L28.7 56L26.5 50.8L31.7 48.7L33.8 43.5L39 45.7L44.2 43.5L46.3 48.7L51.5 50.8L49.3 56z"/><circle class="g" cx="39" cy="56.0" r="4.200"/><circle class="g" cx="55.3" cy="62.7" r="1.300"/><circle class="g" cx="45.7" cy="72.3" r="1.300"/><circle class="g" cx="32.3" cy="72.3" r="1.300"/><circle class="g" cx="22.7" cy="62.7" r="1.300"/><circle class="g" cx="22.7" cy="49.3" r="1.300"/><circle class="g" cx="32.3" cy="39.7" r="1.300"/><circle class="g" cx="45.7" cy="39.7" r="1.300"/><circle class="g" cx="55.3" cy="49.3" r="1.300"/></g><g class="kn-med" style="transform-origin:313px 56.0px"><path class="f" d="M340 56A7.5 7.5 0 0 1 336.4 69.5A7.5 7.5 0 0 1 326.5 79.4A7.5 7.5 0 0 1 313 83A7.5 7.5 0 0 1 299.5 79.4A7.5 7.5 0 0 1 289.6 69.5A7.5 7.5 0 0 1 286 56A7.5 7.5 0 0 1 289.6 42.5A7.5 7.5 0 0 1 299.5 32.6A7.5 7.5 0 0 1 313 29A7.5 7.5 0 0 1 326.5 32.6A7.5 7.5 0 0 1 336.4 42.5A7.5 7.5 0 0 1 340 56z"/><path d="M340 56A7.5 7.5 0 0 1 336.4 69.5A7.5 7.5 0 0 1 326.5 79.4A7.5 7.5 0 0 1 313 83A7.5 7.5 0 0 1 299.5 79.4A7.5 7.5 0 0 1 289.6 69.5A7.5 7.5 0 0 1 286 56A7.5 7.5 0 0 1 289.6 42.5A7.5 7.5 0 0 1 299.5 32.6A7.5 7.5 0 0 1 313 29A7.5 7.5 0 0 1 326.5 32.6A7.5 7.5 0 0 1 336.4 42.5A7.5 7.5 0 0 1 340 56z"/><circle cx="313" cy="56.0" r="22.500"/><path d="M333 56L327.1 61.9L327.1 70.1L318.9 70.1L313 76L307.1 70.1L298.9 70.1L298.9 61.9L293 56L298.9 50.1L298.9 41.9L307.1 41.9L313 36L318.9 41.9L327.1 41.9L327.1 50.1z"/><path d="M325.5 61.2L320.3 63.3L318.2 68.5L313 66.3L307.8 68.5L305.7 63.3L300.5 61.2L302.7 56L300.5 50.8L305.7 48.7L307.8 43.5L313 45.7L318.2 43.5L320.3 48.7L325.5 50.8L323.3 56z"/><circle class="g" cx="313" cy="56.0" r="4.200"/><circle class="g" cx="329.3" cy="62.7" r="1.300"/><circle class="g" cx="319.7" cy="72.3" r="1.300"/><circle class="g" cx="306.3" cy="72.3" r="1.300"/><circle class="g" cx="296.7" cy="62.7" r="1.300"/><circle class="g" cx="296.7" cy="49.3" r="1.300"/><circle class="g" cx="306.3" cy="39.7" r="1.300"/><circle class="g" cx="319.7" cy="39.7" r="1.300"/><circle class="g" cx="329.3" cy="49.3" r="1.300"/></g><path d="M88 11.500h24M88 100.5h24" stroke-width=".8"/><path d="M240 11.500h24M240 100.5h24" stroke-width=".8"/></g></svg>';
const KN_ROZ = 'M94 50A12.5 12.5 0 0 1 88.1 72A12.5 12.5 0 0 1 72 88.1A12.5 12.5 0 0 1 50 94A12.5 12.5 0 0 1 28 88.1A12.5 12.5 0 0 1 11.9 72A12.5 12.5 0 0 1 6 50A12.5 12.5 0 0 1 11.9 28A12.5 12.5 0 0 1 28 11.9A12.5 12.5 0 0 1 50 6A12.5 12.5 0 0 1 72 11.9A12.5 12.5 0 0 1 88.1 28A12.5 12.5 0 0 1 94 50z';
let knUid = 0;
const knScene = (k, fit = "xMaxYMin meet", vb) => { const u = "u" + ++knUid; return `<svg class="kn-scene" viewBox="${vb || KN_SCENE[k][0]}" preserveAspectRatio="${fit}" aria-hidden="true">${KN_SCENE[k][1].replace(/id="k/g, `id="${u}k`).replace(/url\(#k/g, `url(#${u}k`)}</svg>`; };
// фон верхнего блока вкладки: свет, сцена или рамка страницы
const knArt = k => ({ 1: () => k === "mine" ? "" : `<i class="kn-glow" aria-hidden="true"></i>`, 2: () => k === "listen" ? `${knScene(k, "xMidYMax slice")}<i class="kn-moon" aria-hidden="true"></i>` : knScene(k), 3: () => `<i class="kn-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></i>` })[knVar()]();
const KN_CROP = { read: "432 300 248 248", listen: "480 330 230 230", learn: "432 40 270 270", mine: "440 40 250 250" };
const knPic = k => knVar() === "2" ? `<span class="kn-pic kn-t-${k}">${knScene(k, "xMidYMid slice", KN_CROP[k])}</span>` : `<span class="kn-pic">${knLineIc(k)}</span>`;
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
function knSheet(title, body, tab) {
  const again = !!knShut, close = openSheet(title, body), box = [...document.querySelectorAll(".auth-sheet")].pop();
  box.classList.add("kn-look", ...knLook(tab).split(" "));
  if (!again) history.pushState({ ...(history.state || {}), knSheet: 1 }, "");
  knShut = close;
  new MutationObserver((_, o) => { if (!box.classList.contains("out")) return; o.disconnect(); if (knShut !== close) return; knShut = null; if (history.state?.knSheet) history.back(); }).observe(box, { attributes: true, attributeFilter: ["class"] });
}
addEventListener("popstate", () => { if (knShut && !history.state?.knSheet) knShut(); });
// переход из окна заменяет его запись в истории: «Назад» с суры ведёт сразу в раздел
document.addEventListener("click", e => { const a = knShut && !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.target.closest?.(".auth-sheet a[href^='#/']"); if (!a) return; e.preventDefault(); const to = a.getAttribute("href"); location.replace(to); });

/* ── чтецы: на узком экране карусель, крупнее тот, кто в середине; на широком ряд, оживающий под мышкой ── */
function knVoices(only) { // only — сура, для которой выбирают голос; иначе продолжаем ту, что слушали
  let rid = S.listen.r, r = readerOf(rid), raf = 0, idle = 0;
  const k0 = READERS.indexOf(r), half = READERS.length >> 1, list = READERS.map((_, i) => READERS[(k0 - half + i + READERS.length) % READERS.length]); // выбранный — в середине, соседи с двух сторон
  const rail = h("div", { class: "kn-rail", role: "group", "aria-label": T("readers") }), who = h("div", { class: "kn-who" }), el = h("section", { class: "kn-voices" }, rail, who);
  const n = () => only || S.listen.s, playing = () => knLive() && S.listen.r === rid && S.listen.s === n();
  const toggle = () => { if (playing()) LP.a.pause(); else if (knLoaded() && S.listen.r === rid && S.listen.s === n() && LP.a.currentTime > 0 && !LP.a.ended) LP.a.play().catch(() => {}); else listenPlay(n(), rid); };
  const items = list.map(x => h("button", { type: "button", class: "kn-v", html: `<span class="kn-face"><i class="kn-wave"></i><i class="kn-wave"></i>${readerAva(x, "circle")}${knRing()}</span><small>${esc(knName(x).split(" ").pop())}</small>`, "aria-label": knName(x), onclick: () => { if (x !== r) { pick(x); center(x, true); } } }));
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
  const g = h("div", { class: "slist kn-list " + cls }), fill = (q, m) => { suraFilter(g, q, m); const ids = $$("a.sitem .rn", g).map(x => +x.textContent); if (ids.length) g.replaceChildren(...ids.map(n => row(suraBy(n)))); };
  const find = suraSearch(fill); find.classList.add("kn-find"); fill("", "all"); return [find, g];
}
const knLine = (s, sub, end, props) => h(props.href ? "a" : "button", { class: "kn-line", type: props.href ? null : "button", ...props, html: `<i>${s.n}</i><span><b>${esc(L(s.name))}</b><small>${esc(sub)}</small></span>${end}` });
const knAr = s => `<span class="ar${s.ar.length > 7 ? " long" : s.ar.length > 4 ? " mid" : ""}" lang="ar">${s.ar}</span>`;
const knWord = s => Math.max(...L(s.name).split(/[\s-]/).map(w => w.length)) > 8 ? "kn-lw" : ""; // длинное слово в имени — шрифт меньше
const knSubE = s => suraMemorized(s.n) ? knCount(s) : knMarks(s.n) ? LX("учу: ", "жаттаудамын: ", "ezberde: ") + knCount(s) : ayatN(s.c);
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
  const act = (k, t, sub, href, fn) => h(href ? "a" : "button", { class: "kn-act", href: href || null, type: href ? null : "button", onclick: fn || null, html: `${knPic(k)}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span>${icon("chev")}` });
  knSheet(L(s.name), h("div", { class: "kn-sheet" }, h("div", { class: "kn-top", html: `${knVar() === "2" ? knScene("read", "xMidYMid slice", "386 40 340 290") : knVar() === "3" ? KN_CART : knArt("read")}${knAr(s)}` }), h("p", { class: "muted" }, `${ayatN(s.c)} · ${T(s.p === "m" ? "mecca" : "medina")}`),
    act("read", knT.read(), here ? LX(`с ${S.last.a}-го аята`, `${S.last.a}-аяттан`, `${S.last.a}. ayetten`) : LX("с переводом и цветами таджвида", "аудармасымен, тәжуид түстерімен", "meal ve tecvid renkleriyle"), `#/sura/${s.n}${here ? "/" + S.last.a : ""}`),
    act("listen", knT.listen(), LX("выбрать чтеца", "қариды таңдау", "kurrayı seç"), null, () => knHear(s)),
    act("learn", knT.learn(), suraMemorized(s.n) ? knCount(s) : m ? LX(`выучено ${m} из ${s.c}`, `жатталғаны ${m} / ${s.c}`, `${m} / ${s.c} ezberlendi`) : LX("по одному аяту", "бір аяттан", "ayet ayet"), `#/sura/${s.n}/hifz`)), "read");
}
function knHear(s) { const V = knVoices(s.n); knSheet(knT.listen(), h("div", { class: "kn-box kn-big-sheet kn-one" }, knHero("listen", V.el)), "listen"); } // чтецы для одной суры

/* ── временный переключатель вариантов ── */
function knSwitch() {
  const cur = knVar(), to = (k, set) => { window.scrollTo(0, 0); set(); if (routeHash() !== "#/suras") replaceRouteHash("#/suras"); route(); };
  return h("div", { class: "kn-sw" }, h("span", {}, LX("Вид", "Түрі", "Görünüm")), h("div", { role: "group" }, ["1", "2", "3"].map(k => h("button", { type: "button", "aria-pressed": String(k === cur), onclick: () => k !== cur && to(k, () => knSet(KN_VAR, k)) }, k))),
    h("button", { type: "button", class: "kn-off", onclick: () => to("", () => { KN = false; knClear(); }) }, LX("Вернуть прежний", "Бұрынғысын қайтару", "Eskisine dön")));
}
const knBox = (v, cls, ...head) => { const box = h("div", { class: "kn-box " + cls }); v.append(knSwitch(), ...head, box); return box; };
const KN_TABS = [["read", "#/suras"], ["listen", "#/listen"], ["learn", "#/suras/hifz"], ["mine", "#/bookmarks"]];
const knTabs = cur => { const nav = h("nav", { class: "kn-tabs", "aria-label": LX("Разделы Корана", "Құран бөлімдері", "Kur’an bölümleri") });
  nav.append(...KN_TABS.map(([k, href]) => h("a", { href, "aria-current": k === cur ? "page" : null, html: k === "learn" ? `<span class="kn-l">${esc(knT.learn())}</span><span class="kn-s">${esc(LX("Учить", "Жаттау", "Ezberle"))}</span>` : esc(knT[k]()), onclick: e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); const a = e.currentTarget; if (a.getAttribute("aria-current")) return;
    $$("a", nav).forEach(x => x.removeAttribute("aria-current")); a.setAttribute("aria-current", "page"); window.scrollTo(0, 0); replaceRouteHash(href); route(); // вкладка не добавляет шаг «назад»
  } }))); return nav; };
const knHead2 = cur => h("header", { class: "phead kn-head2" }, h("h1", {}, T("suras")), knTabs(cur));
const knHero = (k, ...x) => { const b = h("section", { class: `kn-hero kn-h-${k}`, html: knArt(k) }); b.append(...x); return b; };
function pageKoran(v, page) {
  KN_ON.clear(); onListenChange = () => KN_ON.forEach(f => f());
  if (page === "hifz") page = "learn"; if (page && !["read", "listen", "learn"].includes(page)) return notFound(v);
  const cur = page || "read", X = knState(), box = h("div", { class: "kn-box" });
  v.classList.add("kn-page", "kn-look", ...knLook(cur).split(" ")); v.append(knSwitch(), knHead2(cur), box);
  if (cur === "read") {
    const s = X.read, top = knHero(cur, h("a", { class: `kn-resume ${knWord(s)}`, href: knReadHref(X), html: `<div><small>${esc(X.ayah ? LX("Вы остановились", "Тоқтаған жеріңіз", "Kaldığınız yer") : LX("Начните отсюда", "Осыдан бастаңыз", "Buradan başlayın"))}</small><b>${esc(L(s.name))}</b><span class="kn-m">${esc(knAt(X))}</span><span class="kn-go">${esc(knGoRead(X))}${icon("arrow")}</span></div><span class="kn-name">${knVar() === "3" ? KN_CART : ""}${knAr(s)}</span>${knBar(X)}` }));
    box.append(top, ...knList(x => knLine(x, ayatN(x.c), knAr(x), { "aria-haspopup": "dialog", onclick: () => knSura(x) }), "kn-3col"));
  } else if (cur === "listen") { const V = knVoices(); box.append(knHero(cur, V.el), ...knPlayList(V)); box.lastChild.classList.add("kn-3col"); }
  else { const P = knPlan(); box.append(knHero(cur, knToday(), P.today), ...P.rest); }
}
// сохранённые аяты: тот же верх с вкладками, что у остальных
const knBack = v => {
  const head = v.querySelector(".phead"), bm = Object.keys(S.bm || {}).length, text = head?.querySelector("p"), pic = v.querySelector(".empty-pic .has-pic"); if (!head) return;
  v.classList.add("kn-page", "kn-look", ...knLook("mine").split(" "));
  const top = knHero("mine", h("div", { class: "kn-mine" }, h("span", { class: "kn-pic", html: knLineIc("mine") }), h("div", {}, h("b", {}, bm ? LX(`Сохранено: ${bm}`, `Сақталған: ${bm}`, `Kayıtlı: ${bm}`) : knT.mine()), text || "")));
  if (pic) pic.remove(); head.replaceWith(knSwitch(), knHead2("mine"), h("div", { class: "kn-box" }, top));
};
/* ═════════════ чтецы ═════════════ */
function pageReaders(v) {
  const ru = S.lang === "ru";
  v.append(pageHead(T("suras"), T("listenLead"), quranTabs("listen")));
  if (LP && LP.a.src) {
    const r = readerOf(S.listen.r), su = suraBy(S.listen.s);
    v.append(h("a", { class: "next", style: "margin-bottom:16px", href: `#/reader/${r.id}`, html: `${readerAva(r, "sm")}<div><small>${esc(LX("Сейчас звучит", "Қазір ойнап тұр", "Şimdi çalıyor"))}</small><b>${esc(L(su.name))} · ${esc(L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] }))}</b></div><span class="go">${icon("arrow")}</span>` }));
  }
  const g = h("div", { class: "readers reader-gallery" });
  READERS.forEach(r => {
    g.append(h("a", { class: "reader", href: `#/reader/${r.id}`, html:
      `${readerAva(r, "circle")}<div class="rd-t"><b>${esc(L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] }))}</b><small>${esc(L({ kk: r.c[0], ru: r.c[1], tr: r.c[2] }))}</small>
       <span class="rd-st">${r.v.map(([, st]) => `<i>${esc(L({ kk: STYLE[st][0], ru: STYLE[st][1], tr: STYLE[st][2] }).split(" — ")[0])}</i>`).join("")}</span></div><span class="go">${icon("arrow")}</span>` }));
  });
  v.append(g);
  // источник аудио и фото — в подвале сайта («Источники и благодарности», «Фото и лицензии»), не на странице выбора чтеца
}
function pageReader(v, id) {
  const r = READERS.find(x => x.id === id);
  if (!r) return notFound(v);
  const ru = S.lang === "ru";
  let rid = (r.v.find(x => x[0] === S.listen.r) || r.v[0])[0];
  const wrap = h("div", { class: "read" });
  wrap.append(h("div", { class: "crumbs", html: `<a href="#/listen">${esc(T("readers"))}</a><span>·</span><span>${esc(L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] }))}</span>` }),
    h("header", { class: "rd-head", html: `${readerAva(r, "lg")}<div><h1>${esc(L({ kk: r.n[0], ru: r.n[1], tr: r.n[2] }))}</h1><p class="muted">${esc(L({ kk: r.c[0], ru: r.c[1], tr: r.c[2] }))}</p></div>` }),
    h("p", { class: "rd-bio" }, L({ kk: r.b[0], ru: r.b[1], tr: r.b[2] })));
  if (r.v.length > 1) {
    const seg = h("div", { class: "seg rd-seg", role: "group", "aria-label": LX("Стиль чтения", "Оқу мәнері", "Okuma üslubu") });
    r.v.forEach(([vid, st]) => {
      const b = h("button", { "aria-pressed": String(vid === rid) }, L({ kk: STYLE[st][0], ru: STYLE[st][1], tr: STYLE[st][2] }));
      b.onclick = () => { rid = vid; $$("button", seg).forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (LP && LP.a.src && r.v.some(x => x[0] === S.listen.r)) listenPlay(S.listen.s, rid); fill(lastQ, lastM); };
      seg.append(b);
    });
    wrap.append(seg);
  } else wrap.append(h("p", { class: "pill primary", style: "margin-top:4px" }, L({ kk: STYLE[r.v[0][1]][0], ru: STYLE[r.v[0][1]][1], tr: STYLE[r.v[0][1]][2] })));
  const g = h("div", { class: "slist" });
  const fill = (q, m) => {
    suraFilter(g, q, m, () => null);
    $$("a.sitem", g).forEach(a => {
      const n = +a.querySelector(".rn").textContent;
      a.removeAttribute("href"); a.setAttribute("role", "button"); a.tabIndex = 0;
      const mine = LP && LP.a.src && S.listen.s === n && S.listen.r === rid;
      a.classList.toggle("now", !!mine);
      a.insertAdjacentHTML("beforeend", `<span class="lplay">${icon(mine && !LP.a.paused ? "pause" : "play")}</span>`);
      a.onclick = () => { if (mine) { LP.a.paused ? LP.a.play() : LP.a.pause(); } else listenPlay(n, rid); };
      a.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); a.click(); } };
    });
  };
  let lastQ = "", lastM = "all";
  wrap.append(h("h2", { style: "margin:22px 0 10px" }, LX("Все 114 сур", "114 сүренің бәрі", "114 surenin hepsi")), suraSearch((q, m) => { lastQ = q; lastM = m; fill(q, m); }), g);
  fill("", "all");
  onListenChange = () => fill(lastQ, lastM);
  v.append(wrap);
}

/* ═════════════ намаз ═════════════ */
let NZ = null;
const loadNZ = () => NZ || (NZ = fetchJSON("data/namaz.json").catch(e => { NZ = null; throw e; }));
const hisnURL = id => `https://www.hisnmuslim.com/audio/ar/${id}.mp3`;
function duaCard(t, opts = {}) {
  const ru = S.lang === "ru";
  const card = h("div", { class: "dua" });
  const head = h("div", { class: "dua-h" }, h("b", {}, L(t.t)));
  if (t.x) head.append(h("span", { class: "pill gold" }, t.x));
  card.append(head);
  if (t.quran) {
    const su = suraBy(t.quran.s), ay = SURA_D[t.quran.s] && SURA_D[t.quran.s].ayat[t.quran.a - 1];
    if (ay) { const at = ayahLine(su, ay); at.classList.add("dua-ar"); card.append(at, h("p", { class: "dua-tr" }, t.tl ? TLC(t.tl) : capFirst(TLC(ay.tr)))); }
    const m = h("p", { class: "dua-m" }, "…"); card.append(m);
    loadTl(t.quran.s).then(a => { m.textContent = a[t.quran.a - 1]; }).catch(() => { m.textContent = T("tlErr"); });
  } else {
    card.append(h("p", { class: "dua-ar", lang: "ar" }, t.ar), h("p", { class: "dua-tr" }, TLC(t.tl || t.tr)), h("p", { class: "dua-m" }, L(t.m)));
  }
  // длинные дуа (кунут, Аятуль-Курси…) — в аккуратной рамке фиксированной высоты, текст листается внутри
  const arLen = t.quran ? ((SURA_D[t.quran.s] && SURA_D[t.quran.s].ayat[t.quran.a - 1] || { sp: [] }).sp.map(x => x[0]).join("").length) : String(t.ar || "").length;
  if (arLen > 170 && card.querySelectorAll) {
    const body = h("div", { class: "dua-body" }); [...card.querySelectorAll(":scope > .dua-ar, :scope > .dua-tr, :scope > .dua-m")].forEach(e => body.append(e));
    card.insertBefore(body, card.children[1] || null); card.classList.add("dua-long");
  }
  if (t.note) card.append(h("p", { class: "dua-note", html: icon("bulb") + esc(L(t.note)) }));
  if (t.src) card.append(h("p", { class: "dua-src" }, L(t.src)));
  // живой голос: аяты — чтец (EveryAyah), дуа и зикры — запись из «Хиснуль-муслим»; синтезатор речи не используем
  const src = t.au ? ayahURL(t.au.s, t.au.a) : t.hm ? hisnURL(t.hm) : null;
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
  return h("picture", {}, h("source", { type: "image/webp", srcset: f + ".webp" }),
    h("img", { src: f + ".png", alt: mini ? "" : (g === "f" ? LX("Женщина", "Әйел", "Kadın") : LX("Мужчина", "Ер адам", "Erkek")) + " " + LX(...POSE_ALT[name]), width: mini ? "360" : "960", height: mini ? "313" : "660", decoding: "sync", decoding: "async" }));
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
  Object.values(POSE_TILE).forEach(n => u.push(`img/namaz/${g}-${n}-mini.webp`));
  STEP_IMG.flat(2).filter(x => typeof x === "string" && /^[a-z-]+$/.test(x)).forEach(n => u.push(`img/namaz/${g}-${n}.webp`));
  Object.values(g === "f" ? WD_IMG_F : WD_IMG).forEach(L => (L || []).forEach(x => u.push(`img/wudu/${x[0]}.webp`)));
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
  const head = h("div", { class: "nzt-h" }, h("b", {}, LX("Сегодня", "Бүгін", "Bugün") + (S.city ? " · " + S.city.title : "")), h("a", { href: "#/namaz/times" }, S.city ? LX("Подробнее", "Толығырақ", "Ayrıntılar") : LX("Выбрать город", "Қаланы таңдау", "Şehir seç")));
  box.append(head);
  const keys = ["fajr", "dhuhr", "asr", "maghrib", "isha"], fard = d.prayers.map(p => (p.r.find(([k]) => k === "f") || [0, 0])[1]);
  const rows = h("div", { class: "nzt-rows" }, keys.map((k, i) => h("a", { class: "nzt-r", href: "#/namaz/prayers", "data-k": k },
    h("b", {}, ptName(k)), h("span", { class: "num nzt-t" }, "—"), h("small", {}, LX(`${fard[i]} ${plRu(fard[i], "ракаат", "ракаата", "ракаатов")} фард`, `${fard[i]} рәкағат парыз`, `${fard[i]} rekât farz`)))));
  box.append(rows);
  if (S.city) {
    const now = cityNow(S.city);
    timesFor(S.city, now).then(t => { rows.querySelectorAll(".nzt-r").forEach(r => { r.querySelector(".nzt-t").textContent = t[r.dataset.k] || "—"; }); return nextPrayer(S.city); })
      .then(n => { if (n && n.today) rows.querySelector(`[data-k="${n.k}"]`)?.classList.add("on"); }).catch(() => {});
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
// TODO: переводы kk/tr для текстов шагов
// картинки шагов: иллюстрации из img/wudu (webp + png для старых браузеров), ленивая загрузка
const WD_IMG = {
  niyyah: [["01", "Мужчина у раковины держит правую ладонь у сердца"]],
  hands: [["02", "Мужчина моет кисти рук под струёй воды, растирая пальцы"]],
  mouth: [["03", "Мужчина подносит правой ладонью воду ко рту, левая рука на раковине"]],
  nose: [["04", "Мужчина подносит правой ладонью воду к носу"]],
  face: [["05", "Мужчина умывает лицо обеими ладонями"]],
  arms: [["06-pravaya", "Правая рука под струёй, левая ладонь моет её до локтя", "Правая рука"], ["06-levaya", "Левая рука под струёй, правая ладонь моет её до локтя", "Левая рука"]],
  head: [["07", "Мужчина без тюбетейки проводит мокрыми ладонями по голове"]],
  ears: [["08", "Мужчина протирает уши указательными пальцами"]],
  neck: [["09", "Мужчина, вид со спины, протирает шею сзади тыльной стороной пальцев"]],
  feet: [["10-pravaya", "Мужчина сидит на скамье и левой рукой моет правую стопу под краном", "Правая нога"], ["10-levaya", "Мужчина сидит на скамье и левой рукой моет левую стопу под краном", "Левая нога"]],
  dua: [["11", "Мужчина стоит с поднятыми ладонями и читает дуа"]],
};
const WD_IMG_F = {
  niyyah: [["zh-01", "Женщина в платке у раковины держит правую ладонь у сердца"]],
  hands: [["zh-02", "Женщина моет кисти рук под струёй воды"]],
  mouth: [["zh-03", "Женщина подносит правой ладонью воду ко рту"]],
  nose: [["zh-04", "Женщина подносит правой ладонью воду к носу"]],
  face: [["zh-05", "Женщина в платке умывает лицо обеими ладонями"]],
  arms: [["zh-06-pravaya", "Рука под струёй, другая ладонь моет её до локтя, рукав поднят", "Правая рука"], ["zh-06-levaya", "Вторая рука под струёй, ладонь моет её до локтя, рукав поднят", "Левая рука"]],
  head: [["zh-07", "Женщина в платке проводит мокрыми ладонями по голове", "На картинке ладони поверх платка, чтобы было видно движение. Протирают сами волосы: платок снимите или сдвиньте."]],
  ears: [["zh-08", "Женщина протирает уши, пальцы под платком"]],
  neck: [["zh-09", "Женщина протирает шею сзади, руки под платком"]],
  feet: [["zh-10-pravaya", "Женщина сидит на скамье и левой рукой моет правую стопу под краном", "Правая нога"], ["zh-10-levaya", "Женщина сидит на скамье и левой рукой моет левую стопу под краном", "Левая нога"]],
  dua: [["zh-11", "Женщина в платке стоит с поднятыми ладонями и читает дуа"]],
};
const wdPic = ([f, alt]) => h("picture", {}, h("source", { type: "image/webp", srcset: `img/wudu/${f}.webp` }),
  h("img", { src: `img/wudu/${f}.png`, alt, width: "960", height: "660", decoding: "sync" }));
function wdPics(k, g) {
  const L = (g === "f" ? WD_IMG_F : WD_IMG)[k];
  if (!L) return h("div", { class: "wd-pic-box wd-pic-ph", role: "img", "aria-label": "Картинка к этому шагу скоро появится", html: icon("drop") + "<span>Картинка скоро появится</span>" });
  if (L.length === 1) return L[0][2] ? h("figure", { class: "wd-pic1" }, h("div", { class: "wd-pic-box" }, wdPic(L[0])), h("figcaption", {}, L[0][2])) : h("div", { class: "wd-pic-box" }, wdPic(L[0]));
  return h("div", { class: "wd-pics2" }, L.map(x => h("figure", {}, h("div", { class: "wd-pic-box" }, wdPic(x)), h("figcaption", {}, x[2]))));
}
const WUDU = [
  { p: "niyyah", k: "s", t: "Намерение и «Бисмиллях»", d: "Намерьтесь в сердце совершить омовение ради Аллаха и скажите «Бисмилляхи». Вслух намерение произносить не нужно.", ar: "بِسْمِ ٱللَّٰهِ", tl: "Бисмилляхи" },
  { p: "hands", k: "s", x: 3, t: "Кисти рук", d: "Вымойте кисти до запястий, сначала правую. Промойте между пальцами.", m: "Свободное кольцо подвигайте. Тесное кольцо или часы сдвиньте обязательно, иначе вода не дойдёт до кожи.", w: "Свободные кольца и браслеты подвигайте. Тесные сдвиньте обязательно, иначе вода не дойдёт до кожи." },
  { p: "mouth", k: "s", x: 3, t: "Рот", d: "Каждый раз набирайте новую воду правой рукой и полощите весь рот. Желательно почистить зубы мисваком или пальцем.", n: "Если вы не поститесь, полощите тщательно, до горла. В пост — осторожно, чтобы вода не попала внутрь." },
  { p: "nose", k: "s", x: 3, t: "Нос", d: "Каждый раз новой водой: втяните воду в нос правой рукой и высморкайте её левой.", n: "Если вы не поститесь, втягивайте воду глубже. В пост — неглубоко." },
  { p: "face", k: "f", x: 3, t: "Лицо", d: "Вымойте всё лицо: от линии роста волос до низа подбородка и от уха до уха. Один раз полностью — фард, три раза — сунна.", m: "Кожу под редкой бородой и видимую часть густой бороды промыть обязательно. Провести мокрыми пальцами между волосками бороды — сунна.", w: "Уберите волосы с лица. Водостойкую косметику, которая не пропускает воду, смойте заранее." },
  { p: "arms", k: "f", x: 3, t: "Руки до локтей", d: "Вымойте правую руку от кончиков пальцев до локтя включительно, затем левую. Один раз полностью — фард, три раза — сунна. Промойте между пальцами.", m: "Тесное кольцо или часы сдвиньте обязательно: под ними кожа тоже должна намокнуть.", w: "Лак для ногтей не пропускает воду, и с ним омовение не засчитывается. Снимите его заранее, тесные кольца сдвиньте." },
  { p: "head", k: "f", x: 1, t: "Голова (масх)", d: "Проведите мокрыми руками по голове один раз. Обязательно протереть хотя бы четверть головы, по сунне — всю голову, ото лба к затылку.", m: "Протирают волосы, а не головной убор: тюбетейку или шапку снимите.", w: "Протирают сами волосы на голове, а не платок: снимите или сдвиньте его. Если протереть только косы ниже головы, это не засчитывается." },
  { p: "ears", k: "s", x: 1, t: "Уши", d: "Той же влагой, без новой воды, протрите уши: указательными пальцами внутри, большими пальцами снаружи." },
  { p: "neck", k: "m", x: 1, t: "Шея", d: "Тыльной стороной пальцев протрите шею сзади. Горло не протирают: так в сунне не делали." },
  { p: "feet", k: "f", x: 3, t: "Ноги до щиколоток", d: "Вымойте правую ногу до щиколотки включительно, затем левую. Один раз полностью — фард, три раза — сунна. Ногу мойте левой рукой. Мизинцем левой руки промойте между пальцами ног: начните с мизинца правой ноги, закончите мизинцем левой.", n: "Обычные носки и колготки снимите. Протирать вместо мытья можно кожаные носки-махси и плотные носки, если они отвечают условиям (уточните у имама)." },
  { p: "dua", k: "s", t: "Дуа после омовения", d: "Произнесите свидетельство веры. Можно добавить мольбу из хадиса ат-Тирмизи.", ar: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، ٱللَّٰهُمَّ ٱجْعَلْنِي مِنَ ٱلتَّوَّابِينَ وَٱجْعَلْنِي مِنَ ٱلْمُتَطَهِّرِينَ", tl: "Ашхаду ан ля иляха илляЛлаху вахдаху ля шарика лях, ва ашхаду анна Мухаммадан ‘абдуху ва расулюх. Аллахумма-дж‘альни мина-т-таууабина ва-дж‘альни мина-ль-мутатаххирин", src: "Муслим (234), ат-Тирмизи (55)" },
];
const WUDU_BREAKS = [
  "Всё, что выходит из двух путей: моча, кал, газы",
  "Кровь или гной, вытекшие за пределы раны",
  "Рвота полным ртом",
  "Сон лёжа, на боку или облокотившись",
  "Потеря сознания, обморок, опьянение",
  "Громкий смех во время намаза с поклонами (у взрослого)",
];
const WUDU_BREAKS_W = "Начало месячных (хайд) или послеродовых выделений (нифас). В эти дни намаз не совершают, а после них нужно полное омовение — гусль.";
function nzWudu(v) {
  const box = h("div", { class: "wd-page" });
  const kind = { f: ["Фард", "обязательно"], s: ["Сунна", ""], m: ["Желательно", ""] };
  // переключатель «Мужчины / Женщины» общий с главным экраном намаза (S.nzg): картинки и пояснения по выбору
  const draw = () => {
    const g = S.nzg === "f" ? "f" : "m";
    const out = [];
    out.push(h("div", { class: "wd-legend" }, h("span", {}, h("span", { class: "pill gold" }, "Фард"), h("small", {}, "без этого омовение не засчитывается")), h("span", {}, h("span", { class: "pill" }, "Сунна"), h("small", {}, "так делал Пророк ﷺ")), h("span", {}, h("span", { class: "wd-x num" }, "×3"), h("small", {}, "по сунне; обязательное — промыть один раз полностью"))));
    const ol = h("ol", { class: "wd-steps" });
    WUDU.forEach((st, i) => {
      const li = h("li", { class: st.k === "f" ? "wd-fard" : "" },
        h("div", { class: "wd-st-h" }, h("i", { class: "num" }, String(i + 1)), h("h3", {}, st.t),
          h("span", { class: "wd-tags" }, st.x ? h("span", { class: "wd-x num" }, "×" + st.x) : null, h("span", { class: "pill" + (st.k === "f" ? " gold" : "") }, kind[st.k][0]))),
        wdPics(st.p, g),
        h("p", { class: "wd-d" }, st.d),
        st.ar ? h("p", { class: "wd-ar", lang: "ar", dir: "rtl" }, st.ar) : null,
        st.tl ? h("p", { class: "wd-tl" }, st.tl + (st.src ? " · " + st.src : "")) : null,
        st.n ? h("p", { class: "wd-note", html: icon("bulb") + `<span>${esc(st.n)}</span>` }) : null,
        st[g === "f" ? "w" : "m"] ? h("p", { class: "wd-note " + (g === "f" ? "w" : "m"), html: icon("user") + `<span><b>${g === "f" ? "Для женщин" : "Для мужчин"}:</b> ${esc(st[g === "f" ? "w" : "m"])}</span>` }) : null);
      ol.append(li);
    });
    out.push(ol,
      h("p", { class: "wd-order muted small", html: icon("bulb") + esc("Порядок, как здесь, — сунна. Каждую часть мойте сразу после предыдущей, пока та не высохла.") }),
      h("div", { class: "wd-more" },
        h("section", { class: "wd-card" }, h("h2", {}, "Что нарушает омовение"),
          h("ul", { class: "wd-list" }, WUDU_BREAKS.map(t => h("li", {}, t)), g === "f" ? h("li", { class: "wd-w" }, WUDU_BREAKS_W) : null),
          h("p", { class: "muted small" }, "Прикосновение к человеку другого пола омовение не нарушает (ханафитский мазхаб).")),
        h("section", { class: "wd-card" }, h("h2", {}, "Источники"),
          h("ul", { class: "wd-list wd-src" }, [
            "Коран, сура «Аль-Маида», 5:6 — четыре обязательных действия",
            "Омовение Усмана — аль-Бухари (159), Муслим (226)",
            "Дуа после омовения — Муслим (234)",
            "Мольба «Аллахумма-дж‘альни…» — ат-Тирмизи (55); оценку хадиса учёные дают разную",
            "Мизинец левой руки между пальцами ног — «Радд аль-Мухтар» (1/238)",
            "Ханафитский фикх: «Мухтасар аль-Кудури», «Нур аль-Идах», «Мараки аль-Фалях», «аль-Фатава аль-Хиндийя»",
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
function nzPrayers(v, d) {
  v.append(backHead("#/namaz", LX("Пять намазов", "Бес уақыт намаз", "Beş vakit namaz"), LX("Сколько ракаатов в каждом намазе?", "Әр намаз неше рәкағат?", "Her namaz kaç rekât?")));
  // таблица: сунна до · фард · сунна после · витр · всего
  const sn = LX("Сунна", "Сүннет", "Sünnet");
  const cols = [["sb", sn, LX("до", "алдында", "önce")], ["f", LX("Фард", "Парыз", "Farz")], ["sa", sn, LX("после", "кейін", "sonra")], ["w", LX("Витр", "Үтір", "Vitir")], ["all", LX("Всего", "Жалпы", "Toplam")]];
  const rowOf = p => { const o = { sb: 0, f: 0, sa: 0, w: 0 }; let seenF = false;
    p.r.forEach(([k, n]) => { if (k === "f") { o.f += n; seenF = true; } else if (k === "s") o[seenF ? "sa" : "sb"] += n; else o.w += n; });
    o.all = o.sb + o.f + o.sa + o.w; return o; };
  const sum = { sb: 0, f: 0, sa: 0, w: 0, all: 0 };
  const cell = (k, n) => `<td class="rk-${k}">${n ? `<span class="num">${n}</span>` : `<i>—</i>`}</td>`;
  const rows = d.prayers.map(p => { const o = rowOf(p); for (const k in sum) sum[k] += o[k];
    const [main, sub] = L(p.n).split(/\s*\(/);
    return `<tr><th scope="row"><b>${esc(main)}</b>${sub ? `<small>${esc(sub.replace(")", ""))}</small>` : ""}</th>${cols.map(([k]) => cell(k, o[k])).join("")}</tr>`; }).join("");
  v.append(h("div", { class: "rk-wrap", html: `<table class="rk"><thead><tr><th></th>${cols.map(([k, t, u]) => `<th class="rk-${k}" scope="col">${esc(t)}${u ? `<small>${esc(u)}</small>` : ""}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows}</tbody><tfoot><tr><th scope="row">${esc(LX("За день", "Күніне", "Günde"))}</th>${cols.map(([k]) => cell(k, sum[k])).join("")}</tr></tfoot></table>` }));
  v.append(h("p", { class: "muted small rk-note" }, LX("Читаются по порядку слева направо: сначала сунна, затем фард, затем сунна после него.", "Солдан оңға қарай ретімен оқылады: алдымен сүннет, сосын парыз, одан кейін соңғы сүннет.", "Soldan sağa sırayla kılınır: önce sünnet, sonra farz, ardından son sünnet.")));
  const leg = [["f", LX("Фард — обязательная часть. Пропускать нельзя; пропущенный фард восполняют (каза).", "Парыз — міндетті бөлім. Қалдыруға болмайды; қалған парызды қаза етеді.", "Farz — zorunlu kısım. Terk edilmez; kaçırılan farz kaza edilir.")],
    ["s", LX("Сунна — то, что постоянно совершал Пророк ﷺ. За неё большая награда.", "Сүннет — Пайғамбар ﷺ үнемі орындаған намаз. Сауабы мол.", "Sünnet — Peygamber ﷺ'in devamlı kıldığı namaz. Sevabı büyüktür.")],
    ["w", LX("Витр — ваджиб: 3 ракаата после ночного намаза, с дуа «Кунут».", "Үтір — уәжіп: құптаннан кейін 3 рәкағат, «Құнут» дұғасымен.", "Vitir — vâcip: yatsıdan sonra 3 rekât, Kunut duası ile.")]];
  v.append(h("div", { class: "rk-leg" }, leg.map(([k, t]) => h("p", { html: `<i class="rk-dot rk-${k === "s" ? "sb" : k}"></i><span>${esc(t)}</span>` }))),
    h("a", { class: "nz-row", href: "#/namaz/witr", html: `<b>${esc(LX("Как читать витр и «Кунут»?", "Үтір мен «Құнутты» қалай оқу керек?", "Vitir ve Kunut nasıl kılınır?"))}</b>${icon("chev")}` }));
}
function nzRead(v, d) {
  const ru = S.lang === "ru";
  v.append(backHead("#/namaz", LX("Что читать в намазе?", "Намазда не оқылады?", "Namazda ne okunur?"), LX("Все тексты по порядку, с озвучкой", "Барлық мәтін ретімен, дыбысымен", "Tüm metinler sırasıyla, sesli")));
  // аккордеон: по шагам, каждый раскрывается отдельно
  const wrap = h("div", { class: "acco" });
  let n = 0;
  d.steps.forEach(st => {
    if (!st.items.length && !st.sura) return;
    n++;
    const names = st.items.map(k => L(d.texts[k].t)).filter(Boolean);
    if (st.sura) names.unshift(LX("Аль-Фатиха", "Әл-Фатиха", "Fâtiha"));
    const det = h("details", { class: "acc-i" }, h("summary", { html: `<i class="num">${n}</i><span><b>${esc(L(st.t))}</b><small>${esc(names.join(" · "))}</small></span>${icon("chev")}` }));
    const body = h("div", { class: "stack acc-b" });
    if (st.sura) body.append(h("a", { class: "nz-row", href: `#/sura/${st.sura}`, html: `<b>${esc(LX("Сура «Аль-Фатиха» — с аудио и переводом", "«Фатиха» сүресі — аудиосы және аудармасымен", "Fâtiha suresi — ses ve meal ile"))}</b>${icon("chev")}` }));
    st.items.forEach(key => body.append(duaCard(d.texts[key])));
    det.append(body);
    det.addEventListener("toggle", () => { if (det.open) wrap.querySelectorAll("details[open]").forEach(o => { if (o !== det) o.open = false; }); });
    wrap.append(det);
  });
  v.append(wrap);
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
      h("div", { class: "azk-pr" }, h("div", { class: "bar" }, h("i", { style: `width:${Math.round(done / list.length * 100)}%` })), h("small", { class: "muted" }, LX(`Сегодня прочитано ${done} из ${list.length}`, `Бүгін ${list.length}-нің ${done}-і оқылды`, `Bugün okunan: ${done} / ${list.length}`))));
  }
  const box = h("div", { class: "zk-list" });
  list.forEach(x => {
    const key = zkKey(tab, x.id), n = st.d[key] || 0, g = zkGoal(d, tab, x), ok = n >= g;
    const a = h("a", { class: "zk-item" + (ok ? " done" : ""), href: `#/zikr/c/${x.id}${tab ? "?" + tab : ""}`, onclick: () => { ZK_SCROLL = globalThis.scrollY || 0; } },
      h("span", { class: "zk-h" }, h("b", {}, L(x.t)), favBtn(x.id, true)),
      h("span", { class: "zk-tl" }, L(x.tl)),
      h("small", { class: "zk-n num", html: `${ok ? icon("check") : ""}${n} / ${g} <span>(${fmtN(st.t[key] || 0)})</span>` }),
      h("i", { class: "zk-p", style: `width:${Math.min(100, Math.round(n / g * 100))}%` }));
    box.append(a);
  });
  if (!list.length) box.append(h("div", { class: "zk-empty", html: `<span class="has-pic big">${pic("pusto-zikr", "star")}</span><b>${esc(LX("Здесь пока пусто", "Әзірге бос", "Henüz boş"))}</b><p>${esc(LX("Нажмите звёздочку у зикра — он появится здесь.", "Зікірдегі жұлдызшаны басыңыз — ол осында шығады.", "Bir zikrin yıldızına dokunun — burada görünecek."))}</p>` }));
  v.append(box);
  if (ZK_RESTORE) { ZK_RESTORE = false; globalThis.scrollTo?.(0, ZK_SCROLL); }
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
    globalThis.scrollTo?.(0, ZK_SCROLL);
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
      const r = card.getBoundingClientRect(), cnt = btn.getBoundingClientRect(), tb = document.querySelector(".tabbar");
      const tr = tb && tb.getBoundingClientRect(), bottomBar = tr && tr.width > tr.height && tr.bottom >= innerHeight - 2 ? tr.height : 0;
      btn.style.height = ""; const ch = btn.getBoundingClientRect().height;
      const gap = Math.max(0, cnt.top - r.bottom); let avail = innerHeight - bottomBar - (r.top + scrollY) - gap - ch - 14;
      // на низких экранах сначала уменьшается кнопка счётчика (не меньше 100px), чтобы всё помещалось без прокрутки
      if (avail < 300) { const nh = Math.max(100, ch - (300 - avail)); btn.style.height = nh + "px"; avail += ch - nh; }
      card.style.setProperty("--zk-h", Math.round(Math.max(240, Math.min(640, avail))) + "px");
    }
    fitFace(front); if (card.classList.contains("flipped")) fitFace(back);
  };
  const faces = () => {
    const x = list[k], len = x.ar.length, sz = len <= 45 ? "s" : len <= 130 ? "m" : "l";
    const lines = x.arl || (sz === "l" ? x.ar.split(/(?<=[،؛.])\s*/).map(t => t.trim()).filter(Boolean) : null);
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
  const el = h("div", { class: "azk-pr" }, h("div", { class: "bar" }, h("i", { style: `width:${Math.round(n / tot * 100)}%` })), h("small", { class: "muted" }, LX(`Сегодня прочитано ${n} из ${tot}`, `Бүгін ${tot}-нің ${n}-і оқылды`, `Bugün okunan: ${n} / ${tot}`)));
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
   фаджр 18°, иша 17° (Всемирная исламская лига), аср — по ханафитскому мазхабу (тень = 2 длины). */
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
async function dyRows(city, need) {
  const key = `iqra.dy.${city.id}`;
  let c = lsGet(key);
  if (!c || !c.some(r => r[0] === need)) {
    const j = await fetchJSON(`${DY_API}/vakitler/${city.id}`);
    c = (j || []).map(x => [String(x.MiladiTarihKisaIso8601 || x.MiladiTarihKisa).split(".").reverse().join("-"), x.Imsak, x.Gunes, x.Ogle, x.Ikindi, x.Aksam, x.Yatsi]);
    lsSet(key, c);
  }
  return c;
}
const hasCityCoords = city => city.lat != null && city.lng != null && String(city.lat).trim() !== "" && String(city.lng).trim() !== "" && Number.isFinite(+city.lat) && Number.isFinite(+city.lng) && Math.abs(+city.lat) <= 90 && Math.abs(+city.lng) <= 180;
async function timesFor(city, date) {
  if (city.src === "dy") {
    try { const rows = await dyRows(city, ymd(date)); const r = rows.find(x => x[0] === ymd(date)); if (r) { const o = {}; PT_KEYS.forEach((k, i) => o[k] = r[i + 1]); return { ...o, source: "dy" }; } } catch (e) {}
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
async function nextPrayer(city) {
  const now = cityNow(city), nm = now.getHours() * 60 + now.getMinutes();
  const t = await timesFor(city, now);
  for (const k of PT_KEYS) { if (k === "sunrise") continue; const m = tMin(t[k]); if (m != null && m > nm) return { k, at: t[k], left: m - nm, today: true }; }
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  const t2 = await timesFor(city, tm); const m = tMin(t2.fajr);
  return { k: "fajr", at: t2.fajr, left: m == null ? null : m + 1440 - nm, today: false };
}
const fmtLeft = m => { if (m == null) return ""; const h = Math.floor(m / 60), mm = m % 60; return S.lang === "ru" ? (h ? `через ${h} ч ${mm} мин` : `через ${mm} мин`) : S.lang === "tr" ? (h ? `${h} sa ${mm} dk sonra` : `${mm} dk sonra`) : (h ? `${h} сағ ${mm} мин қалды` : `${mm} мин қалды`); };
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
  return { id: "geo", title: LX("Моё местоположение", "Менің орным", "Konumum"), lat: lat.toFixed(4), lng: lng.toFixed(4), src: "calc", tzName };
}
// для киблы — спутниковый GPS (работает без интернета; первая точка на открытом месте может занять до минуты)
const locateGps = () => new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error("geo")); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { enableHighAccuracy: true, timeout: 60000, maximumAge: 120000 }); });
const locate = () => new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error("geo")); navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { timeout: 15000, maximumAge: 6e5 }); });
// карточка «следующий намаз» для «Сегодня» и «Намаза»
function nextPrayerCard(cls = "") {
  const ru = S.lang === "ru";
  const a = h("a", { class: "np-card " + cls, href: "#/namaz/times" }), narrow = cls.includes("np-narrow");
  if (!S.city) { a.innerHTML = `<span class="np-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><span class="np-t"><b>${esc(LX("Время намазов", "Намаз уақыттары", "Namaz vakitleri"))}</b><small>${esc(narrow ? LX("Выберите город", "Қаланы таңдаңыз", "Şehir seçin") : LX("Выберите город — покажем расписание и киблу", "Қаланы таңдаңыз — кесте мен құбыла бағыты", "Şehir seçin — vakitleri ve kıbleyi gösterelim"))}</small></span>${icon("chev")}`; return a; }
  a.innerHTML = `<span class="np-ic has-pic">${pic("ic-vremya-namazov", "clock")}</span><span class="np-t"><small>${esc(S.city.title)}</small><b>…</b></span>${icon("chev")}`;
  nextPrayer(S.city).then(n => { a.querySelector(".np-t").innerHTML = `<small>${esc(LX("Следующий намаз", "Келесі намаз", "Sonraki namaz"))}${narrow ? "" : " · " + esc(S.city.title)}</small><b>${esc(ptName(n.k))} <span class="num">${esc(n.at)}</span></b><small class="np-left">${esc(fmtLeft(n.left))}</small>`; })
    .catch(() => { a.querySelector(".np-t b").textContent = LX("Нет связи с расписанием", "Кестеге қосылу мүмкін болмады", "Vakitlere bağlanılamadı"); });
  return a;
}
// окно выбора места: Казахстан — справочник ДУМК, Россия, Турция и весь мир — поиск Open-Meteo, время считается на устройстве
const PT_CC = [["kz", ["Қазақстан", "Казахстан", "Kazakistan"]], ["ru", ["Ресей", "Россия", "Rusya"]], ["tr", ["Түркия", "Турция", "Türkiye"]], ["all", ["Бүкіл әлем", "Весь мир", "Tüm dünya"]]];
let CITY_SHEET_CLOSE = null;
function cityPicker(onPick) {
  // повторные нажатия «Выбрать город» не открывают второе окно поверх первого
  if (CITY_SHEET_CLOSE) return;
  const ru = S.lang === "ru";
  let cc = S.ptc || "kz";
  const inp = h("input", { type: "search", autocomplete: "off", "aria-label": LX("Поиск места", "Орынды іздеу", "Yer ara") });
  const res = h("div", { class: "pt-res" });
  const seg = h("div", { class: "seg pt-cc", role: "group" });
  const setPh = () => { inp.placeholder = cc === "kz" ? (LX("Город или село Казахстана", "Қазақстандағы қала не ауыл", "Kazakistan'da şehir ya da köy")) : cc === "ru" ? (LX("Город России, например Казань", "Ресей қаласы, мысалы Қазан", "Rusya'da şehir, örneğin Kazan")) : cc === "tr" ? (LX("Провинция Турции, например Стамбул", "Түркия провинциясы, мысалы Istanbul", "Türkiye'de il, örneğin İstanbul")) : (LX("Любой город мира", "Әлемнің кез келген қаласы", "Dünyanın herhangi bir şehri")); };
  PT_CC.forEach(([k, nm]) => { const b = h("button", { type: "button", "aria-pressed": String(k === cc) }, L({ kk: nm[0], ru: nm[1], tr: nm[2] }));
    b.onclick = () => { cc = k; S.ptc = k; save(); seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); setPh(); res.innerHTML = ""; if (inp.value.trim().length > 1) inp.oninput(); inp.focus(); }; seg.append(b); });
  setPh();
  const choose = c => { S.city = c; save(); close(); onPick(); };
  let tmr = 0;
  inp.oninput = () => { clearTimeout(tmr); const q = inp.value.trim(); if (q.length < 2) { res.innerHTML = ""; return; }
    tmr = setTimeout(async () => {
      try {
        res.innerHTML = "";
        if (cc === "kz") {
          const j = await fetchJSON(`${PT_API}/cities/?search=${encodeURIComponent(q)}`);
          (j.results || []).slice(0, 10).forEach(c => { const b = h("button", { type: "button", html: `<b>${esc(c.title)}</b><small>${esc([c.district, c.region].filter(Boolean).join(", "))}</small>` });
            b.onclick = () => choose({ id: c.id, title: c.title, lat: c.lat, lng: c.lng, tz: c.timezone, src: "dumk" }); res.append(b); });
          if (!(j.results || []).length) res.innerHTML = `<p class="muted small">${esc(LX("Ничего не найдено. Попробуйте по-казахски, например «Алматы» или «Шымкент».", "Ештеңе табылмады.", "Bulunamadı. Kazakça deneyin, örneğin «Алматы»."))}</p>`;
        } else if (cc === "tr") {
          return trList(q);
        } else {
          const j = await fetchJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=${LX("ru", "kk", "tr")}${cc === "all" ? "" : "&countryCode=" + cc.toUpperCase()}`);
          (j.results || []).forEach(c => { const b = h("button", { type: "button", html: `<b>${esc(c.name)}</b><small>${esc([c.admin2, c.admin1, cc === "all" ? c.country : null].filter(Boolean).join(", "))}</small>` });
            b.onclick = () => choose({ id: "om" + c.id, title: c.name, sub: c.admin1 || "", lat: (+c.latitude).toFixed(4), lng: (+c.longitude).toFixed(4), tzName: c.timezone, cc: c.country_code, src: "calc" }); res.append(b); });
          if (!(j.results || []).length) res.innerHTML = `<p class="muted small">${esc(LX("Ничего не найдено. Попробуйте другое написание.", "Ештеңе табылмады. Басқаша жазып көріңіз.", "Bulunamadı. Başka bir yazımla deneyin."))}</p>`;
        }
      } catch (e) { res.innerHTML = `<p class="muted small">${esc(LX("Нет связи с сервером. Проверьте интернет.", "Серверге қосылу мүмкін болмады.", "Sunucuya bağlanılamadı. İnterneti kontrol edin."))}</p>`; }
    }, 300); };
  // Турция: 81 провинция (Diyanet), затем район; координаты для киблы — из Open-Meteo
  const trNorm = x => String(x).toLocaleLowerCase("tr").replace(/[ıi̇]/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // автоопределение вне Казахстана: название места по координатам; в Турции — сразу район Diyanet с официальным расписанием
  const namedByCoords = async (lat, lng) => {
    if (inKZ(lat, lng)) return null;
    let rg; try { rg = await fetchJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${S.lang === "tr" ? "tr" : S.lang === "kk" ? "kk" : "ru"}`); } catch (e) { return null; }
    if (!rg) return null;
    const tc = w => String(w).toLocaleLowerCase("tr").replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toLocaleUpperCase("tr"));
    if (rg.countryCode === "TR") {
      try {
        const rt = await fetchJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=tr`);
        let prov = lsGet("iqra.dy.prov"); if (!prov) { prov = (await fetchJSON(`${DY_API}/sehirler/2`)).map(x => [x.SehirID, x.SehirAdi]); lsSet("iqra.dy.prov", prov); }
        const pName = trNorm(String(rt.principalSubdivision || "").replace(/\s+(ili|province)$/i, ""));
        const pv = prov.find(([, n]) => trNorm(n) === pName) || prov.find(([, n]) => pName && (pName.includes(trNorm(n)) || trNorm(n).includes(pName)));
        if (pv) {
          const ds = await fetchJSON(`${DY_API}/ilceler/${pv[0]}`);
          const names = [rt.locality, rt.city, ...((rt.localityInfo && rt.localityInfo.administrative) || []).map(x => x.name)].filter(Boolean).map(trNorm);
          const d = ds.find(x => names.includes(trNorm(x.IlceAdi))) || ds.find(x => trNorm(x.IlceAdi) === trNorm(pv[1])) || ds[0];
          if (d) return { id: d.IlceID, title: tc(d.IlceAdi), sub: trNorm(d.IlceAdi) === trNorm(pv[1]) ? "" : tc(pv[1]), lat: (+lat).toFixed(4), lng: (+lng).toFixed(4), tz: 3, src: "dy" };
        }
      } catch (e) {}
    }
    const place = rg.city || rg.locality; if (!place) return null;
    let tzName = null; try { tzName = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    return { id: "geo", title: place, sub: rg.countryName || "", lat: (+lat).toFixed(4), lng: (+lng).toFixed(4), src: "calc", tzName };
  };
  const TR_RU = { "стамбул": "istanbul", "истанбул": "istanbul", "анкара": "ankara", "измир": "izmir", "анталья": "antalya", "анталия": "antalya", "бурса": "bursa", "конья": "konya", "адана": "adana", "газиантеп": "gaziantep",
    "кайсери": "kayseri", "трабзон": "trabzon", "самсун": "samsun", "эскишехир": "eskisehir", "мерсин": "mersin", "диярбакыр": "diyarbakir", "коджаэли": "kocaeli", "измит": "kocaeli", "сакарья": "sakarya", "ризе": "rize", "алания": "antalya", "бодрум": "mugla", "мугла": "mugla", "денизли": "denizli", "эрзурум": "erzurum", "шанлыурфа": "sanliurfa", "ван": "van", "мардин": "mardin", "хатай": "hatay", "малатья": "malatya" };
  async function trList(q) {
    let prov = lsGet("iqra.dy.prov");
    if (!prov) { prov = (await fetchJSON(`${DY_API}/sehirler/2`)).map(x => [x.SehirID, x.SehirAdi]); lsSet("iqra.dy.prov", prov); }
    const nq = TR_RU[q.toLowerCase()] || trNorm(q);
    const list = prov.filter(([, n]) => trNorm(n).includes(nq)).slice(0, 12);
    res.innerHTML = "";
    if (!list.length) { res.innerHTML = `<p class="muted small">${esc(LX("Введите провинцию латиницей или по-русски, например Istanbul, Анкара.", "Провинцияны латынша жазыңыз, мысалы Istanbul.", "İl adını yazın, örneğin İstanbul, Ankara."))}</p>`; return; }
    list.forEach(([pid, pn]) => { const b = h("button", { type: "button", html: `<b>${esc(pn)}</b><small>${esc(LX("Провинция — выберите район", "Провинция — ауданды таңдаңыз", "İl — ilçe seçin"))}</small>` });
      b.onclick = async () => {
        res.innerHTML = `<p class="muted small">…</p>`;
        try {
          const ds = await fetchJSON(`${DY_API}/ilceler/${pid}`);
          res.innerHTML = "";
          const sorted = ds.sort((a, b2) => (trNorm(b2.IlceAdi) === trNorm(pn)) - (trNorm(a.IlceAdi) === trNorm(pn)) || a.IlceAdi.localeCompare(b2.IlceAdi, "tr"));
          sorted.forEach(x => { const db = h("button", { type: "button", html: `<b>${esc(x.IlceAdi)}</b><small>${esc(pn)}</small>` });
            db.onclick = async () => {
              let lat = null, lng = null;
              try { const g = await fetchJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(x.IlceAdiEn || x.IlceAdi)}&count=10&countryCode=TR`);
                const hit = (g.results || []).find(r => trNorm(r.admin1 || "").includes(trNorm(pn)) || trNorm(pn).includes(trNorm(r.admin1 || ""))) || (g.results || [])[0];
                if (hit) { lat = (+hit.latitude).toFixed(4); lng = (+hit.longitude).toFixed(4); } } catch (e) {}
              const tc = w => String(w).toLocaleLowerCase("tr").replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toLocaleUpperCase("tr"));
              choose({ id: x.IlceID, title: tc(x.IlceAdi), sub: trNorm(x.IlceAdi) === trNorm(pn) ? "" : tc(pn), lat, lng, tz: 3, src: "dy" });
            };
            res.append(db); });
        } catch (e) { res.innerHTML = `<p class="muted small">${esc(LX("Нет связи с сервером расписания.", "Кесте серверіне қосылу мүмкін болмады.", "Vakit sunucusuna bağlanılamadı."))}</p>`; }
      };
      res.append(b); });
  }
  const geoB = h("button", { class: "btn ghost", type: "button", html: icon("pin") + esc(LX("Определить автоматически", "Автоматты анықтау", "Otomatik belirle")) });
  geoB.onclick = async () => { geoB.disabled = true; try { const c = await locate().catch(() => locateGps()); lsSet("iqra.gps", { lat: +c.latitude, lng: +c.longitude, at: Date.now() }); const city = (await namedByCoords(c.latitude, c.longitude)) || await cityByCoords(c.latitude, c.longitude); choose(city);
      toast(LX(`Определено автоматически: ${city.title}`, `Автоматты анықталды: ${city.title}`, `Otomatik belirlendi: ${city.title}`)); }
    catch (e) { toast(LX("Не удалось определить местоположение", "Орынды анықтау мүмкін болмады", "Konum belirlenemedi")); geoB.disabled = false; } };
  const x = h("button", { class: "iconbtn sh-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close") });
  const sheet = h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": LX("Выбор места", "Орынды таңдау", "Yer seçimi") },
    h("div", { class: "sh-h" }, h("h2", {}, LX("Где вы находитесь?", "Қай жердесіз?", "Neredesiniz?")), x), seg,
    h("label", { class: "sbox", html: icon("search") }, inp), res, geoB);
  const bg = h("div", { class: "modal-bg sheet-bg" }, sheet);
  const onKey = e => { if (e.key === "Escape") close(); };
  function close() { bg.remove(); document.removeEventListener("keydown", onKey); CITY_SHEET_CLOSE = null; }
  CITY_SHEET_CLOSE = close;
  x.onclick = () => close(); bg.onclick = e => { if (e.target === bg) close(); };
  sheetSwipe(bg, sheet, close, () => matchMedia("(max-width:820px)").matches);
  document.addEventListener("keydown", onKey);
  document.body.append(bg); onRouteLeave(close); routeDelay(() => inp.focus(), 50);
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
const hijriParts = d => { try { const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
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
  const loading = h("div", { class: "loading" }, "…"); v.append(loading);
  // официальное расписание, если оно уже опубликовано на эти даты; иначе — расчёт
  let rows = null, calc = false;
  try { if (c.src === "dumk") rows = await dumkYear(c, R[0][0].getFullYear()); else if (c.src === "dy") rows = await dyRows(c, ymd(R[0][0])); } catch (e) {}
  if (!v.isConnected) return;
  const T0 = R.map(([d]) => { const r = rows && rows.find(x => x[0] === ymd(d)); if (r) { const o = {}; PT_KEYS.forEach((k, i) => o[k] = r[i + 1]); return o; }
    calc = true; if (!hasCityCoords(c)) return Object.fromEntries(PT_KEYS.map(k => [k, "—"])); return c.src === "dumk" ? calcTimes(d, +c.lat, +c.lng, cityOff(c, d), 15, 15) : calcTimes(d, +c.lat, +c.lng, cityOff(c, d)); });
  loading.remove();
  const wd = new Intl.DateTimeFormat(S.lang === "kk" ? "ru" : S.lang, { weekday: "short" }), dm = new Intl.DateTimeFormat(S.lang === "kk" ? "ru" : S.lang, { day: "numeric", month: "short" });
  const td = ymd(new Date());
  // все времена намаза по дням; сухур (имсак) и ифтар (магриб) выделены
  const cols = [["fajr", LX("Сухур", "Сәресі", "İmsak"), "suh"], ["sunrise", LX("Восход", "Күн шығу", "Güneş")], ["dhuhr", LX("Зухр", "Бесін", "Öğle")], ["asr", LX("Аср", "Екінті", "İkindi")], ["maghrib", LX("Ифтар", "Ауызашар", "İftar"), "ift"], ["isha", LX("Иша", "Құптан", "Yatsı")]];
  const body = R.map(([d, p], i) => { const t = T0[i], q = p.d === 27;
    return `<tr class="${ymd(d) === td ? "now" : ""}${q ? " qadr" : ""}"><td class="rd"><b class="num">${p.d}</b><small>${esc(dm.format(d))}<br>${esc(wd.format(d))}</small></td>${cols.map(([k, , cl]) => `<td class="num${cl ? " " + cl : ""}">${esc(t[k] || "")}</td>`).join("")}</tr>`; }).join("");
  const year = R[0][1].y;
  v.append(h("div", { class: "ram-box" }, h("div", { class: "ram-h" }, h("span", { class: "ar", lang: "ar" }, "رَمَضَان"), h("div", {}, h("b", {}, `${LX("Рамадан", "Рамазан", "Ramazan")} ${year}`), h("small", { class: "muted" }, c.title)), h("button", { class: "pill ram-city", type: "button", onclick: chooseCity, html: icon("pin") + `<span class="rc-full">${esc(LX("Сменить город", "Қаланы ауыстыру", "Şehri değiştir"))}</span><span class="rc-short">${esc(LX("Город", "Қала", "Şehir"))}</span>` })),
    h("div", { class: "rk-wrap ram-wrap", html: `<table class="ram"><thead><tr><th>${esc(LX("День", "Күн", "Gün"))}</th>${cols.map(([, n, cl]) => `<th class="${cl || ""}">${esc(n)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>` })),
    h("p", { class: "ram-note" }, h("span", { "aria-hidden": "true", html: icon("bulb") }), h("span", {},
      (calc ? LX("Время предварительное — обновится, когда выйдет официальное расписание. ", "Уақыт алдын ала — ресми кесте шыққанда жаңарады. ", "Vakitler ön bilgidir — resmî takvim çıkınca güncellenir. ") : "") +
      LX("Сухур — до утреннего намаза, ифтар — в магриб. 27-я ночь — возможно, Ночь предопределения.", "Сәресі — таң намазына дейін, ауызашар — ақшамда. 27-түн — Қадір түні болуы мүмкін.", "Sahur imsaka kadar, iftar akşam vaktinde. 27. gece — Kadir gecesi olabilir."))));
  setTimeout(() => { const n = $(".ram tr.now"); if (n) n.scrollIntoView({ block: "center" }); }, 50);
}
async function nzTimes(v) {
  const ru = S.lang === "ru";
  v.append(backHead("#/namaz", LX("Время намазов", "Намаз уақыттары", "Namaz vakitleri"), hasCompass() ? LX("И направление киблы", "Және құбыла бағыты", "Ve kıble yönü") : null, ramadanShortcut()));
  const box = h("div", { class: "pt-wrap" });
  v.append(box);
  const draw = async () => {
    box.querySelector(".qb")?.stopCompass();
    box.innerHTML = "";
    if (!S.city) {
      box.append(h("section", { class: "card stack pt-empty" }, h("h2", {}, LX("Ваш город", "Қалаңыз", "Şehriniz")),

        h("button", { class: "btn", type: "button", onclick: () => cityPicker(draw), html: icon("pin") + esc(LX("Выбрать город", "Қаланы таңдау", "Şehir seç")) })));
      if (hasCompass()) box.append(qiblaCard(null, null)); // кибла работает и без города и без интернета — по GPS
      return;
    }
    const c = S.city, now = cityNow(c);
    let t; try { t = await timesFor(c, now); } catch (e) { box.append(h("div", { class: "box warn" }, hasCityCoords(c) ? LX("Не удалось загрузить расписание. Проверьте интернет.", "Кестені жүктеу мүмкін болмады.", "Vakitler yüklenemedi. İnterneti kontrol edin.") : LX("Расписание недоступно, координаты города не найдены. Выберите город заново.", "Кесте қолжетімсіз, қала координаттары табылмады. Қаланы қайта таңдаңыз.", "Vakitler alınamadı, şehrin koordinatları bulunamadı. Şehri yeniden seçin.")), h("button", { class: "btn ghost", onclick: () => cityPicker(draw) }, LX("Сменить город", "Қаланы ауыстыру", "Şehri değiştir"))); if (hasCompass()) box.append(qiblaCard(hasCityCoords(c) ? +c.lat : null, hasCityCoords(c) ? +c.lng : null)); return; }
    const n = await nextPrayer(c).catch(() => null);
    const hijri = hijriStr(now);
    const dateS = new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { weekday: "long", day: "numeric", month: "long" }).format(now);
    const foreignTz = c.src === "calc" && c.tzName && Math.abs(cityOff(c, new Date()) + new Date().getTimezoneOffset() / 60) > 0.01;
    const card = h("section", { class: "pt-card" },
      h("div", { class: "pt-h" }, h("div", {}, h("b", {}, c.title + (c.sub ? ", " + c.sub : "")), h("small", {}, dateS + (hijri ? " · " + hijri : ""))),
        h("button", { class: "pill", type: "button", onclick: () => cityPicker(draw) }, LX("Сменить", "Ауыстыру", "Değiştir"))),
      h("ol", { class: "pt-list" }, PT_KEYS.map(k => h("li", { class: (n && n.today && n.k === k ? "next" : "") + (k === "sunrise" ? " sun" : ""), html: `<span>${esc(ptName(k))}</span><b class="num">${esc(t[k])}</b>${n && n.today && n.k === k ? `<small>${esc(fmtLeft(n.left))}</small>` : ""}` }))),
      h("p", { class: "muted small pt-src" }, (t.source === "dumk" ? (LX("Официальное расписание ДУМК (muftyat.kz).", "ҚМДБ ресми кестесі (muftyat.kz).", "DUMK'un resmî vakitleri (muftyat.kz)."))
        : t.source === "dy" ? (LX("Официальное расписание Diyanet (Турция). Фаджр — время имсака.", "Diyanet ресми кестесі (Түркия). Таң — имсак уақыты.", "Diyanet'in resmî vakitleri. Sabah — imsak vakti."))
        : (LX(`Расчёт по солнцу: фаджр ${c.src === "dumk" ? 15 : 18}°, иша ${c.src === "dumk" ? 15 : 17}°, аср по ханафитскому мазхабу. Уточняйте у местной мечети.`, `Күн бойынша есеп: таң ${c.src === "dumk" ? 15 : 18}°, құптан ${c.src === "dumk" ? 15 : 17}°, екінті ханафи бойынша. Жергілікті мешіттен нақтылаңыз.`, `Güneşe göre hesap: sabah ${c.src === "dumk" ? 15 : 18}°, yatsı ${c.src === "dumk" ? 15 : 17}°, ikindi Hanefi'ye göre. Yerel camiye danışın.`)))
        + (foreignTz ? (LX(" Время указано местное для этого города.", " Уақыт осы қаланың жергілікті уақытымен.", " Saatler bu şehrin yerel saatidir.")) : "")));
    if (t.source === "calc" && c.src !== "calc" && navigator.onLine === false) card.append(h("p", { class: "box tip" }, LX("Нет интернета — время рассчитано по солнцу прямо на телефоне. Когда появится связь, сайт снова покажет официальное расписание.", "Интернет жоқ — уақыт телефонның өзінде күн бойынша есептелді. Байланыс болғанда сайт қайтадан ресми кестені көрсетеді.", "İnternet yok — vakitler telefonda güneşe göre hesaplandı. Bağlantı gelince site yeniden resmî takvimi gösterecek.")));
    else if (t.source === "calc" && c.src !== "calc") card.append(h("p", { class: "box warn" }, LX("Официальное расписание недоступно. Показано расчётное время — уточните его у местной мечети.", "Ресми кесте қолжетімсіз. Есептелген уақыт көрсетілді — жергілікті мешіттен нақтылаңыз.", "Resmî vakitler alınamadı. Hesaplanan saatler gösteriliyor; yerel camiden teyit edin.")));
    const tblBtn = h("a", { class: "btn ghost pt-tbl", href: `#/calendar/table/${ymKey(now)}`, html: icon("calendar") + esc(LX("Таблица намазов на месяц", "Айлық намаз кестесі", "Aylık namaz vakitleri")) });
    if (innerWidth >= 900) { // компьютер: справа — неделя вперёд и Рамадан
      v.querySelector(".bhead .home-ramadan")?.remove();
      const wk = h("tbody");
      const week = h("section", { class: "pt-week" }, h("div", { class: "pt-wh" }, h("b", {}, LX("Следующие 7 дней", "Келесі 7 күн", "Sonraki 7 gün")),
        h("a", { class: "linkbtn", href: `#/calendar/table/${ymKey(now)}`, html: icon("calendar") + esc(LX("Таблица на месяц", "Айлық кесте", "Aylık tablo")) })),
        h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, LX("День", "Күн", "Gün")), h("th", {}, LX("Хиджра", "Һижри", "Hicrî")), PT_KEYS.filter(k => k !== "sunrise").map(k => h("th", {}, ptName(k))))), wk));
      for (let k = 1; k <= 7; k++) { const d = new Date(now); d.setDate(d.getDate() + k); const p = hijriParts(d);
        const tr = h("tr", { class: d.getDay() === 5 ? "fr" : "" }, h("td", {}, h("b", { class: "num" }, String(d.getDate())), " " + capFirst(wdShort(d))), h("td", { class: "pt-wh-h" }, p ? `${p.d} ${hMonthGen(p.m)}` : ""), PT_KEYS.filter(x => x !== "sunrise").map(() => h("td", { class: "num" }, "…")));
        wk.append(tr);
        timesFor(c, d).then(tt => { [...tr.children].slice(2).forEach((td, i) => td.textContent = tt[PT_KEYS.filter(x => x !== "sunrise")[i]] || "—"); }).catch(() => {}); }
      const R = ramadanDays(), ram = h("section", { class: "pt-ram" });
      const inRam = R.findIndex(([d]) => ymd(d) === ymd(now));
      if (R.length && inRam >= 0) ram.append(h("b", {}, LX(`Рамадан · ${inRam + 1}-й день`, `Рамазан · ${inRam + 1}-күн`, `Ramazan · ${inRam + 1}. gün`)), h("div", { class: "pt-ram-t" }, h("span", {}, h("small", {}, LX("Сухур до", "Сәресі", "İmsak")), h("b", { class: "num" }, t.fajr)), h("span", {}, h("small", {}, LX("Ифтар", "Ауызашар", "İftar")), h("b", { class: "num" }, t.maghrib))));
      else if (R.length) { const n = daysUntil(R[0][0]); ram.append(h("b", {}, LX(`Рамадан через ${n} ${plRu(n, "день", "дня", "дней")}`, `Рамазанға ${n} күн қалды`, `Ramazan'a ${n} gün`)), h("small", {}, LX(`с ${dateLong(R[0][0])} · сухур и ифтар по дням`, `${dateLong(R[0][0])} бастап · сәресі мен ауызашар`, `${dateLong(R[0][0])} itibarıyla · sahur ve iftar`))); }
      if (R.length) ram.append(h("a", { class: "btn ghost", href: "#/namaz/ramadan" }, LX("Календарь Рамадана", "Рамазан күнтізбесі", "Ramazan imsakiyesi")));
      box.classList.add("pt-pc"); box.append(h("div", { class: "pt-l" }, card), h("div", { class: "pt-r" }, week, R.length ? ram : null));
      return;
    }
    box.append(...[card, tblBtn, hasCompass() ? qiblaCard(hasCityCoords(c) ? +c.lat : null, hasCityCoords(c) ? +c.lng : null) : null].filter(Boolean));
  };
  draw();
}
/* ───── напоминания без сервера: файл календаря (.ics) — телефон сам напомнит в нужное время ───── */
const icsEsc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const icsUTC = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsLocal = (y, m, d, hh, mm) => `${y}${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}T${String(hh).padStart(2, "0")}${String(mm).padStart(2, "0")}00`;
function icsDownload(fname, events) {
  const L2 = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Iqra//Quran//RU", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  const stamp = icsUTC(new Date());
  for (const e of events) {
    L2.push("BEGIN:VEVENT", `UID:${e.uid}@iqra`, `DTSTAMP:${stamp}`, e.utc ? `DTSTART:${icsUTC(e.start)}` : `DTSTART:${e.local}`, `DURATION:PT${e.dur || 10}M`,
      `SUMMARY:${icsEsc(e.title)}`, `DESCRIPTION:${icsEsc(e.desc || "")}`, "URL:https://maxandmum.github.io/quran/");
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
      h("div", { class: "rule-letters", lang: "ar" }, r.letters.split(" ").map(x => h("span", {}, x)))),
    h("div", {}, h("h3", { style: "margin-bottom:8px" }, LX("Как читать — шаг за шагом", "Қалай оқимыз — қадам бойынша", "Nasıl okunur — adım adım")),
      h("ol", { class: "rule-steps" }, r.how.map(x => h("li", { html: mdInline(x) })))),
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
      return { kind: "mcq", q: { kk: `⟦${x.ar}⟧ — сөз ${FORM_N[pi][0]} формасы?`, ru: `⟦${x.ar}⟧ — форма ${FORM_N[pi][1]} слова?`, tr: `⟦${x.ar}⟧ — kelimenin ${FORM_N[pi][2]} şekli?` }, options: o.map(y => ({ ar: y })), answer: o.indexOf(x.forms[pi]),
        hint: `<p>${esc(LX("Буква соединяется с соседями, поэтому у неё до четырёх форм:", "Әріп көршілерімен жалғанады, сондықтан оның төрт формасы бар:", "Harf komşularına bağlanır, bu yüzden dört şekli vardır:"))}</p>` + hintForms(x) }; } },
  { id: "harakat", ic: "بَ", t: ["Буын оқу", "Чтение слогов", "Hece okuma"], d: ["Харакатты буынды оқып, дұрыс оқылуын табыңыз", "Прочитайте слог с огласовкой и выберите чтение", "Harekeli heceyi okuyup doğru okunuşu seçin"],
    make() { const x = pick(consonants()); const snd = TRL(x.sound).split(" ")[0]; const hk = pick(HARAKAT.slice(0, 3)); const V = S.lang === "tr" ? ["a", "i", "u"] : ["а", "и", "у"];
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
  { id: "madd", ic: "آ", t: ["Созым ұзақтығы", "Длина мадда", "Med uzunluğu"], d: ["Белгіленген созымды неше харакат созу керек?", "На сколько счётов тянуть выделенный мадд?", "İşaretli med kaç elif uzatılır?"],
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
function pageHifz(v) {
  v.append(pageHead(LX("Учить наизусть", "Жаттау", "Ezberle"), LX("Выберите суру. Слушайте, повторяйте и проверяйте себя.", "Сүрені таңдаңыз. Тыңдаңыз, қайталаңыз және өзіңізді тексеріңіз.", "Bir sure seçin. Dinleyin, tekrarlayın ve kendinizi kontrol edin."), quranTabs("hifz")));
  const hs = CORE.suras.filter(s => s.n === 1 || (s.n >= 93 && s.c <= 11));
  const started = n => S.hifz[n] && Object.keys(S.hifz[n]).length;
  hs.sort((a, b) => (started(b.n) ? 1 : 0) - (started(a.n) ? 1 : 0));
  const list = h("div", { class: "slist hz-l" }, hs.map((s, i) => { const item = suraItem(s, `#/sura/${s.n}/hifz`); if (i >= 5) item.classList.add("far"); return item; }));
  v.append(menuGroup(LX("Короткие суры", "Қысқа сүрелер", "Kısa sureler"), LX("Начатые суры показаны первыми. Любую другую суру тоже можно открыть и учить.", "Басталған сүрелер алдымен көрсетілген. Басқа сүрені де ашып, жаттауға болады.", "Başladığın sureler önce gösterilir. Diğer sureleri de açıp ezberleyebilirsin."), list,
    h("button", { class: "pm-more", type: "button", onclick: e => { list.classList.add("all"); e.currentTarget.remove(); } }, LX(`Показать остальные (${hs.length - 5})`, `Қалғанын көрсету (${hs.length - 5})`, `Diğerlerini göster (${hs.length - 5})`))),
    (() => { const g = h("div", { class: "slist" }), box = h("div", {}, suraSearch((q, m) => suraFilter(g, q, m, x => `#/sura/${x.n}/hifz`)), g); suraFilter(g, "", "all", x => `#/sura/${x.n}/hifz`); return menuGroup(LX("Все суры", "Барлық сүрелер", "Tüm sureler"), "", box); })());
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
    `<small>${esc(n ? LX(`${n} ${plRu(n, "карточка", "карточки", "карточек")} · ${n > 6 ? "3–5" : "1–2"} минуты`, `${n} карточка · ${n > 6 ? "3–5" : "1–2"} минут`, `${n} kart · ${n > 6 ? "3–5" : "1–2"} dakika`) : LX(`В памяти: ${pool.length}. Следующие — завтра`, `Есте: ${pool.length}. Келесісі — ертең`, `Hafızada: ${pool.length}. Sonrakiler yarın`))}</small></span>${n ? `<b class="rv-n num">${n}</b>` : ""}` });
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
      const s = +a, n = +b, sd = await loadSura(s), ay = sd.ayat[n - 1], words = ay.sp.map(x => x[0]).join("").split(" ");
      front.append(h("small", { class: "rv-k" }, `${LX("Сура", "Сүре", "Sure")} ${L(suraBy(s).name)} · ${LX("аят", "аят", "ayet")} ${n}`),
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
    const p = plate.getBoundingClientRect(), base = mk.getBoundingClientRect().top;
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
async function pageBookmarks(v) {
  const ru = S.lang === "ru";
  v.append(pageHead(LX("Мои аяты", "Аяттарым", "Ayetlerim"), LX("Здесь ваши сохранённые аяты. Нажмите значок закладки рядом с аятом, чтобы сохранить его.", "Сақталған аяттарыңыз осында. Аятты сақтау үшін жанындағы бетбелгіні басыңыз.", "Kaydettiğiniz ayetler burada. Kaydetmek için ayetin yanındaki yer imine dokunun."), quranTabs("bm")));
  const keys = Object.entries(S.bm || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  if (!keys.length) { v.append(h("div", { class: "card stack empty-pic" }, h("span", { class: "has-pic big", "aria-hidden": "true", html: pic("pusto-moi-ayaty") }), h("p", {}, LX("Пока пусто. Откройте суру и нажмите на значок закладки у аята.", "Әзірге бос. Сүрені ашып, аяттағы бетбелгі белгісін басыңыз.", "Henüz boş. Bir sure açın ve ayetin yanındaki yer imi simgesine dokunun.")), h("a", { class: "btn", href: "#/suras" }, T("surasT")))); return; }
  const list = h("div", { class: "stack" }); v.append(list);
  for (const k of keys) {
    const [sn, an] = k.split(":").map(Number), su = suraBy(sn);
    const row = h("div", { class: "bm-row" });
    const a = h("a", { class: "bm-a", href: `#/sura/${sn}/${an}` }, h("small", {}, `${L(su.name)}, ${an}`), h("p", { class: "ar", lang: "ar" }, "…"), h("p", { class: "bm-tl muted" }, ""));
    const del = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Убрать закладку", "Бетбелгіні алу", "Yer imini kaldır"), html: icon("close") });
    del.onclick = () => { delete S.bm[k]; save(); row.remove(); if (!Object.keys(S.bm).length) route(); };
    row.append(a, del); list.append(row);
    loadSura(sn).then(d => { const ay = d.ayat[an - 1]; a.querySelector(".ar").textContent = ay.sp.map(x => x[0]).join(""); }).catch(() => {});
    loadTl(sn).then(t => { const x = t[an - 1] || ""; a.querySelector(".bm-tl").textContent = x.length > 160 ? x.slice(0, 160) + "…" : x; }).catch(() => {});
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
  const sub = e && e.passed ? (LX(`Сдан: ${e.best} из ${EXAM_N}`, `Тапсырылды: ${EXAM_N}-нан ${e.best}`, `Geçti: ${e.best} / ${EXAM_N}`))
    : e ? (LX(`Лучший результат: ${e.best} из ${EXAM_N}`, `Ең жақсы нәтиже: ${EXAM_N}-нан ${e.best}`, `En iyi sonuç: ${e.best} / ${EXAM_N}`))
    : d < tot ? (LX(`Лучше после всех уроков модуля (${d} из ${tot})`, `Модульдің барлық сабағынан кейін (${tot}-нан ${d})`, `Modülün tüm derslerinden sonra daha iyi (${d} / ${tot})`)) : (LX("Все уроки пройдены — можно сдавать", "Барлық сабақ өтілді — тапсыруға болады", "Tüm dersler bitti — sınava girebilirsiniz"));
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
      d < tot ? h("div", { class: "box warn" }, LX(`Пройдено уроков модуля: ${d} из ${tot}. Сдавать можно и сейчас, но лучше сначала закончить уроки.`, `Модуль сабақтары: ${tot}-нан ${d} өтілді. Қазір де тапсыруға болады, бірақ алдымен сабақтарды аяқтаған жөн.`, `Modül dersleri: ${d} / ${tot}. Şimdi de girebilirsiniz ama önce dersleri bitirmek daha iyi.`)) : null,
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
      box.append(h("div", { class: "tprog", style: "display:flex;justify-content:space-between;font-size:13.5px;color:var(--muted);margin-bottom:6px" }, h("span", {}, `${T("question")} ${i + 1} / ${qs.length}`), h("span", { class: "num" }, `✓ ${ok} · ${TEST_SEC} с`)),
        h("div", { class: "bar", style: "margin-bottom:12px" }, h("i", { style: `width:${i / qs.length * 100}%` })));
      // на вопрос 60 секунд: время вышло — ответ не засчитан
      let settled = false, left = TEST_SEC; const clock = box.querySelector(".tprog .num");
      const done = good => { if (settled) return; settled = true; clearInterval(tick); buzz(good); if (good) ok++; else miss[tr.id] = (miss[tr.id] || 0) + 1; i++; hb.disabled = true; routeDelay(step, good ? 550 : 1600); };
      const tick = setInterval(() => { left--; clock.textContent = `✓ ${ok} · ${left} с`; clock.classList.toggle("low", left <= 10);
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
      h("p", { class: "ex-verdict " + (passed ? "ok" : "bad") }, passed ? (LX("Экзамен сдан! Машаллах.", "Емтихан тапсырылды! Машаллаһ.", "Sınavı geçtiniz! Maşallah.")) : (LX(`Экзамен не сдан: нужно не меньше ${EXAM_PASS} из ${EXAM_N}.`, `Емтихан тапсырылмады: ${EXAM_N}-нан кемінде ${EXAM_PASS} керек.`, `Sınav geçilmedi: en az ${EXAM_PASS} / ${EXAM_N} gerekli.`))),
      Object.keys(miss).length ? h("div", { class: "ex-miss" }, h("small", { class: "muted" }, LX("Что повторить:", "Нені қайталау керек:", "Neyi tekrar etmeli:")),
        ...Object.entries(miss).sort((a, b) => b[1] - a[1]).map(([id, n]) => { const t = TRAINERS.find(x => x.id === id); return h("a", { href: `#/practice/${id}`, html: `<b>${esc(L({ kk: t.t[0], ru: t.t[1], tr: t.t[2] }))}</b><span class="num">−${n}</span>${icon("chev")}` }); })) : null,
      h("div", { class: "row", style: "justify-content:center" },
        passed ? h("button", { class: "btn", onclick: () => cert(e) }, LX("Получить сертификат", "Сертификат алу", "Sertifikayı al")) : h("button", { class: "btn", onclick: run }, T("again")),
        h("a", { class: "btn ghost", href: `#/course#m${M.id}` }, LX("К курсу", "Курсқа", "Kursa dön")))));
  };
  const cert = e => {
    box.innerHTML = "";
    const nm = h("input", { type: "text", value: S.certName || (AUTH.user && AUTH.user.displayName) || "", placeholder: LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad"), "aria-label": LX("Имя и фамилия", "Аты-жөні", "Ad ve soyad"), autocomplete: "name", maxlength: "60" });
    const nameEl = h("div", { class: "c-name" });
    const upd = () => { S.certName = nm.value.trim(); save(); nameEl.textContent = S.certName || (LX("Имя Фамилия", "Аты-жөні", "Ad Soyad")); };
    nm.oninput = upd;
    const issued = e.at ? new Date(e.at) : new Date();
    const date = new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { day: "numeric", month: "long", year: "numeric" }).format(issued);
    const score = e.score || e.best;
    // номер сертификата: модуль, дата сдачи и короткий код из них — один и тот же при каждом открытии
    const ymdC = `${String(issued.getFullYear()).slice(2)}${String(issued.getMonth() + 1).padStart(2, "0")}${String(issued.getDate()).padStart(2, "0")}`;
    let hsh = 7; for (const ch of `${M.id}|${ymdC}|${score}|iqra`) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    const certNo = `IQ-${M.id}-${ymdC}-${hsh.toString(36).toUpperCase().slice(-4).padStart(4, "0")}`;
    const cell = (k, v) => h("div", { class: "c-cell" }, h("small", {}, k), h("b", {}, v));
    const card = h("section", { class: "cert" },
      ...["tl", "tr", "bl", "br"].map(k => h("img", { class: "c-corner " + k, src: "img/ui/sertifikat-ugol.webp", alt: "", draggable: "false", "aria-hidden": "true" })),
      h("div", { class: "c-in" },
        h("div", { class: "c-brand", html: MARK + `<span class="wm">iqra<i>.</i></span>` }),
        h("small", { class: "c-school" }, LX("Онлайн-курс чтения Корана", "Құран оқу онлайн-курсы", "Çevrim içi Kur'an okuma kursu")),
        h("h2", { class: "c-title" }, LX("Сертификат", "Сертификат", "Sertifika")),
        h("small", { class: "c-kicker" }, LX(`об окончании модуля ${M.id}`, `${M.id}-модульді аяқтағаны туралы`, `${M.id}. modülü tamamlama belgesi`)),
        h("p", { class: "c-lead" }, LX("Настоящим подтверждается, что", "Осымен расталады:", "Bu belge ile onaylanır ki")),
        nameEl,
        h("p", {}, LX("успешно сдал(а) итоговый экзамен по модулю", "модуль бойынша қорытынды емтиханды сәтті тапсырды", "aşağıdaki modülün bitirme sınavını başarıyla geçmiştir")),
        h("b", { class: "c-mod" }, `«${L(M.title)}»`),
        h("div", { class: "c-meta" },
          cell(LX("Результат", "Нәтиже", "Sonuç"), `${score} / ${EXAM_N} · ${Math.round(score / EXAM_N * 100)}%`),
          cell(LX("Номер", "Нөмірі", "Belge no"), certNo)),
        h("div", { class: "c-bottom" },
          h("div", { class: "c-sign" }, h("span", { class: "c-sig" }, "Iqra"), h("small", {}, LX("Онлайн-курс Iqra", "Iqra онлайн-курсы", "Iqra çevrim içi kursu"))),
          h("div", { class: "c-mark has-seal", html: `<img class="c-seal" src="img/ui/sertifikat-pechat.webp" alt="" draggable="false">` + MARK }),
          h("div", { class: "c-sign" }, h("span", { class: "c-date" }, new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { day: "2-digit", month: "2-digit", year: "numeric" }).format(issued)), h("small", {}, LX("Дата выдачи", "Берілген күні", "Veriliş tarihi")))),
        h("small", { class: "c-site" }, "maxandmum.github.io/quran")));
    upd();
    box.append(h("label", { class: "c-input" }, h("span", { class: "muted small" }, LX("Имя и фамилия на сертификате", "Сертификаттағы аты-жөні", "Sertifikadaki ad ve soyad")), nm, h("small", { class: "muted small" }, LX("Хранится только на этом устройстве и никуда не отправляется.", "Тек осы құрылғыда сақталады және ешқайда жіберілмейді.", "Yalnızca bu cihazda saklanır ve hiçbir yere gönderilmez."))), card,
      h("div", { class: "row", style: "margin-top:14px" }, h("button", { class: "btn", onclick: () => window.print(), html: icon("download") + esc(LX("Распечатать или сохранить PDF", "Басып шығару не PDF сақтау", "Yazdır ya da PDF kaydet")) }),
        h("a", { class: "btn ghost", href: `#/course#m${M.id}` }, LX("К курсу", "Курсқа", "Kursa dön"))));
  };
  intro();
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
      const x = backupRecord(v, { s: n => backupInt(n, 1, 114), a: n => backupInt(n, 1, 286) }, ["s", "a"]);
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
    tsb: v => backupRecord(v, { k: n => backupInt(n, 0, 2000), day: backupDay, d: counts, t: counts, vib: backupBool, goal: backupDay }, ["k", "day", "d", "t", "vib"]),
    zkFav: v => { backupAssert(Array.isArray(v) && v.length <= 2000 && v.every(smallKey)); return [...new Set(v)]; },
    azk: v => backupRecord(v, { day: backupDay, c: x => backupMap(x, smallKey, n => n === "done" ? n : count(n), 2000) }, ["day", "c"]),
    duaG: v => backupInt(v, 0, 2000)
  };
  fields.hifz = v => {
    const outer = backupMap(v, suraKey, x => x, 114);
    return Object.fromEntries(Object.entries(outer).map(([s, marks]) => [s, backupMap(marks, a => /^[1-9]\d{0,2}$/.test(a) && verseKey(`${s}:${a}`), value => typeof value === "string" ? backupDate(value) : backupFlag(value), 286)]));
  };
  return Object.assign(backupProgressDefaults(), backupRecord(progress, fields, ["xp", "lessons"]));
}
function makeProgressBackup(state) {
  const progress = Object.fromEntries(Object.keys(backupProgressDefaults()).filter(k => state[k] !== undefined).map(k => [k, state[k]]));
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
    h("p", { class: "muted small" }, LX("Скачайте копию и перенесите обучение на другой телефон или компьютер без регистрации.", "Көшірмені жүктеп алып, оқуыңызды басқа телефонға не компьютерге тіркелусіз көшіріңіз.", "Bir kopya indirip kayıt olmadan başka telefon veya bilgisayarda öğrenmeye devam edin.")));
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
        try { if (onSave) onSave(); } catch (e) { console.warn("restore sync", e); }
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
    h("p", { class: "muted small backup-includes" }, LX("В копии: уроки, задания, результаты, повторение и ошибки, закладки, заучивание и счётчики зикра. Аудио для офлайн-режима скачайте на новом устройстве.", "Көшірмеде: сабақтар, тапсырмалар, нәтижелер, қайталау және қателер, бетбелгілер, жаттау және зікір санауыштары. Офлайн аудионы жаңа құрылғыда қайта жүктеңіз.", "Yedek; dersler, görevler, sonuçlar, tekrarlar ve hatalar, yer imleri, ezber ve zikir sayaçlarını içerir. Çevrimdışı sesleri yeni cihazda yeniden indirin.")), status, preview);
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
// карточка-«паспорт»: инициалы, имя, уровень, «в облаке» и меню «⋯» с действиями аккаунта
function mePassport(u) {
  const nm = String(u.displayName || "").trim() || String(u.email || "").split("@")[0];
  const ava = esc(userInitials(u));
  const flow = accountPanel();
  const more = h("button", { class: "mp-more", type: "button", "aria-label": LX("Меню аккаунта", "Аккаунт мәзірі", "Hesap menüsü"), "aria-haspopup": "menu", "aria-expanded": "false", html: icon("dots") });
  const item = (ic, label, fn, cls = "") => h(fn.href ? "a" : "button", { class: "mp-it " + cls, role: "menuitem", ...(fn.href ? { href: fn.href } : { type: "button" }), html: icon(ic) + `<span>${esc(label)}</span>`, onclick: fn.href ? () => close() : () => { close(); fn(); } });
  const menu = h("div", { class: "mp-menu", role: "menu", hidden: true },
    item("user", LX("Изменить имя", "Атты өзгерту", "Adı değiştir"), flow.actions.edit),
    item("out", T("signOut"), flow.actions.out),
    item("trash", LX("Удалить аккаунт", "Аккаунтты жою", "Hesabı sil"), flow.actions.del, "bad"));
  const onDoc = e => { if (!menu.contains(e.target) && e.target !== more && !more.contains(e.target)) close(); };
  const onKey = e => { if (e.key === "Escape") { close(); more.focus(); } };
  function close() { menu.hidden = true; more.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); }
  more.onclick = () => { if (!menu.hidden) return close(); menu.hidden = false; more.setAttribute("aria-expanded", "true"); setTimeout(() => { document.addEventListener("pointerdown", onDoc); document.addEventListener("keydown", onKey); }, 0); };
  onRouteLeave(close);
  return { name: nm, menu: h("div", { class: "mp-menu-wrap" }, more, menu), extra: [verifyBanner(u), flow].filter(Boolean) };
}
// напоминание подтвердить почту (только для входа по почте и паролю)
function verifyBanner(u) {
  if (!needsVerify(u)) return null;
  const { auth } = AUTH.fb;
  const msg = h("p", { class: "small", style: "margin:0", hidden: true });
  const done = h("button", { class: "btn", type: "button" }, LX("Я подтвердил", "Мен растадым", "Onayladım"));
  const again = h("button", { class: "btn ghost", type: "button" }, LX("Отправить письмо ещё раз", "Хатты қайта жіберу", "E-postayı tekrar gönder"));
  done.onclick = async () => {
    done.disabled = true;
    try { await u.reload(); } catch (e) {}
    const cur = AUTH.fb && AUTH.fb.A && AUTH.fb.A.currentUser || u;
    if (cur.emailVerified) { try { await cur.getIdToken(true); } catch (e) {} AUTH.user = cur; await syncDown(); toast(LX("Почта подтверждена", "Пошта расталды", "E-posta onaylandı")); route(); return; }
    msg.textContent = LX("Пока не подтверждено. Откройте ссылку из письма (проверьте и «Спам») и нажмите ещё раз.", "Әлі расталмаған. Хаттағы сілтемені ашып (Спам бөлімін де қараңыз), қайта басыңыз.", "Henüz onaylanmadı. E-postadaki bağlantıyı açın (Spam klasörüne de bakın) ve tekrar basın.");
    msg.hidden = false; done.disabled = false;
  };
  again.onclick = async () => {
    again.disabled = true;
    try { await auth.sendEmailVerification(u); msg.textContent = LX("Письмо отправлено ещё раз.", "Хат қайта жіберілді.", "E-posta tekrar gönderildi."); }
    catch (e) { msg.textContent = e && e.code === "auth/too-many-requests" ? LX("Слишком часто. Попробуйте через несколько минут.", "Тым жиі. Бірнеше минуттан кейін көріңіз.", "Çok sık denendi. Birkaç dakika sonra tekrar deneyin.") : T("authErr") + ": " + authMsg(e); }
    msg.hidden = false; setTimeout(() => { again.disabled = false; }, 30000);
  };
  return h("section", { class: "box warn verify-box" },
    h("b", {}, LX("Подтвердите почту", "Поштаңызды растаңыз", "E-postanızı onaylayın")),
    h("p", { style: "margin:4px 0 0" }, LX(`Мы отправили письмо на ${u.email}. Откройте ссылку из письма — после этого прогресс начнёт сохраняться в аккаунте и появится на других устройствах.`, `${u.email} мекенжайына хат жібердік. Хаттағы сілтемені ашыңыз — содан кейін прогресс аккаунтта сақталып, басқа құрылғыларда да көрінеді.`, `${u.email} adresine bir e-posta gönderdik. E-postadaki bağlantıyı açın — ardından ilerlemeniz hesapta saklanmaya başlar ve diğer cihazlarda görünür.`)),
    h("div", { class: "row", style: "gap:8px;flex-wrap:wrap;margin-top:10px" }, done, again), msg);
}
function pageMe(v) {
  const lv = levelOf(S.xp), [lo, hi] = levelBounds(lv);
  const u = AUTH.user, hint = !u && authHint();
  const pct = ((S.xp - lo) / (hi - lo) * 100).toFixed(0);
  const wrap = h("div", { class: "read pf" });
  // карточка: имя, уровень, справа «Войти» (гость) или «⋯» (аккаунт); под чертой — три цифры
  let right = null, extra = [], nm = LX("Гость", "Қонақ", "Misafir"), ava = icon("user");
  if (u && !AUTH.off) { const pp = mePassport(u); nm = pp.name; ava = esc(userInitials(u)); right = pp.menu; extra = pp.extra; }
  else if (hint) { nm = hint.n; ava = esc(userInitials({ displayName: hint.n })); right = h("span", { class: "mp-more", "aria-hidden": "true", html: icon("dots") }); }
  else if (!AUTH.off || AUTH.pending) right = h("button", { class: "btn pf-in", type: "button", disabled: AUTH.off, onclick: () => openAuth() }, T("signIn"));
  const memN = CORE.suras.filter(s => suraMemorized(s.n)).length, dc = doneCount(), got = BADGES.filter(b => S.badges[b[0]]).length;
  const num = (href, n, label) => h(href ? "a" : "div", href ? { href } : {}, h("b", { class: "num" }, String(n)), h("small", {}, label));
  const card = h("section", { class: "pf-card" + (hint ? " loading" : "") },
    h("div", { class: "pf-top" }, h("span", { class: "pf-ava", "aria-hidden": "true", html: ava }),
      h("div", { class: "pf-id" }, h("h1", {}, nm), h("p", {}, `${T("level")} ${lv} · ${S.xp} ${T("xp")}`), h("div", { class: "pf-bar" }, h("i", { style: `width:${pct}%` }))),
      right),
    h("div", { class: "pf-nums" },
      num("#/course", dc, LX(`${plRu(dc, "урок", "урока", "уроков")} из ${COURSE.lessons.length}`, `сабақ / ${COURSE.lessons.length}`, `ders / ${COURSE.lessons.length}`)),
      num("#/suras/hifz", memN, LX(plRu(memN, "сура наизусть", "суры наизусть", "сур наизусть"), "сүре жатқа", "sure ezber")),
      num(null, got, LX(plRu(got, "награда", "награды", "наград"), "марапат", "ödül"))));
  // сегодня: кольцо цели дня и неделя
  const todayX = S.days[today()] || 0, left = Math.max(0, S.goal - todayX);
  const R = 40, C = 2 * Math.PI * R, fr = Math.min(1, todayX / S.goal);
  const ring = h("div", { class: "pf-ring", role: "img", "aria-label": `${todayX} / ${S.goal}`, html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="tr"/><circle cx="50" cy="50" r="${R}" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - fr)).toFixed(1)}" transform="rotate(-90 50 50)"/></svg><b class="num">${todayX}</b><small>${esc(LX("из", "/", "/"))} ${S.goal}</small>` });
  const days = S.lang === "ru" ? UI.dayNames[1] : S.lang === "tr" ? UI.dayTr : UI.dayNames[0];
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
  const langName = { kk: "Қазақша", ru: "Русский", tr: "Türkçe" }[S.lang];
  const PF_PIC = { bell: "bell", sun: "globe", target: "target" }; // строки профиля с картинкой из меню «Ещё»
  const row = (ic, label, val, fn) => h("button", { class: "pf-row", type: "button", onclick: fn }, h("span", { class: "ic" + (PF_PIC[ic] ? " c pf-mic" : PF_IC[ic] ? " c" : ""), html: PF_PIC[ic] ? mic(PF_PIC[ic]) : PF_IC[ic] || icon(ic) }), h("span", { class: "t" }, h("b", {}, label), h("small", {}, val)), h("span", { class: "ch", html: icon("chev") }));
  const goalSheet = (instant = false) => openSheet(T("dailyGoal"), h("div", { class: "stack" }, h("p", { class: "muted small" }, LX("Сколько очков в день вы хотите набирать. Очки дают уроки, тренажёры и повторение.", "Күніне қанша ұпай жинағыңыз келеді. Ұпайды сабақтар, жаттықтырғыштар және қайталау береді.", "Günde kaç puan toplamak istiyorsunuz. Puanlar dersler, alıştırmalar ve tekrarlardan gelir.")),
    h("div", { class: "seg" }, [[15, "goals"], [30, "goalm"], [60, "goalh"]].map(([g, k]) => h("button", { type: "button", "aria-pressed": String(S.goal === g), onclick: async () => { if (S.goal === g) return; S.goal = g; save(); await rerender(); goalSheet(true); } }, `${T(k)} · ${g}`)))), instant);
  const remSheet = () => { const rc = remindCard(); rc.classList.add("bare"); rc.querySelector("h2")?.remove(); openSheet(LX("Напоминание об уроке", "Сабақ туралы еске салу", "Ders hatırlatması"), rc); };
  const setSheet = (instant = false) => {
    const themeSeg = h("div", { class: "seg" }, [["light", "light"], ["dark", "dark"], ["system", "system"]].map(([th, k]) => h("button", { type: "button", "data-theme-opt": th, "aria-pressed": String((S.theme || "light") === th), onclick: () => setTheme(th) }, T(k))));
    const langSeg = h("div", { class: "seg" }, [["kk", "Қазақша"], ["ru", "Русский"], ["tr", "Türkçe"]].map(([l, t]) => h("button", { "aria-pressed": String(S.lang === l), onclick: async () => { if (S.lang === l) return; await setLang(l); setSheet(true); } }, t)));
    const confirmBox = h("div", { class: "box warn", hidden: true }, h("p", {}, T("resetAsk")),
      h("div", { class: "row", style: "margin-top:10px" }, h("button", { class: "btn danger", onclick: () => { const keep = { lang: S.lang, langManual: S.langManual, theme: S.theme, seen: S.seen }; S = Object.assign(blank(), keep); save(); toast(T("resetDone")); shell(); route(); } }, T("yesReset")),
        h("button", { class: "btn ghost", onclick: () => confirmBox.hidden = true }, T("cancel"))));
    openSheet(LX("Язык и вид", "Тіл және көрініс", "Dil ve görünüm"), h("div", { class: "stack" },
      h("div", { class: "setrow" }, h("span", {}, T("language")), langSeg),
      h("div", { class: "setrow" }, h("span", {}, T("theme")), themeSeg),
      arzRow(),
      h("p", { class: "muted small" }, T("savedHere")),
      // перенос прогресса файлом: без аккаунта это единственный способ продолжить на другом устройстве
      menuFold("pfsave", LX("Сохранение прогресса", "Прогресті сақтау", "İlerlemeyi yedekle"), LX("Файл для другого устройства", "Басқа құрылғыға арналған файл", "Başka cihaz için dosya"), (() => { const c = progressBackupCard(); c.classList.add("bare"); c.querySelector("h2")?.remove(); return c; })()),
      menuFold("pfdel", LX("Удаление прогресса", "Прогресті өшіру", "İlerlemeyi sil"), LX("Потребуется подтверждение", "Растау қажет", "Onay gerekir"), h("div", {}, h("button", { class: "btn ghost danger-link", type: "button", onclick: () => confirmBox.hidden = false }, T("reset")), confirmBox))), instant);
  };
  const sets = h("div", { class: "pf-sec pf-set" }, h("h3", { class: "pf-st" }, T("settings")), h("div", { class: "pf-list" },
    row("target", T("dailyGoal"), `${goalName} · ${S.goal}`, goalSheet),
    row("bell", LX("Напоминание", "Еске салу", "Hatırlatma"), S.remT || LX("Не задано", "Қойылмаған", "Ayarlanmadı"), remSheet),
    row("sun", LX("Язык и вид", "Тіл және көрініс", "Dil ve görünüm"), langName, setSheet)));
  wrap.append(h("div", { class: "pf-grid" }, h("div", { class: "pf-col" }, card, ...extra, todayCard), h("div", { class: "pf-col" }, awCard, rep), sets));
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
  picsReady(card, 700).then(() => {
    if (oldSheet && oldSheet !== back) oldSheet.remove();
    if (closed) return;
    back.style.visibility = "";
    if (instant) setTimeout(() => back.classList.remove("now"), 60); else requestAnimationFrame(() => back.classList.add("in"));
    setTimeout(() => x.focus({ preventScroll: true }), 50);
  });
  return close;
}

/* ═════════════ аккаунт и синхронизация (Firebase) ═════════════ */
const FB_V = "10.12.5";
const AUTH = { off: true, user: null, fb: null, pending: true };
// подсказка «был вход»: пока Firebase загружается (1–2 с после запуска), профиль сразу показывает аккаунт, а не форму входа
const AUTH_HINT = "iqra.authHint";
// подсказка живёт, пока Firebase не ответил «никто не вошёл» (без интернета профиль тоже показывает аккаунт)
const authHint = () => { const h0 = lsGet(AUTH_HINT); return (AUTH.pending || AUTH.off) && !AUTH.user && h0 && h0.n ? h0 : null; };
const authDone = () => { if (!AUTH.pending) return; AUTH.pending = false; renderAvatar(); if (/^#\/me/.test(location.hash)) route(); };
const AUTH_MSG = {
  "auth/invalid-credential": ["Пошта немесе құпиясөз қате", "Неверная почта или пароль", "E-posta veya şifre hatalı"],
  "auth/wrong-password": ["Пошта немесе құпиясөз қате", "Неверная почта или пароль", "E-posta veya şifre hatalı"],
  "auth/user-not-found": ["Мұндай аккаунт жоқ", "Такого аккаунта нет", "Böyle bir hesap yok"],
  // регистрация новых аккаунтов закрыта в Firebase: так отвечает и вход через Google для нового адреса
  "auth/admin-restricted-operation": ["Жаңа аккаунттарды тіркеу жабық. Кірусіз бәрі жұмыс істейді — прогресс осы құрылғыда сақталады.", "Регистрация новых аккаунтов закрыта. Всё работает без входа — прогресс сохраняется на этом устройстве.", "Yeni hesap kaydı kapalı. Giriş yapmadan her şey çalışır — ilerleme bu cihazda saklanır."],
  "auth/operation-not-allowed": ["Жаңа аккаунттарды тіркеу жабық. Кірусіз бәрі жұмыс істейді — прогресс осы құрылғыда сақталады.", "Регистрация новых аккаунтов закрыта. Всё работает без входа — прогресс сохраняется на этом устройстве.", "Yeni hesap kaydı kapalı. Giriş yapmadan her şey çalışır — ilerleme bu cihazda saklanır."],
  "auth/email-already-in-use": ["Бұл пошта тіркелген — кіріңіз", "Эта почта уже зарегистрирована — войдите", "Bu e-posta zaten kayıtlı — giriş yapın"],
  "auth/weak-password": ["Құпиясөз тым қысқа (кемінде 6 таңба)", "Слишком короткий пароль (не меньше 6 символов)", "Şifre çok kısa (en az 6 karakter)"],
  "auth/invalid-email": ["Пошта дұрыс жазылмаған", "Почта указана неверно", "E-posta adresi hatalı"],
  "auth/missing-password": ["Құпиясөзді жазыңыз", "Введите пароль", "Şifrenizi yazın"],
  "auth/network-request-failed": ["Интернет байланысы жоқ", "Нет соединения с интернетом", "İnternet bağlantısı yok"],
  "auth/too-many-requests": ["Әрекет тым көп. Біраздан кейін қайталаңыз", "Слишком много попыток. Повторите позже", "Çok fazla deneme. Biraz sonra tekrar deneyin"],
  "auth/unauthorized-domain": ["Бұл домен Firebase баптауларында рұқсат етілмеген", "Этот домен не разрешён в настройках Firebase", "Bu alan adına Firebase ayarlarında izin verilmemiş"],
};
const authMsg = e => { const m = AUTH_MSG[e && e.code]; if (!m) console.warn("auth", e); return (m || ["Кіру мүмкін болмады. Кейінірек қайталаңыз.", "Не удалось войти. Попробуйте позже.", "Giriş yapılamadı. Daha sonra tekrar deneyin."])[S.lang === "kk" ? 0 : S.lang === "tr" ? 2 : 1]; };
async function initAuth() {
  let cfg;
  try { cfg = await fetchJSON("data/firebase.json"); } catch (e) { authDone(); return; }
  if (!cfg || !cfg.apiKey) { authDone(); return; }
  try {
    const [app, auth, fs] = await Promise.all(["app", "auth", "firestore"].map(m => import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${m}.js`)));
    const fa = app.initializeApp(cfg);
    // защита от ботов (Firebase App Check + Fraud Defense / reCAPTCHA): включается, когда в data/firebase.json есть appCheckKey
    if (cfg.appCheckKey) { try { const ac = await import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-app-check.js`); const acI = ac.initializeAppCheck(fa, { provider: cfg.appCheckEnterprise ? new ac.ReCaptchaEnterpriseProvider(cfg.appCheckKey) : new ac.ReCaptchaV3Provider(cfg.appCheckKey), isTokenAutoRefreshEnabled: true });
      // проверка защиты: открыть сайт с ?appcheck — покажет, выдала ли защита пропуск
      if (/[?&]appcheck\b/.test(location.search)) ac.getToken(acI).then(() => toast("App Check: OK ✓"), e => toast("App Check: " + (e && e.message || e))); } catch (e) { console.warn("appcheck", e); } }
    const A = auth.getAuth(fa); A.languageCode = LX("ru", "kk", "tr");
    AUTH.fb = { auth, fs, A, db: fs.getFirestore(fa) }; AUTH.off = false;
    auth.getRedirectResult(A).catch(e => toast(T("authErr") + ": " + authMsg(e)));
    auth.onAuthStateChanged(A, async u => {
      const was = AUTH.user, wasPending = AUTH.pending; AUTH.user = u;
      if (u) lsSet(AUTH_HINT, { n: String(u.displayName || "").trim() || String(u.email || "").split("@")[0] });
      else { try { localStorage.removeItem(AUTH_HINT); } catch (e) {} }
      AUTH.pending = false;
      renderAvatar();
      if ((wasPending || !!was !== !!u) && /^#\/me/.test(location.hash)) route();
      // облако только читаем: при входе переносим прогресс на устройство и больше ничего туда не пишем (19.12.2026)
      onSave = null;
      if (u) { await syncDown(); if (/^#\/me/.test(location.hash)) route(); }
    });
    if (/^#\/me/.test(location.hash)) route();
  } catch (e) { console.warn("auth", e); authDone(); }
}
function mergeState(a, b) { // объединяем прогресс двух устройств — ничего не теряем
  const newer = (a.at || 0) >= (b.at || 0) ? a : b, m = Object.assign(blank(), newer);
  m.xp = Math.max(a.xp || 0, b.xp || 0);
  m.consent = [a.consent, b.consent].filter(Boolean).sort((x, y) => (y.at || 0) - (x.at || 0))[0];
  const maxMap = (x = {}, y = {}) => { const o = Object.assign({}, x); for (const k in y) o[k] = Math.max(o[k] || 0, y[k] || 0); return o; };
  const union = (x = {}, y = {}) => Object.assign({}, y, x);
  m.days = maxMap(a.days, b.days); m.tests = maxMap(a.tests, b.tests);
  if (a.last || b.last) m.last = ((a.last && a.last.t) || 0) >= ((b.last && b.last.t) || 0) ? (a.last || b.last) : b.last;
  m.lessons = union(a.lessons, b.lessons); m.ex = union(a.ex, b.ex); m.badges = union(a.badges, b.badges); m.seen = union(a.seen, b.seen);
  m.hifzAwarded = union(a.hifzAwarded, b.hifzAwarded); m.hifzBonus = union(a.hifzBonus, b.hifzBonus);
  m.hifz = {}; for (const k of new Set([...Object.keys(a.hifz || {}), ...Object.keys(b.hifz || {})])) m.hifz[k] = union((a.hifz || {})[k], (b.hifz || {})[k]);
  m.tr = { n: Math.max(a.tr?.n || 0, b.tr?.n || 0), ok: Math.max(a.tr?.ok || 0, b.tr?.ok || 0) };
  { const sum = x => x && x.t ? Object.values(x.t).reduce((p, q) => p + (+q || 0), 0) : 0; m.tsb = sum(a.tsb) >= sum(b.tsb) ? a.tsb : b.tsb; }
  // перенос из облака односторонний — объединяем и остальное, чтобы ничего не потерять
  m.bm = union(a.bm, b.bm); m.rv = union(a.rv, b.rv); m.lessonSteps = union(a.lessonSteps, b.lessonSteps);
  m.mistakes = union(a.mistakes, b.mistakes);
  for (const k in (b.mistakes || {})) { const x = (a.mistakes || {})[k], y = b.mistakes[k]; if (x && y && String(y.last || "") > String(x.last || "")) m.mistakes[k] = y; }
  m.exams = union(a.exams, b.exams);
  if (a.qz || b.qz) m.qz = { d: maxMap(a.qz?.d, b.qz?.d), b: maxMap(a.qz?.b, b.qz?.b), s: maxMap(a.qz?.s, b.qz?.s) };
  for (const k in (b.exams || {})) { const x = (a.exams || {})[k], y = b.exams[k]; if (x && y) m.exams[k] = Object.assign({}, x, { best: Math.max(x.best || 0, y.best || 0), passed: !!(x.passed || y.passed) }); }
  if (Array.isArray(a.zkFav) || Array.isArray(b.zkFav)) m.zkFav = [...new Set([...(a.zkFav || []), ...(b.zkFav || [])])];
  if (!m.place) m.place = a.place || b.place || null;
  if (m.placeFrom == null) m.placeFrom = a.placeFrom ?? b.placeFrom;
  if (m.placeFrom == null) delete m.placeFrom;
  m.at = Math.max(a.at || 0, b.at || 0);
  return m;
}
// почта, указанная при регистрации, должна быть подтверждена — до этого прогресс в облако не пишется (так требуют и правила базы)
const needsVerify = u => !!u && !u.emailVerified && (u.providerData || []).some(p => p.providerId === "password");
// Перенос прогресса из облака на устройство (с 19.12.2026 облако только читается, регистрация закрыта).
// Облачная копия объединяется с прогрессом на устройстве: ничего не теряется (максимум/объединение по каждому пункту).
async function syncDown() {
  const { fs, db } = AUTH.fb, u = AUTH.user;
  if (needsVerify(u)) return;
  try {
    const snap = await fs.getDoc(fs.doc(db, "users", u.uid));
    if (!snap.exists()) return;
    const remote = JSON.parse(snap.data().state || "{}");
    // язык и тема — с этого устройства; но если здесь язык подобран автоматически (новое устройство, иконка на iPhone),
    // а в аккаунте сохранён выбранный вручную — берём его
    const useRemoteLang = !S.langManual && remote.langManual && ["ru", "kk", "tr"].includes(remote.lang) && remote.lang !== S.lang;
    const keep = useRemoteLang ? { lang: remote.lang, langManual: true, theme: S.theme } : { lang: S.lang, langManual: S.langManual, theme: S.theme };
    const first = !S.cloudMoved;
    S = Object.assign(mergeState(S, remote), keep, { cloudMoved: S.cloudMoved || Date.now() });
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (useRemoteLang) { document.documentElement.lang = S.lang; await rerender(); } else renderTopStats();
    if (first) toast(LX("Ваш прогресс перенесён на это устройство", "Прогресіңіз осы құрылғыға көшірілді", "İlerlemeniz bu cihaza aktarıldı"));
  } catch (e) { console.warn("sync", e); }
}
let pushT = null;
const pushSoon = () => { clearTimeout(pushT); pushT = setTimeout(pushNow, 1500); };
async function pushNow() {
  return; // облако больше не пополняется: прогресс хранится только на устройстве
  if (!AUTH.user || !AUTH.fb || needsVerify(AUTH.user)) return;
  const { fs, db } = AUTH.fb;
  try { await fs.setDoc(fs.doc(db, "users", AUTH.user.uid), { state: JSON.stringify(S), at: Date.now(), name: AUTH.user.displayName || "" }); }
  catch (e) { console.warn("push", e); }
}
// аватар — всегда инициалы имени и фамилии (без фото из Google); меняются вместе с именем
function userInitials(u) {
  const nm = String(u.displayName || "").trim() || String(u.email || "").split("@")[0];
  return nm.split(/\s+/).filter(Boolean).slice(0, 2).map(w => profileInitial(w)).join("") || "?";
}
function renderAvatar() {
  const a = $("#avatar"); if (!a) return;
  const u = AUTH.user || authHint() && { displayName: authHint().n };
  a.classList.toggle("on", !!u);
  if (u) a.innerHTML = `<span>${esc(userInitials(u))}</span>`;
  else a.innerHTML = icon("user");
}
function accountPanel() {
  const box = h("div", { class: "panel stack acc" });
  if (AUTH.off) {
    box.append(h("div", { class: "row", style: "gap:12px;flex-wrap:nowrap" }, h("span", { class: "acc-ic", html: icon("cloud") }),
      h("div", {}, h("b", {}, T("acc")), h("p", { class: "muted small" }, T("accWhy") + " " + T("accSoon")))));
    return box;
  }
  const { auth, A } = AUTH.fb;
  const u = AUTH.user;
  if (u) {
    const out = h("button", { class: "btn ghost", html: icon("out") + esc(T("signOut")) });
    out.onclick = async () => { await pushNow(); await auth.signOut(A); };
    // изменить профиль: имя и фамилия (хранятся в аккаунте Firebase как displayName)
    const edit = h("button", { class: "btn ghost", type: "button", html: icon("user") + esc(LX("Изменить профиль", "Профильді өзгерту", "Profili düzenle")) });
    const form = h("form", { class: "acc-edit stack", hidden: true, novalidate: true });
    edit.onclick = () => {
      form.hidden = !form.hidden; if (form.hidden) return; form.innerHTML = "";
      const parts = String(u.displayName || "").trim().split(/\s+/);
      const fld = (label, val, ac) => { const i = h("input", { type: "text", value: val, maxlength: "40", autocomplete: ac }); return [h("label", { class: "fld" }, h("span", { class: "muted small" }, label), i), i]; };
      const [l1, fn] = fld(LX("Имя", "Аты", "Ad"), parts[0] || "", "given-name");
      const [l2, ln] = fld(LX("Фамилия", "Тегі", "Soyad"), parts.slice(1).join(" "), "family-name");
      const err = h("p", { class: "small", style: "color:var(--bad);margin:0", hidden: true });
      const save = h("button", { class: "btn", type: "submit" }, LX("Сохранить", "Сақтау", "Kaydet"));
      const cancel = h("button", { class: "btn ghost", type: "button", onclick: () => { form.hidden = true; } }, LX("Отмена", "Болдырмау", "Vazgeç"));
      form.append(l1, l2, err, h("div", { class: "row", style: "gap:10px;flex-wrap:wrap" }, save, cancel));
      fn.oninput = () => { err.hidden = true; };
      form.onsubmit = async e => {
        e.preventDefault();
        const name = [fn.value, ln.value].map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean).join(" ");
        if (!fn.value.trim()) { err.textContent = LX("Введите имя", "Атыңызды жазыңыз", "Adınızı yazın"); err.hidden = false; fn.focus(); return; }
        save.disabled = true;
        try { await auth.updateProfile(u, { displayName: name }); renderAvatar(); await pushNow(); toast(LX("Профиль сохранён", "Профиль сақталды", "Profil kaydedildi")); route(); }
        catch (e2) { err.textContent = T("authErr") + ": " + authMsg(e2); err.hidden = false; save.disabled = false; }
      };
      requestAnimationFrame(() => fn.focus());
    };
    // удаление аккаунта: документ в базе + сам аккаунт; прогресс на этом устройстве остаётся
    const del = h("button", { class: "btn ghost danger-link", type: "button", html: icon("trash") + esc(LX("Удалить аккаунт", "Аккаунтты жою", "Hesabı sil")) });
    const ask = h("div", { class: "box warn acc-del", hidden: true });
    del.onclick = () => {
      ask.hidden = false; ask.innerHTML = "";
      const yes = h("button", { class: "btn danger", type: "button" }, LX("Да, удалить навсегда", "Иә, біржола жою", "Evet, kalıcı olarak sil"));
      const no = h("button", { class: "btn ghost", type: "button", onclick: () => { ask.hidden = true; } }, LX("Отмена", "Болдырмау", "Vazgeç"));
      ask.append(h("p", {}, LX("Аккаунт и старая копия прогресса в облаке будут удалены без возможности восстановления. Прогресс на этом устройстве останется.", "Аккаунт пен бұлттағы прогресс көшірмесі қалпына келтірусіз жойылады. Осы құрылғыдағы прогресс қалады.", "Hesap ve buluttaki ilerleme kopyası geri getirilemeyecek şekilde silinecek. Bu cihazdaki ilerleme kalır.")), h("div", { class: "row", style: "gap:10px;flex-wrap:wrap" }, yes, no));
      yes.onclick = async () => {
        yes.disabled = true; const { fs, db } = AUTH.fb; const saveWas = onSave; onSave = null;
        const run = async () => { await fs.deleteDoc(fs.doc(db, "users", u.uid)); await auth.deleteUser(u); };
        try { await run(); toast(LX("Аккаунт удалён", "Аккаунт жойылды", "Hesap silindi")); }
        catch (e) {
          if (e && e.code === "auth/requires-recent-login") {
            try {
              if ((u.providerData || []).some(p => p.providerId === "google.com")) { await auth.reauthenticateWithPopup(u, new auth.GoogleAuthProvider()); await run(); toast(LX("Аккаунт удалён", "Аккаунт жойылды", "Hesap silindi")); return; }
              toast(LX("Для удаления войдите заново: выйдите, войдите и сразу нажмите «Удалить аккаунт».", "Жою үшін қайта кіріңіз: шығып, кіріп, бірден «Аккаунтты жою» батырмасын басыңыз.", "Silmek için yeniden giriş yapın: çıkış yapıp giriş yapın ve hemen «Hesabı sil»e basın."));
            } catch (e2) { toast(T("authErr") + ": " + authMsg(e2)); }
          } else toast(T("authErr") + ": " + authMsg(e));
          onSave = saveWas; yes.disabled = false;
        }
      };
    };
    // вошёл: имя и действия — в карточке-«паспорте» вверху профиля (pageMe); здесь только форма имени и подтверждение удаления
    box.className = "acc-flow"; box.append(form, ask);
    box.actions = { edit: () => edit.onclick(), out: () => out.onclick(), del: () => del.onclick() };
    return box;
  }
  // гость: в профиле только приглашение, сама форма входа — в отдельном окне
  box.className = "acc-invite";
  box.append(h("span", { class: "acc-ic", html: icon("cloud") }),
    h("div", { class: "ai-t" }, h("b", {}, LX("Сохраните прогресс", "Прогресті сақтаңыз", "İlerlemenizi kaydedin")), h("small", {}, LX("Войдите, чтобы не потерять уроки", "Сабақтар жоғалмауы үшін кіріңіз", "Dersleriniz kaybolmasın diye giriş yapın"))),
    h("button", { class: "btn", type: "button", onclick: () => openAuth() }, T("signIn")));
  return box;
}
// регистрация новых аккаунтов закрыта (19.12.2026): окно только для входа в уже существующий аккаунт
function openAuth() {
  if (!AUTH.fb) return;
  document.querySelector(".auth-sheet")?.remove();
  const { auth, A } = AUTH.fb;
  const back = h("div", { class: "auth-sheet", role: "dialog", "aria-modal": "true", "aria-label": T("signIn") });
  const card = h("div", { class: "as-card" });
  back.append(card);
  const prevFocus = document.activeElement;
  let closed = false; const close = now => { if (closed) return; closed = true; document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("sheet-open"); if (!back.isConnected) return; if (now === true) back.remove(); else { back.classList.add("out"); setTimeout(() => back.remove(), 280); } try { prevFocus?.isConnected && prevFocus.focus({ preventScroll: true }); } catch (e) {} };
  const onKey = e => { if (e.key === "Escape") close(); };
  back.addEventListener("pointerdown", e => { if (e.target === back) close(); });
  document.addEventListener("keydown", onKey);
  onRouteLeave(close);
  // свайп вниз закрывает окно на телефоне
  sheetSwipe(back, card, close);
  const mode = "in"; let consentTick = false;
  const draw = () => {
    card.innerHTML = "";
    const brand = h("div", { class: "brand as-brand", "aria-hidden": "true", html: MARK + '<span class="wm">iqra<i>.</i></span>' });
    const x = h("button", { class: "as-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close") });
    x.onclick = close;
    const err = h("p", { class: "fb bad", role: "alert" });
    const field = (label, input) => h("label", { class: "as-f" }, h("span", {}, label), input);
    const em = h("input", { type: "email", autocomplete: "email", placeholder: "name@mail.com", required: true });
    const pw = h("input", { type: "password", autocomplete: mode === "in" ? "current-password" : "new-password", placeholder: mode === "up" ? LX("Не меньше 6 символов", "Кемінде 6 таңба", "En az 6 karakter") : "", minlength: 6, required: true });
    const nm = mode === "up" ? h("input", { type: "text", autocomplete: "name", placeholder: LX("Как к вам обращаться", "Сізді қалай атаймыз", "Size nasıl hitap edelim") }) : null;
    const sub = h("button", { class: "btn as-main", type: "submit" }, mode === "in" ? T("signIn") : LX("Создать аккаунт", "Аккаунт ашу", "Hesap oluştur"));
    const form = h("form", { class: "as-form", novalidate: true },
      nm ? field(LX("Имя", "Аты", "Ad"), nm) : null,
      field(LX("Почта", "Пошта", "E-posta"), em),
      field(LX("Пароль", "Құпиясөз", "Şifre"), pw));
    if (mode === "in") {
      const fg = h("button", { class: "linkbtn as-forgot", type: "button" }, T("forgot"));
      fg.onclick = async () => { if (!em.value.trim()) { err.className = "fb bad"; err.textContent = T("needEmail"); em.focus(); return; } try { await auth.sendPasswordResetEmail(A, em.value.trim()); err.className = "fb ok"; err.textContent = T("resetSent"); } catch (x2) { err.className = "fb bad"; err.textContent = authMsg(x2); } };
      form.append(fg);
    }
    // согласие на обработку ПД — отдельной галочкой, без отметки по умолчанию; без него кнопки входа неактивны
    const had = S.consent && S.consent.v >= CONSENT_VER;
    const cLink = h("a", { href: "#/consent" }, LX("обработку персональных данных", "Дербес деректерімді өңдеуге", "Kişisel verilerimin işlenmesine"));
    // текст согласия открываем поверх формы — введённое не пропадает
    cLink.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      const doc = h("div", { class: "as-doc", role: "document" });
      const backBtn = h("button", { class: "btn ghost as-doc-back", type: "button" }, "← " + LX("Назад", "Артқа", "Geri"));
      const okBtn = had ? null : h("button", { class: "btn as-doc-ok", type: "button" }, LX("Даю согласие", "Келісім беремін", "Onay veriyorum"));
      const shut = () => { doc.remove(); card.scrollTop = 0; };
      backBtn.onclick = shut;
      if (okBtn) okBtn.onclick = () => { cbox.checked = true; cbox.onchange(); shut(); };
      const body = h("div", { class: "as-doc-body" }); pageConsent(body, true);
      appendAll(doc, h("div", { class: "as-doc-bar" }, backBtn), body, okBtn ? h("div", { class: "as-doc-foot" }, okBtn) : null);
      card.append(doc); doc.scrollTop = 0;
    });
    let cbox = null, cons;
    if (had) cons = h("p", { class: "as-consent done" }, LX("Согласие на ", "", ""), cLink, LX(" дано " + new Date(S.consent.at).toLocaleDateString("ru-RU"), " келісім берілген: " + new Date(S.consent.at).toLocaleDateString("ru-RU"), " onay verildi: " + new Date(S.consent.at).toLocaleDateString("tr-TR")));
    else {
      cbox = h("input", { type: "checkbox", class: "as-cb" }); cbox.checked = consentTick;
      cons = h("label", { class: "as-consent" }, cbox, h("span", {}, LX("Я даю согласие на ", "", ""), cLink, LX("", " келісім беремін", " onay veriyorum")));
    }
    const okConsent = () => had || (cbox && cbox.checked);
    const needMsg = LX("Отметьте согласие на обработку персональных данных", "Дербес деректерді өңдеуге келісімді белгілеңіз", "Kişisel verilerin işlenmesine onayı işaretleyin");
    const askConsent = () => { err.className = "fb bad"; err.textContent = needMsg; cons.classList.remove("shake"); void cons.offsetWidth; cons.classList.add("shake", "need"); cbox?.focus({ preventScroll: true }); };
    const syncBtns = () => { const ok = okConsent(); sub.classList.toggle("off", !ok); g.classList.toggle("off", !ok); if (ok) cons.classList.remove("need"); };
    const giveConsent = () => { if (!had) { S.consent = { v: CONSENT_VER, at: Date.now() }; save(); } };
    form.append(err, cons, sub);
    form.onsubmit = async e => {
      e.preventDefault(); err.className = "fb bad"; err.textContent = "";
      if (!okConsent()) { askConsent(); return; }
      giveConsent(); sub.disabled = true;
      try {
        await auth.signInWithEmailAndPassword(A, em.value.trim(), pw.value);
        close(); route();
      } catch (x2) { err.textContent = authMsg(x2); }
      sub.disabled = false;
    };
    const g = h("button", { class: "btn ghost gbtn", type: "button", html: GOOGLE_G + esc(LX("Продолжить с Google", "Google арқылы жалғастыру", "Google ile devam et")) });
    g.onclick = async () => {
      if (!okConsent()) { askConsent(); return; }
      giveConsent();
      const p = new auth.GoogleAuthProvider();
      try { await auth.signInWithPopup(A, p); close(); }
      catch (e) {
        if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") auth.signInWithRedirect(A, p);
        else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") { err.className = "fb bad"; err.textContent = authMsg(e); }
      }
    };
    if (cbox) cbox.onchange = () => { consentTick = cbox.checked; if (cbox.checked && err.textContent === needMsg) err.textContent = ""; syncBtns(); };
    syncBtns();
    const sw = h("p", { class: "as-sw as-closed" }, LX("Регистрация новых аккаунтов закрыта — всё работает без входа, прогресс сохраняется на этом устройстве.", "Жаңа аккаунттарды тіркеу жабық — кірусіз бәрі жұмыс істейді, прогресс осы құрылғыда сақталады.", "Yeni hesap kaydı kapalı — giriş yapmadan her şey çalışır, ilerleme bu cihazda saklanır."));
    const legal = h("p", { class: "as-legal" }, LX("Как мы храним данные — в ", "Деректерді қалай сақтайтынымыз — ", "Verileri nasıl sakladığımız: "), h("a", { href: "#/privacy" }, LX("политике конфиденциальности", "құпиялылық саясатында", "gizlilik politikası")));
    card.append(h("div", { class: "as-grip", "aria-hidden": "true" }), h("div", { class: "as-top" }, brand, x),
      h("div", { class: "zst as-pic has-pic", "aria-hidden": "true", html: pic("vhod-zastavka") }),
      h("h2", {}, LX("Вход в аккаунт", "Аккаунтқа кіру", "Hesaba giriş")),
      form, h("div", { class: "or" }, h("span", {}, T("orDiv"))), g, sw, legal);
  };
  draw();
  document.body.append(back);
  document.documentElement.classList.add("sheet-open");
  requestAnimationFrame(() => back.classList.add("in"));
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
  if (S.instOffer || !canOfferInstall() || $(".inst-strip")) return;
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
const SITE_URL = "https://maxandmum.github.io/quran/";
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
let N99_MODE = null, N99_I = null;
async function pageNames(v) {
  markSeen("names");
  const info = h("button", { class: "iconbtn n99-info", type: "button", "aria-label": LX("Об этом списке", "Бұл тізім туралы", "Bu liste hakkında"), html: icon("help"),
    onclick: () => openSheet(LX("Об этом списке", "Бұл тізім туралы", "Bu liste hakkında"), h("p", {}, LX("Список — самый распространённый, по хадису ат-Тирмизи (3507); сам перечень многие учёные считают слабым по цепочке, хотя имена взяты из Корана и Сунны. Значения переданы кратко — для глубокого понимания обращайтесь к толкованиям учёных.", "Тізім — ең кең тараған, ат-Тирмизи хадисі бойынша (3507); ғалымдардың көбі бұл тізімнің тізбегін әлсіз санайды, бірақ есімдер Құран мен Сүннеттен алынған. Мағыналары қысқаша — терең түсіну үшін ғалымдардың түсіндірмелеріне жүгініңіз.", "Liste en yaygın olan Tirmizî rivayetidir (3507); âlimlerin çoğu bu sayımın senedini zayıf sayar, ancak isimler Kur'an ve Sünnet'te geçer. Anlamlar kısaca verilmiştir; ayrıntı için âlimlerin şerhlerine başvurun."))) });
  v.append(backHead("#/", LX("99 имён Аллаха", "Алланың 99 есімі", "Esmâ-ül Hüsnâ"), LX("Аль-асма аль-хусна — прекраснейшие имена", "Әл-Асмаул-хусна — ең көркем есімдер", "Allah'ın en güzel isimleri"), info));
  const loading = h("div", { class: "loading" }, "…"); v.append(loading);
  let list; try { list = await loadNames(); } catch (e) { loading.textContent = LX("Не удалось загрузить. Проверьте интернет.", "Жүктеу мүмкін болмады.", "Yüklenemedi. İnterneti kontrol edin."); return; }
  if (!v.isConnected) return; loading.remove();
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
        h("section", { class: "n99-day" }, h("span", { class: "n99-k" }, LX("Имя дня", "Күннің есімі", "Günün ismi") + ` · ${di + 1} / 99`), h("div", { class: "n99-ar", lang: "ar" }, d[0]), h("b", {}, nameTl(d)), h("p", {}, nameMean(d))),
        h("ol", { class: "n99-grid" }, list.map((n, i) => h("li", {}, h("button", { type: "button", class: "n99-c" + (i === di ? " today" : ""), onclick: () => { N99_I = i; setMode("deck"); scrollTo(0, 0); } },
          h("i", { class: "num" }, String(i + 1)), h("span", { class: "n99-a", lang: "ar" }, n[0]), h("b", {}, nameTl(n)), h("small", {}, nameMean(n)))))));
      return;
    }
    // колода — настоящая стопка: нажатие — плавный переворот, как у карточек зикров; свайп или стрелки — листать.
    // Пока карточку тянут в сторону, под ней видна стопка, и следующая карточка (уже с нужным именем) поднимается;
    // отпустили — верхняя улетает, а следующая достаётся из-под неё. В покое и при перевороте стопка спрятана.
    const stage = h("div", { class: "deck" });
    let flip = false;
    const faceKids = (i, fl) => { const n = list[i]; return [h("span", { class: "dk-n" }, `${i + 1} ${LX("из", "/", "/")} 99` + (i === di ? " · " + LX("имя дня", "күннің есімі", "günün ismi") : "")),
      fl ? h("p", { class: "dk-m" }, nameMean(n)) : h("span", { class: "dk-a", lang: "ar" }, n[0]),
      h("b", {}, nameTl(n)),
      h("span", { class: "dk-h", html: icon("flip") + esc(fl ? LX("Нажмите — вернуть имя", "Басыңыз — есімге оралу", "Dokunun — isme dön") : LX("Нажмите — значение", "Басыңыз — мағынасы", "Dokunun — anlamı")) })]; };
    const face = h("span", { class: "dk-face" });
    const card = h("button", { type: "button", class: "dk", "aria-live": "polite" }, face);
    const uFace = h("span", { class: "dk-face" });
    const u1 = h("div", { class: "dk-under", "aria-hidden": "true" }, uFace), u2 = h("div", { class: "dk-under u2", "aria-hidden": "true" }, h("span", { class: "dk-face" }));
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
    let anim = null, outD = 0, outT = 0;
    const swap = d => { stopFlip(); N99_I = (N99_I + d + 99) % 99; flip = false; fill(); };
    // закончить идущее листание сразу (быстрые нажатия стрелок, новый жест)
    const settle = () => { clearTimeout(outT); if (anim) { const a = anim; anim = null; a.onfinish = null; a.cancel(); } if (outD) { const d = outD; outD = 0; swap(d); } hideStack(); };
    // верхняя карточка улетает из места x, следующая (уже под ней) поднимается и становится верхней
    const deal = (d, x) => {
      if (anim || outD) settle(); // стопку, которую палец уже показал, не прячем — из неё и достаётся следующая
      card.style.transition = ""; card.style.transform = "";
      if (reduce()) { swap(d); hideStack(); return; }
      setUnder((N99_I + d + 99) % 99); outD = d;
      const ms = 210;
      anim = card.animate([{ transform: pose(x), opacity: 1 }, { transform: pose((d > 0 ? -1 : 1) * W() * 1.15), opacity: 0.4 }], { duration: ms, easing: "cubic-bezier(.4,0,.9,.6)" });
      requestAnimationFrame(() => stack(1, ms));
      const done = () => { if (!outD) return; anim = null; outD = 0; swap(d); hideStack(); };
      anim.onfinish = done; outT = setTimeout(done, ms + 80);
    };
    const go = d => { settle(); if (reduce()) { swap(d); return; } deal(d, 0); };
    card.onclick = () => { if (moved) return; doFlip(); };
    let x0 = null, y0 = 0, dx = 0, moved = false, lastX = 0, lastT = 0, v = 0, raf = 0, snapT = 0;
    const paint = () => { raf = 0; card.style.transform = pose(dx); setUnder((N99_I + (dx < 0 ? 1 : -1) + 99) % 99); stack(Math.min(1, Math.abs(dx) / (W() * 0.6))); };
    card.addEventListener("pointerdown", e => {
      if (e.button > 0 || !e.isPrimary) return;
      settle(); clearTimeout(snapT); card.style.transition = "none"; card.style.transform = "";
      x0 = lastX = e.clientX; y0 = e.clientY; lastT = e.timeStamp; dx = 0; v = 0; moved = false;
    });
    card.addEventListener("pointermove", e => {
      if (x0 == null || !e.isPrimary) return;
      const ddx = e.clientX - x0, ddy = e.clientY - y0;
      if (!moved) {
        if (Math.abs(ddy) > 10 && Math.abs(ddy) > Math.abs(ddx)) { x0 = null; return; } // палец пошёл вверх-вниз — это прокрутка страницы
        if (Math.abs(ddx) <= 8) return;
        moved = true; stopFlip(); try { card.setPointerCapture(e.pointerId); } catch (er) {}
      }
      dx = ddx; if (!raf) raf = requestAnimationFrame(paint);
      const dt = e.timeStamp - lastT; if (dt > 0) v = 0.7 * ((e.clientX - lastX) / dt) + 0.3 * v; lastX = e.clientX; lastT = e.timeStamp;
    });
    const end = commit => () => {
      if (x0 == null) return; x0 = null; if (raf) { cancelAnimationFrame(raf); raf = 0; paint(); }
      if (moved) {
        if (commit && (Math.abs(dx) > W() * 0.25 || (Math.abs(v) > 0.45 && Math.abs(dx) > 24 && Math.sign(v) === Math.sign(dx)))) deal(dx < 0 ? 1 : -1, dx);
        else { card.style.transition = "transform .26s cubic-bezier(.2,.8,.25,1)"; card.style.transform = ""; stack(0, 260); snapT = setTimeout(() => { card.style.transition = ""; }, 280); }
      } else card.style.transition = "";
      dx = 0; setTimeout(() => { moved = false; }, 0);
    };
    // отпустили — решаем; браузер забрал жест (прокрутка) — карточка просто возвращается, без случайного листания
    card.addEventListener("pointerup", end(true)); card.addEventListener("pointercancel", end(false));
    const onKey = e => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", onKey); onRouteLeave(() => document.removeEventListener("keydown", onKey));
    stage.append(u2, u1, card); fill(); hideStack();
    swapIn(body, stage, h("div", { class: "dk-ctl" },
      h("button", { type: "button", class: "dk-b", "aria-label": LX("Предыдущее имя", "Алдыңғы есім", "Önceki isim"), html: icon("chevl"), onclick: () => go(-1) }), counter,
      h("button", { type: "button", class: "dk-b", "aria-label": LX("Следующее имя", "Келесі есім", "Sonraki isim"), html: icon("chev"), onclick: () => go(1) })),
      todayBtn);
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
const KK_WD = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"], KK_WDS = ["жс", "дс", "сс", "ср", "бс", "жм", "сн"];
const dateLong = (d, opt = { day: "numeric", month: "long" }) => {
  if (S.lang === "kk") return `${d.getDate()} ${KK_MON[d.getMonth()]}` + (opt.weekday ? `, ${KK_WD[d.getDay()]}` : "");
  return new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), opt).format(d);
};
const monthYear = d => S.lang === "kk" ? `${KK_MON[d.getMonth()]} ${d.getFullYear()}` : new Intl.DateTimeFormat(LX("ru-RU", "kk-KZ", "tr-TR"), { month: "long", year: "numeric" }).format(d).replace(/\s*г\.?$/, "");
const wdShort = d => S.lang === "kk" ? KK_WDS[d.getDay()] : new Intl.DateTimeFormat(S.lang, { weekday: "short" }).format(d).replace(".", "");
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
    const q = h("blockquote", {}, "…"), ref = h("div", { class: "holi-ref" }, `${LX("Коран", "Құран", "Kur'an")}, ${e.ay[0]}:${e.ay[1]} · ${LX("пер. Э. Кулиева", "ауд. Халифа Алтай", "Diyanet meali")}`);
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
  v.append(backHead("#/", LX("Календарь", "Күнтізбе", "Takvim"), S.city ? S.city.title : LX("Исламский календарь", "Ислам күнтізбесі", "Hicrî takvim")));
  const box = h("div", { class: "cal" }); v.append(box);
  const wdNames = Array.from({ length: 7 }, (_, k) => wdShort(new Date(2024, 0, 1 + k)));
  const I = () => ({ ru: 0, kk: 1, tr: 2 }[S.lang]);
  let showAll = false;
  const draw = () => {
    const y = CAL_MONTH.getFullYear(), m = CAL_MONTH.getMonth(), first = new Date(y, m, 1, 12), days = new Date(y, m + 1, 0).getDate();
    const p1 = hijriParts(first), p2 = hijriParts(new Date(y, m, days, 12));
    const hs = p1 && p2 ? (p1.m === p2.m ? `${hMonthNom(p1.m)} ${p1.y}` : `${hMonthNom(p1.m)} – ${hMonthNom(p2.m)} ${p2.y}`) : "";
    const ha = p1 && p2 ? (p1.m === p2.m ? HIJRI_AR[p1.m - 1] : `${HIJRI_AR[p1.m - 1]} · ${HIJRI_AR[p2.m - 1]}`) : "";
    const prev = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Предыдущий месяц", "Алдыңғы ай", "Önceki ay"), html: icon("chevl"), onclick: () => { CAL_MONTH = new Date(y, m - 1, 1, 12); draw(); } });
    const next = h("button", { class: "iconbtn", type: "button", "aria-label": LX("Следующий месяц", "Келесі ай", "Sonraki ay"), html: icon("chev"), onclick: () => { CAL_MONTH = new Date(y, m + 1, 1, 12); draw(); } });
    const tbl = h("a", { class: "iconbtn cal-tbl-ic", href: `#/calendar/table/${ymKey(first)}`, "aria-label": LX("Таблица намазов на месяц", "Айлық намаз кестесі", "Aylık namaz vakitleri"), title: LX("Таблица намазов на месяц", "Айлық намаз кестесі", "Aylık namaz vakitleri"), html: icon("calendar") });
    const grid = h("div", { class: "cal-grid", role: "grid" }, wdNames.map(n => h("span", { class: "cal-wd" }, n)));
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
    const up = showAll ? upAll : upAll.slice(0, 5);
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
    const upcoming = h("section", { class: "cal-up" + (showAll ? " all" : "") },
      h("div", { class: "cal-up-h" }, h("h2", {}, LX("Ближайшие события", "Жақын күндер", "Yaklaşan günler")),
        upAll.length > 5 ? h("button", { class: "linkbtn", type: "button", onclick: () => { showAll = !showAll; draw(); } }, showAll ? LX("свернуть", "жию", "kapat") : LX(`все ${upAll.length} →`, `барлығы ${upAll.length} →`, `tümü ${upAll.length} →`)) : null),
      up[0] ? heroCard(up[0]) : null,
      up.length > 1 ? h("div", { class: "up-list" }, up.slice(1).map(rowCard)) : null);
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
    box.replaceChildren(...fresh);
  };
  draw();
}

/* ───── таблица намазов на месяц: по ширине экрана, крупный просмотр, сохранение картинкой ───── */
async function monthRows(y, m) {
  const days = new Date(y, m + 1, 0).getDate(), rows = []; let calc = false;
  for (let d = 1; d <= days; d++) { const dt = new Date(y, m, d, 12); let t; try { t = await timesFor(S.city, dt); } catch (e) { t = Object.fromEntries(PT_KEYS.map(k => [k, "—"])); } if (t.source === "calc" && S.city.src !== "calc") calc = true; rows.push([dt, t]); }
  return { rows, calc };
}
function tableMeta(y, m, rows, calc) {
  const city = S.city.title + (S.city.sub ? ", " + S.city.sub : "");
  const title = capFirst(monthYear(new Date(y, m, 1)));
  const p1 = hijriParts(rows[0][0]), p2 = hijriParts(rows[rows.length - 1][0]);
  const hs = p1 && p2 ? (p1.m === p2.m ? `${hMonthNom(p1.m)} ${p1.y}` : `${hMonthNom(p1.m)} – ${hMonthNom(p2.m)} ${p2.y}`) : "";
  const srcNote = S.city.src === "dumk" && !calc ? LX("Официальное расписание ДУМК (muftyat.kz).", "ҚМДБ ресми кестесі (muftyat.kz).", "DUMK'un resmî vakitleri (muftyat.kz).")
    : S.city.src === "dy" && !calc ? LX("Официальное расписание Diyanet (Турция).", "Diyanet ресми кестесі (Түркия).", "Diyanet'in resmî vakitleri.")
    : LX("Расчёт по солнцу: фаджр 18°, иша 17°, аср — ханафитский. Уточняйте у местной мечети.", "Күн бойынша есеп: таң 18°, құптан 17°, екінті — ханафи. Жергілікті мешіттен нақтылаңыз.", "Güneşe göre hesap: sabah 18°, yatsı 17°, ikindi Hanefî. Yerel camiden teyit edin.") + (calc && S.city.src !== "calc" ? LX(" Официальное расписание на часть дней ещё не вышло.", " Кейбір күндердің ресми кестесі әлі шықпаған.", " Bazı günlerin resmî vakitleri henüz yayımlanmadı.") : "");
  return { city, title, hs, srcNote, y, m, rows, p1 };
}
async function pageMonthTable(v, arg) {
  const now = new Date(), mm = /^(\d{4})-(\d{2})$/.exec(arg || "");
  const y = mm ? +mm[1] : now.getFullYear(), m = mm ? +mm[2] - 1 : now.getMonth();
  v.classList.add("v-mt");
  v.append(backHead(routeOrigin() || "#/namaz/times", LX("Таблица намазов", "Намаз кестесі", "Namaz vakitleri tablosu"), S.city ? S.city.title : null));
  if (!S.city) { v.append(h("section", { class: "card stack" }, h("p", {}, LX("Выберите город, чтобы составить таблицу.", "Кесте құру үшін қаланы таңдаңыз.", "Tablo için şehir seçin.")), h("button", { class: "btn", type: "button", onclick: () => cityPicker(() => { v.replaceChildren(); pageMonthTable(v, arg); }), html: icon("pin") + esc(LX("Выбрать город", "Қаланы таңдау", "Şehir seç")) }))); return; }
  const loading = h("div", { class: "loading" }, "…"); v.append(loading);
  const { rows, calc } = await monthRows(y, m);
  if (!v.isConnected) return; loading.remove();
  const meta = tableMeta(y, m, rows, calc), td = ymd(new Date());
  const sheet = h("div", { class: "mt-sheet" },
    h("div", { class: "mt-top" }, h("div", { class: "mt-brand", html: MARK + '<span><span class="wm">iqra<i>.</i></span><small>' + esc(LX("Коран с первой буквы", "Құран алғашқы әріптен", "İlk harften Kur'an")) + "</small></span>" }),
      h("div", { class: "mt-title" }, h("b", {}, meta.city + " · ", h("span", {}, meta.title)), h("small", {}, meta.hs))),
    h("table", { class: "mt" }, h("thead", {}, h("tr", {}, h("th", {}, LX("Дата", "Күн", "Tarih")), h("th", {}, LX("Хиджра", "Һижри", "Hicrî")), PT_KEYS.map(k => h("th", {}, ptName(k))))),
      h("tbody", {}, rows.map(([dt, t]) => { const p = hijriParts(dt), white = p && p.d >= 13 && p.d <= 15 && p.m !== 9, fr = dt.getDay() === 5;
        return h("tr", { class: (ymd(dt) === td ? "now " : "") + (fr ? "fr" : "") }, h("td", { class: "mt-d" }, h("b", { class: "num" }, String(dt.getDate()).padStart(2, "0")), " ", capFirst(wdShort(dt))),
          h("td", { class: "mt-h" + (white ? " white" : "") }, p ? `${p.d} ${hMonthGen(p.m)}` : "", p && p.d === 1 ? h("em", {}, LX("начало месяца", "ай басы", "ay başı")) : null),
          PT_KEYS.map(k => h("td", { class: "num" }, t[k] || "—"))); }))),
    h("div", { class: "mt-leg" }, h("span", {}, h("u", { class: "now" }), LX("сегодня", "бүгін", "bugün")), h("span", {}, h("u", { class: "fr" }), LX("пятница (джума)", "жұма", "cuma")), h("span", {}, h("b", {}, `13 ${hMonthGen(meta.p1 ? meta.p1.m : 1)}`), " ", LX("пост 13–15 по хиджре", "ораза: һижра бойынша 13–15", "oruç: hicrî 13–15"))),
    h("div", { class: "mt-foot" }, h("span", {}, meta.srcNote), h("span", {}, h("b", {}, "maxandmum.github.io/quran"), " · ", LX("Сделано в Iqra", "Iqra-да жасалған", "Iqra ile hazırlandı"))));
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
    const small = k < 0.98; wrap.classList.toggle("zoomable", small); hint.hidden = !small; };
  fit(); addEventListener("resize", fit); onRouteLeave(() => removeEventListener("resize", fit));
  requestAnimationFrame(fit); setTimeout(fit, 300);
  const open = () => { if (wrap.classList.contains("zoomable")) openTableZoom(meta); };
  wrap.onclick = open; wrap.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
}
// крупный просмотр: картинка таблицы, увеличение двумя пальцами, двойное касание, перетаскивание
async function openTableZoom(meta) {
  const c = await drawTableCanvas(meta);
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
  const pts = new Map(); let last = null, lastTap = 0;
  stage.addEventListener("pointerdown", e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = null;
    if (pts.size === 1) { const t = Date.now(); if (t - lastTap < 300) { const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, ns = s > 1.2 ? 1 : 2.5;
      tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; clamp(); img.style.transition = "transform .2s"; apply(); setTimeout(() => img.style.transition = "", 220); } lastTap = t; } });
  stage.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = [...pts.values()], r = stage.getBoundingClientRect();
    if (p.length >= 2) { const cx = (p[0].x + p[1].x) / 2 - r.left, cy = (p[0].y + p[1].y) / 2 - r.top, d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (last && last.d) { const ns = Math.min(4, Math.max(1, s * d / last.d)); tx = cx - (cx - tx) * ns / s + (cx - last.cx); ty = cy - (cy - ty) * ns / s + (cy - last.cy); s = ns; }
      last = { d, cx, cy }; }
    else { const q = p[0]; if (last && last.x != null) { tx += q.x - last.x; ty += q.y - last.y; } last = { x: q.x, y: q.y }; }
    clamp(); apply(); });
  const up = e => { pts.delete(e.pointerId); last = null; };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", e => { e.preventDefault(); const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; const ns = Math.min(4, Math.max(1, s * (e.deltaY < 0 ? 1.15 : 0.87)));
    tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; clamp(); apply(); }, { passive: false });
}
// картинка таблицы (A4, 1240×1754)
async function drawTableCanvas({ city, title, hs, rows, srcNote }) {
  const W = 1240, H = 1754, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), F = "Commissioner, 'Noto Sans', sans-serif";
  try { await document.fonts.ready; } catch (e) {}
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#0f5a47"; g.font = `600 40px ${F}`; g.textBaseline = "alphabetic"; g.fillText("iqra", 100, 128);
  const iw = g.measureText("iqra").width; g.fillStyle = "#c4914e"; g.fillText(".", 100 + iw, 128);
  g.fillStyle = "#6b7c74"; g.font = `500 16px ${F}`; g.fillText(LX("Коран с первой буквы", "Құран алғашқы әріптен", "İlk harften Kur'an"), 100, 154);
  g.textAlign = "right"; g.font = `700 32px ${F}`; g.fillStyle = "#0f5a47"; g.fillText(title, W - 100, 122);
  const tw = g.measureText(title).width; g.fillStyle = "#14201b"; g.fillText(city + " · ", W - 100 - tw, 122);
  g.fillStyle = "#6b7c74"; g.font = `500 17px ${F}`; g.fillText(hs, W - 100, 152); g.textAlign = "left";
  const cols = [100, 225, 520, 640, 760, 870, 990, 1110], top = 196, rh = Math.min(40, Math.floor((H - top - 230) / (rows.length + 1)));
  g.fillStyle = "#e4f3ec"; roundRect(g, 100, top, W - 200, rh, 12); g.fill();
  g.fillStyle = "#0f5a47"; g.font = `700 14px ${F}`;
  [LX("ДАТА", "КҮН", "TARİH"), LX("ХИДЖРА", "ҺИЖРИ", "HİCRÎ"), ...PT_KEYS.map(k => ptName(k).toLocaleUpperCase())].forEach((t, i) => { g.textAlign = i < 2 ? "left" : "center"; g.fillText(t, i < 2 ? cols[i] + 18 : (cols[i] + (cols[i + 1] || W - 100)) / 2 + 20, top + rh / 2 + 5); });
  const td = ymd(new Date());
  rows.forEach(([dt, t], r) => {
    const yy = top + rh * (r + 1), p = hijriParts(dt), now = ymd(dt) === td, fr = dt.getDay() === 5, white = p && p.d >= 13 && p.d <= 15 && p.m !== 9;
    if (now) { g.fillStyle = "#0f5a47"; roundRect(g, 100, yy, W - 200, rh, 10); g.fill(); }
    else if (fr) { g.fillStyle = "#fbf1e1"; roundRect(g, 100, yy, W - 200, rh, 8); g.fill(); }
    else if (r % 2) { g.fillStyle = "#f5f9f7"; roundRect(g, 100, yy, W - 200, rh, 8); g.fill(); }
    const mid = yy + rh / 2 + 6;
    g.textAlign = "left"; g.font = `700 19px ${F}`; g.fillStyle = now ? "#fff" : fr ? "#9a6a2c" : "#14201b";
    g.fillText(String(dt.getDate()).padStart(2, "0") + " " + capFirst(wdShort(dt)), cols[0] + 18, mid);
    g.font = `${white ? 700 : 500} 16px ${F}`; g.fillStyle = now ? "#cfe9de" : white ? "#9a6a2c" : "#6b7c74";
    g.fillText(p ? `${p.d} ${hMonthGen(p.m)}` : "", cols[1] + 18, mid);
    g.textAlign = "center"; g.font = `${now ? 700 : 500} 19px ${F}`; g.fillStyle = now ? "#fff" : "#14201b";
    PT_KEYS.forEach((k, i) => g.fillText(t[k] || "—", (cols[i + 2] + (cols[i + 3] || W - 100)) / 2 + 20, mid));
  });
  g.textAlign = "left"; g.fillStyle = "#6b7c74"; g.font = `500 14px ${F}`;
  const fy = top + rh * (rows.length + 1) + 40;
  wrapText(g, srcNote, 100, fy, 640, 20);
  g.textAlign = "right"; g.fillStyle = "#0f5a47"; g.font = `700 15px ${F}`; g.fillText("maxandmum.github.io/quran", W - 100, fy);
  g.fillStyle = "#6b7c74"; g.font = `500 14px ${F}`; g.fillText(LX("Сделано в Iqra", "Iqra-да жасалған", "Iqra ile hazırlandı"), W - 100, fy + 22);
  return c;
}
async function saveTableImage(meta) {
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
function fitAr(el) { requestAnimationFrame(() => { let f = 17; el.style.fontSize = f + "px"; while (f > 9 && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = (f -= 1) + "px"; }); }
async function openMore(instant = false) {
  if (MORE_CLOSE) { if (instant === true) return; MORE_CLOSE(); return; }
  markSeen("menu");
  const bg = h("div", { class: "more-bg" }), card = h("div", { class: "more glass-ui", role: "dialog", "aria-modal": "true", "aria-label": LX("Ещё", "Тағы", "Daha fazla") });
  const prevFocus = document.activeElement;
  const close = now => { if (!bg.isConnected) return; MORE_CLOSE = null; document.removeEventListener("keydown", onKey); if (now === true) bg.remove(); else { bg.classList.remove("in"); bg.classList.add("out"); setTimeout(() => bg.remove(), 280); } try { prevFocus?.isConnected && prevFocus.focus({ preventScroll: true }); } catch (e) {} };
  const onKey = e => { if (e.key === "Escape") close(); };
  MORE_CLOSE = close; document.addEventListener("keydown", onKey); onRouteLeave(close);
  bg.addEventListener("pointerdown", e => { if (e.target === bg) close(); });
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
    h("span", { class: "mc-n99", "aria-hidden": "true" }, h("i", { class: "mc-n99-back" }), h("span", { class: "mc-n99-card" }, h("span", { class: "mc-ar", lang: "ar" }, "…"))),
    h("span", { class: "mc-pill mc-n99-pill" }, "…"), h("small", {}, LX("Имя дня", "Күннің есімі", "Günün ismi")));
  // карточка имени дня: тот же номер, что и в разделе «99 имён»; меняется в полночь по времени устройства
  loadNames().then(list => { const i = nameIdxOfDay(), n = list[i]; nameCard.querySelector(".mc-ar").textContent = n[0]; nameCard.querySelector(".mc-n99-pill").textContent = nameTl(n); fitAr(nameCard.querySelector(".mc-ar")); nameCard.querySelector(".mc-name>small").textContent = LX("Имя дня", "Күннің есімі", "Günün ismi") + ` · ${i + 1} / 99`; }).catch(() => {});
  const qd = S.qz?.d?.[today()];
  const quizCard = h("a", { class: "mc mc-quiz", href: "#/quiz", "data-new": "quiz", onclick: () => close() },
    h("span", { class: "mc-k" }, h("span", { class: "mc-ic ci mc-pic", html: mic("quiz") }), h("b", {}, LX("Викторина", "Викторина", "Bilgi yarışması")), h("i", { class: "mc-go", html: icon("chev") })),
    h("span", { class: "mc-soon mc-qz-pic", html: `<img src="img/quiz/menu.webp" alt="" decoding="sync" draggable="false">` }), h("span", { class: "mc-pill" + (qd != null ? " done" : "") }, qd != null ? `${qd} / 10` : LX("Вопросы дня", "Күн сұрақтары", "Günün soruları")),
    h("small", {}, qd != null ? LX("Завтра — новые вопросы", "Ертең — жаңа сұрақтар", "Yarın yeni sorular") : LX("Вопросы о религии", "Дін туралы сұрақтар", "Din üzerine sorular")));
  // переключатели
  const themeName = () => S.theme === "dark" ? LX("Тёмная", "Қараңғы", "Koyu") : S.theme === "system" ? LX("Системная", "Жүйелік", "Sistem") : LX("Светлая", "Ашық", "Açık");
  const tTheme = h("button", { type: "button", class: "mt-tog", html: mic(isDark() ? "moon" : "sun") + `<b>${esc(LX("Тема", "Тақырып", "Tema"))}</b><small>${esc(themeName())}</small>` });
  tTheme.onclick = () => { toggleTheme(); tTheme.innerHTML = mic(isDark() ? "moon" : "sun") + `<b>${esc(LX("Тема", "Тақырып", "Tema"))}</b><small>${esc(themeName())}</small>`; };
  const tLang = h("button", { type: "button", class: "mt-tog", html: mic("globe") + `<b>${esc(LX("Язык", "Тіл", "Dil"))}</b><small>${esc({ kk: "Қазақша", ru: "Русский", tr: "Türkçe" }[S.lang])}</small>` });
  // окно языка остаётся открытым: язык меняется, страница под окном перерисовывается, окно открывается заново уже на новом языке
  const langSheet = (instant = false) => openSheet(LX("Язык", "Тіл", "Dil"), h("div", { class: "seg seg-col" }, [["kk", "Қазақша"], ["ru", "Русский"], ["tr", "Türkçe"]].map(([l, t]) => h("button", { type: "button", "aria-pressed": String(S.lang === l), onclick: async () => { if (S.lang === l) return; await setLang(l); langSheet(true); } }, t))), instant);
  tLang.onclick = () => { close(); langSheet(); };
  const tRem = h("button", { type: "button", class: "mt-tog", html: mic("bell") + `<b>${esc(LX("Напоминания", "Еске салу", "Hatırlatma"))}</b><small>${esc(S.remT ? LX("Вкл.", "Қосулы", "Açık") + " · " + S.remT : LX("Выкл.", "Өшірулі", "Kapalı"))}</small>` });
  tRem.onclick = () => { close(); const rc = remindCard(); rc.classList.add("bare"); rc.querySelector("h2")?.remove(); openSheet(LX("Напоминание об уроке", "Сабақ туралы еске салу", "Ders hatırlatması"), rc); };
  const x = h("button", { class: "more-x", type: "button", "aria-label": LX("Закрыть", "Жабу", "Kapat"), html: icon("close"), onclick: close });
  const row = (ic, t, fn, href) => href ? h("a", { href, onclick: () => close(), html: mic(ic) + `<span>${esc(t)}</span>` }) : h("button", { type: "button", onclick: fn, html: mic(ic) + `<span>${esc(t)}</span>` });
  card.append(...[h("div", { class: "more-h" }, h("h2", {}, LX("Ещё", "Тағы", "Daha fazla")), x),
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
  setTimeout(() => x.focus({ preventScroll: true }), 60);
}

// прогрев картинок оформления: после первой страницы, в свободное время, картинки рамок, иконок меню,
// праздников и обложек викторины загружаются и расшифровываются заранее. Объекты держим в WARM, чтобы браузер
// не выбросил их из памяти: тогда при открытии экрана рамка рисуется в первом же кадре, без пустого мгновения.
// Главная страница их не ждёт. При «экономии трафика» и медленной сети — только первый набор (≈0,4 МБ; второй — праздники и обложки — ≈0,6 МБ).
const WARM = [];
const WARM_1 = ["ui/n99-spisok", "ui/n99-den", "ui/n99-karta", ...Object.values(MN_PIC).map(n => "ui/" + n), "cal/luna", "quiz/menu", "quiz/header", "quiz/day-bg", "quiz/day-emblem", "quiz/bg-light", "quiz/bg-dark"];
const WARM_2 = () => [...[...HOLI_PIC].map(id => "cal/" + id), ...QZ_THEMES.map(t => "quiz/cover-" + t.id)];
function warmPics() {
  const c = navigator.connection || {}, lite = c.saveData || /2g/.test(c.effectiveType || "");
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 800));
  const load = (list, k = 0) => { if (k >= list.length) return Promise.resolve();
    const im = new Image(); im.src = `img/${list[k]}.webp`; WARM.push(im);
    return im.decode().catch(() => {}).then(() => load(list, k + 1)); }; // по одной, чтобы не забивать сеть
  idle(() => load([...new Set(WARM_1)]).then(() => { if (!lite) idle(() => load(WARM_2())); }));
}
async function boot() {
  // защита от «кликджекинга»: сайт не работает внутри чужой рамки (iframe) — GitHub Pages не умеет запрещать это заголовком
  if (window.top !== window.self) { try { window.top.location.replace(window.self.location.href); } catch (e) { document.body.textContent = ""; } return; }
  loadGlyphs().catch(() => {});
  shell();
  $("#view").append(h("div", { class: "loading" }, "…"));
  try {
    [CORE, COURSE] = await Promise.all([fetchJSON("data/core.json"), fetchJSON("data/course.json")]);
  } catch (e) {
    $("#view").innerHTML = ""; $("#view").append(h("div", { class: "loading" }, LX("Не удалось загрузить данные. Обновите страницу.", "Деректер жүктелмеді. Бетті жаңартыңыз.", "Veriler yüklenemedi. Sayfayı yenileyin.")));
    return;
  }
  window.addEventListener("hashchange", route);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (S.theme === "system") setTheme("system"); });
  // подвал показываем после первой страницы: иначе он мелькает наверху и «прыгает» вниз при загрузке
  Promise.resolve(route()).finally(() => { document.body.classList.add("booted"); warmPics(); if (KN) READERS.forEach(r => r.img && picDecode(r.img[0])); });
  checkBadges();
  initAuth();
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
  const foot = h("footer", { class: "flow-foot" }, msg, h("div", { class: "flow-acts" }, skip, go));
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
    const c = cards[idx];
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
  const next = () => { if (go.disabled) return; if (idx < cards.length - 1) { idx++; render(); } };
  go.onclick = next; skip.onclick = () => { go.disabled = false; next(); };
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
  const exCard = (b, i) => ({ gate: !S.ex["e" + n + "." + i], cls: "fc-ex", make() {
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
    return h("div", {}, head(LX("Игра · собери аят", "Ойын · аятты құрастыр", "Oyun · ayeti kur"), LX(`${esc(L(suraBy(s).name))}, аят ${a}: нажимайте слова по порядку`, `${esc(L(suraBy(s).name))}, ${a}-аят: сөздерді ретімен басыңыз`, `${esc(L(suraBy(s).name))}, ${a}. ayet: kelimelere sırayla dokunun`)),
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
            flowPlate(Lt.ar, "xl"), h("div", { class: "flow-facts" }, h("span", {}, LX("Звук", "Дыбыс", "Ses")), h("b", {}, L(Lt.sound)), h("small", {}, L(Lt.cmp))), say);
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
        const F = letterBy(b.ar), names = F.ar === "ء" ? HAMZA_N.map(x => L({ kk: x[0], ru: x[1], tr: x[2] })) : S.lang === "ru" ? UI.forms4ru : S.lang === "tr" ? UI.formsTr : UI.forms4;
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
          return h("div", {}, head(LX("Практика: слушаем и читаем вслух", "Тәжірибе: тыңдап, дауыстап оқимыз", "Pratik: dinle ve sesli oku"), esc(label || LX("Нажмите на каждый пример и повторите за ним", "Әр мысалды басып, артынан қайталаңыз", "Her örneğe dokunun ve tekrar edin"))), row,
            Lt ? h("p", { class: "flow-note" }, LX("Значок над буквой — «а», под буквой — «и», завиток сверху — «у».", "Әріп үстіндегі белгі — «а», астындағы — «і», үстіндегі ирек — «ұ».", "Harfin üstündeki işaret «a», altındaki «i», üstteki kıvrım «u».")) : h("p", { class: "flow-note" }, LX("Нажмите на каждый пример: он прозвучит. Повторите вслух.", "Әр мысалды басыңыз: ол дыбысталады. Дауыстап қайталаңыз.", "Her örneğe dokunun: okunacak. Sesli tekrar edin.")));
        } });
        const cv = [...new Set(items.filter(cvTl))];
        if (cv.length >= 3) { const opts = shuffle(cv).slice(0, 4), k = Math.floor(Math.random() * opts.length);
          step(quiz({ kicker: LX("Практика: на глаз", "Тәжірибе: көзбен", "Pratik: gözle"), q: LX(`Какой слог читается «${cvTl(opts[k])}»?`, `Қай буын «${cvTl(opts[k])}» деп оқылады?`, `Hangi hece «${cvTl(opts[k])}» okunur?`), options: opts, answer: k }));
          const sp = gamesWanted.find(g => g.t === "speed"); if (sp) cv.forEach(x => { if (!sp.pool.includes(x)) sp.pool.push(x); }); else gamesWanted.push({ t: "speed", pool: cv, label: x => cvTl(x) });
          const mp = cv.map(x => ({ a: x, b: cvTl(x) })); if (new Set(mp.map(p => p.b)).size === mp.length && mp.length >= 4) gamesWanted.push({ t: "match", pairs: mp, title: LX("Слог и его чтение", "Буын және оның оқылуы", "Hece ve okunuşu") }); }
      } else if (b.type === "words" || b.type === "wordlist") {
        const W = b.type === "words" ? letterBy(b.ar).words : b.items, label = title;
        step({ cls: "fc-words", make: () => h("div", {}, head(LX("Теория: слова из Корана", "Теория: Құран сөздері", "Teori: Kur'an kelimeleri"), esc(label || LX("Нажмите на слово и послушайте", "Сөзді басып, тыңдаңыз", "Kelimeye dokunun ve dinleyin"))), wordsEl(W)) });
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
        step({ gate: !S.ex["t" + n + "." + i], skippable: true, cls: "fc-trace", make: () => {
          const node = traceEl(b.ar, `${n}.${i}`, { onSolve: (k, el, xp) => { ctx.onSolve(k, el, xp); hit(); feel(true, LX("Красиво написано!", "Әдемі жаздыңыз!", "Güzel yazdınız!")); unlockCur(); } });
          return h("div", {}, head(LX("Практика: письмо пальцем", "Тәжірибе: саусақпен жазу", "Pratik: parmakla yazma"), LX("Обведите букву справа налево, затем нажмите «Проверить»", "Әріпті оңнан солға айналдырып, «Тексеру» басыңыз", "Harfi sağdan sola çizin, sonra «Kontrol»e basın") + ` <span class="ar">${esc(b.ar)}</span>`), node);
        } });
      } else if (b.type === "test") {
        step({ gate: !S.ex["test" + n + "." + i], cls: "fc-test", make: () => {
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
      add({ cls: "fc-read", make: () => h("div", {}, head(LX("Теория", "Теория", "Teori"), esc(sc.title || L(les.title))),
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
    const firstMissing = () => { const k = cards.findIndex(c => ["fc-trace", "fc-ex", "fc-test"].includes(c.cls) && c.gate); idx = Math.max(0, k); render(); };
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
  const dn = LX(["вс", "пн", "вт", "ср", "чт", "пт", "сб"], ["жс", "дс", "сс", "ср", "бс", "жм", "сн"], ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"]);
  for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const sc = st.d[qzDay(d)];
    wk.append(h("span", { class: "qz-wd" + (sc != null ? " on" : "") + (k === 0 ? " today" : "") }, h("small", {}, dn[d.getDay()]), h("b", { class: "num" }, sc != null ? String(sc) : "·"))); }
  v.append(h("section", { class: "qz-hero" },
    h("div", { class: "qz-hero-t" },
      h("span", { class: "flow-kick" }, LX("Викторина дня", "Күннің викторинасы", "Günün yarışması") + " · " + dateLong(new Date())),
      h("h2", {}, dayScore != null ? LX(`Сегодня: ${dayScore} из ${QZ_N}`, `Бүгін: ${QZ_N}-тен ${dayScore}`, `Bugün: ${QZ_N} soruda ${dayScore}`) : LX("10 вопросов на сегодня", "Бүгінгі 10 сұрақ", "Bugünün 10 sorusu")),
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
  if (!QZ_ALL) setTimeout(() => QZ_THEMES.slice(QZ_FIRST).forEach(t => { const im = new Image(); im.src = `img/quiz/cover-${t.id}.webp`; im.decode().catch(() => {}); WARM.push(im); }), 600);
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
  const go = h("button", { class: "btn flow-go", type: "button" }), foot = h("footer", { class: "flow-foot" }, msg, h("div", { class: "flow-acts" }, go));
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
        daily ? h("div", {}, h("b", { class: "num" }, String(qzStreak())), h("span", {}, LX("дней подряд", "күн қатарынан", "gün üst üste")))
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
