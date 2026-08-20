import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { usePolisList } from './usePolisList';
import { calculatePolisIPP, type PolisIPPResult } from '../utils/polisIPP';
import type { Polis } from '../types/polis';

export interface PolisIPPRankingEntry extends Polis {
  ipp: PolisIPPResult;
}

/** Ranking das Polis pelo IPP parcial (`docs/ADMINISTRACAO_POLIS.md` Art. 9º §5º — página pública, tempo real). */
export function usePolisIPPRanking() {
  const { polisList, loading: loadingPolis } = usePolisList();
  const [rankings, setRankings] = useState<PolisIPPRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const polisIds = polisList.map((polis) => polis.id).join(',');

  useEffect(() => {
    if (loadingPolis) return;

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const results = await Promise.all(
          polisList.map(async (polis) => {
            const mediationsSnap = await getDocs(query(collection(db, 'polis_mediations'), where('polisId', '==', polis.id)));
            const mediations = mediationsSnap.docs.map((docSnap) => ({
              contestDecision: docSnap.data().contestDecision as 'upheld' | 'overturned' | undefined,
            }));
            return { ...polis, ipp: calculatePolisIPP({ mediations }) };
          })
        );

        if (cancelled) return;
        results.sort((a, b) => (b.ipp.partialScore ?? -1) - (a.ipp.partialScore ?? -1));
        setRankings(results);
        setLoading(false);
      } catch (error) {
        console.error('Erro ao calcular o ranking de IPP das Polis:', error);
        if (!cancelled) {
          setRankings([]);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingPolis, polisIds]);

  return { rankings, loading };
}
