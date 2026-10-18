import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

/** Cores de equipe escolhidas pelos líderes (`project_stats.mapColor`), por projectId — só os
 * projetos que já escolheram uma; os demais caem na cor derivada do id (`teamColor`). */
export function useProjectMapColors() {
  const [colors, setColors] = useState<Record<string, string>>({});

  useEffect(() => {
    const q = query(collection(db, 'project_stats'), where('mapColor', '!=', null));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const next: Record<string, string> = {};
        snap.docs.forEach((docSnap) => {
          const color = docSnap.data().mapColor;
          if (typeof color === 'string') next[docSnap.id] = color;
        });
        setColors(next);
      },
      (error) => {
        console.error('Erro ao carregar cores de equipe escolhidas pelos líderes:', error);
        setColors({});
      }
    );
    return () => unsubscribe();
  }, []);

  return colors;
}
