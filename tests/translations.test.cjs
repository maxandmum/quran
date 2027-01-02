// Каждый текст на экране должен быть на трёх языках. Проверка падает, если в app.js или data/*.json появился русский
// или казахский текст без турецкого (или наоборот): L(), T() и TRL() молча подставляют русский, и на глаз это не видно.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const CYR = /[Ѐ-ӿ]/;

// Строки кода с тем, где они стоят: стек скобок { kind, name, items } и номер в каждой. Без зависимостей: своего разбора хватает
function literals(src) {
  const out = [], stack = [], top = () => stack[stack.length - 1];
  let i = 0, prev = '', word = '', key = '', line = 1;
  const push = (kind, extra = {}) => stack.push({ kind, name: '', idx: 0, slots: [[]], keys: [], ...extra });
  const pop = () => { const f = stack.pop(); f.n = f.idx + (f.fresh ? 0 : 1); return f; };
  const put = (text, at) => { const lit = { text, line: at, path: stack.map(f => [f, f.idx, f.key]) }; out.push(lit); for (const f of stack) { (f.slots[f.idx] = f.slots[f.idx] || []).push(text); f.fresh = false; } };
  const template = () => { // после открывающей кавычки `
    let buf = ''; const at = line;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '\n') line++;
      if (c === '\\') { buf += src[i + 1]; i++; continue; }
      if (c === '`') { i++; put(buf, at); return; }
      if (c === '$' && src[i + 1] === '{') { i += 2; push('$'); run(true); buf += ' '; i--; continue; }
      buf += c;
    }
  };
  function run(inner) {
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); line += src.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
      if (c === '"' || c === "'") { let b = ''; const at = line; for (i++; src[i] !== c; i++) { if (src[i] === '\\') i++; b += src[i]; } i++;
        if (/^\s*:/.test(src.slice(i, i + 4)) && top() && top().kind === '{') { key = b; if (top()) { top().key = b; top().keys.push(b); } } else put(b, at); prev = 'v'; word = ''; continue; }
      if (c === '`') { i++; template(); prev = 'v'; word = ''; continue; }
      if (c === '/' && (/^[(,=:[!&|?{};+\-*%<>~^]?$/.test(prev) || /^(return|typeof|case|in|of)$/.test(word))) { // регулярное выражение
        let cls = false; for (i++; cls || src[i] !== '/'; i++) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; } i++;
        while (/[a-z]/.test(src[i])) i++; prev = 'v'; word = ''; continue; }
      const m = /^[\p{L}\p{N}_$]+/u.exec(src.slice(i, i + 80));
      if (m) { word = m[0]; i += m[0].length; prev = 'v'; const f = top(); if (f) { f.fresh = false;
        if (f.kind === '{' && /^\s*:/.test(src.slice(i, i + 4))) { f.key = word; f.keys.push(word); } } continue; }
      if (c === '(' || c === '[' || c === '{') { const f = top(); if (f) f.fresh = false; push(c, { name: c === '(' ? word : '', fresh: true }); prev = c; word = ''; i++; continue; }
      if (c === ')' || c === ']' || c === '}') { const f = pop(); i++; prev = c === '}' ? '}' : 'v'; word = ''; if (inner && f.kind === '$') return; continue; }
      if (c === ',') { const f = top(); if (f) { f.idx++; f.slots[f.idx] = []; f.fresh = true; f.key = ''; } }
      if (c === ';') { const f = top(); if (f) f.key = ''; }
      prev = c; word = ''; i++;
    }
  }
  run(false);
  return out;
}
const words = t => t.replace(/<[^>]*>/g, ' ');
// вернуть '' — всё в порядке, иначе причину
function check(lit) {
  let ok = false;
  for (let k = lit.path.length - 1; k >= 0; k--) {
    const [f, at, key] = lit.path[k];
    if (f.kind === '(' && f.name === 'LX') { if (f.n !== 3) return 'в LX не три языка'; if (at === 2) return 'не турецкий на месте турецкого'; ok = true; break; }
    if (f.kind === '{' && f.keys.includes('ru') && (key === 'ru' || key === 'kk' || key === 'tr')) {
      if (key === 'tr') return 'не турецкий на месте турецкого';
      if (f.keys.includes('kk') && f.keys.includes('tr')) { ok = true; break; } }
    if (f.kind === '[' && at < 2 && f.n >= 3 && f.slots[0].some(t => CYR.test(t)) && f.slots[1].some(t => CYR.test(t)) && (f.n === 3 || (f.n > 3 && f.slots[2].some(t => /[A-Za-z]/.test(t) && !CYR.test(t))))) { ok = true; break; } // тройка [kk, ru, tr], за ней могут идти числа
  }
  return ok ? '' : 'текст не на трёх языках';
}
// строки, которые на экран не попадают или пишутся по языку отдельно: разбор ответов, поиск городов, казахские месяцы и дни
const OUTSIDE = [
  ['const CYR_TR', 'function cyrTr'], ['const TLC =', 'const capFirst'], ['const ayatN =', '\n'], ['const streakLabel =', '\n'], ['const fmtLeft =', '\n'], ['const norm =', '\n'], ['const fold =', '\n'],
  ['const HARAKAT =', '\n'], ['const KK_NUM =', '\n'], ['const PLACE_CYR =', 'let CITY_SHEET_CLOSE'], ['const HIJRI_NOM =', '\n'], ['const KK_MON =', '\n'], ['const KK_WD =', '\n'], ['const tableFonts =', '\n'], ['const HIT_NAMES =', 'const HIT_SAME'],
];
const scan = src => literals(src).filter(x => CYR.test(words(x.text))).map(x => ({ ...x, why: check(x) })).filter(x => x.why);

