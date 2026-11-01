import { useEffect, useState } from 'react';
import { getAllUsersCached } from '../services/allUsersCache';
import { countActiveMembersByCountry } from '../utils/activeMembers';

export interface CountryMemberCounts {
  counts: Record<string, number>;
  loading: boolean;
}

/**
 * Conta membros ativos por país para alimentar a fórmula de assentos do Conselho
 * Nacional (Art. III) e, futuramente, o peso de voto do Dominatium (Art. II).
 *
 * "Membro ativo" aqui exclui contas de Mercador (não são cidadãos da estrutura
 * territorial) e contas suspensas, e ignora o sentinela 'GLOBAL' — que nunca é um
 * país de fato, só o escopo "sem restrição" usado por admins/missões.
 *
 * Lê a coleção uma vez (cache compartilhado de 5 min, ver `allUsersCache`), não ao vivo.
 */
export function useCountryMemberCounts(): CountryMemberCounts {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getAllUsersCached()
      .then((users) => {
        if (!cancelled) setCounts(countActiveMembersByCountry(users));
      })
      .catch((error) => console.error('Erro ao contar membros por país:', error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { counts, loading };
}
