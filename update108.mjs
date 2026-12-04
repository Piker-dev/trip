#!/usr/bin/env node
/*
 * update-1.0.8.mjs — обновление PWA «В дорогу» 1.0.7 → 1.0.8.
 * Запуск:  node update-1.0.8.mjs   (в корне проекта, рядом с package.json)
 *
 * 1. iOS full-screen: viewport без зума, fixed inset-0 контейнер, инлайновые safe-area отступы.
 * 2. Кнопка сворачивания фильтров в Каталоге и на Сборах (SlidersHorizontal + индикатор).
 * 3. Универсальный пикер из 42 иконок для категорий И мест хранения, без хардкода названий.
 * 4. Умный 5-значный ID: блок категории (10–99) + пара вещи (00–99) + дубль (1–9).
 * 5. Сворачиваемые спойлеры в Настройках: категории, подкатегории, места хранения.
 * 6. Версия 1.0.8 + запись ### v1.0.8 в PROJECT_PASSPORT.md.
 *
 * Новых npm-пакетов не требуется.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const VERSION = '1.0.8';

if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
  console.error('Запустите update-1.0.8.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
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

console.log('\nВ дорогу — обновление до 1.0.8\n');

/* ═══════════════ package.json ═══════════════ */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
pkg.version = VERSION;
writeJson('package.json', pkg);

/* ═══════════════ index.html (viewport без зума, viewport-fit=cover) ═══════════════ */
write('index.html', `
<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<title>В дорогу — семейные сборы</title>
<meta name="description" content="Семейный чек-лист сборов на рыбалку и выезды на природу: каталог вещей, ответственные, архив поездок и погода на даты выезда." />
<meta name="theme-color" content="#152D20" />
<link rel="icon" href="/trip/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/trip/icon-192.png" type="image/png" sizes="192x192" />
<link rel="apple-touch-icon" href="/trip/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="В дорогу" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<script>
try {
var t = localStorage.getItem('vd:theme');
if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t;
else if (window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
} catch (e) {}
</script>
</head>
<body>
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
</body>
</html>
`);

/* ═══════════════ src/App.tsx (fixed inset-0 на мобильных — без пустой полосы снизу) ═══════════════ */
write('src/App.tsx', `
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
<div className="frame-bg topo theme-fade relative flex h-full min-h-[100dvh] items-center justify-center">
<div className="glow-a pointer-events-none fixed -left-24 top-[-10%] h-[420px] w-[420px] rounded-full blur-[110px]" aria-hidden="true" />
<div className="glow-b pointer-events-none fixed -right-24 bottom-[-10%] h-[460px] w-[460px] rounded-full blur-[120px]" aria-hidden="true" />
{/* 1.0.8: на мобильных приложение жёстко固定在 границах дисплея (fixed inset-0),
на десктопе — «телефонная рамка» с относительным позиционированием. */}
<div className="fixed inset-0 flex w-full flex-col overflow-hidden bg-paper-50 sm:relative sm:h-[calc(100dvh-2rem)] sm:max-h-[920px] sm:max-w-[430px] sm:rounded-[2.2rem] sm:border sm:border-pine-700/50 sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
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
`);

/* ═══════════════ src/theme.ts (PICKER_ICONS: 42 универсальные иконки, без хардкода мест) ═══════════════ */
write('src/theme.ts', `
import type { ColorKey, ThemeMode } from './types';
export const COLOR_KEYS: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];
export const COLOR_NAMES: Record<ColorKey, string> = {
blue: 'Синий',
pink: 'Розовый',
green: 'Зелёный',
amber: 'Янтарный',
violet: 'Фиолетовый',
cyan: 'Бирюзовый',
red: 'Красный',
lime: 'Лаймовый'
};
export const palette = (key: ColorKey) => ({
bg: 'rgb(var(--u-' + key + '-soft))',
fg: 'rgb(var(--u-' + key + '-ink))',
dot: 'rgb(var(--u-' + key + '-base))'
});
/* 1.0.8: единый универсальный пикер из 42 иконок — для категорий И мест хранения.
Никакой привязки к словам: пользователь сам выбирает иконку, она хранится в данных. */
export const PICKER_ICONS = [
'rod', 'worm', 'camp', 'tent', 'utensils', 'shirt', 'car',
'home', 'trees', 'warehouse', 'building', 'luggage', 'cart', 'bag',
'anchor', 'waves', 'battery', 'phone', 'axe', 'hammer', 'soda',
'bed', 'shield', 'briefcase', 'glasses', 'watch', 'snowflake', 'thermometer',
'package', 'box', 'fuel', 'compass', 'pin', 'key', 'pulse',
'fish', 'sailboat', 'backpack', 'zap', 'flame', 'droplet', 'tag'
];
/* Совместимость со старым именем списка иконок категорий. */
export const CATEGORY_ICONS = PICKER_ICONS;
/* Иконка места хранения по умолчанию — выбирается пользователем, не по названию. */
export const DEFAULT_LOCATION_ICON = 'pin';
export const BASE_LOCATIONS = ['Дом', 'Гараж', 'Дача'];
export const THEME_META: Record<ThemeMode, string> = { light: '#152D20', dark: '#0E1613' };
export function applyTheme(mode: ThemeMode): void {
document.documentElement.dataset.theme = mode;
const meta = document.querySelector('meta[name="theme-color"]');
if (meta) meta.setAttribute('content', THEME_META[mode]);
try {
localStorage.setItem('vd:theme', mode);
} catch {
/* приватный режим */
}
}
export function initialTheme(): ThemeMode {
return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
`);

/* ═══════════════ src/types.ts (locationIcons + событие location/icon) ═══════════════ */
write('src/types.ts', `
export type ColorKey = 'blue' | 'pink' | 'green' | 'amber' | 'violet' | 'cyan' | 'red' | 'lime';
export type ThemeMode = 'light' | 'dark';
export type Tab = 'catalog' | 'pack' | 'settings';
export interface Category { id: string; name: string; icon: string; color: ColorKey; }
export interface Item {
id: string;
/* 5-значный номер: блок категории (10–99) + пара вещи (00–99) + порядковый дубль (1–9). */
code?: string;
name: string;
category: string;
subCategory1?: string;
subCategory2?: string;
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
export interface CatalogFile {
items: Item[];
categories: Category[];
trip?: TripConfig;
locations?: string[];
locationIcons?: Record<string, string>;
}
export interface UsersFile { users: User[]; }
export interface TripItemSnapshot {
id: string;
name: string;
category: string;
subCategory1?: string;
subCategory2?: string;
location: string;
note?: string;
}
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
| { action: 'item/update'; payload: { id: string; patch: Partial<Pick<Item, 'name' | 'category' | 'subCategory1' | 'subCategory2' | 'location' | 'note' | 'quantity' | 'code' | 'tripsCount'>> } }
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
| { action: 'location/add'; payload: { name: string; icon?: string } }
| { action: 'location/rename'; payload: { from: string; to: string } }
| { action: 'location/icon'; payload: { name: string; icon: string } }
| { action: 'location/delete'; payload: { name: string; moveTo: string } }
| { action: 'subcategory/rename'; payload: { level: 1 | 2; from: string; to: string } }
| { action: 'subcategory/delete'; payload: { level: 1 | 2; name: string } }
| { action: 'trip/set'; payload: { patch: Partial<TripConfig> } }
);
export type EventAction = AppEvent['action'];
export type EventPayload<A extends EventAction> = Extract<AppEvent, { action: A }>['payload'];
export type Draft = { [A in EventAction]: { action: A; payload: EventPayload<A> } }[EventAction];
export interface BaseSnapshot { catalog: CatalogFile; users: User[]; }
export interface Derived {
items: Item[];
categories: Category[];
users: User[];
trip: TripConfig;
locations: string[];
locationIcons: Record<string, string>;
subCategories1: string[];
subCategories2: string[];
}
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
precip: number;
precipMm?: number;
gust?: number;
wind: number;
source: WeatherSource;
}
export type WeatherAlertKind = 'rain' | 'snow' | 'storm' | 'gust';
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
| { type: 'subcategory'; level: 1 | 2; name: string }
| { type: 'subcategory-delete'; level: 1 | 2; name: string }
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
sub1?: string;
sub2?: string;
}
`);

/* ═══════════════ src/utils/events.ts (иконки мест + ID с привязкой к категории) ═══════════════ */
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
const normSub = (v: unknown): string | undefined => {
const s = String(v ?? '').trim();
return s ? s : undefined;
};
const uniqSorted = (values: (string | undefined)[]): string[] =>
[...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'ru'));
const norm = (s: string): string => String(s ?? '').trim().toLowerCase();
const hashStr = (s: string): number => {
let h = 5381;
for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
return h;
};
/* 1.0.8: 5-значный ID = блок категории (10–99) + пара вещи (00–99) + дубль (1–9).
Все вещи одной категории попадают в свой блок тысяч, похожие названия — рядом. */
export function categoryBlock(categoryName: string): number {
return 10 + (hashStr(norm(categoryName)) % 90);
}
export function itemPair(itemName: string): number {
return hashStr(norm(itemName)) % 100;
}
const codeBase = (categoryName: string, itemName: string): number =>
categoryBlock(categoryName) * 1000 + itemPair(itemName) * 10;
/* Свободный код: сначала дубли 1–9 внутри своей пары, затем ближайший свободный в блоке категории. */
export function nextItemCode(itemName: string, categoryName: string, items: Item[]): string {
const used = new Set(items.map((i) => i.code).filter(validCode));
const base = codeBase(categoryName, itemName);
for (let d = 1; d <= 9; d++) {
const c = String(base + d);
if (!used.has(c)) return c;
}
const start = categoryBlock(categoryName) * 1000;
for (let off = 1; off < 1000; off++) {
const c = String(start + off);
if (!used.has(c)) return c;
}
for (let n = 10001; n <= 99999; n++) {
const c = String(n);
if (!used.has(c)) return c;
}
return String(base + 1);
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
let locationIcons: Record<string, string> = { ...(base.catalog.locationIcons ?? {}) };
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
const name = String(e.payload.name ?? '').trim();
addLoc(locations, name);
if (e.payload.icon) locationIcons = { ...locationIcons, [name]: e.payload.icon };
break;
}
case 'location/rename': {
const from = e.payload.from;
const to = String(e.payload.to ?? '').trim();
if (!to || from === to) break;
locations = locations.map((l) => (l === from ? to : l)).filter((l, i, arr) => arr.indexOf(l) === i);
items = items.map((i) => (i.location === from ? { ...i, location: to } : i));
if (locationIcons[from]) {
const next = { ...locationIcons };
next[to] = next[from];
delete next[from];
locationIcons = next;
}
addLoc(locations, to);
break;
}
case 'location/icon': {
const name = String(e.payload.name ?? '').trim();
if (!name) break;
addLoc(locations, name);
locationIcons = { ...locationIcons, [name]: e.payload.icon };
break;
}
case 'location/delete': {
const name = e.payload.name;
const target = e.payload.moveTo && e.payload.moveTo !== name ? e.payload.moveTo : 'Дом';
addLoc(locations, target);
locations = locations.filter((l) => l !== name);
if (locationIcons[name]) {
const next = { ...locationIcons };
delete next[name];
locationIcons = next;
}
items = items.map((i) => (i.location === name ? { ...i, location: target } : i));
break;
}
case 'subcategory/rename': {
const from = e.payload.from;
const to = String(e.payload.to ?? '').trim();
if (!to || from === to) break;
items = items.map((i): Item => {
if (e.payload.level === 2) return i.subCategory2 === from ? { ...i, subCategory2: to } : i;
return i.subCategory1 === from ? { ...i, subCategory1: to } : i;
});
break;
}
case 'subcategory/delete': {
const name = e.payload.name;
items = items.map((i): Item => {
if (e.payload.level === 2) return i.subCategory2 === name ? { ...i, subCategory2: undefined } : i;
return i.subCategory1 === name ? { ...i, subCategory1: undefined } : i;
});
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
/* Номера вещей: блок категории + пара названия + порядковый дубль.
Старый номер сохраняется, если он уже попадает в нужную пару и свободен. */
const taken = new Set<string>();
const catNameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? '';
items = items.map((i) => {
const catName = catNameOf(i.category);
const block = categoryBlock(catName);
const pair = itemPair(i.name);
const baseCode = block * 1000 + pair * 10;
const old = validCode(i.code) ? i.code : null;
let code = '';
if (old && Number(old.slice(0, 2)) === block && Number(old.slice(2, 4)) === pair && !taken.has(old)) {
code = old;
} else {
for (let d = 1; d <= 9 && !code; d++) {
const c = String(baseCode + d);
if (!taken.has(c)) code = c;
}
for (let off = 1; off < 1000 && !code; off++) {
const c = String(block * 1000 + off);
if (!taken.has(c)) code = c;
}
for (let n = 10001; n <= 99999 && !code; n++) {
const c = String(n);
if (!taken.has(c)) code = c;
}
if (!code) code = String(baseCode + 1);
}
taken.add(code);
return {
...i,
code,
tripsCount: Math.max(0, Math.round(i.tripsCount ?? 0)),
subCategory1: normSub(i.subCategory1),
subCategory2: normSub(i.subCategory2)
};
});
items.forEach((i) => addLoc(locations, i.location));
return {
items,
categories,
users,
trip,
locations,
locationIcons,
subCategories1: uniqSorted(items.map((i) => i.subCategory1)),
subCategories2: uniqSorted(items.map((i) => i.subCategory2))
};
}
export const eventFileName = (e: AppEvent): string =>
'events/' + e.timestamp + '_' + e.user + '_' + e.id + '.json';
`);

/* ═══════════════ src/store.tsx (иконки мест, новый ID, защита от кэша CDN сохранена) ═══════════════ */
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
import { DEFAULT_LOCATION_ICON, applyTheme, initialTheme } from './theme';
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
locationIconOf: (name: string) => string;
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
addItem: (data: Pick<Item, 'name' | 'category' | 'subCategory1' | 'subCategory2' | 'location' | 'note' | 'toTake'>) => void;
updateItem: (id: string, patch: Partial<Pick<Item, 'name' | 'category' | 'subCategory1' | 'subCategory2' | 'location' | 'note' | 'toTake'>>) => void;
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
addLocation: (name: string, icon?: string) => void;
renameLocation: (from: string, to: string) => void;
setLocationIcon: (name: string, icon: string) => void;
deleteLocation: (name: string, moveTo: string) => void;
renameSubCategory: (level: 1 | 2, from: string, to: string) => void;
deleteSubCategory: (level: 1 | 2, name: string) => void;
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
/* Оптимистичный UI: derived пересчитывается синхронно из base + remote + queue. */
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
/* Иконка места хранения берётся из данных (выбор пользователя), без привязки к названию. */
const locationIconOf = useCallback(
(name: string): string => derived.locationIcons[name] ?? DEFAULT_LOCATION_ICON,
[derived.locationIcons]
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
/* Номер зависит от блока категории и названия вещи: одинаковые вещи идут рядом. */
const catName = derived.categories.find((c) => c.id === data.category)?.name ?? '';
const item: Item = {
id: uid(),
code: nextItemCode(data.name, catName, derived.items),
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
}, [derived.categories, derived.items, emit]);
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
/* ── места хранения (иконку выбирает пользователь, без хардкода названий) ── */
const addLocation: Ctx['addLocation'] = useCallback((name, icon) => {
const clean = name.trim();
if (!clean) return;
emit([{ action: 'location/add', payload: { name: clean, ...(icon ? { icon } : {}) } }], {
toast: 'Место «' + clean + '» добавлено'
});
}, [emit]);
const renameLocation: Ctx['renameLocation'] = useCallback((from, to) => {
const clean = to.trim();
if (!clean || from === clean) return;
emit([{ action: 'location/rename', payload: { from, to: clean } }], { toast: 'Место переименовано: ' + clean });
}, [emit]);
const setLocationIcon: Ctx['setLocationIcon'] = useCallback((name, icon) => {
const clean = name.trim();
if (!clean || !icon) return;
emit([{ action: 'location/icon', payload: { name: clean, icon } }], { toast: 'Иконка места обновлена' });
}, [emit]);
const deleteLocation: Ctx['deleteLocation'] = useCallback((name, moveTo) => {
const affected = derived.items.filter((i) => i.location === name).length;
emit([{ action: 'location/delete', payload: { name, moveTo } }], {
toast: affected ? 'Место удалено · перенесено ' + things(affected) : 'Место удалено',
kind: 'warn'
});
}, [derived.items, emit]);
/* ── подкатегории ── */
const renameSubCategory: Ctx['renameSubCategory'] = useCallback((level, from, to) => {
const clean = to.trim();
if (!clean || from === clean) return;
emit([{ action: 'subcategory/rename', payload: { level, from, to: clean } }], {
toast: 'Подкатегория ' + level + ' переименована: ' + clean
});
}, [emit]);
const deleteSubCategory: Ctx['deleteSubCategory'] = useCallback((level, name) => {
const affected = derived.items.filter((i) => (level === 2 ? i.subCategory2 : i.subCategory1) === name).length;
emit([{ action: 'subcategory/delete', payload: { level, name } }], {
toast: affected
? 'Подкатегория удалена · очищено ' + things(affected)
: 'Подкатегория удалена',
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
snapshot: taken.map((i) => ({
id: i.id,
name: i.name,
category: i.category,
subCategory1: i.subCategory1,
subCategory2: i.subCategory2,
location: i.location,
note: i.note
}))
};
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
locationIcons: derived.locationIcons,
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
.map((i) => ({
id: i.id,
name: i.name,
category: i.category,
subCategory1: i.subCategory1,
subCategory2: i.subCategory2,
location: i.location,
note: i.note
}));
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
const catName = derived.categories.find((c) => c.id === catId)?.name ?? '';
const item: Item = {
id: snap.id || uid(),
code: nextItemCode(snap.name, catName, derived.items),
name: snap.name,
category: catId,
subCategory1: snap.subCategory1,
subCategory2: snap.subCategory2,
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
catalog: {
items: derived.items,
categories: derived.categories,
trip: derived.trip,
locations: derived.locations,
locationIcons: derived.locationIcons
},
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
categoryOf, userOf, locationIconOf,
online, gh, sync, pending: queue.length, syncNow, connect, disconnect, initRepository,
weather, refreshWeather, setTripConfig,
addItem, updateItem, deleteItem, setTake, assign, setPacked,
bulkTake, bulkPack, bulkDelete, bulkCategory,
addCategory, updateCategory, deleteCategory, reorderCategories,
addUser, deleteUser, setMe,
addLocation, renameLocation, setLocationIcon, deleteLocation,
renameSubCategory, deleteSubCategory,
finishTrip, loadTrip, deleteTrip,
exportCsv, importCsv,
views, saveView, deleteView,
confettiHost
};
return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
`);

