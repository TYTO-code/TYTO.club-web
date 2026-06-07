import { 
  doc, 
  increment, 
  collection, 
  addDoc, 
  serverTimestamp, 
  runTransaction, 
  query, 
  where, 
  getDocs,
  arrayUnion 
} from 'firebase/firestore';
import { db } from './firebase';
import { getUserTier } from '../constants/tiers';

export const acceptMission = async (mission: any, userId: string) => {
  try {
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

// Lembre-se de garantir que o 'arrayUnion' está importado do 'firebase/firestore'
export const completeContract = async (userMissionId: string, userId: string, xp: number, dracmas: number) => {
  try {
    const result = await runTransaction(db, async (transaction) => {
      const userRef = doc(db, 'users', userId);
      const userMissionRef = doc(db, 'user_missions', userMissionId);
      
      // 1. Busca os dados do contrato individual
      const userMissionSnap = await transaction.get(userMissionRef);
      if (!userMissionSnap.exists()) throw new Error("Contrato de missão não encontrado.");
      const missionData = userMissionSnap.data();
      const globalMissionId = missionData.missionId;

      // 2. Busca a missão GLOBAL no mural para checar se alguém já pegou a recompensa
      const globalMissionRef = doc(db, 'missions', globalMissionId);
      const globalMissionSnap = await transaction.get(globalMissionRef);
      if (!globalMissionSnap.exists()) throw new Error("Missão global não encontrada.");
      const globalData = globalMissionSnap.data();

      // 🛑 VALIDAÇÃO DE CORRIDA (Race Condition): Alguém chegou primeiro?
      if (globalData.completedBy || globalData.status === 'completed') {
        throw new Error(`Tarde demais! A recompensa desta missão já foi reivindicada por ${globalData.completedBy?.name || 'outro membro'}.`);
      }

      // 3. Busca os dados do usuário para pegar o nome e dar a recompensa
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error("Usuário não encontrado no banco de dados.");
      const currentData = userSnap.data();
      
      // Defina como o nome do seu usuário está salvo no banco (name, displayName, username, etc)
      const userName = currentData.name || currentData.displayName || 'Membro Anônimo';

      const newTotalXp = (currentData.xp || 0) + xp;
      const newTierConfig = getUserTier(newTotalXp);

      // A. Atualiza a missão global travando ela e registrando o vencedor
      transaction.update(globalMissionRef, {
        status: 'completed',
        completedBy: {
          userId: userId,
          name: userName
        },
        completedAt: serverTimestamp()
      });

      // B. Atualiza o status do contrato individual do usuário
      transaction.update(userMissionRef, {
        status: 'completed',
        completedAt: serverTimestamp()
      });

      // C. Entrega a recompensa de fato
      transaction.update(userRef, {
        xp: increment(xp),
        dracmas: increment(dracmas || 0),
        tier: newTierConfig.label,
        level: newTierConfig.level,
        completedMissions: arrayUnion(globalMissionId),
        updatedAt: serverTimestamp()
      });

      return { leveledUp: currentData.tier !== newTierConfig.label, newTier: newTierConfig.label };
    });

    return { success: true, ...result };
  } catch (error) {
    console.error("Erro na transação de conclusão:", error);
    throw error;
  }
};
