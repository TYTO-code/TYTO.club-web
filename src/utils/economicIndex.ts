/**
 * Fórmulas do Dashboard de Visibilidade da CMT — todas marcadas como v1
 * (proposta defensável, não fórmula oficial da Carta), mesmo espírito de
 * `MAX_MISSION_REWARD_XP` em `constants/economy.ts`: um valor documentado e
 * ajustável aqui, não uma constante escondida em algum componente.
 */

export interface MonetaryComposition {
  circulating: number;
  reserve: number;
  locked: number;
  burned: number;
  total: number;
}

/** Quanto DRC ainda pode ser emitido antes do teto de 7B (Ledger). */
export function calculateHeadroom(totalIssued: number, cap: number): number {
  return Math.max(0, cap - totalIssued);
}

/**
 * Composição da oferta em 4 baldes. `circulating` vem da soma real de
 * `users.dracmas` (inclui saldo emitido pelo backend externo, fora do
 * Ledger) — por isso o `total` normalmente diverge do teto de 7B, que só
 * conta o que passou pela CMT. Ver docs/CMT_DASHBOARD.md "Limitações".
 */
export function calculateMonetaryComposition(input: {
  circulating: number;
  reserve: number;
  locked: number;
  burned: number;
}): MonetaryComposition {
  const total = input.circulating + input.reserve + input.locked + input.burned;
  return { ...input, total };
}

export interface ConcentrationResult {
  totalCirculating: number;
  top1PctShare: number;
  top5PctShare: number;
  top10PctShare: number;
  topHolders: { id: string; name?: string; dracmas: number; share: number }[];
}

/**
 * Concentração Monetária: % do total circulante nas mãos dos maiores
 * detentores. `topN` percentuais usam no mínimo 1 conta (evita dividir por
 * zero em comunidades pequenas).
 */
export function calculateConcentration(
  holders: { id: string; name?: string; dracmas: number }[]
): ConcentrationResult {
  const sorted = [...holders].sort((a, b) => b.dracmas - a.dracmas);
  const totalCirculating = sorted.reduce((sum, h) => sum + h.dracmas, 0);

  const shareOfTopN = (pct: number): number => {
    if (totalCirculating <= 0 || sorted.length === 0) return 0;
    const count = Math.max(1, Math.round(sorted.length * pct));
    const sum = sorted.slice(0, count).reduce((acc, h) => acc + h.dracmas, 0);
    return (sum / totalCirculating) * 100;
  };

  return {
    totalCirculating,
    top1PctShare: shareOfTopN(0.01),
    top5PctShare: shareOfTopN(0.05),
    top10PctShare: shareOfTopN(0.1),
    topHolders: sorted
      .slice(0, 10)
      .map((h) => ({ ...h, share: totalCirculating > 0 ? (h.dracmas / totalCirculating) * 100 : 0 })),
  };
}

/** Velocidade da Moeda (v1): volume transacionado na janela / oferta circulante. Escopo Ledger-only. */
export function calculateVelocity(windowVolume: number, circulatingSupply: number): number {
  if (circulatingSupply <= 0) return 0;
  return windowVolume / circulatingSupply;
}

export interface TerritorialBalanceEntry {
  countryCode: string;
  potBalance: number;
  potSharePercent: number;
  memberCount: number;
  memberSharePercent: number;
  mismatch: number;
  isDisproportionate: boolean;
}

/**
 * % do total dos Potes vs. % dos membros ativos, por país — mesma lógica que
 * já existia inline em `CMTPanel.tsx`, extraída aqui pra ser reusada também
 * no gráfico comparativo do Dashboard de Visibilidade.
 */
