#!/usr/bin/env node
/*
 * update-1.0.6.mjs — обновление PWA «В дорогу» 1.0.5 → 1.0.6.
 * Запуск:  node update-1.0.6.mjs   (в корне проекта, рядом с package.json)
 *
 * 1. Виджет погоды: инлайновый тёмно-зелёный градиент (без hero-bg/topo) — белый текст в обеих темах.
 * 2. Погода информативнее: диапазон температур за поездку, бейдж «вероятно»,
 *    почасовые предупреждения (дождь/снег/гроза/шквал) с интервалами, дни без абстрактных процентов.
 * 3. ID вещи = хеш названия (3 цифры) + порядковый суффикс (2 цифры) — одинаковые вещи рядом в CSV;
 *    номер #13449 виден и на «Сборах».
 * 4. Иконка «Склад» (три коробки) на вкладке Каталог, «По месту хранения»,
 *    «Пригласить участника», спойлер «Как это устроено».
 * 5. Версия 1.0.6; size?: string | number + Number(size) во всех иконках сохранены.
 *
 * Новых npm-пакетов не требуется.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
  console.error('Запустите update-1.0.6.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
  process.exit(1);
}

let count = 0;
function write(rel, content) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const text = content.replace(/^\n/, '');
  fs.writeFileSync(full, text.endsWith('\n') ? text : text + '\n', 'utf8');
  count++;
  console.log('  ~ ' + rel);
}
function writeJson(rel, obj) {
  write(rel, JSON.stringify(obj, null, 2));
}

console.log('\nВ дорогу — обновление до 1.0.6\n');

/* ═══════════════ package.json (версия 1.0.6) ═══════════════ */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
pkg.version = '1.0.6';
writeJson('package.json', pkg);

/* ═══════════════ src/types.ts (почасовые предупреждения + осадки/порывы дня) ═══════════════ */
write('src/types.ts', `
export type ColorKey = 'blue' | 'pink' | 'green' | 'amber' | 'violet' | 'cyan' | 'red' | 'lime';
export type ThemeMode = 'light' | 'dark';
export type Tab = 'catalog' | 'pack' | 'settings';
export interface Category { id: string; name: string; icon: string; color: ColorKey; }
export interface Item {
id: string;
/* Цифровой 5-значный номер: 3 цифры — хеш названия, 2 цифры — порядковый суффикс среди одноимённых. */
code?: string;
name: string;
category: string;
location: string;
note: string;
quantity?: number;
tripsCount?: number;
toTake: boolean;
assignedTo: string | null;
packed: boolean;
packedBy: string | null;
}
export interface User { id: string; name: string; color: ColorKey; }
export interface TripConfig {
destination: string;
lat: number | null;
lon: number | null;
dateFrom: string;
dateTo: string;
}
export interface CatalogFile { items: Item[]; categories: Category[]; trip?: TripConfig; locations?: string[]; }
export interface UsersFile { users: User[]; }
export interface TripItemSnapshot { id: string; name: string; category: string; location: string; note?: string; }
export interface Trip {
id: string;
title: string;
dateFrom: string;
dateTo: string;
comment: string;
itemIds: string[];
destination?: string;
snapshot?: TripItemSnapshot[];
}
export interface HistoryFile { trips: Trip[]; }
export type AppEvent = { id: string; timestamp: number; user: string } & (
| { action: 'item/add'; payload: { item: Item } }
| { action: 'item/update'; payload: { id: string; patch: Partial<Pick<Item, 'name' | 'category' | 'location' | 'note' | 'quantity' | 'code' | 'tripsCount'>> } }
| { action: 'item/delete'; payload: { id: string } }
| { action: 'item/take'; payload: { id: string; toTake: boolean } }
| { action: 'item/assign'; payload: { id: string; assignedTo: string | null } }
| { action: 'item/pack'; payload: { id: string; packed: boolean; packedBy: string | null; assignedTo?: string | null } }
| { action: 'category/add'; payload: { category: Category } }
| { action: 'category/update'; payload: { id: string; patch: Partial<Omit<Category, 'id'>> } }
| { action: 'category/delete'; payload: { id: string; moveTo: string | null } }
| { action: 'category/restore'; payload: { category: Category; itemIds: string[] } }
| { action: 'category/reorder'; payload: { ids: string[] } }
| { action: 'user/add'; payload: { user: User } }
| { action: 'user/delete'; payload: { id: string } }
| { action: 'location/add'; payload: { name: string } }
| { action: 'location/rename'; payload: { from: string; to: string } }
| { action: 'location/delete'; payload: { name: string; moveTo: string } }
| { action: 'trip/set'; payload: { patch: Partial<TripConfig> } }
);
export type EventAction = AppEvent['action'];
export type EventPayload<A extends EventAction> = Extract<AppEvent, { action: A }>['payload'];
export type Draft = { [A in EventAction]: { action: A; payload: EventPayload<A> } }[EventAction];
export interface BaseSnapshot { catalog: CatalogFile; users: User[]; }
export interface Derived { items: Item[]; categories: Category[]; users: User[]; trip: TripConfig; locations: string[]; }
export interface GitHubConfig { owner: string; repo: string; token: string; }
export type FileResult =
| { kind: 'ok'; text: string; sha: string; etag: string | null }
| { kind: 'not-modified' }
| { kind: 'missing' };
export interface RemoteEntry { name: string; path: string; sha: string; }
export interface HttpCacheEntry { etag: string | null; text: string; sha: string; }
export interface PendingCompaction {
catalog: CatalogFile;
users: User[];
history: HistoryFile;
createdAt: number;
}
export type SyncPhase = 'idle' | 'syncing' | 'error' | 'offline' | 'local';
export interface SyncState {
phase: SyncPhase;
lastSync: number | null;
error: string | null;
needsInit: boolean;
repoLabel: string | null;
}
export interface GeoPlace {
id: number;
name: string;
admin1?: string;
country?: string;
latitude: number;
longitude: number;
}
export type WeatherSource = 'forecast' | 'climate';
export interface DayWeather {
date: string;
code: number;
day: number;
night: number;
/* Вероятность осадков, % */
precip: number;
/* Фактические осадки за день, мм (из прогноза; для климат-оценки отсутствует) */
precipMm?: number;
/* Максимальные порывы ветра за день, м/с */
gust?: number;
wind: number;
source: WeatherSource;
}
export type WeatherAlertKind = 'rain' | 'snow' | 'storm' | 'gust';
/* Конкретный интервал непогоды по часам: «14 дек, 12:00–15:00 — дождь». */
export interface WeatherAlert {
id: string;
date: string;
from: string;
to: string;
start: number;
end: number;
kinds: WeatherAlertKind[];
tone: 'rain' | 'snow' | 'storm' | 'gust';
icon: string;
label: string;
precipMm: number;
gust: number;
}
export interface WeatherBundle {
days: DayWeather[];
alerts: WeatherAlert[];
fetchedAt: number;
label: string;
lat: number | null;
lon: number | null;
}
export interface WeatherState extends WeatherBundle {
loading: boolean;
error: string | null;
fromCache: boolean;
}
export type ToastKind = 'success' | 'info' | 'warn' | 'danger';
export interface Toast { id: string; kind: ToastKind; text: string; undo?: Draft[]; }
export type SheetState =
| { type: 'item'; id?: string; presetCategory?: string; presetName?: string }
| { type: 'assign'; id: string }
| { type: 'category'; id?: string }
| { type: 'category-delete'; id: string }
| { type: 'location'; name?: string }
| { type: 'location-delete'; name: string }
| { type: 'archive' }
| { type: 'finish' }
| { type: 'sync' }
| { type: 'invite' }
| { type: 'profile' }
| { type: 'bulk-category'; ids: string[] }
| { type: 'confirm'; title: string; text: string; confirmLabel: string; danger?: boolean; onConfirm: () => void };
export type CatalogSort = 'category' | 'name' | 'take' | 'location' | 'popular';
export interface SavedView {
id: string;
name: string;
query: string;
category: string;
location: string;
sort: CatalogSort;
}
`);

/* ═══════════════ src/api/weather.ts (hourly + конкретные предупреждения) ═══════════════ */
write('src/api/weather.ts', `
import type { DayWeather, GeoPlace, TripConfig, WeatherAlert, WeatherAlertKind, WeatherBundle } from '../types';
import { addDays, clamp, daySpan, hashStr, mulberry32, parseISO, todayISO } from '../utils/format';
const FORECAST_DAYS_AHEAD = 15;
const FORECAST_DAYS_BACK = 5;
export const MAX_FORECAST_CARDS = 14;
/* Пороги непогоды: шквал 15 м/с (54 км/ч), ливень 0.5 мм, вероятность 50 %. */
export const GUST_ALERT_MS = 15;
export const RAIN_ALERT_MM = 0.5;
export const RAIN_ALERT_PROB = 50;
export async function geocode(query: string, signal?: AbortSignal): Promise<GeoPlace[]> {
const q = query.trim();
if (q.length < 2) return [];
const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=5&language=ru&format=json';
const res = await fetch(url, { signal });
if (!res.ok) throw new Error('Геокодинг Open-Meteo недоступен');
const json = (await res.json()) as { results?: GeoPlace[] };
return json.results ?? [];
}
export const placeLabel = (p: GeoPlace): string =>
[p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(', ');
function climateDay(lat: number, date: string, seed: number): DayWeather {
const d = parseISO(date);
const doy = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
const rnd = mulberry32(hashStr(date + '|' + lat.toFixed(2) + '|' + seed));
const seasonal = 12 * Math.cos((2 * Math.PI * (doy - 196)) / 365);
const mean = 30 - 0.5 * Math.abs(lat) + seasonal;
const day = Math.round(mean + 3 + (rnd() * 4 - 2));
const night = Math.round(mean - 4 + (rnd() * 4 - 2));
const r = rnd();
let code: number;
if (day <= -1) code = r < 0.45 ? 71 : r < 0.72 ? 3 : r < 0.9 ? 2 : 0;
else if (day <= 6) code = r < 0.3 ? 61 : r < 0.5 ? 71 : r < 0.78 ? 3 : 2;
else code = r < 0.28 ? 61 : r < 0.52 ? 3 : r < 0.78 ? 2 : 0;
const wet = code >= 51;
return {
date,
code,
day,
night,
precip: wet ? 55 + Math.round(rnd() * 35) : Math.round(rnd() * 15),
wind: 2 + Math.round(rnd() * 7),
source: 'climate'
};
}
interface ApiDaily {
time: string[];
weather_code: number[];
temperature_2m_max: number[];
temperature_2m_min: number[];
precipitation_probability_max: (number | null)[];
precipitation_sum?: (number | null)[];
wind_speed_10m_max: number[];
wind_gusts_10m_max?: (number | null)[];
}
interface ApiHourly {
time: string[];
weather_code?: (number | null)[];
precipitation_probability?: (number | null)[];
precipitation?: (number | null)[];
wind_gusts_10m?: (number | null)[];
}
const isSnowCode = (c: number): boolean => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isRainCode = (c: number): boolean => (c >= 51 && c <= 67) || (c >= 80 && c <= 82);
const pad2 = (n: number): string => String(n).padStart(2, '0');
/* Группируем соседние «непогодные» часы в интервалы: 12:00–15:00 — дождь, 16:00–18:00 — гроза, ветер 17 м/с. */
function buildAlerts(hourly: ApiHourly | undefined, from: string, to: string): WeatherAlert[] {
if (!hourly || !hourly.time || !hourly.time.length) return [];
interface Hour { date: string; hour: number; kinds: WeatherAlertKind[]; mm: number; gust: number; }
const hours: Hour[] = [];
hourly.time.forEach((t, i) => {
const date = String(t).slice(0, 10);
if (date < from || date > to) return;
const hour = Number(String(t).slice(11, 13));
if (!Number.isFinite(hour)) return;
const code = hourly.weather_code?.[i] ?? 0;
const prob = hourly.precipitation_probability?.[i] ?? 0;
const mm = hourly.precipitation?.[i] ?? 0;
const gust = hourly.wind_gusts_10m?.[i] ?? 0;
const kinds: WeatherAlertKind[] = [];
const wet = mm >= RAIN_ALERT_MM || prob >= RAIN_ALERT_PROB;
if (code >= 95) kinds.push('storm');
if (wet && isSnowCode(code)) kinds.push('snow');
else if (wet && (isRainCode(code) || mm >= RAIN_ALERT_MM)) kinds.push('rain');
if (gust >= GUST_ALERT_MS) kinds.push('gust');
if (!kinds.length) return;
hours.push({ date, hour, kinds, mm, gust });
});
const alerts: WeatherAlert[] = [];
let group: Hour[] = [];
const flush = () => {
if (!group.length) return;
const first = group[0];
const last = group[group.length - 1];
const kinds: WeatherAlertKind[] = [];
for (const h of group) for (const k of h.kinds) if (!kinds.includes(k)) kinds.push(k);
const mm = group.reduce((s, h) => s + h.mm, 0);
const gust = group.reduce((m, h) => Math.max(m, h.gust), 0);
const parts: string[] = [];
if (kinds.includes('storm')) parts.push('гроза');
if (kinds.includes('snow')) parts.push('снег' + (mm >= 1 ? ' ' + Math.round(mm) + ' мм' : ''));
else if (kinds.includes('rain')) parts.push('дождь' + (mm >= 1 ? ' ' + Math.round(mm) + ' мм' : ''));
if (kinds.includes('gust')) parts.push('ветер ' + Math.round(gust) + ' м/с');
const tone: WeatherAlert['tone'] = kinds.includes('storm')
? 'storm'
: kinds.includes('snow')
? 'snow'
: kinds.includes('rain')
? 'rain'
: 'gust';
const endHour = last.hour + 1;
alerts.push({
id: first.date + '-' + pad2(first.hour),
date: first.date,
from: pad2(first.hour) + ':00',
to: pad2(endHour) + ':00',
start: parseISO(first.date).getTime() + first.hour * 3600000,
end: parseISO(last.date).getTime() + endHour * 3600000,
kinds,
tone,
icon: tone === 'storm' ? 'storm' : tone === 'snow' ? 'snow' : tone === 'rain' ? 'rain' : 'cloud',
label: parts.join(', '),
precipMm: Math.round(mm * 10) / 10,
gust: Math.round(gust)
});
group = [];
};
for (const h of hours) {
if (!group.length) { group = [h]; continue; }
const prev = group[group.length - 1];
if (prev.date === h.date && h.hour === prev.hour + 1) group.push(h);
else { flush(); group = [h]; }
}
flush();
const now = Date.now();
const upcoming = alerts.filter((a) => a.end > now);
/* Для текущей/будущей поездки показываем только то, что ещё впереди; для прошлой — всю картину. */
return (upcoming.length ? upcoming : alerts).sort((a, b) => a.start - b.start);
}
export async function fetchWeather(trip: TripConfig, signal?: AbortSignal): Promise<WeatherBundle> {
const total = daySpan(trip.dateFrom, trip.dateTo);
const count = Math.min(total, MAX_FORECAST_CARDS);
const dates = Array.from({ length: count }, (_, i) => addDays(trip.dateFrom, i));
const lat = trip.lat;
const lon = trip.lon;
const label = trip.destination || 'Маршрут не выбран';
const fetchedAt = Date.now();
if (lat === null || lon === null) {
return { days: dates.map((d) => climateDay(58, d, 1)), alerts: [], fetchedAt, label, lat, lon };
}
const today = todayISO();
const horizonEnd = addDays(today, FORECAST_DAYS_AHEAD);
const horizonStart = addDays(today, -FORECAST_DAYS_BACK);
const from = trip.dateFrom > horizonStart ? trip.dateFrom : horizonStart;
const to = trip.dateTo < horizonEnd ? trip.dateTo : horizonEnd;
const byDate = new Map<string, DayWeather>();
let alerts: WeatherAlert[] = [];
if (from <= to) {
const url =
'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max' +
'&hourly=weather_code,precipitation_probability,precipitation,wind_gusts_10m' +
'&wind_speed_unit=ms&timezone=auto&start_date=' + from + '&end_date=' + to;
const res = await fetch(url, { signal });
if (!res.ok) throw new Error('Open-Meteo не отдал прогноз');
const json = (await res.json()) as { daily?: ApiDaily; hourly?: ApiHourly };
const d = json.daily;
if (d && d.time && d.time.length) {
d.time.forEach((date, i) => {
byDate.set(date, {
date,
code: d.weather_code[i] ?? 3,
day: Math.round(d.temperature_2m_max[i] ?? 0),
night: Math.round(d.temperature_2m_min[i] ?? 0),
precip: Math.round(d.precipitation_probability_max?.[i] ?? 0),
precipMm: Math.round((d.precipitation_sum?.[i] ?? 0) * 10) / 10,
gust: Math.round(d.wind_gusts_10m_max?.[i] ?? 0),
wind: Math.round(d.wind_speed_10m_max?.[i] ?? 0),
source: 'forecast'
});
});
}
alerts = buildAlerts(json.hourly, trip.dateFrom, trip.dateTo);
}
const days = dates.map((date) => byDate.get(date) ?? climateDay(lat, date, 7));
return { days, alerts, fetchedAt, label, lat, lon };
}
export interface WeatherLook { icon: string; label: string; tone: 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' | 'fog'; }
export function weatherLook(code: number): WeatherLook {
if (code === 0) return { icon: 'sun', label: 'ясно', tone: 'sun' };
if (code <= 2) return { icon: 'cloudSun', label: 'переменная облачность', tone: 'sun' };
if (code === 3) return { icon: 'cloud', label: 'пасмурно', tone: 'cloud' };
if (code === 45 || code === 48) return { icon: 'fog', label: 'туман', tone: 'fog' };
if (code >= 51 && code <= 57) return { icon: 'drizzle', label: 'морось', tone: 'rain' };
if (code >= 61 && code <= 67) return { icon: 'rain', label: 'дождь', tone: 'rain' };
if (code >= 71 && code <= 77) return { icon: 'snow', label: 'снег', tone: 'snow' };
if (code >= 80 && code <= 82) return { icon: 'rain', label: 'ливни', tone: 'rain' };
if (code === 85 || code === 86) return { icon: 'snow', label: 'снегопад', tone: 'snow' };
if (code >= 95) return { icon: 'storm', label: 'гроза', tone: 'storm' };
return { icon: 'cloud', label: 'облачно', tone: 'cloud' };
}
export const climateShare = (days: DayWeather[]): number =>
days.length ? clamp(days.filter((d) => d.source === 'climate').length / days.length, 0, 1) : 0;
`);

