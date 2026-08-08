import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Dispute } from '../types/dispute';

export function useMyDisputes(councilorUid?: string | null) {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!councilorUid) {
      setDisputes([]);
      setLoading(false);
      return;
    }

    const disputesQuery = query(
      collection(db, 'disputes'),
      where('status', '==', 'pending'),
      where('notifiedCouncilorUids', 'array-contains', councilorUid)
    );

    const unsubscribe = onSnapshot(
      disputesQuery,
      (snapshot) => {
        setDisputes(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...(item.data() as Omit<Dispute, 'id'>),
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar disputas pendentes:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [councilorUid]);

  return { disputes, loading };
}
