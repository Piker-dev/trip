#!/usr/bin/env node
/*
 * fix-1.0.2.mjs — исправление двух ошибок TypeScript после update-1.0.2.mjs.
 * Запуск: node fix-1.0.2.mjs (в корне проекта). Идемпотентен.
 *
 * 1) src/components/ui.tsx — тип иконок: size?: number → size?: string | number
 *    (совместим и с lucide-react, и с кастомными RodIcon / WormIcon / ReedLogo).
 * 2) src/components/TripWeather.tsx — setTripPlaceDates → setTripConfig из useApp().
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const load = (rel) => {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) {
    console.error('✗ Не найден ' + rel + ' — запустите скрипт в корне проекта «В дорогу».');
    process.exit(1);
  }
  return { p, text: fs.readFileSync(p, 'utf8') };
};
const fail = (msg) => { console.error('✗ ' + msg); process.exit(1); };
const save = (p, before, after, label) => {
  if (after !== before) { fs.writeFileSync(p, after, 'utf8'); console.log('~ ' + label); }
  else console.log('= ' + label + ' — уже исправлено');
};
const widen = (s) => s.replace(/size\?\s*:\s*number\b/g, 'size?: string | number');

/* ── 1. ui.tsx: расширяем size в типе иконок ── */
const ui = load('src/components/ui.tsx');
let u = ui.text;

/* Алиас типа (IconComponent или GlyphProps), одно- или многострочный.
   Guard: блоки, похожие на код (function / =>), не трогаем — чтобы не задеть чужие size (Avatar и т.п.). */
u = u.replace(/type\s+(?:IconComponent|GlyphProps)\s*=\s*[\s\S]*?(?:\}>\s*;|\}\s*;)/g,
  (block) => (block.length > 600 || /\bfunction\b|=>/.test(block)) ? block : widen(block));

/* Инлайновый тип записи ICONS: Record<string, React.ComponentType<{ size?: number; ... }>> */
u = u.replace(/Record<string,\s*React\.ComponentType<\{[^}]*\}>>/g, widen);

/* Инлайновые props кастомных иконок, если они объявлены не через алиас. */
u = u.replace(/function\s+(RodIcon|WormIcon|ReedLogo)\s*\(([^)]*)\)/g,
  (m, name, params) => 'function ' + name + '(' + widen(params) + ')');

const narrowLeft =
  /^type\s+(?:IconComponent|GlyphProps)\s*=[^\n]*size\?\s*:\s*number\b/m.test(u) ||
  /Record<string,\s*React\.ComponentType<\{[^}]*size\?\s*:\s*number\b/.test(u) ||
  /function\s+(?:RodIcon|WormIcon|ReedLogo)\s*\([^)]*size\?\s*:\s*number\b/.test(u);
if (narrowLeft) fail('ui.tsx: не удалось автоматически расширить тип иконок — проверьте определение IconComponent/GlyphProps.');
save(ui.p, ui.text, u, 'src/components/ui.tsx — size иконок: string | number');

/* ── 2. TripWeather.tsx: setTripPlaceDates → setTripConfig ── */
const tw = load('src/components/TripWeather.tsx');
let t = tw.text;

/* Деструктуризация: добавляем setTripConfig (после trip — ровно как в спецификации). */
t = t.replace(/const\s*\{\s*([^}]*?)\s*\}\s*=\s*useApp\(\)\s*;/, (m, inner) => {
  if (/\bsetTripConfig\b/.test(inner)) return m;
  const cleaned = inner.replace(/,\s*$/, '');
  if (/^trip\s*,/.test(cleaned)) {
    return 'const { trip, setTripConfig, ' + cleaned.slice(cleaned.indexOf(',') + 1).trim() + ' } = useApp();';
  }
  return 'const { ' + cleaned + ', setTripConfig } = useApp();';
});

/* Оба обработчика дат: любой вызов setTripPlaceDates(...) → setTripConfig({...}).
   Форма вызова определяется по аргументам, поэтому чинятся и dateFrom, и dateTo. */
t = t.replace(/setTripPlaceDates\(([^)]*)\)\s*;/g, (m, args) => {
  if (/v\s*>\s*trip\.dateTo/.test(args)) {
    return 'setTripConfig({ dateFrom: v, dateTo: v > trip.dateTo ? v : trip.dateTo });';
  }
  if (/v\s*<\s*trip\.dateFrom/.test(args)) {
    return 'setTripConfig({ dateTo: v < trip.dateFrom ? trip.dateFrom : v });';
  }
  return m;
});

if (/setTripPlaceDates/.test(t)) fail('TripWeather.tsx: остался вызов setTripPlaceDates неизвестной формы — проверьте файл.');
if (!/const\s*\{[^}]*\bsetTripConfig\b[^}]*\}\s*=\s*useApp\(\)/.test(t)) fail('TripWeather.tsx: setTripConfig отсутствует в деструктуризации useApp().');
if (!/setTripConfig\(\{\s*dateFrom\s*:/.test(t) || !/setTripConfig\(\{\s*dateTo\s*:/.test(t)) fail('TripWeather.tsx: не найдены обработчики дат.');
save(tw.p, tw.text, t, 'src/components/TripWeather.tsx — setTripPlaceDates → setTripConfig');

console.log('\nГотово. Проверка: npm run build');