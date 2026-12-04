#!/usr/bin/env node
/*
 * update-1.1.5.mjs — PWA «В дорогу» v1.1.5
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. Единый компонент ActionLink (ui.tsx) + применение ко всем второстепенным
 *     текстовым действиям (Очистить / Сбросить · N / Взять все / Изменить / Удалить …).
 *  2. TopBar скрыт на lg: (дубли синхронизации и темы убраны с ПК).
 *  3. store.clearAllToTake() с window.confirm + кнопки «Очистить (N)» на ПК и мобилке.
 *  4. Пустые подкатегории (0 вещей) не рендерятся, активный чип остаётся видимым.
 *  5. «Сохранить вид» и сохранённые виды полностью удалены; «Сбросить · N» — в строке сортировки.
 *  6. Подвал Настроек: PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу.
 *  7. package.json → 1.1.5, PROJECT_PASSPORT.md → 1.1.5 + стандарт ActionLink + ### v1.1.5.
 *
 * ИНВАРИАНТЫ НЕ ТРОНУТЫ: RECENT_WINDOW=90000 + слияние localEvents в pullRemote;
 * инлайновый градиент погоды; PNG только node:zlib; size?: string|number + Number(size);
 * iOS standalone; .github/workflows/deploy.yml НЕ перезаписывается.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.5.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.5';
const PREV = '1.1.4';

/* ─────────────────────────── утилиты патчинга ─────────────────────────── */

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function patchFile(rel, edits) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    throw new Error('Не найден файл ' + rel + ' — запускайте скрипт из корня проекта (рядом с package.json).');
  }
  let src = fs.readFileSync(full, 'utf8');
  let changed = 0;

  for (const e of edits) {
    if (e.done && src.includes(e.done)) {
      console.log('  · ' + rel + ': ' + e.label + ' — уже применено, пропуск');
      continue;
    }

    if (e.all) {
      const count = src.split(e.search).length - 1;
      if (count === 0) {
        if (e.soft) { console.log('  · ' + rel + ': ' + e.label + ' — якорь отсутствует, пропуск'); continue; }
        throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + ')');
      }
      if (e.expect && count !== e.expect) {
        throw new Error('Ожидалось ' + e.expect + ' вхождений, найдено ' + count + ' (' + rel + ' :: ' + e.label + ')');
      }
      src = src.split(e.search).join(e.replace);
      changed++;
      console.log('  ✓ ' + rel + ': ' + e.label + ' (×' + count + ')');
      continue;
    }

    const i = src.indexOf(e.search);
    if (i !== -1) {
      if (src.indexOf(e.search, i + e.search.length) !== -1) {
        throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
      }
      src = src.slice(0, i) + e.replace + src.slice(i + e.search.length);
      changed++;
      console.log('  ✓ ' + rel + ': ' + e.label);
      continue;
    }

    /* Толерантный fallback: CRLF и возможные отступы между строками якоря. */
    const pattern = e.search.split('\n').map(escapeRegExp).join('\\r?\\n[ \\t]*');
    const re = new RegExp(pattern, 'g');
    const m = src.match(re);
    if (!m || m.length === 0) {
      if (e.soft) { console.log('  · ' + rel + ': ' + e.label + ' — уже удалено/отсутствует, пропуск'); continue; }
      throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + '). Файлы отличаются от снимка 1.1.4.');
    }
    if (m.length !== 1) throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
    src = src.replace(re, e.replace.replace(/\$/g, '$$$$'));
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }

  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. ui.tsx — компонент ActionLink + единый стиль ─────────────── */

