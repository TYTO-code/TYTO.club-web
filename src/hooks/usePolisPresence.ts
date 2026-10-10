import { useEffect, useState } from 'react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Polis } from '../types/polis';
import { usePolisList } from './usePolisList';

export interface PolisPresence {
  polis: Polis;
  members: number;
}

/**
 * Pólis que têm ao menos um membro, com a contagem. Usa contagem agregada do Firestore (não baixa os
 * perfis): só o número de `users` com aquele `polisId`.
 */
export function usePolisPresence() {
  const { polisList, loading: loadingList } = usePolisList();
  const [presence, setPresence] = useState<PolisPresence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loadingList) return;
    let cancelled = false;

    Promise.all(
      polisList.map(async (polis) => {
        const snapshot = await getCountFromServer(query(collection(db, 'users'), where('polisId', '==', polis.id)));
        return { polis, members: snapshot.data().count };
      })
    )
      .then((rows) => {
        if (cancelled) return;
        setPresence(rows.filter((row) => row.members > 0));
        setError(null);
      })
      .catch((failure) => {
        console.error('Erro ao contar membros das Pólis:', failure);
        if (!cancelled) setError('Não foi possível carregar a presença das Pólis.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [polisList, loadingList]);

  return { presence, loading: loading || loadingList, error };
}
