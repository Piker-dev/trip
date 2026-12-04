#!/usr/bin/env node
/*
 * update-1.1.4.mjs — PWA «В дорогу» v1.1.4
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. TripWeather.tsx — убрать бейджи участников и «ничьи · N» из карточки погоды.
 *  2. PackScreen.tsx — объединить прогресс и статистику участников:
 *     - убрать оранжевый бейдж «осталось N»;
 *     - бейджи участников под ProgressTrail, клик = быстрый фильтр по человеку;
 *     - на lg: вся карточка прогресса переезжает в правую колонку над «Фильтрами».
 *  3. package.json → 1.1.4, подвал SettingsScreen → PWA 1.1.4,
 *     PROJECT_PASSPORT.md → версия 1.1.4 + запись ### v1.1.4 + правило о deploy.yml.
 *
 * АРХИТЕКТУРНЫЕ ИНВАРИАНТЫ НЕ ТРОНУТЫ:
 *  RECENT_WINDOW = 90000 + слияние localEvents в pullRemote;
 *  инлайновый градиент карточки погоды; PNG только через node:zlib;
 *  size?: string | number + Number(size); iOS Safari standalone.
 *  .github/workflows/deploy.yml НЕ перезаписывается.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.4.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.4';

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

    /* Массовая замена нескольких одинаковых вхождений (например, deps useMemo). */
    if (e.all) {
      const count = src.split(e.search).length - 1;
      if (count === 0) {
        if (e.soft) { console.log('  · ' + rel + ': ' + e.label + ' —(anchor отсутствует, пропуск'); continue; }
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
      throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + '). Файлы отличаются от снимка 1.1.3.');
    }
    if (m.length !== 1) throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
    src = src.replace(re, e.replace.replace(/\$/g, '$$$$'));
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }

  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. TripWeather.tsx — очистка от бейджей участников ─────────────── */

patchFile('src/components/TripWeather.tsx', [
  {
    label: 'useApp: убраны неиспользуемые items / users',
    done: 'weather, refreshWeather } = useApp();',
    search: `const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();`,
    replace: `const { trip, setTripConfig, weather, refreshWeather } = useApp();`
  },
  {
    label: 'импорт ui: убран неиспользуемый Avatar',
    done: `import { Icon, Spinner } from './ui';`,
    search: `import { Avatar, Icon, Spinner } from './ui';`,
    replace: `import { Icon, Spinner } from './ui';`
  },
  {
    label: 'удалена переменная taken',
    soft: true,
    search: `const taken = items.filter((i) => i.toTake);\n`,
    replace: ``
  },
  {
    label: 'удалена переменная unassigned',
    soft: true,
    search: `const unassigned = taken.filter((i) => !i.assignedTo).length;\n`,
    replace: ``
  },
  {
    label: 'удалён блок бейджей участников и «ничьи · N»',
    soft: true,
    search: `<div className="mt-2 flex flex-wrap gap-1.5">
{users.map((u) => {
const assigned = taken.filter((i) => i.assignedTo === u.id);
if (!assigned.length) return null;
const packed = assigned.filter((i) => i.packed).length;
return (
<span key={u.id} className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2 text-[11px] font-semibold text-white/90">
<Avatar user={u} size={16} />
{u.name}
<b className={packed === assigned.length ? 'text-lime-300' : 'text-trail-300'}>{packed}/{assigned.length}</b>
</span>
);
})}
{unassigned > 0 && (
<span className="flex items-center gap-1 rounded-full bg-trail-500/25 px-2 py-1 text-[11px] font-bold text-trail-300">
ничьи · {unassigned}
</span>
)}
</div>
`,
    replace: ``
  }
]);

/* ─────────────── 2. PackScreen.tsx — прогресс + участники, перенос на ПК ─────────────── */

/* Бейджи участников под шкалой прогресса. Один JSX-элемент используется и в мобильной,
   и в ПК-карточке прогресса — состояние и обработчики общие. */
const PEOPLE_BADGES_BLOCK = `const togglePerson = (id: string) => { setPersonFilter((cur) => (cur === id ? null : id)); setFilter('all'); };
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
`;

/* ПК-копия объединённой карточки прогресса — самый верх правой закреплённой колонки. */
const DESKTOP_PROGRESS_CARD = `{/* 1.1.4: объединённая карточка прогресса — на ПК сверху правой колонки, над «Фильтрами». */}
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
`;

patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'импорт lucide: добавлен UserPlus',
    done: 'UserCheck, UserPlus, Users, X',
    search: `Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, Layers, MapPin, Plus, Sailboat, Tag, UserCheck, Users, X`,
    replace: `Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, Layers, MapPin, Plus, Sailboat, Tag, UserCheck, UserPlus, Users, X`
  },
  {
    label: 'импорт ui: добавлен Avatar',
    done: 'import { Avatar, Btn, EmptyState',
    search: `import { Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';`,
    replace: `import { Avatar, Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';`
  },
  {
    label: 'состояние personFilter (быстрый фильтр по человеку)',
    done: 'const [personFilter, setPersonFilter]',
    search: `const [filter, setFilter] = useState<PackFilter>('all');`,
    replace: `const [filter, setFilter] = useState<PackFilter>('all');
/* 1.1.4: быстрый фильтр по участнику — клик по бейджу под шкалой прогресса. */
const [personFilter, setPersonFilter] = useState<string | null>(null);`
  },
  {
    label: 'счётчик ничьих вещей unassigned',
    done: 'const unassigned = taken.filter((i) => !i.assignedTo).length;',
    search: `const done = total > 0 && packedTotal === total;`,
    replace: `const done = total > 0 && packedTotal === total;
const unassigned = taken.filter((i) => !i.assignedTo).length;`
  },
  {
    label: 'filtersActive учитывает personFilter',
    done: `|| hashOn || personFilter !== null;`,
    search: `const filtersActive = filter !== 'all' || hashOn;`,
    replace: `const filtersActive = filter !== 'all' || hashOn || personFilter !== null;`
  },
  {
    label: 'segOk учитывает personFilter',
    done: 'if (personFilter !== null) return i.assignedTo === personFilter;',
    search: `const segOk = (i: Item) => (filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo);`,
    replace: `const segOk = (i: Item) => {
if (personFilter !== null) return i.assignedTo === personFilter;
return filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo;
};`
  },
  {
    label: 'deps useMemo: добавлен personFilter',
    all: true,
    expect: 2,
    done: '[hashBase, filter, personFilter, me, categories]',
    search: `[hashBase, filter, me, categories]`,
    replace: `[hashBase, filter, personFilter, me, categories]`
  },
  {
    label: 'flipKey учитывает personFilter',
    done: `+ '#' + (personFilter ?? '')`,
    search: `(noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagSub1.join(',') + '#' + tagSub2.join(',') + '#' + tagLocs.join(',');`,
    replace: `(noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagSub1.join(',') + '#' + tagSub2.join(',') + '#' + tagLocs.join(',') + '#' + (personFilter ?? '');`
  },
  {
    label: 'resetFilters очищает personFilter',
    done: `setFilter('all'); setPersonFilter(null); clearTags();`,
    search: `const resetFilters = () => { setFilter('all'); clearTags(); };`,
    replace: `const resetFilters = () => { setFilter('all'); setPersonFilter(null); clearTags(); };`
  },
  {
    label: 'Segmented: выбор сегмента снимает personFilter',
    all: true,
    expect: 2,
    done: 'onChange={(v) => { setPersonFilter(null); setFilter(v); }}',
    search: `onChange={setFilter}`,
    replace: `onChange={(v) => { setPersonFilter(null); setFilter(v); }}`
  },
  {
    label: 'хелперы togglePerson / toggleNone + JSX peopleBadges',
    done: 'const peopleBadges =',
    search: `const locCount = (l: string) => taken.filter((i) => i.location === l && catOk(i.category) && sub1Ok(i) && sub2Ok(i) && segOk(i)).length;
return (`,
    replace: `const locCount = (l: string) => taken.filter((i) => i.location === l && catOk(i.category) && sub1Ok(i) && sub2Ok(i) && segOk(i)).length;
` + PEOPLE_BADGES_BLOCK + `return (`
  },
  {
    label: 'удалён оранжевый бейдж «осталось N»',
    soft: true,
    search: `) : (
<span className="rounded-full bg-trail-100 px-2.5 py-1 text-xs font-bold text-trail-700">осталось {total - packedTotal}</span>
)}`,
    replace: `) : null}`
  },
  {
    label: 'мобильная карточка прогресса скрыта на lg: (lg:hidden)',
    done: 'backdrop-blur lg:hidden">',
    search: `<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur lg:static lg:z-auto lg:mx-4 lg:mt-3 lg:rounded-2xl lg:border lg:bg-surface lg:pb-3 lg:pt-3 lg:shadow-card lg:backdrop-blur-none">`,
    replace: `<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur lg:hidden">`
  },
  {
    label: 'peopleBadges под мобильным ProgressTrail',
    done: `done />
{peopleBadges}`,
    search: `<ProgressTrail packed={packedTotal} total={total} done={done} />
{/* Сворачиваемый блок: Все / Мои / Ничьи + ленты хештегов. */}`,
    replace: `<ProgressTrail packed={packedTotal} total={total} done={done} />
{peopleBadges}
{/* Сворачиваемый блок: Все / Мои / Ничьи + ленты хештегов. */}`
  },
  {
    label: 'пустое состояние для фильтра по участнику',
    done: 'За этим участником ничего нет',
    search: `{total > 0 && shown === 0 && !hashOn && (
filter === 'mine'
? <EmptyState icon={UserCheck} title="Тебе ничего не назначено" text="Возьми что-нибудь на себя: нажми на бейдж «Ничья» у любой вещи." action="Показать все" onAction={() => setFilter('all')} />
: <EmptyState icon={Users} title="Все вещи разобраны 🙌" text="Ничьих больше нет — семья распределила всё." action="Показать все" onAction={() => setFilter('all')} />
)}`,
    replace: `{total > 0 && shown === 0 && !hashOn && (
personFilter !== null
? <EmptyState icon={UserCheck} title="За этим участником ничего нет" text="В выбранном фильтре нет вещей этого участника — покажите все или выберите другого." action="Показать все" onAction={resetFilters} />
: filter === 'mine'
? <EmptyState icon={UserCheck} title="Тебе ничего не назначено" text="Возьми что-нибудь на себя: нажми на бейдж «Ничья» у любой вещи." action="Показать все" onAction={() => setFilter('all')} />
: <EmptyState icon={Users} title="Все вещи разобраны 🙌" text="Ничьих больше нет — семья распределила всё." action="Показать все" onAction={() => setFilter('all')} />
)}`
  },
  {
    label: 'подсказка «всё уже собрано» учитывает personFilter',
    done: `|| hashOn || personFilter !== null) && (`,
    search: `{active.length === 0 && packedList.length > 0 && !done && (filter !== 'all' || hashOn) && (`,
    replace: `{active.length === 0 && packedList.length > 0 && !done && (filter !== 'all' || hashOn || personFilter !== null) && (`
  },
  {
    label: 'ПК-карточка прогресса сверху правой колонки (над «Фильтрами»)',
    done: '1.1.4: правая закреплённая колонка',
    search: `{/* 1.1.3: правая закреплённая колонка «Фильтры» — только ПК (lg:). Мобильный блок фильтров не изменён. */}
<div className="hidden lg:block lg:sticky lg:top-4 lg:pr-4">
<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">`,
    replace: `{/* 1.1.4: правая закреплённая колонка — сверху объединённый прогресс с бейджами участников, ниже «Фильтры». Только ПК (lg:). */}
<div className="hidden lg:block lg:sticky lg:top-4 lg:pr-4">
` + DESKTOP_PROGRESS_CARD + `<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">`
  }
]);

