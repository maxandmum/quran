const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
function load(code, dependencies) {
  const context = vm.createContext({ fitOpts: box => box, ...dependencies });
  vm.runInContext(code, context);
  return context;
}

function homeHarness(state = {}) {
  const S = { lessons: {}, ex: {}, days: {}, goal: 30, ...state };
  const COURSE = { lessons: Array.from({ length: 110 }, (_, i) => ({ n: i + 1 })), modules: [{ id: 1, from: 1, to: 30 }, { id: 2, from: 31, to: 55 }, { id: 3, from: 56, to: 95 }, { id: 4, from: 96, to: 110 }] };
  return load(section('function homeLearningState()', 'async function pageHome('), {
    S, COURSE, today: () => '2026-11-05',
    nextLessonN: () => COURSE.lessons.find(l => l.n >= (S.placeFrom || 1) && !S.lessons[l.n]?.done)?.n || 1,
    moduleOf: n => COURSE.modules.find(m => n >= m.from && n <= m.to)
  }).homeLearningState();
}
test('home: a beginner starts at lesson one with zero course and daily progress', () => {
  const d = homeHarness();
  assert.equal(d.started, false); assert.equal(d.n, 1);
  assert.equal(d.completed, 0); assert.equal(d.points, 0); assert.equal(d.allDone, false);
});
test('home: placement skips do not count as completed lessons and points do not imply a completed lesson', () => {
  const d = homeHarness({ placeFrom: 31, days: { '2026-11-05': 45 }, lessons: { 999: { done: true } } });
  assert.equal(d.started, true); assert.equal(d.n, 31); assert.equal(d.module.id, 2);
  assert.equal(d.completed, 0); assert.equal(d.completedToday, 0); assert.equal(d.dailyPercent, 100);
});
test('home: only lessons actually completed today get the daily completion marker', () => {
  const d = homeHarness({ lessons: { 1: { done: true, at: '2026-11-04' }, 2: { done: true, at: '2026-11-05' }, 3: { done: false, at: '2026-11-05' } } });
  assert.equal(d.n, 3); assert.equal(d.completed, 2); assert.equal(d.completedToday, 1); assert.equal(d.moduleDone, 2);
});
test('home: a finished course remains 110 of 110 instead of offering lesson one as new', () => {
  const d = homeHarness({ lessons: Object.fromEntries(Array.from({ length: 110 }, (_, i) => [i + 1, { done: true, at: '2026-11-04' }])) });
  assert.equal(d.allDone, true); assert.equal(d.n, 110); assert.equal(d.completed, 110); assert.equal(d.percent, 100);
});

function offlineHarness(failing = [], { opaque = false, mutate = false } = {}) {
  const S = { reciter: 'reader-a', lang: 'ru' }, stored = new Map();
  const urls = ['text.json', 'translation.json', '1.mp3', '2.mp3'];
  const response = () => ({ ok: true, type: opaque ? 'opaque' : 'cors', headers: { get: () => 'audio/mpeg' }, clone: response, blob: async () => ({ size: 100 }), json: async () => ({}) });
  let saved = 0;
  const context = load(section('async function offSave(', '// для сохранённой суры'), {
    S, OFF_CACHE: 'test', window: { caches: {} }, navigator: {},
    caches: { open: async () => ({ match: async url => stored.get(url), put: async (url, value) => stored.set(url, value) }) },
    offURLs: (n, rec, lang) => { assert.equal(rec, 'reader-a'); assert.equal(lang, 'ru'); return urls; },
    fetch: async url => { if (mutate) { S.reciter = 'reader-b'; S.lang = 'tr'; } if (failing.includes(url)) throw Error('network'); return response(); },
    save: () => saved++
  });
  return { S, stored, save: () => context.offSave(1, () => {}), saved: () => saved };
}
test('offline: all mandatory files are required, including one or two failed requests', async () => {
  for (const failures of [['1.mp3'], ['1.mp3', '2.mp3']]) {
    const h = offlineHarness(failures);
    await assert.rejects(h.save(), /net/);
    assert.equal(h.S.off, undefined);
    assert.equal(h.saved(), 0);
  }
});
test('offline: opaque responses cannot be advertised as playable offline', async () => {
  const h = offlineHarness([], { opaque: true });
  await assert.rejects(h.save(), /net/);
  assert.equal(h.S.off, undefined);
});
test('offline: a successful copy records the language and reader at the start of the download', async () => {
  const h = offlineHarness([], { mutate: true });
  await h.save();
  assert.equal(h.stored.size, 4);
  assert.equal(h.S.off[1].rec, 'reader-a');
  assert.equal(h.S.off[1].lang, 'ru');
  assert.equal(h.S.off[1].complete, true);
});

const keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
function timesHarness(rows = [], failure = false) {
  const rowsFor = async () => { if (failure) throw Error('offline'); return rows; };
  return load(section('const hasCityCoords =', 'const tMin ='), {
    PT_KEYS: keys, ymd: () => '2026-11-05', dyRows: rowsFor, dumkYear: rowsFor,
    calcTimes: () => ({ fajr: '05:00' }), cityOff: () => 3,
    dyCalc: city => { if (city.lat == null || city.lat === '' || !(Math.abs(city.lat) <= 90)) throw Error('missing city coordinates'); return { fajr: '05:00' }; }
  });
}
// строки с namazvakitleri.diyanet.gov.tr, прочитаны 23.12.2026
const DIYANET = [
  ['Esenyurt', 41.0343, 28.6801, `2026-12-23 06:48 08:21 13:09 15:27 17:48 19:14
2027-01-21 06:49 08:18 13:21 15:52 18:14 19:38
2027-02-21 06:21 07:45 13:24 16:22 18:53 20:12
2027-03-21 05:36 07:01 13:18 16:42 19:24 20:44
2027-04-21 04:37 06:11 13:09 16:55 19:57 21:25
2027-05-21 03:46 05:36 13:07 17:03 20:28 22:10
2027-06-21 03:25 05:26 13:12 17:12 20:48 22:39
2027-07-21 03:53 05:44 13:17 17:14 20:40 22:23
2027-08-21 04:39 06:13 13:14 17:00 20:04 21:32
2027-09-21 05:19 06:44 13:04 16:30 19:13 20:33
2027-10-21 05:51 07:16 12:55 15:54 18:24 19:44
2027-11-21 06:23 07:52 12:56 15:27 17:50 19:14`],
  ['Van', 38.4946, 43.38, `2026-07-01 02:49 04:39 12:15 16:10 19:42 21:23
2026-07-31 03:22 05:00 12:18 16:09 19:26 20:57
2026-12-23 05:46 07:14 12:10 14:36 16:57 18:20`],
  ['Sinop', 42.0231, 35.1531, `2026-08-04 03:43 05:29 12:51 16:45 20:03 21:41
2026-12-23 06:24 07:58 12:43 14:58 17:19 18:47
2027-01-30 06:19 07:48 12:58 15:33 17:57 19:21`],
  ['Hatay', 36.2066, 36.1572, `2026-09-25 05:00 06:18 12:32 15:57 18:36 19:50
2026-10-25 05:25 06:44 12:25 15:27 17:55 19:09`]
].map(([id, lat, lng, t]) => ({ city: { id, lat, lng, tz: 3, src: 'dy' }, rows: t.split('\n').map(l => l.split(' ')) }));
const hm = x => +x.slice(0, 2) * 60 + +x.slice(3);
const dyHarness = (extra = {}) => load(section('const DY_API =', 'async function timesFor(') + section('const tMin =', '// сейчас по часовому поясу города') + '\nthis.calc = dyCalc; this.rows = dyRows;', { PT_KEYS: keys, cityOff: () => 3, ...extra });
const dyWorst = (h, city, rows, known = []) => Math.max(...rows.flatMap(r => { const [y, m, d] = r[0].split('-').map(Number), t = h.calc(city, new Date(y, m - 1, d, 12), known); return keys.map((k, i) => Math.abs(hm(t[k]) - hm(r[i + 1]))); }));
test('Diyanet: calculated days stay within one minute of the official timetable all year round', () => {
  const h = dyHarness();
  for (const { city, rows } of DIYANET) assert.ok(dyWorst(h, city, rows) <= 1, city.id);
});
test('Diyanet: official days of the city correct wrong or missing coordinates', () => {
  const { city, rows } = DIYANET[0], h = dyHarness();
  assert.ok(dyWorst(h, { ...city, id: 'a', lat: null, lng: null }, rows, rows.slice(0, 6)) <= 1);
  assert.ok(dyWorst(h, { ...city, id: 'b', lat: 40.1, lng: 30 }, rows, rows.slice(0, 6)) <= 1);
  assert.throws(() => h.calc({ ...city, id: 'c', lat: null, lng: null }, new Date(2027, 0, 1), []), /coordinates/);
});
test('Diyanet: past official days are kept, and a whole month asks the server only once', async () => {
  const store = new Map(), day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const T = ['06:48', '08:21', '13:09', '15:27', '17:48', '19:14'], N = ['06:49', ...T.slice(1)]; let calls = 0;
  store.set('iqra.dy.7', [[day(-200), ...T], [day(-9), ...T], [day(0), ...T]]);
  const h = dyHarness({ lsGet: k => store.get(k) || null, lsSet: (k, v) => store.set(k, v), ymd: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), addDays: (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
    fetchJSON: async () => { calls++; return [0, 1].map(n => ({ MiladiTarihKisaIso8601: day(n).split('-').reverse().join('.'), Imsak: N[0], Gunes: N[1], Ogle: N[2], Ikindi: N[3], Aksam: N[4], Yatsi: N[5] })); } });
  for (const n of [-8, -7, 1, -6]) await h.rows({ id: 7 }, day(n));
  assert.equal(calls, 1);
  assert.deepEqual([...store.get('iqra.dy.7')].map(r => r[0] + ' ' + r[1]), [day(-9) + ' 06:48', day(0) + ' 06:49', day(1) + ' 06:49']);
});
test('month table: the note says which days are official, and the legend names a day from this table', () => {
  for (const [src, official, want] of [['dy', () => true, /^Официальное расписание Diyanet \(Турция\)\.$/], ['dy', d => d >= 18, /дни 18–31\. Остальные дни рассчитаны по правилам Diyanet/], ['dy', d => d < 3 || d > 29, /дни 1–2, 30–31\./], ['dy', () => false, /рассчитано по правилам Diyanet/], ['dumk', () => false, /^Расчёт по солнцу, фаджр 15°/], ['calc', () => false, /фаджр 18°/]]) {
    const h = load(section('const dyCalcNote =', 'async function nextPrayer(') + section('function tableSrc(', 'async function pageMonthTable(') + '\nthis.meta = tableMeta;', { cityT: c => c.title, cityS: c => c.sub || '', S: { lang: 'ru', city: { title: 'X', src } }, LX: ru => ru, capFirst: x => x, monthYear: () => '', hMonthNom: m => 'm' + m, hMonthGen: m => 'm' + m,
      hijriParts: d => { const n = d.getDate() + 20; return n > 29 ? { d: n - 29, m: 7, y: 1448 } : { d: n, m: 6, y: 1448 }; } });
    const rows = Array.from({ length: 31 }, (_, i) => [new Date(2026, 11, i + 1, 12), { source: official(i + 1) ? src : 'calc' }]), m = h.meta(2026, 11, rows);
    assert.match(m.srcNote, want); assert.doesNotMatch(m.srcNote, src === 'dy' ? /ханафит|не вышло/ : /не вышло/); assert.equal(m.white, '13 m7');
  }
});
test('month table picture: every column and every line of text stays inside the sheet', async () => {
  for (const city of ['Esenyurt, İstanbul', 'Очень длинное название города '.repeat(5)]) {
    const out = [], width = (t, f) => t.length * +/([\d.]+)px/.exec(f)[1] * .6; 
    const g = { font: '10px x', textAlign: 'left', measureText: t => ({ width: width(String(t), g.font) }), fillText: (t, x, y) => { const w = width(String(t), g.font), l = g.textAlign === 'right' ? x - w : g.textAlign === 'center' ? x - w / 2 : x; out.push([t, l, l + w, y]); }, drawImage: (im, x, y, w, h) => out.push(['знак ' + im, x, x + w, y + h]) };
    for (const k of ['fillRect', 'beginPath', 'moveTo', 'arcTo', 'closePath', 'fill', 'stroke', 'save', 'restore', 'translate', 'rotate', 'scale']) g[k] = () => {};
    const h = load(section('const TABLE_FONT =', 'async function saveTableImage(') + section('function roundRect(', '/* ───── меню «Ещё»') + '\nthis.draw = drawTableCanvas;', { BRAND: { light: 'star', word: 'word' }, loadImg: async x => x, PT_KEYS: keys, S: { lang: 'ru' }, LX: ru => ru, capFirst: x => x, wdShort: () => 'Ср', ymd: d => d.getMonth() + '-' + d.getDate(), ptName: k => k, isWhiteDay: p => p.d > 12 && p.d < 16, hMonthGen: () => 'Джумада ас-сания', hijriParts: d => ({ d: d.getDate(), m: 6 }), TXT_SLOGAN: () => 'Коран с первой буквы', TXT_MSTART: () => 'начало месяца', TXT_TODAY: () => 'сегодня', TXT_FRI: () => 'пятница', TXT_MADE: () => 'Сделано', setTimeout, document: { createElement: () => ({ getContext: () => g }), fonts: { load: async () => [] } } });
    const c = await h.draw({ city, title: 'Декабрь 2026', hs: 'Джумада ас-сания – Раджаб 1448', srcNote: 'Официальное расписание Diyanet', white: '13 Раджаба', whiteT: 'пост 13–15', rows: Array.from({ length: 31 }, (_, i) => [new Date(2026, 11, i + 1), Object.fromEntries(keys.map(k => [k, '19:14']))]) });
    assert.equal(out.filter(x => x[0] === '19:14').length, 31 * 6);
    for (const [t, l, r, y] of out) assert.ok(l >= 80 && r <= c.width - 80 && y < c.height - 20, `${t}: ${l}…${r}, ${y}`);
  }
});
test('prayer times: successful official results retain their actual source', async () => {
  const h = timesHarness([['2026-11-05', '05:00', '06:00', '12:00', '15:00', '18:00', '19:00']]);
  for (const src of ['dy', 'dumk']) assert.equal((await h.timesFor({ src }, new Date())).source, src);
});
test('prayer times: unavailable official results are explicitly marked calculated', async () => {
  const h = timesHarness([], true);
  for (const src of ['dy', 'dumk']) {
    const times = await h.timesFor({ src, lat: '41', lng: '29' }, new Date());
    assert.equal(times.source, 'calc');
    assert.equal(times.fajr, '05:00');
  }
});
test('prayer sky: every hour of the day has its own sky, including an isha that falls after midnight', () => {
  const h = load(section('const tMin =', '// сейчас по часовому поясу города') + section('const PW_SKIES =', '// всё, что показывает карточка') + '\nthis.sky = pwSky;', { PT_KEYS: keys });
  const day = { fajr: '06:04', sunrise: '08:18', dhuhr: '12:00', asr: '13:51', maghrib: '15:42', isha: '17:46' };
  const at = (t, hm, prev = null) => h.sky(t, +hm.slice(0, 2) * 60 + +hm.slice(3), prev);
  assert.deepEqual(['00:30', '06:03', '06:04', '08:17', '08:18', '13:50', '13:51', '15:42', '17:45', '17:46', '23:59'].map(x => at(day, x)),
    ['isha', 'isha', 'fadzhr', 'fadzhr', 'zuhr', 'zuhr', 'asr', 'magrib', 'magrib', 'isha', 'isha']);
  const summer = { fajr: '02:30', sunrise: '04:00', dhuhr: '13:30', asr: '19:30', maghrib: '23:00', isha: '00:31' };
  assert.equal(at(summer, '23:50'), 'magrib'); assert.equal(at(summer, '00:05', 31), 'magrib'); assert.equal(at(summer, '00:40', 31), 'isha'); assert.equal(at(summer, '02:40', 31), 'fadzhr');
});
test('next prayer: an isha after midnight still belongs to the day that is ending', async () => {
  const t = { fajr: '02:30', sunrise: '04:00', dhuhr: '13:30', asr: '19:30', maghrib: '23:00', isha: '00:31' };
  const at = async (hh, mm) => { const c = load(section('const tMin =', '// сейчас по часовому поясу города') + section('async function nextPrayer(', 'const fmtLeft =') + '\nthis.next = nextPrayer;', { PT_KEYS: keys, cityNow: () => new Date(2026, 5, 21, hh, mm), timesFor: async () => t, isLateIsha: () => true, addDays: d => d });
    const n = await c.next({}); return [n.k, n.left, n.today]; };
  assert.deepEqual(await at(23, 50), ['isha', 41, true]); assert.deepEqual(await at(0, 5), ['isha', 26, true]); assert.deepEqual(await at(1, 0), ['fajr', 90, true]);
});
test('prayer times: missing or invalid coordinates must not turn into 0°,0°', async () => {
  const h = timesHarness([], true);
  for (const coords of [{ lat: null, lng: null }, { lat: '', lng: '29' }, { lat: 'bad', lng: 29 }, { lat: 91, lng: 29 }]) {
    await assert.rejects(h.timesFor({ src: 'dy', ...coords }, new Date()), /coordinates/);
  }
  assert.equal((await h.timesFor({ src: 'calc', lat: 0, lng: 0 }, new Date())).source, 'calc');
});

