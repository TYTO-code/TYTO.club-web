import { councilRequest } from './councilApi';
import type { MemberRemovalResolution, MemberRemovalVote } from '../types/memberRemovalRequest';

/*
 * Remoção de conta (Rex propõe, Conselho decide): proposta, voto e apuração vivem na TYTO.club-API
 * (`/api/conselho/member-removals`). Ao aprovar, a mesma transação do servidor repassa o saldo ao Pote Régio pelo
 * Ledger, suspende a conta, encerra mandatos e conclui a exclusão. O navegador só pede e mostra.
 */
interface RequestRemovalInput {
  targetUid: string;
  reason: string;
  targetName?: string;
  countryCode?: string;
  requestedByUid?: string;
  requestedByName?: string;
}

export async function requestMemberRemoval(input: RequestRemovalInput): Promise<string> {
  if (!input.reason.trim()) throw new Error('Toda solicitação de remoção exige justificativa.');
  if (input.targetUid === input.requestedByUid) throw new Error('Você não pode solicitar a remoção da própria conta por aqui.');
  const result = await councilRequest<{ id?: string; requestId?: string }>('/member-removals', {
    targetUid: input.targetUid,
    reason: input.reason.trim(),
  });
  return result.id ?? result.requestId ?? '';
}

interface SettleOutcome {
  resolved: boolean;
  resolution?: MemberRemovalResolution;
  purged?: boolean;
}

export function castMemberRemovalVote(requestId: string, _voterUid: string, vote: MemberRemovalVote): Promise<SettleOutcome> {
  return councilRequest(`/member-removals/${encodeURIComponent(requestId)}/vote`, { vote });
}

export function resolveMemberRemovalIfDue(requestId: string): Promise<SettleOutcome> {
  return councilRequest(`/member-removals/${encodeURIComponent(requestId)}/resolve`);
}
