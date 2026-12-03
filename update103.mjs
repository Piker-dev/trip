#!/usr/bin/env node
/*
 * update-1.0.3.mjs — обновление PWA «В дорогу» 1.0.2 → 1.0.3.
 * Запуск:  node update-1.0.3.mjs   (в корне проекта, рядом с package.json)
 *
 * 1. Контраст виджета погоды: фиксированный тёмно-зелёный градиент в обеих темах.
 * 2. Синхронизация: автоотправка очереди через 1500 мс; «Обновить» = строго два шага
 *    (flushQueue в events/ → pull всех событий семьи), иконка шапки крутится (animate-spin).
 * 3. Новая иконка «Походная палатка и котелок»: логотип шапки, icon.svg, favicon.svg,
 *    PNG 180/192/512 — чистый Node.js (zlib), без canvas/sharp, сплошной фон #1c4532.
 * 4. Строгая типизация иконок: size?: string | number + Number(size) — build без TS2322/TS2345.
 * 5. Версия 1.0.3 (package.json + подвал настроек).
 *
 * Новых npm-пакетов не требуется.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src'))) {
  console.error('Запустите update-1.0.3.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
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

console.log('\nВ дорогу — обновление до 1.0.3\n');

/* ═══════════════ package.json (версия 1.0.3) ═══════════════ */
const FALLBACK_PKG = {
  name: 'v-dorogu',
  private: true,
  version: '1.0.3',
  type: 'module',
  scripts: {
    icons: 'node scripts/generate-icons.mjs',
    predev: 'npm run icons',
    dev: 'vite',
    prebuild: 'npm run icons',
    build: 'tsc --noEmit && vite build',
    preview: 'vite preview'
  },
  dependencies: {
    '@fontsource/golos-text': '^5.1.0',
    '@fontsource/unbounded': '^5.1.0',
    'idb-keyval': '^6.2.1',
    'lucide-react': '^0.451.0',
    'qrcode.react': '^4.1.0',
    react: '^18.3.1',
    'react-dom': '^18.3.1'
  },
  devDependencies: {
    '@types/react': '^18.3.11',
    '@types/react-dom': '^18.3.1',
    '@vitejs/plugin-react': '^4.3.2',
    autoprefixer: '^10.4.20',
    postcss: '^8.4.47',
    tailwindcss: '^3.4.13',
    typescript: '^5.6.2',
    vite: '^5.4.8',
    'vite-plugin-pwa': '^0.20.5',
    'workbox-window': '^7.1.0'
  }
};
let pkg;
try {
  pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
} catch {
  pkg = FALLBACK_PKG;
}
pkg.version = '1.0.3';
writeJson('package.json', pkg);

/* ═══════════════ src/components/FishingIcons.tsx (палатка+котелок, size: string|number) ═══════════════ */
write('src/components/FishingIcons.tsx', `
import React from 'react';
interface FishingIconProps {
size?: string | number;
className?: string;
style?: React.CSSProperties;
strokeWidth?: number;
'aria-hidden'?: boolean | 'true' | 'false';
}
/* Строгая типизация 1.0.3: size может быть string | number, перед рендером приводим через Number(size). */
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
/* Главный логотип 1.0.3 «Походная палатка и котелок»:
   треугольная палатка с перекрещенными стойками и входом слева,
   тренога с круглым котелком и двумя язычками пламени справа.
   Толстые штрихи (strokeWidth 2 от 24 ≈ 8%) — читается даже в 60px на iPhone. */
export function TentCampIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M7.3 2.6 10.7 6.4" />
<path d="M10.7 2.6 7.3 6.4" />
<path d="M9 6.8 3.2 19.1h11.6Z" />
<path d="M6.8 19.1 9 11.6l2.2 7.5" />
<path d="M18.8 4.6 15.4 19.1" />
<path d="M18.8 4.6 22.2 19.1" />
<path d="M18.8 4.6v2.2" />
<path d="M17.3 17.6c-.6-1.4 0-2.2.7-3" />
<path d="M20.3 17.6c.6-1.4 0-2.2-.7-3" />
<circle cx="18.8" cy="9.2" r="2.4" fill="currentColor" stroke="none" />
</svg>
);
}
`);