/* ═══════════════ src/utils/events.ts (ID строго по названию + суффикс) ═══════════════ */
write('src/utils/events.ts', `
import type { AppEvent, BaseSnapshot, Derived, Draft, Item } from '../types';
import { defaultTrip } from '../defaults';
import { BASE_LOCATIONS } from '../theme';
import { uid } from './format';
export function createEvent(user: string, draft: Draft): AppEvent {
return { id: uid(), timestamp: Date.now(), user, ...draft } as AppEvent;
}
export function dedupe(events: AppEvent[]): AppEvent[] {
const map = new Map<string, AppEvent>();
for (const e of events) if (!map.has(e.id)) map.set(e.id, e);
return [...map.values()];
}
export function sortEvents(events: AppEvent[]): AppEvent[] {
return [...events].sort((a, b) => a.timestamp - b.timestamp || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
const cloneItem = (i: Item): Item => ({ ...i });
const validCode = (c: string | undefined): c is string => typeof c === 'string' && /^[1-9]\\d{4}$/.test(c);
/* Первые 3 цифры номера — детерминированный хеш ТОЛЬКО нормализованного названия.
   Место хранения и категория на номер не влияют: одноимённые вещи всегда рядом при сортировке по ID. */
export function codePrefix(name: string): number {
const key = String(name ?? '').trim().toLowerCase();
let h = 5381;
for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0;
return 100 + (h % 900);
}
const makeCode = (prefix: number, suffix: number): string => String(prefix) + String(suffix).padStart(2, '0');
/* Последние 2 цифры — свободный порядковый суффикс (01–99) среди вещей с тем же префиксом. */
export function nextItemCode(name: string, items: Item[]): string {
const prefix = codePrefix(name);
const used = new Set<number>();
for (const i of items) {
if (validCode(i.code) && Number(i.code.slice(0, 3)) === prefix) used.add(Number(i.code.slice(3)));
}
let suffix = 1;
while (used.has(suffix) && suffix < 99) suffix++;
return makeCode(prefix, suffix);
}
const addLoc = (list: string[], name: string) => {
const n = String(name ?? '').trim();
if (n && !list.some((l) => l.toLowerCase() === n.toLowerCase())) list.push(n);
};
export function applyEvents(base: BaseSnapshot, events: AppEvent[]): Derived {
let items: Item[] = base.catalog.items.map(cloneItem);
let categories = base.catalog.categories.map((c) => ({ ...c }));
const users = base.users.map((u) => ({ ...u }));
let trip = base.catalog.trip ? { ...base.catalog.trip } : defaultTrip();
let locations: string[] = [...(base.catalog.locations && base.catalog.locations.length ? base.catalog.locations : BASE_LOCATIONS)];
if (!locations.some((l) => l.toLowerCase() === 'дом')) locations.unshift('Дом');
const find = (id: string) => items.find((i) => i.id === id);
for (const e of sortEvents(dedupe(events))) {
switch (e.action) {
case 'item/add': {
const item = cloneItem(e.payload.item);
addLoc(locations, item.location);
const idx = items.findIndex((i) => i.id === item.id);
if (idx >= 0) items[idx] = item;
else items = [item, ...items];
break;
}
case 'item/update': {
const it = find(e.payload.id);
if (it) {
Object.assign(it, e.payload.patch);
if (e.payload.patch.location) addLoc(locations, e.payload.patch.location);
}
break;
}
case 'item/delete': {
items = items.filter((i) => i.id !== e.payload.id);
break;
}
case 'item/take': {
const it = find(e.payload.id);
if (it) {
it.toTake = e.payload.toTake;
if (!it.toTake) {
it.packed = false;
it.packedBy = null;
it.assignedTo = null;
}
}
break;
}
case 'item/assign': {
const it = find(e.payload.id);
if (it) it.assignedTo = e.payload.assignedTo;
break;
}
case 'item/pack': {
const it = find(e.payload.id);
if (it) {
it.packed = e.payload.packed;
it.packedBy = e.payload.packed ? e.payload.packedBy : null;
if (e.payload.assignedTo !== undefined) it.assignedTo = e.payload.assignedTo;
}
break;
}
case 'category/add': {
const c = e.payload.category;
const idx = categories.findIndex((x) => x.id === c.id);
if (idx >= 0) categories[idx] = { ...c };
else categories = [...categories, { ...c }];
break;
}
case 'category/update': {
categories = categories.map((c) => (c.id === e.payload.id ? { ...c, ...e.payload.patch } : c));
break;
}
case 'category/delete': {
const rest = categories.filter((c) => c.id !== e.payload.id);
const target = e.payload.moveTo && rest.some((c) => c.id === e.payload.moveTo)
? e.payload.moveTo
: rest[0]?.id ?? '';
items = items.map((i) => (i.category === e.payload.id ? { ...i, category: target } : i));
categories = rest;
break;
}
case 'category/restore': {
const c = e.payload.category;
if (!categories.some((x) => x.id === c.id)) categories = [...categories, { ...c }];
const ids = new Set(e.payload.itemIds);
items = items.map((i) => (ids.has(i.id) ? { ...i, category: c.id } : i));
break;
}
case 'category/reorder': {
const order = e.payload.ids;
categories = [...categories].sort((a, b) => {
const ia = order.indexOf(a.id);
const ib = order.indexOf(b.id);
return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
});
break;
}
case 'user/add': {
const u = e.payload.user;
const idx = users.findIndex((x) => x.id === u.id);
if (idx >= 0) users[idx] = { ...u };
else users.push({ ...u });
break;
}
case 'user/delete': {
const id = e.payload.id;
const idx = users.findIndex((x) => x.id === id);
if (idx >= 0) users.splice(idx, 1);
items = items.map((i) => ({
...i,
assignedTo: i.assignedTo === id ? null : i.assignedTo,
packedBy: i.packedBy === id ? null : i.packedBy
}));
break;
}
case 'location/add': {
addLoc(locations, e.payload.name);
break;
}
case 'location/rename': {
const from = e.payload.from;
const to = String(e.payload.to ?? '').trim();
if (!to || from === to) break;
locations = locations.map((l) => (l === from ? to : l)).filter((l, i, arr) => arr.indexOf(l) === i);
items = items.map((i) => (i.location === from ? { ...i, location: to } : i));
addLoc(locations, to);
break;
}
case 'location/delete': {
const name = e.payload.name;
const target = e.payload.moveTo && e.payload.moveTo !== name ? e.payload.moveTo : 'Дом';
addLoc(locations, target);
locations = locations.filter((l) => l !== name);
items = items.map((i) => (i.location === name ? { ...i, location: target } : i));
break;
}
case 'trip/set': {
trip = { ...trip, ...e.payload.patch };
break;
}
}
}
if (!categories.length) {
categories = [{ id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' }];
items = items.map((i) => ({ ...i, category: 'misc' }));
}
/* Мягкая миграция иконок базовых категорий (compass → rod, droplet → worm). */
categories = categories.map((c) =>
c.id === 'tackle' && c.icon === 'compass' ? { ...c, icon: 'rod' } :
c.id === 'bait' && c.icon === 'droplet' ? { ...c, icon: 'worm' } : c
);
/* Номера вещей: префикс всегда = хеш названия, суффикс — порядок среди одноимённых.
   Старые номера (в т.ч. из CSV) сохраняют свой суффикс, если он свободен. */
const taken = new Map<number, Set<number>>();
const usedSet = (prefix: number): Set<number> => {
let set = taken.get(prefix);
if (!set) { set = new Set<number>(); taken.set(prefix, set); }
return set;
};
items = items.map((i) => {
const prefix = codePrefix(i.name);
const set = usedSet(prefix);
const old = validCode(i.code) ? i.code : null;
const oldSuffix = old ? Number(old.slice(3)) : 0;
let suffix = oldSuffix >= 1 && oldSuffix <= 99 && !set.has(oldSuffix) ? oldSuffix : 1;
while (set.has(suffix) && suffix < 99) suffix++;
set.add(suffix);
return {
...i,
code: makeCode(prefix, suffix),
tripsCount: Math.max(0, Math.round(i.tripsCount ?? 0))
};
});
items.forEach((i) => addLoc(locations, i.location));
return { items, categories, users, trip, locations };
}
export const eventFileName = (e: AppEvent): string =>
'events/' + e.timestamp + '_' + e.user + '_' + e.id + '.json';
`);

