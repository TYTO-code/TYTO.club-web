import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Polis } from '../types/polis';

export function usePolisList() {
  const [polisList, setPolisList] = useState<Polis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'polis'),
      (snapshot) => {
        setPolisList(
          snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...(docSnap.data() as Omit<Polis, 'id'>),
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar Polis:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { polisList, loading };
}