/* ═══════════════ src/components/ui.tsx (IconComponent: size?: string | number) ═══════════════ */
write('src/components/ui.tsx', `
import React, { useEffect, useState } from 'react';
import {
AlertTriangle, Backpack, Bike, BookOpen, Building2, Camera, Car, Check, CheckCheck,
CheckCircle2, ChevronDown, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain,
CloudSnow, CloudSun, Compass, Cross, Droplet, Fish, Flag, Flame, Flashlight, Gift, Home,
Info, Loader2, Luggage, MapPin, Music, PawPrint, Sailboat, Shirt, Smile, Sun, Tag, Tent, Trees,
Umbrella, Utensils, Warehouse, Wrench, X, Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ColorKey, Toast, User } from '../types';
import { COLOR_NAMES, palette } from '../theme';
import { cx } from '../utils/format';
import { FishingRodIcon, TentCampIcon, WormIcon } from './FishingIcons';
/* Строгая типизация 1.0.3: size принимаем как string | number —
   lucide-react и кастомные SVG-иконки компилируются без TS2322/TS2345. */
type IconComponent = React.ComponentType<{
size?: string | number; className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false';
}>;
const ICONS: Record<string, IconComponent> = {
rod: FishingRodIcon, worm: WormIcon, camp: TentCampIcon, fish: Fish, sailboat: Sailboat,
tent: Tent, utensils: Utensils, zap: Zap, cross: Cross, shirt: Shirt, backpack: Backpack,
paw: PawPrint, book: BookOpen, camera: Camera, bike: Bike, wrench: Wrench, gift: Gift,
music: Music, flame: Flame, umbrella: Umbrella, compass: Compass, flashlight: Flashlight,
smile: Smile, droplet: Droplet, tag: Tag,
home: Home, car: Car, trees: Trees, warehouse: Warehouse, building: Building2, luggage: Luggage,
sun: Sun, cloudSun: CloudSun, cloud: Cloud, rain: CloudRain, snow: CloudSnow,
drizzle: CloudDrizzle, storm: CloudLightning, fog: CloudFog, pin: MapPin
};
export function Icon({ name, size = 18, className, style }: {
name: string; size?: string | number; className?: string; style?: React.CSSProperties;
}) {
const C = ICONS[name] ?? Tag;
return <C size={size} className={className} style={style} aria-hidden="true" />;
}
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
return <Loader2 size={size} className={cx('animate-spin', className)} aria-hidden="true" />;
}
export function Avatar({ user, size = 26, ring }: { user: User; size?: number; ring?: boolean }) {
const p = palette(user.color);
const s = Number(size);
return (
<span
className="grid shrink-0 select-none place-items-center rounded-full font-bold text-white"
style={{
width: s,
height: s,
background: p.fg,
fontSize: Math.round(s * 0.44),
boxShadow: ring ? '0 0 0 2px ' + p.dot : undefined
}}
>
{user.name.slice(0, 1).toUpperCase()}
</span>
);
}
export function ColorPicker({ value, onChange }: { value: ColorKey; onChange: (c: ColorKey) => void }) {
const keys: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];
return (
<div className="flex flex-wrap gap-2.5">
{keys.map((k) => {
const p = palette(k);
const on = value === k;
return (
<button
key={k}
type="button"
aria-label={'Цвет ' + COLOR_NAMES[k]}
title={COLOR_NAMES[k]}
aria-pressed={on}
onClick={() => onChange(k)}
className="grid h-10 w-10 place-items-center rounded-full text-white transition active:scale-90"
style={{
background: p.dot,
boxShadow: on ? '0 0 0 2px rgb(var(--c-paper-50)), 0 0 0 4px ' + p.dot : undefined
}}
>
{on && <Check size={18} strokeWidth={3} className="anim-pop" />}
</button>
);
})}
</div>
);
}
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'soft';
size?: 'sm' | 'md' | 'lg';
icon?: LucideIcon;
block?: boolean;
};
export function Btn({ variant = 'primary', size = 'md', icon: I, block, className, children, ...rest }: BtnProps) {
const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98] disabled:cursor-not-allowed disabled:active:scale-100';
const sizes = { sm: 'h-9 px-3 text-[12px]', md: 'h-11 px-4 text-[14px]', lg: 'h-12 px-4 text-[15px]' };
const variants = {
primary: 'bg-pine-600 text-white shadow-lg shadow-pine-600/25 hover:bg-pine-500 disabled:bg-paper-200 disabled:text-mute-1 disabled:shadow-none',
outline: 'border-2 border-pine-600 text-pine-500 hover:bg-pine-50 disabled:border-paper-200 disabled:text-mute-1',
ghost: 'text-pine-500 hover:bg-pine-50 disabled:text-mute-1',
danger: 'bg-danger-mid text-white shadow-lg shadow-danger-mid/25 hover:brightness-110',
soft: 'border-2 border-paper-200 bg-surface text-pine-800 hover:border-pine-300 disabled:text-mute-1'
};
return (
<button className={cx(base, sizes[size], variants[variant], block && 'w-full', className)} {...rest}>
{I && <I size={size === 'sm' ? 14 : 17} />}
{children}
</button>
);
}
export function IconBtn({ icon: I, label, onClick, active, tone = 'plain' }: {
icon: LucideIcon; label: string; onClick: () => void; active?: boolean; tone?: 'plain' | 'danger';
}) {
return (
<button
type="button"
aria-label={label}
title={label}
onClick={onClick}
className={cx(
'grid h-9 w-9 shrink-0 place-items-center rounded-lg transition active:scale-90',
tone === 'danger'
? 'text-mute-1 hover:bg-danger-soft hover:text-danger-ink'
: 'text-mute-1 hover:bg-paper-100 hover:text-pine-500',
active && 'bg-pine-100 text-pine-500'
)}
>
<I size={16} />
</button>
);
}
export function Chip({ active, onClick, children, count, icon }: {
active?: boolean; onClick: () => void; children: React.ReactNode; count?: number; icon?: string;
}) {
return (
<button
type="button"
aria-pressed={active}
onClick={onClick}
className={cx(
'flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[12px] font-bold transition active:scale-95',
active
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/25'
: 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
)}
>
{icon && <Icon name={icon} size={13} />}
{children}
{count !== undefined && <span className={active ? 'text-white/70' : 'text-mute-1'}>{count}</span>}
</button>
);
}
export function HashChip({ active, label, icon, count, fg, dot, onClick }: {
active: boolean; label: string; icon: string; count: number; fg: string; dot: string; onClick: () => void;
}) {
return (
<button
type="button"
aria-pressed={active}
aria-label={'Хештег ' + label + ': ' + count}
onClick={onClick}
style={active ? { background: fg } : undefined}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[12px] font-bold transition active:scale-95',
active
? 'border-transparent text-white shadow-sm'
: count > 0
? 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
: 'border-paper-200 bg-surface/50 text-mute-1'
)}
>
<span style={{ color: active ? 'rgba(255,255,255,.7)' : dot }}>#</span>
<Icon name={icon} size={12} style={{ color: active ? 'rgba(255,255,255,.92)' : dot }} />
<span>{label}</span>
<span className={cx('text-[10px]', active ? 'text-white/70' : 'text-mute-1')}>{count}</span>
</button>
);
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
return (
<button
type="button"
role="switch"
aria-checked={checked}
aria-label={label}
onClick={(e) => { e.stopPropagation(); onChange(); }}
className="grid h-11 w-12 shrink-0 place-items-center"
>
<span className={cx('relative h-6 w-11 rounded-full transition-colors duration-200', checked ? 'bg-pine-600' : 'bg-paper-300')}>
<span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200', checked && 'translate-x-5')} />
</span>
</button>
);
}
export function Segmented<T extends string>({ options, value, onChange, accent }: {
options: { value: T; label: string; count?: number }[];
value: T;
onChange: (v: T) => void;
accent?: React.CSSProperties;
}) {
return (
<div className="flex rounded-full bg-paper-200/80 p-1" role="tablist">
{options.map((o) => {
const on = o.value === value;
return (
<button
key={o.value}
role="tab"
aria-selected={on}
onClick={() => onChange(o.value)}
style={on ? accent : undefined}
className={cx(
'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition active:scale-95',
on && !accent ? 'bg-surface text-pine-800 shadow-sm' : !on ? 'text-mute-2' : ''
)}
>
{o.label}
{o.count !== undefined && <span className={cx('text-[11px]', on ? 'opacity-70' : 'text-mute-1')}>{o.count}</span>}
</button>
);
})}
</div>
);
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
return (
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">
{label}
{hint && <span className="ml-1 font-medium text-mute-1">· {hint}</span>}
</label>
{children}
</div>
);
}
const inputBase =
'w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
function Input({ className, ...rest }, ref) {
return <input ref={ref} className={cx(inputBase, 'h-12', className)} {...rest} />;
}
);
export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
return <textarea className={cx(inputBase, 'resize-none py-2.5 text-[14px] leading-relaxed', className)} {...rest} />;
}
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
return (
<select className={cx(inputBase, 'h-11 appearance-none pr-8 text-[13px] font-bold', className)} {...rest}>
{children}
</select>
);
}
export function SectionTitle({ icon: I, children, right }: {
icon: LucideIcon; children: React.ReactNode; right?: React.ReactNode;
}) {
return (
<div className="flex items-center gap-2 px-1">
<h3 className="flex flex-1 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<I size={13} />
{children}
</h3>
{right}
</div>
);
}
export function EmptyState({ icon: I, title, text, action, onAction, action2, onAction2 }: {
icon: LucideIcon; title: string; text: string;
action?: string; onAction?: () => void; action2?: string; onAction2?: () => void;
}) {
return (
<div className="anim-rise flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-paper-300 bg-paper-100/60 px-6 py-8 text-center">
<span className="grid h-14 w-14 place-items-center rounded-full bg-pine-100 text-pine-500"><I size={26} /></span>
<p className="font-display text-sm font-bold text-pine-900">{title}</p>
<p className="max-w-[260px] text-xs leading-relaxed text-mute-2">{text}</p>
{action && onAction && <Btn size="sm" className="mt-2 rounded-full" onClick={onAction}>{action}</Btn>}
{action2 && onAction2 && (
<button onClick={onAction2} className="text-xs font-bold text-pine-500 underline underline-offset-2">{action2}</button>
)}
</div>
);
}
export function NoteChip({ open, onClick }: { open: boolean; onClick: () => void }) {
return (
<button
type="button"
aria-expanded={open}
aria-label="Показать заметку к вещи"
onClick={(e) => { e.stopPropagation(); onClick(); }}
className={cx(
'flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition active:scale-95',
open ? 'bg-trail-500 text-[#1c1917]' : 'bg-trail-100 text-trail-700 hover:brightness-105'
)}
>
<Icon name="tag" size={11} />
заметка
<ChevronDown size={10} className={cx('transition-transform duration-200', open && 'rotate-180')} />
</button>
);
}
export function NotePanel({ text, onEdit }: { text: string; onEdit?: () => void }) {
return (
<div className="anim-rise mt-2 flex items-start gap-2 rounded-xl border-l-2 border-trail-500 bg-paper-100 px-3 py-2">
<Icon name="tag" size={14} className="mt-0.5 shrink-0 text-trail-600" />
<p className="min-w-0 flex-1 text-xs leading-relaxed text-mute-3">{text}</p>
{onEdit && <button onClick={onEdit} className="shrink-0 text-[11px] font-bold text-pine-500 underline underline-offset-2">Изменить</button>}
</div>
);
}
export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {
const pct = total ? Math.round((packed / total) * 100) : 0;
return (
<div className="relative mt-2.5 h-3 rounded-full bg-paper-200">
<div
className={cx('relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out', pct > 0 && pct < 100 && 'shine')}
style={{ width: pct + '%', background: 'linear-gradient(90deg, rgb(var(--c-pine-600)), rgb(var(--c-pine-500)) 55%, #84CC16)' }}
/>
{[25, 50, 75].map((t) => (
<span key={t} className="absolute inset-y-0 w-px bg-paper-50/70" style={{ left: t + '%' }} />
))}
<Flag size={15} className={cx('absolute -top-[17px] right-0', done ? 'anim-wave text-trail-500' : 'text-pine-300')} />
</div>
);
}
export function Sheet({ open, onClose, title, children }: {
open: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
const [mounted, setMounted] = useState(open);
const [shown, setShown] = useState(false);
useEffect(() => {
if (open) {
setMounted(true);
let r2 = 0;
const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
}
setShown(false);
const t = window.setTimeout(() => setMounted(false), 280);
return () => window.clearTimeout(t);
}, [open]);
useEffect(() => {
if (!open) return;
const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
window.addEventListener('keydown', h);
return () => window.removeEventListener('keydown', h);
}, [open, onClose]);
if (!mounted) return null;
return (
<div className="absolute inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
<div
onClick={onClose}
className={cx('absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300', shown ? 'opacity-100' : 'opacity-0')}
/>
<div className={cx(
'absolute bottom-0 left-0 right-0 flex max-h-[88%] flex-col rounded-t-[1.8rem] bg-paper-50 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]',
shown ? 'translate-y-0' : 'translate-y-full'
)}>
<div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300" />
<div className="flex shrink-0 items-center justify-between px-5 pb-1 pt-3">
<h2 className="font-display text-base font-bold text-pine-950">{title}</h2>
<button onClick={onClose} aria-label="Закрыть" className="grid h-9 w-9 place-items-center rounded-full bg-paper-100 text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={16} />
</button>
</div>
<div className="nice-scroll overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),24px)] pt-2">{children}</div>
</div>
</div>
);
}
export function Toasts({ toasts, onDismiss, onUndo }: {
toasts: Toast[]; onDismiss: (id: string) => void; onUndo: (t: Toast) => void;
}) {
const icons = { success: CheckCircle2, info: Info, warn: AlertTriangle, danger: AlertTriangle };
const colors = { success: 'text-ok-mid', info: 'text-info-mid', warn: 'text-trail-600', danger: 'text-danger-mid' };
return (
<div className="pointer-events-none absolute left-3 right-3 z-40 flex flex-col gap-2" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
{toasts.map((t) => {
const I = icons[t.kind];
return (
<div key={t.id} role="status" aria-live="polite" className="anim-toast pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-paper-200 bg-surface px-3.5 py-3 shadow-2xl">
<I size={19} className={cx('shrink-0', colors[t.kind])} />
<p className="min-w-0 flex-1 text-[13px] font-semibold text-pine-950">{t.text}</p>
{t.undo && (
<button onClick={() => onUndo(t)} className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">
Отменить
</button>
)}
<button onClick={() => onDismiss(t.id)} aria-label="Закрыть уведомление" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100">
<X size={14} />
</button>
</div>
);
})}
</div>
);
}
export function Row({ children, className }: { children: React.ReactNode; className?: string }) {
return <div className={cx('flex items-center gap-2.5 rounded-xl bg-paper-100 p-3', className)}>{children}</div>;
}
`);

