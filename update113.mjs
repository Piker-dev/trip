#!/usr/bin/env node
/*
 * update-1.1.3.mjs — PWA «В дорогу» v1.1.3
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. Фильтры свёрнуты по умолчанию для новых устройств (src/store.tsx):
 *     catalogFiltersOpen / packFiltersOpen = false, если в localStorage нет выбора.
 *  2. «Сборы» на ПК — трёхколоночный макет (src/screens/PackScreen.tsx):
 *     слева закреплённые кнопки + погода + прогресс, в центре списки,
 *     справа закреплённая карточка «Фильтры» (hidden lg:block) с flex-wrap чипами.
 *     Мобильная версия (< lg) НЕ ИЗМЕНЕНА — все правки строго через lg: / xl:.
 *  3. package.json → 1.1.3, подвал SettingsScreen → PWA 1.1.3,
 *     корневой PROJECT_PASSPORT.md → версия 1.1.3 + запись ### v1.1.3.
 *
 * АРХИТЕКТУРНЫЕ ИНВАРИАНТЫ НЕ ТРОНУТЫ:
 *  RECENT_WINDOW = 90000 + слияние локальных событий в pullRemote;
 *  инлайновый градиент карточки погоды; PNG-иконки только через node:zlib;
 *  size?: string | number + Number(size); iOS Safari standalone.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.3.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.3';

/* ─────────────────────────── утилиты патчинга ─────────────────────────── */

function patchOnce(src, search, replace, label) {
  const i = src.indexOf(search);
  if (i !== -1) {
    if (src.indexOf(search, i + search.length) !== -1) {
      throw new Error('Неоднозначный якорь (' + label + ')');
    }
    return src.slice(0, i) + replace + src.slice(i + search.length);
  }
  /* Толерантный fallback: CRLF и возможные отступы между строками якоря. */
  const pattern = search
    .split('\n')
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\r?\\n[ \\t]*');
  const re = new RegExp(pattern, 'g');
  const m = src.match(re);
  if (!m || m.length !== 1) {
    throw new Error('Якорь не найден или неоднозначен (' + label + '). Файлы отличаются от снимка 1.1.2.');
  }
  return src.replace(re, replace.replace(/\$/g, '$$$$'));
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
    src = patchOnce(src, e.search, e.replace, rel + ' :: ' + e.label);
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }
  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. store.tsx — фильтры свёрнуты по умолчанию ─────────────── */

patchFile('src/store.tsx', [
  {
    label: '1.1.3: комментарий о новом значении по умолчанию',
    done: '1.1.3: для новых устройств панели свёрнуты',
    search: `/* 1.0.9: свёрнутость панелей фильтров хранится в localStorage и переживает перезапуск. */`,
    replace: `/* 1.0.9: свёрнутость панелей фильтров хранится в localStorage и переживает перезапуск.
   1.1.3: для новых устройств панели свёрнуты по умолчанию (false); сохранённый выбор пользователя приоритетнее. */`
  },
  {
    label: 'catalogFiltersOpen: default false (нет записи / catch)',
    done: `getItem('vd:filters:catalog'); return v === null ? false`,
    search: `const v = localStorage.getItem('vd:filters:catalog'); return v === null ? true : v !== 'false'; } catch { return true; }`,
    replace: `const v = localStorage.getItem('vd:filters:catalog'); return v === null ? false : v !== 'false'; } catch { return false; }`
  },
  {
    label: 'packFiltersOpen: default false (нет записи / catch)',
    done: `getItem('vd:filters:pack'); return v === null ? false`,
    search: `const v = localStorage.getItem('vd:filters:pack'); return v === null ? true : v !== 'false'; } catch { return true; }`,
    replace: `const v = localStorage.getItem('vd:filters:pack'); return v === null ? false : v !== 'false'; } catch { return false; }`
  }
]);

/* ─────────────── 2. PackScreen.tsx — трёхколоночный макет на ПК ─────────────── */

