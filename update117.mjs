#!/usr/bin/env node
/*
 * update-1.1.7.mjs — PWA «В дорогу» v1.1.7
 *
 * ЗАДАЧИ РЕЛИЗА:
 *  1. store.tsx / SettingsScreen.tsx / Chrome.tsx — тумблер «Работать офлайн»
 *     (offlineMode + setOfflineMode, localStorage 'vd:offlineMode'), полная остановка
 *     запросов к GitHub, спокойный бейдж «Офлайн-режим», мгновенный syncNow при выключении.
 *  2. CatalogScreen — кнопка «Свернуть/развернуть все» скрыта на lg:.
 *  3. CatalogScreen — на lg: горизонтальная «+ Добавить вещь» в строке поиска + ActionLink
 *     «Очистить (N)»; плавающая «+» только на мобильных; таблица lg:pb-5.
 *  4. CatalogScreen / PackScreen — иконки слоёв и места хранения строго по центру строки.
 *  5. package.json → 1.1.7, подвал настроек → PWA 1.1.7, PROJECT_PASSPORT.md → 1.1.7 + ### v1.1.7.
 *
 * ИНВАРИАНТЫ НЕ ТРОНУТЫ: RECENT_WINDOW=90000 + слияние localEvents в pullRemote;
 * инлайновый градиент погоды; PNG только node:zlib; size?: string|number + Number(size);
 * Btn icon?: IconComponent; api.github.com без запрещённых заголовков и без Workbox;
 * iOS standalone; .github/workflows/deploy.yml НЕ перезаписывается.
 *
 * ЗАПУСК (из корня проекта):  node update-1.1.7.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '1.1.7';
const PREV = '1.1.6';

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
      throw new Error('Якорь не найден (' + rel + ' :: ' + e.label + '). Файлы отличаются от снимка 1.1.6.');
    }
    if (m.length !== 1) throw new Error('Неоднозначный якорь (' + rel + ' :: ' + e.label + ')');
    src = src.replace(re, e.replace.replace(/\$/g, '$$$$'));
    changed++;
    console.log('  ✓ ' + rel + ': ' + e.label);
  }

  if (changed > 0) fs.writeFileSync(full, src, 'utf8');
}

/* ─────────────── 1. store.tsx — offlineMode + остановка синхронизации ─────────────── */

