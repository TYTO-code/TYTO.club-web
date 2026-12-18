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

  it('cada cartão recebe runas diferentes entre si, todas do Futhark', () => {
    for (const id of ['a', 'abc123', '', 'contrato-qualquer', 'x'.repeat(40)]) {
      const runes = contractRunes(id);
      expect(runes).toHaveLength(RUNES_PER_CARD);
      expect(new Set(runes).size).toBe(RUNES_PER_CARD);
      for (const rune of runes) expect(ELDER_FUTHARK).toContain(rune);
    }
  });

  it('o mesmo id dá sempre as mesmas runas; ids diferentes dão conjuntos diferentes', () => {
    expect(contractRunes('c1')).toEqual(contractRunes('c1'));
    const conjuntos = new Set(Array.from({ length: 30 }, (_, i) => contractRunes(`id-${i}`).join('')));
    expect(conjuntos.size).toBeGreaterThan(25);
  });
});
