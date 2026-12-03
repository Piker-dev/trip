import { useLayoutEffect, useRef } from 'react';
import { reducedMotion } from './format';

export function useFlip(key: string) {
  const box = useRef<HTMLDivElement | null>(null);
  const tops = useRef<Map<string, number>>(new Map());

  const measure = () => {
    const map = new Map<string, number>();
    box.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      map.set(el.dataset.flip as string, el.getBoundingClientRect().top);
    });
    tops.current = map;
  };

  useLayoutEffect(() => {
    if (!box.current) return;
    const next = new Map<string, number>();
    box.current.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const id = el.dataset.flip as string;
      const top = el.getBoundingClientRect().top;
      next.set(id, top);
      const prev = tops.current.get(id);
      if (prev !== undefined && !reducedMotion()) {
        const dy = prev - top;
        if (Math.abs(dy) > 6) {
          el.animate(
            [{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0px)' }],
            { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' }
          );
        }
      }
    });
    tops.current = next;
  }, [key]);

  return { box, measure };
}
