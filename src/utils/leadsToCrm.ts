import type { NewLeadInput } from '../hooks/useSalesHub';
import type { LeadRow } from '../types/leads';
import { ENTIDADE_LABEL } from './leadsForm';

/** Etiqueta que liga o lead do CRM ao lead do Mercúrio (evita levar o mesmo lead duas vezes). */
export const MERCURIO_TAG_PREFIX = 'mercurio:';

export const mercurioTag = (leadId: string): string => `${MERCURIO_TAG_PREFIX}${leadId}`;

export interface RevealedByChannel {
  email?: string;
  telefone?: string;
}

/** Já foi levado? (procura a etiqueta nos leads do CRM). */
export function alreadyInCrm(crmLeads: Array<{ tags?: string[] }>, leadId: string): boolean {
  const tag = mercurioTag(leadId);
  return crmLeads.some((lead) => lead.tags?.includes(tag));
}

/**
 * Lead do Mercúrio → lead do CRM do Sales Hub. Só usa o que já está à vista: contato entra apenas se a
 * pessoa o revelou (o servidor registrou o acesso); caso contrário o campo fica vazio, nunca o mascarado.
 */
export function leadToCrmInput(
  lead: LeadRow,
  revealed: RevealedByChannel,
  owner: { uid: string; name: string },
  now: Date = new Date()
): NewLeadInput {
  const where = [lead.uf, lead.porte].filter(Boolean).join(' · ');
  const kind = lead.tipo_entidade !== 'empresa' ? (ENTIDADE_LABEL[lead.tipo_entidade] ?? lead.tipo_entidade) : '';

  return {
    companyName: lead.empresa?.trim() || 'Sem nome',
    contactName: '',
    role: '',
    email: revealed.email ?? '',
    phone: revealed.telefone ?? '',
    segment: kind,
    city: '',
    state: lead.uf ?? '',
    source: 'Mercúrio',
    productInterest: '',
    potentialValue: 0,
    conversionProbability: Math.max(0, Math.min(100, Math.round(Number(lead.pontuacao) || 0))),
    ownerUid: owner.uid,
    ownerName: owner.name,
    firstContactDate: now.toISOString(),
    notes: [lead.cnpj ? `CNPJ ${lead.cnpj}` : '', lead.site_url ?? '', where, `Pontuação ${lead.pontuacao}`]
      .filter(Boolean)
      .join(' · '),
    tags: [mercurioTag(lead.lead_id)],
  };
}
