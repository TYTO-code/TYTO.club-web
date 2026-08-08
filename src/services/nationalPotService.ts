import { doc, getDoc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { API_URL } from './api';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { SYSTEM_MINT, potAccountId } from '../types/ledger';
import type { NationalPot } from '../types/nationalPot';

export async function getNationalPot(countryCode: string): Promise<NationalPot> {
  const snap = await getDoc(doc(db, 'national_pots', countryCode));
  return {
    countryCode,
    balance: (snap.data()?.balance as number | undefined) ?? 0,
    reserved: (snap.data()?.reserved as number | undefined) ?? 0,
    updatedAt: snap.data()?.updatedAt,
  };
}

/**
 * MINT aprovado por admin/CMT — hoje, um stand-in para "aprovação do
 * Representante do País no Dominatium" (Art. II), já que o motor de voto do
 * Dominatium ainda não existe (ver docs/CARTA_INSTITUCIONAL.md). Cria
 * Dracmas novos direto no tesouro do país, nunca deduzindo de ninguém —
 * por isso a origem é o sentinela SYSTEM:MINT, não um uid.
 */
export async function mintToNationalPot(
  countryCode: string,
  amount: number,
  reason: string,
  authorizedBy: string
): Promise<void> {
  const potRef = doc(db, 'national_pots', countryCode);

  await runTransaction(db, async (transaction) => {
    const ledgerMeta = await readLedgerMeta(transaction);

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'MINT',
      origin: SYSTEM_MINT,
      destination: potAccountId(countryCode),
      amount,
      reason,
      authorizedBy,
    });

    transaction.set(
      potRef,
      { countryCode, balance: increment(amount), updatedAt: serverTimestamp() },
      { merge: true }
    );
  });
}

export interface CreateNationalMissionInput {
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  polisId?: string;
}

export interface CreateNationalMissionResult {
  missionId: string;
  rewardDracmas: number;
  remainingPotBalance: number;
}

const NATIONAL_POTS_API = `${API_URL}/api/national-pots`;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function authenticatedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const token = await currentUser.getIdToken();

  const response = await fetch(`${NATIONAL_POTS_API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}

/**
 * Gasta do Pote Nacional pra financiar uma missão de escopo nacional. Ao
 * contrário de `createMissionWithRewardPool` (que reserva Dracmas da carteira
 * pessoal de quem cria), aqui a reserva sai do tesouro do país. Este endpoint
 * vive no backend externo (fora deste repositório — ver CLAUDE.md): é ele
 * quem debita o Pote e grava o SPEND/BURN correspondente no Ledger de forma
 * atômica com a criação da missão. Esta função só cobre a parte de front-end,
 * chamando o contrato já definido — mesmo padrão de `missionService.ts`.
 */
export function spendFromNationalPot(
  countryCode: string,
  input: CreateNationalMissionInput
): Promise<CreateNationalMissionResult> {
  return authenticatedRequest<CreateNationalMissionResult>(`/${encodeURIComponent(countryCode)}/missions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
