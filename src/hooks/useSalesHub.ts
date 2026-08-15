import { useSyncExternalStore } from 'react';
import {
  SEED_PRODUCTS,
  SEED_LEADS,
  SEED_INTERACTIONS,
  SEED_PROPOSALS,
  SEED_MATERIALS,
  SEED_OBJECTIONS,
  SEED_GOALS,
} from '../data/salesHubSeed';
import type {
  SalesHubData,
  SalesLead,
  SalesInteraction,
  SalesProduct,
  SalesProposal,
  ProposalItem,
  SalesMaterial,
  PipelineStage,
  ProposalStatus,
} from '../types/salesHub';

const STORAGE_KEY = 'tyto_sales_hub_v1';

function seedState(): SalesHubData {
  return {
    leads: structuredClone(SEED_LEADS),
    interactions: structuredClone(SEED_INTERACTIONS),
    products: structuredClone(SEED_PRODUCTS),
    proposals: structuredClone(SEED_PROPOSALS),
    materials: structuredClone(SEED_MATERIALS),
    objections: structuredClone(SEED_OBJECTIONS),
    goals: structuredClone(SEED_GOALS),
  };
}

function loadState(): SalesHubData {
  if (typeof window === 'undefined') return seedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as Partial<SalesHubData>;
    return {
      leads: parsed.leads ?? [],
      interactions: parsed.interactions ?? [],
      products: parsed.products ?? [],
      proposals: parsed.proposals ?? [],
      materials: parsed.materials ?? [],
      objections: parsed.objections ?? [],
      goals: parsed.goals ?? [],
    };
  } catch {
    return seedState();
  }
}

