import type { CatalogFile, Category, Item, Trip, TripConfig, User } from './types';
import { addDays, todayISO } from './utils/format';

export const SEED_CATEGORIES: Category[] = [
  { id: 'camp', name: 'Лагерь', icon: 'tent', color: 'green' },
  { id: 'kitchen', name: 'Кухня', icon: 'utensils', color: 'amber' },
  { id: 'tech', name: 'Электроника', icon: 'zap', color: 'violet' },
  { id: 'med', name: 'Аптечка', icon: 'cross', color: 'red' },
  { id: 'clothes', name: 'Одежда', icon: 'shirt', color: 'cyan' }
];

export const SEED_USERS: User[] = [
  { id: 'u-alex', name: 'Алекс', color: 'blue' },
  { id: 'u-masha', name: 'Маша', color: 'pink' },
  { id: 'u-sestra', name: 'Сестра', color: 'green' }
];

type Row = [string, string, string, string, boolean, string | null, boolean, string | null];

const ROWS: Row[] = [
  ['Палатка 4-местная', 'camp', 'Гараж', 'Колышки — в боковом кармане, зимние — в отдельном мешочке. Проверить дуги перед выездом.', true, 'u-alex', true, 'u-alex'],
  ['Спальники ×4', 'camp', 'Дача', 'Комфорт до −10°. Детский — синий, не перепутать. После поездки сушить.', true, 'u-masha', true, 'u-masha'],
  ['Пенки-карематы ×4', 'camp', 'Гараж', 'Тонкие пенки мёрзли в Хибины — берём два слоя на каждого.', true, 'u-sestra', false, null],
  ['Тент от дождя 3×3', 'camp', 'Гараж', 'Стропа и растяжки — с ним. Вешать над входом, не над костром.', true, null, false, null],
  ['Стулья складные ×4', 'camp', 'Дача', 'В этот раз идём налегке.', false, null, false, null],
  ['Гитара', 'camp', 'Дом', '', false, null, false, null],
  ['Горелка + газ ×2', 'kitchen', 'Гараж', 'Зимняя смесь! Обычный газ на морозе не горит. Проверить пьезоподжиг.', true, 'u-alex', false, null],
  ['Котелки 2 и 3 л', 'kitchen', 'Дача', '3 л — минимум на четверых, вывод со сплава по Угре.', true, 'u-masha', false, null],
  ['Раскладка на 3 дня', 'kitchen', 'Дом', 'Меню — в заметках. Завтраки быстрые, ужины горячие.', true, 'u-masha', false, null],
  ['Вода 5 л + фильтр', 'kitchen', 'Дом', 'Набрать перед выездом, фильтр промыть.', true, null, false, null],
  ['Термос 1 л', 'kitchen', 'Дом', 'Чай на переходах. Крышку-кружку не забыть.', true, null, false, null],
  ['Повербанк 20 000 мА·ч', 'tech', 'Дом', 'Зарядить до 100%. Кабели: USB-C ×2, micro-USB.', true, 'u-alex', true, 'u-alex'],
  ['Фонарики налобные ×4', 'tech', 'Дом', 'Запасные батарейки в аптечке. Красный режим — чтобы не слепить.', true, 'u-sestra', true, 'u-sestra'],
  ['Рации (пара)', 'tech', 'Гараж', '', false, null, false, null],
  ['Аптечка походная', 'med', 'Дом', 'Обновить пластыри и бинт, добавить обезболивающее и антигистамин.', true, 'u-masha', false, null],
  ['Репеллент + SPF 50', 'med', 'Дом', 'Даже зимой SPF на снег обязателен.', true, null, false, null],
  ['Тёплые носки ×4 пары', 'clothes', 'Дом', 'Запасные носки — то, чего вечно не хватает.', true, 'u-sestra', false, null],
  ['Гамаши + кошки', 'clothes', 'Гараж', 'Пригодились в мае в Хибинах — на лёд обязательно.', true, 'u-alex', false, null],
  ['Пуховки ×4', 'clothes', 'Дом', '', true, null, false, null],
  ['Складная пила', 'camp', 'Гараж', 'Забыли на Волге — дров не напилить.', false, null, false, null]
];

export function seedItems(): Item[] {
  return ROWS.map((r, i) => ({
    id: 'i' + (i + 1),
    name: r[0],
    category: r[1],
    location: r[2],
    note: r[3],
    toTake: r[4],
    assignedTo: r[5],
    packed: r[6],
    packedBy: r[7]
  }));
}

export function seedTrip(): TripConfig {
  const t = todayISO();
  return {
    destination: 'Карелия, Ладожские шхеры',
    lat: 61.72,
    lon: 30.69,
    dateFrom: addDays(t, 3),
    dateTo: addDays(t, 5)
  };
}

export function seedHistory(items: Item[]): Trip[] {
  const t = todayISO();
  const pick = (names: string[]) =>
    names.map((n) => items.find((i) => i.name === n)).filter((i): i is Item => Boolean(i));
  const snap = (list: Item[]) =>
    list.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }));

  const a = pick(['Палатка 4-местная', 'Спальники ×4', 'Пенки-карематы ×4', 'Тент от дождя 3×3', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Раскладка на 3 дня', 'Вода 5 л + фильтр', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Репеллент + SPF 50']);
  const b = pick(['Палатка 4-местная', 'Спальники ×4', 'Стулья складные ×4', 'Тент от дождя 3×3', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Термос 1 л', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Тёплые носки ×4 пары']);
  const c = pick(['Палатка 4-местная', 'Спальники ×4', 'Пенки-карематы ×4', 'Гамаши + кошки', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Раскладка на 3 дня', 'Термос 1 л', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Пуховки ×4']);

  return [
    {
      id: 't-ugra',
      title: 'Сплав по Угре',
      destination: 'Калужская область, Угра',
      dateFrom: addDays(t, -46),
      dateTo: addDays(t, -44),
      comment: 'Гермомешки спасли телефоны на пороге — теперь берём всегда. Забыли репеллент: комары съели нас на стоянке. Котелок 3 л — минимум на четверых, маленький не берите.',
      itemIds: a.map((i) => i.id),
      snapshot: snap(a)
    },
    {
      id: 't-volga',
      title: 'Выходные на Волге',
      destination: 'Самарская Лука',
      dateFrom: addDays(t, -92),
      dateTo: addDays(t, -90),
      comment: 'Палатка выдержала ночной ливень — тент обязателен даже при «ясно». Термосы — лучшее решение осени. Не хватило складной пилы для дров и запасных носков.',
      itemIds: b.map((i) => i.id),
      snapshot: snap(b)
    },
    {
      id: 't-khibiny',
      title: 'Майские в Хибины',
      destination: 'Хибины, Кировск',
      dateFrom: addDays(t, -206),
      dateTo: addDays(t, -203),
      comment: 'Снег на перевалах даже в мае: гамаши и кошки пригодились. Пенки тонкие — мёрзли ночами. Газ кончился на второй день: на холод берите 3 баллона и зимнюю смесь.',
      itemIds: c.map((i) => i.id),
      snapshot: snap(c)
    }
  ];
}

export function makeSeed(): { catalog: CatalogFile; users: User[]; trips: Trip[] } {
  const items = seedItems();
  return {
    catalog: { items, categories: SEED_CATEGORIES.map((c) => ({ ...c })), trip: seedTrip() },
    users: SEED_USERS.map((u) => ({ ...u })),
    trips: seedHistory(items)
  };
}
