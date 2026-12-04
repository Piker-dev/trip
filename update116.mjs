#!/usr/bin/env node
/*
 * update-1.1.6.mjs — PWA «В дорогу» v1.1.6
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. src/api/github.ts — createPrivateRepo(): страховка от 422 при POST /user/repos
 *     (репозиторий уже существует → GET /repos/owner/repo через verify и продолжаем).
 *     Кнопка «Создать закрытый репозиторий» в SyncSheet использует эту страховку.
 *  2. src/components/ui.tsx — ActionLink: прямые неинвертируемые hex-цвета (светлая/тёмная).
 *  3. src/screens/CatalogScreen.tsx — ListChecks скрыт на lg:; контейнер таблицы pb-24 lg:pb-24.
 *  4. FishingIcons.tsx — Layer1Icon / Layer2Icon / Layer3Icon; установлены слева от лент
 *     категорий / подкатегории 1 / подкатегории 2 в CatalogScreen и PackScreen.
 *  5. package.json → 1.1.6, подвал SettingsScreen → PWA 1.1.6, PROJECT_PASSPORT.md → 1.1.6 + ### v1.1.6.
 *
 * ИНВАРИАНТЫ НЕ ТРОНУТЫ: RECENT_WINDOW=90000 + слияние localEvents в pullRemote;
 * инлайновый градиент карточки погоды; PNG только node:zlib; size?: string|number + Number(size);
 * iOS standalone; .github/workflows/deploy.yml НЕ перезаписывается.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.6.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.6';
const PREV = '1.1.5';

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
      throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + '). Файлы отличаются от снимка 1.1.5.');
    }
    if (m.length !== 1) throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
    src = src.replace(re, e.replace.replace(/\$/g, '$$$$'));
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }

  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. github.ts — страховка от 422 при создании репозитория ─────────────── */

const CREATE_REPO_FN = `
/* 1.1.6: страховка от ошибки 422. Если GitHub отвечает «repository already exists»
на POST /user/repos — не падаем, а проверяем GET /repos/owner/repo (verify) и,
если репозиторий существует и доступен, возвращаем его и продолжаем синхронизацию. */
export async function createPrivateRepo(
cfg: GitHubConfig,
name: string,
description = 'В дорогу — данные семьи'
): Promise<{ fullName: string; isPrivate: boolean; canPush: boolean }> {
const res = await request(cfg, '/user/repos', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ name, private: true, description, auto_init: false })
});
if (res.ok) {
const json = JSON.parse(await res.text()) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
return { fullName: json.full_name, isPrivate: json.private, canPush: json.permissions?.push !== false };
}
if (res.status === 422) {
/* Репозиторий с таким именем уже есть у пользователя — проверяем доступность и продолжаем. */
return await verify({ ...cfg, repo: name });
}
const text = await res.text();
throw new GitHubError(humanError(res.status, text), res.status);
}
`;

patchFile('src/api/github.ts', [
  {
    label: 'createPrivateRepo: 422 → verify(GET /repos/owner/repo)',
    done: 'export async function createPrivateRepo(',
    search: `await deleteFile(cfg, f.path, f.sha, 'В дорогу: очистка применённых событий');
}
}`,
    replace: `await deleteFile(cfg, f.path, f.sha, 'В дорогу: очистка применённых событий');
}
}` + CREATE_REPO_FN
  }
]);

/* SyncSheet: кнопка создания репозитория, использующая страховку от 422. */
patchFile('src/components/sheets.tsx', [
  {
    label: 'импорт createPrivateRepo',
    done: `import { createPrivateRepo } from '../api/github';`,
    search: `import { InviteSheet } from './InviteSheet';`,
    replace: `import { InviteSheet } from './InviteSheet';
import { createPrivateRepo } from '../api/github';`
  },
  {
    label: 'doCreate: createPrivateRepo + connect',
    done: 'const doCreate = async () => {',
    search: `const doConnect = async () => {
setBusy(true);
setError(null);
try {
await connect({ owner: owner.trim(), repo: repo.trim(), token: token.trim() });
} catch (e) {
setError((e as Error).message);
} finally {
setBusy(false);
}
};`,
    replace: `const doConnect = async () => {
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
};`
  },
  {
    label: 'кнопка «Создать закрытый репозиторий» (только когда не подключено)',
    done: 'Создать закрытый репозиторий',
    search: `<Btn block size="lg" disabled={!valid || busy} onClick={() => void doConnect()}>
{busy ? <Spinner size={17} /> : <Github size={17} />}
{gh ? 'Переподключить' : 'Подключить GitHub'}
</Btn>`,
    replace: `<Btn block size="lg" disabled={!valid || busy} onClick={() => void doConnect()}>
{busy ? <Spinner size={17} /> : <Github size={17} />}
{gh ? 'Переподключить' : 'Подключить GitHub'}
</Btn>
{!gh && (
<Btn block variant="outline" icon={FolderGit2} disabled={!valid || busy} onClick={() => void doCreate()}>
Создать закрытый репозиторий
</Btn>
)}`
  }
]);

