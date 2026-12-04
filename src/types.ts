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
/* Две дополнительные подкатегории (например: Катушки / Карп). Пустые значения нормализуются. */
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
export interface CatalogFile { items: Item[]; categories: Category[]; trip?: TripConfig; locations?: string[]; }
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
| { action: 'location/add'; payload: { name: string } }
| { action: 'location/rename'; payload: { from: string; to: string } }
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
/* Вероятность осадков, % */
precip: number;
/* Фактические осадки за день, мм */
precipMm?: number;
/* Максимальные порывы ветра за день, м/с */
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
