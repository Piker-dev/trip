export const uid = (): string => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

export const plural = (n: number, one: string, few: string, many: string): string => {
  const m = Math.abs(n) % 100;
  const k = m % 10;
  if (m > 10 && m < 20) return many;
  if (k === 1) return one;
  if (k > 1 && k < 5) return few;
  return many;
};

export const things = (n: number): string => n + ' ' + plural(n, 'вещь', 'вещи', 'вещей');

const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MON_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MON_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export const parseISO = (s: string): Date => {
  const parts = String(s).split('-').map(Number);
  return new Date(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
};

export const toISO = (d: Date): string =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const todayISO = (): string => toISO(new Date());

export const addDays = (iso: string, n: number): string => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const daySpan = (from: string, to: string): number =>
  Math.max(1, Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86400000) + 1);

export const weekday = (iso: string): string => WD[parseISO(iso).getDay()];
export const dayLabel = (iso: string): string => parseISO(iso).getDate() + ' ' + MON_SHORT[parseISO(iso).getMonth()];

export const fmtRange = (from: string, to: string, withYear = false): string => {
  const a = parseISO(from);
  const b = parseISO(to);
  const y = withYear ? ' ' + b.getFullYear() : '';
  if (from === to) return a.getDate() + ' ' + MON_GEN[a.getMonth()] + y;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear())
    return a.getDate() + '–' + b.getDate() + ' ' + MON_GEN[a.getMonth()] + y;
  return a.getDate() + ' ' + MON_GEN[a.getMonth()] + ' – ' + b.getDate() + ' ' + MON_GEN[b.getMonth()] + y;
};

export const fmtTemp = (t: number): string => (t > 0 ? '+' : '') + Math.round(t) + '°';

export const fmtAgo = (ts: number | null): string => {
  if (!ts) return 'ещё не синхронизировано';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 45) return 'только что';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' ' + plural(m, 'минуту', 'минуты', 'минут') + ' назад';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' ' + plural(h, 'час', 'часа', 'часов') + ' назад';
  const d = Math.round(h / 24);
  return d + ' ' + plural(d, 'день', 'дня', 'дней') + ' назад';
};

export const hashStr = (s: string): number => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h;
};

export const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
