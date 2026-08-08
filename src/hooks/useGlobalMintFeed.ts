import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../services/firebase';
import { extractPotCountryCode } from '../services/economicDisputeService';
import type { LedgerEntry } from '../types/ledger';

/**
 * Feed de transparência global (Art. II): toda emissão/gasto de Pote
 * Nacional, de qualquer país, pro Representante exercer o direito de
 * contestação sobre países que não o seu. Filtra client-side sobre as N
 * entradas mais recentes do Ledger — não há campo dedicado de país na
 * entrada (o schema mandatório da CMT não previa isso), então esta janela é
 * "os mints recentes que couberam no lote", não "todo mint desde sempre".
 */
export function useGlobalMintFeed(max = 100) {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'ledger'), orderBy('sequence', 'desc'), limit(max)),
      (snapshot) => {
        const all = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) }));
        setEntries(all.filter((entry) => extractPotCountryCode(entry) !== null));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar o feed global de emissões:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [max]);

  return { entries, loading };
}
