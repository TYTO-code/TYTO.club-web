import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectLeaderChange } from '../types/projectLeaderChange';

/** Votações de substituição de líder técnico em aberto, de um reino (`project_leader_changes`). */
export function useOpenProjectLeaderChanges(realm: string) {
  const [changes, setChanges] = useState<ProjectLeaderChange[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'project_leader_changes'), where('realm', '==', realm), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setChanges(snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<ProjectLeaderChange, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar votações de substituição de líder:', error);
        setChanges([]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [realm]);

  return { changes, loading };
}
