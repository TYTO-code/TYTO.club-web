import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { MerchantSaleKind, MerchantSaleStatus } from '../types/merchantSale';

interface CreateSaleInput {
  merchantUid: string;
  merchantName: string;
  kind: MerchantSaleKind;
  clientName: string;
  description?: string;
  amount: number;
  currency?: string;
  status: MerchantSaleStatus;
}

export async function createSale(input: CreateSaleInput): Promise<void> {
  await addDoc(collection(db, 'merchantSales'), {
    ...input,
    currency: input.currency ?? 'BRL',
    createdAt: serverTimestamp(),
  });
}

export async function updateSaleStatus(saleId: string, status: MerchantSaleStatus): Promise<void> {
  await updateDoc(doc(db, 'merchantSales', saleId), {
    status,
    updatedAt: serverTimestamp(),
  });
}
