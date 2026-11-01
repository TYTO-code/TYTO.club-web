import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectClosureVote } from '../types/projectClosureVote';

/** Votações de encerramento de Projeto (`docs/EMPRESAS.md` Art. 11º §1º-b) em aberto, de todos os reinos. */
export function useOpenProjectClosureVotes() {
  const [votes, setVotes] = useState<ProjectClosureVote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'project_closure_votes'), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setVotes(snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<ProjectClosureVote, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar votações de encerramento de Projeto:', error);
        setVotes([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { votes, loading };
}
