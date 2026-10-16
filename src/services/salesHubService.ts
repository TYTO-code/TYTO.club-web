import { API_URL } from './api';
import { auth } from './firebase';
import type {
  SalesGoal,
  SalesInteraction,
  SalesLead,
  SalesMaterial,
  SalesObjection,
  SalesProduct,
  SalesProposal,
  ProposalStatus,
  ProposalItem,
} from '../types/salesHub';

const SALES_HUB_API = `${API_URL}/api/sales-hub`;

async function getAuthHeaders(): Promise<HeadersInit> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Usuário não autenticado.');
  }
  const token = await currentUser.getIdToken();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text) {
    if (!response.ok) throw new Error(`Erro na requisição (${response.status}).`);
    return {} as T;
  }
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Resposta inválida da API (${response.status}).`);
  }
  const envelope = body as { message?: string; data?: T } | null;
  if (!response.ok) {
    throw new Error(envelope?.message || `Erro na requisição (${response.status}).`);
  }
  return (envelope?.data ?? envelope) as T;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${SALES_HUB_API}${path}`, {
    ...init,
    headers: await getAuthHeaders(),
  });
  return parseResponse<T>(response);
}

// -- Leads --------------------------------------------------------------------------------------

/**
 * `ownerUid`/`ownerName` são aceitos por compatibilidade com a tela (que deixa o admin escolher o
 * responsável antes de criar), mas a API sempre os substitui pelo uid/nome autenticado — ver
 * `SalesHubService.createLead` em TYTO.club-API.
 */
export type NewLeadInput = Omit<
  SalesLead,
  'id' | 'createdAt' | 'updatedAt' | 'stage' | 'status' | 'isClient' | 'lastInteractionAt'
> & { stage?: SalesLead['stage'] };

export const listLeads = () => request<SalesLead[]>('/leads');
export const createLead = (input: NewLeadInput) => request<SalesLead>('/leads', { method: 'POST', body: JSON.stringify(input) });
export const updateLead = (id: string, patch: Partial<SalesLead>) => request<void>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
export const deleteLead = (id: string) => request<void>(`/leads/${id}`, { method: 'DELETE' });

// -- Interactions ---------------------------------------------------------------------------------

/** `createdBy` é sempre o nome do autor autenticado, forçado pela API — não envie. */
export type NewInteractionInput = Omit<SalesInteraction, 'id' | 'createdBy'>;

export const listInteractions = () => request<SalesInteraction[]>('/interactions');
export const createInteraction = (input: NewInteractionInput) => request<SalesInteraction>('/interactions', { method: 'POST', body: JSON.stringify(input) });
export const toggleInteractionDone = (id: string) => request<void>(`/interactions/${id}/toggle`, { method: 'PATCH' });

// -- Products (catálogo) --------------------------------------------------------------------------

export type NewProductInput = Omit<SalesProduct, 'id'>;

export const listProducts = () => request<SalesProduct[]>('/products');
export const createProduct = (input: NewProductInput) => request<SalesProduct>('/products', { method: 'POST', body: JSON.stringify(input) });
export const updateProduct = (id: string, patch: Partial<SalesProduct>) => request<void>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });

// -- Proposals --------------------------------------------------------------------------------------

/** `sellerUid`/`sellerName`, se enviados, são ignorados: a API sempre usa o vendedor autenticado. */
export interface NewProposalInput {
  leadId: string;
  clientName: string;
  companyName: string;
  sellerUid?: string;
  sellerName?: string;
  items: Omit<ProposalItem, 'id'>[];
  extraDiscountPercent: number;
  term: string;
  paymentConditions: string;
  notes: string;
  validUntil: string;
}

export const listProposals = () => request<SalesProposal[]>('/proposals');
export const createProposal = (input: NewProposalInput) => request<SalesProposal>('/proposals', { method: 'POST', body: JSON.stringify(input) });
export const setProposalStatus = (id: string, status: ProposalStatus) => request<void>(`/proposals/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const duplicateProposal = (id: string) => request<SalesProposal>(`/proposals/${id}/duplicate`, { method: 'POST' });
export const deleteProposal = (id: string) => request<void>(`/proposals/${id}`, { method: 'DELETE' });

// -- Materials --------------------------------------------------------------------------------------

export const listMaterials = () => request<SalesMaterial[]>('/materials');
export const incrementMaterialUsage = (id: string) => request<void>(`/materials/${id}/increment-usage`, { method: 'PATCH' });

// -- Objections -------------------------------------------------------------------------------------

export const listObjections = () => request<SalesObjection[]>('/objections');

// -- Goals ------------------------------------------------------------------------------------------

export const listGoals = () => request<SalesGoal[]>('/goals');
export const upsertGoal = (sellerUid: string, sellerName: string, month: string, targetValue: number) =>
  request<void>('/goals', { method: 'PUT', body: JSON.stringify({ sellerUid, sellerName, month, targetValue }) });

// -- Sellers ----------------------------------------------------------------------------------------

export interface SalesSeller {
  uid: string;
  name: string;
}

export const listSellers = () => request<SalesSeller[]>('/sellers');
