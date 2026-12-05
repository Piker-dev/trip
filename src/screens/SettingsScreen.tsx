import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
Archive, ChevronDown, Download, Flag, Github, GripVertical, Layers, Moon, Package, Palette, Pencil,
QrCode, Sun, Tag, Trash2, Upload, Users, Warehouse
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { palette } from '../theme';
import { ActionLink, Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented, Switch } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';
/* 1.0.8: длинные списки убраны в сворачиваемые спойлеры с количеством в заголовке. */
function Spoiler({ icon: I, title, count, children }: {
icon: LucideIcon; title: string; count?: number; children: ReactNode;
}) {
return (
<details className="group rounded-2xl border border-paper-200 bg-surface shadow-card">
<summary className="flex cursor-pointer select-none items-center gap-1.5 px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<I size={13} className="shrink-0" />
<span className="min-w-0 flex-1 truncate">{title}{count !== undefined ? ' · ' + count : ''}</span>
<ChevronDown size={15} className="ml-auto shrink-0 text-mute-1 transition-transform duration-300 group-open:rotate-180" />
</summary>
<div className="space-y-2 border-t border-paper-200 p-3">{children}</div>
</details>
);
}
export function SettingsScreen() {
const {
items, categories, users, me, trips, locations, locationIconOf, subCategories1, subCategories2,
theme, setTheme, gh, sync, pending, online, offlineMode, setOfflineMode, openSheet, setMe, deleteUser, reorderCategories,
exportCsv, importCsv
} = useApp();
const fileRef = useRef<HTMLInputElement>(null);
const [dragId, setDragId] = useState<string | null>(null);
const [order, setOrder] = useState<string[] | null>(null);
const shownCategories = order
? (order.map((id) => categories.find((c) => c.id === id)).filter(Boolean) as typeof categories)
: categories;
const startDrag = (id: string) => { setDragId(id); setOrder(categories.map((c) => c.id)); };
const moveDrag = (overId: string) => {
if (!dragId || !order || dragId === overId) return;
const next = [...order];
const from = next.indexOf(dragId);
const to = next.indexOf(overId);
if (from < 0 || to < 0) return;
next.splice(to, 0, ...next.splice(from, 1));
setOrder(next);
};
const endDrag = () => {
if (order && dragId) {
const changed = order.some((id, i) => id !== categories[i]?.id);
if (changed) reorderCategories(order);
}
setDragId(null);
setOrder(null);
};
const subCount = (level: 1 | 2, name: string) =>
items.filter((i) => (level === 2 ? i.subCategory2 : i.subCategory1) === name).length;
const subRow = (level: 1 | 2, name: string) => (
<div key={level + ':' + name} className="flex items-center gap-2 rounded-xl border border-pine-200/80 bg-pine-50/70 p-2">
<span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-pine-100 text-pine-600">
<Icon name="tag" size={15} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[13px] font-bold text-pine-900">{name}</p>
<p className="text-[10px] font-semibold text-pine-600">{things(subCount(level, name))}</p>
</div>
<ActionLink onClick={() => openSheet({ type: 'subcategory', level, name })} title={'Переименовать ' + name}>
<Pencil size={11} />Изменить
</ActionLink>
<ActionLink onClick={() => openSheet({ type: 'subcategory-delete', level, name })} title={'Удалить ' + name}>
<Trash2 size={11} />Удалить
</ActionLink>
</div>
);
return (
<div className="space-y-5 px-4 pt-4">
<h1 className="font-display text-lg font-bold text-pine-950">Настройки</h1>
{/* 1.1.2: одна компактная вертикальная колонка умеренной ширины на ПК */}
<div className="space-y-5 lg:max-w-xl">
<section className="space-y-2">
<SectionTitle icon={Palette}>Оформление</SectionTitle>
<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<Segmented<ThemeMode>
value={theme}
onChange={setTheme}
options={[{ value: 'light', label: 'Светлая тема' }, { value: 'dark', label: 'Тёмная тема' }]}
/>
<div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold text-mute-2">
{theme === 'light' ? <Sun size={14} className="text-trail-600" /> : <Moon size={14} className="text-info-mid" />}
{theme === 'light'
? 'Глубокий хвойный текст на тёплой бумаге — читается на ярком солнце.'
: 'Ночной лагерь: тёмный фон и светлый текст для вечерних сборов.'}
</div>
</div>
</section>
<section className="space-y-2">
<SectionTitle icon={Github}>Синхронизация с GitHub</SectionTitle>
<button onClick={() => openSheet({ type: 'sync' })} className="flex w-full items-center gap-3 rounded-2xl border border-paper-200 bg-surface p-3 text-left shadow-card transition active:scale-[.98]">
<span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', gh ? 'bg-pine-600 text-white' : 'bg-paper-100 text-mute-2')}>
<Github size={19} />
</span>
<span className="min-w-0 flex-1">
<span className="block truncate text-sm font-bold text-pine-950">{gh ? gh.owner + '/' + gh.repo : 'Локальный режим'}</span>
<span className="block text-xs font-semibold text-mute-2">
{offlineMode ? 'Офлайн-режим · запросы к GitHub отключены' + (pending > 0 ? ' · не отправлено ' + pending : '') : gh ? fmtAgo(sync.lastSync) + ' · в очереди ' + pending + (online ? '' : ' · офлайн') : 'Подключить закрытый репозиторий семьи'}
</span>
</span>
{offlineMode ? (
<span className="shrink-0 rounded-full bg-paper-100 px-2 py-0.5 text-[10px] font-bold text-mute-2">Офлайн-режим</span>
) : sync.phase === 'error' ? (
<span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-ink">ошибка</span>
) : null}
</button>
{/* 1.1.7: ручной офлайн-режим — запросы к GitHub полностью отключаются. */}
<div className="flex items-start gap-3 rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<span className="min-w-0 flex-1">
<span className="block text-sm font-bold text-pine-950">Работать офлайн</span>
<span className="mt-0.5 block text-[11px] font-medium leading-relaxed text-mute-2">
Отключить запросы к GitHub; изменения сохранятся локально и отправятся позже
</span>
{offlineMode && pending > 0 && (
<span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[10px] font-bold text-mute-2">
Не отправлено: {pending}
</span>
)}
</span>
<Switch checked={offlineMode} onChange={() => setOfflineMode(!offlineMode)} label="Работать офлайн" />
</div>
{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить участника (Ссылка и QR)
</Btn>
)}
</section>
<section className="space-y-2">
<SectionTitle icon={Users}>Кто сейчас собирается</SectionTitle>
{users.length === 0 && (
<p className="rounded-xl bg-paper-100 p-3 text-xs leading-relaxed text-mute-2">
Пока никого нет. Создайте первый профиль — имя и цвет появятся на галочках «Взяли» и в фильтре «Мои».
</p>
)}
{users.map((u) => {
const on = me?.id === u.id;
const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
return (
<div key={u.id}
className={cx('flex items-center gap-1 rounded-2xl border-2 p-2.5 transition',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface')}>
<button onClick={() => setMe(u.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left transition active:scale-[.98]">
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>✓</span>
</button>
<IconBtn icon={Trash2} label={'Удалить участника ' + u.name} tone="danger"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить участника?',
text: 'Профиль «' + u.name + '» будет удалён. Назначенные ему вещи станут ничьими, а отметки «Взяли» с его именем снимутся. Каталог вещей не изменится.',
confirmLabel: 'Удалить участника',
danger: true,
onConfirm: () => deleteUser(u.id)
})} />
</div>
);
})}
<Btn block variant="outline" onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>
</section>
<Spoiler icon={Tag} title="Категории вещей" count={categories.length}>
<div className="space-y-2">
{shownCategories.map((c) => {
const p = palette(c.color);
const count = items.filter((i) => i.category === c.id).length;
return (
<div key={c.id}
data-cat-id={c.id}
onDragOver={(e) => { e.preventDefault(); moveDrag(c.id); }}
onDrop={endDrag}
className={cx('flex items-center gap-2 rounded-2xl border bg-surface p-2.5 transition',
dragId === c.id ? 'border-pine-500 opacity-70' : 'border-paper-200')}>
<span
draggable
onDragStart={() => startDrag(c.id)}
onDragEnd={endDrag}
onTouchStart={() => startDrag(c.id)}
onTouchMove={(e) => {
const t = e.touches[0];
const el = document.elementFromPoint(t.clientX, t.clientY)?.closest('[data-cat-id]');
const id = el?.getAttribute('data-cat-id');
if (id) moveDrag(id);
}}
onTouchEnd={endDrag}
className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-mute-1 active:cursor-grabbing"
aria-label={'Переместить ' + c.name}
>
<GripVertical size={15} />
</span>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: p.bg, color: p.fg }}>
<Icon name={c.icon} size={19} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[14px] font-bold text-pine-950">{c.name}</p>
<p className="text-[11px] font-semibold text-mute-2">{things(count)} в базе</p>
</div>
<IconBtn icon={Pencil} label={'Изменить ' + c.name} onClick={() => openSheet({ type: 'category', id: c.id })} />
<IconBtn icon={Trash2} label={'Удалить ' + c.name} tone="danger" onClick={() => openSheet({ type: 'category-delete', id: c.id })} />
</div>
);
})}
</div>
<Btn block variant="outline" onClick={() => openSheet({ type: 'category' })}>Добавить категорию</Btn>
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Перетащите за ручку, чтобы изменить порядок. Иконку и цвет вы выбираете сами из 42 универсальных иконок.
При импорте CSV неизвестные категории создаются автоматически.
</p>
</Spoiler>
<Spoiler icon={Layers} title="Подкатегории" count={subCategories1.length + subCategories2.length}>
{subCategories1.length === 0 && subCategories2.length === 0 ? (
<p className="rounded-xl bg-paper-100 p-3 text-xs leading-relaxed text-mute-2">
Подкатегорий пока нет. Заполните «Подкатегория 1» и «Подкатегория 2» в карточке вещи —
например, Снасти / Катушки / Карп. После этого появятся фильтры в Каталоге и на Сборах.
</p>
) : (
<>
{subCategories1.length > 0 && (
<>
<p className="px-0.5 text-[10px] font-bold uppercase tracking-wider text-mute-1">Уровень 1 · например: Катушки, Стойки</p>
<div className="space-y-1.5">{subCategories1.map((s) => subRow(1, s))}</div>
</>
)}
{subCategories2.length > 0 && (
<>
<p className="px-0.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-mute-1">Уровень 2 · например: Карп, Фидер</p>
<div className="space-y-1.5">{subCategories2.map((s) => subRow(2, s))}</div>
</>
)}
</>
)}
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Переименование обновляет подкатегорию у всех вещей, удаление только очищает это поле —
сами вещи, категории и места хранения остаются на месте.
</p>
</Spoiler>
<Spoiler icon={Warehouse} title="Места хранения" count={locations.length}>
<div className="space-y-2">
{locations.map((l) => {
const count = items.filter((i) => i.location === l).length;
return (
<div key={l} className="flex items-center gap-2 rounded-2xl border border-paper-200 bg-surface p-2.5">
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6edf0] text-[#2b4c5e] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={locationIconOf(l)} size={19} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[14px] font-bold text-pine-950">{l}</p>
<p className="text-[11px] font-semibold text-mute-2">{things(count)} в базе</p>
</div>
<IconBtn icon={Pencil} label={'Изменить ' + l} onClick={() => openSheet({ type: 'location', name: l })} />
<IconBtn icon={Trash2} label={'Удалить ' + l} tone="danger" onClick={() => openSheet({ type: 'location-delete', name: l })} />
</div>
);
})}
</div>
<Btn block variant="outline" onClick={() => openSheet({ type: 'location' })}>Добавить место</Btn>
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Иконку места вы выбираете сами из 42 вариантов — никакой привязки к названию.
Переименование обновляет место у всех его вещей, а удаление переносит вещи в другое место.
</p>
</Spoiler>
<section className="space-y-2">
<SectionTitle icon={Archive}>История поездок</SectionTitle>
<button onClick={() => openSheet({ type: 'archive' })} className="flex w-full items-center gap-3 rounded-2xl border border-paper-200 bg-surface p-3 text-left shadow-card transition active:scale-[.98]">
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-100 text-pine-500"><Archive size={19} /></span>
<span className="min-w-0 flex-1">
<span className="block text-sm font-bold text-pine-950">Архив поездок · {trips.length}</span>
<span className="block text-xs font-semibold text-mute-2">выводы и списки для повторных сборов</span>
</span>
</button>
<Btn block icon={Flag} disabled={!items.some((i) => i.toTake)} onClick={() => openSheet({ type: 'finish' })}>Завершить поездку</Btn>
</section>
<section className="space-y-2">
<SectionTitle icon={Package}>База вещей · CSV</SectionTitle>
<div className="space-y-2 rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<Btn block icon={Download} onClick={exportCsv}>Экспорт в CSV</Btn>
<Btn block variant="outline" icon={Upload} onClick={() => fileRef.current?.click()}>Импорт из CSV</Btn>
<input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importCsv(f); }} />
<p className="text-center text-[11px] font-semibold text-mute-2">{things(items.length)} · UTF-8 BOM для Excel</p>
<details className="rounded-lg bg-paper-100 px-3 py-2 text-xs text-mute-2">
<summary className="cursor-pointer select-none font-bold text-pine-500">Формат файла</summary>
<code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">ID;Название;Категория;Подкатегория 1;Подкатегория 2;Место хранения;Количество;Поездок;Комментарий</code>
<p className="mt-1.5 leading-relaxed">
ID — 5-значный номер: первые две цифры — блок категории, следующие две — хеш названия вещи,
последняя — порядковый номер дубля. Поэтому вещи одной категории и с похожими названиями стоят рядом.
Подкатегории читаются из колонок «Подкатегория 1» / «Подкатегория 2» (или sub1 / sub2);
старые файлы без этих колонок импортируются как раньше.
</p>
</details>
</div>
</section>
{/* 1.1.2: спойлер «Как это устроено» и подвал версии — внутри колонки lg:max-w-xl */}
<section>
<details className="group rounded-2xl border border-paper-200 bg-surface shadow-card">
<summary className="flex cursor-pointer select-none items-center gap-1.5 px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<Palette size={13} />
Как это устроено
<ChevronDown size={15} className="ml-auto text-mute-1 transition-transform duration-300 group-open:rotate-180" />
</summary>
<div className="border-t border-paper-200 p-3.5 text-xs leading-relaxed text-mute-3">
<ul className="space-y-2">
{[
'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
'Номер вещи (#42151) = блок категории + хеш названия + номер дубля: одна категория — свой блок тысяч.',
'42 универсальные иконки: одинаковый пикер для категорий и мест хранения, выбор сохраняется в данных.',
'Фильтры в Каталоге и на Сборах сворачиваются одной кнопкой — точка-индикатор показывает активный фильтр.',
'Две подкатегории на вещь (Снасти / Катушки / Карп) — отдельные ленты фильтров и хештеги.',
'Счётчик поездок растёт при завершении поездки; сортировка «По популярности» показывает самые ходовые вещи.',
'Автоотправка изменений — 1.5 секунды. «Обновить» работает в два шага: выгрузка очереди в events/, затем скачивание всех событий семьи.',
'Защита от кэша GitHub CDN: локальные события последних 90 секунд всегда подмешиваются к серверным — галочки не «прыгают» назад.',
'Погода: почасовые интервалы дождя, снега, грозы и шквала (от 15 м/с), диапазон температур в две строки.',
'iPhone: приложение зафиксировано по границам экрана, шапка ниже чёлки, меню выше Home Indicator.',
'IndexedDB хранит каталог, историю, прогноз и очередь событий — приложение полностью работает без интернета.',
'Каждое разрушающее действие можно отменить в уведомлении.'
].map((t) => (
<li key={t} className="flex items-start gap-2">
<span className="mt-0.5 shrink-0 font-bold text-ok-mid">✓</span>
{t}
</li>
))}
</ul>
</div>
</details>
</section>
<p className="flex items-center justify-center gap-1.5 pb-2 pt-1 text-[11px] font-semibold text-mute-1">
PWA 1.1.7 · оффлайн чек-лист для сбора вещей · В дорогу
</p>
</div>
</div>
);
}
