#!/usr/bin/env node
/*
* update-1.0.9.mjs — обновление PWA «В дорогу» 1.0.8 → 1.0.9.
* Запуск:  node update-1.0.9.mjs   (в корне проекта, рядом с package.json)
*
* 1. Железобетонный фикс полноэкранного режима в Safari на iPhone (standalone):
*    - статус-бар `black` (iOS сама резервирует зону под часы и Dynamic Island);
*    - `height: -webkit-fill-available` + `overflow: hidden` на html/body/#root;
*    - классы `.ios-standalone-top` / `.ios-standalone-bottom` с гарантированным отступом;
*    - контейнер приложения `fixed inset-0 h-full w-full` + `height: 100%`.
* 2. Длинные названия вещей: `line-clamp-2` в Каталоге и Сборах; компактный бейдж
*    ответственного перенесён в мета-строку (справа, `ml-auto`) на «Сборах».
* 3. Сборы: кнопка фильтров больше не наезжает на флажок прогресс-бара
*    (`items-center` + `mt-4` у ProgressTrail).
* 4. Свёрнутость панелей фильтров хранится в store + localStorage
*    (`vd:filters:catalog`, `vd:filters:pack`) и переживает вкладки/перезапуск.
* 5. Версия 1.0.9 + запись `### v1.0.9` в PROJECT_PASSPORT.md.
*
* Инварианты паспорта НЕ трогаем: защита от кэша GitHub CDN (90 с), инлайновый
* градиент погоды, генерация иконок без canvas, `size?: string | number` + Number(size).
*/
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let count = 0;
let failed = false;

function must(cond, msg) {
  if (!cond) { console.error('✗ ' + msg); failed = true; }
}
function read(rel) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { must(false, 'Файл не найден: ' + rel); return null; }
  return fs.readFileSync(p, 'utf8');
}
function writeRaw(rel, text) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text, 'utf8');
  count++;
  console.log('  ~ ' + rel);
}
/* Точечная замена первого вхождения с обязательной проверкой наличия якоря. */
function repExact(text, find, replace, desc) {
  if (text === null) return null;
  if (!text.includes(find)) { must(false, desc + ': якорь не найден'); return text; }
  const i = text.indexOf(find);
  return text.slice(0, i) + replace + text.slice(i + find.length);
}
/* Замена по регулярному выражению с проверкой, что что-то изменилось. */
function repRe(text, re, replace, desc) {
  if (text === null) return null;
  const out = text.replace(re, replace);
  if (out === text) { must(false, desc + ': паттерн не сработал'); }
  return out;
}

console.log('\nВ дорогу — обновление до 1.0.9 (полировка полноэкранного режима и длинные названия)\n');

/* ═══════════════ 0. package.json → 1.0.9 ═══════════════ */
{
  let pkgRaw = read('package.json');
  if (pkgRaw !== null) {
    let pkg;
    try { pkg = JSON.parse(pkgRaw); } catch { pkg = null; }
    if (pkg) {
      pkg.version = '1.0.9';
      writeRaw('package.json', JSON.stringify(pkg, null, 2) + '\n');
    } else {
      pkgRaw = repRe(pkgRaw, /"version"\s*:\s*"1\.0\.8"/, '"version": "1.0.9"', 'package.json: version');
      if (pkgRaw) writeRaw('package.json', pkgRaw);
    }
  }
}

/* ═══════════════ 1. index.html: статус-бар black ═══════════════ */
{
  let html = read('index.html');
  html = repExact(html,
    'content="black-translucent"',
    'content="black"',
    'index.html: apple-mobile-web-app-status-bar-style');
  if (html !== null) writeRaw('index.html', html);
}

