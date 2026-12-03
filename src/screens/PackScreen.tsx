import { useMemo, useRef, useState } from 'react';
import {
  Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sparkles, Tag, UserCheck, Users, X
} from 'lucide-react';
import { useApp } from '../store';
import { LOCATION_ICONS, palette } from '../theme';
import { Btn, EmptyState, HashChip, ProgressTrail, Segmented } from '../components/ui';
import { PackRow } from '../components/ItemRow';
import { TripWeather } from '../components/TripWeather';
import { useFlip } from '../utils/useFlip';
import { cx, plural, things } from '../utils/format';
import type { Item } from '../types';

type PackFilter = 'all' | 'mine' | 'none';

export function PackScreen({ onSearchThing }: { onSearchThing: (q: string) => void }) {
  const { items, categories, users, me, locations, trips, categoryOf, setPacked, bulkPack, openSheet } = useApp();
  const [filter, setFilter] = useState<PackFilter>('all');
  const [tagCats, setTagCats] = useState<string[]>([]);
  const [tagLocs, setTagLocs] = useState<string[]>([]);
  const [collapsedPacked, setCollapsedPacked] = useState(false);
  const [noteOpen, setNoteOpen] = useState<string | null>(null);
  const scrollRaf = useRef(0);

  const taken = items.filter((i) => i.toTake);
  const packedTotal = taken.filter((i) => i.packed).length;
  const total = taken.length;
  const done = total > 0 && packedTotal === total;

  const activeCats = tagCats.filter((id) => categories.some((c) => c.id === id));
  const hashOn = activeCats.length > 0 || tagLocs.length > 0;
  const catOk = (cat: string) => !activeCats.length || activeCats.includes(cat);
  const locOk = (loc: string) => !tagLocs.length || tagLocs.includes(loc);
  const segOk = (i: Item) => (filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo);

  const hashBase = taken.filter((i) => catOk(i.category) && locOk(i.location));
  const counts = {
    all: hashBase.length,
    mine: hashBase.filter((i) => i.assignedTo === me?.id).length,
    none: hashBase.filter((i) => !i.assignedTo).length
  };

  const catOrder = (id: string) => {
    const i = categories.findIndex((c) => c.id === id);
    return i < 0 ? 999 : i;
  };

  const active = useMemo(
    () => hashBase
      .filter((i) => !i.packed && segOk(i))
      .sort((a, b) =>
        Number(Boolean(a.assignedTo)) - Number(Boolean(b.assignedTo)) ||
        catOrder(a.category) - catOrder(b.category) ||
        a.name.localeCompare(b.name, 'ru')
      ),
    [hashBase, filter, me, categories]
  );

  const packedList = useMemo(
    () => hashBase.filter((i) => i.packed && segOk(i)).sort((a, b) => catOrder(a.category) - catOrder(b.category)),
    [hashBase, filter, me, categories]
  );

  const shown = active.length + packedList.length;
  const cleared = hashOn && shown > 0 && active.length === 0;
  const tagLabel = [...activeCats.map((id) => '#' + categoryOf(id).name), ...tagLocs.map((l) => '#' + l)].join(' + ');

  const flipKey = active.map((i) => i.id).join('|') + '#' +
    (collapsedPacked ? '' : packedList.map((i) => i.id).join('|')) + '#' +
    (noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagLocs.join(',');
  const flip = useFlip(flipKey);

  const onScroll = () => {
    if (scrollRaf.current) return;
    scrollRaf.current = requestAnimationFrame(() => { scrollRaf.current = 0; flip.measure(); });
  };

  const clearTags = () => { setTagCats([]); setTagLocs([]); };
  const toggleCat = (id: string) => setTagCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleLoc = (l: string) => setTagLocs((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));

  const catCount = (id: string) => taken.filter((i) => i.category === id && segOk(i) && locOk(i.location)).length;
  const locCount = (l: string) => taken.filter((i) => i.location === l && segOk(i) && catOk(i.category)).length;

  return (
    <div onScroll={onScroll}>
      <div className="flex gap-2 px-4 pt-3">
        <button onClick={() => openSheet({ type: 'archive' })} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-paper-200 bg-surface text-[13px] font-bold text-pine-800 transition hover:border-pine-300 active:scale-[.97]">
          <Archive size={16} />Архив поездок
          <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-pine-100 px-1 text-[10px] font-bold text-pine-500">{trips.length}</span>
        </button>
        <button
          onClick={() => total > 0 && openSheet({ type: 'finish' })}
          disabled={total === 0}
          className={cx('flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white transition active:scale-[.97]',
            total === 0 ? 'cursor-not-allowed bg-paper-300 text-mute-1' : done ? 'bg-ok-mid shadow-md ring-2 ring-ok-mid/40' : 'bg-pine-600 shadow-md shadow-pine-600/25')}
        >
          {done ? <CheckCheck size={15} /> : <Flag size={15} />}Завершить поездку
        </button>
      </div>

      <TripWeather onSearchThing={onSearchThing} />

      <div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur">
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mute-2">Взяли:</span>
            <span className="font-display text-[22px] font-bold leading-none text-pine-800">
              {packedTotal}<span className="text-sm font-semibold text-mute-1"> / {total}</span>
            </span>
          </div>
          {total === 0 ? (
            <span className="rounded-full bg-paper-100 px-2.5 py-1 text-xs font-bold text-mute-1">список пуст</span>
          ) : done ? (
            <span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sparkles size={13} />Готово!</span>
          ) : (
            <span className="rounded-full bg-trail-100 px-2.5 py-1 text-xs font-bold text-trail-700">осталось {total - packedTotal}</span>
          )}
        </div>

        <ProgressTrail packed={packedTotal} total={total} done={done} />

        <div className="mt-2.5">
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
        </div>

        {total > 0 && (
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-1.5" role="group" aria-label="Хештеги категорий">
              <Tag size={13} className="shrink-0 text-mute-1" />
              <div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
                {categories.map((c) => {
                  const p = palette(c.color);
                  return (
                    <HashChip key={c.id} active={activeCats.includes(c.id)} label={c.name} icon={c.icon}
                      count={catCount(c.id)} fg={p.fg} dot={p.dot} onClick={() => toggleCat(c.id)} />
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-1.5" role="group" aria-label="Хештеги мест хранения">
              <MapPin size={13} className="shrink-0 text-mute-1" />
              <div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
                {locations.map((l) => (
                  <HashChip key={l} active={tagLocs.includes(l)} label={l} icon={LOCATION_ICONS[l] ?? 'pin'}
                    count={locCount(l)} fg="rgb(var(--c-pine-600))" dot="rgb(var(--c-pine-500))" onClick={() => toggleLoc(l)} />
                ))}
              </div>
            </div>
          </div>
        )}

        {hashOn && (
          <div className={cx('anim-rise mt-2 flex items-center gap-1.5 rounded-xl border px-2 py-1.5',
            cleared ? 'border-ok-mid/40 bg-ok-soft' : 'border-pine-200 bg-pine-50')}>
            {cleared ? <CheckCheck size={13} className="shrink-0 text-ok-mid" /> : <Filter size={13} className="shrink-0 text-pine-500" />}
            <p className={cx('min-w-0 flex-1 truncate text-[11px] font-bold', cleared ? 'text-ok-ink' : 'text-pine-800')}>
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

        {done && !hashOn && (
          <div className="anim-rise mt-2 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink">
            <Sparkles size={15} className="text-ok-mid" />Рюкзаки собраны — завершите поездку, чтобы сохранить список в архив.
          </div>
        )}
      </div>

      <div ref={flip.box} className="space-y-2 px-4 pt-3">
        {total === 0 && (
          <EmptyState icon={Backpack} title="Сборы очищены"
            text="Начните новую поездку: загрузите готовый список из архива или отметьте вещи в каталоге."
            action="Открыть архив" onAction={() => openSheet({ type: 'archive' })}
            action2="Отметить вещи в каталоге" onAction2={() => onSearchThing('')} />
        )}

        {total > 0 && shown === 0 && hashOn && (
          <EmptyState icon={Filter} title="Под эти хештеги ничего нет"
            text={'В сборах нет вещей с фильтром ' + tagLabel + '. Сбросьте хештеги или выберите другие.'}
            action="Сбросить хештеги" onAction={clearTags}
            action2="Показать все вещи" onAction2={() => { clearTags(); setFilter('all'); }} />
        )}

        {total > 0 && shown === 0 && !hashOn && (
          filter === 'mine'
            ? <EmptyState icon={UserCheck} title="Тебе ничего не назначено" text="Возьми что-нибудь на себя: нажми на бейдж «Ничья» у любой вещи." action="Показать все" onAction={() => setFilter('all')} />
            : <EmptyState icon={Users} title="Все вещи разобраны 🙌" text="Ничьих больше нет — семья распределила всё." action="Показать все" onAction={() => setFilter('all')} />
        )}

        {active.length > 0 && (
          <>
            <p data-flip="__hdr" className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
              Осталось собрать · {active.length}{hashOn ? ' под фильтр' : ''}
            </p>
            {active.map((item, i) => (
              <PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
                noteOpen={noteOpen === item.id}
                onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
                onToggle={() => setPacked(item.id, !item.packed)}
                onBadge={() => openSheet({ type: 'assign', id: item.id })}
                onEditNote={() => openSheet({ type: 'item', id: item.id })} />
            ))}
          </>
        )}

        {active.length === 0 && packedList.length > 0 && !done && (filter !== 'all' || hashOn) && (
          <p className="px-1 pt-1 text-xs font-semibold text-mute-1">В этом фильтре всё уже собрано ↓</p>
        )}

        {packedList.length > 0 && (
          <>
            <button data-flip="__div" onClick={() => setCollapsedPacked((v) => !v)} aria-expanded={!collapsedPacked}
              className="flex w-full items-center gap-2 px-1 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-mute-2 transition hover:text-pine-500">
              <CheckCheck size={15} className="text-ok-mid" />Собрано · {packedList.length}
              <span className="h-px flex-1 bg-paper-300" />
              <ChevronDown size={15} className={cx('transition-transform duration-300', collapsedPacked && '-rotate-90')} />
            </button>
            {!collapsedPacked && packedList.map((item, i) => (
              <PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
                noteOpen={noteOpen === item.id}
                onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
                onToggle={() => setPacked(item.id, !item.packed)}
                onBadge={() => openSheet({ type: 'assign', id: item.id })}
                onEditNote={() => openSheet({ type: 'item', id: item.id })} />
            ))}
          </>
        )}

        <Btn variant="ghost" size="sm" icon={Plus} className="mx-auto mt-3 flex rounded-full" onClick={() => onSearchThing('__new__')}>
          Добавить вещь в базу
        </Btn>

        {total > 0 && (
          <p className="pb-1 text-center text-[11px] font-medium text-mute-1">
            {things(total)} в поездке · {users.length} {plural(users.length, 'участник', 'участника', 'участников')} · события синхронизируются без конфликтов
          </p>
        )}
      </div>
    </div>
  );
}
