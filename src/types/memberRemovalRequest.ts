/**
 * Solicitação de remoção de conta, proposta pelo Rex (Dominatium) do reino, decidida por maioria do
 * Conselho Régio — mudança institucional nova (sem artigo próprio ainda na Carta): o Rex não remove
 * sozinho, só propõe; quem decide continua sendo o Conselho, por maioria do roster inteiro (mesmo
 * princípio de resolução do impeachment de Conselheiro). "Remoção" nesta plataforma, sem Cloud
 * Functions nem Admin SDK no cliente, é suspender o acesso (`users/{uid}.suspended`) — não há como
 * apagar a conta do Firebase Auth a partir do navegador.
 */
export type MemberRemovalVote = 'remover' | 'manter';
export type MemberRemovalResolution = 'removido' | 'mantido';

export interface MemberRemovalRequest {
  id: string;
  targetUid: string;
  targetName: string;
  countryCode: string;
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
}
