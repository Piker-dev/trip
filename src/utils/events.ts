import type { AppEvent, BaseSnapshot, Derived, Draft, Item } from '../types';
import { seedTrip } from '../seed';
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

export function applyEvents(base: BaseSnapshot, events: AppEvent[]): Derived {
  let items: Item[] = base.catalog.items.map(cloneItem);
  let categories = base.catalog.categories.map((c) => ({ ...c }));
  const users = base.users.map((u) => ({ ...u }));
  let trip = base.catalog.trip ? { ...base.catalog.trip } : seedTrip();

  const find = (id: string) => items.find((i) => i.id === id);

  for (const e of sortEvents(dedupe(events))) {
    switch (e.action) {
      case 'item/add': {
        const item = cloneItem(e.payload.item);
        const idx = items.findIndex((i) => i.id === item.id);
        if (idx >= 0) items[idx] = item;
        else items = [item, ...items];
        break;
      }
      case 'item/update': {
        const it = find(e.payload.id);
        if (it) Object.assign(it, e.payload.patch);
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
      case 'trip/set': {
        trip = { ...trip, ...e.payload.patch };
        break;
      }
    }
  }

  if (!categories.length) {
    categories = [{ id: 'misc', name: 'Без категории', icon: 'tag', color: 'cyan' }];
    items = items.map((i) => ({ ...i, category: 'misc' }));
  }

  return { items, categories, users, trip };
}

export const eventFileName = (e: AppEvent): string =>
  'events/' + e.timestamp + '_' + e.user + '_' + e.id + '.json';