/* ═══════════════ 2. src/index.css: высота/переполнение + .ios-standalone-* ═══════════════ */
{
  let css = read('src/index.css');
  // 2.1. html/body/#root: -webkit-fill-available, без полосы снизу.
  css = repExact(css,
    'html, body, #root { height: 100%; min-height: 100dvh; background-color: #f4f1ea; }',
    'html, body, #root { height: 100%; height: -webkit-fill-available; min-height: 100dvh; margin: 0; padding: 0; overflow: hidden; background-color: #f4f1ea; }',
    'index.css: html/body/#root');
  // 2.2. Классы гарантированных безопасных отступов (база + override для iOS standalone).
  const anchor = '.pt-safe { padding-top: max(env(safe-area-inset-top), 12px); }';
  const addition = anchor + '\n' +
    '.ios-standalone-top { padding-top: max(0.75rem, env(safe-area-inset-top)); }\n' +
    '.ios-standalone-bottom { padding-bottom: max(0.5rem, env(safe-area-inset-bottom)); }\n' +
    '@supports (-webkit-touch-callout: none) {\n' +
    '  @media (display-mode: standalone) {\n' +
    '    .ios-standalone-top { padding-top: max(14px, env(safe-area-inset-top)); }\n' +
    '    .ios-standalone-bottom { padding-bottom: max(12px, env(safe-area-inset-bottom)); }\n' +
    '  }\n' +
    '}';
  css = repExact(css, anchor, addition, 'index.css: .ios-standalone-top/bottom');
  if (css !== null) writeRaw('src/index.css', css);
}

/* ═══════════════ 3. src/App.tsx: контейнер fixed inset-0 h-full w-full ═══════════════ */
{
  let app = read('src/App.tsx');
  app = repExact(app,
    'fixed inset-0 flex w-full flex-col overflow-hidden',
    'fixed inset-0 flex h-full w-full flex-col overflow-hidden',
    'App.tsx: h-full у контейнера');
  app = repExact(app,
    'sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">',
    'sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]" style={{ height: \'100%\' }}>',
    'App.tsx: style height 100%');
  if (app !== null) writeRaw('src/App.tsx', app);
}

/* ═══════════════ 4. src/components/Chrome.tsx: классы вместо инлайн-отступов ═══════════════ */
{
  let chrome = read('src/components/Chrome.tsx');
  // 4.1. TopBar: добавляем .ios-standalone-top и убираем инлайн paddingTop.
  chrome = repExact(chrome,
    'className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 backdrop-blur"',
    'className="ios-standalone-top relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 backdrop-blur"',
    'Chrome.tsx: TopBar class');
  chrome = repRe(chrome,
    /\r?\n[ \t]*style=\{\{ paddingTop: 'max\(0\.75rem, env\(safe-area-inset-top\)\)' \}\}/,
    '',
    'Chrome.tsx: TopBar paddingTop');
  // 4.2. BottomNav: добавляем .ios-standalone-bottom и убираем инлайн paddingBottom.
  chrome = repExact(chrome,
    'className="relative z-30 border-t border-paper-200 bg-paper-50/95 backdrop-blur"',
    'className="ios-standalone-bottom relative z-30 border-t border-paper-200 bg-paper-50/95 backdrop-blur"',
    'Chrome.tsx: BottomNav class');
  chrome = repRe(chrome,
    /\r?\n[ \t]*style=\{\{ paddingBottom: 'max\(0\.5rem, env\(safe-area-inset-bottom\)\)' \}\}/,
    '',
    'Chrome.tsx: BottomNav paddingBottom');
  if (chrome !== null) writeRaw('src/components/Chrome.tsx', chrome);
}

/* ═══════════════ 5. src/components/ui.tsx: ProgressTrail mt-2.5 → mt-4 ═══════════════ */
{
  let ui = read('src/components/ui.tsx');
  ui = repExact(ui,
    '<div className="relative mt-2.5 h-3 rounded-full bg-paper-200">',
    '<div className="relative mt-4 h-3 rounded-full bg-paper-200">',
    'ui.tsx: ProgressTrail mt-4');
  if (ui !== null) writeRaw('src/components/ui.tsx', ui);
}

