export type ImpeachmentVote = 'remover' | 'manter' | 'abster';
export type ImpeachmentResolution = 'removido' | 'mantido';

/**
 * Impeachment de Conselheiro — destituição por justa causa, distinta da
 * votação de exclusão (`CARTA_INSTITUCIONAL.md` Art. IV). Cédula secreta de
 * três vias; o alvo é impedido de votar na própria destituição.
 */
export interface ConselhoImpeachment {
  id: string;
  targetUid: string;
  targetName: string;
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  justification: string;
  eligibleVoterUids: string[];
  eligibleVoterNames: Record<string, string>;
  votes: Record<string, ImpeachmentVote>;
  status: 'voting' | 'resolved';
  resolution?: ImpeachmentResolution;
  createdAt?: unknown;
  closesAt?: unknown;
  resolvedAt?: unknown;
  /** Contenção de abuso (§ dedicado) — 3 "mantido" seguidos contra o mesmo alvo em 5 meses. */
  abuseFlagged?: boolean;
  abuseFlaggedAt?: unknown;
  /** Decisão do Rex sobre a sinalização — enquanto ausente, bloqueia nova proposta contra o mesmo alvo. */
  abuseResolution?: 'arquivado' | 'avocado_dominatium';
  abuseResolvedByUid?: string;
  abuseResolvedAt?: unknown;
  abuseResolutionNote?: string;
}