test('translations: every Cyrillic string in app.js has Russian, Kazakh and Turkish', () => {
  let src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const skip = OUTSIDE.map(([a, b]) => { const i = src.indexOf(a); if (i < 0) return null; return [src.slice(0, i).split('\n').length, src.slice(0, src.indexOf(b, i + a.length)).split('\n').length]; }).filter(Boolean);
  const bad = scan(src).filter(x => !skip.some(([a, b]) => x.line >= a && x.line <= b));
  assert.deepEqual(bad.map(x => `app.js:${x.line} ${x.why}: ${x.text.slice(0, 80)}`), []);
});

test('translations: the check itself notices what used to slip through', () => {
  const bad = code => scan(code).length;
  assert.equal(bad('h("p", {}, "без перевода")'), 1);
  assert.equal(bad('const W = [{ t: "Лицо", d: "Вымойте" }];'), 2);
  assert.equal(bad('LX("Лицо", "Бет")'), 2);
  assert.equal(bad('LX("Лицо", "Бет", "Лицо")'), 1);
  assert.equal(bad('x = { ru: "Лицо", kk: "Бет" }'), 2);
  assert.equal(bad('[["06", "Правая рука под струёй", "Правая рука"]]'), 2);
  assert.equal(bad('LX(`Урок ${n > 1 ? "два" : f("x", /[,"]/)}`, "Сабақ", "Ders")'), 0);
  assert.equal(bad('a = { t: ["Бет", "Лицо", "Yüz"], n: { ru: "Да", kk: "Иә", tr: "Evet" } }'), 0);
});

test('translations: every text in data/*.json has all three languages', () => {
  const bad = [];
  const walk = (o, at, inLang) => {
    if (typeof o === 'string') { if (!inLang && CYR.test(o)) bad.push(`${at}: без языка: ${o.slice(0, 60)}`); return; }
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${at}[${i}]`, inLang)); return; }
    if (!o || typeof o !== 'object') return;
    const tri = 'ru' in o || 'kk' in o;
    if (tri) {
      const has = l => o[l] != null && JSON.stringify(o[l]) !== '""' && JSON.stringify(o[l]) !== '[]';
      if (has('ru') !== has('kk') || has('ru') !== has('tr')) bad.push(`${at}: нет одного из языков (${Object.keys(o)})`);
      if (o.tr != null && CYR.test(JSON.stringify(o.tr))) bad.push(`${at}.tr: кириллица: ${JSON.stringify(o.tr).slice(0, 60)}`);
    }
    for (const k in o) walk(o[k], `${at}.${k}`, inLang || (tri && ['ru', 'kk', 'tr'].includes(k)));
  };
  // имена Аллаха лежат строками: [арабский, имя ru, kk, tr, смысл ru, kk, tr]
  const pl = JSON.parse(fs.readFileSync(path.join(root, 'data/places.json'), 'utf8'));
  for (const r of [...pl.kz, ...pl.tr]) for (const x of r.slice(1, 4)) assert.ok(x, r.join()); for (const r of [...pl.kz, ...pl.tr].map(r => r[3]).concat(pl.reg.map(r => r[2]))) assert.ok(r && !/[а-яё]/i.test(r), r);
  const names = JSON.parse(fs.readFileSync(path.join(root, 'data/names99.json'), 'utf8')).n;
  names.forEach((n, i) => { for (const k of [1, 2, 4, 5]) if (!CYR.test(n[k])) bad.push(`имя ${i + 1}: нет текста [${k}]`); for (const k of [3, 6]) if (!n[k] || CYR.test(n[k])) bad.push(`имя ${i + 1}: нет турецкого [${k}]`); });
  for (const f of fs.readdirSync(path.join(root, 'data')).filter(x => x.endsWith('.json') && !['names99.json', 'places.json'].includes(x))) walk(JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8')), f, false);
  assert.deepEqual(bad.slice(0, 40), []);
});
test('translations: dates and numbers never borrow another language', () => {
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.equal(/"kk" \? "ru"|"tr" \? "ru"/.test(src), false);
});
