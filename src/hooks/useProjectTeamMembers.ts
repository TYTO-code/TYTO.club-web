import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectStats } from '../config/projectCodex';

export interface ProjectTeamMember {
  uid: string;
  name: string;
  role: 'leader' | 'partner' | 'contributor' | string;
  tier?: string;
  dracmas: number;
  xp: number;
  level: number;
  project: string;
  engagement: number;
  status: 'optimal' | 'attention' | 'warning';
}

export function useProjectTeamMembers(projectId?: string) {
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let canceled = false;

    const loadTeam = async () => {
      if (!projectId) {
        setTeamMembers([]);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const projectRef = doc(db, 'project_stats', projectId);
        const projectSnap = await getDoc(projectRef);

        if (!projectSnap.exists()) {
          if (!canceled) {
            setTeamMembers([]);
            setLoading(false);
          }
          return;
        }

        const projectData = projectSnap.data() as ProjectStats;
        const memberIds = projectData.members ? Object.keys(projectData.members) : [];

        const memberRecords = await Promise.all(memberIds.map(async (uid) => {
          const userSnap = await getDoc(doc(db, 'public_users', uid));
          const userData = userSnap.exists() ? userSnap.data() as { name?: string; tier?: string; dracmas?: number } : {};
          const dracmas = userData.dracmas ?? 0;
          const xp = Math.max(0, Math.round(dracmas * 8));
          const level = Math.floor(dracmas / 1000) + 1;

          return {
            uid,
            name: userData.name || uid,
            role: projectData.members?.[uid] || 'contributor',
            tier: userData.tier,
            dracmas,
            xp,
            level,
            project: projectData.title || 'Unknown Project',
            engagement: Math.min(100, Math.max(45, dracmas ? Math.round((dracmas / 1000) * 100) : 65)),
            status: 'optimal' as const
          };
        }));

        if (!canceled) {
          setTeamMembers(memberRecords);
          setLoading(false);
        }
      } catch (fetchError) {
        if (!canceled) {
          console.error('Error loading project team members:', fetchError);
          setError(fetchError instanceof Error ? fetchError.message : 'Failed to load team members');
          setTeamMembers([]);
          setLoading(false);
        }
      }
    };

    loadTeam();
    return () => {
      canceled = true;
    };
  }, [projectId]);

  return { teamMembers, loading, error };
}