// A small DOM substitute keeps these tests dependency-free. The application
// functions themselves run unmodified; the browser checklist covers real DOM,
// focus, persistence, Arabic text and styling.
class Element {
  constructor(tag, attrs = {}, ...kids) {
    this.tag = tag; this.attrs = attrs; this.isConnected = true;
    this.children = []; this.style = {}; this.dataset = {}; this.className = attrs.class || '';
    const classes = new Set(this.className.split(" "));
    this.classList = { add: x => classes.add(x), remove: x => classes.delete(x), contains: x => classes.has(x), toggle: x => classes.has(x) ? classes.delete(x) : classes.add(x) };
    if (attrs.style) for (const part of attrs.style.split(';')) { const [k, v] = part.split(':'); if (k) this.style[k] = v; }
    Object.assign(this, Object.fromEntries(Object.entries(attrs).filter(([key]) => key.startsWith('on'))));
    if (attrs.html) this.innerHTML = attrs.html;
    this.append(...kids);
  }
  append(...kids) { this.children.push(...kids.flat().filter(x => x != null)); }
  set innerHTML(value) { this.children = []; this.html = value; }
  get innerHTML() { return this.html || ''; }
  get firstChild() { return this.children[0]; }
  get textContent() { return this.children.length ? this.children.map(x => x instanceof Element ? x.textContent : String(x)).join('') : (this.html || '').replace(/<[^>]*>/g, ''); }
  set textContent(value) { this.children = [String(value)]; }
  all() { return [this, ...this.children.flatMap(x => x instanceof Element ? x.all() : [])]; }
  querySelectorAll(selector) { return this.all().filter(x => x.tag === selector); }
  setAttribute(key, value) { this.attrs[key] = value; }
  getAttribute(key) { return this.attrs[key]; }
  scrollIntoView() {}
  cloneNode() { return new Element(this.tag, this.attrs); }
  focus() { this.focused = true; }
}
const h = (...args) => new Element(...args);
const L = value => typeof value === 'string' ? value : value?.ru || '';
const ui = { h, L, LX: r => r, kkN: n => n + '', T: key => key, icon: () => '', pic: () => '', cic: () => '', esc: String, mdEl: x => h('p', {}, L(x)), mdInline: L, md: L };

function backupHarness(over = {}) {
  return load(section('const BACKUP_FORMAT =', 'function profileLearningSummary('), {
    KEY: 'test.progress', TextEncoder, TextDecoder, addEventListener() {}, isMap: v => !!v && typeof v === 'object' && !Array.isArray(v), crypto: globalThis.crypto, atob, btoa, Blob, Response, DecompressionStream, sessionStorage: over.session, LX: r => r, ...over,
    CORE: JSON.parse(fs.readFileSync(path.join(__dirname, '../data/core.json'))),
    COURSE: JSON.parse(fs.readFileSync(path.join(__dirname, '../data/course.json'))),
    BADGES: ['first', 'm1', 'm2', 'm3', 'm4', 's3', 's7', 's30', 't100', 'perfect', 'fatiha', 'hifz5'].map(k => [k])
  });
}
function backupFixture() {
  return { xp: 47, days: { '2026-11-05': 47 }, lessons: { 1: { done: true, at: '2026-11-05' } },
    ex: { 'e1.12': 1, 't2.5': 1, 'c1.16.0': 1 }, tests: { '30.68': 90 }, badges: { first: '2026-11-05' },
    hifz: { 1: { 1: '2026-11-05' } }, hifzAwarded: { '1:1': true }, hifzBonus: { 1: true }, tr: { n: 7, ok: 6 },
    last: { s: 112, a: 2 }, bm: { '112:2': 1793894400000 },
    rv: { 'l:ب': { i: 2, due: '2026-11-12' }, 'r:qalqala': { i: -1, due: '2026-11-06' }, 'a:1:1': { i: 0, due: '2026-11-07' } },
    exams: { 1: { best: 20, passed: true, at: '2026-11-05', score: 20 }, 2: { best: 14, passed: false, at: null, score: undefined } },
    lessonSteps: { 2: 'practice' }, place: { lv: 2, at: '2026-11-05', sc: [90, 40, null, 0] }, placeFrom: 31, goal: 60,
    tsb: { k: 1, day: '2026-11-05', d: { sub: 33 }, t: { sub: 99 }, vib: true, goal: '2026-11-05' },
    zkFav: ['tawhid'], azk: { day: '2026-11-05', c: { ev_one: 'done' } }, duaG: 2,
    lang: 'ru', theme: 'dark', stars: { 1: 3, 2: 1 }, qz: { d: { '2026-11-05': 9 }, b: { iman: 10 }, s: { iman: 3 } },
    city: { id: '9541', title: 'İstanbul', sub: '', lat: '41.0138', lng: '28.9497', tz: 3, src: 'dy' }, certName: 'Тест Имя', off: { 1: { complete: true } } };
}
const plain = value => JSON.parse(JSON.stringify(value));
function readingHarness() { return load(section('function readingAudioPreferences(', 'async function pageSura('), {}); }
test('reading: inclusive ranges support per-ayah and whole-range repetition', () => {
  const ctx = readingHarness();
  assert.deepEqual(Array.from(ctx.readingPlaybackQueue(2, 3, 7, 3), x => x.ayah), [2, 2, 2, 3, 3, 3]);
  assert.deepEqual(Array.from(ctx.readingPlaybackQueue(2, 3, 7, 3, 'range'), x => x.ayah), [2, 3, 2, 3, 2, 3]);
  assert.deepEqual(Array.from(ctx.readingPlaybackQueue(7, 7, 7, 1), x => x.ayah), [7]);
});
test('reading: invalid ranges and unbounded repeat settings cannot create a playback queue', () => {
  const ctx = readingHarness();
  for (const args of [[0, 3, 7, 1], [3, 2, 7, 1], [1, 8, 7, 1], [1.5, 2, 7, 1], [NaN, 2, 7, 1], [1, 2, 7, 100], [1, 2, 7, 3, 'invalid']]) assert.equal(ctx.readingPlaybackQueue(...args), null);
});
test('reading: completion follows the configured queue exactly once', async () => {
  const ctx = readingHarness(), played = [], marked = [], finished = [];
  const controller = ctx.readingPlaybackController({ play: async n => { played.push(n); return true; }, onItem: x => marked.push(x.ayah), onFinish: ok => finished.push(ok) });
  await controller.start(ctx.readingPlaybackQueue(2, 3, 4, 3, 'range'));
  assert.deepEqual(played, [2, 3, 2, 3, 2, 3]); assert.deepEqual(marked, played); assert.deepEqual(finished, [true]);
});
test('reading: stopping or leaving a route prevents late audio completion from starting another ayah', async () => {
  const ctx = readingHarness(), played = [], finished = []; let release;
  const controller = ctx.readingPlaybackController({ play: n => { played.push(n); return new Promise(resolve => release = resolve); }, onItem() {}, onFinish: ok => finished.push(ok) });
  const pending = controller.start(ctx.readingPlaybackQueue(1, 3, 4, 1));
  controller.cancel(); release(true); await pending;
  assert.deepEqual(played, [1]); assert.deepEqual(finished, []);
});
test('reading: switching the sounding ayah rewrites only two cards, and the panel stays in its place', () => {
  let writes = 0;
  const cards = Array.from({ length: 286 }, () => ({ on: false, classList: { toggle(_, on) { writes++; this.on = on; } } }));
  const playButtons = cards.map(() => ({ set innerHTML(v) { writes++; this.v = v; }, setAttribute() {} }));
  const c = load(section('  let lastPlayed = 0, lit = -1;', '  // чтение подряд') + ';globalThis.light = light;', { cards, playButtons, icon: x => x, LX: x => x });
  const lit = () => cards.flatMap((x, i) => x.classList.on ? [i] : []);
  c.light(2); assert.deepEqual(lit(), [2]); assert.equal(playButtons[2].v, 'x'); assert.equal(writes, 2);
  c.light(142); c.light(142); assert.deepEqual(lit(), [142]); assert.equal(playButtons[2].v, 'play'); assert.equal(writes, 6);
  c.light(-1); assert.deepEqual(lit(), []); assert.equal(writes, 8);
  const css = fs.readFileSync(path.join(__dirname, '..', 'app.css'), 'utf8');
  assert.doesNotMatch(css, /reading-playbar[^{}]*\{[^}]*position:fixed/);
});
test('reading: failed or rejected audio stops the queue and reports an interrupted run', async () => {
  const ctx = readingHarness();
  for (const rejects of [false, true]) {
    let attempts = 0; const finished = [];
    const controller = ctx.readingPlaybackController({ play: async () => { attempts++; if (rejects) throw Error('audio'); return false; }, onItem() {}, onFinish: ok => finished.push(ok) });
    await controller.start(ctx.readingPlaybackQueue(1, 3, 4, 3));
    assert.equal(attempts, 1); assert.deepEqual(finished, [false]);
  }
});
test('reading: read and hifz defaults differ while invalid saved preferences fall back safely', () => {
  const ctx = readingHarness();
  assert.equal(ctx.readingAudioPreferences(undefined, false).repeats, 1);
  assert.equal(ctx.readingAudioPreferences(undefined, true).repeats, 3);
  assert.deepEqual(plain(ctx.readingAudioPreferences({ rate: 99, repeats: -1, mode: '<script>' }, false)), { rate: 1, repeats: 1, mode: 'ayah' });
  assert.deepEqual(plain(ctx.readingAudioPreferences({ rate: 0.75, repeats: 5, mode: 'range' }, true)), { rate: 0.75, repeats: 5, mode: 'range' });
});
test('backup: export/import preserves learning, review, bookmarks and award history, plus stars, quiz, name and city but no device data', () => {
  const ctx = backupHarness(), backup = ctx.makeProgressBackup(backupFixture());
  const parsed = ctx.parseProgressBackup(JSON.stringify(backup));
  assert.deepEqual(plain(parsed), plain(backup));
  assert.equal(parsed.progress.rv['l:ب'].due, '2026-11-12');
  assert.equal(parsed.progress.hifzAwarded['1:1'], true);
  assert.equal(parsed.progress.hifz[1][1], '2026-11-05');
  const legacy = plain(backup); legacy.progress.hifz[1][1] = true;
  assert.equal(ctx.parseProgressBackup(JSON.stringify(legacy)).progress.hifz[1][1], true);
  assert.equal(parsed.progress.exams[2].score, undefined);
  for (const key of ['off', 'lang', 'theme']) assert.equal(Object.hasOwn(parsed.progress, key), false);
});
test('backup: a beginner backup is valid and includes empty optional progress sections', () => {
  const ctx = backupHarness();
  const parsed = ctx.parseProgressBackup(JSON.stringify(ctx.makeProgressBackup({ xp: 0, lessons: {} })));
  assert.equal(parsed.progress.xp, 0); assert.equal(Object.keys(parsed.progress.bm).length, 0);
});
test('backup: the reading time stamp and the current zikr counter format do not block saving or restoring', () => {
  const ctx = backupHarness(), live = backupFixture();
  live.last = { s: 36, a: 12, t: 1793894400000 }; delete live.tsb.k;
  const file = JSON.parse(JSON.stringify(ctx.makeProgressBackup(live)));
  assert.deepEqual(file.progress.last, { s: 36, a: 12 }); assert.equal(file.progress.tsb.k, 0); assert.equal(file.progress.tsb.t.sub, 99);
  file.progress.last.t = 1793894400000; delete file.progress.tsb.k;
  assert.deepEqual(plain(ctx.parseProgressBackup(JSON.stringify(file)).progress.last), { s: 36, a: 12 });
  const next = ctx.restoreProgressBackup({ setItem() {} }, live, ctx.makeProgressBackup({ xp: 5, lessons: {} }).progress);
  assert.equal(next.xp, 5);
});
test('backup: wrong files, future versions, invalid dates, scores and verse references are rejected', () => {
  const ctx = backupHarness(), valid = plain(ctx.makeProgressBackup(backupFixture()));
  assert.throws(() => ctx.parseProgressBackup('{bad'));
  assert.throws(() => ctx.parseProgressBackup('{}'));
  for (const mutate of [x => x.version = 2, x => x.progress.days = { '2026-02-31': 20 }, x => x.progress.xp = -1,
    x => x.progress.lessons[111] = { done: true }, x => x.progress.last = { s: 112, a: 99 }, x => x.progress.tests['30.68'] = 101,
    x => x.progress.hifz[1][1] = '2026-02-31', x => x.progress.tr.ok = 100, x => x.progress.off = { 1: { complete: true } }, x => x.progress.hifz[1][99] = true]) {
    const changed = plain(valid); mutate(changed); assert.throws(() => ctx.parseProgressBackup(JSON.stringify(changed)));
  }
});
test('backup: unsafe keys, oversized input and deeply nested input are rejected without prototype changes', () => {
  const ctx = backupHarness(), valid = plain(ctx.makeProgressBackup(backupFixture()));
  valid.progress.lessons = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.throws(() => ctx.parseProgressBackup(JSON.stringify(valid))); assert.equal({}.polluted, undefined);
  assert.throws(() => ctx.parseProgressBackup('ب'.repeat(1024 * 1024 + 1)), e => e.code === 'size');
  assert.throws(() => ctx.parseProgressBackup('['.repeat(10) + '0' + ']'.repeat(10)));
});
test('backup: preview parsing never mutates the current state or writes to storage', () => {
  const ctx = backupHarness(), current = backupFixture(), before = JSON.stringify(current);
  ctx.parseProgressBackup(JSON.stringify(ctx.makeProgressBackup({ xp: 0, lessons: {} })));
  assert.equal(JSON.stringify(current), before);
});
test('backup: restore writes a recoverable previous copy and keeps device settings and audio caches', () => {
  const ctx = backupHarness(), current = backupFixture(), incoming = ctx.makeProgressBackup({ xp: 20, lessons: { 2: { done: true, at: '2026-11-06' } } }).progress;
  const values = new Map(), storage = { setItem: (k, v) => values.set(k, v) };
  const next = ctx.restoreProgressBackup(storage, current, incoming);
  assert.equal(next.xp, 20); assert.equal(next.lessons[1], undefined); assert.equal(next.lessons[2].done, true);
  assert.equal(next.lang, current.lang); assert.deepEqual(next.city, current.city); assert.deepEqual(next.off, current.off);
  assert.equal(current.xp, 47);
  const previous = ctx.parseProgressBackup(values.get('iqra.progress-before-restore.v1'));
  assert.equal(previous.progress.xp, 47); assert.equal(previous.progress.bm['112:2'], 1793894400000);
  const undo = ctx.restoreProgressBackup(storage, next, previous.progress);
  assert.deepEqual(plain(ctx.makeProgressBackup(undo).progress), plain(ctx.makeProgressBackup(current).progress));
});
test('backup: failed storage writes do not replace current progress', () => {
  const ctx = backupHarness(), current = backupFixture(), original = JSON.stringify(current), incoming = ctx.makeProgressBackup({ xp: 0, lessons: {} }).progress;
  for (const failAt of [1, 2]) {
    let writes = 0; const values = new Map([['test.progress', original]]);
    const storage = { setItem: (k, v) => { if (++writes === failAt) throw Error('quota'); values.set(k, v); } };
    assert.throws(() => ctx.restoreProgressBackup(storage, current, incoming), /quota/);
    assert.equal(values.get('test.progress'), original); assert.equal(JSON.stringify(current), original);
  }
});
test('backup: restoring the same file twice does not add XP or discard prior reward flags', () => {
  const ctx = backupHarness(), original = backupFixture(), incoming = ctx.makeProgressBackup(original).progress;
  const storage = { setItem() {} }, next = ctx.restoreProgressBackup(storage, original, incoming);
  const again = ctx.restoreProgressBackup(storage, next, incoming);
  assert.equal(again.xp, 47); assert.equal(again.hifzAwarded['1:1'], true); assert.equal(again.hifzBonus[1], true);
});
test('placement: repeated unknown and option clicks score only one answer', () => {
  const timers = [], S = { lang: 'ru' }, v = h('main');
  const ctx = load(section('function pagePlacement(', '\nfunction pageTrainer('), {
    ...ui, S, PLACE: [{ n: ['Буквы', 'Буквы', 'Harfler'], items: [['letters', 8]] }],
    TRAINERS: [{ id: 'letters', make: () => ({ q: 'Test', options: [{ t: 'A' }, { t: 'B' }], answer: 0 }) }],
    shuffle: x => x, backHead: () => h('header'), routeDelay: fn => timers.push(fn)
  });
  ctx.pagePlacement(v);
  v.all().find(x => x.tag === 'button' && x.textContent === 'Начать тест').onclick();
  const unknown = v.all().find(x => x.tag === 'button' && x.textContent === 'Не знаю');
  const choice = v.all().find(x => x.tag === 'button' && x.textContent === 'A');
  unknown.onclick(); unknown.onclick(); choice.onclick();
  assert.equal(timers.length, 1);
  assert.equal(unknown.disabled, true);
  assert.equal(choice.disabled, true);
  timers.shift()();
  assert.match(v.textContent, /2 \/ 8/);
  assert.doesNotMatch(v.textContent, /3 \/ 8/);
});