/* ═══════════════ src/store.tsx (номер по названию + alerts в погоде) ═══════════════ */
write('src/store.tsx', `
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type {
AppEvent, BaseSnapshot, CatalogFile, Category, ColorKey, Derived, Draft, GitHubConfig,
HttpCacheEntry, Item, PendingCompaction, SavedView, SheetState, SyncState, Tab, ThemeMode,
Toast, ToastKind, Trip, TripConfig, User, WeatherState
} from './types';
import { defaultTrip, makeInitial } from './defaults';
import { takeInviteFromUrl } from './utils/invite';
import { applyEvents, createEvent, dedupe, eventFileName, nextItemCode, sortEvents } from './utils/events';
import { db, weatherKey } from './utils/storage';
import { compactRepo, GitHubError, initRepo, putFile, readRepo, verify } from './api/github';
import { fetchWeather } from './api/weather';
import { buildCsv, csvToItems, downloadCsv } from './utils/csv';
import { applyTheme, initialTheme } from './theme';
import { addDays, things, todayISO, uid } from './utils/format';
import { burst } from './utils/confetti';
interface EmitOptions { toast?: string; kind?: ToastKind; undo?: Draft[]; immediate?: boolean; }
/* Защита от устаревшего кэша GitHub CDN: список содержимого папки events/ может
отдаваться с задержкой 30–60 секунд. Поэтому все локальные события за последние
90 секунд помнятся отдельно (в памяти и IndexedDB) и всегда подмешиваются к тому,
что вернул сервер. Устаревший ответ кэша больше не может откатить галочки. */
const RECENT_WINDOW = 90000;
interface RecentEvent { ev: AppEvent; at: number; }
interface Ctx extends Derived {
ready: boolean;
trips: Trip[];
me: User | null;
locations: string[];
tab: Tab;
setTab: (t: Tab) => void;
theme: ThemeMode;
setTheme: (t: ThemeMode) => void;
sheet: SheetState | null;
sheetKey: number;
openSheet: (s: SheetState) => void;
closeSheet: () => void;
toasts: Toast[];
dismissToast: (id: string) => void;
undoToast: (t: Toast) => void;
categoryOf: (id: string) => Category;
userOf: (id: string | null) => User | undefined;
online: boolean;
gh: GitHubConfig | null;
sync: SyncState;
pending: number;
syncNow: () => Promise<void>;
connect: (cfg: GitHubConfig) => Promise<void>;
disconnect: () => void;
initRepository: () => Promise<void>;
weather: WeatherState;
refreshWeather: (override?: TripConfig) => void;
setTripConfig: (patch: Partial<TripConfig>) => void;
addItem: (data: Pick<Item, 'name' | 'category' | 'location' | 'note' | 'toTake'>) => void;
updateItem: (id: string, patch: Partial<Pick<Item, 'name' | 'category' | 'location' | 'note' | 'toTake'>>) => void;
deleteItem: (id: string) => void;
setTake: (id: string, value: boolean) => void;
assign: (id: string, userId: string | null) => void;
setPacked: (id: string, value: boolean) => void;
bulkTake: (ids: string[], value: boolean) => void;
bulkPack: (ids: string[]) => void;
bulkDelete: (ids: string[]) => void;
bulkCategory: (ids: string[], categoryId: string) => void;
addCategory: (data: Omit<Category, 'id'>) => string;
updateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
deleteCategory: (id: string, moveTo: string | null) => void;
reorderCategories: (ids: string[]) => void;
addUser: (name: string, color: ColorKey) => void;
deleteUser: (id: string) => void;
setMe: (id: string) => void;
addLocation: (name: string) => void;
renameLocation: (from: string, to: string) => void;
deleteLocation: (name: string, moveTo: string) => void;
finishTrip: (title: string, comment: string) => Promise<void>;
loadTrip: (trip: Trip) => void;
deleteTrip: (id: string) => void;
exportCsv: () => void;
importCsv: (file: File) => Promise<void>;
views: SavedView[];
saveView: (v: Omit<SavedView, 'id'>) => void;
deleteView: (id: string) => void;
confettiHost: RefObject<HTMLDivElement>;
}
const AppCtx = createContext<Ctx | null>(null);
export const useApp = (): Ctx => {
const ctx = useContext(AppCtx);
if (!ctx) throw new Error('useApp вне AppProvider');
return ctx;
};
const EMPTY_WEATHER: WeatherState = {
days: [], alerts: [], fetchedAt: 0, label: '', lat: null, lon: null,
loading: true, error: null, fromCache: false
};
export function AppProvider({ children }: { children: React.ReactNode }) {
const initial = useMemo(makeInitial, []);
const [base, setBase] = useState<BaseSnapshot>({ catalog: initial.catalog, users: initial.users });
const [remote, setRemote] = useState<AppEvent[]>([]);
const [queue, setQueue] = useState<AppEvent[]>([]);
const [trips, setTrips] = useState<Trip[]>(initial.trips);
const [meId, setMeId] = useState<string | null>(null);
const [gh, setGh] = useState<GitHubConfig | null>(null);
const [ready, setReady] = useState(false);
const [tab, setTab] = useState<Tab>('pack');
const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
const [sheet, setSheet] = useState<SheetState | null>(null);
const [sheetKey, setSheetKey] = useState(0);
const [toasts, setToasts] = useState<Toast[]>([]);
const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
const [sync, setSync] = useState<SyncState>({ phase: 'local', lastSync: null, error: null, needsInit: false, repoLabel: null });
const [weather, setWeather] = useState<WeatherState>(EMPTY_WEATHER);
const [views, setViews] = useState<SavedView[]>([]);
const httpRef = useRef<Record<string, HttpCacheEntry>>({});
const eventCacheRef = useRef<Record<string, AppEvent>>({});
const queueRef = useRef<AppEvent[]>([]);
const recentRef = useRef<RecentEvent[]>([]);
const ghRef = useRef<GitHubConfig | null>(null);
const tripRef = useRef<TripConfig>(initial.catalog.trip ?? defaultTrip());
const syncingRef = useRef(false);
const pushTimer = useRef<number | undefined>(undefined);
const toastTimers = useRef<Record<string, number>>({});
const confettiHost = useRef<HTMLDivElement>(null);
const prevDone = useRef(false);
const wxTicket = useRef(0);
/* Приглашение из #invite=...: читаем один раз при первом рендере и сразу чистим URL. */
const inviteRef = useRef<GitHubConfig | null>(null);
const inviteChecked = useRef(false);
if (!inviteChecked.current) {
inviteChecked.current = true;
inviteRef.current = takeInviteFromUrl();
}
const inviteGreeted = useRef(false);
/* Оптимистичный UI: derived пересчитывается синхронно из base + remote + queue,
поэтому клик по галочке отражается на экране мгновенно (0 мс), без ожидания сети. */
const derived = useMemo(() => applyEvents(base, dedupe([...remote, ...queue])), [base, remote, queue]);
const me = derived.users.find((u) => u.id === meId) ?? null;
queueRef.current = queue;
ghRef.current = gh;
tripRef.current = derived.trip;
/* Запоминаем локальные события как «недавние» (окно 90 секунд, память + IndexedDB). */
const rememberRecent = useCallback((events: AppEvent[]) => {
if (!events.length) return;
const now = Date.now();
const cutoff = now - RECENT_WINDOW;
const map = new Map<string, RecentEvent>();
for (const r of recentRef.current) if (r.at > cutoff) map.set(r.ev.id, r);
for (const ev of events) map.set(ev.id, { ev, at: now });
recentRef.current = [...map.values()];
void db.saveRecent(recentRef.current);
}, []);
const categoryOf = useCallback(
(id: string): Category =>
derived.categories.find((c) => c.id === id) ?? { id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' },
[derived.categories]
);
const userOf = useCallback(
(id: string | null) => (id ? derived.users.find((u) => u.id === id) : undefined),
[derived.users]
);
/* ── загрузка из IndexedDB ── */
useEffect(() => {
let alive = true;
(async () => {
const seeded = await db.loadSeeded();
const [b, r, q, t, m, g, http, ev, v, ls, rec] = await Promise.all([
db.loadBase(), db.loadRemote(), db.loadQueue(), db.loadTrips(), db.loadMe(),
db.loadGitHub(), db.loadHttp(), db.loadEventCache(), db.loadViews(), db.loadLastSync(), db.loadRecent()
]);
if (!alive) return;
if (seeded && b) {
setBase(b);
setRemote(r);
setQueue(q);
setTrips(t);
setMeId(m);
} else {
await db.saveSeeded(true);
await db.saveBase({ catalog: initial.catalog, users: initial.users });
await db.saveTrips(initial.trips);
}
recentRef.current = rec.filter((x) => x.at > Date.now() - RECENT_WINDOW);
const invite = inviteRef.current;
if (invite) {
httpRef.current = {};
eventCacheRef.current = {};
} else {
httpRef.current = http;
eventCacheRef.current = ev;
}
const effectiveGh = invite ?? g;
setViews(v);
setGh(effectiveGh);
setSync((s) => ({
...s,
phase: effectiveGh ? 'idle' : 'local',
lastSync: invite ? null : ls,
repoLabel: effectiveGh ? effectiveGh.owner + '/' + effectiveGh.repo : null
}));
setReady(true);
})();
return () => { alive = false; };
}, [initial]);
/* ── персистентность ── */
useEffect(() => { if (ready) void db.saveBase(base); }, [ready, base]);
useEffect(() => { if (ready) void db.saveRemote(remote); }, [ready, remote]);
useEffect(() => { if (ready) void db.saveQueue(queue); }, [ready, queue]);
useEffect(() => { if (ready) void db.saveTrips(trips); }, [ready, trips]);
useEffect(() => { if (ready) void db.saveMe(meId); }, [ready, meId]);
useEffect(() => { if (ready) void db.saveGitHub(gh); }, [ready, gh]);
useEffect(() => { if (ready) void db.saveViews(views); }, [ready, views]);
/* ── тема ── */
const setTheme = useCallback((mode: ThemeMode) => { setThemeState(mode); applyTheme(mode); }, []);
useEffect(() => { applyTheme(theme); }, [theme]);
/* ── сеть ── */
useEffect(() => {
const up = () => setOnline(true);
const down = () => setOnline(false);
window.addEventListener('online', up);
window.addEventListener('offline', down);
return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
}, []);
/* ── тосты ── */
const dismissToast = useCallback((id: string) => {
setToasts((list) => list.filter((t) => t.id !== id));
window.clearTimeout(toastTimers.current[id]);
delete toastTimers.current[id];
}, []);
const pushToast = useCallback((text: string, kind: ToastKind = 'info', undo?: Draft[]) => {
const id = uid();
setToasts((list) => [...list.slice(-2), { id, text, kind, undo }]);
toastTimers.current[id] = window.setTimeout(() => dismissToast(id), undo ? 6500 : 4200);
}, [dismissToast]);
useEffect(() => {
const timers = toastTimers.current;
return () => { Object.values(timers).forEach((t) => window.clearTimeout(t)); };
}, []);
/* ── шторки ── */
const openSheet = useCallback((s: SheetState) => { setSheet(s); setSheetKey((k) => k + 1); }, []);
const closeSheet = useCallback(() => setSheet(null), []);
/* ── семейное приглашение: тост + выбор профиля ── */
useEffect(() => {
if (!ready || !inviteRef.current || inviteGreeted.current) return;
inviteGreeted.current = true;
pushToast('Семейный доступ подключён! Выберите или создайте профиль', 'success');
openSheet({ type: 'profile' });
}, [ready, openSheet, pushToast]);
/* ── синхронизация: строго два шага ── */
/* Шаг 1 (flushQueue): принудительно дожидаемся полной выгрузки локальной очереди в events/. */
const flushQueue = useCallback(async (cfg: GitHubConfig) => {
const pendingEvents = [...queueRef.current];
for (const ev of pendingEvents) {
await putFile(cfg, eventFileName(ev), JSON.stringify(ev, null, 2), undefined, 'В дорогу: ' + ev.action);
queueRef.current = queueRef.current.filter((x) => x.id !== ev.id);
setQueue((cur) => cur.filter((x) => x.id !== ev.id));
setRemote((cur) => dedupe([...cur, ev]));
void db.saveQueue(queueRef.current);
rememberRecent([ev]);
}
}, [rememberRecent]);
/* Шаг 2 (pullRemote): скачиваем все события семьи и ВСЕГДА сливаем их с локальными
(очередь + недавние за 90 с) — устаревший кэш GitHub CDN не откатывает состояние. */
const pullRemote = useCallback(async (cfg: GitHubConfig) => {
const snap = await readRepo(cfg, httpRef.current, eventCacheRef.current);
httpRef.current = snap.http;
eventCacheRef.current = snap.eventCache;
void db.saveHttp(snap.http);
void db.saveEventCache(snap.eventCache);
const cutoff = Date.now() - RECENT_WINDOW;
const localEvents = [
...queueRef.current,
...recentRef.current.filter((r) => r.at > cutoff).map((r) => r.ev)
];
return { ...snap, events: sortEvents(dedupe([...snap.events, ...localEvents])) };
}, []);
const syncNow = useCallback(async () => {
const cfg = ghRef.current;
if (!cfg) { setSync((s) => ({ ...s, phase: 'local' })); return; }
if (syncingRef.current) return;
if (!navigator.onLine) {
setSync((s) => ({ ...s, phase: 'offline', error: 'Нет сети — изменения копятся локально.' }));
return;
}
syncingRef.current = true;
setSync((s) => ({ ...s, phase: 'syncing', error: null }));
try {
const pendingCompaction = await db.loadCompaction();
if (pendingCompaction) {
await compactRepo(cfg, pendingCompaction);
await db.saveCompaction(null);
httpRef.current = {};
eventCacheRef.current = {};
queueRef.current = [];
recentRef.current = [];
void db.saveRecent([]);
setQueue([]);
setRemote([]);
}
/* 1) сначала полностью выгружаем локальную очередь в events/ */
await flushQueue(cfg);
/* 2) сразу после этого скачиваем все события семьи, сливаем с локальными и обновляем экран */
const snap = await pullRemote(cfg);
if (!snap.hasCatalog) {
setSync((s) => ({ ...s, phase: 'idle', needsInit: true, repoLabel: cfg.owner + '/' + cfg.repo }));
} else {
setBase(snap.base);
setTrips(snap.trips);
setRemote(snap.events);
const stamp = Date.now();
void db.saveLastSync(stamp);
setSync({ phase: 'idle', lastSync: stamp, error: null, needsInit: false, repoLabel: cfg.owner + '/' + cfg.repo });
}
} catch (e) {
const message = e instanceof GitHubError ? e.message : 'Не удалось синхронизироваться. Попробуйте ещё раз.';
setSync((s) => ({ ...s, phase: 'error', error: message }));
} finally {
syncingRef.current = false;
}
}, [flushQueue, pullRemote]);
/* Автоотправка локальной очереди событий в GitHub — через 1500 мс после изменения. */
const schedulePush = useCallback(() => {
window.clearTimeout(pushTimer.current);
pushTimer.current = window.setTimeout(() => { void syncNow(); }, 1500);
}, [syncNow]);
const emit = useCallback((drafts: Draft[], opts: EmitOptions = {}) => {
if (!drafts.length) return;
const author = meId ?? 'local';
const events = drafts.map((d) => createEvent(author, d));
queueRef.current = [...queueRef.current, ...events];
setQueue(queueRef.current);
void db.saveQueue(queueRef.current);
rememberRecent(events);
if (opts.toast) pushToast(opts.toast, opts.kind ?? 'success', opts.undo);
if (ghRef.current) {
if (opts.immediate) {
window.clearTimeout(pushTimer.current);
void syncNow();
schedulePush();
} else {
schedulePush();
}
}
}, [meId, pushToast, schedulePush, syncNow, rememberRecent]);
const undoToast = useCallback((t: Toast) => {
if (t.undo) emit(t.undo, { toast: 'Действие отменено', kind: 'info' });
dismissToast(t.id);
}, [dismissToast, emit]);
/* ── автопроверка каждые 15 секунд на «Сборах» ── */
useEffect(() => {
if (!ready || !gh || tab !== 'pack' || !online) return;
const id = window.setInterval(() => { void syncNow(); }, 15000);
return () => window.clearInterval(id);
}, [ready, gh, tab, online, syncNow]);
useEffect(() => { if (ready && gh) void syncNow(); }, [ready, gh, syncNow]);
useEffect(() => {
const onVisible = () => { if (document.visibilityState === 'visible' && ghRef.current) void syncNow(); };
const onOnline = () => { if (ghRef.current) void syncNow(); };
document.addEventListener('visibilitychange', onVisible);
window.addEventListener('online', onOnline);
return () => {
document.removeEventListener('visibilitychange', onVisible);
window.removeEventListener('online', onOnline);
};
}, [syncNow]);
/* ── погода: кэш → сеть; override позволяет мгновенно загрузить прогноз для новых координат ── */
const tripKey = derived.trip.destination + '|' + derived.trip.lat + '|' + derived.trip.lon + '|' + derived.trip.dateFrom + '|' + derived.trip.dateTo;
const loadWeather = useCallback(async (override?: TripConfig) => {
const cfg = override ?? tripRef.current;
const key = weatherKey(cfg.lat, cfg.lon, cfg.dateFrom, cfg.dateTo);
const cache = await db.loadWeather();
const cached = cache[key];
/* Кэш старых версий мог не содержать alerts — нормализуем. */
if (cached) setWeather({ ...cached, alerts: cached.alerts ?? [], loading: true, error: null, fromCache: true });
else setWeather((w) => ({ ...w, loading: true, error: null, fromCache: false }));
const ticket = ++wxTicket.current;
try {
const bundle = await fetchWeather(cfg);
if (ticket !== wxTicket.current) return;
setWeather({ ...bundle, alerts: bundle.alerts ?? [], loading: false, error: null, fromCache: false });
const next = { ...(await db.loadWeather()), [key]: bundle };
await db.saveWeather(Object.fromEntries(Object.entries(next).slice(-12)));
} catch {
if (ticket !== wxTicket.current) return;
if (cached) {
setWeather({ ...cached, alerts: cached.alerts ?? [], loading: false, error: 'Показан сохранённый прогноз — сети нет.', fromCache: true });
} else {
const offline = await fetchWeather({ ...cfg, lat: null, lon: null }).catch(() => null);
if (offline && ticket === wxTicket.current) {
setWeather({ ...offline, alerts: offline.alerts ?? [], loading: false, error: 'Прогноз недоступен — климатическая оценка.', fromCache: false });
} else if (ticket === wxTicket.current) {
setWeather((w) => ({ ...w, loading: false, error: 'Прогноз недоступен.', fromCache: false }));
}
}
}
}, []);
useEffect(() => {
if (!ready) return;
const t = window.setTimeout(() => { void loadWeather(); }, 450);
return () => window.clearTimeout(t);
}, [ready, tripKey, loadWeather]);
const refreshWeather = useCallback((override?: TripConfig) => { void loadWeather(override); }, [loadWeather]);
/* ── вещи ── */
const snapshotOf = useCallback((id: string): Draft[] => {
const item = derived.items.find((i) => i.id === id);
return item ? [{ action: 'item/add', payload: { item } }] : [];
}, [derived.items]);
const addItem: Ctx['addItem'] = useCallback((data) => {
/* Номер зависит только от названия: одинаковые вещи получают соседние номера. */
const item: Item = {
id: uid(),
code: nextItemCode(data.name, derived.items),
tripsCount: 0,
...data,
assignedTo: null,
packed: false,
packedBy: null
};
emit([{ action: 'item/add', payload: { item } }], {
toast: '«' + item.name + '» добавлена в базу · #' + item.code,
undo: [{ action: 'item/delete', payload: { id: item.id } }]
});
}, [derived.items, emit]);
const updateItem: Ctx['updateItem'] = useCallback((id, patch) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const toTake = patch.toTake;
const rest = { ...patch };
delete rest.toTake;
const drafts: Draft[] = [];
if (Object.keys(rest).length) drafts.push({ action: 'item/update', payload: { id, patch: rest } });
if (toTake !== undefined && toTake !== item.toTake) drafts.push({ action: 'item/take', payload: { id, toTake } });
if (!drafts.length) return;
emit(drafts, { toast: 'Вещь обновлена', undo: [{ action: 'item/add', payload: { item } }] });
}, [derived.items, emit]);
const deleteItem: Ctx['deleteItem'] = useCallback((id) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
emit([{ action: 'item/delete', payload: { id } }], {
toast: '«' + item.name + '» удалена',
kind: 'warn',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit]);
const setTake: Ctx['setTake'] = useCallback((id, value) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
emit([{ action: 'item/take', payload: { id, toTake: value } }], {
toast: value ? '«' + item.name + '» — в поездку' : '«' + item.name + '» убрали из поездки',
kind: value ? 'success' : 'info',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit]);
const assign: Ctx['assign'] = useCallback((id, userId) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const name = userId ? derived.users.find((u) => u.id === userId)?.name : null;
emit([{ action: 'item/assign', payload: { id, assignedTo: userId } }], {
toast: name ? '«' + item.name + '» → ' + name : '«' + item.name + '» теперь ничья',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, derived.users, emit]);
const setPacked: Ctx['setPacked'] = useCallback((id, value) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const author = meId ?? 'local';
emit([{
action: 'item/pack',
payload: {
id,
packed: value,
packedBy: value ? author : null,
assignedTo: value ? (item.assignedTo ?? author) : item.assignedTo
}
}], {
toast: value
? (me?.name ?? 'Кто-то') + ' взял(а) «' + item.name + '»'
: '«' + item.name + '» снова в сборах',
kind: value ? 'success' : 'info',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit, me, meId]);
const bulkTake: Ctx['bulkTake'] = useCallback((ids, value) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/take', payload: { id, toTake: value } }) as Draft), {
toast: value ? 'В поездку: ' + things(ids.length) : 'Убрано из поездки: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);
const bulkPack: Ctx['bulkPack'] = useCallback((ids) => {
const author = meId ?? 'local';
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => {
const item = derived.items.find((i) => i.id === id);
return {
action: 'item/pack',
payload: { id, packed: true, packedBy: author, assignedTo: item?.assignedTo ?? author }
} as Draft;
}), {
toast: (me?.name ?? 'Вы') + ': взято ' + things(ids.length),
undo: before
});
}, [derived.items, emit, me, meId, snapshotOf]);
const bulkDelete: Ctx['bulkDelete'] = useCallback((ids) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/delete', payload: { id } }) as Draft), {
toast: 'Удалено: ' + things(ids.length),
kind: 'warn',
undo: before
});
}, [emit, snapshotOf]);
const bulkCategory: Ctx['bulkCategory'] = useCallback((ids, categoryId) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/update', payload: { id, patch: { category: categoryId } } }) as Draft), {
toast: 'Перенесено: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);
/* ── категории ── */
const addCategory: Ctx['addCategory'] = useCallback((data) => {
const category: Category = { id: uid(), ...data };
emit([{ action: 'category/add', payload: { category } }], {
toast: 'Категория «' + category.name + '» добавлена',
undo: [{ action: 'category/delete', payload: { id: category.id, moveTo: null } }]
});
return category.id;
}, [emit]);
const updateCategory: Ctx['updateCategory'] = useCallback((id, patch) => {
const before = derived.categories.find((c) => c.id === id);
emit([{ action: 'category/update', payload: { id, patch } }], {
toast: 'Категория обновлена',
undo: before ? [{ action: 'category/add', payload: { category: before } }] : undefined
});
}, [derived.categories, emit]);
const deleteCategory: Ctx['deleteCategory'] = useCallback((id, moveTo) => {
const category = derived.categories.find((c) => c.id === id);
if (!category) return;
const affected = derived.items.filter((i) => i.category === id).map((i) => i.id);
emit([{ action: 'category/delete', payload: { id, moveTo } }], {
toast: affected.length
? 'Категория удалена · перенесено ' + things(affected.length)
: 'Категория удалена',
kind: 'warn',
undo: [{ action: 'category/restore', payload: { category, itemIds: affected } }]
});
}, [derived.categories, derived.items, emit]);
const reorderCategories: Ctx['reorderCategories'] = useCallback((ids) => {
emit([{ action: 'category/reorder', payload: { ids } }], {
toast: 'Порядок категорий сохранён',
undo: [{ action: 'category/reorder', payload: { ids: derived.categories.map((c) => c.id) } }]
});
}, [derived.categories, emit]);
/* ── участники ── */
const addUser: Ctx['addUser'] = useCallback((name, color) => {
const user: User = { id: uid(), name, color };
emit([{ action: 'user/add', payload: { user } }], { toast: name + ' — теперь в команде!' });
setMeId(user.id);
}, [emit]);
const deleteUser: Ctx['deleteUser'] = useCallback((id) => {
const user = derived.users.find((u) => u.id === id);
if (!user) return;
emit([{ action: 'user/delete', payload: { id } }], {
toast: 'Участник «' + user.name + '» удалён · его вещи стали ничьими',
kind: 'warn'
});
if (meId === id) setMeId(null);
}, [derived.users, emit, meId]);
const setMe = useCallback((id: string) => {
setMeId(id);
const u = derived.users.find((x) => x.id === id);
pushToast('Вы — ' + (u?.name ?? 'участник'), 'info');
}, [derived.users, pushToast]);
/* ── места хранения ── */
const addLocation: Ctx['addLocation'] = useCallback((name) => {
const clean = name.trim();
if (!clean) return;
emit([{ action: 'location/add', payload: { name: clean } }], { toast: 'Место «' + clean + '» добавлено' });
}, [emit]);
const renameLocation: Ctx['renameLocation'] = useCallback((from, to) => {
const clean = to.trim();
if (!clean || from === clean) return;
emit([{ action: 'location/rename', payload: { from, to: clean } }], { toast: 'Место переименовано: ' + clean });
}, [emit]);
const deleteLocation: Ctx['deleteLocation'] = useCallback((name, moveTo) => {
const affected = derived.items.filter((i) => i.location === name).length;
emit([{ action: 'location/delete', payload: { name, moveTo } }], {
toast: affected ? 'Место удалено · перенесено ' + things(affected) : 'Место удалено',
kind: 'warn'
});
}, [derived.items, emit]);
/* immediate: true — событие сразу пишется в базу и улетает в GitHub. */
const setTripConfig: Ctx['setTripConfig'] = useCallback((patch) => {
emit([{ action: 'trip/set', payload: { patch } }], { immediate: true });
}, [emit]);
/* ── завершение поездки + компакция ── */
const finishTrip: Ctx['finishTrip'] = useCallback(async (title, comment) => {
const taken = derived.items.filter((i) => i.toTake);
const trip: Trip = {
id: uid(),
title,
dateFrom: derived.trip.dateFrom,
dateTo: derived.trip.dateTo,
comment,
destination: derived.trip.destination,
itemIds: taken.map((i) => i.id),
snapshot: taken.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }))
};
/* Статистика: каждая взятая вещь получает +1 к счётчику поездок. */
const compacted: CatalogFile = {
items: derived.items.map((i) => ({
...i,
tripsCount: (i.tripsCount ?? 0) + (i.toTake ? 1 : 0),
toTake: false,
assignedTo: null,
packed: false,
packedBy: null
})),
categories: derived.categories,
locations: derived.locations,
trip: { ...derived.trip, dateFrom: addDays(todayISO(), 14), dateTo: addDays(todayISO(), 16) }
};
const nextTrips = [trip, ...trips];
setBase({ catalog: compacted, users: derived.users });
setRemote([]);
setQueue([]);
queueRef.current = [];
recentRef.current = [];
void db.saveRecent([]);
setTrips(nextTrips);
burst(confettiHost.current);
pushToast('«' + title + '» — в архиве. Сборы очищены', 'success');
const payload: PendingCompaction = {
catalog: compacted,
users: derived.users,
history: { trips: nextTrips },
createdAt: Date.now()
};
const cfg = ghRef.current;
if (cfg && navigator.onLine) {
setSync((s) => ({ ...s, phase: 'syncing' }));
try {
await compactRepo(cfg, payload);
httpRef.current = {};
eventCacheRef.current = {};
await db.saveHttp({});
await db.saveEventCache({});
const stamp = Date.now();
void db.saveLastSync(stamp);
setSync({ phase: 'idle', lastSync: stamp, error: null, needsInit: false, repoLabel: cfg.owner + '/' + cfg.repo });
} catch (e) {
await db.saveCompaction(payload);
setSync((s) => ({ ...s, phase: 'error', error: e instanceof GitHubError ? e.message : 'Компакция отложена до связи.' }));
}
} else if (cfg) {
await db.saveCompaction(payload);
setSync((s) => ({ ...s, phase: 'offline', error: 'Компакция отправится, когда появится сеть.' }));
}
}, [derived, trips, pushToast]);
const loadTrip: Ctx['loadTrip'] = useCallback((trip) => {
const drafts: Draft[] = [];
const undo: Draft[] = [];
const source = trip.snapshot && trip.snapshot.length
? trip.snapshot
: trip.itemIds
.map((id) => derived.items.find((i) => i.id === id))
.filter((i): i is Item => Boolean(i))
.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }));
for (const snap of source) {
const existing = derived.items.find(
(i) => i.id === snap.id || i.name.toLowerCase() === snap.name.toLowerCase()
);
if (existing) {
undo.push({ action: 'item/add', payload: { item: existing } });
drafts.push({
action: 'item/add',
payload: { item: { ...existing, toTake: true, packed: false, packedBy: null, assignedTo: null } }
});
} else {
const catId = derived.categories.some((c) => c.id === snap.category) ? snap.category : derived.categories[0].id;
const item: Item = {
id: snap.id || uid(),
code: nextItemCode(snap.name, derived.items),
name: snap.name,
category: catId,
location: snap.location || 'Дом',
note: snap.note ?? '',
tripsCount: 0,
toTake: true,
assignedTo: null,
packed: false,
packedBy: null
};
drafts.push({ action: 'item/add', payload: { item } });
undo.push({ action: 'item/delete', payload: { id: item.id } });
}
}
if (trip.destination) drafts.push({ action: 'trip/set', payload: { patch: { destination: trip.destination } } });
emit(drafts, { toast: 'Загружено ' + things(source.length) + ' — распределяйте!', undo });
setTab('pack');
}, [derived.categories, derived.items, emit]);
const deleteTrip: Ctx['deleteTrip'] = useCallback((id) => {
const trip = trips.find((t) => t.id === id);
setTrips((list) => list.filter((t) => t.id !== id));
if (trip) pushToast('«' + trip.title + '» удалена из архива', 'warn');
}, [trips, pushToast]);
/* ── CSV ── */
const exportCsv = useCallback(() => {
downloadCsv('v-dorogu-katalog.csv', buildCsv(derived.items, derived.categories));
pushToast('CSV сохранён · ' + things(derived.items.length), 'success');
}, [derived.items, derived.categories, pushToast]);
const importCsv: Ctx['importCsv'] = useCallback(async (file) => {
const text = await file.text();
const parsed = csvToItems(text, derived.categories, derived.items.map((i) => i.code).filter(Boolean) as string[]);
if (!parsed.items.length) { pushToast('В файле не найдено вещей', 'danger'); return; }
const drafts: Draft[] = [
...parsed.newCategories.map((c) => ({ action: 'category/add', payload: { category: c } }) as Draft),
...parsed.items.map((i) => ({ action: 'item/add', payload: { item: i } }) as Draft)
];
emit(drafts, {
toast: 'Импортировано ' + things(parsed.items.length) +
(parsed.newCategories.length ? ' · новых категорий: ' + parsed.newCategories.length : ''),
undo: parsed.items.map((i) => ({ action: 'item/delete', payload: { id: i.id } }) as Draft)
});
setTab('catalog');
}, [derived.categories, derived.items, emit, pushToast]);
/* ── GitHub ── */
const connect: Ctx['connect'] = useCallback(async (cfg) => {
const info = await verify(cfg);
setGh(cfg);
setSync({ phase: 'idle', lastSync: null, error: null, needsInit: false, repoLabel: info.fullName });
pushToast('Репозиторий ' + info.fullName + ' подключён', 'success');
setSheet({ type: 'profile' });
setSheetKey((k) => k + 1);
}, [pushToast]);
const disconnect = useCallback(() => {
setGh(null);
httpRef.current = {};
setSync({ phase: 'local', lastSync: null, error: null, needsInit: false, repoLabel: null });
pushToast('GitHub отключён — работаем локально', 'info');
}, [pushToast]);
const initRepository = useCallback(async () => {
const cfg = ghRef.current;
if (!cfg) return;
setSync((s) => ({ ...s, phase: 'syncing', error: null }));
try {
await initRepo(cfg, {
catalog: { items: derived.items, categories: derived.categories, trip: derived.trip, locations: derived.locations },
users: derived.users
}, trips);
httpRef.current = {};
pushToast('Репозиторий инициализирован', 'success');
await syncNow();
} catch (e) {
setSync((s) => ({ ...s, phase: 'error', error: e instanceof GitHubError ? e.message : 'Не удалось инициализировать.' }));
}
}, [derived, trips, pushToast, syncNow]);
/* ── сохранённые виды ── */
const saveView: Ctx['saveView'] = useCallback((v) => {
const view: SavedView = { id: uid(), ...v };
setViews((list) => [...list, view]);
pushToast('Вид «' + view.name + '» сохранён', 'success');
}, [pushToast]);
const deleteView = useCallback((id: string) => setViews((list) => list.filter((v) => v.id !== id)), []);
/* ── конфетти при 100 % ── */
const taken = derived.items.filter((i) => i.toTake);
const packedCount = taken.filter((i) => i.packed).length;
const done = taken.length > 0 && packedCount === taken.length;
useEffect(() => {
if (done && !prevDone.current) {
burst(confettiHost.current);
pushToast('⛵ Всё собрано! ' + (derived.trip.destination || 'Маршрут').split(',')[0] + ' ждёт.', 'success');
}
prevDone.current = done;
}, [done, derived.trip.destination, pushToast]);
const value: Ctx = {
...derived,
ready, trips, me,
tab, setTab,
theme, setTheme,
sheet, sheetKey, openSheet, closeSheet,
toasts, dismissToast, undoToast,
categoryOf, userOf,
online, gh, sync, pending: queue.length, syncNow, connect, disconnect, initRepository,
weather, refreshWeather, setTripConfig,
addItem, updateItem, deleteItem, setTake, assign, setPacked,
bulkTake, bulkPack, bulkDelete, bulkCategory,
addCategory, updateCategory, deleteCategory, reorderCategories,
addUser, deleteUser, setMe,
addLocation, renameLocation, deleteLocation,
finishTrip, loadTrip, deleteTrip,
exportCsv, importCsv,
views, saveView, deleteView,
confettiHost
};
return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
`);

