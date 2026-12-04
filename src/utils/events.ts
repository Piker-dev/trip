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
const validCode = (c: string | undefined): c is string => typeof c === 'string' && /^[1-9]\d{4}$/.test(c);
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
