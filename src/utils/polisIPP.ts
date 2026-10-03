/**
 * Índice de Prosperidade da Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 9º) — v1, não ratificado
 * (mesmo status das fórmulas econômicas do CMT, Art. 9º §6º). Hoje só Qualidade da Mediação,
 * Pontualidade e Prosperidade Empresarial (via `utils/companyTier.ts`) têm dado real no Firestore;
 * os outros três exigem dados que ainda não existem (ver `docs/checklist/DESBLOQUEIOS_TRIBUNO.md`).
 * Em vez de fabricar um número com proxies enganosos — isto alimenta um bônus real de Dracmas/XP
 * (Art. 9º §7º-§9º) —, cada sub-índice indisponível fica `available: false, score: null`, e o
 * placar parcial é a média ponderada só do que existe, com o peso renormalizado. Nunca deve ser
 * lido como o IPP oficial completo.
 */

export type PolisIPPSubIndexKey =
  | 'pibPerCapita'
  | 'engajamento'
  | 'crescimentoXp'
  | 'prosperidadeEmpresarial'
  | 'qualidadeMediacao'
  | 'pontualidadePrestacaoContas';

export interface PolisIPPSubIndex {
  key: PolisIPPSubIndexKey;
  label: string;
  /** Peso oficial do Art. 9º §2º, em pontos percentuais (soma 100 entre os 6). */
  officialWeight: number;
  available: boolean;
  score: number | null;
  unavailableReason?: string;
}

export interface PolisIPPResult {
  subIndices: PolisIPPSubIndex[];
  /** Média ponderada só dos sub-índices disponíveis, peso renormalizado entre eles — null se nenhum disponível. */
  partialScore: number | null;
  /** Soma dos pesos oficiais efetivamente cobertos (0-100) — quão completo este placar é. */
  coveredWeight: number;
}

const SUB_INDEX_DEFS: Omit<PolisIPPSubIndex, 'available' | 'score' | 'unavailableReason'>[] = [
  { key: 'pibPerCapita', label: 'PIB per capita da Polis', officialWeight: 20 },
  { key: 'engajamento', label: 'Engajamento', officialWeight: 20 },
  { key: 'crescimentoXp', label: 'Crescimento de XP per capita', officialWeight: 20 },
  { key: 'prosperidadeEmpresarial', label: 'Prosperidade empresarial da Polis', officialWeight: 20 },
  { key: 'qualidadeMediacao', label: 'Qualidade da mediação', officialWeight: 15 },
  { key: 'pontualidadePrestacaoContas', label: 'Pontualidade da prestação de contas', officialWeight: 5 },
];

const UNAVAILABLE_REASON: Record<Exclude<PolisIPPSubIndexKey, 'qualidadeMediacao' | 'pontualidadePrestacaoContas' | 'prosperidadeEmpresarial'>, string> = {
  pibPerCapita: 'Depende de dados de contratos fechados e Dracmas de missão, hoje fora do Firestore deste repo.',
  engajamento: 'Falta rastrear participação (não só criação) de missões/eventos locais por membro.',
  crescimentoXp: 'Falta um snapshot histórico de XP por membro — hoje só existe o valor atual.',
};

const PROSPERIDADE_NO_ACTIVE_MEMBERS_REASON = 'Polis sem membros ativos registrados — divisão per capita indeterminada.';

/**
 * Soma dos Tiers dos Projetos atribuídos à Polis, dividida pelo número de membros ativos (Art. 9º
 * §4º) — normalizada pra escala 0-100 dividindo pelo Tier máximo (8, Império), já que os demais
 * sub-índices deste placar já são percentuais. v1: Projeto sem IPT calculável (`utils/companyTier.ts`
 * não consegue estimar, por falta de métricas financeiras) conta como Tier 1 (piso, fase inicial) na
 * soma — a Carta não prevê "Projeto sem Tier": todo Projeto atribuído já está ao menos na fase
 * inicial (Oficina, Tier 1). "Uma Polis sem nenhum Projeto atribuído pontua zero aqui" (§4º, literal).
 */