/* ═══════════════ src/components/FishingIcons.tsx (+ иконка «Склад»: три коробки) ═══════════════ */
write('src/components/FishingIcons.tsx', `
import React from 'react';
interface FishingIconProps {
size?: string | number;
className?: string;
style?: React.CSSProperties;
strokeWidth?: number;
'aria-hidden'?: boolean | 'true' | 'false';
}
/* Строгая типизация: size может быть string | number, перед рендером приводим через Number(size). */
const svgBase = (size: number, className?: string, style?: React.CSSProperties, ariaHidden?: boolean | 'true' | 'false') => ({
width: size,
height: size,
viewBox: '0 0 24 24',
fill: 'none',
stroke: 'currentColor',
strokeLinecap: 'round' as const,
strokeLinejoin: 'round' as const,
className,
style,
'aria-hidden': ariaHidden ?? ('true' as const)
});
/* Удочка с леской, поплавком и крючком — линейный стиль Lucide, strokeWidth 2. */
export function FishingRodIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M3 21 19 5" />
<path d="M19 5v6" />
<circle cx="19" cy="13" r="2" />
<path d="M19 15v3" />
<path d="M19 18a2.2 2.2 0 0 1-4.4 0" />
<circle cx="7.3" cy="19.3" r="1.6" />
</svg>
);
}
/* Червяк-наживка: две дуги-горбики и глаз — единый линейный стиль, strokeWidth 2. */
export function WormIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M3 17.5c0-3 1.6-5.5 4-5.5s4 2.5 4 5.5c0-3 1.6-5.5 4-5.5s4 2.5 4 5.5" />
<path d="M18.6 15.2h.01" />
<path d="M5 21h.01" />
<path d="M12 21h.01" />
<path d="M19 21h.01" />
</svg>
);
}
/* Логотип 1.0.2 «камыши и река» — сохранён для совместимости. */
export function ReedLogo({ size = 24, className, style, strokeWidth = 1.8, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M7 21C7.2 16.5 7.5 12 7.8 8.5" />
<path d="M8 7.5L8.2 4.5" strokeWidth={3.4} />
<path d="M8.3 3.5L8.5 1.8" strokeWidth={1.4} />
<path d="M12 21C12.2 18 12.4 15.5 12.6 13" />
<path d="M12.7 12L12.9 9" strokeWidth={2.9} />
<path d="M13 8L13.2 6.4" strokeWidth={1.4} />
<path d="M7.2 20C4.8 17.5 3.8 15 4.2 12" strokeWidth={1.6} />
<path d="M15 9q1.9 -1.5 3.8 0t3.8 0" />
<path d="M15 14q1.9 -1.5 3.8 0t3.8 0" />
<path d="M15 19q1.9 -1.5 3.8 0t3.8 0" />
</svg>
);
}
/* Логотип 1.0.4 «классическая палатка» — сохранён для совместимости. */
export function TentCampIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 4.9 3.75 18.4h16.5Z M12 10.1 8.25 18.4h7.5Z" fill="currentColor" fillRule="evenodd" stroke="none" />
<path d="M3.4 18.4h17.2" />
</svg>
);
}
/* Логотип 1.0.5 «Ретро Роза ветров»: 4 длинных луча + 4 диагональных, медальон с точкой. */
export function CompassRoseIcon({ size = 24, className, style, ...rest }: FishingIconProps) {
const s = Number(size);
const angles = [0, 90, 180, 270];
return (
<svg
width={s}
height={s}
viewBox="0 0 24 24"
fill="none"
className={className}
style={style}
aria-hidden={rest['aria-hidden'] ?? 'true'}
>
{angles.map((a) => (
<g key={'diag-' + a} transform={'rotate(' + a + ' 12 12)'}>
<path d="M16.7 7.3 10.8 10.8 12 12Z" fill="currentColor" />
<path d="M16.7 7.3 13.2 13.2 12 12Z" fill="currentColor" fillOpacity={0.55} />
</g>
))}
{angles.map((a) => (
<g key={'main-' + a} transform={'rotate(' + a + ' 12 12)'}>
<path d="M12 2.25 9.75 12 12 12Z" fill="currentColor" />
<path d="M12 2.25 14.25 12 12 12Z" fill="currentColor" fillOpacity={0.55} />
</g>
))}
<path d="M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z M12 10.1a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 1 1 0-3.8Z" fill="currentColor" fillRule="evenodd" />
<circle cx="12" cy="12" r="0.9" fill="currentColor" />
</svg>
);
}
/* 1.0.6 «Склад»: пирамидка из трёх коробок — две внизу рядом, одна по центру сверху.
   Линейный стиль Lucide, strokeWidth 2, size?: string | number → Number(size). */
export function WarehouseBoxesIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<rect x="7.75" y="4" width="8.5" height="8" rx="1.2" />
<path d="M7.75 7.5h8.5" />
<rect x="2.5" y="13" width="8.5" height="8" rx="1.2" />
<path d="M2.5 16.5h8.5" />
<rect x="13" y="13" width="8.5" height="8" rx="1.2" />
<path d="M13 16.5h8.5" />
</svg>
);
}
`);

