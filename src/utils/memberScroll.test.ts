import { describe, expect, it } from 'vitest';
import { SCROLL_CLOSE_MS, shouldAnimateScrollClose } from './memberScroll';

describe('shouldAnimateScrollClose', () => {
  it('anima só no tema Medieval', () => {
    expect(shouldAnimateScrollClose('medieval', false)).toBe(true);
    expect(shouldAnimateScrollClose('command', false)).toBe(false);
    expect(shouldAnimateScrollClose(null, false)).toBe(false);
    expect(shouldAnimateScrollClose(undefined, false)).toBe(false);
  });

  it('respeita "reduzir movimento"', () => {
    expect(shouldAnimateScrollClose('medieval', true)).toBe(false);
  });

  it('tem duração positiva', () => {
    expect(SCROLL_CLOSE_MS).toBeGreaterThan(0);
  });
});
