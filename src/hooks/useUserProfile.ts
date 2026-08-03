import { useEffect, useState } from 'react';
import { doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import type { UserProfile } from '../types/userProfile';
import { auth, db } from '../services/firebase';

interface UseUserProfileResult {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
}

export function useUserProfile(): UseUserProfileResult {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeSnapshot: Unsubscribe | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      // 1. Limpa qualquer escuta do Firestore anterior ao mudar o estado do Auth
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (!user) {
        setProfile(null);
        setLoading(false);
        setError(null);
        return;
      }

      // Reinicia o loading ao encontrar novo usuário
      setLoading(true);

      const userRef = doc(db, 'users', user.uid);
      
      unsubscribeSnapshot = onSnapshot(
        userRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            setProfile(null);
            setError('Perfil do usuário não encontrado.');
            setLoading(false);
            return;
          }

          const data = snapshot.data() as Partial<UserProfile>;
          const normalizedCountryCode = typeof data.countryCode === 'string'
            ? data.countryCode.trim().toUpperCase()
            : '';

          if (!normalizedCountryCode) {
            setProfile(null);
            setError('Perfil do usuário sem countryCode válido.');
            setLoading(false);
            return;
          }

          setProfile({
            uid: user.uid,
            name: typeof data.name === 'string' ? data.name : undefined,
            displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
            email: typeof data.email === 'string' ? data.email : undefined,
            tier: typeof data.tier === 'string' ? data.tier : undefined,
            xp: typeof data.xp === 'number' ? data.xp : undefined,
            dracmas: typeof data.dracmas === 'number' ? data.dracmas : undefined,
            ...data,
            countryCode: normalizedCountryCode,
          } as UserProfile);

          setLoading(false);
          setError(null);
        },
        (err) => {
          console.error('Erro ao buscar perfil do usuário no Firestore:', err);
          setProfile(null);
          setLoading(false);
          setError(err.message);
        }
      );
    });

    // 2. Garante o cancelamento de ambos ao desmontar o componente
    return () => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();
      unsubscribeAuth();
    };
  }, []);

  return { profile, loading, error };
}