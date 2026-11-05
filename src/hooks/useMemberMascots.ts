import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { getCachedMascot, requestMascots, subscribeMascots } from '../services/mascotService';
import type { MascotConfig } from '../utils/mascot';

let version = 0;
subscribeMascots(() => {
  version += 1;
});
const getVersion = () => version;

/**
 * Mascotes de vários membros (listas, ranking, Conselho). Uma requisição em lote para os que
 * faltam; `undefined` enquanto carrega, `null` = sem mascote (mostrar foto ou iniciais).
 */
export function useMemberMascots(uids: Array<string | undefined | null>): Record<string, MascotConfig | null | undefined> {
  const key = uids.filter(Boolean).join(',');
  const current = useSyncExternalStore(subscribeMascots, getVersion);

  useEffect(() => {
    if (key) requestMascots(key.split(','));
  }, [key]);

  return useMemo(() => {
    const result: Record<string, MascotConfig | null | undefined> = {};
    for (const uid of key ? key.split(',') : []) result[uid] = getCachedMascot(uid);
    return result;
    // `current` muda quando o cache muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, current]);
}

export function useMemberMascot(uid: string | undefined | null): MascotConfig | null | undefined {
  return useMemberMascots([uid])[uid ?? ''];
}
