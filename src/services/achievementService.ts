import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from './firebase';
import { achievementsList, type AchievementContext } from '../constants/achievementsList';

interface UnlockedAchievementData {
  id: string;
  unlockedAt: string;
}

/**
 * Avalia todas as conquistas contra o contexto atual do usuário e grava no
 * Firestore as que ainda não estavam desbloqueadas. Como a checagem roda
 * contra o estado já acumulado (dracmas, missões, projetos), usuários que já
 * cumpriam os requisitos antes da conquista existir são contemplados
 * automaticamente na primeira vez que a checagem rodar para eles.
 */
export async function checkAndGrantAchievements(
  userId: string,
  context: AchievementContext
): Promise<string[]> {
  const alreadyUnlockedIds = new Set<string>(
    (context.userData?.unlockedAchievements ?? []).map(
      (achievement: UnlockedAchievementData) => achievement.id
    )
  );

  const newlyUnlocked = achievementsList.filter(
    (achievement) => !alreadyUnlockedIds.has(achievement.id) && achievement.checkCondition(context)
  );

  if (newlyUnlocked.length === 0) {
    return [];
  }

  const unlockedAt = new Date().toISOString();

  await updateDoc(doc(db, 'users', userId), {
    unlockedAchievements: arrayUnion(
      ...newlyUnlocked.map((achievement) => ({ id: achievement.id, unlockedAt }))
    ),
  });

  return newlyUnlocked.map((achievement) => achievement.id);
}
