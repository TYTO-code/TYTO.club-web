import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { PolisMission } from '../types/polisMission';

/** Missões e eventos locais de uma Polis, pagos pelo orçamento (Art. 3º). */
export function usePolisMissions(polisId?: string | null) {
  const [missions, setMissions] = useState<PolisMission[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setMissions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'polis_missions'), where('polisId', '==', polisId), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMissions(snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<PolisMission, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar missões locais da Polis:', error);
        setMissions([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { missions, loading };
}
