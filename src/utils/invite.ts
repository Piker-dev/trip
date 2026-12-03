import type { GitHubConfig } from '../types';
/* UTF-8-безопасный base64: btoa напрямую ломается на кириллице в owner/repo. */
export function encodeInvite(cfg: GitHubConfig): string {
const json = JSON.stringify({ owner: cfg.owner, repo: cfg.repo, token: cfg.token });
const bytes = new TextEncoder().encode(json);
let bin = '';
const step = 0x8000;
for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode(...bytes.subarray(i, i + step));
return btoa(bin);
}
export function decodeInvite(payload: string): GitHubConfig | null {
try {
const normalized = payload.replace(/-/g, '+').replace(/_/g, '/').replace(/ /g, '+');
const bin = atob(normalized);
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
const data = JSON.parse(new TextDecoder().decode(bytes)) as Partial<GitHubConfig>;
if (
typeof data.owner === 'string' && data.owner.trim() &&
typeof data.repo === 'string' && data.repo.trim() &&
typeof data.token === 'string' && data.token.trim()
) {
return { owner: data.owner.trim(), repo: data.repo.trim(), token: data.token.trim() };
}
return null;
} catch {
return null;
}
}
export function buildInviteLink(cfg: GitHubConfig): string {
return window.location.origin + '/trip/#invite=' + encodeInvite(cfg);
}
/* Читает #invite=... из адресной строки и сразу очищает хэш (токен не остаётся в URL). */
export function takeInviteFromUrl(): GitHubConfig | null {
if (typeof window === 'undefined') return null;
const match = window.location.hash.match(/invite=([^&]+)/);
if (!match) return null;
let payload = match[1];
try { payload = decodeURIComponent(payload); } catch { /* оставляем как есть */ }
const cfg = decodeInvite(payload);
try {
history.replaceState(null, '', window.location.pathname);
} catch {
window.location.hash = '';
}
return cfg;
}
