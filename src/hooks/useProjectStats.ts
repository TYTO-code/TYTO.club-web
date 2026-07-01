import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectStats } from '../config/projectCodex';

export interface ProjectStatsWithId extends ProjectStats {
  id: string;
}

export function useProjectStats() {
  const [projects, setProjects] = useState<ProjectStatsWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const projectsQuery = query(collection(db, 'project_stats'), orderBy('title'));
    const unsubscribe = onSnapshot(
      projectsQuery,
      (snapshot) => {
        setProjects(snapshot.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as ProjectStats)
        })));
        setLoading(false);
      },
      (snapshotError) => {
        console.error('Error fetching project stats:', snapshotError);
        setError(snapshotError instanceof Error ? snapshotError.message : 'Failed to load projects');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { projects, loading, error };
}
