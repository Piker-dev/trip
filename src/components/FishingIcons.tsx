import React from 'react';
interface FishingIconProps {
size?: string | number;
className?: string;
style?: React.CSSProperties;
strokeWidth?: number;
'aria-hidden'?: boolean | 'true' | 'false';
}
/* Строгая типизация: size может быть string | number, перед рендером приводим через Number(size). */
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
/* Логотип 1.0.4 «классическая палатка» — сохранён для совместимости. */
export function TentCampIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 4.9 3.75 18.4h16.5Z M12 10.1 8.25 18.4h7.5Z" fill="currentColor" fillRule="evenodd" stroke="none" />
<path d="M3.4 18.4h17.2" />
</svg>
);
}
/* Логотип 1.0.5 «Ретро Роза ветров»: 4 длинных луча + 4 диагональных, медальон с точкой. */
export function CompassRoseIcon({ size = 24, className, style, ...rest }: FishingIconProps) {
const s = Number(size);
const angles = [0, 90, 180, 270];
return (
<svg
width={s}
height={s}
viewBox="0 0 24 24"
fill="none"
className={className}
style={style}
aria-hidden={rest['aria-hidden'] ?? 'true'}
>
{angles.map((a) => (
<g key={'diag-' + a} transform={'rotate(' + a + ' 12 12)'}>
<path d="M16.7 7.3 10.8 10.8 12 12Z" fill="currentColor" />
<path d="M16.7 7.3 13.2 13.2 12 12Z" fill="currentColor" fillOpacity={0.55} />
</g>
))}
{angles.map((a) => (
<g key={'main-' + a} transform={'rotate(' + a + ' 12 12)'}>
<path d="M12 2.25 9.75 12 12 12Z" fill="currentColor" />
<path d="M12 2.25 14.25 12 12 12Z" fill="currentColor" fillOpacity={0.55} />
</g>
))}
<path d="M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z M12 10.1a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 1 1 0-3.8Z" fill="currentColor" fillRule="evenodd" />
<circle cx="12" cy="12" r="0.9" fill="currentColor" />
</svg>
);
}
/* 1.0.6 «Склад»: пирамидка из трёх коробок — две внизу рядом, одна по центру сверху.
   Линейный стиль Lucide, strokeWidth 2, size?: string | number → Number(size). */
export function WarehouseBoxesIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<rect x="7.75" y="4" width="8.5" height="8" rx="1.2" />
<path d="M7.75 7.5h8.5" />
<rect x="2.5" y="13" width="8.5" height="8" rx="1.2" />
<path d="M2.5 16.5h8.5" />
<rect x="13" y="13" width="8.5" height="8" rx="1.2" />
<path d="M13 16.5h8.5" />
</svg>
);
}
/* 1.1.6: серия иконок-слоёв для уровней фильтров:
Layer1Icon — 1-й уровень (основная категория), Layer2Icon — 2-й (подкатегория 1),
Layer3Icon — 3-й (подкатегория 2). Линейный стиль Lucide, strokeWidth 2,
size?: string | number → Number(size). */
export function Layer1Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 3 21 8 12 13 3 8Z" />
</svg>
);
}
export function Layer2Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 2.5 20.5 7 12 11.5 3.5 7Z" />
<path d="M3.5 12.5 12 17 20.5 12.5" />
</svg>
);
}
export function Layer3Icon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M12 2 20 6.5 12 11 4 6.5Z" />
<path d="M4 11.5 12 16 20 11.5" />
<path d="M4 16.5 12 21 20 16.5" />
</svg>
);
}

