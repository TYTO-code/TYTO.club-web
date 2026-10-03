import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { CommunityEvent } from '../types/communityEvent';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface UseActiveCommunityEventsInput {
  countryCode?: string | null;
  polisId?: string | null;
}

/**
 * Eventos ativos agora (dentro do período de início/fim) e relevantes pro usuário — Global sempre
 * conta, Nacional só se o país bater, Polis só se a Polis bater. Usado pelo overlay de tema
 * (`SeasonEventOverlay.tsx`) pra decidir quais classes `theme-event-*` aplicar.
 */
export function useActiveCommunityEvents({ countryCode, polisId }: UseActiveCommunityEventsInput): CommunityEvent[] {
  const [allEvents, setAllEvents] = useState<CommunityEvent[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'community_events'),
      (snapshot) => {
        setAllEvents(snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) })));
      },
      (error) => console.error('Erro ao carregar eventos da comunidade:', error)
    );
    return () => unsubscribe();
  }, []);

  const today = todayIso();

  return allEvents.filter((event) => {
    if (event.startDate > today || event.endDate < today) return false;
    if (event.scope === 'global') return true;
    if (event.scope === 'national') return !!countryCode && event.countryCode === countryCode;
    if (event.scope === 'polis') return !!polisId && event.polisId === polisId;
    return false;
  });
}
