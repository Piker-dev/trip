import React from 'react';
import * as LucideIcons from 'lucide-react';

export type IconName = keyof typeof LucideIcons;

interface IconProps {
  name: IconName;
  size?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

export function Icon({ name, size = 24, className = '', style }: IconProps) {
  const IconComponent = LucideIcons[name] as React.ComponentType<any>;
  if (!IconComponent) {
    console.warn(`Иконка "${name}" не найдена в lucide-react`);
    return null;
  }
  
  const numericSize = typeof size === 'string' ? parseInt(size, 10) : size;
  
  return <IconComponent size={numericSize} className={className} style={style} />;
}

// Экспорт всех иконок для прямого использования
export * from 'lucide-react';
