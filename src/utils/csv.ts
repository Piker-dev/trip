import type { Category, Item } from '../types';
import { uid } from './format';
const HEADER = ['ID', 'Название', 'Категория', 'Подкатегория 1', 'Подкатегория 2', 'Место хранения', 'Количество', 'Поездок', 'Комментарий'];
/* Кавычки экранируют всё: переносы строк, точки с запятой и сами кавычки внутри комментария. */
const esc = (v: string | number): string => '"' + String(v ?? '').replace(/"/g, '""') + '"';
export function buildCsv(items: Item[], categories: Category[]): string {
const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Разное';
const rows = items.map((i) => [
i.code ?? '',
i.name,
nameOf(i.category),
i.subCategory1 ?? '',
i.subCategory2 ?? '',
i.location,
i.quantity ?? 1,
i.tripsCount ?? 0,
i.note ?? ''
].map(esc).join(';'));
return '\uFEFF' + [HEADER.join(';'), ...rows].join('\r\n');
}
export function downloadCsv(filename: string, content: string): void {
const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export function parseCsv(text: string): string[][] {
const src = text.replace(/^\uFEFF/, '');
const rows: string[][] = [];
let row: string[] = [];
let cur = '';
let quoted = false;
for (let i = 0; i < src.length; i++) {
const ch = src[i];
if (quoted) {
if (ch === '"') {
if (src[i + 1] === '"') { cur += '"'; i++; }
else quoted = false;
} else cur += ch;
} else if (ch === '"') quoted = true;
else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
else if (ch !== '\r') cur += ch;
}
if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
export interface CsvImport { items: Item[]; newCategories: Category[]; skipped: number; }
const ROTATION: Category['color'][] = ['cyan', 'violet', 'amber', 'lime', 'red', 'blue', 'pink', 'green'];
export function csvToItems(text: string, categories: Category[], usedCodes: Iterable<string> = []): CsvImport {
const rows = parseCsv(text);
if (!rows.length) return { items: [], newCategories: [], skipped: 0 };
const head = rows[0].map((h) => h.trim().toLowerCase());
const idxOf = (...names: string[]) => {
for (const n of names) {
const i = head.indexOf(n);
if (i >= 0) return i;
}
return -1;
};
const hasHeader = idxOf('название', 'name') >= 0;
/* Старые файлы без подкатегорий и без ID читаются тоже: колонки ищутся по заголовкам. */
const iCode = hasHeader ? idxOf('id', 'код', 'номер') : -1;
const iName = hasHeader ? idxOf('название', 'name') : 1;
const iCat = hasHeader ? idxOf('категория', 'category') : 0;
const iSub1 = hasHeader ? idxOf('подкатегория 1', 'подкатегория1', 'sub1', 'subcat1', 'subcategory1') : -1;
const iSub2 = hasHeader ? idxOf('подкатегория 2', 'подкатегория2', 'sub2', 'subcat2', 'subcategory2') : -1;
const iLoc = hasHeader ? idxOf('место хранения', 'storage', 'место') : 2;
const iQty = hasHeader ? idxOf('количество', 'кол-во', 'qty', 'quantity') : -1;
const iTrips = hasHeader ? idxOf('поездок', 'поездки', 'trips', 'tripscount') : -1;
const iNote = hasHeader ? idxOf('комментарий', 'заметка', 'note', 'comment') : 3;
const cell = (r: string[], i: number) => (i >= 0 ? String(r[i] ?? '').trim() : '');
const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
const newCategories: Category[] = [];
const catId = (name: string): string => {
const clean = name || 'Разное';
const key = clean.toLowerCase();
const found = byName.get(key);
if (found) return found;
const id = uid();
newCategories.push({ id, name: clean, icon: 'tag', color: ROTATION[newCategories.length % ROTATION.length] });
byName.set(key, id);
return id;
};
const used = new Set<string>(usedCodes);
let skipped = 0;
const items: Item[] = [];
for (const r of hasHeader ? rows.slice(1) : rows) {
const name = cell(r, iName);
if (!name) { skipped++; continue; }
const qtyRaw = Math.round(parseFloat(cell(r, iQty).replace(',', '.')));
const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.min(qtyRaw, 9999) : 1;
const tripsRaw = Math.round(parseFloat(cell(r, iTrips).replace(',', '.')));
const tripsCount = Number.isFinite(tripsRaw) && tripsRaw > 0 ? Math.min(tripsRaw, 9999) : 0;
const codeRaw = cell(r, iCode);
const code = /^[1-9]\d{4}$/.test(codeRaw) && !used.has(codeRaw) ? codeRaw : undefined;
if (code) used.add(code);
items.push({
id: uid(),
code,
name,
category: catId(cell(r, iCat)),
subCategory1: cell(r, iSub1) || undefined,
subCategory2: cell(r, iSub2) || undefined,
location: cell(r, iLoc) || 'Дом',
note: cell(r, iNote),
quantity,
tripsCount,
toTake: false,
assignedTo: null,
packed: false,
packedBy: null
});
}
return { items, newCategories, skipped };
}
