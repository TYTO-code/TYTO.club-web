/**
 * Votação de exclusão de Conselheiro — redimensionamento por encolhimento do
 * reino, sem culpa, distinto de impeachment (`CARTA_INSTITUCIONAL.md` Art.
 * IV, "Quando o reino encolhe"). Cédula secreta-na-interface entre os
 * Conselheiros em exercício do país: cada um vota em qual colega deve deixar
 * a cadeira (nunca em si mesmo); quem receber mais votos sai.
 */
export interface ConselhoExclusionVote {
  id: string;
  countryCode: string;
  /** Conselheiros em exercício no momento da abertura — congelado, define o roster votante. */
  eligibleVoterUids: string[];
  eligibleVoterNames: Record<string, string>;
  votes: Record<string, string>;
  status: 'voting' | 'resolved';
  createdAt?: unknown;
  closesAt?: unknown;
  resolvedAt?: unknown;
  excludedUid?: string;
  excludedName?: string;
  tieBrokenByTenure?: boolean;
}
