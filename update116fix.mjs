#!/usr/bin/env node
/* fix-github-422.mjs — точечный хотфикс GitHub 422/409. Меняет ТОЛЬКО src/api/github.ts. */
import fs from 'node:fs';

const FILE = 'src/api/github.ts';
if (!fs.existsSync(FILE)) { console.error('✗ Не найден ' + FILE + ' — запускайте из корня проекта.'); process.exit(1); }
let src = fs.readFileSync(FILE, 'utf8');

if (src.includes('FIX_422')) { console.log('· Хотфикс уже применён, пропуск.'); process.exit(0); }

/* 1) Находим единый хелпер запросов и переименовываем его в rawRequest. */
const REQ = ['request', 'apiRequest', 'ghRequest', 'ghFetch', 'gh']
  .find((n) => new RegExp('(?:export\\s+)?async\\s+function\\s+' + n + '\\s*\\(').test(src));
if (!REQ) { console.error('✗ Не найден хелпер запросов (request/apiRequest/ghRequest).'); process.exit(1); }
src = src.replace(new RegExp('((?:export\\s+)?async\\s+function\\s+)' + REQ + '\\s*\\('), '$1rawRequest(');

/* 2) Информативность: message из JSON-ответа GitHub в тексте ошибки 422/409. */
if (!/\b(let|const)\s+msg\b/.test(src)) {
  src = src.replace(
    /(function humanError\s*\(\s*status\s*:\s*number\s*,\s*(\w+)\s*:\s*string\s*\)\s*:\s*string\s*\{)/,
    (_m, head, bodyVar) => head + "\nlet msg = ''; try { msg = String((JSON.parse(" + bodyVar + ") as { message?: string }).message ?? ''); } catch { /* не JSON */ }"
  );
}
src = src.replace(/if \(status === 422\) return [^\n]*/,
  "if (status === 422) return 'GitHub отклонил запрос (422)' + (msg ? ': ' + msg : '. Проверьте название репозитория.');");
src = src.replace(/if \(status === 409\) return [^\n]*/,
  "if (status === 409) return 'Конфликт версий (409)' + (msg ? ': ' + msg : '. Повторите синхронизацию.');");

/* 3) Обёртка: GET-first для репозитория, авто-повтор PUT с актуальным sha, анти-кэш GET. */
src += `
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
`;

fs.writeFileSync(FILE, src, 'utf8');
console.log('✓ ' + FILE + ': GET-first для репозитория, 422 → повторный GET, PUT 422/409 → повтор с актуальным sha, message GitHub в тексте ошибки.');
console.log('  Другие файлы не изменялись. Проверка: npm run build');