patchFile('src/store.tsx', [
  {
    label: 'Ctx: offlineMode / setOfflineMode',
    done: 'offlineMode: boolean;',
    search: `online: boolean;`,
    replace: `online: boolean;
offlineMode: boolean;
setOfflineMode: (v: boolean) => void;`
  },
  {
    label: 'состояние offlineMode (localStorage vd:offlineMode) + offlineRef',
    done: 'const [offlineMode, setOfflineModeState]',
    search: `const setPackFiltersOpen = useCallback((v: boolean) => {
setPackFiltersOpenState(v);
try { localStorage.setItem('vd:filters:pack', v ? 'true' : 'false'); } catch { /* приватный режим */ }
}, []);`,
    replace: `const setPackFiltersOpen = useCallback((v: boolean) => {
setPackFiltersOpenState(v);
try { localStorage.setItem('vd:filters:pack', v ? 'true' : 'false'); } catch { /* приватный режим */ }
}, []);
/* 1.1.7: ручной офлайн-режим. Пока он включён, приложение не делает НИ ОДНОГО
запроса к GitHub: очередь копится локально в IndexedDB и уходит сразу после выключения. */
const [offlineMode, setOfflineModeState] = useState<boolean>(() => {
try { return localStorage.getItem('vd:offlineMode') === 'true'; } catch { return false; }
});
const offlineRef = useRef(offlineMode);
offlineRef.current = offlineMode;`
  },
  {
    label: 'syncNow: жёсткий guard офлайн-режима (без ошибок синхронизации)',
    done: `if (offlineRef.current) { setSync((s) => ({ ...s, phase: 'offline', error: null })); return; }`,
    search: `const syncNow = useCallback(async () => {
const cfg = ghRef.current;
if (!cfg) { setSync((s) => ({ ...s, phase: 'local' })); return; }`,
    replace: `const syncNow = useCallback(async () => {
const cfg = ghRef.current;
if (offlineRef.current) { setSync((s) => ({ ...s, phase: 'offline', error: null })); return; }
if (!cfg) { setSync((s) => ({ ...s, phase: 'local' })); return; }`
  },
  {
    label: 'emit: не планируем автоотправку в офлайн-режиме',
    done: 'if (ghRef.current && !offlineRef.current) {',
    search: `if (ghRef.current) {
if (opts.immediate) {`,
    replace: `if (ghRef.current && !offlineRef.current) {
if (opts.immediate) {`
  },
  {
    label: 'автопроверка 15 с отключена в офлайн-режиме',
    done: `if (!ready || !gh || tab !== 'pack' || !online || offlineMode) return;`,
    search: `if (!ready || !gh || tab !== 'pack' || !online) return;
const id = window.setInterval(() => { void syncNow(); }, 15000);
return () => window.clearInterval(id);
}, [ready, gh, tab, online, syncNow]);`,
    replace: `if (!ready || !gh || tab !== 'pack' || !online || offlineMode) return;
const id = window.setInterval(() => { void syncNow(); }, 15000);
return () => window.clearInterval(id);
}, [ready, gh, tab, online, offlineMode, syncNow]);`
  },
  {
    label: 'стартовая синхронизация отключена в офлайн-режиме',
    done: 'if (ready && gh && !offlineMode) void syncNow();',
    search: `useEffect(() => { if (ready && gh) void syncNow(); }, [ready, gh, syncNow]);`,
    replace: `useEffect(() => { if (ready && gh && !offlineMode) void syncNow(); }, [ready, gh, offlineMode, syncNow]);`
  },
  {
    label: 'setOfflineMode: сохранение выбора + мгновенный syncNow при выключении',
    done: 'const setOfflineMode = useCallback((v: boolean) => {',
    search: `}, [flushQueue, pullRemote]);`,
    replace: `}, [flushQueue, pullRemote]);
/* 1.1.7: включение тумблера гасит таймеры и запросы; выключение — сразу выгружает очередь. */
const setOfflineMode = useCallback((v: boolean) => {
setOfflineModeState(v);
offlineRef.current = v;
try { localStorage.setItem('vd:offlineMode', v ? 'true' : 'false'); } catch { /* приватный режим */ }
if (v) {
window.clearTimeout(pushTimer.current);
setSync((s) => ({ ...s, phase: 'offline', error: null }));
} else {
void syncNow();
}
}, [syncNow]);`
  },
  {
    label: 'value: offlineMode / setOfflineMode',
    done: 'online, offlineMode, setOfflineMode, gh, sync,',
    search: `online, gh, sync, pending: queue.length, syncNow, connect, disconnect, initRepository,`,
    replace: `online, offlineMode, setOfflineMode, gh, sync, pending: queue.length, syncNow, connect, disconnect, initRepository,`
  }
]);

/* ─────────────── 2. Chrome.tsx — спокойный бейдж «Офлайн-режим» ─────────────── */

