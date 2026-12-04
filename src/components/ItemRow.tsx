import { Check, ChevronRight, Pencil, UserPlus } from 'lucide-react';
import type { Category, Item, User } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Avatar, Icon, NoteChip, NotePanel, Switch } from './ui';
import { cx } from '../utils/format';
export function LocationChip({ location }: { location: string }) {
return (
<span className="inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[11px] font-semibold text-mute-3">
<Icon name={LOCATION_ICONS[location] ?? 'pin'} size={11} />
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
/* Компактный светло-зелёный бейдж подкатегорий: «Катушки · Карп». */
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
function AssigneeBadge({ item, users, onTap }: { item: Item; users: User[]; onTap: () => void }) {
const find = (id: string | null) => (id ? users.find((u) => u.id === id) : undefined);
if (item.packed) {
const u = find(item.packedBy) ?? find(item.assignedTo);
const p = u ? palette(u.color) : palette('green');
return (
<button
onClick={onTap}
aria-label={'Взял(а): ' + (u?.name ?? '—')}
className="flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-white shadow-sm transition active:scale-95"
style={{ background: p.fg }}
>
<Check size={13} strokeWidth={3.5} className="anim-pop" />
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
className="flex h-9 shrink-0 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold transition active:scale-95"
style={{ background: p.bg, color: p.fg }}
>
<Avatar user={u} size={24} />
{u.name}
</button>
);
}
return (
<button
onClick={onTap}
aria-label="Ничья. Назначить ответственного"
className="flex h-9 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-paper-400 px-3 text-xs font-bold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-95"
>
<UserPlus size={13} />
Ничья
</button>
);
}
export function PackRow({ item, category, users, index, noteOpen, onNote, onToggle, onBadge, onEditNote }: {
item: Item; category: Category; users: User[]; index: number; noteOpen: boolean;
onNote: () => void; onToggle: () => void; onBadge: () => void; onEditNote: () => void;
}) {
const cp = palette(category.color);
/* На «Сборах» подкатегории идут через слэш после основной категории. */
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
<div className="flex items-center gap-3">
<button
onClick={onToggle}
aria-pressed={item.packed}
aria-label={'Взяли: ' + item.name}
className={cx(
'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 transition-all duration-200 active:scale-90',
item.packed
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/30'
: 'border-paper-300 bg-surface text-transparent hover:border-pine-400'
)}
>
<Check size={22} strokeWidth={3} className={item.packed ? 'anim-pop' : ''} />
</button>
<div className="min-w-0 flex-1">
<p className={cx('truncate text-[15px] font-semibold leading-tight transition-colors', item.packed ? 'text-pine-400' : 'text-pine-950')}>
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
</div>
</div>
<AssigneeBadge item={item} users={users} onTap={onBadge} />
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
<div className="flex items-center gap-2.5">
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
<p className={cx('truncate text-[15px] font-semibold leading-tight', item.toTake ? 'text-pine-950' : 'text-mute-2')}>{item.name}</p>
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
