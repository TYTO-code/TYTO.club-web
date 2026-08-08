import { useEffect, useState } from 'react';
import { collection, doc, documentId, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface MissionParticipant {
  uid: string;
  name: string;
  photoUrl?: string;
}

const CHUNK_SIZE = 30; // Firestore 'in' query limit

export function useMissionParticipants(missionId?: string | null) {
  const [participants, setParticipants] = useState<MissionParticipant[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!missionId) {
      setParticipants([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const watchersSnap = await getDoc(doc(db, 'missionWatchers', missionId));
        const uids = (watchersSnap.data()?.uids ?? []) as string[];

        if (uids.length === 0) {
          if (!cancelled) setParticipants([]);
          return;
        }

        const chunks: string[][] = [];
        for (let i = 0; i < uids.length; i += CHUNK_SIZE) {
          chunks.push(uids.slice(i, i + CHUNK_SIZE));
        }

        const snapshots = await Promise.all(
          chunks.map((chunk) => getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk))))
        );

        const resolved = snapshots.flatMap((snapshot) =>
          snapshot.docs.map((userDoc) => {
            const data = userDoc.data();
            return {
              uid: userDoc.id,
              name: (data?.name as string) || (data?.displayName as string) || 'Membro',
              photoUrl: data?.photoUrl as string | undefined,
            };
          })
        );

        if (!cancelled) setParticipants(resolved);
      } catch (error) {
        console.error('Erro ao carregar inscritos na missão:', error);
        if (!cancelled) setParticipants([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [missionId]);

  return { participants, loading };
}