/* ─────────────── 2. ui.tsx — ActionLink: неинвертируемые hex-цвета ─────────────── */

const OLD_AL = 'inline-flex items-center gap-1 rounded-md border border-pine-600/25 bg-pine-50/70 px-1.5 py-0.5 text-[11px] font-medium text-pine-700 underline decoration-dotted underline-offset-2 transition hover:bg-pine-100/80 active:scale-95 dark:border-pine-400/25 dark:bg-pine-900/30 dark:text-pine-300 dark:hover:bg-pine-900/50';
const NEW_AL = 'inline-flex items-center gap-1 rounded-md border border-[#183d2c]/25 bg-[#e6efe9] px-1.5 py-0.5 text-[11px] font-medium text-[#183d2c] underline decoration-dotted underline-offset-2 transition hover:bg-[#d8e7de] active:scale-95 dark:border-[#6ee7b7]/35 dark:bg-[#1a3529] dark:text-[#e2f1e8] dark:hover:bg-[#234636]';

patchFile('src/components/ui.tsx', [
  {
    label: 'ActionLink: hex-цвета для светлой и тёмной темы',
    done: NEW_AL,
    search: OLD_AL,
    replace: NEW_AL
  }
]);

/* ─────────────── 3. CatalogScreen: ListChecks на lg: скрыт + pb-24 ─────────────── */

patchFile('src/screens/CatalogScreen.tsx', [
  {
    label: 'кнопка массового выделения скрыта на lg: (span.lg:hidden)',
    done: '<span className="lg:hidden"><IconBtn icon={ListChecks}',
    search: `<IconBtn icon={ListChecks} label={selectMode ? 'Выйти из выбора' : 'Выбрать несколько'} active={selectMode}
onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} />`,
    replace: `<span className="lg:hidden"><IconBtn icon={ListChecks} label={selectMode ? 'Выйти из выбора' : 'Выбрать несколько'} active={selectMode}
onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} /></span>`
  },
  {
    label: 'контейнер Excel-таблицы: pb-24 lg:pb-24 (зазор под «+» и «Очистить»)',
    done: 'className="hidden px-4 pb-24 pt-3 lg:block lg:pb-24"',
    search: `className="hidden px-4 pb-8 pt-3 lg:block"`,
    replace: `className="hidden px-4 pb-24 pt-3 lg:block lg:pb-24"`
  }
]);

/* ─────────────── 4. FishingIcons: серия иконок-слоёв ─────────────── */

const LAYER_ICONS = `
/* 1.1.6: серия иконок-слоёв для уровней фильтров:
Layer1Icon — 1-й уровень (основная категория), Layer2Icon — 2-й (подкатегория 1),
Layer3Icon — 3-й (подкатегория 2). Линейный стиль Lucide, strokeWidth 2,
size?: string | number → Number(size). */
export function Layer1Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 3 21 8 12 13 3 8Z" />
</svg>
);
}
export function Layer2Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 2.5 20.5 7 12 11.5 3.5 7Z" />
<path d="M3.5 12.5 12 17 20.5 12.5" />
</svg>
);
}
export function Layer3Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 2 20 6.5 12 11 4 6.5Z" />
<path d="M4 11.5 12 16 20 11.5" />
<path d="M4 16.5 12 21 20 16.5" />
</svg>
);
}
`;

patchFile('src/components/FishingIcons.tsx', [
  {
    label: 'Layer1Icon / Layer2Icon / Layer3Icon',
    done: 'export function Layer1Icon(',
    search: `<rect x="13" y="13" width="8.5" height="8" rx="1.2" />
<path d="M13 16.5h8.5" />
</svg>
);
}`,
    replace: `<rect x="13" y="13" width="8.5" height="8" rx="1.2" />
<path d="M13 16.5h8.5" />
</svg>
);
}` + LAYER_ICONS
  }
]);

