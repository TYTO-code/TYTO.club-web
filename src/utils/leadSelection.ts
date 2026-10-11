import type { LeadRow, SelectionStatus } from '../types/leads';

/** Quem vende os projetos hoje: vendedor aprovado, líder do projeto, Conselheiro e admin (`meu_papel` da API). */
export function canSellRole(projectRole: string | undefined): boolean {
  return projectRole === 'seller' || projectRole === 'leader' || projectRole === 'conselheiro' || projectRole === 'admin';
}

/** O servidor decide de verdade (limite, prazo, cooldown); aqui só se esconde o botão que não faria sentido. */
export function canSelectLead(projectRole: string | undefined, lead: Pick<LeadRow, 'status' | 'situacao'>): boolean {
  return canSellRole(projectRole) && (lead.status === 'disponivel' || lead.status === 'expirado_retornado') && lead.situacao !== 'dormente';
}

/** Dias inteiros que faltam (arredonda para cima); nunca negativo. */
export function daysLeft(deadlineIso: string, nowMs: number): number {
  const deadline = Date.parse(deadlineIso);
  if (!Number.isFinite(deadline)) return 0;
  return Math.max(0, Math.ceil((deadline - nowMs) / 86_400_000));
}

export function deadlineLabel(days: number): string {
  if (days <= 0) return 'Vence hoje';
  return days === 1 ? '1 dia restante' : `${days} dias restantes`;
}

/** Cor do prazo: calmo, atenção (≤7 dias), urgente (≤3 dias). */
export function deadlineTone(days: number): 'ok' | 'warn' | 'urgent' {
  if (days <= 3) return 'urgent';
  if (days <= 7) return 'warn';
  return 'ok';
}

export const SELECTION_STATUS_LABEL: Record<SelectionStatus, string> = {
  ativa: 'Ativa',
  convertida: 'Convertida',
  expirada: 'Expirada',
};
