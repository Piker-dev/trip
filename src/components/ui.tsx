import React, { useEffect, useState } from 'react';
import {
AlertTriangle, Anchor, Axe, Backpack, BatteryCharging, Bed, Bike, BookOpen, Box, Briefcase,
Building2, Camera, Car, Check, CheckCheck, CheckCircle2, ChevronDown, Cloud, CloudDrizzle,
CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Compass, Cross, CupSoda, Droplet,
Fish, Flag, Flame, Flashlight, Fuel, Gift, Glasses, Hammer, HeartPulse, Home, Info, Key,
Loader2, Luggage, MapPin, Music, Package, PawPrint, Sailboat, Shield, Shirt, ShoppingBag,
ShoppingCart, SlidersHorizontal, Smartphone, Smile, Snowflake, Sun, Tag, Tent, Thermometer,
Trees, Umbrella, Utensils, Warehouse, Watch, Waves, Wrench, X, Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ColorKey, Toast, User } from '../types';
import { COLOR_NAMES, palette } from '../theme';
import { cx } from '../utils/format';
import { FishingRodIcon, TentCampIcon, WormIcon } from './FishingIcons';
/* Строгая типизация: size принимаем как string | number —
lucide-react и кастомные SVG-иконки компилируются без TS2322/TS2345. */
type IconComponent = React.ComponentType<{
size?: string | number; className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false';
}>;
/* 1.0.8: универсальный набор иконок — одинаковый для категорий и мест хранения. */
const ICONS: Record<string, IconComponent> = {
rod: FishingRodIcon, worm: WormIcon, camp: TentCampIcon,
tent: Tent, utensils: Utensils, shirt: Shirt, car: Car,
home: Home, trees: Trees, warehouse: Warehouse, building: Building2, luggage: Luggage,
cart: ShoppingCart, bag: ShoppingBag, anchor: Anchor, waves: Waves, battery: BatteryCharging,
phone: Smartphone, axe: Axe, hammer: Hammer, soda: CupSoda, bed: Bed, shield: Shield,
briefcase: Briefcase, glasses: Glasses, watch: Watch, snowflake: Snowflake, thermometer: Thermometer,
package: Package, box: Box, fuel: Fuel, compass: Compass, pin: MapPin, key: Key, pulse: HeartPulse,
fish: Fish, sailboat: Sailboat, backpack: Backpack, zap: Zap, flame: Flame, droplet: Droplet, tag: Tag,
/* совместимость со старыми ключами категорий */
paw: PawPrint, book: BookOpen, camera: Camera, bike: Bike, wrench: Wrench, gift: Gift,
music: Music, umbrella: Umbrella, flashlight: Flashlight, smile: Smile, cross: Cross,
/* погода */
sun: Sun, cloudSun: CloudSun, cloud: Cloud, rain: CloudRain, snow: CloudSnow,
drizzle: CloudDrizzle, storm: CloudLightning, fog: CloudFog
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
/* 1.0.8: компактная кнопка сворачивания фильтров с точкой-индикатором активности. */
export function FilterToggle({ open, active, onClick, size = 'md', label }: {
open: boolean; active?: boolean; onClick: () => void; size?: 'sm' | 'md'; label?: string;
}) {
const text = label ?? (open ? 'Свернуть фильтры' : 'Показать фильтры');
return (
<button
type="button"
onClick={onClick}
aria-expanded={open}
aria-label={text}
title={text}
className={cx(
'relative grid shrink-0 place-items-center rounded-xl border-2 transition active:scale-90',
size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
open
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/25'
: 'border-paper-200 bg-surface text-mute-2 hover:border-pine-300'
)}
>
<SlidersHorizontal size={size === 'sm' ? 15 : 17} />
{active && (
<span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-trail-500 ring-2 ring-paper-50" aria-hidden="true" />
)}
</button>
);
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
/* Основная категория: глубокий тёмно-зелёный при выборе. */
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
/* Подкатегории: светло-зелёный хвойный оттенок. */
export function SubChip({ active, label, count, onClick }: {
active: boolean; label: string; count?: number; onClick: () => void;
}) {
return (
<button
type="button"
aria-pressed={active}
aria-label={'Подкатегория ' + label}
onClick={onClick}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[12px] font-bold transition active:scale-95',
active
? 'border-pine-500 bg-pine-100 text-pine-900'
: 'border-pine-200/80 bg-pine-50/70 text-pine-800 hover:border-pine-300'
)}
>
<span className={active ? 'text-pine-500' : 'text-pine-400'}>#</span>
<span>{label}</span>
{count !== undefined && <span className={cx('text-[10px]', active ? 'text-pine-600' : 'text-pine-400')}>{count}</span>}
</button>
);
}
/* Места хранения: приглушённый серо-синий (сланцевый) тон. */
export function LocChip({ active, onClick, children, count, icon }: {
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
? 'border-[#2b4c5e] bg-[#2b4c5e] text-[#f6f2e8] shadow-md shadow-black/20'
: 'border-[#c4d3db] bg-[#e6edf0] text-[#244050] hover:border-[#2b4c5e]/60 dark:border-[#2d4552] dark:bg-[#1a2a33] dark:text-[#b8cdd9]'
)}
>
{icon && <Icon name={icon} size={13} />}
{children}
{count !== undefined && (
<span className={active ? 'text-[#f6f2e8]/70' : 'text-[#244050]/60 dark:text-[#b8cdd9]/70'}>{count}</span>
)}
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
<ActionLink onClick={onAction2}>{action2}</ActionLink>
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
{onEdit && <ActionLink onClick={onEdit} className="shrink-0">Изменить</ActionLink>}
</div>
);
}
/* 1.1.5: единый дизайн-стандарт второстепенных текстовых действий — ссылка-пилюля ActionLink.
Цветные бейджи участников под этот стандарт НЕ попадают. */
export function ActionLink({ children, onClick, className, title, disabled }: {
children: React.ReactNode; onClick?: () => void; className?: string; title?: string; disabled?: boolean;
}) {
return (
<button
type="button"
onClick={onClick}
title={title}
disabled={disabled}
className={cx(
'inline-flex items-center gap-1 rounded-md border border-pine-600/25 bg-pine-50/70 px-1.5 py-0.5 text-[11px] font-medium text-pine-700 underline decoration-dotted underline-offset-2 transition hover:bg-pine-100/80 active:scale-95 dark:border-pine-400/25 dark:bg-pine-900/30 dark:text-pine-300 dark:hover:bg-pine-900/50',
'disabled:cursor-not-allowed disabled:opacity-50',
className
)}
>
{children}
</button>
);
}
export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {
const pct = total ? Math.round((packed / total) * 100) : 0;
return (
<div className="relative mt-4 h-3 rounded-full bg-paper-200">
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
'absolute bottom-0 left-0 right-0 flex max-h-[88%] flex-col rounded-t-[1.8rem] bg-paper-50 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-full lg:max-w-lg lg:max-h-[85vh] lg:rounded-3xl',
shown ? 'translate-y-0' : 'translate-y-full'
)}>
<div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300 lg:hidden" />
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
