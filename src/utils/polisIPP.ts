/**
 * Índice de Prosperidade da Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 9º) — v1, não ratificado
 * (mesmo status das fórmulas econômicas do CMT, Art. 9º §6º). Hoje só o sub-índice de Qualidade da
 * Mediação tem dado real no Firestore; os outros cinco exigem dados que ainda não existem (ver
 * `docs/checklist/DESBLOQUEIOS_TRIBUNO.md`). Em vez de fabricar um número com proxies enganosos —
 * isto alimenta um bônus real de Dracmas/XP (Art. 9º §7º-§9º) —, cada sub-índice indisponível fica
 * `available: false, score: null`, e o placar parcial é a média ponderada só do que existe, com o
 * peso renormalizado. Nunca deve ser lido como o IPP oficial completo.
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

const UNAVAILABLE_REASON: Record<Exclude<PolisIPPSubIndexKey, 'qualidadeMediacao'>, string> = {
  pibPerCapita: 'Depende de dados de contratos fechados e Dracmas de missão, hoje fora do Firestore deste repo.',
  engajamento: 'Falta rastrear participação (não só criação) de missões/eventos locais por membro.',
  crescimentoXp: 'Falta um snapshot histórico de XP por membro — hoje só existe o valor atual.',
  prosperidadeEmpresarial: 'Nenhum Projeto/Empresa está vinculado a uma Polis ainda (bloqueio raiz, ver checklist).',
  pontualidadePrestacaoContas: 'A Prestação de Contas semestral (Art. 7º) ainda não foi construída.',
};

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
}

export function calculatePolisIPP(input: CalculatePolisIPPInput): PolisIPPResult {
  const qualidadeMediacaoScore = calculateMediationQualityScore(input.mediations);

  const subIndices: PolisIPPSubIndex[] = SUB_INDEX_DEFS.map((def) => {
    if (def.key === 'qualidadeMediacao') {
      return { ...def, available: qualidadeMediacaoScore !== null, score: qualidadeMediacaoScore };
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
