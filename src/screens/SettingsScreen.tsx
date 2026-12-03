import { useRef, useState } from 'react';
import {
  Archive, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
  RotateCcw, Sun, Tag, Trash2, Upload, Users
} from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { palette } from '../theme';
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';

export function SettingsScreen() {
  const {
    items, categories, users, me, trips, locations, theme, setTheme,
    gh, sync, pending, online, openSheet, setMe, reorderCategories,
    exportCsv, importCsv, resetDemo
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

  return (
    <div className="space-y-5 px-4 pt-4">
      <h1 className="font-display text-lg font-bold text-pine-950">Настройки</h1>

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
      </section>

      <section className="space-y-2">
        <SectionTitle icon={Users}>Кто сейчас собирается</SectionTitle>
        {users.map((u) => {
          const on = me?.id === u.id;
          const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
          const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
          return (
            <button key={u.id} onClick={() => setMe(u.id)}
              className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
                on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}>
              <Avatar user={u} size={40} ring />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
                <span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
              </span>
              <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold',
                on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>✓</span>
            </button>
          );
        })}
        <Btn block variant="outline" onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>
      </section>

      <section className="space-y-2">
        <SectionTitle icon={Tag} right={<span className="text-[10px] font-bold text-mute-1">перетащите за ручку</span>}>
          Категории вещей
        </SectionTitle>
        <div className="space-y-2">
          {shownCategories.map((c) => {
            const p = palette(c.color);
            const count = items.filter((i) => i.category === c.id).length;
            return (
              <div key={c.id}
                data-cat-id={c.id}
                onDragOver={(e) => { e.preventDefault(); moveDrag(c.id); }}
                onDrop={endDrag}
                className={cx('flex items-center gap-2 rounded-2xl border bg-surface p-2.5 shadow-card transition',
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
          Новую категорию можно создать и прямо в форме вещи — кнопка «Своя». Удаление переносит вещи в другую категорию, а не теряет их.
          Места хранения: {locations.join(', ')} — новое место вводится в карточке вещи.
        </p>
      </section>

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
            <code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">Категория,Название,Место хранения</code>
            <p className="mt-1.5 leading-relaxed">Неизвестные категории создаются при импорте автоматически. Разделители «,» и «;» понимаются оба.</p>
          </details>
        </div>
      </section>

      <section className="space-y-2">
        <SectionTitle icon={RotateCcw}>Данные устройства</SectionTitle>
        <Btn block variant="soft" icon={RotateCcw}
          onClick={() => openSheet({
            type: 'confirm',
            title: 'Сбросить демо-данные?',
            text: 'Вернутся исходные вещи, категории, семья и архив. Локальная очередь событий будет очищена, репозиторий не изменится.',
            confirmLabel: 'Сбросить',
            danger: true,
            onConfirm: resetDemo
          })}>
          Сбросить демо-данные
        </Btn>
        <p className="px-1 text-[11px] leading-relaxed text-mute-1">
          IndexedDB хранит каталог, историю, прогноз и очередь событий — приложение полностью работает без интернета.
        </p>
      </section>

      <section className="space-y-2">
        <SectionTitle icon={Palette}>Как это устроено</SectionTitle>
        <div className="rounded-2xl border border-paper-200 bg-surface p-3.5 text-xs leading-relaxed text-mute-3 shadow-card">
          <ul className="space-y-2">
            {[
              'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
              'Чтение применяет события по времени поверх базы — результат одинаков на всех устройствах.',
              'Хештеги категорий и мест хранения: «#Гараж» показывает, что забрать именно оттуда, «Взять все» закрывает локацию одним тапом.',
              'Собранное вычёркивается и плавно уходит вниз — наверху только оставшаяся работа.',
              'Заметка раскрывается прямо в строке, в том числе у собранных вещей.',
              'Прогноз Open-Meteo кэшируется: в лесу без связи видно последнюю загруженную погоду.',
              'Каждое разрушающее действие можно отменить в уведомлении.'
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 font-bold text-ok-mid">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <p className="flex items-center justify-center gap-1.5 pb-2 pt-1 text-[11px] font-semibold text-mute-1">
        В дорогу · PWA 1.0 · офлайн-первый семейный чек-лист
      </p>
    </div>
  );
}
