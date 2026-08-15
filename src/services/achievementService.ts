import { doc, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import { achievementsList, type AchievementContext } from '../constants/achievementsList';

interface UnlockedAchievementData {
  id: string;
  unlockedAt: string;
}

function dedupeById(achievements: UnlockedAchievementData[]): UnlockedAchievementData[] {
  return Array.from(new Map(achievements.map((achievement) => [achievement.id, achievement])).values());
}

/**
 * Avalia todas as conquistas contra o contexto atual do usuário e grava no
 * Firestore as que ainda não estavam desbloqueadas. Como a checagem roda
 * contra o estado já acumulado (dracmas, missões, projetos), usuários que já
 * cumpriam os requisitos antes da conquista existir são contemplados
 * automaticamente na primeira vez que a checagem rodar para eles.
 *
 * Roda dentro de uma transação lendo o documento diretamente do Firestore
 * (não o `userData` em memória, que pode estar desatualizado) para evitar
 * que duas checagens concorrentes (ex: os dois efeitos de
 * useAchievementEngine disparando quase ao mesmo tempo) concedam a mesma
 * conquista duas vezes. Também deduplica e corrige registros duplicados que
 * já tenham sido gravados anteriormente.
 */
export async function checkAndGrantAchievements(
  userId: string,
  context: AchievementContext
): Promise<string[]> {
  const userRef = doc(db, 'users', userId);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing: UnlockedAchievementData[] = snapshot.data()?.unlockedAchievements ?? [];
    const dedupedExisting = dedupeById(existing);

    const alreadyUnlockedIds = new Set(dedupedExisting.map((achievement) => achievement.id));

    const newlyUnlocked = achievementsList.filter(
      (achievement) => !alreadyUnlockedIds.has(achievement.id) && achievement.checkCondition(context)
    );

    if (newlyUnlocked.length === 0) {
      if (dedupedExisting.length !== existing.length) {
        transaction.update(userRef, { unlockedAchievements: dedupedExisting });
      }
      return [];
    }

    const unlockedAt = new Date().toISOString();
    transaction.update(userRef, {
      unlockedAchievements: [
        ...dedupedExisting,
        ...newlyUnlocked.map((achievement) => ({ id: achievement.id, unlockedAt })),
      ],
    });

    return newlyUnlocked.map((achievement) => achievement.id);
  });
}
