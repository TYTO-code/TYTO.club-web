import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface ProjectDirectoryEntry {
  id: string;
  title: string;
  members: Record<string, string>;
}

/** Lista enxuta de todos os projetos (id/título/membros) — usada pelo vendedor para escolher a quem se vincular. */
export function useProjectDirectory() {
  const [projects, setProjects] = useState<ProjectDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'project_stats'),
      (snapshot) => {
        setProjects(
          snapshot.docs.map((docSnap) => {
            const data = docSnap.data() as { title?: string; members?: Record<string, string> };
            return {
              id: docSnap.id,
              title: data.title || docSnap.id,
              members: data.members || {},
            };
          })
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar diretório de projetos:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { projects, loading };
}
