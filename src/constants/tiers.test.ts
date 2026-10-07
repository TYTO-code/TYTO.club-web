import { describe, expect, it } from 'vitest';
import {
  CLAN_TIERS,
  TIER_BASE_XP,
  TIER_MULTIPLIER,
  canonicalTierLabel,
  getEffectiveTier,
  getNextTier,
  getTierByLabel,
  getTierProgress,
  getUserTier,
  tierMinXp,
} from './tiers';

describe('regra de progressão (única fonte: tiers.ts)', () => {
  it('Neófito começa em 0 e Escudeiro na base', () => {
    expect(CLAN_TIERS[0].minXp).toBe(0);
    expect(CLAN_TIERS[1].minXp).toBe(TIER_BASE_XP);
  });

  it('cada patamar (a partir do Escudeiro) vale exatamente 4× o anterior', () => {
    expect(TIER_MULTIPLIER).toBe(4);
    for (let i = 2; i < CLAN_TIERS.length; i++) {
      expect(CLAN_TIERS[i].minXp).toBe(CLAN_TIERS[i - 1].minXp * 4);
    }
  });

  it('os níveis são sequenciais e o XP é estritamente crescente', () => {
    CLAN_TIERS.forEach((tier, i) => {
      expect(tier.level).toBe(i + 1);
      if (i > 0) expect(tier.minXp).toBeGreaterThan(CLAN_TIERS[i - 1].minXp);
    });
  });

  it('tierMinXp reproduz a tabela e todos os valores são inteiros seguros', () => {
    CLAN_TIERS.forEach((tier) => {
      expect(tierMinXp(tier.level)).toBe(tier.minXp);
      expect(Number.isSafeInteger(tier.minXp)).toBe(true);
    });
  });

  it('valores conhecidos da escala', () => {
    expect(CLAN_TIERS.map((t) => t.minXp).slice(0, 6)).toEqual([0, 104, 416, 1664, 6656, 26624]);
    expect(CLAN_TIERS[CLAN_TIERS.length - 1].minXp).toBe(104 * 4 ** 15);
  });
});

describe('getUserTier', () => {
  it('places a brand new member at Neófito', () => {
    expect(getUserTier(0).label).toBe('Neófito');
  });

  it('stays on the current tier right up to the boundary', () => {
    expect(getUserTier(103).label).toBe('Neófito');
    expect(getUserTier(104).label).toBe('Escudeiro');
    expect(getUserTier(415).label).toBe('Escudeiro');
    expect(getUserTier(416).label).toBe('Armeiro');
  });

  it('resolves the top tier for very large XP', () => {
    expect(getUserTier(999_999_999_999).label).toBe('Omni');
  });

  it('falls back to the lowest tier for XP that matches nothing (e.g. negative)', () => {
    expect(getUserTier(-5)).toBe(CLAN_TIERS[0]);
  });
});

describe('getNextTier', () => {
  it('returns the immediate next tier', () => {
    expect(getNextTier(0)?.label).toBe('Escudeiro');
    expect(getNextTier(104)?.label).toBe('Armeiro');
  });

  it('returns null once a member is already at the highest tier', () => {
    const omniMinXp = CLAN_TIERS[CLAN_TIERS.length - 1].minXp;
    expect(getNextTier(omniMinXp)).toBeNull();
  });
});

describe('getTierProgress', () => {
  it('mede o avanço dentro da faixa atual, não do XP total', () => {
    expect(getTierProgress(0)).toMatchObject({ percent: 0, xpIntoTier: 0, xpToNext: 104 });
    expect(getTierProgress(52).percent).toBeCloseTo(50);
    // Escudeiro: faixa 104 → 416 (312 XP); com 260 já passou 156 = metade.
    const p = getTierProgress(260);
    expect(p.current.label).toBe('Escudeiro');
    expect(p.next?.label).toBe('Armeiro');
    expect(p.percent).toBeCloseTo(50);
    expect(p.xpToNext).toBe(156);
  });

  it('zera a barra ao subir de patente', () => {
    expect(getTierProgress(416)).toMatchObject({ percent: 0, xpToNext: 1248 });
  });

  it('no último patamar fica em 100% e sem próximo', () => {
    const top = CLAN_TIERS[CLAN_TIERS.length - 1].minXp;
    expect(getTierProgress(top * 2)).toMatchObject({ next: null, percent: 100, xpToNext: 0 });
  });

  it('é robusto a XP negativo ou inválido', () => {
    expect(getTierProgress(-10).percent).toBe(0);
    expect(getTierProgress(Number.NaN).current.label).toBe('Neófito');
  });
});

describe('patente irrevogável (Art. 1º §3º)', () => {
  it('reconhece nomes legados e devolve o nome canônico', () => {
    expect(canonicalTierLabel('Elite')).toBe('Dom');
    expect(canonicalTierLabel('Barão')).toBe('Lorde');
    expect(canonicalTierLabel('Comandante de Linha')).toBe('Comandante');
    expect(canonicalTierLabel('Desafiante')).toBe('Desafiante Legionário');
    expect(canonicalTierLabel('Iniciante')).toBe('Neófito');
    expect(canonicalTierLabel('  Oficial ')).toBe('Oficial');
    expect(canonicalTierLabel('Inventada')).toBeNull();
    expect(canonicalTierLabel(undefined)).toBeNull();
    expect(getTierByLabel('Elite')?.level).toBe(10);
  });

  it('a patente salva nunca fica abaixo da salva, mesmo que o XP caia sob o novo limiar', () => {
    // Comandante era 1.702.400; agora é 1.703.936. Quem tinha 1.702.400 continua Comandante.
    expect(getUserTier(1_702_400).label).toBe('Centurião');
    expect(getEffectiveTier(1_702_400, 'Comandante').label).toBe('Comandante');
    expect(getEffectiveTier(1_702_400, 'Comandante de Linha').label).toBe('Comandante');
  });

  it('o XP continua promovendo acima da patente salva e rótulo inválido é ignorado', () => {
    expect(getEffectiveTier(500, 'Neófito').label).toBe('Armeiro');
    expect(getEffectiveTier(500, 'Inventada').label).toBe('Armeiro');
    expect(getEffectiveTier(500).label).toBe('Armeiro');
  });

  it('a barra de quem foi preservado fica em 0% e mostra o XP que falta até o próximo', () => {
    const p = getTierProgress(1_702_400, 'Comandante');
    expect(p.current.label).toBe('Comandante');
    expect(p.next?.label).toBe('Dom');
    expect(p.percent).toBe(0);
    expect(p.xpToNext).toBe(CLAN_TIERS[9].minXp - 1_702_400);
  });

  it('sem patente salva o progresso é o mesmo de antes', () => {
    expect(getTierProgress(260).percent).toBeCloseTo(getTierProgress(260, 'Escudeiro').percent);
  });
});
