import { useMemo, useState } from 'react';
import {
ArrowDownUp, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown,
ListChecks, MapPin, Plus, Search, Trash2, X
} from 'lucide-react';
import { useApp } from '../store';
import type { CatalogSort, Category } from '../types';
import { palette } from '../theme';
import { ActionLink, Btn, Chip, EmptyState, FilterToggle, Icon, IconBtn, LocChip, Select, SubChip } from '../components/ui';
import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';
import { CatalogRow } from '../components/ItemRow';
import { CatalogTable } from '../components/CatalogTable';
import { cx, things } from '../utils/format';
const uniqSorted = (values: (string | undefined)[]): string[] =>
[...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'ru'));
export function CatalogScreen({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
const {
items, categories, locations, locationIconOf, subCategories1, subCategories2, clearAllToTake,
setTake, openSheet, bulkTake, bulkDelete,
catalogFiltersOpen, setCatalogFiltersOpen
} = useApp();
const [category, setCategory] = useState('all');
const [sub1, setSub1] = useState('all');
const [sub2, setSub2] = useState('all');
const [location, setLocation] = useState('all');
const [sort, setSort] = useState<CatalogSort>('category');
/* 1.0.8: панель фильтров можно свернуть кнопкой рядом с поиском. */
/* 1.0.9: свёрнутость панели фильтров берём из store (сохраняется в localStorage). */
const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const [selectMode, setSelectMode] = useState(false);
const [selected, setSelected] = useState<string[]>([]);
const baseFiltered = useMemo(() => {
const q = query.trim().toLowerCase();
return items.filter((i) => {
const hay = (i.name + ' ' + i.note + ' ' + i.location + ' ' + (i.code ?? '') + ' ' +
(i.subCategory1 ?? '') + ' ' + (i.subCategory2 ?? '')).toLowerCase();
const okQ = !q || hay.includes(q);
const okC = category === 'all' || i.category === category;
const okL = location === 'all' || i.location === location;
return okQ && okC && okL;
});
}, [items, query, category, location]);
const filtered = useMemo(() => baseFiltered.filter((i) =>
(sub1 === 'all' || (i.subCategory1 ?? '') === sub1) &&
(sub2 === 'all' || (i.subCategory2 ?? '') === sub2)
), [baseFiltered, sub1, sub2]);
const catScoped = useMemo(() => items.filter((i) => category === 'all' || i.category === category), [items, category]);
const sub1Options = useMemo(() => uniqSorted(catScoped.map((i) => i.subCategory1)), [catScoped]);
const sub2Options = useMemo(() => uniqSorted(catScoped.map((i) => i.subCategory2)), [catScoped]);
const sub1Base = useMemo(() => baseFiltered.filter((i) => sub2 === 'all' || (i.subCategory2 ?? '') === sub2), [baseFiltered, sub2]);
const sub2Base = useMemo(() => baseFiltered.filter((i) => sub1 === 'all' || (i.subCategory1 ?? '') === sub1), [baseFiltered, sub1]);
const countSub1 = (v: string) => sub1Base.filter((i) => (i.subCategory1 ?? '') === v).length;
const countSub2 = (v: string) => sub2Base.filter((i) => (i.subCategory2 ?? '') === v).length;
/* 1.1.5: чипы подкатегорий с 0 вещей скрыты; активный чип остаётся, чтобы его можно было отжать. */
const sub1Visible = sub1Options.filter((s) => sub1 === s || countSub1(s) > 0);
const sub2Visible = sub2Options.filter((s) => sub2 === s || countSub2(s) > 0);
const sorted = useMemo(() => {
const catIndex = (id: string) => {
const i = categories.findIndex((c) => c.id === id);
return i < 0 ? 999 : i;
};
const list = [...filtered];
if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
else if (sort === 'take') list.sort((a, b) => Number(b.toTake) - Number(a.toTake) || a.name.localeCompare(b.name, 'ru'));
else if (sort === 'location') list.sort((a, b) => a.location.localeCompare(b.location, 'ru') || a.name.localeCompare(b.name, 'ru'));
else if (sort === 'popular') list.sort((a, b) => (b.tripsCount ?? 0) - (a.tripsCount ?? 0) || a.name.localeCompare(b.name, 'ru'));
else list.sort((a, b) => catIndex(a.category) - catIndex(b.category) || a.name.localeCompare(b.name, 'ru'));
return list;
}, [filtered, sort, categories]);
const groups = useMemo(() => {
if (sort !== 'category') {
const all: Category & { list: typeof sorted } = { id: '__all', name: 'Результаты', icon: 'tag', color: 'cyan', list: sorted };
return [all];
}
return categories
.map((c) => ({ ...c, list: sorted.filter((i) => i.category === c.id) }))
.filter((g) => g.list.length > 0);
}, [sorted, sort, categories]);
const allCollapsed = groups.length > 0 && groups.every((g) => collapsed[g.id]);
/* 1.1.5: число активных условий для кнопки «Сбросить · N». */
const activeFilterCount = (query.trim() ? 1 : 0) + (category !== 'all' ? 1 : 0) + (sub1 !== 'all' ? 1 : 0) + (sub2 !== 'all' ? 1 : 0) + (location !== 'all' ? 1 : 0) + (sort !== 'category' ? 1 : 0);
const filtersActive = activeFilterCount > 0;
const takenCount = items.filter((i) => i.toTake).length;
const toggleGroup = (id: string) => setCollapsed((m) => ({ ...m, [id]: !m[id] }));
const toggleAll = () => setCollapsed(allCollapsed ? {} : Object.fromEntries(groups.map((g) => [g.id, true])));
const toggleSelect = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const exitSelect = () => { setSelectMode(false); setSelected([]); };
const resetFilters = () => {
setQuery(''); setCategory('all'); setSub1('all'); setSub2('all');
setLocation('all'); setSort('category'); setCollapsed({});
};
const pickCategory = (id: string) => {
setCategory(id);
setSub1('all');
setSub2('all');
setCollapsed((m) => (id === 'all' ? m : { ...m, [id]: false }));
};
return (
<div className="lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-4">
<div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4 lg:shrink-0">
<div className="min-w-0">
<h1 className="font-display text-lg font-bold text-pine-950">База вещей</h1>
<p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-mute-2">
<span>{things(items.length)} · категорий: {categories.length} · в поездку: {takenCount}</span>
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="lg:hidden" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
</p>
</div>
<div className="flex shrink-0 items-center gap-1">
<span className="lg:hidden"><IconBtn icon={ListChecks} label={selectMode ? 'Выйти из выбора' : 'Выбрать несколько'} active={selectMode}
onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} /></span>
{groups.length > 1 && (
<span className="lg:hidden"><IconBtn icon={allCollapsed ? ChevronsUpDown : ChevronsDownUp} label={allCollapsed ? 'Развернуть все' : 'Свернуть все'} onClick={toggleAll} /></span>
)}
</div>
</div>
<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-1 backdrop-blur lg:static lg:z-auto lg:shrink-0">
{/* Поиск + компактная кнопка сворачивания фильтров справа. */}
<div className="flex items-center gap-2">
<div className="relative min-w-0 flex-1">
<Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
<input
value={query}
onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim()) setCollapsed({}); }}
placeholder="Поиск по базе, номеру и заметкам…"
aria-label="Поиск по базе"
className="h-11 w-full rounded-xl border-2 border-paper-200 bg-surface pl-9 pr-9 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500"
/>
{query && (
<button onClick={() => setQuery('')} aria-label="Очистить поиск" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-mute-1 hover:text-pine-500">
<X size={16} />
</button>
)}
</div>
<FilterToggle open={catalogFiltersOpen} active={filtersActive} onClick={() => setCatalogFiltersOpen(!catalogFiltersOpen)} />
{/* 1.1.7: на ПК добавление вещи — горизонтальная кнопка в одну строку с поиском и фильтрами. */}
<Btn className="hidden shrink-0 lg:inline-flex" icon={Plus}
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}>
Добавить вещь
</Btn>
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="hidden shrink-0 lg:inline-flex" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
</div>
{/* Сворачиваемая панель: сортировка + все ленты чипов + сохранённые виды. */}
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', catalogFiltersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', catalogFiltersOpen ? 'visible opacity-100' : 'invisible opacity-0')}>
<div className="mt-2 flex min-w-0 items-center gap-2" title="Сортировка списка">
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-paper-200 bg-surface text-mute-2" aria-hidden="true">
<ArrowDownUp size={15} />
</span>
<div className="relative min-w-0 flex-1">
<Select value={sort} onChange={(e) => setSort(e.target.value as CatalogSort)} aria-label="Сортировка" className="w-full min-w-0 max-w-full pr-9">
<option value="popular">По популярности</option>
<option value="take">Сначала в поездке</option>
<option value="name">По названию</option>
<option value="category">По категориям</option>
<option value="location">По месту хранения</option>
</Select>
<ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mute-1" />
</div>
{filtersActive && (
<ActionLink onClick={resetFilters} className="shrink-0" title="Сбросить поиск и фильтры">
<X size={11} />Сбросить · {activeFilterCount}
</ActionLink>
)}
</div>
<div className="no-scrollbar -mx-4 mt-2 flex items-start gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-pine-400" /></span>
<Chip active={category === 'all'} onClick={() => pickCategory('all')} count={items.length} icon="tag">Все</Chip>
{categories.map((c) => (
<Chip key={c.id} active={category === c.id} icon={c.icon} count={items.filter((i) => i.category === c.id).length}
onClick={() => pickCategory(c.id)}>
{c.name}
</Chip>
))}
</div>
{sub1Visible.length > 0 && (
<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Подкатегория 1">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap">
<SubChip active={sub1 === 'all'} label="Все" count={sub1Base.length} onClick={() => setSub1('all')} />
{sub1Visible.map((s) => (
<SubChip key={s} active={sub1 === s} label={s} count={countSub1(s)} onClick={() => setSub1(sub1 === s ? 'all' : s)} />
))}
</div>
</div>
)}
{sub2Visible.length > 0 && (
<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Подкатегория 2">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap">
<SubChip active={sub2 === 'all'} label="Все" count={sub2Base.length} onClick={() => setSub2('all')} />
{sub2Visible.map((s) => (
<SubChip key={s} active={sub2 === s} label={s} count={countSub2(s)} onClick={() => setSub2(sub2 === s ? 'all' : s)} />
))}
</div>
</div>
)}
<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Места хранения">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap">
<LocChip active={location === 'all'} onClick={() => setLocation('all')} icon="pin">Везде</LocChip>
{locations.map((l) => (
<LocChip key={l} active={location === l} icon={locationIconOf(l)}
count={items.filter((i) => i.location === l).length} onClick={() => setLocation(l)}>
{l}
</LocChip>
))}
</div>
</div>
</div>
</div>
</div>
<div className="hidden px-4 pt-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto">
<CatalogTable
items={filtered}
categories={categories}
locations={locations}
subCategories1={subCategories1}
subCategories2={subCategories2}
locationIconOf={locationIconOf}
onEdit={(id) => openSheet({ type: 'item', id })}
/>
</div>
<div className="space-y-3 px-4 pb-24 pt-3 lg:hidden">
{selectMode && (
<div className="anim-rise flex items-center gap-2 rounded-xl border-2 border-pine-300 bg-pine-50 px-3 py-2">
<CheckCheck size={15} className="shrink-0 text-pine-500" />
<p className="min-w-0 flex-1 text-[12px] font-bold text-pine-800">Выбрано: {selected.length}</p>
<button onClick={() => setSelected(sorted.map((i) => i.id))} className="text-[11px] font-bold text-pine-500 underline underline-offset-2">Все</button>
<button onClick={exitSelect} className="text-[11px] font-bold text-mute-2 underline underline-offset-2">Готово</button>
</div>
)}
{sorted.length === 0 && (
<EmptyState
icon={Search}
title={query.trim() ? 'Не нашлось «' + query.trim() + '»' : 'Здесь пока пусто'}
text="Измените фильтры или добавьте вещь — она сразу появится в базе и будет доступна для сборов."
action={query.trim() ? 'Добавить «' + query.trim() + '»' : 'Добавить вещь'}
onAction={() => openSheet({ type: 'item', presetName: query.trim(), presetCategory: category !== 'all' ? category : undefined })}
action2={filtersActive ? 'Сбросить фильтры' : undefined}
onAction2={filtersActive ? resetFilters : undefined}
/>
)}
{groups.map((g) => {
const isCollapsed = Boolean(collapsed[g.id]);
const p = palette(g.color);
const inTrip = g.list.filter((i) => i.toTake).length;
return (
<section key={g.id} aria-label={g.name}>
<h2>
<button
onClick={() => toggleGroup(g.id)}
aria-expanded={!isCollapsed}
className={cx('flex w-full items-center gap-2 rounded-xl border-2 px-1.5 py-1.5 text-left transition active:scale-[.99]',
isCollapsed ? 'border-paper-200 bg-surface/70 hover:border-pine-300' : 'border-transparent hover:bg-paper-100/70')}
>
<span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
<Icon name={g.icon} size={15} />
</span>
<span className="min-w-0 flex-1">
<span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
<span className="text-[13px] font-bold text-pine-900">{g.name}</span>
<span className="text-[11px] font-semibold text-mute-1">{inTrip}/{g.list.length} в поездке</span>
</span>
{isCollapsed && <span className="mt-0.5 block truncate text-[11px] font-medium text-mute-2">{g.list.map((i) => i.name).join(' · ')}</span>}
</span>
<span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 transition-colors',
isCollapsed ? 'border-pine-200 bg-pine-100 text-pine-500' : 'border-paper-200 bg-surface text-mute-2')}>
<ChevronDown size={16} className={cx('transition-transform duration-300', !isCollapsed && 'rotate-180')} />
</span>
</button>
</h2>
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', isCollapsed ? 'invisible opacity-0' : 'visible opacity-100')}>
<div className="space-y-2 pb-0.5 pt-1.5">
{g.list.map((item, i) => (
<CatalogRow
key={item.id}
item={item}
category={categories.find((c) => c.id === item.category) ?? categories[0]}
index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onEdit={() => openSheet({ type: 'item', id: item.id })}
onToggleTake={() => setTake(item.id, !item.toTake)}
selectMode={selectMode}
selected={selected.includes(item.id)}
onSelect={() => toggleSelect(item.id)}
/>
))}
</div>
</div>
</div>
</section>
);
})}
{sorted.length > 0 && (
<p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-semibold text-mute-1">
<Plus size={12} />Новые вещи добавляются кнопкой «+» внизу
</p>
)}
</div>
{selectMode && selected.length > 0 && (
<div className="absolute left-3 right-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-paper-200 bg-surface p-2 shadow-2xl lg:hidden" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
<span className="px-1 text-[12px] font-bold text-pine-800">{things(selected.length)}</span>
<Btn size="sm" onClick={() => { bulkTake(selected, true); exitSelect(); }}>В поездку</Btn>
<Btn size="sm" variant="soft" onClick={() => { bulkTake(selected, false); exitSelect(); }}>Убрать</Btn>
<Btn size="sm" variant="soft" icon={Layer3Icon} onClick={() => openSheet({ type: 'bulk-category', ids: selected })}>Категория</Btn>
<Btn size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить вещи?',
text: 'Будет удалено ' + things(selected.length) + '. Действие можно отменить в уведомлении.',
confirmLabel: 'Удалить',
danger: true,
onConfirm: () => { bulkDelete(selected); exitSelect(); }
})}>
Удалить
</Btn>
</div>
)}
{!selectMode && (
<div className="absolute right-4 z-30 flex items-center gap-2.5 bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:hidden">
<button
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}
aria-label="Добавить вещь"
title="Добавить вещь"
className="grid h-13 w-13 place-items-center rounded-full bg-pine-700 text-white shadow-xl shadow-black/40 transition hover:bg-pine-600 active:scale-95"
>
<Plus size={24} strokeWidth={2.5} />
</button>
</div>
)}
</div>
);
}