const ACTION_LINK = `/* 1.1.5: единый дизайн-стандарт второстепенных текстовых действий — ссылка-пилюля ActionLink.
Цветные бейджи участников под этот стандарт НЕ попадают. */
export function ActionLink({ children, onClick, className, title, disabled }: {
children: React.ReactNode; onClick?: () => void; className?: string; title?: string; disabled?: boolean;
}) {
return (
<button
type="button"
onClick={onClick}
title={title}
disabled={disabled}
className={cx(
'inline-flex items-center gap-1 rounded-md border border-pine-600/25 bg-pine-50/70 px-1.5 py-0.5 text-[11px] font-medium text-pine-700 underline decoration-dotted underline-offset-2 transition hover:bg-pine-100/80 active:scale-95 dark:border-pine-400/25 dark:bg-pine-900/30 dark:text-pine-300 dark:hover:bg-pine-900/50',
'disabled:cursor-not-allowed disabled:opacity-50',
className
)}
>
{children}
</button>
);
}
`;

patchFile('src/components/ui.tsx', [
  {
    label: 'новый компонент ActionLink',
    done: 'export function ActionLink(',
    search: `export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {`,
    replace: ACTION_LINK + `export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {`
  },
  {
    label: 'NotePanel «Изменить» → ActionLink',
    done: '<ActionLink onClick={onEdit} className="shrink-0">Изменить</ActionLink>',
    search: `<button onClick={onEdit} className="shrink-0 text-[11px] font-bold text-pine-500 underline underline-offset-2">Изменить</button>`,
    replace: `<ActionLink onClick={onEdit} className="shrink-0">Изменить</ActionLink>`
  },
  {
    label: 'EmptyState action2 → ActionLink',
    done: '<ActionLink onClick={onAction2}>{action2}</ActionLink>',
    search: `<button onClick={onAction2} className="text-xs font-bold text-pine-500 underline underline-offset-2">{action2}</button>`,
    replace: `<ActionLink onClick={onAction2}>{action2}</ActionLink>`
  }
]);

/* ─────────────── 2. Chrome.tsx — TopBar скрыт на lg: ─────────────── */

patchFile('src/components/Chrome.tsx', [
  {
    label: 'TopBar: lg:hidden (без дублей синхронизации/темы на ПК)',
    done: 'backdrop-blur lg:hidden',
    search: `className="ios-standalone-top relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 backdrop-blur"`,
    replace: `className="ios-standalone-top relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 backdrop-blur lg:hidden"`
  }
]);

/* ─────────────── 3. store.tsx — clearAllToTake + удаление видов ─────────────── */

