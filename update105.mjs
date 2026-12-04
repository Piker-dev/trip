#!/usr/bin/env node
/*
 * update-1.0.5.mjs — обновление PWA «В дорогу» 1.0.4 → 1.0.5.
 * Запуск:  node update-1.0.5.mjs   (в корне проекта, рядом с package.json)
 *
 * 1. Иконка «Ретро Роза ветров»: 4 длинных луча + 4 диагональных, кремово-золотые грани,
 *    медальон с тёмной точкой; логотип шапки, icon.svg, favicon.svg, PNG 180/192/512/maskable.
 * 2. Каталог: компактная круглая FAB «+» (h-13 w-13), pb-24 у списка, новая подсказка.
 * 3. Цифровой 5-значный code вещи (+детерминированный хеш для старых), tripsCount,
 *    сортировка «По популярности», CSV с колонками ID и Поездок.
 * 4. Настройки: удаление участников, редактор мест хранения (добавить/переименовать/удалить).
 * 5. Версия 1.0.5; size?: string | number + Number(size) во всех иконках сохранены.
 *
 * Новых npm-пакетов не требуется.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'store.tsx'))) {
  console.error('Запустите update-1.0.5.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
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

console.log('\nВ дорогу — обновление до 1.0.5\n');

/* ═══════════════ package.json (версия 1.0.5) ═══════════════ */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
pkg.version = '1.0.5';
writeJson('package.json', pkg);

/* ═══════════════ tailwind.config.js (spacing 13 → h-13/w-13 для круглой FAB) ═══════════════ */
write('tailwind.config.js', `
const v = (n) => 'rgb(var(--c-' + n + ') / <alpha-value>)';
const scale = (p, keys) => Object.fromEntries(keys.map((k) => [k, v(p + '-' + k)]));
export default {
content: ['./index.html', './src/**/*.{ts,tsx}'],
theme: {
extend: {
/* 13 = 3.25rem (52px) — компактная круглая кнопка «+» в каталоге. */
spacing: { 13: '3.25rem' },
fontFamily: {
display: ['Unbounded', 'system-ui', 'sans-serif'],
sans: ['"Golos Text"', 'system-ui', 'sans-serif']
},
colors: {
paper: scale('paper', [50, 100, 200, 300, 400]),
pine: scale('pine', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
trail: scale('trail', [100, 300, 500, 600, 700]),
surface: v('surface'),
mute: scale('mute', [1, 2, 3]),
ok: scale('ok', ['soft', 'ink', 'mid']),
danger: scale('danger', ['soft', 'ink', 'mid']),
info: scale('info', ['soft', 'ink', 'mid'])
},
boxShadow: {
card: '0 1px 2px rgb(var(--c-pine-950) / 0.06), 0 8px 24px -18px rgb(var(--c-pine-950) / 0.28)'
}
}
},
plugins: []
};
`);

/* ═══════════════ src/types.ts (code/tripsCount, locations, popular, новые события и шторки) ═══════════════ */
write('src/types.ts', `
export type ColorKey = 'blue' | 'pink' | 'green' | 'amber' | 'violet' | 'cyan' | 'red' | 'lime';
export type ThemeMode = 'light' | 'dark';
export type Tab = 'catalog' | 'pack' | 'settings';
export interface Category { id: string; name: string; icon: string; color: ColorKey; }
export interface Item {
id: string;
/* Строго цифровой 5-значный номер вещи (10000–99999). Для старых вещей вычисляется из хеша id. */
code?: string;
name: string;
category: string;
location: string;
note: string;
quantity?: number;
/* Сколько раз вещь брали в поездки (увеличивается при завершении поездки). */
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
precip: number;
wind: number;
source: WeatherSource;
}
export interface WeatherBundle {
days: DayWeather[];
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

/* ═══════════════ src/utils/events.ts (code/tripsCount, места хранения, удаление участников) ═══════════════ */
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
/* Детерминированный 5-значный номер для старых вещей без code: постоянен между запусками. */
export function codeFromId(id: string): string {
let h = 5381;
for (let i = 0; i < id.length; i++) h = ((h * 33) ^ id.charCodeAt(i)) >>> 0;
return String(10000 + (h % 90000));
}
const validCode = (c: string | undefined): c is string => typeof c === 'string' && /^[1-9]\\d{4}$/.test(c);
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
/* Мягкая миграция иконок базовых категорий из 1.0.1 (compass → rod, droplet → worm). */
categories = categories.map((c) =>
c.id === 'tackle' && c.icon === 'compass' ? { ...c, icon: 'rod' } :
c.id === 'bait' && c.icon === 'droplet' ? { ...c, icon: 'worm' } : c
);
/* У каждой вещи — постоянный цифровой номер и счётчик поездок. */
items = items.map((i) => ({
...i,
code: validCode(i.code) ? i.code : codeFromId(i.id),
tripsCount: Math.max(0, Math.round(i.tripsCount ?? 0))
}));
items.forEach((i) => addLoc(locations, i.location));
return { items, categories, users, trip, locations };
}
export const eventFileName = (e: AppEvent): string =>
'events/' + e.timestamp + '_' + e.user + '_' + e.id + '.json';
`);

