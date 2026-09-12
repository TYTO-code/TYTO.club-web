// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Testes unitários da máquina de estados pura da transição de login (porta futurista).

import { describe, expect, it } from 'vitest';
import {
  initialLoginDoorState,
  loginDoorTransitionReducer,
  type LoginDoorRect,
  type LoginDoorState,
} from './loginDoorTransitionMachine';

const rect: LoginDoorRect = { top: 10, left: 20, width: 400, height: 300 };

function run(state: LoginDoorState, ...actions: Parameters<typeof loginDoorTransitionReducer>[1][]) {
  return actions.reduce(loginDoorTransitionReducer, state);
}

describe('loginDoorTransitionReducer', () => {
  it('starts idle', () => {
    expect(initialLoginDoorState.phase).toBe('idle');
  });

  it('does not start the animation on invalid credentials (auth error from idle is ignored)', () => {
    const state = run(initialLoginDoorState, { type: 'AUTH_ERROR' });
    expect(state.phase).toBe('idle');
  });

  it('walks the full happy path idle -> ... -> completed', () => {
    let state = initialLoginDoorState;
    state = loginDoorTransitionReducer(state, { type: 'AUTH_START' });
    expect(state.phase).toBe('authenticating');

    state = loginDoorTransitionReducer(state, { type: 'AUTH_SUCCESS', rect });
    expect(state.phase).toBe('authorized');
    expect(state.cardRect).toEqual(rect);

    state = loginDoorTransitionReducer(state, { type: 'CONTENT_FADED' });
    expect(state.phase).toBe('expanding');

    state = loginDoorTransitionReducer(state, { type: 'EXPANDED' });
    expect(state.phase).toBe('readyToOpen');

    state = loginDoorTransitionReducer(state, { type: 'NAVIGATED' });
    expect(state.phase).toBe('readyToOpen');
    expect(state.navigated).toBe(true);

    state = loginDoorTransitionReducer(state, { type: 'FLASH_DONE' });
    expect(state.phase).toBe('readyToOpen');
    expect(state.flashElapsed).toBe(true);

    state = loginDoorTransitionReducer(state, { type: 'CONTENT_READY', ready: true });
    expect(state.phase).toBe('opening');

    state = loginDoorTransitionReducer(state, { type: 'OPENED' });
    expect(state.phase).toBe('completed');

    state = loginDoorTransitionReducer(state, { type: 'RESET' });
    expect(state).toEqual(initialLoginDoorState);
  });

  it('opens as soon as content becomes ready if the flash already elapsed first', () => {
    let state = run(
      initialLoginDoorState,
      { type: 'AUTH_START' },
      { type: 'AUTH_SUCCESS', rect },
      { type: 'CONTENT_FADED' },
      { type: 'EXPANDED' },
      { type: 'FLASH_DONE' }
    );
    expect(state.phase).toBe('readyToOpen');

    state = loginDoorTransitionReducer(state, { type: 'CONTENT_READY', ready: true });
    expect(state.phase).toBe('opening');
  });

  it('waits for the flash to elapse even if content is already ready', () => {
    let state = run(
      initialLoginDoorState,
      { type: 'AUTH_START' },
      { type: 'AUTH_SUCCESS', rect },
      { type: 'CONTENT_FADED' },
      { type: 'EXPANDED' },
      { type: 'CONTENT_READY', ready: true }
    );
    expect(state.phase).toBe('readyToOpen');
    expect(state.contentReady).toBe(true);

    state = loginDoorTransitionReducer(state, { type: 'FLASH_DONE' });
    expect(state.phase).toBe('opening');
  });

  it('does not open the door while content stays unready, and times out into an error instead', () => {
    let state = run(
      initialLoginDoorState,
      { type: 'AUTH_START' },
      { type: 'AUTH_SUCCESS', rect },
      { type: 'CONTENT_FADED' },
      { type: 'EXPANDED' },
      { type: 'FLASH_DONE' }
    );
    expect(state.phase).toBe('readyToOpen');

    state = loginDoorTransitionReducer(state, { type: 'CONTENT_TIMEOUT' });
    expect(state.phase).toBe('error');
    expect(state.errorReason).toBe('content-timeout');
  });

  it('goes to the error phase on auth failure and resets back to idle', () => {
    let state = run(initialLoginDoorState, { type: 'AUTH_START' }, { type: 'AUTH_ERROR' });
    expect(state.phase).toBe('error');
    expect(state.errorReason).toBe('auth');

    state = loginDoorTransitionReducer(state, { type: 'RESET' });
    expect(state).toEqual(initialLoginDoorState);
  });

  it('ignores AUTH_SUCCESS fired twice in a row (guards duplicate triggers)', () => {
    let state = run(initialLoginDoorState, { type: 'AUTH_START' }, { type: 'AUTH_SUCCESS', rect });
    expect(state.phase).toBe('authorized');

    const otherRect: LoginDoorRect = { top: 1, left: 2, width: 3, height: 4 };
    state = loginDoorTransitionReducer(state, { type: 'AUTH_SUCCESS', rect: otherRect });
    expect(state.phase).toBe('authorized');
    expect(state.cardRect).toEqual(rect);
  });

  it('ignores out-of-order events for the current phase', () => {
    const state = run(initialLoginDoorState, { type: 'AUTH_START' }, { type: 'EXPANDED' }, { type: 'OPENED' });
    expect(state.phase).toBe('authenticating');
  });
});
