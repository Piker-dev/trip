import { useMemo, useRef, useState } from 'react';
import {
Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sailboat, UserCheck, UserPlus, Users, X
} from 'lucide-react';
import { useApp } from '../store';
import { palette } from '../theme';
import { ActionLink, Avatar, Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';
import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';
import { PackRow } from '../components/ItemRow';
import { TripWeather } from '../components/TripWeather';
import { useFlip } from '../utils/useFlip';
import { cx, plural, things } from '../utils/format';
import type { Item } from '../types';
type PackFilter = 'all' | 'mine' | 'none';
const uniqSorted = (values: (string | undefined)[]): string[] =>
[...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'ru'));
export function PackScreen({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const {
items, categories, users, me, locations, locationIconOf, trips,
categoryOf, setPacked, bulkPack, openSheet,
packFiltersOpen, setPackFiltersOpen
} = useApp();
const [filter, setFilter] = useState<PackFilter>('all');
/* 1.1.4: быстрый фильтр по участнику — клик по бейджу под шкалой прогресса. */
const [personFilter, setPersonFilter] = useState<string | null>(null);
const [tagCats, setTagCats] = useState<string[]>([]);
const [tagSub1, setTagSub1] = useState<string[]>([]);
const [tagSub2, setTagSub2] = useState<string[]>([]);
const [tagLocs, setTagLocs] = useState<string[]>([]);
/* 1.0.8: блок фильтров под прогресс-баром можно свернуть. */
/* 1.0.9: свёрнутость панели фильтров берём из store (сохраняется в localStorage). */
const [collapsedPacked, setCollapsedPacked] = useState(false);
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const scrollRaf = useRef(0);
const taken = items.filter((i) => i.toTake);
const packedTotal = taken.filter((i) => i.packed).length;
const total = taken.length;
const done = total > 0 && packedTotal === total;
const unassigned = taken.filter((i) => !i.assignedTo).length;
const activeCats = tagCats.filter((id) => categories.some((c) => c.id === id));
const hashOn = activeCats.length > 0 || tagSub1.length > 0 || tagSub2.length > 0 || tagLocs.length > 0;
const filtersActive = filter !== 'all' || hashOn || personFilter !== null;
/* 1.1.5: число активных условий для кнопки «Сбросить · N». */
const activeFilterCount = (filter !== 'all' ? 1 : 0) + (personFilter !== null ? 1 : 0) + activeCats.length + tagSub1.length + tagSub2.length + tagLocs.length;
const catOk = (cat: string) => !activeCats.length || activeCats.includes(cat);
const sub1Ok = (i: Item) => !tagSub1.length || tagSub1.includes(i.subCategory1 ?? '');
const sub2Ok = (i: Item) => !tagSub2.length || tagSub2.includes(i.subCategory2 ?? '');
const locOk = (loc: string) => !tagLocs.length || tagLocs.includes(loc);
const segOk = (i: Item) => {
if (personFilter !== null) return i.assignedTo === personFilter;
return filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo;
};
const hashBase = taken.filter((i) => catOk(i.category) && sub1Ok(i) && sub2Ok(i) && locOk(i.location));
const counts = {
all: hashBase.length,
mine: hashBase.filter((i) => i.assignedTo === me?.id).length,
none: hashBase.filter((i) => !i.assignedTo).length
};
const subScope = taken.filter((i) => catOk(i.category));
const sub1Options = uniqSorted(subScope.map((i) => i.subCategory1));
const sub2Options = uniqSorted(subScope.map((i) => i.subCategory2));
const catOrder = (id: string) => {
const i = categories.findIndex((c) => c.id === id);
return i < 0 ? 999 : i;
};
const active = useMemo(
() => hashBase
.filter((i) => !i.packed && segOk(i))
.sort((a, b) =>
Number(Boolean(a.assignedTo)) - Number(Boolean(b.assignedTo)) ||
catOrder(a.category) - catOrder(b.category) ||
a.name.localeCompare(b.name, 'ru')
),
[hashBase, filter, personFilter, me, categories]
);
const packedList = useMemo(
() => hashBase.filter((i) => i.packed && segOk(i)).sort((a, b) => catOrder(a.category) - catOrder(b.category)),
[hashBase, filter, personFilter, me, categories]
);
const shown = active.length + packedList.length;
const cleared = hashOn && shown > 0 && active.length === 0;
const tagLabel = [
...activeCats.map((id) => '#' + categoryOf(id).name),
...tagSub1.map((s) => '#' + s),
...tagSub2.map((s) => '#' + s),
...tagLocs.map((l) => '#' + l)
].join(' + ');
const flipKey = active.map((i) => i.id).join('|') + '#' +
(collapsedPacked ? '' : packedList.map((i) => i.id).join('|')) + '#' +
(noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagSub1.join(',') + '#' + tagSub2.join(',') + '#' + tagLocs.join(',') + '#' + (personFilter ?? '');
const flip = useFlip(flipKey);
const onScroll = () => {
if (scrollRaf.current) return;
scrollRaf.current = requestAnimationFrame(() => { scrollRaf.current = 0; flip.measure(); });
};
const clearTags = () => { setTagCats([]); setTagSub1([]); setTagSub2([]); setTagLocs([]); };
const resetFilters = () => { setFilter('all'); setPersonFilter(null); clearTags(); };
const toggleCat = (id: string) => setTagCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const toggleSub1 = (v: string) => setTagSub1((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
const toggleSub2 = (v: string) => setTagSub2((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
const toggleLoc = (l: string) => setTagLocs((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));
const catCount = (id: string) => taken.filter((i) => i.category === id && sub1Ok(i) && sub2Ok(i) && segOk(i) && locOk(i.location)).length;
const sub1Count = (v: string) => taken.filter((i) => (i.subCategory1 ?? '') === v && catOk(i.category) && sub2Ok(i) && segOk(i) && locOk(i.location)).length;
const sub2Count = (v: string) => taken.filter((i) => (i.subCategory2 ?? '') === v && catOk(i.category) && sub1Ok(i) && segOk(i) && locOk(i.location)).length;
const locCount = (l: string) => taken.filter((i) => i.location === l && catOk(i.category) && sub1Ok(i) && sub2Ok(i) && segOk(i)).length;
const togglePerson = (id: string) => { setPersonFilter((cur) => (cur === id ? null : id)); setFilter('all'); };
const toggleNone = () => { setPersonFilter(null); setFilter((f) => (f === 'none' ? 'all' : 'none')); };
/* 1.1.4: бейджи участников переехали из карточки погоды под шкалу прогресса.
Клик по бейджу — быстрый фильтр списка по человеку (повторный клик снимает фильтр). */
const peopleBadges = total > 0 && (users.length > 0 || unassigned > 0) ? (
<div className="mt-2.5 flex flex-wrap items-center gap-1.5">
{users.map((u) => {
const assigned = taken.filter((i) => i.assignedTo === u.id);
if (!assigned.length) return null;
const packed = assigned.filter((i) => i.packed).length;
const p = palette(u.color);
const on = personFilter === u.id;
return (
<button
key={u.id}
type="button"
onClick={() => togglePerson(u.id)}
aria-pressed={on}
title={on ? 'Показать все вещи' : 'Показать вещи участника: ' + u.name}
className={cx(
'flex h-7 items-center gap-1.5 rounded-full border-2 pl-1 pr-2 text-[11px] font-bold transition active:scale-95',
on ? 'shadow-sm' : 'border-transparent bg-paper-100 text-pine-900 hover:bg-paper-200'
)}
style={on ? { background: p.bg, borderColor: p.dot, color: p.fg } : undefined}
>
<Avatar user={u} size={16} />
{u.name}
<b className={packed === assigned.length ? 'text-ok-mid' : 'text-trail-600'}>{packed}/{assigned.length}</b>
</button>
);
})}
{unassigned > 0 && (
<button
type="button"
onClick={toggleNone}
aria-pressed={filter === 'none' && personFilter === null}
title="Показать ничьи вещи"
className={cx(
'flex h-7 items-center gap-1 rounded-full border-2 px-2 text-[11px] font-bold transition active:scale-95',
filter === 'none' && personFilter === null
? 'border-trail-500 bg-trail-100 text-trail-700 shadow-sm'
: 'border-transparent bg-paper-100 text-mute-2 hover:bg-paper-200'
)}
>
<UserPlus size={12} />Ничьи · {unassigned}
</button>
)}
</div>
) : null;
return (
<div onScroll={onScroll}>
<div className="lg:grid lg:grid-cols-[360px_minmax(0,672px)_320px] xl:grid-cols-[380px_minmax(0,672px)_350px] lg:gap-5 lg:items-start">
<div className="lg:sticky lg:top-4">
<div className="flex gap-2 px-4 pt-3">
<button onClick={() => openSheet({ type: 'archive' })} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-paper-200 bg-surface text-[13px] font-bold text-pine-800 transition hover:border-pine-300 active:scale-[.97]">
<Archive size={16} />Архив поездок
<span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-pine-100 px-1 text-[10px] font-bold text-pine-500">{trips.length}</span>
</button>
<button
onClick={() => total > 0 && openSheet({ type: 'finish' })}
disabled={total === 0}
className={cx('flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white transition active:scale-[.97]',
total === 0 ? 'cursor-not-allowed bg-paper-300 text-mute-1' : done ? 'bg-ok-mid shadow-md ring-2 ring-ok-mid/40' : 'bg-pine-600 shadow-md shadow-pine-600/25')}
>
{done ? <CheckCheck size={15} /> : <Flag size={15} />}Завершить поездку
</button>
</div>
<TripWeather onSearchThing={onSearchThing} />
<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur lg:hidden">
<div className="flex items-center justify-between gap-2">
<div className="flex items-baseline gap-2">
<span className="text-[11px] font-bold uppercase tracking-wider text-mute-2">Взяли:</span>
<span className="font-display text-[22px] font-bold leading-none text-pine-800">
{packedTotal}<span className="text-sm font-semibold text-mute-1"> / {total}</span>
</span>
</div>
<div className="flex shrink-0 items-center gap-2">
{total === 0 ? (
<span className="rounded-full bg-paper-100 px-2.5 py-1 text-xs font-bold text-mute-1">список пуст</span>
) : done ? (
<span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sailboat size={13} />Готово!</span>
) : null}
<span className="lg:hidden"><FilterToggle size="sm" open={packFiltersOpen} active={filtersActive} onClick={() => setPackFiltersOpen(!packFiltersOpen)} /></span>
</div>
</div>
<ProgressTrail packed={packedTotal} total={total} done={done} />
{peopleBadges}
{/* Сворачиваемый блок: Все / Мои / Ничьи + ленты хештегов. */}
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)] lg:hidden', packFiltersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', packFiltersOpen ? 'visible opacity-100' : 'invisible opacity-0')}>
<div className="mt-2.5">
<Segmented<PackFilter>
value={filter}
onChange={(v) => { setPersonFilter(null); setFilter(v); }}
options={[
{ value: 'all', label: 'Все', count: counts.all },
{ value: 'mine', label: 'Мои', count: counts.mine },
{ value: 'none', label: 'Ничьи', count: counts.none }
]}
accent={filter === 'mine' && me ? { background: palette(me.color).bg, color: palette(me.color).fg } : undefined}
/>
</div>
{total > 0 && (
<div className="mt-2 space-y-1.5">
<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги категорий">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-mute-1" /></span>
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{categories.map((c) => {
const p = palette(c.color);
return (
<HashChip key={c.id} active={activeCats.includes(c.id)} label={c.name} icon={c.icon}
count={catCount(c.id)} fg={p.fg} dot={p.dot} onClick={() => toggleCat(c.id)} />
);
})}
</div>
</div>
{sub1Options.length > 0 && (
<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги подкатегории 1">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{sub1Options.map((s) => (
<SubChip key={s} active={tagSub1.includes(s)} label={s} count={sub1Count(s)} onClick={() => toggleSub1(s)} />
))}
</div>
</div>
)}
{sub2Options.length > 0 && (
<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги подкатегории 2">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{sub2Options.map((s) => (
<SubChip key={s} active={tagSub2.includes(s)} label={s} count={sub2Count(s)} onClick={() => toggleSub2(s)} />
))}
</div>
</div>
)}
<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги мест хранения">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{locations.map((l) => (
<HashChip key={l} active={tagLocs.includes(l)} label={l} icon={locationIconOf(l)}
count={locCount(l)} fg="#2b4c5e" dot="#2b4c5e" onClick={() => toggleLoc(l)} />
))}
</div>
</div>
</div>
)}
{hashOn && (
<div className={cx('anim-rise mt-2 flex items-center gap-1.5 rounded-xl border px-2 py-1.5',
cleared ? 'border-ok-mid/40 bg-ok-soft' : 'border-pine-200 bg-pine-50')}>
{cleared ? <CheckCheck size={13} className="shrink-0 text-ok-mid" /> : <Filter size={13} className="shrink-0 text-pine-500" />}
<p className={cx('min-w-0 flex-1 truncate text-[11px] font-bold', cleared ? 'text-ok-ink' : 'text-pine-800')}>
{tagLabel} · {cleared ? 'всё собрано' : 'собрано ' + packedList.length + ' из ' + shown}
</p>
{active.length > 0 && (
<ActionLink onClick={() => bulkPack(active.map((i) => i.id))} className="shrink-0">
<CheckCheck size={12} />Взять все {active.length}
</ActionLink>
)}
<button onClick={clearTags} aria-label="Сбросить хештеги" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={13} />
</button>
</div>
)}
</div>
</div>
{done && !hashOn && (
<div className="anim-rise mt-2 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink">
<Sailboat size={15} className="shrink-0 text-ok-mid" />Всё собрано — маршрут ждёт! Завершите поездку, чтобы сохранить список в архив.
</div>
)}
</div>
</div>
<div ref={flip.box} className="space-y-2.5 px-4 pt-3 lg:max-w-2xl">
{total === 0 && (
<EmptyState icon={Backpack} title="Сборы очищены"
text="Начните новую поездку: загрузите готовый список из архива или отметьте вещи в каталоге."
action="Открыть архив" onAction={() => openSheet({ type: 'archive' })}
action2="Отметить вещи в каталоге" onAction2={() => onSearchThing('')} />
)}
{total > 0 && shown === 0 && hashOn && (
<EmptyState icon={Filter} title="Под эти хештеги ничего нет"
text={'В сборах нет вещей с фильтром ' + tagLabel + '. Сбросьте хештеги или выберите другие.'}
action="Сбросить хештеги" onAction={clearTags}
action2="Показать все вещи" onAction2={() => { clearTags(); setFilter('all'); }} />
)}
{total > 0 && shown === 0 && !hashOn && (
personFilter !== null
? <EmptyState icon={UserCheck} title="За этим участником ничего нет" text="В выбранном фильтре нет вещей этого участника — покажите все или выберите другого." action="Показать все" onAction={resetFilters} />
: filter === 'mine'
? <EmptyState icon={UserCheck} title="Тебе ничего не назначено" text="Возьми что-нибудь на себя: нажми на бейдж «Ничья» у любой вещи." action="Показать все" onAction={() => setFilter('all')} />
: <EmptyState icon={Users} title="Все вещи разобраны 🙌" text="Ничьих больше нет — семья распределила всё." action="Показать все" onAction={() => setFilter('all')} />
)}
{active.length > 0 && (
<>
<p data-flip="__hdr" className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
Осталось собрать · {active.length}{hashOn ? ' под фильтр' : ''}
</p>
<div className="space-y-2.5">
{active.map((item, i) => (
<PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onToggle={() => setPacked(item.id, !item.packed)}
onBadge={() => openSheet({ type: 'assign', id: item.id })}
onEditNote={() => openSheet({ type: 'item', id: item.id })} />
))}
</div>
</>
)}
{active.length === 0 && packedList.length > 0 && !done && (filter !== 'all' || hashOn || personFilter !== null) && (
<p className="px-1 pt-1 text-xs font-semibold text-mute-1">В этом фильтре всё уже собрано ↓</p>
)}
{packedList.length > 0 && (
<>
<button data-flip="__div" onClick={() => setCollapsedPacked((v) => !v)} aria-expanded={!collapsedPacked}
className="flex w-full items-center gap-2 px-1 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-mute-2 transition hover:text-pine-500">
<CheckCheck size={15} className="text-ok-mid" />Собрано · {packedList.length}
<span className="h-px flex-1 bg-paper-300" />
<ChevronDown size={15} className={cx('transition-transform duration-300', collapsedPacked && '-rotate-90')} />
</button>
<div className="space-y-2.5">
{!collapsedPacked && packedList.map((item, i) => (
<PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onToggle={() => setPacked(item.id, !item.packed)}
onBadge={() => openSheet({ type: 'assign', id: item.id })}
onEditNote={() => openSheet({ type: 'item', id: item.id })} />
))}
</div>
</>
)}
<Btn variant="ghost" size="sm" icon={Plus} className="mx-auto mt-3 flex rounded-full" onClick={() => onSearchThing('__new__')}>
Добавить вещь в базу
</Btn>
{total > 0 && (
<p className="pb-1 text-center text-[11px] font-medium text-mute-1">
{things(total)} в поездке · {users.length} {plural(users.length, 'участник', 'участника', 'участников')} · события синхронизируются без конфликтов
</p>
)}
</div>
{/* 1.1.4: правая закреплённая колонка — сверху объединённый прогресс с бейджами участников, ниже «Фильтры». Только ПК (lg:). */}
<div className="hidden lg:block lg:sticky lg:top-4 lg:pr-4">
{/* 1.1.4: объединённая карточка прогресса — на ПК сверху правой колонки, над «Фильтрами». */}
<div className="mb-4 rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<div className="flex items-center justify-between gap-2">
<div className="flex items-baseline gap-2">
<span className="text-[11px] font-bold uppercase tracking-wider text-mute-2">Взяли:</span>
<span className="font-display text-[22px] font-bold leading-none text-pine-800">
{packedTotal}<span className="text-sm font-semibold text-mute-1"> / {total}</span>
</span>
</div>
{total === 0 ? (
<span className="rounded-full bg-paper-100 px-2.5 py-1 text-xs font-bold text-mute-1">список пуст</span>
) : done ? (
<span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sailboat size={13} />Готово!</span>
) : null}
</div>
<ProgressTrail packed={packedTotal} total={total} done={done} />
{peopleBadges}
{done && !hashOn && (
<div className="anim-rise mt-2.5 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink">
<Sailboat size={15} className="shrink-0 text-ok-mid" />Всё собрано — маршрут ждёт! Завершите поездку, чтобы сохранить список в архив.
</div>
)}
</div>
<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<div className="flex items-center justify-between gap-2 px-0.5 pb-2">
<p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<Filter size={13} />Фильтры
</p>
{filtersActive && (
<ActionLink onClick={resetFilters} className="shrink-0">
<X size={11} />Сбросить · {activeFilterCount}
</ActionLink>
)}
</div>
<Segmented<PackFilter>
value={filter}
onChange={(v) => { setPersonFilter(null); setFilter(v); }}
options={[
{ value: 'all', label: 'Все', count: counts.all },
{ value: 'mine', label: 'Мои', count: counts.mine },
{ value: 'none', label: 'Ничьи', count: counts.none }
]}
accent={filter === 'mine' && me ? { background: palette(me.color).bg, color: palette(me.color).fg } : undefined}
/>
{total === 0 && (
<p className="mt-2.5 rounded-xl bg-paper-100 px-2.5 py-2 text-[11px] font-semibold leading-relaxed text-mute-2">
Список поездки пуст — отметьте вещи в каталоге, и здесь появятся хештеги.
</p>
)}
{total > 0 && (
<div className="mt-2.5 space-y-2.5">
<div role="group" aria-label="Хештеги категорий">
<p className="mb-1 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-mute-1">
<Layer1Icon size={12} className="shrink-0" />Категории
</p>
<div className="flex flex-wrap gap-1.5">
{categories.map((c) => {
const p = palette(c.color);
return (
<HashChip key={c.id} active={activeCats.includes(c.id)} label={c.name} icon={c.icon}
count={catCount(c.id)} fg={p.fg} dot={p.dot} onClick={() => toggleCat(c.id)} />
);
})}
</div>
</div>
{sub1Options.length > 0 && (
<div role="group" aria-label="Хештеги подкатегории 1">
<p className="mb-1 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-pine-400">
<Layer2Icon size={12} className="shrink-0" />Подкатегория 1
</p>
<div className="flex flex-wrap gap-1.5">
{sub1Options.map((s) => (
<SubChip key={s} active={tagSub1.includes(s)} label={s} count={sub1Count(s)} onClick={() => toggleSub1(s)} />
))}
</div>
</div>
)}
{sub2Options.length > 0 && (
<div role="group" aria-label="Хештеги подкатегории 2">
<p className="mb-1 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-pine-400">
<Layer3Icon size={12} className="shrink-0" />Подкатегория 2
</p>
<div className="flex flex-wrap gap-1.5">
{sub2Options.map((s) => (
<SubChip key={s} active={tagSub2.includes(s)} label={s} count={sub2Count(s)} onClick={() => toggleSub2(s)} />
))}
</div>
</div>
)}
<div role="group" aria-label="Хештеги мест хранения">
<p className="mb-1 flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-mute-1">
<MapPin size={12} className="shrink-0" />Места хранения
</p>
<div className="flex flex-wrap gap-1.5">
{locations.map((l) => (
<HashChip key={l} active={tagLocs.includes(l)} label={l} icon={locationIconOf(l)}
count={locCount(l)} fg="#2b4c5e" dot="#2b4c5e" onClick={() => toggleLoc(l)} />
))}
</div>
</div>
</div>
)}
{hashOn && (
<div className={cx('anim-rise mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border px-2 py-1.5',
cleared ? 'border-ok-mid/40 bg-ok-soft' : 'border-pine-200 bg-pine-50')}>
{cleared ? <CheckCheck size={13} className="shrink-0 text-ok-mid" /> : <Filter size={13} className="shrink-0 text-pine-500" />}
<p className={cx('min-w-0 flex-1 break-words text-[11px] font-bold leading-snug', cleared ? 'text-ok-ink' : 'text-pine-800')}>
{tagLabel} · {cleared ? 'всё собрано' : 'собрано ' + packedList.length + ' из ' + shown}
</p>
{active.length > 0 && (
<ActionLink onClick={() => bulkPack(active.map((i) => i.id))} className="shrink-0">
<CheckCheck size={12} />Взять все {active.length}
</ActionLink>
)}
<button onClick={clearTags} aria-label="Сбросить хештеги" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={13} />
</button>
</div>
)}
</div>
</div>
</div>
</div>
);
}
