import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { MemberRemovalRequest } from '../types/memberRemovalRequest';
import { needsPurge } from '../utils/memberRemoval';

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

/** Remoções aprovadas pelo Conselho cuja exclusão ainda não foi concluída na API (`purgedAt` ausente). */
export function useApprovedUnpurgedRemovals() {
  const [requests, setRequests] = useState<MemberRemovalRequest[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'member_removal_requests'), where('resolution', '==', 'removido'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setRequests(
          snap.docs
            .map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<MemberRemovalRequest, 'id'>) }))
            .filter(needsPurge)
        );
      },
      (error) => {
        console.error('Erro ao carregar remoções aprovadas:', error);
        setRequests([]);
      }
    );
    return () => unsubscribe();
  }, []);

  return requests;
}
