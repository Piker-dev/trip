#!/usr/bin/env node
/*
* update-1.1.0.mjs — мажорное обновление PWA «В дорогу» 1.0.9 → 1.1.0.
* Запуск:  node update-1.1.0.mjs   (в корне проекта, рядом с package.json)
*
* Адаптивный десктопный режим (от 1024px / `lg:`), мобильная версия НЕ затрагивается:
* 1. Полноэкранный каркас + боковая навигация (Sidebar) на ПК; шторки по центру на `lg:`.
* 2. Каталог на ПК — Excel-таблица (сортировка по колонкам, инлайн-редактирование, массовые действия).
* 3. Сборы на ПК — две колонки (липкий левый блок с погодой/фильтрами + списки справа).
*
* Инварианты паспорта сохранены: защита от кэша GitHub CDN (RECENT_WINDOW = 90000),
* инлайновый градиент погоды, генерация PNG только через node:zlib,
* size?: string | number + Number(size), iOS standalone-настройки.
*
* Новых npm-пакетов не требуется.
*/
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
console.error('Запустите update-1.1.0.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
process.exit(1);
}

let count = 0;
const errors = [];

/* Запись нового файла целиком. */
function write(rel, content) {
const full = path.join(ROOT, rel);
fs.mkdirSync(path.dirname(full), { recursive: true });
const text = content.replace(/^\n/, '');
fs.writeFileSync(full, text.endsWith('\n') ? text : text + '\n', 'utf8');
count++;
console.log('  + ' + rel);
}

/* Точечный патч: нормализуем CRLF→LF, проверяем ВСЕ якоря до внесения изменений.
Если хотя бы один якорь не найден — файл не трогаем целиком (защита от половинчатых правок). */
function patch(rel, replacements) {
const full = path.join(ROOT, rel);
if (!fs.existsSync(full)) { errors.push(rel + ': файл не найден'); return; }
let text = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
const missing = replacements.filter((r) => !text.includes(r.find));
if (missing.length) {
missing.forEach((m) => errors.push(rel + ': якорь не найден → ' + JSON.stringify(String(m.find).slice(0, 80))));
return;
}
for (const r of replacements) {
const idx = text.indexOf(r.find);
text = text.slice(0, idx) + r.replace + text.slice(idx + r.find.length);
}
fs.writeFileSync(full, text, 'utf8');
count++;
console.log('  ~ ' + rel);
}

console.log('\nВ дорогу — обновление до 1.1.0 (адаптивный Desktop)\n');

/* ═══════════════ package.json → 1.1.0 ═══════════════ */
{
const pkgPath = path.join(ROOT, 'package.json');
try {
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = '1.1.0';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
count++;
console.log('  ~ package.json (version 1.1.0)');
} catch (e) {
errors.push('package.json: не удалось обновить версию (' + e.message + ')');
}
}

/* ═══════════════ src/App.tsx: десктопный каркас (Sidebar + правая колонка) ═══════════════ */
patch('src/App.tsx', [
{
find: "import { BottomNav, StatusStrip, TopBar } from './components/Chrome';",
replace: "import { BottomNav, Sidebar, StatusStrip, TopBar } from './components/Chrome';"
},
{
find: 'sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]" style={{ height: \'100%\' }}>',
replace: 'sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)] lg:flex-row lg:max-w-none lg:max-h-none lg:rounded-none lg:border-0 lg:shadow-none" style={{ height: \'100%\' }}>'
},
{
find: '<TopBar />',
replace: '<Sidebar />\n<div className="relative flex min-w-0 flex-1 flex-col overflow-hidden lg:h-full">\n<TopBar />'
},
{
find: '<BottomNav />',
replace: '<BottomNav />\n</div>'
},
{
find: 'className="anim-rise pb-28"',
replace: 'className="anim-rise pb-28 lg:pb-8"'
}
]);

