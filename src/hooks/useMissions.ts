import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';


export function useMissions() {
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'missions'), orderBy('rewardXp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const missionData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMissions(missionData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching missions:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { missions, loading };
}
