import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

/** Cor → nomes dos projetos que já a escolheram (`project_stats.mapColor` + `title`), para o seletor do líder. */
export function useProjectMapColorOwners(): Record<string, string[]> {
  const [owners, setOwners] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const q = query(collection(db, 'project_stats'), where('mapColor', '!=', null));
    return onSnapshot(
      q,
      (snap) => {
        const next: Record<string, string[]> = {};
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (typeof data.mapColor !== 'string') return;
          const color = data.mapColor.toLowerCase();
          const title = typeof data.title === 'string' && data.title ? data.title : 'Outro projeto';
          (next[color] ??= []).push(title);
        });
        setOwners(next);
      },
      (error) => {
        console.error('Erro ao carregar quem escolheu cada cor:', error);
        setOwners({});
      }
    );
  }, []);

  return owners;
}