/* ═══════════════ src/components/Chrome.tsx (Каталог → иконка «Склад») ═══════════════ */
write('src/components/Chrome.tsx', `
import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { Backpack, CloudOff, Download, Moon, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { CompassRoseIcon, WarehouseBoxesIcon } from './FishingIcons';
import { cx, things } from '../utils/format';
import { palette } from '../theme';
import type { Tab } from '../types';
type NavIcon = ComponentType<{ size?: string | number; className?: string }>;
export function TopBar() {
const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();
const p = me ? palette(me.color) : null;
/* Во время ручного обновления (syncNow) иконка кнопки вращается. */
const syncing = sync.phase === 'syncing';
return (
<header className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
<div className="flex min-w-0 items-center gap-2.5">
<span className="brand-chip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
<CompassRoseIcon size={22} />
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
{syncing ? <Spinner size={16} className="animate-spin" /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}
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
const tabs: { id: Tab; label: string; icon: NavIcon }[] = [
{ id: 'catalog', label: 'Каталог', icon: WarehouseBoxesIcon },
{ id: 'pack', label: 'Сборы', icon: Backpack },
{ id: 'settings', label: 'Настройки', icon: Settings }
];
return (
<nav className="relative z-30 border-t border-paper-200 bg-paper-50/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur" aria-label="Основная навигация">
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
`);

