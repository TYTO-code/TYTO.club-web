import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';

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
 */
export function useCountryMemberCounts(): CountryMemberCounts {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const nextCounts: Record<string, number> = {};

        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();

          if (data.accountType === 'merchant') return;
          if (data.suspended === true) return;

          const countryCode = typeof data.countryCode === 'string' ? data.countryCode.trim().toUpperCase() : '';
          if (!countryCode || countryCode === 'GLOBAL') return;

          nextCounts[countryCode] = (nextCounts[countryCode] ?? 0) + 1;
        });

        setCounts(nextCounts);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao contar membros por país:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { counts, loading };
}
