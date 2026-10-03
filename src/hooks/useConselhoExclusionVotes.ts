import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ConselhoExclusionVote } from '../types/conselhoExclusionVote';

/** Votações de exclusão de Conselheiro (`CARTA_INSTITUCIONAL.md` Art. IV) em aberto, de todos os países. */
export function useOpenConselhoExclusionVotes() {
  const [votes, setVotes] = useState<ConselhoExclusionVote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'conselho_exclusion_votes'), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setVotes(snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<ConselhoExclusionVote, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar votações de exclusão:', error);
        setVotes([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { votes, loading };
}
