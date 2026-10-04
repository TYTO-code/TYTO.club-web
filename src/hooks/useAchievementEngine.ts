import { useEffect, useRef } from 'react';
import type { User } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { getProjects } from '../services/projectService';
import { checkAndGrantAchievements } from '../services/achievementService';
import { playSound } from '../audio/soundManager';
import type { LedProjectSummary } from '../constants/achievementsList';

/**
 * Motor de conquistas: roda em background (uma vez por sessão) para
 * descobrir os projetos liderados pelo usuário e se ele é Tribuno de alguma
 * Polis (`polis.tribunoUid` — não vem de `userData`, diferente de
 * `conselheiro`/`dominatium`) e, a cada atualização dos dados do usuário,
 * verifica se alguma conquista nova foi desbloqueada.
 */
export function useAchievementEngine(user: User | null, userData: any) {
  const ledProjectsRef = useRef<LedProjectSummary[]>([]);
  const isTribunoRef = useRef(false);

  useEffect(() => {
    if (!user) {
      ledProjectsRef.current = [];
      isTribunoRef.current = false;
      return;
    }

    let cancelled = false;

    Promise.all([
      getProjects(),
      getDocs(query(collection(db, 'polis'), where('tribunoUid', '==', user.uid))),
    ])
      .then(([projects, tribunoPolisSnap]) => {
        if (cancelled) return;

        ledProjectsRef.current = projects
          .filter((project) => project.members?.[user.uid] === 'leader')
          .map((project) => ({
            membersCount: Object.keys(project.members ?? {}).length,
            clientsCount: project.clients?.length ?? 0,
          }));
        isTribunoRef.current = !tribunoPolisSnap.empty;

        void checkAndGrantAchievements(user.uid, {
          userData,
          ledProjects: ledProjectsRef.current,
          isTribuno: isTribunoRef.current,
        }).then((unlocked) => {
          if (unlocked.length > 0) playSound('powerup');
        });
      })
      .catch((error) => {
        console.error('Erro ao carregar dados para o motor de conquistas:', error);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  useEffect(() => {
    if (!user || !userData) return;
    void checkAndGrantAchievements(user.uid, {
      userData,
      ledProjects: ledProjectsRef.current,
      isTribuno: isTribunoRef.current,
    }).then((unlocked) => {
          if (unlocked.length > 0) playSound('powerup');
        });
  }, [user, userData]);
}