test('lesson: restored completion includes exercises, tracing and tests and gates finish', async () => {
  const S = { ex: { 'e1.0': 1 }, lessons: {}, lessonSteps: { 1: 'practice' } }, v = h('main'); let lessonContext, lessonAwards = 0;
  const lesson = { n: 1, title: 'Lesson', goal: 'Goal', blocks: [{ type: 'ex' }, { type: 'trace' }, { type: 'test' }] };
  const ctx = load(section('function lessonStagePlan(', 'function lessonAudioSamples(') + section('async function pageLesson(', '\n/* ═════════════ блоки'), {
    ...ui, S, COURSE: { lessons: [{ ready: true }] }, allowLesson: async () => true,
    moduleOf: () => ({ id: 1, title: 'Alphabet' }), loadModule: async () => [lesson], loadSura: async () => ({}), testBank: async () => [],
    lessonAudioSamples: () => [], focusLessonContent() {}, stopAudio() {}, lessonLanguageNotice: () => null, renderBlock: (b, k, context) => { lessonContext = context; return h('div'); },
    save() {}, addXP: xp => { if (xp === 20) lessonAwards++; }, checkBadges() {}, today: () => '2026-11-05', exCounter: 0
  });
  // без шага в адресе открывается пошаговый урок; страница с шагами — по ссылке «одной страницей»
  await ctx.pageLesson(v, 1, 'practice');
  const practice = v.all().find(x => x.attrs.id === 'lesson-1-practice');
  assert.equal(practice.hidden, false);
  v.all().find(x => x.tag === 'button' && x.textContent === '1Объяснение').onclick();
  assert.equal(S.lessonSteps[1], 'theory');
  const finish = v.all().find(x => x.className.includes('lesson-finish'));
  assert.equal(finish.disabled, true);
  assert.match(v.textContent, /1 из 3/);
  finish.onclick();
  assert.equal(S.lessons[1], undefined);
  lessonContext.onSolve('t1.1', null);
  assert.equal(finish.disabled, true);
  lessonContext.onSolve('test1.2', null);
  assert.equal(finish.disabled, false);
  assert.match(v.textContent, /Задания: 3 \/ 3/);
  finish.onclick();
  assert.equal(S.lessons[1].done, true);
  assert.equal(v.all().find(x => x.className === 'lesson-result').hidden, false);
  finish.onclick();
  assert.equal(lessonAwards, 1);
});

test('lesson: all 110 lesson stage plans preserve every original block index and order', () => {
  const ctx = load(section('function lessonStagePlan(', 'function lessonAudioSamples('), {});
  let count = 0;
  for (let m = 1; m <= 4; m++) {
    const rows = JSON.parse(fs.readFileSync(path.join(__dirname, `../data/lessons-m${m}.json`)));
    for (const lesson of rows.lessons || rows) {
      for (const audio of [false, true]) {
        const plan = ctx.lessonStagePlan(lesson.blocks, audio);
        assert.equal(JSON.stringify(plan.flatMap(s => s.entries.map(e => e.index))), JSON.stringify(lesson.blocks.map((_, i) => i)), `lesson ${lesson.n}`);
        assert.equal(plan.some(s => s.id === 'listen'), audio);
        assert.equal(plan.at(-1).id, 'check');
      }
      count++;
    }
  }
  assert.equal(count, 110);
});

