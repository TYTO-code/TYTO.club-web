import { useEffect, useSyncExternalStore } from 'react';
import * as api from '../services/salesHubService';
import type {
  SalesGoal,
  SalesHubData,
  SalesLead,
  SalesProduct,
  ProposalStatus,
  PipelineStage,
  ProposalItem,
} from '../types/salesHub';
import type { NewInteractionInput, NewLeadInput, NewProductInput, NewProposalInput, SalesSeller } from '../services/salesHubService';

/**
 * Sales Hub: dado real, servido por `TYTO.club-API` (`/api/sales-hub`) e guardado no Firestore —
 * não é mais um seed fictício em `localStorage` (ver commit que trocou isso). A loja é um módulo só
 * (fora do React, como antes) porque várias telas do Sales Hub precisam do mesmo snapshot ao mesmo
 * tempo; o que mudou é de onde o dado vem e para onde a escrita vai.
 */

const EMPTY_DATA: SalesHubData = {
  leads: [],
  interactions: [],
  products: [],
  proposals: [],
  materials: [],
  objections: [],
  goals: [],
};

let data: SalesHubData = EMPTY_DATA;
let sellers: SalesSeller[] = [];
let status: { loading: boolean; error: string | null } = { loading: true, error: null };
let startedLoading = false;

const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setStatus(next: { loading: boolean; error: string | null }) {
  if (status.loading === next.loading && status.error === next.error) return;
  status = next;
  notify();
}

async function loadAll(): Promise<void> {
  setStatus({ loading: true, error: null });
  try {
    const [leads, interactions, products, proposals, materials, objections, goals, sellerList] = await Promise.all([
      api.listLeads(),
      api.listInteractions(),
      api.listProducts(),
      api.listProposals(),
      api.listMaterials(),
      api.listObjections(),
      api.listGoals(),
      api.listSellers(),
    ]);
    data = { leads, interactions, products, proposals, materials, objections, goals };
    sellers = sellerList;
    setStatus({ loading: false, error: null });
  } catch (error) {
    console.error('Erro ao carregar o Sales Hub:', error);
    setStatus({ loading: false, error: error instanceof Error ? error.message : 'Não foi possível carregar o Sales Hub.' });
  }
  notify();
}

function ensureLoaded(): void {
  if (startedLoading) return;
  startedLoading = true;
  void loadAll();
}

/** Recarrega do zero (ex.: botão "tentar de novo" após uma falha de rede). */
export function reloadSalesHub(): void {
  startedLoading = false;
  ensureLoaded();
}

export function useSalesHub(): SalesHubData {
  useEffect(ensureLoaded, []);
  return useSyncExternalStore(
    subscribe,
    () => data,
    () => EMPTY_DATA
  );
}

export function useSalesHubSellers(): SalesSeller[] {
  useEffect(ensureLoaded, []);
  return useSyncExternalStore(
    subscribe,
    () => sellers,
    () => []
  );
}

export function useSalesHubStatus(): { loading: boolean; error: string | null } {
  useEffect(ensureLoaded, []);
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => ({ loading: true, error: null })
  );
}

/** Erro de uma mutação (criar/editar/apagar) — some sozinho na próxima chamada bem-sucedida. */
function reportMutationError(action: string, error: unknown): void {
  const message = error instanceof Error ? error.message : `Falha ao ${action}.`;
  console.error(`Sales Hub: falha ao ${action}:`, error);
  setStatus({ loading: status.loading, error: message });
}

// --- Leads ---

export type { NewLeadInput };

export async function addLead(input: NewLeadInput): Promise<void> {
  try {
    const lead = await api.createLead(input);
    data = { ...data, leads: [lead, ...data.leads] };
    setStatus({ loading: false, error: null });
    notify();
  } catch (error) {
    reportMutationError('criar o lead', error);
  }
}

export async function updateLead(id: string, patch: Partial<SalesLead>): Promise<void> {
  const previous = data.leads;
  // Otimista: a tela responde na hora; desfaz se a API recusar.
  data = { ...data, leads: data.leads.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead)) };
  notify();
  try {
    await api.updateLead(id, patch);
  } catch (error) {
    data = { ...data, leads: previous };
    reportMutationError('atualizar o lead', error);
  }
}

export async function deleteLead(id: string): Promise<void> {
  const previous = data;
  data = {
    ...data,
    leads: data.leads.filter((lead) => lead.id !== id),
    interactions: data.interactions.filter((interaction) => interaction.leadId !== id),
  };
  notify();
  try {
    await api.deleteLead(id);
  } catch (error) {
    data = previous;
    reportMutationError('apagar o lead', error);
  }
}

export async function moveLeadStage(id: string, stage: PipelineStage): Promise<void> {
  const extra: Partial<SalesLead> = {};
  if (stage === 'fechado_ganho') {
    extra.status = 'convertido';
    extra.isClient = true;
    extra.conversionProbability = 100;
  } else if (stage === 'fechado_perdido') {
    extra.status = 'perdido';
    extra.conversionProbability = 0;
  }
  await updateLead(id, { stage, ...extra });
}

