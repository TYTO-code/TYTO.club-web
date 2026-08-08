import type { DominatiumDecisionKind } from '../utils/councilFormulas';

export type EconomicDisputeVote = 'uphold' | 'dismiss';
export type EconomicDisputeStatus = 'pending' | 'resolved_uphold' | 'resolved_dismiss';

/**
 * Direito de contestação (Art. II, "equilíbrio de poderes"): qualquer
 * Representante pode levar ao plenário do Dominatium uma emissão de outro
 * país que julgue arriscar inflação ou falta de lastro. `uphold` = o plenário
 * confirma o problema; `dismiss` = a emissão é mantida. O próprio país-alvo e
 * quem abriu a disputa não votam (mesmo impedimento do Art. IV).
 */
export interface EconomicDispute {
  id: string;
  targetCountryCode: string;
  targetTransactionId: string;
  targetAmount: number;
  targetReason: string;
  raisedByUid: string;
  raisedByName: string;
  raisedByCountryCode: string;
  disputeReason: string;
  kind: DominatiumDecisionKind;
  status: EconomicDisputeStatus;
  notifiedRepresentativeUids: string[];
  /** uid → countryCode de cada representante elegível, congelado na criação —
   * evita precisar reler `users` a cada voto pra saber de que país é o peso. */
  notifiedRepresentativeCountries: Record<string, string>;
  /** peso de voto (Art. II) de cada país, congelado na criação — mesmo
   * racional de fixar `notifiedCouncilorUids` nas disputas de missão: define
   * o denominador da maioria de forma estável durante toda a votação. */
  countryWeightsSnapshot: Record<string, number>;
  votes: Record<string, EconomicDisputeVote>;
  createdAt?: unknown;
  resolution?: EconomicDisputeVote;
  resolvedAt?: unknown;
}
