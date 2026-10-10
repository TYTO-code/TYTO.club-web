import { formatDracmas } from '../utils/dracmas';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId } from '../types/ledger';
import { spendFromNationalPot } from './nationalPotService';
import type { NationalMintRequest } from '../types/nationalMintRequest';

async function findDominatiumUid(countryCode: string): Promise<string[]> {
  const snap = await getDocs(
    query(collection(db, 'users'), where('dominatium', '==', true), where('countryCode', '==', countryCode))
  );
  return snap.docs.map((d) => d.id);
}

interface ProposeInput {
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  missionTitle: string;
  missionDescription: string;
  category: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  justification: string;
}

/**
 * Conselheiro propõe uma missão nacional financiada pelo Pote. O recurso é
 * pré-alocado imediatamente (soma em `national_pots/{cc}.reserved`, travando
 * a mesma verba pra não ser prometida duas vezes em propostas concorrentes) —
 * a emissão de fato (o "Mint") só acontece se o Representante aprovar.
 */
export async function proposeNationalMintRequest(input: ProposeInput): Promise<string> {
  if (!Number.isInteger(input.rewardDracmas) || input.rewardDracmas <= 0) {
    throw new Error('A recompensa em Dracmas deve ser um valor inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Toda solicitação de mint nacional exige justificativa econômica.');
  }

  const potRef = doc(db, 'national_pots', input.countryCode);
  const requestRef = doc(collection(db, 'national_mint_requests'));

  await runTransaction(db, async (transaction) => {
    const potSnap = await transaction.get(potRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;

    if (balance - reserved < input.rewardDracmas) {
      throw new Error(
        `Saldo disponível insuficiente no Pote Nacional (disponível: ${formatDracmas(balance - reserved)}).`
      );
    }

    transaction.set(
      potRef,
      { countryCode: input.countryCode, reserved: increment(input.rewardDracmas) },
      { merge: true }
    );

    transaction.set(requestRef, {
      countryCode: input.countryCode,
      proposedByUid: input.proposedByUid,
      proposedByName: input.proposedByName,
      missionTitle: input.missionTitle,
      missionDescription: input.missionDescription,
      category: input.category,
      minTier: input.minTier,
      rewardXp: input.rewardXp,
      rewardDracmas: input.rewardDracmas,
      justification: input.justification,
      status: 'pending_approval',
      createdAt: serverTimestamp(),
    });
  });

  const representativeUids = await findDominatiumUid(input.countryCode);
  if (representativeUids.length > 0) {
    await createNotificationsForUsers(representativeUids, {
      title: 'Solicitação de Mint Nacional pendente',
      message: `${input.proposedByName} propôs a missão "${input.missionTitle}" (${input.rewardDracmas} Ð do Pote). Sua aprovação é necessária.`,
      type: 'alert',
    });
  }

  return requestRef.id;
}

interface ProposeMarketplacePurchaseInput {
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  listingId: string;
  listingName: string;
  listingDescription: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  justification: string;
}

/**
 * Conselheiro propõe pagar uma compra do Marketplace com o Pote Nacional em
 * vez da carteira pessoal — mesmo mecanismo de reserva de
 * `proposeNationalMintRequest`, reaproveitando o mesmo schema
 * (`missionTitle`/`missionDescription` viram o nome/descrição do item), só
 * marcado com `kind: 'marketplace_purchase'` pra `approveNationalMintRequest`
 * saber que o destino do Ledger é o vendedor, não uma missão nova.
 */
export async function proposeNationalMarketplacePurchase(input: ProposeMarketplacePurchaseInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('O valor da compra deve ser um valor inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Toda solicitação de compra via Pote Nacional exige justificativa econômica.');
  }

  const potRef = doc(db, 'national_pots', input.countryCode);
  const requestRef = doc(collection(db, 'national_mint_requests'));

  await runTransaction(db, async (transaction) => {
    const potSnap = await transaction.get(potRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;

    if (balance - reserved < input.amount) {
      throw new Error(
        `Saldo disponível insuficiente no Pote Nacional (disponível: ${formatDracmas(balance - reserved)}).`
      );
    }

    transaction.set(
      potRef,
      { countryCode: input.countryCode, reserved: increment(input.amount) },
      { merge: true }
    );

    transaction.set(requestRef, {
      kind: 'marketplace_purchase',
      countryCode: input.countryCode,
      proposedByUid: input.proposedByUid,
      proposedByName: input.proposedByName,
      missionTitle: input.listingName,
      missionDescription: input.listingDescription,
      category: 'Marketplace',
      minTier: 'Neófito',
      rewardXp: 0,
      rewardDracmas: input.amount,
      justification: input.justification,
      listingId: input.listingId,
      sellerId: input.sellerId,
      sellerName: input.sellerName,
      status: 'pending_approval',
      createdAt: serverTimestamp(),
    });
  });

  const representativeUids = await findDominatiumUid(input.countryCode);
  if (representativeUids.length > 0) {
    await createNotificationsForUsers(representativeUids, {
      title: 'Solicitação de compra via Pote Nacional pendente',
      message: `${input.proposedByName} propôs comprar "${input.listingName}" (${input.amount} Ð do Pote) de ${input.sellerName}. Sua aprovação é necessária.`,
      type: 'alert',
    });
  }

  return requestRef.id;
}

interface DecisionResult {
  request: NationalMintRequest;
}

/**
 * Aprova a solicitação — o "Mint Nacional" propriamente dito: registra a
 * autoridade do Representante no Ledger (TRANSFER do Pote, não MINT — o
 * Dracma já existia desde que entrou no Pote; o que muda de mãos agora é a
 * custódia institucional) e credita o valor de volta como saída real do
 * Pote. Ramifica por `kind`:
 * - `'mission'` (padrão): destino do Ledger é o sentinela `MISSION:{id}`;
 *   best-effort tenta criar a missão de fato no backend externo
 *   (`spendFromNationalPot`) — se isso falhar, a aprovação já registrada no
 *   Ledger permanece válida (a emissão foi autorizada; a criação técnica da
 *   missão pode ser reprocessada depois).
 * - `'marketplace_purchase'`: destino do Ledger é o uid real do vendedor, e
 *   `users/{sellerId}.dracmas` é creditado na MESMA transação — mesmo padrão
 *   já usado por `disputeService.ts`/`duxMentoriaService.ts` pra
 *   penalidade/bônus sob autoridade de admin. Não depende de nenhum
 *   endpoint de backend.
 */
export async function approveNationalMintRequest(requestId: string, representativeUid: string): Promise<DecisionResult> {
  const requestRef = doc(db, 'national_mint_requests', requestId);

  const result = await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Solicitação não encontrada.');

    const request = { id: requestSnap.id, ...(requestSnap.data() as Omit<NationalMintRequest, 'id'>) };
    if (request.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }
    const kind = request.kind ?? 'mission';
    const isMarketplacePurchase = kind === 'marketplace_purchase' && Boolean(request.sellerId);

    const countryPotRef = doc(db, 'national_pots', request.countryCode);
    const potSnap = await transaction.get(countryPotRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance < request.rewardDracmas) {
      throw new Error('Anomalia: saldo do Pote menor que o valor reservado desta solicitação.');
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'TRANSFER',
      origin: potAccountId(request.countryCode),
      destination: isMarketplacePurchase ? (request.sellerId as string) : `MISSION:${requestId}`,
      amount: request.rewardDracmas,
      reason: request.justification,
      authorizedBy: representativeUid,
      sourceRef: { type: isMarketplacePurchase ? 'marketplace' : 'mission', id: requestId },
    });

    if (isMarketplacePurchase) {
      transaction.update(doc(db, 'users', request.sellerId as string), {
        dracmas: increment(request.rewardDracmas),
      });
    }

    transaction.set(
      countryPotRef,
      { balance: increment(-request.rewardDracmas), reserved: increment(-request.rewardDracmas) },
      { merge: true }
    );

    const ledgerSequence = ledgerMeta.nextSequence;
    transaction.update(requestRef, {
      status: 'approved',
      decidedByUid: representativeUid,
      decidedAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerSequence).padStart(9, '0')}`,
    });

    return { request: { ...request, kind } };
  });

  const isMarketplacePurchase = result.request.kind === 'marketplace_purchase';

  if (!isMarketplacePurchase) {
    try {
      const missionResult = await spendFromNationalPot(result.request.countryCode, {
        title: result.request.missionTitle,
        description: result.request.missionDescription,
        category: result.request.category,
        minTier: result.request.minTier,
        rewardXp: result.request.rewardXp,
        rewardDracmas: result.request.rewardDracmas,
      });
      await runTransaction(db, async (transaction) => {
        transaction.update(requestRef, { missionId: missionResult.missionId });
      });
    } catch (missionCreationError) {
      console.error(
        'Aprovação registrada no Ledger, mas a criação da missão no backend falhou:',
        missionCreationError
      );
    }
  }

  await createNotificationsForUsers([result.request.proposedByUid], {
    title: isMarketplacePurchase ? 'Compra no Marketplace aprovada' : 'Mint Nacional aprovado',
    message: isMarketplacePurchase
      ? `Sua compra de "${result.request.missionTitle}" foi aprovada pelo Representante do Dominatium.`
      : `Sua missão "${result.request.missionTitle}" foi aprovada pelo Representante do Dominatium.`,
    type: 'success',
  });

  if (isMarketplacePurchase && result.request.sellerId) {
    await createNotificationsForUsers([result.request.sellerId], {
      title: 'Pagamento recebido via Pote Nacional',
      message: `Você recebeu ${formatDracmas(result.request.rewardDracmas)} do Pote Nacional de ${result.request.countryCode} por "${result.request.missionTitle}".`,
      type: 'success',
    });
  }

  const otherRepresentatives = (await getDocs(query(collection(db, 'users'), where('dominatium', '==', true))))
    .docs.map((d) => d.id)
    .filter((uid) => uid !== representativeUid);

  if (otherRepresentatives.length > 0) {
    await createNotificationsForUsers(otherRepresentatives, {
      title: 'Nova Emissão Global',
      message: `${result.request.countryCode} emitiu ${result.request.rewardDracmas} Ð do Pote Nacional — "${result.request.missionTitle}".`,
      type: 'info',
    });
  }

  return result;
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
  representativeUid: string,
  vetoReason: string
): Promise<DecisionResult> {
  if (!vetoReason.trim()) {
    throw new Error('Todo veto exige justificativa.');
  }

  const requestRef = doc(db, 'national_mint_requests', requestId);

  const result = await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Solicitação não encontrada.');

    const request = { id: requestSnap.id, ...(requestSnap.data() as Omit<NationalMintRequest, 'id'>) };
    if (request.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    const potRef = doc(db, 'national_pots', request.countryCode);
    transaction.set(potRef, { reserved: increment(-request.rewardDracmas) }, { merge: true });

    transaction.update(requestRef, {
      status: 'vetoed',
      decidedByUid: representativeUid,
      decidedAt: serverTimestamp(),
      vetoReason,
    });

    return { request };
  });

  await createNotificationsForUsers([result.request.proposedByUid], {
    title: 'Mint Nacional vetado',
    message: `Sua missão "${result.request.missionTitle}" foi vetada pelo Representante: "${vetoReason}"`,
    type: 'alert',
  });

  return result;
}