export function calculateProsperidadeEmpresarialScore(tiers: number[], activeMemberCount: number): number | null {
  if (activeMemberCount <= 0) return null;
  if (tiers.length === 0) return 0;
  const sumTiers = tiers.reduce((sum, tier) => sum + tier, 0);
  const perCapita = sumTiers / activeMemberCount;
  return Math.min(100, (perCapita / 8) * 100);
}

const PONTUALIDADE_NO_PAST_SEMESTER_REASON = 'Polis ainda não completou um semestre inteiro — sem prazo vencido pra avaliar.';

/**
 * % de mediações não revertidas por contestação (Art. 9º §2º item V). Mediações sem contestação, ou
 * contestadas e mantidas, contam a favor; só a reversão conta contra. `null` sem nenhum registro —
 * ausência de mediação não é qualidade perfeita nem ruim, é falta de dado.
 */
export function calculateMediationQualityScore(mediations: { contestDecision?: 'upheld' | 'overturned' }[]): number | null {
  if (mediations.length === 0) return null;
  const overturned = mediations.filter((m) => m.contestDecision === 'overturned').length;
  return ((mediations.length - overturned) / mediations.length) * 100;
}

export interface CalculatePolisIPPInput {
  mediations: { contestDecision?: 'upheld' | 'overturned' }[];
  /** Existe ao menos um semestre já encerrado desde a criação da Polis? Se não, não há prazo vencido pra avaliar pontualidade. */
  hasPastSemester: boolean;
  /** A Prestação de Contas (Art. 7º) do último semestre encerrado foi enviada? Só relevante se `hasPastSemester`. */
  lastSemesterReportSubmitted: boolean;
  /** Tier (1-8) de cada Projeto atribuído à Polis (Art. 9º §4º) — ver `calculateProsperidadeEmpresarialScore`. */
  projectTiers: number[];
  /** Membros ativos da Polis, pra normalização per capita do sub-índice de Prosperidade Empresarial. */
  activeMemberCount: number;
}

export function calculatePolisIPP(input: CalculatePolisIPPInput): PolisIPPResult {
  const qualidadeMediacaoScore = calculateMediationQualityScore(input.mediations);
  const pontualidadeScore = input.hasPastSemester ? (input.lastSemesterReportSubmitted ? 100 : 0) : null;
  const prosperidadeEmpresarialScore = calculateProsperidadeEmpresarialScore(input.projectTiers, input.activeMemberCount);

  const subIndices: PolisIPPSubIndex[] = SUB_INDEX_DEFS.map((def) => {
    if (def.key === 'qualidadeMediacao') {
      return { ...def, available: qualidadeMediacaoScore !== null, score: qualidadeMediacaoScore };
    }
    if (def.key === 'pontualidadePrestacaoContas') {
      return {
        ...def,
        available: pontualidadeScore !== null,
        score: pontualidadeScore,
        ...(pontualidadeScore === null ? { unavailableReason: PONTUALIDADE_NO_PAST_SEMESTER_REASON } : {}),
      };
    }
    if (def.key === 'prosperidadeEmpresarial') {
      return {
        ...def,
        available: prosperidadeEmpresarialScore !== null,
        score: prosperidadeEmpresarialScore,
        ...(prosperidadeEmpresarialScore === null ? { unavailableReason: PROSPERIDADE_NO_ACTIVE_MEMBERS_REASON } : {}),
      };
    }
    return { ...def, available: false, score: null, unavailableReason: UNAVAILABLE_REASON[def.key] };
  });

  const available = subIndices.filter((s) => s.available && s.score !== null);
  const coveredWeight = available.reduce((sum, s) => sum + s.officialWeight, 0);
  const partialScore =
    available.length === 0
      ? null
      : available.reduce((sum, s) => sum + s.officialWeight * (s.score as number), 0) / coveredWeight;

  return { subIndices, partialScore, coveredWeight };
}
