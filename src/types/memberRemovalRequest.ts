/**
 * Solicitação de remoção de conta, proposta pelo Rex (Dominatium) do reino, decidida por maioria do
 * Conselho Régio — mudança institucional nova (sem artigo próprio ainda na Carta): o Rex não remove
 * sozinho, só propõe; quem decide continua sendo o Conselho, por maioria do roster inteiro (mesmo
 * princípio de resolução do impeachment de Conselheiro). Aprovada, a conta é suspensa na mesma
 * transação do voto e em seguida APAGADA pela `TYTO.club-API` (`POST /api/member-removals/:id/purge`:
 * login, perfil e dados pessoais; Ledger, transações e a decisão ficam). `purgedAt` marca a exclusão
 * concluída; sem ele, o painel do Conselheiro oferece "Concluir remoção".
 */
export type MemberRemovalVote = 'remover' | 'manter';
export type MemberRemovalResolution = 'removido' | 'mantido';

export interface MemberRemovalRequest {
  id: string;
  targetUid: string;
  targetName: string;
  /** Reino do alvo (o Pote que recebe o saldo). */
  countryCode: string;
  /** Só quando quem decide é a Metrópole: o alvo é de uma Colônia sem Conselho próprio. */
  deciderCountryCode?: string;
  reason: string;
  requestedByUid: string;
  requestedByName: string;
  /** Conselheiros em exercício do reino, exceto o próprio alvo (impedimento) — congelado na abertura. */
  eligibleVoterUids: string[];
  eligibleVoterNames: Record<string, string>;
  votes: Record<string, MemberRemovalVote>;
  status: 'voting' | 'resolved';
  resolution?: MemberRemovalResolution;
  createdAt?: unknown;
  closesAt?: unknown;
  resolvedAt?: unknown;
  /** Gravado pela API quando login, perfil e dados pessoais foram apagados. */
  purgedAt?: unknown;
  purgeStartedAt?: unknown;
  purgedBy?: string;
}
