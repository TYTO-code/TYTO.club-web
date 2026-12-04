import { governancePost } from './governanceApi';
import type { DominatiumCaseKind, DominatiumCaseTopic, DominatiumCaseVote } from '../types/dominatiumCase';

/** Abrir, votar e apurar passam pela TYTO.club-API (cargo relido, roster e pesos recalculados no servidor;
 * a ratificação da escala de Tier também é aplicada lá). Os campos `proposedBy*` não são mais enviados:
 * quem propõe é sempre o dono do ID token. */
interface OpenCaseInput {
  kind: DominatiumCaseKind;
  title: string;
  description: string;
  sourceDisputeId?: string;
  topic?: DominatiumCaseTopic;
  proposedByUid?: string;
  proposedByName?: string;
  proposedByCountryCode?: string;
}

export async function openDominatiumCase(input: OpenCaseInput): Promise<string> {
  if (!input.title.trim() || !input.description.trim()) throw new Error('Todo caso exige título e descrição.');
  const { id } = await governancePost<{ id: string }>('/api/dominatium/cases', {
    kind: input.kind,
    title: input.title.trim(),
    description: input.description.trim(),
    ...(input.sourceDisputeId ? { sourceDisputeId: input.sourceDisputeId } : {}),
    ...(input.topic ? { topic: input.topic } : {}),
  });
  return id;
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: 'aprovado' | 'rejeitado';
}

export function castDominatiumCaseVote(caseId: string, _voterUid: string, vote: DominatiumCaseVote): Promise<CastVoteResult> {
  return governancePost(`/api/dominatium/cases/${encodeURIComponent(caseId)}/vote`, { vote });
}

export function resolveDominatiumCaseIfDue(caseId: string): Promise<CastVoteResult> {
  return governancePost(`/api/dominatium/cases/${encodeURIComponent(caseId)}/resolve`);
}
