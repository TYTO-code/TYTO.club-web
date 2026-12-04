import { governancePost } from './governanceApi';

interface ResolveOutcome {
  resolved: boolean;
  approved?: boolean;
}

/**
 * Abre a votação de encerramento de um Projeto por decisão do Conselho (`docs/EMPRESAS.md` Art. 11º §1º-b) — exige
 * unanimidade. A TYTO.club-API confere que quem abre é Conselheiro do reino do líder, congela o roster (sem quem tem
 * participação pessoal no Projeto), recusa duplicata, e é ela que vota, apura e encerra o Projeto.
 */
export async function openProjectClosureVote(
  project: { id: string; title: string; members?: Record<string, string> },
  _countryCode: string,
  reason: string,
  _openedByUid?: string,
  _openedByName?: string
): Promise<string> {
  if (!reason.trim()) {
    throw new Error('O encerramento exige justificativa — desempenho insustentável ou violação da Carta (Art. 11º §1º-b).');
  }
  const { id } = await governancePost<{ id: string }>('/api/projects/closure-votes', { projectId: project.id, reason: reason.trim() });
  return id;
}

export function castProjectClosureVote(voteId: string, _voterUid: string, vote: 'sim' | 'nao'): Promise<ResolveOutcome> {
  return governancePost(`/api/projects/closure-votes/${encodeURIComponent(voteId)}/vote`, { vote });
}

/** Resolução automática por prazo (7 dias) — sem unanimidade completa no prazo, rejeita (status quo prevalece). */
export function resolveProjectClosureVoteIfDue(voteId: string): Promise<ResolveOutcome> {
  return governancePost(`/api/projects/closure-votes/${encodeURIComponent(voteId)}/resolve`);
}
