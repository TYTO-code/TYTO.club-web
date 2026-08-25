export type DominatiumCaseKind = 'constitutional_amendment' | 'case';
export type DominatiumCaseVote = 'aprovar' | 'rejeitar' | 'abster';
export type DominatiumCaseResolution = 'aprovado' | 'rejeitado';
/** Marca um caso cuja aprovação tem um efeito estrutural automático além do registro do voto em
 * si — hoje só a ratificação da escala de Tier de Projeto (`docs/EMPRESAS.md` Art. 9º §3º), que
 * grava `platform_config/company_tier` quando aprovado (ver `dominatiumCaseService.ts`). */
export type DominatiumCaseTopic = 'tier_ratification';

/**
 * Voto plenário do Dominatium fora do fluxo de Mint/Contestação já existentes
 * (`CARTA_INSTITUCIONAL.md` Art. II, "Emenda constitucional" e "Avocação e
 * julgamento de casos") — qualquer Rex propõe; todos os Rex votam, com peso
 * proporcional ao reino (mesma fórmula do Art. II).
 */
export interface DominatiumCase {
  id: string;
  kind: DominatiumCaseKind;
  title: string;
  description: string;
  proposedByUid: string;
  proposedByName: string;
  proposedByCountryCode: string;
  eligibleVoterUids: string[];
  eligibleVoterCountries: Record<string, string>;
  countryWeightsSnapshot: Record<string, number>;
  votes: Record<string, DominatiumCaseVote>;
  status: 'voting' | 'resolved';
  /** Se este caso é um recurso de uma disputa de missão já julgada pelo Conselho (2ª instância,
   * `docs/CARTA_INSTITUCIONAL.md` Art. 4º §4º) — aponta pro documento original em `disputes`. */
  sourceDisputeId?: string;
  topic?: DominatiumCaseTopic;
  createdAt?: unknown;
  closesAt?: unknown;
  resolution?: DominatiumCaseResolution;
  resolvedAt?: unknown;
}