/* ═══════════════ 6. src/store.tsx: catalogFiltersOpen / packFiltersOpen ═══════════════ */
{
  let store = read('src/store.tsx');
  // 6.1. Интерфейс Ctx.
  store = repExact(store,
    'deleteView: (id: string) => void;',
    'deleteView: (id: string) => void;\n' +
    'catalogFiltersOpen: boolean;\n' +
    'setCatalogFiltersOpen: (v: boolean) => void;\n' +
    'packFiltersOpen: boolean;\n' +
    'setPackFiltersOpen: (v: boolean) => void;',
    'store.tsx: Ctx фильтры');
  // 6.2. Состояние + сеттеры (сразу после views).
  store = repExact(store,
    'const [views, setViews] = useState<SavedView[]>([]);',
    'const [views, setViews] = useState<SavedView[]>([]);\n' +
    '/* 1.0.9: свёрнутость панелей фильтров хранится в localStorage и переживает перезапуск. */\n' +
    'const [catalogFiltersOpen, setCatalogFiltersOpenState] = useState<boolean>(() => {\n' +
    "try { const v = localStorage.getItem('vd:filters:catalog'); return v === null ? true : v !== 'false'; } catch { return true; }\n" +
    '});\n' +
    'const [packFiltersOpen, setPackFiltersOpenState] = useState<boolean>(() => {\n' +
    "try { const v = localStorage.getItem('vd:filters:pack'); return v === null ? true : v !== 'false'; } catch { return true; }\n" +
    '});\n' +
    'const setCatalogFiltersOpen = useCallback((v: boolean) => {\n' +
    'setCatalogFiltersOpenState(v);\n' +
    "try { localStorage.setItem('vd:filters:catalog', v ? 'true' : 'false'); } catch { /* приватный режим */ }\n" +
    '}, []);\n' +
    'const setPackFiltersOpen = useCallback((v: boolean) => {\n' +
    'setPackFiltersOpenState(v);\n' +
    "try { localStorage.setItem('vd:filters:pack', v ? 'true' : 'false'); } catch { /* приватный режим */ }\n" +
    '}, []);',
    'store.tsx: состояние фильтров');
  // 6.3. Объект value.
  store = repExact(store,
    'views, saveView, deleteView,',
    'views, saveView, deleteView,\n' +
    'catalogFiltersOpen, setCatalogFiltersOpen, packFiltersOpen, setPackFiltersOpen,',
    'store.tsx: value фильтры');
  if (store !== null) writeRaw('src/store.tsx', store);
}

