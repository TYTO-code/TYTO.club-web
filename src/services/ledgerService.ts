import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  type Transaction,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  SYSTEM_BURN,
  SYSTEM_MINT,
  type LedgerEntry,
  type LedgerEntryType,
  type LedgerSourceRef,
  type LedgerSupplySnapshot,
} from '../types/ledger';

/**
 * Teto Monetário (CMT): a soma de tudo que já foi MINTado menos tudo que já
 * foi BURNado nunca pode ultrapassar isto. O pedido original fala em três
 * baldes (Circulação + Reserva + Bloqueado) somando o teto — simplificado
 * aqui para um único contador agregado, porque hoje não existe uma forma real
 * de separar saldo "bloqueado" de "circulante" por conta.
 */
export const MONETARY_CAP = 7_000_000_000;

const LEDGER_META_SUPPLY_REF = doc(db, 'ledger_meta', 'supply');
const LEDGER_META_COUNTER_REF = doc(db, 'ledger_meta', 'counter');

export interface LedgerMetaSnapshot {
  totalIssued: number;
  nextSequence: number;
}

/**
 * Lê o estado atual do Ledger (oferta total emitida + próximo número de
 * sequência) DENTRO de uma transação já em andamento. Precisa ser chamado
 * antes de qualquer `transaction.update/set` no restante da transação — o
 * Firestore exige que todas as leituras aconteçam antes de qualquer escrita.
 */
export async function readLedgerMeta(transaction: Transaction): Promise<LedgerMetaSnapshot> {
  const [supplySnap, counterSnap] = await Promise.all([
    transaction.get(LEDGER_META_SUPPLY_REF),
    transaction.get(LEDGER_META_COUNTER_REF),
  ]);

  return {
    totalIssued: (supplySnap.data()?.totalIssued as number | undefined) ?? 0,
    nextSequence: ((counterSnap.data()?.value as number | undefined) ?? 0) + 1,
  };
}

export interface AppendLedgerEntryParams {
  type: LedgerEntryType;
  origin: string;
  destination: string;
  amount: number;
  reason: string;
  authorizedBy: string;
  refundOf?: string;
  /** Permite ao Extrato do membro montar o "clique para auditar". */
  sourceRef?: LedgerSourceRef;
}

/**
 * Grava uma entrada imutável no Ledger + atualiza os agregados (`ledger_meta`)
 * DENTRO de uma transação já em andamento. Só escreve — o caller precisa ter
 * chamado `readLedgerMeta` antes de qualquer escrita nessa mesma transação.
 *
 * A oferta total só se move quando `origin` é o sentinela SYSTEM:MINT (emissão
 * nova) ou `destination` é SYSTEM:BURN (destruição) — não pelo campo `type`,
 * que é só a classificação semântica exigida pelo schema. Isso é o que garante
 * "nenhum Dracma surge sem MINT e nenhum desaparece sem BURN" mesmo que novos
 * tipos sejam adicionados no futuro.
 */
export function writeLedgerEntry(
  transaction: Transaction,
  meta: LedgerMetaSnapshot,
  params: AppendLedgerEntryParams
): void {
  if (!Number.isFinite(params.amount) || params.amount <= 0) {
    throw new Error('O valor de uma transação do Ledger deve ser maior que zero.');
  }
  if (!params.reason.trim()) {
    throw new Error('Toda transação do Ledger exige uma justificativa econômica.');
  }
  if (!params.authorizedBy.trim()) {
    throw new Error('Toda transação do Ledger exige o responsável pela autorização.');
  }

  const increasesSupply = params.origin === SYSTEM_MINT;
  const decreasesSupply = params.destination === SYSTEM_BURN;
  const delta = increasesSupply ? params.amount : decreasesSupply ? -params.amount : 0;

  if (increasesSupply && meta.totalIssued + delta > MONETARY_CAP) {
    throw new Error(
      `Operação rejeitada: excederia o teto monetário de ${MONETARY_CAP.toLocaleString('pt-BR')} DRC.`
    );
  }

  // `totalIssued` só enxerga o que o próprio Ledger já mintou — a maior parte
  // dos Dracmas em circulação hoje foi criada pelo backend externo (fora da
  // visão do Ledger, ver docs/DRACMAS.md). Um BURN (ex.: penalidade de
  // disputa) pode legitimamente destruir Dracmas que o Ledger nunca viu sendo
  // mintados, então o contador é travado em zero em vez de ir negativo — isso
  // não é um erro, é o retrato normal de uma emissão que aconteceu fora daqui.
  const newTotalIssued = Math.max(0, meta.totalIssued + delta);

  const transactionId = `LDG-${String(meta.nextSequence).padStart(9, '0')}`;

  transaction.set(doc(db, 'ledger', transactionId), {
    transactionId,
    sequence: meta.nextSequence,
    timestamp: serverTimestamp(),
    origin: params.origin,
    destination: params.destination,
    amount: params.amount,
    type: params.type,
    reason: params.reason,
    authorizedBy: params.authorizedBy,
    ...(params.refundOf ? { refundOf: params.refundOf } : {}),
    ...(params.sourceRef ? { sourceRef: params.sourceRef } : {}),
  });

  if (delta !== 0) {
    transaction.set(
      LEDGER_META_SUPPLY_REF,
      { totalIssued: newTotalIssued, cap: MONETARY_CAP, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  transaction.set(LEDGER_META_COUNTER_REF, { value: meta.nextSequence }, { merge: true });
}

export async function getSupplySnapshot(): Promise<LedgerSupplySnapshot> {
  const snap = await getDoc(LEDGER_META_SUPPLY_REF);
  return {
    totalIssued: (snap.data()?.totalIssued as number | undefined) ?? 0,
    cap: MONETARY_CAP,
    updatedAt: snap.data()?.updatedAt,
  };
}

/**
 * Entradas do Ledger desde uma data — usado pelo Dashboard de Visibilidade
 * da CMT (Velocidade da Moeda: soma o volume de uma janela recente). Só
 * cobre o que passa pelo Ledger, mesmo escopo honesto do resto deste
 * arquivo — ver docs/CMT_DASHBOARD.md "Limitações".
 */
export async function getLedgerEntriesSince(cutoff: Date): Promise<LedgerEntry[]> {
  const snap = await getDocs(
    query(collection(db, 'ledger'), where('timestamp', '>=', Timestamp.fromDate(cutoff)))
  );
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) }));
}

