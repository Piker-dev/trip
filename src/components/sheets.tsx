import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
AlertTriangle, Archive, Calendar, Check, CheckCheck, Download, Flag, FolderGit2,
Github, KeyRound, Plus, QrCode, Trash2, UserCheck, UserPlus, X
} from 'lucide-react';
import { useApp } from '../store';
import type { ColorKey, SheetState } from '../types';
import { COLOR_NAMES, DEFAULT_LOCATION_ICON, PICKER_ICONS, palette } from '../theme';
import { ActionLink, Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';
import { cx, fmtAgo, fmtRange, things } from '../utils/format';
import { LocationChip } from './ItemRow';
import { InviteSheet } from './InviteSheet';
import { createPrivateRepo } from '../api/github';
/* 1.0.8: единая сетка из 42 иконок — для категорий и для мест хранения. */
function IconGrid({ value, onChange, bg, fg, dot }: {
value: string; onChange: (k: string) => void; bg: string; fg: string; dot: string;
}) {
return (
<div className="grid grid-cols-6 gap-1.5">
{PICKER_ICONS.map((k) => {
const on = value === k;
return (
<button
key={k}
type="button"
onClick={() => onChange(k)}
aria-label={'Иконка ' + k}
aria-pressed={on}
className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
style={on
? { borderColor: dot, background: bg, color: fg }
: { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
>
<Icon name={k} size={18} />
</button>
);
})}
</div>
);
}
function SubSuggest({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) {
if (!options.length) return null;
return (
<div className="no-scrollbar -mx-1 mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
{options.map((s) => {
const on = value.trim().toLowerCase() === s.toLowerCase();
return (
<button
key={s}
type="button"
onClick={() => onPick(on ? '' : s)}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[11px] font-bold transition active:scale-95',
on
? 'border-pine-500 bg-pine-100 text-pine-900'
: 'border-pine-200/80 bg-pine-50/70 text-pine-800 hover:border-pine-300'
)}
>
{on && <Check size={12} strokeWidth={3} />}
{s}
</button>
);
})}
</div>
);
}
function ItemSheet({ state }: { state: Extract<SheetState, { type: 'item' }> }) {
const {
items, categories, locations, subCategories1, subCategories2, locationIconOf,
addItem, updateItem, deleteItem, addCategory, closeSheet, openSheet
} = useApp();
const initial = state.id ? items.find((i) => i.id === state.id) ?? null : null;
const [name, setName] = useState(initial?.name ?? state.presetName ?? '');
const [category, setCategory] = useState(initial?.category ?? state.presetCategory ?? categories[0]?.id ?? '');
const [sub1, setSub1] = useState(initial?.subCategory1 ?? '');
const [sub2, setSub2] = useState(initial?.subCategory2 ?? '');
const [location, setLocation] = useState(initial?.location ?? 'Дом');
const [note, setNote] = useState(initial?.note ?? '');
const [toTake, setToTake] = useState(initial?.toTake ?? true);
const [newCat, setNewCat] = useState(false);
const [catName, setCatName] = useState('');
const [catIcon, setCatIcon] = useState('tag');
const [catColor, setCatColor] = useState<ColorKey>('cyan');
const valid = name.trim().length > 0 && Boolean(category);
const dupCat = categories.some((c) => c.name.toLowerCase() === catName.trim().toLowerCase());
const cp = palette(catColor);
const submit = () => {
if (!valid) return;
const payload = {
name: name.trim(),
category,
subCategory1: sub1.trim(),
subCategory2: sub2.trim(),
location: location.trim() || 'Дом',
note: note.trim(),
toTake
};
if (initial) updateItem(initial.id, payload);
else addItem(payload);
closeSheet();
};
return (
<div className="space-y-3.5">
<Field label="Название">
<Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Дождевики ×4" />
</Field>
{initial?.code && (
<p className="text-[11px] font-semibold text-mute-1">
Номер вещи: <span className="font-mono text-mute-2">#{initial.code}</span>
{(initial.tripsCount ?? 0) > 0 && <span className="ml-2 rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-bold text-pine-500">×{initial.tripsCount} в поездках</span>}
</p>
)}
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Категория</label>
{newCat ? (
<div className="space-y-3 rounded-xl border-2 border-dashed border-pine-300 bg-pine-50/60 p-3">
<p className="flex items-center gap-1.5 text-xs font-bold text-pine-500"><Icon name="tag" size={13} />Новая категория — сразу для этой вещи</p>
<Input value={catName} maxLength={24} onChange={(e) => setCatName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
{dupCat && <p className="flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
<IconGrid value={catIcon} onChange={setCatIcon} bg={cp.bg} fg={cp.fg} dot={cp.dot} />
<ColorPicker value={catColor} onChange={setCatColor} />
<div className="flex gap-2">
<Btn size="sm" disabled={!catName.trim() || dupCat} onClick={() => {
const id = addCategory({ name: catName.trim(), icon: catIcon, color: catColor });
setCategory(id);
setNewCat(false);
setCatName('');
}}>Создать и выбрать</Btn>
<Btn size="sm" variant="ghost" onClick={() => setNewCat(false)}>Отмена</Btn>
</div>
</div>
) : (
<div className="grid grid-cols-2 gap-2">
{categories.map((c) => {
const on = category === c.id;
const p = palette(c.color);
return (
<button
key={c.id}
onClick={() => setCategory(c.id)}
className={cx('flex h-12 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
style={on ? { borderColor: p.dot, background: p.bg, color: p.fg } : undefined}
>
<Icon name={c.icon} size={17} style={{ color: p.dot }} />
<span className="min-w-0 flex-1 truncate text-left">{c.name}</span>
{on && <Check size={15} strokeWidth={3} />}
</button>
);
})}
<button onClick={() => setNewCat(true)} className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-pine-300 text-sm font-bold text-pine-500 transition hover:bg-pine-50 active:scale-95">
<Plus size={16} strokeWidth={2.5} />Своя
</button>
</div>
)}
</div>
<Field label="Подкатегория 1" hint="например: Катушки, Стойки">
<Input value={sub1} maxLength={28} onChange={(e) => setSub1(e.target.value)} placeholder="Катушки" list="vd-sub1" />
<datalist id="vd-sub1">
{subCategories1.map((s) => <option key={s} value={s} />)}
</datalist>
<SubSuggest options={subCategories1} value={sub1} onPick={setSub1} />
</Field>
<Field label="Подкатегория 2" hint="например: Карп, Фидер">
<Input value={sub2} maxLength={28} onChange={(e) => setSub2(e.target.value)} placeholder="Карп" list="vd-sub2" />
<datalist id="vd-sub2">
{subCategories2.map((s) => <option key={s} value={s} />)}
</datalist>
<SubSuggest options={subCategories2} value={sub2} onPick={setSub2} />
</Field>
<Field label="Место хранения" hint="можно ввести новое">
<Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Дом, Гараж, Дача, Кладовка…" list="vd-locations" />
<datalist id="vd-locations">
{locations.map((l) => <option key={l} value={l} />)}
</datalist>
<div className="mt-1.5 flex flex-wrap gap-1.5">
{locations.map((l) => (
<button
key={l}
onClick={() => setLocation(l)}
className={cx('flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95',
location === l
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8]'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]')}
>
<Icon name={locationIconOf(l)} size={12} />
{l}
</button>
))}
</div>
</Field>
<Field label="Заметка" hint="видна в списке по тапу на «заметка»">
<Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Колышки в боковом кармане, зимний газ…" />
</Field>
<div className="flex items-center justify-between rounded-xl bg-paper-100 px-3.5 py-1.5">
<span className="text-sm font-semibold text-pine-900">Взять в поездку</span>
<Switch checked={toTake} onChange={() => setToTake((v) => !v)} label="Взять в поездку" />
</div>
<Btn block size="lg" disabled={!valid} onClick={submit} icon={initial ? Check : Plus}>
{initial ? 'Сохранить' : 'Добавить в базу'}
</Btn>
{initial && (
<>
<Btn block variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft" onClick={() => { deleteItem(initial.id); closeSheet(); }}>
Удалить вещь
</Btn>
<ActionLink onClick={() => openSheet({ type: 'assign', id: initial.id })} className="mx-auto">
Назначить ответственного
</ActionLink>
</>
)}
</div>
);
}
function AssignSheet({ state }: { state: Extract<SheetState, { type: 'assign' }> }) {
const { items, users, me, assign, setPacked, categoryOf, closeSheet, openSheet } = useApp();
const item = items.find((i) => i.id === state.id);
if (!item) return <p className="py-6 text-center text-sm text-mute-2">Вещь уже удалена.</p>;
const cat = categoryOf(item.category);
const cp = palette(cat.color);
const mine = Boolean(me && item.assignedTo === me.id);
const mePalette = me ? palette(me.color) : null;
const subLabel = [item.subCategory1, item.subCategory2].filter(Boolean).join(' · ');
return (
<div className="space-y-3">
<Row>
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={cat.icon} size={17} />
</span>
<div className="min-w-0">
<p className="truncate text-sm font-bold text-pine-950">{item.name}</p>
<div className="mt-0.5 flex flex-wrap items-center gap-1.5">
<LocationChip location={item.location} />
{subLabel && <span className="rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-semibold text-pine-800">{subLabel}</span>}
</div>
{item.note && <p className="mt-1 line-clamp-2 text-[11px] italic leading-snug text-mute-2">{item.note}</p>}
</div>
</Row>
{item.packed && (
<div className="flex items-center gap-2 rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok-ink">
<CheckCheck size={18} className="shrink-0 text-ok-mid" />
<span className="flex-1">Уже в рюкзаке · {users.find((u) => u.id === item.packedBy)?.name ?? 'взято'}</span>
<ActionLink onClick={() => { setPacked(item.id, false); closeSheet(); }}>Вернуть</ActionLink>
</div>
)}
{me && (
<button
onClick={() => { assign(item.id, me.id); closeSheet(); }}
disabled={mine}
className={cx('flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-bold text-white transition active:scale-[.98]', mine && 'opacity-60')}
style={{ background: mePalette?.fg, boxShadow: mine ? undefined : '0 10px 24px -8px ' + mePalette?.dot }}
>
<UserCheck size={18} />
{mine ? 'Вы уже берёте это' : 'Я возьму — ' + me.name}
</button>
)}
<p className="pt-1 text-xs font-bold uppercase tracking-wider text-mute-1">Или назначить</p>
<div className="space-y-2">
{users.filter((u) => u.id !== me?.id).map((u) => {
const p = palette(u.color);
const on = item.assignedTo === u.id;
return (
<button
key={u.id}
onClick={() => { assign(item.id, u.id); closeSheet(); }}
className={cx('flex h-12 w-full items-center gap-3 rounded-xl border-2 px-3 transition active:scale-[.98]', !on && 'border-paper-200 bg-surface')}
style={on ? { borderColor: p.dot, background: p.bg } : undefined}
>
<Avatar user={u} size={28} />
<span className="flex-1 text-left text-sm font-bold text-pine-950">{u.name}</span>
{on && <Check size={17} strokeWidth={3} style={{ color: p.fg }} />}
</button>
);
})}
{item.assignedTo && (
<button onClick={() => { assign(item.id, null); closeSheet(); }} className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-paper-300 text-sm font-semibold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-[.98]">
<X size={15} />Сделать ничьей
</button>
)}
{!me && <Btn block variant="outline" icon={UserPlus} onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>}
</div>
</div>
);
}
function CategorySheet({ state }: { state: Extract<SheetState, { type: 'category' }> }) {
const { categories, addCategory, updateCategory, closeSheet } = useApp();
const initial = state.id ? categories.find((c) => c.id === state.id) ?? null : null;
const [name, setName] = useState(initial?.name ?? '');
const [icon, setIcon] = useState(initial?.icon ?? 'tag');
const [color, setColor] = useState<ColorKey>(initial?.color ?? 'cyan');
const dup = categories.some((c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== initial?.id);
const valid = name.trim().length > 0 && !dup;
const p = palette(color);
return (
<div className="space-y-3.5">
<Field label="Название категории">
<Input autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка · 42 варианта</label>
<IconGrid value={icon} onChange={setIcon} bg={p.bg} fg={p.fg} dot={p.dot} />
</div>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет · {COLOR_NAMES[color]}</label>
<ColorPicker value={color} onChange={setColor} />
</div>
<Row>
<span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
<span className="flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
<Icon name={icon} size={14} />{name.trim() || 'Название'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={() => {
if (initial) updateCategory(initial.id, { name: name.trim(), icon, color });
else addCategory({ name: name.trim(), icon, color });
closeSheet();
}}>
{initial ? 'Сохранить' : 'Добавить категорию'}
</Btn>
</div>
);
}
function CategoryDeleteSheet({ state }: { state: Extract<SheetState, { type: 'category-delete' }> }) {
const { categories, items, deleteCategory, closeSheet } = useApp();
const cat = categories.find((c) => c.id === state.id);
const others = categories.filter((c) => c.id !== state.id);
const [moveTo, setMoveTo] = useState(others[0]?.id ?? '');
if (!cat) return <p className="py-6 text-center text-sm text-mute-2">Категория уже удалена.</p>;
const affected = items.filter((i) => i.category === cat.id);
const cp = palette(cat.color);
if (!others.length) {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">Это последняя категория — удалить её нельзя. Сначала создайте другую.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
return (
<div className="space-y-3">
<Row>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={cat.icon} size={19} />
</span>
<div>
<p className="text-sm font-bold text-pine-950">{cat.name}</p>
<p className="text-xs font-semibold text-mute-2">{things(affected.length)} в базе</p>
</div>
</Row>
{affected.length > 0 ? (
<>
<p className="text-xs leading-relaxed text-mute-2">Вещи не пропадут — выберите, куда их перенести:</p>
<div className="grid grid-cols-2 gap-2">
{others.map((o) => {
const on = moveTo === o.id;
const op = palette(o.color);
return (
<button
key={o.id}
onClick={() => setMoveTo(o.id)}
className={cx('flex h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
style={on ? { borderColor: op.dot, background: op.bg, color: op.fg } : undefined}
>
<Icon name={o.icon} size={15} style={{ color: op.dot }} />
<span className="min-w-0 flex-1 truncate text-left">{o.name}</span>
{on && <Check size={14} strokeWidth={3} />}
</button>
);
})}
</div>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, moveTo); closeSheet(); }}>
Удалить и перенести {things(affected.length)}
</Btn>
</>
) : (
<>
<p className="text-xs text-mute-2">В категории нет вещей — её можно удалить безопасно.</p>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, null); closeSheet(); }}>Удалить категорию</Btn>
</>
)}
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function SubCategorySheet({ state }: { state: Extract<SheetState, { type: 'subcategory' }> }) {
const { items, subCategories1, subCategories2, renameSubCategory, closeSheet } = useApp();
const list = state.level === 2 ? subCategories2 : subCategories1;
const [name, setName] = useState(state.name);
const dup = list.some((s) => s.toLowerCase() === name.trim().toLowerCase() && s !== state.name);
const valid = name.trim().length > 0 && !dup;
const affected = items.filter((i) => (state.level === 2 ? i.subCategory2 : i.subCategory1) === state.name).length;
return (
<div className="space-y-3.5">
<Field label={'Подкатегория ' + state.level} hint="новое название">
<Input autoFocus value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Катушки" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая подкатегория уже есть</p>}
</Field>
<p className="text-xs leading-relaxed text-mute-2">
Переименование обновит подкатегорию у всех вещей: {things(affected)}.
</p>
<Row>
<span className="text-xs font-semibold text-mute-2">Было → станет:</span>
<span className="rounded-md bg-pine-100 px-2 py-1 text-[11px] font-semibold text-pine-800">
{state.name} → {name.trim() || '…'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={Check} onClick={() => { renameSubCategory(state.level, state.name, name.trim()); closeSheet(); }}>
Переименовать подкатегорию
</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function SubCategoryDeleteSheet({ state }: { state: Extract<SheetState, { type: 'subcategory-delete' }> }) {
const { items, deleteSubCategory, closeSheet } = useApp();
const affected = items.filter((i) => (state.level === 2 ? i.subCategory2 : i.subCategory1) === state.name).length;
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">
Подкатегория «{state.name}» (уровень {state.level}) будет убрана у {things(affected)}.
Сами вещи, категории и места хранения останутся на месте.
</p>
</Row>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteSubCategory(state.level, state.name); closeSheet(); }}>
Удалить подкатегорию
</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
/* ── места хранения: добавить / переименовать + выбор иконки из 42 вариантов ── */
function LocationSheet({ state }: { state: Extract<SheetState, { type: 'location' }> }) {
const { locations, items, locationIcons, addLocation, renameLocation, setLocationIcon, closeSheet } = useApp();
const initial = state.name ?? '';
const [name, setName] = useState(initial);
const [icon, setIcon] = useState(initial ? (locationIcons[initial] ?? DEFAULT_LOCATION_ICON) : DEFAULT_LOCATION_ICON);
const dup = locations.some((l) => l.toLowerCase() === name.trim().toLowerCase() && l !== initial);
const valid = name.trim().length > 0 && !dup;
const affected = initial ? items.filter((i) => i.location === initial).length : 0;
const submit = () => {
const clean = name.trim();
if (!clean || dup) return;
if (initial) {
if (clean !== initial) renameLocation(initial, clean);
if (icon !== (locationIcons[initial] ?? DEFAULT_LOCATION_ICON)) setLocationIcon(clean, icon);
} else {
addLocation(clean, icon);
}
closeSheet();
};
return (
<div className="space-y-3.5">
<Field label="Название места" hint="например: Гараж, Дача, Кладовка">
<Input autoFocus value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Багажник, Антресоль, Сарай…" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такое место уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка места · 42 варианта</label>
<IconGrid
value={icon}
onChange={setIcon}
bg="rgb(var(--c-pine-100))"
fg="rgb(var(--c-pine-800))"
dot="rgb(var(--c-pine-600))"
/>
</div>
{initial && (
<p className="text-xs leading-relaxed text-mute-2">
Переименование обновит место у всех вещей: {things(affected)}.
</p>
)}
<Row>
<span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
<span className="inline-flex items-center gap-1 rounded-md bg-[#e6edf0] px-2 py-1 text-[11px] font-semibold text-[#244050] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={icon} size={12} />
{name.trim() || 'Название'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={submit}>
{initial ? 'Сохранить место' : 'Добавить место'}
</Btn>
</div>
);
}
function LocationDeleteSheet({ state }: { state: Extract<SheetState, { type: 'location-delete' }> }) {
const { locations, items, locationIconOf, deleteLocation, closeSheet } = useApp();
const name = state.name;
const others = locations.filter((l) => l !== name);
const [moveTo, setMoveTo] = useState(others.includes('Дом') ? 'Дом' : others[0] ?? 'Дом');
const affected = items.filter((i) => i.location === name);
if (name === 'Дом') {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">«Дом» — базовое место по умолчанию, его нельзя удалить. Остальные места удаляются с переносом вещей.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
if (!others.length) {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">Это последнее место — удалить его нельзя. Сначала добавьте другое.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
return (
<div className="space-y-3">
<Row>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6edf0] text-[#2b4c5e] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={locationIconOf(name)} size={19} />
</span>
<div>
<p className="text-sm font-bold text-pine-950">{name}</p>
<p className="text-xs font-semibold text-mute-2">{things(affected.length)} в базе</p>
</div>
</Row>
{affected.length > 0 ? (
<>
<p className="text-xs leading-relaxed text-mute-2">Вещи не пропадут — выберите, куда их перенести:</p>
<div className="grid grid-cols-2 gap-2">
{others.map((l) => {
const on = moveTo === l;
return (
<button
key={l}
onClick={() => setMoveTo(l)}
className={cx('flex h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95',
on
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8]'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]')}
>
<Icon name={locationIconOf(l)} size={15} />
<span className="min-w-0 flex-1 truncate text-left">{l}</span>
{on && <Check size={14} strokeWidth={3} />}
</button>
);
})}
</div>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteLocation(name, moveTo); closeSheet(); }}>
Удалить и перенести {things(affected.length)}
</Btn>
</>
) : (
<>
<p className="text-xs text-mute-2">В этом месте нет вещей — его можно удалить безопасно.</p>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteLocation(name, moveTo); closeSheet(); }}>Удалить место</Btn>
</>
)}
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function BulkCategorySheet({ state }: { state: Extract<SheetState, { type: 'bulk-category' }> }) {
const { categories, bulkCategory, closeSheet } = useApp();
return (
<div className="space-y-2">
<p className="text-xs text-mute-2">Перенести {things(state.ids.length)} в категорию:</p>
{categories.map((c) => {
const p = palette(c.color);
return (
<button key={c.id} onClick={() => { bulkCategory(state.ids, c.id); closeSheet(); }} className="flex h-12 w-full items-center gap-3 rounded-xl border-2 border-paper-200 bg-surface px-3 transition hover:border-pine-300 active:scale-[.98]">
<span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
<Icon name={c.icon} size={16} />
</span>
<span className="flex-1 text-left text-sm font-bold text-pine-950">{c.name}</span>
</button>
);
})}
</div>
);
}
function ArchiveSheet() {
const { trips, items, loadTrip, deleteTrip, categoryOf, closeSheet, openSheet } = useApp();
const [openId, setOpenId] = useState<string | null>(trips[0]?.id ?? null);
const takenCount = items.filter((i) => i.toTake).length;
if (!trips.length) {
return (
<Row className="flex-col items-start gap-1">
<p className="font-display text-sm font-bold text-pine-900">Архив пуст</p>
<p className="text-xs leading-relaxed text-mute-2">Завершите поездку — её список и выводы появятся здесь и станут шаблоном для новых сборов.</p>
</Row>
);
}
return (
<div className="space-y-2.5">
{takenCount > 0 && (
<p className="rounded-xl bg-paper-100 p-2.5 text-[11px] leading-relaxed text-mute-2">
Загрузка добавит вещи к текущим сборам (сейчас отмечено {takenCount}) — ничего не потеряется.
</p>
)}
{trips.map((t) => {
const open = openId === t.id;
const list = t.snapshot && t.snapshot.length
? t.snapshot
: t.itemIds.map((id) => {
const i = items.find((x) => x.id === id);
return i
? { id: i.id, name: i.name, category: i.category, subCategory1: i.subCategory1, subCategory2: i.subCategory2, location: i.location }
: { id, name: 'Вещь удалена из каталога', category: '', subCategory1: undefined, subCategory2: undefined, location: '' };
});
return (
<div key={t.id} className={cx('overflow-hidden rounded-2xl border-2 bg-surface transition-colors', open ? 'border-pine-300' : 'border-paper-200')}>
<button onClick={() => setOpenId(open ? null : t.id)} aria-expanded={open} className="flex w-full items-start gap-2.5 p-3 text-left">
<span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', open ? 'bg-pine-600 text-white' : 'bg-pine-100 text-pine-500')}>
<Archive size={17} />
</span>
<span className="min-w-0 flex-1">
<span className="block truncate text-[14px] font-bold text-pine-950">{t.title}</span>
<span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-mute-2">
<span className="flex items-center gap-1"><Calendar size={11} />{fmtRange(t.dateFrom, t.dateTo, true)}</span>
<span className="rounded-full bg-paper-100 px-1.5 py-0.5 text-pine-500">{things(t.itemIds.length)}</span>
</span>
{!open && t.comment && <span className="mt-1 line-clamp-2 block text-[11px] italic leading-snug text-mute-1">{t.comment}</span>}
</span>
</button>
{open && (
<div className="anim-rise space-y-2.5 px-3 pb-3">
{t.destination && <p className="text-[11px] font-bold text-pine-500">{t.destination}</p>}
{t.comment && <p className="whitespace-pre-line rounded-xl bg-paper-100 p-2.5 text-xs italic leading-relaxed text-mute-3">«{t.comment}»</p>}
<div className="nice-scroll max-h-56 space-y-1 overflow-y-auto pr-1">
{list.map((s, i) => {
const c = categoryOf(s.category);
const cp = palette(c.color);
const subLabel = [s.subCategory1, s.subCategory2].filter(Boolean).join(' · ');
return (
<div key={s.id + '-' + i} className="flex items-center gap-2 rounded-lg bg-paper-100/70 px-2 py-1.5">
<span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={c.icon} size={12} />
</span>
<span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-pine-900">{s.name}</span>
{subLabel && <span className="shrink-0 rounded bg-pine-100 px-1.5 text-[10px] font-semibold text-pine-800">{subLabel}</span>}
{s.location && <span className="shrink-0 text-[10px] font-semibold text-mute-1">{s.location}</span>}
</div>
);
})}
</div>
<Btn block icon={Download} onClick={() => { loadTrip(t); closeSheet(); }}>Загрузить этот список в новые сборы</Btn>
<Btn block size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить поездку?',
text: '«' + t.title + '» исчезнет из архива вместе с комментарием. Каталог вещей не изменится.',
confirmLabel: 'Удалить из архива',
danger: true,
onConfirm: () => deleteTrip(t.id)
})}>
Удалить из архива
</Btn>
</div>
)}
</div>
);
})}
</div>
);
}
function FinishSheet() {
const { trip, items, finishTrip, closeSheet } = useApp();
const taken = items.filter((i) => i.toTake);
const packed = taken.filter((i) => i.packed).length;
const [title, setTitle] = useState(trip.destination || '');
const [comment, setComment] = useState('');
const [busy, setBusy] = useState(false);
const valid = title.trim().length > 0 && taken.length > 0;
const append = (t: string) => setComment((c) => (c ? c.replace(/\s*$/, '') + '\n' + t : t));
return (
<div className="space-y-3.5">
<Row>
<span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Flag size={20} /></span>
<div className="min-w-0 text-xs font-semibold text-mute-2">
<p className="truncate text-sm font-bold text-pine-950">{fmtRange(trip.dateFrom, trip.dateTo, true)}</p>
<p>собрано {packed} из {taken.length} · в архив попадут все {taken.length}</p>
</div>
</Row>
<Field label="Название поездки">
<Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Выходные на Волге" />
</Field>
<div>
<Field label="Выводы по итогам" hint="что пригодилось, что забыли">
<Textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Гермомешки — обязательно. Забыли запасные носки…" />
</Field>
<div className="mt-1.5 flex gap-1.5">
<button onClick={() => append('Пригодилось: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-pine-500 transition hover:bg-pine-100 active:scale-95">+ Что пригодилось</button>
<button onClick={() => append('Забыли: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">+ Что забыли</button>
</div>
</div>
{packed < taken.length && (
<p className="flex items-start gap-1.5 text-xs leading-relaxed text-mute-2">
<AlertTriangle size={14} className="mt-0.5 shrink-0 text-trail-600" />
Не всё отмечено как «Взяли» — это нормально: в архив сохраняется весь список поездки.
</p>
)}
<Btn block size="lg" disabled={!valid || busy} onClick={async () => {
setBusy(true);
await finishTrip(title.trim(), comment.trim());
setBusy(false);
closeSheet();
}}>
{busy ? <Spinner size={17} /> : null}
Сохранить в архив и очистить текущие сборы
</Btn>
<p className="text-center text-[11px] leading-relaxed text-mute-1">
Каталог останется, статусы поездки сбросятся, у взятых вещей счётчик поездок вырастет на 1. В репозитории обновятся catalog.json и history.json, папка events/ очистится.
</p>
</div>
);
}
function ProfileSheet() {
const { users, me, setMe, addUser, items, closeSheet, gh } = useApp();
const [creating, setCreating] = useState(!me);
const [name, setName] = useState('');
const [color, setColor] = useState<ColorKey>('amber');
const dup = users.some((u) => u.name.toLowerCase() === name.trim().toLowerCase());
const valid = name.trim().length > 0 && !dup;
const p = palette(color);
return (
<div className="space-y-3">
{!creating && (
<>
<p className="text-xs leading-relaxed text-mute-2">
От выбора зависят фильтр «Мои», кнопка «Я возьму» и имя на галочке «Взяли».
{gh ? ' Профиль синхронизируется с семьёй через GitHub.' : ' Профиль хранится на этом устройстве.'}
</p>
{users.map((u) => {
const on = me?.id === u.id;
const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
return (
<button
key={u.id}
onClick={() => { setMe(u.id); closeSheet(); }}
className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}
>
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>
<Check size={13} strokeWidth={3.5} />
</span>
</button>
);
})}
<Btn block variant="outline" icon={UserPlus} onClick={() => setCreating(true)}>Создать свой профиль</Btn>
</>
)}
{creating && (
<div className="space-y-3.5">
<Field label="Имя">
<Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Брат" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такой участник уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет бейджа · {COLOR_NAMES[color]}</label>
<ColorPicker value={color} onChange={setColor} />
</div>
<Row>
<span className="text-xs font-semibold text-mute-2">Так будет выглядеть бейдж:</span>
<span className="flex h-8 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
<Avatar user={{ id: 'preview', name: name.trim() || 'Имя', color }} size={22} />
{name.trim() || 'Имя'}
</span>
</Row>
<Btn block size="lg" icon={UserPlus} disabled={!valid} onClick={() => { addUser(name.trim(), color); closeSheet(); }}>
Добавить участника
</Btn>
{users.length > 0 && <Btn block variant="ghost" onClick={() => setCreating(false)}>Выбрать существующего</Btn>}
</div>
)}
</div>
);
}
function SyncSheet() {
const { gh, sync, pending, connect, disconnect, initRepository, syncNow, online, trips, items, categories, openSheet } = useApp();
const [owner, setOwner] = useState(gh?.owner ?? '');
const [repo, setRepo] = useState(gh?.repo ?? '');
const [token, setToken] = useState(gh?.token ?? '');
const [busy, setBusy] = useState(false);
const [error, setError] = useState<string | null>(null);
const valid = owner.trim().length > 0 && repo.trim().length > 0 && token.trim().length > 10;
const doConnect = async () => {
setBusy(true);
setError(null);
try {
await connect({ owner: owner.trim(), repo: repo.trim(), token: token.trim() });
} catch (e) {
setError((e as Error).message);
} finally {
setBusy(false);
}
};
/* 1.1.6: создание закрытого репозитория; при 422 (уже существует) — проверка и подключение. */
const doCreate = async () => {
setBusy(true);
setError(null);
try {
const cfg = { owner: owner.trim(), repo: repo.trim(), token: token.trim() };
await createPrivateRepo(cfg, cfg.repo);
await connect(cfg);
} catch (e) {
setError((e as Error).message);
} finally {
setBusy(false);
}
};
return (
<div className="space-y-3.5">
<Row className="items-start">
<span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Github size={20} /></span>
<div className="min-w-0 text-xs leading-relaxed text-mute-2">
<p className="text-sm font-bold text-pine-950">{gh ? gh.owner + '/' + gh.repo : 'Локальный режим'}</p>
<p>{gh ? 'Обновление: ' + fmtAgo(sync.lastSync) + ' · в очереди ' + pending : 'Всё работает офлайн. Подключите закрытый репозиторий, чтобы собираться вместе.'}</p>
</div>
</Row>
{sync.needsInit && (
<div className="space-y-2 rounded-xl border-2 border-trail-500/40 bg-trail-100 p-3">
<p className="text-xs font-bold leading-relaxed text-trail-700">
В репозитории нет catalog.json. Создать структуру из текущих данных ({things(items.length)}, категорий: {categories.length}, поездок в архиве: {trips.length})?
</p>
<Btn block size="sm" icon={FolderGit2} onClick={() => void initRepository()}>Инициализировать репозиторий</Btn>
</div>
)}
<Field label="Репозиторий" hint="формат owner/repo">
<div className="grid grid-cols-2 gap-2">
<Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="user" aria-label="Владелец репозитория" />
<Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="trip-data" aria-label="Название репозитория" />
</div>
</Field>
<Field label="Personal Access Token" hint="fine-grained, Contents: Read and write">
<div className="relative">
<KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
<Input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className="pl-9" autoComplete="off" />
</div>
</Field>
{(error || sync.error) && (
<p className="flex items-start gap-1.5 rounded-xl bg-danger-soft p-2.5 text-xs font-semibold leading-relaxed text-danger-ink">
<AlertTriangle size={14} className="mt-0.5 shrink-0" />{error ?? sync.error}
</p>
)}
<Btn block size="lg" disabled={!valid || busy} onClick={() => void doConnect()}>
{busy ? <Spinner size={17} /> : <Github size={17} />}
{gh ? 'Переподключить' : 'Подключить GitHub'}
</Btn>
{!gh && (
<Btn block variant="outline" icon={FolderGit2} disabled={!valid || busy} onClick={() => void doCreate()}>
Создать закрытый репозиторий
</Btn>
)}
{gh && (
<div className="grid grid-cols-2 gap-2">
<Btn variant="soft" disabled={!online || sync.phase === 'syncing'} onClick={() => void syncNow()}>Обновить сейчас</Btn>
<Btn variant="ghost" className="text-danger-ink hover:bg-danger-soft" onClick={disconnect}>Отключить</Btn>
</div>
)}
{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить участника (Ссылка и QR)
</Btn>
)}
<div className="space-y-1.5 rounded-xl bg-paper-100 p-3 text-[11px] leading-relaxed text-mute-2">
<p className="font-bold text-pine-800">Синхронизация без конфликтов</p>
<p>Каждое действие — отдельный файл events/&#123;timestamp&#125;_&#123;user&#125;_&#123;id&#125;.json. Общие файлы никто не перезаписывает.</p>
<p>Чтение: catalog.json + users.json + history.json + все события по времени. Кнопка «Обновить» и автопроверка каждые 15 секунд на «Сборах».</p>
<p>Завершение поездки сжимает каталог, пишет архив и очищает events/. Токен хранится только в IndexedDB этого устройства.</p>
</div>
</div>
);
}
function ConfirmSheet({ state }: { state: Extract<SheetState, { type: 'confirm' }> }) {
const { closeSheet } = useApp();
return (
<div className="space-y-3">
<Row className={state.danger ? 'bg-danger-soft' : 'bg-trail-100'}>
<AlertTriangle size={22} className={cx('shrink-0', state.danger ? 'text-danger-mid' : 'text-trail-600')} />
<p className={cx('text-sm leading-relaxed', state.danger ? 'text-danger-ink' : 'text-trail-700')}>{state.text}</p>
</Row>
<Btn block variant={state.danger ? 'danger' : 'primary'} onClick={() => { state.onConfirm(); closeSheet(); }}>{state.confirmLabel}</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
const TITLES: Record<SheetState['type'], string> = {
item: 'Вещь',
assign: 'Кто возьмёт?',
category: 'Категория',
'category-delete': 'Удалить категорию?',
subcategory: 'Подкатегория',
'subcategory-delete': 'Удалить подкатегорию?',
location: 'Место хранения',
'location-delete': 'Удалить место?',
'bulk-category': 'Перенести в категорию',
archive: 'История поездок',
finish: 'Завершить поездку',
sync: 'Синхронизация с GitHub',
invite: 'Пригласить участника',
profile: 'Кто сейчас собирается?',
confirm: 'Подтвердите действие'
};
export function SheetHost() {
const { sheet, sheetKey, closeSheet } = useApp();
const [cached, setCached] = useState<SheetState | null>(sheet);
const [cachedKey, setCachedKey] = useState(sheetKey);
useEffect(() => {
if (sheet) { setCached(sheet); setCachedKey(sheetKey); }
}, [sheet, sheetKey]);
const s = sheet ?? cached;
const title = useMemo(() => {
if (!s) return '';
if (s.type === 'item') return s.id ? 'Изменить вещь' : 'Новая вещь';
if (s.type === 'category') return s.id ? 'Изменить категорию' : 'Новая категория';
if (s.type === 'subcategory') return 'Подкатегория ' + s.level + ' — переименовать';
if (s.type === 'location') return s.name ? 'Место хранения — изменить' : 'Новое место';
if (s.type === 'confirm') return s.title;
return TITLES[s.type];
}, [s]);
let body: ReactNode = null;
if (s) {
const key = s.type + '-' + cachedKey;
if (s.type === 'item') body = <ItemSheet key={key} state={s} />;
else if (s.type === 'assign') body = <AssignSheet key={key} state={s} />;
else if (s.type === 'category') body = <CategorySheet key={key} state={s} />;
else if (s.type === 'category-delete') body = <CategoryDeleteSheet key={key} state={s} />;
else if (s.type === 'subcategory') body = <SubCategorySheet key={key} state={s} />;
else if (s.type === 'subcategory-delete') body = <SubCategoryDeleteSheet key={key} state={s} />;
else if (s.type === 'location') body = <LocationSheet key={key} state={s} />;
else if (s.type === 'location-delete') body = <LocationDeleteSheet key={key} state={s} />;
else if (s.type === 'bulk-category') body = <BulkCategorySheet key={key} state={s} />;
else if (s.type === 'archive') body = <ArchiveSheet key={key} />;
else if (s.type === 'finish') body = <FinishSheet key={key} />;
else if (s.type === 'profile') body = <ProfileSheet key={key} />;
else if (s.type === 'sync') body = <SyncSheet key={key} />;
else if (s.type === 'invite') body = <InviteSheet key={key} />;
else if (s.type === 'confirm') body = <ConfirmSheet key={key} state={s} />;
}
return (
<Sheet open={Boolean(sheet)} onClose={closeSheet} title={title}>
{body}
</Sheet>
);
}
