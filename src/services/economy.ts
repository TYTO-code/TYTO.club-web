import { db } from '../firebaseConfig';
import { doc, runTransaction } from "firebase/firestore";

export const transferDrachmas = async (fromId: string, toId: string, amount: number) => {
  try {
    await runTransaction(db, async (transaction) => {
      const fromRef = doc(db, "users", fromId);
      const toRef = doc(db, "users", toId);
      
      const fromSnap = await transaction.get(fromRef);
      if (fromSnap.data()?.drachmas < amount) throw "Saldo insuficiente!";

      transaction.update(fromRef, { drachmas: fromSnap.data()?.drachmas - amount });
      transaction.update(toRef, { drachmas: (await transaction.get(toRef)).data()?.drachmas + amount });
    });
  } catch (e) {
    console.error("Transaction failed: ", e);
  }
};
