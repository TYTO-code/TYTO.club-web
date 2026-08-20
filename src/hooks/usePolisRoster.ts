import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface PolisRosterMember {
  uid: string;
  name: string;
  tier: string;
  photoUrl?: string;
}

/** Roster completo da própria Polis, com patente de cada membro — visibilidade do Tribuno
 * pras nomeações e candidaturas previstas na Carta (`docs/ADMINISTRACAO_POLIS.md` Art. 2º §1º). */
export function usePolisRoster(polisId?: string | null) {
  const [roster, setRoster] = useState<PolisRosterMember[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setRoster([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'users'), where('polisId', '==', polisId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setRoster(
          snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              uid: docSnap.id,
              name: (data.name as string) ?? 'Membro',
              tier: (data.tier as string) ?? '—',
              photoUrl: data.photoUrl as string | undefined,
            };
          })
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar o roster da Polis:', error);
        setRoster([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { roster, loading };
}