/* ═══════════════ 7. src/components/ItemRow.tsx: полная перестройка под длинные названия ═══════════════ */
{
  const itemRow = `import { Check, ChevronRight, Pencil, UserPlus } from 'lucide-react';
import type { Category, Item, User } from '../types';
import { palette } from '../theme';
import { useApp } from '../store';
import { Avatar, Icon, NoteChip, NotePanel, Switch } from './ui';
import { cx } from '../utils/format';
/* Иконка места хранения — выбор пользователя из данных, без привязки к названию. */
export function LocationChip({ location }: { location: string }) {
const { locationIconOf } = useApp();
return (
<span className="inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[11px] font-semibold text-mute-3">
<Icon name={locationIconOf(location)} size={11} />
{location}
</span>
);
}
function TripsBadge({ count }: { count: number }) {
if (count <= 0) return null;
return (
<span
className="rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-bold text-pine-500"
title={'В поездках: ' + count}
aria-label={'В поездках: ' + count}
>
×{count}
</span>
);
}
function SubBadge({ item }: { item: Item }) {
const label = [item.subCategory1, item.subCategory2].filter(Boolean).join(' · ');
if (!label) return null;
return (
<span
className="max-w-[150px] truncate rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-semibold text-pine-800"
title={label}
>
{label}
</span>
);
}
/* 1.0.9: компактный бейдж ответственного — теперь живёт в мета-строке справа (ml-auto),
а не конкурирует с названием за ширину карточки. */
function AssigneeBadge({ item, users, onTap }: { item: Item; users: User[]; onTap: () => void }) {
const find = (id: string | null) => (id ? users.find((u) => u.id === id) : undefined);
if (item.packed) {
const u = find(item.packedBy) ?? find(item.assignedTo);
const p = u ? palette(u.color) : palette('green');
return (
<button
onClick={onTap}
aria-label={'Взял(а): ' + (u?.name ?? '—')}
className="flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold text-white shadow-sm transition active:scale-95"
style={{ background: p.fg }}
>
<Check size={12} strokeWidth={3.5} className="anim-pop" />
{u?.name ?? 'Взято'}
</button>
);
}
const u = find(item.assignedTo);
if (u) {
const p = palette(u.color);
return (
<button
onClick={onTap}
aria-label={'Ответственный ' + u.name + '. Переназначить'}
className="flex h-7 shrink-0 items-center gap-1 rounded-full pl-1 pr-2.5 text-[11px] font-bold transition active:scale-95"
style={{ background: p.bg, color: p.fg }}
>
<Avatar user={u} size={16} />
{u.name}
</button>
);
}
return (
<button
onClick={onTap}
aria-label="Ничья. Назначить ответственного"
className="flex h-7 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-paper-400 px-2.5 text-[11px] font-bold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-95"
>
<UserPlus size={12} />
Ничья
</button>
);
}
export function PackRow({ item, category, users, index, noteOpen, onNote, onToggle, onBadge, onEditNote }: {
item: Item; category: Category; users: User[]; index: number; noteOpen: boolean;
onNote: () => void; onToggle: () => void; onBadge: () => void; onEditNote: () => void;
}) {
const cp = palette(category.color);
const catLabel = [category.name, item.subCategory1, item.subCategory2].filter(Boolean).join(' / ');
return (
<div
data-flip={item.id}
style={{ animationDelay: Math.min(index * 32, 260) + 'ms' }}
className={cx(
'anim-rise rounded-2xl border p-2.5 transition-colors duration-300',
item.packed ? 'is-packed border-transparent bg-paper-100/70' : 'border-paper-200 bg-surface shadow-card'
)}
>
{/* 1.0.9: название занимает всю ширину справа от чекбокса (не конкурирует с бейджем). */}
<div className="flex items-start gap-3">
<button
onClick={onToggle}
aria-pressed={item.packed}
aria-label={'Взяли: ' + item.name}
className={cx(
'mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 transition-all duration-200 active:scale-90',
item.packed
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/30'
: 'border-paper-300 bg-surface text-transparent hover:border-pine-400'
)}
>
<Check size={22} strokeWidth={3} className={item.packed ? 'anim-pop' : ''} />
</button>
<div className="min-w-0 flex-1">
<p className={cx('line-clamp-2 break-words leading-snug text-[15px] font-semibold transition-colors', item.packed ? 'text-pine-400' : 'text-pine-950')}>
<span className="strike">{item.name}</span>
</p>
<div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-medium text-mute-2">
{item.code && <span className="font-mono text-mute-1">#{item.code}</span>}
<Icon name={category.icon} size={12} style={{ color: cp.dot }} />
<span className="min-w-0">{catLabel}</span>
<span className="text-paper-400">•</span>
<LocationChip location={item.location} />
<TripsBadge count={item.tripsCount ?? 0} />
{item.note && <NoteChip open={noteOpen} onClick={onNote} />}
<span className="ml-auto shrink-0"><AssigneeBadge item={item} users={users} onTap={onBadge} /></span>
</div>
</div>
</div>
{noteOpen && item.note && <NotePanel text={item.note} onEdit={onEditNote} />}
</div>
);
}
export function CatalogRow({ item, category, index, noteOpen, onNote, onEdit, onToggleTake, selectMode, selected, onSelect }: {
item: Item; category: Category; index: number; noteOpen: boolean; onNote: () => void;
onEdit: () => void; onToggleTake: () => void; selectMode: boolean; selected: boolean; onSelect: () => void;
}) {
const cp = palette(category.color);
return (
<div
style={{ animationDelay: Math.min(index * 26, 220) + 'ms' }}
className={cx(
'anim-rise rounded-2xl border p-2.5 transition-colors',
selected ? 'border-pine-500 bg-pine-50' : item.toTake ? 'border-paper-200 bg-surface shadow-card' : 'border-transparent bg-paper-100/60'
)}
>
{/* 1.0.9: компактнее gap, чтобы текстовой колонке доставалось максимум ширины. */}
<div className="flex items-center gap-2">
{selectMode ? (
<button
onClick={onSelect}
aria-pressed={selected}
aria-label={'Выбрать ' + item.name}
className={cx(
'grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 transition active:scale-90',
selected ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 bg-surface text-transparent'
)}
>
<Check size={18} strokeWidth={3} />
</button>
) : (
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={category.icon} size={19} />
</span>
)}
<div className="min-w-0 flex-1">
<button onClick={selectMode ? onSelect : onEdit} className="block w-full text-left" aria-label={'Открыть ' + item.name}>
{/* 1.0.9: длинные названия читаются в две строки вместо обрезки в одну. */}
<p className={cx('line-clamp-2 break-words leading-snug text-[15px] font-semibold', item.toTake ? 'text-pine-950' : 'text-mute-2')}>{item.name}</p>
</button>
<div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-mute-2">
{item.code && <span className="text-[11px] font-mono text-mute-1">#{item.code}</span>}
<SubBadge item={item} />
<LocationChip location={item.location} />
<TripsBadge count={item.tripsCount ?? 0} />
{item.note && <NoteChip open={noteOpen} onClick={onNote} />}
</div>
</div>
{!selectMode && (
<>
<button onClick={onEdit} aria-label={'Редактировать ' + item.name} className="grid h-9 w-8 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100 hover:text-pine-500 active:scale-90">
<Pencil size={15} />
</button>
<div className="flex shrink-0 flex-col items-center">
<Switch checked={item.toTake} onChange={onToggleTake} label={'Взять в поездку: ' + item.name} />
<span className={cx('-mt-1 text-[9px] font-bold uppercase tracking-wide', item.toTake ? 'text-pine-500' : 'text-mute-1')}>
{item.toTake ? 'в поездке' : 'взять'}
</span>
</div>
</>
)}
{selectMode && <ChevronRight size={16} className="shrink-0 text-mute-1" />}
</div>
{noteOpen && item.note && <NotePanel text={item.note} onEdit={onEdit} />}
</div>
);
}
`;
  writeRaw('src/components/ItemRow.tsx', itemRow);
}

