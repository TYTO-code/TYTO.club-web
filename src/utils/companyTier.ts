/**
 * IPT (Índice de Progresso do Projeto/Tecnológico) e Tier de Projeto (`docs/EMPRESAS.md` Art. 8º-9º)
 * — v1, proposta defensável, **NÃO ratificada pelo Dominatium** (mesmo status que o próprio
 * regulamento já dá a esta escala, Art. 9º §3º: "limiares... têm status provisório"). `docs/CMT_
 * DASHBOARD.md`, citado como fonte oficial da fórmula em toda a Carta, nunca foi escrito neste
 * repositório — esta é uma proposta escrita agora pra preencher esse vazio, não uma reimplementação
 * de algo que já existia.
 *
 * Diferente do IPT já existente em `src/utils/ipt.ts` (usado só no ranking admin do CMT Dashboard,
 * normalizado *relativo ao maior valor do conjunto atual* — a nota de um Projeto muda conforme quem
 * mais existe no mesmo instante), este usa âncoras absolutas fixas: um Tier precisa ser uma
 * classificação estável no tempo (Art. 9º §1º: "reflete o desempenho corrente e pode cair" — mas por
 * mudança real de desempenho, não por outro Projeto ter entrado ou saído do conjunto).
 *
 * Não dispara nenhum bônus real de XP/Dracmas — é só classificação/exibição até uma fórmula oficial
 * ser ratificada (mesmo princípio já seguido em `polisIPP.ts`/`useReinoIPR.ts`: nunca fabricar um
 * número que possa ser lido como oficial sem base real).
 *
 * A ratificação do plenário (Art. II) não muda os limiares abaixo — só aprova esta mesma proposta
 * v1 como oficial. Status ao vivo em `platform_config/company_tier`
 * (`useCompanyTierRatification.ts`), votada como um caso comum do Dominatium
 * (`dominatiumCaseService.ts`, `topic: 'tier_ratification'`).
 */

export interface CompanyTierDef {
  tier: number;
  name: string;
  minIpt: number;
  maxIpt: number;
}

/** Escala oficial de 8 Tiers (`docs/EMPRESAS.md` Art. 9º §2º). Tier 1 (Oficina) não tem faixa de IPT — é atribuído por fase (fora do escopo desta função, ver nota em `tierFromIpt`). */
export const COMPANY_TIERS: CompanyTierDef[] = [
  { tier: 2, name: 'Taberna', minIpt: 0, maxIpt: 14 },
  { tier: 3, name: 'Empório', minIpt: 15, maxIpt: 29 },
  { tier: 4, name: 'Companhia', minIpt: 30, maxIpt: 44 },
  { tier: 5, name: 'Consórcio', minIpt: 45, maxIpt: 59 },
  { tier: 6, name: 'Corporação', minIpt: 60, maxIpt: 72 },
  { tier: 7, name: 'Conglomerado', minIpt: 73, maxIpt: 85 },
  { tier: 8, name: 'Império', minIpt: 86, maxIpt: 100 },
];

/** Âncoras absolutas — v1, arbitrárias por natureza (não há benchmark oficial da comunidade ainda). */
const ANCHORS = {
  /** ARR anual pra atingir 100 pontos no sub-índice. */
  arr: 120_000,
  /** Crescimento mensal (%) pra atingir 100 pontos. */
  growthPercent: 20,
  /** Razão LTV:CAC pra atingir 100 pontos — 3:1 já é considerado saudável no mercado; 5:1 satura. */
  ltvCacRatio: 5,
  /** Meses de runway pra atingir 100 pontos. */
  runwayMonths: 24,
  /** Clientes ativos (status diferente de "Prospect") pra atingir 100 pontos no sub-índice de carteira. */
  activeClients: 10,
};

// Pesos somam 1.0. `clients` foi adicionado depois dos demais — carteira de clientes é um sinal de
// tração distinto do ARR (conta diversificação/quantidade, não só valor), por pedido explícito do
// dono do produto: "quero que isso pese no IPT". Os demais pesos foram reduzidos proporcionalmente
// pra abrir espaço, não just tacked on em cima de 1.0.
const WEIGHTS = { arr: 0.22, growth: 0.16, retention: 0.16, roi: 0.12, ltvCac: 0.08, runway: 0.08, clients: 0.18 } as const;

