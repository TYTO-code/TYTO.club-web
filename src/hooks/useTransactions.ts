import { useCallback, useEffect, useState } from "react";
import {
  getTransactions,
  type EconomyTransaction,
} from "../services/economyService";

export function useTransactions() {
  const [transactions, setTransactions] = useState<EconomyTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getTransactions();
      setTransactions(data);
    } catch (loadError) {
      console.error(
        "Erro ao carregar transações:",
        loadError
      );

      setTransactions([]);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Erro ao carregar transações."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void refreshTransactions();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [refreshTransactions]);

  return {
    transactions,
    loading,
    error,
    refreshTransactions,
  };
}