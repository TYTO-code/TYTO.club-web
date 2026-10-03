import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { PolisBudgetRequest } from '../types/polisBudgetRequest';

function mapSnapshot(snap: { docs: { id: string; data: () => unknown }[] }): PolisBudgetRequest[] {
  return snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<PolisBudgetRequest, 'id'>),
  }));
}

/** Todas as solicitações de orçamento de uma Polis — usado pelo Painel do Tribuno. */
export function usePolisBudgetRequests(polisId?: string | null) {
  const [requests, setRequests] = useState<PolisBudgetRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'polis_budget_requests'),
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
        console.error('Erro ao carregar solicitações de orçamento da Polis:', error);
        setRequests([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { requests, loading };
}

/** Solicitações pendentes de todas as Polis — usado pela fila de aprovação do Conselho no AdminPanel. */
export function usePendingPolisBudgetRequests() {
  const [requests, setRequests] = useState<PolisBudgetRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'polis_budget_requests'), where('status', '==', 'pending_approval'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRequests(mapSnapshot(snap));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações de orçamento pendentes:', error);
        setRequests([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { requests, loading };
}
