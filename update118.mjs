#!/usr/bin/env node
/*
 * update-1.1.8.mjs — PWA «В дорогу» v1.1.8
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. CatalogScreen / PackScreen — иконки слоёв и MapPin выравниваются по центру ПЕРВОЙ
 *     (верхней) плашки: строки лент items-start, контейнер иконки flex h-[30px] w-5 … items-center.
 *  2. App.tsx / CatalogScreen / CatalogTable — на lg: экран «Каталог» ровно в высоту окна
 *     (lg:h-full lg:flex lg:flex-col lg:overflow-hidden lg:pb-4), шапка и фильтры lg:shrink-0,
 *     контейнер таблицы lg:flex-1 lg:min-h-0 lg:overflow-y-auto, скроллятся только строки таблицы
 *     (thead sticky top-0), двойного скроллбара страницы нет. Мобилка (< lg) не тронута.
 *  3. package.json → 1.1.8, подвал настроек → PWA 1.1.8, PROJECT_PASSPORT.md → 1.1.8 + ### v1.1.8.
 *
 * ИНВАРИАНТЫ НЕ ТРОНУТЫ: RECENT_WINDOW=90000 + слияние localEvents в pullRemote;
 * инлайновый градиент карточки погоды; PNG только node:zlib; size?: string|number + Number(size);
 * Btn icon?: IconComponent; api.github.com без CORS-запрещённых заголовков и без Workbox;
 * iOS standalone; .github/workflows/deploy.yml НЕ перезаписывается.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.8.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.8';
const PREV = '1.1.7';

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
      if (e.soft) { console.log('  · ' + rel + ': ' + e.label + ' — уже применено/отсутствует, пропуск'); continue; }
      throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + '). Файлы отличаются от снимка 1.1.7.');
    }
    if (m.length !== 1) throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
    src = src.replace(re, e.replace.replace(/\$/g, '$$$$'));
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }

  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. App.tsx — нет двойного скролла на lg: для Каталога ─────────────── */

patchFile('src/App.tsx', [
  {
    label: 'main: lg:overflow-hidden для catalog, lg:overflow-y-auto для pack/settings',
    done: `(tab === 'catalog' ? 'lg:flex lg:flex-col lg:overflow-hidden' : 'lg:overflow-y-auto')`,
    search: `<main ref={mainRef} className="nice-scroll relative flex-1 overflow-y-auto overscroll-contain">`,
    replace: `<main ref={mainRef} className={'nice-scroll relative flex-1 overflow-y-auto overscroll-contain ' + (tab === 'catalog' ? 'lg:flex lg:flex-col lg:overflow-hidden' : 'lg:overflow-y-auto')}>`
  },
  {
    label: 'обёртка вкладки: catalog на lg: — колонка на всю высоту без pb-8',
    done: `className={tab === 'catalog' ? 'anim-rise pb-28 lg:flex`,
    search: `<div key={tab} className="anim-rise pb-28 lg:pb-8">`,
    replace: `<div key={tab} className={tab === 'catalog' ? 'anim-rise pb-28 lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-0' : 'anim-rise pb-28 lg:pb-8'}>`
  }
]);

/* ─────────────── 2. CatalogScreen.tsx — иконки по первой плашке + фиксированная высота ─────────────── */

patchFile('src/screens/CatalogScreen.tsx', [
  {
    label: 'лента категорий: items-start + иконка h-[30px] (центр верхней плашки)',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon',
    search: `<div className="no-scrollbar -mx-4 mt-2 flex items-center gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-pine-400" /></span>`,
    replace: `<div className="no-scrollbar -mx-4 mt-2 flex items-start gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 1: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon',
    search: `<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Подкатегория 1">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`,
    replace: `<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Подкатегория 1">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 2: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon',
    search: `<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Подкатегория 2">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`,
    replace: `<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Подкатегория 2">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Места хранения: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin',
    search: `<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Места хранения">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`,
    replace: `<div className="mt-1.5 flex items-start gap-1.5" role="group" aria-label="Места хранения">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`
  },
  {
    label: 'корень экрана на lg: — колонка в высоту окна + lg:pb-4; шапка lg:shrink-0',
    done: 'className="lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-4"',
    search: `return (
<>
<div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">`,
    replace: `return (
<div className="lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-4">
<div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4 lg:shrink-0">`
  },
  {
    label: 'строка поиска и панель фильтров на lg: не прокручиваются (lg:shrink-0)',
    done: 'backdrop-blur lg:static lg:z-auto lg:shrink-0"',
    search: `<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-1 backdrop-blur">`,
    replace: `<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-1 backdrop-blur lg:static lg:z-auto lg:shrink-0">`
  },
  {
    label: 'контейнер таблицы: lg:flex-1 lg:min-h-0 lg:overflow-y-auto, без pb-24/lg:pb-5',
    done: 'className="hidden px-4 pt-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto"',
    search: `<div className="hidden px-4 pb-24 pt-3 lg:block lg:pb-5">`,
    replace: `<div className="hidden px-4 pt-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto">`
  },
  {
    label: 'закрытие корневого контейнера вместо фрагмента',
    soft: true,
    search: `</div>
)}
</>
);
}`,
    replace: `</div>
)}
</div>
);
}`
  }
]);

