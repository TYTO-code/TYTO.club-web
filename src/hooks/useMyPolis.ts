import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Polis } from '../types/polis';

/** Resolve a Polis da qual `uid` é Tribuno em exercício, se houver — usado tanto pro botão
 * condicional no Navbar quanto pro Painel do Tribuno (Carta Institucional, Art. V). */
export function useMyPolis(uid?: string | null) {
  const [myPolis, setMyPolis] = useState<Polis | null>(null);
  const [loading, setLoading] = useState<boolean>(!!uid);

  useEffect(() => {
    if (!uid) {
      setMyPolis(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'polis'), where('tribunoUid', '==', uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const first = snapshot.docs[0];
        setMyPolis(first ? ({ id: first.id, ...(first.data() as Omit<Polis, 'id'>) }) : null);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar a Polis do Tribuno:', error);
        setMyPolis(null);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  return { myPolis, loading };
}
