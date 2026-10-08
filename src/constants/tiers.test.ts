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
    expect(CLAN_TIERS.map((t) => t.minXp).slice(0, 6)).toEqual([0, 400, 1600, 6400, 25600, 102400]);
    expect(CLAN_TIERS[CLAN_TIERS.length - 1].minXp).toBe(400 * 4 ** 17);
  });
});

describe('getUserTier', () => {
  it('places a brand new member at Neófito', () => {
    expect(getUserTier(0).label).toBe('Neófito');
  });

  it('stays on the current tier right up to the boundary', () => {
    expect(getUserTier(399).label).toBe('Neófito');
    expect(getUserTier(400).label).toBe('Escudeiro');
    expect(getUserTier(1599).label).toBe('Escudeiro');
    expect(getUserTier(1600).label).toBe('Armeiro');
  });

  it('resolves the top tier for very large XP', () => {
    expect(getUserTier(10 ** 14).label).toBe('Omni');
  });

  it('falls back to the lowest tier for XP that matches nothing (e.g. negative)', () => {
    expect(getUserTier(-5)).toBe(CLAN_TIERS[0]);
  });
});

describe('getNextTier', () => {
  it('returns the immediate next tier', () => {
    expect(getNextTier(0)?.label).toBe('Escudeiro');
    expect(getNextTier(400)?.label).toBe('Armeiro');
  });

  it('returns null once a member is already at the highest tier', () => {
    const omniMinXp = CLAN_TIERS[CLAN_TIERS.length - 1].minXp;
    expect(getNextTier(omniMinXp)).toBeNull();
  });
});

describe('getTierProgress', () => {
  it('mede o avanço dentro da faixa atual, não do XP total', () => {
    expect(getTierProgress(0)).toMatchObject({ percent: 0, xpIntoTier: 0, xpToNext: 400 });
    expect(getTierProgress(200).percent).toBeCloseTo(50);
    // Escudeiro: faixa 400 → 1.600 (1.200 XP); com 1.000 já passou 600 = metade.
    const p = getTierProgress(1000);
    expect(p.current.label).toBe('Escudeiro');
    expect(p.next?.label).toBe('Armeiro');
    expect(p.percent).toBeCloseTo(50);
    expect(p.xpToNext).toBe(600);
  });

  it('zera a barra ao subir de patente', () => {
    expect(getTierProgress(1600)).toMatchObject({ percent: 0, xpToNext: 4800 });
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
    // Comandante passou a exigir 6.553.600 XP; quem já era Comandante com 5.000.000 continua.
    expect(getUserTier(5_000_000).label).toBe('Centurião');
    expect(getEffectiveTier(5_000_000, 'Comandante').label).toBe('Comandante');
    expect(getEffectiveTier(5_000_000, 'Comandante de Linha').label).toBe('Comandante');
  });

  it('o XP continua promovendo acima da patente salva e rótulo inválido é ignorado', () => {
    expect(getEffectiveTier(2000, 'Neófito').label).toBe('Armeiro');
    expect(getEffectiveTier(2000, 'Inventada').label).toBe('Armeiro');
    expect(getEffectiveTier(2000).label).toBe('Armeiro');
  });

  it('a barra de quem foi preservado fica em 0% e mostra o XP que falta até o próximo', () => {
    const p = getTierProgress(5_000_000, 'Comandante');
    expect(p.current.label).toBe('Comandante');
    expect(p.next?.label).toBe('Dom');
    expect(p.percent).toBe(0);
    expect(p.xpToNext).toBe(CLAN_TIERS[9].minXp - 5_000_000);
  });

  it('sem patente salva o progresso é o mesmo de antes', () => {
    expect(getTierProgress(1000).percent).toBeCloseTo(getTierProgress(1000, 'Escudeiro').percent);
  });
});

describe('nível divino: Kyrios, Invictus, Dominus, Renovek, Omni', () => {
  const divine = CLAN_TIERS.filter((t) => t.group === 'divine').map((t) => t.label);

  it('tem 19 patamares e o nível divino na ordem definida', () => {
    expect(CLAN_TIERS).toHaveLength(19);
    expect(divine).toEqual(['Kyrios', 'Invictus', 'Dominus', 'Renovek', 'Omni']);
    expect(CLAN_TIERS.map((t) => t.level)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
  });

  it('cada título do nível divino vale 4× o anterior', () => {
    const [kyrios, invictus, dominus, renovek, omni] = CLAN_TIERS.slice(14).map((t) => t.minXp);
    expect(invictus).toBe(kyrios * 4);
    expect(dominus).toBe(invictus * 4);
    expect(renovek).toBe(dominus * 4);
    expect(omni).toBe(renovek * 4);
    expect(Number.isSafeInteger(omni)).toBe(true);
  });

  it('Dominador agora é Kyrios: o nome antigo continua valendo e o nível não muda', () => {
    expect(canonicalTierLabel('Dominador')).toBe('Kyrios');
    expect(getTierByLabel('Dominador')?.level).toBe(15);
    expect(getEffectiveTier(0, 'Dominador').label).toBe('Kyrios');
  });
});