/* ═══════════════ src/utils/csv.ts (ID первым столбцом + Поездок) ═══════════════ */
write('src/utils/csv.ts', `
import type { Category, Item } from '../types';
import { uid } from './format';
const HEADER = ['ID', 'Название', 'Категория', 'Место хранения', 'Количество', 'Поездок', 'Комментарий'];
/* Кавычки экранируют всё: переносы строк, точки с запятой и сами кавычки внутри комментария. */
const esc = (v: string | number): string => '"' + String(v ?? '').replace(/"/g, '""') + '"';
export function buildCsv(items: Item[], categories: Category[]): string {
const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Разное';
const rows = items.map((i) =>
[i.code ?? '', i.name, nameOf(i.category), i.location, i.quantity ?? 1, i.tripsCount ?? 0, i.note ?? ''].map(esc).join(';')
);
return '\\uFEFF' + [HEADER.join(';'), ...rows].join('\\r\\n');
}
export function downloadCsv(filename: string, content: string): void {
const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export function parseCsv(text: string): string[][] {
const src = text.replace(/^\\uFEFF/, '');
const rows: string[][] = [];
let row: string[] = [];
let cur = '';
let quoted = false;
for (let i = 0; i < src.length; i++) {
const ch = src[i];
if (quoted) {
if (ch === '"') {
if (src[i + 1] === '"') { cur += '"'; i++; }
else quoted = false;
} else cur += ch;
} else if (ch === '"') quoted = true;
else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
else if (ch === '\\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
else if (ch !== '\\r') cur += ch;
}
if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
export interface CsvImport { items: Item[]; newCategories: Category[]; skipped: number; }
const ROTATION: Category['color'][] = ['cyan', 'violet', 'amber', 'lime', 'red', 'blue', 'pink', 'green'];
export function csvToItems(text: string, categories: Category[], usedCodes: Iterable<string> = []): CsvImport {
const rows = parseCsv(text);
if (!rows.length) return { items: [], newCategories: [], skipped: 0 };
const head = rows[0].map((h) => h.trim().toLowerCase());
const idxOf = (...names: string[]) => {
for (const n of names) {
const i = head.indexOf(n);
if (i >= 0) return i;
}
return -1;
};
const hasHeader = idxOf('название', 'name') >= 0;
/* Старые файлы без ID читаются тоже: колонки ищутся по заголовкам. */
const iCode = hasHeader ? idxOf('id', 'код', 'номер') : -1;
const iName = hasHeader ? idxOf('название', 'name') : 1;
const iCat = hasHeader ? idxOf('категория', 'category') : 0;
const iLoc = hasHeader ? idxOf('место хранения', 'storage', 'место') : 2;
const iQty = hasHeader ? idxOf('количество', 'кол-во', 'qty', 'quantity') : -1;
const iTrips = hasHeader ? idxOf('поездок', 'поездки', 'trips', 'tripscount') : -1;
const iNote = hasHeader ? idxOf('комментарий', 'заметка', 'note', 'comment') : 3;
const cell = (r: string[], i: number) => (i >= 0 ? String(r[i] ?? '').trim() : '');
const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
const newCategories: Category[] = [];
const catId = (name: string): string => {
const clean = name || 'Разное';
const key = clean.toLowerCase();
const found = byName.get(key);
if (found) return found;
const id = uid();
newCategories.push({ id, name: clean, icon: 'tag', color: ROTATION[newCategories.length % ROTATION.length] });
byName.set(key, id);
return id;
};
const used = new Set<string>(usedCodes);
let skipped = 0;
const items: Item[] = [];
for (const r of hasHeader ? rows.slice(1) : rows) {
const name = cell(r, iName);
if (!name) { skipped++; continue; }
const qtyRaw = Math.round(parseFloat(cell(r, iQty).replace(',', '.')));
const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.min(qtyRaw, 9999) : 1;
const tripsRaw = Math.round(parseFloat(cell(r, iTrips).replace(',', '.')));
const tripsCount = Number.isFinite(tripsRaw) && tripsRaw > 0 ? Math.min(tripsRaw, 9999) : 0;
const codeRaw = cell(r, iCode);
const code = /^[1-9]\\d{4}$/.test(codeRaw) && !used.has(codeRaw) ? codeRaw : undefined;
if (code) used.add(code);
items.push({
id: uid(),
code,
name,
category: catId(cell(r, iCat)),
location: cell(r, iLoc) || 'Дом',
note: cell(r, iNote),
quantity,
tripsCount,
toTake: false,
assignedTo: null,
packed: false,
packedBy: null
});
}
return { items, newCategories, skipped };
}
`);

