import { 
  doc, 
  increment, 
  collection, 
  addDoc, 
  serverTimestamp, 
  runTransaction, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';
import { db } from './firebase';
import { getUserTier } from '../constants/tiers';

export const acceptMission = async (mission: any, userId: string) => {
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
    // 1. Validação de segurança (Guard Clause)
    if (!mission || !mission.id) {
      console.error("🚫 Erro: O objeto da missão ou o mission.id está indefinido!", mission);
      throw new Error("Dados da missão inválidos.");
    }
    if (!userId) {
      console.error("🚫 Erro: O userId está indefinido! Usuário pode não estar logado.");
      throw new Error("Usuário não autenticado.");
    }

    console.log("⚡ Tentando aceitar missão:", { missionId: mission.id, userId });

    const userMissionsRef = collection(db, 'user_missions');
    
    const duplicateQuery = query(
      userMissionsRef, 
      where('userId', '==', userId), 
      where('missionId', '==', mission.id),
      where('status', '==', 'active')
    );
    
    const existingMissions = await getDocs(duplicateQuery);
    if (!existingMissions.empty) {
      throw new Error("Você já possui este contrato ativo em seu terminal.");
    }

    await addDoc(userMissionsRef, {
      userId,
      missionId: mission.id,
      title: mission.title,
      category: mission.category || 'General', 
      rewardXp: Number(mission.rewardXp),
      rewardDracmas: Number(mission.rewardDracmas),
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
      if (!userSnap.exists()) throw new Error("Usuário não encontrado no banco de dados.");

      const currentData = userSnap.data();
      
      const newTotalXp = (currentData.xp || 0) + xp;
      const newTierConfig = getUserTier(newTotalXp);
      
      const leveledUp = currentData.tier !== newTierConfig.label;

      transaction.update(userMissionRef, {
        status: 'completed',
        completedAt: serverTimestamp()
      });

      transaction.update(userRef, {
        xp: increment(xp),
        dracmas: increment(dracmas || 0),
        tier: newTierConfig.label,
        level: newTierConfig.level,
        updatedAt: serverTimestamp()
      });

      return { leveledUp, newTier: newTierConfig.label };
    });

    return { success: true, ...result };
  } catch (error) {
    console.error("Erro na transação de conclusão:", error);
    throw error;
  }
};