patchFile('src/components/Chrome.tsx', [
  {
    label: 'TopBar: offlineMode из store',
    done: 'const { me, theme, setTheme, openSheet, sync, pending, online, offlineMode, gh, syncNow } = useApp();',
    search: `const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();`,
    replace: `const { me, theme, setTheme, openSheet, sync, pending, online, offlineMode, gh, syncNow } = useApp();`
  },
  {
    label: 'Sidebar: offlineMode из store',
    done: 'const { tab, setTab, items, gh, sync, pending, syncNow, online, offlineMode, theme, setTheme, me, openSheet } = useApp();',
    search: `const { tab, setTab, items, gh, sync, pending, syncNow, online, theme, setTheme, me, openSheet } = useApp();`,
    replace: `const { tab, setTab, items, gh, sync, pending, syncNow, online, offlineMode, theme, setTheme, me, openSheet } = useApp();`
  },
  {
    label: 'StatusStrip: offlineMode из store',
    done: 'const { online, offlineMode, sync, gh, pending, openSheet } = useApp();',
    search: `const { online, sync, gh, pending, openSheet } = useApp();`,
    replace: `const { online, offlineMode, sync, gh, pending, openSheet } = useApp();`
  },
  {
    label: 'TopBar: title с офлайн-режимом',
    done: `title={offlineMode ? 'Офлайн-режим · в очереди ' + pending`,
    search: `title={gh ? 'Синхронизация · в очереди ' + pending : 'Локальный режим · подключить GitHub'}`,
    replace: `title={offlineMode ? 'Офлайн-режим · в очереди ' + pending : gh ? 'Синхронизация · в очереди ' + pending : 'Локальный режим · подключить GitHub'}`
  },
  {
    label: 'aria-label кнопки синхронизации (шапка + сайдбар)',
    all: true,
    expect: 2,
    done: `aria-label={offlineMode ? 'Офлайн-режим' : gh ? 'Обновить данные' : 'Подключить GitHub'}`,
    search: `aria-label={gh ? 'Обновить данные' : 'Подключить GitHub'}`,
    replace: `aria-label={offlineMode ? 'Офлайн-режим' : gh ? 'Обновить данные' : 'Подключить GitHub'}`
  },
  {
    label: 'иконка синхронизации: WifiOff в офлайн-режиме (шапка + сайдбар)',
    all: true,
    expect: 2,
    done: '{offlineMode ? <WifiOff size={16} /> : syncing ?',
    search: `{syncing ? <Spinner size={16} className="animate-spin" /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}`,
    replace: `{offlineMode ? <WifiOff size={16} /> : syncing ? <Spinner size={16} className="animate-spin" /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}`
  },
  {
    label: 'TopBar: спокойный цвет кнопки в офлайн-режиме',
    done: `offlineMode ? 'bg-paper-100 text-mute-2' : sync.phase === 'error'`,
    search: `sync.phase === 'error' ? 'bg-danger-soft text-danger-ink' : gh ? 'bg-pine-100 text-pine-500' : 'bg-paper-100 text-mute-2'`,
    replace: `offlineMode ? 'bg-paper-100 text-mute-2' : sync.phase === 'error' ? 'bg-danger-soft text-danger-ink' : gh ? 'bg-pine-100 text-pine-500' : 'bg-paper-100 text-mute-2'`
  },
  {
    label: 'Sidebar: спокойный стиль кнопки в офлайн-режиме',
    done: `offlineMode ? 'border-paper-200 bg-surface text-mute-2' : sync.phase === 'error'`,
    search: `sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : gh ? 'border-pine-200 bg-pine-50 text-pine-700 hover:border-pine-300' : 'border-paper-200 bg-surface text-mute-2 hover:border-pine-300'`,
    replace: `offlineMode ? 'border-paper-200 bg-surface text-mute-2' : sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : gh ? 'border-pine-200 bg-pine-50 text-pine-700 hover:border-pine-300' : 'border-paper-200 bg-surface text-mute-2 hover:border-pine-300'`
  },
  {
    label: 'Sidebar: подпись «Офлайн-режим»',
    done: `{offlineMode ? 'Офлайн-режим' : gh ? 'Синхронизация' : 'Подключить GitHub'}`,
    search: `<span className="min-w-0 flex-1 truncate text-left">{gh ? 'Синхронизация' : 'Подключить GitHub'}</span>`,
    replace: `<span className="min-w-0 flex-1 truncate text-left">{offlineMode ? 'Офлайн-режим' : gh ? 'Синхронизация' : 'Подключить GitHub'}</span>`
  },
  {
    label: 'StatusStrip: сообщение «Офлайн-режим» + счётчик очереди',
    done: `if (offlineMode) messages.push('Офлайн-режим'`,
    search: `if (!online) messages.push('Офлайн — всё работает, изменения копятся локально');`,
    replace: `if (offlineMode) messages.push('Офлайн-режим' + (pending > 0 ? ' · не отправлено ' + things(pending) : ' · запросы к GitHub отключены'));
else if (!online) messages.push('Офлайн — всё работает, изменения копятся локально');`
  },
  {
    label: 'StatusStrip: ошибки синхронизации скрыты в офлайн-режиме',
    done: `if (online && !offlineMode && sync.phase === 'error' && sync.error)`,
    search: `if (online && sync.phase === 'error' && sync.error) messages.push(sync.error);`,
    replace: `if (online && !offlineMode && sync.phase === 'error' && sync.error) messages.push(sync.error);`
  },
  {
    label: 'StatusStrip: «отправим автоматически» не показываем в офлайне',
    done: `if (online && !offlineMode && gh && pending > 0 && sync.phase !== 'syncing')`,
    search: `if (online && gh && pending > 0 && sync.phase !== 'syncing') messages.push('В очереди ' + things(pending) + ' — отправим автоматически');`,
    replace: `if (online && !offlineMode && gh && pending > 0 && sync.phase !== 'syncing') messages.push('В очереди ' + things(pending) + ' — отправим автоматически');`
  },
  {
    label: 'StatusStrip: спокойный (не тревожный) стиль бейджа офлайна',
    done: `offlineMode ? 'border-paper-200 bg-paper-100 text-mute-2' : sync.phase === 'error'`,
    search: `sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : 'border-trail-500/40 bg-trail-100 text-trail-700'`,
    replace: `offlineMode ? 'border-paper-200 bg-paper-100 text-mute-2' : sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : 'border-trail-500/40 bg-trail-100 text-trail-700'`
  }
]);