type IptMetricKey = keyof typeof WEIGHTS;

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export interface ProjectIptInput {
  financials?: { arr?: number; growth?: number; runwayMonths?: number };
  productMetrics?: { retentionRate?: number };
  roi?: number;
  cac?: number;
  ltv?: number;
  /** Clientes cadastrados (`project_stats.clients`) — só os com `status !== 'Prospect'` contam pro sub-índice de carteira (§ver `ANCHORS.activeClients`). */
  clients?: { status?: string }[];
}

export interface ProjectIptBreakdown {
  arrScore: number | null;
  growthScore: number | null;
  retentionScore: number | null;
  roiScore: number | null;
  ltvCacScore: number | null;
  runwayScore: number | null;
  clientsScore: number | null;
}

export interface ProjectIptResult {
  /** `null` se nenhuma métrica de entrada existir — sem dado, não é IPT zero. */
  ipt: number | null;
  breakdown: ProjectIptBreakdown;
  /** Soma dos pesos oficiais cobertos por dado real, 0-100 — quão completo este IPT é. */
  coveredWeight: number;
}

/** Calcula o IPT v1 (0-100, âncoras absolutas) a partir do que estiver disponível — sub-índices sem dado ficam `null` e são excluídos da média (peso renormalizado), mesmo padrão já usado no IPP/IPR. */
export function calculateProjectIpt(input: ProjectIptInput): ProjectIptResult {
  const activeClientCount = input.clients?.filter((c) => c.status !== 'Prospect').length;

  const scores: Record<IptMetricKey, number | null> = {
    arr: input.financials?.arr !== undefined ? clampScore((input.financials.arr / ANCHORS.arr) * 100) : null,
    growth: input.financials?.growth !== undefined ? clampScore((input.financials.growth / ANCHORS.growthPercent) * 100) : null,
    retention: input.productMetrics?.retentionRate !== undefined ? clampScore(input.productMetrics.retentionRate) : null,
    roi: input.roi !== undefined ? clampScore(input.roi) : null,
    ltvCac: input.cac && input.cac > 0 && input.ltv !== undefined ? clampScore((input.ltv / input.cac / ANCHORS.ltvCacRatio) * 100) : null,
    runway: input.financials?.runwayMonths !== undefined ? clampScore((input.financials.runwayMonths / ANCHORS.runwayMonths) * 100) : null,
    clients: activeClientCount !== undefined ? clampScore((activeClientCount / ANCHORS.activeClients) * 100) : null,
  };

  const available = (Object.entries(scores) as [IptMetricKey, number | null][]).filter(([, score]) => score !== null) as [IptMetricKey, number][];

  const breakdown: ProjectIptBreakdown = {
    arrScore: scores.arr,
    growthScore: scores.growth,
    retentionScore: scores.retention,
    roiScore: scores.roi,
    ltvCacScore: scores.ltvCac,
    runwayScore: scores.runway,
    clientsScore: scores.clients,
  };

  if (available.length === 0) return { ipt: null, breakdown, coveredWeight: 0 };

  const coveredWeight = available.reduce((sum, [key]) => sum + WEIGHTS[key], 0);
  const ipt = available.reduce((sum, [key, score]) => sum + score * WEIGHTS[key], 0) / coveredWeight;

  return { ipt: Math.round(ipt * 10) / 10, breakdown, coveredWeight: Math.round(coveredWeight * 100) };
}

/**
 * Mapeia um IPT (Tiers 2-8) pro nome oficial — `null` se não houver IPT disponível (nunca chuta
 * Tier 1/Oficina por falta de dado; Oficina é sobre fase do Projeto, não desempenho, e essa fase
 * não é rastreada neste app ainda).
 *
 * Compara só por `minIpt` (do maior pro menor), não por `ipt >= minIpt && ipt <= maxIpt` — os
 * `maxIpt` da tabela são inteiros (Art. 9º §2º assume IPT inteiro), mas `calculateProjectIpt`
 * arredonda pra 1 casa decimal; qualquer IPT como 14.5 (entre o Taberna=14 e o Empório=15) não
 * batia em nenhuma faixa e caía no fallback `?? COMPANY_TIERS[length - 1]` — Império, o Tier mais
 * alto, pra qualquer Projeto com IPT numa dessas frestas. Comparar só pelo piso elimina a fresta.
 */
export function tierFromIpt(ipt: number | null): CompanyTierDef | null {
  if (ipt === null) return null;
  for (let i = COMPANY_TIERS.length - 1; i >= 0; i--) {
    if (ipt >= COMPANY_TIERS[i].minIpt) return COMPANY_TIERS[i];
  }
  return COMPANY_TIERS[0];
}
