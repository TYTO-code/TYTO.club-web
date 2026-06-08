import { useEffect, useState } from "react";
import {collection, query, where, onSnapshot} from "firebase/firestore";
import { db } from "../services/firebase";


export function useTransactions(userId?: string) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    const transactionsRef = collection(db, "transactions");

    const sentQuery = query(
      transactionsRef,
      where("fromId", "==", userId)
    );

    const receivedQuery = query(
      transactionsRef,
      where("toId", "==", userId)
    );

    const sentUnsubscribe = onSnapshot(
      sentQuery,
      (snapshot) => {
        const sentData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setTransactions(prev => {
          const received = prev.filter(
            t => t.toId === userId
          );

          return [...received, ...sentData];
        });

        setLoading(false);
      }
    );

    const receivedUnsubscribe = onSnapshot(
      receivedQuery,
      (snapshot) => {
        const receivedData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setTransactions(prev => {
          const sent = prev.filter(
            t => t.fromId === userId
          );

          return [...sent, ...receivedData];
        });

        setLoading(false);
      }
    );

    return () => {
      sentUnsubscribe();
      receivedUnsubscribe();
    };
  }, [userId]);

  return { transactions, loading };
}