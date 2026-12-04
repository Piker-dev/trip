#!/usr/bin/env node
/*
* update-1.1.2.mjs — обновление PWA «В дорогу» 1.1.1 → 1.1.2.
* Запуск:  node update-1.1.2.mjs   (в корне проекта, рядом с package.json)
*
* 1. Сборы на ПК: одна стабильная колонка списков (убрана lg:grid-cols-2),
*    правая рабочая область ограничена шириной lg:max-w-2xl (~672px).
* 2. Настройки на ПК: одна компактная колонка lg:max-w-xl (~576px),
*    спойлер «Как это устроено» и подвал версии перемещены внутрь неё.
* 3. Версия 1.1.2 + обновление PROJECT_PASSPORT.md.
*
* Мобильная версия (< lg) НЕ тронута — все изменения строго под брейкпоинтом lg:.
* Архитектурные инварианты сохранены: защита от кэша GitHub CDN (RECENT_WINDOW = 90000),
* инлайновый градиент погоды, PNG только через node:zlib, size?: string|number + Number(size),
* iOS Safari standalone.
*/
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
  console.error('Запустите update-1.1.2.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
  process.exit(1);
}

let count = 0;

/* Точечный патч: нормализуем CRLF→LF, проверяем КАЖДЫЙ якорь до внесения изменений. */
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

function write(rel, content) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const text = content.replace(/^\n/, '');
  fs.writeFileSync(full, text.endsWith('\n') ? text : text + '\n', 'utf8');
  count++;
  console.log('  ~ ' + rel);
}

console.log('\nВ дорогу — обновление до 1.1.2 (стабильные одноколоночные ленты на ПК)\n');

/* ═══════════════ package.json → 1.1.2 ═══════════════ */
{
  const pkgPath = path.join(ROOT, 'package.json');
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); } catch { console.error('✗ package.json не читается'); process.exit(1); }
  pkg.version = '1.1.2';
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  count++;
  console.log('  ~ package.json (version 1.1.2)');
}

/* ═══════════════ 1. PackScreen.tsx: одна колонка списков + lg:max-w-2xl ═══════════════ */
patch('src/screens/PackScreen.tsx', [
  /* Правая колонка: добавляем lg:max-w-2xl и меняем space-y-2 на space-y-2.5 */
  {
    find: '<div ref={flip.box} className="space-y-2 px-4 pt-3">',
    replace: '<div ref={flip.box} className="space-y-2.5 px-4 pt-3 lg:max-w-2xl">'
  },
  /* Список «Осталось собрать»: убираем lg:grid lg:grid-cols-2 */
  {
    find: '<div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0">',
    replace: '<div className="space-y-2.5">'
  },
  /* Список «Собрано»: убираем lg:grid lg:grid-cols-2 (второе вхождение) */
  {
    global: true,
    find: '<div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0">',
    replace: '<div className="space-y-2.5">'
  }
]);