/* ═══════════════ src/components/Chrome.tsx (логотип-палатка + вращение при syncNow) ═══════════════ */
write('src/components/Chrome.tsx', `
import { useEffect, useState } from 'react';
import { Backpack, CloudOff, Download, Moon, Package, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { TentCampIcon } from './FishingIcons';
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
<TentCampIcon size={21} />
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

/* ═══════════════ src/components/TripWeather.tsx (контрастный тёмно-зелёный градиент) ═══════════════ */
write('src/components/TripWeather.tsx', `
import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Droplet, MapPin, Pencil, RefreshCw } from 'lucide-react';
import { useApp } from '../store';
import { MAX_FORECAST_CARDS, geocode, placeLabel, weatherLook } from '../api/weather';
import type { GeoPlace, TripConfig } from '../types';
import { Avatar, Icon, Spinner } from './ui';
import { TentCampIcon } from './FishingIcons';
import { cx, dayLabel, daySpan, fmtRange, fmtTemp, plural, weekday } from '../utils/format';
const TONE_COLOR: Record<string, string> = {
sun: '#FFC24D', cloud: '#CBD5E1', rain: '#7DD3FC', snow: '#BAE6FD', storm: '#F9A8D4', fog: '#D6D3D1'
};
export function TripWeather({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();
const [edit, setEdit] = useState(false);
/* draft === null → показываем сохранённое trip.destination; иначе пользователь редактирует. */
const [draft, setDraft] = useState<string | null>(null);
const [results, setResults] = useState<GeoPlace[]>([]);
const [searching, setSearching] = useState(false);
const [searchError, setSearchError] = useState<string | null>(null);
const abortRef = useRef<AbortController | null>(null);
const lastQuery = useRef('');
const commitLock = useRef(false);
const taken = items.filter((i) => i.toTake);
const days = daySpan(trip.dateFrom, trip.dateTo);
const first = weather.days[0];
const wetDays = weather.days.filter((d) => d.precip >= 50).length;
const minNight = weather.days.length ? Math.min(...weather.days.map((d) => d.night)) : 0;
const maxDay = weather.days.length ? Math.max(...weather.days.map((d) => d.day)) : 0;
const climateOnly = weather.days.length > 0 && weather.days.every((d) => d.source === 'climate');
const extra = Math.max(0, days - MAX_FORECAST_CARDS);
const unassigned = taken.filter((i) => !i.assignedTo).length;
const value = draft ?? trip.destination;
/* Debounce 400 мс: геокодинг Open-Meteo (count=5) по введённому названию. */
useEffect(() => {
const q = (draft ?? '').trim();
if (draft === null || q.length < 2) { setResults([]); setSearchError(null); return; }
const t = window.setTimeout(async () => {
abortRef.current?.abort();
const ctrl = new AbortController();
abortRef.current = ctrl;
setSearching(true);
setSearchError(null);
try {
const found = await geocode(q, ctrl.signal);
if (ctrl.signal.aborted) return;
lastQuery.current = q;
setResults(found);
} catch {
if (!ctrl.signal.aborted) setSearchError('Геокодинг недоступен — название можно сохранить вручную.');
} finally {
if (!ctrl.signal.aborted) setSearching(false);
}
}, 400);
return () => window.clearTimeout(t);
}, [draft]);
/* Единая точка сохранения: база + мгновенная отправка в GitHub (store) + прогноз для новых координат. */
const commit = (patch: Partial<TripConfig>) => {
abortRef.current?.abort();
setDraft(null);
setResults([]);
setSearchError(null);
setSearching(false);
setTripConfig(patch);
refreshWeather({ ...trip, ...patch });
};
const commitPlace = (r: GeoPlace) => {
commit({ destination: placeLabel(r), lat: r.latitude, lon: r.longitude });
};
/* Enter / blur без клика по подсказке: берём первый результат геокодинга для введённого названия. */
const commitTyped = async () => {
if (draft === null || commitLock.current) return;
const q = draft.trim();
if (!q) { commit({ destination: '', lat: null, lon: null }); return; }
if (q === trip.destination) { setDraft(null); setResults([]); return; }
commitLock.current = true;
try {
let found = lastQuery.current === q ? results : [];
if (!found.length) {
setSearching(true);
try { found = await geocode(q); } catch { found = []; }
setSearching(false);
}
const firstResult = found[0];
if (firstResult) commitPlace(firstResult);
else commit({ destination: q, lat: null, lon: null });
} finally {
commitLock.current = false;
}
};
const hints: { icon: string; text: string; q: string }[] = [];
if (weather.days.length) {
if (minNight <= -5) hints.push({ icon: 'snow', text: 'Ночью до ' + fmtTemp(minNight) + ' — тёплые спальники', q: 'спальник' });
if (wetDays >= 2) hints.push({ icon: 'rain', text: 'Осадки ' + wetDays + ' ' + plural(wetDays, 'день', 'дня', 'дней') + ' — тент и дождевики', q: 'тент' });
if (maxDay >= 20) hints.push({ icon: 'sun', text: 'Днём до ' + fmtTemp(maxDay) + ' — вода и SPF', q: 'вода' });
}
return (
<div className="px-4 pt-3">
{/* 1.0.3: фиксированный насыщенный тёмно-зелёный градиент в обеих темах —
белый текст, иконки погоды и карточки дней всегда контрастны. */}
<div className="grain topo relative overflow-hidden rounded-3xl border border-emerald-900/30 bg-gradient-to-br from-[#1b4332] to-[#0f291e] p-4 text-white shadow-md">
<div className="glow-a pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full blur-2xl" />
<div className="glow-b pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full blur-2xl" />
<TentCampIcon size={110} className="pointer-events-none absolute -bottom-6 -right-3 text-white/10" />
<div className="relative">
<div className="flex items-start justify-between gap-2">
<div className="min-w-0">
<p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
<Icon name="cloudSun" size={13} />
Поездка и погода
</p>
<h1 className="mt-1 font-display text-lg font-bold leading-tight">{trip.destination || 'Куда дальше?'}</h1>
</div>
{first && !weather.loading && (
<span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1.5 text-[12px] font-bold">
<Icon name={weatherLook(first.code).icon} size={16} style={{ color: TONE_COLOR[weatherLook(first.code).tone] }} />
{fmtTemp(first.day)}
<span className="font-semibold text-white/60">{fmtTemp(first.night)}</span>
</span>
)}
</div>
<p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-white/85">
<Calendar size={13} />
{fmtRange(trip.dateFrom, trip.dateTo)}
<span className="text-white/45">•</span>
{days} {plural(days, 'день', 'дня', 'дней')}
{wetDays > 0 && (
<span className="flex items-center gap-1 rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-bold text-sky-100">
<Droplet size={10} />осадки {wetDays} дн.
</span>
)}
{weather.fromCache && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/80">офлайн-кэш</span>}
{climateOnly && <span className="rounded-full bg-trail-500/25 px-2 py-0.5 text-[10px] font-bold text-trail-300">климат-оценка</span>}
</p>
<div className="mt-2 flex flex-wrap gap-1.5">
{users.map((u) => {
const assigned = taken.filter((i) => i.assignedTo === u.id);
if (!assigned.length) return null;
const packed = assigned.filter((i) => i.packed).length;
return (
<span key={u.id} className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2 text-[11px] font-semibold text-white/90">
<Avatar user={u} size={16} />
{u.name}
<b className={packed === assigned.length ? 'text-lime-300' : 'text-trail-300'}>{packed}/{assigned.length}</b>
</span>
);
})}
{unassigned > 0 && (
<span className="flex items-center gap-1 rounded-full bg-trail-500/25 px-2 py-1 text-[11px] font-bold text-trail-300">
ничьи · {unassigned}
</span>
)}
</div>
<div className="nice-scroll -mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1.5 pt-2" style={{ scrollPaddingLeft: 16 }}>
{weather.loading && !weather.days.length
? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[108px] w-[74px] shrink-0 animate-pulse rounded-xl bg-white/10" />)
: weather.days.map((d, i) => {
const look = weatherLook(d.code);
return (
<div
key={d.date}
className={cx(
'relative flex w-[74px] shrink-0 snap-start flex-col items-center rounded-xl border px-1.5 pb-2 pt-2.5',
i === 0 ? 'border-trail-300/70 bg-white/15' : 'border-white/10 bg-white/10'
)}
>
{i === 0 && <span className="absolute -top-2 rounded-full bg-trail-500 px-1.5 text-[8px] font-bold uppercase tracking-wide text-[#1c1917]">старт</span>}
<span className="text-[10px] font-bold uppercase text-white/60">{weekday(d.date)}</span>
<span className="text-[11px] font-semibold text-white/90">{dayLabel(d.date)}</span>
<Icon name={look.icon} size={22} style={{ color: TONE_COLOR[look.tone] }} className="my-1.5" />
<span className="font-display text-[13px] font-bold">{fmtTemp(d.day)}</span>
<span className="mt-0.5 text-[10px] font-semibold text-white/60">{fmtTemp(d.night)}</span>
{d.precip >= 30 && (
<span className="mt-1 flex items-center gap-0.5 text-[9px] font-bold text-sky-200">
<Droplet size={9} />{d.precip}%
</span>
)}
{d.source === 'climate' && <span className="mt-0.5 text-[8px] font-bold uppercase text-white/45">оценка</span>}
</div>
);
})}
{!weather.loading && extra > 0 && (
<div className="flex w-[74px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/25 text-center text-[10px] font-bold text-white/70">
+{extra} дн. далее
</div>
)}
</div>
{weather.error && <p className="mt-1 text-[10px] font-semibold text-trail-300">{weather.error}</p>}
<button
onClick={() => setEdit((v) => !v)}
aria-expanded={edit}
className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 text-xs font-bold text-white/90 transition hover:bg-white/20 active:scale-[.98]"
>
<Pencil size={13} />
{edit ? 'Свернуть маршрут' : 'Изменить маршрут и даты'}
<ChevronDown size={14} className={cx('transition-transform duration-300', edit && 'rotate-180')} />
</button>
{edit && (
<div className="anim-rise mt-2.5 space-y-2.5">
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">Куда едем</label>
<div className="relative">
<MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
<input
value={value}
onChange={(e) => setDraft(e.target.value)}
onKeyDown={(e) => {
if (e.key === 'Enter') {
e.preventDefault();
if (results.length > 0) commitPlace(results[0]);
else void commitTyped();
} else if (e.key === 'Escape') {
setDraft(null);
setResults([]);
setSearchError(null);
}
}}
onBlur={() => void commitTyped()}
placeholder="Сочи, Карелия, Волга…"
aria-label="Куда едем — город или регион"
autoComplete="off"
enterKeyHint="search"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-9 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
/>
{searching && <Spinner size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70" />}
</div>
{searchError && <p className="mt-1 text-[10px] font-semibold text-trail-300">{searchError}</p>}
{draft !== null && results.length > 0 && (
<div className="nice-scroll mt-1.5 max-h-44 space-y-1 overflow-y-auto">
{results.map((r) => (
<button
key={r.id}
onMouseDown={(e) => e.preventDefault()}
onClick={() => commitPlace(r)}
className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white transition hover:bg-white/20"
>
<MapPin size={13} className="shrink-0 text-trail-300" />
<span className="min-w-0 flex-1 truncate">{placeLabel(r)}</span>
<span className="shrink-0 text-[10px] text-white/60">{r.latitude.toFixed(1)}, {r.longitude.toFixed(1)}</span>
</button>
))}
</div>
)}
<p className="mt-1 text-[10px] leading-snug text-white/60">
Выберите город из списка — координаты и прогноз подтянутся сразу. Или просто нажмите Enter: возьмём первый найденный вариант.
</p>
</div>
<div className="grid grid-cols-2 gap-2">
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">С</label>
<input
type="date"
value={trip.dateFrom}
onChange={(e) => {
const v = e.target.value || trip.dateFrom;
setTripConfig({ dateFrom: v, dateTo: v > trip.dateTo ? v : trip.dateTo });
}}
aria-label="Дата начала поездки"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
/>
</div>
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">По</label>
<input
type="date"
value={trip.dateTo}
onChange={(e) => {
const v = e.target.value || trip.dateTo;
setTripConfig({ dateTo: v < trip.dateFrom ? trip.dateFrom : v });
}}
aria-label="Дата конца поездки"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
/>
</div>
</div>
{hints.length > 0 && (
<div className="flex flex-wrap gap-1.5">
{hints.slice(0, 2).map((h) => (
<button key={h.q} onClick={() => onSearchThing(h.q)} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95">
<Icon name={h.icon} size={13} className="text-trail-300" />
{h.text}
</button>
))}
</div>
)}
<div className="flex items-center justify-between gap-2">
<p className="text-[10px] leading-snug text-white/60">Open-Meteo · без ключей. Прогноз кэшируется для леса без связи.</p>
<button
onClick={() => refreshWeather()}
disabled={weather.loading}
className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-60"
>
<RefreshCw size={13} className={weather.loading ? 'animate-spin' : ''} />
Обновить
</button>
</div>
</div>
)}
</div>
</div>
</div>
);
}
`);

/* ═══════════════ src/store.tsx (1500 мс автоотправка + двухшаговый syncNow) ═══════════════ */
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
import { applyEvents, createEvent, dedupe, eventFileName } from './utils/events';
import { db, weatherKey } from './utils/storage';
import { compactRepo, GitHubError, initRepo, putFile, readRepo, verify } from './api/github';
import { fetchWeather } from './api/weather';
import { buildCsv, csvToItems, downloadCsv } from './utils/csv';
import { BASE_LOCATIONS, applyTheme, initialTheme } from './theme';
import { addDays, things, todayISO, uid } from './utils/format';
import { burst } from './utils/confetti';
interface EmitOptions { toast?: string; kind?: ToastKind; undo?: Draft[]; immediate?: boolean; }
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
setMe: (id: string) => void;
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
const derived = useMemo(() => applyEvents(base, dedupe([...remote, ...queue])), [base, remote, queue]);
const me = derived.users.find((u) => u.id === meId) ?? null;
queueRef.current = queue;
ghRef.current = gh;
tripRef.current = derived.trip;
const categoryOf = useCallback(
(id: string): Category =>
derived.categories.find((c) => c.id === id) ?? { id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' },
[derived.categories]
);
const userOf = useCallback(
(id: string | null) => (id ? derived.users.find((u) => u.id === id) : undefined),
[derived.users]
);
const locations = useMemo(() => {
const set = new Set<string>(BASE_LOCATIONS);
derived.items.forEach((i) => { if (i.location) set.add(i.location); });
return [...set];
}, [derived.items]);
/* ── загрузка из IndexedDB ── */
useEffect(() => {
let alive = true;
(async () => {
const seeded = await db.loadSeeded();
const [b, r, q, t, m, g, http, ev, v, ls] = await Promise.all([
db.loadBase(), db.loadRemote(), db.loadQueue(), db.loadTrips(), db.loadMe(),
db.loadGitHub(), db.loadHttp(), db.loadEventCache(), db.loadViews(), db.loadLastSync()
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
}
}, []);
/* Шаг 2 (pullRemote): скачиваем из events/ все файлы событий — свои и других участников,
плюс catalog.json / users.json / history.json — и возвращаем снимок для применения. */
const pullRemote = useCallback(async (cfg: GitHubConfig) => {
const snap = await readRepo(cfg, httpRef.current, eventCacheRef.current);
httpRef.current = snap.http;
eventCacheRef.current = snap.eventCache;
void db.saveHttp(snap.http);
void db.saveEventCache(snap.eventCache);
return snap;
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
setQueue([]);
setRemote([]);
}
/* 1) сначала полностью выгружаем локальную очередь в events/ */
await flushQueue(cfg);
/* 2) сразу после этого скачиваем все события семьи, применяем и обновляем экран */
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
/* Синхронно обновляем ref и локальную базу, чтобы немедленный syncNow увидел событие. */
queueRef.current = [...queueRef.current, ...events];
setQueue(queueRef.current);
void db.saveQueue(queueRef.current);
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
}, [meId, pushToast, schedulePush, syncNow]);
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
const item: Item = { id: uid(), ...data, assignedTo: null, packed: false, packedBy: null };
emit([{ action: 'item/add', payload: { item } }], {
toast: '«' + item.name + '» добавлена в базу',
undo: [{ action: 'item/delete', payload: { id: item.id } }]
});
}, [emit]);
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
const setMe = useCallback((id: string) => {
setMeId(id);
const u = derived.users.find((x) => x.id === id);
pushToast('Вы — ' + (u?.name ?? 'участник'), 'info');
}, [derived.users, pushToast]);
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
const compacted: CatalogFile = {
items: derived.items.map((i) => ({ ...i, toTake: false, assignedTo: null, packed: false, packedBy: null })),
categories: derived.categories,
trip: { ...derived.trip, dateFrom: addDays(todayISO(), 14), dateTo: addDays(todayISO(), 16) }
};
const nextTrips = [trip, ...trips];
setBase({ catalog: compacted, users: derived.users });
setRemote([]);
setQueue([]);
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
const parsed = csvToItems(text, derived.categories);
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
}, [derived.categories, emit, pushToast]);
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
await initRepo(cfg, { catalog: { ...derived }, users: derived.users }, trips);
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
ready, trips, me, locations,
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
addUser, setMe,
finishTrip, loadTrip, deleteTrip,
exportCsv, importCsv,
views, saveView, deleteView,
confettiHost
};
return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
`);

/* ═══════════════ src/screens/SettingsScreen.tsx (подвал PWA 1.0.3) ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import {
Archive, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
QrCode, Sun, Tag, Trash2, Upload, Users
} from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { palette } from '../theme';
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';
export function SettingsScreen() {
const {
items, categories, users, me, trips, locations, theme, setTheme,
gh, sync, pending, online, openSheet, setMe, reorderCategories,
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
<button key={u.id} onClick={() => setMe(u.id)}
className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}>
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>✓</span>
</button>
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
Места хранения: {locations.join(', ')} — новое место вводится в карточке вещи.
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
<code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">Название;Категория;Место хранения;Количество;Комментарий</code>
<p className="mt-1.5 leading-relaxed">
Комментарий выгружается из заметки вещи; переносы строк и «;» внутри комментария экранируются кавычками.
При импорте колонка «Комментарий» сохраняется в карточку. Неизвестные категории создаются автоматически.
Разделители «;» и «,» понимаются оба, старый формат без комментария тоже читается.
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
'Чтение применяет события по времени поверх базы — результат одинаков на всех устройствах.',
'Автоотправка изменений — 1.5 секунды. «Обновить» работает в два шага: сначала выгружает локальную очередь в events/, затем скачивает все события семьи.',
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
В дорогу · PWA 1.0.3 · офлайн-первый семейный чек-лист
</p>
</div>
);
}
`);

/* ═══════════════ public/icon.svg («Палатка и котелок», 64-сетка, толстые штрихи) ═══════════════ */
write('public/icon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">
<rect width="64" height="64" fill="#1c4532"/>
<path d="M24 31 17.5 51h13Z" fill="#0d2b1d"/>
<g fill="none" stroke="#f6f2e8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
<path d="M24 18 8.5 51h31Z"/>
</g>
<g fill="none" stroke="#f6f2e8" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">
<path d="m19.5 7 9 10"/>
<path d="M28.5 7l-9 10"/>
<path d="M50 12 41 51"/>
<path d="m50 12 9 39"/>
<path d="M50 12v6.5"/>
</g>
<g fill="#f59e0b">
<path d="M44.9 47 47.8 35.5 49.6 47Z"/>
<path d="M50.4 47 52.2 35.5 55.1 47Z"/>
</g>
<circle cx="50" cy="24" r="6.5" fill="#f6f2e8"/>
</svg>
`);

/* ═══════════════ public/favicon.svg (та же иллюстрация, скругление под вкладку) ═══════════════ */
write('public/favicon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<rect width="64" height="64" rx="14" fill="#1c4532"/>
<path d="M24 31 17.5 51h13Z" fill="#0d2b1d"/>
<g fill="none" stroke="#f6f2e8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
<path d="M24 18 8.5 51h31Z"/>
</g>
<g fill="none" stroke="#f6f2e8" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">
<path d="m19.5 7 9 10"/>
<path d="M28.5 7l-9 10"/>
<path d="M50 12 41 51"/>
<path d="m50 12 9 39"/>
<path d="M50 12v6.5"/>
</g>
<g fill="#f59e0b">
<path d="M44.9 47 47.8 35.5 49.6 47Z"/>
<path d="M50.4 47 52.2 35.5 55.1 47Z"/>
</g>
<circle cx="50" cy="24" r="6.5" fill="#f6f2e8"/>
</svg>
`);

/* ═══════════════ scripts/generate-icons.mjs (чистый Node.js: zlib + RGBA + CRC32) ═══════════════ */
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
/* ── Палитра 1.0.3: сплошной тёмно-зелёный фон, кремовые линии, янтарное пламя ── */
const BG = [28, 69, 50];
const CREAM = [246, 242, 232];
const DARK = [13, 43, 29];
const AMBER = [245, 158, 11];
/* ── Геометрия в пространстве 64x64 (идентична public/icon.svg) ── */
function segDistSq(px, py, ax, ay, bx, by) {
const dx = bx - ax;
const dy = by - ay;
const len2 = dx * dx + dy * dy;
let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
t = t < 0 ? 0 : t > 1 ? 1 : t;
const qx = px - (ax + dx * t);
const qy = py - (ay + dy * t);
return qx * qx + qy * qy;
}
function inTri(px, py, ax, ay, bx, by, cx, cy) {
const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
return !(d1 < 0 || d2 < 0 || d3 < 0) || !(d1 > 0 || d2 > 0 || d3 > 0);
}
const seg = (x, y, ax, ay, bx, by, w) => segDistSq(x, y, ax, ay, bx, by) <= w * w;
function sample64(x, y) {
let c = BG;
/* тёмный треугольный вход палатки */
if (inTri(x, y, 24, 31, 17.5, 51, 30.5, 51)) c = DARK;
/* палатка: штрих 5/64 = 7.8% холста */
if (seg(x, y, 24, 18, 8.5, 51, 2.5)) c = CREAM;
if (seg(x, y, 24, 18, 39.5, 51, 2.5)) c = CREAM;
if (seg(x, y, 8.5, 51, 39.5, 51, 2.5)) c = CREAM;
/* перекрещенные стойки */
if (seg(x, y, 19.5, 7, 28.5, 17, 2.4)) c = CREAM;
if (seg(x, y, 28.5, 7, 19.5, 17, 2.4)) c = CREAM;
/* тренога */
if (seg(x, y, 50, 12, 41, 51, 2.4)) c = CREAM;
if (seg(x, y, 50, 12, 59, 51, 2.4)) c = CREAM;
/* подвес котелка */
if (seg(x, y, 50, 12, 50, 18.5, 2.4)) c = CREAM;
/* два язычка пламени */
if (inTri(x, y, 44.9, 47, 47.8, 35.5, 49.6, 47)) c = AMBER;
if (inTri(x, y, 50.4, 47, 52.2, 35.5, 55.1, 47)) c = AMBER;
/* круглый котелок поверх треноги */
const dx = x - 50;
const dy = y - 24;
if (dx * dx + dy * dy <= 42.25) c = CREAM;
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

/* ═══════════════ сразу генерируем PNG (импорт刚 записанного генератора, без child_process) ═══════════════ */
console.log('\nГенерация PNG-иконок «Палатка и котелок» (чистый Node.js, node:zlib):');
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
  ['TripWeather: тёмно-зелёный градиент в обеих темах',
    () => read('src/components/TripWeather.tsx').includes('from-[#1b4332]') &&
          read('src/components/TripWeather.tsx').includes('to-[#0f291e]') &&
          !read('src/components/TripWeather.tsx').includes('hero-bg')],
  ['store: автоотправка очереди через 1500 мс',
    () => /setTimeout\(\(\) => \{ void syncNow\(\); \}, 1500\)/.test(read('src/store.tsx'))],
  ['store: двухшаговый syncNow (flushQueue → pullRemote)',
    () => read('src/store.tsx').includes('flushQueue') && read('src/store.tsx').includes('pullRemote')],
  ['Chrome: TentCampIcon + вращение иконки при синхронизации',
    () => read('src/components/Chrome.tsx').includes('TentCampIcon') &&
          read('src/components/Chrome.tsx').includes('animate-spin')],
  ['ui.tsx: IconComponent size?: string | number',
    () => read('src/components/ui.tsx').includes('size?: string | number')],
  ['FishingIcons: size?: string | number + Number(size)',
    () => read('src/components/FishingIcons.tsx').includes('size?: string | number') &&
          read('src/components/FishingIcons.tsx').includes('Number(size)')],
  ['SettingsScreen: подвал PWA 1.0.3',
    () => read('src/screens/SettingsScreen.tsx').includes('PWA 1.0.3')],
  ['package.json: версия 1.0.3',
    () => JSON.parse(read('package.json')).version === '1.0.3'],
  ['Генератор PNG без canvas/sharp (только node:zlib)',
    () => !/from '(canvas|sharp|@napi-rs)/.test(read('scripts/generate-icons.mjs')) &&
          read('scripts/generate-icons.mjs').includes("from 'node:zlib'")],
  ['public/apple-touch-icon.png (180x180) создан', () => pngOk('public/apple-touch-icon.png')],
  ['public/icon-192.png создан', () => pngOk('public/icon-192.png')],
  ['public/icon-512.png создан', () => pngOk('public/icon-512.png')],
  ['public/icon.svg обновлён (палатка и котелок)',
    () => read('public/icon.svg').includes('#1c4532') && read('public/icon.svg').includes('circle')]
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
console.log('Версия: 1.0.3');
console.log('────────────────────────────────────────');
if (failed) {
  console.error('\n✗ Не прошло проверок: ' + failed + ' — inspect the files above manually.');
  process.exit(1);
}
console.log('\nДальше:');
console.log('  npm run build      # tsc --noEmit пройдёт без TS2322/TS2345');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nЧто изменилось:');
console.log('  • Карточка погоды — фиксированный тёмно-зелёный градиент, белый текст контрастен в обеих темах.');
console.log('  • Автоотправка очереди событий — 1.5 с; «Обновить» = flushQueue в events/ → pull всех событий семьи.');
console.log('  • Иконка приложения — палатка с котелком на костре (SVG + PNG 180/192/512, сплошной фон #1c4532).');
console.log('  • После обновления иконки на домашнем экране iPhone может понадобиться переустановить PWA.\n');