import type { ColorKey, ThemeMode } from './types';

export const COLOR_KEYS: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];

export const COLOR_NAMES: Record<ColorKey, string> = {
  blue: 'Синий',
  pink: 'Розовый',
  green: 'Зелёный',
  amber: 'Янтарный',
  violet: 'Фиолетовый',
  cyan: 'Бирюзовый',
  red: 'Красный',
  lime: 'Лаймовый'
};

export const palette = (key: ColorKey) => ({
  bg: 'rgb(var(--u-' + key + '-soft))',
  fg: 'rgb(var(--u-' + key + '-ink))',
  dot: 'rgb(var(--u-' + key + '-base))'
});

export const CATEGORY_ICONS = [
  'tent', 'utensils', 'zap', 'cross', 'shirt', 'backpack', 'paw', 'book',
  'camera', 'bike', 'wrench', 'gift', 'music', 'flame', 'umbrella', 'compass',
  'flashlight', 'smile', 'droplet', 'tag'
];

export const LOCATION_ICONS: Record<string, string> = {
  'Дом': 'home',
  'Гараж': 'car',
  'Дача': 'trees',
  'Кладовка': 'warehouse',
  'Работа': 'building',
  'Багажник': 'luggage'
};

export const BASE_LOCATIONS = ['Дом', 'Гараж', 'Дача'];

export const THEME_META: Record<ThemeMode, string> = { light: '#152D20', dark: '#0E1613' };

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_META[mode]);
  try {
    localStorage.setItem('vd:theme', mode);
  } catch {
    /* приватный режим */
  }
}

export function initialTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
