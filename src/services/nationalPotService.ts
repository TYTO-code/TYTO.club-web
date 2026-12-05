import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { API_URL } from './api';
import { governancePost } from './governanceApi';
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
 * Emissão (MINT) no Pote Nacional pela TYTO.club-API (`POST /api/national-pots/:cc/mint`): só admin ativo (relido
 * no servidor), com justificativa; o Dracma nasce do sentinela SYSTEM:MINT e o Ledger é gravado na mesma transação.
 * `national_pots` não aceita mais escrita do cliente em `firestore.rules`.
 */
export async function mintToNationalPot(
  countryCode: string,
  amount: number,
  reason: string,
  _authorizedBy?: string
): Promise<void> {
  await governancePost(`/api/national-pots/${encodeURIComponent(countryCode)}/mint`, { amount, reason });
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
