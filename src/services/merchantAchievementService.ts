import { doc, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import { merchantAchievementsList, type MerchantAchievementContext } from '../constants/merchantAchievementsList';

interface UnlockedMerchantAchievementData {
  id: string;
  unlockedAt: string;
}

function dedupeById(achievements: UnlockedMerchantAchievementData[]): UnlockedMerchantAchievementData[] {
  return Array.from(new Map(achievements.map((achievement) => [achievement.id, achievement])).values());
}

/**
 * Mesmo padrão de `checkAndGrantAchievements`, mas grava num campo próprio
 * (`unlockedMerchantAchievements`) em vez de `unlockedAchievements` — as
 * duas listas de conquista são domínios independentes (membro comum vs.
 * nicho de Mercador) e não devem se misturar no mesmo array.
 */
export async function checkAndGrantMerchantAchievements(
  userId: string,
  context: MerchantAchievementContext
): Promise<string[]> {
  const userRef = doc(db, 'users', userId);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing: UnlockedMerchantAchievementData[] = snapshot.data()?.unlockedMerchantAchievements ?? [];
    const dedupedExisting = dedupeById(existing);

    const alreadyUnlockedIds = new Set(dedupedExisting.map((achievement) => achievement.id));

    const newlyUnlocked = merchantAchievementsList.filter(
      (achievement) => !alreadyUnlockedIds.has(achievement.id) && achievement.checkCondition(context)
    );

    if (newlyUnlocked.length === 0) {
      if (dedupedExisting.length !== existing.length) {
        transaction.update(userRef, { unlockedMerchantAchievements: dedupedExisting });
      }
      return [];
    }

    const unlockedAt = new Date().toISOString();
    transaction.update(userRef, {
      unlockedMerchantAchievements: [
        ...dedupedExisting,
        ...newlyUnlocked.map((achievement) => ({ id: achievement.id, unlockedAt })),
      ],
    });

    return newlyUnlocked.map((achievement) => achievement.id);
  });
}