/* CatalogScreen: иконки слева от лент + импорт. */
patchFile('src/screens/CatalogScreen.tsx', [
  {
    label: 'импорт lucide: убран Layers (заменён Layer3Icon)',
    done: 'ArrowDownUp, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown,\n',
    search: `ArrowDownUp, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,`,
    replace: `ArrowDownUp, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown,`
  },
  {
    label: 'импорт lucide: убран Tag (заменён Layer1/2Icon)',
    done: 'ListChecks, MapPin, Plus, Search, Trash2, X',
    search: `ListChecks, MapPin, Plus, Search, Tag, Trash2, X`,
    replace: `ListChecks, MapPin, Plus, Search, Trash2, X`
  },
  {
    label: 'импорт Layer-иконок',
    done: `import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';`,
    search: `import { CatalogRow } from '../components/ItemRow';`,
    replace: `import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';
import { CatalogRow } from '../components/ItemRow';`
  },
  {
    label: 'Layer1Icon слева от ленты категорий',
    done: '<Layer1Icon size={13} className="shrink-0 text-pine-400" />',
    search: `<div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">`,
    replace: `<div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<Layer1Icon size={13} className="shrink-0 text-pine-400" />`
  },
  {
    label: 'Layer2Icon слева от Подкатегории 1',
    done: '<Layer2Icon size={13} className="shrink-0 text-pine-400" />',
    search: `<Tag size={13} className="shrink-0 text-pine-400" />`,
    replace: `<Layer2Icon size={13} className="shrink-0 text-pine-400" />`
  },
  {
    label: 'Layer3Icon слева от Подкатегории 2',
    done: '<Layer3Icon size={13} className="shrink-0 text-pine-400" />',
    search: `<Layers size={13} className="shrink-0 text-pine-400" />`,
    replace: `<Layer3Icon size={13} className="shrink-0 text-pine-400" />`
  }
]);

/* PackScreen: иконки слева от лент (мобилка + ПК-карточка) + импорт. */
patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'импорт lucide: убраны Layers и Tag',
    done: 'Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sailboat, UserCheck, UserPlus, Users, X',
    search: `Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, Layers, MapPin, Plus, Sailboat, Tag, UserCheck, UserPlus, Users, X`,
    replace: `Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sailboat, UserCheck, UserPlus, Users, X`
  },
  {
    label: 'импорт Layer-иконок',
    done: `import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';`,
    search: `import { PackRow } from '../components/ItemRow';`,
    replace: `import { Layer1Icon, Layer2Icon, Layer3Icon } from '../components/FishingIcons';
import { PackRow } from '../components/ItemRow';`
  },
  {
    label: 'мобилка: Layer1Icon у категорий',
    done: '<Layer1Icon size={13} className="shrink-0 text-mute-1" />',
    search: `<Tag size={13} className="shrink-0 text-mute-1" />`,
    replace: `<Layer1Icon size={13} className="shrink-0 text-mute-1" />`
  },
  {
    label: 'мобилка: Layer2Icon у Подкатегории 1',
    done: '<Layer2Icon size={13} className="shrink-0 text-pine-400" />',
    search: `<Tag size={13} className="shrink-0 text-pine-400" />`,
    replace: `<Layer2Icon size={13} className="shrink-0 text-pine-400" />`
  },
  {
    label: 'мобилка: Layer3Icon у Подкатегории 2',
    done: '<Layer3Icon size={13} className="shrink-0 text-pine-400" />',
    search: `<Layers size={13} className="shrink-0 text-pine-400" />`,
    replace: `<Layer3Icon size={13} className="shrink-0 text-pine-400" />`
  },
  {
    label: 'ПК: Layer1Icon у «Категории»',
    done: '<Layer1Icon size={12} className="shrink-0" />Категории',
    search: `<Tag size={12} className="shrink-0" />Категории`,
    replace: `<Layer1Icon size={12} className="shrink-0" />Категории`
  },
  {
    label: 'ПК: Layer2Icon у «Подкатегория 1»',
    done: '<Layer2Icon size={12} className="shrink-0" />Подкатегория 1',
    search: `<Tag size={12} className="shrink-0" />Подкатегория 1`,
    replace: `<Layer2Icon size={12} className="shrink-0" />Подкатегория 1`
  },
  {
    label: 'ПК: Layer3Icon у «Подкатегория 2»',
    done: '<Layer3Icon size={12} className="shrink-0" />Подкатегория 2',
    search: `<Layers size={12} className="shrink-0" />Подкатегория 2`,
    replace: `<Layer3Icon size={12} className="shrink-0" />Подкатегория 2`
  }
]);

