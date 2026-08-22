import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ReservaDinheiroReal, ReservaRequest } from '../types/reservaDinheiroReal';

export function useReservaDinheiroReal(countryCode?: string | null) {
  const [reserva, setReserva] = useState<ReservaDinheiroReal | null>(null);
  const [requests, setRequests] = useState<ReservaRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(!!countryCode);

  useEffect(() => {
    if (!countryCode) {
      setReserva(null);
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let reservaLoaded = false;
    let requestsLoaded = false;
    const maybeFinish = () => {
      if (reservaLoaded && requestsLoaded) setLoading(false);
    };

    const unsubscribeReserva = onSnapshot(
      doc(db, 'reserva_dinheiro_real', countryCode),
      (snap) => {
        setReserva({ countryCode, balanceCents: (snap.data()?.balanceCents as number | undefined) ?? 0, updatedAt: snap.data()?.updatedAt, updatedByUid: snap.data()?.updatedByUid });
        reservaLoaded = true;
        maybeFinish();
      },
      (error) => {
        console.error('Erro ao carregar Reserva de Dinheiro Real:', error);
        reservaLoaded = true;
        maybeFinish();
      }
    );

    const unsubscribeRequests = onSnapshot(
      query(collection(db, 'reserva_requests'), where('countryCode', '==', countryCode)),
      (snap) => {
        setRequests(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservaRequest, 'id'>) })));
        requestsLoaded = true;
        maybeFinish();
      },
      (error) => {
        console.error('Erro ao carregar pedidos à Reserva:', error);
        requestsLoaded = true;
        maybeFinish();
      }
    );

    return () => {
      unsubscribeReserva();
      unsubscribeRequests();
    };
  }, [countryCode]);

  return { reserva, requests, loading };
}
