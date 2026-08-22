import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { parseProjectFinancialsSnapshot, type ProjectFinancialsSnapshot } from '../types/projectFinancials';

export interface CountryProjectEntry extends ProjectFinancialsSnapshot {
  id: string;
  title: string;
  leaderUid: string;
  leaderName?: string;
}

interface RawProject extends ProjectFinancialsSnapshot {
  id: string;
  title: string;
  leaderUid: string;
}

/** Projetos cujo líder técnico atual pertence a um país — território derivado, mesmo princípio de `usePolisProjects.ts` em escala de reino. */
export function useCountryProjects(countryCode?: string | null) {
  const [rawProjects, setRawProjects] = useState<RawProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [countryByUid, setCountryByUid] = useState<Map<string, string | undefined>>(new Map());
  const [nameByUid, setNameByUid] = useState<Map<string, string | undefined>>(new Map());
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'project_stats'),
      (snapshot) => {
        setRawProjects(
          snapshot.docs
            .map((docSnap) => {
              const data = docSnap.data() as { title?: string; members?: Record<string, string> };
              const leaderUid = Object.entries(data.members ?? {}).find(([, role]) => role === 'leader')?.[0];
              return leaderUid ? { id: docSnap.id, title: data.title || docSnap.id, leaderUid, ...parseProjectFinancialsSnapshot(data) } : null;
            })
            .filter((project): project is RawProject => project !== null)
        );
        setLoadingProjects(false);
      },
      (error) => {
        console.error('Erro ao carregar projetos pro território de país:', error);
        setRawProjects([]);
        setLoadingProjects(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    getDocs(collection(db, 'users'))
      .then((snapshot) => {
        const nextCountryByUid = new Map<string, string | undefined>();
        const nextNameByUid = new Map<string, string | undefined>();
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          nextCountryByUid.set(docSnap.id, data.countryCode as string | undefined);
          nextNameByUid.set(docSnap.id, data.name as string | undefined);
        });
        setCountryByUid(nextCountryByUid);
        setNameByUid(nextNameByUid);
        setLoadingUsers(false);
      })
      .catch((error) => {
        console.error('Erro ao carregar membros pro território de país:', error);
        setLoadingUsers(false);
      });
  }, []);

  const projects = useMemo<CountryProjectEntry[]>(() => {
    if (!countryCode) return [];
    return rawProjects
      .filter((project) => countryByUid.get(project.leaderUid) === countryCode)
      .map((project) => ({ ...project, leaderName: nameByUid.get(project.leaderUid) }));
  }, [rawProjects, countryByUid, nameByUid, countryCode]);

  return { projects, loading: loadingProjects || loadingUsers };
}
