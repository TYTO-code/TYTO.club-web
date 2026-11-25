/**
 * Destituição (ou não-renovação) do Tribuno pelo Conselho — `docs/TRIBUNO.md`, "Processo de
 * destituição". Espelha `tribuno_removals` da TYTO.club-API, que é quem grava. A cédula é secreta:
 * o documento só diz QUEM já votou (`votedUids`); a contagem (`tally`) só aparece depois de decidida.
 */
export type TribunoRemovalBallot = 'remover' | 'manter' | 'abster';
export type TribunoRemovalGround = 'destituicao' | 'nao_renovacao';
export type TribunoRemovalStatus = 'voting' | 'removed' | 'kept' | 'stale';

export interface TribunoRemoval {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  /** Reino cujo Conselho decide (o da Pólis, ou a Metrópole de uma Colônia sem Conselho). */
  realm: string;
  ground: TribunoRemovalGround;
  reason: string;
  tribunoUid: string;
  tribunoName: string;
  eligibleVoterUids: string[];
  eligibleVoterNames?: Record<string, string>;
  votedUids: string[];
  status: TribunoRemovalStatus;
  proposedByUid: string;
  proposedByName: string;
  createdAt?: unknown;
  closesAt?: unknown;
  tally?: { remover: number; manter: number; abster: number };
  staleReason?: string;
}
