#!/usr/bin/env node
/* fix-cors-422.mjs — CORS + 422/409. Меняет ТОЛЬКО src/api/github.ts и vite.config.ts. */
import fs from 'node:fs';

const GH = 'src/api/github.ts';
const VC = 'vite.config.ts';
for (const f of [GH, VC]) if (!fs.existsSync(f)) { console.error('✗ Не найден ' + f + ' — запускайте из корня проекта.'); process.exit(1); }

const SRC = String.raw`import type {
AppEvent, BaseSnapshot, CatalogFile, FileResult, GitHubConfig, HistoryFile,
HttpCacheEntry, PendingCompaction, RemoteEntry, Trip, User, UsersFile
} from '../types';
import { dedupe } from '../utils/events';

const API = 'https://api.github.com';
const TIMEOUT = 15000;

export class GitHubError extends Error {
status: number;
constructor(message: string, status: number) {
super(message);
this.status = status;
this.name = 'GitHubError';
}
}

/* CORS-FIX: в запросах только заголовки, разрешённые preflight'ом GitHub.
Все заголовки кэширования и условных запросов, а также опция fetch cache удалены:
из-за них preflight падал (status null), а Workbox писал no-response.
Анти-кэш для GET — только query-параметр ?t=Date.now(). */
const headers = (cfg: GitHubConfig, withBody: boolean): Record<string, string> => {
const h: Record<string, string> = {
Authorization: 'Bearer ' + cfg.token.trim(),
Accept: 'application/vnd.github+json'
};
/* Content-Type — только для запросов с телом (POST / PUT / DELETE), никогда для GET. */
if (withBody) h['Content-Type'] = 'application/json';
return h;
};

function toBase64(text: string): string {
const bytes = new TextEncoder().encode(text);
let bin = '';
const step = 0x8000;
for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode(...bytes.subarray(i, i + step));
return btoa(bin);
}

function fromBase64(b64: string): string {
const bin = atob(b64.replace(/\s/g, ''));
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
return new TextDecoder().decode(bytes);
}

function humanError(status: number, body: string): string {
let msg = '';
try { msg = String((JSON.parse(body) as { message?: string }).message ?? ''); } catch { /* не JSON */ }
if (status === 401) return 'Токен не принят (401). Проверьте Personal Access Token.';
if (status === 403) return 'Доступ запрещён или исчерпан лимит API (403). Подождите минуту.';
if (status === 404) return 'Репозиторий или файл не найден (404). Проверьте owner/repo и права токена.';
if (status === 409) return 'Конфликт версий (409)' + (msg ? ': ' + msg : '. Повторите синхронизацию.');
if (status === 422) return 'GitHub отклонил запрос (422)' + (msg ? ': ' + msg : '. Проверьте название репозитория.');
return 'GitHub ответил ' + status + (msg ? ': ' + msg : '. ' + body.slice(0, 140));
}

const bust = (p: string): string => p + (p.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();

async function request(cfg: GitHubConfig, p: string, init: RequestInit = {}): Promise<Response> {
const method = String(init.method ?? 'GET').toUpperCase();
const body = init.body ?? null;
const ctrl = new AbortController();
const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
try {
/* init.headers и init.cache намеренно игнорируются — заголовки собираем сами. */
return await fetch(API + (method === 'GET' ? bust(p) : p), {
method,
body,
signal: ctrl.signal,
headers: headers(cfg, body !== null)
});
} catch (e) {
if ((e as Error).name === 'AbortError') throw new GitHubError('GitHub не ответил за 15 секунд.', 0);
throw new GitHubError('Нет связи с GitHub. События останутся в очереди.', 0);
} finally {
clearTimeout(timer);
}
}

interface RepoInfo { fullName: string; isPrivate: boolean; canPush: boolean }

const repoInfo = (text: string): RepoInfo => {
const json = JSON.parse(text) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
return { fullName: json.full_name, isPrivate: json.private, canPush: json.permissions?.push !== false };
};

const repoPath = (cfg: GitHubConfig): string => '/repos/' + cfg.owner + '/' + cfg.repo;
const filePath = (cfg: GitHubConfig, p: string): string => repoPath(cfg) + '/contents/' + encodeURI(p);

export async function verify(cfg: GitHubConfig): Promise<RepoInfo> {
const res = await request(cfg, repoPath(cfg));
const text = await res.text();
if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
return repoInfo(text);
}

/* ensureRepo: GET -> (200 ? готово : POST) -> (422 ? повторный GET : ошибка). */
export async function createPrivateRepo(
cfg: GitHubConfig,
name: string,
description = 'В дорогу — данные семьи'
): Promise<RepoInfo> {
const target: GitHubConfig = { ...cfg, repo: name };
/* 1) Сначала всегда GET: репозиторий уже есть — POST /user/repos НЕ вызываем. */
const pre = await request(target, repoPath(target));
if (pre.status === 200) return repoInfo(await pre.text());
/* 2) Репозитория нет — создаём закрытый. */
const res = await request(target, '/user/repos', {
method: 'POST',
body: JSON.stringify({ name, private: true, description, auto_init: false })
});
if (res.ok) return repoInfo(await res.text());
/* 3) 422 (имя уже занято) — повторный GET и считаем репозиторий подключённым. */
if (res.status === 422) {
const post = await request(target, repoPath(target));
if (post.status === 200) return repoInfo(await post.text());
}
const text = await res.text();
throw new GitHubError(humanError(res.status, text), res.status);
}

export async function getFile(cfg: GitHubConfig, p: string, etag?: string | null): Promise<FileResult> {
void etag; /* параметр сохранён для совместимости; условные заголовки не отправляем. */
const res = await request(cfg, filePath(cfg, p));
if (res.status === 404) return { kind: 'missing' };
const text = await res.text();
if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
const json = JSON.parse(text) as { content?: string; sha: string };
if (!json.content) return { kind: 'missing' };
return { kind: 'ok', text: fromBase64(json.content), sha: json.sha, etag: res.headers.get('ETag') };
}

/* PUT: при 422/409 берём актуальный sha через GET и повторяем запись один раз. */
export async function putFile(cfg: GitHubConfig, p: string, content: string, sha: string | undefined, message: string): Promise<void> {
const url = filePath(cfg, p);
const bodyOf = (s: string | undefined): string => JSON.stringify({ message, content: toBase64(content), ...(s ? { sha: s } : {}) });
let res = await request(cfg, url, { method: 'PUT', body: bodyOf(sha) });
if (res.ok) return;
if (res.status === 422 || res.status === 409) {
const cur = await request(cfg, url);
if (cur.ok) {
const data = JSON.parse(await cur.text()) as { sha?: string };
if (data.sha) {
res = await request(cfg, url, { method: 'PUT', body: bodyOf(data.sha) });
if (res.ok) return;
}
}
}
const text = await res.text();
throw new GitHubError(humanError(res.status, text), res.status);
}

export async function deleteFile(cfg: GitHubConfig, p: string, sha: string, message: string): Promise<void> {
const res = await request(cfg, filePath(cfg, p), { method: 'DELETE', body: JSON.stringify({ message, sha }) });
if (res.ok || res.status === 404) return;
const text = await res.text();
throw new GitHubError(humanError(res.status, text), res.status);
}

export async function listFolder(cfg: GitHubConfig, p: string): Promise<RemoteEntry[]> {
const res = await request(cfg, filePath(cfg, p));
if (res.status === 404) return [];
const text = await res.text();
if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
const json = JSON.parse(text);
if (!Array.isArray(json)) return [];
return json
.filter((e: { type: string }) => e.type === 'file')
.map((e: { name: string; path: string; sha: string }) => ({ name: e.name, path: e.path, sha: e.sha }));
}

const parseCatalog = (text: string): CatalogFile => {
const json = JSON.parse(text) as Partial<CatalogFile>;
return {
items: Array.isArray(json.items) ? json.items : [],
categories: Array.isArray(json.categories) ? json.categories : [],
...(json.trip ? { trip: json.trip } : {})
};
};

const parseUsers = (text: string): User[] => {
const json = JSON.parse(text) as Partial<UsersFile>;
return Array.isArray(json.users) ? json.users : [];
};

const parseHistory = (text: string): Trip[] => {
const json = JSON.parse(text) as Partial<HistoryFile>;
return Array.isArray(json.trips) ? json.trips : [];
};

export interface RepoSnapshot {
base: BaseSnapshot;
trips: Trip[];
events: AppEvent[];
eventFiles: RemoteEntry[];
hasCatalog: boolean;
http: Record<string, HttpCacheEntry>;
eventCache: Record<string, AppEvent>;
}

export async function readRepo(
cfg: GitHubConfig,
httpCache: Record<string, HttpCacheEntry>,
eventCache: Record<string, AppEvent>
): Promise<RepoSnapshot> {
const http = { ...httpCache };
const cache = { ...eventCache };

const readCached = async (p: string): Promise<string | null> => {
const res = await getFile(cfg, p, http[p]?.etag ?? null);
if (res.kind === 'not-modified') return http[p]?.text ?? null;
if (res.kind === 'missing') { delete http[p]; return null; }
http[p] = { etag: res.etag, text: res.text, sha: res.sha };
return res.text;
};

const [catText, usrText, histText, eventFiles] = await Promise.all([
readCached('catalog.json'),
readCached('users.json'),
readCached('history.json'),
listFolder(cfg, 'events')
]);

const live = new Set(eventFiles.map((f) => f.path));
for (const key of Object.keys(cache)) if (!live.has(key)) delete cache[key];

const missing = eventFiles.filter((f) => !cache[f.path]);
for (let i = 0; i < missing.length; i += 4) {
await Promise.all(
missing.slice(i, i + 4).map(async (f) => {
const res = await getFile(cfg, f.path);
if (res.kind === 'ok') {
try { cache[f.path] = JSON.parse(res.text) as AppEvent; } catch { /* битый файл пропускаем */ }
}
})
);
}

const events = eventFiles.map((f) => cache[f.path]).filter(Boolean);

return {
base: {
catalog: catText ? parseCatalog(catText) : { items: [], categories: [] },
users: usrText ? parseUsers(usrText) : []
},
trips: histText ? parseHistory(histText) : [],
events: dedupe(events),
eventFiles,
hasCatalog: Boolean(catText),
http,
eventCache: cache
};
}

export async function initRepo(cfg: GitHubConfig, base: BaseSnapshot, trips: Trip[]): Promise<void> {
const [cat, usr, hist] = await Promise.all([
getFile(cfg, 'catalog.json'),
getFile(cfg, 'users.json'),
getFile(cfg, 'history.json')
]);
const shaOf = (r: FileResult) => (r.kind === 'ok' ? r.sha : undefined);
await putFile(cfg, 'catalog.json', JSON.stringify(base.catalog, null, 2), shaOf(cat), 'В дорогу: инициализация каталога');
await putFile(cfg, 'users.json', JSON.stringify({ users: base.users }, null, 2), shaOf(usr), 'В дорогу: участники семьи');
await putFile(cfg, 'history.json', JSON.stringify({ trips }, null, 2), shaOf(hist), 'В дорогу: архив поездок');
}

export async function compactRepo(cfg: GitHubConfig, payload: PendingCompaction): Promise<void> {
const [cat, usr, hist] = await Promise.all([
getFile(cfg, 'catalog.json'),
getFile(cfg, 'users.json'),
getFile(cfg, 'history.json')
]);
const shaOf = (r: FileResult) => (r.kind === 'ok' ? r.sha : undefined);
await putFile(cfg, 'catalog.json', JSON.stringify(payload.catalog, null, 2), shaOf(cat), 'В дорогу: каталог после поездки');
await putFile(cfg, 'users.json', JSON.stringify({ users: payload.users }, null, 2), shaOf(usr), 'В дорогу: участники');
await putFile(cfg, 'history.json', JSON.stringify(payload.history, null, 2), shaOf(hist), 'В дорогу: поездка в архив');

const files = await listFolder(cfg, 'events');
for (const f of files) {
await deleteFile(cfg, f.path, f.sha, 'В дорогу: очистка применённых событий');
}
}
`;

