import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { NationalPot } from '../types/nationalPot';

export function useNationalPots() {
  const [pots, setPots] = useState<NationalPot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'national_pots'),
      (snapshot) => {
        setPots(
          snapshot.docs.map((docSnap) => ({
            countryCode: docSnap.id,
            balance: (docSnap.data().balance as number | undefined) ?? 0,
            reserved: (docSnap.data().reserved as number | undefined) ?? 0,
            updatedAt: docSnap.data().updatedAt,
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar Potes Nacionais:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { pots, loading };
}