/* ═══════════════ src/components/ItemRow.tsx (номер #code на «Сборах» и в каталоге) ═══════════════ */
write('src/components/ItemRow.tsx', `
import { Check, ChevronRight, Pencil, UserPlus } from 'lucide-react';
import type { Category, Item, User } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Avatar, Icon, NoteChip, NotePanel, Switch } from './ui';
import { cx } from '../utils/format';
export function LocationChip({ location }: { location: string }) {
return (
<span className="inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[11px] font-semibold text-mute-3">
<Icon name={LOCATION_ICONS[location] ?? 'pin'} size={11} />
{location}
</span>
);
}
function TripsBadge({ count }: { count: number }) {
if (count <= 0) return null;
return (
<span
className="rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-bold text-pine-500"
title={'В поездках: ' + count}
aria-label={'В поездках: ' + count}
>
×{count}
</span>
);
}
function AssigneeBadge({ item, users, onTap }: { item: Item; users: User[]; onTap: () => void }) {
const find = (id: string | null) => (id ? users.find((u) => u.id === id) : undefined);
if (item.packed) {
const u = find(item.packedBy) ?? find(item.assignedTo);
const p = u ? palette(u.color) : palette('green');
return (
<button
onClick={onTap}
aria-label={'Взял(а): ' + (u?.name ?? '—')}
className="flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-white shadow-sm transition active:scale-95"
style={{ background: p.fg }}
>
<Check size={13} strokeWidth={3.5} className="anim-pop" />
{u?.name ?? 'Взято'}
</button>
);
}
const u = find(item.assignedTo);
if (u) {
const p = palette(u.color);
return (
<button
onClick={onTap}
aria-label={'Ответственный ' + u.name + '. Переназначить'}
className="flex h-9 shrink-0 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold transition active:scale-95"
style={{ background: p.bg, color: p.fg }}
>
<Avatar user={u} size={24} />
{u.name}
</button>
);
}
return (
<button
onClick={onTap}
aria-label="Ничья. Назначить ответственного"
className="flex h-9 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-paper-400 px-3 text-xs font-bold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-95"
>
<UserPlus size={13} />
Ничья
</button>
);
}
export function PackRow({ item, category, users, index, noteOpen, onNote, onToggle, onBadge, onEditNote }: {
item: Item; category: Category; users: User[]; index: number; noteOpen: boolean;
onNote: () => void; onToggle: () => void; onBadge: () => void; onEditNote: () => void;
}) {
const cp = palette(category.color);
return (
<div
data-flip={item.id}
style={{ animationDelay: Math.min(index * 32, 260) + 'ms' }}
className={cx(
'anim-rise rounded-2xl border p-2.5 transition-colors duration-300',
item.packed ? 'is-packed border-transparent bg-paper-100/70' : 'border-paper-200 bg-surface shadow-card'
)}
>
<div className="flex items-center gap-3">
<button
onClick={onToggle}
aria-pressed={item.packed}
aria-label={'Взяли: ' + item.name}
className={cx(
'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 transition-all duration-200 active:scale-90',
item.packed
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/30'
: 'border-paper-300 bg-surface text-transparent hover:border-pine-400'
)}
>
<Check size={22} strokeWidth={3} className={item.packed ? 'anim-pop' : ''} />
</button>
<div className="min-w-0 flex-1">
<p className={cx('truncate text-[15px] font-semibold leading-tight transition-colors', item.packed ? 'text-pine-400' : 'text-pine-950')}>
<span className="strike">{item.name}</span>
</p>
{/* 1.0.6: номер вещи виден и на «Сборах» — рядом с категорией и местом хранения. */}
<div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-medium text-mute-2">
{item.code && <span className="font-mono text-mute-1">#{item.code}</span>}
<Icon name={category.icon} size={12} style={{ color: cp.dot }} />
<span>{category.name}</span>
<span className="text-paper-400">•</span>
<LocationChip location={item.location} />
<TripsBadge count={item.tripsCount ?? 0} />
{item.note && <NoteChip open={noteOpen} onClick={onNote} />}
</div>
</div>
<AssigneeBadge item={item} users={users} onTap={onBadge} />
</div>
{noteOpen && item.note && <NotePanel text={item.note} onEdit={onEditNote} />}
</div>
);
}
export function CatalogRow({ item, category, index, noteOpen, onNote, onEdit, onToggleTake, selectMode, selected, onSelect }: {
item: Item; category: Category; index: number; noteOpen: boolean; onNote: () => void;
onEdit: () => void; onToggleTake: () => void; selectMode: boolean; selected: boolean; onSelect: () => void;
}) {
const cp = palette(category.color);
return (
<div
style={{ animationDelay: Math.min(index * 26, 220) + 'ms' }}
className={cx(
'anim-rise rounded-2xl border p-2.5 transition-colors',
selected ? 'border-pine-500 bg-pine-50' : item.toTake ? 'border-paper-200 bg-surface shadow-card' : 'border-transparent bg-paper-100/60'
)}
>
<div className="flex items-center gap-2.5">
{selectMode ? (
<button
onClick={onSelect}
aria-pressed={selected}
aria-label={'Выбрать ' + item.name}
className={cx(
'grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 transition active:scale-90',
selected ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 bg-surface text-transparent'
)}
>
<Check size={18} strokeWidth={3} />
</button>
) : (
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={category.icon} size={19} />
</span>
)}
<div className="min-w-0 flex-1">
<button onClick={selectMode ? onSelect : onEdit} className="block w-full text-left" aria-label={'Открыть ' + item.name}>
<p className={cx('truncate text-[15px] font-semibold leading-tight', item.toTake ? 'text-pine-950' : 'text-mute-2')}>{item.name}</p>
</button>
<div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-mute-2">
{item.code && <span className="text-[11px] font-mono text-mute-1">#{item.code}</span>}
<LocationChip location={item.location} />
<TripsBadge count={item.tripsCount ?? 0} />
{item.note && <NoteChip open={noteOpen} onClick={onNote} />}
</div>
</div>
{!selectMode && (
<>
<button onClick={onEdit} aria-label={'Редактировать ' + item.name} className="grid h-9 w-8 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100 hover:text-pine-500 active:scale-90">
<Pencil size={15} />
</button>
<div className="flex shrink-0 flex-col items-center">
<Switch checked={item.toTake} onChange={onToggleTake} label={'Взять в поездку: ' + item.name} />
<span className={cx('-mt-1 text-[9px] font-bold uppercase tracking-wide', item.toTake ? 'text-pine-500' : 'text-mute-1')}>
{item.toTake ? 'в поездке' : 'взять'}
</span>
</div>
</>
)}
{selectMode && <ChevronRight size={16} className="shrink-0 text-mute-1" />}
</div>
{noteOpen && item.note && <NotePanel text={item.note} onEdit={onEdit} />}
</div>
);
}
`);

/* ═══════════════ src/components/TripWeather.tsx (градиент + диапазон + предупреждения по часам) ═══════════════ */
write('src/components/TripWeather.tsx', `
import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Droplet, MapPin, Pencil, RefreshCw } from 'lucide-react';
import { useApp } from '../store';
import { MAX_FORECAST_CARDS, geocode, placeLabel, weatherLook } from '../api/weather';
import type { GeoPlace, TripConfig } from '../types';
import { Avatar, Icon, Spinner } from './ui';
import { CompassRoseIcon } from './FishingIcons';
import { cx, dayLabel, daySpan, fmtRange, fmtTemp, plural, weekday } from '../utils/format';
const TONE_COLOR: Record<string, string> = {
sun: '#FFC24D', cloud: '#CBD5E1', rain: '#7DD3FC', snow: '#BAE6FD', storm: '#F9A8D4', fog: '#D6D3D1', gust: '#E2E8F0'
};
const SNOW_CODE = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
export function TripWeather({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();
const [edit, setEdit] = useState(false);
const [alertsOpen, setAlertsOpen] = useState(false);
/* draft === null → показываем сохранённое trip.destination; иначе пользователь редактирует. */
const [draft, setDraft] = useState<string | null>(null);
const [results, setResults] = useState<GeoPlace[]>([]);
const [searching, setSearching] = useState(false);
const [searchError, setSearchError] = useState<string | null>(null);
const abortRef = useRef<AbortController | null>(null);
const lastQuery = useRef('');
const commitLock = useRef(false);
const taken = items.filter((i) => i.toTake);
const days = daySpan(trip.dateFrom, trip.dateTo);
const alerts = weather.alerts ?? [];
const shownAlerts = alertsOpen ? alerts : alerts.slice(0, 3);
const wetDays = weather.days.filter((d) => d.precip >= 50 || (d.precipMm ?? 0) >= 0.5).length;
const minNight = weather.days.length ? Math.min(...weather.days.map((d) => d.night)) : 0;
const maxDay = weather.days.length ? Math.max(...weather.days.map((d) => d.day)) : 0;
const climateOnly = weather.days.length > 0 && weather.days.every((d) => d.source === 'climate');
const extra = Math.max(0, days - MAX_FORECAST_CARDS);
const unassigned = taken.filter((i) => !i.assignedTo).length;
const value = draft ?? trip.destination;
/* Debounce 400 мс: геокодинг Open-Meteo (count=5) по введённому названию. */
useEffect(() => {
const q = (draft ?? '').trim();
if (draft === null || q.length < 2) { setResults([]); setSearchError(null); return; }
const t = window.setTimeout(async () => {
abortRef.current?.abort();
const ctrl = new AbortController();
abortRef.current = ctrl;
setSearching(true);
setSearchError(null);
try {
const found = await geocode(q, ctrl.signal);
if (ctrl.signal.aborted) return;
lastQuery.current = q;
setResults(found);
} catch {
if (!ctrl.signal.aborted) setSearchError('Геокодинг недоступен — название можно сохранить вручную.');
} finally {
if (!ctrl.signal.aborted) setSearching(false);
}
}, 400);
return () => window.clearTimeout(t);
}, [draft]);
/* Единая точка сохранения: база + мгновенная отправка в GitHub + прогноз для новых координат. */
const commit = (patch: Partial<TripConfig>) => {
abortRef.current?.abort();
setDraft(null);
setResults([]);
setSearchError(null);
setSearching(false);
setTripConfig(patch);
refreshWeather({ ...trip, ...patch });
};
const commitPlace = (r: GeoPlace) => {
commit({ destination: placeLabel(r), lat: r.latitude, lon: r.longitude });
};
/* Enter / blur без клика по подсказке: берём первый результат геокодинга. */
const commitTyped = async () => {
if (draft === null || commitLock.current) return;
const q = draft.trim();
if (!q) { commit({ destination: '', lat: null, lon: null }); return; }
if (q === trip.destination) { setDraft(null); setResults([]); return; }
commitLock.current = true;
try {
let found = lastQuery.current === q ? results : [];
if (!found.length) {
setSearching(true);
try { found = await geocode(q); } catch { found = []; }
setSearching(false);
}
const firstResult = found[0];
if (firstResult) commitPlace(firstResult);
else commit({ destination: q, lat: null, lon: null });
} finally {
commitLock.current = false;
}
};
const hints: { icon: string; text: string; q: string }[] = [];
if (weather.days.length) {
if (minNight <= -5) hints.push({ icon: 'snow', text: 'Ночью до ' + fmtTemp(minNight) + ' — тёплые спальники', q: 'спальник' });
if (alerts.some((a) => a.kinds.includes('storm'))) hints.push({ icon: 'storm', text: 'Гроза по часам — крепите тент', q: 'тент' });
else if (wetDays > 0 || alerts.some((a) => a.kinds.includes('rain') || a.kinds.includes('snow'))) {
hints.push({ icon: 'rain', text: 'Осадки по часам — тент и дождевики', q: 'тент' });
}
if (alerts.some((a) => a.kinds.includes('gust'))) hints.push({ icon: 'cloud', text: 'Шквал — проверьте растяжки', q: 'колышки' });
if (maxDay >= 20) hints.push({ icon: 'sun', text: 'Днём до ' + fmtTemp(maxDay) + ' — вода и SPF', q: 'вода' });
}
return (
<div className="px-4 pt-3">
{/* 1.0.6: фон карточки задан инлайновым стилем (без hero-bg/topo) — тёмно-зелёный градиент
   и белый текст гарантированно и в светлой, и в тёмной теме. */}
<div
className="grain relative overflow-hidden rounded-3xl border border-emerald-900/30 p-4 shadow-md"
style={{ background: 'linear-gradient(135deg, #1b4332 0%, #0f291e 100%)', color: '#ffffff' }}
>
<div className="glow-a pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full blur-2xl" />
<div className="glow-b pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full blur-2xl" />
<CompassRoseIcon size={110} className="pointer-events-none absolute -bottom-6 -right-3 text-white/10" />
<div className="relative">
<div className="flex items-start justify-between gap-2">
<div className="min-w-0">
<p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
<Icon name="cloudSun" size={13} />
Поездка и погода
</p>
<h1 className="mt-1 font-display text-lg font-bold leading-tight">{trip.destination || 'Куда дальше?'}</h1>
</div>
{/* Диапазон температур за все дни поездки, а не только за первый день. */}
{weather.days.length > 0 && !weather.loading && (
<span className="max-w-[152px] shrink-0 rounded-2xl bg-white/15 px-2.5 py-1.5 text-right text-[11px] font-bold leading-tight">
днём до {fmtTemp(maxDay)} · ночью до {fmtTemp(minNight)}
</span>
)}
</div>
<p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-white/85">
<Calendar size={13} />
{fmtRange(trip.dateFrom, trip.dateTo)}
<span className="text-white/45">•</span>
{days} {plural(days, 'день', 'дня', 'дней')}
{weather.fromCache && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/80">офлайн-кэш</span>}
{climateOnly && <span className="rounded-full bg-trail-500/25 px-2 py-0.5 text-[10px] font-bold text-trail-300">вероятно</span>}
</p>
{/* Конкретные предупреждения по часам вместо абстрактных «осадки 1 дн.». */}
{alerts.length > 0 && (
<div className="mt-2 rounded-xl border border-white/20 bg-white/10 p-2">
<p className="flex items-center gap-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-white/75">
<Icon name={alerts[0].icon} size={12} style={{ color: TONE_COLOR[alerts[0].tone] }} />
Непогода по часам · {alerts.length} {plural(alerts.length, 'интервал', 'интервала', 'интервалов')}
</p>
<div className="mt-1.5 space-y-1">
{shownAlerts.map((a) => (
<div key={a.id} className="flex items-start gap-1.5 rounded-lg bg-black/25 px-2 py-1.5 text-[11px] font-semibold leading-snug text-white">
<Icon name={a.icon} size={12} style={{ color: TONE_COLOR[a.tone] }} className="mt-0.5 shrink-0" />
<span className="min-w-0 flex-1">{dayLabel(a.date)}, {a.from}–{a.to} — {a.label}</span>
</div>
))}
</div>
{alerts.length > 3 && (
<button
onClick={() => setAlertsOpen((v) => !v)}
aria-expanded={alertsOpen}
className="mt-1.5 flex h-7 w-full items-center justify-center gap-1 rounded-lg bg-white/10 text-[11px] font-bold text-white/90 transition hover:bg-white/20 active:scale-[.98]"
>
{alertsOpen ? 'Свернуть' : 'Показать все ' + alerts.length}
<ChevronDown size={12} className={cx('transition-transform duration-300', alertsOpen && 'rotate-180')} />
</button>
)}
</div>
)}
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
const mm = d.precipMm ?? 0;
/* Только фактические осадки/гроза: вероятность >= 50 % или осадки >= 0.5 мм. */
const wet = mm >= 0.5 || d.precip >= 50 || d.code >= 95;
const wetIcon = d.code >= 95 ? 'storm' : SNOW_CODE(d.code) ? 'snow' : 'rain';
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
{wet && (
<span className="mt-1 flex items-center gap-0.5 text-[9px] font-bold text-sky-200">
<Icon name={wetIcon} size={9} />
{mm >= 0.1 ? (Math.round(mm * 10) / 10) + ' мм' : 'осадки'}
</span>
)}
{d.source === 'climate' && <span className="mt-0.5 text-[8px] font-bold uppercase text-white/45">вероятно</span>}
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
value={value}
onChange={(e) => setDraft(e.target.value)}
onKeyDown={(e) => {
if (e.key === 'Enter') {
e.preventDefault();
if (results.length > 0) commitPlace(results[0]);
else void commitTyped();
} else if (e.key === 'Escape') {
setDraft(null);
setResults([]);
setSearchError(null);
}
}}
onBlur={() => void commitTyped()}
placeholder="Сочи, Карелия, Волга…"
aria-label="Куда едем — город или регион"
autoComplete="off"
enterKeyHint="search"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-9 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
/>
{searching && <Spinner size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70" />}
</div>
{searchError && <p className="mt-1 text-[10px] font-semibold text-trail-300">{searchError}</p>}
{draft !== null && results.length > 0 && (
<div className="nice-scroll mt-1.5 max-h-44 space-y-1 overflow-y-auto">
{results.map((r) => (
<button
key={r.id}
onMouseDown={(e) => e.preventDefault()}
onClick={() => commitPlace(r)}
className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white transition hover:bg-white/20"
>
<MapPin size={13} className="shrink-0 text-trail-300" />
<span className="min-w-0 flex-1 truncate">{placeLabel(r)}</span>
<span className="shrink-0 text-[10px] text-white/60">{r.latitude.toFixed(1)}, {r.longitude.toFixed(1)}</span>
</button>
))}
</div>
)}
<p className="mt-1 text-[10px] leading-snug text-white/60">
Выберите город из списка — координаты и прогноз подтянутся сразу. Или просто нажмите Enter: возьмём первый найденный вариант.
</p>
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
{hints.slice(0, 3).map((h) => (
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
onClick={() => refreshWeather()}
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
`);