/* ═══════════════ src/components/Chrome.tsx: скрываем мобильную шапку/таб-бар на lg + Sidebar ═══════════════ */
const SIDEBAR = `
/* 1.1.0: боковая навигация для десктопа (>= 1024px). На мобильных скрыта. */
export function Sidebar() {
const { tab, setTab, items, gh, sync, pending, syncNow, online, theme, setTheme, me, openSheet } = useApp();
const taken = items.filter((i) => i.toTake);
const left = taken.filter((i) => !i.packed).length;
const syncing = sync.phase === 'syncing';
const p = me ? palette(me.color) : null;
const tabs: { id: Tab; label: string; icon: NavIcon; badge?: number }[] = [
{ id: 'pack', label: 'Сборы', icon: Backpack, badge: taken.length > 0 ? left : undefined },
{ id: 'catalog', label: 'Каталог', icon: WarehouseBoxesIcon },
{ id: 'settings', label: 'Настройки', icon: Settings }
];
return (
<aside className="hidden w-64 shrink-0 flex-col border-r border-paper-200 bg-paper-50 lg:flex">
<div className="flex items-center gap-3 px-5 pb-4 pt-6">
<span className="brand-chip grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
<CompassRoseIcon size={24} />
</span>
<div className="min-w-0 leading-tight">
<p className="font-display text-[15px] font-bold tracking-tight text-pine-950">В дорогу</p>
<p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-pine-400">сборы всей семьёй</p>
</div>
</div>
<nav className="flex-1 space-y-1 px-3" aria-label="Основная навигация">
{tabs.map((t) => {
const on = tab === t.id;
const I = t.icon;
return (
<button
key={t.id}
onClick={() => setTab(t.id)}
aria-current={on ? 'page' : undefined}
className={cx(
'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold transition active:scale-[.98]',
on ? 'bg-pine-600 text-white shadow-md shadow-pine-600/25' : 'text-mute-2 hover:bg-paper-100 hover:text-pine-700'
)}
>
<I size={18} />
<span className="flex-1 text-left">{t.label}</span>
{t.badge !== undefined && t.badge > 0 && (
<span className={cx('grid h-6 min-w-[24px] place-items-center rounded-full px-1.5 text-[11px] font-bold', on ? 'bg-white/20 text-white' : 'bg-trail-500 text-[#1c1917]')}>{t.badge}</span>
)}
</button>
);
})}
</nav>
<div className="space-y-2 border-t border-paper-200 px-3 py-4">
<button
onClick={() => (gh ? void syncNow() : openSheet({ type: 'sync' }))}
aria-label={gh ? 'Обновить данные' : 'Подключить GitHub'}
className={cx(
'flex w-full items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-[13px] font-bold transition active:scale-[.98]',
sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : gh ? 'border-pine-200 bg-pine-50 text-pine-700 hover:border-pine-300' : 'border-paper-200 bg-surface text-mute-2 hover:border-pine-300'
)}
>
{syncing ? <Spinner size={16} className="animate-spin" /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}
<span className="min-w-0 flex-1 truncate text-left">{gh ? 'Синхронизация' : 'Подключить GitHub'}</span>
{pending > 0 && (
<span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-trail-500 px-1 text-[10px] font-bold text-[#1c1917]">{pending}</span>
)}
</button>
<button
onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
className="flex w-full items-center gap-2.5 rounded-xl border-2 border-paper-200 bg-surface px-3 py-2.5 text-[13px] font-bold text-mute-2 transition hover:border-pine-300 active:scale-[.98]"
>
{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
<span className="flex-1 text-left">{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</span>
</button>
<button
onClick={() => openSheet({ type: 'profile' })}
aria-label="Сменить участника"
className="flex w-full items-center gap-2.5 rounded-xl border-2 border-paper-200 bg-surface px-3 py-2.5 text-[13px] font-bold transition hover:border-pine-300 active:scale-[.98]"
>
{me ? <Avatar user={me} size={24} /> : <span className="grid h-6 w-6 place-items-center rounded-full bg-paper-300 text-[10px] text-mute-3">?</span>}
<span className="min-w-0 flex-1 truncate text-left text-pine-950">{me?.name ?? 'Профиль'}</span>
</button>
</div>
</aside>
);
}
`.replace(/^\n/, '');

patch('src/components/Chrome.tsx', [
{
find: 'px-4 pb-2.5 backdrop-blur"',
replace: 'px-4 pb-2.5 backdrop-blur lg:hidden"'
},
{
find: 'bg-paper-50/95 backdrop-blur"',
replace: 'bg-paper-50/95 backdrop-blur lg:hidden"'
},
{
find: 'export function StatusStrip() {',
replace: SIDEBAR + '\nexport function StatusStrip() {'
}
]);

