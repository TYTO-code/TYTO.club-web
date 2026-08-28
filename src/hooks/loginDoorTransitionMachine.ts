// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Máquina de estados pura da transição de login (porta futurista) — sem DOM, sem
// timers, só a lógica de fases e guardas de transição. Isolada do React de propósito: é a única
// parte deste efeito coberta por teste unitário (ver `loginDoorTransitionMachine.test.ts`), já que
// o projeto ainda não tem infraestrutura de teste para componentes/hooks React (só lógica pura em
// `src/utils`/`src/constants`, rodando em `environment: "node"` no vitest.config.ts).

export type LoginDoorPhase =
  | 'idle'
  | 'authenticating'
  | 'authorized'
  | 'expanding'
  | 'readyToOpen'
  | 'opening'
  | 'completed'
  | 'error';

export type LoginDoorErrorReason = 'auth' | 'content-timeout';

export interface LoginDoorRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface LoginDoorState {
  phase: LoginDoorPhase;
  cardRect: LoginDoorRect | null;
  contentReady: boolean;
  flashElapsed: boolean;
  navigated: boolean;
  errorReason: LoginDoorErrorReason | null;
}

export type LoginDoorAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; rect: LoginDoorRect }
  | { type: 'AUTH_ERROR' }
  | { type: 'CONTENT_FADED' }
  | { type: 'EXPANDED' }
  | { type: 'NAVIGATED' }
  | { type: 'CONTENT_READY'; ready: boolean }
  | { type: 'FLASH_DONE' }
  | { type: 'CONTENT_TIMEOUT' }
  | { type: 'OPENED' }
  | { type: 'RESET' };

export const initialLoginDoorState: LoginDoorState = {
  phase: 'idle',
  cardRect: null,
  contentReady: false,
  flashElapsed: false,
  navigated: false,
  errorReason: null,
};

/**
 * Reducer puro — cada fase só reage a um subconjunto de ações; o resto é ignorado (no-op),
 * o que evita disparos duplicados (ex.: clique repetido no botão, evento de transição que
 * chega fora de ordem) sem precisar de guardas espalhadas pelo componente.
 */
export function loginDoorTransitionReducer(
  state: LoginDoorState,
  action: LoginDoorAction
): LoginDoorState {
  // `CONTENT_READY` pode chegar em qualquer fase (o Dashboard carrega em paralelo à animação);
  // atualiza a flag sempre, e além disso resolve o handoff readyToOpen -> opening se o flash
  // central já tiver terminado antes do conteúdo ficar pronto.
  if (action.type === 'CONTENT_READY') {
    const contentReady = action.ready;

    if (state.phase === 'readyToOpen' && state.flashElapsed && contentReady) {
      return { ...state, contentReady, phase: 'opening' };
    }

    return { ...state, contentReady };
  }

  switch (state.phase) {
    case 'idle':
      if (action.type === 'AUTH_START') {
        return { ...initialLoginDoorState, phase: 'authenticating' };
      }
      return state;

    case 'authenticating':
      if (action.type === 'AUTH_SUCCESS') {
        return { ...state, phase: 'authorized', cardRect: action.rect };
      }
      if (action.type === 'AUTH_ERROR') {
        return { ...state, phase: 'error', errorReason: 'auth' };
      }
      return state;

    case 'authorized':
      if (action.type === 'CONTENT_FADED') {
        return { ...state, phase: 'expanding' };
      }
      return state;

    case 'expanding':
      if (action.type === 'EXPANDED') {
        return { ...state, phase: 'readyToOpen' };
      }
      return state;

    case 'readyToOpen':
      if (action.type === 'NAVIGATED') {
        return { ...state, navigated: true };
      }
      if (action.type === 'FLASH_DONE') {
        const flashElapsed = true;
        if (state.contentReady) {
          return { ...state, flashElapsed, phase: 'opening' };
        }
        return { ...state, flashElapsed };
      }
      if (action.type === 'CONTENT_TIMEOUT') {
        return { ...state, phase: 'error', errorReason: 'content-timeout' };
      }
      return state;

    case 'opening':
      if (action.type === 'OPENED') {
        return { ...state, phase: 'completed' };
      }
      return state;

    case 'completed':
    case 'error':
      if (action.type === 'RESET') {
        return { ...initialLoginDoorState };
      }
      return state;

    default:
      return state;
  }
}
