import type { DayWeather, GeoPlace, TripConfig, WeatherBundle } from '../types';
import { addDays, clamp, daySpan, hashStr, mulberry32, parseISO, todayISO } from '../utils/format';

const FORECAST_DAYS_AHEAD = 15;
const FORECAST_DAYS_BACK = 5;
export const MAX_FORECAST_CARDS = 14;

export async function geocode(query: string, signal?: AbortSignal): Promise<GeoPlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=6&language=ru&format=json';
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
  wind_speed_10m_max: number[];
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
    return { days: dates.map((d) => climateDay(58, d, 1)), fetchedAt, label, lat, lon };
  }

  const today = todayISO();
  const horizonEnd = addDays(today, FORECAST_DAYS_AHEAD);
  const horizonStart = addDays(today, -FORECAST_DAYS_BACK);
  const from = trip.dateFrom > horizonStart ? trip.dateFrom : horizonStart;
  const to = trip.dateTo < horizonEnd ? trip.dateTo : horizonEnd;

  const byDate = new Map<string, DayWeather>();

  if (from <= to) {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
      '&timezone=auto&start_date=' + from + '&end_date=' + to;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('Open-Meteo не отдал прогноз');
    const json = (await res.json()) as { daily?: ApiDaily };
    const d = json.daily;
    if (d && d.time && d.time.length) {
      d.time.forEach((date, i) => {
        byDate.set(date, {
          date,
          code: d.weather_code[i] ?? 3,
          day: Math.round(d.temperature_2m_max[i] ?? 0),
          night: Math.round(d.temperature_2m_min[i] ?? 0),
          precip: Math.round(d.precipitation_probability_max?.[i] ?? 0),
          wind: Math.round(d.wind_speed_10m_max?.[i] ?? 0),
          source: 'forecast'
        });
      });
    }
  }

  const days = dates.map((date) => byDate.get(date) ?? climateDay(lat, date, 7));
  return { days, fetchedAt, label, lat, lon };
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
