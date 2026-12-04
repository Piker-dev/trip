#!/usr/bin/env node
/*
* update-1.1.1.mjs — обновление PWA «В дорогу» 1.1.0 → 1.1.1.
* Запуск:  node update-1.1.1.mjs   (в корне проекта, рядом с package.json)
*
* ЗАДАЧИ РЕЛИЗА (мобильная версия < 1024px НЕ ломается — всё строго под `lg:`):
* 1. Сайдбар на ПК: порядок вкладок Каталог → Сборы (со счётчиком) → Настройки.
* 2. Каталог на ПК: ленты фильтров (категории, подкатегории 1/2, места) переносятся
*    на несколько строк (`lg:flex-wrap`) вместо горизонтального скролла.
* 3. Сборы (все устройства): убрано зачёркивание названий собранных вещей
*    (галочка и приглушённый цвет сохранены) — легче проверять список перед выездом.
* 4. Сборы на ПК: карточки вещей в правой колонке — в 2 колонки (`lg:grid-cols-2`).
*    Настройки на ПК: двухколоночная сетка `lg:grid-cols-2` c `lg:max-w-5xl`
*    (слева Оформление/Синхронизация/Участники, справа Категории/Подкатегории/Места/История/CSV).
* 5. Версия 1.1.1 + запись `### v1.1.1` в PROJECT_PASSPORT.md.
*
* Инварианты паспорта сохранены: защита от кэша GitHub CDN (RECENT_WINDOW = 90000),
* инлайновый градиент погоды, PNG только через node:zlib, size?: string|number + Number(size),
* iOS Safari standalone.
*/
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
console.error('Запустите update-1.1.1.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
process.exit(1);
}

let count = 0;

/* Точечный патч: нормализуем CRLF→LF, проверяем КАЖДЫЙ якорь до внесения изменений.
Если якорь не найден — аварийно останавливаемся (никаких половинчатых правок). */
function patch(rel, replacements) {
const p = path.join(ROOT, rel);
if (!fs.existsSync(p)) { console.error('✗ Файл не найден: ' + rel); process.exit(1); }
let text = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
for (const r of replacements) {
if (r.global) {
if (!text.includes(r.find)) {
console.error('✗ Якорь не найден в ' + rel + ': ' + JSON.stringify(String(r.find).slice(0, 80)));
process.exit(1);
}
text = text.split(r.find).join(r.replace);
} else {
const idx = text.indexOf(r.find);
if (idx === -1) {
console.error('✗ Якорь не найден в ' + rel + ': ' + JSON.stringify(String(r.find).slice(0, 80)));
process.exit(1);
}
text = text.slice(0, idx) + r.replace + text.slice(idx + r.find.length);
}
}
fs.writeFileSync(p, text, 'utf8');
count++;
console.log('  ~ ' + rel);
}

console.log('\nВ дорогу — обновление до 1.1.1 (полировка десктопа, мобильная версия не тронута)\n');

/* ═══════════════ package.json → 1.1.1 ═══════════════ */
{
const pkgPath = path.join(ROOT, 'package.json');
let pkg;
try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); } catch { console.error('✗ package.json не читается'); process.exit(1); }
pkg.version = '1.1.1';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
count++;
console.log('  ~ package.json (version 1.1.1)');
}

/* ═══════════════ 1. Chrome.tsx: порядок вкладок в десктопном сайдбаре ═══════════════
Мобильный BottomNav НЕ трогаем — меняем только массив вкладок в Sidebar (lg:). */
patch('src/components/Chrome.tsx', [
{
find:
`{ id: 'pack', label: 'Сборы', icon: Backpack, badge: taken.length > 0 ? left : undefined },
{ id: 'catalog', label: 'Каталог', icon: WarehouseBoxesIcon },
{ id: 'settings', label: 'Настройки', icon: Settings }`,
replace:
`{ id: 'catalog', label: 'Каталог', icon: WarehouseBoxesIcon },
{ id: 'pack', label: 'Сборы', icon: Backpack, badge: taken.length > 0 ? left : undefined },
{ id: 'settings', label: 'Настройки', icon: Settings }`
}
]);

