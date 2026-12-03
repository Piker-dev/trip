import { useCallback, useRef, useState } from 'react';
import { AppProvider, useApp } from './store';
import { BottomNav, StatusStrip, TopBar } from './components/Chrome';
import { CatalogScreen } from './screens/CatalogScreen';
import { PackScreen } from './screens/PackScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SheetHost } from './components/sheets';
import { Toasts } from './components/ui';

function Shell() {
  const { tab, setTab, toasts, dismissToast, undoToast, confettiHost, openSheet, ready } = useApp();
  const [query, setQuery] = useState('');
  const mainRef = useRef<HTMLElement>(null);

  const goSearchThing = useCallback((q: string) => {
    if (q === '__new__') {
      setTab('catalog');
      openSheet({ type: 'item' });
      return;
    }
    setTab('catalog');
    setQuery(q);
    requestAnimationFrame(() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
  }, [setTab, openSheet]);

  return (
    <div className="frame-bg topo theme-fade relative flex h-full items-center justify-center">
      <div className="glow-a pointer-events-none fixed -left-24 top-[-10%] h-[420px] w-[420px] rounded-full blur-[110px]" aria-hidden="true" />
      <div className="glow-b pointer-events-none fixed -right-24 bottom-[-10%] h-[460px] w-[460px] rounded-full blur-[120px]" aria-hidden="true" />

      <div className="relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-paper-50 sm:h-[calc(100dvh-2rem)] sm:max-h-[920px] sm:rounded-[2.2rem] sm:border sm:border-pine-700/50 sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
        <TopBar />
        <StatusStrip />

        <main ref={mainRef} className="nice-scroll relative flex-1 overflow-y-auto overscroll-contain">
          {!ready ? (
            <div className="space-y-3 px-4 pt-6">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-paper-100" />)}
            </div>
          ) : (
            <div key={tab} className="anim-rise pb-28">
              {tab === 'catalog' && <CatalogScreen query={query} setQuery={setQuery} />}
              {tab === 'pack' && <PackScreen onSearchThing={goSearchThing} />}
              {tab === 'settings' && <SettingsScreen />}
            </div>
          )}
        </main>

        <Toasts toasts={toasts} onDismiss={dismissToast} onUndo={undoToast} />
        <BottomNav />
        <SheetHost />
        <div ref={confettiHost} className="pointer-events-none absolute inset-0 z-[70] overflow-hidden" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
