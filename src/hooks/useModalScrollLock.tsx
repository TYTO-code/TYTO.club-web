import { useEffect } from 'react';
import type { ReactNode } from 'react';

/**
 * Overlay de modal = elemento `fixed inset-0` que captura cliques e está visível. Exclui fundos
 * decorativos (`pointer-events-none`: grade, canvas de neve/pétalas, brilho) e overlays escondidos
 * por breakpoint (`lg:hidden`).
 */
export function isModalOverlay(el: Element): boolean {
  if (el.tagName === 'CANVAS') return false;
  const style = getComputedStyle(el);
  // `data-scroll-lock`: painel que não é `fixed inset-0` mas também deve travar a página (ex.: menu mobile).
  const locks = el.hasAttribute('data-scroll-lock') || style.position === 'fixed';
  return locks && style.pointerEvents !== 'none' && style.display !== 'none' && style.visibility !== 'hidden';
}

export function countOpenModals(root: ParentNode = document): number {
  let count = 0;
  root.querySelectorAll('.fixed.inset-0, [data-scroll-lock]').forEach((el) => {
    if (isModalOverlay(el)) count += 1;
  });
  return count;
}

/**
 * Trava a rolagem da página enquanto houver qualquer modal aberto — sem editar cada modal: observa
 * o DOM, conta os overlays e liga/desliga `overflow: hidden` em `<html>`/`<body>`. O próprio overlay
 * rola quando o conteúdo é maior que a tela (regras `.fixed.inset-0` em styles/base.scss).
 *
 * Compensa a largura da barra de rolagem que some, para a página atrás não "pular" para o lado.
 */
export function ModalScrollLock({ children }: { children: ReactNode }) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    let locked = false;
    let saved = { htmlOverflow: '', bodyOverflow: '', bodyPaddingRight: '' };
    let raf = 0;

    const lock = () => {
      const scrollbar = window.innerWidth - html.clientWidth;
      saved = { htmlOverflow: html.style.overflow, bodyOverflow: body.style.overflow, bodyPaddingRight: body.style.paddingRight };
      if (scrollbar > 0) {
        const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${current + scrollbar}px`;
      }
      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
      locked = true;
    };

    const unlock = () => {
      html.style.overflow = saved.htmlOverflow;
      body.style.overflow = saved.bodyOverflow;
      body.style.paddingRight = saved.bodyPaddingRight;
      locked = false;
    };

    const sync = () => {
      raf = 0;
      const open = countOpenModals() > 0;
      if (open && !locked) lock();
      else if (!open && locked) unlock();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };

    const observer = new MutationObserver(schedule);
    observer.observe(body, { childList: true, subtree: true });
    window.addEventListener('resize', schedule); // overlays com `lg:hidden` mudam de estado sem mexer no DOM
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
      if (locked) unlock();
    };
  }, []);

  return <>{children}</>;
}
