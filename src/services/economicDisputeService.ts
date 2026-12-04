import { governancePost } from './governanceApi';
import type { LedgerEntry } from '../types/ledger';
import type { EconomicDisputeVote } from '../types/economicDispute';

/** Extrai o país "dono" de uma entrada do Ledger, se houver — origem OU
 * destino no formato `POT:{countryCode}` (mint pro Pote, ou gasto do Pote). */
export function extractPotCountryCode(entry: Pick<LedgerEntry, 'origin' | 'destination'>): string | null {
  if (entry.origin.startsWith('POT:')) return entry.origin.slice(4);
  if (entry.destination.startsWith('POT:')) return entry.destination.slice(4);
  return null;
}

interface RaisedBy {
  uid: string;
  name: string;
  countryCode: string;
}

/**
 * Abre uma disputa econômica (Art. II, "equilíbrio de poderes") contra uma emissão de OUTRO país. A TYTO.club-API
 * confere o cargo, o lançamento no Ledger e monta o corpo votante (sem o país-alvo e sem quem contesta).
 */
export async function openEconomicDispute(targetEntry: LedgerEntry, _raisedBy: RaisedBy, disputeReason: string): Promise<string> {
  if (!extractPotCountryCode(targetEntry)) {
    throw new Error('Esta entrada do Ledger não está associada a um Pote Nacional e não pode ser contestada por este mecanismo.');
  }
  if (!disputeReason.trim()) throw new Error('Toda disputa econômica exige uma justificativa.');
  const { id } = await governancePost<{ id: string }>('/api/dominatium/economic-disputes', {
    transactionId: targetEntry.transactionId,
    reason: disputeReason.trim(),
  });
  return id;
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: EconomicDisputeVote;
}

export function castEconomicDisputeVote(disputeId: string, _voterUid: string, vote: EconomicDisputeVote): Promise<CastVoteResult> {
  return governancePost(`/api/dominatium/economic-disputes/${encodeURIComponent(disputeId)}/vote`, { vote });
}