patchFile('src/store.tsx', [
  {
    label: 'импорт типов: убран SavedView',
    done: 'PendingCompaction, SheetState',
    search: `PendingCompaction, SavedView, SheetState`,
    replace: `PendingCompaction, SheetState`
  },
  {
    label: 'Ctx: метод clearAllToTake',
    done: 'clearAllToTake: () => void;',
    search: `bulkCategory: (ids: string[], categoryId: string) => void;`,
    replace: `bulkCategory: (ids: string[], categoryId: string) => void;
clearAllToTake: () => void;`
  },
  {
    label: 'Ctx: удалены views / saveView / deleteView',
    soft: true,
    search: `views: SavedView[];
saveView: (v: Omit<SavedView, 'id'>) => void;
deleteView: (id: string) => void;
`,
    replace: ``
  },
  {
    label: 'удалено состояние views',
    soft: true,
    search: `const [views, setViews] = useState<SavedView[]>([]);
`,
    replace: ``
  },
  {
    label: 'загрузка IndexedDB: убран db.loadViews()',
    done: 'const [b, r, q, t, m, g, http, ev, ls, rec] = await Promise.all([',
    search: `const [b, r, q, t, m, g, http, ev, v, ls, rec] = await Promise.all([`,
    replace: `const [b, r, q, t, m, g, http, ev, ls, rec] = await Promise.all([`
  },
  {
    label: 'загрузка IndexedDB: убран вызов loadViews',
    done: 'db.loadEventCache(), db.loadLastSync()',
    search: `db.loadEventCache(), db.loadViews(), db.loadLastSync()`,
    replace: `db.loadEventCache(), db.loadLastSync()`
  },
  {
    label: 'удалён setViews(v)',
    soft: true,
    search: `setViews(v);
`,
    replace: ``
  },
  {
    label: 'удалён эффект saveViews',
    soft: true,
    search: `useEffect(() => { if (ready) void db.saveViews(views); }, [ready, views]);
`,
    replace: ``
  },
  {
    label: 'реализация clearAllToTake (confirm + item/take false)',
    done: 'const clearAllToTake = useCallback(() => {',
    search: `const bulkTake: Ctx['bulkTake'] = useCallback((ids, value) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/take', payload: { id, toTake: value } }) as Draft), {
toast: value ? 'В поездку: ' + things(ids.length) : 'Убрано из поездки: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);`,
    replace: `const bulkTake: Ctx['bulkTake'] = useCallback((ids, value) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/take', payload: { id, toTake: value } }) as Draft), {
toast: value ? 'В поездку: ' + things(ids.length) : 'Убрано из поездки: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);
/* 1.1.5: очистка всего списка поездки — без архивации и без роста tripsCount.
Событие item/take(false) само сбрасывает packed / packedBy / assignedTo. */
const clearAllToTake = useCallback(() => {
const ids = derived.items.filter((i) => i.toTake).map((i) => i.id);
if (!ids.length) return;
if (!window.confirm('Снять отметку «В поездку» со всех вещей?')) return;
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/take', payload: { id, toTake: false } }) as Draft), {
toast: 'Список поездки очищен · ' + things(ids.length),
kind: 'info',
undo: before
});
}, [derived.items, emit, snapshotOf]);`
  },
  {
    label: 'удалены saveView / deleteView',
    soft: true,
    search: `/* ── сохранённые виды ── */
const saveView: Ctx['saveView'] = useCallback((v) => {
const view: SavedView = { id: uid(), ...v };
setViews((list) => [...list, view]);
pushToast('Вид «' + view.name + '» сохранён', 'success');
}, [pushToast]);
const deleteView = useCallback((id: string) => setViews((list) => list.filter((v) => v.id !== id)), []);
`,
    replace: ``
  },
  {
    label: 'value: добавлен clearAllToTake',
    done: 'bulkTake, bulkPack, bulkDelete, bulkCategory, clearAllToTake,',
    search: `bulkTake, bulkPack, bulkDelete, bulkCategory,`,
    replace: `bulkTake, bulkPack, bulkDelete, bulkCategory, clearAllToTake,`
  },
  {
    label: 'value: удалены views / saveView / deleteView',
    soft: true,
    search: `views, saveView, deleteView,
`,
    replace: ``
  }
]);

/* ─────────────── 4. CatalogScreen.tsx ─────────────── */

