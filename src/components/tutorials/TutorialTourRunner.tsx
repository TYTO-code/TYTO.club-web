import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { TUTORIALS_CONTENT } from '../../content/tutorials';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTranslation } from '../../hooks/useTranslation';
import { stripTourParam, tourFromSearch } from '../../utils/tutorials';
import { fillText } from '../../utils/onboarding';

/** Primeiro elemento visível com `data-tutorial="<alvo>"` (no celular alguns ficam escondidos). */
function visibleTarget(target: string | undefined): Element | undefined {
  if (!target) return undefined;
  return Array.from(document.querySelectorAll(`[data-tutorial="${target}"]`)).find((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

/** Espera `check()` ficar verdadeiro (a tela carrega dados depois de montar); devolve `false` no tempo limite. */
function waitFor(check: () => boolean, timeoutMs: number, isCancelled: () => boolean): Promise<boolean> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const tick = () => {
      if (isCancelled()) return resolve(false);
      if (check()) return resolve(true);
      if (Date.now() - startedAt >= timeoutMs) return resolve(false);
      window.setTimeout(tick, 120);
    };
    tick();
  });
}

/**
 * Roda o tour de um tutorial (Driver.js) quando a URL traz `?tour=<id>` (a página `/tutoriais` leva até
 * lá). Montado uma vez em `App.tsx`, só com membro logado. Não grava nada e não confirma ação nenhuma:
 * os passos com `click` só abrem um formulário ou modal. A estrutura vem de `src/data/tutorials.ts` e o
 * texto de `src/content/tutorials.ts`.
 */
export default function TutorialTourRunner() {
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  const { locale } = useTranslation();
  const { setProfileOpen } = useOnboarding();
  const active = useRef<Driver | null>(null);

  useEffect(() => {
    const tutorial = tourFromSearch(search);
    if (!tutorial) return;
    const clean = () => navigate({ pathname, search: stripTourParam(search) }, { replace: true });
    if (tutorial.path !== pathname) {
      clean();
      return;
    }

    const ui = (TUTORIALS_CONTENT[locale] ?? TUTORIALS_CONTENT.pt).ui;
    const text = (TUTORIALS_CONTENT[locale] ?? TUTORIALS_CONTENT.pt).tutorials[tutorial.id as keyof typeof TUTORIALS_CONTENT.pt.tutorials];
    const total = tutorial.steps.length;
    let cancelled = false;
    let skipped = false;

    const steps: DriveStep[] = tutorial.steps.map((step, index) => ({
      // Medido na hora de mostrar o passo: o alvo pode ter acabado de abrir (formulário, modal).
      element: (() => visibleTarget(step.target)) as unknown as () => Element,
      popover: {
        title: text.steps[step.id].title,
        description: text.steps[step.id].text,
        progressText: fillText(ui.progress, { current: index + 1, total }),
      },
    }));

    void (async () => {
      // Espera o primeiro alvo aparecer (até 3 s); se não vier, o passo fica centralizado.
      const first = tutorial.steps[0]?.target;
      if (first) await waitFor(() => Boolean(visibleTarget(first)), 3000, () => cancelled);
      if (cancelled) return;
      clean();
      active.current?.destroy();

      const tour = driver({
        steps,
        animate: !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
        smoothScroll: true,
        allowKeyboardControl: true,
        showProgress: true,
        overlayOpacity: 0.75,
        stagePadding: 6,
        stageRadius: 10,
        popoverClass: 'tyto-tour',
        nextBtnText: ui.next,
        prevBtnText: ui.back,
        doneBtnText: ui.done,
        closeBtnLabel: ui.skip,
        showButtons: ['next', 'previous', 'close'],
        onPopoverRender: (popover) => {
          const skip = document.createElement('button');
          skip.type = 'button';
          skip.className = 'tyto-tour-skip';
          skip.textContent = ui.skip;
          skip.addEventListener('click', () => {
            skipped = true;
            tour.destroy();
          });
          popover.footer.insertBefore(skip, popover.footer.firstChild);
        },
        onNextClick: async () => {
          const index = tour.getActiveIndex() ?? 0;
          if (tour.isLastStep()) {
            tour.destroy();
            return;
          }
          const current = tutorial.steps[index];
          if (current?.click || current?.action) {
            // Só abre o que o passo mostra (formulário, modal); nunca confirma nada.
            if (current.action === 'open-profile') setProfileOpen(true);
            else (visibleTarget(current.target) as HTMLElement | undefined)?.click();
            const nextTarget = tutorial.steps[index + 1]?.target;
            if (nextTarget) await waitFor(() => Boolean(visibleTarget(nextTarget)), 1800, () => skipped);
          }
          tour.moveNext();
        },
        onDestroyed: () => {
          active.current = null;
        },
      });
      active.current = tour;
      tour.drive();
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, pathname, locale]);

  useEffect(() => () => active.current?.destroy(), []);

  return null;
}
