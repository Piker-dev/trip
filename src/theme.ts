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
/* 1.0.8: единый универсальный пикер из 42 иконок — для категорий И мест хранения.
Никакой привязки к словам: пользователь сам выбирает иконку, она хранится в данных. */
export const PICKER_ICONS = [
'rod', 'worm', 'camp', 'tent', 'utensils', 'shirt', 'car',
'home', 'trees', 'warehouse', 'building', 'luggage', 'cart', 'bag',
'anchor', 'waves', 'battery', 'phone', 'axe', 'hammer', 'soda',
'bed', 'shield', 'briefcase', 'glasses', 'watch', 'snowflake', 'thermometer',
'package', 'box', 'fuel', 'compass', 'pin', 'key', 'pulse',
'fish', 'sailboat', 'backpack', 'zap', 'flame', 'droplet', 'tag'
];
/* Совместимость со старым именем списка иконок категорий. */
export const CATEGORY_ICONS = PICKER_ICONS;
/* Иконка места хранения по умолчанию — выбирается пользователем, не по названию. */
export const DEFAULT_LOCATION_ICON = 'pin';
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
