import { useEffect, useMemo, useState } from 'react';
import { getAllUsersCached } from '../services/allUsersCache';
import { activeHolderBalances, type HolderBalance } from '../utils/activeMembers';
import { getBurnLedgerEntries } from '../services/ledgerService';
import { calculateMonetaryComposition, type MonetaryComposition } from '../utils/economicIndex';
import type { NationalPot } from '../types/nationalPot';
import type { LedgerEntry } from '../types/ledger';

export type { HolderBalance };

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
 * pra não duplicar leitura. Os saldos vêm de uma leitura única com cache de 5 min
 * (`allUsersCache`), não de um listener ao vivo na coleção inteira.
 */
export function useMonetaryComposition(pots: NationalPot[]): MonetaryCompositionResult {
  const [holders, setHolders] = useState<HolderBalance[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [burnEntries, setBurnEntries] = useState<LedgerEntry[]>([]);
  const [loadingBurned, setLoadingBurned] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getAllUsersCached()
      .then((users) => {
        if (!cancelled) setHolders(activeHolderBalances(users));
      })
      .catch((error) => console.error('Erro ao carregar saldos para composição da oferta:', error))
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });
    return () => {
      cancelled = true;
    };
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
