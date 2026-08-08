import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { MerchantSale } from '../types/merchantSale';

export function useMerchantSales(merchantUid?: string | null) {
  const [sales, setSales] = useState<MerchantSale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!merchantUid) {
      setSales([]);
      setLoading(false);
      return;
    }

    const salesQuery = query(
      collection(db, 'merchantSales'),
      where('merchantUid', '==', merchantUid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      salesQuery,
      (snapshot) => {
        setSales(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...(item.data() as Omit<MerchantSale, 'id'>),
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar vendas do mercador:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [merchantUid]);

  return { sales, loading };
}