patchFile('src/screens/CatalogScreen.tsx', [
  {
    label: 'импорт lucide: убран Bookmark',
    done: 'ArrowDownUp, CheckCheck, ChevronDown',
    search: `ArrowDownUp, Bookmark, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,`,
    replace: `ArrowDownUp, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,`
  },
  {
    label: 'импорт ui: ActionLink вместо Sheet',
    done: 'import { ActionLink, Btn, Chip, EmptyState',
    search: `import { Btn, Chip, EmptyState, FilterToggle, Icon, IconBtn, LocChip, Select, Sheet, SubChip } from '../components/ui';`,
    replace: `import { ActionLink, Btn, Chip, EmptyState, FilterToggle, Icon, IconBtn, LocChip, Select, SubChip } from '../components/ui';`
  },
  {
    label: 'store: clearAllToTake вместо views/saveView/deleteView',
    done: 'subCategories1, subCategories2, clearAllToTake,',
    search: `items, categories, locations, locationIconOf, subCategories1, subCategories2, views, saveView, deleteView,`,
    replace: `items, categories, locations, locationIconOf, subCategories1, subCategories2, clearAllToTake,`
  },
  {
    label: 'удалены состояния saveOpen / viewName',
    soft: true,
    search: `const [saveOpen, setSaveOpen] = useState(false);
const [viewName, setViewName] = useState('');
`,
    replace: ``
  },
  {
    label: 'счётчик активных фильтров activeFilterCount',
    done: 'const activeFilterCount =',
    search: `const filtersActive = Boolean(query.trim()) || category !== 'all' || sub1 !== 'all' || sub2 !== 'all' || location !== 'all' || sort !== 'category';`,
    replace: `/* 1.1.5: число активных условий для кнопки «Сбросить · N». */
const activeFilterCount = (query.trim() ? 1 : 0) + (category !== 'all' ? 1 : 0) + (sub1 !== 'all' ? 1 : 0) + (sub2 !== 'all' ? 1 : 0) + (location !== 'all' ? 1 : 0) + (sort !== 'category' ? 1 : 0);
const filtersActive = activeFilterCount > 0;`
  },
  {
    label: 'видимые подкатегории: только непустые или активные',
    done: 'const sub1Visible =',
    search: `const countSub2 = (v: string) => sub2Base.filter((i) => (i.subCategory2 ?? '') === v).length;`,
    replace: `const countSub2 = (v: string) => sub2Base.filter((i) => (i.subCategory2 ?? '') === v).length;
/* 1.1.5: чипы подкатегорий с 0 вещей скрыты; активный чип остаётся, чтобы его можно было отжать. */
const sub1Visible = sub1Options.filter((s) => sub1 === s || countSub1(s) > 0);
const sub2Visible = sub2Options.filter((s) => sub2 === s || countSub2(s) > 0);`
  },
  {
    label: 'удалён applyView',
    soft: true,
    search: `const applyView = (id: string) => {
const v = views.find((x) => x.id === id);
if (!v) return;
setQuery(v.query);
setCategory(v.category);
setSub1(v.sub1 ?? 'all');
setSub2(v.sub2 ?? 'all');
setLocation(v.location);
setSort(v.sort);
setCollapsed({});
};
`,
    replace: ``
  },
  {
    label: 'шапка: «Очистить (N)» рядом со счётчиком (мобилка)',
    done: '<ActionLink onClick={clearAllToTake} className="lg:hidden"',
    search: `<p className="mt-0.5 text-xs font-semibold text-mute-2">
{things(items.length)} · категорий: {categories.length} · в поездку: {takenCount}
</p>`,
    replace: `<p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-mute-2">
<span>{things(items.length)} · категорий: {categories.length} · в поездку: {takenCount}</span>
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="lg:hidden" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
</p>`
  },
  {
    label: 'строка сортировки: «Сбросить · N» вместо бейджа счётчика',
    done: '<X size={11} />Сбросить · {activeFilterCount}',
    search: `<span className="shrink-0 rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-mute-2" aria-label="Найдено вещей">
{sorted.length}
</span>`,
    replace: `{filtersActive && (
<ActionLink onClick={resetFilters} className="shrink-0" title="Сбросить поиск и фильтры">
<X size={11} />Сбросить · {activeFilterCount}
</ActionLink>
)}`
  },
  {
    label: 'ряд Подкатегории 1: только видимые чипы',
    done: '{sub1Visible.length > 0 && (',
    search: `{sub1Options.length > 0 && (`,
    replace: `{sub1Visible.length > 0 && (`
  },
  {
    label: 'ряд Подкатегории 1: map видимых',
    done: '{sub1Visible.map((s) => (',
    search: `{sub1Options.map((s) => (`,
    replace: `{sub1Visible.map((s) => (`
  },
  {
    label: 'ряд Подкатегории 2: только видимые чипы',
    done: '{sub2Visible.length > 0 && (',
    search: `{sub2Options.length > 0 && (`,
    replace: `{sub2Visible.length > 0 && (`
  },
  {
    label: 'ряд Подкатегории 2: map видимых',
    done: '{sub2Visible.map((s) => (',
    search: `{sub2Options.map((s) => (`,
    replace: `{sub2Visible.map((s) => (`
  },
  {
    label: 'удалён ряд сохранённых видов + «Сохранить вид» + старый «Сбросить»',
    soft: true,
    search: `{(views.length > 0 || filtersActive) && (
<div className="no-scrollbar -mx-4 mt-1.5 flex items-center gap-1.5 overflow-x-auto px-4">
<Bookmark size={13} className="shrink-0 text-mute-1" />
{views.map((v) => (
<span key={v.id} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-pine-200 bg-pine-50 pl-2.5 pr-1 text-[11px] font-bold text-pine-800">
<button onClick={() => applyView(v.id)}>{v.name}</button>
<button onClick={() => deleteView(v.id)} aria-label={'Удалить вид ' + v.name} className="grid h-6 w-6 place-items-center rounded-full text-pine-500 hover:bg-pine-100">
<X size={11} />
</button>
</span>
))}
{filtersActive && (
<button onClick={() => { setViewName(''); setSaveOpen(true); }} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-pine-300 px-2.5 text-[11px] font-bold text-pine-500">
<Plus size={12} />Сохранить вид
</button>
)}
{filtersActive && (
<button onClick={resetFilters} className="h-8 shrink-0 rounded-full px-2 text-[11px] font-bold text-mute-2 underline underline-offset-2">Сбросить</button>
)}
</div>
)}
`,
    replace: ``
  },
  {
    label: 'ПК: «+» ниже (lg:bottom-5 lg:right-6) + «Очистить (N)» слева',
    done: 'bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:bottom-5 lg:right-6',
    search: `{!selectMode && (
<button
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}
aria-label="Добавить вещь"
title="Добавить вещь"
className="absolute right-4 z-30 grid h-13 w-13 place-items-center rounded-full bg-pine-700 text-white shadow-xl shadow-black/40 transition hover:bg-pine-600 active:scale-95"
style={{ bottom: 'calc(92px + env(safe-area-inset-bottom))' }}
>
<Plus size={24} strokeWidth={2.5} />
</button>
)}`,
    replace: `{!selectMode && (
<div className="absolute right-4 z-30 flex items-center gap-2.5 bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:bottom-5 lg:right-6">
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="hidden lg:inline-flex" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
<button
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}
aria-label="Добавить вещь"
title="Добавить вещь"
className="grid h-13 w-13 place-items-center rounded-full bg-pine-700 text-white shadow-xl shadow-black/40 transition hover:bg-pine-600 active:scale-95"
>
<Plus size={24} strokeWidth={2.5} />
</button>
</div>
)}`
  },
  {
    label: 'удалена шторка «Сохранить вид»',
    soft: true,
    search: `<Sheet open={saveOpen} onClose={() => setSaveOpen(false)} title="Сохранить вид">
<div className="space-y-3">
<p className="text-xs leading-relaxed text-mute-2">
Сохраним поиск «{query.trim() || '—'}», категорию «{categories.find((c) => c.id === category)?.name ?? 'Все'}»,
подкатегории «{sub1 === 'all' ? 'Все' : sub1}» / «{sub2 === 'all' ? 'Все' : sub2}»,
место «{location === 'all' ? 'Везде' : location}» и сортировку.
</p>
<input
autoFocus
value={viewName}
onChange={(e) => setViewName(e.target.value)}
placeholder="Например: Гараж · не в поездке"
className="h-12 w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 outline-none focus:border-pine-500"
/>
<Btn block disabled={!viewName.trim()} onClick={() => {
saveView({ name: viewName.trim(), query, category, sub1, sub2, location, sort });
setSaveOpen(false);
}}>
Сохранить вид
</Btn>
</div>
</Sheet>
`,
    replace: ``
  }
]);

