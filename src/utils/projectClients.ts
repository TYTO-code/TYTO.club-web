/*
 * Clientes do projeto (decisão de 20/12/2026: o cliente é do projeto; o líder cadastra, a equipe
 * vê e o Conselheiro do reino traz os dele). Quem valida e guarda é a TYTO.club-API (`/api/projects/:id/clients`); aqui só os tipos, as
 * listas de opções (iguais às da API) e a conversão do formulário.
 */

export const CLIENT_STAGES = ['contato', 'proposta', 'negociacao', 'fechado', 'perdido'] as const;
export type ClientStage = (typeof CLIENT_STAGES)[number];

export const CLIENT_SIZES = ['SMB', 'Mid-Market', 'Enterprise', 'Governo'] as const;
export type ClientSize = (typeof CLIENT_SIZES)[number];

export interface ProjectClientInput {
  company: string;
  segment: string;
  size: ClientSize;
  product: string;
  stage: ClientStage;
  monthlyValue: number;
  nextContact: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  notes: string;
}

export interface ProjectClient extends ProjectClientInput {
  id: string;
  projectId: string;
  createdBy: string;
  createdByName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string | null;
  updatedAt: string | null;
  /** Decidido pela API: o líder edita todos; o Conselheiro, os que ele trouxe. */
  canEdit?: boolean;
}

export interface LegacyClient {
  index: number;
  name: string;
  description: string;
  size: string;
  segment: string;
  budget: number;
  status: string;
}

export interface ClientInteractionInput {
  date: string;
  summary: string;
  participants: string;
  nextSteps: string;
  link: string;
}

export interface ClientInteraction extends ClientInteractionInput {
  id: string;
  createdBy: string;
  createdByName: string;
  createdAt: string | null;
}

/** Formulário: tudo texto (o valor vem digitado com vírgula ou ponto). */
export type ClientForm = Omit<ProjectClientInput, 'monthlyValue'> & { monthlyValue: string };

export const EMPTY_CLIENT_FORM: ClientForm = {
  company: '',
  segment: '',
  size: 'SMB',
  product: '',
  stage: 'contato',
  monthlyValue: '',
  nextContact: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  notes: '',
};

export function formFromClient(c: ProjectClient): ClientForm {
  return {
    company: c.company,
    segment: c.segment,
    size: c.size,
    product: c.product,
    stage: c.stage,
    monthlyValue: c.monthlyValue ? String(c.monthlyValue) : '',
    nextContact: c.nextContact,
    contactName: c.contactName,
    contactEmail: c.contactEmail,
    contactPhone: c.contactPhone,
    notes: c.notes,
  };
}

/** Converte o formulário para o corpo da API. Valor vazio = 0; inválido = `null` (a tela avisa). */
export function inputFromForm(form: ClientForm): ProjectClientInput | null {
  // "1.500,50" (pt) ou "1500.50" (en): com vírgula, o ponto é milhar; sem vírgula, o ponto é decimal.
  const typed = form.monthlyValue.trim();
  const raw = typed.includes(',') ? typed.replace(/\./g, '').replace(',', '.') : typed;
  const value = raw === '' ? 0 : Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return {
    company: form.company.trim(),
    segment: form.segment.trim(),
    size: form.size,
    product: form.product.trim(),
    stage: form.stage,
    monthlyValue: value,
    nextContact: form.nextContact,
    contactName: form.contactName.trim(),
    contactEmail: form.contactEmail.trim(),
    contactPhone: form.contactPhone.trim(),
    notes: form.notes.trim(),
  };
}

/** Clientes por etapa, na ordem do funil. */
export function groupByStage(clients: readonly ProjectClient[]): Array<{ stage: ClientStage; clients: ProjectClient[] }> {
  return CLIENT_STAGES.map((stage) => ({ stage, clients: clients.filter((c) => c.stage === stage) })).filter(
    (g) => g.clients.length > 0
  );
}

/** Próximo contato já passou (cliente em aberto). `today` = AAAA-MM-DD local. */
export function isFollowUpOverdue(c: Pick<ProjectClientInput, 'stage' | 'nextContact'>, today: string): boolean {
  return c.stage !== 'fechado' && c.stage !== 'perdido' && c.nextContact !== '' && c.nextContact < today;
}

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Link de anexo: só https (o resto a API recusa; a tela nem abre). */
export function isHttpsLink(value: string): boolean {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