/* ═══════════════ src/components/ui.tsx (42 иконки + FilterToggle) ═══════════════ */
write('src/components/ui.tsx', `
import React, { useEffect, useState } from 'react';
import {
AlertTriangle, Anchor, Axe, Backpack, BatteryCharging, Bed, Bike, BookOpen, Box, Briefcase,
Building2, Camera, Car, Check, CheckCheck, CheckCircle2, ChevronDown, Cloud, CloudDrizzle,
CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Compass, Cross, CupSoda, Droplet,
Fish, Flag, Flame, Flashlight, Fuel, Gift, Glasses, Hammer, HeartPulse, Home, Info, Key,
Loader2, Luggage, MapPin, Music, Package, PawPrint, Sailboat, Shield, Shirt, ShoppingBag,
ShoppingCart, SlidersHorizontal, Smartphone, Smile, Snowflake, Sun, Tag, Tent, Thermometer,
Trees, Umbrella, Utensils, Warehouse, Watch, Waves, Wrench, X, Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ColorKey, Toast, User } from '../types';
import { COLOR_NAMES, palette } from '../theme';
import { cx } from '../utils/format';
import { FishingRodIcon, TentCampIcon, WormIcon } from './FishingIcons';
/* Строгая типизация: size принимаем как string | number —
lucide-react и кастомные SVG-иконки компилируются без TS2322/TS2345. */
type IconComponent = React.ComponentType<{
size?: string | number; className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false';
}>;
/* 1.0.8: универсальный набор иконок — одинаковый для категорий и мест хранения. */
const ICONS: Record<string, IconComponent> = {
rod: FishingRodIcon, worm: WormIcon, camp: TentCampIcon,
tent: Tent, utensils: Utensils, shirt: Shirt, car: Car,
home: Home, trees: Trees, warehouse: Warehouse, building: Building2, luggage: Luggage,
cart: ShoppingCart, bag: ShoppingBag, anchor: Anchor, waves: Waves, battery: BatteryCharging,
phone: Smartphone, axe: Axe, hammer: Hammer, soda: CupSoda, bed: Bed, shield: Shield,
briefcase: Briefcase, glasses: Glasses, watch: Watch, snowflake: Snowflake, thermometer: Thermometer,
package: Package, box: Box, fuel: Fuel, compass: Compass, pin: MapPin, key: Key, pulse: HeartPulse,
fish: Fish, sailboat: Sailboat, backpack: Backpack, zap: Zap, flame: Flame, droplet: Droplet, tag: Tag,
/* совместимость со старыми ключами категорий */
paw: PawPrint, book: BookOpen, camera: Camera, bike: Bike, wrench: Wrench, gift: Gift,
music: Music, umbrella: Umbrella, flashlight: Flashlight, smile: Smile, cross: Cross,
/* погода */
sun: Sun, cloudSun: CloudSun, cloud: Cloud, rain: CloudRain, snow: CloudSnow,
drizzle: CloudDrizzle, storm: CloudLightning, fog: CloudFog
};
export function Icon({ name, size = 18, className, style }: {
name: string; size?: string | number; className?: string; style?: React.CSSProperties;
}) {
const C = ICONS[name] ?? Tag;
return <C size={size} className={className} style={style} aria-hidden="true" />;
}
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
return <Loader2 size={size} className={cx('animate-spin', className)} aria-hidden="true" />;
}
/* 1.0.8: компактная кнопка сворачивания фильтров с точкой-индикатором активности. */
export function FilterToggle({ open, active, onClick, size = 'md', label }: {
open: boolean; active?: boolean; onClick: () => void; size?: 'sm' | 'md'; label?: string;
}) {
const text = label ?? (open ? 'Свернуть фильтры' : 'Показать фильтры');
return (
<button
type="button"
onClick={onClick}
aria-expanded={open}
aria-label={text}
title={text}
className={cx(
'relative grid shrink-0 place-items-center rounded-xl border-2 transition active:scale-90',
size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
open
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/25'
: 'border-paper-200 bg-surface text-mute-2 hover:border-pine-300'
)}
>
<SlidersHorizontal size={size === 'sm' ? 15 : 17} />
{active && (
<span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-trail-500 ring-2 ring-paper-50" aria-hidden="true" />
)}
</button>
);
}
export function Avatar({ user, size = 26, ring }: { user: User; size?: number; ring?: boolean }) {
const p = palette(user.color);
const s = Number(size);
return (
<span
className="grid shrink-0 select-none place-items-center rounded-full font-bold text-white"
style={{
width: s,
height: s,
background: p.fg,
fontSize: Math.round(s * 0.44),
boxShadow: ring ? '0 0 0 2px ' + p.dot : undefined
}}
>
{user.name.slice(0, 1).toUpperCase()}
</span>
);
}
export function ColorPicker({ value, onChange }: { value: ColorKey; onChange: (c: ColorKey) => void }) {
const keys: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];
return (
<div className="flex flex-wrap gap-2.5">
{keys.map((k) => {
const p = palette(k);
const on = value === k;
return (
<button
key={k}
type="button"
aria-label={'Цвет ' + COLOR_NAMES[k]}
title={COLOR_NAMES[k]}
aria-pressed={on}
onClick={() => onChange(k)}
className="grid h-10 w-10 place-items-center rounded-full text-white transition active:scale-90"
style={{
background: p.dot,
boxShadow: on ? '0 0 0 2px rgb(var(--c-paper-50)), 0 0 0 4px ' + p.dot : undefined
}}
>
{on && <Check size={18} strokeWidth={3} className="anim-pop" />}
</button>
);
})}
</div>
);
}
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'soft';
size?: 'sm' | 'md' | 'lg';
icon?: LucideIcon;
block?: boolean;
};
export function Btn({ variant = 'primary', size = 'md', icon: I, block, className, children, ...rest }: BtnProps) {
const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98] disabled:cursor-not-allowed disabled:active:scale-100';
const sizes = { sm: 'h-9 px-3 text-[12px]', md: 'h-11 px-4 text-[14px]', lg: 'h-12 px-4 text-[15px]' };
const variants = {
primary: 'bg-pine-600 text-white shadow-lg shadow-pine-600/25 hover:bg-pine-500 disabled:bg-paper-200 disabled:text-mute-1 disabled:shadow-none',
outline: 'border-2 border-pine-600 text-pine-500 hover:bg-pine-50 disabled:border-paper-200 disabled:text-mute-1',
ghost: 'text-pine-500 hover:bg-pine-50 disabled:text-mute-1',
danger: 'bg-danger-mid text-white shadow-lg shadow-danger-mid/25 hover:brightness-110',
soft: 'border-2 border-paper-200 bg-surface text-pine-800 hover:border-pine-300 disabled:text-mute-1'
};
return (
<button className={cx(base, sizes[size], variants[variant], block && 'w-full', className)} {...rest}>
{I && <I size={size === 'sm' ? 14 : 17} />}
{children}
</button>
);
}
export function IconBtn({ icon: I, label, onClick, active, tone = 'plain' }: {
icon: LucideIcon; label: string; onClick: () => void; active?: boolean; tone?: 'plain' | 'danger';
}) {
return (
<button
type="button"
aria-label={label}
title={label}
onClick={onClick}
className={cx(
'grid h-9 w-9 shrink-0 place-items-center rounded-lg transition active:scale-90',
tone === 'danger'
? 'text-mute-1 hover:bg-danger-soft hover:text-danger-ink'
: 'text-mute-1 hover:bg-paper-100 hover:text-pine-500',
active && 'bg-pine-100 text-pine-500'
)}
>
<I size={16} />
</button>
);
}
/* Основная категория: глубокий тёмно-зелёный при выборе. */
export function Chip({ active, onClick, children, count, icon }: {
active?: boolean; onClick: () => void; children: React.ReactNode; count?: number; icon?: string;
}) {
return (
<button
type="button"
aria-pressed={active}
onClick={onClick}
className={cx(
'flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[12px] font-bold transition active:scale-95',
active
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/25'
: 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
)}
>
{icon && <Icon name={icon} size={13} />}
{children}
{count !== undefined && <span className={active ? 'text-white/70' : 'text-mute-1'}>{count}</span>}
</button>
);
}
/* Подкатегории: светло-зелёный хвойный оттенок. */
export function SubChip({ active, label, count, onClick }: {
active: boolean; label: string; count?: number; onClick: () => void;
}) {
return (
<button
type="button"
aria-pressed={active}
aria-label={'Подкатегория ' + label}
onClick={onClick}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[12px] font-bold transition active:scale-95',
active
? 'border-pine-500 bg-pine-100 text-pine-900'
: 'border-pine-200/80 bg-pine-50/70 text-pine-800 hover:border-pine-300'
)}
>
<span className={active ? 'text-pine-500' : 'text-pine-400'}>#</span>
<span>{label}</span>
{count !== undefined && <span className={cx('text-[10px]', active ? 'text-pine-600' : 'text-pine-400')}>{count}</span>}
</button>
);
}
/* Места хранения: приглушённый серо-синий (сланцевый) тон. */
export function LocChip({ active, onClick, children, count, icon }: {
active?: boolean; onClick: () => void; children: React.ReactNode; count?: number; icon?: string;
}) {
return (
<button
type="button"
aria-pressed={active}
onClick={onClick}
className={cx(
'flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[12px] font-bold transition active:scale-95',
active
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8] shadow-md shadow-black/20'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] hover:border-[#2b4c5e]/60 dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]'
)}
>
{icon && <Icon name={icon} size={13} />}
{children}
{count !== undefined && (
<span className={active ? 'text-[#f6f2e8]/70' : 'text-[#244050]/60 dark:text-[#b8cdd9]/70'}>{count}</span>
)}
</button>
);
}
export function HashChip({ active, label, icon, count, fg, dot, onClick }: {
active: boolean; label: string; icon: string; count: number; fg: string; dot: string; onClick: () => void;
}) {
return (
<button
type="button"
aria-pressed={active}
aria-label={'Хештег ' + label + ': ' + count}
onClick={onClick}
style={active ? { background: fg } : undefined}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[12px] font-bold transition active:scale-95',
active
? 'border-transparent text-white shadow-sm'
: count > 0
? 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
: 'border-paper-200 bg-surface/50 text-mute-1'
)}
>
<span style={{ color: active ? 'rgba(255,255,255,.7)' : dot }}>#</span>
<Icon name={icon} size={12} style={{ color: active ? 'rgba(255,255,255,.92)' : dot }} />
<span>{label}</span>
<span className={cx('text-[10px]', active ? 'text-white/70' : 'text-mute-1')}>{count}</span>
</button>
);
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
return (
<button
type="button"
role="switch"
aria-checked={checked}
aria-label={label}
onClick={(e) => { e.stopPropagation(); onChange(); }}
className="grid h-11 w-12 shrink-0 place-items-center"
>
<span className={cx('relative h-6 w-11 rounded-full transition-colors duration-200', checked ? 'bg-pine-600' : 'bg-paper-300')}>
<span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200', checked && 'translate-x-5')} />
</span>
</button>
);
}
export function Segmented<T extends string>({ options, value, onChange, accent }: {
options: { value: T; label: string; count?: number }[];
value: T;
onChange: (v: T) => void;
accent?: React.CSSProperties;
}) {
return (
<div className="flex rounded-full bg-paper-200/80 p-1" role="tablist">
{options.map((o) => {
const on = o.value === value;
return (
<button
key={o.value}
role="tab"
aria-selected={on}
onClick={() => onChange(o.value)}
style={on ? accent : undefined}
className={cx(
'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition active:scale-95',
on && !accent ? 'bg-surface text-pine-800 shadow-sm' : !on ? 'text-mute-2' : ''
)}
>
{o.label}
{o.count !== undefined && <span className={cx('text-[11px]', on ? 'opacity-70' : 'text-mute-1')}>{o.count}</span>}
</button>
);
})}
</div>
);
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
return (
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">
{label}
{hint && <span className="ml-1 font-medium text-mute-1">· {hint}</span>}
</label>
{children}
</div>
);
}
const inputBase =
'w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
function Input({ className, ...rest }, ref) {
return <input ref={ref} className={cx(inputBase, 'h-12', className)} {...rest} />;
}
);
export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
return <textarea className={cx(inputBase, 'resize-none py-2.5 text-[14px] leading-relaxed', className)} {...rest} />;
}
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
return (
<select className={cx(inputBase, 'h-11 appearance-none pr-8 text-[13px] font-bold', className)} {...rest}>
{children}
</select>
);
}
export function SectionTitle({ icon: I, children, right }: {
icon: LucideIcon; children: React.ReactNode; right?: React.ReactNode;
}) {
return (
<div className="flex items-center gap-2 px-1">
<h3 className="flex flex-1 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<I size={13} />
{children}
</h3>
{right}
</div>
);
}
export function EmptyState({ icon: I, title, text, action, onAction, action2, onAction2 }: {
icon: LucideIcon; title: string; text: string;
action?: string; onAction?: () => void; action2?: string; onAction2?: () => void;
}) {
return (
<div className="anim-rise flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-paper-300 bg-paper-100/60 px-6 py-8 text-center">
<span className="grid h-14 w-14 place-items-center rounded-full bg-pine-100 text-pine-500"><I size={26} /></span>
<p className="font-display text-sm font-bold text-pine-900">{title}</p>
<p className="max-w-[260px] text-xs leading-relaxed text-mute-2">{text}</p>
{action && onAction && <Btn size="sm" className="mt-2 rounded-full" onClick={onAction}>{action}</Btn>}
{action2 && onAction2 && (
<button onClick={onAction2} className="text-xs font-bold text-pine-500 underline underline-offset-2">{action2}</button>
)}
</div>
);
}
export function NoteChip({ open, onClick }: { open: boolean; onClick: () => void }) {
return (
<button
type="button"
aria-expanded={open}
aria-label="Показать заметку к вещи"
onClick={(e) => { e.stopPropagation(); onClick(); }}
className={cx(
'flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition active:scale-95',
open ? 'bg-trail-500 text-[#1c1917]' : 'bg-trail-100 text-trail-700 hover:brightness-105'
)}
>
<Icon name="tag" size={11} />
заметка
<ChevronDown size={10} className={cx('transition-transform duration-200', open && 'rotate-180')} />
</button>
);
}
export function NotePanel({ text, onEdit }: { text: string; onEdit?: () => void }) {
return (
<div className="anim-rise mt-2 flex items-start gap-2 rounded-xl border-l-2 border-trail-500 bg-paper-100 px-3 py-2">
<Icon name="tag" size={14} className="mt-0.5 shrink-0 text-trail-600" />
<p className="min-w-0 flex-1 text-xs leading-relaxed text-mute-3">{text}</p>
{onEdit && <button onClick={onEdit} className="shrink-0 text-[11px] font-bold text-pine-500 underline underline-offset-2">Изменить</button>}
</div>
);
}
export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {
const pct = total ? Math.round((packed / total) * 100) : 0;
return (
<div className="relative mt-2.5 h-3 rounded-full bg-paper-200">
<div
className={cx('relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out', pct > 0 && pct < 100 && 'shine')}
style={{ width: pct + '%', background: 'linear-gradient(90deg, rgb(var(--c-pine-600)), rgb(var(--c-pine-500)) 55%, #84CC16)' }}
/>
{[25, 50, 75].map((t) => (
<span key={t} className="absolute inset-y-0 w-px bg-paper-50/70" style={{ left: t + '%' }} />
))}
<Flag size={15} className={cx('absolute -top-[17px] right-0', done ? 'anim-wave text-trail-500' : 'text-pine-300')} />
</div>
);
}
export function Sheet({ open, onClose, title, children }: {
open: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
const [mounted, setMounted] = useState(open);
const [shown, setShown] = useState(false);
useEffect(() => {
if (open) {
setMounted(true);
let r2 = 0;
const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
}
setShown(false);
const t = window.setTimeout(() => setMounted(false), 280);
return () => window.clearTimeout(t);
}, [open]);
useEffect(() => {
if (!open) return;
const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
window.addEventListener('keydown', h);
return () => window.removeEventListener('keydown', h);
}, [open, onClose]);
if (!mounted) return null;
return (
<div className="absolute inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
<div
onClick={onClose}
className={cx('absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300', shown ? 'opacity-100' : 'opacity-0')}
/>
<div className={cx(
'absolute bottom-0 left-0 right-0 flex max-h-[88%] flex-col rounded-t-[1.8rem] bg-paper-50 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]',
shown ? 'translate-y-0' : 'translate-y-full'
)}>
<div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300" />
<div className="flex shrink-0 items-center justify-between px-5 pb-1 pt-3">
<h2 className="font-display text-base font-bold text-pine-950">{title}</h2>
<button onClick={onClose} aria-label="Закрыть" className="grid h-9 w-9 place-items-center rounded-full bg-paper-100 text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={16} />
</button>
</div>
<div className="nice-scroll overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),24px)] pt-2">{children}</div>
</div>
</div>
);
}
export function Toasts({ toasts, onDismiss, onUndo }: {
toasts: Toast[]; onDismiss: (id: string) => void; onUndo: (t: Toast) => void;
}) {
const icons = { success: CheckCircle2, info: Info, warn: AlertTriangle, danger: AlertTriangle };
const colors = { success: 'text-ok-mid', info: 'text-info-mid', warn: 'text-trail-600', danger: 'text-danger-mid' };
return (
<div className="pointer-events-none absolute left-3 right-3 z-40 flex flex-col gap-2" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
{toasts.map((t) => {
const I = icons[t.kind];
return (
<div key={t.id} role="status" aria-live="polite" className="anim-toast pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-paper-200 bg-surface px-3.5 py-3 shadow-2xl">
<I size={19} className={cx('shrink-0', colors[t.kind])} />
<p className="min-w-0 flex-1 text-[13px] font-semibold text-pine-950">{t.text}</p>
{t.undo && (
<button onClick={() => onUndo(t)} className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">
Отменить
</button>
)}
<button onClick={() => onDismiss(t.id)} aria-label="Закрыть уведомление" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100">
<X size={14} />
</button>
</div>
);
})}
</div>
);
}
export function Row({ children, className }: { children: React.ReactNode; className?: string }) {
return <div className={cx('flex items-center gap-2.5 rounded-xl bg-paper-100 p-3', className)}>{children}</div>;
}
`);

