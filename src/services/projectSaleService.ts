import {
  collection,
  doc,
  getDoc,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { SYSTEM_MINT } from '../types/ledger';
import type { ProjectSale } from '../types/projectSale';

interface RegisterSaleInput {
  projectId: string;
  projectTitle: string;
  sellerUid: string;
  sellerName: string;
  clientName: string;
  description?: string;
  amount: number;
  rewardDracmas: number;
}

/**
 * Auto-declarado por um vendedor já aprovado (`members.{uid}=='seller'`) do
 * projeto. O valor em Dracmas é proposto pelo próprio vendedor (mesmo padrão
 * de `proposeProjectLoan`) — só é creditado de fato quando o líder do
 * projeto (ou admin) aprova via `approveSale`.
 */
export async function registerSale(input: RegisterSaleInput): Promise<string> {
  if (!input.clientName.trim()) {
    throw new Error('Informe o nome do cliente.');
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('Informe um valor de venda válido.');
  }
  if (!Number.isInteger(input.rewardDracmas) || input.rewardDracmas <= 0) {
    throw new Error('Informe uma quantidade de Dracmas válida (inteiro maior que zero).');
  }

  const projectSnap = await getDoc(doc(db, 'project_stats', input.projectId));
  if (!projectSnap.exists()) throw new Error('Projeto não encontrado.');

  const members = (projectSnap.data()?.members as Record<string, string> | undefined) ?? {};
  if (members[input.sellerUid] !== 'seller') {
    throw new Error('Você precisa ser um vendedor aprovado deste projeto para registrar vendas.');
  }

  const saleRef = doc(collection(db, 'project_sales'));
  await setDoc(saleRef, {
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    sellerUid: input.sellerUid,
    sellerName: input.sellerName,
    clientName: input.clientName.trim(),
    description: input.description?.trim() || '',
    amount: input.amount,
    currency: 'BRL',
    rewardDracmas: input.rewardDracmas,
    status: 'pending_approval',
    createdAt: serverTimestamp(),
  });

  const leaderUids = Object.entries(members)
    .filter(([, role]) => role === 'leader')
    .map(([uid]) => uid);

  if (leaderUids.length > 0) {
    await createNotificationsForUsers(leaderUids, {
      title: 'Nova venda para aprovar',
      message: `${input.sellerName} registrou uma venda de ${input.amount.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      })} em "${input.projectTitle}" (+${input.rewardDracmas} Ð solicitados).`,
      type: 'info',
    });
  }

  return saleRef.id;
}

export interface ApprovedSaleResult {
  sellerUid: string;
  projectTitle: string;
  rewardDracmas: number;
}

/**
 * Credita `rewardDracmas` ao vendedor e grava a entrada REWARD no Ledger, na
 * mesma transação — mesmo padrão de `approveMentoriaPayout`/`approveLoan`.
 * `approverUid` precisa ser admin: a regra de `users` só permite alterar
 * `dracmas` de outra pessoa com `isAdmin()`, então mesmo o líder do projeto
 * (que já decide o vínculo de vendedor) não consegue aprovar uma venda —
 * só o vínculo, que não toca em dracmas.
 */
export async function approveSale(saleId: string, approverUid: string): Promise<ApprovedSaleResult> {
  const saleRef = doc(db, 'project_sales', saleId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(saleRef);
    if (!snap.exists()) throw new Error('Venda não encontrada.');

    const sale = { id: snap.id, ...(snap.data() as Omit<ProjectSale, 'id'>) };
    if (sale.status !== 'pending_approval') {
      throw new Error('Esta venda já foi decidida.');
    }

    const ledgerMeta = await readLedgerMeta(transaction);

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'REWARD',
      origin: SYSTEM_MINT,
      destination: sale.sellerUid,
      amount: sale.rewardDracmas,
      reason: `Venda aprovada — "${sale.projectTitle}" (cliente: ${sale.clientName})`,
      authorizedBy: approverUid,
      sourceRef: { type: 'project_sale', id: saleId },
    });

    transaction.update(doc(db, 'users', sale.sellerUid), { dracmas: increment(sale.rewardDracmas) });

    const ledgerSequence = ledgerMeta.nextSequence;
    transaction.update(saleRef, {
      status: 'approved',
      decidedByUid: approverUid,
      decidedAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerSequence).padStart(9, '0')}`,
    });

    return { sellerUid: sale.sellerUid, projectTitle: sale.projectTitle, rewardDracmas: sale.rewardDracmas };
  });

  await createNotificationsForUsers([result.sellerUid], {
    title: 'Venda aprovada',
    message: `Sua venda em "${result.projectTitle}" foi aprovada. +${result.rewardDracmas} Ð creditados.`,
    type: 'success',
  });

  return result;
}

export async function rejectSale(saleId: string, approverUid: string, reason?: string): Promise<void> {
  const saleRef = doc(db, 'project_sales', saleId);
  const snap = await getDoc(saleRef);
  if (!snap.exists()) throw new Error('Venda não encontrada.');

  const sale = snap.data() as ProjectSale;
  if (sale.status !== 'pending_approval') {
    throw new Error('Esta venda já foi decidida.');
  }

  await updateDoc(saleRef, {
    status: 'rejected',
    decidedByUid: approverUid,
    decidedAt: serverTimestamp(),
    rejectionReason: reason?.trim() || '',
  });

  await createNotificationsForUsers([sale.sellerUid], {
    title: 'Venda recusada',
    message: `Sua venda em "${sale.projectTitle}" foi recusada${reason ? `: ${reason}` : '.'}`,
    type: 'alert',
  });
}
