import { createStore, del, get, set } from 'idb-keyval';
import type {
AppEvent, BaseSnapshot, GitHubConfig, HttpCacheEntry, PendingCompaction,
SavedView, Trip, WeatherBundle
} from '../types';
const memory = new Map<string, unknown>();
let store: ReturnType<typeof createStore> | null = null;
let idbOk = true;
try {
store = createStore('v-dorogu', 'kv');
} catch {
idbOk = false;
}
async function read<T>(key: string, fallback: T): Promise<T> {
if (!idbOk || !store) return (memory.get(key) as T) ?? fallback;
try {
const v = await get<T>(key, store);
return v === undefined ? fallback : v;
} catch {
idbOk = false;
return (memory.get(key) as T) ?? fallback;
}
}
async function write<T>(key: string, value: T): Promise<void> {
memory.set(key, value);
if (!idbOk || !store) return;
try {
await set(key, value, store);
} catch {
idbOk = false;
}
}
async function remove(key: string): Promise<void> {
memory.delete(key);
if (!idbOk || !store) return;
try {
await del(key, store);
} catch {
idbOk = false;
}
}
export const K = {
base: 'vd:base',
remote: 'vd:remoteEvents',
queue: 'vd:queue',
recent: 'vd:recentEvents',
trips: 'vd:trips',
me: 'vd:me',
gh: 'vd:github',
http: 'vd:httpCache',
events: 'vd:eventCache',
weather: 'vd:weather',
views: 'vd:views',
compaction: 'vd:pendingCompaction',
lastSync: 'vd:lastSync',
seeded: 'vd:seeded'
} as const;
export const db = {
loadBase: () => read<BaseSnapshot | null>(K.base, null),
saveBase: (v: BaseSnapshot) => write(K.base, v),
loadRemote: () => read<AppEvent[]>(K.remote, []),
saveRemote: (v: AppEvent[]) => write(K.remote, v),
loadQueue: () => read<AppEvent[]>(K.queue, []),
saveQueue: (v: AppEvent[]) => write(K.queue, v),
/* Недавние локальные события: защита от устаревшего списка events/ из кэша GitHub CDN. */
loadRecent: () => read<{ ev: AppEvent; at: number }[]>(K.recent, []),
saveRecent: (v: { ev: AppEvent; at: number }[]) => write(K.recent, v),
loadTrips: () => read<Trip[]>(K.trips, []),
saveTrips: (v: Trip[]) => write(K.trips, v),
loadMe: () => read<string | null>(K.me, null),
saveMe: (v: string | null) => write(K.me, v),
loadGitHub: () => read<GitHubConfig | null>(K.gh, null),
saveGitHub: (v: GitHubConfig | null) => (v ? write(K.gh, v) : remove(K.gh)),
loadHttp: () => read<Record<string, HttpCacheEntry>>(K.http, {}),
saveHttp: (v: Record<string, HttpCacheEntry>) => write(K.http, v),
loadEventCache: () => read<Record<string, AppEvent>>(K.events, {}),
saveEventCache: (v: Record<string, AppEvent>) => write(K.events, v),
loadWeather: () => read<Record<string, WeatherBundle>>(K.weather, {}),
saveWeather: (v: Record<string, WeatherBundle>) => write(K.weather, v),
loadViews: () => read<SavedView[]>(K.views, []),
saveViews: (v: SavedView[]) => write(K.views, v),
loadCompaction: () => read<PendingCompaction | null>(K.compaction, null),
saveCompaction: (v: PendingCompaction | null) => (v ? write(K.compaction, v) : remove(K.compaction)),
loadLastSync: () => read<number | null>(K.lastSync, null),
saveLastSync: (v: number | null) => write(K.lastSync, v),
loadSeeded: () => read<boolean>(K.seeded, false),
saveSeeded: (v: boolean) => write(K.seeded, v)
};
export const weatherKey = (lat: number | null, lon: number | null, from: string, to: string): string =>
(lat ?? 'na') + ',' + (lon ?? 'na') + '|' + from + '|' + to;