/* Правая закреплённая колонка «Фильтры» (только lg:). Использует те же состояния
   и обработчики, что и мобильный блок, — переключение синхронно на всех экранах. */
const RIGHT_COLUMN = `{/* 1.1.3: правая закреплённая колонка «Фильтры» — только ПК (lg:). Мобильный блок фильтров не изменён. */}
<div className="hidden lg:block lg:sticky lg:top-4 lg:pr-4">
<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<div className="flex items-center justify-between gap-2 px-0.5 pb-2">
<p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<Filter size={13} />Фильтры
</p>
{filtersActive && (
<button onClick={resetFilters} className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-mute-2 underline underline-offset-2 transition hover:bg-paper-100 hover:text-pine-600">
Сбросить
</button>
)}
</div>
<Segmented<PackFilter>
value={filter}
onChange={setFilter}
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
<Tag size={12} className="shrink-0" />Категории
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
<Tag size={12} className="shrink-0" />Подкатегория 1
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
<Layers size={12} className="shrink-0" />Подкатегория 2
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
<button onClick={() => bulkPack(active.map((i) => i.id))} className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-pine-600 px-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-pine-500 active:scale-95">
<CheckCheck size={12} />Взять все {active.length}
</button>
)}
<button onClick={clearTags} aria-label="Сбросить хештеги" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={13} />
</button>
</div>
)}
</div>
</div>`;

patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'сетка 3 колонки: lg:[360px_minmax(0,672px)_320px] / xl:[380px_minmax(0,672px)_350px]',
    done: 'lg:grid-cols-[360px_minmax(0,672px)_320px]',
    search: `lg:grid lg:grid-cols-[400px_1fr] lg:items-start lg:gap-6`,
    replace: `lg:grid lg:grid-cols-[360px_minmax(0,672px)_320px] xl:grid-cols-[380px_minmax(0,672px)_350px] lg:gap-5 lg:items-start`
  },
  {
    label: 'FilterToggle скрыт на lg: (обёртка span.lg:hidden, мобильный вид не изменён)',
    done: '<span className="lg:hidden"><FilterToggle size="sm"',
    search: `<FilterToggle size="sm" open={packFiltersOpen} active={filtersActive} onClick={() => setPackFiltersOpen(!packFiltersOpen)} />`,
    replace: `<span className="lg:hidden"><FilterToggle size="sm" open={packFiltersOpen} active={filtersActive} onClick={() => setPackFiltersOpen(!packFiltersOpen)} /></span>`
  },
  {
    label: 'мобильный сворачиваемый блок фильтров скрыт на lg: (lg:hidden)',
    done: `lg:hidden', packFiltersOpen`,
    search: `ease-[cubic-bezier(.22,1,.36,1)]', packFiltersOpen`,
    replace: `ease-[cubic-bezier(.22,1,.36,1)] lg:hidden', packFiltersOpen`
  },
  {
    label: 'прогресс-бар на lg: оформлен как карточка (только lg:-классы)',
    done: 'lg:backdrop-blur-none',
    search: `backdrop-blur lg:static lg:z-auto"`,
    replace: `backdrop-blur lg:static lg:z-auto lg:mx-4 lg:mt-3 lg:rounded-2xl lg:border lg:bg-surface lg:pb-3 lg:pt-3 lg:shadow-card lg:backdrop-blur-none"`
  },
  {
    label: 'хелпер resetFilters (Все + сброс хештегов) для кнопки «Сбросить»',
    done: 'const resetFilters = () =>',
    search: `const clearTags = () => { setTagCats([]); setTagSub1([]); setTagSub2([]); setTagLocs([]); };`,
    replace: `const clearTags = () => { setTagCats([]); setTagSub1([]); setTagSub2([]); setTagLocs([]); };
const resetFilters = () => { setFilter('all'); clearTags(); };`
  },
  {
    label: 'правая закреплённая колонка «Фильтры» (hidden lg:block lg:sticky lg:top-4)',
    done: '1.1.3: правая закреплённая колонка',
    search: `</div>
</div>
</div>
);
}`,
    replace: `</div>
` + RIGHT_COLUMN + `
</div>
</div>
);
}`
  }
]);