export function calculateTerritorialBalance(
  pots: { countryCode: string; balance: number }[],
  memberCounts: Record<string, number>
): TerritorialBalanceEntry[] {
  const totalPotBalance = pots.reduce((sum, pot) => sum + pot.balance, 0);
  const totalMembers = Object.values(memberCounts).reduce((sum, n) => sum + n, 0);

  return pots.map((pot) => {
    const potSharePercent = totalPotBalance > 0 ? (pot.balance / totalPotBalance) * 100 : 0;
    const memberCount = memberCounts[pot.countryCode] ?? 0;
    const memberSharePercent = totalMembers > 0 ? (memberCount / totalMembers) * 100 : 0;
    const mismatch = potSharePercent - memberSharePercent;

    return {
      countryCode: pot.countryCode,
      potBalance: pot.balance,
      potSharePercent,
      memberCount,
      memberSharePercent,
      mismatch,
      isDisproportionate: totalPotBalance > 0 && totalMembers > 0 && Math.abs(mismatch) > 15,
    };
  });
}

export interface InflationTrendResult {
  changePercent: number;
  fromDate: string;
  toDate: string;
}

/**
 * Inflação Interna (v1): variação do custo médio de missão (`avgMissionRewardDracmas`)
 * entre o snapshot mais antigo e o mais recente disponíveis. Depende do
 * histórico do Backend (ver docs/CMT_DASHBOARD.md "Pendência de Backend") —
 * devolve `null` sem pelo menos 2 pontos, nunca um número inventado.
 */
export function calculateInflationTrend(
  history: { date: string; avgMissionRewardDracmas: number }[]
): InflationTrendResult | null {
  if (history.length < 2) return null;

  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const oldest = sorted[0];
  const latest = sorted[sorted.length - 1];
  if (oldest.avgMissionRewardDracmas <= 0) return null;

  const changePercent =
    ((latest.avgMissionRewardDracmas - oldest.avgMissionRewardDracmas) / oldest.avgMissionRewardDracmas) * 100;

  return { changePercent, fromDate: oldest.date, toDate: latest.date };
}

function clamp0to100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export interface TEIInputs {
  totalIssued: number;
  cap: number;
  concentrationTop1PctShare: number;
  territorialBalance: TerritorialBalanceEntry[];
  velocity: number;
  /** Faixa-alvo de velocidade considerada "saudável" (v1 — sem dado histórico
   * suficiente ainda pra calibrar; 1.0 = a oferta circulante gira uma vez
   * inteira na janela observada). Ajustável aqui sem mexer no resto. */
  velocityTarget?: number;
}

export interface TEIResult {
  score: number;
  breakdown: {
    headroomScore: number;
    distribuicaoScore: number;
    equilibrioScore: number;
    velocidadeScore: number;
  };
}

const TEI_WEIGHTS = {
  headroom: 0.3,
  distribuicao: 0.25,
  equilibrio: 0.25,
  velocidade: 0.2,
};

/**
 * TYTO Economic Index (TEI) — v1, proposta de índice composto, não uma
 * fórmula ratificada pela Carta. Mesmo método de normalização/ponderação já
 * usado no IPT de projetos (`src/utils/ipt.ts`): 4 sub-scores 0-100,
 * combinados por média ponderada.
 */
export function calculateTEI(inputs: TEIInputs): TEIResult {
  const headroomScore = clamp0to100((1 - inputs.totalIssued / Math.max(1, inputs.cap)) * 100);
  const distribuicaoScore = clamp0to100(100 - inputs.concentrationTop1PctShare);

  const mismatches = inputs.territorialBalance.map((entry) => Math.abs(entry.mismatch));
  const avgMismatch = mismatches.length > 0 ? mismatches.reduce((a, b) => a + b, 0) / mismatches.length : 0;
  const equilibrioScore = clamp0to100(100 - avgMismatch);

  const velocityTarget = inputs.velocityTarget ?? 1;
  const velocidadeScore =
    velocityTarget > 0
      ? clamp0to100(100 - (Math.abs(inputs.velocity - velocityTarget) / velocityTarget) * 100)
      : 0;

  const score =
    headroomScore * TEI_WEIGHTS.headroom +
    distribuicaoScore * TEI_WEIGHTS.distribuicao +
    equilibrioScore * TEI_WEIGHTS.equilibrio +
    velocidadeScore * TEI_WEIGHTS.velocidade;

  return {
    score: Math.round(score * 10) / 10,
    breakdown: { headroomScore, distribuicaoScore, equilibrioScore, velocidadeScore },
  };
}
