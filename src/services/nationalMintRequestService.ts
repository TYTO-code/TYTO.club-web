import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import type { NationalMintRequest } from '../types/nationalMintRequest';

/*
 * Emissão do Pote Nacional pela TYTO.club-API (`/api/national-mint`): o Conselheiro propõe e reserva a
 * verba, o Rex do reino aprova (o Dracma sai do Pote pelo Ledger e a missão nasce na mesma transação) ou
 * veta. Cargo, país e saldo vêm do servidor — o que sobra aqui é pedir e mostrar. `firestore.rules` não
 * aceita mais escrita do cliente em `national_mint_requests`.
 */

interface ProposeInput {
  missionTitle: string;
  missionDescription: string;
  category: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  justification: string;
  /** Ignorados: a API usa o reino do Conselheiro autenticado. Mantidos para não quebrar quem chama. */
  countryCode?: string;
  proposedByUid?: string;
  proposedByName?: string;
}

/** Conselheiro propõe uma missão nacional paga pelo Pote do próprio reino; a verba fica reservada. */
export async function proposeNationalMintRequest(input: ProposeInput): Promise<string> {
  if (!Number.isInteger(input.rewardDracmas) || input.rewardDracmas <= 0) {
    throw new Error('A recompensa em Dracmas deve ser um valor inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Toda solicitação de mint nacional exige justificativa econômica.');
  }
  const { id } = await governancePost<{ id: string }>('/api/national-mint', {
    missionTitle: input.missionTitle,
    missionDescription: input.missionDescription,
    category: input.category,
    minTier: input.minTier,
    rewardXp: input.rewardXp,
    rewardDracmas: input.rewardDracmas,
    justification: input.justification,
  });
  return id;
}

interface ProposeMarketplacePurchaseInput {
  listingId: string;
  justification: string;
  /** Ignorados: valor, vendedor e reino vêm do anúncio e do Conselheiro autenticado, no servidor. */
  countryCode?: string;
  proposedByUid?: string;
  proposedByName?: string;
  listingName?: string;
  listingDescription?: string;
  sellerId?: string;
  sellerName?: string;
  amount?: number;
}

/** Conselheiro propõe pagar um anúncio do Marketplace com o Pote do próprio reino (o Rex decide). */
export async function proposeNationalMarketplacePurchase(input: ProposeMarketplacePurchaseInput): Promise<string> {
  if (!input.justification.trim()) {
    throw new Error('Toda solicitação de compra via Pote Nacional exige justificativa econômica.');
  }
  const { id } = await governancePost<{ id: string }>('/api/national-mint/marketplace', {
    listingId: input.listingId,
    justification: input.justification,
  });
  return id;
}

interface DecisionResult {
  request: NationalMintRequest;
}

async function readRequest(requestId: string): Promise<NationalMintRequest> {
  const snap = await getDoc(doc(db, 'national_mint_requests', requestId));
  return { id: snap.id, ...(snap.data() as Omit<NationalMintRequest, 'id'>) };
}

/** Rex do reino aprova: o Mint Nacional acontece no servidor (Ledger + missão). */
export async function approveNationalMintRequest(requestId: string, _representativeUid?: string): Promise<DecisionResult> {
  await governancePost<{ missionId: string }>(`/api/national-mint/${encodeURIComponent(requestId)}/approve`);
  return { request: await readRequest(requestId) };
}

/**
 * Todas as solicitações já aprovadas — usado pelo Dashboard de Visibilidade
 * da CMT (ritmo de emissão recente e total investido via Pote Nacional).
 * Volume baixo esperado (uma aprovação por missão nacional), então uma
 * leitura pontual sem paginação é suficiente, mesmo padrão de
 * `reconstructBalance` em `ledgerService.ts`.
 */
export async function getApprovedNationalMintRequests(): Promise<NationalMintRequest[]> {
  const snap = await getDocs(query(collection(db, 'national_mint_requests'), where('status', '==', 'approved')));
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalMintRequest, 'id'>) }));
}

export async function vetoNationalMintRequest(
  requestId: string,
  _representativeUid: string | undefined,
  vetoReason: string
): Promise<DecisionResult> {
  if (!vetoReason.trim()) {
    throw new Error('Todo veto exige justificativa.');
  }
  await governancePost<{ vetoed: boolean }>(`/api/national-mint/${encodeURIComponent(requestId)}/veto`, {
    reason: vetoReason.trim(),
  });
  return { request: await readRequest(requestId) };
}
