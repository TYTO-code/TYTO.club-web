import { useCallback, useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../services/firebase";
import { getMissions, type Mission } from "../services/missionService";

interface UseMissionsResult {
  missions: Mission[];
  loading: boolean;
  error: string | null;
  refreshMissions: () => Promise<void>;
}

export function useMissions(
  projectId?: string | null,
  userCountry?: string
): UseMissionsResult {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshMissions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getMissions();
      setMissions(data);
    } catch (loadError) {
      console.error("Erro ao carregar missões:", loadError);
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
    // Se houver projectId e userCountry, utiliza a escuta em tempo real no Firestore (develop)
    if (projectId && userCountry?.trim()) {
      setLoading(true);
      setError(null);

      const missionsRef = collection(db, "projects", projectId, "missions");
      const normalizedCountry = userCountry.trim().toUpperCase();

      const regionScopedQuery = query(
        missionsRef,
        where("targetCountries", "array-contains-any", [normalizedCountry, "GLOBAL"]),
        orderBy("rewardXp", "asc")
      );

      const unsubscribe = onSnapshot(
        regionScopedQuery,
        (snapshot) => {
          const missionData = snapshot.docs.map((docSnapshot) => ({
            id: docSnapshot.id,
            ...docSnapshot.data(),
          })) as Mission[];

          setMissions(missionData);
          setLoading(false);
        },
        (err) => {
          console.error("Error fetching project missions:", err);
          setMissions([]);
          setLoading(false);
          setError(err.message);
        }
      );

      return () => unsubscribe();
    }


    const timeoutId = window.setTimeout(() => {
      void refreshMissions();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [projectId, userCountry, refreshMissions]);

  return {
    missions,
    loading,
    error,
    refreshMissions,
  };
}