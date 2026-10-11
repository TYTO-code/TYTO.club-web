import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { soundManager, type SoundSettings } from '../audio/soundManager';
import { toggleMutedSound } from '../audio/rules';
import type { SoundName } from '../audio/types';

/** Elementos que fazem "tick" ao passar o mouse / "click" ao clicar. */
const INTERACTIVE = 'button, a[href], [role="button"], summary, select, input[type="checkbox"], input[type="radio"]';

function interactiveTarget(event: Event): HTMLElement | null {
  const node = event.target as Element | null;
  const el = node?.closest?.(INTERACTIVE) as HTMLElement | null;
  if (!el || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' || el.closest('[data-sound-silent]')) return null;
  return el;
}

/**
 * Liga os sons de interface do app inteiro, sem editar cada tela:
 * - `pointerdown` em botão/link → click;
 * - `mouseover` em botão/link (só com mouse; não em toque) → hover;
 * - um overlay `.fixed.inset-0` (modal) entrando ou saindo do DOM → open/close.
 * Alertas e confirmações marcam `data-sound-silent` e tocam o próprio som (success/error…).
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const canHover = window.matchMedia?.('(hover: hover)').matches ?? true;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let lastHover: HTMLElement | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !interactiveTarget(event)) return;
      soundManager.play('click');
    };

    const onMouseOver = (event: MouseEvent) => {
      if (!canHover || reduceMotion) return;
      const el = interactiveTarget(event);
      if (!el || el === lastHover) return;
      lastHover = el;
      soundManager.play('hover');
    };
    const onMouseOut = () => {
      lastHover = null;
    };

    const isOverlay = (node: Node): boolean =>
      node instanceof HTMLElement && node.classList.contains('fixed') && node.classList.contains('inset-0') && !node.classList.contains('pointer-events-none') && !node.hasAttribute('data-sound-silent');

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => isOverlay(node) && soundManager.play('open'));
        mutation.removedNodes.forEach((node) => isOverlay(node) && soundManager.play('close'));
      }
    });

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('mouseover', onMouseOver, true);
    document.addEventListener('mouseout', onMouseOut, true);
    // Modais entram como filhos diretos do <body> (portal) ou do contêiner raiz.
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('mouseover', onMouseOver, true);
      document.removeEventListener('mouseout', onMouseOut, true);
      observer.disconnect();
    };
  }, []);

  return <>{children}</>;
}

export function useSound() {
  const settings = useSyncExternalStore(
    (listener) => soundManager.subscribe(listener),
    () => soundManager.getSettings()
  );
  const play = useCallback((name: SoundName, options?: { force?: boolean }) => soundManager.play(name, options), []);
  const update = useCallback((patch: Partial<SoundSettings>) => soundManager.update(patch), []);
  const toggleMuted = useCallback((name: SoundName) => soundManager.update({ mutedSounds: toggleMutedSound(soundManager.getSettings().mutedSounds, name) }), []);
  return { settings, play, update, toggleMuted, pack: soundManager.pack };
}
