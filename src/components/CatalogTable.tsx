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
<div className="overflow-hidden rounded-2xl border border-paper-200 bg-surface shadow-card lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
<datalist id="vd-tbl-sub1">{subCategories1.map((o) => <option key={o} value={o} />)}</datalist>
<datalist id="vd-tbl-sub2">{subCategories2.map((o) => <option key={o} value={o} />)}</datalist>
{selected.length > 0 && (
<div className="flex flex-wrap items-center gap-2 border-b border-paper-200 bg-pine-50 px-4 py-2 lg:shrink-0">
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
<div className="nice-scroll max-h-[75vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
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