let state: SalesHubData = loadState();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setState(next: SalesHubData) {
  state = next;
  persist();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): SalesHubData {
  return state;
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function resetSalesHubDemoData(): void {
  setState(seedState());
}

// --- Leads ---

export type NewLeadInput = Omit<
  SalesLead,
  'id' | 'createdAt' | 'updatedAt' | 'stage' | 'status' | 'isClient' | 'lastInteractionAt'
> & { stage?: PipelineStage };

export function addLead(input: NewLeadInput): SalesLead {
  const now = new Date().toISOString();
  const lead: SalesLead = {
    ...input,
    id: genId('lead'),
    stage: input.stage ?? 'novo_lead',
    status: 'ativo',
    isClient: false,
    lastInteractionAt: now,
    createdAt: now,
    updatedAt: now,
  };
  setState({ ...state, leads: [lead, ...state.leads] });
  return lead;
}

export function updateLead(id: string, patch: Partial<SalesLead>): void {
  setState({
    ...state,
    leads: state.leads.map((lead) =>
      lead.id === id ? { ...lead, ...patch, updatedAt: new Date().toISOString() } : lead
    ),
  });
}

export function deleteLead(id: string): void {
  setState({
    ...state,
    leads: state.leads.filter((lead) => lead.id !== id),
    interactions: state.interactions.filter((interaction) => interaction.leadId !== id),
  });
}

export function moveLeadStage(id: string, stage: PipelineStage): void {
  const extra: Partial<SalesLead> = {};
  if (stage === 'fechado_ganho') {
    extra.status = 'convertido';
    extra.isClient = true;
    extra.conversionProbability = 100;
  } else if (stage === 'fechado_perdido') {
    extra.status = 'perdido';
    extra.conversionProbability = 0;
  }
  updateLead(id, { stage, ...extra });
}

export function convertLeadToClient(id: string): void {
  moveLeadStage(id, 'fechado_ganho');
}

// --- Interactions ---

export type NewInteractionInput = Omit<SalesInteraction, 'id'>;

export function addInteraction(input: NewInteractionInput): SalesInteraction {
  const interaction: SalesInteraction = { ...input, id: genId('int') };
  setState({
    ...state,
    interactions: [interaction, ...state.interactions],
    leads: state.leads.map((lead) =>
      lead.id === input.leadId
        ? { ...lead, lastInteractionAt: input.date, updatedAt: new Date().toISOString() }
        : lead
    ),
  });
  return interaction;
}

export function toggleInteractionDone(id: string): void {
  setState({
    ...state,
    interactions: state.interactions.map((interaction) =>
      interaction.id === id ? { ...interaction, done: !interaction.done } : interaction
    ),
  });
}

// --- Products ---

export type NewProductInput = Omit<SalesProduct, 'id'>;

export function addProduct(input: NewProductInput): SalesProduct {
  const product: SalesProduct = { ...input, id: genId('prod') };
  setState({ ...state, products: [product, ...state.products] });
  return product;
}

export function updateProduct(id: string, patch: Partial<SalesProduct>): void {
  setState({
    ...state,
    products: state.products.map((product) => (product.id === id ? { ...product, ...patch } : product)),
  });
}

export function deleteProduct(id: string): void {
  setState({ ...state, products: state.products.filter((product) => product.id !== id) });
}

// --- Proposals ---

export interface NewProposalInput {
  leadId: string;
  clientName: string;
  companyName: string;
  sellerUid: string;
  sellerName: string;
  items: Omit<ProposalItem, 'id'>[];
  extraDiscountPercent: number;
  term: string;
  paymentConditions: string;
  notes: string;
  validUntil: string;
}

function nextProposalCode(): string {
  const year = new Date().getFullYear();
  const count = state.proposals.length + 1;
  return `TYTO-PR-${year}-${String(count).padStart(4, '0')}`;
}

export function addProposal(input: NewProposalInput): SalesProposal {
  const now = new Date().toISOString();
  const proposal: SalesProposal = {
    id: genId('prop'),
    code: nextProposalCode(),
    leadId: input.leadId,
    clientName: input.clientName,
    companyName: input.companyName,
    sellerUid: input.sellerUid,
    sellerName: input.sellerName,
    items: input.items.map((item) => ({ ...item, id: genId('item') })),
    extraDiscountPercent: input.extraDiscountPercent,
    term: input.term,
    paymentConditions: input.paymentConditions,
    notes: input.notes,
    validUntil: input.validUntil,
    status: 'rascunho',
    shareToken: genId('shr'),
    createdAt: now,
    updatedAt: now,
    history: [{ status: 'rascunho', at: now }],
  };
  setState({ ...state, proposals: [proposal, ...state.proposals] });
  return proposal;
}

export function updateProposal(id: string, patch: Partial<Omit<SalesProposal, 'id' | 'history'>>): void {
  setState({
    ...state,
    proposals: state.proposals.map((proposal) =>
      proposal.id === id ? { ...proposal, ...patch, updatedAt: new Date().toISOString() } : proposal
    ),
  });
}

export function setProposalStatus(id: string, status: ProposalStatus): void {
  const now = new Date().toISOString();
  setState({
    ...state,
    proposals: state.proposals.map((proposal) =>
      proposal.id === id
        ? { ...proposal, status, updatedAt: now, history: [...proposal.history, { status, at: now }] }
        : proposal
    ),
  });
}

export function duplicateProposal(id: string): SalesProposal | null {
  const source = state.proposals.find((proposal) => proposal.id === id);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy: SalesProposal = {
    ...structuredClone(source),
    id: genId('prop'),
    code: nextProposalCode(),
    status: 'rascunho',
    shareToken: genId('shr'),
    createdAt: now,
    updatedAt: now,
    history: [{ status: 'rascunho', at: now }],
  };
  setState({ ...state, proposals: [copy, ...state.proposals] });
  return copy;
}

export function deleteProposal(id: string): void {
  setState({ ...state, proposals: state.proposals.filter((proposal) => proposal.id !== id) });
}

// --- Materials ---

export function incrementMaterialUsage(id: string): void {
  setState({
    ...state,
    materials: state.materials.map((material) =>
      material.id === id ? { ...material, usageCount: material.usageCount + 1 } : material
    ),
  });
}

export type NewMaterialInput = Omit<SalesMaterial, 'id' | 'usageCount' | 'createdAt'>;

export function addMaterial(input: NewMaterialInput): SalesMaterial {
  const material: SalesMaterial = { ...input, id: genId('mat'), usageCount: 0, createdAt: new Date().toISOString() };
  setState({ ...state, materials: [material, ...state.materials] });
  return material;
}

// --- Goals ---

export function upsertGoal(sellerUid: string, sellerName: string, month: string, targetValue: number): void {
  const exists = state.goals.some((goal) => goal.sellerUid === sellerUid && goal.month === month);
  setState({
    ...state,
    goals: exists
      ? state.goals.map((goal) =>
          goal.sellerUid === sellerUid && goal.month === month ? { ...goal, targetValue, sellerName } : goal
        )
      : [...state.goals, { sellerUid, sellerName, month, targetValue }],
  });
}

// --- Hook ---

export function useSalesHub(): SalesHubData {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
