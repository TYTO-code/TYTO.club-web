import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { LoanKind, LoanStatus, NationalLoan } from '../types/nationalLoan';

/** Empréstimos de um país por status/tipo — usado pelas filas de aprovação/repagamento (CMTPanel, LoanApprovalQueue). */
export function useCountryLoans(countryCode?: string, status?: LoanStatus, kind?: LoanKind) {
  const [loans, setLoans] = useState<NationalLoan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!countryCode) {
      const timeoutId = window.setTimeout(() => {
        setLoans([]);
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    const clauses = [where('countryCode', '==', countryCode)];
    if (status) clauses.push(where('status', '==', status));
    if (kind) clauses.push(where('kind', '==', kind));

    const unsubscribe = onSnapshot(
      query(collection(db, 'national_loans'), ...clauses),
      (snapshot) => {
        setLoans(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalLoan, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar empréstimos do país:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [countryCode, status, kind]);

  return { loans, loading };
}

/** Créditos de Proteção pendentes em TODOS os países — fila global da aba "CMT" (`CMTPanel.tsx`), mesmo escopo já usado por `usePendingMentoriaPayouts`. */
export function usePendingProtectionCredits() {
  const [loans, setLoans] = useState<NationalLoan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'national_loans'), where('kind', '==', 'protection'), where('status', '==', 'pending_approval')),
      (snapshot) => {
        setLoans(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalLoan, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar Créditos de Proteção pendentes:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { loans, loading };
}

/** Empréstimos ativos ou inadimplentes em TODOS os países, aguardando repagamento — fila global da aba "CMT". */
export function useLoansAwaitingRepayment() {
  const [loans, setLoans] = useState<NationalLoan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'national_loans'), where('status', 'in', ['active', 'defaulted'])),
      (snapshot) => {
        setLoans(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalLoan, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar empréstimos ativos:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { loans, loading };
}

/** Todos os empréstimos do próprio membro — usado pelo Modo de Emergência/Investidor em `CreditoPage.tsx`. */
export function useMyLoans(uid?: string) {
  const [loans, setLoans] = useState<NationalLoan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      const timeoutId = window.setTimeout(() => {
        setLoans([]);
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    const unsubscribe = onSnapshot(
      query(collection(db, 'national_loans'), where('borrowerUid', '==', uid)),
      (snapshot) => {
        setLoans(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<NationalLoan, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar meus empréstimos:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  return { loans, loading };
}
