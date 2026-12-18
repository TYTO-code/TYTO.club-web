import { useEffect, useState } from 'react';
import { collection, FieldPath, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { buildProjectBanners, type ProjectBanner } from '../utils/projectBanners';

/** Projetos em que o membro está (`project_stats.members[uid]`), ao vivo, já como bandeiras. */
export function useMyProjectBanners(uid: string | undefined) {
  // Guarda de quem é a lista: trocar de conta não mostra as bandeiras da anterior.
  const [state, setState] = useState<{ uid: string; banners: ProjectBanner[] } | null>(null);

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, 'project_stats'),
      where(new FieldPath('members', uid), 'in', ['leader', 'partner', 'contributor'])
    );
    return onSnapshot(
      q,
      (snapshot) => {
        setState({ uid, banners: buildProjectBanners(snapshot.docs.map((d) => ({ id: d.id, data: d.data() })), uid) });
      },
      (error) => {
        console.error('Erro ao carregar projetos do membro:', error);
        setState({ uid, banners: [] });
      }
    );
  }, [uid]);

  if (!uid) return { banners: [] as ProjectBanner[], loading: false };
  if (state?.uid !== uid) return { banners: [] as ProjectBanner[], loading: true };
  return { banners: state.banners, loading: false };
}