/* ═══════════════ 8. src/screens/PackScreen.tsx: items-center + фильтры из store ═══════════════ */
{
  let pack = read('src/screens/PackScreen.tsx');
  // 8.1. Деструктуризация: добавляем поля из store.
  pack = repExact(pack,
    'categoryOf, setPacked, bulkPack, openSheet',
    'categoryOf, setPacked, bulkPack, openSheet,\npackFiltersOpen, setPackFiltersOpen',
    'PackScreen: useApp фильтры');
  // 8.2. Убираем локальный useState.
  pack = repExact(pack,
    'const [filtersOpen, setFiltersOpen] = useState(true);',
    '/* 1.0.9: свёрнутость панели фильтров берём из store (сохраняется в localStorage). */',
    'PackScreen: useState фильтров');
  // 8.3. Верхняя строка — по центру, чтобы кнопка фильтра не цепляла флажок.
  pack = repExact(pack,
    'flex items-end justify-between gap-2',
    'flex items-center justify-between gap-2',
    'PackScreen: items-center');
  // 8.4. FilterToggle → store.
  pack = repExact(pack,
    'open={filtersOpen} active={filtersActive} onClick={() => setFiltersOpen((v) => !v)}',
    'open={packFiltersOpen} active={filtersActive} onClick={() => setPackFiltersOpen(!packFiltersOpen)}',
    'PackScreen: FilterToggle');
  pack = repExact(pack,
    "filtersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'",
    "packFiltersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'",
    'PackScreen: grid-rows');
  pack = repExact(pack,
    "filtersOpen ? 'visible opacity-100' : 'invisible opacity-0'",
    "packFiltersOpen ? 'visible opacity-100' : 'invisible opacity-0'",
    'PackScreen: visibility');
  if (pack !== null) writeRaw('src/screens/PackScreen.tsx', pack);
}