/* ─────────────── 3. Версия: package.json + подвал настроек ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.3',
    done: '"version": "1.1.3"',
    search: `"version": "1.1.2"`,
    replace: `"version": "1.1.3"`
  }
]);

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'подвал → PWA 1.1.3',
    done: 'PWA 1.1.3',
    search: `В дорогу · PWA 1.1.2 · офлайн-первый семейный чек-лист`,
    replace: `В дорогу · PWA 1.1.3 · офлайн-первый семейный чек-лист`
  }
]);

/* ─────────────── 4. Корневой PROJECT_PASSPORT.md ─────────────── */

const ENTRY = [
  '### v1.1.3',
  '- Фильтры свёрнуты по умолчанию для новых устройств: в `src/store.tsx` инициализация `catalogFiltersOpen` / `packFiltersOpen` при отсутствии записи в `localStorage` теперь возвращает `false` (включая fallback в `catch`). Сохранённый выбор пользователя (`vd:filters:catalog`, `vd:filters:pack`) продолжает работать как раньше.',
  '- Сборы на ПК — трёхколоночный макет: `lg:grid-cols-[360px_minmax(0,672px)_320px] xl:grid-cols-[380px_minmax(0,672px)_350px] lg:gap-5 lg:items-start`. Левая закреплённая колонка (`lg:sticky lg:top-4`) — кнопки «Архив поездок» / «Завершить поездку», виджет погоды и карточка прогресса «Взяли: X / Y»; кнопка `FilterToggle` и дубль блока фильтров скрыты на `lg:` через `lg:hidden`. Центральная колонка — списки «Осталось собрать» и «Собрано».',
  '- Правая закреплённая колонка фильтров (`hidden lg:block lg:sticky lg:top-4`): отдельная карточка «Фильтры» с кнопкой «Сбросить» при активных фильтрах, переключателем «Все / Мои / Ничьи» и всеми группами чипов (категории, подкатегория 1, подкатегория 2, места хранения) с `flex-wrap` — теги переносятся на несколько строк, без горизонтальной прокрутки и обрезки. Статус фильтра и кнопка «Взять все N» доступны и в правой карточке.',
  '- Мобильная версия (`< lg`) не изменена: блок фильтров по-прежнему под прогресс-баром и сворачивается кнопкой `FilterToggle`; все правки раскладки применены строго через `lg:` / `xl:`.',
  '- Версия обновлена: `package.json` → `1.1.3`, подвал настроек → `PWA 1.1.3`.',
  '- Архитектурные инварианты сохранены: защита от кэша GitHub CDN (`RECENT_WINDOW = 90000` + слияние локальных событий в `pullRemote`), инлайновый градиент карточки погоды, генерация PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, iOS Safari standalone.'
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
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.3 + запись ### v1.1.3');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.3 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) {
    lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  } else {
    lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');
  }

  /* 2) Заголовок раздела «Текущий функционал (на версии …)» → 1.1.3 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии') && lines[i].includes('1.1.2')) {
      lines[i] = lines[i].replace(/1\.1\.2/, V);
    }
  }

  /* 3) Запись ### v1.1.3 в «5. Журнал версий» — сразу под правилом для LLM */
  const hasEntry = lines.some((l) => /^\s*#{0,6}\s*v1\.1\.3\s*$/.test(l));
  if (!hasEntry) {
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
  console.log('  ✓ PROJECT_PASSPORT.md — текущая версия 1.1.3' + (hasEntry ? ' (запись уже была)' : ' + запись ### v1.1.3'));
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.3...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.3 применён. Мобильная версия (< lg) не изменена.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000, инлайновый фон погоды, node:zlib-иконки,');
  console.log('  size?: string | number + Number(size), iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.3"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}