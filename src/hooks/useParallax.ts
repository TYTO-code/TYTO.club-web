import { useEffect, useRef } from 'react';

/**
 * Desloca o elemento verticalmente em velocidade diferente do scroll, só
 * via transform (não força reflow). `speed` positivo move mais devagar que
 * o scroll (sensação de profundidade "atrás"); negativo move mais rápido
 * ("na frente"). 0 = sem efeito.
 */
export function useParallax<T extends HTMLElement>(speed: number) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || speed === 0 || typeof window === 'undefined') return;

    let frame = 0;

    const apply = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      const distanceFromCenter = rect.top + rect.height / 2 - viewportCenter;
      el.style.transform = `translate3d(0, ${distanceFromCenter * speed * -1}px, 0)`;
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [speed]);

  return ref;
}