/* ═══════════════ src/components/Chrome.tsx (инлайновые safe-area отступы) ═══════════════ */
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
const syncing = sync.phase === 'syncing';
return (
<header
className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 backdrop-blur"
style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
>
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
<nav
className="relative z-30 border-t border-paper-200 bg-paper-50/95 backdrop-blur"
style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
aria-label="Основная навигация"
>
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

/* ═══════════════ src/components/ItemRow.tsx (иконка места из данных) ═══════════════ */
write('src/components/ItemRow.tsx', `
import { Check, ChevronRight, Pencil, UserPlus } from 'lucide-react';
import type { Category, Item, User } from '../types';
import { palette } from '../theme';
import { useApp } from '../store';
import { Avatar, Icon, NoteChip, NotePanel, Switch } from './ui';
import { cx } from '../utils/format';
/* Иконка места хранения — выбор пользователя из данных, без привязки к названию. */
export function LocationChip({ location }: { location: string }) {
const { locationIconOf } = useApp();
return (
<span className="inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[11px] font-semibold text-mute-3">
<Icon name={locationIconOf(location)} size={11} />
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
function SubBadge({ item }: { item: Item }) {
const label = [item.subCategory1, item.subCategory2].filter(Boolean).join(' · ');
if (!label) return null;
return (
<span
className="max-w-[150px] truncate rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-semibold text-pine-800"
title={label}
>
{label}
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
const catLabel = [category.name, item.subCategory1, item.subCategory2].filter(Boolean).join(' / ');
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
<div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-medium text-mute-2">
{item.code && <span className="font-mono text-mute-1">#{item.code}</span>}
<Icon name={category.icon} size={12} style={{ color: cp.dot }} />
<span className="min-w-0">{catLabel}</span>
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
<SubBadge item={item} />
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

/* ═══════════════ src/components/sheets.tsx (универсальный пикер иконок + иконка места) ═══════════════ */
write('src/components/sheets.tsx', `
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
AlertTriangle, Archive, Calendar, Check, CheckCheck, Download, Flag, FolderGit2,
Github, KeyRound, Plus, QrCode, Trash2, UserCheck, UserPlus, X
} from 'lucide-react';
import { useApp } from '../store';
import type { ColorKey, SheetState } from '../types';
import { COLOR_NAMES, DEFAULT_LOCATION_ICON, PICKER_ICONS, palette } from '../theme';
import { Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';
import { cx, fmtAgo, fmtRange, things } from '../utils/format';
import { LocationChip } from './ItemRow';
import { InviteSheet } from './InviteSheet';
/* 1.0.8: единая сетка из 42 иконок — для категорий и для мест хранения. */
function IconGrid({ value, onChange, bg, fg, dot }: {
value: string; onChange: (k: string) => void; bg: string; fg: string; dot: string;
}) {
return (
<div className="grid grid-cols-6 gap-1.5">
{PICKER_ICONS.map((k) => {
const on = value === k;
return (
<button
key={k}
type="button"
onClick={() => onChange(k)}
aria-label={'Иконка ' + k}
aria-pressed={on}
className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
style={on
? { borderColor: dot, background: bg, color: fg }
: { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
>
<Icon name={k} size={18} />
</button>
);
})}
</div>
);
}
function SubSuggest({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) {
if (!options.length) return null;
return (
<div className="no-scrollbar -mx-1 mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
{options.map((s) => {
const on = value.trim().toLowerCase() === s.toLowerCase();
return (
<button
key={s}
type="button"
onClick={() => onPick(on ? '' : s)}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[11px] font-bold transition active:scale-95',
on
? 'border-pine-500 bg-pine-100 text-pine-900'
: 'border-pine-200/80 bg-pine-50/70 text-pine-800 hover:border-pine-300'
)}
>
{on && <Check size={12} strokeWidth={3} />}
{s}
</button>
);
})}
</div>
);
}
function ItemSheet({ state }: { state: Extract<SheetState, { type: 'item' }> }) {
const {
items, categories, locations, subCategories1, subCategories2, locationIconOf,
addItem, updateItem, deleteItem, addCategory, closeSheet, openSheet
} = useApp();
const initial = state.id ? items.find((i) => i.id === state.id) ?? null : null;
const [name, setName] = useState(initial?.name ?? state.presetName ?? '');
const [category, setCategory] = useState(initial?.category ?? state.presetCategory ?? categories[0]?.id ?? '');
const [sub1, setSub1] = useState(initial?.subCategory1 ?? '');
const [sub2, setSub2] = useState(initial?.subCategory2 ?? '');
const [location, setLocation] = useState(initial?.location ?? 'Дом');
const [note, setNote] = useState(initial?.note ?? '');
const [toTake, setToTake] = useState(initial?.toTake ?? true);
const [newCat, setNewCat] = useState(false);
const [catName, setCatName] = useState('');
const [catIcon, setCatIcon] = useState('tag');
const [catColor, setCatColor] = useState<ColorKey>('cyan');
const valid = name.trim().length > 0 && Boolean(category);
const dupCat = categories.some((c) => c.name.toLowerCase() === catName.trim().toLowerCase());
const cp = palette(catColor);
const submit = () => {
if (!valid) return;
const payload = {
name: name.trim(),
category,
subCategory1: sub1.trim(),
subCategory2: sub2.trim(),
location: location.trim() || 'Дом',
note: note.trim(),
toTake
};
if (initial) updateItem(initial.id, payload);
else addItem(payload);
closeSheet();
};
return (
<div className="space-y-3.5">
<Field label="Название">
<Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Дождевики ×4" />
</Field>
{initial?.code && (
<p className="text-[11px] font-semibold text-mute-1">
Номер вещи: <span className="font-mono text-mute-2">#{initial.code}</span>
{(initial.tripsCount ?? 0) > 0 && <span className="ml-2 rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-bold text-pine-500">×{initial.tripsCount} в поездках</span>}
</p>
)}
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Категория</label>
{newCat ? (
<div className="space-y-3 rounded-xl border-2 border-dashed border-pine-300 bg-pine-50/60 p-3">
<p className="flex items-center gap-1.5 text-xs font-bold text-pine-500"><Icon name="tag" size={13} />Новая категория — сразу для этой вещи</p>
<Input value={catName} maxLength={24} onChange={(e) => setCatName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
{dupCat && <p className="flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
<IconGrid value={catIcon} onChange={setCatIcon} bg={cp.bg} fg={cp.fg} dot={cp.dot} />
<ColorPicker value={catColor} onChange={setCatColor} />
<div className="flex gap-2">
<Btn size="sm" disabled={!catName.trim() || dupCat} onClick={() => {
const id = addCategory({ name: catName.trim(), icon: catIcon, color: catColor });
setCategory(id);
setNewCat(false);
setCatName('');
}}>Создать и выбрать</Btn>
<Btn size="sm" variant="ghost" onClick={() => setNewCat(false)}>Отмена</Btn>
</div>
</div>
) : (
<div className="grid grid-cols-2 gap-2">
{categories.map((c) => {
const on = category === c.id;
const p = palette(c.color);
return (
<button
key={c.id}
onClick={() => setCategory(c.id)}
className={cx('flex h-12 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
style={on ? { borderColor: p.dot, background: p.bg, color: p.fg } : undefined}
>
<Icon name={c.icon} size={17} style={{ color: p.dot }} />
<span className="min-w-0 flex-1 truncate text-left">{c.name}</span>
{on && <Check size={15} strokeWidth={3} />}
</button>
);
})}
<button onClick={() => setNewCat(true)} className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-pine-300 text-sm font-bold text-pine-500 transition hover:bg-pine-50 active:scale-95">
<Plus size={16} strokeWidth={2.5} />Своя
</button>
</div>
)}
</div>
<Field label="Подкатегория 1" hint="например: Катушки, Стойки">
<Input value={sub1} maxLength={28} onChange={(e) => setSub1(e.target.value)} placeholder="Катушки" list="vd-sub1" />
<datalist id="vd-sub1">
{subCategories1.map((s) => <option key={s} value={s} />)}
</datalist>
<SubSuggest options={subCategories1} value={sub1} onPick={setSub1} />
</Field>
<Field label="Подкатегория 2" hint="например: Карп, Фидер">
<Input value={sub2} maxLength={28} onChange={(e) => setSub2(e.target.value)} placeholder="Карп" list="vd-sub2" />
<datalist id="vd-sub2">
{subCategories2.map((s) => <option key={s} value={s} />)}
</datalist>
<SubSuggest options={subCategories2} value={sub2} onPick={setSub2} />
</Field>
<Field label="Место хранения" hint="можно ввести новое">
<Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Дом, Гараж, Дача, Кладовка…" list="vd-locations" />
<datalist id="vd-locations">
{locations.map((l) => <option key={l} value={l} />)}
</datalist>
<div className="mt-1.5 flex flex-wrap gap-1.5">
{locations.map((l) => (
<button
key={l}
onClick={() => setLocation(l)}
className={cx('flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95',
location === l
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8]'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]')}
>
<Icon name={locationIconOf(l)} size={12} />
{l}
</button>
))}
</div>
</Field>
<Field label="Заметка" hint="видна в списке по тапу на «заметка»">
<Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Колышки в боковом кармане, зимний газ…" />
</Field>
<div className="flex items-center justify-between rounded-xl bg-paper-100 px-3.5 py-1.5">
<span className="text-sm font-semibold text-pine-900">Взять в поездку</span>
<Switch checked={toTake} onChange={() => setToTake((v) => !v)} label="Взять в поездку" />
</div>
<Btn block size="lg" disabled={!valid} onClick={submit} icon={initial ? Check : Plus}>
{initial ? 'Сохранить' : 'Добавить в базу'}
</Btn>
{initial && (
<>
<Btn block variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft" onClick={() => { deleteItem(initial.id); closeSheet(); }}>
Удалить вещь
</Btn>
<button onClick={() => openSheet({ type: 'assign', id: initial.id })} className="h-10 w-full text-sm font-semibold text-pine-500 underline underline-offset-2">
Назначить ответственного
</button>
</>
)}
</div>
);
}
function AssignSheet({ state }: { state: Extract<SheetState, { type: 'assign' }> }) {
const { items, users, me, assign, setPacked, categoryOf, closeSheet, openSheet } = useApp();
const item = items.find((i) => i.id === state.id);
if (!item) return <p className="py-6 text-center text-sm text-mute-2">Вещь уже удалена.</p>;
const cat = categoryOf(item.category);
const cp = palette(cat.color);
const mine = Boolean(me && item.assignedTo === me.id);
const mePalette = me ? palette(me.color) : null;
const subLabel = [item.subCategory1, item.subCategory2].filter(Boolean).join(' · ');
return (
<div className="space-y-3">
<Row>
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={cat.icon} size={17} />
</span>
<div className="min-w-0">
<p className="truncate text-sm font-bold text-pine-950">{item.name}</p>
<div className="mt-0.5 flex flex-wrap items-center gap-1.5">
<LocationChip location={item.location} />
{subLabel && <span className="rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-semibold text-pine-800">{subLabel}</span>}
</div>
{item.note && <p className="mt-1 line-clamp-2 text-[11px] italic leading-snug text-mute-2">{item.note}</p>}
</div>
</Row>
{item.packed && (
<div className="flex items-center gap-2 rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok-ink">
<CheckCheck size={18} className="shrink-0 text-ok-mid" />
<span className="flex-1">Уже в рюкзаке · {users.find((u) => u.id === item.packedBy)?.name ?? 'взято'}</span>
<button onClick={() => { setPacked(item.id, false); closeSheet(); }} className="text-xs font-bold underline underline-offset-2">Вернуть</button>
</div>
)}
{me && (
<button
onClick={() => { assign(item.id, me.id); closeSheet(); }}
disabled={mine}
className={cx('flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-bold text-white transition active:scale-[.98]', mine && 'opacity-60')}
style={{ background: mePalette?.fg, boxShadow: mine ? undefined : '0 10px 24px -8px ' + mePalette?.dot }}
>
<UserCheck size={18} />
{mine ? 'Вы уже берёте это' : 'Я возьму — ' + me.name}
</button>
)}
<p className="pt-1 text-xs font-bold uppercase tracking-wider text-mute-1">Или назначить</p>
<div className="space-y-2">
{users.filter((u) => u.id !== me?.id).map((u) => {
const p = palette(u.color);
const on = item.assignedTo === u.id;
return (
<button
key={u.id}
onClick={() => { assign(item.id, u.id); closeSheet(); }}
className={cx('flex h-12 w-full items-center gap-3 rounded-xl border-2 px-3 transition active:scale-[.98]', !on && 'border-paper-200 bg-surface')}
style={on ? { borderColor: p.dot, background: p.bg } : undefined}
>
<Avatar user={u} size={28} />
<span className="flex-1 text-left text-sm font-bold text-pine-950">{u.name}</span>
{on && <Check size={17} strokeWidth={3} style={{ color: p.fg }} />}
</button>
);
})}
{item.assignedTo && (
<button onClick={() => { assign(item.id, null); closeSheet(); }} className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-paper-300 text-sm font-semibold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-[.98]">
<X size={15} />Сделать ничьей
</button>
)}
{!me && <Btn block variant="outline" icon={UserPlus} onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>}
</div>
</div>
);
}
function CategorySheet({ state }: { state: Extract<SheetState, { type: 'category' }> }) {
const { categories, addCategory, updateCategory, closeSheet } = useApp();
const initial = state.id ? categories.find((c) => c.id === state.id) ?? null : null;
const [name, setName] = useState(initial?.name ?? '');
const [icon, setIcon] = useState(initial?.icon ?? 'tag');
const [color, setColor] = useState<ColorKey>(initial?.color ?? 'cyan');
const dup = categories.some((c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== initial?.id);
const valid = name.trim().length > 0 && !dup;
const p = palette(color);
return (
<div className="space-y-3.5">
<Field label="Название категории">
<Input autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка · 42 варианта</label>
<IconGrid value={icon} onChange={setIcon} bg={p.bg} fg={p.fg} dot={p.dot} />
</div>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет · {COLOR_NAMES[color]}</label>
<ColorPicker value={color} onChange={setColor} />
</div>
<Row>
<span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
<span className="flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
<Icon name={icon} size={14} />{name.trim() || 'Название'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={() => {
if (initial) updateCategory(initial.id, { name: name.trim(), icon, color });
else addCategory({ name: name.trim(), icon, color });
closeSheet();
}}>
{initial ? 'Сохранить' : 'Добавить категорию'}
</Btn>
</div>
);
}
function CategoryDeleteSheet({ state }: { state: Extract<SheetState, { type: 'category-delete' }> }) {
const { categories, items, deleteCategory, closeSheet } = useApp();
const cat = categories.find((c) => c.id === state.id);
const others = categories.filter((c) => c.id !== state.id);
const [moveTo, setMoveTo] = useState(others[0]?.id ?? '');
if (!cat) return <p className="py-6 text-center text-sm text-mute-2">Категория уже удалена.</p>;
const affected = items.filter((i) => i.category === cat.id);
const cp = palette(cat.color);
if (!others.length) {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">Это последняя категория — удалить её нельзя. Сначала создайте другую.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
return (
<div className="space-y-3">
<Row>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={cat.icon} size={19} />
</span>
<div>
<p className="text-sm font-bold text-pine-950">{cat.name}</p>
<p className="text-xs font-semibold text-mute-2">{things(affected.length)} в базе</p>
</div>
</Row>
{affected.length > 0 ? (
<>
<p className="text-xs leading-relaxed text-mute-2">Вещи не пропадут — выберите, куда их перенести:</p>
<div className="grid grid-cols-2 gap-2">
{others.map((o) => {
const on = moveTo === o.id;
const op = palette(o.color);
return (
<button
key={o.id}
onClick={() => setMoveTo(o.id)}
className={cx('flex h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
style={on ? { borderColor: op.dot, background: op.bg, color: op.fg } : undefined}
>
<Icon name={o.icon} size={15} style={{ color: op.dot }} />
<span className="min-w-0 flex-1 truncate text-left">{o.name}</span>
{on && <Check size={14} strokeWidth={3} />}
</button>
);
})}
</div>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, moveTo); closeSheet(); }}>
Удалить и перенести {things(affected.length)}
</Btn>
</>
) : (
<>
<p className="text-xs text-mute-2">В категории нет вещей — её можно удалить безопасно.</p>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, null); closeSheet(); }}>Удалить категорию</Btn>
</>
)}
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function SubCategorySheet({ state }: { state: Extract<SheetState, { type: 'subcategory' }> }) {
const { items, subCategories1, subCategories2, renameSubCategory, closeSheet } = useApp();
const list = state.level === 2 ? subCategories2 : subCategories1;
const [name, setName] = useState(state.name);
const dup = list.some((s) => s.toLowerCase() === name.trim().toLowerCase() && s !== state.name);
const valid = name.trim().length > 0 && !dup;
const affected = items.filter((i) => (state.level === 2 ? i.subCategory2 : i.subCategory1) === state.name).length;
return (
<div className="space-y-3.5">
<Field label={'Подкатегория ' + state.level} hint="новое название">
<Input autoFocus value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Катушки" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая подкатегория уже есть</p>}
</Field>
<p className="text-xs leading-relaxed text-mute-2">
Переименование обновит подкатегорию у всех вещей: {things(affected)}.
</p>
<Row>
<span className="text-xs font-semibold text-mute-2">Было → станет:</span>
<span className="rounded-md bg-pine-100 px-2 py-1 text-[11px] font-semibold text-pine-800">
{state.name} → {name.trim() || '…'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={Check} onClick={() => { renameSubCategory(state.level, state.name, name.trim()); closeSheet(); }}>
Переименовать подкатегорию
</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function SubCategoryDeleteSheet({ state }: { state: Extract<SheetState, { type: 'subcategory-delete' }> }) {
const { items, deleteSubCategory, closeSheet } = useApp();
const affected = items.filter((i) => (state.level === 2 ? i.subCategory2 : i.subCategory1) === state.name).length;
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">
Подкатегория «{state.name}» (уровень {state.level}) будет убрана у {things(affected)}.
Сами вещи, категории и места хранения останутся на месте.
</p>
</Row>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteSubCategory(state.level, state.name); closeSheet(); }}>
Удалить подкатегорию
</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
/* ── места хранения: добавить / переименовать + выбор иконки из 42 вариантов ── */
function LocationSheet({ state }: { state: Extract<SheetState, { type: 'location' }> }) {
const { locations, items, locationIcons, addLocation, renameLocation, setLocationIcon, closeSheet } = useApp();
const initial = state.name ?? '';
const [name, setName] = useState(initial);
const [icon, setIcon] = useState(initial ? (locationIcons[initial] ?? DEFAULT_LOCATION_ICON) : DEFAULT_LOCATION_ICON);
const dup = locations.some((l) => l.toLowerCase() === name.trim().toLowerCase() && l !== initial);
const valid = name.trim().length > 0 && !dup;
const affected = initial ? items.filter((i) => i.location === initial).length : 0;
const submit = () => {
const clean = name.trim();
if (!clean || dup) return;
if (initial) {
if (clean !== initial) renameLocation(initial, clean);
if (icon !== (locationIcons[initial] ?? DEFAULT_LOCATION_ICON)) setLocationIcon(clean, icon);
} else {
addLocation(clean, icon);
}
closeSheet();
};
return (
<div className="space-y-3.5">
<Field label="Название места" hint="например: Гараж, Дача, Кладовка">
<Input autoFocus value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Багажник, Антресоль, Сарай…" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такое место уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка места · 42 варианта</label>
<IconGrid
value={icon}
onChange={setIcon}
bg="rgb(var(--c-pine-100))"
fg="rgb(var(--c-pine-800))"
dot="rgb(var(--c-pine-600))"
/>
</div>
{initial && (
<p className="text-xs leading-relaxed text-mute-2">
Переименование обновит место у всех вещей: {things(affected)}.
</p>
)}
<Row>
<span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
<span className="inline-flex items-center gap-1 rounded-md bg-[#e6edf0] px-2 py-1 text-[11px] font-semibold text-[#244050] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={icon} size={12} />
{name.trim() || 'Название'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={submit}>
{initial ? 'Сохранить место' : 'Добавить место'}
</Btn>
</div>
);
}
function LocationDeleteSheet({ state }: { state: Extract<SheetState, { type: 'location-delete' }> }) {
const { locations, items, locationIconOf, deleteLocation, closeSheet } = useApp();
const name = state.name;
const others = locations.filter((l) => l !== name);
const [moveTo, setMoveTo] = useState(others.includes('Дом') ? 'Дом' : others[0] ?? 'Дом');
const affected = items.filter((i) => i.location === name);
if (name === 'Дом') {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">«Дом» — базовое место по умолчанию, его нельзя удалить. Остальные места удаляются с переносом вещей.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
if (!others.length) {
return (
<div className="space-y-3">
<Row className="bg-trail-100">
<AlertTriangle size={22} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-trail-700">Это последнее место — удалить его нельзя. Сначала добавьте другое.</p>
</Row>
<Btn block onClick={closeSheet}>Понятно</Btn>
</div>
);
}
return (
<div className="space-y-3">
<Row>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6edf0] text-[#2b4c5e] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={locationIconOf(name)} size={19} />
</span>
<div>
<p className="text-sm font-bold text-pine-950">{name}</p>
<p className="text-xs font-semibold text-mute-2">{things(affected.length)} в базе</p>
</div>
</Row>
{affected.length > 0 ? (
<>
<p className="text-xs leading-relaxed text-mute-2">Вещи не пропадут — выберите, куда их перенести:</p>
<div className="grid grid-cols-2 gap-2">
{others.map((l) => {
const on = moveTo === l;
return (
<button
key={l}
onClick={() => setMoveTo(l)}
className={cx('flex h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95',
on
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8]'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]')}
>
<Icon name={locationIconOf(l)} size={15} />
<span className="min-w-0 flex-1 truncate text-left">{l}</span>
{on && <Check size={14} strokeWidth={3} />}
</button>
);
})}
</div>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteLocation(name, moveTo); closeSheet(); }}>
Удалить и перенести {things(affected.length)}
</Btn>
</>
) : (
<>
<p className="text-xs text-mute-2">В этом месте нет вещей — его можно удалить безопасно.</p>
<Btn block variant="danger" icon={Trash2} onClick={() => { deleteLocation(name, moveTo); closeSheet(); }}>Удалить место</Btn>
</>
)}
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
function BulkCategorySheet({ state }: { state: Extract<SheetState, { type: 'bulk-category' }> }) {
const { categories, bulkCategory, closeSheet } = useApp();
return (
<div className="space-y-2">
<p className="text-xs text-mute-2">Перенести {things(state.ids.length)} в категорию:</p>
{categories.map((c) => {
const p = palette(c.color);
return (
<button key={c.id} onClick={() => { bulkCategory(state.ids, c.id); closeSheet(); }} className="flex h-12 w-full items-center gap-3 rounded-xl border-2 border-paper-200 bg-surface px-3 transition hover:border-pine-300 active:scale-[.98]">
<span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
<Icon name={c.icon} size={16} />
</span>
<span className="flex-1 text-left text-sm font-bold text-pine-950">{c.name}</span>
</button>
);
})}
</div>
);
}
function ArchiveSheet() {
const { trips, items, loadTrip, deleteTrip, categoryOf, closeSheet, openSheet } = useApp();
const [openId, setOpenId] = useState<string | null>(trips[0]?.id ?? null);
const takenCount = items.filter((i) => i.toTake).length;
if (!trips.length) {
return (
<Row className="flex-col items-start gap-1">
<p className="font-display text-sm font-bold text-pine-900">Архив пуст</p>
<p className="text-xs leading-relaxed text-mute-2">Завершите поездку — её список и выводы появятся здесь и станут шаблоном для новых сборов.</p>
</Row>
);
}
return (
<div className="space-y-2.5">
{takenCount > 0 && (
<p className="rounded-xl bg-paper-100 p-2.5 text-[11px] leading-relaxed text-mute-2">
Загрузка добавит вещи к текущим сборам (сейчас отмечено {takenCount}) — ничего не потеряется.
</p>
)}
{trips.map((t) => {
const open = openId === t.id;
const list = t.snapshot && t.snapshot.length
? t.snapshot
: t.itemIds.map((id) => {
const i = items.find((x) => x.id === id);
return i
? { id: i.id, name: i.name, category: i.category, subCategory1: i.subCategory1, subCategory2: i.subCategory2, location: i.location }
: { id, name: 'Вещь удалена из каталога', category: '', subCategory1: undefined, subCategory2: undefined, location: '' };
});
return (
<div key={t.id} className={cx('overflow-hidden rounded-2xl border-2 bg-surface transition-colors', open ? 'border-pine-300' : 'border-paper-200')}>
<button onClick={() => setOpenId(open ? null : t.id)} aria-expanded={open} className="flex w-full items-start gap-2.5 p-3 text-left">
<span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', open ? 'bg-pine-600 text-white' : 'bg-pine-100 text-pine-500')}>
<Archive size={17} />
</span>
<span className="min-w-0 flex-1">
<span className="block truncate text-[14px] font-bold text-pine-950">{t.title}</span>
<span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-mute-2">
<span className="flex items-center gap-1"><Calendar size={11} />{fmtRange(t.dateFrom, t.dateTo, true)}</span>
<span className="rounded-full bg-paper-100 px-1.5 py-0.5 text-pine-500">{things(t.itemIds.length)}</span>
</span>
{!open && t.comment && <span className="mt-1 line-clamp-2 block text-[11px] italic leading-snug text-mute-1">{t.comment}</span>}
</span>
</button>
{open && (
<div className="anim-rise space-y-2.5 px-3 pb-3">
{t.destination && <p className="text-[11px] font-bold text-pine-500">{t.destination}</p>}
{t.comment && <p className="whitespace-pre-line rounded-xl bg-paper-100 p-2.5 text-xs italic leading-relaxed text-mute-3">«{t.comment}»</p>}
<div className="nice-scroll max-h-56 space-y-1 overflow-y-auto pr-1">
{list.map((s, i) => {
const c = categoryOf(s.category);
const cp = palette(c.color);
const subLabel = [s.subCategory1, s.subCategory2].filter(Boolean).join(' · ');
return (
<div key={s.id + '-' + i} className="flex items-center gap-2 rounded-lg bg-paper-100/70 px-2 py-1.5">
<span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={c.icon} size={12} />
</span>
<span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-pine-900">{s.name}</span>
{subLabel && <span className="shrink-0 rounded bg-pine-100 px-1.5 text-[10px] font-semibold text-pine-800">{subLabel}</span>}
{s.location && <span className="shrink-0 text-[10px] font-semibold text-mute-1">{s.location}</span>}
</div>
);
})}
</div>
<Btn block icon={Download} onClick={() => { loadTrip(t); closeSheet(); }}>Загрузить этот список в новые сборы</Btn>
<Btn block size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
onClick={() => openSheet({
type: 'confirm',
title: 'Удалить поездку?',
text: '«' + t.title + '» исчезнет из архива вместе с комментарием. Каталог вещей не изменится.',
confirmLabel: 'Удалить из архива',
danger: true,
onConfirm: () => deleteTrip(t.id)
})}>
Удалить из архива
</Btn>
</div>
)}
</div>
);
})}
</div>
);
}
function FinishSheet() {
const { trip, items, finishTrip, closeSheet } = useApp();
const taken = items.filter((i) => i.toTake);
const packed = taken.filter((i) => i.packed).length;
const [title, setTitle] = useState(trip.destination || '');
const [comment, setComment] = useState('');
const [busy, setBusy] = useState(false);
const valid = title.trim().length > 0 && taken.length > 0;
const append = (t: string) => setComment((c) => (c ? c.replace(/\\s*$/, '') + '\\n' + t : t));
return (
<div className="space-y-3.5">
<Row>
<span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Flag size={20} /></span>
<div className="min-w-0 text-xs font-semibold text-mute-2">
<p className="truncate text-sm font-bold text-pine-950">{fmtRange(trip.dateFrom, trip.dateTo, true)}</p>
<p>собрано {packed} из {taken.length} · в архив попадут все {taken.length}</p>
</div>
</Row>
<Field label="Название поездки">
<Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Выходные на Волге" />
</Field>
<div>
<Field label="Выводы по итогам" hint="что пригодилось, что забыли">
<Textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Гермомешки — обязательно. Забыли запасные носки…" />
</Field>
<div className="mt-1.5 flex gap-1.5">
<button onClick={() => append('Пригодилось: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-pine-500 transition hover:bg-pine-100 active:scale-95">+ Что пригодилось</button>
<button onClick={() => append('Забыли: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">+ Что забыли</button>
</div>
</div>
{packed < taken.length && (
<p className="flex items-start gap-1.5 text-xs leading-relaxed text-mute-2">
<AlertTriangle size={14} className="mt-0.5 shrink-0 text-trail-600" />
Не всё отмечено как «Взяли» — это нормально: в архив сохраняется весь список поездки.
</p>
)}
<Btn block size="lg" disabled={!valid || busy} onClick={async () => {
setBusy(true);
await finishTrip(title.trim(), comment.trim());
setBusy(false);
closeSheet();
}}>
{busy ? <Spinner size={17} /> : null}
Сохранить в архив и очистить текущие сборы
</Btn>
<p className="text-center text-[11px] leading-relaxed text-mute-1">
Каталог останется, статусы поездки сбросятся, у взятых вещей счётчик поездок вырастет на 1. В репозитории обновятся catalog.json и history.json, папка events/ очистится.
</p>
</div>
);
}
function ProfileSheet() {
const { users, me, setMe, addUser, items, closeSheet, gh } = useApp();
const [creating, setCreating] = useState(!me);
const [name, setName] = useState('');
const [color, setColor] = useState<ColorKey>('amber');
const dup = users.some((u) => u.name.toLowerCase() === name.trim().toLowerCase());
const valid = name.trim().length > 0 && !dup;
const p = palette(color);
return (
<div className="space-y-3">
{!creating && (
<>
<p className="text-xs leading-relaxed text-mute-2">
От выбора зависят фильтр «Мои», кнопка «Я возьму» и имя на галочке «Взяли».
{gh ? ' Профиль синхронизируется с семьёй через GitHub.' : ' Профиль хранится на этом устройстве.'}
</p>
{users.map((u) => {
const on = me?.id === u.id;
const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
return (
<button
key={u.id}
onClick={() => { setMe(u.id); closeSheet(); }}
className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}
>
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>
<Check size={13} strokeWidth={3.5} />
</span>
</button>
);
})}
<Btn block variant="outline" icon={UserPlus} onClick={() => setCreating(true)}>Создать свой профиль</Btn>
</>
)}
{creating && (
<div className="space-y-3.5">
<Field label="Имя">
<Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Брат" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такой участник уже есть</p>}
</Field>
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет бейджа · {COLOR_NAMES[color]}</label>
<ColorPicker value={color} onChange={setColor} />
</div>
<Row>
<span className="text-xs font-semibold text-mute-2">Так будет выглядеть бейдж:</span>
<span className="flex h-8 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
<Avatar user={{ id: 'preview', name: name.trim() || 'Имя', color }} size={22} />
{name.trim() || 'Имя'}
</span>
</Row>
<Btn block size="lg" icon={UserPlus} disabled={!valid} onClick={() => { addUser(name.trim(), color); closeSheet(); }}>
Добавить участника
</Btn>
{users.length > 0 && <Btn block variant="ghost" onClick={() => setCreating(false)}>Выбрать существующего</Btn>}
</div>
)}
</div>
);
}
function SyncSheet() {
const { gh, sync, pending, connect, disconnect, initRepository, syncNow, online, trips, items, categories, openSheet } = useApp();
const [owner, setOwner] = useState(gh?.owner ?? '');
const [repo, setRepo] = useState(gh?.repo ?? '');
const [token, setToken] = useState(gh?.token ?? '');
const [busy, setBusy] = useState(false);
const [error, setError] = useState<string | null>(null);
const valid = owner.trim().length > 0 && repo.trim().length > 0 && token.trim().length > 10;
const doConnect = async () => {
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
return (
<div className="space-y-3.5">
<Row className="items-start">
<span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Github size={20} /></span>
<div className="min-w-0 text-xs leading-relaxed text-mute-2">
<p className="text-sm font-bold text-pine-950">{gh ? gh.owner + '/' + gh.repo : 'Локальный режим'}</p>
<p>{gh ? 'Обновление: ' + fmtAgo(sync.lastSync) + ' · в очереди ' + pending : 'Всё работает офлайн. Подключите закрытый репозиторий, чтобы собираться вместе.'}</p>
</div>
</Row>
{sync.needsInit && (
<div className="space-y-2 rounded-xl border-2 border-trail-500/40 bg-trail-100 p-3">
<p className="text-xs font-bold leading-relaxed text-trail-700">
В репозитории нет catalog.json. Создать структуру из текущих данных ({things(items.length)}, категорий: {categories.length}, поездок в архиве: {trips.length})?
</p>
<Btn block size="sm" icon={FolderGit2} onClick={() => void initRepository()}>Инициализировать репозиторий</Btn>
</div>
)}
<Field label="Репозиторий" hint="формат owner/repo">
<div className="grid grid-cols-2 gap-2">
<Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="user" aria-label="Владелец репозитория" />
<Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="trip-data" aria-label="Название репозитория" />
</div>
</Field>
<Field label="Personal Access Token" hint="fine-grained, Contents: Read and write">
<div className="relative">
<KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
<Input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className="pl-9" autoComplete="off" />
</div>
</Field>
{(error || sync.error) && (
<p className="flex items-start gap-1.5 rounded-xl bg-danger-soft p-2.5 text-xs font-semibold leading-relaxed text-danger-ink">
<AlertTriangle size={14} className="mt-0.5 shrink-0" />{error ?? sync.error}
</p>
)}
<Btn block size="lg" disabled={!valid || busy} onClick={() => void doConnect()}>
{busy ? <Spinner size={17} /> : <Github size={17} />}
{gh ? 'Переподключить' : 'Подключить GitHub'}
</Btn>
{gh && (
<div className="grid grid-cols-2 gap-2">
<Btn variant="soft" disabled={!online || sync.phase === 'syncing'} onClick={() => void syncNow()}>Обновить сейчас</Btn>
<Btn variant="ghost" className="text-danger-ink hover:bg-danger-soft" onClick={disconnect}>Отключить</Btn>
</div>
)}
{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить участника (Ссылка и QR)
</Btn>
)}
<div className="space-y-1.5 rounded-xl bg-paper-100 p-3 text-[11px] leading-relaxed text-mute-2">
<p className="font-bold text-pine-800">Синхронизация без конфликтов</p>
<p>Каждое действие — отдельный файл events/&#123;timestamp&#125;_&#123;user&#125;_&#123;id&#125;.json. Общие файлы никто не перезаписывает.</p>
<p>Чтение: catalog.json + users.json + history.json + все события по времени. Кнопка «Обновить» и автопроверка каждые 15 секунд на «Сборах».</p>
<p>Завершение поездки сжимает каталог, пишет архив и очищает events/. Токен хранится только в IndexedDB этого устройства.</p>
</div>
</div>
);
}
function ConfirmSheet({ state }: { state: Extract<SheetState, { type: 'confirm' }> }) {
const { closeSheet } = useApp();
return (
<div className="space-y-3">
<Row className={state.danger ? 'bg-danger-soft' : 'bg-trail-100'}>
<AlertTriangle size={22} className={cx('shrink-0', state.danger ? 'text-danger-mid' : 'text-trail-600')} />
<p className={cx('text-sm leading-relaxed', state.danger ? 'text-danger-ink' : 'text-trail-700')}>{state.text}</p>
</Row>
<Btn block variant={state.danger ? 'danger' : 'primary'} onClick={() => { state.onConfirm(); closeSheet(); }}>{state.confirmLabel}</Btn>
<Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
</div>
);
}
const TITLES: Record<SheetState['type'], string> = {
item: 'Вещь',
assign: 'Кто возьмёт?',
category: 'Категория',
'category-delete': 'Удалить категорию?',
subcategory: 'Подкатегория',
'subcategory-delete': 'Удалить подкатегорию?',
location: 'Место хранения',
'location-delete': 'Удалить место?',
'bulk-category': 'Перенести в категорию',
archive: 'История поездок',
finish: 'Завершить поездку',
sync: 'Синхронизация с GitHub',
invite: 'Пригласить участника',
profile: 'Кто сейчас собирается?',
confirm: 'Подтвердите действие'
};
export function SheetHost() {
const { sheet, sheetKey, closeSheet } = useApp();
const [cached, setCached] = useState<SheetState | null>(sheet);
const [cachedKey, setCachedKey] = useState(sheetKey);
useEffect(() => {
if (sheet) { setCached(sheet); setCachedKey(sheetKey); }
}, [sheet, sheetKey]);
const s = sheet ?? cached;
const title = useMemo(() => {
if (!s) return '';
if (s.type === 'item') return s.id ? 'Изменить вещь' : 'Новая вещь';
if (s.type === 'category') return s.id ? 'Изменить категорию' : 'Новая категория';
if (s.type === 'subcategory') return 'Подкатегория ' + s.level + ' — переименовать';
if (s.type === 'location') return s.name ? 'Место хранения — изменить' : 'Новое место';
if (s.type === 'confirm') return s.title;
return TITLES[s.type];
}, [s]);
let body: ReactNode = null;
if (s) {
const key = s.type + '-' + cachedKey;
if (s.type === 'item') body = <ItemSheet key={key} state={s} />;
else if (s.type === 'assign') body = <AssignSheet key={key} state={s} />;
else if (s.type === 'category') body = <CategorySheet key={key} state={s} />;
else if (s.type === 'category-delete') body = <CategoryDeleteSheet key={key} state={s} />;
else if (s.type === 'subcategory') body = <SubCategorySheet key={key} state={s} />;
else if (s.type === 'subcategory-delete') body = <SubCategoryDeleteSheet key={key} state={s} />;
else if (s.type === 'location') body = <LocationSheet key={key} state={s} />;
else if (s.type === 'location-delete') body = <LocationDeleteSheet key={key} state={s} />;
else if (s.type === 'bulk-category') body = <BulkCategorySheet key={key} state={s} />;
else if (s.type === 'archive') body = <ArchiveSheet key={key} />;
else if (s.type === 'finish') body = <FinishSheet key={key} />;
else if (s.type === 'profile') body = <ProfileSheet key={key} />;
else if (s.type === 'sync') body = <SyncSheet key={key} />;
else if (s.type === 'invite') body = <InviteSheet key={key} />;
else if (s.type === 'confirm') body = <ConfirmSheet key={key} state={s} />;
}
return (
<Sheet open={Boolean(sheet)} onClose={closeSheet} title={title}>
{body}
</Sheet>
);
}
`);

/* ═══════════════ src/screens/CatalogScreen.tsx (сворачивание фильтров + иконки мест) ═══════════════ */
write('src/screens/CatalogScreen.tsx', `
import { useMemo, useState } from 'react';
import {
ArrowDownUp, Bookmark, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,
ListChecks, MapPin, Plus, Search, Tag, Trash2, X
} from 'lucide-react';
import { useApp } from '../store';
import type { CatalogSort, Category } from '../types';
import { palette } from '../theme';
import { Btn, Chip, EmptyState, FilterToggle, Icon, IconBtn, LocChip, Select, Sheet, SubChip } from '../components/ui';
import { CatalogRow } from '../components/ItemRow';
import { cx, things } from '../utils/format';
const uniqSorted = (values: (string | undefined)[]): string[] =>
[...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'ru'));
export function CatalogScreen({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
const {
items, categories, locations, locationIconOf, views, saveView, deleteView,
setTake, openSheet, bulkTake, bulkDelete
} = useApp();
const [category, setCategory] = useState('all');
const [sub1, setSub1] = useState('all');
const [sub2, setSub2] = useState('all');
const [location, setLocation] = useState('all');
const [sort, setSort] = useState<CatalogSort>('category');
/* 1.0.8: панель фильтров можно свернуть кнопкой рядом с поиском. */
const [filtersOpen, setFiltersOpen] = useState(true);
const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const [selectMode, setSelectMode] = useState(false);
const [selected, setSelected] = useState<string[]>([]);
const [saveOpen, setSaveOpen] = useState(false);
const [viewName, setViewName] = useState('');
const baseFiltered = useMemo(() => {
const q = query.trim().toLowerCase();
return items.filter((i) => {
const hay = (i.name + ' ' + i.note + ' ' + i.location + ' ' + (i.code ?? '') + ' ' +
(i.subCategory1 ?? '') + ' ' + (i.subCategory2 ?? '')).toLowerCase();
const okQ = !q || hay.includes(q);
const okC = category === 'all' || i.category === category;
const okL = location === 'all' || i.location === location;
return okQ && okC && okL;
});
}, [items, query, category, location]);
const filtered = useMemo(() => baseFiltered.filter((i) =>
(sub1 === 'all' || (i.subCategory1 ?? '') === sub1) &&
(sub2 === 'all' || (i.subCategory2 ?? '') === sub2)
), [baseFiltered, sub1, sub2]);
const catScoped = useMemo(() => items.filter((i) => category === 'all' || i.category === category), [items, category]);
const sub1Options = useMemo(() => uniqSorted(catScoped.map((i) => i.subCategory1)), [catScoped]);
const sub2Options = useMemo(() => uniqSorted(catScoped.map((i) => i.subCategory2)), [catScoped]);
const sub1Base = useMemo(() => baseFiltered.filter((i) => sub2 === 'all' || (i.subCategory2 ?? '') === sub2), [baseFiltered, sub2]);
const sub2Base = useMemo(() => baseFiltered.filter((i) => sub1 === 'all' || (i.subCategory1 ?? '') === sub1), [baseFiltered, sub1]);
const countSub1 = (v: string) => sub1Base.filter((i) => (i.subCategory1 ?? '') === v).length;
const countSub2 = (v: string) => sub2Base.filter((i) => (i.subCategory2 ?? '') === v).length;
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
const filtersActive = Boolean(query.trim()) || category !== 'all' || sub1 !== 'all' || sub2 !== 'all' || location !== 'all' || sort !== 'category';
const takenCount = items.filter((i) => i.toTake).length;
const toggleGroup = (id: string) => setCollapsed((m) => ({ ...m, [id]: !m[id] }));
const toggleAll = () => setCollapsed(allCollapsed ? {} : Object.fromEntries(groups.map((g) => [g.id, true])));
const toggleSelect = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const exitSelect = () => { setSelectMode(false); setSelected([]); };
const resetFilters = () => {
setQuery(''); setCategory('all'); setSub1('all'); setSub2('all');
setLocation('all'); setSort('category'); setCollapsed({});
};
const pickCategory = (id: string) => {
setCategory(id);
setSub1('all');
setSub2('all');
setCollapsed((m) => (id === 'all' ? m : { ...m, [id]: false }));
};
const applyView = (id: string) => {
const v = views.find((x) => x.id === id);
if (!v) return;
setQuery(v.query);
setCategory(v.category);
setSub1(v.sub1 ?? 'all');
setSub2(v.sub2 ?? 'all');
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
{/* Поиск + компактная кнопка сворачивания фильтров справа. */}
<div className="flex items-center gap-2">
<div className="relative min-w-0 flex-1">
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
<FilterToggle open={filtersOpen} active={filtersActive} onClick={() => setFiltersOpen((v) => !v)} />
</div>
{/* Сворачиваемая панель: сортировка + все ленты чипов + сохранённые виды. */}
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', filtersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', filtersOpen ? 'visible opacity-100' : 'invisible opacity-0')}>
<div className="mt-2 flex min-w-0 items-center gap-2" title="Сортировка списка">
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-paper-200 bg-surface text-mute-2" aria-hidden="true">
<ArrowDownUp size={15} />
</span>
<div className="relative min-w-0 flex-1">
<Select value={sort} onChange={(e) => setSort(e.target.value as CatalogSort)} aria-label="Сортировка" className="w-full min-w-0 max-w-full pr-9">
<option value="popular">По популярности</option>
<option value="take">Сначала в поездке</option>
<option value="name">По названию</option>
<option value="category">По категориям</option>
<option value="location">По месту хранения</option>
</Select>
<ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mute-1" />
</div>
<span className="shrink-0 rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-mute-2" aria-label="Найдено вещей">
{sorted.length}
</span>
</div>
<div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4" role="group" aria-label="Категории">
<Chip active={category === 'all'} onClick={() => pickCategory('all')} count={items.length} icon="tag">Все</Chip>
{categories.map((c) => (
<Chip key={c.id} active={category === c.id} icon={c.icon} count={items.filter((i) => i.category === c.id).length}
onClick={() => pickCategory(c.id)}>
{c.name}
</Chip>
))}
</div>
{sub1Options.length > 0 && (
<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Подкатегория 1">
<Tag size={13} className="shrink-0 text-pine-400" />
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
<SubChip active={sub1 === 'all'} label="Все" count={sub1Base.length} onClick={() => setSub1('all')} />
{sub1Options.map((s) => (
<SubChip key={s} active={sub1 === s} label={s} count={countSub1(s)} onClick={() => setSub1(sub1 === s ? 'all' : s)} />
))}
</div>
</div>
)}
{sub2Options.length > 0 && (
<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Подкатегория 2">
<Layers size={13} className="shrink-0 text-pine-400" />
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
<SubChip active={sub2 === 'all'} label="Все" count={sub2Base.length} onClick={() => setSub2('all')} />
{sub2Options.map((s) => (
<SubChip key={s} active={sub2 === s} label={s} count={countSub2(s)} onClick={() => setSub2(sub2 === s ? 'all' : s)} />
))}
</div>
</div>
)}
<div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Места хранения">
<MapPin size={13} className="shrink-0 text-mute-1" />
<div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
<LocChip active={location === 'all'} onClick={() => setLocation('all')} icon="pin">Везде</LocChip>
{locations.map((l) => (
<LocChip key={l} active={location === l} icon={locationIconOf(l)}
count={items.filter((i) => i.location === l).length} onClick={() => setLocation(l)}>
{l}
</LocChip>
))}
</div>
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
</div>
</div>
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
подкатегории «{sub1 === 'all' ? 'Все' : sub1}» / «{sub2 === 'all' ? 'Все' : sub2}»,
место «{location === 'all' ? 'Везде' : location}» и сортировку.
</p>
<input
autoFocus
value={viewName}
onChange={(e) => setViewName(e.target.value)}
placeholder="Например: Гараж · не в поездке"
className="h-12 w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 outline-none focus:border-pine-500"
/>
<Btn block disabled={!viewName.trim()} onClick={() => {
saveView({ name: viewName.trim(), query, category, sub1, sub2, location, sort });
setSaveOpen(false);
}}>
Сохранить вид
</Btn>
</div>
</Sheet>
</>
);
}
`);

/* ═══════════════ src/screens/PackScreen.tsx (сворачивание фильтров + иконки мест) ═══════════════ */
write('src/screens/PackScreen.tsx', `
import { useMemo, useRef, useState } from 'react';
import {
Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, Layers, MapPin, Plus, Sailboat, Tag, UserCheck, Users, X
} from 'lucide-react';
import { useApp } from '../store';
import { palette } from '../theme';
import { Btn, EmptyState, FilterToggle, HashChip, ProgressTrail, Segmented, SubChip } from '../components/ui';
import { PackRow } from '../components/ItemRow';
import { TripWeather } from '../components/TripWeather';
import { useFlip } from '../utils/useFlip';
import { cx, plural, things } from '../utils/format';
import type { Item } from '../types';
type PackFilter = 'all' | 'mine' | 'none';
const uniqSorted = (values: (string | undefined)[]): string[] =>
[...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'ru'));
export function PackScreen({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const {
items, categories, users, me, locations, locationIconOf, trips,
categoryOf, setPacked, bulkPack, openSheet
} = useApp();
const [filter, setFilter] = useState<PackFilter>('all');
const [tagCats, setTagCats] = useState<string[]>([]);
const [tagSub1, setTagSub1] = useState<string[]>([]);
const [tagSub2, setTagSub2] = useState<string[]>([]);
const [tagLocs, setTagLocs] = useState<string[]>([]);
/* 1.0.8: блок фильтров под прогресс-баром можно свернуть. */
const [filtersOpen, setFiltersOpen] = useState(true);
const [collapsedPacked, setCollapsedPacked] = useState(false);
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const scrollRaf = useRef(0);
const taken = items.filter((i) => i.toTake);
const packedTotal = taken.filter((i) => i.packed).length;
const total = taken.length;
const done = total > 0 && packedTotal === total;
const activeCats = tagCats.filter((id) => categories.some((c) => c.id === id));
const hashOn = activeCats.length > 0 || tagSub1.length > 0 || tagSub2.length > 0 || tagLocs.length > 0;
const filtersActive = filter !== 'all' || hashOn;
const catOk = (cat: string) => !activeCats.length || activeCats.includes(cat);
const sub1Ok = (i: Item) => !tagSub1.length || tagSub1.includes(i.subCategory1 ?? '');
const sub2Ok = (i: Item) => !tagSub2.length || tagSub2.includes(i.subCategory2 ?? '');
const locOk = (loc: string) => !tagLocs.length || tagLocs.includes(loc);
const segOk = (i: Item) => (filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo);
const hashBase = taken.filter((i) => catOk(i.category) && sub1Ok(i) && sub2Ok(i) && locOk(i.location));
const counts = {
all: hashBase.length,
mine: hashBase.filter((i) => i.assignedTo === me?.id).length,
none: hashBase.filter((i) => !i.assignedTo).length
};
const subScope = taken.filter((i) => catOk(i.category));
const sub1Options = uniqSorted(subScope.map((i) => i.subCategory1));
const sub2Options = uniqSorted(subScope.map((i) => i.subCategory2));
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
const tagLabel = [
...activeCats.map((id) => '#' + categoryOf(id).name),
...tagSub1.map((s) => '#' + s),
...tagSub2.map((s) => '#' + s),
...tagLocs.map((l) => '#' + l)
].join(' + ');
const flipKey = active.map((i) => i.id).join('|') + '#' +
(collapsedPacked ? '' : packedList.map((i) => i.id).join('|')) + '#' +
(noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagSub1.join(',') + '#' + tagSub2.join(',') + '#' + tagLocs.join(',');
const flip = useFlip(flipKey);
const onScroll = () => {
if (scrollRaf.current) return;
scrollRaf.current = requestAnimationFrame(() => { scrollRaf.current = 0; flip.measure(); });
};
const clearTags = () => { setTagCats([]); setTagSub1([]); setTagSub2([]); setTagLocs([]); };
const toggleCat = (id: string) => setTagCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const toggleSub1 = (v: string) => setTagSub1((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
const toggleSub2 = (v: string) => setTagSub2((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
const toggleLoc = (l: string) => setTagLocs((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));
const catCount = (id: string) => taken.filter((i) => i.category === id && sub1Ok(i) && sub2Ok(i) && segOk(i) && locOk(i.location)).length;
const sub1Count = (v: string) => taken.filter((i) => (i.subCategory1 ?? '') === v && catOk(i.category) && sub2Ok(i) && segOk(i) && locOk(i.location)).length;
const sub2Count = (v: string) => taken.filter((i) => (i.subCategory2 ?? '') === v && catOk(i.category) && sub1Ok(i) && segOk(i) && locOk(i.location)).length;
const locCount = (l: string) => taken.filter((i) => i.location === l && catOk(i.category) && sub1Ok(i) && sub2Ok(i) && segOk(i)).length;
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
<div className="flex shrink-0 items-center gap-2">
{total === 0 ? (
<span className="rounded-full bg-paper-100 px-2.5 py-1 text-xs font-bold text-mute-1">список пуст</span>
) : done ? (
<span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sailboat size={13} />Готово!</span>
) : (
<span className="rounded-full bg-trail-100 px-2.5 py-1 text-xs font-bold text-trail-700">осталось {total - packedTotal}</span>
)}
<FilterToggle size="sm" open={filtersOpen} active={filtersActive} onClick={() => setFiltersOpen((v) => !v)} />
</div>
</div>
<ProgressTrail packed={packedTotal} total={total} done={done} />
{/* Сворачиваемый блок: Все / Мои / Ничьи + ленты хештегов. */}
<div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', filtersOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
<div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', filtersOpen ? 'visible opacity-100' : 'invisible opacity-0')}>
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
{sub1Options.length > 0 && (
<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги подкатегории 1">
<Tag size={13} className="shrink-0 text-pine-400" />
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{sub1Options.map((s) => (
<SubChip key={s} active={tagSub1.includes(s)} label={s} count={sub1Count(s)} onClick={() => toggleSub1(s)} />
))}
</div>
</div>
)}
{sub2Options.length > 0 && (
<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги подкатегории 2">
<Layers size={13} className="shrink-0 text-pine-400" />
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{sub2Options.map((s) => (
<SubChip key={s} active={tagSub2.includes(s)} label={s} count={sub2Count(s)} onClick={() => toggleSub2(s)} />
))}
</div>
</div>
)}
<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги мест хранения">
<MapPin size={13} className="shrink-0 text-mute-1" />
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{locations.map((l) => (
<HashChip key={l} active={tagLocs.includes(l)} label={l} icon={locationIconOf(l)}
count={locCount(l)} fg="#2b4c5e" dot="#2b4c5e" onClick={() => toggleLoc(l)} />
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
</div>
</div>
{done && !hashOn && (
<div className="anim-rise mt-2 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink">
<Sailboat size={15} className="shrink-0 text-ok-mid" />Всё собрано — маршрут ждёт! Завершите поездку, чтобы сохранить список в архив.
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
`);

/* ═══════════════ src/screens/SettingsScreen.tsx (спойлеры + иконки мест + 1.0.8) ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
Archive, ChevronDown, Download, Flag, Github, GripVertical, Layers, Moon, Package, Palette, Pencil,
QrCode, Sun, Tag, Trash2, Upload, Users, Warehouse
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { palette } from '../theme';
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';
/* 1.0.8: длинные списки убраны в сворачиваемые спойлеры с количеством в заголовке. */
function Spoiler({ icon: I, title, count, children }: {
icon: LucideIcon; title: string; count?: number; children: ReactNode;
}) {
return (
<details className="group rounded-2xl border border-paper-200 bg-surface shadow-card">
<summary className="flex cursor-pointer select-none items-center gap-1.5 px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<I size={13} className="shrink-0" />
<span className="min-w-0 flex-1 truncate">{title}{count !== undefined ? ' · ' + count : ''}</span>
<ChevronDown size={15} className="ml-auto shrink-0 text-mute-1 transition-transform duration-300 group-open:rotate-180" />
</summary>
<div className="space-y-2 border-t border-paper-200 p-3">{children}</div>
</details>
);
}
export function SettingsScreen() {
const {
items, categories, users, me, trips, locations, locationIconOf, subCategories1, subCategories2,
theme, setTheme, gh, sync, pending, online, openSheet, setMe, deleteUser, reorderCategories,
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
const subCount = (level: 1 | 2, name: string) =>
items.filter((i) => (level === 2 ? i.subCategory2 : i.subCategory1) === name).length;
const subRow = (level: 1 | 2, name: string) => (
<div key={level + ':' + name} className="flex items-center gap-2 rounded-xl border border-pine-200/80 bg-pine-50/70 p-2">
<span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-pine-100 text-pine-600">
<Icon name="tag" size={15} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[13px] font-bold text-pine-900">{name}</p>
<p className="text-[10px] font-semibold text-pine-600">{things(subCount(level, name))}</p>
</div>
<IconBtn icon={Pencil} label={'Переименовать ' + name} onClick={() => openSheet({ type: 'subcategory', level, name })} />
<IconBtn icon={Trash2} label={'Удалить ' + name} tone="danger" onClick={() => openSheet({ type: 'subcategory-delete', level, name })} />
</div>
);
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
<Spoiler icon={Tag} title="Категории вещей" count={categories.length}>
<div className="space-y-2">
{shownCategories.map((c) => {
const p = palette(c.color);
const count = items.filter((i) => i.category === c.id).length;
return (
<div key={c.id}
data-cat-id={c.id}
onDragOver={(e) => { e.preventDefault(); moveDrag(c.id); }}
onDrop={endDrag}
className={cx('flex items-center gap-2 rounded-2xl border bg-surface p-2.5 transition',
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
Перетащите за ручку, чтобы изменить порядок. Иконку и цвет вы выбираете сами из 42 универсальных иконок.
При импорте CSV неизвестные категории создаются автоматически.
</p>
</Spoiler>
<Spoiler icon={Layers} title="Подкатегории" count={subCategories1.length + subCategories2.length}>
{subCategories1.length === 0 && subCategories2.length === 0 ? (
<p className="rounded-xl bg-paper-100 p-3 text-xs leading-relaxed text-mute-2">
Подкатегорий пока нет. Заполните «Подкатегория 1» и «Подкатегория 2» в карточке вещи —
например, Снасти / Катушки / Карп. После этого появятся фильтры в Каталоге и на Сборах.
</p>
) : (
<>
{subCategories1.length > 0 && (
<>
<p className="px-0.5 text-[10px] font-bold uppercase tracking-wider text-mute-1">Уровень 1 · например: Катушки, Стойки</p>
<div className="space-y-1.5">{subCategories1.map((s) => subRow(1, s))}</div>
</>
)}
{subCategories2.length > 0 && (
<>
<p className="px-0.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-mute-1">Уровень 2 · например: Карп, Фидер</p>
<div className="space-y-1.5">{subCategories2.map((s) => subRow(2, s))}</div>
</>
)}
</>
)}
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Переименование обновляет подкатегорию у всех вещей, удаление только очищает это поле —
сами вещи, категории и места хранения остаются на месте.
</p>
</Spoiler>
<Spoiler icon={Warehouse} title="Места хранения" count={locations.length}>
<div className="space-y-2">
{locations.map((l) => {
const count = items.filter((i) => i.location === l).length;
return (
<div key={l} className="flex items-center gap-2 rounded-2xl border border-paper-200 bg-surface p-2.5">
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6edf0] text-[#2b4c5e] dark:bg-[#1a2a33] dark:text-[#b8cdd9]">
<Icon name={locationIconOf(l)} size={19} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[14px] font-bold text-pine-950">{l}</p>
<p className="text-[11px] font-semibold text-mute-2">{things(count)} в базе</p>
</div>
<IconBtn icon={Pencil} label={'Изменить ' + l} onClick={() => openSheet({ type: 'location', name: l })} />
<IconBtn icon={Trash2} label={'Удалить ' + l} tone="danger" onClick={() => openSheet({ type: 'location-delete', name: l })} />
</div>
);
})}
</div>
<Btn block variant="outline" onClick={() => openSheet({ type: 'location' })}>Добавить место</Btn>
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Иконку места вы выбираете сами из 42 вариантов — никакой привязки к названию.
Переименование обновляет место у всех его вещей, а удаление переносит вещи в другое место.
</p>
</Spoiler>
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
<code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">ID;Название;Категория;Подкатегория 1;Подкатегория 2;Место хранения;Количество;Поездок;Комментарий</code>
<p className="mt-1.5 leading-relaxed">
ID — 5-значный номер: первые две цифры — блок категории, следующие две — хеш названия вещи,
последняя — порядковый номер дубля. Поэтому вещи одной категории и с похожими названиями стоят рядом.
Подкатегории читаются из колонок «Подкатегория 1» / «Подкатегория 2» (или sub1 / sub2);
старые файлы без этих колонок импортируются как раньше.
</p>
</details>
</div>
</section>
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
'Номер вещи (#42151) = блок категории + хеш названия + номер дубля: одна категория — свой блок тысяч.',
'42 универсальные иконки: одинаковый пикер для категорий и мест хранения, выбор сохраняется в данных.',
'Фильтры в Каталоге и на Сборах сворачиваются одной кнопкой — точка-индикатор показывает активный фильтр.',
'Две подкатегории на вещь (Снасти / Катушки / Карп) — отдельные ленты фильтров и хештеги.',
'Счётчик поездок растёт при завершении поездки; сортировка «По популярности» показывает самые ходовые вещи.',
'Автоотправка изменений — 1.5 секунды. «Обновить» работает в два шага: выгрузка очереди в events/, затем скачивание всех событий семьи.',
'Защита от кэша GitHub CDN: локальные события последних 90 секунд всегда подмешиваются к серверным — галочки не «прыгают» назад.',
'Погода: почасовые интервалы дождя, снега, грозы и шквала (от 15 м/с), диапазон температур в две строки.',
'iPhone: приложение зафиксировано по границам экрана, шапка ниже чёлки, меню выше Home Indicator.',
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
В дорогу · PWA 1.0.8 · офлайн-первый семейный чек-лист
</p>
</div>
);
}
`);

/* ═══════════════ PROJECT_PASSPORT.md (версия + блок ### v1.0.8) ═══════════════ */
const PASSPORT_BLOCK = [
  '### v1.0.8',
  '- iPhone full-screen: `viewport` с `maximum-scale=1, user-scalable=no, viewport-fit=cover`; контейнер приложения на мобильных — `fixed inset-0` (без пустой полосы снизу), на десктопе — прежняя «рамка телефона».',
  '- Safe-area вынесена в инлайновые стили: `TopBar` — `paddingTop: max(0.75rem, env(safe-area-inset-top))`, `BottomNav` — `paddingBottom: max(0.5rem, env(safe-area-inset-bottom))`.',
  '- Кнопка сворачивания фильтров (`SlidersHorizontal`) с точкой-индикатором: в Каталоге рядом с поиском, на Сборах — в строке прогресса; блок фильтров плавно сворачивается/разворачивается.',
  '- Универсальный пикер из 42 иконок (`PICKER_ICONS`) — один и тот же для категорий и мест хранения; никакой привязки иконок к словам и никаких новых зашитых мест.',
  '- Иконка места хранения хранится в данных: `CatalogFile.locationIcons`, события `location/add` (с `icon`), `location/icon`, перенос иконки при `location/rename`, очистка при `location/delete`; выбор в `LocationSheet`, отображение в `LocationChip`, чипах фильтров и Настройках.',
  '- Новый 5-значный ID: 1–2 цифры — блок категории (`10 + hash(catName) % 90`), 3–4 — хеш названия вещи (`hash(itemName) % 100`), 5-я — порядковый дубль (`1–9`, далее ближайший свободный код). Поддерживается до 90 категорий без коллизий.',
  '- Настройки: длинные списки «Категории вещей», «Подкатегории», «Места хранения» убраны в спойлеры `<details>` (закрыты по умолчанию) с количеством в заголовке.',
  '- Архитектурные инварианты сохранены: `RECENT_WINDOW = 90000` и слияние локальных событий в `pullRemote`, инлайновый градиент карточки погоды, PNG-иконки только через `node:zlib`, `size?: string | number` + `Number(size)`.',
  ''
].join('\n');

const FALLBACK_PASSPORT = [
  '# Паспорт проекта: PWA «В дорогу» (`trip`)',
  '',
  'Текущая стабильная версия: `1.0.7`',
  'Автор и владелец продукта: `Piker-dev`',
  'Стек: React 18, TypeScript, Vite, Tailwind CSS, `vite-plugin-pwa`, `idb-keyval` (IndexedDB), `lucide-react`, Open-Meteo API, GitHub REST API.',
  '',
  '## 1. Бизнес-описание и цели проекта',
  '«В дорогу» — офлайн-первое PWA для совместных сборов семьи или компании на рыбалку, в поход и путешествия.',
  '',
  '## 2. Текущий функционал (на версии `1.0.7`)',
  'Каталог вещей с подкатегориями, экран «Сборы», виджет погоды Open-Meteo, настройки, семейный доступ по ссылке и QR, архив поездок.',
  '',
  '## 3. Архитектурные решения и защита от известных багов (НЕ ЛОМАТЬ!)',
  '- Защита от кэша GitHub CDN: `RECENT_WINDOW = 90000`, `vd:recentEvents`, слияние локальных событий в `pullRemote`.',
  '- Кнопка «Обновить» (`syncNow`) — строго два шага: `flushQueue`, затем `pullRemote`. Автоотправка очереди — 1500 мс.',
  '- Карточка погоды: инлайновый `style` с градиентом `#1b4332 → #0f291e`, без классов `hero-bg` и `topo`.',
  '- PNG-иконки только через `node:zlib` (без `canvas` и `sharp`), сплошной фон `#1c4532`, `alpha = 255`.',
  '- iOS: `viewport-fit=cover`, `100dvh`, safe-area отступы шапки и таб-бара.',
  '- Иконки: `size?: string | number` и `Number(size)`.',
  '',
  '## 4. Регламент работы с LLM, управления контекстом и бэкапов',
  'Контекст для нового диалога: `PROJECT_PASSPORT.md` + `snapshot/snapshot-1.0.X.mjs`.',
  '',
  '## 5. Журнал версий (Changelog)',
  'Правило для LLM: при генерации любого нового патча обязательно добавляй блок новой версии сразу под этой строкой.',
  '',
  '### v1.0.7',
  '- Подкатегории вещей, приглушённая гамма фильтров, спойлеры и умные ID по названию.',
  '',
  '## Памятка по командам (Windows PowerShell)',
  'В PowerShell не поддерживается оператор `&&` — команды выполняются построчно.',
  ''
].join('\n');

function updatePassport() {
  const candidates = ['PROJECT_PASSPORT.md', 'snapshot/PROJECT_PASSPORT-1.0.7.md', 'PROJECT_PASSPORT-1.0.7.md'];
  let text = '';
  let source = '(создан заново)';
  for (const rel of candidates) {
    const p = path.join(ROOT, rel);
    if (fs.existsSync(p)) {
      text = fs.readFileSync(p, 'utf8');
      source = rel;
      break;
    }
  }
  if (!text) text = FALLBACK_PASSPORT;
  const before = text;

  text = text.replace(/(Текущая\s+стабильная\s+версия\s*:\s*`?)\d+\.\d+\.\d+(`?)/i, '$1' + VERSION + '$2');
  text = text.replace(/(Текущий\s+функционал\s*\(на\s+версии\s*`?)\d+\.\d+\.\d+(`?\))/i, '$1' + VERSION + '$2');

  const hasEntry = /(^|\n)[ \t]*#{0,6}[ \t]*v?1\.0\.8\b/.test(text);
  if (!hasEntry) {
    const headRe = /^.*5\.\s*Журнал версий.*$/m;
    const hm = headRe.exec(text);
    if (hm) {
      const start = hm.index + hm[0].length;
      const rest = text.slice(start);
      const entryRe = /(^|\n)[ \t]*#{0,6}[ \t]*v?\d+\.\d+\.\d+/;
      const em = entryRe.exec(rest);
      if (em) {
        const insertAt = start + em.index + (em[1] === '\n' ? 1 : 0);
        text = text.slice(0, insertAt) + PASSPORT_BLOCK + '\n' + text.slice(insertAt);
      } else {
        const memoIdx = text.indexOf('Памятка по командам', start);
        if (memoIdx > 0) {
          const lineStart = text.lastIndexOf('\n', memoIdx) + 1;
          text = text.slice(0, lineStart) + PASSPORT_BLOCK + '\n' + text.slice(lineStart);
        } else {
          text = text.slice(0, start) + '\n\n' + PASSPORT_BLOCK + text.slice(start);
        }
      }
    } else {
      text = text.replace(/\s*$/, '\n\n## 5. Журнал версий (Changelog)\n\n' + PASSPORT_BLOCK);
    }
  }

  const target = path.join(ROOT, 'PROJECT_PASSPORT.md');
  if (text !== before || !fs.existsSync(target)) {
    fs.writeFileSync(target, text.endsWith('\n') ? text : text + '\n', 'utf8');
    count++;
    console.log('  ~ PROJECT_PASSPORT.md (источник: ' + source + ')');
  } else {
    console.log('  = PROJECT_PASSPORT.md — уже актуален');
  }
}
updatePassport();

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const pickerCount = () => {
  const t = read('src/theme.ts');
  const m = /export const PICKER_ICONS = \[([\s\S]*?)\];/.exec(t);
  if (!m) return -1;
  return m[1].split(',').map((s) => s.trim()).filter(Boolean).length;
};
const checks = [
  ['index.html: viewport без зума + viewport-fit=cover',
    () => read('index.html').includes('maximum-scale=1, user-scalable=no, viewport-fit=cover')],
  ['App.tsx: fixed inset-0 контейнер приложения',
    () => read('src/App.tsx').includes('fixed inset-0 flex w-full flex-col overflow-hidden bg-paper-50')],
  ['Chrome.tsx: инлайновые safe-area отступы шапки и меню',
    () => {
      const t = read('src/components/Chrome.tsx');
      return t.includes("paddingTop: 'max(0.75rem, env(safe-area-inset-top))'") &&
             t.includes("paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))'");
    }],
  ['ui.tsx: FilterToggle (SlidersHorizontal) + size?: string | number',
    () => {
      const t = read('src/components/ui.tsx');
      return t.includes('export function FilterToggle') && t.includes('SlidersHorizontal') &&
             t.includes('size?: string | number');
    }],
  ['theme.ts: PICKER_ICONS ровно 42 иконки, без хардкода LOCATION_ICONS',
    () => pickerCount() === 42 && !read('src/theme.ts').includes('LOCATION_ICONS')],
  ['CatalogScreen: сворачивание фильтров + иконки мест из данных',
    () => {
      const t = read('src/screens/CatalogScreen.tsx');
      return t.includes('FilterToggle') && t.includes('filtersOpen') && t.includes('locationIconOf');
    }],
  ['PackScreen: сворачивание фильтров + иконки мест из данных',
    () => {
      const t = read('src/screens/PackScreen.tsx');
      return t.includes('FilterToggle') && t.includes('filtersOpen') && t.includes('locationIconOf');
    }],
  ['types + events: locationIcons и событие location/icon',
    () => read('src/types.ts').includes('locationIcons?: Record<string, string>') &&
          read('src/utils/events.ts').includes("case 'location/icon'")],
  ['events: ID = блок категории + пара вещи + дубль',
    () => {
      const t = read('src/utils/events.ts');
      return t.includes('export function categoryBlock') && t.includes('10 + (hashStr(norm(categoryName)) % 90)') &&
             t.includes('export function itemPair') && t.includes('hashStr(norm(itemName)) % 100');
    }],
  ['store: setLocationIcon / locationIconOf + защита от кэша CDN 90 с',
    () => {
      const t = read('src/store.tsx');
      return t.includes('setLocationIcon') && t.includes('locationIconOf') &&
             t.includes('RECENT_WINDOW = 90000') &&
             /sortEvents\(dedupe\(\[\.\.\.snap\.events, \.\.\.localEvents\]\)\)/.test(t);
    }],
  ['sheets: единая сетка иконок для категорий и мест',
    () => {
      const t = read('src/components/sheets.tsx');
      return t.includes('function IconGrid') && t.includes('PICKER_ICONS') &&
             t.includes('Иконка места · 42 варианта');
    }],
  ['SettingsScreen: спойлеры + подвал PWA 1.0.8',
    () => {
      const t = read('src/screens/SettingsScreen.tsx');
      return t.includes('function Spoiler') && t.includes('title="Категории вещей"') &&
             t.includes('title="Подкатегории"') && t.includes('title="Места хранения"') &&
             t.includes('PWA 1.0.8');
    }],
  ['Иконки: Number(size) и генератор PNG без canvas',
    () => read('src/components/FishingIcons.tsx').includes('Number(size)') &&
          !/from '(canvas|sharp|@napi-rs)/.test(read('scripts/generate-icons.mjs'))],
  ['package.json: версия 1.0.8', () => JSON.parse(read('package.json')).version === VERSION],
  ['PROJECT_PASSPORT.md: версия 1.0.8 и блок v1.0.8',
    () => {
      const t = read('PROJECT_PASSPORT.md');
      return /Текущая\s+стабильная\s+версия\s*:\s*`?1\.0\.8/.test(t) && /#{0,6}\s*v?1\.0\.8\b/.test(t);
    }]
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
console.log('Версия: ' + VERSION);
console.log('────────────────────────────────────────');
if (failed) {
  console.error('\n✗ Не прошло проверок: ' + failed + ' — проверьте отмеченные пункты вручную.');
  process.exit(1);
}
console.log('\nДальше (PowerShell — построчно):');
console.log('  npm run build      # tsc --noEmit пройдёт без ошибок типов');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('  node pack-context.mjs   # обновить капсулу snapshot/PROJECT_PASSPORT-1.0.8.md + snapshot-1.0.8.mjs');
console.log('\nЧто изменилось:');
console.log('  • iPhone: приложение зафиксировано по границам экрана, шапка ниже чёлки, меню выше Home Indicator.');
console.log('  • Фильтры сворачиваются одной кнопкой в Каталоге и на Сборах (точка = активный фильтр).');
console.log('  • 42 универсальные иконки: один пикер для категорий и мест хранения, выбор хранится в данных.');
console.log('  • ID вещи: блок категории + хеш названия + номер дубля (например 42151, 42152).');
console.log('  • Настройки: категории, подкатегории и места — в сворачиваемых спойлерах с количеством.');
console.log('  • PROJECT_PASSPORT.md обновлён: версия 1.0.8 и блок ### v1.0.8.\n');