import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { MemberRemovalRequest } from '../types/memberRemovalRequest';

/** Solicitações de remoção de conta em aberto, de todos os reinos. */
export function useOpenMemberRemovalRequests() {
  const [requests, setRequests] = useState<MemberRemovalRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'member_removal_requests'), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRequests(snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<MemberRemovalRequest, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações de remoção de conta:', error);
        setRequests([]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  return { requests, loading };
}