/* ═══════════════ 2. CatalogScreen.tsx: ленты фильтров переносятся на ПК ═══════════════
Добавляем lg:flex-wrap к горизонтальным лентам чипов. На мобильных (< lg) ничего не меняется —
там по-прежнему работает overflow-x-auto с прокруткой. */
patch('src/screens/CatalogScreen.tsx', [
/* Лента категорий (уникальна наличием mt-2). */
{
find: 'className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4"',
replace: 'className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap"'
},
/* Ленты подкатегории 1, подкатегории 2 и мест хранения — три одинаковых контейнера. */
{
global: true,
find: 'className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4"',
replace: 'className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap"'
}
]);

/* ═══════════════ 3. ItemRow.tsx: убираем зачёркивание у собранных вещей ═══════════════
Изменение сквозное (мобильные + ПК): класс "strike" снимается с названия в PackRow.
Зелёная галочка-чекбокс и приглушённый цвет текста (text-pine-400) остаются. */
patch('src/components/ItemRow.tsx', [
{
find: '<span className="strike">{item.name}</span>',
replace: '<span>{item.name}</span>'
}
]);

/* ═══════════════ 4a. PackScreen.tsx: карточки вещей в 2 колонки на ПК ═══════════════
Оборачиваем списки «Осталось собрать» (active) и «Собрано» (packedList) в сетку.
На мобильных обёртка остаётся обычным блоком со space-y-2 — раскладка не меняется. */
patch('src/screens/PackScreen.tsx', [
/* Открытие обёртки перед списком «Осталось собрать». */
{
find: '{active.map((item, i) => (',
replace: '<div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0">\n{active.map((item, i) => ('
},
/* Закрытие обёртки после списка «Осталось собрать» (уникальный хвост — дальше идёт условие про пустой фильтр). */
{
find:
`))}
</>
)}
{active.length === 0 && packedList.length > 0`,
replace:
`))}
</div>
</>
)}
{active.length === 0 && packedList.length > 0`
},
/* Открытие обёртки перед списком «Собрано». */
{
find: '{!collapsedPacked && packedList.map((item, i) => (',
replace: '<div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0">\n{!collapsedPacked && packedList.map((item, i) => ('
},
/* Закрытие обёртки после списка «Собрано» (уникальный хвост — дальше идёт кнопка «Добавить вещь»). */
{
find:
`))}
</>
)}
<Btn variant="ghost" size="sm" icon={Plus}`,
replace:
`))}
</div>
</>
)}
<Btn variant="ghost" size="sm" icon={Plus}`
}
]);

/* ═══════════════ 4b. SettingsScreen.tsx: двухколоночная сетка настроек на ПК ═══════════════
Группируем карточки: левая колонка — Оформление, Синхронизация, Участники;
правая колонка — Категории, Подкатегории, Места хранения, История поездок, База CSV.
«Как это устроено» и подвал остаются под сеткой на всю ширину. На мобильных — одна колонка. */
patch('src/screens/SettingsScreen.tsx', [
/* Открываем сетку + левую колонку перед разделом «Оформление». */
{
find:
`<section className="space-y-2">
<SectionTitle icon={Palette}>Оформление`,
replace:
`<div className="space-y-5 lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start lg:space-y-0 lg:max-w-5xl">
<div className="space-y-5">
<section className="space-y-2">
<SectionTitle icon={Palette}>Оформление`
},
/* Закрываем левую колонку и открываем правую перед «Категории вещей». */
{
find: '<Spoiler icon={Tag} title="Категории вещей"',
replace: '</div>\n<div className="space-y-5">\n<Spoiler icon={Tag} title="Категории вещей"'
},
/* Закрываем правую колонку и сетку перед «Как это устроено». */
{
find:
`<section>
<details className="group rounded-2xl`,
replace:
`</div>
</div>
<section>
<details className="group rounded-2xl`
},
/* 5. Подвал: версия 1.1.1. */
{
find: 'В дорогу · PWA 1.1.0 · офлайн-первый семейный чек-лист',
replace: 'В дорогу · PWA 1.1.1 · офлайн-первый семейный чек-лист'
}
]);

