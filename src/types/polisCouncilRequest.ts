export type PolisCouncilRequestKind = 'estrutura_administrativa' | 'afeta_outra_polis' | 'aciona_guarda';

export type PolisCouncilRequestStatus = 'pending_approval' | 'approved' | 'denied';

/**
 * Solicitação do Tribuno ao Conselho Régio pra decisões que exigem aprovação
 * — as três instâncias de `docs/ADMINISTRACAO_POLIS.md` Art. 5º além do
 * recurso de orçamento (que já tem fluxo próprio em `polisBudgetRequest.ts`):
 * criar estrutura administrativa local permanente, decisão que afeta outra
 * Polis ou o reino, e acionamento da Guarda Pretoriana.
 *
 * Só `estrutura_administrativa` tem aprovação automática por silêncio (Art.
 * 5º §4º) — as outras duas exigem decisão ativa e ficam pendentes
 * indefinidamente sem ela (Art. 5º §5º).
 */
export interface PolisCouncilRequest {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  kind: PolisCouncilRequestKind;
  proposedByUid: string;
  proposedByName: string;
  description: string;
  status: PolisCouncilRequestStatus;
  createdAt?: unknown;
  /** Só presente em `kind === 'estrutura_administrativa'` — habilita a aprovação por silêncio. */
  closesAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  decisionNote?: string;
  autoApproved?: boolean;
}

export const POLIS_COUNCIL_REQUEST_KIND_LABEL: Record<PolisCouncilRequestKind, string> = {
  estrutura_administrativa: 'Estrutura administrativa local permanente',
  afeta_outra_polis: 'Decisão que afeta outra Polis ou o reino',
  aciona_guarda: 'Acionamento da Guarda Pretoriana',
};