/* ═══════════════ 9. src/screens/CatalogScreen.tsx: фильтры из store ═══════════════ */
{
  let cat = read('src/screens/CatalogScreen.tsx');
  cat = repExact(cat,
    'setTake, openSheet, bulkTake, bulkDelete',
    'setTake, openSheet, bulkTake, bulkDelete,\ncatalogFiltersOpen, setCatalogFiltersOpen',
    'CatalogScreen: useApp фильтры');
  cat = repExact(cat,
    'const [filtersOpen, setFiltersOpen] = useState(true);',
    '/* 1.0.9: свёрнутость панели фильтров берём из store (сохраняется в localStorage). */',
    'CatalogScreen: useState фильтров');
  cat = repExact(cat,
    'open={filtersOpen} active={filtersActive} onClick={() => setFiltersOpen((v) => !v)}',
    'open={catalogFiltersOpen} active={filtersActive} onClick={() => setCatalogFiltersOpen(!catalogFiltersOpen)}',
    'CatalogScreen: FilterToggle');
  cat = repExact(cat,
    "filtersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'",
    "catalogFiltersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'",
    'CatalogScreen: grid-rows');
  cat = repExact(cat,
    "filtersOpen ? 'visible opacity-100' : 'invisible opacity-0'",
    "catalogFiltersOpen ? 'visible opacity-100' : 'invisible opacity-0'",
    'CatalogScreen: visibility');
  if (cat !== null) writeRaw('src/screens/CatalogScreen.tsx', cat);
}

/* ═══════════════ 10. src/screens/SettingsScreen.tsx: подвал 1.0.9 ═══════════════ */
{
  let settings = read('src/screens/SettingsScreen.tsx');
  settings = repExact(settings,
    'В дорогу · PWA 1.0.8 · офлайн-первый семейный чек-лист',
    'В дорогу · PWA 1.0.9 · офлайн-первый семейный чек-лист',
    'SettingsScreen: подвал');
  if (settings !== null) writeRaw('src/screens/SettingsScreen.tsx', settings);
}

