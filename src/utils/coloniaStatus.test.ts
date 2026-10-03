import { describe, expect, it } from 'vitest';
import { isColoniaStatus } from './coloniaStatus';

describe('isColoniaStatus', () => {
  it('is false for an unpopulated reino (0 members is not a Colônia yet)', () => {
    expect(isColoniaStatus(0)).toBe(false);
  });

  it('is true anywhere from 1 up to (not including) 10 members', () => {
    expect(isColoniaStatus(1)).toBe(true);
    expect(isColoniaStatus(9)).toBe(true);
  });

  it('is false once the reino reaches 10 members (full reino, Art. 4º §1º threshold)', () => {
    expect(isColoniaStatus(10)).toBe(false);
    expect(isColoniaStatus(11)).toBe(false);
  });
});
