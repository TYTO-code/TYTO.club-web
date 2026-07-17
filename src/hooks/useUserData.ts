import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import type { UserProfile } from '../types/userProfile';

export function useUserData() {
  const [userData, setUserData] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);

        const unsubscribeSnapshot = onSnapshot(
          userRef,
          (docSnapshot) => {
            if (docSnapshot.exists()) {
              const data = docSnapshot.data() as Partial<UserProfile>;
              const normalizedCountryCode = typeof data.countryCode === 'string'
                ? data.countryCode.trim().toUpperCase()
                : '';

              setUserData({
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
            } else {
              setError('User data not found');
            }
            setLoading(false);
          },
          (err) => {
            console.error('Error fetching user data:', err);
            setError(err.message);
            setLoading(false);
          }
        );

        return () => unsubscribeSnapshot();
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  return { userData, loading, error };
}