/* ─────────────── 3. SettingsScreen.tsx — тумблер «Работать офлайн» + подвал ─────────────── */

patchFile('src/screens/SettingsScreen.tsx', [
  {
    label: 'импорт ui: Switch',
    done: 'import { ActionLink, Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented, Switch }',
    search: `import { ActionLink, Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';`,
    replace: `import { ActionLink, Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented, Switch } from '../components/ui';`
  },
  {
    label: 'store: offlineMode / setOfflineMode',
    done: 'online, offlineMode, setOfflineMode, openSheet, setMe,',
    search: `theme, setTheme, gh, sync, pending, online, openSheet, setMe, deleteUser, reorderCategories,`,
    replace: `theme, setTheme, gh, sync, pending, online, offlineMode, setOfflineMode, openSheet, setMe, deleteUser, reorderCategories,`
  },
  {
    label: 'карточка синхронизации: подзаголовок в офлайн-режиме',
    done: `{offlineMode ? 'Офлайн-режим · запросы к GitHub отключены' : gh ?`,
    search: `{gh ? fmtAgo(sync.lastSync) + ' · в очереди ' + pending + (online ? '' : ' · офлайн') : 'Подключить закрытый репозиторий семьи'}`,
    replace: `{offlineMode ? 'Офлайн-режим · запросы к GitHub отключены' + (pending > 0 ? ' · не отправлено ' + pending : '') : gh ? fmtAgo(sync.lastSync) + ' · в очереди ' + pending + (online ? '' : ' · офлайн') : 'Подключить закрытый репозиторий семьи'}`
  },
  {
    label: 'карточка синхронизации: бейдж «Офлайн-режим» вместо «ошибка»',
    done: '>Офлайн-режим</span>',
    search: `{sync.phase === 'error' && <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-ink">ошибка</span>}`,
    replace: `{offlineMode ? (
<span className="shrink-0 rounded-full bg-paper-100 px-2 py-0.5 text-[10px] font-bold text-mute-2">Офлайн-режим</span>
) : sync.phase === 'error' ? (
<span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-ink">ошибка</span>
) : null}`
  },
  {
    label: 'тумблер «Работать офлайн» с пояснением',
    done: 'Работать офлайн',
    search: `{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить участника (Ссылка и QR)
</Btn>
)}
</section>`,
    replace: `{/* 1.1.7: ручной офлайн-режим — запросы к GitHub полностью отключаются. */}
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
</section>`
  },
  {
    label: 'подвал → PWA 1.1.7',
    done: 'PWA 1.1.7',
    search: `PWA 1.1.6 · оффлайн чек-лист для сбора вещей · В дорогу`,
    replace: `PWA 1.1.7 · оффлайн чек-лист для сбора вещей · В дорогу`
  }
]);

