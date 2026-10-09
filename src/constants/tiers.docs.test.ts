import { describe, expect, it } from 'vitest';
import xpDocumento from '../../docs/XP.md?raw';
import { CLAN_TIERS } from './tiers';

/**
 * Trava de consistência: a tabela de `docs/XP.md` (Art. 2º, a regra institucional) e a escala em
 * `tiers.ts` não podem divergir. Se este teste falha, mude os dois lados juntos — e o backend, o bot
 * Atena e o Elections-Services (ver `.claude/rules/escala-de-patentes.md`).
 */
function tabelaDoDocumento(): { nome: string; minXp: number }[] {
  const linhas = xpDocumento.split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l));
  return linhas.map((l) => {
    const [, , nome, limiar] = l.split('|').map((c) => c.trim());
    return { nome, minXp: Number(limiar.replace(/\./g, '').replace('+', '')) };
  });
}

describe('docs/XP.md × tiers.ts', () => {
  const doc = tabelaDoDocumento();

  it('o documento lista todos os patamares da escala', () => {
    expect(doc.length).toBe(CLAN_TIERS.length);
  });

  it('nomes, ordem e limiares batem', () => {
    expect(doc).toEqual(CLAN_TIERS.map((t) => ({ nome: t.label, minXp: t.minXp })));
  });
});
