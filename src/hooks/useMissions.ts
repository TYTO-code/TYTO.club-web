import { useCallback, useEffect, useState } from "react";
import { getMissions, type Mission } from "../services/missionService";

export function useMissions() {
  const [missions, setMissions] =
    useState<Mission[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const refreshMissions =
    useCallback(async () => {
      setLoading(true);
      setError(null);

      try {
        const data =
          await getMissions();

        setMissions(data);
      } catch (loadError) {
        console.error(
          "Erro ao carregar missões:",
          loadError
        );

        setMissions([]);

        setError(
          loadError instanceof Error
            ? loadError.message
            : "Erro ao carregar missões."
        );
      } finally {
        setLoading(false);
      }
    }, []);

  useEffect(() => {
    const timeoutId =
      window.setTimeout(() => {
        void refreshMissions();
      }, 0);

    return () => {
      window.clearTimeout(
        timeoutId
      );
    };
  }, [refreshMissions]);

  return {
    missions,
    loading,
    error,
    refreshMissions,
  };
}