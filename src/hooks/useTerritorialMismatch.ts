import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useCountryMemberCounts } from './useCountryMemberCounts';
import { calculateCouncilSeats } from '../utils/councilFormulas';

export interface TerritorialMismatch {
  targetSeats: number;
  seatedCount: number | null;
  /** > 0: cadeiras vagas (país cresceu, nova eleição); < 0: excesso de
   * cadeiras (país encolheu, votação de exclusão); 0: em equilíbrio. */
  mismatch: number;
}

/**
 * Redimensionamento Territorial (Art. IV): compara `assentos(país)` contra o
 * número de Conselheiros de fato assentados. Computado ao vivo em vez de
 * disparado por evento — sem Cloud Functions, não há como detectar "o
 * momento exato em que cruzou o limiar"; o que dá pra garantir é que o
 * descompasso nunca fica escondido quando o Representante abre a Central.
 */
export function useTerritorialMismatch(countryCode?: string): TerritorialMismatch {
  const { counts } = useCountryMemberCounts();
  const [seatedCount, setSeatedCount] = useState<number | null>(null);

  useEffect(() => {
    if (!countryCode) {
      setSeatedCount(null);
      return;
    }

    const unsubscribe = onSnapshot(
      query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode)),
      (snapshot) => setSeatedCount(snapshot.size),
      (error) => console.error('Erro ao contar Conselheiros assentados:', error)
    );

    return () => unsubscribe();
  }, [countryCode]);

  const targetSeats = countryCode ? calculateCouncilSeats(counts[countryCode] ?? 0) : 0;
  const mismatch = seatedCount !== null ? targetSeats - seatedCount : 0;

  return { targetSeats, seatedCount, mismatch };
}
