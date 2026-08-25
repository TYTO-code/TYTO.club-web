import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { parseProjectFinancialsSnapshot, type ProjectFinancialsSnapshot } from '../types/projectFinancials';

export type ProjectMemberRole = 'leader' | 'partner' | 'contributor';

export interface ProjectTeamMember {
  uid: string;
  name?: string;
  role: ProjectMemberRole;
}

export interface CountryProjectEntry extends ProjectFinancialsSnapshot {
  id: string;
  title: string;
  leaderUid: string;
  leaderName?: string;
  /** Polis do líder técnico atual — território de atribuição do Projeto (`docs/EMPRESAS.md` Art. 7º
   * §1º: "atribuído à Polis do seu líder técnico", não uma Polis própria do Projeto). */
  leaderPolisId?: string;
  /** Equipe completa (`docs/EMPRESAS.md` Art. 5º), não só o líder — nomes resolvidos pra exibição. */
  team: ProjectTeamMember[];
}

interface RawProject extends ProjectFinancialsSnapshot {
  id: string;
  title: string;
  leaderUid: string;
  members: Record<string, ProjectMemberRole>;
}

/** Projetos cujo líder técnico atual pertence a um país — território derivado, mesmo princípio de `usePolisProjects.ts` em escala de reino. */
export function useCountryProjects(countryCode?: string | null) {
  const [rawProjects, setRawProjects] = useState<RawProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [countryByUid, setCountryByUid] = useState<Map<string, string | undefined>>(new Map());
  const [nameByUid, setNameByUid] = useState<Map<string, string | undefined>>(new Map());
  const [polisIdByUid, setPolisIdByUid] = useState<Map<string, string | undefined>>(new Map());
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'project_stats'),
      (snapshot) => {
        setRawProjects(
          snapshot.docs
            .map((docSnap) => {
              const data = docSnap.data() as { title?: string; members?: Record<string, ProjectMemberRole> };
              const members = data.members ?? {};
              const leaderUid = Object.entries(members).find(([, role]) => role === 'leader')?.[0];
              return leaderUid ? { id: docSnap.id, title: data.title || docSnap.id, leaderUid, members, ...parseProjectFinancialsSnapshot(data) } : null;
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
        const nextPolisIdByUid = new Map<string, string | undefined>();
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          nextCountryByUid.set(docSnap.id, data.countryCode as string | undefined);
          nextNameByUid.set(docSnap.id, data.name as string | undefined);
          nextPolisIdByUid.set(docSnap.id, data.polisId as string | undefined);
        });
        setCountryByUid(nextCountryByUid);
        setNameByUid(nextNameByUid);
        setPolisIdByUid(nextPolisIdByUid);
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
      .map((project) => ({
        ...project,
        leaderName: nameByUid.get(project.leaderUid),
        leaderPolisId: polisIdByUid.get(project.leaderUid),
        team: Object.entries(project.members).map(([uid, role]) => ({ uid, role, name: nameByUid.get(uid) })),
      }));
  }, [rawProjects, countryByUid, nameByUid, polisIdByUid, countryCode]);

  return { projects, loading: loadingProjects || loadingUsers };
}
