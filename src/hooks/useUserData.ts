import { useCallback, useEffect, useState } from 'react';
import { getCurrentUser } from '../services/userService';
import type { UserProfile } from '../types/userProfile';

export function useUserData() {
  const [userData, setUserData] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUserData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getCurrentUser();
      
      if (data) {
        // Normalização de campos caso necessário
        const normalizedCountryCode = typeof (data as Partial<UserProfile>).countryCode === 'string'
          ? (data as Partial<UserProfile>).countryCode?.trim().toUpperCase()
          : '';

        setUserData({
          ...(data as UserProfile),
          countryCode: normalizedCountryCode || (data as UserProfile).countryCode,
        });
      } else {
        setUserData(null);
      }
    } catch (loadError) {
      console.error('Erro ao carregar dados do usuário via API:', loadError);
      setUserData(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Erro ao carregar dados do usuário.'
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