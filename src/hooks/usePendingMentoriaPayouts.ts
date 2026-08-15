import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { DuxMentoria } from '../types/duxMentoria';

/** Fila de bônus de Dux Vecturium aguardando aprovação da CMT/admin (Art. VI). */
export function usePendingMentoriaPayouts() {
  const [pending, setPending] = useState<DuxMentoria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'dux_mentorias'), where('status', '==', 'concluida_pendente_pagamento')),
      (snapshot) => {
        setPending(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<DuxMentoria, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar mentorias aguardando pagamento:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { pending, loading };
}
