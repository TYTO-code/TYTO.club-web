import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

/** Conselheiros sentados por país — alimenta a comparação com assentos calculados (Art. III). */
export function useConselheiroCountsByCountry() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'users'), where('conselheiro', '==', true)),
      (snapshot) => {
        const nextCounts: Record<string, number> = {};
        snapshot.docs.forEach((docSnap) => {
          const countryCode = docSnap.data()?.countryCode;
          if (countryCode) nextCounts[countryCode] = (nextCounts[countryCode] ?? 0) + 1;
        });
        setCounts(nextCounts);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao contar Conselheiros por país:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { counts, loading };
}