/* ═══════════════ 11. PROJECT_PASSPORT.md: версия + ### v1.0.9 ═══════════════ */
{
  const PASSPORT = 'PROJECT_PASSPORT.md';
  let passport = fs.existsSync(path.join(ROOT, PASSPORT)) ? read(PASSPORT) : null;
  if (passport === null) {
    // Фолбэк: паспорта в корне нет — создаём каркас, чтобы журнал версий не потерялся.
    passport = 'Паспорт проекта: PWA «В дорогу» (`trip`)\n\n' +
      'Текущая стабильная версия:`1.0.8`\n\n' +
      '5. Журнал версий (Changelog)\n' +
      'Правило для LLM: При генерации любого нового патча `update-1.0.X.mjs` обязательно допиши блок новой версии сразу под этой строкой в корневом `PROJECT_PASSPORT.md`.\n';
  }
  // 11.1. Текущая версия в шапке.
  passport = repRe(passport,
    /Текущая стабильная версия:\s*`?1\.0\.\d+`?/,
    'Текущая стабильная версия:`1.0.9`',
    'Паспорт: текущая версия');
  // 11.2. Версия в заголовке раздела «Текущий функционал» (если есть).
  if (/на версии `?1\.0\.\d+`?\)/.test(passport)) {
    passport = passport.replace(/на версии `?1\.0\.\d+`?\)/, 'на версии `1.0.9`)');
  }
  // 11.3. Блок журнала версий — вставляем самым свежим (сразу после «Правило для LLM»).
  const V109 = [
    '### v1.0.9',
    '- **iPhone/Safari standalone без «уехавшей» шапки и пустой полосы снизу:** `apple-mobile-web-app-status-bar-style` = `black` (iOS сама резервирует зону под часы и Dynamic Island и никогда не рисует их поверх шапки); `html/body/#root` получили `height: -webkit-fill-available`, `margin/padding: 0` и `overflow: hidden`; добавлены классы `.ios-standalone-top` / `.ios-standalone-bottom`, которые в `@supports (-webkit-touch-callout: none)` + `@media (display-mode: standalone)` гарантируют отступы `max(14px, env(safe-area-inset-top))` и `max(12px, env(safe-area-inset-bottom))`; контейнер приложения — `fixed inset-0 h-full w-full` + `style={{ height: \'100%\' }}` без лишних обёрток.',
    '- **Длинные названия вещей читаются полностью:** в Каталоге и Сборах `truncate` заменён на `line-clamp-2 break-words leading-snug` (например, «Катушка Daiwa Infinity-5000» влезает в две строки); в Каталоге ряд стал компактнее (`gap-2`).',
    '- **Сборы — перестройка карточки:** название занимает всю ширину справа от чекбокса и больше не конкурирует с бейджем участника; компактный `AssigneeBadge` (`h-7 px-2.5 text-[11px]`) переехал в мета-строку справа (`ml-auto`) рядом с `#ID · Категория · Место`.',
    '- **Сборы — наложение кнопки фильтров на флажок устранено:** верхняя строка («ВЗЯЛИ: X / Y», бейдж «осталось N», `FilterToggle`) выровнена по центру (`items-center`), прогресс-бару `ProgressTrail` задан `mt-4` — чистый воздушный зазор.',
    '- **Память свёрнутости фильтров:** `catalogFiltersOpen` / `packFiltersOpen` вынесены в `store` и сохраняются в `localStorage` (`vd:filters:catalog`, `vd:filters:pack`, по умолчанию раскрыты) — состояние переживает смену вкладок и перезапуск PWA.',
    '- Инварианты сохранены: защита от кэша GitHub CDN (`RECENT_WINDOW = 90000` + слияние локальных событий в `pullRemote`), инлайновый градиент карточки погоды, генерация PNG только через `node:zlib`, `size?: string | number` + `Number(size)`.',
  ].join('\n') + '\n\n';
  const rulePos = passport.indexOf('Правило для LLM');
  if (rulePos >= 0) {
    const afterRule = passport.slice(rulePos);
    const em = afterRule.match(/\r?\n(?=(?:#{0,3}[ \t]*)?v1\.0\.\d+)/);
    if (em) {
      const insertPos = rulePos + em.index + em[0].length;
      passport = passport.slice(0, insertPos) + V109 + passport.slice(insertPos);
    } else {
      const lineEnd = passport.indexOf('\n', rulePos);
      const at = lineEnd === -1 ? passport.length : lineEnd + 1;
      passport = passport.slice(0, at) + '\n' + V109 + passport.slice(at);
    }
  } else {
    passport += '\n\n' + V109;
  }
  writeRaw(PASSPORT, passport);
}

/* ═══════════════ 12. Контрольные проверки ═══════════════ */
console.log('\nПроверки:');
function check(label, ok) { console.log((ok ? '  ✓ ' : '  ✗ ') + label); if (!ok) failed = true; }
{
  const pkg = read('package.json') || '';
  const html = read('index.html') || '';
  const css = read('src/index.css') || '';
  const app = read('src/App.tsx') || '';
  const chrome = read('src/components/Chrome.tsx') || '';
  const itemRow = read('src/components/ItemRow.tsx') || '';
  const pack = read('src/screens/PackScreen.tsx') || '';
  const cat = read('src/screens/CatalogScreen.tsx') || '';
  const store = read('src/store.tsx') || '';
  const settings = read('src/screens/SettingsScreen.tsx') || '';
  const passport = read('PROJECT_PASSPORT.md') || '';
  const tripWeather = read('src/components/TripWeather.tsx') || '';
  const icons = read('scripts/generate-icons.mjs') || '';
  const fishing = read('src/components/FishingIcons.tsx') || '';

  check('package.json: версия 1.0.9', /"version"\s*:\s*"1\.0\.9"/.test(pkg));
  check('index.html: статус-бар black', html.includes('content="black"') && !html.includes('black-translucent'));
  check('index.css: -webkit-fill-available + overflow hidden', css.includes('-webkit-fill-available') && /#root[^}]*overflow: hidden/.test(css));
  check('index.css: классы .ios-standalone-top/bottom', css.includes('.ios-standalone-top') && css.includes('.ios-standalone-bottom') && css.includes('display-mode: standalone'));
  check('App.tsx: fixed inset-0 h-full w-full + height 100%', app.includes('fixed inset-0 flex h-full w-full') && app.includes("style={{ height: '100%' }}"));
  check('Chrome.tsx: TopBar ios-standalone-top без инлайн paddingTop', chrome.includes('ios-standalone-top') && !chrome.includes('paddingTop'));
  check('Chrome.tsx: BottomNav ios-standalone-bottom без инлайн paddingBottom', chrome.includes('ios-standalone-bottom') && !chrome.includes('paddingBottom'));
  check('ItemRow: line-clamp-2 в названиях', (itemRow.match(/line-clamp-2/g) || []).length >= 2);
  check('ItemRow: компактный бейдж (h-7 / ml-auto)', itemRow.includes('h-7') && itemRow.includes('ml-auto'));
  check('ItemRow: CatalogRow gap-2', itemRow.includes('flex items-center gap-2'));
  check('PackScreen: items-center в шапке', pack.includes('flex items-center justify-between gap-2'));
  check('PackScreen: фильтры из store', pack.includes('packFiltersOpen') && !pack.includes('const [filtersOpen'));
  check('CatalogScreen: фильтры из store', cat.includes('catalogFiltersOpen') && !cat.includes('const [filtersOpen'));
  check('ui.tsx: ProgressTrail mt-4', (read('src/components/ui.tsx') || '').includes('relative mt-4 h-3 rounded-full bg-paper-200'));
  check('store: поля фильтров в Ctx и value', store.includes('catalogFiltersOpen: boolean') && store.includes('vd:filters:catalog') && store.includes('vd:filters:pack'));
  check('SettingsScreen: подвал 1.0.9', settings.includes('PWA 1.0.9'));
  check('Паспорт: версия 1.0.9 и блок ### v1.0.9', passport.includes('`1.0.9`') && passport.includes('### v1.0.9'));
  // Инварианты паспорта.
  check('Инвариант: защита от кэша GitHub CDN (90 с)', store.includes('RECENT_WINDOW = 90000') && /sortEvents\(dedupe\(\[\.\.\.snap\.events, \.\.\.localEvents\]\)\)/.test(store));
  check('Инвариант: инлайновый градиент погоды', tripWeather.includes('linear-gradient(135deg, #1b4332 0%, #0f291e 100%)'));
  check('Инвариант: генератор иконок без canvas', !/from '(canvas|sharp|@napi-rs)/.test(icons) && icons.includes("from 'node:zlib'"));
  check('Инвариант: размер иконок через Number(size)', fishing.includes('Number(size)'));
}

console.log('\n────────────────────────────────────────');
if (failed) {
  console.error('✗ Обновление завершилось с ошибками — см. сообщения выше.');
  process.exit(1);
}
console.log('Готово: обновлено файлов — ' + count);
console.log('Версия: 1.0.9');
console.log('────────────────────────────────────────');
console.log('\nДальше (по шагам, без &&):');
console.log('  npm run build      # tsc --noEmit + vite build');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nКак проверить полноэкранный режим на iPhone:');
console.log('  1. Откройте PWA в Safari → «Поделиться» → «На экран „Домой"».');
console.log('  2. Запустите с рабочего стола: шапка ниже часов/Dynamic Island, снизу нет пустой полосы.');
console.log('  3. Сверните/разверните фильтры на «Каталоге» и «Сборах», переключите вкладки,');
console.log('     закройте и снова откройте приложение — состояние панелей сохраняется.\n');