test('lesson: recorded audio samples use real lesson examples and omit an empty listening stage', () => {
  const core = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/core.json')));
  const SURA_D = Object.fromEntries(core.suras.map(s => [s.n, JSON.parse(fs.readFileSync(path.join(__dirname, `../quran/${String(s.n).padStart(3, '0')}.json`)))]));
  const ctx = load(section('function lessonAudioSamples(', 'function lessonListening('), {
    L, LX: r => r, T: x => x, SURA_D,
    letterBy: ar => core.letters.find(x => x.ar === ar), suraBy: n => core.suras.find(x => x.n === n),
    wordURL: loc => `https://audio.qurancdn.com/wbw/${loc}.mp3`, ayahURL: (s, a) => `https://everyayah.com/${s}/${a}.mp3`
  });
  for (let m = 1; m <= 4; m++) {
    const rows = JSON.parse(fs.readFileSync(path.join(__dirname, `../data/lessons-m${m}.json`)));
    for (const lesson of rows.lessons || rows) {
      const samples = ctx.lessonAudioSamples(lesson);
      assert.ok(samples.length <= 4);
      assert.equal(new Set(samples.map(s => s.url)).size, samples.length);
      for (const sample of samples) { assert.ok(sample.ar); assert.ok(sample.label); assert.match(sample.url, /^https:\/\//); }
      if (lesson.n === 1) assert.equal(samples.length, 0);
      if (lesson.n === 3 || lesson.n === 96) assert.ok(samples.length > 0);
    }
  }
});

test('lesson audio: lesson speed is applied without changing the default outside lessons', async () => {
  const Audio1 = { play: () => Promise.resolve() };
  const ctx = load(section('function playURL(', '/* ───── озвучка букв'), {
    Audio1, OFF_MAP: {}, LP: null, stopAudio() {}, toast() {}, T: x => x
  });
  for (const [el, explicit, expected] of [[null, undefined, 1], [{ closest: () => ({ dataset: { audioRate: '0.75' } }), classList: { add() {}, remove() {} } }, undefined, 0.75], [null, 1.25, 1.25]]) {
    const pending = ctx.playURL('https://example.com/example.mp3', el, explicit);
    assert.equal(Audio1.playbackRate, expected);
    Audio1.onended(); assert.equal(await pending, true);
  }
});

test('lesson quiz: feedback waits for manual advance and repeated answer events score once', () => {
  const S = { tests: {} }; let passed = 0;
  const ctx = load(section('function testEl(', '/* ═════════════ аяты'), {
    ...ui, S, save() {}, checkBadges() {}, focusLessonContent() {}, shuffle: a => [...a],
    exEl: (item, key, unused, opts) => h('button', { onclick: () => { opts.onDone(true); opts.onDone(true); } }, 'answer')
  });
  const box = ctx.testEl({ items: [{}, {}], pass: 70 }, '1.0', { onSolve: () => passed++ });
  box.all().find(x => x.tag === 'button' && x.textContent === 'testStart').onclick();
  box.all().find(x => x.tag === 'button' && x.textContent === 'answer').onclick();
  assert.match(box.textContent, /question 1 \/ 2/);
  const next = box.all().find(x => x.className === 'btn test-next');
  assert.equal(next.hidden, false); next.onclick();
  assert.match(box.textContent, /question 2 \/ 2/);
  box.all().find(x => x.tag === 'button' && x.textContent === 'answer').onclick();
  box.all().find(x => x.className === 'btn test-next').onclick();
  assert.equal(S.tests['1.0'], 100); assert.equal(passed, 1);
});

test('answer grids: the option count picks an even layout (2 and 4 by two, 3 in one row, 6 by three)', () => {
  const ctx = load(section('// варианты ответа — ровной сеткой', 'const BADGES'), {});
  for (const n of [2, 3, 4, 6]) {
    const cls = new Set(), box = { children: Array.from({ length: n }, () => ({})), dataset: {}, classList: { add: c => cls.add(c) } };
    assert.equal(ctx.fitOpts(box), box); assert.equal(box.dataset.n, n); assert.ok(cls.has('ogrid'));
  }
});
test('lesson practice: points fly up from the pressed option, not from the whole exercise', () => {
  const S = { ex: {} }; const at = [];
  const ctx = load(section('let exCounter =', '/* ───── контрольная'), { ...ui, S });
  const box = ctx.exEl({ kind: 'mcq', q: 'Question', options: [{ t: 'A' }, { t: 'B' }, { t: 'C' }], answer: 2 }, '1.0', { onSolve: (key, el) => at.push(el) });
  const right = box.all().find(x => x.tag === 'button' && x.textContent === 'C');
  right.isConnected = true; right.onclick();
  assert.equal(at.length, 1); assert.equal(at[0], right); assert.equal(box.hitAt, right);
});
test('lesson practice: an error reveals the authored explanation and a correction solves once', () => {
  const S = { ex: {} }; let solved = 0;
  const ctx = load(section('let exCounter =', '/* ───── контрольная'), { ...ui, S });
  const box = ctx.exEl({ kind: 'mcq', q: 'Question', options: [{ t: 'A' }, { t: 'B' }], answer: 1, explain: 'Rule explanation' }, '1.0', { onSolve: () => solved++ });
  box.all().find(x => x.tag === 'button' && x.textContent === 'A').onclick();
  assert.match(box.textContent, /Rule explanation/); assert.equal(solved, 0);
  const right = box.all().find(x => x.tag === 'button' && x.textContent === 'B');
  right.onclick(); right.onclick(); assert.equal(solved, 1);
});

test('router: late asynchronous rendering cannot append to the current page', async () => {
  let current, release; const mains = [];
  const main = () => { const el = h('main'), cls = new Set();
    Object.assign(el, { style: {}, removeAttribute() {}, setAttribute() {}, focus() {}, getBoundingClientRect: () => ({ left: 0, width: 390 }), cloneNode: main,
      classList: { add: (...x) => x.forEach(c => cls.add(c)), remove: (...x) => x.forEach(c => cls.delete(c)), contains: c => cls.has(c), [Symbol.iterator]: () => [...cls][Symbol.iterator]() },
      after(next) { mains.push(next); current = next; }, remove() { mains.splice(mains.indexOf(el), 1); } });
    return el; };
  current = main(); mains.push(current);
  const location = { hash: '#/ref' };
  const context = load(section('let ROUTE_SEQ =', '\nfunction notFound('), {
    h, location, rectOf: el => el.getBoundingClientRect(), BACK_FROM: null, hitKey: () => null, countHit() {}, KN_PAGER: null, NECK: null, rememberRouteOrigin: () => ({}), picsReady: () => null, syncTopBack() {}, maybeInstallStrip() {}, SK: null, skelWait() {}, glDrop: { scan() {} },
    moveStrip() {}, document: { documentElement: { classList: { add() {}, remove() {}, contains: () => false } }, querySelectorAll: q => q === 'main.v-old' ? mains.filter(m => m.classList.contains('v-old')) : [], body: { dataset: {} } },
    $: () => current, window: { scrollTo() {} }, ASK_DISMISS: null, RTIP: null, stopAudio() {}, onListenChange: null,
    markNav() {}, pageRef: async view => { await new Promise(resolve => { release = resolve; }); view.append('old page'); },
    pageMe: view => view.append('current page'), notFound: () => assert.fail('unexpected route failure'),
    setTimeout: () => 0, clearTimeout() {}, console
  });
  const first = context.route();
  location.hash = '#/me';
  await context.route();
  release(); await first;
  assert.equal(current.textContent, 'current page');
  assert.equal(mains.length, 1); assert.equal(mains[0].classList.contains('v-next'), false);
});

function mistakeHarness(state = {}) {
  const S = { ex: {}, ...state };
  return load(section('function recordMistake(', '/* ───── контрольная'), {
    ...ui, S, save() {}, today: () => '2026-11-06', shuffle: x => x,
    setTimeout() {}, routeDelay() {}
  });
}
const mistakeMCQ = { kind: 'mcq', q: 'Question', options: [{ t: 'A' }, { t: 'B' }], answer: 1, explain: 'Rule' };
const answer = (box, label) => box.all().find(x => x.tag === 'button' && x.textContent === label).onclick();
test('mistakes: retries count once and correction in the same attempt never reinforces', () => {
  const c = mistakeHarness();
  const el = c.exEl(mistakeMCQ, '1.0', { n: 1, onSolve() {} });
  answer(el, 'A'); answer(el, 'A'); answer(el, 'B'); answer(el, 'B');
  assert.deepEqual(plain(c.S.mistakes['l:1:0']), { misses: 1, clean: 0, first: '2026-11-06', last: '2026-11-06' });
});
test('mistakes: two later clean attempts reinforce, another error reopens the item', () => {
  const c = mistakeHarness();
  c.recordMistake(c.S, 't:letters', false, '2026-11-05');
  for (let i = 1; i <= 2; i++) {
    const el = c.exEl(mistakeMCQ, 'm', null, { mistakeRef: 't:letters' });
    answer(el, 'B'); answer(el, 'B'); assert.equal(c.S.mistakes['t:letters'].clean, i);
  }
  assert.equal(c.mistakeEntries(c.S).length, 0); assert.equal(c.mistakeEntries(c.S, true).length, 1);
  c.recordMistake(c.S, 't:letters', false, '2026-11-06');
  assert.equal(c.S.mistakes['t:letters'].clean, 0); assert.equal(c.S.mistakes['t:letters'].misses, 2);
  assert.equal(c.S.mistakes['t:letters'].first, '2026-11-05'); assert.equal(c.S.mistakes['t:letters'].last, '2026-11-06');
});
test('mistakes: unseen correct answers do not create records and hints cannot reinforce', () => {
  const c = mistakeHarness();
  answer(c.exEl(mistakeMCQ, 'm', null, { mistakeRef: 't:letters' }), 'B');
  assert.deepEqual(plain(c.S.mistakes), {});
  c.recordMistake(c.S, 't:letters', false, '2026-11-06');
  const el = c.exEl(mistakeMCQ, 'm', null, { mistakeRef: 't:letters' });
  el.mistakeHint(); answer(el, 'B'); assert.equal(c.S.mistakes['t:letters'].clean, 0);
});
test('mistakes: generated topic reviews preserve course scores and award no lesson XP', () => {
  const c = mistakeHarness({ xp: 47, lessons: { 1: { done: true } }, tests: { '1.5': 70 }, tr: { n: 8, ok: 5 } });
  const before = JSON.stringify({ xp: c.S.xp, lessons: c.S.lessons, tests: c.S.tests, tr: c.S.tr });
  c.recordMistake(c.S, 't:letters', false, '2026-11-06');
  answer(c.exEl(mistakeMCQ, 'm', null, { mistakeRef: 't:letters' }), 'B');
  assert.equal(JSON.stringify({ xp: c.S.xp, lessons: c.S.lessons, tests: c.S.tests, tr: c.S.tr }), before);
});
test('mistakes: all trainer IDs match the backup schema, round-trip and old files default to empty', () => {
  const c = backupHarness(), state = backupFixture();
  const trainerIds = Array.from(section('const TRAINERS =', 'function pagePractice(').matchAll(/\{ id: "([a-z]+)"/g), m => m[1]);
  state.mistakes = Object.fromEntries([...trainerIds.map(id => 't:' + id), 'l:1:0', 'q:30:68:2'].map(id => [id, { misses: 2, clean: 1, first: '2026-11-05', last: '2026-11-06' }]));
  assert.equal(trainerIds.length, 9);
  const backup = c.makeProgressBackup(state);
  assert.deepEqual(plain(c.parseProgressBackup(JSON.stringify(backup)).progress.mistakes), state.mistakes);
  delete backup.progress.mistakes;
  assert.deepEqual(plain(c.parseProgressBackup(JSON.stringify(backup)).progress.mistakes), {});
});
test('mistakes: backup rejects fabricated payloads, invalid IDs, counters and dates', () => {
  const c = backupHarness();
  const r = { misses: 1, clean: 0, first: '2026-11-05', last: '2026-11-06' };
  for (const [id, entry] of [['t:unknown', r], ['l:999:0', r], ['l:1:0:1', r], ['q:1:0', r], ['l:1:00', r],
    ['t:letters', { ...r, clean: 3 }], ['t:letters', { ...r, misses: 0 }], ['t:letters', { ...r, last: '2026-02-31' }],
    ['t:letters', { ...r, last: '2025-01-01' }], ['t:letters', { ...r, html: '<script>' }]]) {
    assert.throws(() => c.makeProgressBackup({ xp: 0, lessons: {}, mistakes: { [id]: entry } }));
  }
});
test('mistakes: missing original exercises and unknown trainers resolve safely', async () => {
  const c = mistakeHarness(); c.COURSE = { lessons: [{ n: 1, title: 'Lesson' }] }; c.TRAINERS = [];
  c.moduleOf = () => ({ id: 1 }); c.loadModule = async () => [{ n: 1, blocks: [] }];
  for (const id of ['t:unknown', 'q:1:999:0', 'l:1:999', 'untrusted']) assert.equal(await c.resolveMistake(id), null);
});
test('mistakes: tap, sort and order errors end single-attempt reviews exactly once', () => {
  for (const q of [
    { kind: 'tap', q: 'Find', grid: ['A', 'B'], target: 'B' },
    { kind: 'sort', q: 'Sort', cats: ['A', 'B'], items: [{ ar: 'X', cat: 1 }] },
    { kind: 'order', q: 'Order', pieces: ['A', 'B'], answer: 'AB' }
  ]) {
    const c = mistakeHarness(); let callbacks = 0, good;
    const el = c.exEl(q, 'm', null, { mistakeRef: 'l:1:0', single: true, onDone: ok => { callbacks++; good = ok; } });
    if (q.kind === 'order') { answer(el, 'B'); answer(el, 'A'); } else answer(el, 'A');
    answer(el, 'B'); answer(el, 'A');
    assert.equal(callbacks, 1, q.kind); assert.equal(good, false, q.kind);
    assert.equal(c.S.mistakes['l:1:0'].misses, 1); assert.equal(c.S.mistakes['l:1:0'].clean, 0);
  }
});
test('mistakes: quiz questions are tracked under original lesson/block/question references', () => {
  const refs = [];
  const c = load(section('function testEl(', '/* ═════════════ аяты'), {
    ...ui, S: { tests: {} }, save() {}, checkBadges() {}, focusLessonContent() {}, shuffle: a => [...a],
    exEl: (q, key, unused, opts) => { refs.push(opts.mistakeRef); return h('button', { onclick: () => opts.onDone(false) }, 'answer'); }
  });
  const el = c.testEl({ items: [{}, {}], pass: 70 }, '30.68', { n: 30 });
  answer(el, 'testStart'); answer(el, 'answer'); el.all().find(x => x.className === 'btn test-next').onclick();
  assert.deepEqual(refs, ['q:30:68:0', 'q:30:68:1']);
});
test('lesson quiz: strict test mixes options, adds module questions, needs 80% and a review of mistakes before a retake', () => {
  const S = { tests: {} }; let passed = 0; const seen = [];
  const mcq = (q, answer) => ({ kind: 'mcq', q, options: [{ t: 'a' }, { t: 'b' }, { t: 'c' }], answer });
  const ctx = load(section('function testEl(', '/* ═════════════ аяты'), {
    ...ui, S, save() {}, checkBadges() {}, focusLessonContent() {}, shuffle: a => [...a].reverse(),
    exEl: (item, key, unused, opts) => { seen.push(item); return h('button', { onclick: () => opts.onDone(item.q !== 'bank-2') }, 'answer'); }
  });
  const bank = [1, 2, 3].map(k => ({ it: mcq('bank-' + k, 0), ref: 'l:3:' + k }));
  const box = ctx.testEl({ items: [mcq('own', 1)], pass: 70, bank }, '30.68', { n: 30, onSolve: () => passed++ });
  box.all().find(x => x.textContent === 'testStart').onclick();
  for (let k = 0; k < 4; k++) { box.all().find(x => x.textContent === 'answer').onclick(); box.all().find(x => x.className === 'btn test-next').onclick(); }
  assert.equal(seen.length, 4);
  const own = seen.find(x => x.q === 'own'); assert.equal(own.options[own.answer].t, 'b');
  assert.equal(S.tests['30.68'], 75); assert.equal(passed, 0);
  const again = box.all().find(x => x.tag === 'button' && x.className === 'btn ghost');
  assert.equal(again.disabled, true);
  box.all().find(x => x.className === 't-miss').onclick();
  assert.equal(again.disabled, false);
});

const menuHelpers = () => section('function menuCard(', 'async function pageHome(');
test('organization: all nine existing trainers belong to exactly one labelled group', () => {
  const c = load(section('function practiceGroups()', 'function pagePractice('), ui);
  const ids = c.practiceGroups().flatMap(g => Array.from(g.ids));
  const actual = Array.from(section('const TRAINERS =', 'function practiceGroups()').matchAll(/\{ id: "([a-z]+)"/g), m => m[1]);
  assert.deepEqual([...ids].sort(), actual.sort()); assert.equal(new Set(ids).size, ids.length);
  assert.equal(c.practiceGroups().length, 3);
});
test('organization: Quran tabs open their own content and unknown modes remain 404', () => {
  const seen = []; let missing = 0;
  const box = () => ({ classList: { add() {} } }), el = () => ({ insertAdjacentHTML() {} });
  const c = load('let onListenChange; const KN_ON = new Set();' + section('const KN_TABS =', 'const knTabs =') + section('function pageKoran(', '/* ── листание вкладок') + 'function knPager(v, head, cur, fill) { fill(v, cur); }', {
    ...ui, h: (tag, props, ...rest) => Object.assign(h(tag, props, ...rest), { get lastChild() { return box(); } }), READERS: [], picDecode() {}, notFound: () => missing++, pageBookmarks: () => seen.push('saved'),
    knState: () => ({ read: { n: 1, name: {} } }), knHead2: cur => { seen.push(cur); return h('header'); }, knTop: () => h('section'), $: el,
    knLong: () => '', knReadHref: () => '#/sura/1', knAt: () => '', knGoRead: () => '', knBar: () => '', knAr: () => '', knList: () => [h('div')], knLine: () => h('a'),
    knVoices: (only, start) => { seen.push(start || 'last'); return { el: h('section') }; }, knPlayList: () => [h('div')], knPlan: () => ({ today: h('ol'), rest: [] }), knToday: () => h('h2')
  });
  const view = () => Object.assign(h('main'), { classList: { add() {} } });
  for (const args of [[], ['hifz'], ['listen'], ['listen', 'basit'], ['mine']]) c.pageKoran(view(), ...args);
  assert.deepEqual(seen, ['read', 'learn', 'listen', 'last', 'listen', 'basit', 'mine', 'saved']);
  c.pageKoran(view(), 'unknown'); assert.equal(missing, 1);
});
test('organization: memorization tab preserves all short surahs and prioritizes started ones', () => {
  const CORE = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/core.json')));
  const S = { hifz: { 112: { 1: '2026-11-06' } } }, short = CORE.suras.filter(s => s.n === 1 || s.n >= 93 && s.c <= 11);
  const marks = n => Object.values(S.hifz[n] || {}).filter(Boolean).length, sura = CORE.suras.find(s => s.n === 112);
  const c = load(section('function knPlan(', 'const knToday ='), { ...ui, S, CORE, ayatN: String, suraMemorized: () => false, knMarks: marks, knCount: () => '', knDots: () => '',
    knState: () => ({ learn: sura, cur: sura, next: 2, due: 0, short }), knLine: (s, sub, end, props) => h('a', props, s.n), knRowLearn: s => h('a', { href: `#/sura/${s.n}/hifz` }, s.n),
    knList: row => CORE.suras.map(row) });
  const P = c.knPlan(), links = P.rest[1].children;
  assert.equal(links[0].attrs.href, '#/sura/112/hifz');
  assert.deepEqual(links.map(x => x.attrs.href).sort(), short.map(s => `#/sura/${s.n}/hifz`).sort());
});
test('design: home preserves next lesson and progress with open destinations', async () => {
  for (const [n, completed, allDone] of [[1, 0, false], [2, 1, false], [110, 110, true]]) {
    const c = load(menuHelpers() + section('async function pageHome(', '/* ═════════════ карта курса'), {
      ...ui, S: { lang: 'ru', lessons: {} }, COURSE: { lessons: Array.from({ length: 110 }, (_, i) => ({ n: i + 1, title: `Lesson ${i + 1}` })), modules: [{ id: 1, title: 'Alphabet', from: 1, to: 30 }] },
      homeLearningState: () => ({ n, completed, allDone, started: completed > 0, total: 110, points: 12, goal: 30, percent: 0, module: { id: 1 } }),
      rvDue: () => [], mistakeEntries: () => Array(7), heroGlyph: () => 'ا', fetchJSON: () => new Promise(() => {}), AR_RUN: /[\u0600-\u06FF]+/, suraBy: () => null, nextPrayer: () => new Promise(() => {}), ramadanDays: () => [], nextPrayerCard: () => h('a', { class: 'np-card' }), today: () => '2026-11-28', fmtN: String, plRu: (n, a) => a,
      moveSay() {}, reviewInfo: () => null, prayerRow: () => h('div', { class: 'np-row' }), ayahOfDay: () => h('div', {}, 'Daily ayah'),
      homeQuick: () => h('nav', { class: 'home-quick' }, ['#/suras', '#/namaz', '#/zikr', '#/practice'].map(href => h('a', { href }))),
      homePath: d => h('section', {}, h('progress', { max: d.total, value: d.completed }))
    });
    const v = h('main'); await c.pageHome(v);
    const start = v.all().filter(x => x.className === 'hh-start');
    assert.equal(start.length, 1); assert.equal(start[0].attrs.href, allDone ? '#/practice' : `#/lesson/${n}`);
    const choices = v.all().find(x => x.className === 'home-quick');
    assert.deepEqual(choices.children.map(x => x.attrs.href), ['#/suras', '#/namaz', '#/zikr', '#/practice']);
    // «Повторить» на Главной — только кнопка в карточке урока, отдельной плитки нет
    // курс пройден: вместо второго «Повторить» — «Читать Коран», а повторение остаётся в «Практике»
    assert.deepEqual(v.all().filter(x => x.className === 'hero-rev').map(x => x.attrs.href), [allDone ? '#/suras' : '#/mistakes']);
    assert.equal(v.all().filter(x => x.tag === 'details').length, 0);
    assert.ok(v.all().some(x => x.tag === 'progress' && x.attrs.max === 110 && x.attrs.value === completed));
  }
});
test('главная: после курса «Читать Коран» открывает место, где остановились', () => {
  const at = source.indexOf('const second = d.allDone'), line = source.slice(at, source.indexOf('\n', at));
  assert.match(line, /S\.last && suraBy\(S\.last\.s\) \? `#\/sura\/\$\{S\.last\.s\}\/\$\{S\.last\.a\}` : "#\/suras"/);
  assert.match(fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8'), /\.home-hero\.art \.hero-actions\{flex-wrap:nowrap/);
});
test('design: all nine exercise choices stay open and recall only appears when available', () => {
  const ids = ['letters', 'lookalike', 'forms', 'harakat', 'listen', 'read', 'build', 'tajweed', 'madd'];
  for (const hasRecall of [false, true]) {
    const c = load(section('function practiceGroups()', '/* ═════════════ повторение:'), {
      ...ui, S: {}, arNum: n => String(n), TRAINERS: ids.map(id => ({ id, t: [id, id, id], d: ['description', 'description', 'description'] })),
      rvDue: () => hasRecall ? ['a', 'b'] : [], mistakeEntries: () => hasRecall ? ['x'] : [],
      pageHead: title => h('h1', {}, title), learnTabs: () => null
    });
    const v = h('main'); c.pagePractice(v);
    assert.equal(v.all().filter(x => x.tag === 'details').length, 0);
    assert.deepEqual(v.all().filter(x => x.tag === 'a' && /^#\/practice\//.test(x.attrs.href)).map(x => x.attrs.href).sort(), ids.map(id => '#/practice/' + id).sort());
    assert.equal(v.all().some(x => x.tag === 'a' && x.attrs.href === '#/review'), hasRecall);
    assert.equal(v.all().some(x => x.tag === 'a' && x.attrs.href === '#/mistakes/train'), hasRecall);
  }
});


test('profile: initials follow the user name across scripts, spaces and combining marks', () => {
  const h = load(section('function profileInitial(', 'function pageMe('), { S: { lang: 'ru' } });
  assert.equal(h.profileInitial('  Boris Smith  '), 'B');
  assert.equal(h.profileInitial('Иса'), 'И');
  assert.equal(h.profileInitial('😀 ali'), 'A');
  assert.equal(h.profileInitial('c\u0327agla', 'tr'), 'Ç');
  assert.equal(h.profileInitial('isa', 'tr'), 'İ');
  assert.equal(h.profileInitial(null), '?');
});

function compassHarness(Device = {}) {
  const target = new EventTarget(), orientation = new EventTarget(); orientation.angle = 0;
  const headings = [], states = [], timers = new Map(); let nextTimer = 0;
  const c = load(section('const compassAngle =', 'function qiblaCard('), { window: {} });
  const tracker = c.compassTracker({ target, orientation, Device,
    onHeading: h => headings.push(h), onState: s => states.push(s),
    setTimer: fn => { timers.set(++nextTimer, fn); return nextTimer; }, clearTimer: id => timers.delete(id)
  });
  const emit = (attrs, type = 'deviceorientation') => { const e = new Event(type); Object.assign(e, attrs); target.dispatchEvent(e); };
  return { c, tracker, target, orientation, headings, states, timers, emit };
}
test('compass: relative, missing, invalid or uncalibrated data cannot supply north', () => {
  const { c } = compassHarness();
  for (const event of [{ alpha: 30, absolute: false }, { alpha: null, absolute: true }, { alpha: NaN, absolute: true }, { webkitCompassHeading: 20, webkitCompassAccuracy: -1 }]) assert.equal(c.compassHeading(event), null);
  assert.equal(c.compassHeading({ webkitCompassHeading: 0, webkitCompassAccuracy: 5 }), 0);
  assert.equal(c.compassHeading({ alpha: 90, absolute: true, beta: 0, gamma: 0 }), 270);
  assert.equal(c.compassHeading({ type: 'deviceorientationabsolute', alpha: 90 }), 270);
});
test('compass: screen orientation and tilt preserve cardinal directions', () => {
  const { c } = compassHarness();
  assert.equal(c.compassHeading({ webkitCompassHeading: 350 }, 90), 80);
  for (const beta of [0, 20, 35]) {
    assert.ok(Math.abs(c.compassHeading({ absolute: true, alpha: 270, beta, gamma: 15 }) - 90) < 1e-8);
  }
  assert.equal(c.compassHeading({ absolute: true, alpha: 0, beta: 0, gamma: 0 }, 90), 90);
  assert.equal(c.compassHeading({ absolute: true, alpha: 0, beta: 90, gamma: 0 }), null);
});
test('compass: requests absolute permission, rotates across north without a full spin and disposes listeners', async () => {
  let asked;
  const h = compassHarness({ requestPermission: async absolute => { asked = absolute; return 'granted'; } });
  await h.tracker.start(); assert.equal(asked, true); assert.deepEqual(h.states, ['waiting']);
  h.emit({ webkitCompassHeading: 359 }); h.emit({ webkitCompassHeading: 1 });
  assert.deepEqual(h.headings, [359, 361]);
  h.orientation.angle = 90; h.orientation.dispatchEvent(new Event('change')); assert.equal(h.headings.at(-1), 451);
  h.tracker.dispose(); h.emit({ webkitCompassHeading: 30 });
  assert.equal(h.headings.length, 3); assert.equal(h.timers.size, 0);
});
test('compass: denial, silent sensor and stale data are explicit, never a false working compass', async () => {
  const denied = compassHarness({ requestPermission: async () => 'denied' }); await denied.tracker.start();
  assert.equal(denied.states.at(-1), 'denied'); denied.emit({ webkitCompassHeading: 0 }); assert.equal(denied.headings.length, 0);
  const h = compassHarness(); await h.tracker.start(); h.emit({ alpha: 20, absolute: false });
  assert.equal(h.headings.length, 0); [...h.timers.values()][0](); assert.equal(h.states.at(-1), 'unavailable');
  await h.tracker.start(); h.emit({ absolute: true, alpha: 10 });
  assert.equal(h.states.at(-1), 'active'); [...h.timers.values()][0](); assert.equal(h.states.at(-1), 'stale');
  h.emit({ absolute: true, alpha: 20 }); assert.equal(h.states.at(-1), 'active'); h.tracker.dispose();
});
test('compass: leaving while permission is pending cannot attach a sensor later', async () => {
  let allow;
  const h = compassHarness({ requestPermission: () => new Promise(resolve => { allow = resolve; }) });
  const pending = h.tracker.start(); h.tracker.dispose(); allow('granted'); await pending;
  h.emit({ webkitCompassHeading: 10 }); assert.equal(h.headings.length, 0); assert.equal(h.timers.size, 0);
});
test('navigation: origins survive rerender, reload state and browser back, with direct-link fallback', () => {
  const location = { hash: '#/' }, history = { state: null, replaceState(value) { this.state = value; } };
  const c = load(section('let ROUTE_HASH =', 'let ROUTE_SEQ ='), { location, history, window: { scrollY: 0 } });
  c.rememberRouteOrigin(); const home = structuredClone(history.state); assert.equal(c.routeOrigin(), null);
  location.hash = '#/namaz/ramadan'; history.state = null; c.rememberRouteOrigin();
  assert.equal(c.routeOrigin(), '#/'); const calendar = structuredClone(history.state);
  c.rememberRouteOrigin(); assert.equal(c.routeOrigin(), '#/');
  location.hash = '#/'; history.state = home; c.rememberRouteOrigin(); assert.equal(c.routeOrigin(), null);
  location.hash = '#/namaz/ramadan'; history.state = calendar; c.rememberRouteOrigin(); assert.equal(c.routeOrigin(), '#/');
  const reloaded = load(section('let ROUTE_HASH =', 'let ROUTE_SEQ ='), { location, history, window: { scrollY: 0 } }); reloaded.rememberRouteOrigin(); assert.equal(reloaded.routeOrigin(), '#/');
  location.hash = '#/namaz/times'; history.state = null; c.rememberRouteOrigin(); assert.equal(c.routeOrigin(), '#/namaz/ramadan');
});

test('zikr tabs: replacement keeps the outer entry and never stacks filter visits', () => {
  const location = { hash: '#/' }; let writes = 0;
  const history = { state: null, replaceState(state, title, hash) { this.state = state; if (hash) location.hash = hash; writes++; } };
  const c = load(section('let ROUTE_HASH =', 'let ROUTE_SEQ =') + section('function zikrExitHref()', 'function hadithQuote('), { location, history, window: { scrollY: 0 } });
  c.rememberRouteOrigin(); location.hash = '#/zikr'; history.state = null; c.rememberRouteOrigin();
  assert.equal(c.zikrExitHref(), '#/');
  for (const tab of ['fav', 'morning', 'evening']) {
    c.replaceRouteHash('#/zikr/' + tab); c.rememberRouteOrigin();
    assert.equal(c.routeOrigin(), '#/'); assert.equal(c.zikrExitHref(), '#/');
  }
  const saved = structuredClone(history.state);
  const reload = load(section('let ROUTE_HASH =', 'let ROUTE_SEQ =') + section('function zikrExitHref()', 'function hadithQuote('), { location, history, window: { scrollY: 0 } });
  reload.rememberRouteOrigin(); assert.equal(reload.zikrExitHref(), '#/');
  history.state = { ...saved, iqraNav: { hash: location.hash, from: '#/zikr/c/tawhid?evening' } };
  assert.equal(c.zikrExitHref(), '#/');
  assert.ok(writes > 0);
});
test('section back: zikr filters cannot override exit while Ramadan retains its real origin', () => {
  for (const [origin, sectionName, expected, pops] of [['#/zikr/fav', 'zikr', '#/namaz', 0], ['#/', 'zikr', '#/', 1], ['#/', undefined, '#/', 1]]) {
    let back = 0;
    const c = load(section('let BACK_FROM =', 'const streakLabel =') + section('const backHead =', 'const fmtN =') + '\nthis.makeBack = backHead;', { h, setTimeout() {}, routeHash: () => '#/x', routeOrigin: () => origin, T: x => x, icon: () => '', pic: () => '', cic: () => '', history: { back() { back++; } } });
    const header = c.makeBack('#/namaz', 'Zikr', null, null, sectionName), link = header.children[0];
    assert.equal(link.attrs.href, expected);
    link.onclick({ preventDefault() {} }); link.onclick({ preventDefault() {} }); assert.equal(back, pops); // двойное нажатие — один шаг
  }
});
test('Ramadan empty state: one city action opens the picker without routing to prayer times', async () => {
  let picks = 0;
  const c = load(section('async function nzRamadan(', 'async function nzTimes('), { h, S: { city: null }, backHead: () => h('header'), LX: x => x, esc: x => x, icon: () => '', pic: () => '', cic: () => '', cityPicker: () => picks++ });
  const v = h('main'); await c.nzRamadan(v);
  const buttons = v.all().filter(x => x.tag === 'button'); assert.equal(buttons.length, 1);
  assert.equal(buttons[0].textContent, 'Выбрать город'); buttons[0].onclick(); assert.equal(picks, 1);
  assert.equal(v.all().filter(x => x.tag === 'a' && x.attrs.href === '#/namaz/times').length, 0);
});

function normalizedArabic(text) {
  return String(text).replace(/ٱ/g, 'ا').replace(/ﷺ/g, 'صلى الله عليه وسلم').normalize('NFKD').replace(/[^\u0621-\u064a]/g, '');
}
test('zikr audio: all nine recorded Hisn formulas match the source and retain all three localizations', () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/zikr.json')));
  const refs = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/zikr-audio-reference.json')));
  const recorded = data.items.filter(x => x.hm);
  assert.equal(recorded.length, 9); assert.equal(refs.items.length, recorded.length);
  for (const x of recorded) {
    const ref = refs.items.find(r => r.id === x.id); assert.ok(ref, x.id);
    assert.equal(x.hm, ref.hm, x.id); assert.equal(normalizedArabic(x.ar), normalizedArabic(ref.expected), x.id);
    for (const lang of ['ru', 'kk', 'tr']) { assert.ok(x.tl[lang], x.id + ':' + lang); assert.ok(x.m[lang]); }
  }
});
test('trainer hint: can open, close and reopen without disabling or counting help twice', () => {
  const c = load(section('function bindHintToggle(', 'function pageTrainer('), {});
  const button = h('button'), box = h('div'); box.hidden = true; let used = 0;
  c.bindHintToggle(button, box, () => used++);
  button.onclick(); assert.equal(box.hidden, false); assert.equal(button.attrs['aria-expanded'], 'true'); assert.equal(used, 1);
  button.onclick(); assert.equal(box.hidden, true); assert.equal(button.attrs['aria-expanded'], 'false'); assert.equal(used, 1);
  button.onclick(); assert.equal(box.hidden, false); assert.equal(used, 1); assert.ok(!button.disabled);
});

test('memorization transcription: Russian and Kazakh stay Cyrillic, Turkish stays Latin for every cached ayah', () => {
  const S = { lang: 'ru' };
  const c = load(section('const CYR_TR =', 'const LX =') + '\nthis.transcription = TLC;', { S, L: o => typeof o === 'string' ? o : o?.[S.lang] || o?.ru || o?.kk || '' });
  for (const file of fs.readdirSync(path.join(__dirname, '../quran')).filter(x => /^\d{3}\.json$/.test(x))) {
    const sura = JSON.parse(fs.readFileSync(path.join(__dirname, '../quran', file)));
    for (const ayah of sura.ayat) for (const lang of ['ru', 'kk', 'tr']) {
      S.lang = lang; const text = c.transcription(ayah.tr);
      assert.ok(text.trim(), file + ':' + ayah.n + ':' + lang);
      if (lang === 'tr') { assert.match(text, /[A-Za-z]/); assert.doesNotMatch(text, /\p{Script=Cyrillic}/u); }
      else assert.match(text, /\p{Script=Cyrillic}/u);
    }
  }
});
test('memorization transcription: a fresh memorization preference is enabled independently of reading', () => {
  const c = load(section('const blank =', 'let S = blank();') + '\nthis.defaults = blank;', {});
  const state = c.defaults(); state.view.tr = false;
  assert.equal(state.view.hifzTr, true); assert.equal(state.view.tr, false);
});

test('zikr: every daily, morning and evening card has no playback, and count/carousel keep working', async () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/zikr.json')));
  d.by = Object.fromEntries(d.items.map(x => [x.id, x]));
  const make = (...args) => { const el = h(...args); el.addEventListener = () => {}; return el; };
  let checked = 0;
  for (const tab of ['', 'morning', 'evening']) {
    const ids = tab ? d[tab] : d.items.map(x => x.id);
    for (const id of ids) {
      const st = { d: {}, t: {}, vib: false }, location = { hash: '#/zikr/c/' + id + (tab ? '?' + tab : '') }; let stops = 0;
      const c = load(section('const TS_AFTER =', 'function tsState(') + section('const ZK_TABS =', 'function zikrExitHref(') + section('async function zkCounter(', '/* ───── утренние/вечерние'), {
        ...ui, h: make, BASMALA: 'بسم الله', ayahMark: n => `(${n})`, S: { lang: 'ru' }, location, loadZD: async () => d, tsState: () => st, save() {},
        isFav: () => false, canHaptic: () => true, haptic() {}, today: () => '2026-11-12',
        backHead: () => make('header'), favBtn: () => make('button'), hadithQuote: x => x, fmtN: String,
        document: { addEventListener() {}, removeEventListener() {}, body: { dataset: { page: 'zikr' } } },
        replaceRouteHash: hash => { location.hash = hash; }, stopAudio: () => stops++, onRouteLeave() {}, routeDelay() {}, clearTimeout
      });
      const v = make('main'); await c.zkCounter(v, id);
      assert.equal(v.all().filter(x => x.className.includes('zk-say') || x.attrs['aria-label'] === 'Слушать' || x.textContent === 'Слушать').length, 0, tab + ':' + id);
      v.all().find(x => x.className === 'ts-count').onclick();
      const key = (tab === 'morning' ? 'm:' : tab === 'evening' ? 'e:' : '') + id;
      assert.equal(st.d[key], 1); assert.equal(st.t[key], 1);
      v.all().find(x => x.attrs['aria-label'] === 'Следующий зикр').onclick();
      const expected = ids[(ids.indexOf(id) + 1) % ids.length];
      assert.equal(location.hash, '#/zikr/c/' + expected + (tab ? '?' + tab : '')); assert.equal(stops, 1);
      checked++;
    }
  }
  assert.equal(checked, d.items.length + d.morning.length + d.evening.length);
});

// v132: общий свайп вниз для нижних окон
function swipeHarness({ scrolled = false, ok = true } = {}) {
  const el = (extra = {}) => { const fn = {}; return { style: {}, classList: { add() {}, remove() {} }, parentElement: null, scrollTop: 0, offsetHeight: 600, addEventListener: (t, f, o) => { fn[t] = { f, o }; }, fn, ...extra }; };
  const back = el(), card = el(), inner = el({ scrollTop: scrolled ? 40 : 0 });
  inner.parentElement = card; card.parentElement = back;
  const closed = [];
  const frames = []; const flush = () => frames.splice(0).forEach(f => f());
  const ctx = load(section('function sheetSwipe(', '// нижнее окно (на компьютере'), { getComputedStyle: () => ({ backgroundColor: 'rgba(10, 16, 14, 0.55)' }), setTimeout, clearTimeout, requestAnimationFrame: f => frames.push(f), cancelAnimationFrame: () => frames.splice(0) });
  ctx.sheetSwipe(back, card, now => closed.push(now), () => ok);
  let ts = 0, prevented = 0;
  const ev = (y, x = 100) => ({ touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }], target: inner, timeStamp: (ts += 16), cancelable: true, preventDefault: () => prevented++ });
  const drag = (ys, x) => { card.fn.touchstart.f(ev(ys[0], x)); ys.slice(1).forEach(y => card.fn.touchmove.f(ev(y, x))); card.fn.touchend.f(ev(ys.at(-1), x)); };
  return { back, card, closed, drag, flush, prevented: () => prevented, opts: card.fn.touchmove.o };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
test('sheets: the drag follows the finger with no transition and the browser scroll is held back', () => {
  const h = swipeHarness();
  assert.equal(h.opts.passive, false);
  h.card.fn.touchstart.f({ touches: [{ clientX: 100, clientY: 100 }], target: h.card, timeStamp: 1 });
  h.card.fn.touchmove.f({ touches: [{ clientX: 100, clientY: 120 }], target: h.card, timeStamp: 17, cancelable: true, preventDefault() {} });
  h.card.fn.touchmove.f({ touches: [{ clientX: 100, clientY: 170 }], target: h.card, timeStamp: 33, cancelable: true, preventDefault() {} });
  h.flush();
  assert.equal(h.card.style.transition, 'none'); assert.equal(h.card.style.maxHeight, '600px');
  assert.equal(h.card.style.translate, '0 50.0px');
  assert.match(h.back.style.backgroundColor, /^rgba\(10, 16, 14,0\.5\d\d\)$/);
  // палец у самого низа экрана: окно не уходит ниже своей высоты
  h.card.fn.touchmove.f({ touches: [{ clientX: 100, clientY: 1400 }], target: h.card, timeStamp: 49, cancelable: true, preventDefault() {} });
  h.flush(); assert.equal(h.card.style.translate, '0 600.0px'); assert.match(h.back.style.backgroundColor, /,0\.000\)$/);
});
test('sheets: a long pull closes the sheet from where it is, a short slow one eases it back, a quick flick closes', async () => {
  const a = swipeHarness(); a.drag([100, 120, 160, 220, 280, 330, 380]);
  assert.equal(a.card.style.translate, '0 640.0px'); assert.match(a.card.style.transition, /^translate \d+ms/);
  await sleep(340); assert.deepEqual(a.closed, [true]);
  const b = swipeHarness(); b.drag(Array.from({ length: 36 }, (_, i) => 100 + i * 2));
  await sleep(40); assert.equal(b.card.style.translate, '0 0'); await sleep(340); assert.equal(b.card.style.translate, ''); assert.deepEqual(b.closed, []);
  const c = swipeHarness(); c.drag([100, 120, 140, 160]); await sleep(340); assert.deepEqual(c.closed, [true]);
});
test('sheets: no drag when the content is scrolled, when the move is sideways or upward, or when the layout opts out', async () => {
  for (const [h, ys, x] of [[swipeHarness({ scrolled: true }), [100, 200, 400]], [swipeHarness(), [100, 90, 60, 20]], [swipeHarness({ ok: false }), [100, 200, 400]]]) {
    h.drag(ys, x); assert.equal(h.card.style.translate, undefined); await sleep(10); assert.deepEqual(h.closed, []);
  }
  const s = swipeHarness();
  s.card.fn.touchstart.f({ touches: [{ clientX: 100, clientY: 100 }], target: s.card, timeStamp: 1 });
  s.card.fn.touchmove.f({ touches: [{ clientX: 160, clientY: 108 }], target: s.card, timeStamp: 17, cancelable: true, preventDefault() { throw Error('sideways must scroll'); } });
  assert.equal(s.card.style.translate, undefined);
});
test('names: the card flips in two halves and ignores taps while turning, like zikr cards', () => {
  const src = section('async function pageNames(', '/* ───── исламский календарь');
  assert.match(src, /rotateY\(90deg\) scale\(\.97\)/); assert.match(src, /rotateY\(-90deg\) scale\(\.97\)/);
  assert.match(src, /flipLock = now \+ 660/); assert.match(src, /stopFlip\(\)/);
  assert.doesNotMatch(src, /dk-bg/, 'nothing static may stay behind the card while it turns');
});

test('names: a manual swipe follows the finger once per frame, throws the card out from where it is, and a cancelled gesture never turns the page', () => {
  const src = section('async function pageNames(', '/* ───── исламский календарь');
  assert.match(src, /requestAnimationFrame\(paint\)/); assert.match(src, /setPointerCapture/);
  assert.match(src, /pointercancel", end\(false\)/); assert.doesNotMatch(src, /pointerleave/);
  assert.match(src, /transform: pose\(x\)/); assert.doesNotMatch(src, /classList\.add\(d > 0 \? "in-r"/);
});

test('names: a swipe to the left opens the next name and the card leaves to the left, to the right the same card comes back from the left', () => {
  const src = section('async function pageNames(', '/* ───── исламский календарь');
  assert.match(src, /deal\(dx < 0 \? 1 : -1, dx < 0 \? dx : backX\)/); assert.match(src, /const FAR = \(\) => W\(\) \* -1\.3/);
  assert.match(src, /card\.animate\(\[\{ transform: pose\(x\), opacity: 1 \}, \{ opacity: 1, offset: 0\.78 \}, \{ transform: pose\(FAR\(\)\), opacity: 0 \}/, 'the card leaves to the left');
  assert.match(src, /over\.animate\(\[\{ transform: pose\(x\), opacity: seen\(x\) \}[^\]]*transform: pose\(0\), opacity: 1/, 'the previous card lands on top');
  assert.match(src, /d > 0 \? 0 : FAR\(\)/);
  assert.match(src, /"ArrowRight"\) go\(1\); else if \(e\.key === "ArrowLeft"\) go\(-1\)/);
  assert.match(src, /pointerType === "mouse"\) try \{ card\.setPointerCapture/, 'a fast mouse flick is not lost');
});
test('names: a stack shows under the card only while it is dragged or dealt, and the next card comes out of it', () => {
  const src = section('async function pageNames(', '/* ───── исламский календарь');
  assert.match(src, /stage\.append\(u2, u1, card, over\); fill\(\); hideStack\(\); hideOver\(\)/);
  assert.match(src, /setUnder\(\(N99_I \+ 1\) % 99\)/); assert.match(src, /setOver\(\(N99_I \+ 98\) % 99\)/);
  assert.match(src, /stack\(1, ms\)/); assert.match(src, /swap\(d\); hideStack\(\)/);
  assert.match(src, /stack\(0, 260\)/);
});
test('namaz texts: the list keeps every prayer text in order, splits the note from the name and never repeats it', () => {
  const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const d = read('data/namaz.json'), Z = read('data/zikr.json').items, fat = Z.find(x => x.id === 'fatiha'), ikh = Z.find(x => x.id === 'ikhlas'), suras = read('data/core.json').suras;
  for (const lang of ['ru', 'kk', 'tr']) {
    const c = load(section('const nrWords', '// круглая кнопка звука') + ';globalThis.steps = nrSteps;', { L: o => o[lang], LX: (ru, kk, tr) => ({ ru, kk, tr })[lang], suraBy: n => suras.find(s => s.n === n) });
    const steps = c.steps(d, fat, ikh);
    assert.equal(steps.length, 10); assert.equal(steps[4].st.suras.length, 11);
    assert.deepEqual(steps.flatMap(x => x.items.map(t => t.id)), d.steps.flatMap(s => s.items));
    assert.deepEqual(steps.map(x => x.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const x of steps) { assert.ok(x.name && x.ar); assert.notEqual(x.sub, x.name); assert.doesNotMatch(x.name, /[()]/);
      assert.ok((x.st.sura ? fat.arl[1] : x.st.suras ? ikh.arl[0] : x.items[0].ar).startsWith(x.ar)); }
  }
  assert.equal(fat.arl.length, 7);
  // такбир при каждом переходе в двух суджудах: вниз, сесть, снова вниз, подняться
  const s = d.steps.find(x => x.items.includes('sujud')).d;
  for (const [l, w] of [['ru', 'Аллаху акбар'], ['kk', 'Аллаһу әкбар'], ['tr', 'Allâhu ekber']]) {
    const rows = s[l].split('\n'); assert.equal(rows.length, 4); for (const r of rows) assert.ok(r.startsWith(`- **«${w}»**`), r);
  }
});
test('five prayers: rows, order and daily totals come from the data in every language', () => {
  const root = path.join(__dirname, '..'), d = JSON.parse(fs.readFileSync(path.join(root, 'data/namaz.json'), 'utf8'));
  for (const lang of ['ru', 'kk', 'tr']) {
    const c = load(section('const nrName', 'function nrSteps') + section('function npRows', 'function npExplain') + ';globalThis.rows = npRows;', { L: o => o[lang] });
    const x = JSON.parse(JSON.stringify(c.rows(d)));
    assert.deepEqual(x.rows.map(r => r.all), [4, 10, 4, 5, 9]);
    assert.deepEqual(x.rows.map(r => r.r), d.prayers.map(p => p.r));
    assert.deepEqual([x.sum, x.all], [{ f: 17, s: 12, w: 3 }, 32]);
    for (const r of x.rows) { assert.ok(r.name); assert.doesNotMatch(r.name + r.sub, /[()]/); }
  }
  const set = /const NP_SET = "([^"]+)"/.exec(source)[1];
  for (const n of ['fadzhr', 'zuhr', 'asr', 'magrib', 'isha']) assert.ok(fs.existsSync(path.join(root, `img/namaz/${set}${n}.webp`)), n);
});
test('sheets: a link drops the sheet mark before it replaces the entry, and opening never focuses the close button', () => {
  const calls = [], link = { getAttribute: () => '#/namaz/witr' }; let onClick;
  // Safari: location.replace сохраняет прежнее history.state
  const history = { state: { knSheet: 1, iqraNav: { hash: '#/namaz/prayers' } }, replaceState(s) { this.state = s; calls.push('state'); } };
  load('let knShut = () => {};' + section('document.addEventListener("click", e => { const a = knShut', '\n'), {
    document: { addEventListener: (_, f) => { onClick = f; } }, history, location: { replace: h => calls.push(h) } });
  onClick({ button: 0, target: { closest: () => link }, preventDefault() {} });
  assert.deepEqual(calls, ['state', '#/namaz/witr']); assert.equal(history.state, null);
  const open = section('function openSheet(', '/* ═════════════ аккаунт');
  assert.match(open, /focusSheet\(card\)/); assert.doesNotMatch(open, /\bx\.focus\(/);
  assert.doesNotMatch(source, /\.as-x"\)\.focus/);
});
test('huge monitors: page scaling turns screen points into page points, and stays off everywhere else', () => {
  const el = { getBoundingClientRect: () => ({ left: 200, top: 100, right: 400, bottom: 300, width: 200, height: 200 }) };
  const at = (z, bodyRect) => load(section('const uiZ =', 'const h = (') + ';globalThis.out = rectOf(el);', { el, Math, getComputedStyle: () => ({ getPropertyValue: () => z }),
    document: { documentElement: {}, body: { offsetWidth: 1920, getBoundingClientRect: () => ({ width: bodyRect }) } } }).out;
  assert.equal(at('', 1920).left, 200);
  assert.equal(at('2', 3840).left, 100); assert.equal(at('2', 3840).bottom, 150); // Chrome, Firefox, новый Safari
  assert.equal(at('2', 1920).left, 200); // старый Safari сам отдаёт точки страницы
  const css = fs.readFileSync(path.join(__dirname, '..', 'app.css'), 'utf8');
  for (const m of css.matchAll(/@media ([^{]*)\{:root\{--z:([\d.]+)/g)) assert.match(m[1], /min-width:(2[4-9]|[3-9]\d)\d\dpx/);
  assert.equal([...css.matchAll(/:root\{--z:([\d.]+)/g)].length, 6);
});
test('release: one version number everywhere, and the service worker never keeps code of another version', async () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sw = read('sw.js'), v = /iqra-v(\d+)/.exec(sw)[1];
  for (const f of ['index.html', 'sw.js']) for (const name of ['app.js', 'app.css']) assert.ok(read(f).includes(`${name}?v=${v}"`), `${f}: ${name}`);
  for (const f of ['app.js', 'app.css']) assert.ok(read(f).slice(0, 200).includes(`iqra-build:${v} `), `пометка iqra-build в ${f}`);
  const line = sw.split('\n').find(l => l.startsWith('const rightCode'));
  const c = load(line + ';globalThis.right = rightCode;', { URL, location: { href: 'https://site/quran/sw.js' } });
  const res = text => ({ clone: () => ({ text: async () => text }) });
  assert.equal(await c.right('app.js?v=168', res('/* iqra-build:168 · x */')), true);
  assert.equal(await c.right('app.js?v=168', res('/* iqra-build:167 · x */')), false);
  assert.equal(await c.right('app.js?v=16', res('/* iqra-build:168 · x */')), false);
});
test('skeleton: it paints before the stylesheet, its script is allowed by the CSP, stays silent and is replaced by a message on failure', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(inline.length, 1);
  const hash = 'sha256-' + require('node:crypto').createHash('sha256').update(inline[0]).digest('base64');
  assert.ok(html.includes(`'${hash}'`), 'отпечаток встроенного скрипта в Content-Security-Policy: ' + hash);
  assert.ok(html.indexOf('id="sk"') < html.indexOf('rel="stylesheet"'), 'app.css стоит после скелета и не держит экран пустым');
  assert.ok(/<div id="sk" class="sk" aria-hidden="true">/.test(html));
  assert.ok(!/[\u0600-\u06FF]/.test(html), 'в заготовках нет арабского текста');
  // app.css лежит в body: очистка страницы не должна его убирать
  assert.ok(/nodeName !== "LINK"/.test(section('function shell()', 'const langSeg')));
  const run = (hash, state = {}) => { const data = {}, on = {}, el = () => ({ style: { setProperty() {} }, setAttribute(k, v) { this[k] = v; }, append(...x) { (this.kids ||= []).push(...x); }, remove() {} }), body = el();
    const c = load(inline[0], { document: { documentElement: { dataset: data, style: { setProperty(k, v) { data[k] = v; } }, classList: { add(x) { data.cls = x; } } }, body, createElement: el, getElementById: () => ({}), querySelector: () => ({}) },
      window: {}, localStorage: { getItem: k => JSON.stringify(k === 'iqra.sk' ? [390, 'ru', 207] : state) }, location: { hash, search: '' }, navigator: { languages: ['tr-TR'] }, matchMedia: () => ({ matches: false }), performance, URLSearchParams, Intl, innerWidth: 390,
      setTimeout: () => 0, clearTimeout() {}, addEventListener: (k, f) => { on[k] = f; } });
    return { data, on, body, api: c.window.IQ_SK }; };
  const view = (hash, state) => { const { data } = run(hash, state); return data.sk + ' ' + data.skf; };
  assert.equal(view(''), 'home n0'); assert.equal(view('#/sura/2'), 'sura n2 b1'); assert.equal(view('#/sura/36', { last: { s: 36, a: 12 } }), 'sura n2 b1 r');
  assert.equal(view('#/sura/9'), 'sura n2 b1 nb'); assert.equal(view('#/listen'), 'koran n2'); assert.equal(view('#/names'), 'names n9 b2'); assert.equal(view('#/namaz/times'), 'page n3 b2'); assert.equal(view('#/course#m1'), 'page n1');
  const a = run('', { lang: 'ru', theme: 'dark' }); assert.equal(a.data.theme, 'dark'); assert.equal(a.data['--hh'], '207px');
  a.on.error({ target: { nodeName: 'IMG' } }); assert.equal(a.data.cls, undefined);
  a.on.error({ target: { nodeName: 'SCRIPT' } }); assert.equal(a.data.cls, 'sk-bad'); assert.equal(a.body.kids[0].role, 'alert'); assert.match(a.body.kids[0].textContent, /Не удалось загрузить сайт/);
});

test('certificate: the number is digits only, never changes and differs between people', () => {
  const make = days => load(section('function certNumber(', 'function certData('), { S: { days } }).certNumber;
  const a = make({ '2026-12-01': 40, '2026-12-05': 25, '2026-12-06': 90 });
  assert.match(a(2, '2026-12-06'), /^2026-[1-9]\d{5}$/);
  assert.equal(a(2, '2026-12-06'), make({ '2026-12-07': 10, '2026-12-06': 130, '2026-12-05': 25, '2026-12-01': 40 })(2, '2026-12-06'), 'later days and key order do not matter');
  assert.notEqual(a(2, '2026-12-06'), a(1, '2026-12-06'));
  const seen = new Set(); for (let i = 1; i <= 300; i++) seen.add(make({ '2026-12-05': i })(1, '2026-12-06'));
  assert.ok(seen.size >= 298);
  assert.equal(/c-site|github/.test(section('/* ═════════════ сертификат: за модуль', 'const BACKUP_FORMAT')), false);
});

test('accounts: no sign-in, no Firebase or reCAPTCHA loading, old name is carried over', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), app = read('app.js');
  for (const re of [/gstatic/, /recaptcha/i, /openAuth|initAuth|signInWith|AUTH\./, /Войти"|"Кіру"|"Giriş"/]) assert.equal(re.test(app), false, String(re));
  const csp = /Content-Security-Policy" content="([^"]+)/.exec(read('index.html'))[1];
  assert.equal(/google|gstatic|recaptcha|firebase/.test(csp), false); assert.match(csp, /frame-src 'none'/);
  const h = load(section('function profileInitial(', '// вход убран'), { S: { lang: 'ru' }, cleanName: x => String(x || '').replace(/\s+/g, ' ').trim() });
  assert.equal(h.nameInitials(' Амина  Каримова '), 'АК');
});

test('certificate: every language has its sheet and nothing refers to a missing picture', () => {
  for (const l of ['ru', 'kk', 'tr']) assert.ok(fs.statSync(path.join(__dirname, `../img/ui/sertifikat-${l}.webp`)).size < 130000);
  assert.equal(/sertifikat-(ugol|pechat)/.test(source + fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8')), false);
});
test('layout: no page holds an empty screen above the footer once its content is ready', () => {
  const css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8'), last = [...css.matchAll(/(?:^|\n)main\{min-height:([^;}]+)/g)].pop();
  assert.equal(last[1], '0');
  assert.ok(css.lastIndexOf('main:has(.sk-rows') > last.index, 'запас высоты остаётся только у заготовок');
});
test('places: all 39 districts of Istanbul are offered, 18 with their own Diyanet row and 21 on the common one', () => {
  const h = load(section('const IST_ID =', 'let CITY_SHEET_CLOSE') + ';this.o = { IST_ILCE, istCity, istBy, placeKey, cityT };', { S: { lang: 'tr' }, L: o => o.tr }).o;
  assert.equal(h.IST_ILCE.length, 39); assert.equal(new Set(h.IST_ILCE.map(x => x[2])).size, 39);
  const own = h.IST_ILCE.filter(x => x[5]); assert.equal(own.length, 18); assert.equal(new Set(own.map(x => x[5])).size, 18);
  assert.equal(h.istCity(h.istBy('Kadıköy')).id, '9541'); assert.equal(h.istCity(h.istBy('PENDİK')).id, '9545');
  for (const x of h.IST_ILCE) { assert.ok(x[3] > 40.7 && x[3] < 41.4 && x[4] > 28.1 && x[4] < 29.8, x[2]); }
  for (const q of ['Кадыкёй', 'Қадыкөй', 'kadikoy', 'KADIKÖY']) assert.equal(h.placeKey(q), h.placeKey('Kadıköy'), q);
  for (const q of ['Шымкент', 'Чимкент', 'Çimkent', 'Shymkent']) assert.equal(h.placeKey(q), 'simkent', q);
  assert.equal(h.cityT({ src: 'dy', title: 'Arnavutkoy' }), 'Arnavutköy', 'раньше выбранный район показывается правильно');
  assert.equal(h.cityT({ src: 'dumk', title: 'Алматы' }), 'Алматы');
});
test('toasts: a message leaves upwards past the edge, the ones below take its place, reduced motion only fades', () => {
  const run = calm => {
    const log = [], el = (name, top) => ({ name, dataset: {}, isConnected: true, style: {}, getBoundingClientRect: () => ({ top, bottom: top + 49, left: 20, width: 200 }), remove() { this.gone = true; },
      animate(frames, opt) { log.push([name, frames, opt]); return { finished: Promise.resolve() }; } });
    const a = el('a', 68), b = el('b', 125);
    b.getBoundingClientRect = (() => { let n = 0; return () => ({ top: n++ ? 68 : 125 }); })();
    const h = load(section('function toastGo(', '/* ═════════════ оболочка'), { toasts: { children: [a, b] }, matchMedia: () => ({ matches: calm }), document: { body: { append() {} } } });
    h.toastGo(a); h.toastGo(a); return log;
  };
  const [first, second, more] = run(false);
  assert.equal(more, undefined, 'второй вызов ничего не делает');
  assert.match(JSON.stringify(first[1]), /translateY\(-141px\)/); assert.equal(second[0], 'b'); assert.match(JSON.stringify(second[1]), /translateY\(57px\)/);
  const calm = run(true); assert.equal(calm.length, 1); assert.equal(/translate/.test(JSON.stringify(calm)), false);
});
test('places: every city of Kazakhstan and Russia is offered and found in three languages, by an old name and with a typo', async () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/places.json'), 'utf8'));
  const h = load(section('const IST_ID =', 'let CITY_SHEET_CLOSE') + ';this.o = { placesLoad, placeFind, placeKey, placeCity, placeNearRu, cityLat };', { S: { lang: 'ru' }, L: o => o.ru, fetchJSON: async () => d }).o;
  const P = await h.placesLoad();
  assert.equal(P.kz.length, 90); assert.equal(P.ru.length, 1100); assert.equal(P.tr.length, 81); assert.equal(new Set(P.kz.map(r => r.x[0])).size, 90);
  for (const r of [...P.kz, ...P.ru, ...P.tr, ...P.il.filter(r => r.tr !== r.prov.tr)]) for (const l of ['kk', 'ru', 'tr']) {
    const n = r[l]; assert.ok(n, JSON.stringify(r.x)); assert.equal(/[а-яё]/i.test(n), l !== 'tr', `${l}: ${n}`);
    assert.ok(h.placeFind(r.k === 'kz' ? P.kz : r.k === 'ru' ? P.ru : r.k === 'il' ? P.dist : P.tr, n).some(x => x[l] === n), `«${n}» не находится`);
  }
  // Турция: 973 района = 39 стамбульских в app.js и 934 здесь; плюс центры 29 провинций, поделённых на районы
  assert.equal(P.il.length, 963); assert.equal(P.dist.length, 883); assert.equal(new Set(P.il.map(r => r.prov.x[0])).size, 80);
  for (const r of P.il) { assert.ok(r.x[4] > 35.8 && r.x[4] < 42.2 && r.x[5] > 25.6 && r.x[5] < 44.9 && r.x[6] > 9000, r.tr); }
  const alanya = h.placeCity(P.dist.find(r => r.tr === 'Alanya')); assert.equal(alanya.id, '9224'); assert.equal(alanya.sub, 'Antalya'); assert.equal(alanya.src, 'dy');
  for (const q of ['Аланья', 'Алания', 'alanya', 'Аланя']) assert.equal(h.placeFind([...P.tr, ...P.dist], q)[0].tr, 'Alanya', q);
  assert.equal(h.placeCity(P.dist.find(r => r.tr === 'Çankaya')).id, '9206', 'район Анкары без своего расписания — по расписанию Анкары');
  const top = (k, q) => h.placeFind(P[k], q)[0]?.ru;
  for (const [q, n] of Object.entries({ 'талдыкорган': 'Талдыкорган', 'Нур-Султан': 'Астана', 'капчагай': 'Конаев', 'Семипалатинск': 'Семей', 'Çimkent': 'Шымкент', 'Щымкент': 'Шымкент', 'Кокчетав': 'Кокшетау', 'усть каменогорск': 'Усть-Каменогорск' })) assert.equal(top('kz', q), n, q);
  for (const [q, n] of Object.entries({ 'Ленинград': 'Санкт-Петербург', 'Kazan': 'Казань', 'Moskova': 'Москва', 'екатеренбург': 'Екатеринбург', 'ростов на дону': 'Ростов-на-Дону', 'челны': 'Набережные Челны', 'щелково': 'Щёлково', 'мохачкала': 'Махачкала' })) assert.equal(top('ru', q), n, q);
  // Казахстан — точные координаты ДУМК (6 знаков), Россия — свой часовой пояс
  for (const r of P.kz) assert.match(r.x[4] + ' ' + r.x[5], /^\d\d\.\d{6} \d\d\.\d{6}$/, r.ru);
  for (const r of P.ru) assert.ok(r.x[1] > 41 && r.x[1] < 72 && r.x[3] >= 2 && r.x[3] <= 12, r.ru);
  assert.equal(h.placeCity(P.kz[0]).src, 'dumk'); assert.equal(h.placeCity(P.ru.find(r => r.ru === 'Омск')).tzName, 'Etc/GMT-6');
  assert.equal((await h.placeNearRu(54.98, 73.36)).ru, 'Омск'); assert.equal(await h.placeNearRu(54.87, 69.15), null, 'Петропавловск остаётся в Казахстане');
});
test('places: the picker shows no ready-made list before anything is typed', () => {
  const s = section('function cityPicker(', 'function hijriStr(');
  assert.match(s, /if \(!q\) \{ rest = \[\]; res\.replaceChildren\(\)/); assert.equal(/Крупные города/.test(s), false);
});
test('toasts: the same message is prolonged instead of piling up', () => {
  const s = section('function toast(', 'function toastGo('); assert.match(s, /lastElementChild\.textContent === String\(msg\)/);
  const css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8'); assert.match(css, /\.toasts\{[^}]*grid-template-columns:minmax\(0,max-content\)/, 'длинное сообщение переносится, а не уходит за край телефона');
});

// ── Коран: пробелы между словами и номера записей слов ──
const QURAN = Array.from({ length: 114 }, (_, i) => JSON.parse(fs.readFileSync(path.join(__dirname, `../quran/${String(i + 1).padStart(3, '0')}.json`))).ayat);
const ayText = ay => ay.sp.map(x => x[0]).join('');
const ayWordsOf = (s, a) => ayText(QURAN[s - 1][a - 1]).split(' ').filter(Boolean);
test('Коран: слова не слиплись, букв никто не менял, у каждого слова есть турецкий перевод', () => {
  const crypto = require('node:crypto'); let all = '', words = 0;
  QURAN.forEach((ayat, i) => {
    const wbw = JSON.parse(fs.readFileSync(path.join(__dirname, `../data/wbw/${String(i + 1).padStart(3, '0')}.json`)));
    ayat.forEach((ay, k) => {
      const t = ayText(ay); all += t.replace(/ /g, '') + '\n';
      assert.doesNotMatch(t, /\u08F0(?=[\u0621-\u064A])(?![\u0627\u0649])| {2}|^ | $/u, `${i + 1}:${ay.n}`);
      const n = t.split(' ').length; words += n; assert.equal(wbw[k].length, n, `${i + 1}:${ay.n} перевод слов`);
    });
  });
  assert.equal(words, 77430);
  // отпечаток текста без пробелов: сверен с изданиями KFGQPC и quranenc.com 28.12.2026
  assert.equal(crypto.createHash('sha256').update(all).digest('hex'), '6928ec858718dd8510d2fc4352bb0e7524e12db46bd23ab57333c785a4539149');
});
test('Коран: звук слова — номер записи учитывает ۞ и знаки паузы, как в API quran.com', () => {
  const c = load(section('const WORD_RUB', '\n/* конец номеров слов */') + ';globalThis.no = wordNo; globalThis.url = wordURL; globalThis.LOC = WORD_LOC;', { pad3: n => String(n).padStart(3, '0') });
  // аят: [сколько слов, пропущенные номера] — списано с api.quran.com
  const API = { '2:2': [7, 5, 7], '2:22': [23, 18], '2:26': [39, 1, 13, 22, 32, 39], '2:25': [34, 13, 20, 27, 31, 36], '2:81': [13, 11], '2:112': [17], '2:138': [10, 3, 9], '34:33': [34, 18, 30], '60:1': [48, 21, 34, 44], '73:20': [78, 1, 17, 22, 29, 35, 41, 50, 56, 61, 70, 83, 86], '7:54': [32, 25, 30],
    '2:255': [50, 8, 14, 22, 30, 37, 46, 51, 55], '4:11': [71, 5, 10, 20, 26, 38, 48, 55, 63, 72, 76], '5:41': [67, 1, 18, 22, 30, 36, 46, 57, 66, 71],
    '2:282': [128, 11, 16, 25, 38, 56, 61, 78, 85, 95, 105, 118, 122, 128, 134, 137, 140], '7:69': [27, 11, 24], '7:206': [11], '9:36': [36, 19, 23, 28, 35], '17:1': [21, 18], '18:1': [11], '18:49': [27, 20, 25], '22:18': [37, 22, 27, 35],
    '24:35': [48, 1, 6, 12, 16, 37, 41, 47, 52], '41:47': [28, 1, 6, 21], '44:33': [7], '48:29': [54, 4, 12, 21, 28, 33, 50], '67:1': [9], '72:16': [7], '75:27': [3, 3], '83:14': [8, 2, 4], '98:8': [21, 13, 19], '100:9': [7, 1] };
  for (const [k, [n, ...skip]] of Object.entries(API)) {
    const [s, a] = k.split(':').map(Number), w = ayWordsOf(s, a), want = []; for (let x = 1; want.length < n; x++) if (!skip.includes(x)) want.push(x);
    assert.equal(w.length, n, k + ' слов'); assert.deepEqual(w.map((_, i) => c.no(s, a, i + 1, w)), want, k);
  }
  const nums = (s, a) => { const w = ayWordsOf(s, a); return w.map((_, i) => c.no(s, a, i + 1, w)).join(); };
  assert.equal(nums(2, 181), '1,2,3,3,4,5,6,7,8,9,11,12,13,14'); assert.equal(nums(8, 6), '1,2,3,4,4,5,6,7,8,9,10,11'); assert.equal(nums(37, 130), '1,2,3,3');
  assert.equal(nums(13, 37), '1,2,3,4,6,7,8,9,9,10,11,12,13,14,15,16,17,18,19,20');
  assert.equal(nums(15, 7), '1,3,4,5,6,7,8'); assert.equal(nums(27, 20), '1,2,3,4,6,7,8,9,10,11,12'); assert.equal(nums(36, 22), '1,3,4,5,6,7,8');
  // слова уроков: таблица совпадает с расчётом по тексту
  const locs = new Set(); const walk = o => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) if ((k === 'loc' || k === 'listen') && typeof v === 'string' && v.split(':').length === 3) locs.add(v); else walk(v); };
  for (const f of fs.readdirSync(path.join(__dirname, '../data')).filter(f => f.endsWith('.json'))) walk(JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f))));
  assert.ok(locs.size > 300);
  for (const l of locs) { const [s, a, n] = l.split(':').map(Number), w = ayWordsOf(s, a); assert.ok(w[n - 1], l); assert.equal(c.url(l), c.url(l, w), l); }
});

test('Коран: транскрипция слово в слово и без старых ошибок', () => {
  const bad = /аль-лаз|ал-лаз|аль-ла̄[hһ][иуа]|ас̇-с̇алауа̄та|закауа̄|[̣]айауа̄т|(аль|әл|бил|уал)-хир[аӣиу]|^уула̄|(?:^| )(убну|усму|уттакӯ)(?= |$)/u;
  const letters = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);
  QURAN.forEach((ayat, i) => ayat.forEach(ay => { for (const l of ['ru', 'kk']) {
    assert.doesNotMatch(ay.tr[l], bad, `${i + 1}:${ay.n} ${l}`);
    if (l === 'ru') assert.doesNotMatch(ay.tr[l], /[ғқһәөұүңі]/u, `${i + 1}:${ay.n}: казахская буква в русской транскрипции`);
    if ((ay.n <= 2 && letters.has(i + 1)) || /Бисм|бисмилл/.test(ay.tr[l])) continue;
    assert.equal(ay.tr[l].split(' ').length, ayText(ay).split(' ').length, `${i + 1}:${ay.n} ${l}: число слов`);
  } }));
});

test('backup: звёзды, викторина, имя и город переносятся; старые файлы открываются и ничего лишнего не стирают', () => {
  const ctx = backupHarness(), live = backupFixture(), file = plain(ctx.makeProgressBackup(live));
  const empty = ctx.restoreProgressBackup({ setItem() {} }, { xp: 0, lessons: {} }, ctx.parseProgressBackup(JSON.stringify(file)).progress);
  for (const k of ['stars', 'qz', 'certName', 'city']) assert.deepEqual(plain(empty[k]), plain(live[k]), k);
  const old = plain(file); for (const k of ['stars', 'qz', 'certName', 'city']) delete old.progress[k];
  const kept = ctx.restoreProgressBackup({ setItem() {} }, live, ctx.parseProgressBackup(JSON.stringify(old)).progress);
  for (const k of ['stars', 'qz', 'certName', 'city']) assert.deepEqual(plain(kept[k]), plain(live[k]), 'старый файл: ' + k);
  assert.equal(ctx.makeProgressBackup({ ...live, city: { id: 'x', title: '<b>', src: 'dy' } }).progress.city, undefined);
  for (const mutate of [x => x.progress.stars = { 1: 4 }, x => x.progress.city.title = '<img>', x => x.progress.city.src = 'http', x => x.progress.certName = 5, x => x.progress.qz.d = { bad: 1 }]) {
    const bad = plain(file); mutate(bad); assert.throws(() => ctx.parseProgressBackup(JSON.stringify(bad)));
  }
});

test('сура: аяты собираются порциями, но нужный аят всегда готов до перехода и воспроизведения', () => {
  const s = section('async function pageSura(', '\n/* ═════════════ «Коран»');
  assert.match(s, /const jumpTo = ayah => \{\s*need\(ayah \+ 8\)/); assert.match(s, /need\(ayah \+ 1\); mark\(ayah\); light\(idx\)/);
  assert.match(s, /if \(cards\.length < s\.c\) buildRest\(\)/); assert.match(s, /setTimeout\(r, 60\)/, 'в скрытой вкладке сборка не зависает');
});
test('викторина: «1 день подряд», повторение: «3–5 минут»', () => {
  assert.match(source, /h\("span", \{\}, streakLabel\(qzStreak\(\)\)\)/); assert.match(source, /"3–5 минут" : "1–2 минуты"/);
});

test('99 имён: карточка, список и «Имя дня» набраны шрифтом с прижатыми огласовками', () => {
  const css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8');
  assert.match(css, /\.dk-a,\.n99-a,\.n99-ar\{font-family:"Iqra Naskh"/); assert.match(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), /iqra-naskh\.woff2/);
});

test('старый iPhone: нет записи, на которой Safari до 16.4 не открывает весь сайт, и есть замена Object.hasOwn', () => {
  assert.doesNotMatch(source, /\(\?<[=!]/); assert.match(source, /if \(!Object\.hasOwn\) Object\.hasOwn = /);
});
test('намаз: у такбира, таъаввуза и амина есть живая запись', () => {
  const t = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/namaz.json'))).texts;
  assert.equal(t.takbir.hm, 241); assert.match(t.amin.url, /^https:\/\/.+\.mp3$/); assert.ok(!t.taawwuz.url && !t.taawwuz.hm);
  assert.match(source, /const txtURL = t =>/); assert.equal((source.match(/txtURL\(t\)/g) || []).length, 2);
});
test('время до намаза: ровный час без «0 мин»', () => {
  const c = load('const LX = (r, k, t) => S.lang === "ru" ? r : S.lang === "tr" ? t : k;\n' + source.match(/const fmtLeft = .*/)[0] + '\nthis.fmtLeft = fmtLeft;', { S: { lang: 'ru' } });
  assert.equal(c.fmtLeft(60), 'через 1 ч'); assert.equal(c.fmtLeft(65), 'через 1 ч 5 мин'); assert.equal(c.fmtLeft(5), 'через 5 мин');
  c.S.lang = 'kk'; assert.equal(c.fmtLeft(120), '2 сағ қалды'); c.S.lang = 'tr'; assert.equal(c.fmtLeft(120), '2 sa sonra');
});
test('уроки: служебные скобки ⟦⟧ убираются и в заголовках, и в сравнении буквы', () => {
  assert.match(source, /html: mdInline\(Lt\.cmp\)/); assert.match(source, /mdInline\(sc\.title \|\| L\(les\.title\)\)/); assert.doesNotMatch(source, /esc\(label \|\| LX/);
});
test('список зикров: начало по-арабски взято из самого текста и не обрывается на «нет» или предлоге', () => {
  const c = load(section('const zkStart = ', 'let ZK_SCROLL = 0,') + '\nthis.zkStart = zkStart;', {});
  const { items } = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/zikr.json')));
  for (const x of items) {
    const r = c.zkStart(x.ar), cut = r.endsWith(' …'), body = r.replace(' …', '');
    assert.ok(x.ar.replace(/[،؛.:]/g, '').replace(/\s+/g, ' ').startsWith(body), x.id);
    if (cut) assert.doesNotMatch(normalizedArabic(body.split(' ').pop()), /^(لا|اله|الا|ما|في|على|من)$/, x.id);
  }
  assert.equal(c.zkStart(items.find(x => x.id === 'tawhid').ar), items.find(x => x.id === 'tawhid').ar);
});
test('список зикров: счёт и избранное читаются из прежних записей, звёздочка осталась в счётчике', () => {
  assert.match(source, /n = st\.d\[key\] \|\| 0, g = zkGoal\(d, tab, x\)/); assert.match(source, /fav\.append\(favBtn\(x\.id\)\)/);
});
test('картинки омовения и намаза: у каждой светлой есть пара без фона для тёмной темы', () => {
  for (const d of ['wudu', 'namaz']) {
    const dir = path.join(__dirname, '../img', d), dark = fs.readdirSync(path.join(dir, 'dark')).sort();
    const light = fs.readdirSync(dir).filter(f => f.endsWith('.webp') && (d === 'wudu' || /^[mf]-/.test(f))).sort();
    assert.deepEqual(dark, light, d);
  }
  assert.match(source, /isDark\(\) \? f\.replace\(\/\[\^\/\]\+\$\/, "dark\/\$&"\) : f/);
});
test('таъаввуз звучит голосом того же чтеца, что и басмала', () => {
  const c = load(section('const TAAWWUZ = ', '// запись к тексту:') + '\nthis.f = taawwuzURL;', { S: { reciter: 'Husary_Muallim_128kbps' } });
  const u = r => `https://everyayah.com/data/${r}/audhubillah.mp3`;
  assert.equal(c.f(), u('Husary_128kbps'));
  for (const r of ['Husary_128kbps', 'Alafasy_128kbps', 'Ghamadi_40kbps', 'Saood_ash-Shuraym_128kbps']) assert.equal(c.f(r), u(r));
  assert.equal(c.f('Abdul_Basit_Murattal_192kbps'), u('Husary_128kbps'));
});

test('kazakh: the ending of a number follows how it is read', () => {
  const c = load(section('const KK_NUM =', 'const LX =') + '\nthis.kkN = kkN;', {});
  assert.deepEqual([20, 25, 30, 40, 15, 10, 114].map(n => c.kkN(n, 0)), ['20-дан', '25-тен', '30-дан', '40-тан', '15-тен', '10-нан', '114-тен']);
  assert.deepEqual([[2, 2], [6, 2], [9, 2], [21, 1], [0, 2]].map(([n, k]) => c.kkN(n, k)), ['2-сі', '6-сы', '9-ы', '21-дің', '0-і']);
  assert.doesNotMatch(source, /\}-(нан|тен|нің|і)[ `]/);
});

test('sheets: only html is locked, so the sticky header stays while a sheet is open', () => {
  const css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8');
  assert.match(css, /html\.sheet-open,html:has\(body\.zk-modal-open\)\{overflow:hidden\}/);
  assert.doesNotMatch(css, /html\.sheet-open body\{overflow/);
});

test('quran text: the verse of the day is the same as in the sura, spaces included, and no words are glued after tanwin or ta marbuta', () => {
  const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), aod = read('data/aod.json');
  for (const [key, text] of Object.entries(aod)) { const [s, a] = key.split(':').map(Number);
    assert.equal(text, read(`quran/${String(s).padStart(3, '0')}.json`).ayat[a - 1].sp.map(x => x[0]).join(''), key); }
  const glued = /[\u064b-\u064d\u08f0-\u08f2][\u0651\u06d6-\u06ed]*[\u0621-\u0626\u0628-\u063a\u0641-\u0648\u064a\u0671]|\u0629[\u064b-\u065f\u0670\u06d6-\u06ed\u08f0-\u08f2]*[\u0621-\u063a\u0641-\u064a\u0671]/;
  const files = [...fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json')).map(f => 'data/' + f), ...fs.readdirSync(path.join(root, 'quran')).filter(f => f.endsWith('.json')).map(f => 'quran/' + f)];
  const walk = (o, f) => { if (typeof o === 'string') assert.doesNotMatch(o, glued, f); else if (Array.isArray(o)) { if (o.length && o.every(x => Array.isArray(x) && typeof x[0] === 'string' && x.length < 3)) assert.doesNotMatch(o.map(x => x[0]).join(''), glued, f); o.forEach(x => walk(x, f)); } else if (o) Object.values(o).forEach(x => walk(x, f)); };
  files.forEach(f => walk(read(f), f));
});

test('v237: прогресс из другой вкладки забирается на месте, ссылки на разделы сохраняются', () => {
  const c = load(section('const isMap =', 'function takeSaved') + '\nthis.takeIn = takeIn; this.setS = x => { S = x; };', { S: {} });
  const S = { hifz: { 112: { 1: true, 2: true }, 36: { 1: true } }, bm: { '2:255': 1, '94:5': 2 }, xp: 5, gone: 1 };
  c.setS(S); const h112 = S.hifz[112], h36 = S.hifz[36];
  c.takeIn(S, { hifz: { 112: { 2: true, 3: true } }, bm: { '2:255': 1 }, xp: 9 });
  assert.equal(S.hifz[112], h112); assert.deepEqual(JSON.parse(JSON.stringify(h112)), { 2: true, 3: true });
  assert.equal(S.hifz[36], h36); assert.deepEqual(Object.keys(h36), []);
  assert.deepEqual(Object.keys(S.bm), ['2:255']); assert.equal(S.xp, 9); assert.equal('gone' in S, false);
});
test('v237: урок без сети не запоминается пустым', async () => {
  let n = 0; const c = load('const LESSONS = {};\n' + section('async function loadModule', 'const letterBy') + '\nthis.loadModule = loadModule;', { fetchJSON: () => n++ ? Promise.resolve([{ n: 1 }]) : Promise.reject(new Error('offline')) });
  await assert.rejects(Promise.resolve(c.loadModule(1))); assert.equal((await c.loadModule(1)).length, 1);
});
test('v237: поиск суры понимает турецкую ı', () => {
  const src = source.match(/const norm = x =>[^\n]*/)[0]; const c = load(src + '\nthis.norm = norm;', {});
  assert.equal(c.norm('Kıyâme').includes(c.norm('kiyame')), true);
});

test('v238: долгота в имени Аллаха выделена во всех аятах одинаково, похожие слова не тронуты', () => {
  const strip = t => t.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u08d3-\u08ff]/g, ''); let n = 0;
  for (const f of fs.readdirSync(path.join(__dirname, '../quran')).filter(x => /^\d{3}\.json$/.test(x))) for (const a of JSON.parse(fs.readFileSync(path.join(__dirname, '../quran', f))).ayat) {
    const words = a.sp.map(x => x[0]).join('').split(/\s+/).filter(w => /^.{0,4}?لله(م)?$/u.test(strip(w)) && /لَّه|لَّه/.test(w)).length, marks = a.sp.filter(x => x[0] === 'لَّ' && x[1] === 'madd2').length;
    assert.equal(marks, words, f + ':' + a.n); n += marks; if (marks) assert.ok(a.r.includes('madd2'));
  }
  assert.equal(n, 2704);
});
test('v238: желательная сунна перед асром и иша не меняет счёт ракаатов', () => {
  const p = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/namaz.json'))).prayers;
  assert.deepEqual(p.map(x => x.m || 0), [0, 0, 4, 0, 4]); assert.equal(p.flatMap(x => x.r).reduce((s, [, n]) => s + n, 0), 32);
});
test('v241: сайт живёт на quraniqra.com — старого адреса нигде нет, страница «не найдено» ведёт от корня', () => {
  const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of ['app.js', 'index.html', 'app.css', 'sw.js', '404.html', 'manifest.webmanifest', 'README.md']) assert.ok(!/maxandmum\.github\.io/.test(rd(f).replace(/^\/\* Перенос прогресса.*$|^const MOVE_FROM = .*$/gm, '')), f); // страница переноса стоит на старом адресе нарочно
  assert.equal(rd('CNAME').trim(), 'quraniqra.com');
  const nf = rd('404.html'); assert.ok(!nf.includes('"/quran/')); for (const [, u] of nf.matchAll(/(?:src|href)="\/([^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, u)), u);
  const q = rd('quran/index.html'), js = /<script>([^<]+)<\/script>/.exec(q)[1];
  assert.ok(q.includes("'sha256-" + require('node:crypto').createHash('sha256').update(js).digest('base64') + "'"));
  const ics = new Function(/const icsEsc = [^\n]+/.exec(rd('app.js'))[0] + ';return icsEsc')(); assert.equal(ics('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
});
test('v242: место в Турции из мирового справочника получает расписание Diyanet, на каком бы языке ни пришло название', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), a = src.indexOf('const IST_ID ='), b = src.indexOf('let CITY_SHEET_CLOSE');
  const places = fs.readFileSync(path.join(__dirname, '../data/places.json'), 'utf8');
  const has = /const hasCityCoords = [^\n]+/.exec(src)[0];
  const f = new Function('fetchJSON', 'S', 'L', 'LX', (src.slice(a, b).includes('const hasCityCoords') ? '' : has + ';') + src.slice(a, b) + ';return { placeNamed, placesLoad, provBy }')(async () => JSON.parse(places), { lang: 'ru' }, x => x.ru, x => x);
  const c = (title, sub, lat, lng) => ({ id: 'om1', title, sub, lat, lng, tzName: 'Europe/Istanbul', cc: 'TR', src: 'calc' });
  const ist = await f.placeNamed(c('Стамбул', 'Стамбул', '41.0138', '28.9497')); assert.equal(ist.src, 'dy'); assert.equal(ist.id, '9541');
  const g = await f.placeNamed(c('Гёреме', 'Невшехир', '38.64', '34.83')); assert.equal(g.src, 'dy'); assert.match(g.nm.ru, /Невшехир/);
  assert.equal((await f.placeNamed(c('X', '', '36.90', '30.70'))).src, 'dy');
  const P = await f.placesLoad(); for (const n of ['Стамбул', 'İstanbul', 'Istanbul', 'Ыстанбұл']) assert.equal(f.provBy(P, n)?.x[0], 539, n);
  const de = { ...c('Берлин', '', '52.5', '13.4'), cc: 'DE' }; assert.equal(await f.placeNamed(de), de);
});

function counterHarness(over = {}) {
  const sent = [], seen = {}, doc = { referrer: '', visibilityState: 'visible', addEventListener: (k, f) => { seen[k] = f; }, ...over.document };
  const clock = { t: 1e12 };
  const c = load(section('const COUNTER =', 'let ROUTE_HASH =') + ';globalThis.api = { hitKey, countHit, HIT_NAMES, COUNTER };', {
    URL, URLSearchParams, Date: { now: () => clock.t }, document: doc, screen: { width: 390 }, navigator: over.navigator || {}, location: { hostname: over.host || 'quraniqra.com' },
    fetch: over.fetch || ((u, o) => { sent.push([new URL(u), o]); return Promise.resolve(); }) });
  return { ...c.api, sent, seen, doc, clock };
}
test('v244: в счётчик уходит только название раздела, без номеров, имён и прогресса', () => {
  const c = counterHarness({ document: { referrer: 'https://www.google.com/search?q=secret' } });
  for (const [a, b, want] of [['', undefined, ''], ['lesson', '17', 'lesson'], ['sura', '36', 'sura'], ['ref', 'letter', 'ref'], ['zikr', 'c', 'zikr'], ['calendar', 'table', 'calendar'], ['namaz', 'times', 'namaz/times'], ['namaz', 'Иван', 'namaz'], ['suras', 'hifz', 'suras/hifz'], ['reader', 'x', 'listen'], ['mistakes', 'explain', 'mistakes'], ['Иван', 'Алматы', null], ['constructor', '', null]]) assert.equal(c.hitKey(a, b), want, a + '/' + b);
  c.countHit(c.hitKey('lesson', '17')); c.countHit(c.hitKey('namaz', 'times')); c.countHit(c.hitKey('Иван'));
  assert.equal(c.sent.length, 2); const [u, o] = c.sent[0], u2 = c.sent[1][0];
  assert.equal(u.origin + u.pathname, 'https://quraniqra.goatcounter.com/count'); assert.deepEqual([...u.searchParams.keys()].sort(), ['p', 'r', 'rnd', 's', 't']);
  assert.equal(u.searchParams.get('p'), '/lesson'); assert.equal(u.searchParams.get('r'), 'https://www.google.com'); assert.equal(u2.searchParams.get('r'), null);
  assert.equal(o.credentials, 'omit'); assert.equal(o.referrerPolicy, 'no-referrer'); assert.equal(o.mode, 'no-cors');
});
test('v244: у каждого раздела сайта есть имя для счётчика', () => {
  const c = counterHarness(), r = section('if (!p0) { markNav("today")', 'else notFound(view);');
  for (const [, k] of r.matchAll(/p0 === "(\w+)"/g)) if (k === 'perenos') assert.equal(c.hitKey(k, '1.abc.def'), null, 'посылка с прогрессом в счётчик не уходит'); else if (k !== 'tasbih') assert.notEqual(c.hitKey(k), null, k);
  for (const [, k] of section('async function pageNamaz', 'v.append(namazHeading').matchAll(/sub === "(\w+)"/g)) if (k !== 'azkar') assert.equal(c.hitKey('namaz', k), 'namaz/' + k);
});
test('v244: повторная отрисовка не считается, возвращение через полчаса считается, скрытая вкладка ждёт', () => {
  const c = counterHarness(); c.countHit('names'); c.countHit('names'); c.seen.visibilitychange(); assert.equal(c.sent.length, 1);
  c.clock.t += 31 * 6e4; c.doc.visibilityState = 'hidden'; c.seen.visibilitychange(); assert.equal(c.sent.length, 1);
  c.doc.visibilityState = 'visible'; c.seen.visibilitychange(); assert.equal(c.sent.length, 2);
  const h = counterHarness({ document: { visibilityState: 'hidden' } }); h.countHit(''); assert.equal(h.sent.length, 0); h.doc.visibilityState = 'visible'; h.seen.visibilitychange(); assert.equal(h.sent.length, 1);
});
test('v244: приложение, копии сайта и автоматические браузеры не считаются, сбой счётчика не виден сайту', async () => {
  for (const o of [{ host: 'localhost' }, { host: '127.0.0.1' }, { navigator: { webdriver: true } }]) { const c = counterHarness(o); c.countHit(''); assert.equal(c.sent.length, 0); }
  counterHarness({ fetch: () => { throw Error('blocked'); } }).countHit(''); counterHarness({ fetch: () => Promise.reject(Error('offline')) }).countHit(''); await new Promise(r => setTimeout(r, 5));
});
test('v244: политика честно говорит о счётчике на трёх языках', () => {
  const p = section('function pagePrivacy', 'function pageAbout'); assert.ok(!/сервисы аналитики|аналитика қызмет|analiz hizmet/.test(p));
  assert.equal(p.match(/GoatCounter/g).length >= 6, true); for (const w of ['Счёт посещений', 'Келушілерді санау', 'Ziyaret sayımı']) assert.ok(p.includes(w));
});

test('v245: перенос прогресса — сделанное на новом адресе не затирается, недостающее добавляется', () => {
  const c = backupHarness(), m = c.moveMerge({ xp: 10, days: { '2027-01-01': 10 }, lessons: { 1: { done: true, at: '2027-01-01' } }, bm: {}, goal: 30, exams: {}, hifz: { 1: { 2: 'n' } } },
    { xp: 47, days: { '2027-01-01': 5, '2026-12-31': 42 }, lessons: { 1: { done: true, at: '2026-11-05' }, 2: { done: true, at: '2026-11-06' } }, bm: { '2:255': 1 }, hifz: { 1: { 1: 'o', 2: 'o' } } });
  assert.equal(m.xp, 57); assert.equal(m.days['2027-01-01'], 10); assert.equal(m.days['2026-12-31'], 42);
  assert.equal(m.lessons[1].at, '2027-01-01'); assert.equal(m.lessons[2].at, '2026-11-06'); assert.equal(m.bm['2:255'], 1); assert.equal(m.hifz[1][1], 'o'); assert.equal(m.hifz[1][2], 'n');
});
test('v245: посылка со старого адреса открывается только своим ключом и один раз', async () => {
  const A = { name: 'ECDH', namedCurve: 'P-256' }, s = crypto.subtle, b64 = b => Buffer.from(b).toString('base64url');
  const mine = await s.generateKey(A, true, ['deriveKey']), other = await s.generateKey(A, true, ['deriveKey']), old = await s.generateKey(A, true, ['deriveKey']);
  const key = await s.deriveKey({ name: 'ECDH', public: mine.publicKey }, old.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  const pack = ['0', b64(await s.exportKey('raw', old.publicKey)), b64(iv), b64(await s.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(backupFixture()))))].join('.');
  const box = async k => { const st = { 'iqra.move': JSON.stringify(await s.exportKey('jwk', k.privateKey)) }; return { getItem: x => st[x] ?? null, setItem: (x, v) => { st[x] = v; }, removeItem: x => { delete st[x]; } }; };
  const c = backupHarness({ session: await box(mine) }); const r = await c.moveOpen(pack); assert.equal(r.progress.xp, 47);
  await assert.rejects(c.moveOpen(pack)); await assert.rejects(backupHarness({ session: await box(other) }).moveOpen(pack));
});
test('v245: плашка переноса — условия показа, закрытие навсегда, тексты на трёх языках, политика говорит о переносе', () => {
  const s = section('function moveStrip()', 'async function moveStart()'); assert.match(s, /S\.moved \|\| S\.mvNo/); assert.match(s, /S\.mvNo = true; delete S\.mvAsk; save\(\)/);
  for (const w of ['Перенести прогресс', 'Прогресті көшіру', 'İlerlemeyi taşı']) { assert.ok(s.includes(w)); assert.ok(section('function pagePrivacy', 'function pageAbout').includes(w)); }
  const css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8'), a = css.indexOf('.mv-strip{'), one = css.slice(a, css.indexOf('}', a)); assert.match(one, /overflow:hidden/); assert.ok(!one.includes('clip-path')); // clip-path отключает стекло
});
test('v246: перенос не перебивает язык и настройки, выбранные на новом адресе вручную', () => {
  const blank = vm.runInNewContext(`${section('const blank = ', 'let S = blank')}; blank`), c = backupHarness({ blank }), old = { lang: 'ru', langManual: true, theme: 'dark', reciter: 'Old_Reader' };
  const a = { ...blank(), lang: 'tr', langManual: true, theme: 'light' }; c.moveTaste(a, old); assert.equal(a.lang, 'tr'); assert.equal(a.theme, 'light'); assert.equal(a.reciter, 'Old_Reader');
  const b = { ...blank(), lang: 'kk', langManual: false }; c.moveTaste(b, old); assert.equal(b.lang, 'ru'); assert.equal(b.langManual, true); assert.equal(b.theme, 'dark');
});
test('v246: значков «Новое» на сайте нет', () => {
  const js = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '../app.css'), 'utf8');
  assert.ok(!/new-tag|data-new|НОВОЕ|YENİ"/.test(js)); assert.ok(!css.includes('new-tag'));
});
