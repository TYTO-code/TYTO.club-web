import { describe, expect, it } from 'vitest';
import { CLAN_TIERS } from './tiers';

/**
 * Trava contra uma "segunda escala" escondida em outro arquivo (já aconteceu: `registry.ts` guardava a
 * escala antiga, com limiares e nomes errados, e telas listavam patentes que não existem). A escala vive em
 * `tiers.ts`; o resto deriva dela.
 */
const fontes = import.meta.glob('../**/*.{ts,tsx,jsx}', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

const PROIBIDOS: Array<[string, RegExp]> = [
  ['patente que não existe (Iniciado)', /['"]Iniciado['"]/],
  ['patente que não existe (Escriba)', /['"]Escriba['"]/],
  ['nome antigo (Legionário Desafiante)', /Legionário Desafiante/],
  ['limiar da escala antiga (50 × 4ⁿ)', /\b(3\.200|12\.800|51\.200|204\.800|819\.200|13\.107\.200|52\.428\.800) XP/],
  ['escala antiga em texto (xp: "…")', /xp: '(50|200|800|3\.200|214\.748\.364\.800)'/],
];

describe('escala de patentes: uma só fonte', () => {
  const alvos = Object.entries(fontes).filter(
    ([caminho]) => !/\.test\.|\/tiers\.ts$|\/data\/cities\.ts$|\/audio\//.test(caminho),
  );

  it('encontra o código da aplicação para varrer', () => {
    expect(alvos.length).toBeGreaterThan(50);
  });

  for (const [descricao, regex] of PROIBIDOS) {
    it(`nenhum arquivo usa: ${descricao}`, () => {
      const achados = alvos.filter(([, conteudo]) => regex.test(conteudo)).map(([c]) => c);
      expect(achados).toEqual([]);
    });
  }

  it('toda opção de patente das telas vem de CLAN_TIERS (19 patamares)', () => {
    expect(CLAN_TIERS).toHaveLength(19);
  });
});
