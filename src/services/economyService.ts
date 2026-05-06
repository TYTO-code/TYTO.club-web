import { db } from '../firebase';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';

export const purchaseItem = async (userId: string, itemId: string, price: number) => {
  const userRef = doc(db, 'users', userId);
  const itemRef = doc(db, 'marketplace', itemId);
  const logRef = doc(collection(db, 'transactions'));

  return await runTransaction(db, async (transaction) => {
    const userDoc = await transaction.get(userRef);
    if (userDoc.data()?.dracmas < price) {
      throw new Error("Saldo de Ð insuficiente.");
    }

    transaction.update(userRef, { dracmas: increment(-price) });
    transaction.set(logRef, {
      fromId: userId,
      toId: 'system_marketplace',
      amount: price,
      type: 'purchase',
      timestamp: serverTimestamp(),
      metadata: { itemId }
    });
  });
};
