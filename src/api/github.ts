import type {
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

const headers = (cfg: GitHubConfig): HeadersInit => ({
  Authorization: 'Bearer ' + cfg.token.trim(),
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28'
});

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
let msg = ''; try { msg = String((JSON.parse(body) as { message?: string }).message ?? ''); } catch { /* не JSON */ }
  if (status === 401) return 'Токен не принят (401). Проверьте Personal Access Token.';
  if (status === 403) return 'Доступ запрещён или исчерпан лимит API (403). Подождите минуту.';
  if (status === 404) return 'Репозиторий или файл не найден (404). Проверьте owner/repo и права токена.';
  if (status === 409) return 'Конфликт версий (409)' + (msg ? ': ' + msg : '. Повторите синхронизацию.');
  if (status === 422) return 'GitHub отклонил запрос (422)' + (msg ? ': ' + msg : '. Проверьте название репозитория.');
  return 'GitHub ответил ' + status + '. ' + body.slice(0, 140);
}

async function rawRequest(cfg: GitHubConfig, p: string, init: RequestInit = {}, extra: HeadersInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    return await fetch(API + p, {
      ...init,
      signal: ctrl.signal,
      headers: { ...headers(cfg), ...extra, ...(init.headers ?? {}) }
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new GitHubError('GitHub не ответил за 15 секунд.', 0);
    throw new GitHubError('Нет связи с GitHub. События останутся в очереди.', 0);
  } finally {
    clearTimeout(timer);
  }
}

export async function verify(cfg: GitHubConfig): Promise<{ fullName: string; isPrivate: boolean; canPush: boolean }> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo);
  const text = await res.text();
  if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
  const json = JSON.parse(text) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
  return { fullName: json.full_name, isPrivate: json.private, canPush: json.permissions?.push !== false };
}

export async function getFile(cfg: GitHubConfig, p: string, etag?: string | null): Promise<FileResult> {
  const res = await request(
    cfg,
    '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p),
    { method: 'GET' },
    etag ? { 'If-None-Match': etag } : {}
  );
  if (res.status === 304) return { kind: 'not-modified' };
  if (res.status === 404) return { kind: 'missing' };
  const text = await res.text();
  if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
  const json = JSON.parse(text) as { content?: string; sha: string };
  if (!json.content) return { kind: 'missing' };
  return { kind: 'ok', text: fromBase64(json.content), sha: json.sha, etag: res.headers.get('ETag') };
}

export async function putFile(cfg: GitHubConfig, p: string, content: string, sha: string | undefined, message: string): Promise<void> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: toBase64(content), ...(sha ? { sha } : {}) })
  });
  if (res.ok) return;
  const text = await res.text();
  throw new GitHubError(humanError(res.status, text), res.status);
}

export async function deleteFile(cfg: GitHubConfig, p: string, sha: string, message: string): Promise<void> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha })
  });
  if (res.ok || res.status === 404) return;
  const text = await res.text();
  throw new GitHubError(humanError(res.status, text), res.status);
}

export async function listFolder(cfg: GitHubConfig, p: string): Promise<RemoteEntry[]> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p));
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
/* 1.1.6: страховка от ошибки 422. Если GitHub отвечает «repository already exists»
на POST /user/repos — не падаем, а проверяем GET /repos/owner/repo (verify) и,
если репозиторий существует и доступен, возвращаем его и продолжаем синхронизацию. */
export async function createPrivateRepo(
cfg: GitHubConfig,
name: string,
description = 'В дорогу — данные семьи'
): Promise<{ fullName: string; isPrivate: boolean; canPush: boolean }> {
const res = await request(cfg, '/user/repos', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ name, private: true, description, auto_init: false })
});
if (res.ok) {
const json = JSON.parse(await res.text()) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
return { fullName: json.full_name, isPrivate: json.private, canPush: json.permissions?.push !== false };
}
if (res.status === 422) {
/* Репозиторий с таким именем уже есть у пользователя — проверяем доступность и продолжаем. */
return await verify({ ...cfg, repo: name });
}
const text = await res.text();
throw new GitHubError(humanError(res.status, text), res.status);
}



/* FIX_422 — страховка от ошибок GitHub 422/409. Только транспортный слой, сигнатуры API не менялись. */
async function request(...args: Parameters<typeof rawRequest>): Promise<Response> {
const cfg = args[0] as GitHubConfig;
const path = String(args[1] ?? '');
const init: RequestInit = { ...((args[2] as RequestInit) ?? {}) };
const method = String(init.method ?? 'GET').toUpperCase();
const hdrs: Record<string, string> = { ...((init.headers as Record<string, string>) ?? {}) };
if (method === 'GET') hdrs['Cache-Control'] = 'no-cache';
init.headers = hdrs;

const go = (p: string, i: RequestInit): Promise<Response> =>
rawRequest(...([cfg, p, i, ...args.slice(3)] as unknown as Parameters<typeof rawRequest>));
/* no-cache GET без кастомных query-параметров; при CORS/сетевом сбое — повтор без заголовка. */
const probe = async (p: string): Promise<Response | null> => {
try { return await go(p, { method: 'GET', headers: { 'Cache-Control': 'no-cache' } }); }
catch { try { return await go(p, { method: 'GET' }); } catch { return null; } }
};

/* 1) Подключение/создание: сначала GET /repos/owner/repo. Если 200 — POST /user/repos НЕ вызываем. */
if (method === 'POST' && path === '/user/repos') {
let name = cfg.repo;
try { name = String((JSON.parse(String(init.body ?? '{}')) as { name?: string }).name ?? cfg.repo); } catch { /* не JSON */ }
const repoPath = '/repos/' + cfg.owner + '/' + name;
const pre = await probe(repoPath);
if (pre && pre.status === 200) return pre;
const created = await go(path, init);
if (created.status === 422) {
const post = await probe(repoPath);
if (post && post.status === 200) return post;
}
return created;
}

const res = await go(path, init);

/* 2) PUT contents: 422/409 → GET за актуальным sha и один автоматический повтор PUT. */
if (method === 'PUT' && path.indexOf('/contents/') !== -1 && (res.status === 422 || res.status === 409)) {
const cur = await probe(path);
if (cur && cur.ok) {
const data = (await cur.json()) as { sha?: string };
if (data && data.sha) {
const body = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
body.sha = data.sha;
return await go(path, { ...init, body: JSON.stringify(body) });
}
}
}
return res;
}
