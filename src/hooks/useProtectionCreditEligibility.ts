import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { MONTHLY_FEE } from '../constants/economy';

export interface ProtectionCreditEligibility {
  /** Saldo abaixo do necessário pra cobrir a próxima taxa mensal. */
  belowThreshold: boolean;
  /** Já existe um Crédito de Proteção pendente ou ativo pro membro. */
  hasOpenRequest: boolean;
  /** `belowThreshold && !hasOpenRequest` — quando mostrar o alerta com botão de solicitar. */
  eligible: boolean;
  loading: boolean;
}

/** Ver docs/CREDITO_NACIONAL.md — dispara reativamente (sem cron) quando o membro abre uma tela que usa este hook. */
export function useProtectionCreditEligibility(uid?: string, dracmas?: number): ProtectionCreditEligibility {
  const [hasOpenRequest, setHasOpenRequest] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      const timeoutId = window.setTimeout(() => {
        setHasOpenRequest(false);
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    const unsubscribe = onSnapshot(
      query(collection(db, 'national_loans'), where('borrowerUid', '==', uid), where('kind', '==', 'protection')),
      (snapshot) => {
        setHasOpenRequest(snapshot.docs.some((d) => ['pending_approval', 'active', 'defaulted'].includes(d.data().status)));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao verificar elegibilidade de Crédito de Proteção:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  const belowThreshold = typeof dracmas === 'number' && dracmas < MONTHLY_FEE;

  return { belowThreshold, hasOpenRequest, eligible: belowThreshold && !hasOpenRequest, loading };
}