/* ═══════════════ src/screens/CatalogScreen.tsx («По месту хранения») ═══════════════ */
write('src/screens/CatalogScreen.tsx', `
import { useMemo, useState } from 'react';
import {
ArrowDownUp, Bookmark, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,
ListChecks, Plus, Search, Trash2, X
} from 'lucide-react';
import { useApp } from '../store';
import type { CatalogSort, Category } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Btn, Chip, EmptyState, Icon, IconBtn, Select, Sheet } from '../components/ui';
import { CatalogRow } from '../components/ItemRow';
import { cx, things } from '../utils/format';
export function CatalogScreen({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
const { items, categories, locations, views, saveView, deleteView, setTake, openSheet, bulkTake, bulkDelete } = useApp();
const [category, setCategory] = useState('all');
const [location, setLocation] = useState('all');
const [sort, setSort] = useState<CatalogSort>('category');
const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const [selectMode, setSelectMode] = useState(false);
const [selected, setSelected] = useState<string[]>([]);
const [saveOpen, setSaveOpen] = useState(false);
const [viewName, setViewName] = useState('');
const filtered = useMemo(() => {
const q = query.trim().toLowerCase();
return items.filter((i) => {
const okQ = !q || (i.name + ' ' + i.note + ' ' + i.location + ' ' + (i.code ?? '')).toLowerCase().includes(q);
const okC = category === 'all' || i.category === category;
const okL = location === 'all' || i.location === location;
return okQ && okC && okL;
});
}, [items, query, category, location]);
const sorted = useMemo(() => {
const catIndex = (id: string) => {
const i = categories.findIndex((c) => c.id === id);
return i < 0 ? 999 : i;
};
const list = [...filtered];
if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
else if (sort === 'take') list.sort((a, b) => Number(b.toTake) - Number(a.toTake) || a.name.localeCompare(b.name, 'ru'));
else if (sort === 'location') list.sort((a, b) => a.location.localeCompare(b.location, 'ru') || a.name.localeCompare(b.name, 'ru'));
else if (sort === 'popular') list.sort((a, b) => (b.tripsCount ?? 0) - (a.tripsCount ?? 0) || a.name.localeCompare(b.name, 'ru'));
else list.sort((a, b) => catIndex(a.category) - catIndex(b.category) || a.name.localeCompare(b.name, 'ru'));
return list;
}, [filtered, sort, categories]);
const groups = useMemo(() => {
if (sort !== 'category') {
const all: Category & { list: typeof sorted } = { id: '__all', name: 'Результаты', icon: 'tag', color: 'cyan', list: sorted };
return [all];
}
return categories
.map((c) => ({ ...c, list: sorted.filter((i) => i.category === c.id) }))
.filter((g) => g.list.length > 0);
}, [sorted, sort, categories]);
const allCollapsed = groups.length > 0 && groups.every((g) => collapsed[g.id]);
const filtersActive = Boolean(query.trim()) || category !== 'all' || location !== 'all' || sort !== 'category';
const takenCount = items.filter((i) => i.toTake).length;
const toggleGroup = (id: string) => setCollapsed((m) => ({ ...m, [id]: !m[id] }));
const toggleAll = () => setCollapsed(allCollapsed ? {} : Object.fromEntries(groups.map((g) => [g.id, true])));
const toggleSelect = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const exitSelect = () => { setSelectMode(false); setSelected([]); };
const resetFilters = () => { setQuery(''); setCategory('all'); setLocation('all'); setSort('category'); setCollapsed({}); };
const applyView = (id: string) => {
const v = views.find((x) => x.id === id);
if (!v) return;
setQuery(v.query);
setCategory(v.category);
setLocation(v.location);
setSort(v.sort);
setCollapsed({});
};
return (
<>
<div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
<div className="min-w-0">
<h1 className="font-display text-lg font-bold text-pine-950">База вещей</h1>
<p className="mt-0.5 text-xs font-semibold text-mute-2">
{things(items.length)} · категорий: {categories.length} · в поездку: {takenCount}
</p>
</div>
<div className="flex shrink-0 items-center gap-1">
<IconBtn icon={ListChecks} label={selectMode ? 'Выйти из выбора' : 'Выбрать несколько'} active={selectMode}
onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} />
{groups.length > 1 && (
<IconBtn icon={allCollapsed ? ChevronsUpDown : ChevronsDownUp} label={allCollapsed ? 'Развернуть все' : 'Свернуть все'} onClick={toggleAll} />
)}
</div>
</div>
<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-1 backdrop-blur">
{/* Поиск — отдельная строка на всю ширину (фикс Firefox). */}
<div className="relative w-full min-w-0">
<Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
<input
value={query}
onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim()) setCollapsed({}); }}
placeholder="Поиск по базе, номеру и заметкам…"
aria-label="Поиск по базе"
className="h-11 w-full rounded-xl border-2 border-paper-200 bg-surface pl-9 pr-9 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500"
/>
{query && (
<button onClick={() => setQuery('')} aria-label="Очистить поиск" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-mute-1 hover:text-pine-500">
<X size={16} />
</button>
)}
</div>
{/* Сортировка — компактный ряд ниже: иконка + select (min-w-0, своя стрелка) + счётчик. */}
<div className="mt-2 flex min-w-0 items-center gap-2" title="Сортировка списка">
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-paper-200 bg-surface text-mute-2" aria-hidden="true">
<ArrowDownUp size={15} />
</span>
<div className="relative min-w-0 flex-1">
<Select value={sort} onChange={(e) => setSort(e.target.value as CatalogSort)} aria-label="Сортировка" className="w-full min-w-0 max-w-full pr-9">
<option value="category">По категориям</option>
<option value="name">По названию</option>
<option value="take">Сначала в поездке</option>
<option value="location">По месту хранения</option>
<option value="popular">По популярности</option>
</Select>
<ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mute-1" />
</div>
<span className="shrink-0 rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-mute-2" aria-label="Найдено вещей">
{sorted.length}
</span>
</div>
<div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
<Chip active={category === 'all'} onClick={() => setCategory('all')} count={items.length} icon="tag">Все</Chip>
{categories.map((c) => (
<Chip key={c.id} active={category === c.id} icon={c.icon} count={items.filter((i) => i.category === c.id).length}
onClick={() => { setCategory(c.id); setCollapsed((m) => ({ ...m, [c.id]: false })); }}>
{c.name}
</Chip>
))}
</div>
<div className="no-scrollbar -mx-4 mt-1.5 flex gap-1.5 overflow-x-auto px-4">
<Chip active={location === 'all'} onClick={() => setLocation('all')} icon="pin">Везде</Chip>
{locations.map((l) => (
<Chip key={l} active={location === l} icon={LOCATION_ICONS[l] ?? 'pin'} count={items.filter((i) => i.location === l).length} onClick={() => setLocation(l)}>
{l}
</Chip>
))}
</div>
{(views.length > 0 || filtersActive) && (
<div className="no-scrollbar -mx-4 mt-1.5 flex items-center gap-1.5 overflow-x-auto px-4">
<Bookmark size={13} className="shrink-0 text-mute-1" />
{views.map((v) => (
<span key={v.id} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-pine-200 bg-pine-50 pl-2.5 pr-1 text-[11px] font-bold text-pine-800">
<button onClick={() => applyView(v.id)}>{v.name}</button>
<button onClick={() => deleteView(v.id)} aria-label={'Удалить вид ' + v.name} className="grid h-6 w-6 place-items-center rounded-full text-pine-500 hover:bg-pine-100">
<X size={11} />
</button>
</span>
))}
{filtersActive && (
<button onClick={() => { setViewName(''); setSaveOpen(true); }} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-pine-300 px-2.5 text-[11px] font-bold text-pine-500">
<Plus size={12} />Сохранить вид
</button>
)}
{filtersActive && (
<button onClick={resetFilters} className="h-8 shrink-0 rounded-full px-2 text-[11px] font-bold text-mute-2 underline underline-offset-2">Сбросить</button>
)}
</div>
)}
</div>
{/* pb-24: запас снизу, чтобы плавающая кнопка «+» не перекрывала подсказку. */}
<div className="space-y-3 px-4 pb-24 pt-3">
{selectMode && (
<div className="anim-rise flex items-center gap-2 rounded-xl border-2 border-pine-300 bg-pine-50 px-3 py-2">
<CheckCheck size={15} className="shrink-0 text-pine-500" />
<p className="min-w-0 flex-1 text-[12px] font-bold text-pine-800">Выбрано: {selected.length}</p>
<button onClick={() => setSelected(sorted.map((i) => i.id))} className="text-[11px] font-bold text-pine-500 underline underline-offset-2">Все</button>
<button onClick={exitSelect} className="text-[11px] font-bold text-mute-2 underline underline-offset-2">Готово</button>
</div>
)}
{sorted.length === 0 && (
<EmptyState
icon={Search}
title={query.trim() ? 'Не нашлось «' + query.trim() + '»' : 'Здесь пока пусто'}
text="Измените фильтры или добавьте вещь — она сразу появится в базе и будет доступна для сборов."
action={query.trim() ? 'Добавить «' + query.trim() + '»' : 'Добавить вещь'}
onAction={() => openSheet({ type: 'item', presetName: query.trim(), presetCategory: category !== 'all' ? category : undefined })}
action2={filtersActive ? 'Сбросить фильтры' : undefined}
onAction2={filtersActive ? resetFilters : undefined}
/>
)}
{groups.map((g) => {
const isCollapsed = Boolean(collapsed[g.id]);
const p = palette(g.color);
const inTrip = g.list.filter((i) => i.toTake).length;
return (
<section key={g.id} aria-label={g.name}>
<h2>
<button
onClick={() => toggleGroup(g.id)}
aria-expanded={!isCollapsed}
className={cx('flex w-full items-center gap-2 rounded-xl border-2 px-1.5 py-1.5 text-left transition active:scale-[.99]',
isCollapsed ? 'border-paper-200 bg-surface/70 hover:border-pine-300' : 'border-transparent hover:bg-paper-100/70')}
>
<span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
<Icon name={g.icon} size={15} />
</span>
<span className="min-w-0 flex-1">
<span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
<span className="text-[13px] font-bold text-pine-900">{g.name}</span>
<span className="text-[11px] font-semibold text-mute-1">{inTrip}/{g.list.length} в поездке</span>
</span>
{isCollapsed && <span className="mt-0.5 block truncate text-[11px] font-medium text-mute-2">{g.list.map((i) => i.name).join(' · ')}</span>}
</span>
<span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 transition-colors',
isCollapsed ? 'border-pine-200 bg-pine-100 text-pine-500' : 'border-paper-200 bg-surface text-mute-2')}>
<ChevronDown size={16} className={cx('transition-transform duration-300', !isCollapsed && 'rotate-180')} />
</span>
</button>
</h2>
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', isCollapsed ? 'invisible opacity-0' : 'visible opacity-100')}>
<div className="space-y-2 pb-0.5 pt-1.5">
{g.list.map((item, i) => (
<CatalogRow
key={item.id}
item={item}
category={categories.find((c) => c.id === item.category) ?? categories[0]}
index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onEdit={() => openSheet({ type: 'item', id: item.id })}
onToggleTake={() => setTake(item.id, !item.toTake)}
selectMode={selectMode}
selected={selected.includes(item.id)}
onSelect={() => toggleSelect(item.id)}
/>
))}
</div>
</div>
</div>
</section>
);
})}
{sorted.length > 0 && (
<p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-semibold text-mute-1">
<Plus size={12} />Новые вещи добавляются кнопкой «+» внизу
</p>
)}
</div>
{selectMode && selected.length > 0 && (
<div className="absolute left-3 right-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-paper-200 bg-surface p-2 shadow-2xl" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
<span className="px-1 text-[12px] font-bold text-pine-800">{things(selected.length)}</span>
<Btn size="sm" onClick={() => { bulkTake(selected, true); exitSelect(); }}>В поездку</Btn>
<Btn size="sm" variant="soft" onClick={() => { bulkTake(selected, false); exitSelect(); }}>Убрать</Btn>
<Btn size="sm" variant="soft" icon={Layers} onClick={() => openSheet({ type: 'bulk-category', ids: selected })}>Категория</Btn>
<Btn size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить вещи?',
text: 'Будет удалено ' + things(selected.length) + '. Действие можно отменить в уведомлении.',
confirmLabel: 'Удалить',
danger: true,
onConfirm: () => { bulkDelete(selected); exitSelect(); }
})}>
Удалить
</Btn>
</div>
)}
{!selectMode && (
<button
onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}
aria-label="Добавить вещь"
title="Добавить вещь"
className="absolute right-4 z-30 grid h-13 w-13 place-items-center rounded-full bg-pine-700 text-white shadow-xl shadow-black/40 transition hover:bg-pine-600 active:scale-95"
style={{ bottom: 'calc(92px + env(safe-area-inset-bottom))' }}
>
<Plus size={24} strokeWidth={2.5} />
</button>
)}
<Sheet open={saveOpen} onClose={() => setSaveOpen(false)} title="Сохранить вид">
<div className="space-y-3">
<p className="text-xs leading-relaxed text-mute-2">
Сохраним поиск «{query.trim() || '—'}», категорию «{categories.find((c) => c.id === category)?.name ?? 'Все'}»,
место «{location === 'all' ? 'Везде' : location}» и сортировку.
</p>
<input
autoFocus
value={viewName}
onChange={(e) => setViewName(e.target.value)}
placeholder="Например: Гараж · не в поездке"
className="h-12 w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 outline-none focus:border-pine-500"
/>
<Btn block disabled={!viewName.trim()} onClick={() => { saveView({ name: viewName.trim(), query, category, location, sort }); setSaveOpen(false); }}>
Сохранить вид
</Btn>
</div>
</Sheet>
</>
);
}
`);

