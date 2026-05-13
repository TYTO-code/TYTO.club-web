import { doc, updateDoc, increment, getDoc, collection, addDoc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import { getUserTier } from '../constants/tiers';


export const acceptMission = async (mission: any, userId: string) => {
  try {
    const userMissionsRef = collection(db, 'user_missions');
    
    await addDoc(userMissionsRef, {
      userId,
      missionId: mission.id,
      title: mission.title,
      rewardXp: mission.rewardXp,
      rewardDracmas: mission.rewardDracmas,
      status: 'active',
      acceptedAt: serverTimestamp(),
    });
    
    return { success: true };
  } catch (error) {
    console.error("Error accepting mission:", error);
    throw error;
  }
};

export const completeContract = async (userMissionId: string, userId: string, xp: number, dracmas: number) => {
  try {
    const result = await runTransaction(db, async (transaction) => {
      const userRef = doc(db, 'users', userId);
      const userMissionRef = doc(db, 'user_missions', userMissionId);
      
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error("User not found");

      const currentData = userSnap.data();
      const newTotalXp = (currentData.xp || 0) + xp;
      const newTierConfig = getUserTier(newTotalXp);
      
      const leveledUp = currentData.tier !== newTierConfig.label;

      // 1. Atualiza o status da missão do usuário
      transaction.update(userMissionRef, {
        status: 'completed',
        completedAt: serverTimestamp()
      });

      // 2. Atualiza o perfil do usuário (XP, Dracmas e Patente)
      transaction.update(userRef, {
        xp: increment(xp),
        dracmas: increment(dracmas),
        tier: newTierConfig.label,
        level: newTierConfig.level,
        updatedAt: serverTimestamp()
      });

      return { leveledUp, newTier: newTierConfig.label };
    });

    return { success: true, ...result };
  } catch (error) {
    console.error("Error in completion transaction:", error);
    throw error;
  }
};