/* ─────────────── 4. CatalogScreen.tsx — ПК-кнопки, отступы, центрирование иконок ─────────────── */

patchFile('src/screens/CatalogScreen.tsx', [
  {
    label: 'кнопка «Свернуть/развернуть все» скрыта на lg:',
    done: '<span className="lg:hidden"><IconBtn icon={allCollapsed',
    search: `{groups.length > 1 && (
<IconBtn icon={allCollapsed ? ChevronsUpDown : ChevronsDownUp} label={allCollapsed ? 'Развернуть все' : 'Свернуть все'} onClick={toggleAll} />
)}`,
    replace: `{groups.length > 1 && (
<span className="lg:hidden"><IconBtn icon={allCollapsed ? ChevronsUpDown : ChevronsDownUp} label={allCollapsed ? 'Развернуть все' : 'Свернуть все'} onClick={toggleAll} /></span>
)}`
  },
  {
    label: 'ПК: «+ Добавить вещь» и «Очистить (N)» в строке поиска',
    done: 'className="hidden shrink-0 lg:inline-flex" icon={Plus}',
    search: `<FilterToggle open={catalogFiltersOpen} active={filtersActive} onClick={() => setCatalogFiltersOpen(!catalogFiltersOpen)} />
</div>`,
    replace: `<FilterToggle open={catalogFiltersOpen} active={filtersActive} onClick={() => setCatalogFiltersOpen(!catalogFiltersOpen)} />
{/* 1.1.7: на ПК добавление вещи — горизонтальная кнопка в одну строку с поиском и фильтрами. */}
<Btn className="hidden shrink-0 lg:inline-flex" icon={Plus}
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}>
Добавить вещь
</Btn>
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="hidden shrink-0 lg:inline-flex" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
</div>`
  },
  {
    label: 'плавающая «+» только на мобильных (lg:hidden)',
    done: 'bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:hidden',
    search: `{!selectMode && (
<div className="absolute right-4 z-30 flex items-center gap-2.5 bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:bottom-5 lg:right-6">
{takenCount > 0 && (
<ActionLink onClick={clearAllToTake} className="hidden lg:inline-flex" title="Снять отметку «В поездку» со всех вещей">
<X size={11} />Очистить ({takenCount})
</ActionLink>
)}
<button`,
    replace: `{!selectMode && (
<div className="absolute right-4 z-30 flex items-center gap-2.5 bottom-[calc(92px_+_env(safe-area-inset-bottom))] lg:hidden">
<button`
  },
  {
    label: 'таблица на ПК: аккуратный нижний отступ lg:pb-5',
    done: 'className="hidden px-4 pb-24 pt-3 lg:block lg:pb-5"',
    search: `className="hidden px-4 pb-24 pt-3 lg:block lg:pb-24"`,
    replace: `className="hidden px-4 pb-24 pt-3 lg:block lg:pb-5"`
  },
  {
    label: 'лента категорий: items-center + иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon',
    search: `<div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<Layer1Icon size={13} className="shrink-0 text-pine-400" />`,
    replace: `<div className="no-scrollbar -mx-4 mt-2 flex items-center gap-1.5 overflow-x-auto px-4 lg:flex-wrap" role="group" aria-label="Категории">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 1: иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon',
    search: `<Layer2Icon size={13} className="shrink-0 text-pine-400" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 2: иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon',
    search: `<Layer3Icon size={13} className="shrink-0 text-pine-400" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Места хранения: иконка по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin',
    search: `<MapPin size={13} className="shrink-0 text-mute-1" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`
  }
]);

/* ─────────────── 5. PackScreen.tsx — вертикальное центрирование иконок лент ─────────────── */

patchFile('src/screens/PackScreen.tsx', [
  {
    label: 'лента категорий: items-center + иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon',
    search: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги категорий">
<Layer1Icon size={13} className="shrink-0 text-mute-1" />`,
    replace: `<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги категорий">
<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer1Icon size={13} className="text-mute-1" /></span>`
  },
  {
    label: 'Подкатегория 1: иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon',
    search: `<Layer2Icon size={13} className="shrink-0 text-pine-400" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer2Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Подкатегория 2: иконка слоя по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon',
    search: `<Layer3Icon size={13} className="shrink-0 text-pine-400" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><Layer3Icon size={13} className="text-pine-400" /></span>`
  },
  {
    label: 'Места хранения: иконка по центру',
    done: '<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin',
    search: `<MapPin size={13} className="shrink-0 text-mute-1" />`,
    replace: `<span className="flex h-8 w-5 shrink-0 items-center justify-center"><MapPin size={13} className="text-mute-1" /></span>`
  }
]);

/* ─────────────── 6. package.json ─────────────── */

patchFile('package.json', [
  {
    label: 'version → 1.1.7',
    done: '"version": "1.1.7"',
    search: `"version": "1.1.6"`,
    replace: `"version": "1.1.7"`
  }
]);

/* ─────────────── 7. Корневой PROJECT_PASSPORT.md ─────────────── */

const OFFLINE_RULE = 'Ручной офлайн-режим (`offlineMode` в `src/store.tsx`, ключ `localStorage` `vd:offlineMode`): при включённом тумблере «Работать офлайн» НЕ выполняется ни один запрос к GitHub — `syncNow` выходит до `flushQueue`/`pullRemote`, автопроверка 15 с и автоотправка очереди отключены, ошибки синхронизации не показываются. События копятся в `queue`/`IndexedDB`; при `setOfflineMode(false)` сразу вызывается `syncNow()`. В шапке, сайдбаре и Настройках показывается спокойный бейдж «Офлайн-режим» со счётчиком неотправленных событий.';

const ENTRY = [
  '### v1.1.7',
  '- Тумблер «Работать офлайн»: в `store.tsx` добавлены `offlineMode` (по умолчанию `false`, хранится в `localStorage` под ключом `vd:offlineMode`) и `setOfflineMode(v)`. При включённом режиме полностью отключены фоновые и ручные запросы к GitHub (`flushQueue` и `pullRemote` не выполняются, ошибки синхронизации не появляются), изменения продолжают сохраняться в `IndexedDB` и копиться в очереди. При выключении тумблера сразу запускается `syncNow()` и очередь уходит в репозиторий.',
  '- Спокойный бейдж «Офлайн-режим» (без тревожных цветов) в шапке/`StatusStrip`, в сайдбаре ПК и в карточке «Синхронизация с GitHub» Настроек; рядом показывается количество неотправленных событий. В Настройках добавлен переключатель «Работать офлайн» с пояснением «Отключить запросы к GitHub; изменения сохранятся локально и отправятся позже».',
  '- Каталог на ПК: кнопка «Свернуть/развернуть все» (`ChevronsDownUp` / `ChevronsUpDown`) скрыта на `lg:` — она нужна только мобильному аккордеону категорий.',
  '- Каталог на ПК: плавающая круглая «+» убрана (`lg:hidden`, на мобильных осталась без изменений). Вместо неё в строке поиска в один ряд выстроены `[ Поиск ] [ Фильтры ] [ + Добавить вещь ]`, а рядом — `ActionLink` «Очистить (N)» при `takenCount > 0`. Контейнер Excel-таблицы получил `lg:pb-5` вместо `lg:pb-24` (мобильный `pb-24` сохранён) — нижний край таблицы выровнен с кнопкой профиля в сайдбаре.',
  '- Ленты фильтров Каталога и Сборов: строки выровнены по вертикальному центру (`items-center`), левые иконки `Layer1Icon` / `Layer2Icon` / `Layer3Icon` и `MapPin` обёрнуты в контейнер `flex h-8 w-5 shrink-0 items-center justify-center` — иконки стоят ровно по центру ряда чипов.',
  '- Версия обновлена: `package.json` → `1.1.7`, подвал настроек → `PWA 1.1.7`.',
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
      OFFLINE_RULE,
      '',
      '## 5. Журнал версий (Changelog)',
      '',
      ...ENTRY,
      ''
    ].join('\n');
    fs.writeFileSync(full, fresh, 'utf8');
    console.log('  ✓ PROJECT_PASSPORT.md создан (файл отсутствовал) — версия 1.1.7 + запись ### v1.1.7');
    return;
  }

  const src = fs.readFileSync(full, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);

  /* 1) Текущая стабильная версия → 1.1.7 */
  const vi = lines.findIndex((l) => l.includes('Текущая стабильная версия'));
  if (vi >= 0) lines[vi] = lines[vi].replace(/\d+\.\d+\.\d+/, V);
  else lines.splice(1, 0, '', '**Текущая стабильная версия:** `' + V + '`');

  /* 2) «Текущий функционал (на версии …)» → 1.1.7 */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('на версии')) lines[i] = lines[i].replace(/\d+\.\d+\.\d+/, V);
  }

  /* 3) Ссылки на капсулу проекта → 1.1.7 */
  for (let i = 0; i < lines.length; i++) {
    lines[i] = lines[i]
      .replace(new RegExp('PROJECT_PASSPORT-' + PREV.replace(/\./g, '\\.') + '\\.md', 'g'), 'PROJECT_PASSPORT-' + V + '.md')
      .replace(new RegExp('snapshot-' + PREV.replace(/\./g, '\\.') + '\\.mjs', 'g'), 'snapshot-' + V + '.mjs');
  }

  /* 4) Правило ручного офлайн-режима в архитектурных инвариантах */
  if (!lines.some((l) => l.includes('Ручной офлайн-режим'))) {
    let ai = lines.findIndex((l) => l.includes('Кнопка «Обновить»'));
    if (ai === -1) ai = lines.findIndex((l) => l.includes('Защита от кэша GitHub CDN'));
    if (ai >= 0) lines.splice(ai + 1, 0, OFFLINE_RULE);
    else lines.push('', OFFLINE_RULE);
  }

  /* 5) Уточнение типизации Btn (icon?: IconComponent) */
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('Строгая типизация иконок') && !lines[i].includes('IconComponent')) {
      lines[i] = lines[i] + ' У `Btn` свойство `icon?: IconComponent`.';
    }
  }

  /* 6) Запись ### v1.1.7 в «5. Журнал версий» */
  if (!lines.some((l) => /^\s*#{0,6}\s*v1\.1\.7\s*$/.test(l))) {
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
  console.log('  ✓ PROJECT_PASSPORT.md — версия 1.1.7 + правило офлайн-режима + запись ### v1.1.7');
}

/* ─────────────────────────── запуск ─────────────────────────── */

try {
  console.log('\nОбновление PWA «В дорогу» до v1.1.7...\n');
  updatePassport();
  console.log('\n✓ Релиз 1.1.7 применён.');
  console.log('  .github/workflows/deploy.yml и src/api/github.ts не изменялись.');
  console.log('  Инварианты сохранены: RECENT_WINDOW=90000 + слияние localEvents, инлайновый фон погоды,');
  console.log('  node:zlib-иконки, size?: string | number + Number(size), Btn icon?: IconComponent,');
  console.log('  api.github.com без запрещённых заголовков и без Workbox, iOS Safari standalone.\n');
  console.log('Дальше (Windows PowerShell — построчно):');
  console.log('  npm run build');
  console.log('  node snapshot.mjs');
  console.log('  git add .');
  console.log('  git commit -m "Release 1.1.7"');
  console.log('  git push\n');
} catch (e) {
  console.error('\n✗ Ошибка обновления: ' + (e && e.message ? e.message : e));
  console.error('  Файлы могли быть изменены частично — проверьте git diff перед повторным запуском.\n');
  process.exit(1);
}