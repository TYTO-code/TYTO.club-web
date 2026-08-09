/**
 * Fórmula de assentos do Conselho Nacional (Carta Institucional, Art. III):
 * assentos(país) = ⌈ membros_ativos ÷ 10 ⌉, com mínimo de 1 assento se houver ao menos 1 membro.
 */
export function calculateCouncilSeats(activeMemberCount: number): number {
  if (activeMemberCount <= 0) return 0;
  return Math.ceil(activeMemberCount / 10);
}

export interface DominatiumWeight {
  countryCode: string;
  rawWeight: number;
  finalWeight: number;
  sharePercent: number;
}

const DOMINATIUM_CAP_SHARE = 0.49;

/**
 * Peso de voto do Dominatium (Carta Institucional, Art. II): raiz quadrada
 * dos membros ativos do país, mínimo 1, travado em 49% do peso total — o
 * excedente é redistribuído proporcionalmente aos pesos BRUTOS dos demais
 * países, mantendo o total invariante (mesmo exemplo numérico do Art. II).
 * Só corrige um país acima do teto por vez; um empate patológico de dois
 * países simultaneamente gigantes não é resolvido com rigor de ponto fixo.
 */
export function calculateDominatiumWeights(memberCountsByCountry: Record<string, number>): DominatiumWeight[] {
  const rawEntries = Object.entries(memberCountsByCountry)
    .filter(([, count]) => count > 0)
    .map(([countryCode, count]) => ({ countryCode, rawWeight: Math.max(1, Math.sqrt(count)) }));

  if (rawEntries.length === 0) return [];

  const total = rawEntries.reduce((sum, entry) => sum + entry.rawWeight, 0);
  const capValue = DOMINATIUM_CAP_SHARE * total;
  const offender = rawEntries.length > 1 ? rawEntries.find((entry) => entry.rawWeight > capValue) : undefined;

  if (!offender) {
    return rawEntries.map((entry) => ({
      ...entry,
      finalWeight: entry.rawWeight,
      sharePercent: total > 0 ? (entry.rawWeight / total) * 100 : 0,
    }));
  }

  const excess = offender.rawWeight - capValue;
  const othersRawTotal = total - offender.rawWeight;

  return rawEntries.map((entry) => {
    if (entry.countryCode === offender.countryCode) {
      return { ...entry, finalWeight: capValue, sharePercent: (capValue / total) * 100 };
    }
    const share = othersRawTotal > 0 ? entry.rawWeight / othersRawTotal : 0;
    const finalWeight = entry.rawWeight + excess * share;
    return { ...entry, finalWeight, sharePercent: (finalWeight / total) * 100 };
  });
}

export function getCountryDominatiumWeight(
  memberCountsByCountry: Record<string, number>,
  countryCode: string
): DominatiumWeight | null {
  return calculateDominatiumWeights(memberCountsByCountry).find((weight) => weight.countryCode === countryCode) ?? null;
}

export type DominatiumDecisionKind = 'ordinaria' | 'constitucional';

/** Quórum (Art. II): metade + um dos representantes, por cabeça — não por peso. */
export function calculateDominatiumQuorum(totalRepresentatives: number): number {
  if (totalRepresentatives <= 0) return 0;
  return Math.floor(totalRepresentatives / 2) + 1;
}

/** Maioria exigida sobre o PESO votante: simples (ordinária) ou 2/3 (constitucional). */
export function calculateDominatiumWeightThreshold(totalWeight: number, kind: DominatiumDecisionKind): number {
  return kind === 'constitucional' ? (2 / 3) * totalWeight : 0.5 * totalWeight;
}