/* ═══════════════ src/store.tsx (code/tripsCount, участники, места хранения) ═══════════════ */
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
import { applyEvents, createEvent, dedupe, eventFileName, sortEvents } from './utils/events';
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
days: [], fetchedAt: 0, label: '', lat: null, lon: null,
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
/* Уникальный цифровой 5-значный номер для новой вещи (10000–99999). */
const nextCode = useCallback((): string => {
const used = new Set(derived.items.map((i) => i.code).filter(Boolean) as string[]);
let code = '';
do {
code = String(10000 + Math.floor(Math.random() * 90000));
} while (used.has(code));
return code;
}, [derived.items]);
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
/* ── семейное приглашение: тост + выбор профиля (синхронизация стартует эффектом ниже) ── */
useEffect(() => {
if (!ready || !inviteRef.current || inviteGreeted.current) return;
inviteGreeted.current = true;
pushToast('Семейный доступ подключён! Выберите или создайте профиль', 'success');
openSheet({ type: 'profile' });
}, [ready, openSheet, pushToast]);
/* ── синхронизация: строго два шага ── */
/* Шаг 1 (flushQueue): принудительно дожидаемся полной выгрузки всех несохранённых
локальных событий из очереди в папку events/ репозитория. */
const flushQueue = useCallback(async (cfg: GitHubConfig) => {
const pendingEvents = [...queueRef.current];
for (const ev of pendingEvents) {
await putFile(cfg, eventFileName(ev), JSON.stringify(ev, null, 2), undefined, 'В дорогу: ' + ev.action);
queueRef.current = queueRef.current.filter((x) => x.id !== ev.id);
setQueue((cur) => cur.filter((x) => x.id !== ev.id));
setRemote((cur) => dedupe([...cur, ev]));
void db.saveQueue(queueRef.current);
/* Продлеваем защиту на 90 секунд с момента фактической отправки файла. */
rememberRecent([ev]);
}
}, [rememberRecent]);
/* Шаг 2 (pullRemote): скачиваем из events/ все файлы событий — свои и других участников,
плюс catalog.json / users.json / history.json. GitHub CDN кэширует список папки
на 30–60 секунд, поэтому скачанные события ВСЕГДА сливаются с локальной очередью
и недавними локальными событиями — устаревший ответ кэша не откатывает состояние. */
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
/* После компакции events/ очищен и каталог уже содержит все изменения —
список недавних локальных событий тоже обнуляем, чтобы они не «воскресли». */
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
/* Синхронно обновляем очередь в памяти и IndexedDB — интерфейс реагирует мгновенно,
а недавние события защищены от устаревшего списка events/ из кэша GitHub CDN. */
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
if (cached) setWeather({ ...cached, loading: true, error: null, fromCache: true });
else setWeather((w) => ({ ...w, loading: true, error: null, fromCache: false }));
const ticket = ++wxTicket.current;
try {
const bundle = await fetchWeather(cfg);
if (ticket !== wxTicket.current) return;
setWeather({ ...bundle, loading: false, error: null, fromCache: false });
const next = { ...(await db.loadWeather()), [key]: bundle };
await db.saveWeather(Object.fromEntries(Object.entries(next).slice(-12)));
} catch {
if (ticket !== wxTicket.current) return;
if (cached) {
setWeather({ ...cached, loading: false, error: 'Показан сохранённый прогноз — сети нет.', fromCache: true });
} else {
const offline = await fetchWeather({ ...cfg, lat: null, lon: null }).catch(() => null);
if (offline && ticket === wxTicket.current) {
setWeather({ ...offline, loading: false, error: 'Прогноз недоступен — климатическая оценка.', fromCache: false });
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
const item: Item = { id: uid(), code: nextCode(), tripsCount: 0, ...data, assignedTo: null, packed: false, packedBy: null };
emit([{ action: 'item/add', payload: { item } }], {
toast: '«' + item.name + '» добавлена в базу · #' + item.code,
undo: [{ action: 'item/delete', payload: { id: item.id } }]
});
}, [emit, nextCode]);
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
/* immediate: true — событие сразу пишется в базу и улетает в GitHub, фоновая синхронизация его не затрёт. */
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
/* Статистика: каждая вещь, отмеченная «в поездку», получает +1 к счётчику поездок. */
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
/* Компакция обнулила events/ и вобрала все изменения в catalog.json —
очищаем очередь и недавние события, чтобы они не были применены повторно. */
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

/* ═══════════════ src/components/FishingIcons.tsx (+ Ретро Роза ветров) ═══════════════ */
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
/* Логотип 1.0.4 «классическая палатка» — сохранён для совместимости (декор виджета погоды). */
export function TentCampIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 4.9 3.75 18.4h16.5Z M12 10.1 8.25 18.4h7.5Z" fill="currentColor" fillRule="evenodd" stroke="none" />
<path d="M3.4 18.4h17.2" />
</svg>
);
}
/* Главный логотип 1.0.5 «Ретро Роза ветров»:
четыре длинных основных луча и четыре коротких диагональных; каждый луч разделён
по оси на светлую и золотую грань (в монохроме — прозрачностью), в центре медальон
с тёмной точкой. Крупные контрастные грани — читается даже в 20 пикселей. */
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
`);

/* ═══════════════ src/components/Chrome.tsx (логотип — Роза ветров) ═══════════════ */
write('src/components/Chrome.tsx', `
import { useEffect, useState } from 'react';
import { Backpack, CloudOff, Download, Moon, Package, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { CompassRoseIcon } from './FishingIcons';
import { cx, things } from '../utils/format';
import { palette } from '../theme';
import type { Tab } from '../types';
export function TopBar() {
const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();
const p = me ? palette(me.color) : null;
/* Во время ручного обновления (syncNow) иконка кнопки вращается. */
const syncing = sync.phase === 'syncing';
return (
<header className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
<div className="flex min-w-0 items-center gap-2.5">
<span className="brand-chip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
{/* 1.0.5: Ретро Роза ветров */}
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
const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
{ id: 'catalog', label: 'Каталог', icon: Package },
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

/* ═══════════════ src/components/ItemRow.tsx (номер #code и бейдж ×tripsCount) ═══════════════ */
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
<div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-medium text-mute-2">
<Icon name={category.icon} size={12} style={{ color: cp.dot }} />
<span>{category.name}</span>
<span className="text-paper-400">•</span>
<LocationChip location={item.location} />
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
const trips = item.tripsCount ?? 0;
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
{/* Неброский цифровой номер вещи */}
{item.code && <span className="text-[11px] font-mono text-mute-1">#{item.code}</span>}
<LocationChip location={item.location} />
{/* Сколько раз вещь брали в поездки */}
{trips > 0 && (
<span
className="rounded-md bg-pine-100 px-1.5 py-0.5 text-[10px] font-bold text-pine-500"
title={'В поездках: ' + trips}
aria-label={'В поездках: ' + trips}
>
×{trips}
</span>
)}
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

/* ═══════════════ src/components/sheets.tsx (+ шторки мест хранения) ═══════════════ */
write('src/components/sheets.tsx', `
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
AlertTriangle, Archive, Calendar, Check, CheckCheck, Download, Flag, FolderGit2,
Github, KeyRound, Plus, QrCode, Trash2, UserCheck, UserPlus, X
} from 'lucide-react';
import { useApp } from '../store';
import type { ColorKey, SheetState } from '../types';
import { CATEGORY_ICONS, COLOR_NAMES, LOCATION_ICONS, palette } from '../theme';
import { Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';
import { cx, fmtAgo, fmtRange, things } from '../utils/format';
import { LocationChip } from './ItemRow';
import { InviteSheet } from './InviteSheet';
function ItemSheet({ state }: { state: Extract<SheetState, { type: 'item' }> }) {
const { items, categories, locations, addItem, updateItem, deleteItem, addCategory, closeSheet, openSheet } = useApp();
const initial = state.id ? items.find((i) => i.id === state.id) ?? null : null;
const [name, setName] = useState(initial?.name ?? state.presetName ?? '');
const [category, setCategory] = useState(initial?.category ?? state.presetCategory ?? categories[0]?.id ?? '');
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
const payload = { name: name.trim(), category, location: location.trim() || 'Дом', note: note.trim(), toTake };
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
<div className="grid grid-cols-6 gap-1.5">
{CATEGORY_ICONS.map((k) => {
const on = catIcon === k;
return (
<button
key={k}
onClick={() => setCatIcon(k)}
aria-label={'Иконка ' + k}
className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
style={on
? { borderColor: cp.dot, background: cp.bg, color: cp.fg }
: { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
>
<Icon name={k} size={18} />
</button>
);
})}
</div>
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
className={cx('rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95',
location === l ? 'border-pine-600 bg-pine-100 text-pine-800' : 'border-paper-200 bg-surface text-mute-2')}
>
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
return (
<div className="space-y-3">
<Row>
<span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={cat.icon} size={17} />
</span>
<div className="min-w-0">
<p className="truncate text-sm font-bold text-pine-950">{item.name}</p>
<div className="mt-0.5"><LocationChip location={item.location} /></div>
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
<label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка</label>
<div className="grid grid-cols-6 gap-1.5">
{CATEGORY_ICONS.map((k) => {
const on = icon === k;
return (
<button
key={k}
onClick={() => setIcon(k)}
aria-label={'Иконка ' + k}
className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
style={on
? { borderColor: p.dot, background: p.bg, color: p.fg }
: { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
>
<Icon name={k} size={18} />
</button>
);
})}
</div>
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
/* ── места хранения: добавить / переименовать ── */
function LocationSheet({ state }: { state: Extract<SheetState, { type: 'location' }> }) {
const { locations, items, addLocation, renameLocation, closeSheet } = useApp();
const initial = state.name ?? '';
const [name, setName] = useState(initial);
const dup = locations.some((l) => l.toLowerCase() === name.trim().toLowerCase() && l !== initial);
const valid = name.trim().length > 0 && !dup;
const affected = initial ? items.filter((i) => i.location === initial).length : 0;
return (
<div className="space-y-3.5">
<Field label="Название места" hint="например: Гараж, Дача, Кладовка">
<Input autoFocus value={name} maxLength={28} onChange={(e) => setName(e.target.value)} placeholder="Багажник, Антресоль, Сарай…" />
{dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такое место уже есть</p>}
</Field>
{initial && (
<p className="text-xs leading-relaxed text-mute-2">
Переименование обновит место у всех вещей: {things(affected)}.
</p>
)}
<Row>
<span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
<span className="inline-flex items-center gap-1 rounded-md bg-paper-200/70 px-2 py-1 text-[11px] font-semibold text-mute-3">
<Icon name={LOCATION_ICONS[name.trim()] ?? 'pin'} size={11} />
{name.trim() || 'Название'}
</span>
</Row>
<Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={() => {
if (initial) renameLocation(initial, name.trim());
else addLocation(name.trim());
closeSheet();
}}>
{initial ? 'Переименовать место' : 'Добавить место'}
</Btn>
</div>
);
}
/* ── места хранения: удалить с переносом вещей ── */
function LocationDeleteSheet({ state }: { state: Extract<SheetState, { type: 'location-delete' }> }) {
const { locations, items, deleteLocation, closeSheet } = useApp();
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
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-100 text-pine-500">
<Icon name={LOCATION_ICONS[name] ?? 'pin'} size={19} />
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
on ? 'border-pine-600 bg-pine-100 text-pine-800' : 'border-paper-200 bg-surface text-mute-3')}
>
<Icon name={LOCATION_ICONS[l] ?? 'pin'} size={15} className={on ? 'text-pine-500' : 'text-mute-1'} />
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
? { id: i.id, name: i.name, category: i.category, location: i.location }
: { id, name: 'Вещь удалена из каталога', category: '', location: '' };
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
return (
<div key={s.id + '-' + i} className="flex items-center gap-2 rounded-lg bg-paper-100/70 px-2 py-1.5">
<span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: cp.bg, color: cp.fg }}>
<Icon name={c.icon} size={12} />
</span>
<span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-pine-900">{s.name}</span>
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
Пригласить семью (Ссылка и QR)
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
location: 'Место хранения',
'location-delete': 'Удалить место?',
'bulk-category': 'Перенести в категорию',
archive: 'История поездок',
finish: 'Завершить поездку',
sync: 'Синхронизация с GitHub',
invite: 'Пригласить семью',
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
if (s.type === 'location') return s.name ? 'Переименовать место' : 'Новое место';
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

/* ═══════════════ src/screens/CatalogScreen.tsx (круглая FAB, pb-24, «По популярности») ═══════════════ */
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
{/* Поиск — отдельная строка на всю ширину: select больше не делит с ним flex-ряд (фикс Firefox). */}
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
<option value="location">По месту</option>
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

/* ═══════════════ src/screens/SettingsScreen.tsx (удаление участников, места хранения, 1.0.5) ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import {
Archive, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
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
Пригласить семью (Ссылка и QR)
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
ID — постоянный цифровой номер вещи; «Поездок» — сколько раз её брали. Переносы строк и «;» внутри комментария экранируются кавычками.
При импорте колонки ID, «Поездок» и «Комментарий» сохраняются в карточку; старые файлы без ID тоже читаются.
Неизвестные категории создаются автоматически. Разделители «;» и «,» понимаются оба.
</p>
</details>
</div>
</section>
<section className="space-y-2">
<SectionTitle icon={Palette}>Как это устроено</SectionTitle>
<div className="rounded-2xl border border-paper-200 bg-surface p-3.5 text-xs leading-relaxed text-mute-3 shadow-card">
<ul className="space-y-2">
{[
'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
'У каждой вещи — постоянный цифровой номер (#13449) и счётчик поездок; сортировка «По популярности» показывает самые ходовые вещи.',
'Завершение поездки увеличивает счётчик поездок у всех взятых вещей на 1.',
'Автоотправка изменений — 1.5 секунды. «Обновить» работает в два шага: сначала выгружает локальную очередь в events/, затем скачивает все события семьи.',
'Защита от кэша GitHub CDN: локальные события последних 90 секунд всегда подмешиваются к серверным — галочки не «прыгают» назад.',
'«Пригласить семью»: ссылка и QR подключают другой телефон к репозиторию за один тап.',
'«Куда едем»: одно поле — город из подсказки или Enter, координаты и прогноз сохраняются сразу в базу и GitHub.',
'Хештеги категорий и мест хранения: «#Гараж» показывает, что забрать именно оттуда, «Взять все» закрывает локацию одним тапом.',
'Собранное вычёркивается и плавно уходит вниз — наверху только оставшаяся работа.',
'Заметка раскрывается прямо в строке, в том числе у собранных вещей.',
'Прогноз Open-Meteo кэшируется: в лесу без связи видно последнюю загруженную погоду.',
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
</section>
<p className="flex items-center justify-center gap-1.5 pb-2 pt-1 text-[11px] font-semibold text-mute-1">
В дорогу · PWA 1.0.5 · офлайн-первый семейный чек-лист
</p>
</div>
);
}
`);

/* ═══════════════ public/icon.svg (Ретро Роза ветров, 64-сетка) ═══════════════ */
write('public/icon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">
<rect width="64" height="64" fill="#1c4532"/>
<g>
<g><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(90 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(180 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(270 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
</g>
<g>
<g><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(90 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(180 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(270 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
</g>
<circle cx="32" cy="32" r="8" fill="#e09f3e"/>
<circle cx="32" cy="32" r="6" fill="#f6f2e8"/>
<circle cx="32" cy="32" r="2.8" fill="#0d2b1d"/>
</svg>
`);

/* ═══════════════ public/favicon.svg (та же роза, скругление под вкладку) ═══════════════ */
write('public/favicon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<rect width="64" height="64" rx="14" fill="#1c4532"/>
<g>
<g><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(90 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(180 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(270 32 32)"><path d="M44.5 19.5 28.8 28.8 32 32Z" fill="#f6f2e8"/><path d="M44.5 19.5 35.2 35.2 32 32Z" fill="#e09f3e"/></g>
</g>
<g>
<g><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(90 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(180 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
<g transform="rotate(270 32 32)"><path d="M32 6 26 32 32 32Z" fill="#f6f2e8"/><path d="M32 6 38 32 32 32Z" fill="#e09f3e"/></g>
</g>
<circle cx="32" cy="32" r="8" fill="#e09f3e"/>
<circle cx="32" cy="32" r="6" fill="#f6f2e8"/>
<circle cx="32" cy="32" r="2.8" fill="#0d2b1d"/>
</svg>
`);

/* ═══════════════ scripts/generate-icons.mjs (Роза ветров, чистый Node.js: zlib + RGBA + CRC32) ═══════════════ */
write('scripts/generate-icons.mjs', `
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public');
mkdirSync(outDir, { recursive: true });
/* ── PNG-энкодер: IHDR / IDAT (deflate) / IEND + CRC32, без canvas и sharp ── */
const CRC_TABLE = (() => {
const t = new Int32Array(256);
for (let n = 0; n < 256; n++) {
let c = n;
for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
t[n] = c;
}
return t;
})();
function crc32(buf) {
let c = 0xffffffff;
for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
const len = Buffer.alloc(4);
len.writeUInt32BE(data.length, 0);
const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
const crc = Buffer.alloc(4);
crc.writeUInt32BE(crc32(body), 0);
return Buffer.concat([len, body, crc]);
}
function encodePNG(size, rgba) {
const stride = size * 4 + 1;
const raw = Buffer.alloc(stride * size);
for (let y = 0; y < size; y++) {
raw[y * stride] = 0;
rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8;
ihdr[9] = 6;
return Buffer.concat([
Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
chunk('IHDR', ihdr),
chunk('IDAT', deflateSync(raw, { level: 9 })),
chunk('IEND', Buffer.alloc(0))
]);
}
/* ── Палитра 1.0.5: тёмно-зелёный фон, кремовые и винтажно-золотые грани ── */
const BG = [28, 69, 50];
const CREAM = [246, 242, 232];
const GOLD = [224, 159, 62];
const DARK = [13, 43, 29];
/* ── Геометрия в пространстве 64x64 (идентична public/icon.svg) ── */
function inTri(px, py, ax, ay, bx, by, cx, cy) {
const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
return !(hasNeg && hasPos);
}
/* Поворот на k×90° по часовой стрелке вокруг центра (32,32). */
const rot = (p, k) => {
let x = p[0];
let y = p[1];
for (let i = 0; i < k; i++) {
const nx = 64 - y;
const ny = x;
x = nx;
y = ny;
}
return [x, y];
};
/* Основной луч (север): светлая и золотая грани, разделённые осью. */
const MAIN_CREAM = [[32, 6], [26, 32], [32, 32]];
const MAIN_GOLD = [[32, 6], [38, 32], [32, 32]];
/* Диагональный короткий луч (северо-восток). */
const DIAG_CREAM = [[44.5, 19.5], [28.8, 28.8], [32, 32]];
const DIAG_GOLD = [[44.5, 19.5], [35.2, 35.2], [32, 32]];
const TRIS = [];
for (let k = 0; k < 4; k++) {
TRIS.push({ pts: DIAG_CREAM.map((p) => rot(p, k)), c: CREAM });
TRIS.push({ pts: DIAG_GOLD.map((p) => rot(p, k)), c: GOLD });
}
for (let k = 0; k < 4; k++) {
TRIS.push({ pts: MAIN_CREAM.map((p) => rot(p, k)), c: CREAM });
TRIS.push({ pts: MAIN_GOLD.map((p) => rot(p, k)), c: GOLD });
}
function sample64(x, y) {
let c = BG;
for (const t of TRIS) {
const p = t.pts;
if (inTri(x, y, p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1])) c = t.c;
}
/* Центральный медальон: золотое кольцо, кремовое поле, тёмная точка. */
const dx = x - 32;
const dy = y - 32;
const d2 = dx * dx + dy * dy;
if (d2 <= 64) c = GOLD;
if (d2 <= 36) c = CREAM;
if (d2 <= 7.84) c = DARK;
return c;
}
/* ── Рендер: суперсэмплинг 4x, сплошной фон (alpha = 255) ── */
function render(size, opts) {
const maskable = Boolean(opts && opts.maskable);
const zoom = maskable ? 0.82 : 1;
const buf = Buffer.alloc(size * size * 4);
const ss = 4;
const n = ss * ss;
for (let y = 0; y < size; y++) {
for (let x = 0; x < size; x++) {
let r = 0;
let g = 0;
let b = 0;
for (let sy = 0; sy < ss; sy++) {
for (let sx = 0; sx < ss; sx++) {
const px = x + (sx + 0.5) / ss;
const py = y + (sy + 0.5) / ss;
const gx = ((px / size - 0.5) / zoom + 0.5) * 64;
const gy = ((py / size - 0.5) / zoom + 0.5) * 64;
const c = sample64(gx, gy);
r += c[0];
g += c[1];
b += c[2];
}
}
const i = (y * size + x) * 4;
buf[i] = Math.round(r / n);
buf[i + 1] = Math.round(g / n);
buf[i + 2] = Math.round(b / n);
buf[i + 3] = 255;
}
}
return encodePNG(size, buf);
}
const targets = [
['apple-touch-icon.png', 180, { maskable: true }],
['icon-192.png', 192, null],
['icon-512.png', 512, null],
['maskable-512x512.png', 512, { maskable: true }]
];
for (const t of targets) {
writeFileSync(resolve(outDir, t[0]), render(t[1], t[2]));
console.log('  icon: public/' + t[0] + ' (' + t[1] + 'x' + t[1] + ', фон #1c4532, alpha 255)');
}
`);

/* ═══════════════ сразу генерируем PNG (импорт только что записанного генератора) ═══════════════ */
console.log('\nГенерация PNG-иконок «Ретро Роза ветров» (чистый Node.js, node:zlib):');
const genPath = path.join(ROOT, 'scripts', 'generate-icons.mjs');
try {
  await import(pathToFileURL(genPath).href);
} catch (e) {
  console.error('✗ Не удалось сгенерировать иконки: ' + (e && e.message ? e.message : e));
  console.error('  Запустите вручную: npm run icons');
  process.exit(1);
}

/* ═══════════════ контрольные проверки ═══════════════ */
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const pngOk = (rel) => {
  const full = path.join(ROOT, rel);
  return fs.existsSync(full) && fs.statSync(full).size > 0;
};
const checks = [
  ['types: Item.code / tripsCount, CatalogSort.popular, события мест и user/delete',
    () => read('src/types.ts').includes('code?: string') &&
          read('src/types.ts').includes('tripsCount?: number') &&
          read('src/types.ts').includes("'popular'") &&
          read('src/types.ts').includes("'location/rename'") &&
          read('src/types.ts').includes("'user/delete'")],
  ['events: детерминированный codeFromId + учёт мест хранения',
    () => read('src/utils/events.ts').includes('codeFromId') &&
          read('src/utils/events.ts').includes("case 'location/rename'")],
  ['csv: ID первым столбцом + Поездок',
    () => read('src/utils/csv.ts').includes("['ID', 'Название', 'Категория', 'Место хранения', 'Количество', 'Поездок', 'Комментарий']")],
  ['store: nextCode, deleteUser, места хранения, +1 tripsCount в finishTrip',
    () => read('src/store.tsx').includes('nextCode') &&
          read('src/store.tsx').includes('deleteUser') &&
          read('src/store.tsx').includes('renameLocation') &&
          read('src/store.tsx').includes('(i.tripsCount ?? 0) + (i.toTake ? 1 : 0)')],
  ['CatalogScreen: круглая FAB h-13 w-13, pb-24, «По популярности», новая подсказка',
    () => read('src/screens/CatalogScreen.tsx').includes('h-13 w-13') &&
          read('src/screens/CatalogScreen.tsx').includes('pb-24') &&
          read('src/screens/CatalogScreen.tsx').includes('По популярности') &&
          read('src/screens/CatalogScreen.tsx').includes('Новые вещи добавляются кнопкой «+» внизу')],
  ['tailwind: spacing 13 (3.25rem) для h-13/w-13',
    () => read('tailwind.config.js').includes("13: '3.25rem'")],
  ['ItemRow: номер #code (font-mono) и бейдж ×tripsCount',
    () => read('src/components/ItemRow.tsx').includes('font-mono text-mute-1') &&
          read('src/components/ItemRow.tsx').includes('×{trips}')],
  ['Settings: удаление участников, «Места хранения», подвал PWA 1.0.5',
    () => read('src/screens/SettingsScreen.tsx').includes('deleteUser') &&
          read('src/screens/SettingsScreen.tsx').includes('Места хранения') &&
          read('src/screens/SettingsScreen.tsx').includes('PWA 1.0.5')],
  ['sheets: шторки мест хранения',
    () => read('src/components/sheets.tsx').includes('LocationSheet') &&
          read('src/components/sheets.tsx').includes('LocationDeleteSheet')],
  ['Chrome + FishingIcons: Роза ветров, size?: string | number + Number(size)',
    () => read('src/components/Chrome.tsx').includes('CompassRoseIcon') &&
          read('src/components/FishingIcons.tsx').includes('CompassRoseIcon') &&
          read('src/components/FishingIcons.tsx').includes('size?: string | number') &&
          read('src/components/FishingIcons.tsx').includes('Number(size)')],
  ['icon.svg: роза ветров на #1c4532 с золотыми гранями',
    () => read('public/icon.svg').includes('#1c4532') &&
          read('public/icon.svg').includes('#e09f3e') &&
          read('public/icon.svg').includes('M32 6 26 32 32 32Z')],
  ['Генератор PNG без canvas/sharp (только node:zlib)',
    () => !/from '(canvas|sharp|@napi-rs)/.test(read('scripts/generate-icons.mjs')) &&
          read('scripts/generate-icons.mjs').includes("from 'node:zlib'")],
  ['public/apple-touch-icon.png (180x180) создан', () => pngOk('public/apple-touch-icon.png')],
  ['public/icon-192.png создан', () => pngOk('public/icon-192.png')],
  ['public/icon-512.png создан', () => pngOk('public/icon-512.png')],
  ['public/maskable-512x512.png создан', () => pngOk('public/maskable-512x512.png')],
  ['package.json: версия 1.0.5',
    () => JSON.parse(read('package.json')).version === '1.0.5']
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
console.log('Готово: обновлено файлов — ' + count + ', PNG-иконки сгенерированы');
console.log('Версия: 1.0.5');
console.log('────────────────────────────────────────');
if (failed) {
  console.error('\n✗ Не прошло проверок: ' + failed + ' — проверьте файлы вручную.');
  process.exit(1);
}
console.log('\nДальше:');
console.log('  npm run build      # tsc --noEmit пройдёт без ошибок типов');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nЧто изменилось:');
console.log('  • Иконка — «Ретро Роза ветров»: кремово-золотые лучи и медальон (SVG + PNG 180/192/512).');
console.log('  • Каталог: круглая кнопка «+», список с pb-24, сортировка «По популярности».');
console.log('  • У вещей постоянные номера #13449 и счётчик поездок ×N; CSV: ID;…;Поездок;Комментарий.');
console.log('  • Настройки: удаление участников и редактор мест хранения (добавить/переименовать/удалить).');
console.log('  • После обновления иконки на домашнем экране iPhone может понадобиться переустановить PWA.\n');