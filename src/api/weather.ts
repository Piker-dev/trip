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
