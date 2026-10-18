/**
 * Votação de encerramento de Projeto por decisão do Conselho Régio (`docs/EMPRESAS.md` Art. 11º
 * §1º-b) — distinta do encerramento voluntário pelo líder técnico (§1º-a). Mudança institucional:
 * exige unanimidade dos Conselheiros em exercício do reino do líder técnico (não maioria simples,
 * como as demais votações do Conselho) — um único "não" já barra, e quem tem participação pessoal
 * no Projeto (líder, sócio, contribuidor) está impedido de votar, mesmo princípio de
 * `docs/ADMINISTRACAO_REINO.md` Art. 7º §4º.
 */
export interface ProjectClosureVote {
  id: string;
  projectId: string;
  projectTitle: string;
  countryCode: string;
  /** Justificativa exigida pelo Art. 11º §1º-b: desempenho insustentável ou violação da Carta. */
  reason: string;
  /** Conselheiros em exercício do reino, sem participação pessoal no Projeto, no momento da
   * abertura — congelado, define o roster votante (mesmo princípio de `conselho_exclusion_votes`). */
  eligibleVoterUids: string[];
  eligibleVoterNames: Record<string, string>;
  votes: Record<string, 'sim' | 'nao'>;
  status: 'voting' | 'approved' | 'rejected';
  openedByUid: string;
  openedByName: string;
  createdAt?: unknown;
  closesAt?: unknown;
  resolvedAt?: unknown;
}
