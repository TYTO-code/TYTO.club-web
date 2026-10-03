import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { PolisPot } from '../types/polisPot';

/** Saldo/reservado do orçamento da Polis em tempo real (`docs/ADMINISTRACAO_POLIS.md` Art. 1º). */
export function usePolisPot(polisId?: string | null) {
  const [pot, setPot] = useState<PolisPot | null>(null);
  const [loading, setLoading] = useState<boolean>(!!polisId);

  useEffect(() => {
    if (!polisId) {
      setPot(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, 'polis_pots', polisId),
      (snap) => {
        setPot({
          polisId,
          balance: (snap.data()?.balance as number | undefined) ?? 0,
          reserved: (snap.data()?.reserved as number | undefined) ?? 0,
          updatedAt: snap.data()?.updatedAt,
        });
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar o orçamento da Polis:', error);
        setPot(null);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [polisId]);

  return { pot, loading };
}
