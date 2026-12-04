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
const validCode = (c: string | undefined): c is string => typeof c === 'string' && /^[1-9]\d{4}$/.test(c);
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
