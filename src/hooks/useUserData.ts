import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';


interface UserProfile {
  name: string;
  tier: string;
  xp: number;
  dracmas: number;
  [key: string]: any;
}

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
              setUserData(docSnapshot.data() as UserProfile);
            } else {
              setError("User data not found");
            }
            setLoading(false);
          },
          (err) => {
            console.error("Error fetching user data:", err);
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