/* ═══════════════ src/components/ui.tsx: шторка → центрированный диалог на lg ═══════════════ */
patch('src/components/ui.tsx', [
{
find: "ease-[cubic-bezier(.22,1,.36,1)]',",
replace: "ease-[cubic-bezier(.22,1,.36,1)] lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-full lg:max-w-lg lg:max-h-[85vh] lg:rounded-3xl',"
},
{
find: 'className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300"',
replace: 'className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300 lg:hidden"'
}
]);

/* ═══════════════ src/components/CatalogTable.tsx (новый файл): Excel-таблица для ПК ═══════════════ */
write('src/components/CatalogTable.tsx', `
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Layers, Pencil, Trash2, X } from 'lucide-react';
import type { Category, Item } from '../types';
import { palette } from '../theme';
import { useApp } from '../store';
import { Btn, Icon } from './ui';
import { cx, things } from '../utils/format';
type SortKey = 'take' | 'code' | 'name' | 'category' | 'sub1' | 'sub2' | 'location' | 'trips' | 'note';
type EditField = 'name' | 'category' | 'sub1' | 'sub2' | 'location' | 'note';
/* 1.1.0: полноширинная таблица каталога в стиле Excel — только для экранов >= lg.
Сортировка по клику на заголовок, инлайн-редактирование ячеек, массовые действия. */
export function CatalogTable({ items, categories, locations, subCategories1, subCategories2, locationIconOf, onEdit }: {
items: Item[];
categories: Category[];
locations: string[];
subCategories1: string[];
subCategories2: string[];
locationIconOf: (name: string) => string;
onEdit: (id: string) => void;
}) {
const { updateItem, deleteItem, setTake, bulkTake, bulkDelete, bulkCategory, openSheet } = useApp();
const [sortKey, setSortKey] = useState<SortKey>('name');
const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
const [selected, setSelected] = useState<string[]>([]);
const [edit, setEdit] = useState<{ id: string; field: EditField; value: string } | null>(null);
const catOf = (id: string) => categories.find((c) => c.id === id);
const catName = (id: string) => catOf(id)?.name ?? '—';
const sorted = useMemo(() => {
const dir = sortDir === 'asc' ? 1 : -1;
const list = [...items];
list.sort((a, b) => {
let av: string | number = '';
let bv: string | number = '';
switch (sortKey) {
case 'take': av = a.toTake ? 1 : 0; bv = b.toTake ? 1 : 0; break;
case 'code': av = Number(a.code ?? 0); bv = Number(b.code ?? 0); break;
case 'name': av = a.name.toLowerCase(); bv = b.name.toLowerCase(); break;
case 'category': av = catName(a.category).toLowerCase(); bv = catName(b.category).toLowerCase(); break;
case 'sub1': av = (a.subCategory1 ?? '').toLowerCase(); bv = (b.subCategory1 ?? '').toLowerCase(); break;
case 'sub2': av = (a.subCategory2 ?? '').toLowerCase(); bv = (b.subCategory2 ?? '').toLowerCase(); break;
case 'location': av = a.location.toLowerCase(); bv = b.location.toLowerCase(); break;
case 'trips': av = a.tripsCount ?? 0; bv = b.tripsCount ?? 0; break;
case 'note': av = (a.note ?? '').toLowerCase(); bv = (b.note ?? '').toLowerCase(); break;
}
if (av < bv) return -1 * dir;
if (av > bv) return 1 * dir;
return 0;
});
return list;
}, [items, sortKey, sortDir, categories]);
const toggleSort = (k: SortKey) => {
if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
else { setSortKey(k); setSortDir('asc'); }
};
const allSelected = sorted.length > 0 && sorted.every((i) => selected.includes(i.id));
const toggleAll = () => setSelected(allSelected ? [] : sorted.map((i) => i.id));
const toggleOne = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const startEdit = (item: Item, field: EditField, value: string) => setEdit({ id: item.id, field, value });
const cancelEdit = () => setEdit(null);
const commitEdit = () => {
if (!edit) return;
const e = edit;
setEdit(null);
if (e.field === 'name') updateItem(e.id, { name: e.value });
else if (e.field === 'sub1') updateItem(e.id, { subCategory1: e.value });
else if (e.field === 'sub2') updateItem(e.id, { subCategory2: e.value });
else if (e.field === 'note') updateItem(e.id, { note: e.value });
};
const isEditing = (item: Item, field: EditField) => edit !== null && edit.id === item.id && edit.field === field;
/* Текстовая ячейка: клик → input (Enter/blur — сохранить, Escape — отмена). */
const textCell = (item: Item, field: EditField, value: string, valueClass: string, listId?: string) => {
if (isEditing(item, field)) {
return (
<input
autoFocus
value={edit!.value}
onChange={(ev) => setEdit({ id: item.id, field, value: ev.target.value })}
onBlur={commitEdit}
onKeyDown={(ev) => {
if (ev.key === 'Enter') { ev.preventDefault(); commitEdit(); }
else if (ev.key === 'Escape') cancelEdit();
}}
list={listId}
placeholder="—"
className="h-8 w-full min-w-[120px] rounded-lg border-2 border-pine-500 bg-surface px-2 text-[13px] text-pine-950 outline-none"
/>
);
}
return (
<button type="button" onClick={() => startEdit(item, field, value)} className={cx('block w-full rounded-md px-1 py-0.5 text-left leading-snug transition hover:bg-paper-100', valueClass)}>
{value || <span className="text-mute-1">—</span>}
</button>
);
};
const renderTh = (k: SortKey | null, label: string, extra?: string) => (
<th className={cx('sticky top-0 z-10 whitespace-nowrap border-b border-paper-200 bg-paper-100 px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-mute-2', extra)}>
{k ? (
<button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 uppercase tracking-wider transition hover:text-pine-600">
{label}
{sortKey === k && (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
</button>
) : label}
</th>
);
return (
<div className="overflow-hidden rounded-2xl border border-paper-200 bg-surface shadow-card">
<datalist id="vd-tbl-sub1">{subCategories1.map((o) => <option key={o} value={o} />)}</datalist>
<datalist id="vd-tbl-sub2">{subCategories2.map((o) => <option key={o} value={o} />)}</datalist>
{selected.length > 0 && (
<div className="flex flex-wrap items-center gap-2 border-b border-paper-200 bg-pine-50 px-4 py-2">
<span className="text-[12px] font-bold text-pine-800">Выбрано: {things(selected.length)}</span>
<Btn size="sm" onClick={() => { bulkTake(selected, true); setSelected([]); }}>В поездку</Btn>
<Btn size="sm" variant="soft" onClick={() => { bulkTake(selected, false); setSelected([]); }}>Убрать</Btn>
<Btn size="sm" variant="soft" icon={Layers} onClick={() => { openSheet({ type: 'bulk-category', ids: selected }); setSelected([]); }}>Категория</Btn>
<Btn size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
onClick={() => openSheet({ type: 'confirm', title: 'Удалить вещи?', text: 'Будет удалено ' + things(selected.length) + '. Действие можно отменить в уведомлении.', confirmLabel: 'Удалить', danger: true, onConfirm: () => { bulkDelete(selected); setSelected([]); } })}>
Удалить
</Btn>
<button type="button" onClick={() => setSelected([])} aria-label="Снять выделение" className="ml-auto grid h-7 w-7 place-items-center rounded-lg text-mute-2 transition hover:bg-paper-200">
<X size={14} />
</button>
</div>
)}
<div className="nice-scroll max-h-[75vh] overflow-auto">
<table className="w-full border-collapse text-[13px]">
<thead>
<tr>
<th className="sticky top-0 z-10 w-10 border-b border-paper-200 bg-paper-100 px-3 py-2.5">
<input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Выбрать все" className="h-4 w-4 accent-pine-600" />
</th>
{renderTh('take', 'В поездку')}
{renderTh('code', 'ID')}
{renderTh('name', 'Название')}
{renderTh('category', 'Категория')}
{renderTh('sub1', 'Подкатегория 1')}
{renderTh('sub2', 'Подкатегория 2')}
{renderTh('location', 'Место хранения')}
{renderTh('trips', 'Поездок')}
{renderTh('note', 'Комментарий')}
{renderTh(null, 'Действия', 'text-right')}
</tr>
</thead>
<tbody>
{sorted.length === 0 && (
<tr>
<td colSpan={11} className="px-4 py-10 text-center text-[13px] font-semibold text-mute-2">
Ничего не найдено — измените фильтры или добавьте вещь.
</td>
</tr>
)}
{sorted.map((item) => {
const c = catOf(item.category);
const cp = c ? palette(c.color) : null;
const sel = selected.includes(item.id);
return (
<tr key={item.id} className={cx('border-b border-paper-100 align-top transition-colors hover:bg-paper-50', sel && 'bg-pine-50/60')}>
<td className="px-3 py-2">
<input type="checkbox" checked={sel} onChange={() => toggleOne(item.id)} aria-label={'Выбрать ' + item.name} className="h-4 w-4 accent-pine-600" />
</td>
<td className="px-3 py-2">
<input type="checkbox" checked={item.toTake} onChange={() => setTake(item.id, !item.toTake)} aria-label={'Взять в поездку ' + item.name} className="h-4 w-4 accent-pine-600" />
</td>
<td className="whitespace-nowrap px-3 py-2 font-mono text-[12px] text-mute-2">{item.code ? '#' + item.code : '—'}</td>
<td className="min-w-[200px] px-3 py-2">{textCell(item, 'name', item.name, 'font-semibold text-pine-950')}</td>
<td className="px-3 py-2">
{isEditing(item, 'category') ? (
<select
autoFocus
value={item.category}
onChange={(ev) => { updateItem(item.id, { category: ev.target.value }); setEdit(null); }}
onBlur={() => setEdit(null)}
onKeyDown={(ev) => { if (ev.key === 'Escape') setEdit(null); }}
className="h-8 w-full rounded-lg border-2 border-pine-500 bg-surface px-1 text-[12px] outline-none"
>
{categories.map((cc) => <option key={cc.id} value={cc.id}>{cc.name}</option>)}
</select>
) : (
<button type="button" onClick={() => startEdit(item, 'category', item.category)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold transition hover:opacity-80" style={cp ? { background: cp.bg, color: cp.fg } : undefined}>
{c && <Icon name={c.icon} size={13} />}{catName(item.category)}
</button>
)}
</td>
<td className="min-w-[140px] px-3 py-2">{textCell(item, 'sub1', item.subCategory1 ?? '', 'text-mute-3', 'vd-tbl-sub1')}</td>
<td className="min-w-[140px] px-3 py-2">{textCell(item, 'sub2', item.subCategory2 ?? '', 'text-mute-3', 'vd-tbl-sub2')}</td>
<td className="px-3 py-2">
{isEditing(item, 'location') ? (
<select
autoFocus
value={item.location}
onChange={(ev) => { updateItem(item.id, { location: ev.target.value }); setEdit(null); }}
onBlur={() => setEdit(null)}
onKeyDown={(ev) => { if (ev.key === 'Escape') setEdit(null); }}
className="h-8 w-full rounded-lg border-2 border-pine-500 bg-surface px-1 text-[12px] outline-none"
>
{locations.map((l) => <option key={l} value={l}>{l}</option>)}
</select>
) : (
<button type="button" onClick={() => startEdit(item, 'location', item.location)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[#e6edf0] px-2 py-1 text-[12px] font-semibold text-[#244050] transition hover:opacity-80 dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={locationIconOf(item.location)} size={12} />{item.location}
</button>
)}
</td>
<td className="whitespace-nowrap px-3 py-2 text-mute-2">{(item.tripsCount ?? 0) > 0 ? '×' + item.tripsCount : '—'}</td>
<td className="min-w-[220px] px-3 py-2">{textCell(item, 'note', item.note ?? '', 'text-mute-3')}</td>
<td className="px-3 py-2">
<div className="flex items-center justify-end gap-1">
<button type="button" onClick={() => onEdit(item.id)} aria-label={'Редактировать в окне ' + item.name} className="grid h-8 w-8 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100 hover:text-pine-500">
<Pencil size={15} />
</button>
<button type="button" onClick={() => openSheet({ type: 'confirm', title: 'Удалить вещь?', text: '«' + item.name + '» будет удалена. Действие можно отменить в уведомлении.', confirmLabel: 'Удалить', danger: true, onConfirm: () => deleteItem(item.id) })} aria-label={'Удалить ' + item.name} className="grid h-8 w-8 place-items-center rounded-lg text-mute-1 transition hover:bg-danger-soft hover:text-danger-ink">
<Trash2 size={15} />
</button>
</div>
</td>
</tr>
);
})}
</tbody>
</table>
</div>
</div>
);
}
`);

