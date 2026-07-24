import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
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
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (!user) {
        setProfile(null);
        setLoading(false);
        setError(null);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      const unsubscribeSnapshot = onSnapshot(
        userRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            setProfile(null);
            setError('User profile not found.');
            setLoading(false);
            return;
          }

          const data = snapshot.data() as Partial<UserProfile>;
          const normalizedCountryCode = typeof data.countryCode === 'string'
            ? data.countryCode.trim().toUpperCase()
            : '';

          if (!normalizedCountryCode) {
            setProfile(null);
            setLoading(false);
            setError('User profile is missing a valid countryCode.');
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
            countryCode: normalizedCountryCode,
            ...data,
          });
          setLoading(false);
          setError(null);
        },
        (err) => {
          console.error('Error fetching user profile:', err);
          setProfile(null);
          setLoading(false);
          setError(err.message);
        }
      );

      return unsubscribeSnapshot;
    });

    return unsubscribeAuth;
  }, []);

  return { profile, loading, error };
}
