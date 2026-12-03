import { useEffect, useState } from 'react';
import { Backpack, CloudOff, Download, Mountain, Moon, Package, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { cx, things } from '../utils/format';
import { palette } from '../theme';
import type { Tab } from '../types';

export function TopBar() {
  const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();
  const p = me ? palette(me.color) : null;
  const syncing = sync.phase === 'syncing';

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-safe backdrop-blur">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="brand-chip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
          <Mountain size={19} />
        </span>
        <div className="min-w-0 leading-none">
          <p className="font-display text-[15px] font-bold tracking-tight text-pine-950">В дорогу</p>
          <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-pine-400">сборы всей семьёй</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={() => (gh ? void syncNow() : openSheet({ type: 'sync' }))}
          aria-label={gh ? 'Обновить данные' : 'Подключить GitHub'}
          title={gh ? 'Синхронизация · в очереди ' + pending : 'Локальный режим · подключить GitHub'}
          className={cx(
            'relative grid h-9 w-9 place-items-center rounded-lg transition active:scale-90',
            sync.phase === 'error' ? 'bg-danger-soft text-danger-ink' : gh ? 'bg-pine-100 text-pine-500' : 'bg-paper-100 text-mute-2'
          )}
        >
          {syncing ? <Spinner size={16} /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}
          {pending > 0 && (
            <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-trail-500 px-1 text-[9px] font-bold text-[#1c1917] ring-2 ring-paper-50">
              {pending}
            </span>
          )}
        </button>

        <IconBtn
          icon={theme === 'dark' ? Sun : Moon}
          label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        />

        <button
          onClick={() => openSheet({ type: 'profile' })}
          aria-label="Сменить участника"
          className="flex h-9 items-center gap-1.5 rounded-full pl-1 pr-2.5 text-[13px] font-bold transition active:scale-95"
          style={p ? { background: p.bg, color: p.fg } : { background: 'rgb(var(--c-paper-100))', color: 'rgb(var(--c-mute-3))' }}
        >
          {me ? <Avatar user={me} size={24} /> : <span className="grid h-6 w-6 place-items-center rounded-full bg-paper-300 text-[10px]">?</span>}
          <span className="max-w-[64px] truncate">{me?.name ?? 'Профиль'}</span>
        </button>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { tab, setTab, items } = useApp();
  const taken = items.filter((i) => i.toTake);
  const left = taken.filter((i) => !i.packed).length;
  const done = taken.length > 0 && left === 0;

  const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
    { id: 'catalog', label: 'Каталог', icon: Package },
    { id: 'pack', label: 'Сборы', icon: Backpack },
    { id: 'settings', label: 'Настройки', icon: Settings }
  ];

  return (
    <nav className="relative z-30 border-t border-paper-200 bg-paper-50/95 pb-safe backdrop-blur" aria-label="Основная навигация">
      <div className="grid grid-cols-3">
        {tabs.map((t) => {
          const on = tab === t.id;
          const I = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={on ? 'page' : undefined} className="group flex h-[64px] flex-col items-center justify-center gap-1">
              <span className={cx(
                'relative grid h-8 w-14 place-items-center rounded-full transition-all duration-300',
                on ? 'bg-pine-600 text-white shadow-md shadow-pine-600/30' : 'text-mute-1 group-hover:text-pine-500'
              )}>
                <I size={20} />
                {t.id === 'pack' && taken.length > 0 && (
                  <span className={cx(
                    'absolute -right-0.5 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold ring-2 ring-paper-50',
                    done ? 'bg-ok-mid text-white' : 'bg-trail-500 text-[#1c1917]'
                  )}>
                    {done ? '✓' : left}
                  </span>
                )}
              </span>
              <span className={cx('text-[11px] font-bold leading-none transition-colors', on ? 'text-pine-800' : 'text-mute-1 group-hover:text-pine-500')}>
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function StatusStrip() {
  const { online, sync, gh, pending, openSheet } = useApp();
  const [installEvent, setInstallEvent] = useState<{ prompt: () => void } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as unknown as { prompt: () => void });
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const messages: string[] = [];
  if (!online) messages.push('Офлайн — всё работает, изменения копятся локально');
  if (online && sync.phase === 'error' && sync.error) messages.push(sync.error);
  if (online && gh && pending > 0 && sync.phase !== 'syncing') messages.push('В очереди ' + things(pending) + ' — отправим автоматически');
  if (sync.needsInit) messages.push('Репозиторий пуст — инициализируйте структуру');

  if (!messages.length && !installEvent) return null;

  return (
    <div className="relative z-20 space-y-1 px-4 pt-2">
      {messages.map((m) => (
        <button
          key={m}
          onClick={() => openSheet({ type: 'sync' })}
          className={cx(
            'anim-rise flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-bold',
            sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : 'border-trail-500/40 bg-trail-100 text-trail-700'
          )}
        >
          <WifiOff size={14} className="shrink-0" />
          <span className="min-w-0 flex-1">{m}</span>
        </button>
      ))}
      {installEvent && (
        <button
          onClick={() => { installEvent.prompt(); setInstallEvent(null); }}
          className="anim-rise flex w-full items-center gap-2 rounded-xl border border-pine-200 bg-pine-50 px-3 py-2 text-left text-[11px] font-bold text-pine-800"
        >
          <Download size={14} className="shrink-0 text-pine-500" />
          Установить «В дорогу» на телефон — работает без интернета
        </button>
      )}
    </div>
  );
}
