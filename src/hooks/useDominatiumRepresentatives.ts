import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface DominatiumRepresentative {
  uid: string;
  name?: string;
  countryCode?: string;
}

export function useDominatiumRepresentatives() {
  const [representatives, setRepresentatives] = useState<DominatiumRepresentative[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'users'), where('dominatium', '==', true)),
      (snapshot) => {
        setRepresentatives(
          snapshot.docs.map((docSnap) => ({
            uid: docSnap.id,
            name: docSnap.data()?.name,
            countryCode: docSnap.data()?.countryCode,
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar Representantes do Dominatium:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { representatives, loading };
}
