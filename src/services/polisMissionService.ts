import { formatDracmas } from '../utils/dracmas';
import { collection, doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { API_URL } from './api';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { polisAccountId } from '../types/ledger';

interface CreatePolisMissionInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  tribunoUid: string;
  tribunoName: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  isEngagementActivity: boolean;
}

const POLIS_POTS_API = `${API_URL}/api/polis-pots`;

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

  const response = await fetch(`${POLIS_POTS_API}${path}`, {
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

interface SpendFromPolisPotResult {
  missionId: string;
}

/**
 * Cria a missão de fato — vive no backend externo (fora deste repositório, ver
 * CLAUDE.md), mesmo padrão de `spendFromNationalPot` em `nationalPotService.ts`.
 * Chamada best-effort a partir de `createPolisMission`: se falhar (backend
 * ausente em dev), o débito do orçamento já registrado no Ledger continua
 * válido — só a missão jogável em si não aparece na página Missões até
 * alguém reprocessar.
 */
function spendFromPolisPot(
  polisId: string,
  input: Omit<CreatePolisMissionInput, 'polisId' | 'polisName' | 'countryCode' | 'tribunoUid' | 'tribunoName' | 'isEngagementActivity'>
): Promise<SpendFromPolisPotResult> {
  return authenticatedRequest<SpendFromPolisPotResult>(`/${encodeURIComponent(polisId)}/missions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/**
 * Cria uma missão/evento local pago pelo orçamento da Polis — poder
 * exclusivo do Tribuno, sem aprovação do Conselho (Art. 3º §1º-§2º). Nunca
 * pode exceder o saldo disponível (Art. 3º §3º).
 */
export async function createPolisMission(input: CreatePolisMissionInput): Promise<string> {
  if (!Number.isInteger(input.rewardDracmas) || input.rewardDracmas <= 0) {
    throw new Error('A recompensa em Dracmas deve ser um inteiro maior que zero.');
  }
  if (!input.title.trim() || !input.description.trim()) {
    throw new Error('Título e descrição são obrigatórios.');
  }

  const polisPotRef = doc(db, 'polis_pots', input.polisId);
  const recordRef = doc(collection(db, 'polis_missions'));

  await runTransaction(db, async (transaction) => {
    const potSnap = await transaction.get(polisPotRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance - reserved < input.rewardDracmas) {
      throw new Error(
        `Saldo disponível insuficiente no orçamento da Polis (disponível: ${formatDracmas(balance - reserved)}).`
      );
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'TRANSFER',
      origin: polisAccountId(input.polisId),
      destination: `MISSION:${recordRef.id}`,
      amount: input.rewardDracmas,
      reason: input.title,
      authorizedBy: input.tribunoUid,
      sourceRef: { type: 'mission', id: recordRef.id },
    });

    transaction.set(polisPotRef, { balance: increment(-input.rewardDracmas) }, { merge: true });

    transaction.set(recordRef, {
      polisId: input.polisId,
      polisName: input.polisName,
      countryCode: input.countryCode,
      tribunoUid: input.tribunoUid,
      tribunoName: input.tribunoName,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      ...(input.subcategory ? { subcategory: input.subcategory } : {}),
      minTier: input.minTier,
      rewardXp: input.rewardXp,
      rewardDracmas: input.rewardDracmas,
      isEngagementActivity: input.isEngagementActivity,
      createdAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerMeta.nextSequence).padStart(9, '0')}`,
    });
  });

  try {
    const result = await spendFromPolisPot(input.polisId, {
      title: input.title,
      description: input.description,
      category: input.category,
      subcategory: input.subcategory,
      minTier: input.minTier,
      rewardXp: input.rewardXp,
      rewardDracmas: input.rewardDracmas,
    });
    await runTransaction(db, async (transaction) => {
      transaction.update(recordRef, { missionId: result.missionId });
    });
  } catch (missionCreationError) {
    console.error('Débito registrado no Ledger, mas a criação da missão no backend falhou:', missionCreationError);
  }

  return recordRef.id;
}
