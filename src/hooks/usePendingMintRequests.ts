import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { NationalMintRequest } from '../types/nationalMintRequest';

/** Fila de aprovação de Mint Nacional (PENDING_APPROVAL) do país do Representante. */
export function usePendingMintRequests(countryCode?: string) {
  const [requests, setRequests] = useState<NationalMintRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!countryCode) {
      setRequests([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      query(
        collection(db, 'national_mint_requests'),
        where('countryCode', '==', countryCode),
        where('status', '==', 'pending_approval')
      ),
      (snapshot) => {
        setRequests(
          snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalMintRequest, 'id'>) }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações de mint nacional:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [countryCode]);

  return { requests, loading };
}
