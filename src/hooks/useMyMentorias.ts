import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { DuxMentoria } from '../types/duxMentoria';

export function useMyMentorias(uid?: string | null) {
  const [asMentee, setAsMentee] = useState<DuxMentoria[]>([]);
  const [asDux, setAsDux] = useState<DuxMentoria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      setAsMentee([]);
      setAsDux([]);
      setLoading(false);
      return;
    }

    let menteeLoaded = false;
    let duxLoaded = false;
    const maybeFinishLoading = () => {
      if (menteeLoaded && duxLoaded) setLoading(false);
    };

    const unsubscribeMentee = onSnapshot(
      query(collection(db, 'dux_mentorias'), where('mentoradoUid', '==', uid)),
      (snapshot) => {
        setAsMentee(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<DuxMentoria, 'id'>) })));
        menteeLoaded = true;
        maybeFinishLoading();
      },
      (error) => {
        console.error('Erro ao carregar mentorias recebidas:', error);
        menteeLoaded = true;
        maybeFinishLoading();
      }
    );

    const unsubscribeDux = onSnapshot(
      query(collection(db, 'dux_mentorias'), where('duxUid', '==', uid)),
      (snapshot) => {
        setAsDux(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<DuxMentoria, 'id'>) })));
        duxLoaded = true;
        maybeFinishLoading();
      },
      (error) => {
        console.error('Erro ao carregar mentorias como Dux:', error);
        duxLoaded = true;
        maybeFinishLoading();
      }
    );

    return () => {
      unsubscribeMentee();
      unsubscribeDux();
    };
  }, [uid]);

  return { asMentee, asDux, loading };
}
