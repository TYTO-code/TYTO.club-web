import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { PolisMediation } from '../types/polisMediation';

function mapSnapshot(snap: { docs: { id: string; data: () => unknown }[] }): PolisMediation[] {
  return snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<PolisMediation, 'id'>),
  }));
}

/** Registros de mediação de uma Polis — visíveis ao Tribuno (Painel do Tribuno). */
export function usePolisMediations(polisId?: string | null) {
  const [mediations, setMediations] = useState<PolisMediation[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setMediations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'polis_mediations'), where('polisId', '==', polisId), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMediations(mapSnapshot(snap));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar mediações da Polis:', error);
        setMediations([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { mediations, loading };
}

/** Mediações contestadas ainda sem decisão do Conselho — fila de decisão no AdminPanel. */
export function usePendingMediationContests() {
  const [mediations, setMediations] = useState<PolisMediation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Firestore não faz `== null` bater com campo ausente, então o filtro de
    // "ainda sem decisão" (`contestDecision` nunca chega a ser escrito antes
    // de decidida) é feito no cliente, não na query.
    const q = query(collection(db, 'polis_mediations'), where('contested', '==', true));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMediations(mapSnapshot(snap).filter((mediation) => !mediation.contestDecision));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar contestações de mediação pendentes:', error);
        setMediations([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { mediations, loading };
}