/* ═══════════════ src/screens/CatalogScreen.tsx: ветка «таблица на ПК / карточки на мобильных» ═══════════════ */
patch('src/screens/CatalogScreen.tsx', [
{
find: "import { CatalogRow } from '../components/ItemRow';",
replace: "import { CatalogRow } from '../components/ItemRow';\nimport { CatalogTable } from '../components/CatalogTable';"
},
{
find: 'items, categories, locations, locationIconOf, views, saveView, deleteView,',
replace: 'items, categories, locations, locationIconOf, subCategories1, subCategories2, views, saveView, deleteView,'
},
{
find: '<div className="space-y-3 px-4 pb-24 pt-3">',
replace: '<div className="hidden px-4 pb-8 pt-3 lg:block">\n<CatalogTable\nitems={filtered}\ncategories={categories}\nlocations={locations}\nsubCategories1={subCategories1}\nsubCategories2={subCategories2}\nlocationIconOf={locationIconOf}\nonEdit={(id) => openSheet({ type: \'item\', id })}\n/>\n</div>\n<div className="space-y-3 px-4 pb-24 pt-3 lg:hidden">'
},
{
find: 'className="absolute left-3 right-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-paper-200 bg-surface p-2 shadow-2xl"',
replace: 'className="absolute left-3 right-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-paper-200 bg-surface p-2 shadow-2xl lg:hidden"'
}
]);

