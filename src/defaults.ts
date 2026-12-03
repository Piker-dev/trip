import type { CatalogFile, Category, Trip, TripConfig, User } from './types';
import { addDays, todayISO } from './utils/format';
export const BASE_CATEGORIES: Category[] = [
{ id: 'tackle', name: 'Снасти', icon: 'compass', color: 'blue' },
{ id: 'camp', name: 'Быт', icon: 'tent', color: 'green' },
{ id: 'clothes', name: 'Одежда', icon: 'shirt', color: 'cyan' },
{ id: 'food', name: 'Провиант', icon: 'utensils', color: 'amber' },
{ id: 'bait', name: 'Еда рыб', icon: 'droplet', color: 'lime' },
{ id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' }
];
/* Ближайшие выходные: суббота–воскресенье. Если сегодня вс — текущие выходные (вч–сегодня). */
export function defaultTrip(): TripConfig {
const dow = new Date().getDay();
const toSat = dow === 0 ? -1 : (6 - dow + 7) % 7;
const from = addDays(todayISO(), toSat);
return { destination: '', lat: null, lon: null, dateFrom: from, dateTo: addDays(from, 1) };
}
export function makeInitial(): { catalog: CatalogFile; users: User[]; trips: Trip[] } {
return {
catalog: { items: [], categories: BASE_CATEGORIES.map((c) => ({ ...c })), trip: defaultTrip() },
users: [],
trips: []
};
}
