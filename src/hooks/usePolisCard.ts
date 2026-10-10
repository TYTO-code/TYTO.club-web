import { useEffect, useState } from 'react';
import { collection, doc, getCountFromServer, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { CommunityEvent } from '../types/communityEvent';
import type { Polis } from '../types/polis';
import { summarizePolisEvents, type PolisEventSummary } from '../utils/polisCard';

export interface PolisCardData {
  tribunoName: string | null;
  localMissions: number;
  events: PolisEventSummary;
}

const EMPTY_EVENTS: PolisEventSummary = { ongoing: [], upcoming: [], highlight: null };

/**
 * Dados do cartão de uma Pólis, buscados só ao selecioná-la (nada de baixar perfis): nome do Tribuno, número
 * de missões locais e resumo dos eventos. Cada consulta falha sozinha — o cartão mostra o que conseguiu.
 */
export function usePolisCard(polis: Polis | null) {
  const [state, setState] = useState<{ polisId: string; data: PolisCardData } | null>(null);
  const polisId = polis?.id ?? null;
  const tribunoUid = polis?.tribunoUid ?? null;

  useEffect(() => {
    if (!polisId) return;
    let cancelled = false;

    (async () => {
      const [tribuno, missions, events] = await Promise.allSettled([
        tribunoUid ? getDoc(doc(db, 'users', tribunoUid)) : Promise.resolve(null),
        getCountFromServer(query(collection(db, 'polis_missions'), where('polisId', '==', polisId))),
        getDocs(query(collection(db, 'community_events'), where('scope', '==', 'polis'), where('polisId', '==', polisId))),
      ]);
      if (cancelled) return;

      const today = new Date().toISOString().slice(0, 10);
      setState({
        polisId,
        data: {
          tribunoName: tribuno.status === 'fulfilled' && tribuno.value?.exists() ? ((tribuno.value.data()?.name as string | undefined) ?? null) : null,
          localMissions: missions.status === 'fulfilled' ? missions.value.data().count : 0,
          events:
            events.status === 'fulfilled'
              ? summarizePolisEvents(
                  events.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) })),
                  polisId,
                  today
                )
              : EMPTY_EVENTS,
        },
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [polisId, tribunoUid]);

  const data = state && state.polisId === polisId ? state.data : null;
  return { data, loading: Boolean(polisId) && data === null };
}
