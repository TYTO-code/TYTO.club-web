// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Camada fullscreen da transição de login — cresce a partir da posição real do card
// (técnica FLIP) até cobrir a viewport, aí se revela como duas metades de porta que deslizam pros
// lados revelando o Dashboard já montado atrás. Puramente apresentacional: não autentica, não
// navega — só anima e avisa o hook quando cada etapa termina via `onExpandComplete`/`onOpenComplete`.

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { DOOR_TRANSITION_TIMINGS } from '../hooks/useLoginDoorTransition';
import type { LoginDoorPhase, LoginDoorRect } from '../hooks/loginDoorTransitionMachine';

interface LoginDoorTransitionProps {
  phase: LoginDoorPhase;
  cardRect: LoginDoorRect | null;
  contentReady: boolean;
  onExpandComplete: () => void;
  onOpenComplete: () => void;
}

/** Recarrega a página — usado só no caso extremo do Dashboard nunca ficar pronto atrás da porta
 * fechada (timeout de segurança); não há como "tentar de novo" só na máquina de estados porque a
 * causa provável é a assinatura do Firestore nunca ter resolvido, não algo que um `RESET` conserte. */
function handleRetry() {
  window.location.reload();
}

const FALLBACK_RECT: LoginDoorRect = { top: 0, left: 0, width: 0, height: 0 };
const SOURCE_BORDER_RADIUS_PX = 16;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function effectiveDuration(baseMs: number): number {
  return prefersReducedMotion() ? 1 : baseMs;
}

export default function LoginDoorTransition({
  phase,
  cardRect,
  contentReady,
  onExpandComplete,
  onOpenComplete,
}: LoginDoorTransitionProps) {
  const rect = cardRect ?? FALLBACK_RECT;
  const [flipped, setFlipped] = useState(false);
  const expandCompleteFired = useRef(false);
  const openCompleteFired = useRef(false);
  const { t } = useTranslation();

  // FLIP: monta na posição/dimensões reais do card (sem transition) e, dois frames depois, troca
  // pro alvo fullscreen — o navegador anima a diferença porque a troca de estilo aconteceu depois
  // do primeiro paint no tamanho original.
  const rafRef = useRef(0);
  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => setFlipped(true));
      rafRef.current = raf2;
    });
    rafRef.current = raf1;
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Fallback de segurança pro fim da expansão, caso `transitionend` não dispare (elemento
  // removido, propriedade errada, etc.) — só um teto, não o mecanismo principal.
  useEffect(() => {
    if (phase !== 'expanding') return;

    const timeoutId = setTimeout(() => {
      if (!expandCompleteFired.current) {
        expandCompleteFired.current = true;
        onExpandComplete();
      }
    }, effectiveDuration(DOOR_TRANSITION_TIMINGS.expandDurationMs) + DOOR_TRANSITION_TIMINGS.safetyBufferMs);

    return () => clearTimeout(timeoutId);
  }, [phase, onExpandComplete]);

  // Mesmo fallback de segurança pro fim da abertura das metades.
  useEffect(() => {
    if (phase !== 'opening') return;

    const timeoutId = setTimeout(() => {
      if (!openCompleteFired.current) {
        openCompleteFired.current = true;
        onOpenComplete();
      }
    }, effectiveDuration(DOOR_TRANSITION_TIMINGS.openDurationMs) + DOOR_TRANSITION_TIMINGS.safetyBufferMs);

    return () => clearTimeout(timeoutId);
  }, [phase, onOpenComplete]);

  const isExpanding = phase === 'expanding';
  const isReadyToOpen = phase === 'readyToOpen';
  const isOpening = phase === 'opening';
  const isContentTimeoutError = phase === 'error';
  const showLoadingMessage = isReadyToOpen && !contentReady;

  const retryButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isContentTimeoutError) {
      retryButtonRef.current?.focus();
    }
  }, [isContentTimeoutError]);

  const boxStyle: React.CSSProperties = flipped
    ? { top: 0, left: 0, width: '100vw', height: '100dvh', borderRadius: 0 }
    : { top: rect.top, left: rect.left, width: rect.width, height: rect.height, borderRadius: SOURCE_BORDER_RADIUS_PX };

  return (
    <div
      className={[
        'login-door',
        isOpening ? 'login-door--opening' : '',
        isReadyToOpen ? 'login-door--flash' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={boxStyle}
      aria-hidden={isContentTimeoutError ? undefined : true}
      onTransitionEnd={(event) => {
        if (isExpanding && event.propertyName === 'width' && !expandCompleteFired.current) {
          expandCompleteFired.current = true;
          onExpandComplete();
        }
      }}
    >
      <div className="login-door__panel login-door__panel--left" />
      <div
        className="login-door__panel login-door__panel--right"
        onTransitionEnd={(event) => {
          if (isOpening && event.propertyName === 'transform' && !openCompleteFired.current) {
            openCompleteFired.current = true;
            onOpenComplete();
          }
        }}
      />
      <div className="login-door__seam" />

      {showLoadingMessage && (
        <p className="login-door__loading-text">{t.login.loadingSystem}</p>
      )}

      {isContentTimeoutError && (
        <div className="login-door__error">
          <p>{t.login.transitionError}</p>
          <button ref={retryButtonRef} type="button" onClick={handleRetry}>
            {t.login.tryAgain}
          </button>
        </div>
      )}
    </div>
  );
}
