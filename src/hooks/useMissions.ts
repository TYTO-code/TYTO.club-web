import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Mission } from '../types/mission';

interface UseMissionsResult {
  missions: Mission[];
  loading: boolean;
  error: string | null;
}

export function useMissions(projectId: string | null, userCountry: string): UseMissionsResult {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId || !userCountry.trim()) {
      setMissions([]);
      setLoading(false);
      setError('Missing project and user country context.');
      return;
    }

    const missionsRef = collection(db, 'projects', projectId, 'missions');
    const normalizedCountry = userCountry.trim().toUpperCase();
    const regionScopedQuery = query(
      missionsRef,
      where('targetCountries', 'array-contains-any', [normalizedCountry, 'GLOBAL']),
      orderBy('rewardXp', 'asc')
    );

    const unsubscribe = onSnapshot(
      regionScopedQuery,
      (snapshot) => {
        const missionData = snapshot.docs.map((docSnapshot) => ({
          id: docSnapshot.id,
          ...docSnapshot.data(),
        })) as Mission[];

        setMissions(missionData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Error fetching project missions:', err);
        setMissions([]);
        setLoading(false);
        setError(err.message);
      }
    );

    return () => unsubscribe();
  }, [projectId, userCountry]);

  return { missions, loading, error };
}
