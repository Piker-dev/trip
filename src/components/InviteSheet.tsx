import { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Link2, ShieldAlert, Users } from 'lucide-react';
import { useApp } from '../store';
import { buildInviteLink } from '../utils/invite';
import { Btn, Row } from './ui';
export function InviteSheet() {
const { gh } = useApp();
const [copied, setCopied] = useState(false);
const timer = useRef<number | undefined>(undefined);
const link = useMemo(() => (gh ? buildInviteLink(gh) : ''), [gh]);
if (!gh) {
return (
<Row className="items-start">
<ShieldAlert size={20} className="shrink-0 text-trail-600" />
<p className="text-sm leading-relaxed text-mute-2">
Сначала подключите GitHub-репозиторий — ссылка-приглашение ведёт именно в него.
</p>
</Row>
);
}
const copy = async () => {
let ok = false;
try {
await navigator.clipboard.writeText(link);
ok = true;
} catch {
try {
const ta = document.createElement('textarea');
ta.value = link;
ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
document.body.appendChild(ta);
ta.select();
ok = document.execCommand('copy');
ta.remove();
} catch {
ok = false;
}
}
if (ok) {
setCopied(true);
window.clearTimeout(timer.current);
timer.current = window.setTimeout(() => setCopied(false), 2200);
}
};
return (
<div className="space-y-3.5">
<Row className="items-start">
<span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Users size={20} /></span>
<div className="min-w-0 text-xs leading-relaxed text-mute-2">
<p className="text-sm font-bold text-pine-950">{gh.owner + '/' + gh.repo}</p>
<p>Отсканируйте QR камерой другого телефона или отправьте ссылку в семейный чат. Приложение само подключит репозиторий и предложит выбрать профиль.</p>
</div>
</Row>
<div className="mx-auto flex w-full max-w-[300px] justify-center rounded-2xl border-2 border-paper-200 bg-white p-4">
<QRCodeSVG
value={link}
size={264}
bgColor="#FFFFFF"
fgColor="#000000"
level="L"
marginSize={4}
className="h-auto max-w-full"
title={'QR-приглашение в ' + gh.owner + '/' + gh.repo}
/>
</div>
<p className="break-all rounded-xl bg-paper-100 px-3 py-2 text-[10px] font-medium leading-relaxed text-mute-2">{link}</p>
<Btn block size="lg" icon={copied ? Check : Copy} onClick={() => void copy()}>
{copied ? 'Ссылка скопирована!' : 'Скопировать ссылку-приглашение'}
</Btn>
<p className="flex items-start gap-1.5 rounded-xl bg-trail-100 p-2.5 text-[11px] font-semibold leading-relaxed text-trail-700">
<ShieldAlert size={14} className="mt-0.5 shrink-0" />
Ссылка содержит токен доступа к репозиторию. Делитесь ею только со своей семьёй и не публикуйте открыто.
</p>
<p className="flex items-center justify-center gap-1 text-center text-[10px] text-mute-1">
<Link2 size={11} /> Один тап на другом телефоне — и семья собирается вместе
</p>
</div>
);
}
