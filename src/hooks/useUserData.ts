import { useCallback, useEffect, useState } from "react";
import { getCurrentUser } from "../services/userService";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  tier: string;
  level: number;
  xp: number;
  dracmas: number;
  admin: boolean;
  lastMonthlyFee?: string;
  completedMissions?: string[];
  
  photoUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}

export function useUserData() {
  const [userData, setUserData] =
    useState<UserProfile | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const refreshUserData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getCurrentUser();

      setUserData(data as UserProfile);
    } catch (loadError) {
      console.error(
        "Erro ao carregar dados do usuário:",
        loadError
      );

      setUserData(null);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Erro ao carregar usuário."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUserData();
  }, [refreshUserData]);

  return {
    userData,
    loading,
    error,
    refreshUserData,
  };
}