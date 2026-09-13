import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const cache = new Map<string, string>();

/**
 * O eleicoes-service só devolve `memberId` (uid) nos candidatos/vencedor/empate — nenhum
 * nome. Resolve os nomes direto no Firestore (`users/{uid}`), com cache em módulo pra não
 * refazer a mesma leitura a cada re-render/poll.
 */
export function useMemberNames(memberIds: string[]): Record<string, string> {
  const [, forceRender] = useState(0);
  const key = memberIds.join(',');

  useEffect(() => {
    const missing = memberIds.filter((uid) => uid && !cache.has(uid));
    if (missing.length === 0) return;

    let cancelled = false;
    Promise.all(
      missing.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'users', uid));
          cache.set(uid, snap.exists() ? (snap.data().name as string) ?? uid : uid);
        } catch {
          cache.set(uid, uid);
        }
      })
    ).then(() => {
      if (!cancelled) forceRender((n) => n + 1);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const names: Record<string, string> = {};
  memberIds.forEach((uid) => {
    if (uid) names[uid] = cache.get(uid) ?? uid;
  });
  return names;
}
