import type { Category, Item } from '../types';
import { uid } from './format';
const HEADER = ['Название', 'Категория', 'Место хранения', 'Количество', 'Комментарий'];
/* Кавычки экранируют всё: переносы строк, точки с запятой и сами кавычки внутри комментария. */
const esc = (v: string): string => '"' + String(v ?? '').replace(/"/g, '""') + '"';
export function buildCsv(items: Item[], categories: Category[]): string {
const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Без категории';
const rows = items.map((i) =>
[i.name, nameOf(i.category), i.location, String(i.quantity ?? 1), i.note ?? ''].map((v) => esc(String(v ?? ''))).join(';')
);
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
export function csvToItems(text: string, categories: Category[]): CsvImport {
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
const iCat = hasHeader ? idxOf('категория', 'category') : 0;
const iName = hasHeader ? idxOf('название', 'name') : 1;
const iLoc = hasHeader ? idxOf('место хранения', 'storage', 'место') : 2;
const iQty = hasHeader ? idxOf('количество', 'кол-во', 'qty', 'quantity') : -1;
const iNote = hasHeader ? idxOf('комментарий', 'заметка', 'note', 'comment') : -1;
const cell = (r: string[], i: number) => (i >= 0 ? String(r[i] ?? '').trim() : '');
const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
const newCategories: Category[] = [];
const catId = (name: string): string => {
const clean = name || 'Без категории';
const key = clean.toLowerCase();
const found = byName.get(key);
if (found) return found;
const id = uid();
newCategories.push({ id, name: clean, icon: 'tag', color: ROTATION[newCategories.length % ROTATION.length] });
byName.set(key, id);
return id;
};
let skipped = 0;
const items: Item[] = [];
for (const r of hasHeader ? rows.slice(1) : rows) {
const name = cell(r, iName);
if (!name) { skipped++; continue; }
const qtyRaw = parseInt(cell(r, iQty).replace(',', '.'), 10);
const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
items.push({
id: uid(),
name,
category: catId(cell(r, iCat)),
location: cell(r, iLoc) || 'Дом',
note: cell(r, iNote),
quantity,
toTake: false,
assignedTo: null,
packed: false,
packedBy: null
});
}
return { items, newCategories, skipped };
}
