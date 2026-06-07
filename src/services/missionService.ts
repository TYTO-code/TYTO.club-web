import { doc, updateDoc, increment, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getUserTier } from '../constants/tiers';


export const awardMissionRewards = async (userId: string, earnedXp: number, earnedDracmas: number) => {
  try {
    const userRef = doc(db, 'users', userId);
    const publicUserRef = doc(db, 'public_users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) throw new Error("User not found");
    
    const currentData = userSnap.data();
    const newTotalXp = (currentData.xp || 0) + earnedXp;
    const newTierConfig = getUserTier(newTotalXp);

    await updateDoc(userRef, {
      xp: increment(earnedXp),
      dracmas: increment(earnedDracmas),
      tier: newTierConfig.label,
      level: newTierConfig.level 
    });
    await updateDoc(publicUserRef, {
      dracmas: increment(earnedDracmas),
      tier: newTierConfig.label,
    });
    
    return { 
      success: true, 
      leveledUp: currentData.tier !== newTierConfig.label,
      newTier: newTierConfig.label 
    };
  } catch (error) {
    console.error("Error rewarding user:", error);
    throw error;
  }
};

export const completeContract = async (userMissionId: string, userId: string, xp: number, dracmas: number) => {
  try {
    // 1. Marcar o contrato como concluído
    const userMissionRef = doc(db, 'user_missions', userMissionId);
    await updateDoc(userMissionRef, {
      status: 'completed',
      completedAt: new Date()
    });

    // 2. Chamar a função de recompensas automaticamente
    const rewardResult = await awardMissionRewards(userId, xp, dracmas);

    return { 
      success: true, 
      leveledUp: rewardResult.leveledUp,
      newTier: rewardResult.newTier 
    };
  } catch (error) {
    console.error("Error completing contract:", error);
    throw error;
  }
};
