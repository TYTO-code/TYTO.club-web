import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface CountryRosterMember {
  uid: string;
  name: string;
  tier: string;
}

/** Roster de membros de um país, pra buscar por nome em vez de exigir o UID de cor — usado por
 * indicações nacionais (ex.: Guarda Pretoriana, Art. VII). Exclui contas de Mercador e suspensas,
 * mesma regra do `useCountryMemberCounts.ts`. */
export function useCountryRoster(countryCode?: string | null) {
  const [roster, setRoster] = useState<CountryRosterMember[]>([]);
  const [loading, setLoading] = useState<boolean>(!!countryCode);

  useEffect(() => {
    if (!countryCode) {
      setRoster([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'users'), where('countryCode', '==', countryCode));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setRoster(
          snapshot.docs
            .filter((docSnap) => {
              const data = docSnap.data();
              return data.accountType !== 'merchant' && data.suspended !== true;
            })
            .map((docSnap) => {
              const data = docSnap.data();
              return {
                uid: docSnap.id,
                name: (data.name as string) ?? 'Membro',
                tier: (data.tier as string) ?? '—',
              };
            })
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar o roster do país:', error);
        setRoster([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [countryCode]);

  return { roster, loading };
}
