import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { getCachedAvatar, requestAvatars, subscribeAvatars } from '../services/avatarService';
import type { AvatarConfig } from '../utils/avatar';

let version = 0;
subscribeAvatars(() => {
  version += 1;
});
const getVersion = () => version;

/**
 * Avatares de vários membros (listas, ranking, Conselho). Uma requisição em lote para os que
 * faltam; `undefined` enquanto carrega, `null` = sem avatar (mostrar foto ou iniciais).
 */
export function useMemberAvatars(uids: Array<string | undefined | null>): Record<string, AvatarConfig | null | undefined> {
  const key = uids.filter(Boolean).join(',');
  const current = useSyncExternalStore(subscribeAvatars, getVersion);

  useEffect(() => {
    if (key) requestAvatars(key.split(','));
  }, [key]);

  return useMemo(() => {
    const result: Record<string, AvatarConfig | null | undefined> = {};
    for (const uid of key ? key.split(',') : []) result[uid] = getCachedAvatar(uid);
    return result;
    // `current` muda quando o cache muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, current]);
}

export function useMemberAvatar(uid: string | undefined | null): AvatarConfig | null | undefined {
  return useMemberAvatars([uid])[uid ?? ''];
}
