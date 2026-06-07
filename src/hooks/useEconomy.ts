import { useState, useEffect } from 'react';
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../services/firebase";

export const useEconomy = (userId: string) => {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'users', userId), (doc) => {
      setBalance(doc.data()?.dracmas || 0);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userId]);

  return { balance, loading };
};