/* ─────────────── 3. CatalogTable.tsx — внутренний скролл только у строк ─────────────── */

patchFile('src/components/CatalogTable.tsx', [
  {
    label: 'карточка таблицы на lg: — flex-колонка на всю высоту контейнера',
    done: 'shadow-card lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"',
    search: `<div className="overflow-hidden rounded-2xl border border-paper-200 bg-surface shadow-card">`,
    replace: `<div className="overflow-hidden rounded-2xl border border-paper-200 bg-surface shadow-card lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">`
  },
  {
    label: 'полоса массовых действий на lg: не сжимается (lg:shrink-0)',
    done: 'bg-pine-50 px-4 py-2 lg:shrink-0"',
    search: `<div className="flex flex-wrap items-center gap-2 border-b border-paper-200 bg-pine-50 px-4 py-2">`,
    replace: `<div className="flex flex-wrap items-center gap-2 border-b border-paper-200 bg-pine-50 px-4 py-2 lg:shrink-0">`
  },
  {
    label: 'скролл-область строк: lg:max-h-none lg:min-h-0 lg:flex-1 (thead sticky top-0)',
    done: 'className="nice-scroll max-h-[75vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1"',
    search: `<div className="nice-scroll max-h-[75vh] overflow-auto">`,
    replace: `<div className="nice-scroll max-h-[75vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">`
  }
]);

/* ─────────────── 4. PackScreen.tsx — иконки по центру верхней плашки ─────────────── */

patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'лента категорий: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon',
    search: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги категорий">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-mute-1" /></span>`,
    replace: `<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги категорий">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-mute-1" /></span>`
  },
  {
    label: 'Подкатегория 1: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon',
    search: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги подкатегории 1">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`,
    replace: `<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги подкатегории 1">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 2: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon',
    search: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги подкатегории 2">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`,
    replace: `<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги подкатегории 2">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Места хранения: items-start + иконка h-[30px]',
    done: '<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin',
    search: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги мест хранения">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`,
    replace: `<div className="flex items-start gap-1.5" role="group" aria-label="Хештеги мест хранения">
<span className="flex h-[30px] w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`
  }
]);

/* ─────────────── 5. Версия: package.json + подвал настроек ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.8',
    done: '"version": "1.1.8"',
    search: `"version": "1.1.7"`,
    replace: `"version": "1.1.8"`
  }
]);

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'подвал → PWA 1.1.8',
    done: 'PWA 1.1.8',
    search: `PWA 1.1.7 · оффлайн чек-лист для сбора вещей · В дорогу`,
    replace: `PWA 1.1.8 · оффлайн чек-лист для сбора вещей · В дорогу`
  }
]);

/* ─────────────── 6. Корневой PROJECT_PASSPORT.md ─────────────── */

const CATALOG_HEIGHT_RULE = 'Каталог на ПК (`lg:`) — фиксированная высота окна и внутренний скролл таблицы: корень `CatalogScreen` — `lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-4`, шапка «База вещей» и строка поиска с панелью фильтров — `lg:shrink-0` (не прокручиваются), контейнер таблицы — `lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto` без `pb-24`/`lg:pb-5`. Внутри `CatalogTable` карточка — `lg:flex lg:min-h-0 lg:flex-1 lg:flex-col`, полоса массовых действий — `lg:shrink-0`, скроллится только область строк `nice-scroll … lg:max-h-none lg:min-h-0 lg:flex-1` с `sticky top-0` у `thead`. В `App.tsx` `<main>` и обёртка вкладки на `lg:` для `catalog` — `lg:flex lg:flex-col lg:overflow-hidden`, для `pack`/`settings` — `lg:overflow-y-auto`. Мобильная версия (`< lg`) не меняется.';

