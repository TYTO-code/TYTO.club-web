import { describe, expect, it } from 'vitest';
import { contractRunes, ELDER_FUTHARK, RUNES_PER_CARD } from './contractRune';

describe('contractRunes', () => {
  it('o Futhark antigo tem 24 runas, todas do bloco Runic', () => {
    expect(ELDER_FUTHARK).toHaveLength(24);
    for (const rune of ELDER_FUTHARK) {
      const code = rune.codePointAt(0) ?? 0;
      expect(code).toBeGreaterThanOrEqual(0x16a0);
      expect(code).toBeLessThanOrEqual(0x16ff);
    }
  });

  it('cada cartão recebe runas diferentes entre si', () => {
    for (const id of ['a', 'abc123', '', 'contrato-qualquer', 'x'.repeat(40)]) {
      const runes = contractRunes(id);
      expect(runes).toHaveLength(RUNES_PER_CARD);
      expect(new Set(runes.map((r) => r.rune)).size).toBe(RUNES_PER_CARD);
    }
  });

  it('ficam no quadrante superior esquerdo', () => {
    for (let i = 0; i < 50; i++) {
      for (const r of contractRunes(`id-${i}`)) {
        expect(r.top).toBeGreaterThanOrEqual(0);
        expect(r.top).toBeLessThanOrEqual(52);
        expect(r.left).toBeGreaterThanOrEqual(0);
        expect(r.left).toBeLessThanOrEqual(38);
      }
    }
  });

  it('o mesmo id dá sempre o mesmo desenho; ids diferentes dão desenhos diferentes', () => {
    expect(contractRunes('c1')).toEqual(contractRunes('c1'));
    const desenhos = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(contractRunes(`id-${i}`))));
    expect(desenhos.size).toBeGreaterThan(25);
  });
});