export async function convertLeadToClient(id: string): Promise<void> {
  await moveLeadStage(id, 'fechado_ganho');
}

// --- Interactions ---

export type { NewInteractionInput };

export async function addInteraction(input: NewInteractionInput): Promise<void> {
  try {
    const interaction = await api.createInteraction(input);
    data = {
      ...data,
      interactions: [interaction, ...data.interactions],
      leads: data.leads.map((lead) => (lead.id === input.leadId ? { ...lead, lastInteractionAt: input.date } : lead)),
    };
    setStatus({ loading: false, error: null });
    notify();
  } catch (error) {
    reportMutationError('registrar a interação', error);
  }
}

export async function toggleInteractionDone(id: string): Promise<void> {
  const previous = data.interactions;
  data = {
    ...data,
    interactions: data.interactions.map((interaction) => (interaction.id === id ? { ...interaction, done: !interaction.done } : interaction)),
  };
  notify();
  try {
    await api.toggleInteractionDone(id);
  } catch (error) {
    data = { ...data, interactions: previous };
    reportMutationError('atualizar a tarefa', error);
  }
}

// --- Products ---

export type { NewProductInput };

export async function addProduct(input: NewProductInput): Promise<void> {
  try {
    const product = await api.createProduct(input);
    data = { ...data, products: [product, ...data.products] };
    setStatus({ loading: false, error: null });
    notify();
  } catch (error) {
    reportMutationError('criar o produto', error);
  }
}

export async function updateProduct(id: string, patch: Partial<SalesProduct>): Promise<void> {
  const previous = data.products;
  data = { ...data, products: data.products.map((product) => (product.id === id ? { ...product, ...patch } : product)) };
  notify();
  try {
    await api.updateProduct(id, patch);
  } catch (error) {
    data = { ...data, products: previous };
    reportMutationError('atualizar o produto', error);
  }
}

// --- Proposals ---

export type { NewProposalInput };

export async function addProposal(input: NewProposalInput): Promise<void> {
  try {
    const proposal = await api.createProposal(input);
    data = { ...data, proposals: [proposal, ...data.proposals] };
    setStatus({ loading: false, error: null });
    notify();
  } catch (error) {
    reportMutationError('criar a proposta', error);
  }
}

export async function setProposalStatus(id: string, status_: ProposalStatus): Promise<void> {
  const previous = data.proposals;
  const now = new Date().toISOString();
  data = {
    ...data,
    proposals: data.proposals.map((proposal) =>
      proposal.id === id ? { ...proposal, status: status_, updatedAt: now, history: [...proposal.history, { status: status_, at: now }] } : proposal
    ),
  };
  notify();
  try {
    await api.setProposalStatus(id, status_);
  } catch (error) {
    data = { ...data, proposals: previous };
    reportMutationError('mudar o status da proposta', error);
  }
}

export async function duplicateProposal(id: string): Promise<void> {
  try {
    const copy = await api.duplicateProposal(id);
    data = { ...data, proposals: [copy, ...data.proposals] };
    setStatus({ loading: false, error: null });
    notify();
  } catch (error) {
    reportMutationError('duplicar a proposta', error);
  }
}

export async function deleteProposal(id: string): Promise<void> {
  const previous = data.proposals;
  data = { ...data, proposals: data.proposals.filter((proposal) => proposal.id !== id) };
  notify();
  try {
    await api.deleteProposal(id);
  } catch (error) {
    data = { ...data, proposals: previous };
    reportMutationError('apagar a proposta', error);
  }
}

// --- Materials ---

export async function incrementMaterialUsage(id: string): Promise<void> {
  const previous = data.materials;
  data = {
    ...data,
    materials: data.materials.map((material) => (material.id === id ? { ...material, usageCount: material.usageCount + 1 } : material)),
  };
  notify();
  try {
    await api.incrementMaterialUsage(id);
  } catch (error) {
    data = { ...data, materials: previous };
    reportMutationError('registrar o uso do material', error);
  }
}

// --- Goals ---

export async function upsertGoal(sellerUid: string, sellerName: string, month: string, targetValue: number): Promise<void> {
  const previous = data.goals;
  const exists = data.goals.some((goal) => goal.sellerUid === sellerUid && goal.month === month);
  const nextGoal: SalesGoal = { sellerUid, sellerName, month, targetValue };
  data = {
    ...data,
    goals: exists
      ? data.goals.map((goal) => (goal.sellerUid === sellerUid && goal.month === month ? nextGoal : goal))
      : [...data.goals, nextGoal],
  };
  notify();
  try {
    await api.upsertGoal(sellerUid, sellerName, month, targetValue);
  } catch (error) {
    data = { ...data, goals: previous };
    reportMutationError('definir a meta', error);
  }
}

export type { ProposalItem };
