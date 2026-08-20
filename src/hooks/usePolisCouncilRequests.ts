import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { PolisCouncilRequest } from '../types/polisCouncilRequest';

function mapSnapshot(snap: { docs: { id: string; data: () => unknown }[] }): PolisCouncilRequest[] {
  return snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<PolisCouncilRequest, 'id'>),
  }));
}

/** Solicitações ao Conselho Régio de uma Polis — usado pelo Painel do Tribuno. */
export function usePolisCouncilRequests(polisId?: string | null) {
  const [requests, setRequests] = useState<PolisCouncilRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'polis_council_requests'),
      where('polisId', '==', polisId),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRequests(mapSnapshot(snap));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações ao Conselho:', error);
        setRequests([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { requests, loading };
}

/** Todas as solicitações pendentes de todas as Polis — fila de decisão do Conselho no AdminPanel. */
export function usePendingPolisCouncilRequests() {
  const [requests, setRequests] = useState<PolisCouncilRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'polis_council_requests'), where('status', '==', 'pending_approval'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRequests(mapSnapshot(snap));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações pendentes ao Conselho:', error);
        setRequests([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { requests, loading };
}