/* ─────────────── 5. PackScreen.tsx — ActionLink для «Взять все» и «Сбросить · N» ─────────────── */

patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'импорт ui: ActionLink',
    done: 'import { ActionLink, Avatar, Btn',
    search: `import { Avatar, Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';`,
    replace: `import { ActionLink, Avatar, Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';`
  },
  {
    label: 'счётчик активных фильтров activeFilterCount',
    done: 'const activeFilterCount = (filter',
    search: `const filtersActive = filter !== 'all' || hashOn || personFilter !== null;`,
    replace: `const filtersActive = filter !== 'all' || hashOn || personFilter !== null;
/* 1.1.5: число активных условий для кнопки «Сбросить · N». */
const activeFilterCount = (filter !== 'all' ? 1 : 0) + (personFilter !== null ? 1 : 0) + activeCats.length + tagSub1.length + tagSub2.length + tagLocs.length;`
  },
  {
    label: '«Взять все» → ActionLink (мобилка + ПК)',
    all: true,
    expect: 2,
    done: '<ActionLink onClick={() => bulkPack(active.map((i) => i.id))} className="shrink-0">',
    search: `<button onClick={() => bulkPack(active.map((i) => i.id))} className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-pine-600 px-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-pine-500 active:scale-95">
<CheckCheck size={12} />Взять все {active.length}
</button>`,
    replace: `<ActionLink onClick={() => bulkPack(active.map((i) => i.id))} className="shrink-0">
<CheckCheck size={12} />Взять все {active.length}
</ActionLink>`
  },
  {
    label: 'ПК «Сбросить» → ActionLink «Сбросить · N»',
    done: '<X size={11} />Сбросить · {activeFilterCount}',
    search: `<button onClick={resetFilters} className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-mute-2 underline underline-offset-2 transition hover:bg-paper-100 hover:text-pine-600">
Сбросить
</button>`,
    replace: `<ActionLink onClick={resetFilters} className="shrink-0">
<X size={11} />Сбросить · {activeFilterCount}
</ActionLink>`
  }
]);

