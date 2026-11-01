import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTransactions } from '../services/economyService';
import { getMemberLedgerEntries } from '../services/ledgerService';
import { dropMirroredTransactions } from '../utils/statementDedupe';
import { normalizeEconomyTransaction, normalizeLedgerEntry, sortStatementEntriesDesc } from '../services/statementService';
import type { StatementEntry } from '../types/statement';

export interface BalancePoint {
  date: Date | null;
  balance: number;
}

export function useMemberStatement(uid: string | undefined, currentBalance: number) {
  const [entries, setEntries] = useState<StatementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!uid) {
      setEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [backendTransactions, ledgerEntries] = await Promise.all([
        getTransactions().catch((backendError) => {
          console.error('Erro ao carregar extrato do backend:', backendError);
          return [];
        }),
        getMemberLedgerEntries(uid).catch((ledgerError) => {
          console.error('Erro ao carregar entradas do Ledger:', ledgerError);
          return [];
        }),
      ]);

      const normalized = [
        ...dropMirroredTransactions(backendTransactions, ledgerEntries.map((entry) => entry.id)).map((tx) =>
          normalizeEconomyTransaction(tx, uid)
        ),
        ...ledgerEntries.map((entry) => normalizeLedgerEntry(entry, uid)),
      ];

      setEntries(sortStatementEntriesDesc(normalized));
    } catch (loadError) {
      console.error('Erro ao montar o extrato auditável:', loadError);
      setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar o extrato.');
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    void load();
  }, [load]);

  // Reconstrói a curva de saldo ancorada no saldo real atual, andando pra
  // trás: o saldo "depois" da entrada mais recente é o saldo de hoje, e o
  // saldo "depois" de cada entrada anterior é obtido subtraindo o efeito da
  // entrada seguinte. Só cobre o que as duas fontes retornaram — se o backend
  // paginar/limitar seu histórico, o início da curva reflete isso. Derivado
  // (não refeito a cada render) do saldo ao vivo, sem precisar buscar de novo.
  const balanceHistory = useMemo<BalancePoint[]>(() => {
    const ascending = [...entries].sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0));
    const points: BalancePoint[] = [];
    let runningBalance = currentBalance;

    for (let i = ascending.length - 1; i >= 0; i -= 1) {
      points.unshift({ date: ascending[i].date, balance: runningBalance });
      runningBalance -= ascending[i].signedAmount;
    }
    points.unshift({ date: null, balance: runningBalance });

    return points;
  }, [entries, currentBalance]);

  return { entries, balanceHistory, loading, error, refresh: load };
}