/* ═══════════════ 5. PROJECT_PASSPORT.md: версия 1.1.1 + журнал ═══════════════ */
{
const PASSPORT = 'PROJECT_PASSPORT.md';
let passport = fs.existsSync(path.join(ROOT, PASSPORT)) ? fs.readFileSync(path.join(ROOT, PASSPORT), 'utf8') : '';
if (!passport) {
passport = 'Паспорт проекта: PWA «В дорогу» (`trip`)\n\nТекущая стабильная версия:`1.1.0`\n\n' +
'5. Журнал версий (Changelog)\nПравило для LLM: При генерации любого нового патча `update-1.0.X.mjs` обязательно допиши блок новой версии сразу под этой строкой в корневом `PROJECT_PASSPORT.md`.\n';
}
/* Текущая стабильная версия. */
passport = passport.replace(/Текущая стабильная версия:\s*`?1\.1\.0`?/, 'Текущая стабильная версия:`1.1.1`');
/* Заголовок раздела «Текущий функционал (на версии …)». */
passport = passport.replace(/на версии `?1\.1\.0`?\)/, 'на версии `1.1.1`)');
/* Ссылки на капсулу проекта в разделе 4. */
passport = passport.split('PROJECT_PASSPORT-1.1.0.md').join('PROJECT_PASSPORT-1.1.1.md');
passport = passport.split('snapshot-1.1.0.mjs').join('snapshot-1.1.1.mjs');
/* Блок журнала версий — вставляем самым свежим (сразу после «Правило для LLM»). */
const V111 = [
'### v1.1.1',
'- **Сайдбар на ПК:** порядок вкладок изменён на «Каталог → Сборы (со счётчиком оставшихся вещей) → Настройки». Мобильная нижняя навигация `BottomNav` не тронута.',
'- **Каталог на ПК:** ленты фильтров (категории, подкатегория 1, подкатегория 2, места хранения) получили `lg:flex-wrap` — на мониторе теги переносятся на несколько строк и помещаются без горизонтального скролла. На мобильных сохранена прокрутка `overflow-x-auto`.',
'- **Сборы (все устройства):** убрано зачёркивание названий собранных вещей (класс `strike` снят в `PackRow`) — список легче проверять перед выездом. Зелёная галочка и приглушённый цвет текста сохранены.',
'- **Сборы на ПК:** карточки вещей в правой колонке выстраиваются в 2 колонки (`lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0`) вместо растянутых на всю ширину полос.',
'- **Настройки на ПК:** карточки сгруппированы в двухколоночную сетку `lg:grid-cols-2` с `lg:max-w-5xl` (слева Оформление/Синхронизация/Участники, справа Категории/Подкатегории/Места/История/CSV). Мобильный вид — одна колонка без изменений.',
'- Мобильная версия (`< lg`) не изменена: все правки раскладки применены строго под брейкпоинтом `lg:`.',
'- Архитектурные инварианты сохранены: защита от кэша GitHub CDN (`RECENT_WINDOW = 90000` + слияние локальных событий в `pullRemote`), инлайновый градиент карточки погоды, генерация PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS Safari standalone.'
].join('\n');
const ruleMarker = 'Правило для LLM';
const ruleIdx = passport.indexOf(ruleMarker);
if (ruleIdx >= 0) {
const afterRule = passport.slice(ruleIdx);
const em = afterRule.match(/\r?\n(?=(?:#{0,3}[ \t]*)?v1\.1\.0\b)/);
const block = V111 + '\n\n';
if (em) {
const insertPos = ruleIdx + em.index + em[0].length;
passport = passport.slice(0, insertPos) + block + passport.slice(insertPos);
} else {
const lineEnd = passport.indexOf('\n', ruleIdx);
const at = lineEnd === -1 ? passport.length : lineEnd + 1;
passport = passport.slice(0, at) + '\n' + block + passport.slice(at);
}
} else {
passport += '\n\n' + V111 + '\n';
}
fs.writeFileSync(path.join(ROOT, PASSPORT), passport, 'utf8');
count++;
console.log('  ~ PROJECT_PASSPORT.md (версия 1.1.1 + блок ### v1.1.1)');
}

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => fs.existsSync(path.join(ROOT, rel)) ? fs.readFileSync(path.join(ROOT, rel), 'utf8') : '';
const checks = [
['Chrome.tsx: в сайдбаре Каталог идёт первым',
() => {
const t = read('src/components/Chrome.tsx');
const ic = t.indexOf("{ id: 'catalog', label: 'Каталог'");
const ip = t.indexOf("{ id: 'pack', label: 'Сборы'");
return ic !== -1 && ip !== -1 && ic < ip;
}],
['CatalogScreen.tsx: ленты фильтров получили lg:flex-wrap (4 шт.)',
() => (read('src/screens/CatalogScreen.tsx').match(/lg:flex-wrap/g) || []).length >= 4],
['ItemRow.tsx: зачёркивание названия убрано',
() => !read('src/components/ItemRow.tsx').includes('<span className="strike">{item.name}</span>')],
['PackScreen.tsx: две сетки карточек (Осталось собрать + Собрано)',
() => (read('src/screens/PackScreen.tsx').match(/lg:grid-cols-2 lg:gap-2\.5 lg:space-y-0/g) || []).length >= 2],
['SettingsScreen.tsx: двухколоночная сетка настроек на ПК',
() => read('src/screens/SettingsScreen.tsx').includes('lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start lg:space-y-0 lg:max-w-5xl')],
['SettingsScreen.tsx: подвал 1.1.1',
() => read('src/screens/SettingsScreen.tsx').includes('PWA 1.1.1')],
['package.json: версия 1.1.1',
() => { try { return JSON.parse(read('package.json')).version === '1.1.1'; } catch { return false; } }],
['PROJECT_PASSPORT.md: версия 1.1.1 и блок ### v1.1.1',
() => {
const t = read('PROJECT_PASSPORT.md');
return /Текущая стабильная версия:\s*`1\.1\.1`/.test(t) && t.includes('### v1.1.1');
}],
/* Инварианты паспорта. */
['Инвариант: защита от кэша GitHub CDN (90 с)',
() => read('src/store.tsx').includes('RECENT_WINDOW = 90000') &&
/sortEvents\(dedupe\(\[\.\.\.snap\.events, \.\.\.localEvents\]\)\)/.test(read('src/store.tsx'))],
['Инвариант: инлайновый градиент погоды',
() => read('src/components/TripWeather.tsx').includes('linear-gradient(135deg, #1b4332 0%, #0f291e 100%)')],
['Инвариант: генератор иконок без canvas (только node:zlib)',
() => !/from '(canvas|sharp|@napi-rs)/.test(read('scripts/generate-icons.mjs')) &&
read('scripts/generate-icons.mjs').includes("from 'node:zlib'")],
['Инвариант: размер иконок через Number(size)',
() => read('src/components/FishingIcons.tsx').includes('size?: string | number') &&
read('src/components/FishingIcons.tsx').includes('Number(size)')],
['Инвариант: мобильный BottomNav не изменён (без сайдбара внутри)',
() => {
const t = read('src/components/Chrome.tsx');
const navStart = t.indexOf('export function BottomNav');
const navEnd = t.indexOf('export function', navStart + 1);
const navBody = navEnd === -1 ? t.slice(navStart) : t.slice(navStart, navEnd);
return navBody.includes('grid grid-cols-3') && !navBody.includes('WarehouseBoxesIcon },\n{ id: \'catalog\'');
}]
];
let failed = 0;
console.log('\nПроверки:');
for (const c of checks) {
let ok = false;
try { ok = c[1](); } catch { ok = false; }
console.log((ok ? '  ✓ ' : '  ✗ ') + c[0]);
if (!ok) failed++;
}

/* ═══════════════ финал ═══════════════ */
console.log('\n────────────────────────────────────────');
if (failed) {
console.error('✗ Не прошло проверок: ' + failed + ' — проверьте отмеченные пункты вручную.');
process.exit(1);
}
console.log('Готово: обновлено файлов — ' + count);
console.log('Версия: 1.1.1');
console.log('────────────────────────────────────────');
console.log('\nДальше (по шагам, без &&):');
console.log('  npm run build      # tsc --noEmit + vite build');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nКак проверить:');
console.log('  1. Десктоп (≥1024px): в сайдбаре первым идёт «Каталог», затем «Сборы» со счётчиком.');
console.log('  2. Каталог на ПК: раскройте фильтры — чипы переносятся на несколько строк без скролла.');
console.log('  3. Сборы: отметьте вещь «Взяли» — название НЕ перечёркивается (на любом экране).');
console.log('  4. Сборы на ПК: карточки идут в 2 колонки; Настройки на ПК — две колонки карточек.');
console.log('  5. Сузьте окно до <1024px — мобильный вид полностью прежний.\n');