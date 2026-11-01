import { useEffect, useState } from 'react';
import { collection, doc, documentId, getCountFromServer, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { CommunityEvent } from '../types/communityEvent';
import type { Polis } from '../types/polis';
import { chunk, countProjectsOfPolis, projectLeaders, summarizePolisEvents, type PolisEventSummary } from '../utils/polisCard';

export interface PolisCardData {
  tribunoName: string | null;
  localMissions: number;
  /** Projetos cujo líder é da Pólis; `null` se não deu para contar. */
  projects: number | null;
  events: PolisEventSummary;
}

const EMPTY_EVENTS: PolisEventSummary = { ongoing: [], upcoming: [], highlight: null };

/**
 * Projetos da Pólis: o território é derivado do líder (nada guardado). Lê os projetos uma vez, descobre quais
 * líderes pertencem à Pólis (consulta por blocos de 30 ids) e conta. Só olha a Pólis ao ser selecionada.
 */
async function countPolisProjects(polisId: string): Promise<number> {
  const stats = await getDocs(collection(db, 'project_stats'));
  const leaders = projectLeaders(stats.docs.map((d) => d.data() as { members?: Record<string, string> }));
  const inPolis = new Set<string>();
  await Promise.all(
    chunk([...new Set(leaders)], 30).map(async (ids) => {
      const found = await getDocs(query(collection(db, 'users'), where('polisId', '==', polisId), where(documentId(), 'in', ids)));
      found.docs.forEach((d) => inPolis.add(d.id));
    })
  );
  return countProjectsOfPolis(leaders, inPolis);
}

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
      const [tribuno, missions, events, projects] = await Promise.allSettled([
        tribunoUid ? getDoc(doc(db, 'users', tribunoUid)) : Promise.resolve(null),
        getCountFromServer(query(collection(db, 'polis_missions'), where('polisId', '==', polisId))),
        getDocs(query(collection(db, 'community_events'), where('scope', '==', 'polis'), where('polisId', '==', polisId))),
        countPolisProjects(polisId),
      ]);
      if (cancelled) return;

      const today = new Date().toISOString().slice(0, 10);
      setState({
        polisId,
        data: {
          tribunoName: tribuno.status === 'fulfilled' && tribuno.value?.exists() ? ((tribuno.value.data()?.name as string | undefined) ?? null) : null,
          localMissions: missions.status === 'fulfilled' ? missions.value.data().count : 0,
          projects: projects.status === 'fulfilled' ? projects.value : null,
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
