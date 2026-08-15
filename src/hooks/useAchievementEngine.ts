import { useEffect, useRef } from 'react';
import type { User } from 'firebase/auth';
import { getProjects } from '../services/projectService';
import { checkAndGrantAchievements } from '../services/achievementService';
import type { LedProjectSummary } from '../constants/achievementsList';

/**
 * Motor de conquistas: roda em background (uma vez por sessão) para
 * descobrir os projetos liderados pelo usuário e, a cada atualização dos
 * dados do usuário, verifica se alguma conquista nova foi desbloqueada.
 */
export function useAchievementEngine(user: User | null, userData: any) {
  const ledProjectsRef = useRef<LedProjectSummary[]>([]);

  useEffect(() => {
    if (!user) {
      ledProjectsRef.current = [];
      return;
    }

    let cancelled = false;

    getProjects()
      .then((projects) => {
        if (cancelled) return;

        ledProjectsRef.current = projects
          .filter((project) => project.members?.[user.uid] === 'leader')
          .map((project) => ({
            membersCount: Object.keys(project.members ?? {}).length,
            clientsCount: project.clients?.length ?? 0,
          }));

        void checkAndGrantAchievements(user.uid, { userData, ledProjects: ledProjectsRef.current });
      })
      .catch((error) => {
        console.error('Erro ao carregar projetos para o motor de conquistas:', error);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  useEffect(() => {
    if (!user || !userData) return;
    void checkAndGrantAchievements(user.uid, { userData, ledProjects: ledProjectsRef.current });
  }, [user, userData]);
}
