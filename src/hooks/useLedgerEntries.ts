import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../services/firebase';
import { MONETARY_CAP } from '../services/ledgerService';
import type { LedgerEntry, LedgerSupplySnapshot } from '../types/ledger';

export function useLedgerEntries(max = 50) {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [supply, setSupply] = useState<LedgerSupplySnapshot>({ totalIssued: 0, cap: MONETARY_CAP });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeEntries = onSnapshot(
      query(collection(db, 'ledger'), orderBy('sequence', 'desc'), limit(max)),
      (snapshot) => {
        setEntries(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<LedgerEntry, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar entradas do Ledger:', error);
        setLoading(false);
      }
    );

    const unsubscribeSupply = onSnapshot(
      doc(db, 'ledger_meta', 'supply'),
      (snap) => {
        setSupply({
          totalIssued: (snap.data()?.totalIssued as number | undefined) ?? 0,
          cap: MONETARY_CAP,
          updatedAt: snap.data()?.updatedAt,
        });
      },
      (error) => console.error('Erro ao carregar oferta do Ledger:', error)
    );

    return () => {
      unsubscribeEntries();
      unsubscribeSupply();
    };
  }, [max]);

  return { entries, supply, loading };
}