/* ─────────────── 3. Версия: package.json + подвал настроек ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.4',
    done: '"version": "1.1.4"',
    search: `"version": "1.1.3"`,
    replace: `"version": "1.1.4"`
  }
]);

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'подвал → PWA 1.1.4',
    done: 'PWA 1.1.4',
    search: `В дорогу · PWA 1.1.3 · офлайн-первый семейный чек-лист`,
    replace: `В дорогу · PWA 1.1.4 · офлайн-первый семейный чек-лист`
  }
]);

/* ─────────────── 4. Корневой PROJECT_PASSPORT.md ─────────────── */

const DEPLOY_RULE = 'Запрет перезаписи workflow (`.github/workflows/deploy.yml`): скрипты обновления `update-1.0.X.mjs` / `update-1.1.X.mjs` НЕ должны создавать, изменять или перезаписывать этот файл — CI/CD настраивается владельцем вручную и уже работает.';

const ENTRY = [
  '### v1.1.4',
  '- Виджет погоды очищен от бейджей участников: из `src/components/TripWeather.tsx` удалены блок статистики «Лёша 7/8 …», бейдж «ничьи · N» и ставшие неиспользуемыми `items`, `users`, `Avatar`. Карточка показывает только место, даты, почасовые предупреждения, прогноз по дням и кнопку «Изменить маршрут и даты». Инлайновый тёмно-зелёный градиент сохранён.',
  '- Прогресс и статистика участников объединены: бейджи переехали в карточку прогресса строго под `ProgressTrail`. Клик по бейджу участника — быстрый фильтр списка по человеку (`personFilter`), повторный клик снимает фильтр; бейдж «Ничьи · N» включает сегмент «Ничьи». Кнопка «Сбросить» очищает и фильтр по человеку.',
  '- Оранжево-жёлтый бейдж «осталось N» удалён из блока прогресса — счётчик оставшихся вещей теперь только в заголовке «ОСТАЛОСЬ СОБРАТЬ · N». Контекстные бейджи «список пуст» / «Готово!» сохранены.',
  '- ПК (`lg:`): объединённая карточка прогресса (шкала + бейджи участников) переехала в правую закреплённую колонку (`lg:sticky lg:top-4`) на самый верх, прямо над карточкой «Фильтры». В левой колонке на ПК остались только кнопки «Архив поездок» / «Завершить поездку» и карточка погоды. Мобильная карточка прогресса скрыта на `lg:` (`lg:hidden`), ПК-копия живёт в правой колонке.',
  '- Мобильная версия (`< lg`) не изменена: карточка прогресса с бейджами участников осталась сразу под карточкой погоды, справа от «ВЗЯЛИ: X / Y» — только кнопка `FilterToggle`.',
  '- Версия обновлена: `package.json` → `1.1.4`, подвал настроек → `PWA 1.1.4`.',
  '- Новое правило паспорта: скрипты обновления НЕ перезаписывают `.github/workflows/deploy.yml` (CI/CD настраивается владельцем вручную).',
  '- Архитектурные инварианты сохранены: `RECENT_WINDOW = 90000` + слияние `localEvents` в `pullRemote`, инлайновый градиент карточки погоды, PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS Safari standalone.'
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
      DEPLOY_RULE,
      '',
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.4 + запись ### v1.1.4 + правило о deploy.yml');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.4 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  else lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');

  /* 2) «Текущий функционал (на версии …)» → 1.1.4 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии')) lines[i] = lines[i].replace(/\d+\.\d+\.\d+/, V);
  }

  /* 3) Ссылки на капсулу проекта → 1.1.4 */
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(/PROJECT_PASSPORT-1\.1\.3\.md/g, 'PROJECT_PASSPORT-' + V + '.md')
      .replace(/snapshot-1\.1\.3\.mjs/g, 'snapshot-' + V + '.mjs');
  }

  /* 4) Правило: не перезаписывать .github/workflows/deploy.yml */
  if (!lines.some((l) => l.includes('Запрет перезаписи workflow'))) {
    let di = lines.findIndex((l) => l.includes('Не откатывать на'));
    if (di === -1) di = lines.findIndex((l) => l.includes('Деплой GitHub Pages'));
    if (di >= 0) {
      lines.splice(di + 1, 0, DEPLOY_RULE);
    } else {
      const s4 = lines.findIndex((l) => /4\.\s*Регламент/.test(l));
      if (s4 >= 0) lines.splice(s4, 0, DEPLOY_RULE, '');
      else lines.push('', DEPLOY_RULE);
    }
  }

  /* 5) Запись ### v1.1.4 в «5. Журнал версий» — сразу под правилом для LLM */
  if (!lines.some((l) => /^\s*#{0,6}\s*v1\.1\.4\s*$/.test(l))) {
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
  console.log('  ✓ PROJECT_PASSPORT.md — версия 1.1.4 + запись ### v1.1.4 + правило о deploy.yml');
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.4...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.4 применён. Мобильная раскладка (< lg) сохранена.');
  console.log('  .github/workflows/deploy.yml не изменялся.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000 + слияние localEvents, инлайновый фон погоды,');
  console.log('  node:zlib-иконки, size?: string | number + Number(size), iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.4"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}