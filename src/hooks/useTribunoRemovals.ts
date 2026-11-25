import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { TribunoRemoval } from '../types/tribunoRemoval';

/**
 * Votações de destituição de Tribuno em aberto (`tribuno_removals`, gravadas só pela API), filtradas
 * pelo país da Pólis, pelo reino que decide (`realm`: a Metrópole vota pelas Colônias sem Conselho) ou
 * por uma Pólis (painel do próprio Tribuno).
 */
export function useOpenTribunoRemovals(filter: { countryCode?: string | null; polisId?: string | null; realm?: string | null }) {
  const field = filter.polisId ? 'polisId' : filter.realm ? 'realm' : 'countryCode';
  const value = filter.polisId ?? filter.realm ?? filter.countryCode ?? null;
  const key = value ? `${field}:${value}` : null;
  // Guarda de qual filtro veio o resultado: trocar de reino mostra "carregando" sem setState no efeito.
  const [state, setState] = useState<{ key: string | null; removals: TribunoRemoval[] }>({ key: null, removals: [] });

  useEffect(() => {
    if (!value || !key) return;
    const q = query(collection(db, 'tribuno_removals'), where(field, '==', value), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setState({
          key,
          removals: snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<TribunoRemoval, 'id'>) })),
        });
      },
      (error) => {
        console.error('Erro ao carregar votações de destituição de Tribuno:', error);
        setState({ key, removals: [] });
      }
    );
    return () => unsubscribe();
  }, [field, value, key]);

  const removals = key && state.key === key ? state.removals : [];
  const loading = key !== null && state.key !== key;
  return { removals, loading };
}
