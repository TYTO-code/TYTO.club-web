import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  listMyContracts,
  type UserMission,
} from '../services/missionService';

interface UseActiveContractsResult {
  activeContracts: UserMission[];
  loading: boolean;
  error: string | null;
  refreshContracts: () => Promise<void>;
}

export function useActiveContracts(
  _userId?: string
): UseActiveContractsResult {
  const [
    activeContracts,
    setActiveContracts,
  ] = useState<UserMission[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const refreshContracts =
    useCallback(async () => {
      setLoading(true);
      setError(null);

      try {
        const contracts =
          await listMyContracts();

        setActiveContracts(
          contracts.filter(
            (contract) =>
              contract.status === 'active'
          )
        );
      } catch (requestError) {
        console.error(
          'Erro ao carregar contratos:',
          requestError
        );

        setActiveContracts([]);

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar os contratos.'
        );
      } finally {
        setLoading(false);
      }
    }, []);

  useEffect(() => {
    void refreshContracts();
  }, [refreshContracts]);

  return {
    activeContracts,
    loading,
    error,
    refreshContracts,
  };
}