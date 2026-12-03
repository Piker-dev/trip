import React from 'react';

interface FishingIconProps {
  size?: string | number;
  className?: string;
  strokeWidth?: number;
}

export function RodIcon({ size = 24, className = '', strokeWidth = 2 }: FishingIconProps) {
  const s = typeof size === 'string' ? parseInt(size, 10) : size;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Удочка */}
      <line x1="3" y1="21" x2="15" y2="9" />
      {/* Леска */}
      <path d="M15 9 L18 6 L21 9" />
      {/* Поплавок */}
      <circle cx="21" cy="12" r="1.5" />
    </svg>
  );
}

export function WormIcon({ size = 24, className = '', strokeWidth = 2 }: FishingIconProps) {
  const s = typeof size === 'string' ? parseInt(size, 10) : size;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Червяк */}
      <path d="M4 12 Q8 8, 12 12 T20 12" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

export function SailboatIcon({ size = 24, className = '', strokeWidth = 2 }: FishingIconProps) {
  const s = typeof size === 'string' ? parseInt(size, 10) : size;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Парус */}
      <path d="M12 3 L12 15 L6 15 Z" />
      {/* Корпус лодки */}
      <path d="M4 18 L20 18 L18 21 L6 21 Z" />
    </svg>
  );
}

export function ReedLogo({ size = 24, className = '', strokeWidth = 2 }: FishingIconProps) {
  const s = typeof size === 'string' ? parseInt(size, 10) : size;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Камыш слева */}
      <line x1="6" y1="21" x2="6" y2="8" />
      <ellipse cx="6" cy="6" rx="1" ry="2" fill="currentColor" />
      {/* Камыш справа */}
      <line x1="10" y1="21" x2="10" y2="10" />
      <ellipse cx="10" cy="8" rx="1" ry="2" fill="currentColor" />
      {/* Волны */}
      <path d="M14 18 Q16 16, 18 18 T22 18" />
      <path d="M14 21 Q16 19, 18 21 T22 21" />
    </svg>
  );
}
