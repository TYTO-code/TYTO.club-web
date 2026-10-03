/**
 * Mandato de Voto — o Conselho instrui o próprio Rex antes de uma votação do Dominatium
 * (`CARTA_INSTITUCIONAL.md` Art. II). Decisão explícita do dono do produto: a deliberação em si
 * acontece fora do app (o Conselho tem um grupo de WhatsApp e decide em conjunto lá) — este
 * registro é só o resultado já combinado, escrito por um Conselheiro e visível **apenas ao Rex**
 * (e a quem escreveu, pro próprio registro) — nunca público, nunca visível aos demais membros ou
 * Conselheiros pelo app.
 */
export interface VoteMandate {
  id: string;
  countryCode: string;
  authorUid: string;
  authorName: string;
  instruction: string;
  /** Referência opcional a um voto específico em `dominatium_cases` — se ausente, é uma instrução geral. */
  targetCaseId?: string;
  targetCaseTitle?: string;
  createdAt?: unknown;
}
