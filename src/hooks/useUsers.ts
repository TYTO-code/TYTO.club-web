import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../services/firebase";

export interface UserSummary {
  uid: string;
  name: string;
  dracmas: number;
  tier?: string;
}

export function useUsers(currentUserId?: string) {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "public_users"),
      (snapshot) => {
        const data = snapshot.docs
          .map(doc => doc.data() as UserSummary)
          .filter(user => user.uid !== currentUserId);

        setUsers(data);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUserId]);

  return { users, loading };
}