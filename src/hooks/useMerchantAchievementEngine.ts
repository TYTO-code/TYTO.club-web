import { useEffect } from 'react';
import type { User } from 'firebase/auth';
import { useMerchantSales } from './useMerchantSales';
import { checkAndGrantMerchantAchievements } from '../services/merchantAchievementService';

/**
 * Motor de conquistas de nicho do Mercador — espelha `useAchievementEngine`,
 * mas só roda para contas `accountType === 'merchant'` e avalia contra o
 * pipeline de vendas ao vivo (`merchantSales`), não contra XP/missões/
 * Dracmas de membro comum. Reaproveita `useMerchantSales` (mesmo hook do
 * painel de vendas): pra quem não é mercador, `merchantUid` fica `undefined`
 * e o hook nem abre o listener no Firestore.
 */
export function useMerchantAchievementEngine(user: User | null, userData: any) {
  const isMerchant = userData?.accountType === 'merchant';
  const { sales } = useMerchantSales(isMerchant ? user?.uid : undefined);

  useEffect(() => {
    if (!user || !isMerchant) return;
    void checkAndGrantMerchantAchievements(user.uid, { merchantSales: sales });
  }, [user, isMerchant, sales]);
}
