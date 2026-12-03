import { reducedMotion } from './format';

const PALETTE = ['#2563EB', '#DB2777', '#16A34A', '#F59E0B', '#84CC16', '#8B5CF6', '#E11D48', '#06B6D4'];

export function burst(host: HTMLElement | null): void {
  if (!host || reducedMotion()) return;
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('i');
    piece.style.cssText =
      'position:absolute;left:50%;top:34%;width:' + (6 + Math.random() * 5) + 'px;' +
      'height:' + (9 + Math.random() * 6) + 'px;background:' + PALETTE[i % PALETTE.length] + ';border-radius:2px;';
    host.appendChild(piece);
    const angle = Math.random() * Math.PI * 2;
    const velocity = 70 + Math.random() * 150;
    const dx = Math.cos(angle) * velocity;
    const up = -(60 + Math.random() * 140);
    const rot = Math.random() * 720 - 360;
    const anim = piece.animate(
      [
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx * 0.8 + 'px), calc(-50% + ' + up + 'px)) rotate(' + rot * 0.6 + 'deg)', opacity: 1, offset: 0.4 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + (up + 340) + 'px)) rotate(' + rot + 'deg)', opacity: 0 }
      ],
      { duration: 1000 + Math.random() * 700, easing: 'cubic-bezier(.16,.8,.32,1)' }
    );
    anim.onfinish = () => piece.remove();
  }
}
