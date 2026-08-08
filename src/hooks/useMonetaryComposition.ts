import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { getBurnLedgerEntries } from '../services/ledgerService';
import { calculateMonetaryComposition, type MonetaryComposition } from '../utils/economicIndex';
import type { NationalPot } from '../types/nationalPot';
import type { LedgerEntry } from '../types/ledger';

export interface HolderBalance {
  id: string;
  name?: string;
  dracmas: number;
}

export interface MonetaryCompositionResult {
  composition: MonetaryComposition;
  holders: HolderBalance[];
  burnEntries: LedgerEntry[];
  loading: boolean;
}

/**
 * Composição da oferta (circulante/reserva/bloqueado/queimado) pro Dashboard
 * de Visibilidade da CMT. "Circulante" soma `users.dracmas` de todo membro
 * não-suspenso/não-Mercador — inclui saldo emitido pelo backend externo, por
 * isso o total normalmente diverge do teto de 7B do Ledger (ver
 * docs/CMT_DASHBOARD.md). Recebe os Potes já carregados por `useNationalPots`
 * pra não duplicar leitura.
 */
export function useMonetaryComposition(pots: NationalPot[]): MonetaryCompositionResult {
  const [holders, setHolders] = useState<HolderBalance[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [burnEntries, setBurnEntries] = useState<LedgerEntry[]>([]);
  const [loadingBurned, setLoadingBurned] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const next: HolderBalance[] = [];
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.accountType === 'merchant') return;
          if (data.suspended === true) return;
          next.push({
            id: docSnap.id,
            name: typeof data.name === 'string' ? data.name : undefined,
            dracmas: typeof data.dracmas === 'number' ? data.dracmas : 0,
          });
        });
        setHolders(next);
        setLoadingUsers(false);
      },
      (error) => {
        console.error('Erro ao carregar saldos para composição da oferta:', error);
        setLoadingUsers(false);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    getBurnLedgerEntries()
      .then((entries) => {
        if (!cancelled) {
          setBurnEntries(entries);
          setLoadingBurned(false);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar entradas queimadas do Ledger:', error);
        if (!cancelled) setLoadingBurned(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const circulating = useMemo(() => holders.reduce((sum, h) => sum + h.dracmas, 0), [holders]);
  const reserve = useMemo(() => pots.reduce((sum, p) => sum + p.balance, 0), [pots]);
  const locked = useMemo(() => pots.reduce((sum, p) => sum + p.reserved, 0), [pots]);
  const burned = useMemo(() => burnEntries.reduce((sum, e) => sum + e.amount, 0), [burnEntries]);

  const composition = useMemo(
    () => calculateMonetaryComposition({ circulating, reserve, locked, burned }),
    [circulating, reserve, locked, burned]
  );

  return { composition, holders, burnEntries, loading: loadingUsers || loadingBurned };
}