/* ─────────────── 6. sheets.tsx — второстепенные ссылки → ActionLink ─────────────── */

patchFile('src/components/sheets.tsx', [
  {
    label: 'импорт ui: ActionLink',
    done: 'import { ActionLink, Avatar, Btn',
    search: `import { Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';`,
    replace: `import { ActionLink, Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';`
  },
  {
    label: 'AssignSheet «Вернуть» → ActionLink',
    done: '<ActionLink onClick={() => { setPacked(item.id, false); closeSheet(); }}>Вернуть</ActionLink>',
    search: `<button onClick={() => { setPacked(item.id, false); closeSheet(); }} className="text-xs font-bold underline underline-offset-2">Вернуть</button>`,
    replace: `<ActionLink onClick={() => { setPacked(item.id, false); closeSheet(); }}>Вернуть</ActionLink>`
  },
  {
    label: 'ItemSheet «Назначить ответственного» → ActionLink',
    done: '<ActionLink onClick={() => openSheet({ type: \'assign\', id: initial.id })} className="mx-auto">',
    search: `<button onClick={() => openSheet({ type: 'assign', id: initial.id })} className="h-10 w-full text-sm font-semibold text-pine-500 underline underline-offset-2">
Назначить ответственного
</button>`,
    replace: `<ActionLink onClick={() => openSheet({ type: 'assign', id: initial.id })} className="mx-auto">
Назначить ответственного
</ActionLink>`
  }
]);

