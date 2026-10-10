import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { createTtlCache } from '../utils/ttlCache';
import type { RawUser } from '../utils/activeMembers';

/**
 * Leitura única e compartilhada da coleção `users` para os painéis agregados (contagem por país,
 * composição da oferta). Antes cada painel mantinha um `onSnapshot` na coleção inteira: abrir a
 * tela lia todos os membros, e cada XP/Dracma ganho por qualquer membro era reenviado (e cobrado)
 * para todos que estivessem com a tela aberta. Esses números não precisam ser ao vivo; 5 minutos
 * de defasagem bastam.
 */
const ALL_USERS_TTL_MS = 5 * 60 * 1000;

const cache = createTtlCache<RawUser[]>(async () => {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, data: docSnap.data() }));
}, ALL_USERS_TTL_MS);

export const getAllUsersCached = cache.get;
export const invalidateAllUsersCache = cache.invalidate;