/* Самопроверка: в новом файле не должно остаться запрещённых токенов. */
for (const bad of ['Cache-Control', 'Pragma', 'Expires', 'no-store', 'no-cache', 'X-GitHub-Api-Version', 'If-None-Match']) {
  if (SRC.includes(bad)) { console.error('✗ В шаблоне остался запрещённый токен: ' + bad); process.exit(1); }
}

if (fs.readFileSync(GH, 'utf8') === SRC) console.log('· ' + GH + ': уже исправлен');
else { fs.writeFileSync(GH, SRC, 'utf8'); console.log('✓ ' + GH + ': только 3 CORS-заголовка, ?t= для GET, ensureRepo GET-first, PUT 422/409 → повтор с актуальным sha'); }

/* vite.config.ts: убираем route api.github.com из runtimeCaching (SW больше не перехватывает). */
let vc = fs.readFileSync(VC, 'utf8');
const entry = /,?\s*\{[^{}]*urlPattern[^{}]*github[^{}]*\}/;
if (entry.test(vc)) {
  vc = vc.replace(entry, '');
  if (!vc.includes('api.github.com сознательно')) {
    vc = vc.replace('runtimeCaching: [', "/* api.github.com сознательно НЕ перехватывается Service Worker: CORS-preflight + Workbox no-response. */\nruntimeCaching: [");
  }
  fs.writeFileSync(VC, vc, 'utf8');
  console.log('✓ ' + VC + ': запись api.github.com удалена из runtimeCaching');
} else console.log('· ' + VC + ': api.github.com уже не перехватывается');

console.log('\nДальше: npm run build  →  обновите страницу с очисткой Service Worker (DevTools → Application → Unregister / жёсткая перезагрузка).');