/* ─────────────── 7. SettingsScreen.tsx — «Изменить»/«Удалить» + подвал ─────────────── */

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'импорт ui: ActionLink',
    done: 'import { ActionLink, Avatar, Btn',
    search: `import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';`,
    replace: `import { ActionLink, Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';`
  },
  {
    label: 'подкатегории: «Изменить» / «Удалить» → ActionLink',
    done: '<Pencil size={11} />Изменить',
    search: `<IconBtn icon={Pencil} label={'Переименовать ' + name} onClick={() => openSheet({ type: 'subcategory', level, name })} />
<IconBtn icon={Trash2} label={'Удалить ' + name} tone="danger" onClick={() => openSheet({ type: 'subcategory-delete', level, name })} />`,
    replace: `<ActionLink onClick={() => openSheet({ type: 'subcategory', level, name })} title={'Переименовать ' + name}>
<Pencil size={11} />Изменить
</ActionLink>
<ActionLink onClick={() => openSheet({ type: 'subcategory-delete', level, name })} title={'Удалить ' + name}>
<Trash2 size={11} />Удалить
</ActionLink>`
  },
  {
    label: 'подвал → PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу',
    done: 'PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу',
    search: `В дорогу · PWA 1.1.4 · офлайн-первый семейный чек-лист`,
    replace: `PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу`
  }
]);

/* ─────────────── 8. package.json ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.5',
    done: '"version": "1.1.5"',
    search: `"version": "1.1.4"`,
    replace: `"version": "1.1.5"`
  }
]);

/* ─────────────── 9. Корневой PROJECT_PASSPORT.md ─────────────── */

const ACTION_LINK_RULE = 'Единый стиль второстепенных действий (`ActionLink` в `src/components/ui.tsx`): все компактные текстовые ссылки-пилюли («Очистить (N)», «Сбросить · N», «Взять все», «Изменить», «Удалить», «Вернуть», «Назначить ответственного», action2 в `EmptyState`) используют только компонент `ActionLink` с классами `inline-flex items-center gap-1 rounded-md border border-pine-600/25 bg-pine-50/70 px-1.5 py-0.5 text-[11px] font-medium text-pine-700 underline decoration-dotted underline-offset-2 transition hover:bg-pine-100/80 active:scale-95 dark:border-pine-400/25 dark:bg-pine-900/30 dark:text-pine-300 dark:hover:bg-pine-900/50`. Цветные бейджи участников под единый стандарт не попадают.';

const ENTRY = [
  '### v1.1.5',
  '- Единый дизайн-стандарт второстепенных текстовых действий: новый компонент `ActionLink` (`src/components/ui.tsx`) — ссылка-пилюля с заданными классами. Применён к «Очистить (N)», «Сбросить · N» (Каталог и Сборы), «Взять все», «Изменить» / «Удалить» в подкатегориях Настроек, «Вернуть», «Назначить ответственного», `EmptyState.action2` и «Изменить» в `NotePanel`. Цветные бейджи участников не тронуты.',
  '- ПК: мобильный `TopBar` скрыт на `lg:` (`lg:hidden`) — в правом верхнем углу больше нет дублей кнопок синхронизации и темы (они живут в `Sidebar`).',
  '- Очистка списка поездки: `store.clearAllToTake()` с `window.confirm(\'Снять отметку «В поездку» со всех вещей?\')` снимает `toTake`/`packed` со всех отмеченных вещей через события `item/take(false)` — без архивации и без роста `tripsCount`, с отменой в тосте. Кнопка `ActionLink` «Очистить (N)»: на мобилке — в информационной строке под «База вещей», на ПК — слева от плавающей «+» (`flex items-center gap-2.5`), сама «+» опущена (`lg:bottom-5 lg:right-6`).',
  '- Фильтры Каталога: чипы Подкатегории 1/2 с нулём вещей в текущей выборке скрыты (активный чип остаётся, чтобы его можно было отжать); пустой ряд не рендерится. «Сохранить вид» и сохранённые виды полностью удалены (экран, шторка, store). Кнопка `ActionLink` «Сбросить · N» перенесена в строку сортировки справа от селекта вместо бейджа счётчика.',
  '- Подвал Настроек: `PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу`.',
  '- Версия обновлена: `package.json` → `1.1.5`.',
  '- Архитектурные инварианты сохранены: `RECENT_WINDOW = 90000` + слияние `localEvents` в `pullRemote`, инлайновый градиент карточки погоды, PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS Safari standalone. `.github/workflows/deploy.yml` не перезаписывался.'
];