/* ─────────────── 5. Версия: package.json + подвал настроек ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.6',
    done: '"version": "1.1.6"',
    search: `"version": "1.1.5"`,
    replace: `"version": "1.1.6"`
  }
]);

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'подвал → PWA 1.1.6',
    done: 'PWA 1.1.6',
    search: `PWA 1.1.5 · оффлайн чек-лист для сбора вещей · В дорогу`,
    replace: `PWA 1.1.6 · оффлайн чек-лист для сбора вещей · В дорогу`
  }
]);

/* ─────────────── 6. Корневой PROJECT_PASSPORT.md ─────────────── */

const LAYER_RULE = 'Иконки уровней фильтров (`src/components/FishingIcons.tsx`): `Layer1Icon` — основная категория (1-й уровень), `Layer2Icon` — подкатегория 1 (2-й уровень), `Layer3Icon` — подкатегория 2 (3-й уровень). Линейный стиль, `strokeWidth={2}`, `size?: string | number` + `Number(size)`; устанавливаются слева от соответствующих лент фильтров в Каталоге и на Сборах.';

const ENTRY = [
  '### v1.1.6',
  '- Страховка от ошибки GitHub `422`: новый `createPrivateRepo()` в `src/api/github.ts` — при `POST /user/repos` со статусом `422` (репозиторий уже существует) не выбрасывает «Проверьте название репозитория», а выполняет `GET /repos/owner/repo` через `verify()` и, если репозиторий доступен, возвращает его и продолжает синхронизацию. В шторке синхронизации добавлена кнопка «Создать закрытый репозиторий», использующая эту страховку.',
  '- `ActionLink` переведён на прямые неинвертируемые hex-цвета: светлая `bg-[#e6efe9] text-[#183d2c] border-[#183d2c]/25 hover:bg-[#d8e7de]`, тёмная `dark:bg-[#1a3529] dark:text-[#e2f1e8] dark:border-[#6ee7b7]/35 dark:hover:bg-[#234636]`. Текст «Очистить (N)» и «Сбросить · N» читается в обеих темах.',
  '- Каталог на ПК: кнопка режима массового выделения (`ListChecks`) скрыта на `lg:` (`lg:hidden`) — в Excel-таблице чекбоксы строк и «Выбрать все» всегда доступны; на мобильных кнопка без изменений. Контейнер таблицы получил `pb-24 lg:pb-24`, чтобы последняя строка не перекрывалась плавающими «Очистить» и «+».',
  '- Серия иконок-слоёв `Layer1Icon` / `Layer2Icon` / `Layer3Icon` (`FishingIcons.tsx`, `strokeWidth={2}`, `Number(size)`) установлена слева от лент: категории → 1-й уровень, подкатегория 1 → 2-й, подкатегория 2 → 3-й (Каталог и Сборы, мобильная и ПК-раскладки).',
  '- Версия обновлена: `package.json` → `1.1.6`, подвал настроек → `PWA 1.1.6`.',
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
      LAYER_RULE,
      '',
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.6 + запись ### v1.1.6');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  let lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.6 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  else lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');

  /* 2) «Текущий функционал (на версии …)» → 1.1.6 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии')) lines[i] = lines[i].replace(/\d+\.\d+\.\d+/, V);
  }

  /* 3) Ссылки на капсулу проекта → 1.1.6 */
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(new RegExp('PROJECT_PASSPORT-' + PREV.replace(/\./g, '\\.') + '\\.md', 'g'), 'PROJECT_PASSPORT-' + V + '.md')
      .replace(new RegExp('snapshot-' + PREV.replace(/\./g, '\\.') + '\\.mjs', 'g'), 'snapshot-' + V + '.mjs');
  }

  /* 4) Стандарт ActionLink: обновляем классы на неинвертируемые hex-цвета */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(OLD_AL)) lines[i] = lines[i].split(OLD_AL).join(NEW_AL);
  }

  /* 5) Стандарт иконок-слоёв */
  if (!lines.some((l) => l.includes('Иконки уровней фильтров'))) {
    const ai = lines.findIndex((l) => l.includes('Единый стиль второстепенных действий'));
    if (ai >= 0) lines.splice(ai + 1, 0, LAYER_RULE);
    else lines.push('', LAYER_RULE);
  }

  /* 6) Запись ### v1.1.6 в «5. Журнал версий» */
  if (!lines.some((l) => /^\s*#{0,6}\s*v1\.1\.6\s*$/.test(l))) {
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
  console.log('  ✓ PROJECT_PASSPORT.md — версия 1.1.6 + стандарты ActionLink/слоёв + запись ### v1.1.6');
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.6...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.6 применён.');
  console.log('  .github/workflows/deploy.yml не изменялся.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000 + слияние localEvents, инлайновый фон погоды,');
  console.log('  node:zlib-иконки, size?: string | number + Number(size), iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.6"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}