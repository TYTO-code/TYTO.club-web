import { useEffect, useMemo, useState } from 'react';
import { getLedgerEntriesSince } from '../services/ledgerService';
import type { LedgerEntry } from '../types/ledger';

export interface LedgerWindowResult {
  entries: LedgerEntry[];
  volume: number;
  windowDays: number;
  loading: boolean;
}

/** Volume do Ledger numa janela recente — usado pra Velocidade da Moeda (escopo Ledger-only). */
export function useLedgerWindow(windowDays = 30): LedgerWindowResult {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const cutoff = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    getLedgerEntriesSince(cutoff)
      .then((result) => {
        if (!cancelled) {
          setEntries(result);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar janela do Ledger:', error);
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [windowDays]);

  const volume = useMemo(() => entries.reduce((sum, entry) => sum + entry.amount, 0), [entries]);

  return { entries, volume, windowDays, loading };
}
