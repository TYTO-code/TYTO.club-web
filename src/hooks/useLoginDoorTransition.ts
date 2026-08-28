// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Hook React que orquestra a transição de login (porta futurista) — liga a máquina de
// estados pura (`loginDoorTransitionMachine.ts`) a timers, navegação SPA, `prefers-reduced-motion`,
// bloqueio de scroll e devolução de foco. Não é coberto por teste unitário: o projeto ainda não tem
// infraestrutura de teste para hooks/componentes React (nem jsdom, nem Testing Library — ver
// `vitest.config.ts`, `environment: "node"`); a lógica de fases em si já está coberta em
// `loginDoorTransitionMachine.test.ts`.

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  initialLoginDoorState,
  loginDoorTransitionReducer,
  type LoginDoorRect,
} from './loginDoorTransitionMachine';

/** Durações centralizadas — únicas "fontes da verdade" usadas tanto pelos timers em JS quanto
 * pelas variáveis CSS lidas por `LoginDoorTransition.tsx`/`base.scss` (ver `toDoorCssVars`). */
// Soma das 4 fases visíveis abaixo (authorizedHold + expand + flash + open) = 3000ms — os 3s de
// duração total pedidos pro efeito. Mudar qualquer uma delas altera a duração total; manter a
// soma em 3000 se o pedido for só redistribuir o tempo entre as fases, não mudar a duração total.
export const DOOR_TRANSITION_TIMINGS = {
  /** Botão em "ACCESS GRANTED" + conteúdo do card desaparecendo antes de expandir. */
  authorizedHoldMs: 600,
  contentFadeDurationMs: 350,
  expandDurationMs: 1000,
  flashDurationMs: 300,
  openDurationMs: 1100,
  /** Margem extra além da duração da transição CSS antes do fallback de segurança disparar. */
  safetyBufferMs: 400,
  /** Tempo máximo esperando o Dashboard ficar pronto atrás da porta fechada. */
  contentReadySafetyTimeoutMs: 8000,
  errorShakeDurationMs: 320,
} as const;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface UseLoginDoorTransitionOptions {
  /** O Dashboard (ou MerchantDashboard) já tem dados suficientes pra ser revelado sem tela quebrada. */
  contentReady: boolean;
  /** Rota SPA pra onde navegar assim que a porta estiver 100% fechada cobrindo a tela. */
  navigateTo: string;
}

export function useLoginDoorTransition({ contentReady, navigateTo }: UseLoginDoorTransitionOptions) {
  const [state, dispatch] = useReducer(loginDoorTransitionReducer, initialLoginDoorState);
  const navigate = useNavigate();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const previousBodyOverflow = useRef<string | null>(null);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = setTimeout(fn, delayMs);
    timers.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  // Mantém a flag de conteúdo pronto sincronizada com o que o App sabe sobre o Dashboard —
  // pode chegar em qualquer fase, o reducer decide o que fazer com ela.
  useEffect(() => {
    dispatch({ type: 'CONTENT_READY', ready: contentReady });
  }, [contentReady]);

  // Bloqueia/restaura o scroll da página só enquanto a transição está ativa.
  useEffect(() => {
    const active = state.phase !== 'idle';

    if (active && previousBodyOverflow.current === null) {
      previousBodyOverflow.current = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    if (!active && previousBodyOverflow.current !== null) {
      document.body.style.overflow = previousBodyOverflow.current;
      previousBodyOverflow.current = null;
    }
  }, [state.phase]);

  // authorized -> expanding: mantém o botão em "ACCESS GRANTED" + o fade do conteúdo do card
  // visíveis por um instante antes de iniciar o crescimento fullscreen.
  useEffect(() => {
    if (state.phase !== 'authorized') return;

    const delay = prefersReducedMotion() ? 1 : DOOR_TRANSITION_TIMINGS.authorizedHoldMs;
    const id = schedule(() => dispatch({ type: 'CONTENT_FADED' }), delay);
    return () => clearTimeout(id);
  }, [state.phase, schedule]);

  // readyToOpen: navega pra rota do Dashboard assim que a porta cobre 100% da viewport (o usuário
  // não vê a troca de rota por trás de uma camada opaca), dispara o flash central e aguarda tanto
  // o flash quanto o conteúdo ficarem prontos antes de abrir — com um timeout de segurança pra não
  // deixar o usuário preso caso o Dashboard nunca fique pronto.
  useEffect(() => {
    if (state.phase !== 'readyToOpen') return;

    if (!state.navigated) {
      navigate(navigateTo);
      dispatch({ type: 'NAVIGATED' });
    }

    const flashDelay = prefersReducedMotion() ? 1 : DOOR_TRANSITION_TIMINGS.flashDurationMs;
    const flashId = schedule(() => dispatch({ type: 'FLASH_DONE' }), flashDelay);

    const timeoutId = schedule(
      () => dispatch({ type: 'CONTENT_TIMEOUT' }),
      DOOR_TRANSITION_TIMINGS.contentReadySafetyTimeoutMs
    );

    return () => {
      clearTimeout(flashId);
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `state.navigated` só deve gatilhar a navegação uma vez por fase, não reexecutar o efeito inteiro.
  }, [state.phase, navigate, navigateTo, schedule]);

  const notifyExpandComplete = useCallback(() => dispatch({ type: 'EXPANDED' }), []);
  const notifyOpenComplete = useCallback(() => dispatch({ type: 'OPENED' }), []);

  // completed é transitório: limpa timers, devolve o foco pro conteúdo principal da rota que
  // acabou de ser revelada, e volta a idle (o que desmonta a camada da porta).
  useEffect(() => {
    if (state.phase !== 'completed') return;

    clearTimers();

    const mainContent = document.getElementById('app-main-content');
    mainContent?.focus();

    dispatch({ type: 'RESET' });
  }, [state.phase, clearTimers]);

  // error (auth): reseta pra idle sozinho depois do "tremor" discreto do card, liberando uma nova
  // tentativa de login. error (content-timeout): fica parado de propósito — a porta continua
  // fechada com o botão de "tentar novamente" (`LoginDoorTransition.tsx`, que recarrega a página);
  // resetar sozinho aqui revelaria um Dashboard sem dados por trás da porta.
  useEffect(() => {
    if (state.phase !== 'error' || state.errorReason !== 'auth') return;

    const id = schedule(() => dispatch({ type: 'RESET' }), DOOR_TRANSITION_TIMINGS.errorShakeDurationMs);
    return () => clearTimeout(id);
  }, [state.phase, state.errorReason, schedule]);

  useEffect(() => clearTimers, [clearTimers]);

  const startAuthenticating = useCallback(() => dispatch({ type: 'AUTH_START' }), []);

  const beginTransition = useCallback((rect: LoginDoorRect) => {
    dispatch({ type: 'AUTH_SUCCESS', rect });
  }, []);

  const reportAuthError = useCallback(() => dispatch({ type: 'AUTH_ERROR' }), []);

  return {
    phase: state.phase,
    cardRect: state.cardRect,
    contentReady: state.contentReady,
    errorReason: state.errorReason,
    startAuthenticating,
    beginTransition,
    reportAuthError,
    notifyExpandComplete,
    notifyOpenComplete,
  };
}

export type UseLoginDoorTransitionResult = ReturnType<typeof useLoginDoorTransition>;
