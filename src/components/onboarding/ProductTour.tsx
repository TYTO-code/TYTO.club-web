import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { TOUR_STEPS } from '../../data/onboarding';
import { useOnboarding, type TourSource } from '../../hooks/useOnboarding';
import { fillText, isHomePath } from '../../utils/onboarding';

/** Primeiro elemento visível com `data-onboarding="<alvo>"` (o menu do celular pode esconder alguns). */
function visibleTarget(target: string): Element | undefined {
  return Array.from(document.querySelectorAll(`[data-onboarding="${target}"]`)).find((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

/**
 * Tour guiado com spotlight (Driver.js) pelo Domus. Não conhece regra de negócio: avisa o
 * `useOnboarding` quando um passo aparece, é pulado ou o tour termina. Aberto pelo fluxo de
 * boas-vindas (grava a conclusão) ou pelo menu de ajuda ("Refazer tour", só revê).
 */
export default function ProductTour() {
  const { tourRequest, clearTourRequest, content, track, update, view } = useOnboarding();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = useRef<Driver | null>(null);

  const run = (source: TourSource) => {
    active.current?.destroy();
    const t = content.tour;
    const total = TOUR_STEPS.length;
    let skippedAt: string | null = null;
    let finished = false;

    const steps: DriveStep[] = TOUR_STEPS.map((step, index) => {
      const element = visibleTarget(step.target);
      return {
        ...(element ? { element } : {}),
        popover: {
          title: t.steps[step.id].title,
          description: t.steps[step.id].text,
          progressText: fillText(t.progress, { current: index + 1, total }),
        },
      };
    });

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
      nextBtnText: t.next,
      prevBtnText: t.back,
      doneBtnText: t.done,
      closeBtnLabel: t.skip,
      showButtons: ['next', 'previous', 'close'],
      onHighlighted: (_el, _step, opts) => {
        const id = TOUR_STEPS[opts.index ?? 0]?.id;
        if (id) track('step_viewed', id);
      },
      onPopoverRender: (popover, opts) => {
        // "Pular" visível em todo passo (além do X), à esquerda dos botões Voltar/Próximo.
        const skip = document.createElement('button');
        skip.type = 'button';
        skip.className = 'tyto-tour-skip';
        skip.textContent = t.skip;
        skip.addEventListener('click', () => {
          skippedAt = TOUR_STEPS[opts.index ?? 0]?.id ?? null;
          tour.destroy();
        });
        popover.footer.insertBefore(skip, popover.footer.firstChild);
      },
      onNextClick: () => {
        if (tour.isLastStep()) {
          finished = true;
          tour.destroy();
          return;
        }
        tour.moveNext();
      },
      onDestroyStarted: () => {
        if (!finished && !skippedAt) skippedAt = TOUR_STEPS[tour.getActiveIndex() ?? 0]?.id ?? null;
        tour.destroy();
      },
      onDestroyed: () => {
        active.current = null;
        if (finished) {
          if (source === 'onboarding') {
            void update({ doneItem: 'tour', currentStep: 'checklist', status: 'completed' });
          } else if (view?.eligible) {
            void update({ doneItem: 'tour' });
          }
          return;
        }
        if (skippedAt) track('step_skipped', skippedAt);
        // Pular o tour do fluxo de boas-vindas encerra o fluxo (o checklist continua no Domus).
        if (source === 'onboarding') void update({ status: 'skipped' });
      },
    });
    active.current = tour;
    tour.drive();
  };

  useEffect(() => {
    if (!tourRequest) return;
    if (!isHomePath(pathname)) {
      navigate('/');
      return;
    }
    const source: TourSource = tourRequest.source;
    // Espera o Domus montar os painéis antes de medir os alvos (e junta pedidos repetidos).
    const timer = window.setTimeout(() => {
      clearTourRequest();
      run(source);
    }, 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourRequest, pathname]);

  useEffect(() => () => active.current?.destroy(), []);

  return null;
}