/** Todas as entradas BURN (`destination === SYSTEM_BURN`) — o balde "Queimado" da composição da oferta, com detalhamento auditável por entrada. */
export async function getBurnLedgerEntries(): Promise<LedgerEntry[]> {
  const snap = await getDocs(query(collection(db, 'ledger'), where('destination', '==', SYSTEM_BURN)));
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) }));
}

export async function getRecentLedgerEntries(max = 50): Promise<LedgerEntry[]> {
  const snap = await getDocs(
    query(collection(db, 'ledger'), orderBy('sequence', 'desc'), limit(max))
  );
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) }));
}

/**
 * Todas as entradas do Ledger onde o uid aparece como origem OU destino — a
 * base do Extrato Auditável do próprio membro. Duas queries (Firestore não
 * faz OR entre campos diferentes) e mescla por `sequence`, mesmo padrão de
 * `reconstructBalance`.
 */
export async function getMemberLedgerEntries(uid: string): Promise<LedgerEntry[]> {
  const [creditsSnap, debitsSnap] = await Promise.all([
    getDocs(query(collection(db, 'ledger'), where('destination', '==', uid))),
    getDocs(query(collection(db, 'ledger'), where('origin', '==', uid))),
  ]);

  const byId = new Map<string, LedgerEntry>();
  [...creditsSnap.docs, ...debitsSnap.docs].forEach((docSnap) => {
    byId.set(docSnap.id, { id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) });
  });

  return Array.from(byId.values()).sort((a, b) => a.sequence - b.sequence);
}

export interface ReconstructedBalance {
  uid: string;
  credited: number;
  debited: number;
  reconstructedBalance: number;
  entryCount: number;
}

/**
 * Reconstrói o saldo de um uid somando créditos (destination == uid) e
 * subtraindo débitos (origin == uid) desde o início do Ledger. Só cobre o que
 * passa pelo Ledger — hoje, penalidades de disputa e bônus de Dux Vecturium
 * aprovados pela CMT. Missões, mensalidade, doações e Mercado continuam
 * passando pelo backend externo (ver docs/DRACMAS.md) e não entram nesta
 * soma, então o resultado normalmente diverge do saldo real em `users.dracmas`
 * — a diferença é exatamente o quanto se moveu fora do Ledger.
 */
export async function reconstructBalance(uid: string): Promise<ReconstructedBalance> {
  const [creditsSnap, debitsSnap] = await Promise.all([
    getDocs(query(collection(db, 'ledger'), where('destination', '==', uid))),
    getDocs(query(collection(db, 'ledger'), where('origin', '==', uid))),
  ]);

  const credited = creditsSnap.docs.reduce((sum, d) => sum + ((d.data().amount as number | undefined) ?? 0), 0);
  const debited = debitsSnap.docs.reduce((sum, d) => sum + ((d.data().amount as number | undefined) ?? 0), 0);

  return {
    uid,
    credited,
    debited,
    reconstructedBalance: credited - debited,
    entryCount: creditsSnap.size + debitsSnap.size,
  };
}