/* ═══════════════ src/screens/PackScreen.tsx: две колонки на ПК ═══════════════ */
patch('src/screens/PackScreen.tsx', [
{
find: '<div className="flex gap-2 px-4 pt-3">',
replace: '<div className="lg:grid lg:grid-cols-[400px_1fr] lg:items-start lg:gap-6">\n<div className="lg:sticky lg:top-4">\n<div className="flex gap-2 px-4 pt-3">'
},
{
find: 'className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur"',
replace: 'className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur lg:static lg:z-auto"'
},
{
find: '<div ref={flip.box} className="space-y-2 px-4 pt-3">',
replace: '</div>\n<div ref={flip.box} className="space-y-2 px-4 pt-3">'
},
{
find: '</p>\n)}\n</div>\n</div>\n);',
replace: '</p>\n)}\n</div>\n</div>\n</div>\n);'
}
]);

/* ═══════════════ src/screens/SettingsScreen.tsx: подвал 1.1.0 ═══════════════ */
patch('src/screens/SettingsScreen.tsx', [
{
find: 'В дорогу · PWA 1.0.9 · офлайн-первый семейный чек-лист',
replace: 'В дорогу · PWA 1.1.0 · офлайн-первый семейный чек-лист'
}
]);

/* ═══════════════ PROJECT_PASSPORT.md: версия 1.1.0 + запись в журнале ═══════════════ */
{
const passportPath = path.join(ROOT, 'PROJECT_PASSPORT.md');
let passport = '';
if (fs.existsSync(passportPath)) {
passport = fs.readFileSync(passportPath, 'utf8');
} else {
passport = 'Паспорт проекта: PWA «В дорогу» (`trip`)\nТекущая стабильная версия:`1.0.9`\nАвтор и владелец продукта:`Piker-dev`\n\n' +
'2. Текущий функционал (на версии `1.0.9`)\n\n' +
'5. Журнал версий (Changelog)\n' +
'Правило для LLM: При генерации любого нового патча `update-1.0.X.mjs` обязательно допиши блок новой версии сразу под этой строкой в корневом `PROJECT_PASSPORT.md`.\n';
}
/* Текущая стабильная версия. */
passport = passport.replace(/Текущая стабильная версия:\s*`[^`]*`/, 'Текущая стабильная версия:`1.1.0`');
/* Заголовок раздела «Текущий функционал (на версии ...)». */
passport = passport.replace(/на версии `[^`]*`\)/, 'на версии `1.1.0`)');
/* Ссылки на капсулу проекта в разделе 4. */
passport = passport.split('PROJECT_PASSPORT-1.0.9.md').join('PROJECT_PASSPORT-1.1.0.md');
passport = passport.split('snapshot-1.0.9.mjs').join('snapshot-1.1.0.mjs');
/* Блок журнала версий — вставляем самым свежим (сразу после «Правило для LLM»). */
const V110 = [
'### v1.1.0',
'- **Адаптивный десктопный режим (≥1024px / `lg:`), мобильная версия не изменена.** На ПК контейнер разворачивается на всю ширину окна (`lg:max-w-none lg:max-h-none lg:rounded-none lg:border-0`) в двухколоночный макет: слева фиксированный `Sidebar` (`lg:w-64`) — логотип, вкладки «Сборы» (со счётчиком оставшихся вещей), «Каталог», «Настройки», кнопка синхронизации с очередью, переключатель темы и профиль участника; справа рабочая область. Мобильные `TopBar`/`BottomNav` на `lg:` скрыты (`lg:hidden`), до `lg:` всё по-прежнему.',
'- **Шторки на ПК** (`ui.tsx` → `Sheet`): до `lg:` выезжают снизу, на `lg:` — центрированное диалоговое окно (`lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:max-w-lg lg:rounded-3xl`), «ручка» скрыта.',
'- **Каталог на ПК — таблица в стиле Excel** (новый `src/components/CatalogTable.tsx`): липкая шапка, сортировка по клику на любой заголовок (В поездку, ID, Название, Категория, Подкатегория 1/2, Место хранения, Поездок, Комментарий) со стрелкой направления; инлайн-редактирование прямо в ячейке — Название/Подкатегории/Комментарий превращаются в `<input>` (`<datalist>` для подкатегорий, Enter/blur — сохранить, Escape — отмена), Категория/Место — в `<select>` с мгновенным сохранением; чекбокс «Выбрать все» и массовые действия (в поездку / убрать, смена категории, удаление). На `< lg` по-прежнему рендерится список карточек.',
'- **Сборы на ПК — две колонки** (`lg:grid lg:grid-cols-[400px_1fr]`): слева липкий блок (`lg:sticky lg:top-4`) с кнопками архива/завершения, карточкой погоды, прогресс-баром и фильтрами; справа списки «Осталось собрать» и «Собрано» на всю ширину.',
'- Архитектурные инварианты сохранены: защита от кэша GitHub CDN (`RECENT_WINDOW = 90000` + слияние локальных событий в `pullRemote`), инлайновый градиент карточки погоды, генерация PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS standalone-настройки (`black`, `.ios-standalone-top/-bottom`, `-webkit-fill-available`).'
].join('\n');
const ruleIdx = passport.indexOf('Правило для LLM');
if (ruleIdx >= 0) {
let lineEnd = passport.indexOf('\n', ruleIdx);
if (lineEnd === -1) lineEnd = passport.length;
passport = passport.slice(0, lineEnd + 1) + '\n' + V110 + '\n' + passport.slice(lineEnd + 1);
} else {
passport += '\n\n' + V110 + '\n';
}
fs.writeFileSync(passportPath, passport, 'utf8');
count++;
console.log('  ~ PROJECT_PASSPORT.md (версия 1.1.0 + блок ### v1.1.0)');
}

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => {
const p = path.join(ROOT, rel);
return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
};
const checks = [
['App.tsx: Sidebar + правая колонка + lg-классы каркаса',
() => read('src/App.tsx').includes('import { BottomNav, Sidebar, StatusStrip, TopBar }') &&
read('src/App.tsx').includes('<Sidebar />') &&
read('src/App.tsx').includes('lg:flex-row lg:max-w-none')],
['Chrome.tsx: Sidebar определён, TopBar/BottomNav скрыты на lg',
() => read('src/components/Chrome.tsx').includes('export function Sidebar()') &&
read('src/components/Chrome.tsx').includes('backdrop-blur lg:hidden')],
['ui.tsx: шторка центрируется на lg',
() => read('src/components/ui.tsx').includes('lg:max-w-lg lg:max-h-[85vh] lg:rounded-3xl')],
['CatalogTable.tsx создан (сортировка + инлайн-редактирование)',
() => read('src/components/CatalogTable.tsx').includes('export function CatalogTable') &&
read('src/components/CatalogTable.tsx').includes('toggleSort') &&
read('src/components/CatalogTable.tsx').includes('commitEdit')],
['CatalogScreen: таблица на lg, карточки на мобильных',
() => read('src/screens/CatalogScreen.tsx').includes('import { CatalogTable }') &&
read('src/screens/CatalogScreen.tsx').includes('hidden px-4 pb-8 pt-3 lg:block') &&
read('src/screens/CatalogScreen.tsx').includes('space-y-3 px-4 pb-24 pt-3 lg:hidden')],
['PackScreen: двухколоночный макет на lg',
() => read('src/screens/PackScreen.tsx').includes('lg:grid lg:grid-cols-[400px_1fr]') &&
read('src/screens/PackScreen.tsx').includes('lg:sticky lg:top-4')],
['Инвариант: защита от кэша GitHub CDN (90 с) не тронута',
() => read('src/store.tsx').includes('RECENT_WINDOW = 90000') &&
/sortEvents\(dedupe\(\[\.\.\.snap\.events, \.\.\.localEvents\]\)\)/.test(read('src/store.tsx'))],
['Инвариант: инлайновый градиент погоды не тронут',
() => read('src/components/TripWeather.tsx').includes('linear-gradient(135deg, #1b4332 0%, #0f291e 100%)')],
['Инвариант: генератор иконок без canvas (только node:zlib)',
() => !/from '(canvas|sharp|@napi-rs)/.test(read('scripts/generate-icons.mjs')) &&
read('scripts/generate-icons.mjs').includes("from 'node:zlib'")],
['Инвариант: типизация иконок size?: string | number + Number(size)',
() => read('src/components/FishingIcons.tsx').includes('size?: string | number') &&
read('src/components/FishingIcons.tsx').includes('Number(size)')],
['Инвариант: iOS standalone-настройки сохранены',
() => read('index.html').includes('content="black"') &&
read('src/index.css').includes('.ios-standalone-top') &&
read('src/index.css').includes('-webkit-fill-available')],
['SettingsScreen: подвал 1.1.0',
() => read('src/screens/SettingsScreen.tsx').includes('PWA 1.1.0')],
['package.json: версия 1.1.0',
() => { try { return JSON.parse(read('package.json')).version === '1.1.0'; } catch { return false; } }],
['PROJECT_PASSPORT.md: версия 1.1.0 и блок ### v1.1.0',
() => {
const t = read('PROJECT_PASSPORT.md');
return /Текущая стабильная версия:\s*`1\.1\.0`/.test(t) && t.includes('### v1.1.0');
}]
];
let failedChecks = 0;
console.log('\nПроверки:');
for (const c of checks) {
let ok = false;
try { ok = c[1](); } catch { ok = false; }
console.log((ok ? '  ✓ ' : '  ✗ ') + c[0]);
if (!ok) failedChecks++;
}

/* ═══════════════ финал ═══════════════ */
console.log('\n────────────────────────────────────────');
if (errors.length) {
console.error('✗ Ошибки при наложении патча (файлы не изменены для указанных блоков):');
errors.forEach((e) => console.error('   - ' + e));
}
if (failedChecks) {
console.error('✗ Не прошло проверок: ' + failedChecks);
}
if (errors.length || failedChecks) {
process.exit(1);
}
console.log('Готово: обновлено/создано файлов — ' + count);
console.log('Версия: 1.1.0');
console.log('────────────────────────────────────────');
console.log('\nДальше (по шагам, без &&):');
console.log('  npm run build      # tsc --noEmit + vite build');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nКак проверить десктопный режим:');
console.log('  1. Откройте в браузере шире 1024px — слева боковая панель, мобильной шапки/таб-бара нет.');
console.log('  2. Вкладка «Каталог» — таблица: кликайте по заголовкам для сортировки, кликайте по ячейкам для правки.');
console.log('  3. Вкладка «Сборы» — слева липкий блок с погодой и фильтрами, справа списки вещей.');
console.log('  4. Сузьте окно до <1024px — вернётся прежний мобильный интерфейс без изменений.\n');