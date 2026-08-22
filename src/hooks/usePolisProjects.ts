import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { parseProjectFinancialsSnapshot, type ProjectFinancialsSnapshot } from '../types/projectFinancials';

export interface PolisProjectEntry extends ProjectFinancialsSnapshot {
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

/**
 * Projetos cujo líder técnico atual pertence a uma Polis — território **derivado**, nunca um campo
 * armazenado (`docs/EMPRESAS.md` Art. 7º §1º: "o Projeto é territorialmente atribuído à Polis do seu
 * líder técnico"). Muda sozinho quando o líder muda de `polisId`, sem nenhuma escrita adicional
 * (§2º) — é a base que faltava pra Prosperidade Empresarial do IPP (Art. 9º §4º), Fomento local
 * (Art. 11º) e a Reserva de Dinheiro Real (`docs/ADMINISTRACAO_REINO.md` Art. 12º §3º) saberem quais
 * empresas pertencem a qual Polis (ver `docs/checklist/DESBLOQUEIOS_TRIBUNO.md`).
 */
export function usePolisProjects(polisId?: string | null) {
  const [rawProjects, setRawProjects] = useState<RawProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [polisByUid, setPolisByUid] = useState<Map<string, string | undefined>>(new Map());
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
        console.error('Erro ao carregar projetos pro território de Polis:', error);
        setRawProjects([]);
        setLoadingProjects(false);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    getDocs(collection(db, 'users'))
      .then((snapshot) => {
        const nextPolisByUid = new Map<string, string | undefined>();
        const nextNameByUid = new Map<string, string | undefined>();
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          nextPolisByUid.set(docSnap.id, data.polisId as string | undefined);
          nextNameByUid.set(docSnap.id, data.name as string | undefined);
        });
        setPolisByUid(nextPolisByUid);
        setNameByUid(nextNameByUid);
        setLoadingUsers(false);
      })
      .catch((error) => {
        console.error('Erro ao carregar membros pro território de Polis:', error);
        setLoadingUsers(false);
      });
  }, []);

  const projects = useMemo<PolisProjectEntry[]>(() => {
    if (!polisId) return [];
    return rawProjects
      .filter((project) => polisByUid.get(project.leaderUid) === polisId)
      .map((project) => ({ ...project, leaderName: nameByUid.get(project.leaderUid) }));
  }, [rawProjects, polisByUid, nameByUid, polisId]);

  return { projects, loading: loadingProjects || loadingUsers };
}
