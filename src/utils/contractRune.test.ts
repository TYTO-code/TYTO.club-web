import { describe, expect, it } from 'vitest';
import { contractRune, ELDER_FUTHARK } from './contractRune';

describe('contractRune', () => {
  it('o Futhark antigo tem 24 runas, todas do bloco Runic', () => {
    expect(ELDER_FUTHARK).toHaveLength(24);
    for (const rune of ELDER_FUTHARK) {
      const code = rune.codePointAt(0) ?? 0;
      expect(code).toBeGreaterThanOrEqual(0x16a0);
      expect(code).toBeLessThanOrEqual(0x16ff);
    }
  });

  it('o mesmo id dá sempre a mesma runa, e qualquer id (até vazio) dá uma runa do Futhark', () => {
    expect(contractRune('c1')).toBe(contractRune('c1'));
    for (const id of ['', 'a', 'contrato-qualquer', 'x'.repeat(40)]) {
      expect(ELDER_FUTHARK).toContain(contractRune(id));
    }
  });

  it('nunca sorteia a Isa, que é só um traço reto', () => {
    for (let i = 0; i < 500; i++) expect(contractRune(`id-${i}`)).not.toBe('ᛁ');
  });

  it('ids diferentes usam runas variadas', () => {
    const vistas = new Set(Array.from({ length: 60 }, (_, i) => contractRune(`id-${i}`)));
    expect(vistas.size).toBeGreaterThan(12);
  });
});
