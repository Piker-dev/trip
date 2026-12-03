import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Droplet, MapPin, Mountain, Pencil, RefreshCw, Search } from 'lucide-react';
import { useApp } from '../store';
import { MAX_FORECAST_CARDS, geocode, placeLabel, weatherLook } from '../api/weather';
import type { GeoPlace } from '../types';
import { Avatar, Icon, Spinner } from './ui';
import { cx, dayLabel, daySpan, fmtRange, fmtTemp, plural, weekday } from '../utils/format';

const TONE_COLOR: Record<string, string> = {
  sun: '#FFC24D', cloud: '#CBD5E1', rain: '#7DD3FC', snow: '#BAE6FD', storm: '#F9A8D4', fog: '#D6D3D1'
};

export function TripWeather({ onSearchThing }: { onSearchThing: (q: string) => void }) {
  const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();
  const [edit, setEdit] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const taken = items.filter((i) => i.toTake);
  const days = daySpan(trip.dateFrom, trip.dateTo);
  const first = weather.days[0];
  const wetDays = weather.days.filter((d) => d.precip >= 50).length;
  const minNight = weather.days.length ? Math.min(...weather.days.map((d) => d.night)) : 0;
  const maxDay = weather.days.length ? Math.max(...weather.days.map((d) => d.day)) : 0;
  const climateOnly = weather.days.length > 0 && weather.days.every((d) => d.source === 'climate');
  const extra = Math.max(0, days - MAX_FORECAST_CARDS);
  const unassigned = taken.filter((i) => !i.assignedTo).length;

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setSearchError(null); return; }
    const t = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setSearching(true);
      setSearchError(null);
      try {
        setResults(await geocode(query, ctrl.signal));
      } catch {
        if (!ctrl.signal.aborted) setSearchError('Геокодинг недоступен — название можно оставить вручную.');
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [query]);

  const hints: { icon: string; text: string; q: string }[] = [];
  if (weather.days.length) {
    if (minNight <= -5) hints.push({ icon: 'snow', text: 'Ночью до ' + fmtTemp(minNight) + ' — тёплые спальники', q: 'спальник' });
    if (wetDays >= 2) hints.push({ icon: 'rain', text: 'Осадки ' + wetDays + ' ' + plural(wetDays, 'день', 'дня', 'дней') + ' — тент и дождевики', q: 'тент' });
    if (maxDay >= 20) hints.push({ icon: 'sun', text: 'Днём до ' + fmtTemp(maxDay) + ' — вода и SPF', q: 'вода' });
  }

  return (
    <div className="px-4 pt-3">
      <div className="grain topo hero-bg relative overflow-hidden rounded-3xl p-4 text-white shadow-xl shadow-black/25">
        <div className="glow-a pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full blur-2xl" />
        <div className="glow-b pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full blur-2xl" />
        <Mountain size={110} className="pointer-events-none absolute -bottom-6 -right-3 text-white/10" />

        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                <Icon name="cloudSun" size={13} />
                Поездка и погода
              </p>
              <h1 className="mt-1 font-display text-lg font-bold leading-tight">{trip.destination || 'Куда дальше?'}</h1>
            </div>
            {first && !weather.loading && (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1.5 text-[12px] font-bold">
                <Icon name={weatherLook(first.code).icon} size={16} style={{ color: TONE_COLOR[weatherLook(first.code).tone] }} />
                {fmtTemp(first.day)}
                <span className="font-semibold text-white/60">{fmtTemp(first.night)}</span>
              </span>
            )}
          </div>

          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-white/85">
            <Calendar size={13} />
            {fmtRange(trip.dateFrom, trip.dateTo)}
            <span className="text-white/45">•</span>
            {days} {plural(days, 'день', 'дня', 'дней')}
            {wetDays > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-bold text-sky-100">
                <Droplet size={10} />осадки {wetDays} дн.
              </span>
            )}
            {weather.fromCache && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/80">офлайн-кэш</span>}
            {climateOnly && <span className="rounded-full bg-trail-500/25 px-2 py-0.5 text-[10px] font-bold text-trail-300">климат-оценка</span>}
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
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

          <div className="nice-scroll -mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1.5 pt-2" style={{ scrollPaddingLeft: 16 }}>
            {weather.loading && !weather.days.length
              ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[108px] w-[74px] shrink-0 animate-pulse rounded-xl bg-white/10" />)
              : weather.days.map((d, i) => {
                  const look = weatherLook(d.code);
                  return (
                    <div
                      key={d.date}
                      className={cx(
                        'relative flex w-[74px] shrink-0 snap-start flex-col items-center rounded-xl border px-1.5 pb-2 pt-2.5',
                        i === 0 ? 'border-trail-300/70 bg-white/15' : 'border-white/10 bg-white/10'
                      )}
                    >
                      {i === 0 && <span className="absolute -top-2 rounded-full bg-trail-500 px-1.5 text-[8px] font-bold uppercase tracking-wide text-[#1c1917]">старт</span>}
                      <span className="text-[10px] font-bold uppercase text-white/60">{weekday(d.date)}</span>
                      <span className="text-[11px] font-semibold text-white/90">{dayLabel(d.date)}</span>
                      <Icon name={look.icon} size={22} style={{ color: TONE_COLOR[look.tone] }} className="my-1.5" />
                      <span className="font-display text-[13px] font-bold">{fmtTemp(d.day)}</span>
                      <span className="mt-0.5 text-[10px] font-semibold text-white/60">{fmtTemp(d.night)}</span>
                      {d.precip >= 30 && (
                        <span className="mt-1 flex items-center gap-0.5 text-[9px] font-bold text-sky-200">
                          <Droplet size={9} />{d.precip}%
                        </span>
                      )}
                      {d.source === 'climate' && <span className="mt-0.5 text-[8px] font-bold uppercase text-white/45">оценка</span>}
                    </div>
                  );
                })}
            {!weather.loading && extra > 0 && (
              <div className="flex w-[74px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/25 text-center text-[10px] font-bold text-white/70">
                +{extra} дн. далее
              </div>
            )}
          </div>

          {weather.error && <p className="mt-1 text-[10px] font-semibold text-trail-300">{weather.error}</p>}

          <button
            onClick={() => setEdit((v) => !v)}
            aria-expanded={edit}
            className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 text-xs font-bold text-white/90 transition hover:bg-white/20 active:scale-[.98]"
          >
            <Pencil size={13} />
            {edit ? 'Свернуть маршрут' : 'Изменить маршрут и даты'}
            <ChevronDown size={14} className={cx('transition-transform duration-300', edit && 'rotate-180')} />
          </button>

          {edit && (
            <div className="anim-rise mt-2.5 space-y-2.5">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">Куда едем</label>
                <div className="relative">
                  <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
                  <input
                    value={trip.destination}
                    onChange={(e) => setTripConfig({ destination: e.target.value })}
                    placeholder="Карелия, Хибины, Волга…"
                    aria-label="Город или регион назначения"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-3 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">Найти точку прогноза</label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Сортавала, Кировск, Самарская Лука…"
                    aria-label="Поиск города для прогноза"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-9 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
                  />
                  {searching && <Spinner size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70" />}
                </div>
                {searchError && <p className="mt-1 text-[10px] font-semibold text-trail-300">{searchError}</p>}
                {results.length > 0 && (
                  <div className="nice-scroll mt-1.5 max-h-40 space-y-1 overflow-y-auto">
                    {results.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setTripConfig({ destination: placeLabel(r), lat: r.latitude, lon: r.longitude });
                          setQuery('');
                          setResults([]);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white transition hover:bg-white/20"
                      >
                        <MapPin size={13} className="shrink-0 text-trail-300" />
                        <span className="min-w-0 flex-1 truncate">{placeLabel(r)}</span>
                        <span className="shrink-0 text-[10px] text-white/60">{r.latitude.toFixed(1)}, {r.longitude.toFixed(1)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">С</label>
                  <input
                    type="date"
                    value={trip.dateFrom}
                    onChange={(e) => {
                      const v = e.target.value || trip.dateFrom;
                      setTripConfig({ dateFrom: v, dateTo: v > trip.dateTo ? v : trip.dateTo });
                    }}
                    aria-label="Дата начала поездки"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">По</label>
                  <input
                    type="date"
                    value={trip.dateTo}
                    onChange={(e) => {
                      const v = e.target.value || trip.dateTo;
                      setTripConfig({ dateTo: v < trip.dateFrom ? trip.dateFrom : v });
                    }}
                    aria-label="Дата конца поездки"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
                  />
                </div>
              </div>

              {hints.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {hints.slice(0, 2).map((h) => (
                    <button key={h.q} onClick={() => onSearchThing(h.q)} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95">
                      <Icon name={h.icon} size={13} className="text-trail-300" />
                      {h.text}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] leading-snug text-white/60">Open-Meteo · без ключей. Прогноз кэшируется для леса без связи.</p>
                <button
                  onClick={refreshWeather}
                  disabled={weather.loading}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw size={13} className={weather.loading ? 'animate-spin' : ''} />
                  Обновить
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
