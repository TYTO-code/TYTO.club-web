import { db } from './firebase';
import { doc, collection, increment, runTransaction, serverTimestamp } from 'firebase/firestore';

const MONTHLY_FEE = 100;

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

export const applyMonthlyFee = async (
  userId: string,
) => {
  const currentMonth = new Date().toISOString().slice(0, 7);

  const userRef = doc(db, "users", userId);
  const logRef = doc(collection(db, "transactions"));

  return await runTransaction(db, async (transaction) => {
    const userDoc = await transaction.get(userRef);

    if (!userDoc.exists()) {
      throw new Error("User not found.");
    }

    const data = userDoc.data();

    if (data.lastMonthlyFee === currentMonth) {
      return;
    }

    const currentBalance = data.dracmas ?? 0;

    const amountToCharge = Math.min(
      currentBalance,
      MONTHLY_FEE
    );
    
    if (amountToCharge <= 0) {
      transaction.update(userRef, {
        lastMonthlyFee: currentMonth,
      });

      return;
    }

    transaction.update(userRef, {
      dracmas: increment(-amountToCharge),
      lastMonthlyFee: currentMonth,
    });

    transaction.set(logRef, {
      userId,
      fromId: userId,
      toId: "system_guild",
      amount: amountToCharge,
      type: "maintenance_fee",
      timestamp: serverTimestamp(),
      description: "Monthly guild maintenance fee",
    });
  });
};