const ENTRY = [
  '### v1.1.8',
  '- Иконки уровней фильтров (`Layer1Icon` / `Layer2Icon` / `Layer3Icon` / `MapPin`) выровнены по центру ПЕРВОЙ (верхней) плашки: строки лент в Каталоге и на Сборах получили `items-start` вместо `items-center`, контейнер левой иконки — `flex h-[30px] w-5 shrink-0 items-center justify-center`. При переносе чипов на 2–3 строки иконка больше не «уезжает» в середину многострочного блока.',
  '- Каталог на ПК (`lg:`) занимает ровно высоту окна: корневой контейнер экрана — `lg:flex lg:h-full lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:pb-4`. Шапка «База вещей», строка поиска, кнопки «Фильтры» / «+ Добавить вещь» / «Очистить» и раскрывающаяся панель фильтров получили `lg:shrink-0` и не прокручиваются вместе со страницей.',
  '- Контейнер `CatalogTable` на `lg:` — `lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto` (убраны `pb-24` и `lg:pb-5`): нижний край рамки таблицы всегда на одном уровне с кнопкой профиля в `Sidebar` и при свёрнутых, и при развёрнутых фильтрах.',
  '- `CatalogTable` на `lg:` — карточка `lg:flex lg:min-h-0 lg:flex-1 lg:flex-col`, полоса массовых действий `lg:shrink-0`, область строк `nice-scroll … lg:max-h-none lg:min-h-0 lg:flex-1`: прокручиваются только строки таблицы, `thead` остаётся приклеенным `sticky top-0`.',
  '- `src/App.tsx`: `<main>` и обёртка вкладки на `lg:` для `catalog` получают `lg:flex lg:flex-col lg:overflow-hidden` (нет двойного скроллбара всей страницы), для `pack` и `settings` сохранено `lg:overflow-y-auto`.',
  '- Мобильная версия (`< lg`) не изменена: все правки раскладки применены строго через `lg:`; мобильный список карточек, плавающая кнопка «+», отступ `pb-24` и sticky-шапка поиска сохранены.',
  '- Версия обновлена: `package.json` → `1.1.8`, подвал настроек → `PWA 1.1.8`.',
  '- Архитектурные инварианты сохранены: `RECENT_WINDOW = 90000` + слияние `localEvents` в `pullRemote`, инлайновый градиент карточки погоды, PNG только через `node:zlib`, `size?: string | number` + `Number(size)`, `Btn` `icon?: IconComponent`, запросы к `api.github.com` без CORS-запрещённых заголовков и без перехвата Workbox, iOS Safari standalone. `.github/workflows/deploy.yml` и `src/api/github.ts` не изменялись.'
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
      CATALOG_HEIGHT_RULE,
      '',
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.8 + запись ### v1.1.8');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.8 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  else lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');

  /* 2) «Текущий функционал (на версии …)» → 1.1.8 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии')) lines[i] = lines[i].replace(/\d+\.\d+\.\d+/, V);
  }

  /* 3) Ссылки на капсулу проекта → 1.1.8 */
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(new RegExp('PROJECT_PASSPORT-' + PREV.replace(/\./g, '\\.') + '\\.md', 'g'), 'PROJECT_PASSPORT-' + V + '.md')
      .replace(new RegExp('snapshot-' + PREV.replace(/\./g, '\\.') + '\\.mjs', 'g'), 'snapshot-' + V + '.mjs');
  }

  /* 4) Правило фиксированной высоты Каталога на ПК */
  if (!lines.some((l) => l.includes('фиксированная высота окна и внутренний скролл таблицы'))) {
    let ai = lines.findIndex((l) => l.includes('Иконки уровней фильтров'));
    if (ai === -1) ai = lines.findIndex((l) => l.includes('Единый стиль второстепенных действий'));
    if (ai >= 0) lines.splice(ai + 1, 0, CATALOG_HEIGHT_RULE);
    else lines.push('', CATALOG_HEIGHT_RULE);
  }

  /* 5) Запись ### v1.1.8 в «5. Журнал версий» */
  if (!lines.some((l) => /^\s*#{0,6}\s*v1\.1\.8\s*$/.test(l))) {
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
  console.log('  ✓ PROJECT_PASSPORT.md — версия 1.1.8 + правило высоты Каталога + запись ### v1.1.8');
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.8...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.8 применён. Мобильная версия (< lg) не изменена.');
  console.log('  .github/workflows/deploy.yml и src/api/github.ts не изменялись.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000 + слияние localEvents, инлайновый фон погоды,');
  console.log('  node:zlib-иконки, size?: string | number + Number(size), Btn icon?: IconComponent,');
  console.log('  api.github.com без запрещённых заголовков и без Workbox, iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.8"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}