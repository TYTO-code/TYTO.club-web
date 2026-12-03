import { councilRequest } from './councilApi';

/*
 * Votação de exclusão de Conselheiro por redimensionamento (`CARTA_INSTITUCIONAL.md` Art. IV, "Quando o
 * reino encolhe"). A TYTO.club-API abre (só se há Conselheiros acima dos assentos), recebe o voto e apura;
 * o roster é o de Conselheiros em exercício na abertura, congelado.
 */

interface ResolveOutcome {
  resolved: boolean;
  excludedUid?: string;
}

type ApiOutcome = { resolved: false } | { resolved: true; resolution: string };

function toOutcome(r: ApiOutcome): ResolveOutcome {
  // `resolution` é o uid de quem deixou a cadeira, ou "expirada" (prazo sem quórum, sem efeito).
  return r.resolved ? { resolved: true, excludedUid: r.resolution === 'expirada' ? undefined : r.resolution } : { resolved: false };
}

/** Abre a votação de exclusão do reino de quem abre (a API relê o cargo e o reino). */
export async function openConselhoExclusionVote(_countryCode?: string, _openedByUid?: string, _openedByName?: string): Promise<string> {
  void _countryCode; void _openedByUid; void _openedByName;
  return (await councilRequest<{ voteId: string }>('/exclusions')).voteId;
}

/** Registra o voto: o escolhido é um colega do roster (nunca você). */
export async function castExclusionVote(voteId: string, _voterUid: string, targetUid: string): Promise<ResolveOutcome> {
  void _voterUid;
  if (!targetUid) throw new Error('Escolha quem deixa a cadeira.');
  return toOutcome(await councilRequest<ApiOutcome>(`/exclusions/${encodeURIComponent(voteId)}/vote`, { target: targetUid }));
}

/** Resolução por prazo (7 dias). */
export async function resolveConselhoExclusionVoteIfDue(voteId: string): Promise<ResolveOutcome> {
  return toOutcome(await councilRequest<ApiOutcome>(`/exclusions/${encodeURIComponent(voteId)}/resolve`));
}