function updatePassport() {
  const rel = 'PROJECT_PASSPORT.md';
  const full = path.join(ROOT, rel);

  if (!fs.existsSync(full)) {
    const fresh = [
      '# Паспорт проекта: PWA «В дорогу» (`trip`)',
      '',
      '**Текущая стабильная версия:** `' + V + '`',
      '',
      '## 3. Архитектурные решения и защита от известных багов (НЕ ЛОМАТЬ!)',
      '',
      ACTION_LINK_RULE,
      '',
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.5 + стандарт ActionLink + запись ### v1.1.5');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.5 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  else lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');

  /* 2) «Текущий функционал (на версии …)» → 1.1.5 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии')) lines[i] = lines[i].replace(/\d+\.\d+\.\d+/, V);
  }

  /* 3) Ссылки на капсулу проекта → 1.1.5 */
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(new RegExp('PROJECT_PASSPORT-' + PREV.replace(/\./g, '\\.') + '\\.md', 'g'), 'PROJECT_PASSPORT-' + V + '.md')
      .replace(new RegExp('snapshot-' + PREV.replace(/\./g, '\\.') + '\\.mjs', 'g'), 'snapshot-' + V + '.mjs');
  }

  /* 4) Стандарт ActionLink в архитектурных правилах */
  if (!lines.some((l) => l.includes('Единый стиль второстепенных действий'))) {
    let di = lines.findIndex((l) => l.includes('Деплой GitHub Pages'));
    if (di === -1) di = lines.findIndex((l) => l.includes('Строгая типизация иконок'));
    if (di >= 0) lines.splice(di, 0, ACTION_LINK_RULE, '');
    else lines.push('', ACTION_LINK_RULE);
  }

  /* 5) Правило о deploy.yml (если вдруг отсутствует) */
  if (!lines.some((l) => l.includes('Запрет перезаписи workflow'))) {
    const di = lines.findIndex((l) => l.includes('Деплой GitHub Pages'));
    const rule = 'Запрет перезаписи workflow (`.github/workflows/deploy.yml`): скрипты обновления НЕ должны создавать, изменять или перезаписывать этот файл — CI/CD настраивается владельцем вручную.';
    if (di >= 0) lines.splice(di + 1, 0, rule);
    else lines.push('', rule);
  }

  /* 6) Запись ### v1.1.5 в «5. Журнал версий» */
  if (!lines.some((l) => /^\s*#{0,6}\s*v1\.1\.5\s*$/.test(l))) {
    let h = lines.findIndex((l) => /5\.\s*Журнал версий/.test(l));
    if (h === -1) h = lines.findIndex((l) => /Журнал версий|Changelog/i.test(l));
    if (h === -1) {
      lines.push('', '## 5. Журнал версий (Changelog)', '', ...ENTRY, '');
    } else {
      let at = h + 1;
      while (at < lines.length && (lines[at].trim() === '' || lines[at].includes('Правило для LLM'))) at++;
      const block = [...ENTRY, ''];
      if (at > 0 && lines[at - 1].trim() !== '') block.unshift('');
      lines.splice(at, 0, ...block);
    }
  }

  fs.writeFileSync(full, lines.join(eol), 'utf8');
  console.log('  ✓ PROJECT_PASSPORT.md — версия 1.1.5 + стандарт ActionLink + запись ### v1.1.5');
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.5...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.5 применён.');
  console.log('  .github/workflows/deploy.yml не изменялся.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000 + слияние localEvents, инлайновый фон погоды,');
  console.log('  node:zlib-иконки, size?: string | number + Number(size), iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.5"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}