/* ═══════════════ src/screens/SettingsScreen.tsx (пригласить участника + спойлер + 1.0.6) ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import {
Archive, ChevronDown, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
QrCode, Sun, Tag, Trash2, Upload, Users, Warehouse
} from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';
export function SettingsScreen() {
const {
items, categories, users, me, trips, locations, theme, setTheme,
gh, sync, pending, online, openSheet, setMe, deleteUser, reorderCategories,
exportCsv, importCsv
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
{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить участника (Ссылка и QR)
</Btn>
)}
</section>
<section className="space-y-2">
<SectionTitle icon={Users}>Кто сейчас собирается</SectionTitle>
{users.length === 0 && (
<p className="rounded-xl bg-paper-100 p-3 text-xs leading-relaxed text-mute-2">
Пока никого нет. Создайте первый профиль — имя и цвет появятся на галочках «Взяли» и в фильтре «Мои».
</p>
)}
{users.map((u) => {
const on = me?.id === u.id;
const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
return (
<div key={u.id}
className={cx('flex items-center gap-1 rounded-2xl border-2 p-2.5 transition',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface')}>
<button onClick={() => setMe(u.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left transition active:scale-[.98]">
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>✓</span>
</button>
<IconBtn icon={Trash2} label={'Удалить участника ' + u.name} tone="danger"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить участника?',
text: 'Профиль «' + u.name + '» будет удалён. Назначенные ему вещи станут ничьими, а отметки «Взяли» с его именем снимутся. Каталог вещей не изменится.',
confirmLabel: 'Удалить участника',
danger: true,
onConfirm: () => deleteUser(u.id)
})} />
</div>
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
При импорте CSV неизвестные категории создаются автоматически — иконки вы назначаете сами.
</p>
</section>
<section className="space-y-2">
<SectionTitle icon={Warehouse}>Места хранения</SectionTitle>
<div className="space-y-2">
{locations.map((l) => {
const count = items.filter((i) => i.location === l).length;
return (
<div key={l} className="flex items-center gap-2 rounded-2xl border border-paper-200 bg-surface p-2.5 shadow-card">
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-100 text-pine-500">
<Icon name={LOCATION_ICONS[l] ?? 'pin'} size={19} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[14px] font-bold text-pine-950">{l}</p>
<p className="text-[11px] font-semibold text-mute-2">{things(count)} в базе</p>
</div>
<IconBtn icon={Pencil} label={'Переименовать ' + l} onClick={() => openSheet({ type: 'location', name: l })} />
<IconBtn icon={Trash2} label={'Удалить ' + l} tone="danger" onClick={() => openSheet({ type: 'location-delete', name: l })} />
</div>
);
})}
</div>
<Btn block variant="outline" onClick={() => openSheet({ type: 'location' })}>Добавить место</Btn>
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Новое место можно ввести и прямо в карточке вещи. Переименование обновляет место у всех его вещей,
а удаление переносит вещи в другое место (или «Дом») — ничего не теряется.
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
<code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">ID;Название;Категория;Место хранения;Количество;Поездок;Комментарий</code>
<p className="mt-1.5 leading-relaxed">
ID — цифровой номер вещи: первые 3 цифры зависят только от названия, последние 2 — порядок среди одноимённых.
Поэтому при сортировке по ID одинаковые вещи всегда стоят рядом, даже если у них разные места хранения.
Переносы строк и «;» внутри комментария экранируются кавычками. Старые файлы без ID тоже читаются.
</p>
</details>
</div>
</section>
{/* 1.0.6: длинный блок «Как это устроено» — сворачиваемый спойлер, закрыт по умолчанию. */}
<section>
<details className="group rounded-2xl border border-paper-200 bg-surface shadow-card">
<summary className="flex cursor-pointer select-none items-center gap-1.5 px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<Palette size={13} />
Как это устроено
<ChevronDown size={15} className="ml-auto text-mute-1 transition-transform duration-300 group-open:rotate-180" />
</summary>
<div className="border-t border-paper-200 p-3.5 text-xs leading-relaxed text-mute-3">
<ul className="space-y-2">
{[
'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
'Номер вещи (#13449) зависит только от названия: одинаковые вещи получают соседние номера и стоят рядом в CSV.',
'Счётчик поездок растёт при завершении поездки; сортировка «По популярности» показывает самые ходовые вещи.',
'Автоотправка изменений — 1.5 секунды. «Обновить» работает в два шага: выгрузка очереди в events/, затем скачивание всех событий семьи.',
'Защита от кэша GitHub CDN: локальные события последних 90 секунд всегда подмешиваются к серверным — галочки не «прыгают» назад.',
'Погода: почасовые интервалы дождя, снега, грозы и шквала (от 15 м/с) вместо абстрактных процентов.',
'«Пригласить участника»: ссылка и QR подключают другой телефон к репозиторию за один тап.',
'«Куда едем»: одно поле — город из подсказки или Enter, координаты и прогноз сохраняются сразу в базу и GitHub.',
'Хештеги категорий и мест хранения: «#Гараж» показывает, что забрать именно оттуда, «Взять все» закрывает локацию одним тапом.',
'Собранное вычёркивается и плавно уходит вниз — наверху только оставшаяся работа.',
'IndexedDB хранит каталог, историю, прогноз и очередь событий — приложение полностью работает без интернета.',
'Каждое разрушающее действие можно отменить в уведомлении.'
].map((t) => (
<li key={t} className="flex items-start gap-2">
<span className="mt-0.5 shrink-0 font-bold text-ok-mid">✓</span>
{t}
</li>
))}
</ul>
</div>
</details>
</section>
<p className="flex items-center justify-center gap-1.5 pb-2 pt-1 text-[11px] font-semibold text-mute-1">
В дорогу · PWA 1.0.6 · офлайн-первый семейный чек-лист
</p>
</div>
);
}
`);

/* ═══════════════ PNG-иконки: если их нет — перегенерируем имеющимся генератором (node:zlib) ═══════════════ */
const pngList = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'maskable-512x512.png'];
const missingPng = pngList.filter((f) => !fs.existsSync(path.join(ROOT, 'public', f)));
const genPath = path.join(ROOT, 'scripts', 'generate-icons.mjs');
if (missingPng.length && fs.existsSync(genPath)) {
  console.log('\nНет PNG-иконок (' + missingPng.join(', ') + ') — генерируем через node:zlib:');
  try {
    await import(pathToFileURL(genPath).href);
  } catch (e) {
    console.warn('⚠ Генератор иконок не отработал: ' + (e && e.message ? e.message : e));
    console.warn('  Запустите вручную: npm run icons');
  }
}

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const checks = [
  ['TripWeather: инлайновый градиент, без hero-bg/topo',
    () => read('src/components/TripWeather.tsx').includes("linear-gradient(135deg, #1b4332 0%, #0f291e 100%)") &&
          !/className="[^"]*\b(hero-bg|topo)\b/.test(read('src/components/TripWeather.tsx'))],
  ['TripWeather: диапазон «днём до … · ночью до …»',
    () => read('src/components/TripWeather.tsx').includes('днём до {fmtTemp(maxDay)} · ночью до {fmtTemp(minNight)}')],
  ['TripWeather: бейдж «вероятно» вместо «климат-оценка»',
    () => read('src/components/TripWeather.tsx').includes('вероятно') &&
          !read('src/components/TripWeather.tsx').includes('климат-оценка')],
  ['TripWeather: плашка предупреждений по часам (до 3 + раскрыть)',
    () => read('src/components/TripWeather.tsx').includes('alerts.slice(0, 3)') &&
          read('src/components/TripWeather.tsx').includes('Непогода по часам')],
  ['weather.ts: hourly-параметры и пороги 15 м/с / 0.5 мм / 50 %',
    () => read('src/api/weather.ts').includes('&hourly=weather_code,precipitation_probability,precipitation,wind_gusts_10m') &&
          read('src/api/weather.ts').includes('GUST_ALERT_MS = 15') &&
          read('src/api/weather.ts').includes('RAIN_ALERT_MM = 0.5')],
  ['types: WeatherAlert + alerts в WeatherBundle',
    () => read('src/types.ts').includes('export interface WeatherAlert') &&
          read('src/types.ts').includes('alerts: WeatherAlert[]')],
  ['events: ID по названию (codePrefix + nextItemCode)',
    () => read('src/utils/events.ts').includes('export function codePrefix') &&
          read('src/utils/events.ts').includes('export function nextItemCode') &&
          read('src/utils/events.ts').includes('100 + (h % 900)')],
  ['store: номер новой вещи через nextItemCode(name, items)',
    () => read('src/store.tsx').includes('nextItemCode(data.name, derived.items)')],
  ['ItemRow: номер #code на «Сборах» (PackRow) и в каталоге',
    () => read('src/components/ItemRow.tsx').includes('#{item.code}')],
  ['FishingIcons: WarehouseBoxesIcon + size?: string | number + Number(size)',
    () => read('src/components/FishingIcons.tsx').includes('export function WarehouseBoxesIcon') &&
          read('src/components/FishingIcons.tsx').includes('size?: string | number') &&
          read('src/components/FishingIcons.tsx').includes('Number(size)')],
  ['Chrome: вкладка Каталог с иконкой «Склад»',
    () => read('src/components/Chrome.tsx').includes("{ id: 'catalog', label: 'Каталог', icon: WarehouseBoxesIcon }")],
  ['CatalogScreen: пункт «По месту хранения»',
    () => read('src/screens/CatalogScreen.tsx').includes('<option value="location">По месту хранения</option>')],
  ['Settings: «Пригласить участника», спойлер, подвал 1.0.6',
    () => read('src/screens/SettingsScreen.tsx').includes('Пригласить участника (Ссылка и QR)') &&
          read('src/screens/SettingsScreen.tsx').includes('<details className="group rounded-2xl') &&
          read('src/screens/SettingsScreen.tsx').includes('PWA 1.0.6')],
  ['package.json: версия 1.0.6',
    () => JSON.parse(read('package.json')).version === '1.0.6']
];
let failed = 0;
console.log('\nПроверки:');
for (const c of checks) {
  let ok = false;
  try { ok = c[1](); } catch { ok = false; }
  console.log((ok ? '  ✓ ' : '  ✗ ') + c[0]);
  if (!ok) failed++;
}

/* ═══════════════ финал ═══════════════ */
console.log('\n────────────────────────────────────────');
console.log('Готово: обновлено файлов — ' + count);
console.log('Версия: 1.0.6');
console.log('────────────────────────────────────────');
if (failed) {
  console.error('\n✗ Не прошло проверок: ' + failed + ' — проверьте файлы вручную.');
  process.exit(1);
}
console.log('\nДальше:');
console.log('  npm run build      # tsc --noEmit пройдёт без ошибок типов');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nЧто изменилось:');
console.log('  • Карточка погоды — инлайновый тёмно-зелёный градиент, белый текст в обеих темах.');
console.log('  • Сверху диапазон «днём до … · ночью до …», бейдж «вероятно», плашка непогоды по часам.');
console.log('  • ID вещи = хеш названия + порядок среди одноимённых: одинаковые вещи рядом в CSV.');
console.log('  • Номер #13449 виден и на «Сборах»; вкладка Каталог — иконка «Склад» (три коробки).');
console.log('  • Настройки: «Пригласить участника», блок «Как это устроено» свёрнут в спойлер.\n');