import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { EconomicDispute } from '../types/economicDispute';

/** Disputas econômicas relevantes pro Representante: as que ele precisa
 * votar (está em `notifiedRepresentativeUids`) e as que ele mesmo abriu. */
export function useEconomicDisputes(uid?: string) {
  const [disputes, setDisputes] = useState<EconomicDispute[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      setDisputes([]);
      setLoading(false);
      return;
    }

    let notifiedDocs: EconomicDispute[] = [];
    let raisedDocs: EconomicDispute[] = [];
    let notifiedLoaded = false;
    let raisedLoaded = false;

    const merge = () => {
      const byId = new Map<string, EconomicDispute>();
      [...notifiedDocs, ...raisedDocs].forEach((entry) => byId.set(entry.id, entry));
      setDisputes(Array.from(byId.values()));
      if (notifiedLoaded && raisedLoaded) setLoading(false);
    };

    const unsubscribeNotified = onSnapshot(
      query(collection(db, 'economic_disputes'), where('notifiedRepresentativeUids', 'array-contains', uid)),
      (snapshot) => {
        notifiedDocs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<EconomicDispute, 'id'>) }));
        notifiedLoaded = true;
        merge();
      },
      (error) => {
        console.error('Erro ao carregar disputas econômicas notificadas:', error);
        notifiedLoaded = true;
        merge();
      }
    );

    const unsubscribeRaised = onSnapshot(
      query(collection(db, 'economic_disputes'), where('raisedByUid', '==', uid)),
      (snapshot) => {
        raisedDocs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<EconomicDispute, 'id'>) }));
        raisedLoaded = true;
        merge();
      },
      (error) => {
        console.error('Erro ao carregar disputas econômicas abertas:', error);
        raisedLoaded = true;
        merge();
      }
    );

    return () => {
      unsubscribeNotified();
      unsubscribeRaised();
    };
  }, [uid]);

  return { disputes, loading };
}