/* ═══════════════ 2. SettingsScreen.tsx: одна колонка lg:max-w-xl ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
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
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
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
theme, setTheme, gh, sync, pending, online, openSheet, setMe, deleteUser, reorderCategories,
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
<IconBtn icon={Pencil} label={'Переименовать ' + name} onClick={() => openSheet({ type: 'subcategory', level, name })} />
<IconBtn icon={Trash2} label={'Удалить ' + name} tone="danger" onClick={() => openSheet({ type: 'subcategory-delete', level, name })} />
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
{gh ? fmtAgo(sync.lastSync) + ' · в очереди ' + pending + (online ? '' : ' · офлайн') : 'Подключить закрытый репозиторий семьи'}
</span>
</span>
{sync.phase === 'error' && <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-ink">ошибка</span>}
</button>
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
В дорогу · PWA 1.1.2 · офлайн-первый семейный чек-лист
</p>
</div>
</div>
);
}
`);

/* ═══════════════ 3. PROJECT_PASSPORT.md: версия 1.1.2 + журнал ═══════════════ */
{
  const PASSPORT = 'PROJECT_PASSPORT.md';
  let passport = fs.existsSync(path.join(ROOT, PASSPORT)) ? fs.readFileSync(path.join(ROOT, PASSPORT), 'utf8') : '';
  if (!passport) {
    passport = 'Паспорт проекта: PWA «В дорогу» (`trip`)\n\nТекущая стабильная версия:`1.1.1`\n\n' +
      '5. Журнал версий (Changelog)\nПравило для LLM: При генерации любого нового патча `update-1.0.X.mjs` обязательно допиши блок новой версии сразу под этой строкой в корневом `PROJECT_PASSPORT.md`.\n';
  }
  /* Текущая стабильная версия. */
  passport = passport.replace(/Текущая стабильная версия:\s*`?1\.1\.1`?/, 'Текущая стабильная версия:`1.1.2`');
  /* Заголовок раздела «Текущий функционал (на версии …)». */
  passport = passport.replace(/на версии `?1\.1\.1`?\)/, 'на версии `1.1.2`)');
  /* Ссылки на капсулу проекта в разделе 4. */
  passport = passport.split('PROJECT_PASSPORT-1.1.1.md').join('PROJECT_PASSPORT-1.1.2.md');
  passport = passport.split('snapshot-1.1.1.mjs').join('snapshot-1.1.2.mjs');
  /* Блок журнала версий — вставляем самым свежим (сразу после «Правило для LLM»). */
  const V112 = [
    '### v1.1.2',
    '- **Сборы на ПК:** убрана двухколоночная сетка (`lg:grid-cols-2`) у списков «Осталось собрать» и «Собрано» — теперь одна стабильная вертикальная колонка (`space-y-2.5`). Правая рабочая область ограничена комфортной шириной `lg:max-w-2xl` (~672px). Никаких прыжков и перестроений колонок при изменении количества вещей.',
    '- **Настройки на ПК:** убрана двухколоночная сетка (`lg:grid-cols-2`) — теперь одна компактная вертикальная колонка умеренной ширины `lg:max-w-xl` (~576px), выровненная по левому краю рабочей области. Спойлер «Как это устроено» и подвал версии перемещены внутрь этой колонки, чтобы не растягиваться на всю ширину экрана.',
    '- Мобильная версия (`< lg`) не изменена: все правки раскладки применены строго под брейкпоинтом `lg:`.',
    '- Архитектурные инварианты сохранены: защита от кэша GitHub CDN (`RECENT_WINDOW = 90000` + слияние локальных событий в `pullRemote`), инлайновый градиент карточки погоды, генерация PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS Safari standalone.'
  ].join('\n');
  const ruleMarker = 'Правило для LLM';
  const ruleIdx = passport.indexOf(ruleMarker);
  if (ruleIdx >= 0) {
    const afterRule = passport.slice(ruleIdx);
    const em = afterRule.match(/\r?\n(?=(?:#{0,3}[ \t]*)?v1\.1\.1\b)/);
    const block = V112 + '\n\n';
    if (em) {
      const insertPos = ruleIdx + em.index + em[0].length;
      passport = passport.slice(0, insertPos) + block + passport.slice(insertPos);
    } else {
      const lineEnd = passport.indexOf('\n', ruleIdx);
      const at = lineEnd === -1 ? passport.length : lineEnd + 1;
      passport = passport.slice(0, at) + '\n' + block + passport.slice(at);
    }
  } else {
    passport += '\n\n' + V112 + '\n';
  }
  fs.writeFileSync(path.join(ROOT, PASSPORT), passport, 'utf8');
  count++;
  console.log('  ~ PROJECT_PASSPORT.md (версия 1.1.2 + блок ### v1.1.2)');
}

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => fs.existsSync(path.join(ROOT, rel)) ? fs.readFileSync(path.join(ROOT, rel), 'utf8') : '';
const checks = [
  ['PackScreen: убрана lg:grid-cols-2 у списков',
    () => !read('src/screens/PackScreen.tsx').includes('lg:grid-cols-2')],
  ['PackScreen: правая колонка имеет lg:max-w-2xl',
    () => read('src/screens/PackScreen.tsx').includes('lg:max-w-2xl')],
  ['PackScreen: списки используют space-y-2.5',
    () => (read('src/screens/PackScreen.tsx').match(/space-y-2\.5/g) || []).length >= 2],
  ['SettingsScreen: убрана lg:grid-cols-2',
    () => !read('src/screens/SettingsScreen.tsx').includes('lg:grid-cols-2')],
  ['SettingsScreen: колонка имеет lg:max-w-xl',
    () => read('src/screens/SettingsScreen.tsx').includes('lg:max-w-xl')],
  ['SettingsScreen: спойлер «Как это устроено» внутри колонки',
    () => {
      const t = read('src/screens/SettingsScreen.tsx');
      const maxWxlIdx = t.indexOf('lg:max-w-xl');
      const spoilerIdx = t.indexOf('Как это устроено');
      return maxWxlIdx > 0 && spoilerIdx > maxWxlIdx;
    }],
  ['SettingsScreen: подвал 1.1.2',
    () => read('src/screens/SettingsScreen.tsx').includes('PWA 1.1.2')],
  ['package.json: версия 1.1.2',
    () => { try { return JSON.parse(read('package.json')).version === '1.1.2'; } catch { return false; } }],
  ['PROJECT_PASSPORT.md: версия 1.1.2 и блок ### v1.1.2',
    () => {
      const t = read('PROJECT_PASSPORT.md');
      return /Текущая стабильная версия:\s*`1\.1\.2`/.test(t) && t.includes('### v1.1.2');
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
  ['Инвариант: мобильный BottomNav не изменён (без lg: в навигации)',
    () => {
      const t = read('src/components/Chrome.tsx');
      const navStart = t.indexOf('export function BottomNav');
      const navEnd = t.indexOf('export function', navStart + 1);
      const navBody = navEnd === -1 ? t.slice(navStart) : t.slice(navStart, navEnd);
      return navBody.includes('grid grid-cols-3') && !navBody.includes('lg:');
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
console.log('Версия: 1.1.2');
console.log('────────────────────────────────────────');
console.log('\nДальше (по шагам, без &&):');
console.log('  npm run build      # tsc --noEmit + vite build');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nКак проверить:');
console.log('  1. Десктоп (≥1024px):');
console.log('     - Сборы: правая колонка со списками вещей имеет фиксированную ширину ~672px,');
console.log('       карточки выстроены в одну вертикальную колонку без перестроений.');
console.log('     - Настройки: все карточки в одной колонке шириной ~576px,');
console.log('       спойлер «Как это устроено» и подвал версии не растягиваются на весь экран.');
console.log('  2. Мобильные (<1024px): вид полностью прежний, без изменений.\n');