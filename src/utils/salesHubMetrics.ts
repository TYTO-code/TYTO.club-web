import type { SalesHubData } from '../types/salesHub';
import { computeProposalTotals } from './salesHubCalc';

const OPEN_PROPOSAL_STATUSES = new Set(['enviada', 'visualizada', 'negociacao']);

export interface SellerMetrics {
  sellerUid: string;
  sellerName: string;
  leadsCount: number;
  meetingsCount: number;
  proposalsSentCount: number;
  wonCount: number;
  wonRevenue: number;
  commissionAccrued: number;
  commissionPending: number;
  openProposalsValue: number;
  /** XP de demonstração do Sales Hub: não é gravado no XP real do TYTO. */
  demoXp: number;
}

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function computeSellerMetrics(sellerUid: string, sellerName: string, data: SalesHubData): SellerMetrics {
  const leads = data.leads.filter((lead) => lead.ownerUid === sellerUid);
  const proposals = data.proposals.filter((proposal) => proposal.sellerUid === sellerUid);
  return aggregateMetrics(sellerUid, sellerName, leads, proposals, data.interactions);
}

/** Mesmo cálculo de `computeSellerMetrics`, mas sem filtrar por vendedor: usado pela visão consolidada de gestor/admin no Dashboard. */
export function computeAggregateMetrics(label: string, data: SalesHubData): SellerMetrics {
  return aggregateMetrics('todos', label, data.leads, data.proposals, data.interactions);
}

function aggregateMetrics(
  sellerUid: string,
  sellerName: string,
  leads: SalesHubData['leads'],
  proposals: SalesHubData['proposals'],
  allInteractions: SalesHubData['interactions']
): SellerMetrics {
  const meetings = allInteractions.filter((interaction) => interaction.type === 'reuniao' && leads.some((l) => l.id === interaction.leadId));

  let wonCount = 0;
  let wonRevenue = 0;
  let commissionAccrued = 0;
  let commissionPending = 0;
  let openProposalsValue = 0;

  proposals.forEach((proposal) => {
    const totals = computeProposalTotals(proposal.items, proposal.extraDiscountPercent);
    if (proposal.status === 'aceita') {
      wonCount += 1;
      wonRevenue += totals.finalTotal;
      commissionAccrued += totals.commissionTotal;
    } else if (OPEN_PROPOSAL_STATUSES.has(proposal.status)) {
      commissionPending += totals.commissionTotal;
      openProposalsValue += totals.finalTotal;
    }
  });

  return {
    sellerUid,
    sellerName,
    leadsCount: leads.length,
    meetingsCount: meetings.length,
    proposalsSentCount: proposals.filter((p) => p.status !== 'rascunho').length,
    wonCount,
    wonRevenue,
    commissionAccrued,
    commissionPending,
    openProposalsValue,
    demoXp: Math.round(commissionAccrued / 10),
  };
}

export function computeAllSellersMetrics(data: SalesHubData): SellerMetrics[] {
  const sellers = new Map<string, string>();
  data.leads.forEach((lead) => sellers.set(lead.ownerUid, lead.ownerName));
  data.proposals.forEach((proposal) => sellers.set(proposal.sellerUid, proposal.sellerName));

  return Array.from(sellers.entries())
    .map(([uid, name]) => computeSellerMetrics(uid, name, data))
    .sort((a, b) => b.wonRevenue - a.wonRevenue);
}

export function computeMonthRevenue(sellerUid: string | null, data: SalesHubData, month: string): number {
  return data.proposals
    .filter((proposal) => (sellerUid ? proposal.sellerUid === sellerUid : true))
    .filter((proposal) => proposal.status === 'aceita' && monthKey(proposal.updatedAt) === month)
    .reduce((sum, proposal) => sum + computeProposalTotals(proposal.items, proposal.extraDiscountPercent).finalTotal, 0);
}

export function computeQuarterRevenue(sellerUid: string | null, data: SalesHubData, referenceMonth: string): number {
  const [year, month] = referenceMonth.split('-').map(Number);
  const months = [0, 1, 2].map((offset) => {
    const total = month - 1 - offset;
    const y = year + Math.floor(total / 12);
    const m = ((total % 12) + 12) % 12;
    return `${y}-${String(m + 1).padStart(2, '0')}`;
  });
  return months.reduce((sum, m) => sum + computeMonthRevenue(sellerUid, data, m), 0);
}

export { monthKey };
