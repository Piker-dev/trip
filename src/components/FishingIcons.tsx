import React from 'react';
interface FishingIconProps {
size?: string | number;
className?: string;
style?: React.CSSProperties;
strokeWidth?: number;
'aria-hidden'?: boolean | 'true' | 'false';
}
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
/* Удочка с леской и поплавком — линейный стиль Lucide, strokeWidth 2. */
export function FishingRodIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M3 21C7 16 12 9 20 3" />
<circle cx="7.6" cy="17.4" r="1.6" />
<path d="M20 3v7.3" />
<circle cx="20" cy="12.4" r="2.1" />
<path d="M20 14.5v3" />
<path d="M15.5 20.5q2.1 -1.6 4.2 0t4.2 0" />
</svg>
);
}
/* Червяк — приманка, единый линейный стиль, strokeWidth 2. */
export function WormIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(Number(size), className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M4 17.5C4 14 6 12 9 12h6c2.5 0 4.5-2 4.5-4.5S17.5 3 15 3" />
<path d="M10.8 10.9v2.2" />
<path d="M13.2 10.9v2.2" />
</svg>
);
}
/* Логотип «В дорогу» 1.0.2: два камыша с початками на берегу слева, волны реки справа. */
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
